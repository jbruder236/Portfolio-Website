import * as T from "../../web/vendor/three.module.min.js";
import { batch, group, seed, vec } from "../arcade/parts.js";
import { sections } from "./terrain.js";
import { dryland } from "./brush.js";
import { noise } from "./terrain.js";
import { ledge, pillar, sculpt, strata } from "./outcrops.js";

const { cos, sin, abs } = Math;
const { lerp } = T.MathUtils;
const spire = [
  [0, 0],
  [0, 1.44],
  [0.16, 1.21],
  [0.251, 1.07],
  [0.268, 0.944],
  [0.351, 0.99],
  [0.493, 0.802],
  [0.653, 0.731],
  [0.74, 0.759],
  [0.816, 0.832],
  [0.946, 0.763],
  [0.984, 0.617],
  [1, 0.37],
  [1, 0],
];
const foot = [
  [0, 0.99],
  [0.294, 1.03],
  [0.584, 0.83],
  [0.672, 0.781],
  [0.747, 0.73],
  [0.826, 0.58],
  [0.922, 0.413],
  [1, 0],
];

function bridge(stone, mat) {
  // Follow the arch from one foot to the other in the XY plane. The
  // asymmetric span thins toward the keystone and thickens at each pier.
  const samples = [
    [-5.81, -2.11, -15.61, 2.48],
    [-6.48, 1.39, -15.07, 1.52],
    [-6.02, 3.61, -15.32, 0.944],
    [-5.82, 5.58, -15.68, 0.906],
    [-5.19, 6.85, -16.42, 0.809],
    [-3.109, 7.627, -16.9, 0.836],
    [-0.86, 7.319, -17.37, 1.071],
    [0.783, 6.208, -17.4, 1.208],
    [1.342, 4.78, -17.12, 1.41],
    [1.652, 3.37, -16.42, 1.595],
    [1.893, 1.69, -16.19, 2.039],
    [2.613, -2.2, -16.45, 3.073],
  ];
  const curve = new T.CatmullRomCurve3(samples.map(([x, y, z]) => vec(x, y, z)));
  const width = samples.map((p) => p[3]);
  const rings = 187,
    origin = [],
    normal = [],
    radius = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings,
      s = t * (width.length - 1),
      k = Math.min(width.length - 2, Math.floor(s));
    origin.push(curve.getPoint(t));
    const dir = curve.getTangent(t);
    normal.push(vec(dir.y, -dir.x, 0).normalize());
    radius.push(lerp(width[k], width[k + 1], s - k));
  }
  sculpt(stone, mat, rings, 62, (t, a) => {
    const j = Math.round(t * rings),
      p = origin[j],
      n = normal[j];
    const c = cos(a),
      b = sin(a);
    const weather = noise(c * 2.31 + t * 21.07, b * 3.13 + t * 11.13);
    const cracks = noise(c * 7.389 + t * 51.26, b * 9.82 + t * 19.48);
    const wave = noise(t * 59.153, 2.3 * cos(a));
    const r = radius[j] * (0.72 + weather * 0.379 + cracks * 0.143 + 0.139 * (wave - 0.5));
    const s = Math.sign(c) * abs(c) ** 0.731 * r;
    return [p.x + s * n.x, p.y + s * n.y, p.z + Math.sign(b) * abs(b) ** 0.816 * r * 1.336];
  });
}

function balanced(stone, mat, x, z, s) {
  const f = (ox, y, oz, w, h, d, profile, tilt = 0) =>
    pillar(stone, mat, x + ox * s, y * s, z + oz * s, w * s, h * s, d * s, profile, 0.847, tilt);
  f(0, -3.32, 0, 8.82, 5.53, 6.08, foot);
  f(
    0,
    0.532,
    0,
    2.22,
    5.671,
    1.811,
    [
      [0, 0.93],
      [0.082, 0.879],
      [0.161, 0.921],
      [0.215, 0.95],
      [0.251, 0.939],
      [0.312, 0.822],
      [0.331, 0.923],
      [0.546, 0.714],
      [0.761, 0.559],
      [0.808, 0.467],
      [0.89, 0.297],
      [0.946, 0.265],
      [1, 0.272],
    ],
    0.093,
  );
  f(
    0.03,
    5.957,
    0.013,
    1.853,
    3.91,
    1.848,
    [
      [0, 0.282],
      [0.086, 0.409],
      [0.154, 0.718],
      [0.283, 0.929],
      [0.474, 1.063],
      [0.728, 0.843, 0.14],
      [0.869, 0.609, 0.201],
      [0.984, 0.287, 0.249],
      [1, 0, 0.392],
    ],
    0.239,
  );
  f(2.31, 0.36, -1.49, 1.44, 4.507, 1.842, spire, -0.051);
  f(3.76, 0.56, -2.32, 0.882, 2.857, 1.689, spire);
}
export function sandstone(scene, u, slow) {
  const root = group(scene),
    stone = group(root),
    mat = strata(u),
    rand = seed(4927);
  bridge(stone, mat);
  pillar(stone, mat, -2.49, -4.693, -16.17, 14.49, 5.786, 8.84, foot, 0.766, 0.006, 58);
  pillar(stone, mat, -6.868, -3.41, -15.23, 4.194, 5.927, 3.965, foot, 0.811, -0.066);
  pillar(stone, mat, 3.499, -1.582, -16.816, 1.919, 5.412, 2.23, spire, 0.772, 0.068);
  balanced(stone, mat, 8.211, -22.711, 0.912);
  pillar(stone, mat, 8.181, -3.85, -22.19, 7.514, 4.174, 7.237, ledge, 0.661, 0.019);
  for (let j = 0; j < 54; j++) {
    const x = (rand() - 0.537) * 21,
      z = -8.39 - rand() * 5.67;
    const w = 0.321 + rand() ** 2 * 1.79;
    pillar(
      stone,
      mat,
      x,
      -3.216,
      z,
      w,
      1.53 + rand() * 2.184,
      w * (0.98 + rand()),
      ledge,
      0.584,
      0.27 * rand(),
      13,
    );
  }
  // Out along the road the towers break into smaller eroded fingers.
  for (let i = 0; i < 19; i++) {
    const a = 1.022 + (4.467 * i) / 19 + 0.172 * rand();
    const d = 22.91 + rand() * 36.89;
    const x = sin(a) * d,
      z = -cos(a) * d;
    const h = 5.329 + rand() ** 1.03 * 14.14;
    const w = 3 + rand() * 4.437;
    pillar(stone, mat, x, -5.87, z, w * 2.417, h * 0.392 + 4.568, w * 2.771, foot, 0.691, 0.088, 19);
    for (let j = 0; j < (slow ? 2 : 5); j++) {
      const wide = rand();
      pillar(
        stone,
        mat,
        x + w * (rand() - 0.5) * 1.98,
        -3.22,
        z + w * (rand() - 0.52) * 1.763,
        w * (0.216 + 0.389 * wide),
        3 + h * (0.443 + 0.636 * rand()),
        w * (0.328 + rand() * 0.571),
        wide > 0.76 ? ledge : spire,
        0.458 + 0.343 * rand(),
        0.139 * (rand() - 0.59),
        15,
      );
    }
  }
  batch(stone, "red rock");
  stone.traverse((obj) => obj.layers.enable(2));
  for (const side of [...stone.children]) sections(scene, side, 18);
  dryland(root);
  return root;
}
