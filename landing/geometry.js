// The mesh maths behind the live node tree. Each function mirrors the
// Sverchok node named above it, reduced to the options the page uses.

const TAU = Math.PI * 2;
const DEGREES = Math.PI / 180;

// Number Range, in Float + Count mode
export function numberRange(start, stop, count) {
  if (count < 2) return [start];
  const step = (stop - start) / (count - 1);
  return Array.from({ length: count }, (_, i) => start + step * i);
}

// Line along X, centred on the origin
export function line(count, step) {
  const offset = (count - 1) * step / 2;
  return Array.from({ length: count }, (_, i) => [i * step - offset, 0, 0]);
}

// Cylinder without caps. Twist is in degrees, bottom to top.
export function cylinder({ radiusTop, radiusBottom, parallels, meridians, height, twist }) {
  const verts = [];
  const polygons = [];

  for (let p = 0; p < parallels; p++) {
    const t = p / (parallels - 1);
    const radius = radiusBottom + (radiusTop - radiusBottom) * t;
    for (let m = 0; m < meridians; m++) {
      const angle = TAU * m / meridians + twist * DEGREES * t;
      verts.push([radius * Math.cos(angle), radius * Math.sin(angle), height * t]);
    }
  }

  for (let p = 0; p < parallels - 1; p++) {
    for (let m = 0; m < meridians; m++) {
      const next = (m + 1) % meridians;
      const row = p * meridians;
      polygons.push([row + m, row + next, row + meridians + next, row + meridians + m]);
    }
  }
  return { verts, polygons };
}

// Inset Special in Center mode, with Make Inner switched off:
// every polygon becomes a frame around a hole.
export function insetSpecial(mesh, inset, distance) {
  if (inset <= 0) return mesh;
  const verts = [...mesh.verts];
  const polygons = [];

  for (const polygon of mesh.polygons) {
    const corners = polygon.map(i => mesh.verts[i]);
    const centre = average(corners);
    const normal = faceNormal(corners);
    const first = verts.length;

    for (const corner of corners) {
      verts.push(corner.map((c, k) => c + (centre[k] - c) * inset + normal[k] * distance));
    }
    polygon.forEach((vertex, i) => {
      const j = (i + 1) % polygon.length;
      polygons.push([vertex, polygon[j], first + j, first + i]);
    });
  }
  return { verts, polygons };
}

export function average(points) {
  return [0, 1, 2].map(k => points.reduce((sum, p) => sum + p[k], 0) / points.length);
}

// Normal from the diagonals, which stays stable on twisted quads
export function faceNormal([a, b, c, d]) {
  const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n) || 1;
  return n.map(x => x / length);
}
