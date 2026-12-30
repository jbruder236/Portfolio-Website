import * as T from "../../web/vendor/three.module.min.js";

// Mobile rivals and the software-rendered chase view cluster vertices in
// object space. Keep face normals, UVs and paint for hard material seams.
// The original meshes stay untouched for 360° inspection in the showroom.
const levels = new WeakMap(),
  originals = new WeakMap();
function reduce(geometry, cell) {
  const { position } = geometry.attributes;
  const index = geometry.getIndex();
  if (!index || index.count < 160) return geometry;
  const key = cell.toFixed(4);
  const cached = levels.get(geometry) ?? {};
  if (cached[key]) return cached[key];
  const groups = new Map(),
    clusters = new Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const k = Math.round(x / cell) * 1048576 + Math.round(y / cell) * 1024 + Math.round(z / cell);
    let v = groups.get(k);
    if (!v) {
      v = { x: 0, y: 0, z: 0, n: 0 };
      groups.set(k, v);
    }
    v.x += x;
    v.y += y;
    v.z += z;
    v.n++;
    clusters[i] = v;
  }
  const reduced = [],
    used = new Set();
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2);
    if (clusters[a] === clusters[b] || clusters[b] === clusters[c] || clusters[c] === clusters[a]) continue;
    reduced.push(a, b, c);
    used.add(a);
    used.add(b);
    used.add(c);
  }
  const g = new T.BufferGeometry();
  const ids = [...used],
    remap = new Map(ids.map((id, i) => [id, i]));
  for (const [name, attr] of Object.entries(geometry.attributes)) {
    const n = attr.itemSize;
    const data = new attr.array.constructor(used.size * n);
    const copy = new T.BufferAttribute(data, n, attr.normalized);
    ids.forEach((id, i) => {
      if (name === "position") {
        const { x, y, z, n } = clusters[id];
        copy.setXYZ(i, x / n, y / n, z / n);
      } else copy.copyAt(i, attr, id);
    });
    g.setAttribute(name, copy);
  }
  g.setIndex(reduced.map((id) => remap.get(id)));
  cached[key] = g;
  levels.set(geometry, cached);
  return g;
}

export function drivingDetail(model, level) {
  model.root.traverse((o) => {
    if (!o.isMesh) return;
    const original = originals.get(o) ?? o.geometry;
    if (level === 0) {
      o.geometry = original;
      originals.delete(o);
      return;
    }
    originals.set(o, original);
    const cell = model.rider ? 0.017 : 0.028;
    o.geometry = reduce(original, cell * level);
  });
}
