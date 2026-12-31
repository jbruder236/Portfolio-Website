import * as T from "../../web/vendor/three.module.min.js";
import { trim as moulding, pane, roundedPath } from "./pressings.js";
import { pantry, refit } from "./refit.js";
import {
  lathe,
  mesh,
  extrude,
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
    if (inset === m.mirror) {
      const frame = group(p, x, y, z);
      frame.rotation.y = facing * half;
      moulding(
        frame,
        color,
        [
          [w - 0.008, height, 0.016, -0.021],
          [w - 0.008, height, 0.016, 0.024],
          [w - 0.013, height - 0.003, 0.016, 0.026],
          [w - 0.098, height - 0.099, 0.027, 0.026],
          [w - 0.112, height - 0.114, 0.019, 0.02],
          [w - 0.112, height - 0.114, 0.019, -0.021],
        ],
        false,
      );
      pane(frame, inset, w - 0.11, height - 0.11, 0.018, 0);
    } else {
      box(p, color, x, y, z, 0.043, height, w - 0.008, 0.006);
      box(p, inset, x + facing * 0.023, y, z, 0.014, height - 0.113, w - 0.105, 0.006);
    }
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
  const frame = group(parent, x, y, z);
  frame.rotation.y = -Math.sign(x) * half;
  const r = Math.min(h * 0.236, 0.115);
  const step = (inset, depth) => [w - 2 * inset, h - 2 * inset, r - inset, depth];
  moulding(
    frame,
    m.trim,
    [
      step(0, -0.043),
      step(0, 0.004),
      step(0.002, 0.01),
      step(0.008, 0.014),
      step(0.027, 0.014),
      step(0.032, 0.017),
      step(0.039, 0.017),
      step(0.044, 0.011),
      step(0.044, -0.008),
    ],
    false,
  );
  moulding(frame, m.ivory, [step(0.011, 0.0145), step(0.014, 0.0145)], false);
  moulding(
    frame,
    m.black,
    [step(0.043, 0.002), step(0.048, 0.003), step(0.052, -0.004), step(0.052, -0.02)],
    false,
  );
  pane(frame, m.night, w - 0.102, h - 0.102, r - 0.051, -0.012);
  box(frame, m.trim, 0, 0, 0.003, 0.025, h - 0.069, 0.023, 0.005);
  box(frame, m.rim, 0.026, 0, 0.012, 0.009, h - 0.083, 0.01, 0.003);
  box(frame, m.trim, w / 2 - 0.061, 0, 0.017, 0.022, h - 0.156, 0.016, 0.005);
  box(frame, m.iron, w / 2 - 0.069, 0, 0.026, 0.009, 0.082, 0.006, 0.002);
  for (const side of [-1, 1])
    for (let i = -1; i <= 1; i++)
      disc(frame, m.iron, i * (w / 2 - r), side * (h / 2 - 0.022), 0.015, 0.004, 0.004, 9);
}
// The glass looks directly into the same yard as the cab. Cutting a
// rebate here keeps the view continuous when you look along the wall.
function wall(p, m, x, y, z, width, height, windows) {
  const facing = Math.sign(x);
  const face = roundedPath(new T.Shape(), 0, 0, width, height, 0.006);
  for (const [cy, cz, h, w] of windows) {
    face.holes.push(
      roundedPath(
        new T.Path(),
        (cz - z) * facing,
        cy - y,
        w - 0.073,
        h - 0.072,
        Math.min(h * 0.236, 0.115) - 0.036,
      ),
    );
  }
  const trim = extrude(p, m.trim, face, 0.059);
  trim.rotation.y = -facing * half;
  trim.position.set(x, y, z);
  for (const [cy, cz, h, w, depth = 0.045] of windows) windowUnit(p, m, x - facing * depth, cy, cz, h, w);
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
  const deck = group(p, 0.881, 1.795, -0.245);
  const metal = m.steel;
  // Cut the same two radii from the surround that start the rolled lip.
  const top = roundedPath(new T.Shape(), 0, 0, 0.463, 0.819, 0.035);
  for (const sign of [-1, 1]) {
    const x = -0.021,
      z = sign * 0.194;
    top.holes.push(roundedPath(new T.Path(), x, -z, 0.378, 0.37, 0.062));
    const bowl = group(deck, x, 0, z);
    bowl.rotation.x = -half;
    moulding(bowl, metal, [
      [0.38, 0.372, 0.063, 0.007],
      [0.373, 0.365, 0.059, 0.0065],
      [0.366, 0.358, 0.056, 0.004],
      [0.361, 0.353, 0.054, -0.002],
      [0.358, 0.35, 0.052, -0.011],
      [0.35, 0.342, 0.051, -0.103],
      [0.346, 0.338, 0.05, -0.114],
      [0.334, 0.326, 0.047, -0.123],
      [0.312, 0.304, 0.044, -0.129],
      [0.287, 0.279, 0.04, -0.13],
      [0.12, 0.119, 0.059, -0.135],
    ]);
    disc(bowl, m.iron, 0, 0, -0.134, 0.051, 0.003);
    disc(bowl, m.chrome, 0, 0, -0.132, 0.048, 0.003);
    ring(bowl, metal, 0, 0, -0.13, 0.04, 0.0025, 32, 6);
    disc(bowl, m.black, 0, 0, -0.13, 0.037, 0.002);
    disc(bowl, metal, 0, 0, -0.128, 0.031, 0.002);
    for (let i = 0; i < 10; i++) {
      const a = (i * turn) / 10;
      const slot = box(
        bowl,
        m.black,
        0.021 * Math.cos(a),
        0.021 * Math.sin(a),
        -0.1265,
        0.013,
        0.006,
        0.002,
        0.001,
        1,
      );
      slot.rotation.z = a;
    }
    disc(bowl, m.chrome, 0, 0, -0.125, 0.007, 0.009, 12);
  }
  const rim = extrude(deck, metal, top, 0.004, 0.001);
  rim.rotation.x = -half;
  rim.position.y = 0.004;
  // A low single-lever mixer with a swept spout and aerator.
  const base = group(deck, 0.197, 0.007, 0);
  const plate = group(base);
  plate.rotation.x = -half;
  moulding(plate, m.chrome, [
    [0.064, 0.241, 0.032, 0],
    [0.063, 0.239, 0.031, 0.005],
    [0.052, 0.224, 0.026, 0.012],
  ]);
  lathe(
    base,
    m.chrome,
    0,
    0,
    0,
    [
      [0.033, 0.01],
      [0.034, 0.014],
      [0.032, 0.018],
      [0.027, 0.051],
      [0.027, 0.068],
      [0.031, 0.084],
      [0.03, 0.091],
      [0.021, 0.102],
      [0, 0.103],
    ],
    32,
  );
  for (const y of [0.023, 0.075, 0.094])
    ring(base, y === 0.075 ? m.iron : metal, 0, y, 0, 0.029, 0.0015, 28, 5).rotation.x = half;
  oval(base, m.chrome, 0, 0.107, 0, 0.06, 0.033, 0.063, 18);
  rod(base, m.chrome, [0, 0.113, 0], [-0.074, 0.14, 0], 0.015, 18, 0.008);
  oval(base, m.chrome, -0.076, 0.14, 0, 0.025, 0.017, 0.026, 14);
  for (const side of [-1, 1])
    oval(base, side < 0 ? m.coral : m.glass, -0.026, 0.11, 0.01 * side, 0.006, 0.005, 0.005, 10);
  hose(
    base,
    m.chrome,
    [
      [0, 0.054, 0],
      [-0.08, 0.077, -0.032],
      [-0.158, 0.096, -0.066],
      [-0.192, 0.09, -0.081],
      [-0.198, 0.075, -0.084],
    ],
    0.017,
    false,
    24,
    14,
  );
  cylinder(base, m.chrome, -0.198, 0.071, -0.084, 0.019, 0.023);
  cylinder(base, m.iron, -0.198, 0.059, -0.084, 0.015, 0.004);
}
// Each towel hangs down both sides of the handle. Gather the hem more
// than the part against the rail, so the cloth never passes through it.
function teaTowel(p, start, color, phase) {
  const geo = new T.PlaneGeometry(1, 1, 24, 32);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    const a = Math.PI * Math.max(0, Math.min(1, (v - 0.4375) / 0.1875));
    const drape = v < 0.4375 ? 1 - v / 0.4375 : Math.max(0, (v - 0.625) / 0.375);
    const fold = (0.009 * Math.cos(21 * u + phase - v) + 0.004 * Math.sin(43 * u + phase)) * drape;
    position.setXYZ(
      i,
      0.491 - 0.018 * Math.cos(a) + fold,
      1.567 +
        0.018 * Math.sin(a) -
        (v < 0.5 ? 0.356 : 0.254) * drape +
        fold +
        0.013 * Math.sin(6 * u + phase) * drape,
      start + 0.202 * u + 0.012 * drape * Math.cos(phase + u),
    );
  }
  geo.computeVertexNormals();
  mesh(
    p,
    finish(color, 0.96, 0, {
      side: T.DoubleSide,
      map: drawing(128, 256, (g, w, h) => {
        g.fillStyle = "#fff7f0";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#49667b";
        for (const end of [4, 10, 19, 23]) {
          g.fillRect(0, h - end, w, end === 10 ? 3 : 1);
          g.fillRect(0, end, w, end === 10 ? 3 : 1);
        }
        g.fillStyle = "#4e352923";
        for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h);
      }),
    }),
    geo,
  );
}

function flasks(p, m) {
  // Leave the burners visible, with the pair of water bottles and enamel
  // mug from the trip on the dry end of the counter.
  const deck = group(p, 0, 1.7945, 0);
  const sage = finish(0xa9b99f, 0.61, 0.12),
    rose = finish(0xe96d6d, 0.49, 0.14);
  const bottle = group(deck, 0.98, 0, -0.95);
  lathe(
    bottle,
    sage,
    0,
    0,
    0,
    [
      [0, 0],
      [0.042, 0],
      [0.046, 0.006],
      [0.046, 0.219],
      [0.045, 0.229],
      [0.034, 0.245],
      [0.033, 0.26],
      [0, 0.26],
    ],
    24,
  );
  cylinder(bottle, m.iron, 0, 0.26, 0, 0.034, 0.008, 24);
  cylinder(bottle, sage, 0, 0.274, 0, 0.036, 0.023, 24);
  box(bottle, sage, 0, 0.292, -0.019, 0.023, 0.025, 0.043, 0.006, 1);
  ring(bottle, sage, 0, 0.287, 0.039, 0.02, 0.005, 18, 6).rotation.y = half;
  const small = group(deck, 0.888, 0, -0.78);
  lathe(
    small,
    rose,
    0,
    0,
    0,
    [
      [0, 0],
      [0.033, 0],
      [0.039, 0.004],
      [0.039, 0.016],
      [0.037, 0.037],
      [0.038, 0.108],
      [0.036, 0.14],
      [0.022, 0.194],
      [0.022, 0.208],
      [0, 0.208],
    ],
    24,
  );
  cylinder(small, m.chrome, 0, 0.209, 0, 0.021, 0.006, 24);
  cylinder(small, rose, 0, 0.228, 0, 0.022, 0.034, 24);
  const enamel = finish(0xda851b, 0.33, 0.2);
  const cup = group(deck, 0.727, 0, -0.94);
  cup.rotation.y = -0.18;
  lathe(
    cup,
    enamel,
    0,
    0,
    0,
    [
      [0, 0],
      [0.035, 0],
      [0.043, 0.005],
      [0.044, 0.088],
      [0.046, 0.093],
      [0.042, 0.095],
      [0.04, 0.094],
      [0.039, 0.007],
      [0, 0.007],
    ],
    28,
  );
  cylinder(cup, m.black, 0, 0.072, 0, 0.041, 0.003, 26);
  ring(cup, m.trim, 0, 0.094, 0, 0.044, 0.002, 28, 6).rotation.x = half;
  hose(
    cup,
    enamel,
    [
      [0, 0.077, 0.041],
      [0, 0.078, 0.066],
      [0, 0.061, 0.081],
      [0, 0.038, 0.077],
      [0, 0.02, 0.042],
    ],
    0.006,
    false,
    20,
  );
  rod(cup, m.trim, [-0.043, 0.044, 0], [-0.045, 0.044, 0], 0.017, 20);
  for (let i = 0; i < 10; i++) {
    const y = 0.044 + 0.022 * Math.cos((i * turn) / 10),
      z = 0.022 * Math.sin((i * turn) / 10);
    rod(cup, m.trim, [-0.037, y, z], [-0.045 + z * z * 11, y, z], 0.004, 8);
  }
}

function cooktop(p, m) {
  const { black, steel } = m;
  const iron = finish(0x383940, 0.63, 0.57);
  const stove = group(p, 0.86, 1.795, 0.625);
  box(stove, black, 0, 0.015, 0, 0.526, 0.041, 0.706, 0.011);
  box(stove, iron, 0.248, 0.074, 0, 0.016, 0.102, 0.706, 0.006);
  for (const s of [-1, 1]) box(stove, iron, 0, 0.04, s * 0.344, 0.514, 0.027, 0.015, 0.006);
  for (const [x, z, r] of [
    [-0.084, 0, 0.107],
    [0.109, 0.183, 0.083],
    [0.109, -0.183, 0.083],
  ]) {
    cylinder(stove, m.iron, x, 0.037, z, r * 0.9, 0.005, 32, r * 0.76);
    cylinder(stove, steel, x, 0.046, z, r * 0.54, 0.013, 28);
    cylinder(stove, iron, x, 0.054, z, r * 0.59, 0.007, 32, r * 0.57);
    ring(stove, black, x, 0.052, z, r, 0.006, 32, 6).rotation.x = half;
    for (let i = 0; i < 6; i++) {
      const foot = group(stove, x, 0, z);
      foot.rotation.y = (i * turn) / 6;
      rod(foot, black, [r, 0.036, 0], [r, 0.069, 0], 0.005, 6);
      rod(foot, iron, [r * 1.05, 0.069, 0], [r * 0.4, 0.069, 0], 0.006, 7);
    }
  }
  box(p, m.trim, 0.58, 1.704, 0.627, 0.031, 0.127, 0.727, 0.009);
  for (let i = 0; i < 4; i++) {
    const z = 0.359 + 0.175 * i;
    rod(p, m.iron, [0.558, 1.711, z], [0.566, 1.711, z], 0.037, 26);
    rod(p, m.paint, [0.534, 1.711, z], [0.561, 1.711, z], 0.032, 22, 0.033);
    box(p, m.ivory, 0.53, 1.711, z, 0.015, 0.061, 0.022, 0.006);
    box(p, black, 0.521, 1.731, z, 0.002, 0.011, 0.004);
    for (let j = -3; j <= 3; j++) {
      const angle = j * 0.67;
      box(
        p,
        m.iron,
        0.563,
        1.711 + 0.044 * Math.cos(angle),
        z + 0.044 * Math.sin(angle),
        0.002,
        0.008,
        0.002,
      ).rotation.x = angle;
    }
  }
  box(p, black, 0.581, 1.378, 0.625, 0.047, 0.518, 0.714, 0.015);
  box(p, m.glass, 0.55, 1.354, 0.625, 0.019, 0.358, 0.582, 0.008);
  rod(p, steel, [0.491, 1.567, 0.33], [0.491, 1.567, 0.929], 0.015);
  for (const z of [0.335, 0.924]) box(p, iron, 0.529, 1.567, z, 0.083, 0.033, 0.032, 0.009);
  for (let i = 0; i < 3; i++) box(p, iron, 0.546, 1.598 + 0.011 * i, 0.625, 0.024, 0.006, 0.65);
  teaTowel(p, 0.362, 0xfff8e9, 0.12);
  teaTowel(p, 0.677, 0x777989, 2.78);
  box(p, m.trim, 0.865, 2.513, 0.617, 0.541, 0.071, 0.744, 0.013);
  box(p, steel, 0.901, 2.478, 0.617, 0.293, 0.019, 0.47, 0.008);
  for (let i = 0; i < 17; i++) box(p, iron, 0.777 + 0.015 * i, 2.467, 0.617, 0.009, 0.01, 0.441);
  for (const z of [0.351, 0.393]) box(p, iron, 0.589, 2.51, z, 0.014, 0.023, 0.033, 0.004);
  box(p, m.led, 0.658, 2.47, 0.649, 0.071, 0.024, 0.267, 0.009);
}
function lockers(p, m) {
  const { green, ivory, trim } = m;
  for (const y of [2.529, 2.78, 3.037]) box(p, green, 0.963, y, -0.06, 0.402, 0.033, 2.18, 0.008);
  for (const z of [-1.14, -0.443, 0.258, 1.01]) box(p, green, 0.97, 2.781, z, 0.395, 0.5, 0.024, 0.004);
  box(p, m.wood, 1.114, 2.781, -0.064, 0.014, 0.489, 2.152);
  for (const y of [2.546, 2.797]) {
    // Nesting dishes, enamel cups and pantry jars behind smoked glass.
    for (const [i, z] of [-0.814, 0.09, 0.805].entries()) {
      const color = [m.ivory, m.sage, m.trim][i];
      for (let j = 0; j < (i ? 4 : 6); j++) {
        const h = y + 0.011 * j;
        cylinder(p, color, 0.954, h + 0.012, z, 0.071, 0.024, 24, 0.099);
        ring(p, trim, 0.954, h + 0.024, z, 0.097, 0.003, 24, 5).rotation.x = half;
      }
    }
    for (let i = 0; i < 3; i++) {
      const z = -0.331 + i * 0.133,
        h = 0.121 + i * 0.017;
      cylinder(p, [m.coral, ivory, m.piping][i], 0.858, y + h / 2, z, 0.052, h, 20);
      cylinder(p, m.brass, 0.858, y + h, z, 0.053, 0.016, 20);
      cylinder(p, trim, 0.858, y + h / 2, z, 0.053, 0.038, 20);
    }
  }
  doors(p, m, 0.756, 2.794, -1.157, 0.263, 0.511, 2, green, m.mirror);
  doors(p, m, 0.756, 2.794, 0.263, 1.033, 0.511, 1, trim, ivory);
  box(p, m.led, 0.841, 2.498, -0.411, 0.035, 0.019, 1.198);
}
function pull(p, material, x, y, z, width) {
  const a = width / 2;
  hose(
    p,
    material,
    [
      [x, y, z - a],
      [x - 0.024, y, z - a],
      [x - 0.033, y, z - a + 0.009],
      [x - 0.033, y, z + a - 0.009],
      [x - 0.024, y, z + a],
      [x, y, z + a],
    ],
    0.0058,
    false,
    16,
    8,
  );
}
function kitchen(p, m, rand) {
  const { green, trim, black } = m;
  box(p, green, 0.916, 1.274, -0.069, 0.519, 0.744, 2.149, 0.018);
  box(p, green, 0.662, 1.675, -0.069, 0.05, 0.196, 2.149, 0.006);
  box(p, black, 0.655, 0.956, -0.071, 0.054, 0.117, 2.106);
  doors(p, m, 0.627, 1.35, -1.147, -0.211, 0.708, 2, green, m.sage);
  for (const y of [1.121, 1.351, 1.581]) {
    box(p, green, 0.617, y, 0.026, 0.047, 0.222, 0.457, 0.009, 1);
    pull(p, m.steel, 0.594, y, 0.026, 0.107);
  }
  const aperture = roundedPath(new T.Shape(), 0, 0, 0.566, 2.196, 0.027);
  aperture.holes.push(roundedPath(new T.Path(), 0.025, 0.176, 0.425, 0.793, 0.027));
  const counter = extrude(p, trim, aperture, 0.061, 0.005);
  counter.rotation.x = -half;
  counter.position.set(0.856, 1.759, -0.069);
  box(p, trim, 1.111, 1.813, -0.069, 0.018, 0.049, 2.184, 0.006);
  // Offset courses of small glossy tiles with variations in the glaze.
  const greens = [0x0d4938, 0x123c2e, 0x164638, 0x114935, 0x175743, 0x244f38, 0x0b3229, 0x1a614a];
  const glazes = greens.map((c, i) => finish(c, 0.12 + i * 0.009, 0.36));
  // End each tile at the opening, including the short courses
  // above and below the window. The returns continue around the pantry.
  const opening = [-0.603, 0.101, 1.987, 2.319];
  const backing = roundedPath(new T.Shape(), 0, 0, 2.176, 0.736, 0.004);
  backing.holes.push(roundedPath(new T.Path(), -0.189, -0.006, 0.696, 0.34, 0.073));
  const plaster = extrude(p, m.clay, backing, 0.014);
  plaster.rotation.y = -half;
  plaster.position.set(1.134, 2.157, -0.062);
  const [a, b, c, d] = opening;
  box(p, m.clay, 0.86, 2.157, -1.153, 0.55, 0.736, 0.016);
  for (let j = 0; j < 9; j++) {
    const top = 1.88 + j * 0.081,
      bottom = top - 0.079;
    for (let i = 0; i < 14; i++) {
      const left = -1.134 + (i - 0.5 * (j % 2)) * 0.166;
      const lo = Math.max(-1.134, left),
        hi = Math.min(1.014, left + 0.166);
      const glaze = glazes[Math.floor(rand() * 8)];
      function lay(min, max, low, high) {
        if (max - min < 0.008 || high - low < 0.006) return;
        box(
          p,
          glaze,
          1.132,
          (low + high) / 2,
          (min + max) / 2,
          0.022,
          high - low,
          max - min - 0.0024,
          0.003,
          1,
        );
      }
      if (hi <= a || lo >= b || top <= c || bottom >= d) lay(lo, hi, bottom, top);
      else {
        lay(lo, Math.min(a, hi), bottom, top);
        lay(Math.max(lo, b), hi, bottom, top);
        lay(Math.max(lo, a), Math.min(b, hi), bottom, c);
        lay(Math.max(lo, a), Math.min(b, hi), d, top);
      }
    }
    for (let i = 0; i < 5; i++) {
      const left = 0.604 + (i - 0.5 * (j % 2)) * 0.166;
      const lo = Math.max(0.604, left),
        hi = Math.min(1.122, left + 0.166);
      if (hi - lo > 0.008)
        box(
          p,
          glazes[Math.floor(rand() * 8)],
          (lo + hi) / 2,
          (top + bottom) / 2,
          -1.138,
          hi - lo - 0.0024,
          0.079,
          0.019,
          0.003,
          1,
        );
    }
  }
  // The small outlet plate and sliding catches break the long run of tile.
  box(p, trim, 1.107, 2.124, -0.812, 0.029, 0.127, 0.088, 0.006);
  for (const s of [-1, 1]) {
    const y = 2.124 + s * 0.027;
    rod(p, m.ivory, [1.085, y, -0.812], [1.093, y, -0.812], 0.022, 18);
    for (const t of [-1, 1]) box(p, m.black, 1.084, y + 0.002, -0.812 + t * 0.007, 0.003, 0.012, 0.0023);
    rod(p, m.iron, [1.082, y - 0.009, -0.812], [1.086, y - 0.009, -0.812], 0.0026, 7);
  }
  sink(p, m);
  cooktop(p, m);
  lockers(p, m);
  flasks(p, m);
}

function entry(p, m) {
  // A screen door looks out through the glass beside the dinette.
  const door = group(p, -1.123, 1.87, 0.933);
  door.rotation.y = half;
  moulding(
    door,
    m.iron,
    [
      [0.796, 1.97, 0.043, -0.01],
      [0.795, 1.97, 0.043, 0.009],
      [0.731, 1.911, 0.021, 0.009],
    ],
    false,
  );
  moulding(
    door,
    m.ivory,
    [
      [0.72, 1.909, 0.018, 0.008],
      [0.702, 1.895, 0.012, 0.016],
      [0.645, 1.838, 0.01, 0.016],
      [0.639, 1.829, 0.008, 0.002],
    ],
    false,
  );
  box(door, m.ivory, 0, -0.021, 0.011, 0.665, 0.061, 0.037, 0.008);
  box(door, m.black, 0.261, -0.161, 0.025, 0.126, 0.166, 0.037, 0.014);
  box(door, m.iron, 0.261, -0.165, 0.053, 0.095, 0.117, 0.021, 0.007);
  box(door, m.rim, 0.236, -0.153, 0.072, 0.123, 0.031, 0.025, 0.009);
  disc(door, m.chrome, 0.282, -0.204, 0.065, 0.012, 0.007, 16);
  for (let i = 0; i < 3; i++) box(door, m.rim, -0.351, -0.71 + i * 0.693, 0.026, 0.047, 0.128, 0.022, 0.006);
  for (const y of [-0.794, -0.405]) box(door, m.ivory, 0, y, 0.003, 0.646, 0.037, 0.021);
  box(p, m.iron, -0.968, 0.912, 0.935, 0.331, 0.032, 0.748, 0.006);
  for (let i = 0; i < 12; i++)
    box(p, m.black, -1.097 + 0.025 * i, 0.929, 0.935, 0.013, 0.011, 0.702, 0.003, 1);
  hose(
    p,
    m.steel,
    [
      [-1.147, 1.465, 1.409],
      [-1.022, 1.528, 1.409],
      [-1.008, 1.86, 1.409],
      [-1.135, 1.91, 1.409],
    ],
    0.016,
  );
  for (const s of [-1, 1]) {
    // Lined returns on both sides of the passage into the cab.
    box(p, m.trim, s * 0.816, 1.537, 1.486, 0.686, 1.316, 0.064, 0.009);
    box(p, m.wood, s * 0.462, 1.476, 1.471, 0.024, 1.184, 0.081, 0.006);
  }
  box(p, m.trim, 0, 2.627, 1.484, 2.317, 1.103, 0.084, 0.019);
  box(p, m.felt, 0, 2.077, 1.462, 1.066, 0.127, 0.125, 0.045);
  for (const y of [1.862, 1.984]) {
    box(p, m.trim, 1.117, y, 1.244, 0.052, 0.107, 0.139, 0.011);
    for (const s of [-1, 1])
      box(p, m.iron, 1.089, y, 1.244 + s * 0.029, 0.018, 0.054, 0.036, 0.004).rotation.z = -0.18;
  }
  for (const s of [-1, 1]) box(p, m.trim, 1.113, 1.578, 1.215 + s * 0.069, 0.062, 0.429, 0.027, 0.004);
  box(p, m.ivory, 1.098, 1.578, 1.215, 0.023, 0.427, 0.119);
  for (let i = 0; i < 10; i++)
    box(p, m.trim, 1.077, 1.415 + i * 0.036, 1.216, 0.03, 0.023, 0.126, 0.004).rotation.z = -0.31;
}
function vent(p, m, z) {
  const rim = group(p, 0, 3.059, z);
  rim.rotation.x = half;
  moulding(
    rim,
    m.cap,
    [
      [0.495, 0.455, 0.047, -0.007],
      [0.492, 0.452, 0.044, 0.024],
      [0.483, 0.443, 0.041, 0.033],
      [0.4, 0.355, 0.019, 0.033],
      [0.389, 0.349, 0.017, 0.014],
    ],
    false,
  );
  pane(rim, m.ivory, 0.398, 0.355, 0.017, 0.007);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) disc(rim, m.iron, s * 0.213, t * 0.192, 0.034, 0.006, 0.004, 8);
    box(rim, m.iron, s * 0.016, 0, 0.021, 0.012, 0.367, 0.024, 0.003);
  }
  rod(rim, m.rim, [0, 0.155, 0.031], [0.08, 0.144, 0.058], 0.008);
  disc(rim, m.ivory, 0.08, 0.144, 0.057, 0.016, 0.043);
}
function booth(bench, m) {
  for (const s of [-1, 1]) {
    const z = -0.457 + s * 0.725;
    box(bench, m.wood, -0.743, 1.079, z, 0.756, 0.374, 0.515, 0.012);
    box(bench, m.trim, -0.355, 1.08, z, 0.027, 0.343, 0.471, 0.009);
    box(bench, m.felt, -0.749, 1.304, z - 0.033 * s, 0.761, 0.112, 0.414, 0.046);
    box(bench, m.trim, -0.757, 1.374, z + s * 0.224, 0.777, 0.914, 0.068, 0.018);
    const back = box(bench, m.felt, -0.745, 1.554, z + s * 0.147, 0.733, 0.49, 0.109, 0.048);
    back.rotation.x = s * 0.113;
    box(bench, m.trim, -0.35, 1.197, z, 0.021, 0.041, 0.467, 0.005);
    rod(bench, m.iron, [-0.328, 1.163, z], [-0.355, 1.163, z], 0.022, 17);
    rod(bench, m.brass, [-0.322, 1.163, z], [-0.334, 1.163, z], 0.012, 12);
    for (const x of [-0.986, -0.746, -0.51]) {
      disc(bench, m.piping, x, 1.626, z + s * 0.1, 0.013, 0.009, 12);
      disc(bench, m.felt, x, 1.626, z + s * 0.095, 0.01, 0.012, 12);
    }
    for (let j = 0; j < 3; j++)
      box(bench, m.piping, -0.973 + 0.223 * j, 1.567, z + s * 0.092, 0.011, 0.366, 0.012, 0.005).rotation.x =
        s * 0.113;
  }
  cylinder(bench, m.chrome, -0.727, 1.226, -0.457, 0.041, 0.693);
  cylinder(bench, m.iron, -0.727, 0.909, -0.457, 0.109, 0.033);
  box(bench, m.wood, -0.737, 1.592, -0.457, 0.776, 0.041, 0.867, 0.02);
  box(bench, m.trim, -0.737, 1.613, -0.457, 0.76, 0.009, 0.853, 0.004);
  // An open field book. The drawing echoes the rebuilt radius up front.
  const notebook = group(bench, -0.709, 1.625, -0.492);
  notebook.rotation.y = 0.182;
  const sketch = drawing(768, 512, (g, w, h) => {
    g.fillStyle = "#fff2d2";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#52798a30";
    for (let i = 0; i < w; i += 18) g.fillRect(i, 0, 1, h);
    for (let i = 0; i < h; i += 18) g.fillRect(0, i, w, 1);
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = "#234157";
    g.fillStyle = g.strokeStyle;
    g.font = "bold 25px monospace";
    g.fillText("OVER CAB", 34, 66);
    g.fillText("SECTION A", 425, 66);
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      g.moveTo(39, 175 + k * 11);
      g.lineTo(225, 175 + k * 11);
      g.bezierCurveTo(277, 176 + k * 11, 326 - k * 10, 299, 320 - k * 12, 335);
      g.quadraticCurveTo(315 - k * 10, 358 - k * 11, 274, 359 - k * 11);
      g.lineTo(46, 359 - k * 11);
      g.closePath();
      g.stroke();
    }
    for (const x of [87, 195]) {
      g.strokeRect(x, 188, 10, 160);
    }
    for (const y of [153, 238, 318, 358]) g.strokeRect(454, y, 241, 11);
    for (const x of [446, 697]) g.strokeRect(x, 114, 13, 281);
    g.strokeStyle = "#ca5a31";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(52, 143);
    g.lineTo(240, 143);
    g.lineTo(224, 134);
    g.stroke();
    g.strokeRect(449, 304, 37, 45);
    g.strokeRect(673, 304, 37, 45);
    const gutter = g.createLinearGradient(w / 2 - 33, 0, w / 2 + 33, 0);
    gutter.addColorStop(0, "#51423100");
    gutter.addColorStop(0.5, "#42372881");
    gutter.addColorStop(1, "#51423100");
    g.fillStyle = gutter;
    g.fillRect(w / 2 - 33, 0, 66, h);
  });
  box(notebook, m.sage, 0, 0, 0, 0.417, 0.008, 0.279, 0.003);
  for (const s of [-1, 1]) box(notebook, m.ivory, s * 0.102, 0.009, 0, 0.201, 0.011, 0.27, 0.004);
  mesh(
    notebook,
    finish(0xffffff, 0.88, 0, { map: sketch }),
    new T.PlaneGeometry(0.403, 0.266),
    0,
    0.016,
    0,
  ).rotation.x = -half;
  const pencil = group(notebook, 0.058, 0.021, 0.077);
  pencil.rotation.y = -0.476;
  rod(pencil, m.coral, [-0.075, 0, 0], [0.065, 0, 0], 0.0048, 6);
  rod(pencil, m.wood, [0.065, 0, 0], [0.081, 0, 0], 0.0048, 8, 0.001);
  rod(pencil, m.black, [0.079, 0, 0], [0.084, 0, 0], 0.0015, 8, 0);
  rod(pencil, m.chrome, [-0.072, 0, 0], [-0.081, 0, 0], 0.0049, 9);
  rod(pencil, m.trim, [-0.081, 0, 0], [-0.087, 0, 0], 0.0047, 9);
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
  pantry(p, m);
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
  const rear = group(p, 0, 0, -2.431);
  rear.rotation.y = half;
  wall(rear, m, 1.159, 2.016, 0, 2.3, 2.287, [[2.13, 0, 0.657, 1.403]]);
}

export function furnishings(root, m) {
  const cabin = group(root),
    base = group(cabin),
    bench = group(cabin),
    near = group(cabin),
    ceiling = group(cabin),
    galley = group(cabin),
    closet = group(cabin);
  const rand = seed(341);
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
    steel: finish(0xe0e2df, 0.24, 0.69, { envMapIntensity: 1.85 }),
    coral: finish(0xba4132),
    trim: finish(0xfff9e8, 0.49, 0.07),
    clay: finish(0x565754, 0.75),
    ivory: finish(0xe5ddd1, 0.62),
    brass: finish(0xba8d55, 0.28, 0.79),
    mirror: finish(0xc4c7ba, 0.225, 0.36, { transparent: true, opacity: 0.33, depthWrite: false }),
    felt: finish(0xc0b7a7, 0.97, 0, { map: cloth }),
    piping: finish(0xab8764, 0.87, 0.04),
    night: finish(0x4f6480, 0.13, 0.37, { transparent: true, opacity: 0.31, depthWrite: false }),
    led: finish(0xfaf0d5, 0.26, 0.04, { emissive: 0xffeccc, emissiveIntensity: 1.25 }),
  });
  m.casing = m.trim.clone();
  m.wood.map.wrapS = m.wood.map.wrapT = T.RepeatWrapping;
  floor(base, m, rand);
  backRoom(base, m);
  booth(bench, m);
  kitchen(galley, m, rand);
  doors(closet, m, 0.48, 2.293, -2.343, -1.728, 1.467, 1, m.trim, m.ivory);
  for (const y of [1.096, 1.396]) {
    box(closet, m.trim, 0.482, y, -1.778, 0.041, 0.29, 1.123, 0.008);
    pull(closet, m.steel, 0.462, y, -1.778, 0.146);
  }
  // Upper lockers, curved window and seam trim on the near wall.
  wall(near, m, -1.16, 2.04, -1.037, 5.094, 2.317, [
    [2.12, -0.526, 0.789, 1.189],
    [2.23, 0.933, 0.626, 0.467, 0.053],
    [2.061, -2.731, 0.783, 1.087],
  ]);
  entry(near, m);
  box(near, m.trim, -0.977, 2.823, -0.479, 0.395, 0.503, 1.876, 0.015);
  doors(near, m, -0.768, 2.804, -1.432, 0.469, 0.454, 3, m.trim, m.ivory);
  wall(base, m, 1.16, 2.049, -1.035, 5.056, 2.266, [
    [2.155, -2.889, 0.682, 1.03],
    [2.151, -0.251, 0.382, 0.741, 0.065],
  ]);
  for (const x of [-1.119, 1.119]) box(base, m.wood, x, 0.94, -1.04, 0.053, 0.082, 5.018, 0.006);
  box(ceiling, m.ivory, 0, 3.096, -1.017, 2.296, 0.066, 5.152);
  for (const s of [-1, 1]) box(ceiling, m.wood, 1.114 * s, 3.062, -1.07, 0.041, 0.067, 5.086, 0.008);
  for (const z of [1.029, -2.661]) vent(ceiling, m, z);
  for (const z of [-2.186, -1.567, 0.181]) {
    box(ceiling, m.trim, 0, 3.048, z, 0.173, 0.047, 0.283, 0.016);
    for (const s of [-1, 1]) box(ceiling, m.led, 0, 3.02, z + 0.073 * s, 0.151, 0.029, 0.109, 0.013);
  }
  box(ceiling, m.trim, 0, 3.007, -0.669, 0.566, 0.137, 0.754, 0.028);
  box(ceiling, m.ivory, 0, 2.94, -0.659, 0.511, 0.017, 0.462, 0.008);
  for (let i = 0; i < 15; i++) box(ceiling, m.iron, 0, 2.935, -0.344 - i * 0.009, 0.411, 0.011, 0.005);
  for (const s of [-1, 1]) cylinder(ceiling, m.iron, 0.17 * s, 2.926, -0.545, 0.023, 0.019, 12);
  for (let i = 0; i < 13; i++) box(ceiling, m.iron, 0, 2.931, -0.912 + 0.017 * i, 0.368, 0.014, 0.009);
  for (const [part, key] of [
    [base, "house"],
    [near, "house"],
    [ceiling, "house"],
    [bench, "power"],
    [galley, "galley"],
    [closet, "house"],
  ])
    batch(part, key);
  function light(on) {
    m.led.emissiveIntensity = on ? 2.32 : 0;
  }
  let compare,
    bare = false;
  function stage(layer) {
    galley.visible = closet.visible = layer === "galley";
    if (!galley.visible && !compare) compare = refit(cabin, m);
    compare?.(layer);
    if (bare !== (layer === "stripped")) {
      bare = layer === "stripped";
      m.casing.copy(bare ? m.wood : m.trim);
      m.casing.needsUpdate = true;
    }
  }
  function select(key) {
    cabin.visible = ["house", "aisle", "galley", "power"].includes(key);
    ceiling.visible = near.visible = key === "aisle" || key === "galley";
    bench.visible = key !== "power";
    stage("galley");
    if (key === "power") galley.visible = false;
  }
  return { select, light, stage };
}
