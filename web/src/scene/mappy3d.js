// Mappy in real time: the same body as the Blender model (web/art/mappy.py), with eyes that move.
import * as THREE from "three";
import { at, ball, cylinder, merge, paint, ring, softBlock, tube } from "./kit.js";

const WHITE = "#f7f8ff", LAVENDER = "#b7a4ff", BLUE = "#4f8cff", GLASS = "#0d1534", MINT = "#43f0b8", LIGHT = "#bff3ff";
// Surface of the visor: the face is slightly round
const onFace = (x, z, lift = 0) => at(x, -1.07 - lift + 0.34 * x * x + 0.3 * z * z, z);

/** Neutral light for Mappy, so that he stays white in a blue night. */
export function lightMappy(scene) {
  const lamp = new THREE.DirectionalLight("#fff3e6", 2.1);
  lamp.position.set(-4, 5, 7);
  const side = new THREE.DirectionalLight("#8fb4ff", 1.6);
  side.position.set(6, 1, 1);
  scene.add(new THREE.HemisphereLight("#eef1ff", "#7d78d8", 1.45), lamp, side);
}

/** city: keep one hand up, as on the home page. */
export function createMappy({ city = false } = {}) {
  const coat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const light = (colour, power) => new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power) });
  const [mint, eyeLight, ringLight] = [light(MINT, 1.7), light(LIGHT, 1.5), light("#5fc8ff", 1.8)];
  const mesh = (parts, material, parent) => {
    const item = new THREE.Mesh(Array.isArray(parts) ? merge(parts) : parts, material);
    parent.add(item);
    return item;
  };

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  mesh([
    paint(softBlock([0, 0, -0.55], [0.74, 0.62, 0.66], 2.5), WHITE),
    paint(softBlock([0, 0, -0.83], [0.7, 0.585, 0.24], 2.7), LAVENDER),
    paint(tube([at(-0.27, -0.625, -0.42), at(-0.04, -0.645, -0.42), at(0.1, -0.64, -0.28), at(0.24, -0.61, -0.28)], 0.038, { smooth: false }), BLUE),
    paint(ball(-0.27, -0.62, -0.42, 0.062), BLUE),
    paint(ring(0, 0, 0.06, 0.4, 0.1), LAVENDER),
    paint(cylinder(0, 0, -1.24, 0.3, 0.16, 0.42), BLUE),
  ], coat, body);
  mesh(ball(0.26, -0.6, -0.28, 0.08), mint, body);
  mesh(ring(0, 0, -1.36, 0.27, 0.05), ringLight, body);

  const head = new THREE.Group();
  head.position.copy(at(0, 0, 0.86));
  body.add(head);
  const bend = [at(0, 0, 0), at(0, 0, 0.32), at(0.34, 0, 0.66), at(0.52, 0, 0.66)];
  mesh([
    paint(softBlock([0, 0, 0], [1.12, 0.92, 0.84], 2.75), WHITE),
    paint(softBlock([0, -0.1, -0.02], [1.0, 0.852, 0.7], 2.8), LAVENDER),
    paint(softBlock([0, -0.165, -0.02], [0.93, 0.835, 0.62], 2.8), GLASS),
    ...[-1, 1].flatMap((side) => [
      paint(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 32).rotateZ(Math.PI / 2).translate(side * 1.12, 0, 0), BLUE),
      paint(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 32).rotateZ(Math.PI / 2).translate(side * 1.235, 0, 0), LAVENDER),
    ]),
    paint(cylinder(-0.1, 0, 0.83, 0.17, 0.12), LAVENDER),
  ], coat, head);
  // The antenna turns around its foot
  const antenna = new THREE.Group();
  antenna.position.copy(at(-0.1, 0, 0.84));
  head.add(antenna);
  mesh([paint(tube(bend, 0.062, { smooth: false }), BLUE), paint(ball(0, 0, 0.32, 0.062), BLUE), paint(ball(0.34, 0, 0.66, 0.062), BLUE)], coat, antenna);
  mesh(ball(0.62, 0, 0.66, 0.17), mint, antenna);

  // Two sets of eyes: open ones that look around, and happy ones
  const open = [-1, 1].map((side) => {
    const eye = mesh(new THREE.SphereGeometry(1, 24, 16).scale(0.13, 0.19, 0.05), eyeLight, head);
    eye.userData.home = side * 0.37;
    return eye;
  });
  const happy = mesh([-0.37, 0.37].map((x) => tube(
    Array.from({ length: 11 }, (_, i) => (i - 5) * 0.034).map((dx) => onFace(x + dx, -0.06 + 0.17 * (1 - (dx / 0.17) ** 2))), 0.046, { steps: 24 })), eyeLight, head);
  const mouth = (curve, z) => mesh(tube(Array.from({ length: 9 }, (_, i) => (i - 4) * 0.047).map((dx) => onFace(dx, z + curve * (dx / 0.19) ** 2)), 0.035, { steps: 24 }), eyeLight, head);
  const [smiling, frowning] = [mouth(0.11, -0.31), mouth(-0.09, -0.23)];
  const brows = mesh([-1, 1].map((side) => tube([onFace(side * 0.22, 0.31), onFace(side * 0.37, 0.29), onFace(side * 0.52, 0.205)], 0.03, { steps: 16 })), eyeLight, head);

  // An arm follows three points: shoulder, elbow, hand. A pose is a place for the elbow and the hand.
  const arm = (side) => {
    const shoulder = at(side * 0.72, 0, -0.22);
    const parts = {
      upper: mesh(paint(new THREE.CylinderGeometry(0.115, 0.115, 1, 18), WHITE), coat, body),
      elbow: mesh(paint(new THREE.SphereGeometry(0.115, 18, 14), WHITE), coat, body),
      lower: mesh(paint(new THREE.CylinderGeometry(0.115, 0.11, 1, 18), WHITE), coat, body),
      hand: mesh([paint(new THREE.SphereGeometry(0.205, 24, 16), BLUE), paint(new THREE.SphereGeometry(0.085, 14, 10).translate(-side * 0.17, 0.09, 0), BLUE)], coat, body),
    };
    mesh(paint(new THREE.SphereGeometry(0.17, 20, 14).translate(...shoulder.toArray()), LAVENDER), coat, body);
    const [elbow, hand] = [new THREE.Vector3(), new THREE.Vector3()];
    const line = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const link = (part, from, to) => {
      line.subVectors(to, from);
      part.position.copy(from).addScaledVector(line, 0.5);
      part.scale.y = line.length();
      part.quaternion.setFromUnitVectors(up, line.normalize());
    };
    return {
      side, elbow, hand,
      /** Go towards a pose; `grip` is the size of the hand. */
      reach(pose, speed, sway, grip) {
        elbow.lerp(line.copy(pose[0]).setX(pose[0].x * side), speed);
        hand.lerp(line.copy(pose[1]).setX(pose[1].x * side + sway), speed);
        parts.elbow.position.copy(elbow);
        parts.hand.position.copy(hand);
        parts.hand.scale.setScalar(THREE.MathUtils.lerp(parts.hand.scale.x, grip, speed));
        link(parts.upper, shoulder, elbow);
        link(parts.lower, elbow, hand);
      },
    };
  };
  const POSES = {                                   // elbow and hand of the right arm; the left one is its mirror
    rest: [at(1.12, -0.15, -0.6), at(0.98, -0.5, -0.92)],
    hello: [at(1.32, -0.15, -0.25), at(1.42, -0.37, 0.72)],
    cover: [at(1.2, -0.95, 0.02), at(0.36, -1.32, 0.9)],
    cheer: [at(1.3, -0.1, 0.2), at(1.42, -0.2, 1.25)],
    low: [at(0.98, -0.2, -0.72), at(0.74, -0.5, -1.14)],
    point: [at(1.3, -0.35, -0.3), at(1.86, -0.62, 0.02)],
    chin: [at(1.12, -0.85, -0.55), at(0.5, -1.18, -0.02)],
  };
  const [right, left] = [arm(1), arm(-1)];

  let nextBlink = 2, wave = 1, smile = 2.4, mood = "idle", since = 0, settled = false, aim = 1;
  const look = new THREE.Vector2();
  const goal = new THREE.Vector2();
  return {
    root,
    greet() { wave = 1; smile = 2.4; },
    /** idle, hello (waves until the next mood), listen, joy (a small hop), explain, think, shy (hands on the eyes), sad or cheer. side: 1 right, -1 left. */
    setMood(next, side = 1) {
      aim = side;
      if (next === mood) return;
      mood = next;
      since = 0;
    },
    /** pointer: where to look, seen from Mappy, from -1 to 1. A long delta goes straight to the pose. */
    update(time, delta, pointer) {
      since += delta;
      const still = delta >= 1;
      const speed = still || !settled ? 1 : Math.min(1, delta * 9);
      settled = true;
      goal.copy(pointer);
      if (mood === "sad") goal.set(still ? 0 : Math.sin(since * 13) * 0.55 * Math.max(0, 1 - since / 0.9), -0.9);
      if (mood === "shy") goal.set(0.12, -0.12);
      if (mood === "cheer") goal.set(0, 0.5);
      if (mood === "explain") goal.set(aim * 0.75, -0.05);
      if (mood === "think") goal.set(0.45, 0.85);
      if (mood === "listen") goal.set(aim * 0.85, -0.12);
      look.lerp(goal, still ? 1 : Math.min(1, delta * (mood === "sad" ? 16 : 6)));
      const jump = mood === "cheer" && !still ? Math.abs(Math.sin(since * 7)) * 0.26
        : mood === "joy" && !still && since < 0.9 ? Math.abs(Math.sin(since * 7)) * 0.14 : 0;
      body.position.y = (still ? 0 : Math.sin(time * 1.5) * 0.07) + jump;
      head.rotation.set(-look.y * 0.16, look.x * 0.32, (still ? 0 : Math.sin(time * 0.8) * 0.03) + (mood === "sad" ? 0.09 : 0));
      antenna.rotation.z = still ? 0 : Math.sin(time * 2.1) * 0.045 - look.x * 0.08 + (mood === "think" ? Math.sin(time * 6) * 0.13 : 0) + (mood === "sad" ? -0.3 * Math.min(1, since * 3) : 0);

      if (time > nextBlink + 0.16) nextBlink = time + 2.4 + Math.random() * 3.5;
      const blinking = time > nextBlink ? Math.max(0.08, Math.abs(1 - (time - nextBlink) / 0.08)) : 1;
      if (!still) smile = Math.max(0, smile - delta);
      happy.visible = mood === "cheer" || mood === "hello" || mood === "joy" || (mood === "idle" && smile > 0);
      open.forEach((eye) => {
        eye.visible = !happy.visible;
        eye.position.copy(onFace(eye.userData.home + look.x * 0.12, 0.02 + look.y * 0.09));
        eye.scale.y = mood === "shy" ? 0.08 : mood === "sad" ? blinking * 0.8 : blinking;
      });
      frowning.visible = brows.visible = mood === "sad";
      smiling.visible = !frowning.visible;

      // A hello from time to time, not all the time
      wave = Math.max(0, wave - delta / 3.2);
      if (!wave && Math.floor(time) % 14 === 0 && time > 5) wave = 1;
      const pose = { shy: "cover", sad: "low", cheer: "cheer" }[mood] ?? "rest";
      const hello = mood === "hello" || (mood === "idle" && (wave > 0 || still || city));
      const swing = still ? 0 : mood === "cheer" ? Math.sin(since * 12) * 0.12 : mood === "hello" ? Math.sin(time * 8) * 0.22 : hello ? Math.sin(time * 7) * 0.24 * Math.sin(wave * Math.PI) : 0;
      const grip = mood === "shy" ? 1.3 : 1;
      const special = mood === "explain" ? "point" : mood === "think" ? "chin" : null;
      right.reach(POSES[special && aim > 0 ? special : hello ? "hello" : pose], speed, swing, grip);
      left.reach(POSES[special && aim < 0 ? special : pose], speed, mood === "cheer" ? -swing : 0, grip);
    },
  };
}
