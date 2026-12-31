// The exposed cases share a single set of face frames. Changing the paint
// never moves an opening, an edge of the worktop or the window above it.
import * as T from "../../web/vendor/three.module.min.js";
import {
  batch,
  box,
  cylinder,
  drawing,
  finish,
  group,
  half,
  hose,
  lathe,
  mesh,
  ring,
  rod,
  seed,
} from "../arcade/parts.js";
import { roundedPath } from "./pressings.js";

function panel(p, material, x, y, z, w, h, holes, depth = 0.022) {
  const shape = roundedPath(new T.Shape(), 0, 0, w, h, 0.004);
  for (const [cy, cz, width, height, r = 0.046] of holes) {
    shape.holes.push(roundedPath(new T.Path(), cz - z, cy - y, width, height, r));
  }
  const shell = new T.ExtrudeGeometry(shape, { depth, curveSegments: 5, bevelEnabled: false });
  shell.translate(0, 0, -depth / 2);
  const frame = mesh(p, material, shell, x, y, z);
  frame.rotation.y = -half;
}

// The narrow pantry stays open next to the green tile in the finished galley.
export function pantry(p, m) {
  const { wood, ply, casing } = m;
  box(p, ply, 1.115, 1.975, -1.772, 0.026, 2.138, 1.182);
  for (const z of [-2.348, -1.722, -1.193]) box(p, wood, 0.825, 1.977, z, 0.606, 2.14, 0.025);
  for (const y of [0.943, 1.24, 1.55, 3.024]) box(p, wood, 0.831, y, -1.773, 0.587, 0.021, 1.17);
  for (const y of [2.042, 2.538]) box(p, wood, 0.823, y, -1.46, 0.593, 0.022, 0.505);
  panel(p, casing, 0.514, 1.976, -1.773, 1.178, 2.14, [
    [2.288, -2.042, 0.53, 1.396],
    ...[1.802, 2.29, 2.781].map((y) => [y, -1.46, 0.439, 0.422]),
    [1.395, -1.774, 1.065, 0.238, 0.013],
    [1.096, -1.774, 1.065, 0.227, 0.013],
  ]);
  // The kitchen return is also the exposed end panel of the pantry.
  box(p, casing, 0.821, 1.977, -1.17, 0.626, 2.136, 0.022);
  const tin = finish(0xed9b2f, 0.61);
  for (const [i, z] of [-1.59, -1.471].entries()) {
    const height = i ? 0.243 : 0.173;
    box(p, tin, 0.679, 2.55 + height / 2, z, 0.092, height, 0.096, 0.003, 1);
    box(p, m.trim, 0.632, 2.529 + height, z, 0.006, 0.022, 0.078);
    box(p, m.glass, 0.632, 2.589, z, 0.006, 0.041, 0.077);
  }
  for (const y of [1.094, 1.392]) {
    for (const z of [-1.243, -2.303]) {
      box(p, m.rim, 0.825, y, z, 0.583, 0.029, 0.017);
      box(p, m.chrome, 0.794, y, z, 0.523, 0.01, 0.022);
    }
  }
}

function wallCover(p, m) {
  // Old mottled vinyl behind the counter, with the line left by the trim.
  const rand = seed(119);
  const paper = finish(0xf9e6c6, 0.94, 0, {
    map: drawing(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = "#c4bdaf";
        g.fillRect(0, 0, w, h);
        for (let j = 0; j < 2900; j++) {
          g.fillStyle = j % 2 ? "#ede6d71e" : "#58412d0d";
          const x = w * rand(),
            y = h * rand(),
            r = 0.5 + rand() ** 4 * 8;
          g.beginPath();
          g.ellipse(x, y, r, r * 1.3, rand() * 2, 0, Math.PI * 2);
          g.fill();
        }
      },
      1.8,
    ),
  });
  panel(p, paper, 1.125, 1.77, -0.063, 2.176, 1.536, [[2.151, -0.251, 0.709, 0.354, 0.078]], 0.013);
  box(p, m.wood, 1.107, 1.751, -0.068, 0.026, 0.028, 2.162, 0.003, 1);
  for (let i = 0; i < 16; i++) {
    const z = -1.102 + i * 0.139;
    rod(p, m.ply, [1.094, 1.753, z], [1.092, 1.753, z], 0.0038, 7);
    box(p, m.piping, 1.116, 1.78 + rand() * 0.012, z, 0.006, 0.02 + rand() * 0.018, 0.035 + rand() * 0.158);
  }
  // Old switch cutout. The window opening has the same reveal in every view.
  box(p, m.ply, 1.112, 2.124, -0.812, 0.017, 0.114, 0.073);
  box(p, m.black, 1.101, 2.124, -0.812, 0.006, 0.095, 0.058);
}

function cases(p, m) {
  const { wood, ply, casing } = m;
  // Continuous rail over the doors, then three openings and one shelf.
  box(p, ply, 1.106, 2.78, -0.064, 0.024, 0.472, 2.149);
  for (const y of [2.534, 3.034]) box(p, casing, 0.953, y, -0.062, 0.369, 0.023, 2.175);
  box(p, wood, 0.95, 2.78, -0.445, 0.331, 0.019, 1.386);
  for (const z of [-1.139, 0.26, 1.011]) box(p, wood, 0.941, 2.787, z, 0.356, 0.487, 0.024);
  panel(p, casing, 0.759, 2.786, -0.062, 2.18, 0.532, [
    [2.786, -0.793, 0.62, 0.441],
    [2.786, -0.089, 0.62, 0.441],
    [2.786, 0.64, 0.657, 0.441],
  ]);
  for (const z of [-1.126, -0.445, 0.245, 0.29, 0.994]) {
    for (const y of [2.62, 2.627, 2.948, 2.955]) rod(p, m.clay, [0.749, y, z], [0.747, y, z], 0.0021, 6);
  }
  for (const z of [-0.804, -0.095, 0.621]) box(p, m.iron, 0.791, 3.016, z, 0.047, 0.02, 0.038, 0.004, 1);
  // The oven bay sits lower than the exposed sink cabinet.
  box(p, ply, 0.911, 0.959, -0.068, 0.483, 0.107, 2.139);
  box(p, wood, 0.886, 1.018, -0.068, 0.482, 0.022, 2.139);
  box(p, casing, 0.669, 0.956, -0.064, 0.047, 0.091, 2.119);
  for (const z of [-1.133, 0.257, 1.004]) box(p, wood, 0.882, 1.389, z, 0.476, 0.746, 0.021);
  box(p, wood, 0.887, 1.062, 0.632, 0.481, 0.042, 0.734);
  panel(p, casing, 0.627, 1.38, -0.445, 1.409, 0.764, [
    [1.351, -0.91, 0.381, 0.599],
    [1.351, -0.444, 0.382, 0.599],
    ...[1.138, 1.35, 1.561].map((y) => [y, 0.023, 0.385, 0.162, 0.012]),
  ]);
  for (const y of [1.138, 1.35, 1.561]) {
    for (const z of [-0.168, 0.217]) box(p, m.rim, 0.816, y, z, 0.378, 0.028, 0.015);
  }
  box(p, casing, 0.627, 1.075, 0.637, 0.023, 0.154, 0.752);
  for (const z of [0.276, 0.99]) box(p, casing, 0.627, 1.337, z, 0.024, 0.428, 0.041);
  box(p, casing, 0.627, 1.516, 0.63, 0.022, 0.047, 0.721);
}

function services(p, m) {
  // A trap, loose supply lines and coils on the floor of the empty cases.
  const blue = finish(0x2666b7, 0.69);
  const yellow = finish(0xf5ce46, 0.55);
  hose(
    p,
    m.black,
    [
      [1.132, 1.343, -0.223],
      [1.038, 1.338, -0.223],
      [0.96, 1.312, -0.296],
      [0.941, 1.164, -0.308],
      [0.817, 1.151, -0.308],
      [0.811, 1.448, -0.311],
    ],
    0.024,
    false,
    30,
    12,
  );
  for (const y of [1.29, 1.424]) cylinder(p, m.black, 0.811, y, -0.31, 0.033, 0.033, 14);
  cylinder(p, m.clay, 0.811, 1.45, -0.311, 0.022, 0.003, 14);
  for (const [i, z] of [-0.934, -0.831].entries()) {
    hose(
      p,
      m.trim,
      [
        [1.106, 1.027, z],
        [1.071, 1.354, z],
        [1.031, 1.531, z],
        [0.915, 1.584, z + 0.079],
        [0.912, 1.525, z + 0.144],
        [0.916, 1.441, z + 0.178],
      ],
      0.011,
      false,
      24,
      8,
    );
    cylinder(p, m.brass, 0.916, 1.443, z + 0.178, 0.019, 0.042, 8);
    cylinder(p, i ? m.coral : blue, 0.916, 1.418, z + 0.178, 0.018, 0.015, 12);
  }
  for (let i = 0; i < 6; i++) {
    ring(p, m.ivory, 0.829, 1.048 + i * 0.023, -0.819, 0.134 + 0.005 * (i % 2), 0.012, 30, 6).rotation.x =
      half;
  }
  for (let i = 0; i < 7; i++) {
    const z = 0.364 + i * 0.086;
    const strand = [blue, m.coral, m.trim, m.black, yellow, m.clay, m.coral][i];
    hose(
      p,
      strand,
      [
        [1.122, 1.119, z],
        [0.846, 1.118 + i * 0.013, z + 0.016],
        [0.742, 1.125 + i * 0.013, z - 0.063],
        [0.743, 1.185 + i * 0.013, 0.67],
        [0.978, 1.259 + i * 0.031, 0.817],
        [0.987, 1.495, 0.887 + i * 0.013],
        [1.13, 1.534, 0.887 + i * 0.013],
      ],
      0.006,
      false,
      24,
      6,
    );
  }
  box(p, m.black, 1.115, 1.534, 0.926, 0.038, 0.076, 0.158, 0.01, 1);
  box(p, m.iron, 1.106, 1.184, 0.527, 0.037, 0.119, 0.107, 0.007, 1);
  rod(p, m.brass, [1.094, 1.184, 0.527], [1.044, 1.184, 0.527], 0.027, 8);
  // A blue tape flag on the loose lead, a paper tag under the shelf.
  hose(
    p,
    m.black,
    [
      [1.05, 1.184, 0.527],
      [0.985, 1.213, 0.516],
      [0.982, 1.422, 0.546],
      [0.937, 1.701, 0.778],
      [0.87, 1.699, 0.804],
      [0.839, 1.614, 0.759],
    ],
    0.013,
  );
  box(p, blue, 0.839, 1.609, 0.742, 0.028, 0.056, 0.073, 0.005, 1).rotation.x = 0.46;
  for (const i of [-1, 1]) {
    hose(
      p,
      yellow,
      [
        [0.887, 2.528, 0.244 + 0.012 * i],
        [0.892 + 0.016 * i, 2.365, 0.235 + 0.022 * i],
        [0.984, 2.211, 0.282 + 0.014 * i],
        [0.939, 2.011, 0.327 + 0.008 * i],
        [0.917, 1.91 + 0.026 * i, 0.428],
        [0.98, 1.852, 0.469 + 0.011 * i],
        [1.117, 1.794, 0.421 + 0.014 * i],
      ],
      0.004,
      false,
      30,
      6,
    );
  }
  box(p, m.ivory, 1.016, 1.828, 0.459, 0.034, 0.028, 0.044, 0.004, 1);
  rod(p, m.coral, [0.851, 2.532, -0.476], [0.851, 2.438, -0.49], 0.003, 6);
  const label = group(p, 0.851, 2.336, -0.49);
  label.rotation.x = 0.06;
  label.rotation.y = -0.19;
  box(label, m.trim, 0, 0, 0, 0.004, 0.212, 0.127, 0.002, 1);
  for (let i = 0; i < 10; i++)
    box(
      label,
      i > 0 ? m.clay : m.iron,
      -0.0026,
      0.074 - i * 0.014,
      -0.002,
      0.001,
      i > 0 ? 0.0015 : 0.009,
      i % 3 ? 0.093 : 0.063,
    );
  rod(label, m.brass, [-0.005, 0.095, 0], [0.006, 0.095, 0], 0.006, 10);
  return blue;
}

export function refit(root, m) {
  const frame = group(root),
    tools = group(root),
    prep = group(root);
  wallCover(frame, m);
  cases(frame, m);
  const blue = services(frame, m);
  // A dish of removed hardware in a locker. Tape and a primer can take
  // its place in the next pass. Nothing is created while dragging.
  lathe(
    tools,
    m.steel,
    0.896,
    2.544,
    -0.793,
    [
      [0, 0],
      [0.096, 0],
      [0.111, 0.04],
      [0.107, 0.042],
      [0.091, 0.008],
      [0, 0.008],
    ],
    24,
  );
  for (let i = 0; i < 11; i++) {
    box(
      tools,
      m.brass,
      0.887 + 0.053 * Math.cos(i * 2),
      2.559 + i * 0.002,
      -0.788 + 0.064 * Math.sin(i * 2),
      0.028,
      0.009,
      0.04,
    ).rotation.y = i;
  }
  box(tools, m.piping, 0.906, 2.565, -0.175, 0.161, 0.043, 0.082, 0.003, 1).rotation.y = 0.23;
  box(tools, m.clay, 0.906, 2.586, -0.175, 0.164, 0.005, 0.082).rotation.y = 0.23;
  lathe(
    prep,
    blue,
    0.869,
    2.544,
    -0.792,
    [
      [0.039, 0],
      [0.058, 0],
      [0.058, 0.045],
      [0.039, 0.045],
      [0.039, 0],
    ],
    26,
  );
  ring(prep, m.ivory, 0.869, 2.589, -0.792, 0.04, 0.0019, 26, 5).rotation.x = half;
  const tin = group(prep, 0.845, 2.543, -0.015);
  cylinder(tin, m.trim, 0, 0.083, 0, 0.068, 0.166, 30);
  for (const y of [0.006, 0.037, 0.157])
    cylinder(tin, y === 0.037 ? blue : m.steel, 0, y, 0, 0.07, y === 0.037 ? 0.042 : 0.009, 30);
  cylinder(tin, m.rim, 0, 0.168, 0, 0.061, 0.006, 30);
  for (const y of [0.084, 0.093, 0.133])
    box(tin, m.clay, -0.068, y, 0, 0.004, y === 0.133 ? 0.014 : 0.004, 0.053);
  hose(
    tin,
    m.iron,
    [
      [0, 0.142, -0.069],
      [-0.057, 0.074, -0.066],
      [-0.084, 0.054, 0],
      [-0.057, 0.074, 0.066],
      [0, 0.142, 0.069],
    ],
    0.0022,
    false,
    18,
    6,
  );
  for (const part of [frame, tools, prep]) batch(part, "galley");
  return (layer) => {
    frame.visible = layer !== "galley";
    tools.visible = layer === "stripped";
    prep.visible = layer === "primer";
  };
}
