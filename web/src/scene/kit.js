// Shapes shared by the city and Mappy. Same conventions as web/art: x right, y away from the viewer, z up.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const at = (x, y, z) => new THREE.Vector3(x, z, -y);

/** Repeatable random numbers: the city is the same at each visit. */
export function dice(seed) {
  let state = seed;
  return (from = 0, to = 1) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return from + (state / 4294967296) * (to - from);
  };
}

const plain = (geometry) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute("uv");
  return g;
};

/** Paint a geometry: one colour, or a gradient from its bottom to its top. */
export function paint(geometry, bottom, top = bottom) {
  const g = plain(geometry);
  const { position } = g.attributes;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  const [a, b, c] = [new THREE.Color(bottom), new THREE.Color(top), new THREE.Color()];
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    c.lerpColors(a, b, (position.getY(i) - min.y) / (max.y - min.y || 1)).toArray(colours, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return g;
}

export const merge = (parts) => mergeGeometries(parts, false);

export function box(x, y, z, w, d, h, bevel = 0.02) {
  const g = bevel ? new RoundedBoxGeometry(w, h, d, 2, Math.min(bevel, w / 2.1, d / 2.1, h / 2.1)) : new THREE.BoxGeometry(w, h, d);
  return g.translate(x, z, -y);
}
export const cylinder = (x, y, z, r, h, top = r, sides = 32) => new THREE.CylinderGeometry(top, r, h, sides).translate(x, z, -y);
export const ring = (x, y, z, r, thick, sides = 48) => new THREE.TorusGeometry(r, thick, 8, sides).rotateX(Math.PI / 2).translate(x, z, -y);
export const ball = (x, y, z, r, detail = 24) => new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7)).translate(x, z, -y);

export function tube(points, r, { smooth = true, closed = false, steps = 60, sides = 10 } = {}) {
  let curve;
  if (smooth) curve = new THREE.CatmullRomCurve3(points, closed);
  else {
    curve = new THREE.CurvePath();
    points.slice(1).forEach((point, i) => curve.add(new THREE.LineCurve3(points[i], point)));
  }
  return new THREE.TubeGeometry(curve, steps, r, sides, closed);
}

/** Rounded block between a ball and a box, as in the 3D model of Mappy. */
export function softBlock([x, y, z], [rx, ry, rz], power) {
  const g = new THREE.SphereGeometry(1, 48, 32);
  const { position } = g.attributes;
  const p = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    p.fromBufferAttribute(position, i);
    const size = (Math.abs(p.x) ** power + Math.abs(p.y) ** power + Math.abs(p.z) ** power) ** (1 / power);
    position.setXYZ(i, (p.x / size) * rx, (p.y / size) * rz, (p.z / size) * ry);
  }
  g.computeVertexNormals();
  return g.translate(x, z, -y);
}

/** Soft round light, drawn once in a canvas. */
export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ink = canvas.getContext("2d");
  const fade = ink.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(255,255,255,1)");
  fade.addColorStop(0.25, "rgba(255,255,255,.45)");
  fade.addColorStop(0.6, "rgba(255,255,255,.1)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  ink.fillStyle = fade;
  ink.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
