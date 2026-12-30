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
  oval,
  ring,
  rod,
  seed,
  turn,
} from "../arcade/parts.js";

// Cabinet faces look into the aisle. Widths run along the length of the RV.
function doors(p, m, x, y, start, end, height, count, color, inset = color) {
  const w = (end - start) / count,
    facing = -Math.sign(x),
    pull = m.brass;
  for (let i = 0; i < count; i++) {
    const z = start + w * (i + 0.5);
    box(p, color, x, y, z, 0.043, height, w - 0.008, 0.006);
    box(p, inset, x + facing * 0.023, y, z, 0.014, height - 0.113, w - 0.105, 0.006);
    for (const s of [-1, 1]) {
      box(p, color, x + facing * 0.033, y, z + s * (w / 2 - 0.026), 0.025, height - 0.011, 0.042, 0.004);
      box(p, color, x + facing * 0.033, y + s * (height / 2 - 0.026), z, 0.025, 0.042, w - 0.086, 0.004);
    }
    const side = i % 2 ? 1 : -1;
    const pos = z - side * (w / 2 - 0.058);
    rod(p, pull, [x + 0.04 * facing, y, pos], [x + 0.075 * facing, y, pos], 0.01);
    oval(p, pull, x + 0.075 * facing, y, pos, 0.033, 0.036, 0.036, 12);
    for (const s of [-1, 1])
      cylinder(
        p,
        pull,
        x + facing * 0.036,
        y + s * height * 0.312,
        z + side * (w / 2 - 0.012),
        0.008,
        0.056,
        8,
      );
  }
}
function windowUnit(parent, m, x, y, z, h, w) {
  const sign = -Math.sign(x);
  box(parent, m.trim, x, y, z, 0.063, h, w, 0.029);
  box(parent, m.night, x + sign * 0.031, y, z, 0.029, h - 0.065, w - 0.068, 0.014);
  box(parent, m.trim, x + sign * 0.051, y, z, 0.022, h - 0.046, 0.019, 0.006);
  box(parent, m.rim, x + sign * 0.063, y, z + 0.042, 0.012, h - 0.054, 0.012);
  for (const side of [-1, 1])
    for (let i = -1; i < 2; i++)
      rod(
        parent,
        m.iron,
        [x, y + side * (h / 2 - 0.02), z + i * w * 0.39],
        [x + sign * 0.039, y + side * (h / 2 - 0.02), z + i * w * 0.39],
        0.0031,
        7,
      );
}
function floor(p, m, rand) {
  const oak = [0x945837, 0xb07544, 0xbe8852, 0xd69857, 0xc38e5f, 0xb78054].map((color) =>
    finish(color, 0.51, 0.02, { map: m.wood.map }),
  );
  box(p, m.ply, 0, 0.863, -1.034, 2.328, 0.039, 5.06);
  for (let i = 0; i < 18; i++) {
    let z = -3.557;
    while (z < 1.469) {
      const length = Math.min(1.471 - z, 0.41 + rand() * 1.121);
      box(
        p,
        oak[Math.floor(rand() * oak.length)],
        -0.124 * 8.5 + i * 0.124,
        0.889,
        z + length / 2,
        0.1218,
        0.011,
        length - 0.002,
      );
      z += length;
    }
  }
}
function sink(p, m) {
  // A real opening in the steel surround keeps both basins and their
  // strainers recessed when viewed from above.
  const deck = group(p, 0.881, 1.795, -0.245);
  const metal = m.steel;
  box(deck, metal, 0, -0.108, 0, 0.453, 0.021, 0.782, 0.01);
  for (const s of [-1, 1]) {
    box(deck, metal, 0.214 * s, -0.052, 0, 0.042, 0.127, 0.793, 0.013);
    box(deck, metal, 0, -0.052, 0.379 * s, 0.455, 0.127, 0.039, 0.009);
    const z = 0.19 * s;
    box(deck, metal, 0, -0.103, z, 0.382, 0.021, 0.344, 0.012);
    cylinder(deck, m.black, -0.013, -0.092, z, 0.05, 0.006);
    cylinder(deck, m.chrome, -0.013, -0.087, z, 0.039, 0.008);
    for (let k = 0; k < 8; k++)
      cylinder(
        deck,
        m.iron,
        -0.013 + 0.024 * Math.cos((k * turn) / 8),
        -0.082,
        z + 0.024 * Math.sin((k * turn) / 8),
        0.005,
        0.005,
        8,
      );
  }
  box(deck, metal, 0, -0.052, 0, 0.427, 0.121, 0.033, 0.012);
  box(deck, m.chrome, 0.188, 0.018, 0, 0.068, 0.028, 0.211, 0.014);
  cylinder(deck, m.chrome, 0.192, 0.061, 0, 0.032, 0.082);
  hose(
    deck,
    m.chrome,
    [
      [0.192, 0.081, 0],
      [0.184, 0.217, 0],
      [0.15, 0.265, 0],
      [0.056, 0.257, 0],
      [0.012, 0.166, 0],
    ],
    0.012,
  );
  rod(deck, m.chrome, [0.192, 0.06, -0.02], [0.2, 0.12, -0.086], 0.008);
  cylinder(deck, m.steel, 0.014, 0.166, 0, 0.016, 0.038);
  cylinder(deck, m.black, 0.014, 0.146, 0, 0.011, 0.006);
}
function kitchen(p, m, rand) {
  const { green, trim, black, glass, steel } = m;
  box(p, green, 0.916, 1.274, -0.069, 0.519, 0.744, 2.149, 0.018);
  box(p, green, 0.662, 1.675, -0.069, 0.05, 0.196, 2.149, 0.006);
  box(p, black, 0.655, 0.956, -0.071, 0.054, 0.117, 2.106);
  doors(p, m, 0.627, 1.35, -1.147, 0.273, 0.708, 3, green, m.sage);
  for (let i = 0; i < 3; i++) {
    const y = 1.097 + 0.222 * i;
    box(p, green, 0.626, y, 0.693, 0.045, 0.216, 0.757, 0.013);
    box(p, m.brass, 0.586, y, 0.693, 0.024, 0.018, 0.14, 0.008);
  }
  box(p, trim, 0.621, 1.755, -0.069, 0.11, 0.078, 2.211, 0.009);
  box(p, trim, 1.124, 1.755, -0.069, 0.051, 0.078, 2.211, 0.012);
  box(p, trim, 0.88, 1.755, -0.91, 0.567, 0.078, 0.528, 0.01);
  box(p, trim, 0.88, 1.755, 0.595, 0.567, 0.078, 0.874, 0.01);
  // Offset courses of small glossy tiles with variations in the glaze.
  const greens = [0x0d4938, 0x123c2e, 0x164638, 0x114935, 0x175743, 0x244f38, 0x0b3229, 0x1a614a];
  const glazes = greens.map((c, i) => finish(c, 0.17 + i * 0.013, 0.27));
  box(p, m.clay, 1.155, 2.157, -0.062, 0.026, 0.736, 2.175);
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 14; i++) {
      const left = -1.134 + (i - 0.5 * (j % 2)) * 0.166;
      const lo = Math.max(-1.134, left),
        hi = Math.min(1.014, left + 0.166);
      if (hi - lo < 0.015) continue;
      box(
        p,
        glazes[Math.floor(rand() * 8)],
        1.135,
        1.84 + j * 0.081,
        (lo + hi) * 0.5,
        0.023,
        0.079,
        hi - lo - 0.003,
        0.004,
        1,
      );
    }
  windowUnit(p, m, 1.095, 2.151, -0.251, 0.382, 0.741);
  // The small outlet plate and sliding catches break the long run of tile.
  box(p, trim, 1.107, 2.124, -0.812, 0.029, 0.127, 0.088, 0.006);
  for (const s of [-1, 1]) {
    const y = 2.124 + s * 0.027;
    rod(p, m.ivory, [1.085, y, -0.812], [1.093, y, -0.812], 0.022, 18);
    for (const t of [-1, 1]) box(p, m.black, 1.084, y + 0.002, -0.812 + t * 0.007, 0.003, 0.012, 0.0023);
    rod(p, m.iron, [1.082, y - 0.009, -0.812], [1.086, y - 0.009, -0.812], 0.0026, 7);
    box(p, m.steel, 1.039, 2.151, -0.253 + s * 0.309, 0.016, 0.086, 0.031, 0.005);
    box(p, m.iron, 1.029, 2.151, -0.253 + s * 0.309, 0.008, 0.06, 0.015, 0.003);
  }
  sink(p, m);
  box(p, m.black, 0.865, 1.815, 0.618, 0.484, 0.051, 0.714, 0.012);
  for (const x of [0.761, 0.978])
    for (const z of [0.465, 0.801]) {
      cylinder(p, m.iron, x, 1.844, z, 0.081, 0.011, 24);
      cylinder(p, black, x, 1.85, z, 0.05, 0.021, 20);
      for (let j = 0; j < 3; j++)
        box(p, steel, x, 1.867, z, 0.192, 0.018, 0.01).rotation.y = (j * Math.PI) / 3;
    }
  box(p, m.trim, 0.596, 1.704, 0.627, 0.031, 0.127, 0.727, 0.009);
  for (let i = 0; i < 4; i++)
    rod(p, m.paint, [0.558, 1.716, 0.359 + 0.171 * i], [0.591, 1.716, 0.359 + 0.171 * i], 0.032, 14);
  box(p, black, 0.598, 1.378, 0.625, 0.042, 0.518, 0.714, 0.015);
  box(p, glass, 0.569, 1.354, 0.625, 0.018, 0.358, 0.582, 0.008);
  rod(p, m.steel, [0.539, 1.567, 0.33], [0.539, 1.567, 0.929], 0.019);
  box(p, m.trim, 0.539, 1.393, 0.865, 0.052, 0.362, 0.179, 0.019);
  for (let i = 0; i < 2; i++) box(p, green, 0.506, 1.287 + 0.019 * i, 0.865, 0.003, 0.006, 0.181);
  box(p, green, 0.963, 2.785, -0.06, 0.402, 0.546, 2.18, 0.016);
  doors(p, m, 0.756, 2.794, -1.157, 1.033, 0.511, 4, green, m.mirror);
  box(p, m.trim, 0.865, 2.513, 0.617, 0.541, 0.071, 0.744, 0.013);
  box(p, m.led, 0.841, 2.498, -0.411, 0.035, 0.019, 1.198);
  // A single enamel camping mug on the counter.
  cylinder(p, m.coral, 0.747, 1.852, -0.881, 0.047, 0.114);
  cylinder(p, m.black, 0.747, 1.911, -0.881, 0.04, 0.003);
  ring(p, m.trim, 0.747, 1.907, -0.881, 0.047, 0.003, 24, 6).rotation.x = half;
  ring(p, m.coral, 0.747, 1.859, -0.821, 0.029, 0.007, 20, 6).rotation.y = half;
}

function booth(bench, m) {
  for (const s of [-1, 1]) {
    const z = -0.457 + s * 0.725;
    box(bench, m.wood, -0.743, 1.079, z, 0.756, 0.374, 0.515, 0.012);
    box(bench, m.trim, -0.355, 1.08, z, 0.027, 0.343, 0.471, 0.009);
    box(bench, m.felt, -0.749, 1.304, z, 0.761, 0.112, 0.522, 0.047);
    box(bench, m.trim, -0.757, 1.374, z + s * 0.224, 0.777, 0.914, 0.068, 0.018);
    const back = box(bench, m.felt, -0.745, 1.554, z + s * 0.147, 0.733, 0.49, 0.109, 0.048);
    back.rotation.x = s * 0.113;
    for (let j = 0; j < 3; j++)
      box(bench, m.piping, -0.973 + 0.223 * j, 1.567, z + s * 0.092, 0.011, 0.366, 0.012, 0.005).rotation.x =
        s * 0.113;
  }
  cylinder(bench, m.chrome, -0.727, 1.226, -0.457, 0.041, 0.693);
  cylinder(bench, m.iron, -0.727, 0.909, -0.457, 0.109, 0.033);
  box(bench, m.wood, -0.737, 1.592, -0.457, 0.776, 0.041, 0.867, 0.02);
  box(bench, m.trim, -0.737, 1.613, -0.457, 0.76, 0.009, 0.853, 0.004);
  const notebook = group(bench, -0.617, 1.638, -0.491);
  notebook.rotation.y = 0.193;
  box(notebook, m.sage, 0, 0, 0, 0.205, 0.026, 0.287, 0.005);
  box(notebook, m.trim, 0, 0.005, 0, 0.196, 0.012, 0.292);
  box(notebook, m.brass, 0.066, 0.015, 0, 0.017, 0.006, 0.287);
}
function backRoom(p, m) {
  // Wardrobe, refrigerator and the low corner bed.
  box(p, m.trim, -0.812, 1.97, -1.824, 0.671, 2.142, 0.717, 0.012);
  box(p, m.black, -0.456, 1.96, -1.824, 0.066, 1.942, 0.666, 0.021);
  // Access hatch behind the fridge, with louvres and a removable lower panel.
  for (const [y, h] of [
    [2.65, 0.37],
    [1.301, 0.454],
  ]) {
    box(p, m.ivory, -1.151, y, -1.816, 0.039, h, 0.571, 0.02);
    box(p, m.trim, -1.172, y, -1.816, 0.016, h - 0.036, 0.534, 0.018);
    for (const s of [-1, 1])
      rod(
        p,
        m.rim,
        [-1.18, y + h / 2 - 0.047, -1.816 + s * 0.216],
        [-1.186, y + h / 2 - 0.047, -1.816 + s * 0.216],
        0.013,
        12,
      );
    for (let j = -2; j <= 2; j++) {
      box(p, m.iron, -1.181, y + 0.047 * j, -1.816, 0.004, 0.026, 0.415, 0.002);
      box(p, m.trim, -1.191, y + 0.009 + 0.047 * j, -1.816, 0.02, 0.018, 0.427, 0.005).rotation.z = 0.25;
    }
  }
  for (const [y, h] of [
    [1.621, 1.178],
    [2.571, 0.649],
  ]) {
    box(p, m.iron, -0.422, y, -1.824, 0.035, h, 0.62, 0.014);
    box(p, m.black, -0.387, y + h / 2 - 0.059, -1.823, 0.03, 0.059, 0.443, 0.014);
  }
  box(p, m.trim, 0.838, 1.969, -1.778, 0.665, 2.143, 1.192, 0.014);
  doors(p, m, 0.495, 2.708, -2.337, -1.235, 0.616, 2, m.trim, m.ivory);
  doors(p, m, 0.495, 1.645, -2.337, -1.235, 1.448, 2, m.trim, m.ivory);
  box(p, m.wood, 0, 1.148, -2.897, 2.222, 0.497, 1.315, 0.029);
  box(p, m.ivory, 0, 1.489, -2.897, 2.229, 0.221, 1.296, 0.079);
  box(p, m.felt, -0.32, 1.592, -2.91, 1.521, 0.153, 1.312, 0.062);
  box(p, m.piping, 0.342, 1.672, -2.91, 0.038, 0.014, 1.263, 0.006);
  for (const dx of [-0.887, -0.839, -0.814, -0.764])
    box(p, m.sage, dx, 1.67, -2.91, 0.014, 0.006, 1.298, 0.003);
  box(p, m.trim, 0, 2.478, -3.477, 1.509, 0.055, 0.092, 0.011);
  for (const s of [-1, 1])
    for (let j = 0; j < 8; j++) {
      const z = -3.481 + 0.014 * (j % 2);
      const pleat = box(
        p,
        j % 2 ? m.felt : m.piping,
        s * (0.693 - 0.023 * j),
        2.139,
        z,
        0.031,
        0.655,
        0.041,
        0.011,
      );
      pleat.rotation.y = s * 0.329;
    }
  for (const z of [-2.616, -3.171]) box(p, m.trim, 0.79, 1.613, z, 0.483, 0.184, 0.501, 0.078);
  box(p, m.trim, 0, 2.848, -3.335, 2.312, 0.473, 0.458, 0.012);
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.552;
    box(p, m.ivory, x, 2.842, -3.09, 0.546, 0.413, 0.052, 0.012);
    box(p, m.trim, x, 2.841, -3.048, 0.467, 0.339, 0.024, 0.009);
    disc(p, m.brass, x + 0.153, 2.759, -3.021, 0.016, 0.031, 12);
  }
  box(p, m.trim, 0, 2.154, -3.579, 2.289, 1.944, 0.036);
  box(p, m.night, 0, 2.13, -3.543, 1.4, 0.61, 0.039, 0.018);
  box(p, m.trim, 0, 2.13, -3.507, 0.034, 0.649, 0.012);
}

export function furnishings(root, m) {
  const cabin = group(root),
    base = group(cabin),
    bench = group(cabin),
    near = group(cabin),
    ceiling = group(cabin),
    galley = group(cabin);
  const rand = seed(341);
  // The lights of the neighbourhood are visible through the tinted glass.
  const view = drawing(512, 256, (g, w, h) => {
    const random = seed(931);
    const sky = g.createLinearGradient(0, 0, 0, h);
    for (const [offset, c] of [
      [0, "#232950"],
      [0.61, "#775870"],
      [0.74, "#e49a80"],
      [1, "#20283b"],
    ])
      sky.addColorStop(offset, c);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#182033";
    for (let j = 0; j < 138; j++) {
      const x = random() * w,
        y = 135 + random() * 54 + Math.sin(x * 0.039) * 17;
      g.beginPath();
      g.moveTo(x - 19, h);
      g.lineTo(x, y);
      g.lineTo(x + 19, h);
      g.fill();
    }
    for (let j = 0; j < 5; j++) {
      const x = j * 134 - 84,
        y = 91 + random() * 73;
      g.fillStyle = "#2d2a40";
      g.fillRect(x, y, 98, h - y);
      g.fillStyle = "#131d2d";
      g.fillRect(x - 7, y - 9, 111, 16);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = random() > 0.38 ? "#ffe19b" : "#141b30";
        g.fillRect(x + 13 + i * 27, y + 19, 14, 24);
      }
    }
    g.fillStyle = "#e3dcda63";
    g.fillRect(19, 32, w - 38, 4);
    g.fillStyle = "#dad6f321";
    g.fillRect(19, 36, w - 38, 7);
    g.fillStyle = "#191c347f";
    g.fillRect(0, 0, w, h);
  });
  const cloth = drawing(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#988a7b";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 3) {
        g.fillStyle = i % 4 ? "#fff1cd40" : "#23212f2b";
        g.fillRect(i, 0, 1, h);
        g.fillStyle = i % 5 ? "#fff1cd33" : "#302a3227";
        g.fillRect(0, i, w, 1);
      }
      for (let j = 0; j < 4; j++) {
        g.fillStyle = "#352e2b22";
        g.fillRect(22 + j * 64, 0, 7, h);
        g.fillRect(0, 26 + j * 64, w, 7);
      }
    },
    3,
  );
  Object.assign(m, {
    green: finish(0x326648, 0.42, 0.1),
    sage: finish(0x306349, 0.53, 0.08),
    steel: finish(0xd7dce1, 0.27, 0.84),
    coral: finish(0xba4132),
    trim: finish(0xfff9e8, 0.49, 0.07),
    clay: finish(0x666d60, 0.75),
    ivory: finish(0xe5ddd1, 0.62),
    brass: finish(0xba8d55, 0.28, 0.79),
    mirror: finish(0x4e5354, 0.21, 0.73),
    felt: finish(0xc0b7a7, 0.97, 0, { map: cloth }),
    piping: finish(0xab8764, 0.87, 0.04),
    night: finish(0x9da7bb, 0.16, 0.29, {
      map: view,
      emissiveMap: view,
      emissive: 0xbec6ed,
      emissiveIntensity: 0.32,
    }),
    led: finish(0xfaf0d5, 0.26, 0.04, { emissive: 0xffeccc, emissiveIntensity: 1.25 }),
  });
  floor(base, m, rand);
  backRoom(base, m);
  booth(bench, m);
  kitchen(galley, m, rand);
  // Upper lockers, curved window and seam trim on the near wall.
  box(near, m.trim, -1.154, 2.04, -1.037, 0.046, 2.317, 5.094);
  windowUnit(near, m, -1.091, 2.12, -0.526, 0.789, 1.189);
  windowUnit(near, m, -1.09, 2.061, -2.731, 0.783, 1.087);
  box(near, m.trim, -0.977, 2.823, -0.479, 0.395, 0.503, 1.876, 0.015);
  doors(near, m, -0.768, 2.804, -1.432, 0.469, 0.454, 3, m.trim, m.ivory);
  box(base, m.trim, 1.159, 2.049, -1.035, 0.049, 2.266, 5.056);
  windowUnit(base, m, 1.112, 2.155, -2.889, 0.682, 1.03);
  for (const x of [-1.119, 1.119]) box(base, m.wood, x, 0.94, -1.04, 0.053, 0.082, 5.018, 0.006);
  box(ceiling, m.ivory, 0, 3.096, -1.017, 2.296, 0.066, 5.152);
  for (const s of [-1, 1]) box(ceiling, m.wood, 1.114 * s, 3.062, -1.07, 0.041, 0.067, 5.086, 0.008);
  for (const z of [-2.31, -1.142, 0.09, 1.264]) {
    box(ceiling, m.trim, 0, 3.048, z, 0.173, 0.047, 0.283, 0.016);
    for (const s of [-1, 1]) box(ceiling, m.led, 0, 3.02, z + 0.073 * s, 0.151, 0.029, 0.109, 0.013);
  }
  box(ceiling, m.trim, 0, 3.007, -0.529, 0.536, 0.129, 0.613, 0.027);
  for (let i = 0; i < 13; i++) box(ceiling, m.iron, 0, 2.941, -0.754 + 0.017 * i, 0.368, 0.014, 0.009);
  for (const [part, key] of [
    [base, "house"],
    [near, "house"],
    [ceiling, "house"],
    [bench, "power"],
    [galley, "galley"],
  ])
    batch(part, key);
  function light(on) {
    m.led.emissiveIntensity = on ? 2.32 : 0;
  }
  function select(key) {
    cabin.visible = ["house", "aisle", "galley", "power"].includes(key);
    ceiling.visible = near.visible = key === "aisle" || key === "galley";
    bench.visible = key !== "power";
    if (key === "power") galley.visible = false;
    else galley.visible = true;
  }
  return { select, light };
}
