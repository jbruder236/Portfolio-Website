import { PI, TAU, paint } from "./model.js";

const { metal, rubber } = paint;
const dark = 0x1f222a,
  silver = 0xb6b6af,
  orange = 0xe35420;

// The drawer plate, legends, three index cards and the light plot share
// one 512px cell. Coordinates are in pixels from the top left. Undo the
// two-pixel gutter applied to every cell by both garage shaders.
function patch(m, [left, top, w, h], x, y, z, width, height, rotation) {
  m.group([x, y, z], rotation, () => {
    m.surface(
      1,
      1,
      (u, v) => [
        width * (u - 0.5),
        height * (v - 0.5),
        0,
        (left + w * u - 2.048) / 507.904,
        1 - (top + h * (1 - v) - 2.048) / 507.904,
      ],
      0xffffff,
      paint.tools,
    );
  });
}

const rows = [
  ["Esc", ..."1234567890-=", ["Back", 2], "Del"],
  [["Tab", 1.5], ..."QWERTYUIOP[]", ["\\", 1.5], "Home"],
  [["Caps", 1.75], ..."ASDFGHJKL;'", ["Enter", 2.25], "PgUp"],
  [["Shift", 2.25], ..."ZXCVBNM,./", ["Shift", 1.75], "↑", "PgDn"],
  [["Ctrl", 1.25], ["◆", 1.25], ["Alt", 1.25], ["", 6.25], "Alt", "Fn", "Ctrl", "←", "↓", "→"],
];
const pitch = 0.01905;
function eachKey(draw) {
  for (const [row, keys] of rows.entries()) {
    let left = 0;
    for (const key of keys) {
      const [symbol, width] = typeof key === "string" ? [key, 1] : key;
      const accent = symbol === "Esc" || symbol === "Enter";
      const light =
        (symbol.length === 1 && key === symbol && !/[↑←↓→]/.test(symbol)) || symbol === "" || symbol === "\\";
      const tint = accent ? orange : light ? 0xdad6c6 : 0x41485b;
      draw(symbol, tint, row, left, width);
      left += width;
    }
  }
}
const code = (color) => "#" + color.toString(16).padStart(6, "0");
export function deskPrint(g) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#c1c5c7";
  g.font = "italic 900 81px sans-serif";
  g.fillText("WORKS", 256, 58);
  eachKey((symbol, tint, row, left, width) => {
    const x = 32 * left,
      y = 132 + 32 * row;
    g.fillStyle = code(tint);
    g.fillRect(x, y, width * 32, 32);
    g.fillStyle = tint === 0xdad6c6 ? "#242633" : "#fff8e8";
    g.font = "bold " + (symbol.length > 1 ? 11 : 16) + "px sans-serif";
    g.fillText(symbol, x + width * 16, y + 17, width * 32 - 10);
  });
  // A pinned plot of six bands feeding the strip, in the open space
  // beside the key legends. The index cards below are filled at fit-out.
  g.translate(378, 311);
  g.fillStyle = "#efe3c6";
  g.fillRect(-3, -3, 136, 194);
  g.fillStyle = "#2c3640";
  g.font = "bold 15px monospace";
  g.fillText("SOUND LIGHTING", 64, 28);
  g.fillRect(10, 40, 109, 2);
  g.font = "12px monospace";
  for (let i = 0; i < 6; i++) {
    g.fillStyle = ["#cf3727", "#e9741b", "#bea122", "#4a8857", "#3885aa", "#614ca3"][i];
    g.fillRect(11 + i * 18, 51, 15, 36 - Math.sin(i * 2.8) * 15);
    g.fillRect(11 + i * 18, 121, 15, 16);
    g.fillStyle = "#2c3640";
    g.fillText(i + 1, 18 + i * 18, 110);
  }
  g.fillText("6 BANDS", 64, 151);
  g.fillText("100 GROUPS", 64, 168);
}
export function nameplate(m, x, y, z) {
  patch(m, [30, 9, 452, 94], x, y, z, 0.114, 0.024, []);
}
export function indexCard(m, i, x, y, z, angle) {
  patch(m, [7 + 123 * i, 320, 113, 85], x, y, z, 0.19, 0.144, [0, 0, angle]);
  m.rod(
    [x + 0.071, y + 0.054 + 0.071 * angle, z - 0.008],
    [x + 0.071, y + 0.054 + 0.071 * angle, z + 0.009],
    0.006,
    [0x95412a, 0x224b71, 0xb88428][i],
    metal,
    10,
  );
}
export function lightPlot(m) {
  patch(m, [378, 311, 128, 182], 1.194, 1.17, 0.039, 0.143, 0.198, [0, 0, -0.07]);
}

function keyboard(m) {
  const { box, surface, group } = m;
  for (const x of [-0.134, 0.134]) {
    box(x, 0.0047, -0.042, 0.024, 0.0094, 0.012, dark, rubber);
    box(x, 0.0016, 0.043, 0.024, 0.0032, 0.012, dark, rubber);
  }
  group([0, 0.006, 0], [0.072, 0, 0], () => {
    box(0, 0.007, 0, 0.317, 0.014, 0.107, dark, metal, [], 0.003);
    box(0, 0.0133, 0, 0.315, 0.002, 0.105, 0x808286, metal, [], 0.0007);
    box(0, 0.0147, 0, 0.309, 0.0016, 0.099, 0x101116);
    if (m.draft) {
      box(0, 0.0186, 0, 0.304, 0.0064, 0.095, dark);
      patch(m, [3, 133, 506, 158], 0, 0.022, 0, 0.304, 0.095, [-PI / 2, 0, 0]);
      return;
    }
    eachKey((_, color, row, left, width) => {
      const x = (left + width * 0.5 - 8) * pitch;
      const z = (row - 2) * pitch;
      const top = [0.026, 0.025, 0.024, 0.0245, 0.0255][row];
      // Taper the skirts into a narrower flat printing surface. Split
      // corners keep the caps legible at the oblique entrance angle.
      const w = width * pitch - 0.0013,
        d = pitch - 0.0013;
      surface(
        8,
        1,
        (u, v) => {
          const i = Math.round(u * 8) % 8;
          const a = w * 0.5 - 0.0017 * v,
            b = d * 0.5 - 0.0017 * v;
          const dx = [a, a, a - 0.001, -a + 0.001, -a, -a, -a + 0.001, a - 0.001][i];
          const dz = [b - 0.001, -b + 0.001, -b, -b, -b + 0.001, b - 0.001, b, b][i];
          return [x + dx, 0.015 + (top - 0.015) * v, z + dz];
        },
        color,
      );
      patch(m, [32 * left + 3, 135 + 32 * row, 32 * width - 6, 26], x, top, z, w - 0.0034, d - 0.0034, [
        -PI / 2,
        0,
        0,
      ]);
    });
  });
}

// Separate formed shoulder, rubber gasket and slider. A band of
// brushed steel remains visible at the bottom of the powder coating.
function tumbler(m) {
  const { rod, surface, box } = m;
  const band = (bottom, top, r, color, material = metal) =>
    rod([0, bottom, 0], [0, top, 0], r, color, material, 23);
  band(0, 0.004, 0.033, dark, rubber);
  band(0.004, 0.012, 0.035, silver);
  surface(
    24,
    5,
    (u, v) => {
      const k = Math.round(v * 5),
        r = [0.035, 0.0355, 0.036, 0.04, 0.041, 0.041][k];
      return [r * Math.cos(TAU * u), [0.012, 0.06, 0.075, 0.101, 0.119, 0.205][k], -r * Math.sin(TAU * u)];
    },
    0xc1c8bd,
  );
  band(0.205, 0.216, 0.0412, silver);
  band(0.216, 0.219, 0.041, dark, rubber);
  band(0.219, 0.223, 0.043, 0x444750);
  band(0.223, 0.225, 0.037, 0x1f2329);
  box(0, 0.226, 0.012, 0.021, 0.003, 0.038, 0x111217, rubber, [], 0.0014);
  box(0, 0.229, 0, 0.027, 0.006, 0.027, 0x52565e, 0, [], 0.002);
  for (let i = -1; i <= 1; i++) box(0, 0.232, i * 0.005, 0.018, 0.001, 0.001, 0x929599);
}
function pointer(m) {
  const { shell, box, rod, pipe, surface } = m;
  box(0, 0.0015, 0, 0.172, 0.003, 0.195, 0x22242d, rubber, [], 0.0013);
  box(0, 0.003, 0, 0.168, 0.001, 0.191, 0x31313b, paint.cloth);
  m.group([0, 0.0035, 0], [0, -0.087, 0], () => {
    const profile = shell(
      [
        [-0.054, 0.009, 0.019, 0.006, 0.008],
        [-0.049, 0.011, 0.028, 0.012, 0.011],
        [-0.015, 0.014, 0.03, 0.021, 0.014],
        [0.014, 0.014, 0.032, 0.026, 0.014],
        [0.047, 0.013, 0.028, 0.016, 0.013],
        [0.058, 0.011, 0.018, 0.005, 0.008],
        [0.061, 0.011, 0.008, 0.002, 0.004],
      ],
      0x16171c,
      rubber,
      0.76,
      18,
    );
    for (const side of [-1, 1]) {
      surface(
        6,
        8,
        (u, v) => {
          const [x, y, z] = profile(
            PI / 2 - side * (0.054 + 1.052 * (side > 0 ? 1 - u : u)),
            0.034 + v * 0.359,
          );
          return [x * 1.022, y + 0.0017, z];
        },
        0x424650,
      );
    }
    rod([-0.003, 0.0325, -0.025], [0.003, 0.0325, -0.025], 0.008, 0x15161c, rubber, 14);
    rod([-0.002, 0.0325, -0.025], [0.002, 0.0325, -0.025], 0.0082, 0x8f918a, metal, 14);
    box(0, 0.0407, 0.012, 0.003, 0.0008, 0.012, orange);
    rod([0, 0.011, -0.053], [0, 0.01, -0.065], 0.0036, dark, rubber);
  });
  if (!m.draft)
    for (const side of [-1, 1]) {
      pipe(
        [
          [side * 0.082, 0.0036, -0.094],
          [side * 0.082, 0.0036, 0.094],
        ],
        0.00046,
        0x797882,
        paint.cloth,
        2,
      );
      pipe(
        [
          [-0.082, 0.0036, side * 0.094],
          [0.082, 0.0036, side * 0.094],
        ],
        0.00046,
        0x797882,
        paint.cloth,
        2,
      );
    }
}

// The keyboard faces the seat. Route the cord behind the board,
// between the bottle and the wall, into the rubber desk grommet.
export function desktop(m) {
  m.group([0.761, 0.919, 0.263], [0, 0.36, 0], () => tumbler(m));
  m.group([0.96, 0.919, 0.427], [0, 0.093, 0], () => keyboard(m));
  m.group([1.236, 0.919, 0.417], [], () => pointer(m));
  m.pipe(
    [
      [1.241, 0.933, 0.354],
      [1.247, 0.928, 0.327],
      [1.274, 0.9212, 0.262],
      [1.248, 0.921, 0.208],
      [1.123, 0.921, 0.17],
      [0.974, 0.921, 0.187],
      [0.884, 0.921, 0.124],
      [0.82, 0.923, 0.11],
      [0.802, 0.921, 0.109],
      [0.802, 0.917, 0.109],
    ],
    0.0019,
    dark,
    rubber,
    44,
  );
  m.rod([0.802, 0.918, 0.109], [0.802, 0.921, 0.109], 0.028, 0x363439, rubber, 18);
  m.rod([0.802, 0.92, 0.109], [0.802, 0.922, 0.109], 0.016, 0x131419, rubber, 16);
}

export function topDrawer(m) {
  const { box, rod } = m;
  box(0.594, 0.8, 0.7, 1.393, 0.007, 0.151, 0x26252b, rubber);
  // Shallow socket set. The longest pieces sit below the drawer lip.
  box(0.713, 0.809, 0.695, 0.493, 0.011, 0.056, 0x96341d, 0, [], 0.004);
  for (let i = 0; i < 13; i++) {
    const x = 0.493 + i * 0.035,
      r = 0.01 + i * 0.00058,
      h = 0.84 + i * 0.001;
    rod([x, 0.814, 0.695], [x, h, 0.695], r, silver, metal, 12);
    if (!m.draft) {
      rod([x, h - 0.008, 0.695], [x, h - 0.006, 0.695], r + 0.0005, 0x70747a, metal, 12);
      rod([x, h, 0.695], [x, h + 0.0002, 0.695], r - 0.0026, 0x292933, 0, 6);
    }
  }
  rod([0.997, 0.815, 0.679], [1.246, 0.815, 0.694], 0.01, silver, metal, 9);
  rod([1.128, 0.815, 0.687], [1.25, 0.815, 0.695], 0.013, dark, rubber, 9);
  rod([1, 0.804, 0.679], [1, 0.83, 0.679], 0.019, silver, metal, 14);
  if (!m.draft) {
    rod([1, 0.83, 0.679], [1, 0.832, 0.679], 0.013, 0x575966, metal, 16);
    rod([1, 0.832, 0.679], [1, 0.835, 0.679], 0.007, silver, metal, 14);
    box(1.012, 0.833, 0.684, 0.006, 0.004, 0.019, dark, metal, [0, 0.26, 0], 0.001);
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.09 + 0.119 * i;
    box(x, 0.82, 0.701, 0.102, 0.032, 0.123, i === 1 ? 0x193e54 : 0x4d515a, 0, [], 0.006);
    box(x, 0.837, 0.701, 0.079, 0.003, 0.093, 0x18202c);
  }
}
