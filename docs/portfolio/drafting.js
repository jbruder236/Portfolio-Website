import { indexCard } from "../web/desk.js";
import { encodeWord } from "./examples.js";
import { benchKit } from "./supplies.js";
import { controller, printBoards } from "./controller.js";
import { diecast } from "../web/street.js";
import { PI, TAU, paint, randomSequence } from "../web/model.js";

// The extra rows hold the travel prints, brass plate and controller.
export function prints(atlas) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 2560;
  const g = canvas.getContext("2d");
  g.drawImage(atlas.image, 0, 0);
  // Three distinct pinned studies share the notebook's real example.
  const sample = encodeWord("BANANA");
  for (const [i, title] of ["01  ROTATE", "02  RANK", "03  PACK"].entries()) {
    const ink = ["#b74e34", "#2c5666", "#a37625"][i];
    g.save();
    g.translate(1543 + 123 * i, 1344);
    g.fillStyle = "#f6e6be";
    g.fillRect(-3, -3, 119, 91);
    g.fillStyle = ink;
    g.fillRect(0, 0, 113, 22);
    g.font = "bold 12px monospace";
    g.fillStyle = "#fff3d5";
    g.fillText(title, 6, 16);
    g.fillStyle = "#233648";
    if (i === 0) {
      g.fillText("BANANA$", 10, 43);
      g.fillText("→ " + sample.result, 10, 65);
    } else if (i === 1) {
      for (const [k, n] of sample.ranks.entries()) {
        g.fillText(sample.result[k], 9 + k * 14, 41);
        g.fillStyle = n ? "#42707b" : ink;
        g.fillRect(9 + k * 14, 74 - n * 0.32, 9, 1 + n * 0.32);
        g.fillStyle = "#233648";
      }
    } else
      for (const [k, b] of [...sample.bits].entries()) {
        g.fillStyle = b === "1" ? ink : "#c9b692";
        g.fillRect(10 + (k % 8) * 12, 31 + Math.floor(k / 8) * 15, 9, 12);
      }
    g.restore();
  }
  atlas.image = canvas;
  const rng = randomSequence(9284);
  const paper = "#faedcd";
  const fill = (color, ...a) => {
    g.fillStyle = color;
    g.fillRect(...a);
  };
  const path = (color, coords) => {
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y] of coords) g.lineTo(x, y);
    g.closePath();
    g.fill();
  };
  const inks = [
    ["#68a6b5", "#ef6042", "#879dae", "#415371", "#253754", "#162940"],
    ["#ffb059", "#ffe8b0", "#df6642", "#913538", "#59213a", "#281c39"],
    ["#438584", "#fc944d", "#67b1a4", "#347174", "#255561", "#182e3c"],
  ];
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(i * 512, 1536);
    const [sky, sun, ...colors] = inks[i];
    fill(sky, 0, 0, 512, 512);
    g.fillStyle = sun;
    g.beginPath();
    g.arc(i === 1 ? 145 : 343, 148, 80, 0, TAU);
    g.fill();
    for (let j = 0; j < 12; j++) fill("#ffeac680", rng() * 500, rng() * 185, 40 + rng() * 135, 2 + rng() * 3);
    for (let j = 0; j < 4; j++) {
      const range = [[0, 512]];
      let y = 260 + j * 47;
      for (let x = 0; x <= 520; x += 8) {
        const high = 204 + j * 59 + Math.cos(x * 0.021 + j * 6.98) * 37 + Math.sin(0.047 * x + 2.4 * j) * 12;
        y = high + rng() * 10;
        range.push([x, y]);
        if (!i && j === 1 && y < 247)
          path(paper, [
            [x - 9, y + 8],
            [x + 2, y - 7],
            [x + 6, y],
            [x + 29, y + 36],
          ]);
        if (i !== 1 && j === 3) {
          const r = 8 + rng() * 63;
          path(colors[j], [
            [x - 10, y + 4],
            [x, y - r],
            [x + 9, y + 7],
          ]);
        }
      }
      path(colors[j], [...range, [520, 512]]);
    }
    if (i === 1) {
      g.lineWidth = 51;
      g.strokeStyle = colors[2];
      g.beginPath();
      g.moveTo(230, 393);
      g.bezierCurveTo(287, 205, 260, 86, 372, 104);
      g.bezierCurveTo(467, 139, 402, 252, 447, 385);
      g.stroke();
      path(colors[3], [
        [195, 400],
        [282, 215],
        [247, 372],
        [309, 369],
        [418, 265],
        [500, 409],
      ]);
      path(colors[1], [
        [219, 320],
        [254, 127],
        [287, 103],
        [270, 220],
      ]);
    }
    for (let j = 0; j < 9000; j++)
      fill(rng() > 0.5 ? "#ffefd820" : "#00000020", rng() * 512, rng() * 512, 1.4, 1.6);
    fill(colors[3], 0, 386, 512, 126);
    g.font = "bold 49px sans-serif";
    g.textAlign = "center";
    g.fillStyle = paper;
    g.fillText(["HIGH PASS", "RED ROCK", "PINE RIDGE"][i], 256, 457);
    g.strokeStyle = paper;
    g.lineWidth = 34;
    g.strokeRect(0, 0, 512, 512);
    g.restore();
  }
  g.save();
  g.translate(1536, 1536);
  fill("#262124", 0, 0, 512, 512);
  g.strokeStyle = "#e8bb65";
  g.lineWidth = 10;
  g.strokeRect(15, 15, 482, 482);
  g.scale(1, 2.5);
  g.font = "bold 126px monospace";
  g.textAlign = "center";
  g.fillStyle = paper;
  g.fillText("M A I L", 256, 149, 404);
  g.restore();
  // Folded back of an airmail envelope. One tile in the controller row.
  g.save();
  g.translate(1536, 2048);
  fill("#f8edcf", 0, 0, 512, 512);
  for (let i = 0; i < 3100; i++) fill(i % 2 ? "#96583c22" : "#ffffff99", rng() * 512, rng() * 512, 2.2, 1.8);
  for (let i = 0; i < 28; i++) {
    const x = 20 * i;
    for (const y of [0, 486])
      path(i % 2 ? "#c34a35" : "#305579", [
        [x, y],
        [x + 11, y],
        [x + 4, y + 26],
        [x - 7, y + 26],
      ]);
  }
  path("#b9a989", [
    [0, 49],
    [256, 344],
    [512, 49],
    [512, 43],
    [0, 43],
  ]);
  path("#d4be9a", [
    [0, 478],
    [242, 196],
    [512, 478],
    [512, 482],
    [0, 482],
  ]);
  path("#ffefd1", [
    [0, 478],
    [242, 204],
    [512, 478],
  ]);
  path("#fff6db", [
    [0, 33],
    [256, 326],
    [512, 33],
  ]);
  g.translate(257, 302);
  g.scale(1, 2.23);
  g.beginPath();
  g.arc(0, 0, 40, 0, TAU);
  g.fillStyle = "#a62b1d";
  g.fill();
  g.beginPath();
  g.arc(0, 0, 33, 0, TAU);
  g.strokeStyle = "#ed9971";
  g.lineWidth = 2;
  g.stroke();
  g.textAlign = "center";
  g.fillStyle = "#ffe9c8";
  g.font = "italic 900 33px Arial";
  g.fillText("JB.", 0, 11);
  g.restore();
  printBoards(g);
  atlas.needsUpdate = true;
}

function stonecrop(m) {
  m.group([2.034, 0.899, 1.919], [], () => {
    const clay = 0xb35632;
    m.surface(
      18,
      3,
      (u, v) => {
        const r = 0.043 + 0.017 * v,
          t = u * Math.PI * 2;
        return [r * Math.sin(t), v * 0.093, r * Math.cos(t)];
      },
      clay,
      paint.plain,
    );
    m.rod([0, 0.079, 0], [0, 0.095, 0], 0.063, 0xc3673e, paint.plain, 24);
    m.rod([0, 0.094, 0], [0, 0.096, 0], 0.056, 0x3b2927, paint.plain, 19);
    for (let i = 0; i < 19; i++) {
      const lift = i / 19,
        a = i * 2.4;
      m.surface(
        4,
        6,
        (u, v) => {
          const f = u * 2 - 1;
          const reach = 0.009 + (0.094 - 0.059 * lift) * v;
          const width = f * Math.sin(Math.PI * v) * (0.027 - lift * 0.008);
          return [
            reach * Math.sin(a) + width * Math.cos(a),
            0.091 + v * (0.043 + lift * 0.098) - 0.016 * v * v + 0.01 * f * f * Math.sin(Math.PI * v),
            reach * Math.cos(a) - width * Math.sin(a),
          ];
        },
        [0x6b9c68, 0x376e57, 0x498170, 0x77a46a][i % 4],
        paint.foliage,
      );
    }
  });
}
// Use one continuous spread for the rotation table and set the pen
// alongside it, leaving the last column visible when the camera moves in.
function notebook({ panel, rod, box, ring, oval }) {
  panel(0, 0.014, 0, 0.258, 0.18, paint.note, [-PI / 2, 0, 0], 0xffffff, "book");
  // Sawn edges, binding thread and a folded index tab sit above the sleeve.
  box(0.14, 0.009, -0.043, 0.028, 0.0007, 0.03, 0xcd5125, paint.paper);
  box(-0.132, 0.009, 0.013, 0.038, 0.0007, 0.03, 0x658ca0, paint.paper);
  for (const side of [-1, 1]) {
    for (const y of [0.004, 0.006, 0.01]) {
      box(0.1411 * side, y, 0, 0.0004, 0.00035, 0.198, 0x926549, paint.paper);
      box(0, y, 0.1006 * side, 0.281, 0.00035, 0.0004, 0x926549, paint.paper);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.018;
    ring(0, 0.011, z, 0.006, 0.0009, 0x816039, paint.metal, [], PI, 12);
    for (const x of [-0.005, 0.005]) oval(x, 0.014, z, 0.0025, 0.0004, 0.0025, 0x725c42);
  }
  const ink = 0x153e51,
    chrome = 0xd6d5c8;
  const tip = (x, h = 0) => [x, h, 0.131 + x * 0.137];
  rod(tip(-0.114), tip(0.014), 0.0058, ink, paint.lacquer, 20);
  for (const x of [-0.113, -0.085, -0.081, 0.014, 0.042])
    rod(tip(x), tip(x + 0.002), 0.0062, chrome, paint.metal, 16);
  rod(tip(-0.119), tip(-0.114), 0.0043, chrome, paint.metal);
  rod(tip(-0.109, 0.006), tip(-0.107, 0.009), 0.0017, chrome, paint.metal);
  rod(tip(-0.107, 0.009), tip(-0.074, 0.008), 0.0015, chrome, paint.metal);
  rod(tip(0.014), tip(0.043), 0.0059, 0x282732, paint.rubber);
  for (let i = 0; i < 6; i++) {
    const x = 0.02 + 0.003 * i;
    rod(tip(x), tip(x + 0.001), 0.006, 0x51505a, paint.rubber);
  }
  for (let j = 0; j < 7; j++) {
    const x = 0.043 + j * 0.0018;
    rod(tip(x), tip(x + 0.00186), 0.0058 - j * 0.00078, chrome, paint.metal, 16);
  }
  rod(tip(0.055), tip(0.058), 0.00063, 0x23212c, paint.metal);
}

export function fitOut(m) {
  controller(m);
  benchKit(m);
  diecast(m);
  stonecrop(m);
  const { box, rod, ring, pipe, group, oval, panel, surface } = m;
  const { timber, metal, light, plain, leather, paper } = paint;
  const oak = 0x98603f,
    black = 0x1c2026,
    brass = 0xc59045,
    white = 0xffe2b3;
  // A slim inspection batten hangs beside the board on two joists.
  for (const z of [0.653, 1.169]) {
    box(-0.787, 2.381, z, 0.067, 0.015, 0.044, black, metal);
    rod([-0.787, 2.382, z], [-0.787, 2.221, z], 0.012, 0x938d82, metal);
    rod([-0.829, 2.222, z], [-0.751, 2.222, z], 0.016, black, metal, 10);
  }
  group([-0.787, 2.22, 0.911], [0, 0, -0.327], () => {
    box(0, 0, 0, 0.119, 0.047, 0.753, black, metal, [], 0.009);
    box(0, -0.022, 0, 0.101, 0.014, 0.714, 0xd0cec9, metal, [], 0.006);
    box(0, -0.031, 0, 0.089, 0.011, 0.703, 0xffeed6, light, [], 0.004);
    for (const z of [-0.354, 0.354]) box(0, -0.007, z, 0.131, 0.061, 0.036, black, metal, [], 0.011);
  });
  pipe(
    [
      [-0.787, 2.216, 0.544],
      [-0.801, 2.268, 0.48],
      [-0.82, 2.37, 0.527],
      [-0.791, 2.423, 0.617],
    ],
    0.007,
    black,
    paint.rubber,
    9,
  );
  group([1.75, 0, 3.19], [0, -PI / 2, 0], () => {
    box(0, 0.887, 0, 1.16, 0.061, 0.696, 0xc48e57, timber, [], 0.012);
    box(0, 0.779, -0.02, 1.065, 0.168, 0.566, oak, timber, [], 0.008);
    for (const s of [-1, 1]) {
      for (const z of [-0.237, 0.237]) box(0.497 * s, 0.38, z, 0.063, 0.76, 0.065, black, metal);
      box(0.497 * s, 0.172, 0, 0.061, 0.041, 0.53, black, metal);
      box(0.257 * s, 0.776, 0.269, 0.503, 0.139, 0.027, 0xad754b, timber, [], 0.007);
      box(0.257 * s, 0.78, 0.294, 0.139, 0.027, 0.027, brass, metal, [], 0.007);
    }
    box(0, 0.185, -0.255, 1.07, 0.053, 0.047, black, metal);
    box(0, 0.92, 0, 0.523, 0.006, 0.389, 0x1d554e);
    for (let i = 0; i <= 20; i++) box(0.024 * i - 0.24, 0.9232, 0, 0.0008, 0.0003, 0.354, 0xa2966f);
    for (let i = 0; i <= 14; i++) box(0, 0.9232, 0.024 * i - 0.168, 0.485, 0.0003, 0.0008, 0xa2966f);
    group([0, 0.929, 0], [0, -0.076, 0], () => {
      box(0, 0, 0, 0.299, 0.01, 0.212, 0x7b3d28, leather, [], 0.004);
      box(0, 0.007, 0, 0.282, 0.011, 0.201, 0xe6d9ae, paper);
      notebook(m);
    });
    // Spring-balanced lamp, shade lip, pivot screws and power cord.
    const base = [0.426, 0.96, -0.182],
      hinge = [0.267, 1.277, -0.25],
      head = [0.153, 1.592, 0.006];
    rod([0.426, 0.919, -0.182], base, 0.112, 0x2b3838, metal, 24);
    for (const z of [-0.012, 0.012]) {
      const off = (p) => [p[0], p[1], p[2] + z];
      rod(off(base), off(hinge), 0.009, black, metal);
      rod(off(hinge), off(head), 0.009, black, metal);
    }
    for (const p of [base, hinge, head])
      rod([p[0], p[1], p[2] - 0.035], [p[0], p[1], p[2] + 0.035], 0.023, brass, metal);
    pipe(
      [
        [0.433, 0.946, -0.21],
        [0.52, 0.93, -0.265],
        [0.585, 0.86, -0.331],
        [0.513, 0.53, -0.37],
        [0.24, 0.015, -0.35],
      ],
      0.005,
      black,
    );
    group(head, [0.16, 0, -0.48], () => {
      surface(
        28,
        8,
        (u, v) => {
          const r = 0.055 + 0.091 * v ** 1.32;
          return [r * Math.cos(TAU * u), -0.164 * v, r * Math.sin(TAU * u)];
        },
        0x176456,
        paint.lacquer,
      );
      rod([0, -0.164, 0], [0, -0.161, 0], 0.142, 0xffce79, light, 32);
      ring(0, -0.165, 0, 0.144, 0.006, brass, metal, [PI / 2, 0, 0]);
      oval(0, -0.156, 0, 0.062, 0.058, 0.062, white, light);
      rod([0, 0, 0], [0, 0.055, 0], 0.044, black, metal);
    });
    const books = [0xc29b48, 0xab3521, 0x45656e, 0x203d5e];
    for (const [i, c] of books.entries())
      group([-0.397, 0.939 + i * 0.047, -0.09], [0, 0.07 * Math.sin(2 * i), 0], () => {
        box(0, 0, 0, 0.211, 0.045, 0.285, c, leather, [], 0.005);
        box(0.009, 0, -0.007, 0.206, 0.033, 0.281, 0xd8cea5, paper);
        for (const x of [-0.068, 0.068]) box(x, 0, 0.143, 0.008, 0.042, 0.002, brass, metal);
      });
    const rng = randomSequence(165);
    rod([-0.412, 0.919, 0.172], [-0.412, 1.042, 0.172], 0.057, 0x253843, metal, 22);
    for (let i = 0; i < 11; i++) {
      const x = -0.412 + 0.035 * Math.cos(i * 2.4),
        z = 0.172 + 0.034 * Math.sin(i * 2.4);
      rod(
        [x, 1.03, z],
        [x + (rng() - 0.5) * 0.04, 1.066 + rng() * 0.122, z + (rng() - 0.5) * 0.035],
        0.005,
        books[i % 4],
        plain,
        6,
      );
    }
    box(0, 1.544, -0.361, 1.018, 0.766, 0.047, 0x684334, timber);
    box(0, 1.544, -0.33, 0.973, 0.721, 0.027, 0xb7825c, plain);
    for (const [i, tile] of [paint.pass, paint.arch, paint.ridge].entries()) {
      const x = (i - 1) * 0.302;
      panel(x, 1.647, -0.31, 0.255, 0.327, tile, [0, 0, Math.sin(i + 2) * 0.085]);
      rod([x, 1.793, -0.316], [x, 1.793, -0.291], 0.011, 0x922522, metal);
    }
    for (let i = 0; i < 3; i++) indexCard(m, i, -0.234 + 0.212 * i, 1.362, -0.31, (i - 1) * 0.076);
  });
  group([0.734, 1.35, 4.129], [0, PI, 0], () => {
    box(0, -0.053, -0.036, 0.409, 0.297, 0.021, 0x3b2720, metal, [], 0.009);
    box(0, 0, 0, 0.391, 0.157, 0.061, brass, metal, [], 0.011);
    panel(0, 0, 0.034, 0.35, 0.123, paint.post);
    for (const s of [-1, 1]) {
      for (const y of [-0.045, 0.045]) {
        const x = s * 0.184;
        rod([x, y, 0.029], [x, y, 0.034], 0.0049, 0xf6c183, metal, 11);
        box(x, y, 0.0345, 0.007, 0.001, 0.001, black, plain, [0, 0, s * 0.44]);
      }
      box(s * 0.173, -0.127, 0.011, 0.023, 0.069, 0.082, brass, metal, [], 0.004);
      box(s * 0.138, -0.111, 0.058, 0.044, 0.025, 0.031, 0x967445, metal, [], 0.006);
      rod([s * 0.154, -0.109, 0.058], [s * 0.174, -0.109, 0.058], 0.007, white, metal, 12);
    }
    for (const y of [-0.154, -0.1]) box(0, y, 0.006, 0.365, 0.018, 0.093, brass, metal, [], 0.005);
    box(0, -0.127, 0.025, 0.327, 0.041, 0.013, black, plain);
    // The letter lifts the sprung brass flap and catches at the lower lip.
    rod([-0.148, -0.104, 0.059], [0.148, -0.104, 0.059], 0.0081, brass, metal, 17);
    box(0, -0.111, 0.081, 0.286, 0.008, 0.049, 0xc59957, metal, [0.264, 0, 0], 0.0032);
    group([0.008, -0.123, 0.072], [-0.337, 0.03, -0.044], () => {
      box(0, 0.003, -0.018, 0.22, 0.004, 0.041, 0xe7dabb, paper);
      box(0, -0.055, 0, 0.22, 0.114, 0.005, 0xd2c19b, paper, [], 0.0019);
      panel(0, -0.055, 0.0026, 0.219, 0.112, paint.envelope, [], 0xffffff, "envelope");
    });
    box(0, 0.838, 0.08, 0.48, 0.052, 0.22, black, metal, [], 0.016);
    rod([0, 0.801, 0.08], [0, 0.809, 0.08], 0.085, white, light);
  });
  group([-1.988, 1.339, 2.933], [0, PI / 2, 0], () => {
    box(0, 0.663, 0.063, 1.213, 0.043, 0.063, black, metal);
    box(0, 0.64, 0.063, 1.188, 0.012, 0.04, 0xaccdff, light);
    for (const [i, tile] of [paint.ridge, paint.pass, paint.arch].entries()) {
      const x = (i - 1) * 0.439;
      box(x, 0, 0.008, 0.418, 0.65, 0.035, black);
      panel(x, 0, 0.029, 0.394, 0.619, tile);
    }
  });
}
