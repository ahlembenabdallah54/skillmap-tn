// KIMO in real time: the same body as the Blender model (web/art/kimo.py), with eyes that move.
import * as THREE from "three";
import { at, ball, cylinder, merge, paint, ring, softBlock, tube } from "./kit.js";

const WHITE = "#f7f8ff", LAVENDER = "#b7a4ff", BLUE = "#4f8cff", GLASS = "#0d1534", MINT = "#43f0b8", LIGHT = "#bff3ff";
// Surface of the visor: the face is slightly round
const onFace = (x, z, lift = 0) => at(x, -1.07 - lift + 0.34 * x * x + 0.3 * z * z, z);

export function createKimo() {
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
  const bend = [at(-0.1, 0, 0.84), at(-0.1, 0, 1.16), at(0.24, 0, 1.5), at(0.42, 0, 1.5)];
  mesh([
    paint(softBlock([0, 0, 0], [1.12, 0.92, 0.84], 2.75), WHITE),
    paint(softBlock([0, -0.1, -0.02], [1.0, 0.852, 0.7], 2.8), LAVENDER),
    paint(softBlock([0, -0.165, -0.02], [0.93, 0.835, 0.62], 2.8), GLASS),
    ...[-1, 1].flatMap((side) => [
      paint(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 32).rotateZ(Math.PI / 2).translate(side * 1.12, 0, 0), BLUE),
      paint(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 32).rotateZ(Math.PI / 2).translate(side * 1.235, 0, 0), LAVENDER),
    ]),
    paint(cylinder(-0.1, 0, 0.83, 0.17, 0.12), LAVENDER),
    paint(tube(bend, 0.062, { smooth: false }), BLUE),
    paint(ball(-0.1, 0, 1.16, 0.062), BLUE), paint(ball(0.24, 0, 1.5, 0.062), BLUE),
  ], coat, head);
  mesh(ball(0.52, 0, 1.5, 0.17), mint, head);

  // Two sets of eyes: open ones that look around, and happy ones
  const open = [-1, 1].map((side) => {
    const eye = mesh(new THREE.SphereGeometry(1, 24, 16).scale(0.13, 0.19, 0.05), eyeLight, head);
    eye.userData.home = side * 0.37;
    return eye;
  });
  const happy = mesh([-0.37, 0.37].map((x) => tube(
    Array.from({ length: 11 }, (_, i) => (i - 5) * 0.034).map((dx) => onFace(x + dx, -0.06 + 0.17 * (1 - (dx / 0.17) ** 2))), 0.046, { steps: 24 })), eyeLight, head);
  mesh(tube(Array.from({ length: 9 }, (_, i) => (i - 4) * 0.047).map((dx) => onFace(dx, -0.31 + 0.11 * (dx / 0.19) ** 2)), 0.035, { steps: 24 }), eyeLight, head);

  const arm = (points) => {
    const group = new THREE.Group();
    const [shoulder, elbow, hand] = points.map(([x, y, z]) => at(x, y, z - 0.25));
    group.position.copy(shoulder);
    [elbow, hand].forEach((point) => point.sub(shoulder));
    const palm = hand.clone().add(hand.clone().sub(elbow).setLength(0.1));
    const inside = Math.sign(-shoulder.x);
    mesh([
      paint(new THREE.SphereGeometry(0.17, 20, 14), LAVENDER),
      paint(tube([new THREE.Vector3(), elbow, hand], 0.115, { steps: 20, sides: 14 }), WHITE),
      paint(new THREE.SphereGeometry(0.205, 24, 16).translate(palm.x, palm.y, palm.z), BLUE),
      paint(new THREE.SphereGeometry(0.085, 14, 10).translate(palm.x + inside * 0.17, palm.y + 0.09, palm.z), BLUE),
    ], coat, group);
    body.add(group);
    return group;
  };
  const waving = arm([[0.72, 0, 0.05], [1.35, -0.15, 0], [1.42, -0.35, 0.95]]);
  const resting = arm([[-0.72, 0, 0], [-1.15, -0.15, -0.35], [-0.95, -0.5, -0.62]]);

  let nextBlink = 2, wave = 1, smile = 2.4;
  const look = new THREE.Vector2();
  return {
    root,
    greet() { wave = 1; smile = 2.4; },
    /** pointer: where the cursor is, seen from KIMO, from -1 to 1. */
    update(time, delta, pointer) {
      look.lerp(pointer, Math.min(1, delta * 6));
      body.position.y = Math.sin(time * 1.5) * 0.07;
      head.rotation.set(-look.y * 0.16, look.x * 0.32, Math.sin(time * 0.8) * 0.03);
      if (time > nextBlink + 0.16) nextBlink = time + 2.4 + Math.random() * 3.5;
      const lid = time > nextBlink ? Math.max(0.08, Math.abs(1 - (time - nextBlink) / 0.08)) : 1;
      smile = Math.max(0, smile - delta);
      happy.visible = smile > 0;
      open.forEach((eye) => {
        eye.visible = smile <= 0;
        eye.position.copy(onFace(eye.userData.home + look.x * 0.12, 0.02 + look.y * 0.09));
        eye.scale.y = lid;
      });
      // A hello from time to time, not all the time
      wave = Math.max(0, wave - delta / 3.2);
      if (!wave && Math.floor(time) % 14 === 0 && time > 5) wave = 1;
      waving.rotation.z = Math.sin(time * 7) * 0.24 * Math.sin(wave * Math.PI) - 0.06;
      resting.rotation.z = Math.sin(time * 1.5 + 1) * 0.05;
    },
  };
}
