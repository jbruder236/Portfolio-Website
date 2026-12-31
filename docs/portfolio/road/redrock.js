import * as T from "../../web/vendor/three.module.min.js";
import { batch, group, mesh, seed, vec } from "../arcade/parts.js";
import { sections, noise } from "./terrain.js";
import { dryland } from "./brush.js";
import { ledge, pillar, sculpt, shelf, strata } from "./outcrops.js";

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

// Sweep between separate profiles of the two outlines. This preserves the
// narrow waist on the left and the heavy, stepped foot on the right without
// a tube folding over itself on the tight inside turn at the crown.
// Each row is [outer x, outer y, inner x, inner y, depth, half thickness].
const arch = [
  [-7.383, -1.1, -4.297, -0.955, -16.79, 1.813],
  [-6.684, 1.413, -4.634, 1.136, -16.796, 1.36],
  [-6.287, 1.973, -4.679, 1.848, -16.71, 1.209],
  [-6.038, 2.424, -4.74, 2.276, -16.595, 1.125],
  [-5.877, 3.011, -5.074, 3.139, -16.519, 0.792],
  [-5.779, 3.334, -4.947, 3.465, -16.465, 0.708],
  [-5.83, 3.467, -4.736, 3.691, -16.411, 0.871],
  [-5.748, 4.419, -4.362, 4.437, -16.486, 1.003],
  [-5.771, 5.283, -4.18, 5.108, -16.51, 1.019],
  [-5.574, 6.071, -4.011, 5.311, -16.363, 1.208],
  [-5.019, 7.381, -3.685, 5.753, -16.277, 1.46],
  [-4.716, 7.996, -3.323, 6.101, -16.281, 1.665],
  [-4.257, 8.215, -3.095, 6.128, -16.311, 1.663],
  [-2.64, 8.141, -2.873, 6.034, -16.238, 1.623],
  [-1.703, 7.988, -2.513, 5.667, -16.116, 1.759],
  [-1.416, 7.525, -2.27, 5.315, -15.963, 1.927],
  [-0.951, 7.033, -2.086, 5.046, -15.895, 1.871],
  [-0.278, 6.012, -1.635, 4.428, -15.74, 1.964],
  [0.289, 5.328, -1.31, 3.606, -15.465, 2.14],
  [0.774, 4.223, -1.176, 3.077, -15.29, 2.216],
  [1.329, 3.671, -1.249, 2.616, -15.009, 2.21],
  [1.751, 2.929, -1.169, 2.224, -14.806, 2.365],
  [2.073, 2.034, -1.263, 1.491, -14.382, 2.563],
  [2.421, 1.001, -1.465, 0.881, -14.184, 2.994],
  [2.849, -0.379, -1.532, -0.157, -14.018, 3.217],
  [3.674, -1.845, -1.919, -1.7, -13.998, 3.393],
];
export function bridge(stone, mat) {
  const profile = (offset) =>
    new T.CatmullRomCurve3(
      arch.map((row) => vec(row[offset], row[offset + 1], row[4])),
      false,
      "catmullrom",
      0.412,
    );
  const outside = profile(0),
    inside = profile(2);
  const count = 159;
  const span = Array.from({ length: count + 1 }, (_, j) => {
    const s = j / count,
      k = s * (arch.length - 1),
      i = Math.min(arch.length - 2, Math.floor(k));
    return { a: outside.getPoint(s), b: inside.getPoint(s), radius: lerp(arch[i][5], arch[i + 1][5], k - i) };
  });
  return sculpt(stone, mat, count, 48, (t, theta) => {
    const { a, b, radius } = span[Math.round(t * count)];
    const c = cos(theta),
      s = sin(theta);
    const f = 0.5 + 0.5 * Math.sign(c) * abs(c) ** 0.682;
    const r = Math.sign(s) * abs(s) ** 0.746;
    const base = lerp(a.y, b.y, f);
    const bed = noise(base * 4.894 + t * 4.722, 2.612 + c * 0.4) - 0.45;
    const crag = noise(c * 2.829 + t * 19.164, s * 3.612 + t * 8.957) - 0.5;
    const chip = noise(c * 11.71 + t * 42.411, s * 13.281 + t * 13.412) - 0.5;
    const crack = Math.exp(-(((base + crag * 0.194 - 1.736) * 13) ** 2));
    const weather = 0.136 * bed + 0.201 * crag + 0.063 * chip - 0.141 * crack;
    return [
      lerp(a.x, b.x, f) + c * weather + 0.134 * s * crag,
      base + 0.193 * crag + 0.085 * chip + 0.05 * bed + 0.063 * s,
      a.z + r * radius * (1 + weather),
    ];
  });
}
function capstone(stone, mat) {
  const brim = [
    [0, 0],
    [0.031, 0.818],
    [0.284, 0.923],
    [0.446, 0.972],
    [0.564, 0.944],
    [0.68, 1.008],
    [0.953, 0.969],
    [1, 0],
  ];
  pillar(stone, mat, -3.149, 7.957, -16.326, 1.812, 0.517, 1.673, brim, 0.434, -0.376, 32);
  pillar(stone, mat, -3.451, 7.842, -16.283, 1.494, 0.211, 1.697, brim, 0.429, -0.469, 22);
  // Thin lips where the broad pier meets the sloping slickrock.
  pillar(stone, mat, 0.545, 0.407, -14.63, 2.207, 0.663, 3.261, brim, 0.533, -0.209, 26);
  pillar(stone, mat, 0.587, 0.055, -14.436, 2.476, 0.569, 3.301, brim, 0.459, -0.188, 25);
  pillar(stone, mat, -5.557, 0.786, -16.59, 1.009, 0.817, 1.582, ledge, 0.56, 0.024, 24);
}

// Slickrock benches ramp up from the sage at the lip of the overlook.
// A continuous upper surface hides the intersections between buried feet.
function slickrock(x, z) {
  const { smoothstep } = T.MathUtils;
  const swale = 0.73 * noise(0.16 * x, z * 0.139) + 0.24 * noise(0.564 * x, 0.711 * z);
  const rib = z + 0.461 * noise(0.461 * x, 0.342 * z) - 0.22 * x;
  const seam = (t) => smoothstep(t, -0.116, 0.15);
  const ledges = 0.134 * seam(-rib - 8.7) + 0.222 * seam(-rib - 11.1) + 0.277 * seam(-rib - 14.48);
  const flow = 0.147 * sin(0.83 * rib) + 0.057 * sin(2.476 * rib);
  const ramp = 1.148 + flow + ledges * 0.54 + swale * 0.48 - 0.051 * abs(x + 3.813) - 0.068 * abs(z + 16.567);
  const shoulder = (1 - smoothstep(-z, 18.811, 23.652)) * (1 - smoothstep(abs(x + 1), 9.1, 14));
  return lerp(-3.649, lerp(-0.732, ramp, smoothstep(-z, 4.785, 13.164)), shoulder);
}

function terrace(parent, material) {
  const geo = new T.PlaneGeometry(1, 1, 114, 72);
  const p = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = uv.getX(i) * 28 - 15,
      z = -4.723 - 19.064 * uv.getY(i);
    p.setXYZ(i, x, slickrock(x, z), z);
  }
  geo.computeVertexNormals();
  mesh(parent, material, geo);
  // Flakes of the same bedding break away along the two outer seams.
  const rand = seed(2116);
  for (const [cx, cz] of [
    [-6.13, -9.45],
    [-4.46, -7.81],
    [1.606, -8.72],
    [4.27, -10.053],
    [6.28, -7.733],
  ]) {
    for (let j = 0; j < 4; j++) {
      const w = 0.18 + rand() ** 2 * 0.625,
        x = cx + rand() * 2.416 - 1.203,
        z = cz + rand() * 1.542 - 0.904;
      const y = slickrock(x, z) + w * (0.092 + 0.113 * rand());
      shelf(
        parent,
        material,
        x,
        y,
        z,
        w,
        0.479 + w * 0.064,
        w * (0.27 + rand() * 0.45),
        -0.095 + rand() * 0.183,
      );
    }
  }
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
    1.286,
    4.315,
    1.475,
    [
      [0, 0.282],
      [0.086, 0.409],
      [0.157, 0.64, -0.062],
      [0.263, 0.973, -0.145],
      [0.378, 1.08, -0.052],
      [0.537, 1.045, 0.112],
      [0.71, 0.885, 0.324],
      [0.916, 0.61, 0.516],
      [0.983, 0.312, 0.673],
      [1, 0, 0.731],
    ],
    0.068,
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
  capstone(stone, mat);
  terrace(stone, mat);
  pillar(stone, mat, -2.49, -5.456, -16.17, 14.49, 5.786, 8.84, foot, 0.766, 0.006, 58);
  pillar(stone, mat, -6.206, -4.063, -16.31, 4.057, 5.121, 3.97, foot, 0.811, -0.066);
  pillar(stone, mat, 2.633, -2.27, -16.629, 2.023, 4.353, 2.652, foot, 0.541, 0.057);
  balanced(stone, mat, 8.211, -22.711, 0.912);
  pillar(stone, mat, 8.181, -3.85, -22.19, 7.514, 4.174, 7.237, ledge, 0.661, 0.019);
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
