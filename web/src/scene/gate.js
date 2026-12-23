// The scene of the login pages: Mappy in front of a small piece of the city. He reacts to the form.
import * as THREE from "three";
import { at, ball, box, dice, glowTexture, merge, paint, ring } from "./kit.js";
import { BUILDINGS, building, DAY, drawWindows, HUES, island, NIGHT, treeShape } from "./city.js";
import { createGlow } from "./glow.js";
import { createMappy, lightMappy } from "./mappy3d.js";

const TOWN = [
  { ...BUILDINGS.find((plan) => plan.look === "tower"), x: 0.95, y: 0.95, w: 0.74, h: 3.05 },
  { ...BUILDINGS.find((plan) => plan.id === "dome-blue"), x: -1.45, y: 0.7, w: 0.62, h: 2.25 },
  { ...BUILDINGS.find((plan) => plan.id === "dome-amber"), x: 1.85, y: 0.45, w: 0.56, h: 1.95 },
  { look: "steps", light: "violet", x: -0.65, y: 1.05, w: 0.62, h: 2.65 },
  { look: "steps", light: "cyan", x: -2.1, y: 0.2, w: 0.56, h: 1.25 },
  { look: "garden", light: "mint", x: 2.3, y: -0.15, w: 0.5, h: 0.95 },
];

export function createGate(canvas, { dark, still = false, light = false, compact = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const glow = createGlow(renderer);
  glow.active = !light;
  const halo = glowTexture();
  const [world, front] = [new THREE.Scene(), new THREE.Scene()];
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 60);
  const stage = new THREE.Group();
  world.add(stage);
  const mappy = createMappy();
  front.add(mappy.root);
  lightMappy(front);
  let town = null;

  function build(theme) {
    const random = dice(7);
    const group = new THREE.Group();
    const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: theme === NIGHT ? 0.25 : 0.05 });
    const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    const facets = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, flatShading: true });
    const shine = (hue, power = theme.edge) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hue).multiplyScalar(power) });
    const add = (geometry, material, shadow = true) => {
      const item = new THREE.Mesh(geometry, material);
      item.castShadow = shadow;
      item.receiveShadow = shadow;
      group.add(item);
      return item;
    };
    const isle = island(2.95, 1.75, 17, theme);
    add(isle.lawn, matte);
    add(isle.lip, matte);
    add(isle.rock, facets, false);
    add(isle.edge, shine(HUES.cyan, theme.edge * 0.8), false);
    // Round platform of Mappy, like a metro stop
    add(paint(new THREE.CylinderGeometry(0.98, 1.06, 0.1, 64).translate(0, 0.05, 1.02), theme.foot, theme.path), solid);
    add(ring(0, -1.02, 0.1, 0.98, 0.022, 96), shine(HUES.mint, theme === NIGHT ? 1.7 : 1), false);
    add(ring(0, -1.02, 0.105, 0.66, 0.01, 96), shine(HUES.cyan, theme.edge * 0.6), false);

    const windows = [];
    TOWN.forEach((plan, i) => {
      const parts = building(plan, i, theme, random);
      add(parts.walls, solid);
      add(parts.lines, shine(HUES[plan.light]), false);
      windows.push(...parts.windows);
      if (plan.look === "round") {
        add(merge(parts.extras), shine("#ffb84a", theme === NIGHT ? 1.7 : 0.95), false);
        const amber = plan.light === "amber";
        add(new THREE.SphereGeometry(plan.w / 2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).translate(plan.x, plan.h, -plan.y), new THREE.MeshPhysicalMaterial({
          color: amber ? "#ffb45a" : "#2f7dff", emissive: amber ? "#ff9226" : "#1257ff", emissiveIntensity: theme === NIGHT ? 0.55 : 0.12, roughness: 0.2, clearcoat: 1 }));
      }
      if (plan.look === "tower") {
        add(merge(parts.extras), shine(HUES.blue, theme.edge * 0.75), false);
        add(ball(plan.x + 0.5, plan.y - 0.18, plan.h * 1.03 + 0.32, 0.115), shine(HUES.mint, theme === NIGHT ? 1.7 : 1), false);
      }
    });
    const { panes, frames, setWindow } = drawWindows(windows, theme, random);
    group.add(frames, panes);

    [[-2.45, -0.45, 1.2], [-1.85, -0.75, 1], [-1.35, -1.15, 0.85], [2.5, -0.55, 0.9], [1.85, -0.85, 1.1], [1.35, -1.2, 0.8], [-2.6, 0.45, 1.3], [2.6, 0.5, 1.3], [-0.05, 1.45, 1.4], [-1.0, 0.1, 1], [1.45, -0.1, 1]].forEach(([x, y, size], i) => {
      const tree = add(treeShape(i % 2 ? 5 : 9, theme.leaf), matte);
      tree.position.copy(at(x, y, 0));
      tree.scale.setScalar(size);
      tree.rotation.y = i;
    });
    add(paint(box(-2.1, 0.2, 1.3, 0.3, 0.3, 0.08), theme.roof), solid);

    group.add(new THREE.HemisphereLight(theme.sky, theme.ground, theme.ambient));
    const sun = new THREE.DirectionalLight(theme.sun, theme.sunPower);
    sun.position.set(-4, 7, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 4, bottom: -3, near: 1, far: 20 });
    sun.shadow.normalBias = 0.03;
    const rim = new THREE.DirectionalLight(theme.rim, theme.rimPower);
    rim.position.set(6, 3, -5);
    const below = new THREE.DirectionalLight("#8f7dff", theme === NIGHT ? 1.7 : 0.3);
    below.position.set(4.5, -3, 4);
    const lamp = new THREE.PointLight(HUES.mint, theme === NIGHT ? 3 : 0, 3, 1.6);
    lamp.position.set(0, 0.6, 1.5);
    group.add(sun, sun.target, rim, rim.target, below, below.target, lamp);
    const under = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: "#2f4dff", transparent: true, opacity: 0.5, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    under.scale.set(8.6, 6.4, 1);
    under.position.set(0, 0.8, -3);
    under.renderOrder = -1;
    under.visible = theme === NIGHT;
    group.add(under);
    stage.add(group);
    renderer.shadowMap.needsUpdate = true;
    glow.settings(theme.glow);
    return { group, theme, windows, panes, setWindow };
  }
  function drop(group) {
    stage.remove(group);
    group.traverse((item) => {
      item.geometry?.dispose();
      item.material?.dispose();
      item.dispose?.();
    });
  }

  const wanted = new THREE.Vector2();               // pointer in the page, from -1 to 1
  const pointer = new THREE.Vector2();
  const spot = new THREE.Vector2();
  const face = new THREE.Vector3();
  let target = null;                                // element that Mappy looks at, instead of the pointer
  let [width, height, ratio, time] = [0, 0, light ? 1 : Math.min(window.devicePixelRatio || 1, 1.75), 0];

  function draw(delta) {
    if (!width) return;
    time += delta;
    pointer.lerp(wanted, still ? 1 : Math.min(1, delta * 3));
    stage.rotation.set(-pointer.y * 0.03, pointer.x * 0.09, 0);
    const float = still ? 0 : Math.sin(time * 0.7) * 0.06;
    stage.position.y = float;
    mappy.root.position.set(pointer.x * 0.05, (compact ? 1.02 : 1.26) + float, 1.3);

    face.copy(mappy.root.position).setY(mappy.root.position.y + 0.6).project(camera);
    const frame = canvas.getBoundingClientRect();
    const [x, y] = [frame.left + ((face.x + 1) / 2) * width, frame.top + ((1 - face.y) / 2) * height];
    let [tx, ty] = [((wanted.x + 1) / 2) * window.innerWidth, ((1 - wanted.y) / 2) * window.innerHeight];
    if (target?.element.isConnected) {
      const goal = target.element.getBoundingClientRect();
      [tx, ty] = [goal.left + goal.width * target.along, goal.top + goal.height / 2];
    }
    spot.set(THREE.MathUtils.clamp((tx - x) / 420, -1, 1), THREE.MathUtils.clamp((y - ty) / 320, -1, 1));
    mappy.update(time, still ? 1 : delta || 0.0001, spot);
    if (delta && Math.random() < delta * 2) {
      const i = Math.floor(Math.random() * town.windows.length);
      town.setWindow(i, town.windows[i].lit ? Math.random() < 0.35 : Math.random() < 0.85);
      town.panes.instanceColor.needsUpdate = true;
    }
    glow.render([world, front], camera);
  }

  function resize() {
    const frame = canvas.parentElement.getBoundingClientRect();
    if (!frame.width || !frame.height) return;
    [width, height] = [frame.width, frame.height];
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    glow.resize(Math.round(width * ratio), Math.round(height * ratio));
    camera.aspect = width / height;
    const span = Math.tan((camera.fov * Math.PI) / 360) * 2;
    const [tall, wide, middle] = compact ? [3.55, 4.4, 1.3] : [5.5, 6.6, 1.0];
    const distance = Math.max(tall / span, wide / (span * camera.aspect)) + 0.8;
    camera.position.set(0, middle + distance * 0.13, distance * 0.99);
    camera.lookAt(0, middle, 0);
    camera.updateProjectionMatrix();
    draw(0);
  }

  const move = (event) => {
    wanted.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2);
    if (still) draw(0);
  };
  window.addEventListener("pointermove", move, { passive: true });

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

  mappy.root.scale.setScalar(compact ? 0.74 : 0.84);
  town = build(dark ? NIGHT : DAY);
  const watch = new ResizeObserver(resize);
  watch.observe(canvas.parentElement);
  resize();
  return {
    play(on) {
      if (still || on === playing) return;
      playing = on;
      last = performance.now();
      if (on) frame = requestAnimationFrame(tick);
      else cancelAnimationFrame(frame);
    },
    setDark(next) {
      const theme = next ? NIGHT : DAY;
      if (theme === town.theme) return;
      drop(town.group);
      town = build(theme);
      draw(0);
    },
    setMood(mood) {
      mappy.setMood(mood);
      if (still) draw(0);
    },
    /** Element to look at, and how far along it, from 0 to 1. null: follow the pointer. */
    lookAt(element, along = 0.3) {
      target = element ? { element, along } : null;
      if (still) draw(0);
    },
    dispose() {
      this.play(false);
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      drop(town.group);
      glow.dispose();
      halo.dispose();
      renderer.dispose();
    },
  };
}
