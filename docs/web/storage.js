import { paint, PI, TAU, randomSequence } from "./model.js";
const { metal, rubber, lacquer, plain, cloth, timber } = paint;
const graphite = 0x282d36,
  black = 0x161820,
  charcoal = 0x373945,
  nickel = 0x919dae,
  silver = 0xc2c7c9,
  blue = 0x1e5891,
  red = 0xb22921,
  yellow = 0xefab23,
  cream = 0xe1d2ad,
  amber = 0xcf762f;

// A front wheel hung on a through-bolt. Separate annular surfaces keep
// the gaps between the disc, spoke flanges and rim open from either side.
function spare(m) {
  const { group, box, rod, ring, surface, draft } = m;
  const wall = (r1, r2, z1, z2, c, mat, n = 52) =>
    surface(
      n,
      1,
      (u, v) => {
        const a = TAU * u,
          r = r1 + (r2 - r1) * v;
        return [r * Math.cos(a), r * Math.sin(a), z1 + (z2 - z1) * v];
      },
      c,
      mat,
    );
  const axle = (z0, z1, r, c, n) => rod([0, 0, z0], [0, 0, z1], r, c, metal, n);
  box(0, 0, -0.132, 0.584, 0.096, 0.064, 0x945e3b, timber);
  axle(-0.122, 0.14, 0.015, nickel, 16);
  axle(-0.104, -0.049, 0.044, graphite, 16);
  // Sidewalls roll onto the tread without a round inner-tube profile.
  const profile = [
    [0.25, -0.033],
    [0.275, -0.052],
    [0.312, -0.056],
    [0.338, -0.042],
    [0.345, 0],
    [0.338, 0.042],
    [0.312, 0.056],
    [0.275, 0.052],
    [0.25, 0.033],
  ];
  for (let i = 1; i < profile.length; i++) {
    const [r1, z1] = profile[i - 1],
      [r2, z2] = profile[i];
    wall(r1, r2, z1, z2, i === 7 ? 0x282935 : 0x1b1c23, rubber);
  }
  if (!draft) {
    ring(0, 0, 0.051, 0.284, 0.0024, charcoal, rubber, [], TAU, 56);
    ring(0, 0, 0.055, 0.307, 0.0015, black, rubber, [], TAU, 56);
    for (let i = 0; i < 51; i++) {
      group([0, 0, 0], [0, 0, (TAU * i) / 51], () => {
        for (const s of [-1, 1]) {
          box(0.346, s * 0.008, s * 0.013, 0.012, 0.03, 0.034, graphite, rubber, [s * 0.27, 0, 0]);
          box(0.332, -s * 0.008, s * 0.044, 0.014, 0.032, 0.029, black, rubber, [s * 0.24, -s * 0.66, 0]);
        }
      });
    }
  }
  wall(0.246, 0.246, -0.031, 0.031, nickel, metal);
  for (const s of [-1, 1]) {
    wall(0.246, 0.265, s * 0.031, s * 0.033, silver, metal);
    ring(0, 0, s * 0.033, 0.257, 0.0068, nickel, metal, [], TAU, 54);
    axle(s * 0.028, s * 0.038, 0.066, nickel, 24);
  }
  axle(-0.048, 0.052, 0.039, graphite, 18);
  if (!draft)
    for (let i = 0; i < 36; i++) {
      const a = (TAU * i) / 36,
        phase = i % 2 === 0 ? 1 : -1;
      const b = a + (i % 4 < 2 ? 0.553 : -0.553);
      const end = [0.251 * Math.cos(a), 0.251 * Math.sin(a), 0.008 * phase];
      rod([0.056 * Math.cos(b), 0.056 * Math.sin(b), 0.033 * phase], end, 0.0022, silver, metal, 5);
      rod([0.227 * Math.cos(a), 0.227 * Math.sin(a), 0.008 * phase], end, 0.0037, nickel, metal, 6);
    }
  else
    for (let i = 0; i < 10; i++) {
      const a = (TAU * i) / 10;
      rod(
        [0.052 * Math.cos(a + 0.673), 0.052 * Math.sin(a + 0.673), 0.024],
        [0.251 * Math.cos(a), 0.251 * Math.sin(a), 0],
        0.006,
        nickel,
        metal,
        5,
      );
    }
  wall(0.096, 0.134, 0.063, 0.063, silver, metal);
  wall(0.134, 0.134, 0.057, 0.063, nickel, metal);
  ring(0, 0, 0.06, 0.098, 0.0061, nickel, metal, [], TAU, 45);
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6;
    group([0, 0, 0], [0, 0, a], () => {
      box(0.069, 0, 0.054, 0.077, 0.027, 0.013, nickel, metal, [0, 0, 0.29]);
      rod([0.047, 0, 0.046], [0.047, 0, 0.067], 0.0097, silver, metal, 6);
      if (!draft) {
        for (let j = 0; j < 7; j++) {
          const phi = (j * TAU) / 42,
            r = j % 2 ? 0.113 : 0.123,
            x = r * Math.cos(phi),
            y = r * Math.sin(phi);
          rod([x, y, 0.062], [x, y, 0.064], 0.0039, black, plain, 7);
        }
      }
    });
  }
  axle(0.067, 0.081, 0.034, graphite, 18);
  axle(0.078, 0.103, 0.023, silver, 6);
  axle(0.101, 0.108, 0.014, black, 10);
  axle(0.104, 0.112, 0.011, nickel, 8);
}

// Soft pannier with a roll-down mouth, two webbing straps, pleated end
// pockets and a reflective strip. A steel rail below the wheel takes its load.
function bag(m) {
  const { box, shell, group, rod, pipe, draft } = m;
  const web = 0x1c1b21,
    fabric = 0x383b43;
  box(0, 0.226, -0.131, 0.503, 0.052, 0.062, 0x98643f, timber);
  for (const s of [-1, 1]) {
    rod([s * 0.139, 0.218, -0.113], [s * 0.139, 0.228, 0.017], 0.009, silver);
    rod([s * 0.139, 0.215, 0.012], [s * 0.139, 0.252, 0.018], 0.011, graphite);
    pipe(
      [
        [s * 0.124, 0.145, -0.042],
        [s * 0.114, 0.237, -0.033],
        [s * 0.142, 0.245, -0.003],
        [s * 0.176, 0.225, 0.023],
        [s * 0.164, 0.15, 0.045],
      ],
      0.012,
      web,
      cloth,
      12,
    );
  }
  group([0, 0, 0], [0, PI / 2, 0], () => {
    shell(
      [
        [-0.259, 0.04, 0.062, 0.131, 0.148],
        [-0.231, 0, 0.108, 0.179, 0.165],
        [-0.175, 0.006, 0.119, 0.167, 0.185],
        [0.018, 0, 0.106, 0.165, 0.178],
        [0.17, 0.006, 0.124, 0.172, 0.184],
        [0.221, 0, 0.108, 0.166, 0.167],
        [0.251, 0.051, 0.059, 0.128, 0.143],
      ],
      fabric,
      cloth,
      0.48,
      18,
    );
  });
  for (const s of [-1, 1]) {
    box(s * 0.247, -0.027, 0.009, 0.092, 0.249, 0.184, graphite, cloth, [0.083, 0.1 * s, 0.059 * s], 0.039);
    box(s * 0.244, 0.066, 0.017, 0.102, 0.066, 0.199, fabric, cloth, [0.093, 0.1 * s, 0.059 * s], 0.026);
    box(s * 0.244, 0.044, 0.119, 0.028, 0.05, 0.007, black, rubber);
  }
  rod([-0.261, 0.144, 0.068], [0.25, 0.157, 0.061], 0.054, charcoal, cloth, 16);
  box(0, -0.095, 0.118, 0.389, 0.035, 0.009, 0x9caab6, plain, [0, 0, 0.015], 0.003);
  for (const s of [-1, 1])
    group([s * 0.141, 0, 0], [0, 0, s * 0.04], () => {
      box(0, 0, 0.124, 0.037, 0.341, 0.015, web, cloth, [0.049, 0, 0], 0.004);
      box(0, 0.131, 0.124, 0.039, 0.115, 0.015, black, cloth, [0.168, 0, 0]);
      box(0, 0.041, 0.136, 0.061, 0.051, 0.016, 0x111319, rubber, [], 0.007);
      for (const v of [-1, 1]) box(0, 0.041 + v * 0.013, 0.146, 0.041, 0.008, 0.004, 0x646469, metal);
      if (!draft) {
        box(0.006, -0.116, 0.147, 0.033, 0.169, 0.006, web, cloth, [0.071, 0, -0.198 * s]);
        box(0, -0.019, 0.136, 0.041, 0.016, 0.01, graphite);
      }
    });
  box(0.01, 0.006, 0.112, 0.135, 0.062, 0.013, black, rubber, [], 0.005);
  box(0.01, 0.009, 0.119, 0.101, 0.012, 0.005, 0xd4d2c2);
  box(0.01, -0.008, 0.119, 0.098, 0.006, 0.005, amber);
}

// Small hardware from the motorhome rebuild. Cases use the same inset
// catches at different sizes. Arrange everything from each deck's top.
function caseOn(m, x, y, z, w, h, d, c, trim, tilt = 0) {
  const { box, group } = m;
  group([x, y, z], [0, tilt, 0], () => {
    box(0, h * 0.462, 0, w, h * 0.924, d, c, rubber, [], 0.017);
    box(0, h * 0.914, 0, w + 0.015, h * 0.172, d + 0.014, trim, plain, [], 0.011);
    box(0, h * 0.668, d * 0.5, 0.136, 0.027, 0.031, black, rubber, [], 0.009);
    for (const s of [-1, 1]) {
      box(
        0.34 * w * s,
        h * 0.817,
        d * 0.5 + 0.009,
        0.044,
        h * 0.36,
        0.019,
        trim === black ? amber : graphite,
        metal,
        [],
        0.004,
      );
      if (!m.draft) box(0.34 * w * s, h * 0.891, d * 0.5 + 0.019, 0.031, 0.019, 0.006, nickel, metal);
    }
    box(0.071, h * 0.34, d * 0.5, 0.084, 0.032, 0.004, 0xc5ba96, paint.paper);
    box(0.067, h * 0.34, d * 0.5 + 0.002, 0.061, 0.009, 0.002, charcoal);
  });
}

function rack(m) {
  const { group, box, rod, pipe, ring, draft } = m;
  const iron = 0x303440,
    tray = 0x494d54;
  const deck = [0.13, 0.572, 0.977, 1.359, 1.783];
  const w = 1.116;
  for (const s of [-1, 1])
    for (const v of [-1, 1]) {
      const x = s * 0.558,
        z = v * 0.19;
      box(x, 0.915, z, 0.04, 1.83, 0.045, graphite, metal, [], 0.005);
      box(x - s * 0.021, 0.912, z + 0.017, 0.057, 1.798, 0.011, iron, metal);
      box(x, 0.035, z, 0.059, 0.07, 0.063, black, rubber);
      if (v > 0 && !draft)
        for (let i = 0; i < 32; i++) {
          const y = 0.098 + i * 0.054;
          box(x - 0.011 * s, y, z + 0.023, 0.013, 0.021, 0.003, black);
          if (i % 4 === 0) rod([x, y + 0.02, z + 0.021], [x, y + 0.02, z + 0.028], 0.006, nickel, metal, 6);
        }
    }
  for (const y of deck) {
    box(0, y - 0.018, 0, w, 0.037, 0.36, 0x74736b, metal);
    box(0, y - 0.026, 0.191, w, 0.052, 0.027, iron, metal, [], 0.003);
    box(0, y - 0.009, 0.204, w, 0.006, 0.003, 0x666767, metal);
    box(0, y - 0.026, -0.19, w, 0.052, 0.027, iron, metal);
    for (const s of [-1, 1]) box(s * 0.555, y - 0.028, 0, 0.025, 0.056, 0.386, iron, metal);
  }
  for (const side of [-1, 1]) box(0, 0.924, -0.21, 0.024, 1.96, 0.012, iron, metal, [0, 0, 0.548 * side]);
  caseOn(m, -0.272, deck[0], -0.01, 0.471, 0.324, 0.324, 0x254057, black, 0.032);
  caseOn(m, 0.243, deck[0], 0, 0.47, 0.321, 0.314, 0x3b4147, 0x646360, -0.045);
  caseOn(m, -0.29, deck[1], -0.012, 0.415, 0.155, 0.304, 0x84302c, black, -0.049);
  caseOn(m, -0.272, deck[1] + 0.156, 0.02, 0.41, 0.152, 0.294, red, graphite, 0.033);
  // A yellow and a black cable drum on the second shelf.
  for (const [x, r, c] of [
    [0.082, 0.148, yellow],
    [0.367, 0.116, black],
  ]) {
    const y = deck[1] + r;
    rod([x, y, -0.116], [x, y, 0.116], r * 0.87, 0x22212a, rubber, 25);
    for (const side of [-1, 1]) {
      rod([x, y, side * 0.11], [x, y, side * 0.124], r, c, plain, 24);
      if (!draft) ring(x, y, 0.125, r * 0.916, 0.005, c, rubber, [], TAU, 36);
    }
    rod([x, y, 0.125], [x, y, 0.137], r * 0.5, graphite, rubber, 18);
    rod([x, y, 0.136], [x, y, 0.144], r * 0.24, black, metal, 16);
    rod([x + r * 0.608, y + 0.051, 0.123], [x + r * 0.608, y + 0.051, 0.166], 0.014, black, rubber, 10);
    box(x, y - r + 0.015, 0, r * 1.74, 0.028, 0.287, black);
  }
  // Open carton and crimp supplies.
  group([0.324, deck[2], -0.014], [0, -0.096, 0], () => {
    const board = 0xae7951;
    box(0, 0.08, 0, 0.295, 0.16, 0.231, board, paint.paper);
    box(0, 0.162, 0, 0.28, 0.009, 0.212, 0x57372b, paint.paper);
    box(0, 0.13, 0.117, 0.048, 0.058, 0.003, 0xd2af6f);
    box(0, 0.064, 0.117, 0.118, 0.05, 0.003, 0xe0d6bd);
    if (!draft)
      for (let j = 0; j < 13; j++)
        box(j * 0.006 - 0.043, 0.064, 0.12, j % 3 ? 0.002 : 0.005, 0.024, 0.002, graphite);
    for (const s of [-1, 1])
      box(s * 0.179, 0.197, 0, 0.109, 0.007, 0.224, board, paint.paper, [0, 0, s * 0.895]);
    box(0, 0.204, -0.142, 0.297, 0.116, 0.007, board, paint.paper, [-0.55, 0, 0]);
    box(0, 0.141, 0.149, 0.297, 0.078, 0.009, 0xcb9058, paint.paper, [-1.06, 0, 0]);
    for (const [i, c] of [red, blue, cream, yellow].entries()) {
      const x = (i - 1.5) * 0.055;
      rod([x, 0.115, 0.01], [x, 0.241 + 0.024 * (i % 2), -0.008], 0.023, c, rubber, 12);
      rod(
        [x, 0.227 + 0.024 * (i % 2), -0.007],
        [x, 0.249 + 0.024 * (i % 2), -0.009],
        0.02,
        graphite,
        metal,
        12,
      );
    }
  });
  const rng = randomSequence(404);
  for (const [i, c] of [cream, red, blue, graphite].entries()) {
    const x = -0.483 + i * 0.093,
      y = deck[2],
      z = i % 2 ? -0.054 : 0.055,
      h = 0.196 + rng() * 0.094;
    rod([x, y, z], [x, y + h, z], 0.042, c, lacquer, 14);
    rod([x, y + h, z], [x, y + h + 0.026, z], 0.039, i % 2 ? black : red, rubber, 13);
    rod([x, y + h * 0.236, z], [x, y + h * 0.779, z], 0.043, i === 0 ? graphite : cream, paint.label, 15);
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.005,
      y = deck[2] + 0.079 * i;
    box(x, y + 0.032, 0, 0.25, 0.064, 0.267, 0x61666a, rubber, [], 0.009);
    box(x, y + 0.07, 0, 0.257, 0.015, 0.271, 0xd69929, rubber, [], 0.004);
    box(x, y + 0.056, 0.138, 0.056, 0.041, 0.016, black);
  }
  box(0, deck[3] - 0.06, 0.127, 0.86, 0.037, 0.056, graphite, metal, [], 0.006);
  box(0, deck[3] - 0.079, 0.127, 0.83, 0.009, 0.047, 0xffdeac, paint.light);
  // Black and red spools with their leads draped into the same tray.
  for (const [i, c] of [0x272630, red, 0x972528].entries()) {
    const x = -0.451 + 0.141 * i,
      y = deck[3] + 0.115,
      z = -0.014;
    rod([x - 0.055, y, z], [x + 0.055, y, z], 0.096, c, rubber, 23);
    for (const s of [-1, 1]) rod([x + 0.052 * s, y, z], [x + 0.064 * s, y, z], 0.115, 0x323745, metal, 21);
    if (!draft)
      for (let j = 0; j < 10; j++)
        ring(
          x - 0.046 + j * 0.01,
          y,
          z,
          0.095,
          0.0058,
          j % 3 ? c : i ? 0xc5332a : charcoal,
          rubber,
          [0, PI / 2, 0],
          TAU,
          23,
        );
    pipe(
      [
        [x, y + 0.071, z + 0.062],
        [x - 0.025, y + 0.045, 0.076],
        [x - 0.029, y - 0.041, 0.095],
        [x + 0.005, y - 0.106, 0.139],
        [x + 0.043, y - 0.104, 0.15],
      ],
      0.0058,
      c,
      rubber,
      13,
    );
    box(x, y - 0.104, 0, 0.138, 0.023, 0.291, iron, metal);
  }
  caseOn(m, 0.198, deck[3], 0, 0.508, 0.262, 0.294, blue, black, -0.028);
  // Spare blankets and a flat tackle case go up top.
  caseOn(m, -0.238, deck[4], 0, 0.529, 0.182, 0.312, 0x3c4944, graphite, -0.074);
  for (const s of [-1, 1]) {
    const y = deck[4] + 0.083 + (s + 1) * 0.08;
    rod([0.152, y, -0.026], [0.483, y, -0.026], 0.081, s < 0 ? 0xc18f60 : 0x4a5749, cloth, 22);
    for (const x of [0.197, 0.402]) rod([x, y, -0.026], [x + 0.03, y, -0.026], 0.084, graphite, rubber, 18);
  }
}

export function rearStorage(m) {
  const { box, group, rod, pipe } = m;
  group([0.286, 1.828, 0.29], [], () => spare(m));
  group([0.301, 1.066, 0.31], [0, 0.03, -0.018], () => bag(m));
  group([1.349, 0, 0.367], [], () => rack(m));
  caseOn(m, 0.288, 0.012, 0.365, 0.586, 0.245, 0.331, 0x354e5f, black, 0.063);
  caseOn(m, 0.267, 0.267, 0.369, 0.491, 0.169, 0.294, graphite, nickel, -0.053);
  // The long shore lead hangs on a crossbar, clear of the pannier.
  box(0.331, 0.701, 0.157, 0.579, 0.057, 0.06, 0x855230, timber);
  rod([0.372, 0.702, 0.176], [0.372, 0.701, 0.41], 0.014, silver, metal);
  rod([0.372, 0.694, 0.4], [0.372, 0.752, 0.407], 0.012, graphite, metal);
  for (let j = 0; j < 5; j++) {
    const r = 0.117 - 0.003 * j;
    m.ring(
      0.372,
      0.601,
      0.251 + 0.024 * j,
      r,
      0.0134,
      j % 2 ? yellow : 0xd9981b,
      rubber,
      [0, 0.063, 0.087],
      TAU,
      30,
    );
  }
  pipe(
    [
      [0.469, 0.606, 0.329],
      [0.501, 0.552, 0.374],
      [0.523, 0.514, 0.444],
      [0.582, 0.506, 0.465],
    ],
    0.0118,
    yellow,
    rubber,
    13,
  );
  box(0.61, 0.507, 0.466, 0.083, 0.049, 0.053, black, rubber, [], 0.013);
  for (const s of [-1, 1]) box(0.658, 0.512, 0.466 + 0.009 * s, 0.03, 0.015, 0.003, 0xb6975a, metal);
}

// An inspection light hanging from the stud to the left of the window.
// Its cage, hook and handle share the lamp axis. Slack runs to the outlet.
export function inspectionLight(m) {
  const { rod, box, pipe, oval, group, ring, surface } = m;
  box(1.555, 1.869, 0.044, 0.103, 0.202, 0.059, graphite, metal, [], 0.012);
  for (const y of [1.797, 1.936]) rod([1.555, y, 0.072], [1.555, y, 0.083], 0.009, nickel, metal, 6);
  rod([1.555, 1.846, 0.073], [1.555, 1.846, 0.205], 0.011, graphite, metal, 14);
  rod([1.555, 1.839, 0.204], [1.555, 1.883, 0.204], 0.01, nickel, metal, 13);
  group([1.546, 1.637, 0.163], [-0.064, -0.13, -0.047], () => {
    pipe(
      [
        [0, 0.113, 0],
        [0, 0.161, 0],
        [-0.033, 0.197, 0],
        [-0.022, 0.223, 0],
        [0.006, 0.229, 0],
        [0.03, 0.211, 0],
        [0.034, 0.195, 0],
      ],
      0.0053,
      silver,
      metal,
      26,
    );
    const radial = (a, y, r) => [r * Math.sin(a), y, r * Math.cos(a)];
    const axis = (a, b, r, c, f = metal, n = 18) => rod([0, a, 0], [0, b, 0], r, c, f, n);
    surface(23, 1, (u, v) => radial(PI * (0.5 + u), -0.083 + 0.201 * v, 0.074), nickel, metal);
    axis(-0.122, -0.077, 0.076, graphite, rubber);
    axis(-0.115, -0.111, 0.078, amber, rubber);
    axis(-0.091, -0.047, 0.027, cream);
    axis(0.117, 0.139, 0.067, graphite, rubber);
    axis(0.131, 0.139, 0.051, amber, rubber);
    oval(0, 0.022, 0, 0.049, 0.076, 0.049, 0xffde9a, paint.light);
    for (const y of [-0.082, 0.011, 0.114])
      ring(0, y, 0, 0.074, 0.0048, silver, metal, [PI / 2, 0, 0], TAU, 22);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.683;
      rod(radial(a, -0.087, 0.073), radial(a, 0.119, 0.073), 0.0031, nickel, metal, 6);
    }
    axis(-0.321, -0.12, 0.039, yellow, rubber);
    axis(-0.303, -0.181, 0.041, graphite, rubber);
    for (let i = 0; i < 5; i++) axis(-0.296 + i * 0.022, -0.289 + i * 0.022, 0.042, black, rubber);
    axis(-0.35, -0.318, 0.025, black, rubber);
    box(0, -0.15, 0.041, 0.028, 0.041, 0.011, red, plain, [-0.169, 0, 0], 0.004);
    axis(-0.374, -0.343, 0.013, graphite, rubber);
  });
  pipe(
    [
      [1.529, 1.268, 0.187],
      [1.527, 1.17, 0.176],
      [1.49, 1.084, 0.143],
      [1.357, 1.014, 0.118],
      [1.14, 1.029, 0.121],
      [1.064, 1.075, 0.111],
      [1.06, 1.124, 0.099],
    ],
    0.0053,
    black,
    rubber,
    28,
  );
  box(1.06, 1.127, 0.083, 0.045, 0.038, 0.051, black, rubber, [], 0.006);
}
