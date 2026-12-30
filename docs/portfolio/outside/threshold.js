import { paint } from "../../web/model.js";

// The silhouette across the threshold shares the garage's baked lighting.
// The articulated model and its interior are loaded only after stepping out.
export function camper(m) {
  const { box, rod, group, oval } = m;
  const white = 0xebe5d8,
    chrome = 0xa39f92,
    trim = 0x252532;
  const { metal, lacquer, rubber, porch } = paint;
  group([-0.535, -0.019, -16.64], [0, -0.161, 0], () => {
    box(0, 1.814, -1.04, 2.416, 2.774, 5.273, white, lacquer, [], 0.042);
    box(0, 0.721, 2.417, 1.989, 0.864, 2.488, white, lacquer, [], 0.09);
    box(0, 1.446, 2.071, 1.928, 1.203, 1.211, white, lacquer, [], 0.079);
    box(0, 1.536, 2.762, 1.887, 0.991, 0.069, 0x151d32, metal, [-0.616, 0, 0]);
    box(0, 2.598, 2.222, 2.408, 1.04, 1.313, white, lacquer, [], 0.096);
    box(0, 2.603, 2.836, 2.421, 1.184, 0.554, white, lacquer, [-0.341, 0, 0], 0.141);
    box(0, 3.311, -0.348, 0.84, 0.275, 1.016, white, lacquer, [], 0.064);
    box(0, 0.491, 3.649, 2.087, 0.207, 0.277, chrome, metal);
    box(0, 0.811, 3.685, 1.229, 0.415, 0.138, trim, metal);
    for (let j = 0; j < 4; j++) box(0, 0.667 + 0.094 * j, 3.774, 1.071, 0.031, 0.022, chrome, metal);
    for (const x of [-1.07, -0.209, 0, 0.209, 1.07])
      oval(x, 3.084, 2.999, 0.145, 0.066, 0.073, 0xffa03c, porch);
    for (const s of [-1, 1]) {
      for (const z of [2.94, -1.51]) rod([0.807 * s, 0.363, z], [1.096 * s, 0.363, z], 0.367, trim, rubber);
      box(0.791 * s, 0.89, 3.688, 0.301, 0.152, 0.082, white, metal);
      box(0.791 * s, 0.701, 3.69, 0.301, 0.141, 0.087, 0xff9c27, porch);
      box(1.202 * s, 2.738, 2.116, 0.061, 0.38, 0.752, trim, metal);
      box(1.222 * s, 2.064, -0.258, 0.041, 0.724, 1.268, trim, metal);
      for (const [y, c] of [
        [1.239, 0x7a3e42],
        [1.321, 0x26325a],
      ])
        box(s * 1.224, y, -1.207, 0.029, 0.072, 4.454, c);
    }
  });
  const points = Array.from({ length: 19 }, (_, i) => [
    -5.4 + i * 0.6,
    3.521 - 0.799 * Math.sin((i * Math.PI) / 18),
    -10.98,
  ]);
  for (let i = 1; i < points.length; i++) {
    const [x, y, z] = points[i];
    rod(points[i - 1], points[i], 0.018, trim, metal);
    rod([x, y, z], [x, y - 0.084, z], 0.019, trim);
    oval(x, y - 0.113, z, 0.083, 0.095, 0.083, 0xffdca6, porch);
  }
}
