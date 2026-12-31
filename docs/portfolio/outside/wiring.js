import { traceLight } from "./tracer.js";
import {
  group,
  seed,
  oval,
  extrude,
  box,
  cylinder,
  ring,
  rod,
  disc,
  drawing,
  hose,
  plane,
  batch,
  finish,
  half,
  turn,
} from "../arcade/parts.js";

// Display assembly. Locations are composed for visibility in the cutaway.
// The looms illustrate the build, without prescribing connections or sizing.
function decal(parent, x, y, z, w, h, draw, flat = true) {
  const map = drawing(512, 256, draw);
  const panel = plane(parent, finish(0xffffff, 0.48, 0.14, { map }), x, y, z, w, h);
  panel.rotation.order = "YXZ";
  panel.rotation.y = -half;
  if (flat) panel.rotation.x = -half;
  return panel;
}
function stud(p, m, x, y, z) {
  cylinder(p, m.rim, x, y, z, 0.011, 0.005, 12);
  cylinder(p, m.steel, x, y + 0.006, z, 0.008, 0.009, 6);
  cylinder(p, m.iron, x, y + 0.011, z, 0.0039, 0.008, 8);
}
function platform(p, m, rear = true) {
  box(p, m.wood, 0, 0, 0, 0.731, 0.031, 0.513, 0.004);
  box(p, m.ply, 0.352, 0.171, 0, 0.024, 0.322, 0.509, 0.003);
  if (rear) box(p, m.wood, 0, 0.174, -0.246, 0.724, 0.329, 0.024, 0.004);
  else box(p, m.wood, 0, 0.02, -0.246, 0.719, 0.025, 0.023, 0.003);
  for (const x of [-0.347, 0.343]) {
    box(p, m.wood, x, 0.061, 0.24, 0.025, 0.104, 0.022);
    box(p, m.iron, x, 0.026, 0, 0.017, 0.018, 0.417);
    for (let j = 0; j < 6; j++) cylinder(p, m.steel, x, 0.034, 0.18 - 0.067 * j, 0.004, 0.005, 6);
  }
}
function batteryBank(root, m) {
  const p = group(root, -0.743, 0.914, -1.179);
  platform(p, m);
  // House battery, clamp strap and terminal boots.
  box(p, m.iron, -0.008, 0.029, -0.095, 0.466, 0.022, 0.229, 0.01);
  box(p, m.black, -0.005, 0.143, -0.095, 0.426, 0.222, 0.207, 0.014);
  box(p, m.tire, -0.005, 0.254, -0.095, 0.443, 0.029, 0.219, 0.007);
  for (const x of [-0.205, 0.191]) {
    // Woven lifting straps fold against the sides of the case.
    hose(
      p,
      m.tire,
      [
        [x, 0.203, -0.184],
        [x + Math.sign(x) * 0.02, 0.166, -0.144],
        [x + Math.sign(x) * 0.024, 0.153, -0.094],
        [x + Math.sign(x) * 0.02, 0.164, -0.043],
        [x, 0.207, -0.006],
      ],
      0.008,
    );
    for (const z of [-0.169, -0.017]) box(p, m.iron, x, 0.211, z, 0.028, 0.031, 0.033, 0.004);
  }
  for (const z of [-0.19, 0]) {
    box(p, m.tire, -0.008, 0.279, z, 0.389, 0.016, 0.015, 0.005);
    box(p, m.black, -0.005, 0.242, z + Math.sign(z + 0.09) * 0.011, 0.405, 0.012, 0.013, 0.003);
  }
  for (const s of [-1, 1]) {
    const strap = group(p, 0.154, 0, -0.095);
    box(strap, m.black, 0, 0.156, 0.115 * s, 0.027, 0.247, 0.009, 0.003);
    rod(strap, m.iron, [-0.013, 0.036, 0.122 * s], [0.013, 0.036, 0.122 * s], 0.006, 8);
  }
  box(p, m.iron, 0.154, 0.287, -0.095, 0.027, 0.008, 0.236, 0.003);
  box(p, m.tire, 0.154, 0.29, -0.095, 0.023, 0.006, 0.232);
  for (const x of [0.139, 0.169]) box(p, m.rim, x, 0.296, -0.095, 0.003, 0.006, 0.038);
  for (const z of [-0.114, -0.077]) rod(p, m.rim, [0.139, 0.297, z], [0.169, 0.297, z], 0.0032, 9);
  const label = decal(p, -0.007, 0.269, -0.095, 0.242, 0.067, (g, w, h) => {
    g.fillStyle = "#121418";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f7f6ee";
    g.font = "bold 99px Arial";
    g.fillText("12.8V 100Ah", 15, 169, w - 29);
    g.fillStyle = "#e43f19";
    g.fillRect(4, 26, w - 8, 15);
    g.fillRect(4, 200, w - 8, 15);
    g.fillStyle = "#fd7835";
    g.font = "bold 31px Arial";
    g.fillText("LiFePO4   /   HOUSE", 107, 248);
  });
  label.rotation.y = 0;
  for (const sign of [-1, 1]) {
    const z = -0.095 + sign * 0.064;
    cylinder(p, sign === 1 ? m.hot : m.black, -0.171, 0.275, z, 0.023, 0.014, 20);
    cylinder(p, m.copper, -0.171, 0.285, z, 0.014, 0.009, 16);
    stud(p, m, -0.171, 0.289, z);
    box(p, m.wood, sign * 0.241, 0.083, -0.095, 0.02, 0.086, 0.244, 0.007);
  }
  hose(
    p,
    m.tire,
    [
      [0.098, 0.08, 0.186],
      [0.182, 0.084, 0.216],
      [0.265, 0.05, 0.142],
      [0.321, 0.074, 0.144],
      [0.354, 0.082, 0.147],
    ],
    0.009,
  );
  // Raised bus bars inside the same plywood bay, with a small blue shunt.
  for (const z of [0.066, 0.192]) {
    box(p, z < 0.1 ? m.black : m.hot, -0.134, 0.036, z, 0.274, 0.036, 0.038, 0.009);
    box(p, m.steel, -0.134, 0.056, z, 0.241, 0.007, 0.029, 0.003);
    for (let i = 0; i < 6; i++) stud(p, m, -0.238 + i * 0.041, 0.062, z);
  }
  box(p, m.victron, 0.098, 0.036, 0.151, 0.08, 0.033, 0.137, 0.007);
  box(p, m.copper, 0.098, 0.056, 0.151, 0.049, 0.025, 0.121, 0.002);
  for (let i = 0; i < 4; i++) box(p, m.iron, 0.098, 0.066, 0.132 + i * 0.011, 0.049, 0.01, 0.003);
  for (const [x, z] of [
    [0.098, 0.188],
    [-0.116, 0.192],
    [-0.237, 0.066],
  ])
    ring(p, m.copper, x, 0.066, z, 0.011, 0.002, 10, 5).rotation.x = half;
  for (const z of [0.11, 0.188]) stud(p, m, 0.098, 0.071, z);
  hose(
    p,
    m.tire,
    [
      [-0.171, 0.297, -0.161],
      [-0.252, 0.293, -0.163],
      [-0.29, 0.233, -0.104],
      [-0.293, 0.101, 0.008],
      [-0.237, 0.066, 0.065],
    ],
    0.009,
  );
  hose(
    p,
    m.greenWire,
    [
      [-0.171, 0.297, -0.031],
      [-0.083, 0.313, -0.006],
      [0.214, 0.199, 0.083],
      [0.276, 0.073, 0.191],
      [0.338, 0.078, 0.15],
    ],
    0.007,
  );
  hose(
    p,
    m.tire,
    [
      [-0.033, 0.067, 0.066],
      [0.046, 0.098, 0.06],
      [0.098, 0.084, 0.111],
    ],
    0.009,
  );
  hose(
    p,
    m.hot,
    [
      [-0.116, 0.072, 0.192],
      [-0.081, 0.119, 0.208],
      [0.175, 0.113, 0.228],
      [0.296, 0.157, 0.117],
    ],
    0.007,
  );
  // The black waste pipe turns down behind the battery. Add sockets,
  // clean-out fitting and the thinner white water lines visible alongside it.
  hose(
    p,
    m.black,
    [
      [0.305, 0.052, 0.205],
      [0.305, 0.238, 0.205],
      [0.305, 0.29, 0.183],
      [0.305, 0.319, 0.135],
      [0.305, 0.319, -0.126],
      [0.288, 0.319, -0.169],
      [0.216, 0.319, -0.196],
      [-0.223, 0.319, -0.196],
      [-0.273, 0.284, -0.196],
      [-0.281, 0.226, -0.196],
      [-0.281, 0.02, -0.196],
    ],
    0.021,
    false,
    45,
    12,
  );
  for (const x of [0.305, -0.281]) {
    const z = x > 0.25 ? 0.205 : -0.196;
    cylinder(p, m.tire, x, 0.218, z, 0.026, 0.02, 14);
    cylinder(p, m.tire, x, 0.045, z, 0.029, 0.028, 14);
  }
  for (const z of [-0.119, 0.091]) {
    disc(p, m.tire, 0.305, 0.319, z, 0.0255, 0.023, 18);
    box(p, m.black, 0.329, 0.315, z, 0.033, 0.056, 0.016, 0.004);
  }
  disc(p, m.tire, 0.305, 0.319, -0.02, 0.025, 0.067, 18);
  rod(p, m.tire, [0.305, 0.319, -0.02], [0.258, 0.319, -0.02], 0.023, 14);
  rod(p, m.black, [0.253, 0.319, -0.02], [0.265, 0.319, -0.02], 0.027, 16);
  rod(p, m.tire, [0.242, 0.319, -0.02], [0.255, 0.319, -0.02], 0.018, 8);
  for (let i = 0; i < 2; i++) {
    const x = 0.228 + i * 0.023;
    hose(
      p,
      m.ivory,
      [
        [x, 0.021, 0.225],
        [x, 0.039, 0.094],
        [x, 0.124, -0.018],
        [x, 0.143, -0.078],
        [0.342, 0.143, -0.078 - i * 0.029],
      ],
      0.0065,
    );
    disc(p, m.trim, x, 0.031, 0.163, 0.0093, 0.015, 8);
    rod(p, m.trim, [0.288, 0.143, -0.076 - i * 0.023], [0.311, 0.143, -0.076 - i * 0.023], 0.011, 8);
  }
  // Translucent cover, colored blade fuses and a terminal bank.
  box(p, m.tire, 0.325, 0.18, 0.077, 0.032, 0.136, 0.088, 0.007);
  for (const side of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const y = 0.136 + j * 0.021;
      rod(p, m.steel, [0.295, y, 0.077 + side * 0.035], [0.31, y, 0.077 + side * 0.035], 0.005, 8);
      box(
        p,
        [m.yellow, m.hot, m.blue, m.yellow, m.hot][j],
        0.297,
        y,
        0.077 + side * 0.014,
        0.022,
        0.011,
        0.021,
        0.002,
        1,
      );
    }
  box(
    p,
    finish(0xd1d8de, 0.27, 0.28, { transparent: true, opacity: 0.31, depthWrite: false }),
    0.295,
    0.18,
    0.077,
    0.031,
    0.137,
    0.091,
    0.007,
  );
  // Flexible black loom follows the far wall and comes through the divider.
  hose(
    p,
    m.tire,
    [
      [0.17, 0.037, 0.242],
      [0.197, 0.04, 0.129],
      [0.256, 0.061, 0.015],
      [0.298, 0.072, -0.135],
      [0.358, 0.079, -0.137],
    ],
    0.012,
  );
  for (let i = 0; i < 16; i++)
    disc(p, m.black, 0.171 + 0.00183 * i, 0.037 + 0.00025 * i, 0.232 - i * 0.0065, 0.014, 0.0029, 9);
  for (const z of [-0.138, 0.15]) rod(p, m.tire, [0.334, 0.081, z], [0.361, 0.081, z], 0.02, 15);
  for (let j = 0; j < 3; j++)
    hose(
      p,
      [m.hot, m.blue, m.greenWire][j],
      [
        [0.311, 0.129 + 0.021 * j, 0.117],
        [0.27, 0.119 + 0.017 * j, 0.142],
        [0.215, 0.051, 0.158 + 0.011 * j],
        [0.179, 0.046, 0.193],
      ],
      0.0035,
    );
  return batch(p, "battery");
}
function inverter(root, m) {
  const p = group(root, -0.743, 0.914, 0.267);
  platform(p, m, false);
  // Formed shell and mounting feet follow the 12/1200 dimension drawing.
  const body = group(p, -0.053, 0.0155, -0.009);
  const section = [
    [-0.094, 0],
    [-0.091, 0.044],
    [-0.081, 0.106],
    [-0.076, 0.112],
    [-0.059, 0.115],
    [0.059, 0.115],
    [0.076, 0.112],
    [0.081, 0.106],
    [0.091, 0.044],
    [0.094, 0],
  ];
  extrude(body, m.victron, section, 0.294, 0.0016);
  for (const s of [-1, 1]) {
    const cap = extrude(body, m.blue, section, 0.029, 0.0014);
    cap.position.z = 0.157 * s;
    cap.scale.x = 1.02;
    cap.scale.y = 1.013;
    box(body, m.black, 0, 0.056, s * 0.163, 0.166, 0.104, 0.021, 0.005);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 25; i++) {
        const x = 0.0063 * (i - 12),
          y = 0.011 + j * 0.0125;
        if (
          (s > 0 && Math.abs(x) < 0.036 && Math.abs(y - 0.058) < 0.035) ||
          (s < 0 &&
            ((Math.abs(x - 0.017) < 0.021 && Math.abs(y - 0.051) < 0.028) || (x < -0.023 && y < 0.07)))
        )
          continue;
        box(body, m.iron, x, y, s * 0.174, 0.0031, 0.0096, 0.0015);
      }
    for (let i = 0; i < 4; i++)
      box(body, m.blue, s * (0.093 - i * 0.0015), 0.012 + 0.009 * i, 0, 0.005, 0.003, 0.286, 0.001, 1);
    for (const z of [-0.116, 0.118]) {
      const lug = extrude(
        body,
        m.blue,
        [
          [0.083, -0.027],
          [0.112, -0.017],
          [0.116, -0.009],
          [0.116, 0.01],
          [0.112, 0.017],
          [0.083, 0.027],
        ],
        0.003,
        0.0008,
      );
      lug.rotation.x = -half;
      lug.rotation.z = s < 0 ? Math.PI : 0;
      lug.position.set(0, 0.002, z);
      stud(body, m, s * 0.102, 0.006, z);
    }
    // Two raised ridges frame the blue panel and the orange stripe.
    box(body, m.blue, s * 0.058, 0.115, 0, 0.002, 0.0028, 0.333);
  }
  // Power and status details are visible when orbiting down to the end cap.
  for (const s of [-1, 1]) {
    const x = 0.017 + s * 0.0085;
    box(body, s > 0 ? m.hot : m.tire, x, 0.053, -0.187, 0.016, 0.047, 0.028, 0.002);
    disc(body, m.iron, x, 0.063, -0.202, 0.005, 0.004, 12);
    disc(body, m.copper, x, 0.043, -0.201, 0.0064, 0.007, 12);
    disc(body, s < 0 ? m.hot : m.greenWire, -0.038 + s * 0.007, 0.057, -0.175, 0.0025, 0.004, 12);
  }
  box(body, m.black, -0.037, 0.039, -0.176, 0.029, 0.018, 0.008, 0.001);
  box(body, m.tire, -0.037, 0.039, -0.18, 0.022, 0.013, 0.006, 0.001).rotation.y = -0.15;
  box(body, m.pcb, -0.028, 0.016, -0.177, 0.012, 0.011, 0.009);
  for (let i = 0; i < 2; i++) disc(body, m.brass, -0.031 + 0.006 * i, 0.016, -0.182, 0.002, 0.001, 9);
  disc(body, m.rim, -0.056, 0.011, -0.178, 0.008, 0.009, 6);
  // Recessed AC outlet.
  box(body, m.tire, 0, 0.058, 0.175, 0.066, 0.062, 0.004, 0.002);
  for (const x of [-0.009, 0.009]) box(body, m.black, x, 0.066, 0.178, 0.0035, 0.014, 0.002, 0.0007);
  disc(body, m.black, 0, 0.047, 0.178, 0.0049, 0.002, 14);
  decal(body, 0, 0.1171, 0, 0.284, 0.112, (g, w, h) => {
    g.fillStyle = "#16769a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ff8521";
    g.fillRect(14, 197, w - 28, 13);
    g.fillStyle = "#fff";
    g.font = "bold 18px Arial";
    g.fillText("victron energy", 18, 126);
    g.font = "19px Arial";
    g.fillText("pure sinewave inverter", 270, 120, 218);
    g.font = "bold 26px Arial";
    g.fillText("Phoenix 12 | 1200", 269, 152, 218);
  });
  // Insulated cable loops and the selector on the plywood divider.
  for (const s of [-1, 1]) {
    const x = -0.036 + s * 0.0085,
      cable = s < 0 ? m.tire : m.hot;
    disc(p, cable, x, 0.058, -0.214, 0.007, 0.011, 14);
    hose(
      p,
      cable,
      [
        [x, 0.058, -0.216],
        [x + 0.016, 0.05 + s * 0.008, -0.224],
        [0.086, 0.049 + s * 0.008, -0.221],
        [0.133 + s * 0.012, 0.05, -0.173],
        [0.159 + s * 0.009, 0.041, -0.071],
        [0.159 + s * 0.009, 0.048, 0.086],
        [0.202, 0.067 + s * 0.009, 0.177],
        [0.342, 0.081 + s * 0.009, 0.194],
      ],
      0.006,
      false,
      32,
      9,
    );
    box(p, m.ply, 0.159, 0.023, s * 0.064, 0.079, 0.014, 0.028, 0.003);
    hose(
      p,
      m.black,
      [
        [0.131, 0.026, s * 0.064],
        [0.145, 0.054, s * 0.064],
        [0.174, 0.054, s * 0.064],
        [0.19, 0.026, s * 0.064],
      ],
      0.006,
      false,
      10,
      6,
    );
  }
  for (const [y, z, r] of [
    [0.081, 0.194, 0.022],
    [0.078, -0.183, 0.017],
  ])
    rod(p, m.tire, [0.328, y, z], [0.36, y, z], r, 18);
  box(p, m.ivory, 0.296, 0.172, 0.108, 0.091, 0.154, 0.149, 0.011);
  box(p, m.iron, 0.244, 0.172, 0.108, 0.017, 0.127, 0.128, 0.006);
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      rod(
        p,
        m.steel,
        [0.23, 0.172 + s * 0.052, 0.108 + t * 0.05],
        [0.24, 0.172 + s * 0.052, 0.108 + t * 0.05],
        0.0048,
        9,
      );
  rod(p, m.black, [0.218, 0.172, 0.108], [0.24, 0.172, 0.108], 0.046, 28);
  rod(p, m.tire, [0.209, 0.172, 0.108], [0.219, 0.172, 0.108], 0.036, 24);
  const knob = group(p, 0.193, 0.172, 0.108);
  knob.rotation.x = -0.59;
  box(knob, m.black, 0, 0, 0, 0.042, 0.019, 0.074, 0.009);
  box(knob, m.trim, -0.022, 0, -0.018, 0.002, 0.005, 0.025);
  rod(p, m.iron, [0.332, 0.16, -0.013], [0.345, 0.16, -0.013], 0.016, 14);
  hose(
    p,
    m.blue,
    [
      [0.297, 0.158, 0.051],
      [0.291, 0.157, 0.004],
      [0.311, 0.16, -0.014],
      [0.343, 0.16, -0.013],
    ],
    0.007,
  );
  return batch(p, "inverter");
}
function panel(root, m) {
  const p = group(root, 0.824, 1.373, -0.614);
  // Folded steel box with exposed breakers, terminal rows and bundled leads.
  box(p, m.iron, 0.065, 0, 0, 0.025, 0.367, 0.473, 0.006);
  for (const s of [-1, 1]) {
    box(p, m.iron, 0, 0.181 * s, 0, 0.158, 0.009, 0.482);
    box(p, m.iron, 0, 0, s * 0.237, 0.169, 0.37, 0.011);
    for (let j = 0; j < 5; j++)
      rod(p, m.rim, [-0.084, s * 0.181, (j - 2) * 0.106], [-0.076, s * 0.181, (j - 2) * 0.106], 0.0055, 8);
  }
  for (let j = 0; j < 6; j++) {
    const z = -0.123 + j * 0.047;
    box(p, m.black, -0.014, 0.071, z, 0.115, 0.137, 0.043, 0.005);
    box(p, m.tire, -0.074, 0.067, z, 0.012, 0.058, 0.031, 0.003);
    box(p, m.iron, -0.088, 0.08, z, 0.032, 0.026, 0.029, 0.005).rotation.z = -0.18;
    rod(p, m.steel, [-0.059, 0.016, z], [-0.073, 0.016, z], 0.008, 12);
    decal(
      p,
      -0.078,
      0.123,
      z,
      0.039,
      0.019,
      (g, w, h) => {
        g.fillStyle = "#1b1b22";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#f2eeee";
        g.font = "bold 128px Arial";
        g.fillText("ON / I", 43, 176);
      },
      false,
    );
    const port = -0.104 + j * 0.035;
    hose(
      p,
      m.tire,
      [
        [-0.018, 0.018, z],
        [-0.017, -0.024, z],
        [-0.05, -0.053, z - 0.021],
        [-0.021, -0.121, port],
      ],
      0.005,
    );
    hose(
      p,
      m.trim,
      [
        [-0.044, -0.124, port],
        [0.014, -0.084, z - 0.045],
        [-0.028, 0.034 - j * 0.017, -0.107],
        [-0.024, 0.104 - 0.028 * j, -0.185],
      ],
      0.0043,
    );
    hose(
      p,
      m.copper,
      [
        [-0.044, -0.124, port],
        [-0.055, -0.062, z + 0.054],
        [0.019, -0.051, 0.121],
        [-0.024, 0.076 - 0.028 * j, 0.185],
      ],
      0.003,
    );
  }
  box(p, m.black, -0.009, -0.121, -0.015, 0.036, 0.066, 0.249, 0.008);
  for (const s of [-1, 1]) {
    box(p, m.brass, -0.016, 0.011, s * 0.185, 0.024, 0.267, 0.028, 0.003);
    for (let j = 0; j < 9; j++) {
      const y = j * 0.028 - 0.092;
      rod(p, m.steel, [-0.041, y, s * 0.185], [-0.022, y, s * 0.185], 0.009, 8);
      box(p, m.iron, -0.042, y, s * 0.185, 0.001, 0.003, 0.011).rotation.x = 0.75;
    }
  }
  hose(
    p,
    m.greenWire,
    [
      [-0.024, -0.064, 0.185],
      [-0.062, 0.006, 0.149],
      [-0.064, -0.032, 0.07],
      [-0.039, -0.118, 0.096],
    ],
    0.005,
  );
  // Folded return around the opening, punched knockouts and vent slots.
  for (const side of [-1, 1]) {
    box(p, m.tire, -0.079, side * 0.175, 0, 0.006, 0.017, 0.466);
    box(p, m.tire, -0.078, 0, side * 0.231, 0.011, 0.348, 0.016);
    for (let i = 0; i < 10; i++)
      box(p, m.black, -0.012, -0.137 + i * 0.03, side * 0.231, 0.073, 0.012, 0.004);
    for (let j = 0; j < 2; j++) {
      const z = side * (0.053 + 0.076 * j);
      const knockout = ring(p, m.tire, 0.051, -0.059, z, 0.024, 0.0022, 18, 5);
      knockout.rotation.y = half;
      rod(p, m.iron, [0.048, -0.059, z], [0.053, -0.059, z], 0.022, 17);
    }
    for (let i = 0; i < 4; i++) {
      const z = -0.108 + i * 0.072;
      cylinder(p, m.rim, 0.009, side * 0.177, z, 0.019, 0.003, 18);
      cylinder(p, m.iron, 0.009, side * 0.174, z, 0.017, 0.005, 18);
    }
  }
  // Replace the repeated flat cap with lugs and a folded handle.
  for (let j = 0; j < 6; j++) {
    const z = -0.123 + 0.047 * j;
    box(p, m.tire, -0.106, 0.079, z, 0.012, 0.019, 0.034, 0.003, 1);
    for (let i = -1; i <= 1; i++) box(p, m.iron, -0.112, 0.079 + 0.004 * i, z, 0.003, 0.0016, 0.027);
    box(p, m.iron, -0.075, 0.016, z, 0.005, 0.002, 0.015).rotation.x = 0.92;
    box(p, m.iron, -0.075, 0.016, z, 0.005, 0.002, 0.015).rotation.x = 0.92 + half;
    box(p, m.iron, -0.079, 0.001, z, 0.021, 0.009, 0.039);
    const port = -0.104 + j * 0.035;
    rod(p, j === 2 ? m.amber : m.ivory, [-0.054, -0.12, port], [-0.026, -0.12, port], 0.014, 13);
    ring(p, m.tire, -0.055, -0.12, port, 0.011, 0.002, 14, 6).rotation.y = half;
  }
  return batch(p, "breakers");
}
// A separate view of the component side. The tactile switches and four
// diffused lenses share state with the faceplate on the right.
function board(parent, m) {
  const pcb = group(parent, 0.019, 0.015, -0.075);
  pcb.rotation.y = -half;
  box(pcb, m.pcb, 0, 0, 0, 0.114, 0.148, 0.004, 0.0018);
  const mask = drawing(384, 512, (g, w, h) => {
    g.fillStyle = "#117951";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#37a56e";
    g.lineWidth = 2;
    const rand = seed(75);
    for (let i = 0; i < 28; i++) {
      const x = 22 + rand() * (w - 44),
        y = rand() * h;
      const x1 = 42 + rand() * (w - 84),
        s = x1 < x ? -1 : 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + 24);
      g.lineTo(x + 19 * s, y + 43);
      g.lineTo(x1, y + 43);
      g.lineTo(x1, y + 118);
      g.stroke();
    }
    g.fillStyle = "#ebeacf";
    g.font = "12px monospace";
    g.fillText("LEVEL     J1", 248, 31);
  });
  mask.userData.switches = true;
  plane(pcb, finish(0xffffff, 0.49, 0.16, { map: mask }), 0, 0, 0.0024, 0.113, 0.147);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = 0.049 * s,
        y = 0.066 * t;
      disc(pcb, m.brass, x, y, 0.003, 0.0056, 0.0014, 13);
      disc(pcb, m.steel, x, y, 0.005, 0.0042, 0.004, 8);
      for (const a of [0, half]) box(pcb, m.iron, x, y, 0.007, 0.005, 0.0009, 0.0005).rotation.z = a + 0.3;
      disc(pcb, m.brass, x, y, -0.008, 0.0043, 0.015, 10);
    }
  // Quad comparator and gull-wing legs. Keep the part ID readable on zoom.
  box(pcb, m.black, -0.027, 0.019, 0.008, 0.016, 0.046, 0.009, 0.001);
  const id = drawing(200, 68, (g, w, h) => {
    g.fillStyle = "#252731";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#e2e2e0";
    g.font = "bold 31px monospace";
    g.fillText("LM339N", 20, 43);
  });
  plane(pcb, finish(0xffffff, 0.52, 0.15, { map: id }), -0.027, 0.019, 0.013, 0.039, 0.013).rotation.z =
    -half;
  disc(pcb, m.iron, -0.031, 0.039, 0.013, 0.0015, 0.0008, 10);
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const y = 0.003 + i * 0.0053,
        x = -0.027 + 0.0098 * s;
      box(pcb, m.steel, x, y, 0.007, 0.005, 0.0021, 0.002);
      disc(pcb, m.steel, x + 0.002 * s, y, 0.005, 0.0019, 0.0046, 8);
    }
  const lamps = [],
    keys = [];
  for (let j = 0; j < 4; j++) {
    const y = 0.044 - j * 0.0195;
    const lens = finish(0xb31a12, 0.18, 0.09, { emissive: 0xff260b, emissiveIntensity: 0 });
    lamps.push(lens);
    for (const s of [-1, 1]) disc(pcb, m.steel, -0.049 + s * 0.0019, y, 0.007, 0.0009, 0.009, 7);
    disc(pcb, lens, -0.049, y, 0.013, 0.0042, 0.007, 14);
    oval(pcb, lens, -0.049, y, 0.016, 0.0083, 0.0083, 0.01, 12);
  }
  for (let i = 0; i < 5; i++) {
    const y = 0.037 - i * 0.0235;
    const button = finish(0x434651, 0.39, 0.13);
    button.userData.switchIndex = i;
    keys.push(button);
    box(pcb, m.steel, 0.029, y, 0.0065, 0.015, 0.015, 0.007, 0.001);
    disc(pcb, button, 0.029, y, 0.014, 0.0057, 0.013, 16);
    disc(pcb, button, 0.029, y, 0.021, 0.0041, 0.003, 14);
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        disc(pcb, m.iron, 0.029 + 0.0057 * s, y + 0.0057 * t, 0.0098, 0.0011, 0.002, 8);
    if (i > 0) box(pcb, m.rim, 0.029, y + 0.011, 0.003, 0.018, 0.0006, 0.0005);
  }
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < (row < 2 ? 5 : 10); i++) {
      const x = 0.014 - i * 0.0065,
        y = 0.038 - row * 0.021;
      const paint = [m.ivory, m.piping, m.hot, m.rim, m.blue][(row * 2 + i) % 5];
      cylinder(pcb, paint, x, y, 0.006, 0.0023, 0.01, 8);
      for (const k of [-1, 1]) {
        cylinder(pcb, k === 1 ? m.copper : m.tire, x, y + k * 0.0025, 0.006, 0.0024, 0.00095, 8);
        disc(pcb, m.steel, x, y + k * 0.0068, 0.0042, 0.0017, 0.0036, 7);
        cylinder(pcb, m.steel, x, y + k * 0.0055, 0.0056, 0.00084, 0.0029, 6);
      }
    }
  }
  disc(pcb, m.blue, 0.045, -0.018, 0.011, 0.0058, 0.017, 16);
  disc(pcb, m.steel, 0.045, -0.018, 0.02, 0.0048, 0.001, 16);
  // Connector and harness behind the loose cover.
  box(pcb, m.hot, 0.061, 0.018, 0.009, 0.022, 0.043, 0.014, 0.002);
  for (let i = 0; i < 7; i++) {
    const y = 0.034 - 0.0056 * i;
    box(pcb, m.copper, 0.052, y, 0.01, 0.016, 0.0017, 0.0017);
    box(pcb, m.iron, 0.062, y, 0.016, 0.008, 0.003, 0.003);
    hose(
      pcb,
      [m.yellow, m.tire, m.hot, m.blue, m.trim, m.greenWire, m.piping][i],
      [
        [0.071, y, 0.009],
        [0.084, y - 0.011, 0.009],
        [0.089 + i * 0.002, -0.048, 0.015],
        [0.074 + i * 0.003, -0.117 - i * 0.003, 0.041],
        [0.129, -0.117 - i * 0.003, 0.068],
        [0.14 + i * 0.003, -0.042, 0.082],
        [0.146 + i * 0.003, 0, 0.109],
      ],
      0.00175,
      false,
      32,
      6,
    );
  }
  box(pcb, m.tire, 0.095, -0.047, 0.014, 0.018, 0.004, 0.008, 0.002);
  box(pcb, m.tire, 0.149, -0.044, 0.082, 0.024, 0.004, 0.008, 0.002);
  return (index, count) => {
    lamps.forEach((led, i) => (led.emissiveIntensity = 4 - i <= count ? 2.1 : 0));
    keys.forEach((key, i) => key.color.setHex(index === i ? 0xff973c : 0x373840));
  };
}
function monitor(root, m) {
  const p = group(root, 0.768, 1.578, 0.417);
  // Lay the monitor face beside the board, as on the bench.
  const front = group(p, -0.09, 0, 0.086);
  front.rotation.y = 0.216;
  box(front, m.trim, 0, 0, 0, 0.027, 0.161, 0.123, 0.009);
  const updateBoard = board(p, m);
  const labels = ["GREY", "BLACK", "FRESH", "BATTERY", "LPG"];
  const display = drawing(512, 640, () => {});
  display.userData.gauge = true;
  const face = plane(front, finish(0xffffff, 0.32, 0.06, { map: display }), -0.014, 0, 0, 0.111, 0.139);
  face.rotation.y = -half;
  const lamps = [0x48ea8e, 0x48ea8e, 0xffb641, 0xef4835].map((color, j) => {
    const lens = finish(0x1a2223, 0.21, 0.05, { emissive: color, emissiveIntensity: 0 });
    const y = 0.043 - 0.0195 * j;
    rod(front, m.iron, [-0.014, y, -0.045], [-0.015, y, -0.045], 0.0058, 20);
    rod(front, lens, [-0.015, y, -0.045], [-0.017, y, -0.045], 0.0043, 20);
    return lens;
  });
  function test(index = -1) {
    const levels = [2, 1, 3, 4, 3];
    const count = levels[index] || 0;
    updateBoard(index, count);
    lamps.forEach((lamp, j) => {
      lamp.emissiveIntensity = 4 - j <= count ? 2.8 : 0;
    });
    const g = display.image.getContext("2d");
    g.fillStyle = "#fff9ef";
    g.fillRect(0, 0, 512, 640);
    g.textAlign = "center";
    g.fillStyle = "#2a2d38";
    g.strokeStyle = "#343746";
    g.lineWidth = 4;
    g.strokeRect(85, 48, 146, 373);
    g.font = "bold 25px Arial";
    g.fillText("BATTERY", 158, 32);
    g.fillText("TANKS", 158, 454);
    g.beginPath();
    g.moveTo(158, 49);
    g.lineTo(158, 421);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      const y = 131 + i * 90;
      g.font = "bold 29px Arial";
      g.fillText(["F", "2/3", "1/3", "E"][i], 122, y);
      g.fillText(["C", "G", "F", "L"][i], 195, y);
    }
    g.font = "bold 42px Arial";
    g.fillText("KiB", 451, 617);
    for (let i = 0; i < 5; i++) {
      const y = 119 + 88 * i;
      g.fillStyle = i === index ? "#feab5b" : "#fcf5ee";
      g.beginPath();
      g.roundRect(267, y - 33, 202, 66, 32);
      g.fill();
      g.stroke();
      g.fillStyle = "#25293b";
      g.font = "bold 29px Arial";
      g.fillText(labels[i], 368, y + 10, 173);
    }
    display.needsUpdate = true;
  }
  test();
  box(p, m.wood, 0.045, 0.007, -0.075, 0.031, 0.211, 0.159, 0.006);
  return { part: batch(p, "monitor"), test };
}
function loom(root, m) {
  const g = group(root);
  const feed = traceLight(m.hot),
    rise = traceLight(m.hot);
  // Cut back the bench tops and the center of the floor chase. The cross
  // section is arranged to show the three main runs in a single view.
  box(g, m.wood, -0.743, 1.088, 0.021, 0.724, 0.329, 0.024, 0.004);
  box(g, m.wood, 0.977, 1.356, -0.083, 0.045, 0.888, 2.012, 0.006);
  for (const z of [-1.061, 0.869]) box(g, m.ply, 0.816, 1.323, z, 0.314, 0.797, 0.039, 0.004);
  box(g, m.ply, 0.817, 0.945, -0.077, 0.401, 0.067, 2.023);
  box(g, m.ply, 0.816, 1.466, -0.152, 0.314, 0.515, 0.039, 0.003);
  box(g, m.wood, 0.816, 1.008, -0.152, 0.314, 0.064, 0.039, 0.003);
  for (const z of [-1.055, -0.151, 0.868]) {
    box(g, m.wood, 0.82, 1.737, z, 0.337, 0.044, 0.055, 0.003);
    for (const x of [0.684, 0.94]) cylinder(g, m.iron, x, 1.76, z, 0.006, 0.004, 8);
  }
  // Short strips of corrugated conduit and the clips that hold them down.
  box(g, m.iron, 0.119, 0.9, -0.985, 0.994, 0.011, 0.139, 0.004);
  for (const z of [-1.052, -0.918]) box(g, m.rim, 0.119, 0.921, z, 0.999, 0.042, 0.01, 0.004);
  for (let i = 0; i < 4; i++) {
    const x = -0.205 + i * 0.228;
    box(g, m.iron, x, 0.947, -0.985, 0.018, 0.009, 0.151, 0.004, 1);
    for (const z of [-1.049, -0.922]) cylinder(g, m.steel, x, 0.954, z, 0.0054, 0.006, 8);
  }
  for (const [x, len] of [
    [-0.331, 0.122],
    [0.29, 0.144],
  ]) {
    rod(g, m.black, [x, 0.922, -0.965], [x + len, 0.922, -0.965], 0.022, 12);
    for (let i = 0; i < len; i += 0.009)
      rod(g, m.tire, [x + i, 0.922, -0.965], [x + i + 0.004, 0.922, -0.965], 0.024, 10);
  }
  for (let j = 0; j < 5; j++) {
    const d = 0.015 * j;
    const path = [
      [-0.395, 0.994, -1.028],
      [-0.346, 0.986, -1.04 + d],
      [-0.291, 0.927, -1.026 + d],
      [-0.147, 0.916, -1.019 + d],
      [0.133, 0.916, -1.019 + d],
      [0.436, 0.921, -1.019 + d],
      [0.568, 0.955, -1.009 + d],
      [0.676, 1.035, -0.968 + d],
    ];
    const end =
      j < 2
        ? [
            [0.751, 1.082, -0.886 + d],
            [0.811, 1.108, -0.583 + d],
            [0.813, 1.135, -0.293 + d],
            [0.818, 1.115, 0.001 + d],
            [0.812, 1.202, 0.061 + d],
          ]
        : [
            [0.728, 1.094, -0.917 + d],
            [0.781, 1.119, -0.807 + d],
            [0.814, 1.232, -0.749 + d],
          ];
    hose(
      g,
      [feed.material, m.black, m.trim, m.tire, m.greenWire][j],
      [...path, ...end],
      j === 0 ? 0.009 : 0.0066,
      false,
      48,
    );
  }
  // The two short heavy leads leave the battery bay for the opposite seat.
  box(g, m.wood, -0.343, 0.908, -0.269, 0.116, 0.024, 1.49, 0.006);
  for (let j = 0; j < 3; j++) {
    const x = -0.361 + j * 0.018;
    const wire = [m.tire, m.hot, m.blue][j];
    hose(
      g,
      wire,
      [
        [-0.388, 0.994, -1.027 + j * 0.006],
        [x, 0.987, -0.984],
        [x, 0.94, -0.865],
        [x, 0.931, -0.657],
        [x, 0.929, -0.307],
        [x, 0.932, -0.053],
        [x, 0.93, 0.19],
        [x, 0.949, 0.401],
        [x, 0.99, 0.456],
        [-0.4, 0.992, 0.461],
      ],
      0.0074,
      false,
      40,
    );
  }
  for (let i = 0; i < 5; i++) {
    const z = -0.873 + i * 0.29;
    hose(
      g,
      m.iron,
      [
        [-0.386, 0.919, z],
        [-0.367, 0.944, z],
        [-0.315, 0.944, z],
        [-0.298, 0.921, z],
      ],
      0.006,
      false,
      9,
      6,
    );
    for (const x of [-0.385, -0.298]) cylinder(g, m.steel, x, 0.924, z, 0.005, 0.01, 6);
  }
  // Low-voltage panel beside the steel breaker box.
  box(g, m.black, 0.876, 1.317, 0.068, 0.116, 0.246, 0.216, 0.013);
  box(g, m.iron, 0.813, 1.317, 0.068, 0.018, 0.221, 0.192, 0.012);
  for (let i = 0; i < 6; i++) {
    const y = 1.247 + 0.029 * i;
    for (const s of [-1, 1]) {
      box(
        g,
        [m.yellow, m.hot, m.blue, m.greenWire][(i + (s === 1 ? 2 : 0)) % 4],
        0.799,
        y,
        0.068 + s * 0.051,
        0.032,
        0.014,
        0.058,
        0.003,
        1,
      );
      box(g, m.brass, 0.786, y, 0.068 + s * 0.051, 0.01, 0.004, 0.032);
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = i * 0.011;
    hose(
      g,
      [m.yellow, m.blue, m.trim, m.tire][i],
      [
        [0.846, 1.247, 0.17],
        [0.883, 1.155, 0.27 + z],
        [0.879, 1.176, 0.354 + z],
        [0.869, 1.332, 0.361 + z],
        [0.815, 1.511, 0.344 + z],
      ],
      0.0046,
      false,
      24,
      7,
    );
  }
  // Reveal the route of the light cable with the ceiling liner lifted.
  box(g, m.wood, 1.115, 2.378, 0.754, 0.039, 1.41, 0.141, 0.006);
  box(g, m.wood, 0.557, 3.084, 0.183, 1.204, 0.047, 0.119, 0.006);
  box(g, m.wood, 0.582, 3.084, 0.746, 1.12, 0.047, 0.098, 0.006);
  box(g, m.ply, 0.077, 3.083, 0.476, 0.084, 0.048, 0.561);
  for (let i = 0; i < 3; i++) {
    const dz = i * 0.018;
    hose(
      g,
      [rise.material, m.tire, m.yellow][i],
      [
        [0.919, 1.433, 0.134],
        [0.919, 1.569, 0.21 + dz],
        [0.935, 1.624, 0.61 + dz],
        [0.993, 1.715, 0.728 + dz],
        [1.072, 1.923, 0.728 + dz],
        [1.082, 2.424, 0.728 + dz],
        [1.077, 2.928, 0.728 + dz],
        [0.969, 3.033, 0.728 + dz],
        [0.553, 3.044, 0.728 + dz],
        [0.176, 3.04, 0.728 + dz],
        [0.053 + dz, 3.042, 0.629],
        [0.055 + dz, 3.037, 0.279],
      ],
      0.006,
      false,
      55,
      7,
    );
  }
  for (let i = 0; i < 4; i++) {
    box(g, m.rim, 1.073, 1.981 + i * 0.289, 0.747, 0.031, 0.019, 0.096, 0.004, 1);
    box(g, m.rim, 0.193 + i * 0.229, 3.035, 0.747, 0.017, 0.026, 0.078, 0.004, 1);
  }
  box(g, m.trim, 0.08, 3.034, 0.188, 0.173, 0.051, 0.283, 0.017);
  for (const s of [-1, 1]) box(g, m.led, 0.08, 2.999, 0.188 + 0.073 * s, 0.151, 0.029, 0.109, 0.013);
  return { part: batch(g), feed, rise };
}

export function wiring(root, m) {
  Object.assign(m, {
    copper: finish(0xe89d60, 0.29, 0.66),
    pcb: finish(0x0f8461, 0.43, 0.4),
    yellow: finish(0xffb22c, 0.48, 0.14),
    hot: finish(0xcf2019, 0.47, 0.18),
    greenWire: finish(0x14b357, 0.39, 0.11),
    victron: finish(0x167aa3, 0.44, 0.31),
    blue: finish(0x125591, 0.53, 0.23),
  });
  const display = monitor(root, m);
  const parts = {
    battery: batteryBank(root, m),
    inverter: inverter(root, m),
    breakers: panel(root, m),
    monitor: display.part,
  };
  const routes = loom(root, m);
  const mat = inspectionMat(root, m);
  let current,
    started = -Infinity;
  function select(key) {
    if (key === "power" || key === "monitor") display.test();
    current = key;
    mat(key);
    routes.part.visible = key === "power";
    for (const [id, part] of Object.entries(parts)) part.visible = key === "power" || key === id;
  }
  function light(on) {
    const show = on && current === "power";
    started = show ? performance.now() : -Infinity;
    for (const segment of [routes.feed, routes.rise]) {
      segment.material.emissive.setHex(show ? 0xa43b12 : 0);
      segment.location.value = -2;
    }
  }
  function update(now, reduce) {
    if (current !== "power" || started === -Infinity) return false;
    const t = reduce ? 1 : Math.min(1, Math.max(0, (now - started) / 2850));
    routes.feed.location.value = t * 2.91 - 0.22;
    routes.rise.location.value = t * 2.07 - 0.82;
    if (t === 1) started = -Infinity;
    return t < 1;
  }
  return { select, light, update, test: display.test };
}

// The four close studies are laid out on a dark version of the cutting mat
// from the drafting desk. Rotate the surface up behind wall-mounted pieces.
function inspectionMat(root, m) {
  const base = group(root);
  const map = drawing(1536, 1536, (g, w, h) => {
    const wash = g.createRadialGradient(0.46 * w, 0.43 * h, 17, 0.5 * w, 0.5 * h, 873);
    wash.addColorStop(0, "#25484c");
    wash.addColorStop(0.71, "#172f38");
    wash.addColorStop(1, "#121c28");
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    for (let i = -35; i <= 35; i++) {
      g.lineWidth = i % 5 === 0 ? 1.66 : 0.82;
      g.strokeStyle = i % 5 === 0 ? "#9cbea95e" : "#b8d2a637";
      const u = 768 + 20 * i;
      g.beginPath();
      g.moveTo(68, u);
      g.lineTo(w - 68, u);
      g.moveTo(u, 68);
      g.lineTo(u, h - 68);
      g.stroke();
      if (i % 5 === 0) {
        g.fillStyle = "#a9b899";
        g.font = "bold 12px monospace";
        g.fillText(String(i + 35), u - 5, 56);
        g.fillText(String(i + 35), u - 5, h - 46);
      }
    }
    g.strokeStyle = "#e9cc8666";
    g.lineWidth = 2;
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        const x = 768 + s * 700,
          y = 768 + e * 700;
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          g.arc(x, y, k * 33 + 60, 0, turn);
          g.stroke();
        }
      }
    for (let j = -8; j < 8; j++) {
      const x = 768 + 20 * j;
      g.strokeStyle = "#f5dc9d2b";
      g.beginPath();
      g.moveTo(68, 208);
      g.lineTo(x, 1468);
      g.stroke();
    }
  });
  box(base, m.ply, 0, -0.073, 0, 3.881, 0.116, 5.36, 0.023);
  const mat = plane(base, finish(0xffffff, 0.91, 0.04, { map }), 0, -0.009, 0, 2.51, 2.51);
  mat.rotation.order = "YXZ";
  mat.rotation.y = -half;
  mat.rotation.x = -half;
  for (const [x, z] of [
    [-0.075, 0.39],
    [-0.116, 0.355],
    [0.162, -0.387],
  ]) {
    cylinder(base, m.rim, x, 0.001, z, 0.019, 0.007, 18);
    cylinder(base, m.iron, x, 0.005, z, 0.008, 0.003, 12);
    ring(base, m.brass, x, 0.007, z, 0.016, 0.002, 18, 6).rotation.x = half;
    rod(base, m.steel, [x + 0.099, 0.006, z - 0.031], [x + 0.145, 0.006, z + 0.011], 0.005, 8);
    rod(base, m.iron, [x + 0.14, 0.006, z + 0.008], [x + 0.153, 0.006, z + 0.018], 0.011, 6);
  }
  for (let k = 0; k < 3; k++)
    hose(
      base,
      [m.hot, m.yellow, m.greenWire][k],
      [
        [0.008 + k * 0.039, 0.007, -0.751],
        [0.014 + k * 0.036, 0.007, -0.494],
        [0.233 + k * 0.019, 0.008, -0.359],
        [0.409 + k * 0.019, 0.006, -0.298],
        [0.49 + k * 0.017, 0.009, -0.168],
      ],
      0.004,
    );
  const tool = group(base, 0.013, 0.012, 0.512);
  tool.rotation.y = -0.317;
  rod(tool, m.steel, [-0.124, 0, 0], [0.146, 0, 0], 0.009);
  rod(tool, m.tire, [-0.145, 0, 0], [0.007, 0, 0], 0.025, 16, 0.022);
  for (const x of [-0.13, -0.021]) rod(tool, m.yellow, [x, 0, 0], [x + 0.016, 0, 0], 0.026, 16);
  rod(tool, m.iron, [0.146, 0, 0], [0.163, 0, 0], 0.006, 8, 0.002);
  batch(base);
  const placement = {
    battery: [-0.743, 0.9, -1.179, 1.02, 0],
    inverter: [-0.743, 0.9, 0.267, 0.889, 0],
    breakers: [0.911, 1.373, -0.614, 0.822, half],
    monitor: [0.841, 1.578, 0.417, 0.579, half],
  };
  return (key) => {
    base.visible = !!placement[key];
    if (!base.visible) return;
    const [x, y, z, s, a] = placement[key];
    base.position.set(x, y, z);
    base.rotation.z = a;
    base.scale.setScalar(s);
  };
}
