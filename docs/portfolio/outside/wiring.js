import {
  group,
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
function platform(p, m) {
  box(p, m.wood, 0, 0, 0, 0.731, 0.031, 0.513, 0.004);
  box(p, m.ply, 0.352, 0.171, 0, 0.024, 0.322, 0.509, 0.003);
  box(p, m.wood, 0, 0.174, -0.246, 0.724, 0.329, 0.024, 0.004);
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
  for (const x of [-0.197, 0.186]) box(p, m.iron, x, 0.142, -0.095, 0.031, 0.2, 0.212, 0.006);
  const label = decal(p, -0.019, 0.269, -0.095, 0.262, 0.077, (g, w, h) => {
    g.fillStyle = "#15161a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#d94a22";
    g.fillRect(21, 16, 472, 86);
    g.fillStyle = "white";
    g.font = "bold 64px Arial";
    g.fillText("LiFePO₄", 38, 82);
    g.font = "bold 94px Arial";
    g.fillText("HOUSE", 38, 209, 337);
    g.fillStyle = "#c83525";
    g.fillRect(406, 122, 74, 100);
  });
  label.rotation.y = 0;
  for (const sign of [-1, 1]) {
    const z = -0.095 + sign * 0.064;
    cylinder(p, sign === 1 ? m.hot : m.black, -0.171, 0.275, z, 0.023, 0.014, 20);
    cylinder(p, m.copper, -0.171, 0.285, z, 0.014, 0.009, 16);
    stud(p, m, -0.171, 0.289, z);
    box(p, m.wood, sign * 0.241, 0.083, -0.095, 0.02, 0.086, 0.244, 0.007);
  }
  // Raised bus bars inside the same plywood bay, with a small blue shunt.
  for (const z of [0.066, 0.192]) {
    box(p, z < 0.1 ? m.black : m.hot, -0.134, 0.036, z, 0.274, 0.036, 0.038, 0.009);
    box(p, m.steel, -0.134, 0.056, z, 0.241, 0.007, 0.029, 0.003);
    for (let i = 0; i < 6; i++) stud(p, m, -0.238 + i * 0.041, 0.062, z);
  }
  box(p, m.victron, 0.098, 0.036, 0.151, 0.08, 0.033, 0.137, 0.007);
  box(p, m.copper, 0.098, 0.056, 0.151, 0.049, 0.025, 0.121, 0.002);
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
      [0.223, 0.054, 0.221],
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
      [0.295, 0.157, 0.101],
    ],
    0.007,
  );
  // The black pipe and small fuse block make the cramped clearance legible.
  hose(
    p,
    m.black,
    [
      [0.302, 0.195, 0.262],
      [0.302, 0.206, 0.089],
      [0.284, 0.312, 0.035],
      [0.285, 0.329, -0.185],
      [0.202, 0.327, -0.211],
    ],
    0.022,
  );
  for (const z of [-0.139, -0.028]) disc(p, m.tire, 0.285, 0.329, z, 0.026, 0.02, 16);
  box(p, m.black, 0.315, 0.187, 0.11, 0.034, 0.127, 0.073, 0.006);
  for (let j = 0; j < 5; j++)
    box(p, j === 4 ? m.yellow : m.iron, 0.294, 0.147 + j * 0.02, 0.112, 0.014, 0.015, 0.041, 0.004);
  for (let j = 0; j < 3; j++)
    hose(
      p,
      [m.hot, m.blue, m.greenWire][j],
      [
        [0.282, 0.13 + 0.025 * j, 0.121],
        [0.219, 0.112, 0.167],
        [0.181, 0.057, 0.243],
        [0.128 + 0.014 * j, 0.037, 0.245],
      ],
      0.0037,
    );
  return batch(p, "battery");
}
function inverter(root, m) {
  const p = group(root, -0.743, 0.914, 0.267);
  platform(p, m);
  const casework = group(p, -0.058, 0.11, 0.014);
  box(casework, m.victron, 0, 0, 0, 0.235, 0.158, 0.411, 0.023);
  box(casework, m.victron, 0, 0.07, 0, 0.223, 0.037, 0.335, 0.01);
  for (const s of [-1, 1]) {
    box(casework, m.blue, 0, 0.001, s * 0.188, 0.243, 0.161, 0.042, 0.01);
    box(casework, m.black, 0, 0.001, s * 0.211, 0.206, 0.132, 0.015, 0.008);
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 3; j++)
        box(casework, m.iron, -0.081 + 0.013 * i, 0.023 * j - 0.001, s * 0.221, 0.005, 0.016, 0.005);
    for (const x of [-0.088, 0.088])
      for (const y of [-0.047, 0.047]) disc(casework, m.rim, x, y, 0.224 * s, 0.006, 0.007, 6);
    box(casework, m.blue, 0.126 * s, -0.071, 0, 0.039, 0.017, 0.36, 0.007);
    for (const z of [-0.151, 0.151]) stud(casework, m, 0.132 * s, -0.059, z);
  }
  decal(casework, 0, 0.089, 0, 0.326, 0.2, (g, w, h) => {
    g.fillStyle = "#16658c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ff8a2f";
    g.fillRect(0, 204, w, 11);
    g.fillStyle = "white";
    g.font = "bold 30px Arial";
    g.fillText("victron energy", 22, 53);
    g.font = "22px Arial";
    g.fillText("pure sinewave inverter", 254, 121);
    g.font = "bold 44px Arial";
    g.fillText("Phoenix 12 | 1200", 134, 174, 359);
  });
  for (const s of [-1, 1]) {
    hose(
      p,
      s < 0 ? m.tire : m.hot,
      [
        [-0.03 + 0.043 * s, 0.081, -0.191],
        [0.068 + 0.022 * s, 0.084, -0.217],
        [0.163 + 0.023 * s, 0.085, -0.145],
        [0.184 + 0.015 * s, 0.068, 0.122],
        [0.307, 0.128, 0.229],
      ],
      0.008,
    );
  }
  box(p, m.trim, 0.293, 0.184, 0.121, 0.087, 0.148, 0.131, 0.012);
  box(p, m.iron, 0.242, 0.184, 0.121, 0.027, 0.116, 0.109, 0.005);
  rod(p, m.black, [0.205, 0.186, 0.121], [0.239, 0.186, 0.121], 0.036, 24);
  box(p, m.black, 0.199, 0.19, 0.128, 0.026, 0.021, 0.093, 0.01).rotation.x = -0.69;
  hose(
    p,
    m.blue,
    [
      [0.305, 0.13, 0.117],
      [0.219, 0.097, 0.125],
      [0.185, 0.083, 0.229],
      [0.042, 0.069, 0.231],
    ],
    0.012,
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
        g.font = "bold 146px Arial";
        g.fillText("ON", 55, 172);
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
        [-0.024, 0.106 - 0.026 * j, -0.188],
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
        [-0.024, 0.081 - 0.026 * j, 0.177],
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
  for (let y = 0; y < 14; y++) box(p, m.black, -0.011, -0.157 + y * 0.023, 0.231, 0.085, 0.008, 0.004);
  return batch(p, "breakers");
}
function monitor(root, m) {
  const p = group(root, 0.768, 1.578, 0.417);
  // Lay the monitor face beside the board, as on the bench.
  const front = group(p, -0.09, 0, 0.086);
  front.rotation.y = 0.216;
  box(front, m.trim, 0, 0, 0, 0.027, 0.161, 0.123, 0.009);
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
  box(p, m.pcb, 0.025, 0.015, -0.075, 0.018, 0.145, 0.111, 0.004);
  for (let i = 0; i < 9; i++) {
    const z = -0.12 + i * 0.011;
    box(p, m.copper, 0.014, 0.028, z, 0.002, 0.091, 0.0013);
    for (let j = 0; j < 5; j++)
      rod(p, m.steel, [0.012, -0.016 + 0.019 * j, z], [0.016, -0.016 + 0.019 * j, z], 0.0024, 8);
    const mat = [m.blue, m.yellow, m.hot, m.tire, m.greenWire, m.trim][i % 6];
    hose(
      p,
      mat,
      [
        [0.011, -0.028, z],
        [-0.011, -0.052, z - 0.017],
        [-0.026, -0.113, z - 0.023],
        [-0.01, -0.122, 0.003 + i * 0.003],
        [0.017, -0.05, 0.018 + i * 0.004],
        [-0.011, 0.018, 0.019 + i * 0.007],
        [-0.081, 0.017, 0.063 + i * 0.007],
      ],
      0.0017,
    );
  }
  for (let j = 0; j < 3; j++) box(p, m.black, 0.01, 0.071 - j * 0.027, -0.078, 0.014, 0.014, 0.044, 0.003);
  for (let j = 0; j < 2; j++)
    cylinder(p, m.yellow, -0.018, -0.11, -0.118 + 0.035 * j, 0.007, 0.031, 8, 0.014);
  for (const s of [-1, 1]) rod(p, m.steel, [0.004, 0.074 * s, -0.13], [0.023, 0.074 * s, -0.13], 0.004, 10);
  return { part: batch(p, "monitor"), test };
}
function loom(root, m) {
  const g = group(root);
  // Expose a section of the cabinet back and the channel beneath the dinette.
  box(g, m.wood, 0.977, 1.356, -0.083, 0.045, 0.888, 2.012, 0.006);
  for (const z of [-1.061, -0.152, 0.869]) box(g, m.ply, 0.816, 1.323, z, 0.314, 0.797, 0.039);
  box(g, m.ply, 0.817, 0.945, -0.077, 0.401, 0.067, 2.023);
  const looms = [m.hot, m.tire, m.blue, m.greenWire, m.yellow, m.trim];
  for (let j = 0; j < looms.length; j++) {
    const mat = looms[j],
      offset = 0.017 * j;
    hose(
      g,
      mat,
      [
        [-0.488, 1.051, -1.011],
        [-0.419, 1.031, -1.116 + offset],
        [-0.331, 0.988, -1.113 + offset],
        [-0.1, 0.928, -1 + offset],
        [0.351, 0.941, -0.967 + offset],
        [0.697, 1.007, -0.955 + offset],
        [0.743, 1.148, -0.792 + offset],
        [0.819, 1.311, -0.697 + offset],
      ],
      0.007,
    );
    hose(
      g,
      mat,
      [
        [-0.62, 1.006, -1.016],
        [-0.459, 1.055, -1.072 + offset],
        [-0.449, 0.952, -0.863],
        [-0.454 + offset, 0.945, -0.476],
        [-0.474 + offset, 0.959, -0.081],
        [-0.448, 1.047, 0.144 + offset],
        [-0.463, 1.033, 0.421 + offset * 0.4],
        [-0.555, 1.014, 0.419],
      ],
      0.0059,
    );
    hose(
      g,
      mat,
      [
        [0.797, 1.134, -0.416],
        [0.791, 1.096, -0.251],
        [0.678, 1.079, 0.088 + offset],
        [0.714, 1.222, 0.32 + offset],
        [0.81, 1.541, 0.29 + offset],
      ],
      0.0052,
    );
  }
  for (let i = 0; i < 5; i++) box(g, m.iron, 0.263 - i * 0.14, 0.936, -0.939, 0.024, 0.027, 0.133, 0.008);
  // A visible channel runs up to the ceiling fittings along the wall.
  for (let i = 0; i < 3; i++)
    hose(
      g,
      [m.yellow, m.hot, m.tire][i],
      [
        [0.759, 1.496, 0.32 + i * 0.012],
        [0.802, 1.603, 0.633 + i * 0.012],
        [0.941, 1.669, 0.785 + i * 0.019],
        [1.021, 1.854, 0.785 + i * 0.019],
        [1.039, 2.824, 0.785 + i * 0.019],
        [1.019, 3.026, 0.756 + i * 0.018],
        [0.052, 3.02, 0.207 + i * 0.018],
      ],
      0.0051,
    );
  box(g, m.trim, 0.08, 3.019, 0.188, 0.173, 0.047, 0.283, 0.016);
  for (const s of [-1, 1]) box(g, m.led, 0.08, 2.99, 0.188 + 0.073 * s, 0.151, 0.029, 0.109, 0.013);
  return batch(g);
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
  let current;
  function select(key) {
    if (key === "power" || key === "monitor") display.test();
    current = key;
    mat(key);
    routes.visible = key === "power";
    for (const [id, part] of Object.entries(parts)) part.visible = key === "power" || key === id;
  }
  function light(on) {
    // Warm traces on the overview are an illustration, not a live circuit.
    const show = on && current === "power";
    for (const cable of [m.yellow, m.greenWire, m.hot, m.blue]) {
      cable.emissive.copy(cable.color).multiplyScalar(show ? 0.8 : 0);
    }
  }
  return { select, light, test: display.test };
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
