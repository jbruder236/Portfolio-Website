import * as T from "./vendor/three.module.min.js";
import { PI, TAU, paint, randomSequence } from "./model.js";

const iron = 0x444651,
  chrome = 0xc8c8be,
  tire = 0x13141b,
  glass = 0x293957;
const { metal, lacquer, rubber, light } = paint;

// The rectangular sedan and low wedge sit on separate parts of the drive,
// so the garage jamb and mirrors reveal different parts of them on an orbit.
function car(m, coupe) {
  const { box, oval, rod, ring, group, surface, shell } = m;
  const c = coupe ? 0xd61c27 : 0xc6cdd0;
  const length = coupe ? 2.15 : 2.331;
  const width = coupe ? 0.854 : 0.86;
  const rise = coupe ? 0.778 : 0.89;
  for (const side of [-1, 1]) {
    for (const end of [-1, 1])
      group([side * (width - 0.061), 0.322, end * (coupe ? 1.205 : 1.338)], [], () => {
        rod([-0.097, 0, 0], [0.097, 0, 0], 0.322, tire, rubber, 22);
        rod([side * 0.099, 0, 0], [side * 0.114, 0, 0], 0.202, chrome, metal, 22);
        rod([side * 0.111, 0, 0], [side * 0.119, 0, 0], 0.139, iron, metal, 18);
        for (let j = 0; j < 6; j++)
          rod(
            [side * 0.122, 0, 0],
            [side * 0.122, 0.163 * Math.cos((j * TAU) / 6), 0.163 * Math.sin((j * TAU) / 6)],
            0.022,
            chrome,
          );
      });
    box(side * width, 0.54, 0, 0.017, 0.036, length * 1.97, iron, metal);
    rod([side * 0.709, 0.941, 0.705], [side * 0.955, 1.021, 0.839], 0.026, iron);
    oval(side * 0.966, 1.025, 0.845, 0.108, 0.06, 0.108, coupe ? c : iron, metal);
  }
  box(0, 0.534, 0, width * 2, 0.613, 2 * length, c, lacquer, [], 0.091);
  box(0, 0.391, length - 0.012, width * 1.988, 0.179, 0.278, coupe ? c : 0x262832, metal, [], 0.045);
  if (coupe) {
    shell(
      [
        [-2.025, 0.828, 0.117, 0.026],
        [-1.756, 0.821, 0.753, 0.059],
        [-1.101, 0.861, 0.811, 0.061],
        [0.738, 0.845, 0.811, 0.049],
        [2.039, 0.758, 0.793, 0.042],
      ],
      c,
      lacquer,
      0.51,
      14,
    );
    box(0, 0.607, length + 0.007, 1.601, 0.141, 0.045, 0x211c23, metal, [], 0.015);
    box(0, 0.313, length + 0.14, 0.896, 0.098, 0.019, tire);
    for (const s of [-1, 1]) {
      box(0.553 * s, 0.627, length + 0.038, 0.351, 0.098, 0.027, 0xc6bbb3, paint.reflector);
      box(0.549 * s, 0.844, length - 0.251, 0.372, 0.023, 0.38, 0x8d1b22, metal);
      box(0.559 * s, 0.851, length - 0.251, 0.351, 0.021, 0.345, c, lacquer);
      box(0.718 * s, 0.412, length + 0.131, 0.171, 0.054, 0.015, 0xfa7b1a, paint.reflector);
    }
  } else {
    box(0, 0.831, 1.374, 1.701, 0.18, 1.883, c, lacquer, [0.048, 0, 0], 0.052);
    box(0, 0.676, length, 0.606, 0.337, 0.092, chrome, metal);
    box(0, 0.676, length + 0.047, 0.574, 0.309, 0.016, tire);
    for (let i = 0; i < 14; i++)
      box(0.039 * i - 0.255, 0.677, length + 0.058, 0.012, 0.304, 0.007, iron, metal);
    rod([-0.257, 0.531, length + 0.073], [0.263, 0.818, length + 0.073], 0.018, chrome);
    ring(0, 0.674, length + 0.083, 0.071, 0.013, chrome, metal, [], TAU, 16);
    box(0, 0.39, length + 0.134, 0.336, 0.165, 0.02, 0x9d977c, metal);
    for (const s of [-1, 1]) {
      box(s * 0.541, 0.68, length, 0.452, 0.314, 0.079, chrome, metal, [], 0.027);
      box(s * 0.539, 0.679, length + 0.036, 0.404, 0.278, 0.053, 0xe2dbbb, paint.reflector, [], 0.021);
      box(s * 0.811, 0.744, length + 0.027, 0.096, 0.138, 0.083, 0xd3d1cd, paint.reflector, [], 0.012);
      box(s * 0.811, 0.591, length + 0.027, 0.096, 0.141, 0.083, 0xf79029, paint.reflector, [], 0.012);
      for (let j = 0; j < 5; j++)
        box(s * (0.361 + j * 0.079), 0.673, length + 0.063, 0.006, 0.264, 0.009, 0xc7c7b8, metal);
    }
  }
  // Raked windshield and distinct rooflines.
  const top = coupe ? 1.264 : 1.422;
  const front = coupe ? 1.084 : 1.013,
    pitch = coupe ? 0.809 : 0.563;
  const back = coupe ? -1.914 : -1.602;
  const roofBack = coupe ? -0.758 : -1.216;
  const windscreen = (u, v) => [
    (u - 0.5) * (1.565 - 0.161 * v),
    rise + (top - rise) * v,
    front - pitch * v - 0.196 * (u - 0.5) ** 2 + 0.024 * Math.sin(PI * v),
  ];
  surface(16, 6, windscreen, glass, paint.windshield);
  for (const h of [0.03, 0.944])
    m.pipe(
      [0, 0.23, 0.48, 0.78, 1].map((u) => windscreen(u, h)),
      0.012,
      tire,
      rubber,
      10,
    );
  for (const side of [0, 0.445]) {
    rod(windscreen(side + 0.208, 0.033), windscreen(side + 0.331, 0.154), 0.008, tire, rubber);
    m.pipe(
      [
        [0.07, 0.084],
        [0.218, 0.114],
        [0.368, 0.158],
        [0.454, 0.181],
      ].map(([u, v]) => windscreen(u + side, v)),
      0.009,
      tire,
      rubber,
      8,
    );
  }
  if (!coupe) {
    for (const side of [-1, 1]) {
      box(0.758 * side, 0.853, 1.59, 0.031, 0.046, 1.39, c, lacquer, [0.047, 0, 0]);
      box(0.396 * side, 0.508, length + 0.134, 0.58, 0.023, 0.017, chrome, metal);
      box(0.727 * side, 0.323, length + 0.124, 0.13, 0.055, 0.019, 0x5f5949, paint.reflector);
    }
    box(0, 0.297, length + 0.068, 1.527, 0.076, 0.137, iron, rubber);
  }
  box(
    0,
    top,
    (front - pitch + roofBack) * 0.5,
    1.436,
    0.083,
    front - pitch - roofBack + 0.048,
    c,
    lacquer,
    [],
    0.032,
  );
  for (const s of [-1, 1]) {
    const a = [s * 0.765, rise, front - 0.047],
      b = [s * 0.698, top, front - pitch - 0.04];
    rod(a, b, 0.039, c, lacquer);
    rod(b, [s * 0.696, top, roofBack], 0.029, c, lacquer);
    rod([s * 0.696, top, roofBack], [s * 0.774, rise, back], 0.076, c, lacquer);
    surface(
      2,
      3,
      (u, v) => [
        s * (0.765 - v * 0.064),
        rise + v * (top - rise),
        u * (front - pitch * v) + (1 - u) * (back + (roofBack - back) * v),
      ],
      glass,
      paint.glass,
    );
    rod([s * 0.765, rise, -0.285], [s * 0.698, top, -0.285], 0.042, iron);
    rod([0, rise + 0.039, front - 0.016], [s * 0.683, rise + 0.016, front - 0.028], 0.014, iron);
  }
}

// A one-sixteenth scale model on the rear sill doubles as a shortcut
// to the real car. It uses the same closed body as the doorway view.
export function diecast(m) {
  m.group([2.021, 0.899, 2.233], [0, -0.222, 0], () => {
    m.box(0, 0.007, 0, 0.153, 0.015, 0.356, 0x2c2929, paint.timber, [], 0.003);
    m.box(0, 0.016, 0, 0.143, 0.005, 0.347, 0x4d413c, paint.timber);
    m.box(-0.077, 0.008, 0, 0.002, 0.009, 0.083, 0xcead73, metal);
    m.group([0, 0.0185, 0], [], () => car(m, false), 1 / 16);
  });
}

function house(m, x, z, brick) {
  const { box, rod, group } = m;
  group([x, 0, z], [0, brick ? -0.047 : 0.065, 0], () => {
    const height = brick ? 4.723 : 3.264;
    const dark = 0x333746,
      trim = 0xb2babe;
    box(
      0,
      height * 0.5,
      -2.42,
      11,
      height,
      4.84,
      brick ? 0x85574a : 0x8e9697,
      brick ? paint.brick : paint.siding,
    );
    box(0, 0.135, 0.04, 11.022, 0.28, 0.067, 0x696365);
    if (brick) {
      box(-1.929, 3.439, 0.03, 7.206, 2.446, 0.063, 0xa2ada9, paint.siding);
      box(0, 2.219, 0.084, 11.21, 0.072, 0.131, trim);
      box(-3.74, 4.619, -1.01, 0.512, 2.07, 0.586, 0x794b36, paint.brick);
      box(-3.74, 5.67, -1.01, 0.614, 0.147, 0.699, 0x877c77);
    }
    for (const side of [-1, 1])
      box(0, height + 0.49, -2.4 + 1.446 * side, 11.7, 0.163, 3.209, dark, 0, [side * 0.422, 0, 0]);
    box(0, height - 0.107, 0.538, 11.71, 0.141, 0.092, trim);
    for (const s of [-1, 1]) rod([s * 5.427, 0.193, 0.075], [s * 5.427, height, 0.075], 0.068, trim);
    box(0, height - 0.14, 0.253, 11.521, 0.062, 0.536, 0x514c4d);
    for (const i of [-2, -1, 0, 1, 2]) {
      const y = height - 1.347;
      const x = i * 2.084;
      if (i === 1) {
        box(x, 1.153, 0.081, 1.094, 2.291, 0.152, trim);
        box(x, 1.143, 0.164, 0.948, 2.2, 0.032, dark);
        box(x, 1.68, 0.189, 0.715, 0.832, 0.024, 0xeea35b, paint.porch);
        box(x, 0.104, 0.511, 1.69, 0.195, 1.25, 0x777981);
        box(x, 2.49, 0.56, 1.913, 0.133, 1.771, trim);
        for (const side of [-1, 1])
          rod([x + side * 0.761, 0.186, 1.171], [x + side * 0.761, 2.426, 1.171], 0.045, trim, 0);
        box(x - 0.751, 1.926, 0.157, 0.132, 0.275, 0.165, 0xffcc7b, light);
        continue;
      }
      for (const h of brick ? [y, 0.99] : [y]) {
        const w = i === -1 ? 1.67 : 1.042;
        box(x, h, 0.059, w, 1.551, 0.068, trim);
        const warm = brick
          ? (i === -1 && h > 1.2) || (i === 0 && h < 1.2) || (i === -2 && h < 1.2)
          : i === -1 || i === 2;
        box(
          x,
          h,
          0.103,
          w - 0.107,
          1.424,
          0.047,
          warm ? 0xffb165 : 0x253c53,
          warm ? paint.porch : paint.glass,
        );
        for (const off of [-1, 0, 1]) {
          box(x + off * w * 0.254, h, 0.134, 0.021, 1.412, 0.039, 0x605950);
          box(x, h + 0.351 * off, 0.135, w - 0.105, 0.023, 0.039, 0x725c54);
        }
        box(x, h + 0.622, 0.149, w - 0.103, 0.119, 0.064, trim);
        box(x, h - 0.797, 0.107, w + 0.152, 0.074, 0.195, trim);
        if (warm)
          for (const side of [-1, 1]) box(x + side * w * 0.352, h, 0.154, 0.102 * w, 1.4, 0.034, 0x7f5a48);
        if (w < 1.5)
          for (const side of [-1, 1]) box(x + side * 0.702, h, 0.066, 0.303, 1.536, 0.053, 0x273e3b);
      }
    }
  });
}

// Measured in the outdoor scene's metres. Both sides of the door use
// the same parking positions, lamp poles and transform at the sill.
export const lot = {
  volvo: [-1.57, -0.51, 0.42],
  coupe: [-4.54, -1.66, 0.154],
  rv: [2.48, -3.12, -0.27],
  spans: [3.21, -8.38],
  garage: [0.21, 0, 13.482],
  scale: [1.151, 1.216, 1.135],
};
export function park(root, vehicle) {
  const [x, z, yaw] = lot[vehicle];
  root.position.set(x, 0, z);
  root.rotation.y = yaw;
}
export function threshold(m, build) {
  const o = lot.garage.map((p, i) => -p / lot.scale[i]);
  m.group(
    o,
    [],
    build,
    lot.scale.map((f) => 1 / f),
  );
}
export function festoon(t, z) {
  const sag = Math.sin(t * PI);
  return [12 * t - 6, 4.88 - 0.91 * sag, z - 0.36 * sag];
}
export function neighborhood(m) {
  const { group, box, rod, panel, oval } = m;
  const rng = randomSequence(5881);
  threshold(m, () => {
    box(0, -0.084, -0.566, 12, 0.128, 20.34, 0x43424a, paint.road);
    box(0, -0.128, -13.5, 59, 0.161, 5.7, 0x343442, paint.road);
    box(0, -0.212, -11.71, 62, 0.29, 44, 0x293e35, paint.foliage);
    for (const s of [-1, 1]) {
      box(s * 6, 0.017, -0.49, 0.174, 0.115, 20.07, 0x888693);
      box(s * 16.82, -0.026, -10.58, 21.57, 0.112, 1.11, 0x928987);
      box(s * 6.81, 0.445, -0.865, 0.104, 1.102, 16.88, 0x584844, paint.timber);
      box(s * 6.761, 0.976, -0.865, 0.111, 0.128, 16.91, 0x584844, paint.timber);
    }
    for (const name of ["volvo", "coupe"]) {
      const [x, z, yaw] = lot[name];
      group([x, -0.019, z], [0, yaw, 0], () => car(m, name === "coupe"));
    }
    // Socket tray at the end of the orange lead.
    group([1.15, 0.001, 2.218], [0, -0.361, 0], () => {
      box(0, 0.108, 0, 0.667, 0.219, 0.317, 0xb22718, metal);
      box(0, 0.361, -0.187, 0.661, 0.295, 0.029, 0xaa231a, metal, [-0.263, 0, 0]);
      for (let i = 0; i < 10; i++) {
        const x = (i - 4.5) * 0.056;
        rod([x, 0.214, 0.048], [x, 0.265, 0.048], 0.017 + i * 0.0016, chrome, metal, 8);
      }
      m.pipe(
        [
          [0.335, 0.011, -0.29],
          [0.392, 0.008, -0.519],
          [0.923, 0.012, -0.166],
          [0.421, 0.01, 0.402],
          [0.324, 0.012, 0.236],
          [0.735, 0.021, 0.311],
          [1.42, 0.01, 1.789],
          [2.2, 0.015, 4.3],
          [1.601, 0.013, 6.625],
          [1.476, 0.013, 7.396],
          [1.167, 0.013, 8.196],
        ],
        0.013,
        0xda6420,
        rubber,
        36,
      );
    });
    for (let k = -1; k <= 2; k++) {
      const x = -5.69 + 14.55 * k;
      group([x, 0, -21.47 - rng() * 0.901], [], () => house(m, 0, 0, k % 2 === 1), 0.806);
      for (let i = -5; i <= 5; i++) {
        if (i === 1 || i === 2) continue;
        const h = 0.381 + rng() * 0.42;
        oval(x + 0.685 * i, 0.128, -21.04 + rng() * 0.439, 1.135, h, 1.056, 0x2d493e, paint.foliage);
      }
    }
    box(0, -0.036, -16.47, 59, 0.136, 0.81, 0x898492);
    // Fallen leaves and traces of regular use on the approach.
    for (let i = 0; i < 192; i++) {
      const z = 9.51 - 19.17 * rng(),
        x = (rng() - 0.5) * 11.8;
      box(x, -0.015, z, 0.024 + rng() * 0.042, 0.005, 0.049, rng() > 0.51 ? 0x977548 : 0x776149, 0, [
        0,
        rng() * PI,
        0,
      ]);
    }
    for (const s of [-1, 1]) {
      rod([6.37 * s, -0.074, -9.87], [6.37 * s, 1.113, -9.87], 0.053, 0x746352);
      box(6.37 * s, 1.18, -9.87, 0.293, 0.264, 0.534, 0x343941, metal);
      panel(s * 9.47, 5.988, -8.42, 10.81, 12.73, paint.tree, [0, s === 1 ? 0 : PI, 0]);
      panel(s * (s === 1 ? 8.15 : 7.19), 4.427, -18.444, 9.797, 9.319, paint.tree, [0, s === 1 ? PI : 0, 0]);
    }
    for (let j = -1; j <= 1; j++) {
      const x = j * 13.71 + 6.3;
      rod([x, 0, -17.16], [x, 7.14, -17.16], 0.094, 0x322d3a);
      box(x, 6.745, -17.16, 1.847, 0.138, 0.124, 0x322d36);
      for (const y of [6.77, 6.4, 5.055])
        m.pipe(
          [
            [x, y, -17.16],
            [x + 6.855, y - 0.995, -17.19],
            [x + 13.71, y, -17.16],
          ],
          0.017,
          0x252333,
          rubber,
          11,
        );
    }
    for (const z of lot.spans) {
      for (const s of [-1, 1]) rod([6 * s, 0, z], [6 * s, 4.96, z], 0.046, iron, metal, 9);
      const points = Array.from({ length: 19 }, (_, i) => festoon(i / 18, z));
      for (let i = 1; i < points.length; i++) {
        const [x, y, z0] = points[i];
        rod(points[i - 1], points[i], 0.017, tire, rubber, 6);
        if (i === 18) continue;
        rod([x, y, z0], [x, y - 0.101, z0], 0.024, tire, rubber, 6);
        oval(x, y - 0.137, z0, 0.085, 0.099, 0.085, 0xffda95, paint.porch);
      }
    }
    panel(0, 8.15, -38.75, 84, 31.62, paint.sky);
    // The two right-hand windows look across a fence at the side porch.
    // Exterior details in the far garden only need one face from this angle.
    group([15.184, 0, 9.49], [0, -PI / 2, 0], () => house(m, 0, 0, true), 0.876);
    group([14.776, 0, 19.86], [0, -PI / 2, 0], () => house(m, 0, 0, false), 0.861);
    for (let j = 0; j < 3; j++) {
      const x = 10.36 + j * 1.94,
        z = 9.912 + j * 4.387;
      panel(x, 4.41 + j * 0.7, z, 7.99, 9.292 + j * 1.45, paint.tree, [0, -PI / 2, 0]);
    }
    for (let j = 0; j < 21; j++)
      oval(14.61, 0.451, 5.83 + j * 0.794, 0.72, 0.38 + 0.677 * rng(), 0.73, 0x293d3c, paint.foliage);
    for (let i = 0; i < 42; i++) {
      const z = 6.87 + i * 0.342;
      box(6.815, 0.678, z, 0.077, 1.471 + 0.057 * rng(), 0.331, 0x68524a, paint.timber);
      if (i % 9 === 0) box(6.735, 0.732, z, 0.167, 1.59, 0.144, 0x513f3a, paint.timber);
    }
    for (const y of [0.24, 1.137]) box(6.773, y, 13.884, 0.099, 0.16, 14.378, 0x574238, paint.timber);
    box(10.63, -0.224, 15.719, 22, 0.289, 18, 0x283f36, paint.foliage);
    panel(39.48, 8.222, 15.26, 60, 30, paint.sky, [0, -PI / 2, 0]);
  });
}

// A quiet blue-hour sky and the branching silhouettes across the street.
// The garage, driveway, cars and houses are mesh geometry.
// The optional outside scene and the garage use different UV orientation
// and color handling. Share the expensive drawing, with a texture per use.
let treeImage;
export function trees() {
  if (!treeImage) treeImage = drawTree();
  const tex = new T.CanvasTexture(treeImage);
  tex.flipY = false;
  return tex;
}
function drawTree() {
  const rand = randomSequence(230846);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const g = canvas.getContext("2d");

  // The twigs at the ends of the limbs have hundreds of leaves apiece.
  // Draw a handful of variations once. Rotate and scale the clusters at
  // the forks instead of issuing over two hundred thousand canvas calls.
  const tips = document.createElement("canvas");
  tips.width = 4 * 256;
  tips.height = 3 * 256;
  const sheet = tips.getContext("2d");
  const leaves = ["#182537", "#152236", "#223044", "#213549"];
  function limb(ctx, x, y, a, length, width, depth) {
    if (depth === 4 && ctx === g) {
      const index = Math.floor(rand() * 12);
      const size = (256 * (length * 0.72 + 11)) / 43;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.drawImage(
        tips,
        (index % 4) * 256,
        Math.floor(index / 4) * 256,
        256,
        256,
        -0.5 * size,
        -0.86 * size,
        size,
        size,
      );
      ctx.restore();
      return;
    }
    const xx = x + Math.sin(a) * length,
      yy = y - Math.cos(a) * length;
    ctx.strokeStyle = depth > 4 ? "#171e2e" : "#162438";
    ctx.lineWidth = Math.max(0.87, width);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + xx) * 0.5 + width * rand(), (y + yy) * 0.5, xx, yy);
    ctx.stroke();
    if (depth <= 4) {
      for (let i = 0; i < 6; i++) {
        const t = rand() * TAU,
          s = rand() * 22;
        ctx.fillStyle = leaves[i % 4];
        ctx.beginPath();
        ctx.ellipse(xx + s * Math.cos(t), yy + s * Math.sin(t), 1.8 + rand(), 2.8 + rand() * 2, t, 0, TAU);
        ctx.fill();
      }
    }
    if (!depth) return;
    const n = depth < 6 ? 2 : 3;
    for (let i = 0; i < n; i++)
      limb(
        ctx,
        xx,
        yy,
        a + (i - (n - 1) * 0.5) * (0.322 + rand() * 0.571) + 0.524 * (rand() - 0.5),
        length * (0.59 + rand() * 0.283),
        width * 0.618,
        depth - 1,
      );
  }
  for (let i = 0; i < 12; i++) {
    limb(sheet, ((i % 4) + 0.5) * 256, (Math.floor(i / 4) + 0.86) * 256, 0, 43, 1.8, 4);
  }
  limb(g, 748, 1561, -0.026, 372, 53, 11);
  return canvas;
}
