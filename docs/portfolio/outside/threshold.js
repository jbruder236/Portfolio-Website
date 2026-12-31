import { lot, threshold } from "../../web/street.js";
import { paint } from "../../web/model.js";

// A small closed shell seen through the doorway. It follows the same
// cross-sections as the articulated coach, without loading the furniture.
export function camper(m) {
  const { box, rod, group, oval, shell, surface, pipe } = m;
  const white = 0xebe5d8,
    chrome = 0xa8a9ab,
    trim = 0x20202a;
  const { metal, lacquer, rubber, porch } = paint;
  const [x, z, angle] = lot.rv;
  threshold(m, () =>
    group([x, -0.016, z], [0, angle, 0], () => {
      box(0, 1.814, -1.04, 2.416, 2.774, 5.273, white, lacquer, [], 0.042);
      shell(
        [
          [1.51, 2.64, 1.21, 0.546, 0.546],
          [2.695, 2.64, 1.21, 0.546, 0.546],
          [2.88, 2.64, 1.21, 0.526, 0.546],
          [3.035, 2.591, 1.21, 0.396, 0.495],
          [3.201, 2.478, 1.21, 0.207, 0.342],
          [3.275, 2.393, 1.19, 0.156, 0.134],
          [3.291, 2.41, 1.154, 0.066, 0.059],
        ],
        white,
        lacquer,
        0.113,
        32,
      );
      box(0, 3.311, -0.348, 0.84, 0.275, 1.016, white, lacquer);
      box(0, 2.123, 3.157, 2.406, 0.046, 0.056, chrome, metal);
      for (const x of [-1.074, -0.209, 0, 0.209, 1.074]) {
        box(x, 3.113, 2.974, 0.154, 0.071, 0.069, trim, metal, [-0.49, 0, 0]);
        box(x, 3.126, 3.011, 0.139, 0.056, 0.059, 0xfd932d, porch, [-0.5, 0, 0]);
      }

      box(0, 0.771, 2.569, 1.986, 0.829, 2.11, white, lacquer, [], 0.069);
      box(0, 1.56, 1.94, 1.971, 0.93, 0.895, white, lacquer, [], 0.047);
      box(0, 2.018, 1.962, 1.997, 0.097, 0.884, white, lacquer);
      box(0, 1.132, 3.278, 1.926, 0.124, 0.702, white, lacquer, [0.154, 0, 0], 0.043);
      // The wiper blades lie on the same crown as the glass.
      group([0, 1.575, 2.741], [-0.676, 0, 0], () => {
        const glass = (u, v, h = 0) => [
          (u - 0.5) * 1.764,
          (v - 0.5) * 1.03,
          0.022 + 0.055 * (1 - ((u - 0.5) * 1.884) ** 2) + h,
        ];
        surface(16, 5, (u, v) => glass(u, v), 0x162139, paint.windshield);
        for (const s of [-1, 1]) {
          rod([0.949 * s, -0.556, 0], [0.949 * s, 0.558, 0], 0.073, white, lacquer, 10);
          rod([0.895 * s, -0.526, 0.02], [0.895 * s, 0.526, 0.02], 0.035, trim, rubber, 8);
          pipe(
            [0, 0.25, 0.5, 0.75, 1].map((u) => glass(u, s < 0 ? 0 : 1)),
            0.027,
            trim,
            rubber,
            9,
          );
          const u = s === -1 ? 0.066 : 0.532;
          pipe(
            [0.0, 0.21, 0.421].map((t) => glass(u + t, 0.089 - t * 0.126, 0.012)),
            0.012,
            trim,
            rubber,
            4,
          );
        }
      });
      box(0, 0.808, 3.631, 1.969, 0.536, 0.157, chrome, metal);
      box(0, 0.802, 3.718, 1.16, 0.47, 0.035, trim, rubber);
      for (let j = 0; j < 4; j++) box(0, 0.64 + 0.105 * j, 3.752, 1.145, 0.036, 0.061, chrome, metal);
      for (let j = -7; j <= 7; j++) box(0.075 * j, 0.821, 3.748, 0.017, 0.412, 0.034, 0x595254, metal);
      oval(0, 0.816, 3.789, 0.126, 0.059, 0.028, chrome, metal);
      oval(0, 0.816, 3.811, 0.108, 0.048, 0.026, 0x152e5b, lacquer);
      box(0, 0.474, 3.667, 2.006, 0.219, 0.276, chrome, metal, [], 0.046);
      box(0, 0.568, 3.744, 2.011, 0.049, 0.15, trim, rubber);
      box(0, 0.321, 3.674, 1.951, 0.124, 0.185, 0x454752, rubber);
      box(0, 0.459, 3.813, 0.348, 0.129, 0.013, 0xe8decc, metal);

      for (const s of [-1, 1]) {
        for (const z of [2.931, -1.51]) {
          rod([0.785 * s, 0.38, z], [1.023 * s, 0.38, z], 0.381, trim, rubber, 20);
          rod([1.014 * s, 0.38, z], [1.052 * s, 0.38, z], 0.223, chrome, metal, 16);
          rod([1.047 * s, 0.38, z], [1.06 * s, 0.38, z], 0.092, 0x838496, metal, 10);
        }
        box(0.781 * s, 0.817, 3.716, 0.379, 0.439, 0.062, trim, rubber);
        box(0.781 * s, 0.899, 3.738, 0.329, 0.216, 0.053, 0xffefd3, paint.reflector);
        box(0.781 * s, 0.679, 3.738, 0.329, 0.113, 0.053, 0xff951a, paint.reflector);
        box(0.976 * s, 0.846, 3.6, 0.081, 0.284, 0.226, 0xf08423, paint.reflector);
        for (const y of [1.261, 1.603])
          rod([0.961 * s, y, 2.594], [1.235 * s, y, 2.831], 0.024, trim, metal, 7);
        box(s * 1.255, 1.447, 2.82, 0.181, 0.428, 0.154, trim, rubber, [], 0.046);
        box(0.981 * s, 1.602, 2.035, 0.036, 0.736, 0.622, 0x172333, paint.glass);
        box(1.202 * s, 2.738, 2.116, 0.061, 0.38, 0.752, trim, metal);
        box(1.222 * s, 2.064, -0.258, 0.041, 0.724, 1.268, trim, metal);
        for (const [y, c] of [
          [1.239, 0x7a3e42],
          [1.321, 0x26325a],
        ])
          box(s * 1.224, y, -1.207, 0.029, 0.072, 4.454, c);
      }
    }),
  );
}
