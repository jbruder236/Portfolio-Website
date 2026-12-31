import { PI, TAU, paint } from "./model.js";

const { metal, rubber, glass, lacquer, cloth } = paint;
const steel = 0x95979e,
  iron = 0x404149,
  black = 0x15161b;

// Shared by the spare helmets on the workshop shelf and the four riders.
// Follow horizontal slices from the chin to the crown. The visor, vents
// and paint stripes use the same profile as the shell beneath them.
export function helmet(m, color, stripe, worn = false, peak = false) {
  const { rod, pipe, surface, box } = m;
  // Height, half width, forward and rearward edges.
  const rings = [
    [-0.131, 0.097, 0.121, -0.092],
    [-0.123, 0.117, 0.174, -0.103],
    [-0.099, 0.124, 0.196, -0.132],
    [-0.066, 0.134, 0.191, -0.151],
    [-0.044, 0.138, 0.174, -0.161],
    [0.021, 0.142, 0.168, -0.166],
    [0.076, 0.133, 0.151, -0.149],
    [0.109, 0.111, 0.12, -0.124],
    [0.135, 0.08, 0.083, -0.091],
    [0.15, 0.041, 0.041, -0.049],
    [0.155, 0.001, 0.001, -0.001],
  ];
  const section = (a, t, d = 0) => {
    const i = Math.min(rings.length - 2, Math.floor(t));
    const [y, w, f, b] = rings[i].map((x, j) => x + (rings[i + 1][j] - x) * (t - i));
    return [(w + d) * Math.sin(a), y + d * (t - 5) * 0.2, (f + b) * 0.5 + ((f - b) * 0.5 + d) * Math.cos(a)];
  };
  surface(28, 10, (u, v) => section(u * TAU, v * 10), color, lacquer);
  const shield = (u, v) => {
    const q = 2 * u - 1;
    const a = q * (1.487 - 0.119 * v);
    return section(a, 3.68 + 2.397 * v + 0.438 * q * q * (1 - v), 0.0079);
  };
  surface(26, 7, shield, 0x162535, glass);
  surface(26, 1, (u, v) => section(u * TAU, 0.09 + 0.27 * v, 0.002), black, rubber);
  for (const v of [0, 1]) {
    pipe(
      Array.from({ length: 17 }, (_, i) => shield(i / 16, v)),
      0.0049,
      black,
      rubber,
      20,
    );
  }
  for (const s of [-1, 1]) {
    rod([s * 0.131, 0.019, 0.029], [s * 0.152, 0.019, 0.029], 0.022, black, rubber, 13);
    rod([s * 0.151, 0.019, 0.029], [s * 0.154, 0.019, 0.029], 0.011, steel, metal, 8);
    if (!m.draft) {
      surface(
        4,
        12,
        (u, v) => section(s * (PI - 0.236 - 0.194 * u - 0.127 * v), 0.45 + v * 9.54, 0.003),
        stripe,
        lacquer,
      );
      surface(
        4,
        8,
        (u, v) => section(s * (0.213 + 0.185 * u + 0.154 * v), 6.72 + v * 3.27, 0.0025),
        stripe,
        lacquer,
      );
      surface(
        9,
        3,
        (u, v) => section(s * (1.662 + 0.919 * u), 2.67 + 1.09 * u + 0.417 * v, 0.003),
        stripe,
        lacquer,
      );
      surface(
        7,
        2,
        (u, v) => section(s * (0.582 + 0.55 * u), 2.41 + u * 0.759 + v * 0.185, 0.0027),
        iron,
        rubber,
      );
    }
    if (!worn)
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
  }
  box(0, -0.087, 0.193, 0.078, 0.036, 0.016, black, rubber, [-0.096, 0, 0], 0.006);
  for (const y of [-0.079, -0.088, -0.097]) box(0, y, 0.201, 0.062, 0.003, 0.002, iron, metal);
  if (peak) {
    surface(
      18,
      7,
      (u, v) => {
        const s = 2 * u - 1;
        return [
          s * (0.115 + 0.018 * v),
          0.104 - 0.039 * s * s - 0.029 * v + 0.026 * Math.sin(PI * v),
          0.056 + 0.183 * v - 0.052 * s * s,
        ];
      },
      color,
      lacquer,
    );
    for (const s of [-1, 1])
      pipe(
        [
          [s * 0.144, 0.017, 0.029],
          [s * 0.123, 0.074, 0.079],
          [s * 0.117, 0.072, 0.141],
          [s * 0.131, 0.038, 0.185],
        ],
        0.007,
        color,
        lacquer,
        11,
      );
  }
  if (worn) {
    surface(10, 2, (u, v) => section(PI + (0.5 - u) * 0.623, 2.89 + 0.494 * v, 0.0035), iron, rubber);
    for (const s of [-1, 1]) {
      surface(6, 3, (u, v) => section(s * (0.671 + 0.259 * u), 6.708 + 0.56 * v, 0.0035), black, rubber);
      surface(6, 3, (u, v) => section(s * (2.277 + 0.45 * u), 6.43 + 0.34 * v, 0.003), iron, rubber);
    }
  }
}
