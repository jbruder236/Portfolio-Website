import {
  batch,
  box,
  cylinder,
  disc,
  drawing,
  finish,
  extrude,
  mesh,
  group,
  half,
  hose,
  plane,
  ring,
  rod,
  turn,
} from "../arcade/parts.js";
import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  CatmullRomCurve3,
  Vector3,
} from "../../web/vendor/three.module.min.js";

// The bay is an illustration of a longitudinal 240 redblock. Its four intake
// runners, plug wires and exhaust ports all share the same cylinder spacing.
const axes = [1.255, 1.361, 1.467, 1.573];
function longBlock(root, m) {
  const { steel, alloy, wire, black, red, iron } = m;
  const block = group(root, 0.006, 0.43, 1.419);
  block.rotation.z = 0.225;
  box(block, red, 0, 0.119, 0, 0.22, 0.273, 0.492, 0.027);
  for (let i = 0; i < 4; i++) {
    cylinder(block, red, 0, 0.129, axes[i] - 1.419, 0.117, 0.253, 16);
    box(block, steel, 0, 0.218, axes[i] - 1.419, 0.239, 0.023, 0.026, 0.004);
  }
  box(block, iron, 0, 0.264, 0, 0.237, 0.023, 0.494, 0.006);
  box(block, alloy, 0, 0.313, 0, 0.212, 0.092, 0.5, 0.029);
  box(block, wire, 0, 0.361, 0, 0.194, 0.018, 0.476, 0.007);
  // Rounded black cam cover with a narrow machined lip.
  box(block, black, 0, 0.371, 0, 0.194, 0.017, 0.5, 0.008);
  box(block, black, 0, 0.402, 0, 0.148, 0.082, 0.48, 0.029, 4);
  disc(block, black, 0, 0.404, 0, 0.054, 0.514, 32);
  const map = drawing(512, 160, (g, w, h) => {
    g.fillStyle = "#202229";
    g.fillRect(0, 0, w, h);
    g.font = "900 96px Georgia,serif";
    g.textAlign = "center";
    g.fillStyle = "#050914";
    g.fillText("V O L V O", 253, 121, 459);
    g.fillStyle = "#c6c3bb";
    g.fillText("V O L V O", 256, 116, 459);
  });
  const logo = plane(block, finish(0xffffff, 0.35, 0.36, { map }), 0, 0.459, -0.066, 0.229, 0.069);
  logo.rotation.order = "YXZ";
  logo.rotation.x = -half;
  logo.rotation.y = half;
  for (const s of [-1, 1]) {
    rod(block, steel, [s * 0.052, 0.442, -0.181], [s * 0.052, 0.442, 0.053], 0.003);
    for (let j = 0; j < 5; j++) {
      const x = s * 0.085,
        z = j * 0.111 - 0.223;
      cylinder(block, black, x, 0.38, z, 0.014, 0.022, 12);
      cylinder(block, alloy, x, 0.394, z, 0.009, 0.012, 6);
      cylinder(block, steel, x, 0.402, z, 0.004, 0.008, 8);
    }
  }
  cylinder(block, steel, 0, 0.459, 0.15, 0.046, 0.018, 20);
  cylinder(block, wire, 0, 0.471, 0.15, 0.04, 0.026, 16);
  box(block, black, 0, 0.489, 0.15, 0.076, 0.012, 0.014, 0.005).rotation.y = -0.37;
  for (let j = 0; j < 12; j++) {
    const t = (turn * j) / 12;
    cylinder(block, black, 0.039 * Math.cos(t), 0.47, 0.15 + 0.039 * Math.sin(t), 0.004, 0.021, 6);
  }
  const oilCap = drawing(160, 92, (g, w, h) => {
    g.fillStyle = "#17171c";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#b3a070";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(13, 33);
    g.lineTo(112, 33);
    g.lineTo(143, 17);
    g.lineTo(102, 73);
    g.lineTo(39, 73);
    g.closePath();
    g.moveTo(61, 34);
    g.lineTo(61, 18);
    g.moveTo(42, 18);
    g.lineTo(80, 18);
    g.stroke();
  });
  plane(block, finish(0xffffff, 0.72, 0.07, { map: oilCap }), 0, 0.496, 0.15, 0.049, 0.024).rotation.x =
    -half;
  disc(block, black, 0, 0.397, 0.266, 0.086, 0.046, 36);
  disc(block, wire, 0, 0.397, 0.291, 0.077, 0.016, 36);
  box(block, black, 0, 0.279, 0.265, 0.167, 0.24, 0.047, 0.027);
  for (const i of [-1, 1]) disc(block, steel, 0.061 * i, 0.376, 0.295, 0.007, 0.008, 6);
  const patch = drawing(224, 112, (g, w, h) => {
    g.fillStyle = "#dfdbca";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#20242a";
    g.font = "bold 38px monospace";
    g.fillText("B230F", 12, 47);
    for (let i = 0; i < 37; i++) g.fillRect(12 + i * 5, 57, 1 + (i % 4), 43);
  });
  plane(block, finish(0xffffff, 0.74, 0, { map: patch }), 0, 0.394, 0.2995, 0.071, 0.036);
  batch(block);
  // Cast exhaust log under the high side of the head.
  const exhaust = group(root);
  for (const z of axes) {
    box(exhaust, iron, -0.167, 0.682, z, 0.042, 0.072, 0.077, 0.012);
    hose(
      exhaust,
      iron,
      [
        [-0.169, 0.682, z],
        [-0.225, 0.672, z],
        [-0.244, 0.612, z],
        [-0.24, 0.526, 1.39],
        [-0.229, 0.457, 1.36],
      ],
      0.023,
    );
    for (const s of [-1, 1])
      rod(
        exhaust,
        steel,
        [-0.19, 0.682 + 0.022 * s, z + 0.03 * s],
        [-0.2, 0.682 + 0.022 * s, z + 0.03 * s],
        0.007,
        6,
      );
  }
  hose(
    exhaust,
    iron,
    [
      [-0.234, 0.527, 1.364],
      [-0.21, 0.42, 1.292],
      [-0.203, 0.411, 1.084],
    ],
    0.042,
  );
  batch(exhaust);
}
function induction(root, m) {
  const { alloy, wire, steel, black, cast } = m;
  const a = group(root);
  const injector = finish(0x2b646b, 0.39, 0.19);
  const runner = m.trace(cast, "intake", "branch");
  // The four curved runners meet a common plenum.
  for (let i = 0; i < 4; i++) {
    const z = axes[i],
      t = z - 0.018 * i;
    hose(
      a,
      runner,
      [
        [0.008, 0.718, z],
        [0.059, 0.752, z],
        [0.133, 0.784, z],
        [0.19, 0.767, t],
        [0.214, 0.703, t],
        [0.181, 0.648, t - 0.032],
        [0.13, 0.627, t - 0.033],
      ],
      0.026,
      false,
      26,
      13,
    );
    box(a, cast, 0.046, 0.735, z, 0.03, 0.073, 0.066, 0.005);
    cylinder(a, injector, 0.071, 0.794, z, 0.012, 0.071, 10).rotation.z = 0.25;
    cylinder(a, steel, 0.068, 0.821, z, 0.014, 0.014, 12);
    box(a, black, 0.094, 0.808, z, 0.035, 0.019, 0.016, 0.005);
    hose(
      a,
      wire,
      [
        [0.107, 0.807, z],
        [0.135, 0.819, z - 0.015],
        [0.163, 0.793, z - 0.052],
        [0.163, 0.739, t - 0.041],
      ],
      0.0045,
    );
  }
  disc(a, steel, 0.067, 0.835, 1.418, 0.013, 0.418, 12);
  for (const z of [1.22, 1.622]) disc(a, alloy, 0.067, 0.835, z, 0.017, 0.023, 6);
  hose(
    a,
    wire,
    [
      [0.067, 0.835, 1.235],
      [0.036, 0.834, 1.176],
      [0.125, 0.826, 1.113],
      [0.208, 0.77, 1.089],
      [0.577, 0.782, 1.102],
    ],
    0.009,
  );
  disc(a, cast, 0.146, 0.637, 1.391, 0.069, 0.367, 16);
  disc(a, alloy, 0.175, 0.643, 1.585, 0.049, 0.089, 20);
  // Cable spool, return spring, support plate and regulator on the casting.
  cylinder(a, steel, 0.191, 0.744, 1.53, 0.042, 0.016, 24);
  cylinder(a, alloy, 0.191, 0.753, 1.53, 0.035, 0.009, 20);
  cylinder(a, steel, 0.191, 0.765, 1.53, 0.009, 0.019, 6);
  rod(a, steel, [0.166, 0.657, 1.565], [0.191, 0.745, 1.53], 0.011);
  box(a, steel, 0.185, 0.754, 1.496, 0.019, 0.01, 0.069, 0.003).rotation.y = 0.171;
  hose(
    a,
    wire,
    [
      [0.202, 0.743, 1.556],
      [0.286, 0.748, 1.595],
      [0.357, 0.806, 1.427],
      [0.315, 0.846, 1.24],
      [0.176, 0.81, 1.059],
    ],
    0.006,
  );
  for (let i = 0; i < 10; i++) disc(a, alloy, 0.171, 0.743, 1.453 + i * 0.005, 0.01, 0.0025, 10);
  cylinder(a, steel, 0.072, 0.83, 1.206, 0.022, 0.058, 16);
  cylinder(a, alloy, 0.072, 0.846, 1.206, 0.028, 0.007, 16);
  hose(
    a,
    wire,
    [
      [0.071, 0.853, 1.206],
      [0.091, 0.867, 1.156],
      [0.171, 0.831, 1.172],
      [0.239, 0.785, 1.274],
    ],
    0.005,
  );
  for (const z of [1.308, 1.55]) box(a, steel, 0.071, 0.829, z, 0.049, 0.034, 0.016, 0.004);
  disc(a, steel, 0.175, 0.643, 1.624, 0.056, 0.019, 16);
  hose(
    a,
    wire,
    [
      [0.218, 0.688, 1.532],
      [0.252, 0.813, 1.421],
      [0.262, 0.828, 1.247],
      [0.128, 0.841, 1.121],
      [0.017, 0.818, 1.059],
    ],
    0.007,
  );
  // Corrugated intake pipe with a hose clamp at each end.
  const path = [
    [0.175, 0.644, 1.618],
    [0.196, 0.64, 1.667],
    [0.28, 0.634, 1.687],
    [0.319, 0.623, 1.759],
    [0.311, 0.62, 1.83],
    [0.312, 0.585, 1.934],
  ];
  hose(a, m.trace(wire, "intake", "boot"), path, 0.043, false, 35, 15);
  const curve = new CatmullRomCurve3(path.map((p) => new Vector3(...p)));
  for (let i = 0; i < 29; i++) {
    const t = (i + 0.5) / 29,
      v = curve.getPointAt(t),
      axis = curve.getTangentAt(t).multiplyScalar(0.003);
    rod(
      a,
      i === 1 || i === 27 ? alloy : black,
      v.clone().sub(axis).toArray(),
      v.add(axis).toArray(),
      0.047,
      16,
    );
  }
  box(a, black, 0.278, 0.531, 1.933, 0.187, 0.177, 0.154, 0.016);
  for (let i = 0; i < 8; i++) box(a, wire, 0.204 + 0.02 * i, 0.608, 1.931, 0.008, 0.035, 0.131);
  const dip = finish(0xe99e18, 0.45, 0.08);
  rod(a, steel, [0.114, 0.491, 1.405], [0.267, 0.722, 1.399], 0.006);
  ring(a, dip, 0.274, 0.741, 1.404, 0.021, 0.005, 14, 6).rotation.y = -0.31;
  return batch(a, "intake");
}
function distributor(root, m) {
  const a = group(root),
    { wire, steel, orange, lead } = m;
  cylinder(a, steel, 0.066, 0.617, 1.661, 0.047, 0.106, 20);
  cylinder(a, orange, 0.066, 0.677, 1.661, 0.049, 0.062, 20);
  for (let i = 0; i < 4; i++) {
    const z = axes[i],
      angle = (turn * i) / 4 - 0.265;
    const x = 0.066 + 0.032 * Math.cos(angle),
      f = 1.661 + 0.032 * Math.sin(angle);
    cylinder(a, orange, x, 0.714, f, 0.013, 0.038, 12);
    cylinder(a, wire, x, 0.738, f, 0.011, 0.03, 12);
    // Four separated spark wires drop down to the exhaust side.
    const over = 1.446 + 0.012 * i;
    const end = [-0.21, 0.751, z + 0.029];
    hose(
      a,
      m.trace(lead, "spark", i),
      [
        [x, 0.747, f],
        [x - 0.005, 0.798 + 0.002 * i, f],
        [0.024, 0.91, over + 0.02],
        [-0.091, 0.934, over],
        [-0.182, 0.889, over],
        [-0.244, 0.817, z + 0.076],
        end,
      ],
      0.0055,
      false,
      30,
    );
    rod(a, wire, end, [-0.18, 0.729, z + 0.029], 0.011, 10);
    rod(a, steel, [-0.18, 0.729, z + 0.029], [-0.157, 0.703, z + 0.029], 0.009, 10);
  }
  box(a, wire, -0.156, 0.912, 1.464, 0.04, 0.025, 0.065, 0.005).rotation.z = 0.39;
  box(a, steel, -0.157, 0.928, 1.464, 0.027, 0.004, 0.058, 0.002).rotation.z = 0.39;
  hose(
    a,
    wire,
    [
      [0.098, 0.724, 1.676],
      [0.117, 0.759, 1.654],
      [0.066, 0.837, 1.574],
      [0.033, 0.856, 1.543],
      [0.061, 0.84, 1.533],
    ],
    0.0036,
  );
  cylinder(a, orange, 0.066, 0.717, 1.661, 0.015, 0.051);
  hose(
    a,
    m.trace(lead, "spark", "coil"),
    [
      [0.066, 0.741, 1.661],
      [0.131, 0.786, 1.705],
      [0.256, 0.812, 1.64],
      [0.286, 0.724, 1.311],
      [0.142, 0.784, 1.178],
      [0.067, 0.763, 1.206],
      [0.049, 0.737, 1.178],
    ],
    0.006,
  );
  disc(a, steel, 0.049, 0.737, 1.083, 0.036, 0.117);
  disc(a, m.black, 0.049, 0.737, 1.146, 0.028, 0.018);
  disc(a, wire, 0.049, 0.737, 1.165, 0.012, 0.031, 12);
  cylinder(a, wire, 0.066, 0.743, 1.661, 0.011, 0.024, 12);
  return batch(a, "spark");
}
// Centers are in a plane normal to the crankshaft. Adjacent pulleys share
// an exterior tangent. Two-point paths wrap once around each of two wheels.
export const pulleys = [
  [-0.029, 0.489, 0.074], // crank
  [-0.039, 0.631, 0.058], // fan and water pump
  [-0.231, 0.512, 0.036], // alternator
  [0.173, 0.529, 0.065], // compressor
  [0.205, 0.686, 0.056], // power steering
];
const drives = [
  [1.745, [0, 1, 2]],
  [1.762, [0, 1, 2]],
  [1.782, [0, 3]],
  [1.801, [3, 4]],
];
export function beltPath(wheels) {
  const tangent = wheels.map(([x, y, r], i) => {
    const [u, v, s] = wheels[(i + 1) % wheels.length];
    return Math.atan2(v - y, u - x) - Math.acos((r - s) / Math.hypot(u - x, v - y));
  });
  const path = [];
  wheels.forEach(([x, y, r], i) => {
    const start = tangent.at(i - 1);
    const arc = (tangent[i] - start + turn) % turn;
    const n = Math.max(3, Math.ceil(arc * 12));
    for (let j = 0; j <= n; j++) {
      const angle = start + (j * arc) / n,
        nx = Math.cos(angle),
        ny = Math.sin(angle);
      path.push([x + r * nx, y + r * ny, nx, ny]);
    }
  });
  return path;
}
function sweepBelt(parent, material, z, indices) {
  const path = beltPath(indices.map((i) => pulleys[i]));
  // Trapezoidal V-belt, with a flat back and recessed faces.
  const shape = [
    [0.0038, -0.0053],
    [0.0038, 0.0053],
    [-0.004, 0.003],
    [-0.004, -0.003],
  ];
  const points = [],
    triangles = [],
    uv = [];
  for (let i = 0; i < shape.length; i++) {
    const base = points.length / 3;
    path.forEach(([x, y, nx, ny], k) => {
      const a = base + k * 2,
        b = base + ((k + 1) % path.length) * 2;
      for (const [radius, height] of [shape[i], shape[(i + 1) % shape.length]]) {
        points.push(x + nx * radius, y + ny * radius, z + height);
        uv.push(k / path.length, height);
      }
      triangles.push(a, b, a + 1, a + 1, b, b + 1);
    });
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  mesh(parent, material, geo);
}

function pulleyTrain(root, belt, m) {
  const { steel, alloy, black, wire } = m;
  const rotors = pulleys.map(([x, y, r], index) => {
    const planes = drives.filter(([, items]) => items.includes(index)).map(([z]) => z);
    const z = planes[0],
      extent = planes.at(-1) - z;
    const rot = group(root, x, y, z);
    const reach = index === 4 ? 0.076 : 0.041;
    disc(rot, steel, 0, 0, -reach / 2, 0.019, reach + 0.007, 16);
    disc(rot, black, 0, 0, extent / 2, r - 0.004, extent + 0.012, 40);
    for (const plane of planes)
      for (const side of [-1, 1]) {
        disc(rot, steel, 0, 0, plane - z + side * 0.0069, r + 0.0016, 0.0038, 40);
      }
    disc(rot, black, 0, 0, extent + 0.007, r * 0.91, 0.007, 36);
    disc(rot, steel, 0, 0, extent + 0.011, r * 0.7, 0.005, 28);
    for (let j = 0; j < 6; j++) {
      const a = (turn * j) / 6;
      disc(rot, wire, r * 0.516 * Math.cos(a), r * 0.516 * Math.sin(a), extent + 0.013, r * 0.125, 0.004, 10);
    }
    disc(rot, alloy, 0, 0, extent + 0.017, 0.014, 0.013, 6);
    return batch(rot, "cooling");
  });
  for (const [z, indices] of drives) sweepBelt(belt, wire, z, indices);
  // Brake-formed cradle, reservoir and return lines behind the upper pulley.
  disc(belt, black, 0.205, 0.686, 1.749, 0.054, 0.076, 26);
  disc(belt, steel, 0.205, 0.686, 1.777, 0.057, 0.009, 26);
  box(belt, wire, 0.207, 0.75, 1.734, 0.129, 0.095, 0.097, 0.018);
  box(belt, black, 0.207, 0.793, 1.734, 0.131, 0.018, 0.102, 0.008);
  cylinder(belt, wire, 0.207, 0.81, 1.739, 0.033, 0.025, 24);
  for (let j = 0; j < 12; j++) {
    const t = (turn * j) / 12;
    cylinder(belt, black, 0.207 + 0.033 * Math.cos(t), 0.813, 1.739 + 0.033 * Math.sin(t), 0.0031, 0.018, 6);
  }
  box(belt, steel, 0.206, 0.661, 1.715, 0.143, 0.063, 0.025, 0.005);
  for (const s of [-1, 1]) {
    const x = 0.205 + s * 0.05;
    rod(belt, steel, [x, 0.672, 1.716], [x - 0.06, 0.547, 1.692], 0.011);
    disc(belt, alloy, x, 0.673, 1.733, 0.009, 0.009, 6);
  }
  hose(
    belt,
    wire,
    [
      [0.247, 0.665, 1.737],
      [0.274, 0.641, 1.689],
      [0.264, 0.567, 1.662],
      [0.285, 0.425, 1.499],
    ],
    0.009,
  );
  return (angle) =>
    rotors.forEach((rotor, i) => (rotor.rotation.z = (-angle * pulleys[0][2]) / pulleys[i][2]));
}

function cooling(root, m) {
  const parent = group(root),
    { alloy, steel, wire, black } = m;
  box(parent, black, 0, 0.619, 2.025, 0.635, 0.393, 0.087, 0.018);
  box(parent, steel, 0, 0.618, 1.977, 0.588, 0.347, 0.027, 0.012);
  for (let i = 0; i < 49; i++) box(parent, wire, i * 0.012 - 0.287, 0.614, 1.956, 0.005, 0.319, 0.013);
  for (let i = 0; i < 22; i++) box(parent, black, 0, i * 0.0143 + 0.459, 1.957, 0.592, 0.003, 0.02);
  for (let i = 0; i < 14; i++) box(parent, wire, 0, 0.812, 1.99 + i * 0.004, 0.519, 0.004, 0.002);
  for (const s of [-1, 1]) {
    box(parent, black, s * 0.311, 0.613, 2.006, 0.044, 0.393, 0.114, 0.017);
    cylinder(parent, alloy, 0.252 * s, 0.827, 2.021, 0.012, 0.012, 6);
    rod(parent, black, [s * 0.231, 0.449, 1.95], [s * 0.272, 0.79, 2.002], 0.021, 9);
  }
  cylinder(parent, steel, -0.169, 0.824, 2.044, 0.034, 0.019, 16);
  ring(parent, wire, -0.039, 0.631, 1.934, 0.194, 0.014, 52);
  for (const z of [1.868, 1.921]) ring(parent, black, -0.039, 0.631, z, 0.193, 0.005, 54);
  // The open shroud clears the tips of the fan blades.
  mesh(parent, wire, new CylinderGeometry(0.193, 0.193, 0.067, 48, 1, true), -0.039, 0.631, 1.9).rotation.x =
    half;
  const water = [
    [0.011, 0.777, 1.624],
    [0.023, 0.79, 1.702],
    [0.067, 0.828, 1.83],
    [0.183, 0.828, 1.902],
    [0.263, 0.772, 1.968],
    [0.263, 0.768, 2.008],
  ];
  disc(parent, alloy, 0.011, 0.774, 1.63, 0.033, 0.048, 20);
  hose(parent, m.trace(m.coolant, "cooling", "upper"), water, 0.0225, false, 36, 16);
  const neck = new CatmullRomCurve3(water.map((point) => new Vector3(...point)));
  for (const t of [0.094, 0.885]) {
    const p = neck.getPointAt(t),
      dir = neck.getTangentAt(t).multiplyScalar(0.007);
    rod(parent, alloy, p.clone().sub(dir).toArray(), p.clone().add(dir).toArray(), 0.024, 22);
    box(parent, steel, p.x, p.y + 0.022, p.z, 0.023, 0.009, 0.014, 0.003);
    rod(parent, alloy, [p.x - 0.013, p.y + 0.024, p.z], [p.x + 0.016, p.y + 0.024, p.z], 0.0038, 6);
  }
  hose(
    parent,
    m.trace(black, "cooling", "lower"),
    [
      [-0.281, 0.506, 1.968],
      [-0.316, 0.519, 1.822],
      [-0.184, 0.494, 1.732],
      [-0.061, 0.563, 1.677],
    ],
    0.026,
  );
  batch(parent, "cooling");
  const fan = group(root, -0.039, 0.631, 1.891);
  for (let i = 0; i < 7; i++) {
    const blade = group(fan);
    blade.rotation.z = (turn * i) / 7;
    const fin = extrude(
      blade,
      m.cap,
      [
        [-0.023, 0.044],
        [-0.029, 0.086],
        [-0.023, 0.141],
        [-0.009, 0.172],
        [0.025, 0.17],
        [0.055, 0.16],
        [0.058, 0.151],
        [0.032, 0.122],
        [0.021, 0.086],
        [0.019, 0.044],
      ],
      0.004,
      0.0014,
    );
    fin.rotation.y = 0.49;
    disc(blade, steel, 0, 0.05, 0.021, 0.004, 0.01, 6);
  }
  disc(fan, alloy, 0, 0, 0, 0.065, 0.041, 24);
  disc(fan, steel, 0, 0, 0.023, 0.036, 0.02, 12);
  for (let i = 0; i < 18; i++) {
    const a = (turn * i) / 18;
    box(fan, steel, 0.042 * Math.cos(a), 0.042 * Math.sin(a), -0.022, 0.034, 0.003, 0.012).rotation.z = a;
  }
  batch(fan, "cooling");
  const belt = group(root);
  const spin = pulleyTrain(root, belt, m);
  disc(belt, alloy, -0.231, 0.512, 1.668, 0.073, 0.127, 22);
  disc(belt, steel, -0.039, 0.631, 1.821, 0.025, 0.138, 16);
  for (const z of [1.621, 1.633, 1.702, 1.714]) disc(belt, steel, -0.231, 0.512, z, 0.077, 0.006, 24);
  disc(belt, wire, -0.231, 0.512, 1.667, 0.074, 0.061, 24);
  for (let i = 0; i < 21; i++) {
    const a = (i * turn) / 21,
      x = Math.cos(a),
      y = Math.sin(a);
    box(belt, alloy, -0.231 + 0.073 * x, 0.512 + 0.073 * y, 1.668, 0.008, 0.012, 0.068, 0.002, 1).rotation.z =
      a;
    if (i % 3 === 0) disc(belt, steel, -0.231 + 0.053 * x, 0.512 + 0.053 * y, 1.734, 0.006, 0.018, 6);
  }
  for (const z of [1.619, 1.714]) {
    rod(belt, steel, [-0.213, 0.473, z], [-0.117, 0.437, z], 0.022, 9);
    rod(belt, steel, [-0.192, 0.552, z], [-0.096, 0.63, z], 0.013, 8);
  }
  hose(
    belt,
    m.red,
    [
      [-0.218, 0.562, 1.599],
      [-0.241, 0.531, 1.572],
      [-0.233, 0.467, 1.526],
      [-0.138, 0.418, 1.522],
    ],
    0.008,
  );
  // Cast mounting bracket for the auxiliary drive.
  disc(belt, steel, 0.173, 0.529, 1.636, 0.076, 0.186, 18);
  disc(belt, wire, 0.173, 0.529, 1.615, 0.079, 0.094, 18);
  for (const z of [1.563, 1.682]) disc(belt, alloy, 0.173, 0.529, z, 0.078, 0.013, 18);
  hose(
    belt,
    wire,
    [
      [0.161, 0.526, 1.566],
      [0.244, 0.523, 1.585],
      [0.339, 0.649, 1.641],
      [0.412, 0.651, 1.653],
    ],
    0.012,
  );
  hose(
    belt,
    wire,
    [
      [0.164, 0.493, 1.594],
      [0.252, 0.502, 1.636],
      [0.316, 0.649, 1.687],
      [0.43, 0.666, 1.691],
    ],
    0.01,
  );
  batch(belt, "cooling");
  return (time) => {
    // Crank first, then settle into a slower visual idle to limit aliasing
    // at phone frame rates. All belts maintain one common surface speed.
    const angle = time * 0.009 - 4 * (1 - Math.exp(-time / 590));
    fan.rotation.z = (-angle * pulleys[0][2]) / pulleys[1][2];
    spin(angle);
  };
}

// Trace the surface of the actual hose or cable. The tube's longitudinal
// UV survives batching and occlusion, so highlights never float through
// the engine. Times are deliberately stretched for an inspection at idle.
export function pulsePosition(part, ms) {
  if (ms <= 0) return -2;
  if (part === "upper" || part === "lower")
    return ((ms % 2900) / 2900) * 2.6 - (part === "upper" ? 0.1 : 1.4);
  if (part === "boot" || part === "branch")
    return (part === "boot" ? 1.1 : 2.28) - ((ms % 2400) / 2400) * 2.5;
  const event = (ms % 3360) / 840;
  const fraction = event % 1;
  if (part === "coil") return 1.2 - fraction * 4.25;
  // The array of cylinder positions starts at the firewall. No. 1 is
  // nearest the radiator. Each 840 ms event follows the order 1,3,4,2.
  return [3, 1, 0, 2][Math.floor(event)] === part ? (fraction - 0.32) * 1.85 : -2;
}
function traceLight(base, key, part, lines) {
  const material = base.clone();
  const location = { value: -2 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.run = location;
    shader.vertexShader =
      "varying float lengthwise;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nlengthwise=uv.x;");
    shader.fragmentShader =
      "varying float lengthwise; uniform float run;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
      #include <emissivemap_fragment>
      float lightBand=1.-smoothstep(.018,.14,abs(lengthwise-run));
      totalEmissiveRadiance+=vec3(2.2,1.14,.28)*lightBand;
    `,
      );
  };
  lines.push({ material, location, key, part });
  return material;
}
export function redblock(root, m) {
  const lines = [];
  m.trace = (base, key, part) => traceLight(base, key, part, lines);
  Object.assign(m, {
    coolant: finish(0x23232a, 0.68, 0.06),
    red: finish(0xbf2819, 0.58, 0.22),
    iron: finish(0x80412f, 0.8, 0.26),
    cast: finish(0xaaa99f, 0.51, 0.52),
    lead: finish(0x383d45, 0.5, 0.13),
    orange: finish(0xd7551a, 0.42, 0.09),
  });
  longBlock(root, m);
  induction(root, m);
  distributor(root, m);
  const rotate = cooling(root, m);
  let stop;
  return {
    select(key) {
      stop = key;
      for (const line of lines) {
        line.material.emissive.setHex(key === line.key ? 0x5e2e0d : 0);
      }
    },
    update(time) {
      rotate(time);
      for (const line of lines) line.location.value = stop === line.key ? pulsePosition(line.part, time) : -2;
    },
  };
}
