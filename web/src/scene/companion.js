// Mappy alone, in a small transparent drawing. Light enough to stand beside a map or a list.
import * as THREE from "three";
import { createMappy, lightMappy } from "./mappy3d.js";

export function createCompanion(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const mappy = createMappy();
  scene.add(mappy.root);
  lightMappy(scene);
  const camera = new THREE.PerspectiveCamera(20, 1, 1, 40);
  const [wanted, spot] = [new THREE.Vector2(), new THREE.Vector2()];
  let [frame, last, playing, time] = [0, 0, false, 0];

  function draw(delta) {
    time += delta;
    const box = canvas.getBoundingClientRect();
    spot.set(THREE.MathUtils.clamp((wanted.x - box.left - box.width / 2) / 500, -1, 1),
      THREE.MathUtils.clamp((box.top + box.height * 0.4 - wanted.y) / 400, -1, 1));
    mappy.update(time, still ? 1 : delta || 0.0001, spot);
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas.parentElement;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const distance = 4.5 / (Math.tan(Math.PI / 18) * 2 * Math.min(1, camera.aspect));
    camera.position.set(0, 0.55 + distance * 0.05, distance);
    camera.lookAt(0, 0.55, 0);
    camera.updateProjectionMatrix();
    draw(0);
  }
  const move = (event) => {
    wanted.set(event.clientX, event.clientY);
    if (still) draw(0);
  };
  const tick = (now) => {
    if (!playing) return;
    frame = requestAnimationFrame(tick);
    draw(Math.min(0.05, (now - last) / 1000));
    last = now;
  };
  wanted.set(window.innerWidth / 2, window.innerHeight / 2);
  window.addEventListener("pointermove", move, { passive: true });
  const watch = new ResizeObserver(resize);
  watch.observe(canvas.parentElement);
  resize();
  return {
    setMood(mood, side) {
      mappy.setMood(mood, side);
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
      renderer.dispose();
      renderer.forceContextLoss();                  // the browser only allows a few drawings at a time
    },
  };
}
