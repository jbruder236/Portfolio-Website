import { PI, TAU, paint, vec } from "./model.js";

const { metal, lacquer, glass, rubber, leather, tread } = paint;
const red = 0xc0171c,
  deep = 0x680e16,
  black = 0x16171b,
  iron = 0x474851;
const caseAlloy = 0x969799,
  raw = 0xc4c1b7,
  chrome = 0xeff2ed,
  gold = 0xb58948;
const axle = [0, PI / 2, 0];

function wheel(m, front, sport, fixed = m) {
  const { group, rod, surface, ring } = m;
  const r = sport ? 0.306 : front ? 0.339 : 0.326;
  const rim = r - (front ? 0.081 : 0.101);
  const width = front ? 0.059 : sport ? 0.088 : 0.071;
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
    ring(x * 0.87, r, 0, rim, 0.012, sport ? raw : chrome, metal, axle, TAU, 42);
    ring(x * 0.84, r, 0, rim - 0.018, 0.014, sport ? iron : caseAlloy, metal, axle);
    if (!sport) ring(x * 0.99, r, 0, rim, 0.005, chrome, metal, axle, TAU, 48);
    ring(x * 0.97, r, 0, rim + 0.027, 0.002, 0x37363c, rubber, axle);
    ring(x * 0.18, r, 0, r - 0.001, 0.0017, 0x040509, rubber, axle, TAU, 44);
  }
  const spokes = sport ? 3 : 5;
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
        sport ? 0x6d6860 : iron,
        metal,
      );
    });
  rod([-0.091, r, 0], [0.091, r, 0], 0.047, caseAlloy, metal, 16);
  // Both wheels remain on the stripped frame, with an exposed disc and
  // the caliper visible above the swingarm on the aisle side.
  for (const x of front ? [-0.062, 0.062] : [-0.082]) {
    const q = front ? 0.144 : 0.131;
    rod([x - 0.003, r, 0], [x + 0.003, r, 0], q, raw, metal, 36);
    rod([x - 0.005, r, 0], [x + 0.005, r, 0], q * 0.74, iron, metal, 28);
    rod([x - 0.007, r, 0], [x + 0.007, r, 0], q * 0.55, black, metal, 18);
    for (let i = 0; i < 18; i++) {
      const a = (TAU * i) / 18;
      const y = r + q * 0.875 * Math.sin(a),
        z = q * 0.875 * Math.cos(a);
      rod([x - 0.004, y, z], [x + 0.004, y, z], 0.004, black, 0, 5);
      if (i % 3 === 1) {
        const v = r + q * 0.617 * Math.sin(a),
          w = q * 0.617 * Math.cos(a);
        rod([x - 0.009, v, w], [x + 0.009, v, w], 0.0075, chrome, metal, 6);
      }
    }
    ring(x, r, 0, 0.733 * q, 0.006, 0x849198, metal, axle);
    if (front)
      fixed.box(
        x,
        r + 0.055,
        -q * 0.86,
        0.054,
        0.119,
        0.056,
        sport ? gold : iron,
        metal,
        [-0.39, 0, 0],
        0.011,
      );
    else {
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

function chassis(m, sport, rolling) {
  const { group, box, rod, ring, pipe, oval, surface } = m;
  const reach = sport ? 0.722 : 0.751;
  const buildWheel = (front, z, radius) => wheel(rolling ? rolling(front, z, radius) : m, front, sport, m);
  group([0, 0, -reach], [], () => buildWheel(false, -reach, sport ? 0.306 : 0.326));
  group([0, 0, reach], [0, rolling ? 0 : sport ? -0.16 : 0.055, 0], () => {
    buildWheel(true, reach, sport ? 0.306 : 0.339);
    const r = sport ? 0.306 : 0.339;
    for (const s of [-1, 1]) {
      const x = s * 0.104;
      rod([x, r - 0.033, 0.004], [x, 0.553, -0.113], 0.036, iron);
      rod([x, 0.51, -0.087], [x, 0.943, -0.287], 0.0225, chrome);
      rod(
        [x, sport ? 0.618 : 0.695, -(sport ? 0.133 : 0.157)],
        [x, 0.977, -0.303],
        0.028,
        sport ? gold : iron,
      );
      rod([x, 0.938, -0.287], [x, 0.982, -0.305], 0.034, chrome);
      box(x * 0.946, 0.405, -0.062, 0.018, 0.085, 0.03, 0xefa338, lacquer, [-0.31, 0, 0], 0.005);
      rod([x, 0.962, -0.279], [s * 0.214, 0.987, -0.29], 0.015, caseAlloy);
      rod([s * 0.2, 0.99, -0.29], [s * 0.352, 0.992, -0.333], 0.02, black, rubber);
      rod([s * 0.194, 1.009, -0.235], [s * 0.352, 0.971, -0.255], 0.0065, raw);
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
    if (sport)
      surface(
        14,
        28,
        (u, v) => {
          const a = -0.728 + v * 2.19;
          const b = (u - 0.5) * 2;
          const t = r + 0.036 - 0.042 * b * b;
          return [b * 0.092, r + t * Math.cos(a), -t * Math.sin(a)];
        },
        red,
        lacquer,
      );
  });
  for (const s of [-1, 1]) {
    const x = s * 0.122;
    // Tapered swingarm, pivot bearing and rearsets.
    box(x, 0.384, -0.398, 0.053, 0.093, 0.735, sport ? 0x757068 : raw, metal, [-0.186, s * 0.04, 0], 0.012);
    rod([x, 0.331, -reach], [x, 0.325, -reach + 0.109], 0.03, caseAlloy);
    rod([0, 0.453, -0.059], [s * 0.164, 0.453, -0.059], 0.058, iron);
    rod([s * 0.147, 0.453, -0.059], [s * 0.185, 0.453, -0.059], 0.026, chrome);
    rod([x, 0.51, 0.025], [s * 0.195, 0.363, -0.245], 0.022, raw);
    rod([x, 0.415, -0.07], [s * 0.195, 0.363, -0.245], 0.024, caseAlloy);
    rod([s * 0.195, 0.363, -0.245], [s * 0.292, 0.362, -0.246], 0.015, black, rubber);
    if (!sport) {
      rod([s * 0.122, 0.458, -0.059], [s * 0.174, 0.343, -0.139], 0.021, iron);
      rod([s * 0.122, 0.459, -0.059], [s * 0.195, 0.46, -0.059], 0.019, iron, metal, 6);
      // The reference has open triangular footrest brackets, bare axle
      // adjusters and no mufflers covering the rear wheel.
      const a = [s * 0.182, 0.437, -0.09],
        b = [s * 0.191, 0.393, -0.277],
        c = [s * 0.187, 0.526, -0.144];
      rod(a, b, 0.016, raw);
      rod(b, c, 0.016, chrome);
      rod(c, a, 0.014, caseAlloy);
      rod(c, [s * 0.192, 0.423, -0.191], 0.01, raw);
      for (const [, y, z] of [a, b, c]) rod([s * 0.183, y, z], [s * 0.206, y, z], 0.011, iron, metal, 6);
      rod([s * 0.148, 0.326, -reach], [s * 0.166, 0.326, -reach], 0.028, chrome, metal, 6);
      rod([s * 0.157, 0.326, -reach], [s * 0.171, 0.326, -reach], 0.015, iron, metal, 6);
      box(s * 0.145, 0.344, -reach + 0.038, 0.019, 0.046, 0.143, caseAlloy, metal, [-0.186, 0, 0], 0.005);
      continue;
    }
    pipe(
      [
        [s * 0.141, 0.185, 0.319],
        [s * 0.18, 0.167, 0.07],
        [s * 0.183, 0.171, -0.141],
        [s * 0.195, 0.219, -0.337],
      ],
      0.036,
      iron,
    );
    muffler(m, s);
    rod([s * 0.128, 0.692, -0.51], [s * 0.216, 0.331, -0.6], 0.014, caseAlloy);
    rod([s * 0.145, 0.688, -0.281], [s * 0.216, 0.331, -0.6], 0.014, raw);
  }
  // Stand and contact pad on the two parked bikes.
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
    sport ? 0xe2a43e : raw,
    metal,
    98,
  );
  box(0, 0.392, 0.151, 0.317, 0.347, 0.402, 0x2b2930, metal, [], 0.076);
  for (const s of [-1, 1]) {
    if (!sport) {
      // Two overlapping cast covers, perimeter bolts and a ribbed sump.
      rod([s * 0.119, 0.41, 0.297], [s * 0.194, 0.41, 0.297], 0.085, 0x343239, metal, 26);
      rod([s * 0.191, 0.41, 0.297], [s * 0.202, 0.41, 0.297], 0.078, 0x23252b, metal, 26);
      oval(s * 0.201, 0.41, 0.297, 0.019, 0.071, 0.071, 0x353438, metal);
      ring(s * 0.202, 0.41, 0.297, 0.077, 0.004, caseAlloy, metal, axle);
      for (let i = 0; i < 7; i++) {
        const a = (TAU * i) / 7,
          y = 0.41 + 0.079 * Math.sin(a),
          z = 0.297 + 0.079 * Math.cos(a);
        rod([s * 0.192, y, z], [s * 0.206, y, z], 0.005, chrome, metal, 6);
      }
      for (let j = 0; j < 7; j++)
        box(s * 0.152, 0.264, 0.035 + j * 0.041, 0.019, 0.072, 0.012, iron, metal, [-0.29, 0, 0], 0.003);
      rod([s * 0.178, 0.41, 0.087], [s * 0.144, 0.29, 0.233], 0.022, black, metal);
      pipe(
        [
          [s * 0.155, 0.364, -0.043],
          [s * 0.162, 0.298, -0.014],
          [s * 0.164, 0.248, 0.112],
          [s * 0.147, 0.255, 0.285],
          [s * 0.132, 0.344, 0.361],
        ],
        0.006,
        0x656255,
      );
    }
    rod([s * 0.155, 0.402, 0.108], [s * 0.209, 0.402, 0.108], 0.122, iron, metal, 24);
    ring(s * 0.207, 0.402, 0.108, 0.098, 0.007, raw, metal, axle);
    oval(s * 0.21, 0.402, 0.108, 0.033, 0.097, 0.097, 0x393639, metal);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8,
        y = 0.402 + 0.11 * Math.cos(a),
        z = 0.108 + 0.11 * Math.sin(a);
      rod([s * 0.205, y, z], [s * 0.215, y, z], 0.006, raw, metal, 6);
    }
  }
}

// Stripped GS on the left with exposed rails, wiring and the air-cooled four.
export function inlineFour(m, rolling) {
  const { box, pipe, rod, panel, surface, ring } = m;
  chassis(m, false, rolling);
  // Close-fitting molded mudguard between the open rails.
  surface(
    14,
    22,
    (u, v) => {
      const a = -1.027 + v * 2.354,
        w = 2 * u - 1;
      const radius = 0.373 - 0.044 * w * w;
      return [w * 0.104, 0.326 + radius * Math.cos(a), -0.751 - radius * Math.sin(a)];
    },
    0x24242b,
    rubber,
  );
  for (const s of [-1, 1]) {
    const x = s * 0.156;
    pipe(
      [
        [x * 0.62, 0.922, -0.977],
        [x, 0.878, -0.706],
        [x, 0.772, -0.378],
        [x, 0.747, 0.023],
        [x * 0.38, 0.903, 0.461],
      ],
      0.025,
      raw,
    );
    pipe(
      [
        [x, 0.851, -0.692],
        [x, 0.602, -0.363],
        [x, 0.446, -0.133],
        [x, 0.354, 0.025],
      ],
      0.021,
      caseAlloy,
    );
    pipe(
      [
        [x, 0.474, -0.069],
        [x, 0.204, 0.002],
        [x, 0.17, 0.294],
        [x, 0.302, 0.412],
        [x * 0.44, 0.867, 0.468],
      ],
      0.021,
      raw,
      metal,
      29,
    );
    pipe(
      [
        [x, 0.71, -0.11],
        [x, 0.605, 0.365],
        [x * 0.46, 0.869, 0.45],
      ],
      0.021,
      raw,
    );
    rod([x, 0.735, -0.486], [x, 0.764, -0.146], 0.017, chrome);
    box(x, 0.843, -0.698, 0.031, 0.055, 0.421, caseAlloy, metal, [0.224, 0, 0], 0.008);
    // Hollow frame lugs, cable ties, and plugs along the exposed subframe.
    for (let i = 0; i < 5; i++) {
      const z = -0.85 + i * 0.071,
        y = 0.843 - 0.216 * (z + 0.696);
      rod([x, y, z], [x * 1.13, y, z], 0.013, chrome, metal, 10);
      rod([x * 1.128, y, z], [x * 1.14, y, z], 0.008, black, rubber, 9);
    }
    box(s * 0.151, 0.606, -0.145, 0.038, 0.346, 0.035, raw, metal, [0.08, 0, 0], 0.006);
    for (const y of [0.502, 0.614, 0.733]) rod([x, y, -0.142], [s * 0.181, y, -0.142], 0.011, iron, metal, 6);
    rod([x, 0.755, -0.368], [x, 0.781, -0.317], 0.028, black, rubber, 12);
    pipe(
      [
        [x, 0.874, -0.694],
        [x, 0.769, -0.356],
        [x, 0.737, -0.145],
        [x * 0.51, 0.825, 0.332],
      ],
      0.005,
      0x282631,
      rubber,
    );
    for (let i = 0; i < 5; i++) {
      const a = 0.085 + i * 0.023;
      rod([s * 0.176, 0.504, -a], [s * 0.206, 0.504, -a], 0.005, raw, metal, 6);
    }
    box(x, 0.742, -0.201, 0.023, 0.104, 0.157, raw, metal, [0.19, 0, 0], 0.008);
    for (const z of [-0.16, -0.237]) rod([x * 0.83, 0.73, z], [x * 1.11, 0.73, z], 0.022, iron, metal, 8);
    rod([x * 0.57, 0.764, -0.966], [s * 0.258, 0.713, -0.996], 0.012, iron);
    box(s * 0.251, 0.714, -0.997, 0.116, 0.063, 0.082, black, metal, [], 0.019);
    box(s * 0.251, 0.714, -1.028, 0.108, 0.049, 0.028, 0xff741b, paint.tailLens, [], 0.012);
    for (const dx of [-0.04, 0.04])
      rod([s * 0.251 + dx, 0.714, -1.042], [s * 0.251 + dx, 0.714, -1.047], 0.0039, iron, metal, 5);
    rod([x, 0.766, -0.193], [x * 0.68, 0.791, -0.024], 0.009, iron);
    box(s * 0.135, 0.774, -0.069, 0.039, 0.054, 0.052, iron, metal, [], 0.005);
    pipe(
      [
        [x, 0.802, 0.185],
        [x * 0.9, 0.876, 0.396],
        [x * 0.85, 0.982, 0.484],
        [s * 0.205, 0.991, 0.471],
      ],
      0.006,
      black,
      rubber,
    );
    pipe(
      [
        [s * 0.198, 0.994, 0.467],
        [x, 0.88, 0.542],
        [x * 0.91, 0.711, 0.527],
        [x * 0.62, 0.511, 0.67],
        [s * 0.089, 0.422, 0.61],
      ],
      0.005,
      0x292736,
      rubber,
    );
    for (const z of [0.197, 0.326]) {
      rod([s * 0.177, 0.712, z], [s * 0.222, 0.712, z], 0.033, 0x25242a);
      rod([s * 0.218, 0.712, z], [s * 0.225, 0.712, z], 0.026, caseAlloy);
      rod([s * 0.223, 0.712, z], [s * 0.23, 0.712, z], 0.018, iron, metal, 8);
      rod([s * 0.173, 0.689, z], [s * 0.173, 0.746, z], 0.009, raw, metal, 6);
    }
    box(s * 0.179, 0.696, 0.097, 0.034, 0.043, 0.069, 0xa1956e, metal, [0.13, 0, 0], 0.008);
  }
  for (const [y, z] of [
    [0.906, -0.899],
    [0.851, -0.644],
    [0.764, -0.312],
    [0.756, -0.069],
    [0.804, 0.186],
  ]) {
    box(0, y, z, 0.311, 0.017, 0.059, raw, metal, [], 0.006);
    for (const x of [-0.09, 0.09]) rod([x, y, z], [x, y + 0.02, z], 0.012, iron, metal, 6);
  }
  // Barrel fins, individual carburetors, plug leads and pleated air filters.
  for (let i = 0; i < 10; i++) {
    box(0, 0.496 + i * 0.019, 0.247 + i * 0.004, 0.412, 0.013, 0.224, 0x444346, metal, [], 0.005);
    box(0, 0.509 + i * 0.019, 0.247 + i * 0.004, 0.398, 0.009, 0.207, black);
  }
  box(0, 0.704, 0.266, 0.434, 0.055, 0.244, iron, metal, [], 0.021);
  for (const x of [-0.148, -0.052, 0.052, 0.148]) {
    rod([x, 0.612, 0.07], [x, 0.621, 0.192], 0.041, raw);
    rod([x, 0.566, 0.113], [x, 0.691, 0.121], 0.036, iron);
    rod([x, 0.69, 0.12], [x, 0.708, 0.121], 0.038, raw);
    pipe(
      [
        [x, 0.714, 0.284],
        [x * 0.82, 0.819, 0.269],
        [x * 0.433, 0.77, 0.105],
        [x * 0.41, 0.684, -0.106],
      ],
      0.007,
      black,
      rubber,
    );
    // Empty header sockets and the fine ridges on each filter.
    rod([x, 0.632, 0.368], [x, 0.632, 0.406], 0.032, iron, metal, 14);
    rod([x, 0.632, 0.399], [x, 0.632, 0.41], 0.024, black, rubber, 12);
    surface(
      48,
      3,
      (u, v) => {
        const r = (0.042 - 0.006 * v) * (1 + 0.11 * Math.cos(u * TAU * 24));
        return [x + r * Math.sin(TAU * u), 0.613 + v * 0.026 + r * Math.cos(TAU * u), 0.102 - v * 0.133];
      },
      0x82664b,
      metal,
    );
    rod([x, 0.614, 0.099], [x, 0.617, 0.077], 0.044, raw, metal, 18);
    rod([x, 0.638, -0.031], [x, 0.64, -0.037], 0.04, chrome, metal, 18);
    ring(x, 0.639, -0.036, 0.033, 0.004, iron);
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8;
      rod(
        [x + 0.039 * Math.sin(a), 0.638 + 0.039 * Math.cos(a), -0.023],
        [x + 0.044 * Math.sin(a), 0.619 + 0.044 * Math.cos(a), 0.071],
        0.0025,
        iron,
        metal,
        5,
      );
    }
  }
  box(0, 0.614, -0.15, 0.216, 0.192, 0.153, black, 0, [], 0.006);
  for (let j = 0; j < 10; j++)
    pipe(
      [
        [0.018 * j - 0.091, 0.635, -0.72 + 0.004 * j],
        [0.039 + 0.004 * j, 0.77, -0.506],
        [0.101 + j * 0.003, 0.756, -0.22],
        [0.104 + 0.019 * Math.sin(j), 0.786, 0.139],
        [0.02, 0.867, 0.442],
        [0.09, 0.947, 0.481],
      ],
      0.0048,
      [0x302834, 0x956246, 0x171827, 0x242834, 0x5c3340][j % 5],
      rubber,
      11,
    );
  // Open seat pan, loom, fuse holder and exposed cross-brace fasteners.
  box(0, 0.83, -0.636, 0.186, 0.028, 0.249, iron, metal, [0.277, 0, 0], 0.012);
  box(0.051, 0.857, -0.602, 0.057, 0.049, 0.143, black, rubber, [0.277, 0, 0], 0.005);
  for (let j = 0; j < 5; j++)
    box(
      0.052,
      0.868 + 0.005 * j,
      -0.562 - 0.019 * j,
      0.032,
      0.023,
      0.012,
      [0xe25631, 0x246392, 0xcaa24b][j % 3],
      lacquer,
    );
  for (const s of [-1, 1]) {
    const x = s * 0.125;
    pipe(
      [
        [x * 0.65, 0.919, -0.943],
        [x, 0.889, -0.774],
        [x, 0.836, -0.604],
        [x, 0.809, -0.426],
        [x, 0.776, -0.248],
      ],
      0.006,
      black,
      rubber,
      13,
    );
    for (let j = 0; j < 4; j++) {
      const z = -0.81 + 0.14 * j;
      rod([x, 0.912 - 0.043 * j, z], [x, 0.923 - 0.043 * j, z], 0.013, iron, metal, 6);
    }
  }
  for (let i = 0; i < 4; i++) {
    const dx = i * 0.011;
    pipe(
      [
        [0.019 + dx, 0.883, -0.866],
        [-0.013 + dx, 0.904, -0.736],
        [-0.097, 0.857, -0.614],
        [-0.036 + dx, 0.813, -0.423],
        [0.004 + dx, 0.789, -0.246],
      ],
      0.004,
      [0x322523, 0xa54a32, 0x302f2c, 0x285452][i],
      rubber,
      14,
    );
  }
  box(0, 0.861, -0.978, 0.313, 0.159, 0.17, black, metal, [0.17, 0, 0], 0.038);
  box(0, 0.865, -1.073, 0.284, 0.111, 0.048, 0xcb1620, paint.tailLens, [0.17, 0, 0], 0.024);
  for (let i = -6; i <= 6; i++)
    box(i * 0.019, 0.863, -1.096, 0.006, 0.08, 0.006, 0xbb1821, paint.tailLens, [0.17, 0, 0]);
  box(0, 0.658, -0.98, 0.225, 0.313, 0.027, black, rubber, [-0.26, 0, 0], 0.009);
  panel(0, 0.67, -1.001, 0.191, 0.094, paint.plate, [-0.26, PI, 0]);
  // Flat black passenger grab rail sweeps up over the taillamp.
  box(0, 0.992, -1.021, 0.237, 0.037, 0.059, 0x272832, metal, [0.12, 0, 0], 0.015);
  for (const s of [-1, 1]) {
    pipe(
      [
        [s * 0.083, 0.993, -1.021],
        [s * 0.131, 0.984, -1.013],
        [s * 0.162, 0.934, -0.958],
        [s * 0.174, 0.867, -0.87],
        [s * 0.168, 0.854, -0.768],
      ],
      0.019,
      0x292930,
      metal,
    );
    box(s * 0.159, 0.942, -0.965, 0.033, 0.109, 0.049, 0x25252d, metal, [-0.81, 0, 0], 0.012);
    for (const z of [-1.006, -1.048])
      rod([s * 0.119, 0.978, z], [s * 0.119, 1.005, z], 0.006, iron, metal, 6);
  }
  for (const x of [-0.07, 0.07]) {
    rod([x, 0.911, 0.47], [x, 1.004, 0.52], 0.059, black);
    rod([x, 1.004, 0.52], [x, 1.012, 0.527], 0.055, raw);
    rod([x, 1.012, 0.527], [x, 1.013, 0.528], 0.045, black);
  }
}

// A sport tourer on its side stand. The fairing, windscreen, belly pan,
// saddle, tank and tail have different profiles and overlap at panel gaps.
export function sportTourer(m, rolling) {
  const { shell, oval, ring, rod, pipe, box, surface, panel } = m;
  chassis(m, true, rolling);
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
    oval(s * 0.188, 0.752, -1.018, 0.052, 0.024, 0.023, 0xcb5914, paint.tailLens, [0, 0.23 * s, 0]);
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
  shell(
    [
      [-0.164, 0.831, 0.034, 0.041],
      [-0.071, 0.887, 0.166, 0.087, 0.103],
      [0.077, 0.932, 0.205, 0.106, 0.172],
      [0.198, 0.949, 0.229, 0.102, 0.166],
      [0.351, 0.938, 0.17, 0.069, 0.121],
      [0.368, 0.895, 0.07, 0.038],
    ],
    red,
  );
  rod([0.005, 1.039, 0.18], [0.005, 1.054, 0.18], 0.06, raw, metal, 22);
  // Lower cowl sweeps around the black radiator.
  shell(
    [
      [-0.319, 0.222, 0.035, 0.026],
      [-0.17, 0.259, 0.143, 0.093, 0.08],
      [0.039, 0.335, 0.21, 0.196, 0.166],
      [0.21, 0.395, 0.24, 0.296, 0.229],
      [0.366, 0.419, 0.195, 0.309, 0.201],
      [0.432, 0.49, 0.03, 0.197, 0.14],
    ],
    deep,
  );
  box(0, 0.579, 0.404, 0.393, 0.285, 0.078, black, metal, [0.276, 0, 0], 0.026);
  for (let i = 0; i < 14; i++)
    box(0, 0.468 + i * 0.016, 0.416 + i * 0.0046, 0.352, 0.004, 0.012, iron, metal, [0.276, 0, 0]);
  for (const s of [-1, 1]) {
    const p = (y, z, t) => [s * (0.205 + t), y, z];
    const side = [
      [p(0.236, -0.166, -0.042), p(0.414, 0.047, 0.016), p(0.585, 0.224, 0.032), p(0.74, 0.343, 0.062)],
      [p(0.174, 0.007, -0.052), p(0.303, 0.12, 0.035), p(0.52, 0.283, 0.048), p(0.722, 0.483, 0.047)],
      [p(0.192, 0.329, -0.055), p(0.32, 0.411, 0.005), p(0.496, 0.444, 0.034), p(0.7, 0.57, 0.034)],
    ];
    const interpolate = (a, b, c, t) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
    surface(
      9,
      12,
      (u, v) =>
        [0, 1, 2].map((i) => {
          const values = side.map((points) => {
            const a = points.map((a) => a[i]);
            return (
              a[0] * (1 - v) ** 3 + 3 * a[1] * (1 - v) ** 2 * v + 3 * a[2] * (1 - v) * v * v + a[3] * v ** 3
            );
          });
          return interpolate(...values, u) + (!i ? s * 0.023 * Math.sin(PI * u) * Math.sin(PI * v) : 0);
        }),
      red,
      lacquer,
    );
    oval(s * 0.261, 0.54, 0.322, 0.009, 0.059, 0.141, black, metal, [-0.54, 0, 0]);
    oval(s * 0.252, 0.746, 0.232, 0.024, 0.069, 0.196, deep, lacquer, [-0.46, 0, 0]);
    pipe(
      [
        [s * 0.184, 0.695, -0.21],
        [s * 0.173, 0.651, 0.087],
        [s * 0.248, 0.719, 0.392],
      ],
      0.019,
      0xac8560,
      metal,
    );
    for (const y of [0.593, 0.709]) rod([s * 0.188, y, 0.028], [s * 0.202, 0.616, 0.189], 0.013, raw);
    panel(s * 0.264, 0.805, 0.44, 0.177, 0.051, paint.tank, [0, (s * PI) / 2, 0]);
    ring(s * 0.156, 0.814, -0.635, 0.025, 0.005, iron, metal, axle);
    pipe(
      [
        [s * 0.159, 0.838, -0.537],
        [s * 0.191, 0.912, -0.628],
        [s * 0.217, 0.934, -0.777],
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
    // Mirror stalks and painted pods.
    pipe(
      [
        [s * 0.172, 0.915, 0.634],
        [s * 0.283, 1.021, 0.622],
        [s * 0.363, 1.059, 0.606],
      ],
      0.018,
      black,
    );
    oval(s * 0.401, 1.072, 0.605, 0.103, 0.044, 0.055, red, lacquer, [0.041, 0.16 * s, -0.135 * s]);
    oval(s * 0.398, 1.073, 0.569, 0.091, 0.035, 0.019, 0x455773, glass, [0, 0.17 * s, -0.134 * s]);
  }
  shell(
    [
      [0.208, 0.866, 0.096, 0.047],
      [0.34, 0.839, 0.234, 0.105, 0.086],
      [0.495, 0.829, 0.276, 0.123, 0.162],
      [0.647, 0.807, 0.26, 0.158, 0.183],
      [0.726, 0.815, 0.236, 0.156, 0.178],
      [0.792, 0.829, 0.194, 0.105, 0.169],
      [0.838, 0.828, 0.172, 0.081, 0.116],
      [0.866, 0.825, 0.094, 0.039, 0.075],
      [0.873, 0.822, 0.014, 0.012, 0.025],
    ],
    red,
    lacquer,
    0.72,
    28,
  );
  // Tinted bubble windscreen with a bright narrow rolled edge.
  const screen = (u, v) => {
    const a = (u - 0.5) * 2,
      w = 0.174 * (1 - 0.12 * v);
    return [a * w, 0.9 + v * 0.263 + (0.036 - v * 0.076) * (1 - a * a), 0.789 - v * 0.343 - 0.123 * a * a];
  };
  surface(20, 8, screen, 0x192637, glass);
  pipe(
    Array.from({ length: 11 }, (_, i) => screen(i / 10, 1)),
    0.005,
    iron,
  );
  for (const u of [0, 1]) {
    const side = [screen(u, 0.97), screen(u, 0.79), screen(u, 0.46), screen(u, 0.1), screen(u, 0)];
    pipe(side, 0.013, red, lacquer);
    for (const v of [0.27, 0.56, 0.8]) oval(...screen(u, v), 0.007, 0.007, 0.007, chrome, metal);
  }
  // One wraparound fluted lens, with a gently peaked brow and a recessed
  // rubber seal. Smooth corners follow the width of the cowl.
  function headlamp(u, radius, depth) {
    const bend = (v) => Math.sign(v) * Math.abs(v) ** 0.68;
    const a = bend(Math.cos(TAU * u)) * radius,
      b = bend(Math.sin(TAU * u)) * radius;
    return [
      0.141 * a * (1 + 0.079 * b),
      0.816 + 0.063 * b - 0.007 * a * a,
      0.902 - 0.031 * a * a - 0.009 * b * b - 0.009 * b + depth,
    ];
  }
  surface(40, 6, (u, v) => headlamp(u, 0.001 + v, 0), 0xd4ccc0, paint.reflector);
  surface(40, 2, (u, v) => headlamp(u, 0.973 + 0.058 * v, -0.002 * v), caseAlloy, metal);
  surface(40, 5, (u, v) => headlamp(u, 1.02 + 0.19 * v, -0.001 - 0.064 * v * v), 0x22181b, rubber);
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.018,
      a = x / 0.141;
    pipe(
      [
        [x, 0.771, 0.895 - 0.031 * a * a],
        [x, 0.815, 0.902 - 0.031 * a * a],
        [x, 0.861, 0.886 - 0.031 * a * a],
      ],
      0.001,
      0x7e756d,
      metal,
      5,
    );
  }
  oval(0, 0.714, 0.855, 0.089, 0.021, 0.018, black, rubber);
  for (const s of [-1, 1])
    oval(s * 0.244, 0.78, 0.704, 0.018, 0.028, 0.055, 0xff7514, paint.tailLens, [0, -0.23 * s, 0.11]);
}

export function bikes(m, wallOffset = 0) {
  m.group([-1.035 - wallOffset, 0.0002, 0.823], [0, 2.84, -0.105], () => inlineFour(m));
  m.group([-0.165, 0.0004, -1.82], [0, -0.295, -0.137], () => sportTourer(m));
}
