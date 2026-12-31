// Meter-scale construction kit for the garage. Positive z points into the
// garage, positive y is up. Stamp local parts into one static indexed mesh.
import * as T from "./vendor/three.module.min.js";

export const PI = Math.PI,
  TAU = 2 * PI;
export const vec = (x, y, z) => new T.Vector3(x, y, z);
export const paint = {
  plain: 0,
  metal: 1,
  light: 2,
  timber: 3,
  slab: 4,
  lacquer: 5,
  rubber: 6,
  glass: 7,
  cloth: 8,
  peg: 9,
  ply: 10,
  mat: 11,
  road: 12,
  brick: 13,
  siding: 14,
  foliage: 15,
  heater: 16,
  tread: 17,
  leather: 18,
  paper: 19,
  // Atlas tiles from 20 onward.
  stickers: 20,
  monitor: 21,
  plate: 22,
  tape: 23,
  label: 24,
  poster: 25,
  tourerPlate: 26,
  deck: 27,
  tank: 28,
  screen: 29,
  note: 30,
  tools: 31,
  sky: 32,
  tree: 33,
  windshield: 34,
  reflector: 35,
  tailLens: 36,
  porch: 37,
  foam: 38,
  quilt: 39,
  // Optional fourth row in the portfolio's extended atlas.
  pass: 40,
  arch: 41,
  ridge: 42,
  post: 43,
  pi: 44,
  controller: 45,
  soc: 46,
  envelope: 47,
  pixels: 48,
  decal: 49,
  lightbox: 50,
  projector: 51,
  disc: 52,
  livery: 53,
  lens: 54,
};

export function randomSequence(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const axisY = vec(0, 1, 0);
const q = (a) => (a?.isQuaternion ? a : new T.Quaternion().setFromEuler(new T.Euler(...a)));
const identity = new T.Quaternion();
const one = vec(1, 1, 1);
const pos = (v) => (v.isVector3 ? v : vec(...v));
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));

function grid(u, v, fn) {
  const points = [],
    indices = [],
    uv = [];
  for (let j = 0; j <= v; j++) {
    for (let i = 0; i <= u; i++) {
      const [x, y, z, s = i / u, t = j / v] = fn(i / u, j / v);
      points.push(x, y, z);
      uv.push(s, t);
      if (i && j) {
        const k = j * (u + 1) + i;
        indices.push(k - u - 2, k - u - 1, k, k - u - 2, k, k - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Average normals where a cross section closes on itself.
  const { position, normal } = g.attributes;
  for (let j = 0; j <= v; j++) {
    const a = j * (u + 1),
      b = a + u;
    if (
      vec().fromBufferAttribute(position, a).distanceToSquared(vec().fromBufferAttribute(position, b)) > 1e-9
    )
      continue;
    const n = vec().fromBufferAttribute(normal, a).add(vec().fromBufferAttribute(normal, b)).normalize();
    normal.setXYZ(a, n.x, n.y, n.z);
    normal.setXYZ(b, n.x, n.y, n.z);
  }
  return g;
}

// On CPU rasterizers only, use fewer facets and leave subpixel fasteners
// out of the interim mesh while dragging. The same stations and transforms
// drive both meshes. Shadow maps always use the finished geometry.
export function createModel(draft = false) {
  const positions = [],
    normals = [],
    paints = [],
    indices = [],
    uv = [];
  let world = new T.Matrix4();
  const matrix = new T.Matrix4(),
    normal = new T.Matrix3(),
    origin = vec(),
    p = vec(),
    n = vec();
  const screens = {};
  const parts = {};
  function part(name, build) {
    const start = indices.length;
    build();
    parts[name] = { start, end: indices.length };
  }
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, draft ? 8 : 16, draft ? 5 : 10),
    card = new T.PlaneGeometry();
  const cylinders = new Map();
  const unit = new T.BoxGeometry(1, 1, 1, 3, 3, 3);

  function group(at, rotation, build, scale = 1) {
    const parent = world;
    const size = typeof scale === "number" ? vec(scale, scale, scale) : pos(scale);
    world = new T.Matrix4().compose(pos(at), q(rotation), size).premultiply(parent);
    build();
    world = parent;
  }
  function stamp(g, at, size, tint, kind = 0, rotation = identity, bevel = 0) {
    matrix.compose(pos(at), q(rotation), bevel ? one : size).premultiply(world);
    normal.getNormalMatrix(matrix);
    const start = positions.length / 3;
    const { position: coords, normal: axes, uv: tex, paint: ink } = g.attributes;
    const r = tint >> 16,
      green = (tint >> 8) & 255,
      blue = tint & 255;
    for (let i = 0; i < coords.count; i++) {
      p.fromBufferAttribute(coords, i);
      n.fromBufferAttribute(axes, i);
      if (bevel) {
        // Two rings around the perimeter of each panel catch highlights.
        p.multiplyScalar(3);
        const cx = Math.sign(p.x) * (size.x * 0.5 - bevel);
        const cy = Math.sign(p.y) * (size.y * 0.5 - bevel);
        const cz = Math.sign(p.z) * (size.z * 0.5 - bevel);
        n.set(
          Math.round(p.x - clamp(p.x, -0.5, 0.5)),
          Math.round(p.y - clamp(p.y, -0.5, 0.5)),
          Math.round(p.z - clamp(p.z, -0.5, 0.5)),
        ).normalize();
        p.set(cx, cy, cz).addScaledVector(n, bevel);
      }
      p.applyMatrix4(matrix);
      n.applyMatrix3(normal).normalize();
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      if (ink) {
        kind = ink.getW(i);
        paints.push(ink.getX(i), ink.getY(i), ink.getZ(i), kind);
      } else paints.push(r, green, blue, kind);
      if ((kind === paint.tread || kind >= paint.stickers) && tex) uv.push(tex.getX(i), tex.getY(i));
      else uv.push(0, 0);
    }
    const ids = g.index.array;
    for (let i = 0; i < ids.length; i++) indices.push(start + ids[i]);
  }

  function append(geometry) {
    stamp(geometry, origin, one, 0xffffff);
  }
  function box(x, y, z, w, h, d, c, f = 0, rot = identity, b = 0) {
    if (draft) b = 0;
    stamp(b ? unit : cube, vec(x, y, z), vec(w, h, d), c, f, rot, Math.min(b, 0.49 * Math.min(w, h, d)));
  }
  function oval(x, y, z, w, h, d, c, f = 0, rot = identity) {
    stamp(ball, vec(x, y, z), vec(w, h, d), c, f, rot);
  }
  function decal(geometry, tile) {
    stamp(geometry, origin, one, 0xffffff, tile);
  }
  function panel(x, y, z, w, h, tile, rot = identity, c = 0xffffff, screen = null) {
    stamp(card, vec(x, y, z), vec(w, h, 1), c, tile, rot);
    // Keep only the interactive panel transforms. The whole room can
    // still draw as a single mesh, and picks match the actual tilted faces.
    if (tile === paint.monitor) screens.monitor = matrix.clone().invert();
    if (tile === paint.pixels) screens.board = matrix.clone().invert();
    if (screen) screens[screen] = matrix.clone().invert();
  }
  function rod(a, b, r, c = 0x8890a1, f = paint.metal, segments = r > 0.056 ? 24 : r > 0.024 ? 15 : 9) {
    if (draft && r < 0.006) return;
    if (draft) segments = Math.max(5, Math.ceil(segments * 0.45));
    const start = pos(a).clone(),
      end = pos(b);
    const delta = end.clone().sub(start);
    if (!cylinders.has(segments)) cylinders.set(segments, new T.CylinderGeometry(1, 1, 1, segments));
    stamp(
      cylinders.get(segments),
      start.lerp(end, 0.5),
      vec(r, delta.length(), r),
      c,
      f,
      new T.Quaternion().setFromUnitVectors(axisY, delta.normalize()),
    );
  }
  function pipe(points, r, c, f = paint.metal, steps = points.length * 3) {
    if (draft && r < 0.005) return;
    const path = new T.CatmullRomCurve3(points.map(pos));
    stamp(
      new T.TubeGeometry(path, draft ? Math.ceil(steps * 0.38) : steps, r, draft ? 4 : 7),
      origin,
      one,
      c,
      f,
    );
  }
  function ring(x, y, z, r, thickness, c, f = paint.metal, rot = identity, arc = TAU, segments = 32) {
    if (draft && thickness < 0.004) return;
    stamp(
      new T.TorusGeometry(r, thickness, draft ? 4 : 7, draft ? Math.ceil(segments / 2) : segments, arc),
      vec(x, y, z),
      one,
      c,
      f,
      rot,
    );
  }
  function surface(u, v, fn, c, f = 0) {
    if (draft) {
      if (u > 6) u = Math.max(6, Math.ceil(u * 0.46));
      if (v > 6) v = Math.max(6, Math.ceil(v * 0.46));
    }
    stamp(grid(u, v, fn), origin, one, c, f);
  }
  // A curved shell along z, drawn from section stations [z, center y,
  // half width, upper radius, lower radius]. Compound curves let thin seams
  // follow a tank, saddle or fairing instead of crossing it.
  function shell(sections, c, f = paint.lacquer, exponent = 0.78, segments = 24) {
    const path = new T.CatmullRomCurve3(
      sections.map(([z, y, x]) => vec(x, y, z)),
      false,
      "catmullrom",
      0.42,
    );
    const radii = new T.CatmullRomCurve3(
      sections.map((s, i) => vec(s[3], s[4] ?? s[3], i)),
      false,
      "catmullrom",
      0.42,
    );
    const shape = (x) => Math.sign(x) * Math.abs(x) ** exponent;
    function point(a, t) {
      const b = path.getPoint(t),
        r = radii.getPoint(t);
      return [b.x * shape(Math.cos(a)), b.y + shape(Math.sin(a)) * (Math.sin(a) > 0 ? r.x : r.y), b.z];
    }
    surface(segments, (sections.length - 1) * 3, (u, v) => point(u * TAU, v), c, f);
    // Seal both cut profiles using exactly the same rim as the side mesh.
    // A separate fan gives the cut edge a flat normal, even on draft meshes.
    const count = draft && segments > 6 ? Math.max(6, Math.ceil(segments * 0.46)) : segments;
    for (const t of [0, 1]) {
      const centre = path.getPoint(t);
      const cap = new T.CircleGeometry(1, count);
      const positions = cap.attributes.position;
      positions.setXYZ(0, 0, centre.y, centre.z);
      for (let i = 0; i <= count; i++) positions.setXYZ(i + 1, ...point(((t ? 1 : -1) * TAU * i) / count, t));
      cap.computeVertexNormals();
      stamp(cap, origin, one, c, f);
    }
    return point;
  }

  // A soft sleeve follows a gravity-draped centerline. Taper the cuff,
  // bunch the elbow and gather the fabric around the inside of each bend.
  function sleeve(points, radius, tint) {
    const path = new T.CatmullRomCurve3(points.map(pos));
    const steps = 36;
    const frames = path.computeFrenetFrames(steps, false);
    function fold(u, v) {
      const i = Math.round(steps * v),
        t = u * TAU;
      const seam = 0.048 * Math.sin(5 * t + 9 * v) + 0.033 * Math.cos(3 * t - 4 * v);
      const folds =
        (0.026 + 0.094 * Math.exp(-(((v - 0.6) * 5) ** 2))) * Math.sin(v * 55 + 2 * Math.cos(t + v * 9));
      const r = radius * (1.069 - 0.341 * v + seam + folds - 0.09 * Math.cos(25 * v));
      return path
        .getPointAt(v)
        .addScaledVector(frames.normals[i], r * Math.cos(t))
        .addScaledVector(frames.binormals[i], 0.86 * r * Math.sin(t))
        .toArray();
    }
    surface(18, steps, fold, tint, paint.cloth);
    const end = path.getPoint(1),
      dir = path.getTangent(1);
    rod(
      end.clone().addScaledVector(dir, -0.023),
      end.clone().addScaledVector(dir, 0.023),
      radius * 0.668,
      0x292a31,
      paint.cloth,
      17,
    );
    rod(
      end.clone().addScaledVector(dir, 0.022),
      end.clone().addScaledVector(dir, 0.024),
      radius * 0.548,
      0x0e0f14,
      paint.cloth,
      17,
    );
  }
  function finish() {
    const g = new T.BufferGeometry();
    if (Object.keys(screens).length) g.userData.screens = screens;
    if (Object.keys(parts).length) g.userData.parts = parts;
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    g.setAttribute("paint", new T.Uint8BufferAttribute(paints, 4, false));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeBoundingSphere();
    return g;
  }
  return { draft, group, append, box, panel, decal, oval, rod, pipe, ring, surface, shell, sleeve, part, finish };
}
