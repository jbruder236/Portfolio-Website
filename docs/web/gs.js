// GS1150ES. Dimensions estimated from period bodywork and the existing
// garage frame. +Z is forward. Each moving part also fits a single race mesh.
import { PI, TAU, paint, vec } from "./model.js";
import { clearScreen } from "./tourer.js";

const { metal, rubber, lacquer, reflector, glass, leather } = paint;
const black = 0x181a20,
  iron = 0x45434a,
  chrome = 0xe5e2d8,
  alloy = 0xa0a2a8,
  white = 0xf4f2e8,
  red = 0xd61e2d;
const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

function exhaust(m) {
  const { rod, pipe, surface } = m;
  for (const s of [-1, 1]) {
    // Four black headers sweep around the cradle. Each pair converges
    // under the sump into a shallow cone and a hollow, rolled end cap.
    for (const port of [0.052, 0.148]) {
      const x = s * port,
        mid = port < 0.1 ? 0.058 : 0.139;
      const col = 0x26242a;
      pipe(
        [
          [x, 0.632, 0.397],
          [x, 0.627, 0.427],
          [s * mid, 0.555, 0.456],
          [s * mid, 0.365, 0.408],
          [s * mid, 0.219, 0.361],
          [s * mid, 0.153, 0.278],
          [s * mid, 0.137, 0.171],
          [s * 0.114, 0.139, -0.035],
        ],
        0.021,
        col,
        metal,
        21,
      );
      rod([x, 0.632, 0.405], [x, 0.631, 0.416], 0.027, 0x776450, metal, 13);
    }
    pipe(
      [
        [s * 0.111, 0.14, 0.052],
        [s * 0.136, 0.142, -0.061],
        [s * 0.174, 0.189, -0.184],
        [s * 0.197, 0.222, -0.327],
      ],
      0.034,
      0x2c2b30,
      metal,
      12,
    );
    const start = vec(s * 0.192, 0.209, -0.262),
      end = vec(s * 0.216, 0.345, -0.904);
    const axis = end.clone().sub(start).normalize(),
      right = axis
        .clone()
        .cross(vec(0, 1, 0))
        .normalize(),
      up = right.clone().cross(axis);
    const along = (t) => start.clone().lerp(end, t);
    const wall = [
      [0, 0.032],
      [0.068, 0.035],
      [0.357, 0.043],
      [0.461, 0.051],
      [0.961, 0.06],
      [0.994, 0.058],
      [1, 0.054],
      [1, 0.028],
      [0.966, 0.028],
    ];
    surface(
      23,
      wall.length - 1,
      (u, v) => {
        const [t, r] = wall[Math.round(v * (wall.length - 1))];
        return along(t)
          .addScaledVector(right, r * Math.cos(TAU * u))
          .addScaledVector(up, r * Math.sin(TAU * u))
          .toArray();
      },
      0x313138,
      metal,
    );
    for (const [a, b, r] of [
      [0.081, 0.102, 0.038],
      [0.454, 0.47, 0.052],
      [0.982, 0.993, 0.059],
      [1, 1.004, 0.029],
    ])
      rod(along(a), along(b), r, iron, metal, 24);
    rod(along(1.002), along(1.007), 0.023, 0x06070a, rubber, 18);
    const peg = [s * 0.2, 0.39, -0.546];
    const mid = [s * 0.188, 0.472, -0.393];
    const inner = [s * 0.19, 0.355, -0.244];
    rod(peg, along(0.49), 0.013, iron);
    rod(peg, mid, 0.014, alloy, metal, 6);
    rod(mid, inner, 0.016, chrome, metal, 7);
    rod(inner, peg, 0.015, alloy, metal, 7);
    rod(mid, [s * 0.184, 0.573, -0.359], 0.019, alloy, metal, 6);
    for (const d of [0.33, 0.71]) rod(mid, mix(inner, peg, d), 0.008, alloy, metal, 6);
    rod(peg, [s * 0.236, 0.452, -0.628], 0.014, chrome);
    rod(peg, [s * 0.223, 0.39, -0.546], 0.009, black, metal, 6);
  }
}

// Panels wrap the rails beneath the seat. Trapezoidal louvers lean
// forward with the tank and step back inside a recessed flange.
function sideCover(m, c, s) {
  const { surface, pipe, rod } = m;
  const stations = [
    [-0.975, 0.881, 0.915, 0.12],
    [-0.89, 0.823, 0.936, 0.172],
    [-0.828, 0.802, 0.926, 0.183],
    [-0.604, 0.745, 0.873, 0.186],
    [-0.578, 0.738, 0.865, 0.186],
    [-0.55, 0.657, 0.858, 0.185],
    [-0.469, 0.639, 0.835, 0.19],
    [-0.31, 0.635, 0.821, 0.192],
    [-0.17, 0.635, 0.812, 0.198],
    [-0.044, 0.636, 0.863, 0.202],
    [0.041, 0.638, 0.883, 0.211],
    [0.076, 0.65, 0.9, 0.212],
    [0.214, 0.794, 0.926, 0.197],
  ];
  const profile = [
    [0.127, 0.041],
    [0.026, 0.019],
    [0, 0.009],
    [0.052, 0],
    [0.19, -0.006],
    [0.66, -0.002],
    [0.89, 0],
    [1, 0.007],
    [0.965, 0.021],
    [0.872, 0.042],
  ];
  surface(
    stations.length - 1,
    profile.length - 1,
    (u, v) => {
      const [z, lo, hi, w] = stations[Math.round(u * (stations.length - 1))];
      const [h, x] = profile[Math.round(v * (profile.length - 1))];
      return [s * (w - x), lo + (hi - lo) * h, z];
    },
    c,
    lacquer,
  );
  const lower = (u, v, d = 0) => [
    s * (0.179 + d),
    0.53 + 0.115 * v,
    -0.267 - 0.124 * v + u * (0.116 + 0.113 * v),
  ];
  surface(1, 1, lower, 0x222226, rubber);
  for (let i = 1; i <= 6; i++) rod(lower(0.04, i / 7), lower(0.97, i / 7), 0.005, iron, rubber, 6);
  const intake = (u, v) => [
    s * (0.211 + 0.014 * u + 0.007 * v),
    0.671 + 0.114 * v,
    -0.119 + 0.094 * v + u * (0.101 + 0.029 * v),
  ];
  surface(2, 1, intake, black, rubber);
  for (let i = 1; i < 7; i++) rod(intake(0.053, i / 7), intake(0.94, i / 7), 0.004, iron, rubber, 5);
  pipe(
    [
      [s * 0.199, 0.68, -0.516],
      [s * 0.201, 0.677, -0.36],
      [s * 0.206, 0.676, -0.183],
    ],
    0.0034,
    white,
    lacquer,
    5,
  );
  pipe(
    [
      [s * 0.188, 0.849, -0.858],
      [s * 0.191, 0.819, -0.74],
      [s * 0.191, 0.787, -0.596],
    ],
    0.0037,
    red,
    lacquer,
    6,
  );
}

function saddle(m) {
  const { shell, pipe } = m;
  const seat = shell(
    [
      [-0.979, 0.934, 0.091, 0.019],
      [-0.91, 0.95, 0.146, 0.049],
      [-0.765, 0.926, 0.176, 0.06],
      [-0.639, 0.901, 0.18, 0.053],
      [-0.582, 0.892, 0.18, 0.056],
      [-0.542, 0.871, 0.179, 0.051],
      [-0.462, 0.833, 0.176, 0.05],
      [-0.35, 0.818, 0.168, 0.043],
      [-0.232, 0.812, 0.159, 0.039],
      [-0.155, 0.821, 0.156, 0.046],
      [-0.089, 0.865, 0.119, 0.029],
      [-0.056, 0.873, 0.048, 0.013],
    ],
    0x202128,
    leather,
    0.59,
    28,
  );
  // Stitched piping and the passenger strap track the molded vinyl.
  for (const a of [0.581, PI - 0.581])
    pipe(
      path(27, (t) => seat(a, t)),
      0.0027,
      0x38383c,
      leather,
      29,
    );
  for (const t of [0.39, 0.411])
    pipe(
      path(16, (u) => seat(PI * u, t)),
      0.0036,
      black,
      leather,
      18,
    );
  m.surface(
    16,
    1,
    (u, v) => {
      const [x, y, z] = seat(PI * u, 0.39 + 0.021 * v);
      return [x * 1.015, y + 0.003, z];
    },
    0x14161a,
    leather,
  );
}

function tank(m, c) {
  const { shell, rod, ring, surface } = m;
  const section = shell(
    [
      [-0.176, 0.848, 0.031, 0.012],
      [-0.109, 0.854, 0.145, 0.055],
      [-0.012, 0.888, 0.188, 0.083, 0.093],
      [0.088, 0.927, 0.219, 0.088, 0.134],
      [0.205, 0.933, 0.228, 0.092, 0.147],
      [0.334, 0.92, 0.22, 0.098, 0.139],
      [0.396, 0.912, 0.155, 0.084, 0.122],
      [0.433, 0.901, 0.085, 0.061, 0.095],
      [0.448, 0.889, 0.038, 0.009],
    ],
    c,
    lacquer,
    0.7,
    32,
  );
  for (const s of [-1, 1]) {
    function patch(u, v) {
      const t = 0.272 + 0.545 * u;
      const lower = 0.402 - 0.938 * Math.sin(u * 1.913);
      const a = lower + (0.038 + 0.351 * (1 - u) + 0.73 * Math.sin(u * 2.001)) * v;
      const [x, y, z] = section(a, t);
      return [s * (x + 0.003), y + 0.004 * Math.sin(a), z];
    }
    // Scalloped white inset and a hairline border that follows its arc.
    surface(21, 9, (u, v) => patch(u, v), white, lacquer);
    for (const v of [-0.064, 1.06])
      m.pipe(
        path(22, (u) => patch(u, v)),
        0.003,
        red,
        lacquer,
        22,
      );
    for (const d of [-0.013, 0.185]) {
      surface(
        7,
        3,
        (u, v) => {
          const a = d + 0.107 * v,
            t = 0.151 + 0.099 * u;
          const [x, y, z] = section(a, t);
          return [s * (x + 0.003), y + 0.003 * Math.sin(a), z];
        },
        black,
        rubber,
      );
    }
  }
  rod([0, 1.016, 0.198], [0, 1.028, 0.198], 0.061, 0x2b2b31, rubber, 28);
  rod([0, 1.024, 0.198], [0, 1.03, 0.198], 0.048, chrome, metal, 24);
  ring(0, 1.031, 0.198, 0.03, 0.003, iron, metal, [PI / 2, 0, 0]);
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7,
      x = 0.042 * Math.cos(a),
      z = 0.198 + 0.042 * Math.sin(a);
    rod([x, 1.03, z], [x, 1.033, z], 0.003, black, metal, 6);
  }
  m.box(0, 1.033, 0.198, 0.015, 0.004, 0.025, iron, metal, [], 0.0015);
}

// Side lettering follows the white band around the nose, on both sides.
// Small filled strokes keep it independent of fonts and atlas resolution.
function wordmark(m, side, paintPoint) {
  const shapes = {
    S: [[0.95, 0.83, 0.13, 0.83, 0.13, 0.56, 0.88, 0.45, 0.88, 0.14, 0.055, 0.14]],
    U: [[0.14, 0.95, 0.14, 0.25, 0.28, 0.14, 0.72, 0.14, 0.86, 0.25, 0.86, 0.95]],
    Z: [[0.04, 0.85, 0.875, 0.85, 0.12, 0.136, 0.955, 0.136]],
    K: [
      [0.14, 0.99, 0.14, 0.008],
      [0.862, 0.968, 0.16, 0.485, 0.93, 0.065],
    ],
    I: [[0.5, 0.98, 0.5, 0.02]],
  };
  let start = 0;
  for (const letter of "SUZUKI") {
    const w = letter === "I" ? 0.036 : 1;
    for (const line of shapes[letter]) {
      for (let j = 0; j < line.length - 3; j += 2) {
        const [x0, y0, x1, y1] = line.slice(j, j + 4),
          a = Math.atan2(y1 - y0, x1 - x0);
        const dx = Math.sin(a) * 0.14,
          dy = -Math.cos(a) * 0.14;
        m.surface(
          2,
          1,
          (u, v) => {
            const f = u * 1.14 - 0.07;
            const x = x0 + (x1 - x0) * f + dx * (2 * v - 1);
            const y = y0 + (y1 - y0) * f + dy * (2 * v - 1);
            const t = 0.5 - side * ((x + start - (1 - w) * 0.5) / 6.69 - 0.5) * 0.47;
            return paintPoint(t, 0.358 + 0.388 * y, 0.003);
          },
          0x111821,
          lacquer,
        );
      }
    }
    start += 1.22;
  }
}

function shield(u, v) {
  const a = 2 * u - 1;
  const w = 0.171 + 0.018 * Math.sin(v * 2.76);
  return [
    a * w,
    1.021 + 0.201 * v + 0.04 * a * a - 0.084 * v * a * a,
    0.77 - 0.237 * v - 0.199 * a * a - 0.032 * v * a * a + 0.029 * Math.sin(PI * v),
  ];
}
export const gsScreen = () => clearScreen(shield, "GS1150ES");

function fairing(m, c) {
  const { rod, surface, ring, pipe, shell, box } = m;
  // Nose, flanged reflector and a shallow domed lens over vertical ribs.
  shell(
    [
      [0.517, 0.917, 0.061, 0.081, 0.108],
      [0.628, 0.929, 0.174, 0.101, 0.14],
      [0.735, 0.926, 0.158, 0.102, 0.126],
      [0.784, 0.918, 0.121, 0.095, 0.107],
      [0.811, 0.916, 0.099, 0.096, 0.094],
      [0.815, 0.915, 0.087, 0.084, 0.08],
    ],
    c,
    lacquer,
    0.88,
    30,
  );
  rod([0, 0.914, 0.792], [0, 0.914, 0.817], 0.103, black, rubber, 34);
  ring(0, 0.914, 0.818, 0.094, 0.007, chrome, metal, [], TAU, 42);
  const lens = (u, v) => {
    const a = TAU * u,
      r = 0.09 * v;
    return [r * Math.cos(a), 0.914 + r * Math.sin(a), 0.817 + 0.016 * (1 - v * v)];
  };
  surface(32, 7, lens, 0xfff2d8, reflector);
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.0135,
      span = Math.sqrt(0.089 ** 2 - x * x);
    pipe(
      path(8, (t) => {
        const y = span * (2 * t - 1);
        return [x, 0.914 + y, 0.8175 + 0.016 * (1 - (x * x + y * y) / 0.09 ** 2)];
      }),
      0.0013,
      i % 2 ? 0xfff5d9 : 0xdedfd3,
      glass,
      8,
    );
  }
  for (const s of [-1, 1]) {
    // Inner and outer edges of the leg shield meet along the leading fold.
    const panel = (u, v, d = 0) => {
      const z = 0.05 + 0.377 * u + v * (0.192 + 0.089 * u) - 0.021 * Math.sin(PI * v);
      const edge = Math.sin(PI * u);
      return [
        s * (0.233 + 0.014 * edge - 0.037 * u ** 2 - 0.016 * v + 0.018 * Math.cos(PI * v * 2.15) + d),
        0.558 - 0.096 * u + 0.037 * u ** 4 + (0.223 + 0.072 * u) * v,
        z,
      ];
    };
    surface(12, 14, panel, c, lacquer);
    for (const edge of [0, 1]) {
      surface(2, 14, (u, v) => panel(edge, v, -0.054 * u), c, lacquer);
      surface(12, 1, (u, v) => panel(u, edge, -0.032 * v), c, lacquer);
      pipe(
        path(13, (t) => panel(edge, t)),
        0.0046,
        c,
        lacquer,
        13,
      );
    }
    for (let j = 0; j < 2; j++) {
      surface(6, 3, (u, v) => panel(0.755 + u * 0.213, 0.114 + j * 0.275 + v * 0.207, 0.002), black, rubber);
      for (let l = 1; l <= 3; l++)
        pipe(
          path(5, (u) => panel(0.762 + u * 0.201, 0.114 + j * 0.275 + l * 0.052, 0.004)),
          0.004,
          iron,
          rubber,
          5,
        );
    }
    // A long white swoosh wraps from the tank seam to the round light.
    const flank = (u, v, d = 0) => {
      const x =
        0.19 +
        0.033 * Math.min(1, u * 6) +
        0.022 * Math.sin(PI * u) -
        0.102 * u ** 4 +
        0.012 * Math.sin(PI * v);
      const z = 0.183 + 0.598 * u + 0.037 * v * (1 - u);
      const y = 0.781 + 0.013 * u + 0.017 * Math.sin(PI * u);
      const w = 0.006 + 0.121 * Math.sin(PI * u * 0.846) + 0.041 * u;
      return [s * (x + d), y + v * w, z];
    };
    surface(20, 6, flank, white, lacquer);
    const root = (u, v) => mix(panel(u, 0.999), flank(u, 0), v);
    surface(20, 3, root, c, lacquer);
    const top = (u, v) => {
      const f = flank(u, 1);
      const peak = Math.min(1, Math.max(0, (u - 0.42) * 1.72));
      const shoulder = 0.777 + 0.282 * Math.sin(Math.min(u / 0.828, 1) * 1.571);
      const z = f[2] + v * (0.024 * (1 - peak) - 0.014 * peak);
      const height = Math.max(shoulder, f[1] + 0.005) - 0.05 * peak;
      return [
        s * (Math.abs(f[0]) * (1 - v * 0.192) + 0.006 * Math.sin(v * PI)),
        f[1] + v * (height - f[1]),
        z,
      ];
    };
    surface(20, 5, top, c, lacquer);
    // Keep the white band continuous around the lower edge of the lamp.
    // The inboard ends tuck behind its circular bezel.
    const cheek = (u, v) => mix(flank(1, v), [s * (0.012 + 0.075 * v), 0.812 + 0.099 * v, 0.807], u);
    surface(4, 6, cheek, white, lacquer);
    surface(4, 5, (u, v) => mix(top(1, v), [s * 0.087, 0.909 + 0.083 * v, 0.806 - 0.022 * v], u), c, lacquer);
    surface(
      4,
      3,
      (u, v) => mix(root(1, v), [s * 0.021, 0.816 - 0.004 * v, 0.712 + 0.095 * v], u),
      c,
      lacquer,
    );
    for (const v of [0, 1]) rod(cheek(0, v), cheek(1, v), 0.004, red, lacquer);
    surface(
      4,
      3,
      (u, v) => mix(panel(1 - u * 0.12, 1 - v * 0.32), [s * 0.129, 0.806 - 0.078 * v, 0.707 - 0.041 * u], v),
      c,
      lacquer,
    );
    // The scallop terminates against a folded lip beside the tank.
    surface(
      10,
      2,
      (u, v) => {
        const [x, y, z] = top(0.521 * u, 1);
        return [x - s * v * 0.025, y - v * 0.024, z];
      },
      c,
      lacquer,
    );
    // Leave room at the back of the fairing for the swept handlebars.
    surface(
      12,
      3,
      (u, v) => mix(top(0.522 + 0.478 * u, 1), shield(0.5 + s * (1 - u) * 0.5, 0), v),
      c,
      lacquer,
    );
    for (const f of [0, 1]) {
      pipe(
        path(20, (t) => flank(t, f, 0.002)),
        0.004,
        red,
        lacquer,
        22,
      );
      pipe(
        path(20, (t) => flank(t, f ? 0.941 : 0.067, 0.001)),
        0.002,
        0x151d38,
        lacquer,
        22,
      );
    }
    wordmark(m, s, flank);
    rod([s * 0.178, 0.836, 0.708], [s * 0.305, 0.826, 0.708], 0.015, black, rubber, 12);
    box(s * 0.3, 0.825, 0.709, 0.104, 0.058, 0.085, black, rubber, [], 0.02);
    box(s * 0.3, 0.825, 0.749, 0.093, 0.047, 0.024, 0xff9118, reflector, [], 0.011);
    for (const x of [0.264, 0.336])
      rod([s * x, 0.825, 0.758], [s * x, 0.825, 0.762], 0.0037, alloy, metal, 7);
    // Fairing-mounted mirrors and their detachable rubber boots.
    const mount = shield((1 + s) * 0.5, 0.025);
    pipe([mount, [s * 0.231, 1.065, 0.598], [s * 0.326, 1.157, 0.543]], 0.014, black);
    rod(mount, [s * 0.221, 1.068, 0.606], 0.023, black, rubber);
    m.group([s * 0.357, 1.17, 0.517], [0.12, -s * 0.274, s * 0.073], () => {
      box(0, 0, 0, 0.139, 0.093, 0.048, black, rubber, [], 0.02);
      box(0, 0, -0.022, 0.12, 0.077, 0.012, 0x94a1ad, glass, [], 0.006);
      box(0, -0.05, 0, 0.039, 0.014, 0.035, black, rubber, [], 0.006);
    });
    // The panel bolts to the same two frame points on either side.
    rod([s * 0.221, 0.677, 0.24], [s * 0.164, 0.704, 0.195], 0.007, alloy);
    rod([s * 0.207, 0.89, 0.585], [s * 0.109, 0.796, 0.514], 0.009, iron);
    pipe(
      path(9, (v) => shield((s + 1) / 2, v)),
      0.0031,
      iron,
      rubber,
      10,
    );
  }
  for (const f of [0, 1])
    pipe(
      path(22, (t) => shield(t, f)),
      f ? 0.0032 : 0.008,
      f ? iron : black,
      rubber,
      23,
    );
  for (let i = -3; i <= 3; i++) {
    const p = shield(0.5 + 0.154 * i, 0);
    rod(p, [p[0], p[1], p[2] + 0.0093], 0.0049, alloy, metal, 6);
  }
}

function fender(m, c) {
  const { surface, pipe, box } = m;
  const guard = (u, v) => {
    const b = 2 * u - 1,
      r = 0.338 - 0.038 * b * b;
    const a = -1.013 + 2.347 * v + 0.153 * b * b * (1 - 2 * v);
    return [0.082 * b, 0.302 + r * Math.cos(a), 0.751 - r * Math.sin(a)];
  };
  surface(16, 21, guard, c, lacquer);
  for (const edge of [0, 1]) {
    pipe(
      path(16, (u) => guard(u, edge)),
      0.0036,
      c,
      lacquer,
      17,
    );
    pipe(
      path(20, (v) => guard(edge, v)),
      0.004,
      c,
      lacquer,
      21,
    );
    const x = (2 * edge - 1) * 0.085;
    box(x, 0.577, 0.612, 0.016, 0.097, 0.055, black, rubber, [-0.381, 0, 0], 0.006);
  }
}

export const panels = [
  { build: exhaust, offset: [0, -0.079, 0.118], delay: 0 },
  { build: fender, offset: [0, 0.153, 0.134], delay: 0.087, steers: true },
  ...[-1, 1].map((s) => ({
    build: (m, c) => sideCover(m, c, s),
    offset: [s * 0.307, 0.038, -0.003],
    delay: 0.151,
  })),
  { build: tank, offset: [0, 0.329, 0.014], delay: 0.293 },
  { build: saddle, offset: [0, 0.287, -0.17], delay: 0.387 },
  { build: fairing, offset: [0, 0.154, 0.337], delay: 0.502, shield: true },
];
