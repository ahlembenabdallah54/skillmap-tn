// The floating city of the home page, in real time (three.js).
// Same plan as the Blender city (web/art/world.py). Each building with an "id" is a door to a profession.
import * as THREE from "three";
import { at, ball, box, cylinder, dice, glowTexture, merge, paint, ring, tube } from "./kit.js";
import { createGlow } from "./glow.js";
import { createMappy, lightMappy } from "./mappy3d.js";

// x, y: place; w, d, h: size; look: shape of the building; light: colour of its edges
export const BUILDINGS = [
  { id: "dome-amber", x: 2.2, y: 0.3, w: 0.66, h: 2.75, look: "round", light: "amber" },
  { id: "dome-blue", x: -1.95, y: 0.55, w: 0.72, h: 2.45, look: "round", light: "blue" },
  { id: "tower", x: 0, y: 0.35, w: 0.92, h: 3.85, look: "tower", light: "cyan" },
  { id: "gate", x: 1.42, y: -0.15, w: 0.7, h: 1.95, look: "steps", light: "cyan" },
  { id: "spire", x: 0.95, y: 0.95, w: 0.6, h: 2.95, look: "steps", light: "violet" },
  { id: "library", x: -0.82, y: 0.85, w: 0.66, h: 3.05, look: "steps", light: "blue" },
  { id: "garden", x: -1.05, y: -0.1, w: 0.74, h: 1.85, look: "garden", light: "mint" },
  { id: "school", x: -2.72, y: -0.15, w: 0.8, h: 1.4, look: "steps", light: "cyan" },
  { id: "works", x: 2.98, y: 0.2, w: 0.66, h: 1.42, look: "steps", light: "blue" },
  { id: "lab", x: -1.75, y: -0.75, w: 0.58, h: 0.95, look: "steps", light: "violet" },
  { id: "station", look: "steps", x: -2.8, y: 0.85, w: 0.6, h: 1.75, light: "violet" },
  { look: "steps", x: 1.75, y: 1.15, w: 0.56, h: 2.2, light: "cyan" },
  { look: "steps", x: 2.35, y: -0.75, w: 0.56, h: 0.8, light: "mint" },
];
export const HUES = { blue: "#2f86ff", cyan: "#22d3ff", mint: "#3df0c0", violet: "#8e6bff", amber: "#ffab3d" };

export const NIGHT = {
  walls: ["#22306e", "#1c2960", "#2a3070", "#1b2859", "#262f6b"], foot: "#0f1638", trim: "#4c63c4", roof: "#1b285f",
  windows: ["#ffa62b", "#ffb83f", "#ffcb63", "#ff9420"], windowPower: 1.3, off: "#121b45", lit: 0.7, edge: 2.3,
  grass: ["#0d5a3f", "#1f8a57"], leaf: ["#0d5232", "#7be05a"], rock: ["#3b3468", "#7d74b4", "#aab6f2"], lip: "#4a56d8", path: "#33439a",
  rail: "#8ea4ff", railLight: 2.2, train: "#eef2ff", sky: "#7f92ff", ground: "#4a3aa8", ambient: 1.0,
  sun: "#c9d4ff", sunPower: 2.5, rim: "#8a55ff", rimPower: 3.4, lamps: 1, glow: { power: 0.34, floor: 1.05, exposure: 1.18 },
};
export const DAY = {
  walls: ["#f3f5ff", "#dfe5ff", "#cfdcff", "#dcd2ff", "#eaf0ff"], foot: "#b9c6f2", trim: "#a9bbf5", roof: "#c3cffb",
  windows: ["#7fa8f0", "#93b8f7", "#6f97e6", "#a4c4fb"], windowPower: 0.95, off: "#aebfee", lit: 0.7, edge: 1,
  grass: ["#5fc79f", "#9be3c4"], leaf: ["#2f9d74", "#7fe0a4"], rock: ["#4b3fa8", "#7a6fd6", "#a99cff"], lip: "#e6e2ff", path: "#dfe6ff",
  rail: "#5a8cf5", railLight: 1, train: "#ffffff", sky: "#dbe6ff", ground: "#a89cf0", ambient: 1.9,
  sun: "#fff4e0", sunPower: 2.5, rim: "#b9a6ff", rimPower: 1.2, lamps: 0.12, glow: { power: 0.12, floor: 1.4, exposure: 0.98 },
};

const outline = (a, r) => r * (1 + 0.05 * Math.sin(2 * a + 0.6) + 0.035 * Math.sin(3 * a + 2.1) + 0.02 * Math.sin(5 * a));
const FLAT = 0.6;
const SIZE = 4;                                     // half width of the island
const RAIL = { a: 3.62, b: 1.98, z: 0.5 };
const railAt = (t) => at(RAIL.a * Math.cos(t * Math.PI * 2), RAIL.b * Math.sin(t * Math.PI * 2) - 0.02, RAIL.z + 0.05 * Math.sin(t * Math.PI * 6));

/** Island: lawn, pale edge, line of light, and a rock cut in facets. */
export function island(R, depth, seed, theme, [ox, oy, oz] = [0, 0, 0]) {
  const random = dice(seed);
  const n = R > 2 ? 110 : 34;
  const point = (i, scale, z, jag = 0) => {
    const a = (i / n) * Math.PI * 2;
    const r = outline(a, R) * scale * (1 + random(-jag, jag));
    return new THREE.Vector3(ox + r * Math.cos(a), oz + z + random(-jag, jag) * R * 0.25, -(oy + r * FLAT * Math.sin(a)));
  };
  const sheet = (levels, colours) => {
    const rows = levels.map(([scale, z, jag, count = n]) => {
      const row = Array.from({ length: n }, (_, i) => point(Math.round((i * count) / n) * (n / count), scale, z, 0));
      if (!jag) return row;
      const shift = Array.from({ length: count + 1 }, () => [random(-jag, jag), random(-jag, jag) * 1.6]);
      return row.map((p, i) => {
        const [grow, up] = shift[Math.round((i * count) / n) % count];
        return new THREE.Vector3(ox + (p.x - ox) * (1 + grow), p.y + up * R * 0.3, -oy + (p.z + oy) * (1 + grow));
      });
    });
    const [spots, paints] = [[], []];
    const add = (p, c) => { spots.push(p.x, p.y, p.z); paints.push(c.r, c.g, c.b); };
    const tints = colours.map((c) => new THREE.Color(c));
    for (let k = 0; k < rows.length - 1; k += 1) {
      for (let i = 0; i < n; i += 1) {
        const j = (i + 1) % n;
        [[k, i], [k + 1, i], [k, j], [k, j], [k + 1, i], [k + 1, j]].forEach(([row, col]) => add(rows[row][col], tints[row]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(paints, 3));
    g.computeVertexNormals();
    return g;
  };
  const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  const [deep, mid, bright] = theme.rock;
  const lawn = sheet([[0.0001, 0], [0.45, 0], [0.75, 0], [0.97, 0], [1, -0.03]], [theme.grass[0], theme.grass[0], mix(...theme.grass, 0.5), theme.grass[1], theme.grass[1]]);
  const lip = sheet([[1, -0.03], [1.012, -0.1], [0.99, -0.17]], [theme.lip, theme.lip, mid]);
  const facets = R > 2 ? 22 : 9;
  const rock = sheet([[0.99, -0.17], [0.88, -0.24 * depth, 0.08, facets], [0.62, -0.5 * depth, 0.16, facets], [0.31, -0.72 * depth, 0.26, facets], [0.0001, -1 * depth]],
    [mix(mid, bright, 0.7), mid, mix(deep, mid, 0.5), mix(deep, mid, 0.25), mix(deep, bright, 0.3)]);
  const edge = tube(Array.from({ length: n }, (_, i) => point(i, 1.012, -0.1)), R > 2 ? 0.018 : 0.012, { closed: true, steps: n * 2, sides: 6 });
  return { lawn, lip, rock, edge };
}

/** One building: walls, coloured lines of light, and the list of its windows. */
export function building(plan, index, theme, random) {
  const { x, y, w, h, look } = plan;
  const wall = theme.walls[index % theme.walls.length];
  const [walls, lines, windows, extras] = [[], [], [], []];
  const block = (z, bw, bd, bh, bevel = 0.025) => walls.push(paint(box(x, y, z + bh / 2, bw, bd, bh, bevel), z < 0.1 ? theme.foot : wall, wall));
  const facade = (z, bw, bd, bh, [sx, sz] = [0.155, 0.215]) => {
    const rows = Math.floor((bh - 0.14) / sz);
    [[bw, 0, -bd / 2, 0], [bd, bw / 2, 0, Math.PI / 2], [bd, -bw / 2, 0, -Math.PI / 2]].forEach(([length, ox, oy, turn]) => {
      const columns = Math.max(1, Math.floor((length - 0.1) / sx));
      for (let c = 0; c < columns; c += 1) {
        const slide = (c - (columns - 1) / 2) * sx;
        for (let r = 0; r < rows; r += 1) {
          windows.push({ p: at(x + ox * 1.004 + (turn ? 0 : slide), y + (turn ? slide : oy - 0.002), z + 0.15 + r * sz), turn, w: sx * 0.56, h: sz * 0.58 });
        }
      }
    });
    // Pilasters and floors give the walls some relief
    for (const sx2 of [-1, 1]) walls.push(paint(box(x + (sx2 * bw) / 2, y - bd / 2, z + bh / 2, 0.035, 0.035, bh, 0), theme.trim));
  };
  const cornice = (z, bw, bd) => {
    lines.push(plain(box(x, y, z, bw + 0.035, bd + 0.035, 0.032, 0)));
    walls.push(paint(box(x, y, z + 0.04, bw + 0.05, bd + 0.05, 0.045, 0.01), theme.trim));
  };
  const mast = (z, height, ox = 0) => {
    walls.push(paint(cylinder(x + ox, y, z + height / 2, 0.014, height, 0.008, 8), theme.trim));
    lines.push(plain(ball(x + ox, y, z + height, 0.036, 12)));
  };

  if (look === "round") {
    const r = w / 2;
    walls.push(paint(cylinder(x, y, h / 2, r, h, r, 48), theme.foot, wall));
    for (let k = 0; k < Math.floor(h / 0.235); k += 1) extras.push(plain(ring(x, y, 0.2 + k * 0.235, r + 0.008, 0.019, 56)));
    for (let k = 0; k < Math.floor(h / 0.235) - 1; k += 1) {
      for (let c = 0; c < 9; c += 1) {
        const a = (c / 8 - 0.5) * Math.PI * 0.86;
        windows.push({ p: at(x + Math.sin(a) * (r + 0.004), y - Math.cos(a) * (r + 0.004), 0.318 + k * 0.235), turn: a, w: 0.07, h: 0.12, dim: 0.4 });
      }
    }
    lines.push(plain(ring(x, y, h, r + 0.02, 0.026, 56)));
    walls.push(paint(cylinder(x, y, h - 0.02, r + 0.03, 0.06, r + 0.03, 48), theme.trim));
  } else if (look === "tower") {
    block(0, w, w * 0.82, h * 0.72);
    facade(0, w, w * 0.82, h * 0.72, [0.15, 0.2]);
    cornice(h * 0.72, w, w * 0.82);
    block(h * 0.72, w * 0.72, w * 0.62, h * 0.3);
    facade(h * 0.74, w * 0.72, w * 0.62, h * 0.29, [0.15, 0.2]);
    cornice(h * 1.02, w * 0.72, w * 0.62);
    for (const side of [-1, 1]) {
      lines.push(plain(box(x + side * w * 0.5, y - w * 0.41, h * 0.36, 0.04, 0.03, h * 0.72, 0)));
      lines.push(plain(box(x + side * w * 0.36, y - w * 0.31, h * 0.87, 0.04, 0.03, h * 0.3, 0)));
    }
    mast(h * 1.03, 0.52, -0.16);
    // The route of the logo is the crown of the tower
    const top = h * 1.03;
    extras.push(plain(tube([at(x - 0.36, y - 0.18, top + 0.06), at(x - 0.02, y - 0.18, top + 0.06), at(x + 0.24, y - 0.18, top + 0.32), at(x + 0.44, y - 0.18, top + 0.32)], 0.048, { smooth: false })));
  } else {
    const d = w * 0.86;
    const step = look === "garden" ? 0.82 : 0.68;
    block(0, w, d, h * step);
    facade(0, w, d, h * step);
    cornice(h * step, w, d);
    if (look === "garden") {
      block(h * step, w * 0.5, d * 0.5, h * 0.14);
      facade(h * step, w * 0.5, d * 0.5, h * 0.16);
    } else {
      block(h * step, w * 0.7, d * 0.7, h * (1 - step));
      facade(h * step, w * 0.7, d * 0.7, h * (1 - step));
      cornice(h, w * 0.7, d * 0.7);
      mast(h, random(0.28, 0.5), random(-0.1, 0.1));
      walls.push(paint(box(x + 0.1, y, h + 0.08, w * 0.22, d * 0.24, 0.12, 0.01), theme.roof));
    }
  }
  return { walls: merge(walls), lines: merge(lines), windows, extras };
}
const plain = (g) => {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute("uv");
  return flat;
};

/** Small landmarks: school, museum, glass hall, solar roof. */
function landmarks(theme) {
  const [walls, warm, cyan, glass] = [[], [], [], []];
  const wall = theme.walls[2];
  // Museum with columns
  const [mx, my] = [-0.72, -1.0];
  walls.push(paint(box(mx, my, 0.05, 0.86, 0.6, 0.1, 0.01), theme.trim), paint(box(mx, my + 0.06, 0.32, 0.66, 0.4, 0.46, 0.01), theme.foot, wall),
    paint(box(mx, my, 0.58, 0.86, 0.6, 0.06, 0.01), theme.trim));
  const gable = new THREE.Shape([new THREE.Vector2(-0.43, 0), new THREE.Vector2(0.43, 0), new THREE.Vector2(0, 0.2)]);
  walls.push(paint(new THREE.ExtrudeGeometry(gable, { depth: 0.6, bevelEnabled: false }).translate(mx, 0.61, -my - 0.3), wall));
  for (let i = 0; i < 6; i += 1) walls.push(paint(cylinder(mx - 0.35 + i * 0.14, my - 0.25, 0.33, 0.028, 0.46, 0.028, 14), theme.trim));
  for (let i = 0; i < 5; i += 1) warm.push(plain(box(mx - 0.28 + i * 0.14, my - 0.145, 0.3, 0.075, 0.01, 0.32, 0)));
  cyan.push(plain(tube([at(mx - 0.43, my - 0.305, 0.615), at(mx, my - 0.305, 0.815), at(mx + 0.43, my - 0.305, 0.615)], 0.012, { smooth: false })));
  // Glass hall with an arched roof
  const [gx, gy, gr] = [0.72, -1.02, 0.5];
  walls.push(paint(box(gx, gy, 0.03, 1.12, 0.66, 0.06, 0.01), theme.trim));
  const arch = new THREE.CylinderGeometry(gr, gr, 0.58, 40, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.72, 1).translate(gx, 0.36, -gy);
  glass.push(plain(arch), plain(box(gx, gy, 0.21, gr * 2, 0.58, 0.32, 0)));
  warm.push(plain(box(gx, gy + 0.12, 0.22, 0.86, 0.02, 0.26, 0)));
  for (let k = 0; k <= 2; k += 1) {
    const y = gy - 0.29 + k * 0.29;
    cyan.push(plain(tube(Array.from({ length: 17 }, (_, i) => at(gx - gr * Math.cos((i / 16) * Math.PI), y, 0.36 + 0.36 * Math.sin((i / 16) * Math.PI))), 0.011, { steps: 32, sides: 6 })));
  }
  for (let i = 0; i < 6; i += 1) walls.push(paint(box(gx - gr + i * gr * 0.4, gy - 0.29, 0.2, 0.018, 0.018, 0.34, 0), theme.trim));
  for (let i = 0; i < 4; i += 1) walls.push(paint(cylinder(gx - 0.3 + i * 0.2, gy - 0.05, 0.12, 0.028, 0.13, 0.02, 10), theme.roof), paint(ball(gx - 0.3 + i * 0.2, gy - 0.05, 0.22, 0.032, 10), theme.roof));
  // Solar panels
  const [sx, sy] = [2.35, -0.75];
  for (let i = 0; i < 2; i += 1) {
    const panel = new THREE.BoxGeometry(0.22, 0.012, 0.36).rotateX(0.5).translate(sx - 0.13 + i * 0.26, 0.96, -sy + 0.02);
    walls.push(paint(panel, "#1c55c8", "#3f8dff"));
  }
  // Graduation cap of the school, a sign made of light
  const [cx, cy, cz] = [-2.72, -0.51, 0.66];
  walls.push(paint(box(cx, cy + 0.01, cz, 0.5, 0.03, 0.4, 0.01), theme.foot));
  const cap = [[-0.17, 0.05], [0, 0.13], [0.17, 0.05], [0, -0.03], [-0.17, 0.05]].map(([dx, dz]) => at(cx + dx * 1.15, cy - 0.03, cz + dz * 1.15));
  const base = [[-0.1, 0.01], [-0.1, -0.08], [0, -0.12], [0.1, -0.08], [0.1, 0.01]].map(([dx, dz]) => at(cx + dx * 1.15, cy - 0.03, cz + dz * 1.15));
  cyan.push(plain(tube(cap, 0.012, { smooth: false })), plain(tube(base, 0.012, { smooth: false })), plain(tube([at(cx + 0.17, cy - 0.025, cz + 0.05), at(cx + 0.17, cy - 0.025, cz - 0.07)], 0.01, { smooth: false })));
  return { walls: merge(walls), warm: merge(warm), cyan: merge(cyan), glass: merge(glass) };
}

/** Crown of leaves: a few rough balls, darker below. */
export function treeShape(seed, [low, high]) {
  const random = dice(seed);
  const leaves = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const r = i === 5 ? 0.13 : random(0.09, 0.12);
    const g = new THREE.IcosahedronGeometry(r, 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k += 1) {
      const bump = 1 + 0.09 * Math.sin(p.getX(k) * 70 + i) * Math.cos(p.getY(k) * 64 + p.getZ(k) * 58);
      p.setXYZ(k, p.getX(k) * bump, p.getY(k) * bump, p.getZ(k) * bump);
    }
    g.computeVertexNormals();
    leaves.push(plain(i === 5 ? g.translate(0, 0.3, 0) : g.translate(Math.cos(a) * 0.1, 0.21 + random(-0.02, 0.03), Math.sin(a) * 0.1)));
  }
  return merge([paint(merge(leaves), low, high), paint(new THREE.CylinderGeometry(0.018, 0.028, 0.16, 8).translate(0, 0.08, 0), "#3b2c55")]);
}

/** All the windows in one drawing. */
export function drawWindows(windows, theme, random) {
  const pane = new THREE.PlaneGeometry(1, 1);
  const panes = new THREE.InstancedMesh(pane, new THREE.MeshBasicMaterial(), windows.length);
  const frames = new THREE.InstancedMesh(pane, new THREE.MeshStandardMaterial({ color: theme.trim, roughness: 0.5 }), windows.length);
  const [matrix, turn, size, front] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const up = new THREE.Vector3(0, 1, 0);
  const tints = theme.windows.map((c) => new THREE.Color(c));
  const off = new THREE.Color(theme.off);
  const glass = new THREE.Color();
  const setWindow = (i, lit, level = 1) => {
    const strength = (0.72 + ((i * 37) % 10) / 18) * theme.windowPower * (windows[i].dim ?? 1);
    panes.setColorAt(i, glass.copy(off).lerp(lit ? tints[(i * 7) % tints.length].clone().multiplyScalar(strength) : off, level));
    windows[i].lit = lit;
  };
  windows.forEach((item, i) => {
    turn.setFromAxisAngle(up, item.turn);
    front.set(0, 0, 1).applyQuaternion(turn);
    const p = item.p.clone();
    frames.setMatrixAt(i, matrix.compose(p.addScaledVector(front, 0.003), turn, size.set(item.w * 1.3, item.h * 1.2, 1)));
    panes.setMatrixAt(i, matrix.compose(p.addScaledVector(front, 0.004), turn, size.set(item.w, item.h, 1)));
    setWindow(i, random() < theme.lit);
  });
  return { panes, frames, setWindow };
}

export function createCity(canvas, { dark, still = false, light = false, onHover, onPick, onMappy, onFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;            // the sun and the buildings do not move
  renderer.info.autoReset = true;
  const glow = createGlow(renderer);
  glow.active = !light;
  const halo = glowTexture();
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 60);
  const stage = new THREE.Group();                  // turns a little with the pointer
  world.add(stage);
  const mappy = createMappy({ city: true });
  mappy.root.scale.setScalar(0.47);
  const front = new THREE.Scene();
  front.add(mappy.root);
  lightMappy(front);
  let city = null;

  function build(theme) {
    const random = dice(12);
    const group = new THREE.Group();
    const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: theme === NIGHT ? 0.25 : 0.05 });
    const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    const facets = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, flatShading: true });
    const shine = (hue, power = theme.edge) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hue).multiplyScalar(power) });
    const add = (geometry, material, parent = group, shadow = true) => {
      const item = new THREE.Mesh(geometry, material);
      item.castShadow = shadow;
      item.receiveShadow = shadow;
      parent.add(item);
      return item;
    };

    // ---------------------------------------------------------------- islands
    const main = island(SIZE, 2.35, 31, theme);
    const isles = [island(0.56, 0.85, 41, theme), island(0.62, 0.95, 42, theme)];
    [[main, group]].concat(isles.map((isle, i) => {
      const parent = new THREE.Group();
      parent.position.copy(i ? at(4.62, 0.5, 1.78) : at(-4.3, 0.5, 1.42));
      parent.userData.home = parent.position.y;
      group.add(parent);
      add(paint(box(0, 0, 0.3, 0.27, 0.27, 0.6), theme.foot, theme.walls[0]), solid, parent);
      return [isle, parent];
    })).forEach(([isle, parent]) => {
      add(isle.lawn, matte, parent);
      add(isle.lip, matte, parent);
      add(isle.rock, facets, parent, false);
      add(isle.edge, shine(HUES.cyan, theme.edge * 0.8), parent, false);
    });
    const satellites = group.children.filter((item) => item.isGroup);

    // ---------------------------------------------------------------- buildings
    const windows = [];
    const towers = [];
    const golden = [];
    BUILDINGS.forEach((plan, i) => {
      const parts = building(plan, i, theme, random);
      const parent = new THREE.Group();
      group.add(parent);
      const walls = add(parts.walls, solid.clone(), parent);
      const edges = shine(HUES[plan.light]);
      add(parts.lines, edges, parent, false);
      windows.push(...parts.windows);
      if (plan.look === "round") {
        golden.push(...parts.extras);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(plan.w / 2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).translate(plan.x, plan.h, -plan.y),
          new THREE.MeshPhysicalMaterial({ color: plan.light === "amber" ? "#ffb45a" : "#2f7dff", emissive: plan.light === "amber" ? "#ff9226" : "#1257ff",
            emissiveIntensity: theme === NIGHT ? 0.55 : 0.12, roughness: 0.2, clearcoat: 1 }));
        parent.add(dome);
        if (plan.light === "blue") {
          const net = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(plan.w / 2 + 0.006, 2));
          const spots = net.attributes.position;
          const kept = [];
          for (let k = 0; k < spots.count; k += 2) if (spots.getY(k) > -0.02 && spots.getY(k + 1) > -0.02) for (const q of [k, k + 1]) kept.push(spots.getX(q), spots.getY(q), spots.getZ(q));
          const frame = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(kept, 3)),
            new THREE.LineBasicMaterial({ color: new THREE.Color("#7fd4ff").multiplyScalar(theme === NIGHT ? 1.3 : 1) }));
          frame.position.copy(at(plan.x, plan.y, plan.h));
          parent.add(frame);
        }
      }
      if (plan.look === "tower") {
        add(merge(parts.extras), shine(HUES.blue, theme.edge * 0.75), parent, false);
        add(ball(plan.x + 0.5, plan.y - 0.18, plan.h * 1.03 + 0.32, 0.115), shine(HUES.mint, theme === NIGHT ? 1.7 : 1), parent, false);
      }
      const area = new THREE.Mesh(new THREE.BoxGeometry(plan.w * 1.06, plan.h * 1.08, plan.w).translate(plan.x, plan.h * 0.54, -plan.y), new THREE.MeshBasicMaterial({ visible: false }));
      area.userData.id = plan.id;
      parent.add(area);
      towers.push({ plan, walls: walls.material, edges, edgeColour: edges.color.clone(), area, power: 0 });
    });
    add(merge(golden), shine("#ffb84a", theme === NIGHT ? 1.7 : 0.95), group, false);

    const sights = landmarks(theme);
    add(sights.walls, solid);
    add(sights.warm, shine("#ffbe5c", theme === NIGHT ? 1.7 : 1), group, false);
    add(sights.cyan, shine(HUES.cyan), group, false);
    add(sights.glass, new THREE.MeshPhysicalMaterial({ color: "#7fd0ff", transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), group, false);

    // ---------------------------------------------------------------- windows: one drawing for all of them
    const { panes, frames, setWindow } = drawWindows(windows, theme, random);
    group.add(frames, panes);

    // ---------------------------------------------------------------- metro
    const loop = new THREE.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => railAt(i / 64)), true);
    add(new THREE.TubeGeometry(loop, 260, 0.055, 10, true), new THREE.MeshStandardMaterial({ color: theme.rail, roughness: 0.3, metalness: 0.5 }));
    const beam = Array.from({ length: 64 }, (_, i) => railAt(i / 64).multiply(new THREE.Vector3(1.014, 1, 1.024)).add(new THREE.Vector3(0, -0.02, 0)));
    add(tube(beam, 0.017, { closed: true, steps: 260, sides: 6 }), shine(HUES.blue, theme.railLight), group, false);
    const pillars = [];
    for (let i = 0; i < 18; i += 1) {
      const p = railAt((i + 0.5) / 18);
      pillars.push(paint(cylinder(p.x, -p.z, p.y / 2 - 0.03, 0.036, p.y, 0.05, 12), theme.trim, theme.rail));
    }
    add(merge(pillars), solid);
    const cars = Array.from({ length: 5 }, (_, i) => {
      const car = new THREE.Group();
      const end = i === 0 ? 1 : i === 4 ? -1 : 0;
      add(paint(box(0, 0, 0, 0.5, 0.25, 0.25, 0.085), "#b9c4ff", theme.train), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 0.7 }), car);
      add(box(end * -0.02, 0, 0.035, 0.42, 0.262, 0.085, 0.01), shine("#ffc65f", theme === NIGHT ? 1.6 : 0.9), car, false);
      add(box(0, 0, -0.07, 0.47, 0.264, 0.018, 0), shine(HUES.cyan, theme.edge * 0.6), car, false);
      group.add(car);
      return car;
    });

    // ---------------------------------------------------------------- trees and lamps
    const busy = (x, y) => BUILDINGS.some((b) => Math.abs(b.x - x) < b.w / 2 + 0.12 && Math.abs(b.y - y) < b.w / 2 + 0.12)
      || (Math.abs(x + 0.72) < 0.55 && Math.abs(y + 1.0) < 0.45) || (Math.abs(x - 0.72) < 0.7 && Math.abs(y + 1.02) < 0.45);
    const spots = [];
    for (let tries = 0; tries < 900 && spots.length < 92; tries += 1) {
      const a = random(0, Math.PI * 2);
      const q = Math.sqrt(random(0.1, 0.9));
      const [x, y] = [outline(a, SIZE) * q * Math.cos(a), outline(a, SIZE) * FLAT * q * Math.sin(a)];
      if (!busy(x, y) && spots.every((s) => Math.hypot(s[0] - x, s[1] - y) > 0.24)) spots.push([x, y, y < -0.9 ? random(0.65, 0.95) : random(0.85, 1.5), random(0, 6)]);
    }
    const garden = BUILDINGS.find((b) => b.look === "garden");
    const roof = [[-0.24, -0.2], [0.24, -0.22], [0.27, 0.15], [-0.27, 0.14], [0, -0.26]].map(([dx, dy], i) => [garden.x + dx, garden.y + dy, 0.62 + i * 0.05, i, garden.h * 0.82 + 0.05]);
    const forest = [...spots, ...roof];
    const [matrix, turn, size, up, glass] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Color()];
    [treeShape(5, theme.leaf), treeShape(9, theme.leaf)].forEach((shape, kind) => {
      const own = forest.filter((_, i) => i % 2 === kind);
      const trees = new THREE.InstancedMesh(shape, matte, own.length);
      own.forEach(([x, y, s, spin, z = 0], i) => {
        trees.setMatrixAt(i, matrix.compose(at(x, y, z - 0.01), turn.setFromAxisAngle(up, spin), size.set(s, s * 1.08, s)));
        trees.setColorAt(i, glass.setHSL(0.4, 0.15, 0.62 + ((i * 13) % 10) / 26));
      });
      trees.castShadow = true;
      trees.receiveShadow = true;
      group.add(trees);
    });
    isles.forEach((_, i) => {
      const tree = add(treeShape(5, theme.leaf), matte, satellites[i]);
      tree.position.copy(at(0.3, -0.1, 0));
    });
    const poles = [], bulbs = [], lights = [];
    [[-3.2, -1.15], [-2.25, -1.55], [-1.25, -1.72], [-0.1, -1.55], [1.4, -1.62], [2.5, -1.5], [3.35, -0.95], [3.7, 0.1], [-3.75, -0.2], [-1.42, -0.5], [0.05, -0.75], [1.75, -1.05]].forEach(([x, y]) => {
      poles.push(paint(cylinder(x, y, 0.17, 0.012, 0.34, 0.012, 8), theme.trim));
      bulbs.push(plain(ball(x, y, 0.36, 0.036, 12)));
      lights.push(x, 0.34, -y, x, 0.03, -y - 0.03);
    });
    add(merge(poles), solid);
    add(merge(bulbs), shine("#ffcf7a", theme === NIGHT ? 2.6 : 1), group, false);
    const lampLight = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lights, 3)),
      new THREE.PointsMaterial({ map: halo, color: "#ff9d3d", size: 1.05, transparent: true, opacity: 0.5 * theme.lamps, depthWrite: false, blending: THREE.AdditiveBlending }));
    group.add(lampLight);

    // ---------------------------------------------------------------- light
    group.add(new THREE.HemisphereLight(theme.sky, theme.ground, theme.ambient));
    const sun = new THREE.DirectionalLight(theme.sun, theme.sunPower);
    sun.position.set(-5, 8, 6.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5, bottom: -4, near: 1, far: 22 });
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 3;
    const rim = new THREE.DirectionalLight(theme.rim, theme.rimPower);
    rim.position.set(6, 3, -5);
    const below = new THREE.DirectionalLight("#8f7dff", theme === NIGHT ? 1.7 : 0.3);
    below.position.set(4.5, -3, 4);
    group.add(sun, sun.target, rim, rim.target, below, below.target);
    const warm = [[-2.2, -1.35], [0, -1.6], [2.3, -1.45]].map(([x, y]) => {
      const lamp = new THREE.PointLight("#ff9a3c", 2.6 * theme.lamps, 2.6, 1.6);
      lamp.position.copy(at(x, y, 0.55));
      group.add(lamp);
      return lamp;
    });
    const under = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: "#2748ff", transparent: true, opacity: theme === NIGHT ? 0.5 : 0.16, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    under.scale.set(11, 5.4, 1);
    under.position.set(0, -0.9, -3.2);
    under.renderOrder = -1;
    under.visible = theme === NIGHT;
    group.add(under);

    stage.add(group);
    renderer.shadowMap.needsUpdate = true;
    glow.settings(theme.glow);
    return { group, theme, towers, windows, panes, setWindow, loop, cars, satellites, under, warm, tracks: windows.map((_, i) => i) };
  }

  function drop(group) {
    stage.remove(group);
    group.traverse((item) => {
      item.geometry?.dispose();
      item.material?.dispose();
      item.dispose?.();
    });
  }

  // ------------------------------------------------------------------ pointer
  const pointer = new THREE.Vector2(0, 0);
  const wanted = new THREE.Vector2(0, 0);
  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector2();
  let hovered = null;
  let active = null;
  function under(event) {
    const box = canvas.getBoundingClientRect();
    spot.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(spot, camera);
    if (ray.intersectObject(mappy.root, true).length) return "mappy";
    return ray.intersectObjects(city.towers.map((tower) => tower.area))[0]?.object.userData.id ?? null;
  }
  const move = (event) => {
    wanted.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2);
    if (still) draw(0);
  };
  const enter = (event) => {
    if (event.pointerType !== "mouse") return;      // a finger does not hover
    const id = under(event);
    if (id === hovered) return;
    hovered = id;
    canvas.style.cursor = id ? "pointer" : "";
    if (id === "mappy") { mappy.greet(); onMappy?.(false); }
    onHover?.(id === "mappy" ? null : id);
  };
  const leave = () => { hovered = null; canvas.style.cursor = ""; onHover?.(null); };
  const press = (event) => {
    const id = under(event);
    if (id === "mappy") { mappy.greet(); onMappy?.(true); } else if (id) onPick?.(id, event.pointerType || "mouse");
  };
  window.addEventListener("pointermove", move, { passive: true });
  canvas.addEventListener("pointermove", enter);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("click", press);

  // ------------------------------------------------------------------ size: the whole island always fits
  let ratio = 1;
  let width = 0, height = 0;
  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    if (!box.width || !box.height) return;
    [width, height] = [box.width, box.height];
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    glow.resize(Math.round(width * ratio), Math.round(height * ratio));
    camera.aspect = width / height;
    const span = Math.tan((camera.fov * Math.PI) / 360) * 2;
    const distance = Math.max(7.35 / span, 10.5 / (span * camera.aspect));
    camera.position.set(0, 1.1 + distance * 0.31, distance * 0.951);
    camera.lookAt(0, 1.12, 0);
    camera.updateProjectionMatrix();
    const narrow = camera.aspect < 1.25;
    mappy.root.position.copy(at(narrow ? -3.2 : -3.42, -3.0, narrow ? -0.35 : 0.1));
    draw(0);
  }

  // ------------------------------------------------------------------ one image
  const place = new THREE.Vector3();
  const mappyTop = new THREE.Vector3();
  const project = (point) => {
    place.copy(point).project(camera);
    return [((place.x + 1) / 2) * width, ((1 - place.y) / 2) * height];
  };
  let time = 0;
  function draw(delta) {
    if (!city || !width) return;
    time += delta;
    pointer.lerp(wanted, still ? 1 : Math.min(1, delta * 3));
    stage.rotation.set(-pointer.y * 0.035, pointer.x * 0.085, 0);
    stage.position.y = still ? 0 : Math.sin(time * 0.6) * 0.06;
    city.satellites.forEach((isle, i) => { isle.position.y = isle.userData.home + Math.sin(time * 0.8 + i * 2.4) * 0.09; });
    city.cars.forEach((car, i) => {
      const t = (0.735 + time * 0.0125 - i * 0.0265 + 1) % 1;
      const [here, ahead] = [city.loop.getPointAt(t), city.loop.getTangentAt(t)];
      car.position.copy(here).y += 0.19;
      car.rotation.y = Math.atan2(-ahead.z, ahead.x);
    });
    city.towers.forEach((tower) => {
      const goal = tower.plan.id && tower.plan.id === active ? 1 : 0;
      if (tower.power === goal && !goal) return;
      tower.power += (goal - tower.power) * (delta ? Math.min(1, delta * 8) : 1);
      if (tower.power < 0.01) tower.power = 0;
      const beat = 1 + 0.12 * Math.sin(time * 3);
      tower.walls.emissive.set(HUES[tower.plan.light]);
      tower.walls.emissiveIntensity = tower.power * (city.theme === NIGHT ? 0.32 : 0.16) * beat;
      tower.edges.color.copy(tower.edgeColour).multiplyScalar(1 + tower.power * 0.7 * beat);
    });
    if (delta) {
      // From time to time, somebody switches a light on or off
      if (Math.random() < delta * 5) {
        const i = Math.floor(Math.random() * city.windows.length);
        city.setWindow(i, city.windows[i].lit ? Math.random() < 0.35 : Math.random() < 0.85);
        city.panes.instanceColor.needsUpdate = true;
      }
      city.under.material.opacity = (city.theme === NIGHT ? 0.5 : 0.16) * (1 + 0.14 * Math.sin(time * 0.7));
      city.warm.forEach((lamp, i) => { lamp.intensity = 2.6 * city.theme.lamps * (1 + 0.1 * Math.sin(time * 1.3 + i * 2)); });
    }
    const [kx, ky] = project(mappyTop.copy(mappy.root.position).add(new THREE.Vector3(0, 0.35, 0)));
    const box = canvas.getBoundingClientRect();
    const [px, py] = [((wanted.x + 1) / 2) * window.innerWidth - box.left - kx, ((1 - wanted.y) / 2) * window.innerHeight - box.top - ky];
    spot.set(THREE.MathUtils.clamp(px / 420, -1, 1), THREE.MathUtils.clamp(-py / 320, -1, 1));
    mappy.update(time, still ? 1 : delta || 0.0001, spot);
    glow.render([world, front], camera);
    stage.updateMatrixWorld();
    onFrame?.({
      marks: BUILDINGS.filter((plan) => plan.id).map((plan) => [plan.id, ...project(stage.localToWorld(mappyTop.copy(at(plan.x, plan.y - plan.w * 0.3, plan.h * (plan.look === "round" ? 1.07 : 0.93)))))]),
      mappy: project(mappyTop.copy(mappy.root.position).add(new THREE.Vector3(0.05, 1.28, 0))),
      width, height,
    });
  }

  // ------------------------------------------------------------------ loop, with less detail when the computer is slow
  let frame = 0, last = 0, playing = false, slow = 0, counted = 0;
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

  ratio = light ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
  city = build(dark ? NIGHT : DAY);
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
      if (theme === city.theme) return;
      drop(city.group);
      city = build(theme);
      draw(0);
    },
    setActive(id) {
      active = id;
      if (still) draw(0);
    },
    dispose() {
      this.play(false);
      playing = false;
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointermove", enter);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", press);
      drop(city.group);
      glow.dispose();
      halo.dispose();
      renderer.dispose();
    },
  };
}
