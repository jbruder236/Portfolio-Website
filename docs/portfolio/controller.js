import { paint, randomSequence, PI, TAU } from "../web/model.js";
import { wallOffset } from "../web/workshop.js";

// The tabletop preview is a scale model. Each tile on the right stands
// for a group on the full strip around the three walls.
const { metal, rubber, lacquer, plain } = paint;
const black = 0x14181e,
  graphite = 0x262933,
  steel = 0xbac3c7,
  brass = 0xe6ad55,
  copper = 0xda6739,
  board = 0x117455;
const up = [-PI / 2, 0, 0];
export const deviceCenter = [1.972 + wallOffset - 0.364, 0.946, 0.534];

// Transform the touch ray into a unit panel. The board reads from the
// top left. A tap on the graph or one of its labels selects an FFT band.
export function pickControl(ray, screens, board) {
  const local = board ? screens?.board : screens?.monitor;
  if (!local) return -1;
  const { origin, direction } = ray.clone().applyMatrix4(local);
  if (origin.z < 0 || direction.z >= -1e-7) return -1;
  const distance = -origin.z / direction.z;
  const u = 0.5 + origin.x + direction.x * distance;
  const v = 0.5 + origin.y + direction.y * distance;
  if (u < 0 || u >= 1 || v <= 0 || v > 1) return -1;
  if (board) return Math.floor(u * 10) + 10 * Math.floor((1 - v) * 10);
  if (v < 0.52 || v > 0.936) return -1;
  return Math.max(0, Math.min(5, Math.floor((u - 0.086) * 7.24)));
}

export function printBoards(g) {
  // Draw in millimetres so the legends line up with the real footprints.
  function print(index, w, h, color, render) {
    g.save();
    g.translate(512 * index, 2048);
    g.scale(512 / w, 512 / h);
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    g.translate(w / 2, h / 2);
    const line = (x, y, W, H, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, W, H);
    };
    const label = (str, x, y, size, color = "#e9e5d8", face = "monospace") => {
      g.font = "bold " + size + "px " + face;
      g.textAlign = "left";
      g.fillStyle = color;
      g.fillText(str, x, y);
    };
    render(label, line);
    g.restore();
  }
  print(0, 85, 56, "#126f4d", (label, line) => {
    const rand = randomSequence(2047);
    for (let i = 0; i < 110; i++) {
      const x = rand() * 85 - 42.5,
        z = rand() * 56 - 28;
      g.strokeStyle = i % 4 ? "#a5ffa32b" : "#082d3766";
      g.lineWidth = 0.145;
      g.beginPath();
      g.moveTo(x, z);
      g.lineTo(x + 1, z + 1);
      g.lineTo(x + 1 + rand() * 12, z + 1);
      g.lineTo(x + 15, z - 14);
      g.stroke();
    }
    g.strokeStyle = "#dde8ca";
    g.lineWidth = 0.19;
    for (const [x, z, w, h] of [
      [-13.5, -24.5, 51.3, 5.5],
      [-13.5, -3.8, 15, 15],
      [-1.1, -4.1, 11.7, 15.2],
      [34, 1, 18.6, 14],
    ])
      g.strokeRect(x - w / 2, z - h / 2, w, h);
    for (let i = 0; i < 19; i++) {
      line(-37.5 + 2.54 * i, -27.3, 1.16, 0.49, "#fab85a");
      line(-37.5 + 2.54 * i, -21.6, 1.16, 0.24, "#edffde");
    }
    label("Raspberry Pi 4", -24.3, -16.85, 2.49);
    label("Model B", -24.3, -13.91, 2.18);
    label("GPIO", 5, -18.7, 1.41);
    label("PWR", -42, 13, 0.95);
    label("ACT", -42, 15, 0.95);
    label("DISPLAY", -39, -14, 1.4);
    label("CAMERA", -2, 6, 1.43);
    label("ETHERNET", 23, -27, 1.34);
    label("USB", 26, 24, 1.62);
    label("POWER", -35, 18.83, 1.36);
    label("HDMI 0", -19, 20, 1.35);
    label("HDMI 1", -5, 20, 1.35);
    label("CE", 14, 19.1, 4.35);
    for (let i = 0; i < 47; i++) {
      const x = rand() * 79 - 41,
        z = rand() * 48 - 19;
      g.strokeStyle = "#d0d6bd";
      g.strokeRect(x, z, 0.7 + rand() * 1.4, 0.66);
      line(x + 0.4, z + 0.17, 0.21, 0.21, "#efcd72");
    }
  });
  print(1, 258, 157, "#20252d", (label, line) => {
    const warm = "#ff9152",
      white = "#eee9dd";
    const r = randomSequence(88);
    for (let i = 0; i < 250; i++) line(-128, r() * 157 - 78.5, 257, 0.43, i % 2 ? "#0306121f" : "#beccb612");
    line(-112, -67, 9, 1.9, warm);
    label("SOUND LIGHTING", -112, -55, 9, white, "Arial");
    label("PI 4   /   CONTROLLER", -111, -43.5, 5.7, warm);
    label("100 GROUPS", 10, -58, 7.9, white, "Arial");
    line(9, -56, 102, 0.73, "#a7adb0");
    for (let j = 0; j < 3; j++) {
      const x = -109 + j * 36;
      label(["PWR", "ACT", "OUT"][j], x + 6, 61, 4.8, white);
    }
    g.strokeStyle = "#d7d6bd67";
    g.lineWidth = 0.54;
    g.strokeRect(-113, -33, 104, 76);
    for (let i = 0; i < 10; i++) {
      line(9.4 + i * 10.25, 60, 0.94, i === 0 || i === 9 ? 4 : 2.18, i === 0 ? warm : "#c2cfcd");
    }
    label("01", 9, 70, 4.4, warm);
    label("100", 93, 70, 4.4);
  });
  print(2, 14, 14, "#9b9fa0", (label, line) => {
    for (let i = 0; i < 10; i++) line(0.068 * i - 2.54, -0.3 + i * 0.15, 3, 0.1, "#475056");
    label("BCM2711", -4.21, -1.47, 1.68, "#373c46");
    label("64 BIT", -4.2, 3, 1.25, "#373c46");
  });
}

function pi(m) {
  const { box, rod, panel } = m;
  // Footprint, mounting centres and connector stations follow Figure 1
  // of the Raspberry Pi 4 Model B datasheet. Other components are stylized.
  box(0, -0.8, 0, 85, 1.6, 56, board, plain, [], 0.76);
  panel(0, 0.046, 0, 84.4, 55.4, paint.pi, up);
  const post = (x, z, bottom, top, r, c = steel, n = 9) => rod([x, bottom, z], [x, top, z], r, c, metal, n);
  for (const x of [-39, 19])
    for (const z of [-24.5, 24.5]) {
      post(x, z, -7.71, -1.6, 2.38, brass, 6);
      post(x, z, 0.08, 0.54, 2.34, brass, 12);
      post(x, z, 0.54, 1.52, 1.91, steel, 12);
      box(x, 1.56, z, 2.69, 0.13, 0.47, black);
      box(x, 1.56, z, 0.47, 0.13, 2.69, black);
    }
  const chip = (x, z, w, d, h, c = black) => {
    box(x, h * 0.5 + 0.1, z, w, h, d, c, c === steel ? metal : plain, [], 0.2);
    box(x - w * 0.5 + 0.81, h + 0.17, z - d * 0.5 + 0.83, 0.48, 0.117, 0.48, 0x6b6f77);
  };
  chip(-13.46, -4.5, 14.97, 14.97, 1.21, graphite);
  chip(-13.46, -4.5, 14, 14, 2.08, steel);
  panel(-13.46, 2.253, -4.5, 13.86, 13.86, paint.soc, up);
  chip(2.07, -4.5, 11.38, 14.93, 1.19);
  chip(16.52, 4.05, 8.12, 8.27, 1.36);
  chip(15.66, -9.67, 6.68, 6.68, 1.15);
  chip(-30.37, -12.5, 11.53, 12.68, 2.011, steel);
  chip(-32.38, 14.63, 6.78, 6.79, 1.21);
  chip(-25.44, 18.68, 3.67, 4.76, 1.87);
  const rand = randomSequence(267);
  if (!m.draft)
    for (const [x, z, n] of [
      [-32.1, 5, 12],
      [-17.1, 6.94, 16],
      [0.08, 10.13, 8],
      [19, 10.61, 10],
      [11.55, -12.36, 5],
    ]) {
      for (let j = 0; j < n; j++) {
        const u = x + ((j % 4) - 1.5) * 2.17,
          v = z + Math.floor(j / 4) * 1.467;
        box(u, 0.315, v, 1.51, 0.48, 0.846, steel, metal);
        box(u, 0.396, v, 0.961, 0.521, 0.848, rand() > 0.45 ? black : 0x9f7444);
      }
    }
  for (const [x, z] of [
    [-39, 0],
    [4.412, 14.95],
  ]) {
    box(x, 1.56, z, 4.169, 3.12, 22.13, 0xe5dece);
    box(x - 0.74, 2.799, z, 0.91, 1.553, 22.54, black);
  }
  // Pin header and short connector boot.
  box(-13.5, 1.37, -24.5, 50.79, 2.54, 5.07, black);
  if (!m.draft)
    for (let i = 0; i < 20; i++)
      for (const v of [-1, 1]) {
        const x = -37.63 + 2.54 * i,
          z = -24.5 + v * 1.27;
        box(x, 5.61, z, 0.651, 6.2, 0.647, brass, metal);
      }
  box(2.91, 7.136, -23.23, 8.19, 9.147, 2.64, black);
  for (const [x, w, h] of [
    [-34.8, 9.86, 3.35],
    [-16.75, 7.02, 2.93],
    [-3.25, 7.02, 2.93],
  ]) {
    box(x, h * 0.5, 25.36, w, h, 7.424, steel, metal, [], 0.38);
    box(x, h * 0.5, 29.12, w - 1.33, h - 0.76, 0.42, black);
    box(x, h * 0.5, 29.29, w - 2.11, 0.5, 0.148, 0xa39f97, metal);
  }
  box(11.38, 3.03, 23.36, 6.11, 6.08, 9.24, black);
  rod([11.38, 3.05, 27], [11.38, 3.05, 30.26], 2.99, 0x333133, plain, 14);
  rod([11.38, 3.05, 30.1], [11.38, 3.05, 30.51], 1.88, black, rubber, 13);
  for (const [i, z] of [-17.75, 1, 19].entries()) {
    const d = i === 0 ? 15.92 : 13.18;
    box(36.37, 7.81, z, 16.94, 15.62, d, steel, metal, [], 0.47);
    for (const u of [-1, 1]) {
      box(39.79, 15.63, z + 3.68 * u, 4.24, 0.225, 0.92, 0x444a53);
      box(28.16, 7.272, z + u * 0.39 * d, 1.271, 11.57, 0.831, 0x595c61, metal);
    }
    if (i === 0) {
      box(45, 7.42, z, 0.77, 10.73, 12.12, black);
      for (let j = 0; j < 8; j++) box(45.41, 10.51, z + (j - 3.5) * 1.182, 0.309, 2.1, 0.31, brass, metal);
    } else
      for (const y of [4.61, 11.29]) {
        box(44.922, y, z, 0.47, 5.016, 11.891, black);
        box(45.202, y + 0.75, z, 0.52, 1.23, 10.68, i === 1 ? 0x176cca : 0x343840);
      }
  }
  for (let i = 0; i < 2; i++)
    box(-41, 0.67, 11.975 + i * 4.13, 1.434, 1.206, 1.413, i ? 0x60e378 : 0xf44119, paint.light);
}

export function controller(m) {
  const { group, box, panel, rod, pipe } = m;
  group(
    [deviceCenter[0], 0.919, deviceCenter[2]],
    [0, -PI / 2, 0],
    () => {
      // Rubber feet, extruded enclosure, printed deck and mounting holes.
      for (const x of [-122, 122])
        for (const z of [-71, 71]) {
          rod([x, 0, z], [x, 3.8, z], 5.24, black, rubber, 10);
          rod([x, 13, z], [x, 14.73, z], 2.51, steel, metal, 12);
          box(x, 14.79, z, 3.061, 0.197, 0.538, black);
          box(x, 14.79, z, 0.538, 0.197, 3.061, black);
        }
      box(0, 7.927, 0, 264, 10.12, 162, black, metal, [], 2.74);
      box(0, 12.64, 0, 262, 1.869, 160, 0x817766, metal);
      panel(0, 13.781, 0, 258, 157, paint.controller, up);
      for (let j = 0; j < 17; j++) box(-63 + 6.2 * j, 7.91, 81.05, 3.714, 4.99, 0.67, 0x090b0d);
      // The board and all raised parts use the same units and origin.
      group([-60.65, 21.48, 0], [], () => pi(m));
      for (const [i, c] of [0x70e389, 0xffad40, 0x70cbdd].entries()) {
        const x = -109 + i * 36;
        rod([x, 13.42, 59.5], [x, 15.2, 59.5], 3.58, black, rubber, 14);
        rod([x, 15.11, 59.5], [x, 15.73, 59.5], 2.41, c, paint.light, 16);
      }
      // Strain relief and a small adapter at the wall, between the
      // grinder and the monitor mount. Leave slack at the plug on the Pi.
      box(-158, 133, -355, 71, 109, 18, 0xbcb4a5, plain, [], 3);
      box(-158, 133, -325, 46, 71, 46, graphite, rubber, [], 5.2);
      box(-158, 124, -299, 11, 7, 14, black, rubber);
      for (const y of [88, 178]) rod([-158, y, -348], [-158, y, -345], 2.98, steel, metal, 12);
      box(-95.45, 23.091, 35.3, 11.4, 5.88, 12.899, black, rubber, [], 1.14);
      pipe(
        [
          [-95.45, 23, 39],
          [-96, 23, 45],
          [-104, 21, 47],
          [-116, 18, 44],
          [-119, 16, 33],
          [-119, 16, -58],
          [-115, 16, -82],
          [-106, 7, -123],
          [-115, 4, -199],
          [-146, 19, -263],
          [-155, 95, -275],
          [-158, 121, -285],
          [-158, 124, -299],
        ],
        1.747,
        black,
        rubber,
        33,
      );
      for (let i = 0; i < 3; i++) {
        const x = -60.65 + 2.91 + 2.54 * (i - 1);
        pipe(
          [
            [x, 31, -23.23],
            [x, 36, -23.23],
            [x + 7, 42 + i * 1.62, -24.7],
            [x + 33, 44 + i * 3.34, -26 + i * 2.66],
            [-12, 41 + i * 3.154, -24 + i * 2.88],
            [-1, 26 + i * 1.321, -23 + i * 2.88],
            [4, 21, -23 + i * 2.88],
            [10, 21, -23 + i * 2.88],
          ],
          0.907,
          [0xd9dad0, 0xf15d23, black][i],
          rubber,
          19,
        );
      }
      box(8.62, 20.53, -20.1, 7.376, 5.973, 10.815, black);
      // One addressable preview for each group. The live pass reads the
      // strip texture used by the wall and keeps all 100 in wire order.
      box(61, 16.73, 1.1, 107.5, 6.119, 107.5, black, plain, [], 2.443);
      box(61, 19.27, 1.1, 104.19, 1.361, 104.19, 0x303639);
      panel(61, 20.142, 1.1, 100, 100, paint.pixels, up);
      for (const x of [5.53, 116.48])
        for (const z of [-53.9, 56.1]) {
          rod([x, 13.8, z], [x, 15.992, z], 2.291, steel, metal, 9);
          box(x, 16.116, z, 2.89, 0.15, 0.491, black);
        }
      for (let i = 0; i < 2; i++) {
        const x = 19.1 + i * 19.55;
        box(x, 8, -82, 12.54, 7.272, 6.69, 0x51505a, metal);
        pipe(
          [
            [x, 7, -81],
            [x, 6, -114],
            [x + 13, 6, -166],
            [x + 21, 9, -198],
            [x - 16, 85, -237],
            [x - 26, 263, -215],
          ],
          2.617,
          i ? 0x272531 : 0x3b3e40,
          rubber,
          22,
        );
      }
    },
    0.001,
  );
}
