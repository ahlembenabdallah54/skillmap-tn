// The laboratory of the Skill Scanner: Mappy on a holographic platform, with rings that scan him.
import * as THREE from "three";
import { at, dice, glowTexture, ring } from "./kit.js";
import { createGlow } from "./glow.js";
import { createMappy, lightMappy } from "./mappy3d.js";

const RINGS = 3;

export function createLab(canvas, { dark, still = false, light = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const glow = createGlow(renderer);
  glow.active = !light;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 40);
  lightMappy(scene);
  const mappy = createMappy();
  mappy.root.position.y = 0.16;
  scene.add(mappy.root);

  const tint = (hue, power, opacity = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hue).multiplyScalar(power), transparent: true, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide });
  const materials = { mint: tint("#3df0c0", 1.6), blue: tint("#3f8dff", 1.5), disc: new THREE.MeshStandardMaterial({ color: "#18235c", roughness: 0.4, metalness: 0.3 }),
    beam: new THREE.MeshBasicMaterial({ color: "#3f8dff", transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }) };
  const base = new THREE.Group();
  base.position.y = -1.62;
  scene.add(base);
  base.add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.62, 0.16, 72), materials.disc),
    new THREE.Mesh(ring(0, 0, 0.09, 1.5, 0.026, 110), materials.mint), new THREE.Mesh(ring(0, 0, 0.09, 1.05, 0.012, 90), materials.blue), new THREE.Mesh(ring(0, 0, -0.12, 1.78, 0.012, 110), materials.blue));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.05, 3.6, 60, 1, true).translate(0, 1.9, 0), materials.beam);
  base.add(beam);

  // Rings of the scanner: hidden until a scan begins
  const rings = Array.from({ length: RINGS }, (_, i) => {
    const material = tint(i % 2 ? "#4aa3ff" : "#3df0c0", 1.9, 0);
    const item = new THREE.Mesh(new THREE.TorusGeometry(1.72 + (i % 2) * 0.1, 0.02, 8, 110).rotateX(Math.PI / 2), material);
    scene.add(item);
    return item;
  });

  const halo = glowTexture();
  const random = dice(4);
  const dust = Array.from({ length: 34 }, () => [random(-2.3, 2.3), random(-1.6, 2.6), random(-1.4, 0.6), random(0.03, 0.09)]);
  const points = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(dust.flatMap(([x, y, z]) => [x, y, z]), 3)),
    new THREE.PointsMaterial({ map: halo, color: "#7fc8ff", size: 0.13, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(points);

  const [wanted, spot] = [new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), new THREE.Vector2()];
  let [width, height, ratio, time, scanning, force] = [0, 0, light ? 1 : Math.min(window.devicePixelRatio || 1, 1.75), 0, false, 0];

  function setDark(night) {
    glow.settings(night ? { power: 0.5, floor: 1.05, exposure: 1.05 } : { power: 0.12, floor: 1.4, exposure: 0.98 });
    materials.disc.color.set(night ? "#18235c" : "#dfe6ff");
    materials.beam.opacity = night ? 0.1 : 0.05;
    materials.beam.blending = night ? THREE.AdditiveBlending : THREE.NormalBlending;
    materials.beam.needsUpdate = true;
    points.visible = night;
    draw(0);
  }

  function draw(delta) {
    if (!width) return;
    time += delta;
    const box = canvas.getBoundingClientRect();
    spot.set(THREE.MathUtils.clamp((wanted.x - box.left - box.width / 2) / 500, -1, 1), THREE.MathUtils.clamp((box.top + box.height * 0.4 - wanted.y) / 400, -1, 1));
    mappy.update(time, still ? 1 : delta || 0.0001, spot);
    force += ((scanning ? 1 : 0) - force) * (still ? 1 : Math.min(1, delta * 5));
    rings.forEach((item, i) => {
      const phase = still ? i * 1.2 : time * 1.9 + i * ((Math.PI * 2) / RINGS);
      item.position.y = 0.45 + Math.sin(phase) * 1.75;
      item.rotation.set(Math.sin(phase * 0.7) * 0.09, 0, Math.cos(phase * 0.6) * 0.09);
      item.material.opacity = force * (0.55 + 0.45 * Math.cos(phase));
      item.visible = force > 0.02;
    });
    if (points.visible && delta) {
      const { position } = points.geometry.attributes;
      dust.forEach(([, , , speed], i) => position.setY(i, position.getY(i) > 2.7 ? -1.6 : position.getY(i) + speed * delta * (1 + force * 9)));
      position.needsUpdate = true;
    }
    glow.render([scene], camera);
  }

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    if (!box.width || !box.height) return;
    [width, height] = [box.width, box.height];
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    glow.resize(Math.round(width * ratio), Math.round(height * ratio));
    camera.aspect = width / height;
    const span = Math.tan((camera.fov * Math.PI) / 360) * 2;
    const distance = Math.max(5.35 / span, 4.5 / (span * camera.aspect));
    camera.position.set(0, 0.45 + distance * 0.14, distance);
    camera.lookAt(at(0, 0, 0.3));
    camera.updateProjectionMatrix();
    draw(0);
  }

  let [frame, last, playing, slow, counted] = [0, 0, false, 0, 0];
  function tick(now) {
    if (!playing) return;
    frame = requestAnimationFrame(tick);
    const passed = (now - last) / 1000;
    last = now;
    draw(Math.min(0.05, passed));
    counted += 1;
    if (passed > 0.034) slow += 1;
    if (counted === 60) {
      if (slow > 30 && (ratio > 1 || glow.active)) {
        if (ratio > 1) ratio = 1;
        else glow.active = false;
        resize();
      }
      [slow, counted] = [0, 0];
    }
  }
  const move = (event) => {
    wanted.set(event.clientX, event.clientY);
    if (still) draw(0);
  };
  window.addEventListener("pointermove", move, { passive: true });
  const watch = new ResizeObserver(resize);
  watch.observe(canvas.parentElement);
  resize();
  setDark(dark);

  return {
    setDark,
    setMood(mood, side) {
      mappy.setMood(mood, side);
      if (still) draw(0);
    },
    setScanning(on) {
      scanning = on;
      if (still) draw(0);
    },
    play(on) {
      if (still || on === playing) return;
      playing = on;
      last = performance.now();
      if (on) frame = requestAnimationFrame(tick);
      else cancelAnimationFrame(frame);
    },
    dispose() {
      this.play(false);
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      scene.traverse((item) => { item.geometry?.dispose(); item.material?.dispose(); });
      glow.dispose();
      halo.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
