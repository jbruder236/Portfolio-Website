import { paint, TAU, PI } from "../web/model.js";
import { wallOffset } from "../web/workshop.js";

const { metal, rubber, plain, lacquer } = paint;
const black = 0x181b22,
  grey = 0x343943,
  steel = 0xbac3c8,
  alloy = 0x767f87,
  red = 0xc82c24,
  yellow = 0xf8ad1a,
  dark = 0x090d15,
  orange = 0xff7235;
const up = [-PI / 2, 0, 0];

// The cordless drill and the shorter impact driver have different motor
// lengths, chucks, grips and battery profiles. All dimensions in mm.
function driver(m, compact) {
  const { draft, group, shell, box, rod, ring } = m;
  const color = compact ? red : yellow,
    h = compact ? 163 : 199;
  const handle = (sections, c, ex = 0.72) => group([0, 0, 0], up, () => shell(sections, c, rubber, ex, 14));
  const shaft = (z, end, r, c, f = metal, n = 15) => rod([0, h, z], [0, h, end], r, c, f, n);
  if (compact) {
    // Small pack slides up into the bottom of the grip.
    handle(
      [
        [0, 14, 17, 19],
        [5, 14, 20, 23],
        [31, 12, 20, 23],
        [38, 12, 18, 20],
      ],
      black,
      0.57,
    );
    for (const s of [-1, 1]) {
      box(s * 20, 26, -13, 4, 22, 19, red, plain, [], 1.86);
      for (let i = 0; i < 3; i++) box(s * 22, 22 + i * 3, -13, 1, 1.2, 15, 0x711622);
    }
  } else {
    box(0, 20.5, 3, 79, 41, 114, black, rubber, [], 7.5);
    box(0, 34, 3, 80, 18, 117, yellow, plain, [], 5);
    box(0, 42, 12, 74, 10, 83, grey, plain, [], 2.5);
    box(0, 46, 45, 36, 14, 21, black, rubber, [], 3.3);
    box(0, 54, 4, 71, 18, 99, black, rubber, [], 5);
    box(0, 58, 4, 72, 12, 99, yellow, plain, [], 4);
    for (const s of [-1, 1]) {
      box(s * 39.7, 17, -3, 2, 19, 70, 0x292a2e, plain, [], 0.64);
      box(s * 41, 18, -14, 1, 5, 32, yellow);
      for (let k = 0; k < 4; k++) box(s * 40, 13, -47 + k * 6, 2, 12, 2, grey);
    }
  }
  const bottom = compact ? 34 : 62;
  handle(
    [
      [bottom - 2, 11, compact ? 21 : 30, compact ? 25 : 33, compact ? 26 : 47],
      [bottom + 12, 10, 21, 25, 27],
      [bottom + 32, 6, 17, 22, 21],
      [h - 63, -1, 16, 21, 20],
      [h - 43, -5, 18, 25, 23],
      [h - 28, -4, 22, 31, 37],
      [h - 12, -3, 23, 38, 41],
    ],
    color,
  );
  handle(
    [
      [bottom + 4, 12, 22, 25, 18],
      [bottom + 19, 10, 20, 23, 19],
      [h - 72, 2, 18, 23, 17],
      [h - 50, -5, 19, 25, 16],
      [h - 40, -5, 22, 18, 11],
    ],
    black,
  );
  box(0, h - 49, 30, 31, 26, 19, black, rubber, [-0.204, 0, 0], 6);
  box(0, h - 31, 22, 54, 12, 27, black, rubber, [], 3.2);
  for (const side of [-1, 1]) {
    box(side * 19.8, h - 78, -3, 3, 58, 6, grey, rubber, [-0.187, 0, 0], 1.31);
    if (!draft)
      for (let i = 0; i < 5; i++)
        box(
          side * (18.5 - i * 0.29),
          bottom + 14 + i * 6,
          -2 + i * 1.82,
          2,
          2.1,
          23,
          grey,
          rubber,
          [0.13, 0, 0],
        );
  }
  shell(
    [
      [-60, h, 19, 20],
      [-54, h, 27, 26],
      [-42, h, 32, 30],
      [-23, h, 32, 31],
      [4, h, 31, 31, 36],
      [22, h, 30, 29, 37],
      [compact ? 34 : 44, h, 25, 25, 30],
    ],
    color,
    plain,
    0.81,
    17,
  );
  shaft(-61, -52, 23, grey, rubber);
  if (!compact) shaft(-54, -43, 30, black, rubber);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++)
      box(side * 31.66, h - 9 + k * 6, -29, 2.1, 3.5, 19, black, rubber, [0, -side * 0.13, 0], 1);
    box(side * 31, h + 2, 4, 2, 19, 34, compact ? 0xa8181a : 0xf4bd23, plain, [], 0.97);
    box(side * 32.2, h + 3, 4, 1, compact ? 4 : 9, 27, compact ? 0xf8f0e5 : dark, plain, [
      compact ? -0.19 : 0,
      0,
      0,
    ]);
    if (!draft)
      for (const z of [-37, 19])
        for (const y of [-18, 15]) rod([side * 25, h + y, z], [side * 29.4, h + y, z], 2.49, grey, metal, 8);
  }
  box(0, h + 30, 5, 16, 5, 23, grey, rubber, [], 2);
  if (compact) {
    shaft(28, 48, 25, alloy);
    shaft(38, 51, 21, steel);
    shaft(45, 54, 16, black, rubber);
    shaft(48, 67, 12, grey, metal);
    shaft(59, 64, 12.64, alloy);
    shaft(63, 69, 9, black);
    shaft(68, 112, 3.69, steel, metal, 6);
    shaft(91, 97, 3.9, red, plain, 10);
    shaft(112, 119, 2.71, alloy, metal, 6);
  } else {
    shaft(35, 68, 29, black, rubber, 20);
    shaft(63, 68, 29.73, grey, rubber, 20);
    shaft(68, 74, 22, steel);
    shaft(74, 109, 21, grey, rubber);
    shaft(109, 117, 17, black, rubber);
    shaft(117, 126, 12, alloy);
    shaft(126, 130, 7, black);
    shaft(128, 167, 2.85, steel, metal, 6);
    if (!draft)
      for (let i = 0; i < 21; i++) {
        const a = (TAU * i) / 21,
          x = Math.cos(a),
          y = Math.sin(a);
        box(x * 29, h + y * 29, 56, 1.2, i % 4 === 0 ? 3 : 1.7, 7, 0xecdfbf, plain, [0, 0, a]);
        rod([x * 20.88, h + y * 20.88, 79], [x * 20.88, h + y * 20.88, 106], 0.9, 0x535359, metal, 5);
      }
    ring(0, h, 109, 19, 1.86, black, rubber, [], TAU, 21);
  }
}

// The label printer lives among the same tools used for the rebuild.
function printer(m) {
  const { rod, box, shell, draft } = m;
  shell(
    [
      [-110, 23, 45, 18],
      [-98, 25, 56, 25],
      [-65, 25, 57, 25],
      [14, 22, 49, 22],
      [96, 20, 46, 20],
      [108, 19, 36, 15],
    ],
    black,
    rubber,
    0.42,
    14,
  );
  box(0, 41, -1, 95, 11, 203, orange, plain, [], 5);
  box(0, 48, -65, 87, 8, 62, grey, rubber, [], 3);
  box(0, 52, -65, 69, 3, 40, 0x84a9aa, paint.light, [], 1.4);
  box(-11, 53.8, -66, 37, 0.8, 4, 0x394957);
  box(-26, 54, -58, 7, 0.7, 1, 0x364c55);
  box(0, 47, 36, 83, 3, 107, 0xdb5721);
  for (let row = 0; row < 8; row++) {
    const cols = draft ? 3 : row === 0 ? 5 : 9,
      step = 79 / cols;
    for (let i = 0; i < cols; i++) {
      const x = (i - (cols - 1) * 0.5) * step,
        z = 11.7 * row - 19;
      box(x, 49.4, z, step - 1.25, 5, 9.5, i === 0 && row === 0 ? red : black, rubber);
      if (!draft) box(x, 52, z, row ? 3 : 6, 0.44, 1.65, 0xf5e5c8);
    }
  }
  box(-9, 49.45, 75, 45, 5, 8.2, black);
  box(24, 49.45, 75, 14, 5, 8.2, black);
  box(0, 24, -110, 31, 12, 3, grey);
  box(0, 24, -136, 17, 0.81, 55, 0xfaeeda, paint.paper, [-0.087, 0, 0]);
  for (let i = 0; i < 9; i++) box(0, 26.76 - i * 0.332, -155 + i * 3.93, i % 3 ? 7 : 5, 0.56, 1.2, black);
  for (const s of [-1, 1]) rod([s * 41, 6, 34], [s * 41, 2, 47], 5.25, black, rubber);
}

export function benchKit(m) {
  const { box, rod, pipe, group } = m;
  group(
    [1.972 + wallOffset, 0.9295, 0],
    [0, -PI / 2, 0],
    () => {
      group([-1316, 0, 373], [0, -1.153, 0], () => driver(m, false));
      group([-1035, 0, 362], [0, -1.027, 0], () => driver(m, true));
      // The printer is tilted back on a small desktop charging cradle.
      group([-1556, 0, 445], [0, 0.391, 0], () => {
        box(0, 6, 0, 141, 12, 181, black, rubber, [], 4);
        for (const s of [-1, 1]) {
          box(58 * s, 33, -50, 9, 59, 26, grey, metal, [], 3);
          box(s * 42, 29, 89, 22, 49, 18, black, rubber, [], 5);
          box(s * 43, 31, -4, 14, 15, 165, grey, metal, [0.404, 0, 0], 3);
        }
        group([0, 51, 1], [0.442, 0, 0], () => printer(m));
      });
      // Sockets on a steel rail in front of the drivers.
      box(-1130, 5, 544, 273, 10, 48, grey, metal, [], 4);
      for (let i = 0; i < 9; i++) {
        const r = 10 + 0.51 * i,
          x = -1244 + 28 * i,
          h = 34 + 2 * i;
        rod([x, 8, 544], [x, h, 544], r, steel, metal, 14);
        rod([x, h, 544], [x, h + 0.94, 544], r * 0.82, dark, plain, 6);
        rod(
          [x, h - 14, 544],
          [x, h - 10, 544],
          r + 0.6,
          i % 3 === 0 ? red : i % 3 === 1 ? alloy : 0x436597,
          plain,
          14,
        );
      }
      // A pair of insulated leads with inline holders, on the near edge.
      for (const i of [0, 1]) {
        const x = -800,
          y = 9 + i * 8;
        pipe(
          [
            [x - 25, y, 311],
            [x + 42, y, 334],
            [x + 58, y, 404],
            [x + 14, y, 452],
            [x - 38, y, 435],
            [x - 56, y, 392],
            [x - 39, y, 355],
          ],
          3.74,
          i ? red : black,
          rubber,
          34,
        );
        box(x - 31, y + 6, 317, 34, 23, 39, black, plain, [0, -0.52, 0], 5);
        rod([x - 39, y, 355], [x - 35, y, 346], 4.3, 0xe9d1b4, metal);
      }
    },
    0.001,
  );
}
