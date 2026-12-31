import * as T from "../../web/vendor/three.module.min.js";
import {
  group,
  box,
  batch,
  cylinder,
  disc,
  drawing,
  extrude,
  finish,
  half,
  hose,
  oval,
  plane,
  ring,
  rod,
  shadow,
  turn,
} from "../arcade/parts.js";

// The chassis, cab, cladding and cab-over are independent assemblies. Looking
// at the passenger side, drawing coordinates run from the rear towards +Z.
const sides = [-1, 1];
function profile(parent, m, points, x, depth, bevel = 0.0) {
  const piece = extrude(parent, m, points, depth, bevel);
  piece.rotation.y = -half;
  piece.position.x = x;
  return piece;
}
function decal(parent, map, x, y, z, w, h, a = 0) {
  const s = plane(parent, finish(0xffffff, 0.5, 0.16, { map, alphaTest: 0.38 }), x, y, z, w, h);
  s.rotation.y = a;
  return s;
}
function arc(z, y, r, n = 20) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / n);
    return [z + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });
}
function runningGear(root, m) {
  const parts = group(root);
  const { tire, black, chrome, rim, paint, iron } = m;
  box(parts, black, 0, 0.461, -0.21, 1.29, 0.19, 6.87, 0.047);
  for (const s of sides) box(parts, iron, s * 0.55, 0.482, -0.295, 0.12, 0.216, 6.58, 0.028);
  for (const z of [-1.577, 2.932]) {
    rod(parts, iron, [-0.93, 0.368, z], [0.93, 0.368, z], 0.099, 16);
    const dual = z < 0;
    for (const s of sides) {
      const axle = group(parts, s * (dual ? 0.998 : 0.911), 0.367, z);
      axle.rotation.y = s * half;
      for (const offset of dual ? [-0.208, 0] : [0]) {
        disc(axle, tire, 0, 0, offset, 0.367, 0.184, 42);
        for (const side of sides) ring(axle, tire, 0, 0, offset + 0.083 * side, 0.307, 0.056, 44, 8);
        for (let i = 0; i < 5; i++) ring(axle, black, 0, 0, offset - 0.066 + i * 0.033, 0.361, 0.008, 44, 5);
      }
      disc(axle, iron, 0, 0, 0.113, 0.253, 0.053, 36);
      disc(axle, rim, 0, 0, 0.145, 0.217, 0.032, 36);
      ring(axle, chrome, 0, 0, 0.144, 0.229, 0.016, 44, 7);
      disc(axle, chrome, 0, 0, 0.168, 0.097, 0.09, 24);
      for (let i = 0; i < 8; i++) {
        const a = (i * turn) / 8;
        disc(axle, black, 0.17 * Math.cos(a), 0.17 * Math.sin(a), 0.164, 0.034, 0.012, 14);
        disc(axle, chrome, 0.123 * Math.cos(a), 0.123 * Math.sin(a), 0.177, 0.017, 0.044, 6);
      }
      const shroud = arc(z, 0.375, 0.426, 26).map(([z, y]) => [s * (dual ? 1.224 : 1.02), y, z]);
      hose(parts, dual ? rim : paint, shroud, 0.027, false, 35, 8);
      box(parts, tire, s * (dual ? 1.036 : 0.92), 0.277, z - 0.449, 0.27, 0.315, 0.029, 0.013);
    }
  }
  box(parts, chrome, 0, 0.411, -3.761, 2.46, 0.174, 0.225, 0.035);
  box(parts, tire, 0, 0.444, -3.869, 2.48, 0.041, 0.022);
  disc(parts, iron, 0, 0.37, -3.747, 0.086, 0.421);
  batch(parts);
  shadow(root, 0, 0.012, 0, 4.032, 9.25, 0.96, 0.71);
  shadow(root, 0, 0.014, -0.481, 3.609, 8.822, 0.91, 0.68);
  for (const z of [-1.577, 2.932]) for (const x of sides) shadow(root, x, 0.022, z, 0.93, 1.258, 0.89);
}

function cab(root, m) {
  const v = group(root);
  const { paint, black, iron, chrome, rim, glass, amber, bulb } = m;
  // Narrow van cab, deep windscreen, creased fenders, split grille.
  box(v, paint, 0, 0.79, 2.55, 1.586, 0.72, 2.116, 0.089);
  const front = [
    [1.532, 0.29],
    [1.532, 1.914],
    [1.615, 2.041],
    [2.222, 2.017],
    [2.461, 1.93],
    [3.03, 1.202],
    [3.431, 1.148],
    [3.628, 1.031],
    [3.66, 0.46],
    [3.382, 0.372],
    ...arc(2.932, 0.373, 0.449).reverse(),
    [2.482, 0.29],
  ];
  for (const s of sides) {
    profile(v, paint, front, 0.889 * s, 0.222, 0.029);
    const win = [
      [1.753, 1.232],
      [1.78, 1.811],
      [1.856, 1.914],
      [2.242, 1.901],
      [2.362, 1.858],
      [2.836, 1.237],
    ];
    profile(v, black, win, s * 1.018, 0.033, 0.013);
    profile(
      v,
      glass,
      [
        [1.8, 1.277],
        [1.838, 1.843],
        [1.892, 1.868],
        [2.213, 1.857],
        [2.33, 1.823],
        [2.752, 1.272],
      ],
      s * 1.047,
      0.018,
      0.008,
    );
    box(v, black, s * 1.063, 1.372, 2.552, 0.016, 0.248, 0.027);
    box(v, black, s * 1.033, 1.061, 1.728, 0.028, 0.197, 0.071, 0.019);
    box(v, iron, s * 1.031, 0.82, 1.612, 0.01, 0.953, 0.011);
    box(v, iron, s * 1.031, 0.988, 2.593, 0.01, 0.438, 0.011);
    box(v, black, s * 1.057, 0.421, 2.029, 0.102, 0.094, 0.793, 0.021);
    box(v, paint, s * 1.021, 0.28, 1.989, 0.213, 0.061, 0.836, 0.016);
    box(v, m.tire, s * 1.095, 0.321, 1.991, 0.141, 0.022, 0.677);
    for (const y of [1.271, 1.385])
      rod(v, black, [s * 1.019, y, 2.577], [s * 1.319, y + 0.027, 2.306], 0.022);
    box(v, black, s * 1.314, 1.41, 2.289, 0.182, 0.315, 0.127, 0.044);
    box(v, chrome, s * 1.314, 1.41, 2.218, 0.159, 0.285, 0.021, 0.01);
  }
  box(v, paint, 0, 2.003, 1.92, 1.988, 0.109, 0.81, 0.064);
  // Front plane leans back into the overhang.
  const screen = group(v, 0, 1.575, 2.741);
  screen.rotation.x = -0.676;
  box(screen, black, 0, 0, 0, 1.815, 1.078, 0.071, 0.028);
  box(screen, glass, 0, 0, 0.037, 1.741, 0.999, 0.052, 0.021);
  for (const s of sides) {
    box(screen, paint, s * 0.928, 0, 0.015, 0.101, 1.097, 0.116, 0.026);
    rod(screen, black, [0.061 * s, -0.455, 0.079], [0.546 * s, -0.401, 0.08], 0.011);
    rod(screen, black, [0.326 * s, -0.486, 0.086], [0.712 * s, -0.389, 0.083], 0.012);
  }
  box(v, paint, 0, 1.132, 3.278, 1.814, 0.124, 0.702, 0.061).rotation.x = 0.154;
  box(v, chrome, 0, 0.808, 3.631, 1.969, 0.536, 0.157, 0.047);
  box(v, black, 0, 0.802, 3.718, 1.16, 0.47, 0.035, 0.015);
  for (let j = 0; j < 4; j++) box(v, rim, 0, 0.64 + 0.105 * j, 3.752, 1.145, 0.036, 0.061, 0.012);
  for (let j = -7; j <= 7; j++) box(v, iron, 0.075 * j, 0.821, 3.748, 0.017, 0.412, 0.034);
  oval(v, chrome, 0, 0.816, 3.789, 0.252, 0.118, 0.055);
  oval(v, finish(0x152e5b, 0.2, 0.56), 0, 0.816, 3.802, 0.216, 0.096, 0.053);
  box(v, chrome, 0, 0.474, 3.667, 2.006, 0.219, 0.276, 0.046);
  box(v, black, 0, 0.568, 3.744, 2.011, 0.049, 0.15, 0.019);
  box(v, iron, 0, 0.321, 3.674, 1.951, 0.124, 0.187, 0.032);
  for (const s of sides) {
    box(v, black, 0.772 * s, 0.821, 3.712, 0.354, 0.415, 0.071, 0.027);
    box(v, bulb, 0.758 * s, 0.911, 3.761, 0.299, 0.172, 0.037, 0.021);
    box(v, amber, 0.777 * s, 0.704, 3.762, 0.29, 0.141, 0.041, 0.018);
    box(v, amber, 0.973 * s, 0.851, 3.591, 0.076, 0.286, 0.233, 0.022);
    for (let i = 0; i < 8; i++) box(v, chrome, s * (0.636 + i * 0.036), 0.911, 3.781, 0.006, 0.147, 0.008);
    box(v, black, 0.672 * s, 0.471, 3.81, 0.181, 0.047, 0.011, 0.004);
  }
  const plate = drawing(256, 88, (g, w, h) => {
    g.fillStyle = "#f5ebe0";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#292c47";
    g.font = "bold 59px monospace";
    g.fillText("FREEDOM", 8, 64, 240);
  });
  decal(v, plate, 0, 0.455, 3.818, 0.356, 0.129);
  batch(v);
}

function graphics(s) {
  return drawing(1536, 768, (g, w, h) => {
    if (s > 0) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    g.fillStyle = "#f2f0e7";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#d6d2d0";
    g.fillRect(0, h * 0.792, w, 117);
    g.fillStyle = "#1b325f";
    g.fillRect(0, h * 0.943, w, 13);
    g.fillStyle = "#93353a";
    g.fillRect(0, h * 0.964, w, 5);
    const swipe = (path, color) => {
      g.fillStyle = color;
      g.fill(new Path2D(path));
    };
    swipe("M -10 236 Q 95 -25 496 31 Q 166 31 -10 296 Z", "#aa3548");
    swipe("M -10 312 Q 173 -9 640 58 Q 167 45 -10 353 Z", "#454968");
    swipe("M -12 407 Q 183 134 590 85 Q 203 122 -12 452 Z", "#9d9da6");
    swipe("M -30 158 C 450 606 1126 293 1517 592 C 1197 399 424 590 -30 267 Z", "#263562");
    swipe("M -5 195 C 398 631 1206 239 1532 712 C 1269 352 461 659 -5 292 Z", "#96253b");
    swipe("M 54 287 C 405 612 1080 336 1403 585 Q 1170 497 912 508 Q 304 601 54 287 Z", "#9a989e");
    swipe("M 1467 427 Q 1576 370 1480 457 Q 1308 594 933 667 Q 1479 544 1467 427 Z", "#95263a");
  });
}
function logo() {
  return drawing(688, 140, (g) => {
    g.fillStyle = "#332e37";
    g.textAlign = "center";
    g.font = "italic bold 120px Georgia, serif";
    g.fillText("Coachmen", 344, 109, 646);
    g.fillStyle = "#a08e7e";
    g.fillText("Coachmen", 341, 106, 646);
  });
}
function windowFrame(p, m, x, y, z, h, d, glow) {
  box(p, m.black, x, y, z, 0.082, h, d, 0.038);
  box(p, glow ? m.tint : m.glass, x + Math.sign(x) * 0.045, y, z, 0.031, h - 0.097, d - 0.094, 0.015);
  box(p, m.black, x + Math.sign(x) * 0.063, y, z, 0.021, h - 0.066, 0.044, 0.009);
  box(p, m.paint, x, y + h * 0.5 + 0.039, z, 0.097, 0.035, d + 0.091, 0.01);
}
function flank(root, m, s) {
  const wall = group(root),
    { paint, rim, black, iron, amber } = m;
  const x = 1.204 * s;
  const line = [
    [-3.666, 0.422],
    [-3.666, 3.186],
    [1.534, 3.186],
    [1.534, 0.422],
    [-1.127, 0.422],
    ...arc(-1.577, 0.373, 0.451).reverse(),
    [-2.029, 0.422],
  ];
  profile(wall, paint, line, x, 0.064, 0.009);
  decal(wall, graphics(s), s * 1.248, 1.992, -1.066, 5.204, 2.371, s * half);
  for (const k of [-3.623, 1.502]) box(wall, rim, 1.256 * s, 1.81, k, 0.038, 2.742, 0.048, 0.014);
  box(wall, rim, s * 1.248, 3.18, -1.071, 0.045, 0.053, 5.188, 0.015);
  box(wall, rim, s * 1.254, 0.855, -1.06, 0.04, 0.037, 5.198, 0.011);
  if (s === -1) {
    windowFrame(wall, m, 1.274 * s, 2.121, -0.526, 0.82, 1.195, true);
    windowFrame(wall, m, 1.274 * s, 2.046, -2.763, 0.731, 1.106, false);
    box(wall, iron, 1.263 * s, 1.748, 0.933, 0.075, 2.18, 0.778, 0.036);
    box(wall, paint, 1.307 * s, 1.749, 0.933, 0.026, 2.097, 0.708, 0.013);
    windowFrame(wall, m, 1.341 * s, 2.229, 0.934, 0.646, 0.461, false);
    box(wall, black, 1.344 * s, 1.689, 0.657, 0.045, 0.174, 0.093, 0.013);
    for (let k = 0; k < 3; k++)
      box(wall, iron, s * 1.352, 1.016 + 0.711 * k, 1.288, 0.03, 0.147, 0.048, 0.013);
    hose(
      wall,
      iron,
      [
        [s * 1.363, 1.45, 1.426],
        [s * 1.503, 1.47, 1.426],
        [s * 1.49, 1.803, 1.426],
        [s * 1.354, 1.84, 1.426],
      ],
      0.023,
    );
    for (let i = 0; i < 2; i++)
      box(wall, black, (1.287 + 0.142 * i) * s, 0.618 - i * 0.149, 0.936, 0.319, 0.063, 0.665, 0.016);
    rod(wall, paint, [s * 1.337, 3.033, -3.32], [s * 1.337, 3.033, 1.355], 0.071, 14);
    for (const z of [-3.294, 1.348]) box(wall, rim, s * 1.321, 2.027, z, 0.092, 1.989, 0.052, 0.015);
  } else {
    windowFrame(wall, m, x + 0.065, 2.219, 0.874, 0.75, 0.935, false);
    windowFrame(wall, m, x + 0.065, 2.031, -0.51, 0.461, 0.7, true);
    windowFrame(wall, m, x + 0.065, 2.035, -2.736, 0.695, 1.15, false);
  }
  for (const [z, w] of [
    [-2.79, 1.167],
    [-0.369, 0.822],
  ]) {
    box(wall, rim, s * 1.256, 0.973, z, 0.035, 0.525, w, 0.014);
    box(wall, paint, s * 1.281, 0.973, z, 0.025, 0.477, w - 0.05, 0.011);
    for (const k of [-1, 1])
      rod(wall, black, [s * 1.282, 0.839, z + k * w * 0.328], [s * 1.317, 0.839, z + k * w * 0.328], 0.022);
  }
  for (const z of [-3.367, 1.401]) box(wall, amber, s * 1.274, 0.645, z, 0.033, 0.062, 0.1, 0.015);
  box(wall, paint, s * 1.278, 2.774, -1.247, 0.076, 0.291, 0.374, 0.011);
  for (let i = 0; i < 6; i++) box(wall, iron, 1.321 * s, 2.678 + i * 0.039, -1.247, 0.013, 0.011, 0.251);
  return batch(wall);
}

function overhang(root, m, mark) {
  const nose = group(root),
    { paint, rim, black, amber } = m;
  const shape = new T.Shape();
  shape.moveTo(1.485, 2.096);
  shape.lineTo(3.036, 2.096);
  shape.quadraticCurveTo(3.39, 2.11, 3.262, 2.554);
  shape.lineTo(2.982, 3.06);
  shape.quadraticCurveTo(2.902, 3.181, 2.734, 3.184);
  shape.lineTo(1.485, 3.184);
  shape.closePath();
  profile(nose, paint, shape, 0, 2.405, 0.029);
  for (const s of sides) {
    const x = s * 1.234;
    windowFrame(nose, m, x, 2.789, 2.033, 0.426, 0.75, false);
    decal(nose, mark, 1.245 * s, 2.361, 2.045, 1.15, 0.207, s * half);
    const seam = [
      [1.53, 2.093],
      [2.916, 2.093],
      [3.159, 2.136],
      [3.278, 2.259],
      [3.299, 2.467],
      [3.204, 2.69],
      [2.955, 3.122],
      [2.781, 3.201],
      [1.53, 3.201],
    ];
    hose(
      nose,
      rim,
      seam.map(([z, y]) => [x, y, z]),
      0.023,
      false,
      44,
      9,
    );
    box(nose, amber, x, 3.064, 2.764, 0.041, 0.047, 0.079, 0.012);
  }
  const label = decal(nose, mark, 0, 2.799, 3.162, 1.309, 0.244);
  label.rotation.x = -0.5;
  for (const x of [-1.074, -0.209, 0, 0.209, 1.074]) {
    box(nose, black, x, 3.113, 2.974, 0.154, 0.071, 0.067, 0.019).rotation.x = -0.49;
    box(nose, amber, x, 3.126, 3.009, 0.139, 0.056, 0.059, 0.024).rotation.x = -0.5;
  }
  box(nose, rim, 0, 2.118, 3.16, 2.402, 0.039, 0.056, 0.01);
  return batch(nose, "frame");
}
function roof(root, m) {
  const top = group(root),
    { paint, black, iron, rim, cap } = m;
  box(top, paint, 0, 3.196, -1.059, 2.467, 0.103, 5.279, 0.043);
  for (const z of [1.029, -2.661]) {
    box(top, rim, 0, 3.252, z, 0.48, 0.046, 0.453, 0.015);
    box(top, cap, 0, 3.314, z, 0.439, 0.084, 0.422, 0.031);
  }
  box(top, black, 0, 3.275, -0.793, 0.746, 0.064, 0.929, 0.031);
  box(top, paint, 0, 3.412, -0.793, 0.849, 0.237, 1.016, 0.085);
  for (const s of sides)
    for (let i = 0; i < 12; i++)
      box(top, iron, s * 0.423, 3.398, -0.758 - 0.039 * i, 0.008, 0.111, 0.014, 0.003);
  for (let i = 0; i < 5; i++) box(top, iron, 0, 3.361 + 0.021 * i, -1.302, 0.596, 0.01, 0.009, 0.004);
  cylinder(top, rim, 0.583, 3.319, -1.797, 0.065, 0.188);
  cylinder(top, paint, 0.583, 3.413, -1.797, 0.092, 0.048);
  return batch(top);
}
function back(root, m, mark) {
  const end = group(root);
  const { paint, glass, black, chrome, rim } = m;
  box(end, paint, 0, 1.808, -3.676, 2.414, 2.768, 0.114, 0.036);
  box(end, black, 0, 2.167, -3.743, 1.463, 0.688, 0.054, 0.025);
  box(end, glass, 0, 2.167, -3.772, 1.391, 0.614, 0.028, 0.011);
  box(end, rim, 0, 2.167, -3.794, 0.026, 0.614, 0.038);
  const freedom = drawing(640, 140, (g) => {
    g.textAlign = "center";
    g.font = "italic bold 122px Georgia,serif";
    g.fillStyle = "#253263";
    g.fillText("Freedom", 320, 111);
  });
  decal(end, freedom, 0, 2.842, -3.743, 1.427, 0.321, Math.PI);
  decal(end, mark, 0, 2.645, -3.744, 0.717, 0.133, Math.PI);
  for (const s of sides) {
    box(end, black, s * 1.017, 0.873, -3.754, 0.244, 0.243, 0.056, 0.011);
    for (const y of [0.822, 0.934]) box(end, m.red, s * 1.017, y, -3.798, 0.22, 0.1, 0.035, 0.012);
    rod(end, chrome, [0.865 + s * 0.128, 0.957, -3.926], [0.865 + s * 0.128, 3.346, -3.926], 0.017);
    for (const y of [1.25, 1.99, 2.776])
      rod(end, chrome, [0.865 + s * 0.128, y, -3.913], [0.865 + s * 0.128, y, -3.68], 0.014);
  }
  for (let y = 1.068; y < 3.34; y += 0.237) rod(end, chrome, [0.737, y, -3.926], [0.993, y, -3.926], 0.017);
  for (const x of [-1.108, -0.166, 0, 0.166, 1.108])
    box(end, m.red, x, 3.082, -3.752, 0.112, 0.064, 0.043, 0.018);
  return batch(end);
}
export function shell(root, m) {
  const mark = logo();
  const outside = group(root);
  runningGear(outside, m);
  cab(outside, m);
  const rear = back(outside, m, mark);
  const nose = overhang(outside, m, mark);
  const top = roof(outside, m);
  const passenger = flank(outside, m, -1);
  const driver = flank(outside, m, 1);
  box(outside, m.iron, 0, 0.798, -1.058, 2.406, 0.124, 5.191, 0.029);
  for (const s of sides) box(outside, m.black, s * 0.888, 0.656, -0.127, 0.571, 0.316, 2.01, 0.02);
  return { outside, passenger, driver, nose, top, rear };
}
