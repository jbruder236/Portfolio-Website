import { createModel, paint, PI, TAU, randomSequence } from "./model.js";
import { bikes } from "./bikes.js";
import { neighborhood } from "./street.js";

const { metal, timber, rubber, glass, lacquer, cloth, leather } = paint;
const stud = 0xa46742,
  beam = 0x895036,
  steel = 0x95979e,
  iron = 0x404149,
  black = 0x15161b,
  white = 0xd7d2c6,
  red = 0xb6281e,
  orange = 0xef5016,
  blue = 0x1763ad;
const left = [0, PI / 2, 0],
  right = [0, -PI / 2, 0];

// Move each wall and its contents out together. The door opening, tracks,
// tools and bikes keep their own dimensions.
export const wallOffset = 0.16;
const joistZ = (i) => 0.137 + (i - 6) * 0.516;
const joistBottom = 2.48 - 0.185 / 2;
export const heaterCenter = [1.281 + wallOffset, 2.24, joistZ(7)];

// Distances along the electrical run are independent of camera direction.
// Drop by the bench, across a joist, return along the side wall, window drop.
export const route = [
  [0, 1.935 + wallOffset, 0.906, 0.178],
  [0.15, 1.935 + wallOffset, 2.305, 0.178],
  [0.64, -1.94 - wallOffset, 2.305, 0.178],
  [0.84, -1.94 - wallOffset, 2.305, 1.536],
  [1, -1.94 - wallOffset, 0.948, 1.536],
];
const light = 0xffc174;

function reveal(m, x, y, z, h, w) {
  const { box, rod } = m;
  // The sash and returns bridge the thickness of the studs. Nothing spans
  // the glass area. The view through it is part of the exterior mesh.
  for (const s of [-1, 1]) {
    box(x + 0.103, y, z + s * (w / 2 + 0.027), 0.278, h + 0.136, 0.059, stud, timber);
    box(x + 0.101, y + s * (h / 2 + 0.028), z, 0.286, 0.061, w + 0.034, beam, timber);
    box(x + 0.026, y, z + (s * w) / 2, 0.085, h + 0.122, 0.048, 0xbeb9ac, timber);
    box(x + 0.025, y + (s * h) / 2, z, 0.086, 0.053, w + 0.088, 0xbeb9ae, timber);
    box(x + 0.042, y, z + s * (w / 2 - 0.026), 0.018, h - 0.026, 0.012, iron, metal);
    box(x + 0.043, y + s * (h / 2 - 0.028), z, 0.017, 0.012, w - 0.044, iron, metal);
    box(x - 0.003, y, z + s * (w / 2 + 0.061), 0.047, h + 0.168, 0.081, stud, timber);
  }
  box(x + 0.021, y, z, 0.096, 0.043, w + 0.026, 0xb1afa6, timber);
  box(x - 0.009, y - 0.019, z, 0.022, 0.014, w + 0.006, iron, metal);
  box(x - 0.015, y + 0.029, z, 0.037, 0.021, 0.084, iron, metal, [], 0.006);
  rod([x - 0.016, y + 0.041, z - 0.017], [x - 0.016, y + 0.047, z - 0.017], 0.016, rawSilver, metal, 12);
  box(x - 0.016, y + 0.051, z + 0.007, 0.019, 0.01, 0.052, rawSilver, metal);
  box(x - 0.021, y - h / 2 - 0.043, z, 0.243, 0.053, w + 0.221, stud, timber, [], 0.008);
  box(x + 0.018, y - h / 2 - 0.105, z, 0.076, 0.084, w + 0.116, beam, timber);
}

function framing(m) {
  const { box, rod, pipe, oval } = m;
  const rng = randomSequence(872);
  box(0, -0.061, 0.54, 4.29 + 2 * wallOffset, 0.122, 7.84, 0x999796, paint.slab);
  box(0, 2.611, 0.48, 4.3 + 2 * wallOffset, 0.079, 7.84, 0x875c49, paint.ply);
  for (const side of [-1, 1]) {
    m.group([side * wallOffset, 0, 0], [], () => {
      if (side < 0) box(side * 2.085, 1.28, 0.5, 0.062, 2.57, 7.88, 0x985236, paint.ply);
      else {
        const sheet = (from, to, bottom = 0, top = 2.565) =>
          box(
            2.085,
            (bottom + top) * 0.5,
            (from + to) * 0.5,
            0.062,
            top - bottom,
            to - from,
            0x985236,
            paint.ply,
          );
        sheet(-3.44, -2.205);
        sheet(-2.205, -1.459, 0, 0.908);
        sheet(-2.205, -1.459, 2.08);
        sheet(-1.459, 1.75);
        sheet(1.75, 2.5, 0, 0.915);
        sheet(1.75, 2.5, 1.93);
        sheet(2.5, 4.44);
      }
      box(side * 2.014, 0.047, 0.5, 0.115, 0.092, 7.88, beam, timber);
      box(side * 2.015, 2.388, 0.5, 0.117, 0.16, 7.88, stud, timber);
      for (let i = 0; i < 16; i++) {
        const z = -3.25 + i * 0.478;
        if (
          (side === 1 && ((z > -2.24 && z < -1.403) || (z > 1.694 && z < 2.561))) ||
          (side === -1 && z > 0.507 && z < 1.483)
        )
          continue;
        box(side * 2.01, 1.2, z, 0.101, 2.25, 0.045, i % 4 === 2 ? beam : stud, timber);
        for (const y of [0.26, 1.22, 2.219])
          rod([side * 1.951, y, z], [side * 1.967, y, z], 0.0051, iron, metal, 5);
        const spansGlass =
          side === 1 && ((z < -1.459 && z + 0.478 > -2.205) || (z < 2.5 && z + 0.478 > 1.75));
        if (rng() < 0.65 && !spansGlass)
          box(side * 2.023, 0.543 + rng() * 0.73, z + 0.239, 0.062, 0.043, 0.44, beam, timber);
      }
    });
    const x = side * (1.739 + wallOffset / 2);
    box(x, 1.266, -3.358, 0.722 + wallOffset, 2.593, 0.063, 0x966045, paint.ply);
    box(side * 1.439, 1.114, -3.268, 0.129, 2.23, 0.158, stud, timber);
    box(side * 1.511, 1.135, -3.29, 0.045, 2.27, 0.129, beam, timber);
    box(side * (1.995 + wallOffset), 1.116, -3.266, 0.095, 2.23, 0.147, beam, timber);
    box(x, 0.059, -3.265, 0.512 + wallOffset, 0.118, 0.116, stud, timber);
    box(side * 1.372, 1.039, -3.359, 0.038, 2.181, 0.172, 0xe7d7be, timber);
    box(side * 1.434, 1.064, -3.424, 0.127, 2.169, 0.055, 0xd2cebc, timber);
    box(side * 2.862, 1.227, -3.407, 2.742, 2.487, 0.047, 0x825141, paint.brick);
    // Rails turn up the jambs, beneath the open sectional door.
    pipe(
      [
        [side * 1.408, 0.035, -3.168],
        [side * 1.408, 1.46, -3.168],
        [side * 1.408, 1.935 + wallOffset, -3.155],
        [side * 1.408, 2.088, -2.952],
        [side * 1.408, 2.119, -2.52],
        [side * 1.408, 2.119, -0.682],
      ],
      0.021,
      steel,
    );
    box(side * 1.422, 2.125, -1.727, 0.048, 0.052, 2.381, iron, metal);
    for (const z of [-2.291, -0.732]) {
      box(side * 1.425, 2.255, z, 0.041, 0.336, 0.045, steel, metal);
      rod([side * 1.418, 2.141, z], [side * 1.723, 2.409, z], 0.012, steel);
      for (let i = 0; i < 5; i++) box(side * 1.422, 2.152 + 0.052 * i, z + 0.023, 0.018, 0.018, 0.003, black);
    }
  }
  box(0, 2.165, -3.441, 2.998, 0.132, 0.043, 0xd5cabc, timber);
  box(0, 2.381, -3.406, 3.121, 0.318, 0.051, 0x825141, paint.brick);
  box(0, 2.365, -3.337, 2.888, 0.456, 0.166, beam, timber);
  box(0, 2.117, -3.298, 2.885, 0.093, 0.16, 0xb39578, timber);
  for (let i = 0; i < 15; i++) {
    const z = joistZ(i);
    box(0, 2.48, z, 4.137 + 2 * wallOffset, 0.185, 0.044, i % 4 ? stud : beam, timber);
    for (const s of [-1, 1]) {
      box(s * (1.944 + wallOffset), 2.448, z + 0.012, 0.045, 0.157, 0.057, iron, metal);
      for (let k = 0; k < 2; k++)
        rod(
          [s * (1.938 + wallOffset), 2.422 + 0.055 * k, z + 0.038],
          [s * (1.938 + wallOffset), 2.422 + 0.055 * k, z + 0.046],
          0.008,
          steel,
          metal,
          6,
        );
    }
  }
  // One full-depth double joist carries the LED tape, behind the board.
  box(0, 2.434, 0.112, 4.003 + 2 * wallOffset, 0.296, 0.113, 0xb67950, timber);
  box(0, 2.309, 0.169, 3.872 + 2 * wallOffset, 0.023, 0.012, black, metal);
  box(-1.96 - wallOffset, 2.307, 0.857, 0.029, 0.022, 1.388, iron, metal);
  for (const [x, z] of [
    [1.957 + wallOffset, 0.168],
    [-1.96 - wallOffset, 1.536],
  ])
    box(x, 1.635, z, 0.031, 1.411, 0.028, iron, metal);
  for (let i = 0; i < 5; i++) {
    const z = -3.001 + i * 0.431;
    box(0, 2.167, z, 2.739, 0.05, 0.424, 0x8b8b87, metal);
    for (const dz of [-0.189, 0.179]) box(0, 2.133, z + dz, 2.692, 0.033, 0.032, 0x727378, metal);
    for (const x of [-1.283, -0.54, 0.54, 1.283]) {
      box(x, 2.13, z - 0.21, 0.042, 0.026, 0.125, steel, metal);
      rod([x - 0.035, 2.107, z - 0.21], [x + 0.035, 2.107, z - 0.21], 0.009, rawSilver);
    }
  }
  box(0.075, 2.248, -1.436, 0.059, 0.052, 3.446, iron, metal);
  box(0.075, 2.19, -0.326, 0.304, 0.213, 0.421, 0x7b7068, metal, [], 0.038);
  box(0.075, 2.157, -0.123, 0.287, 0.115, 0.065, 0xe0a96d, paint.light, [], 0.028);
  pipe(
    [
      [0.126, 2.174, -0.517],
      [0.141, 1.931, -0.521],
      [0.136, 1.649, -0.51],
    ],
    0.003,
    0xb03119,
  );
  oval(0.136, 1.648, -0.51, 0.023, 0.018, 0.021, red, rubber);
  // Planked sill and pulled blinds on the bike side, shorter bench window.
  function windowUnit(side, z, w) {
    const x = side * (1.981 + wallOffset);
    if (side === 1) reveal(m, x - 0.07, 1.494, z, 1.172, w);
    else {
      box(x, 1.494, z, 0.047, 1.273, w + 0.102, beam, timber);
      box(x - side * 0.027, 1.494, z, 0.025, 1.155, w, 0x425570, glass);
      for (const j of [-1, 1]) {
        box(x - side * 0.039, 1.494, z + j * w * 0.5, 0.066, 1.192, 0.055, white, metal);
        box(x - side * 0.051, 1.494 + j * 0.586, z, 0.039, 0.047, w + 0.05, white, metal);
        box(x, 1.492, z + j * (w * 0.5 + 0.087), 0.148, 1.357, 0.065, stud, timber);
      }
      box(x - side * 0.055, 1.484, z, 0.072, 0.051, w, white, metal);
      box(x - side * 0.072, 0.875, z, 0.18, 0.064, w + 0.223, stud, timber);
    }
    box(x - side * 0.078, 2.102, z, 0.084, 0.079, w + 0.119, 0xc4b3a0, metal);
    for (let i = 0; i < (side < 0 ? 26 : 9); i++)
      box(
        x - side * 0.084,
        2.045 - 0.042 * i,
        z,
        0.039,
        0.028,
        w - 0.028,
        side < 0 ? 0x7c8790 : 0xb8b7b3,
        metal,
        [0, 0, 0.532 * side],
      );
    for (const a of [-1, 1])
      rod(
        [x - side * 0.101, 2.097, z + w * a * 0.327],
        [x - side * 0.101, side === 1 ? 1.669 : 0.956, z + w * a * 0.327],
        0.0039,
        0xded3ba,
        0,
        4,
      );
  }
  windowUnit(-1, 0.941, 0.845);
  windowUnit(1, -1.832, 0.745);
  m.group([-wallOffset, 0, 0], [], () => {
    // Folded pennants above the side window.
    pipe(
      [
        [-1.849, 2.335, 2.18],
        [-1.83, 2.18, 1.612],
        [-1.84, 2.237, 0.922],
      ],
      0.003,
      0xcac5ac,
    );
    for (let i = 0; i < 6; i++) {
      const z = 1.08 + i * 0.183;
      box(
        -1.851,
        2.113 + 0.219 * (z - 1.549) ** 2,
        z,
        0.005,
        0.157,
        0.151,
        [0x586b75, 0x9c624c, 0xc5ba8d, 0x2b7581][i % 4],
        cloth,
        [0.089 * Math.cos(i * 3), 0, -0.12],
      );
    }
  });
}

const rawSilver = 0xbebfbd;
// From the drive, the far wall falls into shadow behind the hanging board.
// Leave a clear path past the chair to the interior door.
function rearWall(m) {
  const { box, group, pipe, rod, oval, ring, panel } = m;
  group([0, 0, 4.391], [0, PI, 0], () => {
    box(0, 1.304, 0, 4.25 + 2 * wallOffset, 2.612, 0.048, beam, paint.ply);
    box(0, 2.402, 0.064, 4.161 + 2 * wallOffset, 0.189, 0.093, stud, timber);
    for (let i = 0; i < 10; i++)
      box((i / 9 - 0.5) * (3.978 + 2 * wallOffset), 1.188, 0.066, 0.044, 2.371, 0.112, stud, timber);
    box(-0.734, 1.096, 0.101, 1.191, 2.192, 0.107, 0x4a3630, timber);
    box(-0.734, 1.055, 0.171, 0.974, 2.111, 0.063, 0x4e4541, paint.ply);
    for (const s of [-1, 1]) {
      box(-0.734 + s * 0.506, 1.057, 0.183, 0.072, 2.115, 0.076, beam, timber);
      for (const y of [0.493, 1.511])
        box(-0.734 + s * 0.204, y, 0.201, 0.317, 0.836, 0.046, 0x453e3b, paint.ply, [], 0.019);
    }
    box(-0.354, 0.989, 0.22, 0.066, 0.156, 0.027, 0x807466, metal);
    rod([-0.354, 1.013, 0.229], [-0.354, 1.013, 0.324], 0.017, steel);
    oval(-0.354, 1.013, 0.307, 0.035, 0.035, 0.035, steel, metal);
    // Narrow shelves and stacked bins beside the door.
    for (const x of [-1.916, -1.432]) box(x, 0.863, 0.218, 0.039, 1.726, 0.431, 0x48352c, timber);
    for (let i = 0; i < 4; i++) {
      const y = 0.231 + 0.408 * i;
      box(-1.682, y, 0.254, 0.555, 0.033, 0.452, stud, timber);
      box(-1.665, y + 0.158, 0.256, 0.379, 0.281, 0.298, i === 2 ? 0x564841 : 0x34363e, 0, [], 0.018);
      box(-1.665, y + 0.289, 0.256, 0.398, 0.036, 0.329, iron);
      box(-1.634, y + 0.159, 0.407, 0.133, 0.047, 0.004, 0x9b9486);
    }
    // Spare rim, hanging cover and a coiled lead on the open stud bays.
    box(1.074, 1.219, 0.129, 0.625, 1.054, 0.026, 0x937e6b, paint.ply);
    ring(0.346, 1.856, 0.209, 0.272, 0.068, black, rubber);
    ring(0.346, 1.856, 0.206, 0.211, 0.015, iron, metal);
    for (let i = 0; i < 5; i++)
      rod(
        [0.346, 1.856, 0.201],
        [0.346 + 0.211 * Math.cos((i * TAU) / 5), 1.856 + 0.211 * Math.sin((i * TAU) / 5), 0.201],
        0.018,
        iron,
      );
    rod([0.346, 1.856, 0.187], [0.346, 1.856, 0.271], 0.044, steel);
    for (let i = 0; i < 4; i++)
      ring(0.582, 1.194, 0.182 + i * 0.013, 0.158 - 0.008 * i, 0.009, black, rubber);
    for (const x of [0.139, 1.56]) {
      pipe(
        [
          [x - 0.13, 1.697, 0.137],
          [x, 1.86, 0.143],
          [x + 0.202, 1.696, 0.161],
        ],
        0.016,
        iron,
      );
      m.surface(
        20,
        16,
        (u, v) => {
          const a = u * TAU,
            s = 0.1 + 0.109 * Math.sin(v * 2.456) + 0.029 * Math.sin(a * 5 + v * 2.5);
          return [
            x + s * Math.cos(a),
            1.771 - v * 1.286 + 0.072 * Math.cos(a * 3.5),
            0.177 + 0.758 * s * Math.sin(a),
          ];
        },
        x > 1 ? 0x333138 : 0x332e2f,
        cloth,
      );
    }
    panel(1.096, 1.323, 0.146, 0.425, 0.544, paint.poster);
  });
  m.group([wallOffset, 0, 0], [], () => {
    // Extra return wall is visible past the edge of the electronics bench.
    reveal(m, 1.887, 1.4225, 2.125, 1.015, 0.75);
    box(1.908, 2.004, 2.125, 0.108, 0.094, 0.936, stud, timber);
    for (let i = 0; i < 6; i++)
      box(1.853, 1.918 - 0.028 * i, 2.125, 0.054, 0.016, 0.733, 0xbab4a2, metal, [0, 0, 0.319]);
    for (const z of [1.899, 2.351]) rod([1.832, 1.999, z], [1.832, 1.773, z], 0.0031, white, cloth, 5);
    pipe(
      [
        [1.881, 1.989, 2.468],
        [1.836, 1.906, 2.467],
        [1.84, 1.492, 2.473],
        [1.84, 1.454, 2.456],
      ],
      0.0028,
      white,
      cloth,
      9,
    );
    oval(1.84, 1.451, 2.456, 0.007, 0.022, 0.007, stud, timber);
    pipe(
      [
        [1.913, 1.902, 1.559],
        [1.844, 1.967, 1.58],
        [1.782, 1.879, 1.579],
      ],
      0.009,
      steel,
    );
    m.surface(
      30,
      24,
      (u, v) => {
        const a = TAU * u,
          radius = 0.061 + 0.087 * Math.sin(v * 2.592) + 0.009 * Math.sin(7 * a + v * 5);
        return [
          1.822 + radius * 0.673 * Math.sin(a),
          1.903 - v + 0.047 * Math.cos(a * 3),
          1.585 + radius * Math.cos(a),
        ];
      },
      0x23242b,
      cloth,
    );
  });
}

function overhead(m) {
  const { box, group, pipe, surface, rod, oval } = m;
  // Long pale board suspended along the direction of the driveway.
  group([-0.226, 2.21, 1.86], [0.004, 0.018, -0.039], () => {
    function board(u, v, offset = 0) {
      const a = (v - 0.5) * 2,
        b = (u - 0.5) * 2;
      const w = 0.427 * Math.pow(Math.max(0.0001, 1 - a ** 4), 0.28);
      return [b * w, -0.061 + 0.065 * b ** 6 + 0.096 * v ** 8 + offset, a * 1.677];
    }
    surface(28, 24, board, 0xe1dacc, paint.foam);
    surface(16, 24, (u, v) => board(0.336 + 0.328 * u, v, -0.002), 0x6094ac, paint.foam);
    for (const side of [0, 1]) surface(24, 2, (u, v) => board(side, u, v * 0.061), 0xdfd5c4, rubber);
    surface(12, 24, (u, v) => board(u, v, 0.06), white, rubber);
    for (const z of [-1.014, 1.084]) {
      const strap = [
        [-0.441, 0.315, z],
        [-0.447, -0.013, z],
        [-0.329, -0.065, z],
        [0, -0.077, z],
        [0.329, -0.063, z],
        [0.449, -0.003, z],
        [0.456, 0.342, z],
      ];
      for (const dz of [-0.012, 0, 0.012])
        pipe(
          strap.map(([x, y, z]) => [x, y, z + dz]),
          0.0085,
          0xb74c2b,
          cloth,
          20,
        );
      box(0.432, -0.041, z, 0.041, 0.057, 0.063, black, metal);
    }
    for (const x of [-0.255, 0.255, 0])
      surface(
        10,
        2,
        (u, v) => [
          x + (v - 0.5) * 0.012,
          -0.037 - 0.118 * Math.sin(u * PI),
          -1.194 + 0.193 * u - 0.19 * Math.sin(u * 1.8),
        ],
        0x8c9b35,
        rubber,
      );
  });
  radiantHeater(m);
  const z = joistZ(5);
  for (const x of [-1.41 - wallOffset, 1.528 + wallOffset]) {
    box(x, joistBottom - 0.0275, z, 0.83, 0.055, 0.118, black, metal);
    rod([x - 0.37, joistBottom - 0.061, z], [x + 0.37, joistBottom - 0.061, z], 0.023, 0x878785, metal);
  }
}

function radiantHeater(m) {
  const { box, rod, group, oval, pipe } = m;
  const mount = joistBottom - heaterCenter[1];
  group(heaterCenter, [], () => {
    // Mount the body parallel to the joist. Only the grille tips towards
    // the back of the bench. Two saddles keep both ends at the same height.
    for (const x of [-0.394, 0.394]) {
      box(x, mount - 0.006, 0, 0.113, 0.012, 0.044, iron, metal);
      box(x, (mount + 0.039) / 2, 0, 0.031, mount - 0.039, 0.032, black, metal);
      box(x, 0.052, 0, 0.072, 0.024, 0.079, iron, metal);
      for (const s of [-1, 1]) {
        const bolt = x + s * 0.041;
        rod([bolt, mount - 0.018, 0], [bolt, mount - 0.009, 0], 0.007, steel, metal, 6);
      }
      rod([x, 0.076, -0.019], [x, 0.076, 0.019], 0.009, steel);
    }
    group([0, 0, 0], [-0.115, 0, 0], () => {
      box(0, 0, 0, 1.121, 0.097, 0.182, 0x474954, metal, [], 0.028);
      box(0, -0.039, 0, 1.085, 0.032, 0.171, 0x333847, metal);
      box(0, -0.054, 0, 0.932, 0.008, 0.129, 0xc22a0a, paint.heater);
      for (const z of [-0.035, 0.035])
        rod([-0.439, -0.065, z], [0.439, -0.065, z], 0.012, 0xffb548, paint.heater);
      for (let i = 0; i <= 32; i++) box(-0.448 + i * 0.028, -0.082, 0, 0.0036, 0.004, 0.144, 0x41150c, metal);
      for (const z of [-0.072, 0.072]) box(0, -0.079, z, 0.957, 0.009, 0.009, steel, metal);
      for (const z of [-0.049, -0.023, 0.02, 0.048])
        rod([-0.454, -0.084, z], [0.454, -0.084, z], 0.0017, 0x5f2e1e, metal, 5);
      for (const side of [-1, 1]) {
        box(side * 0.501, -0.062, 0, 0.091, 0.025, 0.161, black, metal, [], 0.007);
        box(side * 0.548, -0.003, 0, 0.027, 0.118, 0.193, 0x20232b, metal, [], 0.013);
        for (let i = 0; i < 5; i++) box(side * 0.497, 0.02 - 0.009 * i, 0.091, 0.06, 0.004, 0.003, black);
      }
      oval(0.505, -0.075, 0.032, 0.009, 0.009, 0.009, 0x61c73b, paint.light);
    });
    rod([0.549, 0.009, 0], [0.587, 0.009, 0], 0.014, black, rubber);
    // Lead drops into the outlet by the workbench, clear of the monitor.
    pipe(
      [
        [0.58, 0.009, 0],
        [0.614, 0.008, 0],
        [0.633, -0.019, 0.046],
        [0.618, -0.143, 0.119],
        [0.594, -0.261, 0.259],
        [0.608, -0.347, 0.361],
        [0.63, -0.37, 0.399],
      ],
      0.007,
      black,
      rubber,
      24,
    );
    box(0.666, -0.368, 0.399, 0.036, 0.108, 0.069, 0xb9aa92, metal, [], 0.005);
    box(0.637, -0.37, 0.399, 0.039, 0.038, 0.033, black, rubber, [], 0.006);
  });
}

function bench(m, drawNotes) {
  const { box, rod, ring, pipe, panel, group, oval } = m;
  const rand = randomSequence(776);
  // Local +x runs along the right wall, local +z points toward the aisle.
  group([1.972 + wallOffset, 0, 0], right, () => {
    function chest(x, w, depth, main) {
      const y = main ? 0.873 : 0.891;
      box(x, 0.458, depth * 0.5, w, y - 0.063, depth, 0x17181e, metal, [], 0.016);
      for (const dx of [-1, 1]) {
        rod(
          [x + dx * (w / 2 - 0.091), 0.062, depth - 0.1],
          [x + dx * (w / 2 - 0.091) + 0.025, 0.062, depth - 0.1],
          0.056,
          black,
          rubber,
        );
        box(x + dx * (w / 2 - 0.02), 0.477, depth, 0.034, y - 0.083, 0.025, iron, metal, [], 0.004);
      }
      for (let j = 0; j < 6; j++) {
        const drawerY = y - [0.092, 0.246, 0.344, 0.443, 0.555, 0.714][j];
        const height = [0.154, 0.094, 0.094, 0.092, 0.119, 0.181][j];
        const divided = main && j > 0;
        for (const s of divided ? [-1, 1] : [0]) {
          const width = divided ? w * 0.5 - 0.045 : w - 0.063;
          const front = depth + (main && j === 0 ? 0.195 : 0.018);
          const px = x + s * (w * 0.25 - 0.008);
          box(px, drawerY, front, width, height, 0.042, black, metal, [], 0.007);
          box(
            px,
            drawerY + height * 0.25,
            front + 0.023,
            width - 0.019,
            0.027,
            0.024,
            0x929293,
            metal,
            [],
            0.005,
          );
          box(px, drawerY + height * 0.26, front + 0.036, width - 0.024, 0.008, 0.002, rawSilver, metal);
        }
      }
      if (main) {
        box(x, 0.781, 0.72, w - 0.094, 0.034, 0.192, iron, metal);
        box(x + 0.146, 0.808, 0.713, 0.458, 0.023, 0.128, black, metal, [0, 0.028, 0], 0.006);
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 17; i++)
            box(x - 0.058 + i * 0.024, 0.825, 0.668 + j * 0.021, 0.02, 0.009, 0.017, 0x313037);
        for (const s of [-1, 1]) box(x + s * (w / 2 - 0.04), 0.811, 0.702, 0.026, 0.081, 0.168, black, metal);
      }
      box(
        x,
        y + (main ? 0.0195 : 0.015),
        depth / 2,
        w + 0.03,
        main ? 0.053 : 0.047,
        depth + 0.046,
        main ? 0xd49d69 : 0xaa875d,
        timber,
        [],
        0.009,
      );
      panel(x + w * 0.373, y - 0.056, depth + 0.04, 0.152, 0.032, paint.tools);
    }
    chest(-0.988, 1.526, 0.592, false);
    chest(0.594, 1.525, 0.601, true);
    // Second bench's high shelf, backboard, tools and cans.
    box(-0.731, 1.316, 0.061, 1.071, 0.705, 0.052, 0x242529, paint.peg);
    box(-0.72, 1.556, 0.169, 1.098, 0.056, 0.276, black, metal);
    for (let i = 0; i < 11; i++) {
      const x = -1.183 + i * 0.09,
        r = 0.023 + rand() * 0.013;
      const y = i % 3 === 0 ? 0.93 : 1.585;
      const h = 0.116 + rand() * 0.119;
      const c = [red, blue, white, 0x813f2f, iron, 0x3b6541][i % 6];
      const z = 0.169 + 0.089 * (rand() - 0.5);
      rod([x, y, z], [x, y + h, z], r, c, lacquer);
      rod([x, y + h, z], [x, y + h + 0.009, z], r * 0.94, rawSilver);
      rod([x, y + h + 0.01, z], [x, y + h + 0.034, z], r * (i % 3 ? 0.921 : 0.542), i % 2 ? black : red);
      rod([x, y + h * 0.19, z], [x, y + h * 0.81, z], r + 0.001, 0xf6eee1, paint.label, 16);
    }
    panel(-0.73, 1.886, 0.019, 0.584, 0.419, paint.poster);
    panel(-0.845, 1.523, 0.309, 0.231, 0.062, paint.tape);
    // Magnetic socket rail, pliers, and tape under the shelf.
    box(-1.041, 1.364, 0.107, 0.352, 0.035, 0.023, iron, metal);
    for (let j = 0; j < 8; j++) {
      const x = -1.176 + j * 0.041;
      rod([x, 1.351, 0.118], [x, 1.374 + j * 0.002, 0.159], 0.014, rawSilver);
      rod([x, 1.371 + j * 0.002, 0.156], [x, 1.378 + j * 0.002, 0.164], 0.011, black, 0, 6);
    }
    // Plier jaws straddle the pins. The tape rolls hang by their cores.
    for (const [x, y] of [
      [-0.671, 1.417],
      [-0.538, 1.442],
    ]) {
      rod([x, y, 0.082], [x, y, 0.158], 0.0065, steel, metal, 8);
      rod([x, y, 0.149], [x, y + 0.02, 0.157], 0.006, steel, metal, 8);
    }
    for (const x of [-1.134, -0.991, -0.816, -0.661]) {
      rod([x, 1.246, 0.08], [x, 1.246, 0.135], 0.006, steel, metal, 8);
      rod([x, 1.245, 0.133], [x, 1.248, 0.143], 0.01, black, metal, 9);
      rod([x, 1.248, 0.142], [x, 1.248, 0.146], 0.0046, steel, metal, 6);
      for (const s of [-1, 1]) {
        const y = 1.233;
        rod([x - 0.016 * s, y + 0.061, 0.119], [x + s * 0.024, y - 0.046, 0.128], 0.006, rawSilver);
        pipe(
          [
            [x + 0.018 * s, y - 0.021, 0.126],
            [x + 0.039 * s, y - 0.065, 0.129],
            [x + 0.045 * s, y - 0.114, 0.126],
          ],
          0.009,
          x < -1 ? red : blue,
          rubber,
          6,
        );
      }
    }
    ring(-0.671, 1.386, 0.116, 0.052, 0.018, 0xd1c4ad, rubber);
    ring(-0.538, 1.412, 0.121, 0.05, 0.016, 0x28262a, rubber);
    for (const x of [-1.207, -0.283, 0.123, 0.574, 0.881, 1.067])
      rod([x, 1.698, 0.026], [x, 1.698, 0.044], 0.006, rawSilver, metal, 6);
    // The small bench CRT is turned toward the stool.
    group([-0.486, 0.938, 0.443], [0, 0.451, 0], () => {
      box(0, 0.147, 0, 0.327, 0.264, 0.267, 0xb0aaa0, 0, [], 0.022);
      box(0, 0.152, 0.135, 0.275, 0.208, 0.028, black, 0, [], 0.009);
      m.surface(
        14,
        10,
        (u, v) => [
          (u - 0.5) * 0.255,
          0.155 + (v - 0.5) * 0.183,
          0.162 - 0.022 * ((u - 0.5) ** 2 + (v - 0.5) ** 2),
        ],
        0xffffff,
        paint.screen,
      );
      for (const side of [-1, 1]) {
        for (let j = 0; j < 7; j++) box(side * 0.164, 0.178, -0.086 + j * 0.018, 0.003, 0.08, 0.006, iron);
        for (const z of [-0.095, 0.088])
          box(side * 0.109, 0.007, z, 0.045, 0.031, 0.036, black, rubber, [], 0.007);
      }
      for (let j = 0; j < 3; j++)
        rod([0.057 + 0.027 * j, 0.031, 0.132], [0.057 + 0.027 * j, 0.031, 0.148], 0.009, iron, metal, 15);
      box(-0.104, 0.031, 0.134, 0.046, 0.004, 0.009, black);
      oval(-0.052, 0.032, 0.137, 0.004, 0.003, 0.003, 0x72dc77, paint.light);
      pipe(
        [
          [-0.081, 0.073, -0.125],
          [-0.036, 0.036, -0.226],
          [0.117, 0.006, -0.269],
          [0.201, -0.006, -0.356],
        ],
        0.004,
        black,
        rubber,
      );
    });

    box(0.472, 1.503, 0.009, 1.31, 0.472, 0.032, 0x202127, paint.peg);
    // Vertical code display and sticker-covered laptop above it.
    group([0.537, 1.477, 0.165], [-0.039, 0.106, 0], () => {
      box(0, 0, 0, 0.377, 0.628, 0.053, 0x111115, metal, [], 0.012);
      panel(0, 0, 0.028, 0.351, 0.594, paint.monitor);
      oval(0.112, -0.306, 0.027, 0.005, 0.002, 0.002, 0x76d8f0, paint.light);
      box(0, 0.472, -0.081, 0.415, 0.283, 0.032, black, metal, [0.06, 0, 0], 0.014);
      panel(0, 0.47, -0.062, 0.385, 0.267, paint.stickers, [0.06, 0, 0]);
    });
    box(0.519, 1.456, 0.065, 0.118, 0.225, 0.173, iron, metal);
    // A set of combination wrenches, hung by the closed ends.
    box(0.038, 1.637, 0.036, 0.431, 0.034, 0.024, 0x434c58, metal, [], 0.003);
    for (let i = 0; i < 7; i++) {
      const x = 0.213 - i * 0.059,
        y = 1.629;
      const length = 0.142 + i * 0.019,
        r = 0.011 + i * 0.00163;
      rod([x, 1.637, 0.044], [x, 1.637, 0.088], 0.0046, steel, metal);
      rod([x, 1.637, 0.086], [x, 1.637, 0.092], 0.0063, orange, rubber, 10);
      ring(x, y, 0.068, 0.013, 0.0049, rawSilver, metal, [], TAU, 18);
      const stem = length - 0.015;
      box(x, y - stem * 0.5 - 0.011, 0.068, 0.012 + i * 0.00094, stem, 0.009, steel, metal, [], 0.0038);
      if (!m.draft)
        box(x, y - length * 0.53, 0.0726, 0.006 + i * 0.00081, length * 0.648, 0.001, 0x586575, metal);
      group([x, y - length, 0.068], [0, 0, 0.215], () => {
        ring(0, 0, 0, r, 0.0054, rawSilver, metal, [0, 0, -0.76], PI + 1.52, 19);
        for (const side of [-1, 1])
          box(side * r * 0.72, -r * 0.76, 0, 0.0094, 0.011 + r * 0.46, 0.0099, steel, metal, [], 0.002);
      });
    }
    // Coiled orange lead, mallet and blue rafter square.
    box(0.845, 1.779, 0.025, 0.099, 0.096, 0.039, 0x443d38, metal, [], 0.009);
    rod([0.845, 1.776, 0.04], [0.845, 1.776, 0.134], 0.012, steel, metal, 12);
    rod([0.845, 1.776, 0.13], [0.845, 1.82, 0.134], 0.008, black, rubber, 10);
    for (let i = 0; i < 6; i++) {
      const z = 0.062 + i * 0.009;
      pipe(
        [
          [0.843, 1.321, z],
          [0.809 - i * 0.008, 1.384, z],
          [0.842, 1.552, z],
          [0.801 - i * 0.006, 1.748, z],
          [0.845, 1.796 + 0.009 * Math.sin(i * 2.09), z],
          [0.901 + i * 0.006, 1.732, z],
          [0.868, 1.531, z],
          [0.923 + i * 0.007, 1.386, z],
          [0.843, 1.321, z],
        ],
        0.0052,
        i % 2 ? 0xd74718 : orange,
        rubber,
        56,
      );
    }
    box(0.854, 1.548, 0.087, 0.077, 0.029, 0.069, black, rubber, [], 0.006);
    box(0.86, 1.548, 0.122, 0.023, 0.015, 0.006, 0x525261, metal);
    pipe(
      [
        [0.843, 1.322, 0.064],
        [0.799, 1.278, 0.064],
        [0.804, 1.225, 0.089],
      ],
      0.0057,
      orange,
      rubber,
      12,
    );
    rod([0.804, 1.243, 0.086], [0.804, 1.193, 0.089], 0.018, 0x343237, rubber, 14);
    for (const s of [-1, 1]) box(0.804 + 0.006 * s, 1.186, 0.089, 0.0016, 0.018, 0.007, 0xcaa765, metal);
    rod([0.804, 1.199, 0.08], [0.804, 1.178, 0.08], 0.0027, 0xd1a969, metal, 8);
    pipe(
      [
        [0.834, 1.334, 0.119],
        [0.895, 1.308, 0.155],
        [0.88, 1.218, 0.165],
      ],
      0.007,
      orange,
      rubber,
    );
    box(0.88, 1.214, 0.165, 0.037, 0.061, 0.038, 0x302c31, rubber, [], 0.008);
    for (const dy of [-0.017, -0.012, 0.012, 0.017])
      box(0.88, 1.214 + dy, 0.166, 0.039, 0.0028, 0.039, 0x474343);
    for (const s of [-1, 1]) {
      rod([0.287 + s * 0.038, 1.653, 0.02], [0.287 + s * 0.038, 1.653, 0.148], 0.0068, steel, metal, 8);
      rod([0.287 + s * 0.038, 1.653, 0.146], [0.287 + s * 0.038, 1.676, 0.147], 0.0059, steel, metal, 8);
    }
    box(0.303, 1.517, 0.11, 0.032, 0.311, 0.032, 0xe46628, rubber, [0, 0, 0.058], 0.007);
    box(0.287, 1.678, 0.11, 0.119, 0.045, 0.05, orange, rubber, [], 0.009);
    for (const [x, y, a, b, r] of [
      [1.117, 1.702, 0.292, 0.023, 0],
      [0.982, 1.559, 0.027, 0.303, 0],
      [1.117, 1.561, 0.401, 0.022, 0.785],
    ])
      box(x, y, 0.092, a, b, 0.021, blue, metal, [0, 0, r]);
    for (let j = 0; j < 16; j++)
      box(1.002 + j * 0.016, 1.706, 0.104, 0.003, j % 4 === 0 ? 0.016 : 0.008, 0.003, rawSilver);
    box(1.117, 1.718, 0.093, 0.32, 0.012, 0.043, blue, metal);
    for (const x of [1.022, 1.163]) {
      rod([x, 1.684, 0.016], [x, 1.684, 0.119], 0.006, steel, metal);
      rod([x, 1.684, 0.114], [x, 1.72, 0.114], 0.006, black, rubber);
    }
    // Skateboard above the divide, on a bracket.
    group([-0.243, 1.976, 0.143], [0, -0.086, 0.082], () => {
      box(0, 0, 0, 0.627, 0.191, 0.031, black, timber, [], 0.009);
      for (const side of [-1, 1]) {
        oval(side * 0.305, 0, 0.006, 0.096, 0.095, 0.022, 0x252529, rubber);
        rod([side * 0.227, -0.092, 0.052], [side * 0.227, 0.092, 0.052], 0.015, steel);
        for (const end of [-1, 1])
          rod(
            [side * 0.227, 0.065 * end, 0.064],
            [side * 0.227, 0.094 * end, 0.064],
            0.028,
            0xded2b6,
            rubber,
          );
      }
      panel(0, 0, 0.017, 0.364, 0.175, paint.deck);
    });
    // Working surface, grinder, flex lamp, open notebook, pen and bottle.
    box(0.102, 0.946, 0.319, 0.211, 0.054, 0.15, black, metal, [], 0.014);
    box(0.111, 0.989, 0.373, 0.037, 0.031, 0.031, 0x921b1e, lacquer, [0.079, 0, 0], 0.004);
    box(0.103, 1.027, 0.377, 0.101, 0.019, 0.006, rawSilver, metal);
    for (const s of [-1, 1])
      rod([0.101 + 0.08 * s, 0.931, 0.355], [0.101 + 0.08 * s, 0.984, 0.355], 0.007, steel, metal, 6);
    box(0.102, 1.015, 0.32, 0.088, 0.119, 0.094, iron, metal, [], 0.024);
    rod([-0.039, 1.077, 0.321], [0.251, 1.077, 0.321], 0.059, iron);
    for (const x of [-0.021, 0.194]) {
      rod([x, 1.075, 0.321], [x + 0.044, 1.075, 0.321], 0.101, black);
      rod([x - 0.004, 1.075, 0.321], [x + 0.051, 1.075, 0.321], 0.069, 0x74716c);
      rod([x + 0.044, 1.075, 0.321], [x + 0.058, 1.075, 0.321], 0.025, iron, metal, 16);
      rod([x + 0.057, 1.075, 0.321], [x + 0.064, 1.075, 0.321], 0.012, rawSilver, metal, 6);
      ring(x + 0.054, 1.075, 0.321, 0.068, 0.007, steel, metal, [0, PI / 2, 0], TAU, 28);
      box(x + 0.012, 1.027, 0.42, 0.069, 0.018, 0.043, iron, metal);
      pipe(
        [
          [x + 0.044, 1.081, 0.39],
          [x + 0.04, 1.12, 0.41],
          [x + 0.022, 1.178, 0.385],
          [x + 0.009, 1.17, 0.35],
        ],
        0.005,
        iron,
        metal,
        9,
      );
    }
    pipe(
      [
        [0.062, 0.951, 0.179],
        [0.043, 1.166, 0.221],
        [0.137, 1.286, 0.269],
        [0.246, 1.251, 0.281],
      ],
      0.008,
      black,
      rubber,
    );
    rod([0.246, 1.257, 0.277], [0.268, 1.194, 0.321], 0.044, black);
    rod([0.268, 1.193, 0.324], [0.272, 1.185, 0.333], 0.039, light, paint.light);
    if (drawNotes !== null) {
      for (let i = 0; i < 4; i++)
        pipe(
          [
            [0.442 + 0.041 * i, 1.231, 0.151],
            [0.402 + 0.028 * i, 1.084, 0.187],
            [0.458 + 0.05 * i, 0.943, 0.187],
            [0.398 + i * 0.069, 0.934, 0.326],
          ],
          0.0036,
          i === 2 ? white : iron,
          rubber,
          10,
        );
      box(0.554, 0.93, 0.351, 0.32, 0.023, 0.219, iron, metal, [0, -0.124, 0], 0.009);
    }
    rod([0.761, 0.919, 0.288], [0.761, 1.138, 0.288], 0.039, rawSilver, metal, 14);
    rod([0.761, 1.136, 0.288], [0.761, 1.165, 0.288], 0.028, iron, metal, 14);
    if (drawNotes !== null)
      group([1.098, 0.924, 0.262], [0, -0.276, 0], () => {
        box(0, 0, 0, 0.268, 0.01, 0.193, 0x724a2c, leather, [], 0.004);
        for (const s of [-1, 1]) {
          box(s * 0.066, 0.007, 0, 0.127, 0.009, 0.183, 0xccba91, paint.paper, [0, 0, -0.025 * s], 0.002);
          if (!drawNotes) panel(s * 0.066, 0.013, 0, 0.127, 0.18, paint.note, [-PI / 2, 0, -0.025 * s]);
        }
        if (drawNotes) return drawNotes(m);
        rod([-0.063, 0.021, -0.008], [0.083, 0.021, 0.006], 0.006, black);
        rod([0.059, 0.022, 0.004], [0.077, 0.022, 0.006], 0.007, rawSilver);
      });
    oval(1.014, 0.942, 0.493, 0.034, 0.023, 0.055, black, rubber, [0, -0.218, 0]);
    oval(1.016, 0.964, 0.477, 0.004, 0.004, 0.01, steel, metal);
    pipe(
      [
        [1.024, 0.937, 0.445],
        [1.052, 0.924, 0.397],
        [0.916, 0.928, 0.264],
        [0.906, 0.928, 0.167],
        [0.871, 0.926, 0.104],
        [0.814, 0.921, 0.111],
        [0.801, 0.918, 0.111],
      ],
      0.002,
      black,
      rubber,
    );
    rod([0.802, 0.918, 0.109], [0.802, 0.921, 0.109], 0.028, 0x363439, rubber, 18);
    rod([0.802, 0.92, 0.109], [0.802, 0.922, 0.109], 0.016, black, rubber, 16);
    panel(1.194, 1.17, 0.039, 0.143, 0.198, paint.note, [0, 0, -0.07]);
    rod([1.202, 1.253, 0.036], [1.202, 1.253, 0.053], 0.005, red);
    box(1.06, 1.154, 0.038, 0.077, 0.122, 0.036, white, 0, [], 0.005);
    for (const y of [1.127, 1.181]) {
      for (const side of [-1, 1]) box(1.06 + 0.014 * side, y, 0.057, 0.004, 0.014, 0.004, black);
      oval(1.06, y - 0.014, 0.057, 0.004, 0.004, 0.004, black);
    }
  });
}

// Suspended over the chair. The band hugs the top of the backrest and the
// ear pads bear against the two faces. The left and right cups share a yoke.
function headphones(m) {
  const { surface, pipe, ring, rod, box, group } = m;
  const trim = 0x242633,
    pad = 0x181921,
    brushed = 0xa69070;
  const path = (t, x, r) => [x, 0.033 + (0.106 + r) * Math.cos(t), (0.12 + r) * Math.sin(t)];
  for (const side of [-1, 1]) {
    const rail = Array.from({ length: 23 }, (_, i) => path(PI * (i / 22 - 0.5), 0.019 * side, 0));
    pipe(rail, 0.0038, brushed, metal, 22);
  }
  surface(7, 23, (u, v) => path(PI * (v - 0.5), 0.042 * (u - 0.5), 0.004 * Math.sin(u * PI)), trim, leather);
  surface(
    7,
    20,
    (u, v) => path(2.59 * (v - 0.5), 0.039 * (u - 0.5), -0.008 * Math.sin(u * PI) - 0.003),
    0x443530,
    leather,
  );
  for (const s of [-1, 1]) {
    group([0, 0, 0.12 * s], [0, s < 0 ? PI : 0, 0], () => {
      const a = (z0, z1, r, c, k = metal, n = 24) => rod([0, 0, z0], [0, 0, z1], r, c, k, n);
      a(-0.044, -0.023, 0.045, pad, cloth);
      ring(0, 0, -0.047, 0.043, 0.015, pad, leather, [], TAU, 28);
      a(-0.032, -0.014, 0.057, trim, rubber, 32);
      a(-0.013, -0.007, 0.055, brushed);
      a(-0.007, 0.003, 0.053, 0x25272b, metal);
      a(0.003, 0.009, 0.044, 0x16181f, paint.peg);
      ring(0, 0, 0.007, 0.042, 0.003, 0x695445, metal, [], TAU, 25);
      ring(0, 0, 0.009, 0.024, 0.0012, 0xbc6b38, metal, [], TAU, 22);
      for (let i = -2; i <= 2; i++) {
        const x = 0.0053 * i,
          h = 0.016 - 0.004 * Math.abs(i);
        box(x, 0, 0.01, 0.0028, h * 1.6, 0.002, i === 0 ? orange : rawSilver, metal);
      }
      box(0, 0.067, -0.003, 0.041, 0.027, 0.019, trim, rubber, [], 0.004);
      box(0, 0.081, -0.003, 0.039, 0.004, 0.019, orange);
      for (const j of [-1, 1]) {
        pipe(
          [
            [j * 0.016, 0.068, 0],
            [j * 0.043, 0.053, -0.009],
            [j * 0.064, 0.016, -0.016],
            [j * 0.064, 0, -0.016],
          ],
          0.0031,
          steel,
          metal,
          9,
        );
        rod([j * 0.054, 0, -0.016], [j * 0.069, 0, -0.016], 0.009, trim);
      }
    });
  }
}

function upholsteredBack(m) {
  const { box, rod, pipe, surface, group } = m;
  const edge = 0x272833;
  // One continuous shaped pad wraps back to a dark plastic spine.
  const pad = (u, v, d = 0) => {
    const t = u * 2 - 1,
      k = Math.sin(v * PI);
    const wide = 0.225 - 0.016 * Math.cos((v - 0.5) * 5.823) - 0.017 * Math.pow(Math.abs(2 * v - 1), 12);
    const y = 0.512 + 0.52 * v - 0.021 * t ** 6 * Math.pow(2 * v - 1, 7);
    return [wide * t, y, -0.241 - 0.049 * v + 0.047 * t * t + 0.033 * k + 0.013 * Math.sin(v * 5.78) + d];
  };
  surface(30, 20, pad, 0x424653, paint.quilt);
  surface(25, 17, (u, v) => pad(u, v, -0.039), 0x363943, cloth);
  for (const s of [-1, 1]) {
    const limit = s === 1 ? 1 : 0;
    surface(6, 18, (u, v) => pad(limit, v, -0.039 * u), edge, leather);
    surface(23, 5, (u, v) => pad(u, limit, -0.039 * v), edge, leather);
    const line = (d, z) => Array.from({ length: 17 }, (_, i) => pad(0.5 + s * d, i / 16, z));
    pipe(line(0.489, -0.035), 0.009, edge, leather, 20);
    pipe(line(0.459, -0.039), 0.0025, 0xb17149, cloth, 20);
    pipe(line(0.498, 0), 0.006, edge, leather, 20);
    pipe(
      [
        [0.067 * s, 0.401, -0.131],
        [0.092 * s, 0.434, -0.271],
        [0.113 * s, 0.53, -0.286],
        [0.132 * s, 0.607, -0.253],
        [0.119 * s, 0.729, -0.229],
      ],
      0.018,
      0x252834,
      metal,
      16,
    );
    for (const v of [0.184, 0.353]) {
      const [x, y, z] = pad(0.5 + 0.29 * s, v, -0.039);
      rod([x, y, z - 0.017], [x, y, z + 0.002], 0.012, iron, metal, 10);
    }
    pipe(
      Array.from({ length: 21 }, (_, i) => pad(i / 20, limit, -0.029)),
      0.01,
      edge,
      leather,
      20,
    );
  }
  pipe(
    [
      [-0.125, 0.61, -0.261],
      [0, 0.608, -0.282],
      [0.125, 0.61, -0.261],
    ],
    0.02,
    edge,
    metal,
    8,
  );
  box(0, 0.605, -0.294, 0.078, 0.041, 0.012, 0x51473e, metal, [], 0.004);
  group([0.079, 0.905, -0.285], [-0.117, 0.079, 0.046], () => headphones(m));
}

function chair(m) {
  const { rod, box, oval, group, pipe } = m;
  box(0.855, 0.004, 0.888, 1.127, 0.008, 1.409, 0x333139, paint.mat, [0, 0.018, 0], 0.004);
  group([0.93, 0, 1.226], [0, 1.878, 0], () => {
    for (let i = 0; i < 5; i++) {
      group([0, 0, 0], [0, (TAU * i) / 5, 0], () => {
        pipe(
          [
            [0, 0.146, 0],
            [0, 0.14, 0.123],
            [0, 0.102, 0.241],
            [0, 0.079, 0.321],
          ],
          0.022,
          black,
          rubber,
          8,
        );
        for (const s of [-1, 1]) {
          rod([s * 0.011, 0.043, 0.32], [s * 0.033, 0.043, 0.32], 0.035, black, rubber, 13);
          rod([s * 0.031, 0.043, 0.32], [s * 0.035, 0.043, 0.32], 0.022, iron, metal, 9);
        }
        rod([0, 0.044, 0.32], [0, 0.097, 0.32], 0.012, steel);
        rod([0, 0.076, 0.32], [0, 0.094, 0.32], 0.026, black, rubber, 10);
      });
    }
    rod([0, 0.121, 0], [0, 0.292, 0], 0.048, black, rubber);
    rod([0, 0.281, 0], [0, 0.43, 0], 0.031, steel);
    box(0, 0.434, 0, 0.514, 0.105, 0.466, 0x39363a, cloth, [], 0.052);
    oval(0, 0.474, 0, 0.25, 0.04, 0.232, 0x4c4640, cloth);
    upholsteredBack(m);
    box(0, 0.381, -0.041, 0.247, 0.049, 0.256, iron, metal, [], 0.012);
    rod([0.041, 0.375, 0.017], [0.314, 0.349, 0.083], 0.008, steel, metal, 9);
    box(0.304, 0.35, 0.081, 0.043, 0.024, 0.097, black, rubber, [], 0.006);
    for (const s of [-1, 1]) {
      pipe(
        [
          [s * 0.157, 0.411, 0],
          [s * 0.297, 0.411, 0],
          [s * 0.299, 0.642, -0.034],
        ],
        0.021,
        black,
        rubber,
        9,
      );
      box(s * 0.295, 0.647, -0.04, 0.076, 0.041, 0.292, black, leather, [], 0.022);
    }
  });
}

function helmet(m, color, stripe) {
  const { shell, rod, pipe, surface, box } = m;
  const profile = shell(
    [
      [-0.172, 0.006, 0.011, 0.025],
      [-0.119, 0.021, 0.121, 0.108, 0.133],
      [-0.017, 0.017, 0.145, 0.136, 0.15],
      [0.083, 0.019, 0.135, 0.111, 0.139],
      [0.146, -0.016, 0.121, 0.065, 0.102],
      [0.184, -0.076, 0.084, 0.035, 0.041],
      [0.185, -0.091, 0.015, 0.012],
    ],
    color,
    lacquer,
    0.79,
  );
  const shield = (u, v) => {
    const a = (2 * u - 1) * 1.32;
    return [
      0.149 * Math.sin(a),
      -0.037 + 0.116 * v + 0.016 * Math.cos(a),
      0.019 + (0.164 - 0.043 * v) * Math.cos(a),
    ];
  };
  surface(22, 7, shield, 0x192638, glass);
  for (const v of [0, 1])
    pipe(
      Array.from({ length: 14 }, (_, i) => shield(i / 13, v)),
      0.006,
      black,
      rubber,
      19,
    );
  for (const s of [-1, 1]) {
    rod([0.139 * s, 0.034, 0.052], [0.153 * s, 0.034, 0.052], 0.025, black, rubber, 16);
    rod([0.152 * s, 0.034, 0.052], [0.155 * s, 0.034, 0.052], 0.011, steel, metal, 8);
    pipe(
      Array.from({ length: 13 }, (_, i) => profile(PI / 2 + 0.288 * s, 0.037 + i * 0.042)),
      0.008,
      stripe,
      lacquer,
      18,
    );
    pipe(
      [
        [s * 0.086, -0.102, -0.042],
        [s * 0.07, -0.236, 0.007],
        [0.019, -0.246, 0.017],
      ],
      0.007,
      black,
      cloth,
      11,
    );
    pipe(
      [
        [s * 0.029, -0.12, 0.175],
        [s * 0.113, -0.113, 0.111],
        [s * 0.134, -0.131, -0.032],
        [s * 0.051, -0.092, -0.142],
      ],
      0.007,
      black,
      rubber,
      10,
    );
  }
  box(0, -0.073, 0.185, 0.083, 0.029, 0.014, black, rubber, [0.169, 0, 0], 0.006);
  for (const y of [-0.069, -0.078]) box(0, y, 0.193, 0.068, 0.003, 0.001, iron, metal);
}

// In the wall frame, +z points into the aisle. The shoes sit flat on the
// concrete and the back edge of the blue tray rests against a timber cleat.
function ladder(m) {
  const { box, rod, group } = m;
  const foot = 0.49,
    top = 0.109,
    sole = 0.054,
    height = 1.81;
  const rise = height - sole,
    run = foot - top;
  const length = Math.hypot(rise, run),
    tilt = Math.atan2(run, rise);
  box(-0.059, height, 0.011, 0.648, 0.1, 0.04, beam, timber);
  for (const x of [-0.359, 0.119]) rod([x, height, 0.025], [x, height, 0.035], 0.007, steel, metal, 6);
  for (const side of [-1, 1]) {
    box(side * 0.215, sole / 2, foot, 0.052, sole, 0.097, black, rubber, [], 0.007);
    box(side * 0.194, 0.062, foot - 0.06, 0.035, 0.044, 0.051, black, rubber, [], 0.005);
    box(side * 0.215, 0.055, foot, 0.045, 0.019, 0.078, 0x343946, rubber);
  }
  group([0, sole, foot], [-tilt, 0, 0], () => {
    for (const side of [-1, 1]) {
      const taper = side * Math.atan(0.047 / length);
      // Nested rear channel and narrower upper stile of the folded ladder.
      box(side * 0.171, length / 2, -0.057, 0.024, length - 0.069, 0.036, steel, metal, [0, 0, taper]);
      box(side * 0.1915, length / 2, 0, 0.032, length, 0.066, rawSilver, metal, [0, 0, taper]);
      box(side * 0.1915, length / 2, 0.034, 0.016, length - 0.042, 0.003, 0x707581, metal, [0, 0, taper]);
      box(side * 0.17, length - 0.097, 0.029, 0.048, 0.109, 0.018, blue, metal, [0, 0, taper], 0.006);
      rod([side * 0.171, length - 0.087, 0.036], [side * 0.171, length - 0.087, 0.046], 0.012, steel);
    }
    for (let i = 0; i < 6; i++) {
      const y = 0.185 + i * 0.271;
      const half = 0.215 - (0.047 * y) / length;
      box(0, y, 0.008, 2 * half - 0.023, 0.032, 0.092, rawSilver, metal, [tilt, 0, 0], 0.003);
      box(0, y - 0.005, 0.055, 2 * half - 0.033, 0.012, 0.003, steel, metal, [tilt, 0, 0]);
      for (const side of [-1, 1]) rod([side * half, y, 0.028], [side * half, y, 0.04], 0.006, iron, metal, 6);
    }
    for (const y of [0.42, 1.234]) box(0, y, -0.057, 0.377, 0.028, 0.019, steel, metal);
    box(0.178, 1.321, 0.036, 0.024, 0.132, 0.002, 0xe2ab37);
    box(0.178, 1.293, 0.038, 0.024, 0.056, 0.002, 0xe4ddcb);
  });
  box(0, height, top, 0.411, 0.066, 0.156, blue, rubber, [], 0.01);
  box(0, height + 0.032, top, 0.341, 0.009, 0.113, 0x113b66, rubber, [], 0.004);
  box(0, height, top + 0.079, 0.096, 0.023, 0.003, 0xd0d6da);
}

function gear(m) {
  const { group, rod, ring, box, oval, pipe } = m;
  group([-1.951 - wallOffset, 0, -1.21], left, () => {
    group([0.965, 0, 0], [], () => ladder(m));
    // Hose lives on the next stud, separate from the feet and rungs.
    rod([1.562, 1.58, -0.018], [1.562, 1.58, 0.162], 0.012, iron);
    rod([1.562, 1.574, 0.159], [1.562, 1.633, 0.158], 0.012, steel);
    for (let i = 0; i < 5; i++)
      ring(1.562, 1.398, 0.066 + i * 0.017, 0.217 - i * 0.007, 0.014, 0x244847, rubber);
    pipe(
      [
        [1.769, 1.433, 0.061],
        [1.731, 1.144, 0.095],
        [1.642, 0.591, 0.184],
        [1.575, 0.184, 0.248],
        [1.501, 0.048, 0.303],
        [1.355, 0.029, 0.33],
      ],
      0.014,
      0x244847,
      rubber,
      21,
    );
    rod([1.376, 0.029, 0.33], [1.309, 0.029, 0.34], 0.02, 0xaf8148);
    box(-0.166, 1.818, 0.06, 1.098, 0.086, 0.039, beam, timber);
    for (const x of [-0.556, -0.22, 0.115, 0.308]) {
      rod([x, 1.812, 0.075], [x, 1.868, 0.209], 0.009, steel);
      rod([x, 1.875, 0.191], [x + 0.014, 1.894, 0.205], 0.015, iron);
    }
    // A hanging riding jacket with an open front and dropped cuffs.
    group([0.118, 1.789, 0.152], [0.02, -0.126, -0.083], () => {
      m.surface(
        38,
        23,
        (u, v) => {
          const a = TAU * (u * 0.924 + 0.04);
          const fold =
            0.015 * Math.sin(6 * a + v * 6.5) +
            0.021 * Math.cos(3 * a - v * 6.34) +
            0.008 * Math.cos(11 * a - v * 6);
          const shoulder = 0.156 + 0.097 * Math.sin(v * PI) ** 0.4;
          return [
            (shoulder + fold) * Math.sin(a),
            -0.748 * v - 0.12 * Math.abs(Math.sin(a)) * (1 - v) ** 3 + 0.043 * v * Math.sin(a * 4),
            (0.126 + fold) * Math.cos(a) + 0.032 * v,
          ];
        },
        0x655745,
        cloth,
      );
      m.sleeve(
        [
          [-0.079, -0.036, 0.021],
          [-0.211, -0.126, 0.046],
          [-0.192, -0.324, 0.104],
          [-0.25, -0.471, 0.136],
          [-0.222, -0.61, 0.184],
        ],
        0.084,
        0x4e463f,
      );
      m.sleeve(
        [
          [0.096, -0.044, 0.037],
          [0.173, -0.116, 0.085],
          [0.238, -0.294, 0.116],
          [0.222, -0.461, 0.168],
          [0.16, -0.718, 0.201],
        ],
        0.079,
        0x31323a,
      );
      pipe(
        [
          [-0.035, 0.035, 0.082],
          [-0.078, -0.129, 0.137],
          [-0.008, -0.254, 0.165],
          [0.016, -0.529, 0.158],
          [0.055, -0.733, 0.171],
        ],
        0.011,
        black,
        leather,
      );
      pipe(
        [
          [0.19, -0.137, 0.164],
          [0.21, -0.321, 0.189],
          [0.191, -0.464, 0.232],
          [0.196, -0.638, 0.244],
        ],
        0.009,
        white,
        cloth,
      );
    });
    rod([-0.521, 1.08, 0.08], [-0.521, 1.938, 0.08], 0.018, iron);
    for (const y of [1.763, 1.375, 1.079]) rod([-0.521, y, 0.06], [-0.491, y, 0.296], 0.009, steel);
    group([-0.476, 1.789, 0.253], [0.281, 0.733, -0.21], () => helmet(m, 0xc3bfb2, 0x35495a));
    group([-0.487, 1.412, 0.262], [0.259, -0.61, 0.26], () => helmet(m, 0x282931, 0x858080));
    pipe(
      [
        [-0.519, 1.054, 0.129],
        [-0.632, 0.929, 0.209],
        [-0.526, 0.849, 0.259],
        [-0.412, 1.01, 0.19],
      ],
      0.017,
      iron,
      cloth,
    );
    oval(-0.53, 0.927, 0.193, 0.131, 0.126, 0.103, black, leather);
    for (let i = 0; i < 4; i++)
      group([-0.501 + i * 0.168, 0, 0.196], [0, 0.347 * i - 0.53, 0], () => {
        oval(0, 0.064, 0.079, 0.062, 0.072, 0.151, black, leather);
        oval(0, 0.199, 0, 0.073, 0.166, 0.089, i > 1 ? 0x564d43 : black, leather);
        for (let j = 0; j < 3; j++) {
          box(0, 0.136 + 0.063 * j, 0.024, 0.152, 0.026, 0.117, iron, rubber, [0.152, 0, 0], 0.01);
          box(0.046, 0.138 + 0.063 * j, 0.082, 0.037, 0.018, 0.012, steel, metal, [0.152, 0, 0], 0.003);
        }
        oval(0, 0.315, 0, 0.071, 0.025, 0.077, iron, rubber);
        oval(0, 0.331, 0, 0.061, 0.013, 0.061, 0x090b0e, rubber);
      });
    for (const dx of [-0.108, 0.108])
      for (const dz of [-0.107, 0.107]) {
        const x = 0.514 + dx,
          z = 0.384 + dz;
        box(x, 0.045, z, 0.051, 0.031, 0.042, iron, metal, [], 0.007);
        rod([x - 0.018, 0.023, z], [x + 0.018, 0.023, z], 0.023, black, rubber, 12);
      }
    rod([0.514, 0.036, 0.384], [0.514, 0.066, 0.384], 0.157, black, rubber, 18);
    rod([0.514, 0.036, 0.384], [0.514, 0.391, 0.384], 0.154, red, lacquer, 18);
    rod([0.514, 0.351, 0.384], [0.514, 0.462, 0.384], 0.162, black, rubber, 18);
    box(0.511, 0.472, 0.382, 0.261, 0.063, 0.082, iron, metal, [], 0.017);
    pipe(
      [
        [0.483, 0.364, 0.49],
        [0.352, 0.362, 0.566],
        [0.201, 0.143, 0.62],
        [0.128, 0.062, 0.643],
        [-0.096, 0.05, 0.59],
        [-0.279, 0.072, 0.419],
      ],
      0.034,
      black,
      rubber,
      15,
    );
  });
  m.group([wallOffset / 2, 0, 0], [], () => {
    // Coil the yellow extension lead onto a low stand beside the jamb.
    for (const x of [1.54, 1.778]) {
      pipe(
        [
          [x, 0.013, -3.089],
          [x, 0.049, -3.149],
          [x, 0.443, -3.166],
          [x, 0.496, -3.121],
          [x, 0.405, -3.074],
        ],
        0.012,
        steel,
        metal,
        11,
      );
    }
    pipe(
      Array.from({ length: 171 }, (_, i) => {
        const a = (i * TAU) / 24;
        return [
          1.657 + 0.199 * Math.cos(a),
          0.239 + 0.184 * Math.sin(a),
          -3.151 + 0.00081 * i + 0.009 * Math.cos(a * 3),
        ];
      }),
      0.011,
      0xe7a227,
      rubber,
      186,
    );
    pipe(
      [
        [1.681, 0.237, -3.046],
        [1.528, 0.064, -2.908],
        [1.739, 0.025, -2.731],
        [1.894, 0.124, -2.564],
      ],
      0.009,
      0xe7a227,
      rubber,
    );
    box(1.736, 1.29, -3.258, 0.267, 0.393, 0.127, iron, metal, [], 0.019);
    box(1.737, 1.29, -3.18, 0.212, 0.349, 0.041, 0x706d66, metal);
    pipe(
      [
        [1.738, 1.431, -3.226],
        [1.724, 1.708, -3.202],
        [1.719, 2.222, -3.279],
      ],
      0.013,
      iron,
    );
    for (const z of [-2.79, -2.254]) {
      rod([1.718, 0.026, z], [1.718, 0.445, z], 0.212, 0x394536, rubber, 16);
      rod([1.718, 0.423, z], [1.718, 0.464, z], 0.223, iron, rubber, 16);
    }
  });
}

export function buildWorkshop(draft = false, drawNotes, furnish, outdoors = true) {
  const m = createModel(draft);
  framing(m);
  rearWall(m);
  overhead(m);
  bench(m, drawNotes);
  gear(m);
  m.group([wallOffset, 0, 0], [], () => chair(m));
  bikes(m, wallOffset);
  furnish?.(m);
  if (outdoors) neighborhood(m);
  return m.finish();
}
