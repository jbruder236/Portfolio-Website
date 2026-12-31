import * as T from "../../web/vendor/three.module.min.js";
import { mesh, half } from "../arcade/parts.js";

export function roundedPath(path, cx, cy, w, h, r) {
  const a = w / 2 - r,
    b = h / 2 - r;
  path.moveTo(cx + a + r, cy + b);
  for (let i = 0; i < 4; i++)
    path.absarc(
      cx + (i === 0 || i === 3 ? a : -a),
      cy + (i < 2 ? b : -b),
      r,
      half * i,
      half * (i + 1),
      false,
    );
  path.closePath();
  return path;
}
// Sweep a series of rounded rectangles. Each section gives full width,
// height, corner radius and depth. Local +Z faces the viewer. The same
// continuous surface can roll over a window lip or into a pressed basin.
export function pressing(sections, close = true, steps = 7, flats = 1) {
  const position = [],
    uv = [],
    index = [];
  const stride = 4 * (steps + flats);
  const [width, height] = sections[0];
  for (const [row, [w, h, radius, z]] of sections.entries()) {
    const r = Math.min(radius, Math.min(w, h) * 0.499);
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner === 0 || corner === 3 ? 1 : -1) * (w / 2 - r);
      const cy = (corner < 2 ? 1 : -1) * (h / 2 - r);
      for (let i = 0; i <= steps; i++) {
        const t = (corner + i / steps) * half;
        const x = cx + r * Math.cos(t),
          y = cy + r * Math.sin(t);
        position.push(x, y, z);
        uv.push(0.5 + x / width, 0.5 + y / height);
      }
      // Straight spans need their own vertices when the panel is crowned.
      for (let j = 1; j < flats; j++) {
        const f = 1 - (2 * j) / flats;
        const x = corner % 2 ? (Math.sign(cx) * w) / 2 : cx * f;
        const y = corner % 2 ? cy * f : (Math.sign(cy) * h) / 2;
        position.push(x, y, z);
        uv.push(0.5 + x / width, 0.5 + y / height);
      }
    }
    if (!row) continue;
    for (let i = 0; i < stride; i++) {
      const a = (row - 1) * stride + i,
        b = (row - 1) * stride + ((i + 1) % stride);
      index.push(a, b, b + stride, a, b + stride, a + stride);
    }
  }
  if (close) {
    const end = position.length / 3;
    position.push(0, 0, sections.at(-1)[3]);
    uv.push(0.5, 0.5);
    for (let i = 0; i < stride; i++) index.push(end, end - stride + i, end - stride + ((i + 1) % stride));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

export function trim(parent, material, sections, close, steps, flats) {
  return mesh(parent, material, pressing(sections, close, steps, flats));
}

export function pane(parent, material, w, h, r, z) {
  return trim(parent, material, [[w, h, r, z]]);
}
