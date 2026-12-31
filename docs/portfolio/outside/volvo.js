import {
  box,
  batch,
  cylinder,
  disc,
  drawing,
  finish,
  group,
  half,
  hose,
  mesh,
  plane,
  ring,
  rod,
  shadow,
  turn,
} from "../arcade/parts.js";
import { BoxGeometry } from "../../web/vendor/three.module.min.js";
import { car } from "../arcade/cars.js";
import { redblock } from "./redblock.js";
import { vehicle } from "./notes.js";

function tag(parent, x, y, z, w, h, lines, ink = "#191d28", paper = "#ede7c3", turn = 0) {
  const map = drawing(256, 128, (g) => {
    g.fillStyle = paper;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = ink;
    g.font = "900 44px Arial";
    g.fillText(lines[0], 11, 49, 232);
    g.fillRect(12, 60, 230, 4);
    g.font = "bold 26px monospace";
    g.fillText(lines[1], 11, 104, 230);
  });
  const p = plane(parent, finish(0xffffff, 0.62, 0.12, { map }), x, y, z, w, h);
  p.rotation.order = "YXZ";
  p.rotation.set(-half, turn, 0);
  return p;
}

function shell(root, m) {
  const parts = group(root);
  const { black, enamel, steel, alloy, wire } = m;
  box(parts, black, 0, 0.409, 1.583, 1.35, 0.044, 1.355, 0.011);
  box(parts, enamel, 0, 0.636, 0.967, 1.29, 0.521, 0.075, 0.02);
  box(parts, black, 0, 0.754, 1.009, 1.295, 0.28, 0.045, 0.012);
  box(parts, enamel, 0, 0.87, 0.978, 1.64, 0.083, 0.173, 0.016);
  box(parts, black, 0, 0.894, 1.071, 1.444, 0.022, 0.027, 0.008);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++)
      box(parts, black, s * (0.307 + 0.0195 * i), 0.913, 0.98, 0.008, 0.006, 0.092, 0.002, 1);
    box(parts, enamel, 0.683 * s, 0.686, 1.602, 0.191, 0.364, 1.272, 0.045);
    const rail = box(parts, enamel, 0.758 * s, 0.873, 1.599, 0.199, 0.036, 1.327, 0.017);
    rail.rotation.x = 0.05;
    // Folded lips along the joint, narrow seams and the fasteners holding
    // each fender to its inner wing. Seat every washer on the sloping flange.
    const wing = group(parts, 0.63 * s, 0.858, 1.603);
    wing.rotation.x = 0.05;
    box(wing, enamel, 0, 0, 0, 0.114, 0.012, 1.19, 0.004);
    box(wing, wire, 0.029 * s, 0.008, 0, 0.006, 0.007, 1.19);
    box(wing, steel, -0.046 * s, -0.008, 0, 0.007, 0.029, 1.17, 0.003);
    for (let i = 0; i < 7; i++) {
      const along = -0.5 + i * 0.168;
      cylinder(wing, steel, 0, 0.006, along, 0.013, 0.003, 16);
      cylinder(wing, alloy, 0, 0.011, along, 0.008, 0.008, 6);
    }
    // Strut towers rise out of the inner wings, each with three studs.
    cylinder(parts, enamel, s * 0.518, 0.59, 1.366, 0.213, 0.502, 28, 0.145);
    cylinder(parts, steel, s * 0.518, 0.851, 1.366, 0.077, 0.017);
    cylinder(parts, black, s * 0.518, 0.867, 1.366, 0.048, 0.028);
    cylinder(parts, alloy, s * 0.518, 0.886, 1.366, 0.026, 0.017, 6);
    for (let j = 0; j < 3; j++) {
      const x = s * 0.518 + 0.097 * Math.cos((j * turn) / 3),
        z = 1.366 + 0.097 * Math.sin((j * turn) / 3);
      cylinder(parts, steel, x, 0.852, z, 0.017, 0.021, 6);
      cylinder(parts, black, x, 0.865, z, 0.009, 0.012, 10);
    }
    ring(parts, wire, s * 0.518, 0.858, 1.366, 0.066, 0.006, 32, 6).rotation.x = half;
    ring(parts, steel, s * 0.518, 0.839, 1.366, 0.145, 0.0025, 38, 6).rotation.x = half;
    const lugs = group(parts, s * 0.493, 0.778, 1.12);
    rod(lugs, steel, [0, 0, 0], [0.06 * s, 0, 0.048], 0.014, 12);
    for (const t of [0, 0.034]) disc(lugs, black, t * s, 0, 0.021, 0.022, 0.018, 14);
    hose(
      parts,
      wire,
      [
        [0.62 * s, 0.742, 1.852],
        [0.56 * s, 0.713, 1.615],
        [0.363 * s, 0.719, 1.473],
        [0.323 * s, 0.771, 1.25],
        [0.37 * s, 0.758, 1.08],
        [0.15 * s, 0.806, 1.056],
      ],
      0.008,
    );
    box(parts, black, s * 0.487, 0.614, 2.174, 0.356, 0.284, 0.092, 0.022);
    // The stamped inner wings have rolled edges around the suspension mounts.
    ring(parts, steel, s * 0.518, 0.842, 1.366, 0.126, 0.0034, 30, 6).rotation.x = half;
    for (let j = 0; j < 3; j++) {
      const x = 0.59 * s;
      rod(parts, enamel, [x, 0.831, 1.581 + 0.011 * j], [x, 0.827, 1.728 + 0.031 * j], 0.008, 7);
      box(parts, steel, s * 0.642, 0.841, 1.475 + 0.313 * j, 0.031, 0.015, 0.051, 0.004);
      cylinder(parts, alloy, s * 0.642, 0.849, 1.475 + 0.313 * j, 0.007, 0.011, 6);
    }
    box(parts, steel, s * 0.578, 0.776, 1.143, 0.118, 0.031, 0.087, 0.009);
    for (let j = 0; j < 4; j++)
      box(parts, wire, s * (0.544 + j * 0.022), 0.802, 1.158, 0.017, 0.03, 0.058, 0.003);
    for (const r of [1, 2, 3]) disc(parts, alloy, s * (0.398 + 0.052 * r), 0.62, 2.116, 0.024, 0.066, 12);
  }
  // Pressed slam panel, lamp brackets, latch and fan carrier.
  box(parts, enamel, 0, 0.789, 2.206, 1.448, 0.103, 0.193, 0.022);
  box(parts, enamel, 0, 0.804, 2.123, 0.816, 0.102, 0.169, 0.015);
  for (const sign of [-1, 1]) {
    box(parts, enamel, 0.145 * sign, 0.855, 2.14, 0.178, 0.009, 0.053, 0.004);
    box(parts, steel, 0.327 * sign, 0.856, 2.113, 0.104, 0.004, 0.026, 0.002);
    box(parts, black, 0.327 * sign, 0.859, 2.113, 0.084, 0.004, 0.021, 0.002);
    cylinder(parts, steel, 0.069 * sign, 0.859, 2.173, 0.014, 0.009, 6);
    cylinder(parts, alloy, 0.069 * sign, 0.865, 2.173, 0.007, 0.009, 6);
  }
  box(parts, black, 0, 0.844, 2.239, 0.089, 0.018, 0.079, 0.009);
  box(parts, steel, 0, 0.856, 2.206, 0.048, 0.02, 0.097, 0.009);
  box(parts, alloy, 0, 0.841, 2.257, 0.121, 0.019, 0.085, 0.008);
  cylinder(parts, black, 0, 0.851, 2.265, 0.028, 0.009, 22);
  hose(
    parts,
    wire,
    [
      [-0.7, 0.817, 2.314],
      [-0.33, 0.833, 2.306],
      [0, 0.836, 2.31],
      [0.41, 0.83, 2.307],
      [0.699, 0.816, 2.303],
    ],
    0.007,
  );
  for (const s of [-1, 1]) {
    box(parts, steel, s * 0.235, 0.853, 2.078, 0.036, 0.016, 0.178, 0.006);
    for (const [x, z] of [
      [0.059, 2.245],
      [0.265, 2.261],
      [0.36, 2.23],
      [0.542, 2.273],
      [0.235, 2.133],
    ]) {
      cylinder(parts, black, s * x, 0.854, z, 0.012, 0.011, 6);
    }
  }
  tag(parts, -0.492, 0.844, 2.186, 0.136, 0.057, ["VOLVO", "240   •   B230F"]);
  tag(parts, 0.492, 0.844, 2.186, 0.134, 0.052, ["CAUTION", "COOLING FAN"], "#272030", "#e9b12c");
  batch(parts);
}

export function hoodPanel() {
  // Crown the long hood to meet the level of the fenders. Its front edge
  // follows the grille and clears the surround as it swings up.
  const sheet = new BoxGeometry(1.378, 0.032, 1.302, 30, 1, 24);
  const positions = sheet.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const u = positions.getX(i) / 0.689,
      v = Math.max(0, Math.min(1, positions.getZ(i) / 1.302 + 0.5));
    const crease = 0.004 * Math.exp(-Math.pow((Math.abs(u) - 0.74) / 0.062, 2));
    const offset = 0.018 * u * u + 0.064 * Math.pow(v, 1.38);
    positions.setY(i, positions.getY(i) - offset + crease);
  }
  sheet.computeVertexNormals();
  return sheet;
}
function hood(root, m) {
  const lid = group(root, 0, 0.938, 1.021);
  const { alloy, enamel, steel, black } = m;
  mesh(lid, enamel, hoodPanel(), 0, -0.011, 0.643);
  for (const s of [-1, 1]) {
    const lip = [];
    for (let i = 0; i < 14; i++) {
      const v = i / 13;
      lip.push([s * 0.689, -0.028 - 0.064 * Math.pow(v, 1.38), 1.302 * v - 0.008]);
    }
    hose(lid, black, lip, 0.0034, false, 26, 6);
  }
  box(lid, finish(0xc0bdb0, 0.5, 0.14), 0, -0.061, 0.61, 1.25, 0.03, 1.081, 0.021).rotation.x = 0.048;
  const insulation = finish(0x26282a, 0.92, 0.05);
  box(lid, insulation, 0, -0.075, 0.603, 1.119, 0.023, 0.872, 0.011).rotation.x = 0.048;
  for (let s of [-1, 1]) {
    // Rolled seams and diagonal stiffeners underneath the lid.
    hose(
      lid,
      enamel,
      [
        [0.636 * s, -0.027, 0.035],
        [0.654 * s, -0.056, 0.585],
        [0.627 * s, -0.106, 1.211],
        [0.461 * s, -0.116, 1.22],
        [0.005 * s, -0.119, 1.213],
      ],
      0.021,
    );
    hose(
      lid,
      enamel,
      [
        [0.62 * s, -0.054, 0.191],
        [0.581 * s, -0.067, 0.186],
        [0.136 * s, -0.108, 1.096],
        [0.063 * s, -0.115, 1.148],
      ],
      0.032,
    );
    box(lid, steel, 0.609 * s, -0.046, 0.137, 0.048, 0.035, 0.268, 0.016);
    for (let j = 0; j < 3; j++) cylinder(lid, black, s * 0.615, -0.071, 0.06 + 0.067 * j, 0.012, 0.031, 6);
    cylinder(lid, black, 0.496 * s, -0.123, 1.217, 0.021, 0.024);
    for (const z of [0.258, 0.56, 0.946])
      for (const x of [0.474, 0.174]) {
        const y = -0.088 - (z - 0.603) * 0.048;
        cylinder(lid, black, s * x, y, z, 0.017, 0.007, 18);
        cylinder(lid, steel, s * x, y - 0.004, z, 0.0065, 0.009, 8);
      }
    box(lid, steel, s * 0.604, -0.057, 0.088, 0.031, 0.047, 0.15, 0.007);
    disc(lid, black, s * 0.607, -0.072, 0.129, 0.012, 0.04, 10);
  }
  box(lid, enamel, 0, -0.056, 0.092, 1.25, 0.048, 0.11, 0.024);
  box(lid, enamel, 0, -0.113, 1.161, 1.23, 0.045, 0.102, 0.018);
  box(lid, steel, 0, -0.133, 1.202, 0.135, 0.026, 0.097, 0.01);
  cylinder(lid, alloy, 0, -0.194, 1.207, 0.012, 0.113);
  cylinder(lid, black, 0, -0.24, 1.207, 0.021, 0.028);
  for (let i = 0; i < 6; i++) cylinder(lid, steel, 0, -0.15 - 0.011 * i, 1.207, 0.019, 0.005, 12);
  hose(
    lid,
    black,
    [
      [-0.57, -0.046, 0],
      [-0.559, -0.058, 0.111],
      [-0.367, -0.07, 0.131],
      [0.13, -0.07, 0.129],
      [0.32, -0.069, 0.133],
      [0.335, -0.03, 0.135],
    ],
    0.004,
  );
  for (const x of [-0.476, -0.186, 0.167, 0.32]) box(lid, steel, x, -0.07, 0.13, 0.012, 0.014, 0.023, 0.003);
  for (const x of [-0.335, 0.335]) {
    box(lid, black, x, -0.002, 0.135, 0.026, 0.012, 0.017, 0.005);
    cylinder(lid, black, x, -0.042, 0.134, 0.008, 0.06, 10);
  }
  const sticker = tag(
    lid,
    -0.285,
    -0.138,
    1.162,
    0.21,
    0.071,
    ["B230F", "2.3 L    •    1  3  4  2"],
    "#303440",
    "#c0c4bc",
  );
  sticker.rotation.x = half;
  return batch(lid);
}

function accessories(root, m) {
  const p = group(root);
  const { black, wire, enamel, steel, alloy, scarlet, cap } = m;
  // Master cylinder and reservoir on the brake servo at the firewall.
  disc(p, black, 0.322, 0.686, 1.106, 0.14, 0.135);
  ring(p, steel, 0.322, 0.686, 1.172, 0.135, 0.005);
  disc(p, alloy, 0.322, 0.69, 1.223, 0.038, 0.133);
  box(p, cap, 0.322, 0.761, 1.234, 0.094, 0.082, 0.159, 0.016);
  cylinder(p, black, 0.322, 0.813, 1.262, 0.033, 0.022, 16);
  for (let i = 0; i < 3; i++) {
    const x = 0.266 + i * 0.012;
    hose(
      p,
      steel,
      [
        [0.323, 0.686, 1.228 + 0.021 * i],
        [x, 0.671, 1.242],
        [x, 0.574, 1.209],
        [x + 0.082, 0.52, 1.182],
        [0.477, 0.461, 1.24],
      ],
      0.0032,
    );
  }
  // Tinted screen-wash bottle, coolant tank and windscreen wiper drive.
  box(p, finish(0x88a7b5, 0.42), -0.513, 0.586, 1.933, 0.177, 0.29, 0.241, 0.036);
  box(p, finish(0xcfd4c4), -0.513, 0.729, 1.933, 0.174, 0.046, 0.24, 0.019);
  const washer = finish(0x88aabd, 0.49);
  cylinder(p, washer, -0.513, 0.763, 1.966, 0.046, 0.027, 36);
  ring(p, black, -0.513, 0.752, 1.966, 0.046, 0.003, 24, 5).rotation.x = half;
  box(p, washer, -0.513, 0.776, 2.009, 0.026, 0.01, 0.022, 0.003);
  cylinder(p, black, -0.447, 0.64, 2.032, 0.019, 0.098, 12);
  hose(
    p,
    wire,
    [
      [-0.447, 0.659, 2.032],
      [-0.417, 0.693, 1.967],
      [-0.416, 0.732, 1.931],
      [-0.493, 0.752, 1.844],
      [-0.561, 0.746, 1.802],
      [-0.581, 0.759, 1.481],
      [-0.571, 0.811, 1.154],
    ],
    0.005,
  );
  box(p, cap, -0.448, 0.74, 1.641, 0.181, 0.131, 0.215, 0.029);
  box(p, finish(0xbb9340), -0.448, 0.698, 1.642, 0.184, 0.048, 0.216, 0.023);
  box(p, steel, -0.448, 0.809, 1.69, 0.19, 0.009, 0.027, 0.003);
  cylinder(p, black, -0.447, 0.82, 1.598, 0.041, 0.035);
  ring(p, steel, -0.447, 0.839, 1.598, 0.031, 0.0015, 32, 5).rotation.x = half;
  for (const side of [-1, 1]) {
    const x = -0.448 + side * 0.093;
    box(p, steel, x, 0.748, 1.69, 0.006, 0.134, 0.026, 0.003);
    rod(p, steel, [x, 0.682, 1.69], [x + side * 0.018, 0.65, 1.654], 0.006);
    cylinder(p, alloy, x, 0.816, 1.69, 0.008, 0.009, 6);
  }
  // Tank mould seams and fluid-level marks.
  for (let k = 0; k < 4; k++)
    box(p, steel, -0.41, 0.714 + 0.012 * k, 1.749, k === 0 || k === 3 ? 0.039 : 0.023, 0.003, 0.003);
  box(p, cap, -0.45, 0.728, 1.749, 0.042, 0.004, 0.003);
  for (let i = 0; i < 12; i++) {
    const a = (i * turn) / 12;
    cylinder(p, black, -0.447 + 0.041 * Math.sin(a), 0.819, 1.598 + 0.041 * Math.cos(a), 0.004, 0.023, 6);
  }
  hose(
    p,
    wire,
    [
      [-0.462, 0.735, 1.744],
      [-0.35, 0.73, 1.879],
      [-0.302, 0.796, 1.989],
      [0.133, 0.805, 2.018],
    ],
    0.009,
  );
  rod(p, steel, [-0.575, 0.817, 1.092], [-0.398, 0.817, 1.092], 0.045, 20);
  box(p, black, -0.578, 0.812, 1.09, 0.092, 0.089, 0.102, 0.015);
  // Battery posts, strap, terminals and loom.
  box(p, black, 0.487, 0.563, 1.92, 0.232, 0.241, 0.319, 0.017);
  box(p, wire, 0.487, 0.691, 1.92, 0.242, 0.038, 0.326, 0.006);
  for (let i = 0; i < 6; i++) cylinder(p, black, 0.432, 0.712, 1.807 + i * 0.046, 0.015, 0.009, 12);
  box(p, steel, 0.488, 0.705, 1.894, 0.254, 0.022, 0.021, 0.008);
  for (const i of [-1, 1]) {
    const z = 1.92 + i * 0.117;
    cylinder(p, alloy, 0.573, 0.728, z, 0.018, 0.042, 16);
    box(p, i < 0 ? scarlet : steel, 0.536, 0.735, z, 0.073, 0.022, 0.032, 0.006);
    hose(
      p,
      i < 0 ? scarlet : wire,
      [
        [0.532, 0.732, z],
        [0.496, 0.743, z + 0.027 * i],
        [0.366, 0.715, z],
        [0.329, 0.61, z - 0.073],
        [0.298, 0.488, 1.694],
      ],
      0.009,
    );
  }
  tag(p, 0.504, 0.713, 1.965, 0.106, 0.079, ["12V", "BATTERY"], "#efeee8", "#25324a");
  tag(p, 0.49, 0.713, 1.85, 0.071, 0.036, ["Pb", "RECYCLE"], "#101d28", "#c1bcb1");
  box(p, steel, 0.487, 0.445, 1.92, 0.259, 0.018, 0.342, 0.009);
  for (const s of [-1, 1]) {
    const x = 0.487 + s * 0.122;
    cylinder(p, steel, x, 0.581, 1.894, 0.004, 0.29, 10);
    cylinder(p, alloy, x, 0.724, 1.894, 0.0085, 0.012, 6);
    const z = 1.92 + s * 0.117;
    cylinder(p, steel, 0.573, 0.751, z, 0.012, 0.007, 6);
    box(p, s < 0 ? scarlet : alloy, 0.53, 0.744, z, 0.038, 0.017, 0.04, 0.005);
    box(p, black, 0.53, 0.754, z, 0.021, 0.002, 0.005);
    if (s < 0) box(p, black, 0.53, 0.754, z, 0.005, 0.002, 0.021);
  }
  box(p, black, 0.515, 0.638, 1.66, 0.151, 0.187, 0.151, 0.024);
  cylinder(p, wire, 0.515, 0.741, 1.649, 0.039, 0.03, 14);
  for (let i = 0; i < 5; i++) {
    hose(
      p,
      i % 2 === 0 ? wire : steel,
      [
        [0.478, 0.628, 1.657],
        [0.33, 0.616 + i * 0.012, 1.685],
        [0.31, 0.536 + i * 0.013, 1.647],
        [0.137, 0.426 + i * 0.013, 1.54],
      ],
      0.0047,
    );
  }
  // Loom along the firewall and inner fender. Separate wires catch a fine
  // highlight when the viewer orbits the engine with the work light on.
  for (let j = 0; j < 4; j++) {
    const y = 0.805 + 0.012 * j;
    hose(
      p,
      j === 2 ? steel : wire,
      [
        [-0.56, y, 1.132],
        [-0.29, y + 0.015, 1.073],
        [-0.011, y + 0.006, 1.081],
        [0.216, y, 1.064],
        [0.457, y, 1.108],
        [0.56, y - 0.012, 1.181],
      ],
      0.0047,
    );
  }
  for (const x of [-0.369, -0.133, 0.158, 0.39]) box(p, black, x, 0.831, 1.074, 0.023, 0.072, 0.063, 0.008);
  for (const s of [-1, 1]) {
    hose(
      p,
      wire,
      [
        [0.561 * s, 0.743, 1.118],
        [0.403 * s, 0.736, 1.195],
        [0.334 * s, 0.681, 1.375],
        [0.364 * s, 0.699, 1.56],
        [0.342 * s, 0.72, 1.823],
        [0.46 * s, 0.695, 2.092],
      ],
      0.011,
    );
    for (const [z, x, y] of [
      [1.236, 0.379, 0.717],
      [1.413, 0.339, 0.682],
      [1.568, 0.366, 0.7],
    ]) {
      box(p, black, x * s, y, z, 0.029, 0.03, 0.018, 0.005);
      box(p, steel, (x + 0.026) * s, y - 0.013, z, 0.065, 0.006, 0.016);
    }
  }
  box(p, black, 0.574, 0.758, 1.52, 0.091, 0.135, 0.166, 0.012);
  box(p, wire, 0.574, 0.829, 1.52, 0.099, 0.017, 0.161, 0.004);
  for (let i = 0; i < 3; i++)
    box(p, i === 0 ? scarlet : steel, 0.551, 0.837, 1.478 + 0.031 * i, 0.049, 0.008, 0.018, 0.003);
  hose(
    p,
    black,
    [
      [-0.461, 0.694, 1.619],
      [-0.357, 0.631, 1.625],
      [-0.298, 0.577, 1.652],
      [-0.285, 0.519, 1.784],
      [-0.268, 0.467, 1.945],
    ],
    0.017,
  );
  batch(p);
}

export function volvo240() {
  const { root } = car({ kind: "sedan", color: 0xf0ede3 }, { open: true });
  const m = {
    enamel: finish(0xe6e1d2, 0.33, 0.28),
    steel: finish(0x797b78, 0.47, 0.78),
    alloy: finish(0xd3d1c7, 0.34, 0.68),
    black: finish(0x1d2026, 0.51, 0.24),
    wire: finish(0x15161a, 0.72, 0.04),
    scarlet: finish(0xad2822, 0.55, 0.13),
    cap: finish(0xe1d7ad, 0.53, 0.03),
  };
  const bay = group(root);
  const lid = hood(root, m);
  let motor;
  shadow(root, 0, 0.016, 0, 3.55, 6.345, 0.98, 0.68);
  shadow(root, 0, 0.023, 0, 2.63, 5.76, 0.88, 0.61);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) shadow(root, 0.762 * s, 0.026, t * 1.338, 0.78, 0.99, 0.91, 0.41);
  let start = 0,
    end = 0;
  const views = {
    volvo: {
      center: [0, 0.783, 1.575],
      distance: 1.824,
      yaw: -0.12,
      pitch: 0.835,
      height: 1.49,
      width: 1.861,
      orbit: 1.18,
      tilt: [0.215, 1.46],
    },
    spark: {
      center: [-0.038, 0.803, 1.548],
      distance: 1.107,
      yaw: 0.136,
      pitch: 0.93,
      height: 0.66,
      width: 0.798,
      orbit: 1.28,
      tilt: [0.24, 1.48],
    },
    intake: {
      center: [0.131, 0.731, 1.45],
      distance: 0.962,
      yaw: 1.014,
      pitch: 0.87,
      height: 0.69,
      width: 0.842,
      orbit: 1.1,
      tilt: [0.35, 1.44],
    },
    cooling: {
      center: [-0.028, 0.677, 1.85],
      distance: 1.18,
      yaw: -0.863,
      pitch: 1.155,
      height: 0.689,
      width: 0.791,
      orbit: 1.3,
      tilt: [0.35, 1.42],
    },
  };
  return {
    root,
    views,
    pins: (key) =>
      key === "volvo"
        ? [
            ["spark", "Spark leads", [-0.193, 0.884, 1.568]],
            ["intake", "Air & fuel", [0.193, 0.805, 1.314]],
            ["cooling", "Cooling", [0.025, 0.815, 1.936]],
          ]
        : [],
    select(key, animated) {
      start = lid.rotation.x;
      end = vehicle(key) === "volvo" ? -1.235 : 0;
      if (!animated) start = end;
      if (end && !motor) {
        shell(bay, m);
        accessories(bay, m);
        motor = redblock(bay, m);
      }
      motor?.select(key);
    },
    update(t, ms) {
      lid.rotation.x = start + (end - start) * Math.min(1, t * 1.4);
      bay.visible = lid.rotation.x < -0.001;
      motor?.update(ms);
    },
  };
}
