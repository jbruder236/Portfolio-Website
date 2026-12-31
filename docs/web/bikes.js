import { PI, TAU, paint, vec } from "./model.js";
import { tourerBody, frontEnd, twinDisc, mudguard } from "./tourer.js";

const { metal, lacquer, rubber, leather, tread } = paint;
const red = 0xc0171c,
  black = 0x16171b,
  iron = 0x474851;
const caseAlloy = 0x969799,
  raw = 0xc4c1b7,
  chrome = 0xeff2ed;
const axle = [0, PI / 2, 0];

function wheel(m, front, fixed = m) {
  const { group, rod, surface, ring } = m;
  const r = 0.306;
  const rim = r - (front ? 0.081 : 0.101);
  const width = front ? 0.059 : 0.088;
  // Revolve a rounded shoulder and a flattened running surface around x.
  surface(
    52,
    16,
    (u, v) => {
      const a = u * TAU,
        t = v * TAU;
      const radial = r - (r - rim) * 0.52 * (1 - Math.sin(t));
      return [width * Math.cos(t), r + radial * Math.cos(a), radial * Math.sin(a)];
    },
    0x16171c,
    tread,
  );
  for (const side of [-1, 1]) {
    const x = side * width;
    ring(x * 0.87, r, 0, rim, 0.012, raw, metal, axle, TAU, 42);
    ring(x * 0.84, r, 0, rim - 0.018, 0.014, iron, metal, axle);
    ring(x * 0.97, r, 0, rim + 0.027, 0.002, 0x37363c, rubber, axle);
    ring(x * 0.18, r, 0, r - 0.001, 0.0017, 0x040509, rubber, axle, TAU, 44);
  }
  const spokes = 3;
  for (let i = 0; i < spokes; i++)
    group([0, r, 0], [(i * TAU) / spokes + 0.54, 0, 0], () => {
      surface(
        10,
        6,
        (u, v) => [
          (0.015 + 0.008 * v) * Math.cos(TAU * u),
          0.037 + v * (rim - 0.056),
          (0.033 - 0.022 * Math.sin(v * PI) + 0.007 * v) * Math.sin(TAU * u) + 0.06 * Math.sin(v * 1.21),
        ],
        0x6d6860,
        metal,
      );
    });
  rod([-0.091, r, 0], [0.091, r, 0], 0.047, caseAlloy, metal, 16);
  // Keep the calipers still while the discs rotate with the hubs.
  for (const x of front ? [-0.062, 0.062] : [-0.082]) {
    if (front) {
      twinDisc(m, fixed, x, r);
      continue;
    }
    const q = 0.131;
    const side = Math.sign(x);
    function point(a, radial, d = 0) {
      return [x + side * d, r + radial * Math.sin(a), radial * Math.cos(a)];
    }
    for (const face of m.draft ? [1] : [-1, 1])
      surface(36, 1, (u, v) => point(TAU * u, q * (0.685 + v * 0.315), 0.003 * face), raw, paint.disc);
    if (!m.draft)
      for (const radius of [q, 0.687 * q])
        surface(36, 1, (u, v) => point(TAU * u, radius, 0.006 * (v - 0.5)), caseAlloy, metal);
    // Six windowed carriers behind the friction ring, with a fixed caliper.
    rod(point(0, 0, -0.007), point(0, 0, 0.007), q * 0.436, iron, metal, 22);
    ring(x, r, 0, q * 0.698, 0.009, iron, metal, axle);
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6;
      rod(point(a, 0.045), point(a + 0.176, q * 0.7), 0.016, 0x48464a, metal, 6);
      if (!m.draft) rod(point(a, 0.047, 0.004), point(a, 0.047, 0.011), 0.008, chrome, metal, 6);
      if (!m.draft)
        rod(
          point(a + 0.176, q * 0.699, 0.004),
          point(a + 0.176, q * 0.699, 0.011),
          0.006,
          caseAlloy,
          metal,
          6,
        );
    }
    fixed.box(x, r + 0.113, 0.015, 0.068, 0.063, 0.116, 0xb59868, metal, [-0.13, 0, 0], 0.015);
    for (const z of [-0.009, 0.04]) fixed.rod([-0.123, r + 0.115, z], [-0.106, r + 0.115, z], 0.019, iron);
    fixed.rod([-0.123, r + 0.134, 0.004], [-0.134, r + 0.198, 0.447], 0.008, raw);
    fixed.pipe(
      [
        [-0.094, r + 0.139, 0.019],
        [-0.104, r + 0.208, 0.075],
        [-0.135, r + 0.214, 0.354],
        [-0.135, r + 0.273, 0.586],
      ],
      0.0045,
      black,
      rubber,
    );
  }
  rod([-0.137, r, 0], [0.137, r, 0], 0.018, chrome, metal, 8);
  if (!front) {
    rod([0.086, r, 0], [0.082, r, 0], 0.097, iron, metal, 22);
    ring(0.087, r, 0, 0.097, 0.008, 0x7c6b53, metal, axle);
    fixed.pipe(
      [
        [0.089, r + 0.097, 0],
        [0.09, r + 0.108, 0.29],
        [0.09, r + 0.111, 0.56],
      ],
      0.008,
      iron,
      metal,
      4,
    );
    fixed.pipe(
      [
        [0.089, r - 0.09, 0],
        [0.09, r - 0.056, 0.29],
        [0.09, r - 0.009, 0.56],
      ],
      0.008,
      iron,
      metal,
      4,
    );
  }
}

function muffler(m, side) {
  const { rod, surface } = m;
  const from = vec(side * 0.192, 0.215, -0.312);
  const end = vec(side * 0.253, 0.453, -0.866);
  const delta = end.clone().sub(from);
  const axis = delta.clone().normalize();
  const right = axis
    .clone()
    .cross(vec(0, 1, 0))
    .normalize();
  const up = right.clone().cross(axis);
  const along = (t) => from.clone().addScaledVector(delta, t);
  function on(t, angle, radius) {
    return along(t)
      .addScaledVector(right, radius * Math.cos(angle))
      .addScaledVector(up, radius * Math.sin(angle));
  }
  // Roll the shell to a recessed outlet. The end cap and steel bands follow
  // the same axis as the silencer, including the outward flare.
  const wall = [
    [0.014, 0.034],
    [0.063, 0.041],
    [0.154, 0.057],
    [0.221, 0.066],
    [0.976, 0.066],
    [1, 0.063],
    [1.01, 0.058],
    [1.01, 0.028],
    [0.986, 0.028],
  ];
  surface(
    28,
    wall.length - 1,
    (u, v) => {
      const [t, radius] = wall[Math.round(v * (wall.length - 1))];
      return on(t, u * TAU, radius).toArray();
    },
    raw,
    metal,
  );
  for (const [a, b, r] of [
    [0.107, 0.129, 0.055],
    [0.208, 0.229, 0.066],
    [0.646, 0.675, 0.067],
    [0.953, 0.971, 0.067],
    [1.006, 1.01, 0.03],
  ]) {
    rod(along(a), along(b), r, raw, metal, 26);
  }
  rod(along(1.008), along(1.012), 0.024, 0x090910, rubber, 24);
  for (let i = 0; i < 6; i++)
    rod(on(1.01, (i * TAU) / 6, 0.05), on(1.016, (i * TAU) / 6, 0.05), 0.0038, iron, metal, 6);
  rod([side * 0.203, 0.327, -0.524], on(0.655, 1.37, 0.05), 0.011, iron);
}

function chassis(m, rolling, fork) {
  const { group, box, rod, ring, pipe, oval } = m;
  const reach = 0.722;
  const buildWheel = (front, z, radius) =>
    wheel(rolling ? rolling(front, z, radius) : m, front, front ? fork : m);
  group([0, 0, -reach], [], () => buildWheel(false, -reach, 0.306));
  fork.group([0, 0, reach], [0, rolling ? 0 : -0.16, 0], () => {
    const { rod, box, pipe } = fork;
    buildWheel(true, reach, 0.306);
    for (const s of [-1, 1]) {
      const x = s * 0.104;
      frontEnd(fork, s);
      rod([x, 0.962, -0.279], [s * 0.214, 0.987, -0.29], 0.015, caseAlloy);
      rod([s * 0.2, 0.99, -0.29], [s * 0.352, 0.992, -0.333], 0.02, black, rubber);
      box(s * 0.19, 1, -0.285, 0.06, 0.057, 0.054, black, metal, [], 0.012);
      pipe(
        [
          [x * 0.66, 0.909, -0.29],
          [s * 0.178, 0.784, -0.297],
          [s * 0.103, 0.551, -0.21],
          [s * 0.098, 0.348, -0.142],
        ],
        0.005,
        black,
        rubber,
      );
    }
    for (const [y, z] of [
      [0.932, -0.282],
      [0.785, -0.215],
    ])
      box(0, y, z, 0.265, 0.036, 0.085, caseAlloy, metal, [-0.4, 0, 0], 0.009);
    mudguard(fork);
  });
  for (const s of [-1, 1]) {
    const x = s * 0.122;
    // Tapered swingarm, pivot bearing and rearsets.
    box(x, 0.384, -0.398, 0.053, 0.093, 0.735, 0x757068, metal, [-0.186, s * 0.04, 0], 0.012);
    rod([x, 0.331, -reach], [x, 0.325, -reach + 0.109], 0.03, caseAlloy);
    rod([0, 0.453, -0.059], [s * 0.164, 0.453, -0.059], 0.058, iron);
    rod([s * 0.147, 0.453, -0.059], [s * 0.185, 0.453, -0.059], 0.026, chrome);
    rod([x, 0.51, 0.025], [s * 0.195, 0.363, -0.245], 0.022, raw);
    rod([x, 0.415, -0.07], [s * 0.195, 0.363, -0.245], 0.024, caseAlloy);
    rod([s * 0.195, 0.363, -0.245], [s * 0.292, 0.362, -0.246], 0.015, black, rubber);
    pipe(
      [
        [s * 0.107, 0.273, 0.218],
        [s * 0.132, 0.229, 0.05],
        [s * 0.165, 0.21, -0.141],
        [s * 0.195, 0.219, -0.337],
      ],
      0.036,
      iron,
    );
    muffler(m, s);
    const bracket = [s * 0.215, 0.504, -0.552];
    rod([s * 0.148, 0.705, -0.52], bracket, 0.016, caseAlloy);
    rod([s * 0.143, 0.708, -0.359], bracket, 0.014, raw);
    rod(bracket, [s * 0.217, 0.354, -0.6], 0.013, iron);
    rod(bracket, [s * 0.276, 0.53, -0.625], 0.017, black, rubber);
    if (!m.draft) {
      for (const p of [bracket, [s * 0.195, 0.363, -0.245], [s * 0.144, 0.488, -0.104]]) {
        const [x, y, z] = p;
        rod(p, [x + 0.021 * s, y, z], 0.014, iron, metal, 8);
        rod([x + 0.02 * s, y, z], [x + 0.025 * s, y, z], 0.009, chrome, metal, 6);
      }
    }
  }
  // Stand and contact pad on the parked tourer.
  if (!rolling) {
    rod([0.113, 0.303, -0.135], [0.313, 0.032, -0.315], 0.012, caseAlloy);
    box(0.311, 0.031, -0.318, 0.048, 0.013, 0.065, iron, metal);
  }
  rod([0, 0.266, -0.208], [0, 0.617, -0.391], 0.039, iron);
  pipe(
    Array.from({ length: 67 }, (_, i) => {
      const t = i / 66;
      return [
        0.055 * Math.cos(t * TAU * 8),
        0.345 + t * 0.218,
        0.055 * Math.sin(t * TAU * 8) - 0.239 - t * 0.114,
      ];
    }),
    0.009,
    0xe2a43e,
    metal,
    98,
  );
  box(0, 0.392, 0.151, 0.317, 0.347, 0.402, 0x2b2930, metal, [], 0.076);
  for (const s of [-1, 1]) {
    group([0, 0, -0.226], [], () => {
      rod([s * 0.128, 0.399, 0.128], [s * 0.175, 0.399, 0.128], 0.11, iron, metal, 22);
      rod([s * 0.172, 0.399, 0.128], [s * 0.182, 0.399, 0.128], 0.081, caseAlloy, metal, 20);
      rod([s * 0.176, 0.399, 0.128], [s * 0.185, 0.399, 0.128], 0.066, raw, metal, 22);
      if (!m.draft) {
        ring(s * 0.176, 0.399, 0.128, 0.079, 0.0028, black, rubber, axle);
        for (let j = 0; j < 8; j++) {
          const y = 0.399 + 0.096 * Math.cos((TAU * j) / 8),
            z = 0.128 + 0.096 * Math.sin((TAU * j) / 8);
          rod([s * 0.164, y, z], [s * 0.181, y, z], 0.0054, chrome, metal, 6);
        }
      }
    });
  }
}

// A sport tourer on its side stand. The fairing, windscreen, belly pan,
// saddle, tank and tail have different profiles and overlap at panel gaps.
export function sportTourer(m, rolling, fork = m) {
  const { shell, oval, ring, rod, pipe, box, panel } = m;
  chassis(m, rolling, fork);
  shell(
    [
      [-1.045, 0.849, 0.008, 0.01],
      [-1.007, 0.845, 0.135, 0.055],
      [-0.867, 0.832, 0.199, 0.084],
      [-0.58, 0.796, 0.215, 0.076],
      [-0.325, 0.758, 0.165, 0.087],
      [-0.08, 0.68, 0.134, 0.061],
      [0.03, 0.651, 0.061, 0.02],
    ],
    red,
  );
  // Tail tidy, recessed lens, running lights and the underside of the seat.
  box(0, 0.776, -0.79, 0.273, 0.082, 0.464, black, rubber, [0.114, 0, 0], 0.034);
  box(0, 0.84, -1.029, 0.281, 0.097, 0.079, 0x60101c, rubber, [0.267, 0, 0], 0.031);
  box(0, 0.843, -1.065, 0.259, 0.074, 0.031, 0xa50d1e, paint.tailLens, [0.267, 0, 0], 0.016);
  for (const s of [-1, 1]) {
    rod([s * 0.052, 0.766, -0.923], [s * 0.17, 0.753, -0.986], 0.019, black, rubber);
    oval(s * 0.193, 0.751, -0.997, 0.057, 0.03, 0.039, black, rubber, [0, 0.23 * s, 0]);
    oval(s * 0.188, 0.752, -1.018, 0.052, 0.024, 0.023, 0xcb5914, paint.reflector, [0, 0.23 * s, 0]);
    for (const dx of [-0.029, 0.029])
      rod(
        [s * 0.188 + dx, 0.752, -1.032],
        [s * 0.188 + dx, 0.752, -1.04 - dx * 0.22 * s],
        0.0038,
        iron,
        metal,
        5,
      );
    pipe(
      [
        [s * 0.125, 0.762, -0.821],
        [s * 0.106, 0.723, -0.932],
        [s * 0.086, 0.625, -1.007],
      ],
      0.011,
      iron,
    );
  }
  box(0, 0.698, -0.967, 0.146, 0.186, 0.027, black, rubber, [0.325, 0, 0], 0.011);
  box(0, 0.66, -1.006, 0.228, 0.141, 0.023, iron, metal, [0.325, 0, 0], 0.009);
  panel(0, 0.66, -1.021, 0.206, 0.118, paint.tourerPlate, [0.325, PI, 0]);
  for (const x of [-0.086, 0.086])
    for (const y of [0.616, 0.704]) {
      const z = -1.021 + Math.sin(0.325) * (y - 0.66);
      rod([x, y, z], [x, y, z - 0.009], 0.0055, iron, metal, 6);
    }
  box(0, 0.585, -1.031, 0.077, 0.023, 0.011, 0xd12128, paint.tailLens);
  box(0, 0.746, -1.018, 0.084, 0.032, 0.058, black, rubber, [], 0.012);
  shell(
    [
      [-0.936, 0.899, 0.064, 0.021],
      [-0.832, 0.897, 0.161, 0.036],
      [-0.592, 0.872, 0.177, 0.051],
      [-0.454, 0.835, 0.172, 0.052],
      [-0.331, 0.803, 0.164, 0.04],
      [-0.122, 0.801, 0.18, 0.029],
      [-0.075, 0.823, 0.117, 0.02],
    ],
    black,
    leather,
    0.61,
  );
  tourerBody(m, fork);
  for (const s of [-1, 1]) {
    if (!rolling) panel(s * 0.259, 0.638, 0.542, 0.181, 0.089, paint.tank, [0.168, (s * PI) / 2, 0]);
    ring(s * 0.156, 0.814, -0.635, 0.025, 0.005, iron, metal, axle);
    pipe(
      [
        [s * 0.159, 0.838, -0.537],
        [s * 0.193, 0.889, -0.628],
        [s * 0.217, 0.921, -0.777],
        [s * 0.191, 0.921, -0.901],
        [s * 0.143, 0.869, -0.933],
      ],
      0.016,
      black,
      rubber,
    );
    for (const [y, z, x] of [
      [0.849, -0.548, 0.171],
      [0.874, -0.927, 0.15],
    ])
      oval(s * x, y, z, 0.028, 0.023, 0.027, iron, metal);
  }
}
