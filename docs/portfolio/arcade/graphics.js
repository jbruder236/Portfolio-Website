// The surviving print was photographed at an angle. Keep its real patina,
// and register the vinyl and lightbox independently of the cabinet geometry.
import * as T from "../../web/vendor/three.module.min.js";
import { drawing, seed, turn, mesh, finish } from "./parts.js";

export function graphics(refresh) {
  const loader = new T.TextureLoader();
  function image(name, callback) {
    const tex = loader.load(new URL("./" + name + ".webp", import.meta.url).href, (t) => {
      callback?.(t.image);
      refresh();
    });
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }
  const left = drawing(1600, 1266, drawLancia);
  const front = drawing(1500, 1650, faceplate);
  const side = image("side", (art) => {
    // The two side panels share the same championship emblem.
    const logo = (map, x, y, w) => {
      const c = map.image.getContext("2d");
      c.save();
      c.resetTransform();
      c.translate(x, y);
      c.scale(w / 415, w / 415);
      c.translate(-429, -173);
      c.clip(
        new Path2D(
          "M222 115 Q222 108 232 108 L287 108 C336 -16 520 -14 567 108 L626 108 Q636 108 635 118 L630 233 Q628 261 597 251 L551 236 L564 263 L546 262 C483 352 369 354 309 278 L282 280 L302 241 L244 265 Q225 267 225 239Z",
        ),
      );
      c.drawImage(art, 0, 0, 800, 633);
      c.restore();
      map.needsUpdate = true;
    };
    logo(left, 757, 350, 829);
    logo(front, 1024, 840, 268);
  });
  return { side, left, front, header: image("header"), card: image("card") };
}

// UV survey of the printed edge in an 800 × 633 reference frame, including
// the cutout at the steering console and the curve along the screen.
export function sidePrint(right) {
  const boundary = [
    [12, 14],
    [680, 11],
    [716, 55],
    [766, 127],
    [793, 178],
    [769, 609],
    [104, 625],
    [87, 579],
    [84, 554],
    [104, 469],
    [102, 419],
    [94, 339],
    [73, 222],
    [44, 105],
  ];
  const shape = new T.Shape(
    boundary.map(([u, v]) => new T.Vector2((right ? u : 800 - u) * 0.828, -v * 0.806)),
  );
  const g = new T.ShapeGeometry(shape);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / (0.828 * 800), 1 + position.getY(i) / (0.806 * 633));
  return g
    .rotateY(right ? Math.PI / 2 : -Math.PI / 2)
    .translate(right ? 338.45 : -338.45, 1409, right ? 282 : 282 - 0.828 * 800);
}

export function vinyl(parent, map, right) {
  const m = finish(0xffffff, 0.32, 0.04, { map });
  mesh(parent, m, sidePrint(right));
}

// A ruled quadrilateral samples a tilted sign without stretching the type
// at a diagonal seam. Coordinates are measured on the contact print.
export function sign(parent, material, x, y, z, w, h, source, corners) {
  const g = new T.PlaneGeometry(w, h, 24, 8),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    const pick = (k) =>
      T.MathUtils.lerp(
        T.MathUtils.lerp(corners[2][k], corners[3][k], u),
        T.MathUtils.lerp(corners[0][k], corners[1][k], u),
        v,
      ) / source[k];
    uv.setXY(i, pick(0), 1 - pick(1));
  }
  return mesh(parent, material, g, x, y, z);
}

function label(c, text, x, y, size, color, weight = 800, width = 2000) {
  c.fillStyle = color;
  c.font = weight + " " + size + "px Arial, sans-serif";
  c.fillText(text, x, y, width);
}
function path(c, d, fill, line, width = 1) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = width;
    c.stroke(p);
  }
}
function dot(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  c.fill();
}
function rect(c, x, y, w, h, color, r = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function flecks(c, w, h, count) {
  const rnd = seed(203);
  for (let i = 0; i < count; i++) {
    c.fillStyle = i % 2 ? "#fff2" : "#25190016";
    c.fillRect(rnd() * w, rnd() * h, 0.7 + rnd() * 2, rnd() * 1.7);
  }
}

function drawLancia(c) {
  c.scale(2, 2);
  c.textAlign = "center";
  rect(c, 0, 0, 800, 633, "#bc271b");
  path(c, "M785 335 Q-360 332 294 580 L742 581Z", "#eee9de");
  path(c, "M785 348 Q-356 344 297 578 L374 578 Q-131 382 778 384Z", "#157dce", "#0d4e9a", 4);
  path(c, "M778 366 Q-214 364 351 578", null, "#0b53af", 6);
  label(c, "LANCIA DELTA HF", 556, 430, 21, "#202028");
  label(c, "INTEGRALE", 556, 449, 17, "#202028");
  // The lower resolution left panel has a different car and a blue sweep.
  // Trace it as vector print so its small lettering remains legible up close.
  c.save();
  c.translate(268, 448);
  const ink = "#22242c";
  path(
    c,
    "M7 30 L18 14 L137 13 L202 55 L300 70 L312 85 L309 109 L271 109 Q267 72 243 76 Q211 76 210 110 L98 110 Q97 71 68 73 Q41 73 37 107 L4 96Z",
    "#f9f8f4",
    ink,
    2,
  );
  path(c, "M34 18 L128 18 L181 55 L26 52Z", "#abc2d4", ink, 2);
  path(
    c,
    "M48 15 L32 52 L41 52 L55 15 M93 15 L93 52 L99 52 L99 15 M135 19 L147 52 L152 52 L138 19",
    "#eee",
    ink,
    1,
  );
  path(c, "M6 36 L30 26 L20 56 L83 56 L44 66 L6 62 M193 54 L285 69 L304 77 L228 70Z", "#dc2925");
  path(c, "M5 58 L63 60 L94 73 L37 68 L8 84 M158 67 L291 73 L313 86 L249 75 L187 85Z", "#2669aa");
  path(
    c,
    "M4 88 L53 67 L87 68 L111 84 L189 83 L298 73 M91 55 L98 103 L186 103 L181 56 M184 56 L201 64",
    null,
    ink,
    1.5,
  );
  rect(c, 117, 61, 38, 37, "#fff");
  label(c, "1", 135, 95, 37, ink);
  label(c, "LANCIA", 172, 99, 7, "#1e3283");
  for (const x of [68, 241]) {
    dot(c, x, 101, 27, ink);
    dot(c, x, 101, 19, "#a2a7ae");
    dot(c, x, 101, 14, "#eee");
    dot(c, x, 101, 5, ink);
    for (let i = 0; i < 8; i++)
      dot(c, x + 11 * Math.cos((i * turn) / 8), 101 + 11 * Math.sin((i * turn) / 8), 2, ink);
  }
  rect(c, 291, 81, 17, 9, "#ffffee");
  c.restore();
  for (let i = 0; i < 6; i++) {
    const blue = "#164b9c",
      white = "#f3f3ed";
    const x = 20 + i * 120;
    rect(c, x, 575, 120, 58, i % 2 ? blue : white);
    label(c, "Special Stage", x + 60, 598, 15, i % 2 ? white : blue, 900, 110);
    label(c, "EXCITING MOTOR SPORTS", x + 60, 611, 7, i % 2 ? white : blue);
  }
  flecks(c, 800, 633, 24000);
}

function faceplate(c) {
  c.scale(2.5, 2.5);
  c.textAlign = "center";
  rect(c, 0, 0, 600, 660, "#ede7d8");
  for (const [dy, col, h] of [
    [0, "#008048", 58],
    [88, "#164994", 30],
    [118, "#d92c21", 27],
  ]) {
    c.save();
    c.translate(0, dy);
    path(c, "M45 339 L600 44 v" + h + " L45 " + (339 + h) + "Z", col);
    c.restore();
  }
  rect(c, 321, 85, 178, 198, "#e8e3da");
  rect(c, 325, 88, 170, 49, "#c32417");
  rect(c, 334, 93, 152, 38, "#eee5d8");
  rect(c, 336, 95, 148, 34, "#bb251a");
  label(c, "CG", 364, 122, 30, "#eee6da");
  label(c, "RALLY", 436, 111, 15, "#eee6da", 900);
  label(c, "Driving", 436, 125, 12, "#eee6da");
  path(c, "M382 170 L420 145 H437 L413 244 H391 L410 169 L379 183 Z", "#1d1c22");
  rect(c, 325, 248, 170, 31, "#1b346a");
  label(c, "COMPETITION", 410, 270, 14, "#d2b7a8", 800);
  rect(c, 119, 194, 48, 9, "#fff5df");
  label(c, "50¢", 143, 201, 7, "#1c151a");
  flecks(c, 600, 660, 8000);
}

export function dashboard() {
  return drawing(2100, 900, (c) => {
    c.scale(3, 3);
    const black = "#15161c",
      silver = "#e3e2dc";
    const steel = c.createLinearGradient(0, 0, 560, 300);
    for (const [stop, col] of [
      [0, "#72777f"],
      [0.23, "#e1e0d9"],
      [0.5, "#9298a2"],
      [0.75, "#eff1eb"],
      [1, "#909699"],
    ])
      steel.addColorStop(stop, col);
    rect(c, 0, 0, 700, 300, "#232630");
    path(c, "M19 13 H217 Q216 85 266 73 C347 -14 534 -26 600 62 L594 176 H555 V267 H194 V157 H12Z", steel);
    rect(c, 10, 184, 220, 96, steel, 4);
    path(c, "M31 34 L178 34 Q180 93 242 99 L232 152 H15 Z", "#f6d642", "#c8841c");
    rect(c, 33, 16, 150, 24, "#de3726", 12);
    c.textAlign = "center";
    label(c, "VIEW CHANGE", 108, 33, 14, "#ffefde");
    c.textAlign = "left";
    for (const [i, t] of [
      "“NOSE CAM” AND",
      "“VIEW FROM BEHIND” CAN",
      "BE ALTERNATED DURING PLAY BY",
      "USING THE VIEW CHANGE BUTTON.",
    ].entries()) {
      label(c, t, 27, 64 + i * 23, 12, black, 600, 194);
    }
    rect(c, 22, 203, 81, 47, "#fff4a9", 6);
    rect(c, 108, 203, 82, 47, "#faf9ed", 6);
    c.textAlign = "center";
    label(c, "START", 82, 230, 12, black, 900, 33);
    label(c, "VIEW", 168, 223, 11, "#162d66", 900, 32);
    label(c, "CHANGE", 168, 236, 10, "#162d66", 900, 35);
    function gauge(x, y, r, n) {
      c.save();
      c.translate(x, y);
      dot(c, 0, 0, r, black);
      dot(c, 0, 0, r - 6, silver);
      for (let i = 0; i <= n * 4; i++) {
        c.save();
        c.rotate(-2.31 + (i * 4.62) / (n * 4));
        rect(c, -0.7, -r + 6, i % 4 ? 1 : 2, i % 4 ? 5 : 9, i < n * 3.6 ? black : "#b31916");
        if (i % 4 === 0) label(c, i / 4, 0, -r + 24, 8, black);
        c.restore();
      }
      c.rotate(-1.12);
      path(c, "M-2 11 L0 " + (10 - r) + " L2 11Z", "#ca311d");
      dot(c, 0, 0, 4, black);
      c.restore();
    }
    gauge(312, 103, 43, 7);
    gauge(424, 70, 45, 9);
    gauge(535, 109, 52, 8);
    label(c, "RPM × 1000", 424, 91, 6, black);
    for (const [x, y, items] of [
      [205, 203, ["OIL", "TEMP", "FUEL"]],
      [532, 196, ["DEF", "SUS", "BRK"]],
      [483, 22, ["FUEL"]],
    ]) {
      items.forEach((s, i) => {
        const cy = y + i * 25;
        label(c, s, x, cy - 8, 6, black);
        dot(c, x, cy, 6, black);
        dot(c, x, cy, 5, ["#fcdf38", "#084898", "#ed5926"][i]);
        dot(c, x - 1, cy - 2, 1.7, "#fff9");
      });
    }
    for (let i = 0; i < 12; i++) {
      const x = 260 + 19 * (i % 6),
        y = 199 + Math.floor(i / 6) * 27;
      label(c, "P" + i, x, y - 9, 5, black);
      dot(c, x, y, 6, black);
      dot(c, x, y, 5, "#dfc148");
      rect(c, x - 1, y - 7, 2, 10, black);
    }
    label(c, "RUR 0402 US", 652, 294, 7, silver);
    flecks(c, 700, 300, 7500);
  });
}

export function grille(w, h, cols, rows) {
  return drawing(w, h, (c) => {
    const size = w / cols;
    rect(c, 0, 0, w, h, "#36383e");
    for (let y = 0; y <= rows; y++)
      for (let x = -1; x <= cols; x++) {
        const cx = (x + (y % 2) / 2) * size,
          cy = (y * h) / rows;
        dot(c, cx, cy + size * 0.08, size * 0.43, "#868483");
        dot(c, cx, cy, size * 0.42, "#060608");
      }
  });
}

export function sticker(title, copy, bg = "#eee7cd", fg = "#231a14") {
  return drawing(588, 288, (c, w, h) => {
    rect(c, 0, 0, w, h, bg);
    rect(c, 18, 18, w - 36, h - 36, fg);
    rect(c, 22, 22, w - 44, h - 44, bg);
    c.textAlign = "center";
    label(c, title, 294, 86, 46, fg, 900, 495);
    copy.forEach((line, i) => label(c, line, 294, 143 + i * 47, 31, fg, 600, 488));
    flecks(c, w, h, 5500);
  });
}

// Original attraction screen for the browser time trial.
export function splash() {
  return drawing(1280, 720, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    ["#10204d", "#4463a6", "#ff8b56", "#f9d795", "#503660", "#181e2a"].forEach((color, i) =>
      sky.addColorStop(i / 5, color),
    );
    rect(c, 0, 0, w, h, sky);
    const rnd = seed(89);
    for (let i = 0; i < 290; i++) dot(c, rnd() * w, rnd() * 204, rnd() * 2, "#fff6");
    dot(c, 909, 372, 162, "#fff2b4");
    for (let i = 0; i < 4; i++) {
      c.fillStyle = ["#965d74", "#634263", "#392b53", "#171d34"][i];
      c.beginPath();
      c.moveTo(0, h);
      for (let x = -35; x <= 1340; x += 38)
        c.lineTo(x, 331 + i * 59 + Math.cos(x / 128 + 1) * 50 + rnd() * 53 - Math.abs(x - 775) * 0.17);
      c.lineTo(w, h);
      c.fill();
    }
    rect(c, 0, 522, 1280, 200, "#202137");
    path(
      c,
      "M-40 720 Q230 514 824 480 Q1150 461 902 421 Q1201 455 1004 502 Q745 578 732 720Z",
      "#39394b",
      "#eda881",
      11,
    );
    path(c, "M76 720 Q228 558 789 493 Q1140 463 928 425 Q1160 468 854 497 Q288 576 126 720Z", "#fff0c2");
    path(c, "M608 720 Q720 552 953 501 Q1155 463 943 426 Q1153 466 923 501 Q704 552 563 720Z", "#ea684a");
    path(c, "M927 720 L1070 534 L1086 530 L978 720Z M1113 718 L1129 566 L1142 554 L1154 720Z", "#fc743e");
    c.save();
    c.transform(1, 0, -0.25, 1, 104, 0);
    c.textAlign = "left";
    c.shadowColor = "#16152a";
    c.shadowBlur = 6;
    c.shadowOffsetY = 9;
    label(c, "GARAGE", 104, 273, 168, "#fff7ed", 1000, 745);
    label(c, "SEVEN", 106, 413, 169, "#fff7ed", 1000, 652);
    path(c, "M871 152 H1162 V217 L1032 416 H919 L1058 228 H871Z", "#ff5b24", "#fff2db", 9);
    path(c, "M794 261 H1003 L988 281 H794 Z M792 297 H974 L959 317 H792 Z", "#ff873b");
    c.restore();
    c.textAlign = "center";
    rect(c, 392, 582, 511, 80, "#16162bef", 4);
    label(c, "P R E S S    S T A R T", 647, 636, 41, "#fffeec");
    label(c, "J B    /    T I M E     T R I A L", 640, 95, 23, "#fff0c8");
    for (let y = 0; y < h; y += 4) rect(c, 0, y, w, 1, "#00143325");
  });
}

// A worn shift gate. The screen print survives outside the stick's travel.
export function gearGate() {
  return drawing(768, 768, (c) => {
    c.scale(2, 2);
    const metal = c.createLinearGradient(0, 0, 384, 60);
    for (const [s, col] of [
      [0, "#373134"],
      [0.17, "#58504e"],
      [0.5, "#413939"],
      [0.68, "#574644"],
      [1, "#302929"],
    ])
      metal.addColorStop(s, col);
    rect(c, 0, 0, 384, 384, metal);
    c.textAlign = "center";
    const print = "#cf8760";
    label(c, "DOWN", 192, 62, 35, print, 800);
    label(c, "UP", 192, 350, 35, print, 800);
    path(c, "M184 113V90H168L192 68L216 90H200V113Z M184 271V294H168L192 316L216 294H200V271Z", print);
    const r = seed(195);
    for (let i = 0; i < 580; i++) {
      const x = r() * 384,
        y = r() * 384;
      c.strokeStyle = i % 2 ? "#dcd7ce22" : "#130c0828";
      c.lineWidth = r() * 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + r() * 65 - 28, y + r() * 23 - 11);
      c.stroke();
    }
    for (let i = 0; i < 1720; i++) {
      c.fillStyle = i % 3 ? "#d2ad7a58" : "#faf2d940";
      c.fillRect(i % 2 ? 382 - r() * r() * 7 : r() * r() * 8, r() * 384, 1.36, 1.7);
      c.fillRect(r() * 384, i % 2 ? 382 - r() * r() * 14 : r() * r() * 4, 4, 0.95);
    }
    flecks(c, 384, 384, 27000);
  });
}
