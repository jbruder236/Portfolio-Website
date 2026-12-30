import * as T from "../../web/vendor/three.module.min.js";
import {
  group,
  box,
  cylinder,
  disc,
  ring,
  rod,
  hose,
  extrude,
  plane,
  batch,
  turn,
  half,
  finish,
  luminous,
  seed,
  drawing,
} from "./parts.js";
import { grille, sticker } from "./graphics.js";

// Assemble from the service side. +X is to the mechanic's right when
// standing behind the machine. Preserve the open bay from the conversion.
export function electronics(parent, m) {
  parent.rotation.y = Math.PI;
  const back = group(parent);
  const top = new T.Shape();
  top.moveTo(-317, 788);
  top.lineTo(317, 788);
  top.lineTo(317, 1314);
  top.lineTo(-317, 1314);
  top.closePath();
  for (const s of [-1, 1]) {
    const x = s * 154;
    const h = new T.Path();
    h.moveTo(x - 37, 1140);
    h.lineTo(x + 37, 1140);
    h.quadraticCurveTo(x + 46, 1140, x + 46, 1149);
    h.lineTo(x + 46, 1186);
    h.quadraticCurveTo(x + 46, 1195, x + 37, 1195);
    h.lineTo(x - 37, 1195);
    h.quadraticCurveTo(x - 46, 1195, x - 46, 1186);
    h.lineTo(x - 46, 1149);
    h.quadraticCurveTo(x - 46, 1140, x - 37, 1140);
    h.closePath();
    top.holes.push(h);
    box(back, m.rubber, x, 1166, 359, 104, 73, 8);
    box(back, luminous(0xcd9bff), x, 1145, 364, 79, 4, 4);
    box(back, m.rubber, x - 32 * s, 1162, 382, 15, 30, 6);
  }
  const cover = extrude(back, m.black, top, 16, 1.1);
  cover.position.z = 392;
  box(back, m.ply, 0, 1323, 392, 634, 17, 16);
  for (const [x, y, w, h, title, copy, bg] of [
    [0, 1258, 99, 91, "ATTENTION", ["SERVICE ACCESS", "SEGA RALLY", "CHAMPIONSHIP"], "#d1c19d"],
    [236, 1260, 91, 68, "INSPECTED", ["QUALITY CONTROL", "RALLY · 1995"], "#44b683"],
    [-256, 1290, 65, 31, "RALLY", ["UPRIGHT"], "#dfdbe3"],
  ])
    plane(back, finish(0xffffff, 0.89, 0.05, { map: sticker(title, copy, bg) }), x, y, 401.5, w, h);
  for (const s of [-1, 1]) {
    box(back, m.steel, s * 288, 1393, 305, 17, 129, 21, 3).rotation.x = -0.73;
    box(back, m.black, s * 288, 1401, 315, 24, 118, 26, 5).rotation.x = -0.73;
    box(back, m.steel, s * 309, 473, 386, 15, 621, 13);
    box(back, m.charcoal, s * 309, 473, 396, 12, 621, 9);
    for (let i = 0; i < 7; i++) disc(back, m.steel, s * 309, 204 + i * 94, 402, 4, 3, 8);
    box(back, m.steel, s * 211, 727, -96, 69, 44, 11);
    box(back, m.screw, s * 211, 735, -84, 49, 11, 18, 2);
    for (const a of [-1, 1]) disc(back, m.black, s * 211 + a * 22, 726, -89, 3, 6, 6);
  }
  box(back, m.black, 0, 136, 393, 635, 92, 19);
  box(back, m.ply, 0, 94, 406, 635, 7, 18);
  disc(back, m.ply, -28, 137, 403, 35, 4);
  disc(back, m.void, -28, 137, 406, 29, 3);
  for (const s of [-1, 1]) {
    disc(back, m.aged, s * 265, 149, 427, 16, 50);
    disc(back, m.ply, s * 265, 149, 453, 13, 3);
    for (const y of [105, 176]) disc(back, m.steel, s * 286, y, 404, 4.5, 3);
  }
  box(back, m.void, 167, 130, 407, 55, 47, 15, 4);
  box(back, m.black, 175, 130, 427, 36, 34, 49, 4);
  plane(
    back,
    finish(0xffffff, 0.75, 0.08, { map: sticker("CAUTION", ["SERVICE PANEL"], "#ecb639") }),
    215,
    151,
    405,
    56,
    28,
  );
  box(back, m.black, 0, 444, -165, 625, 668, 25);
  box(back, m.steel, -229, 444, -138, 14, 661, 8);
  box(back, m.charcoal, 169, 314, -113, 154, 368, 55, 13);
  for (const s of [-1, 1])
    for (const y of [229, 468]) {
      box(back, m.steel, s * 236, y, -137, 56, 37, 6);
      for (const x of [-21, 21])
        for (const u of [-12, 12]) disc(back, m.screw, s * 236 + x, y + u, -133, 3.4, 4, 8);
    }
  box(back, m.black, 155, 383, -72, 114, 159, 50, 5);
  for (const x of [101, 220]) rod(back, m.steel, [x, 163, -78], [x, 493, -78], 4);
  // White mini tower and expansion slots.
  const tower = group(back, -151, 103, 318);
  box(tower, m.white, 0, 151, -184, 175, 302, 361, 4);
  box(tower, m.charcoal, 0, 153, -1, 166, 287, 6);
  box(tower, m.white, 0, 153, 4, 166, 287, 7, 3);
  box(tower, m.steel, -54, 208, 9, 38, 146, 6);
  box(tower, m.black, -54, 206, 12, 31, 142, 4);
  for (let i = 0; i < 5; i++) {
    box(tower, m.steel, -55, 157 + i * 20, 16, 24, 13, 9);
    box(tower, i % 2 ? m.blue : m.void, -55, 157 + i * 20, 21, 20, 10, 3);
  }
  for (let i = 0; i < 3; i++) {
    disc(tower, [m.red, m.steel, m.blue][i], -63 + i * 9, 267, 17, 4, 3, 18);
  }
  const vents = finish(0xffffff, 0.55, 0.48, { map: grille(384, 96, 23, 6) });
  for (let i = 0; i < 3; i++) plane(tower, vents, -17, 83 + i * 16, 8, 109, 13);
  box(tower, m.void, -24, 38, 10, 89, 48, 6);
  box(tower, m.black, -40, 43, 17, 36, 21, 11);
  box(tower, m.red, -8, 43, 14, 13, 18, 7);
  for (const x of [-75, 75]) for (const y of [18, 282]) disc(tower, m.steel, x, y, 8, 3, 4, 8);
  const roof = group(tower, 0, 303, -165);
  roof.rotation.x = -half;
  box(roof, m.rubber, 0, 0, 0, 134, 234, 3, 3);
  ring(roof, luminous(0xad2721), 0, 48, 3, 42, 2);
  box(roof, luminous(0x6c80ff), 52, 139, 1, 14, 6, 2, 1);
  for (let i = 0; i < 3; i++) box(roof, m.void, -54 + i * 16, 140, 1, 10, 5, 3);
  box(roof, m.rubber, -38, 140, 14, 12, 6, 25, 1);
  hose(
    roof,
    m.rubber,
    [
      [-38, 140, 26],
      [-40, 145, 103],
      [-16, 143, 190],
      [100, 108, 368],
    ],
    2.8,
  );
  disc(roof, m.black, 0, 48, 4, 18, 6);
  plane(
    roof,
    finish(0xffffff, 0.42, 0.4, { map: grille(380, 630, 31, 52), transparent: true, opacity: 0.53 }),
    0,
    0,
    7,
    132,
    231,
  );

  // Fan blades turn beneath an actual perforated grille. No alpha overlay
  // on the rest of the case, so the LEDs only show through the cutouts.
  const spin = group(parent, -129, 318, 339);
  disc(tower, m.void, 22, 215, 15, 50, 12, 56);
  for (let i = 0; i < 10; i++) {
    const a = (i * turn) / 10;
    const blade = group(spin);
    blade.rotation.z = a;
    const part = extrude(
      blade,
      m.steel,
      [
        [6, 0],
        [31, 3],
        [44, 14],
        [44, 22],
        [32, 21],
        [15, 10],
      ],
      2,
      1.5,
    );
    part.rotation.x = 0.16;
  }
  disc(spin, m.charcoal, 0, 0, 1, 15, 9);
  const rgb = drawing(256, 256, (c) => {
    const gr = c.createConicGradient(0, 128, 128);
    for (let i = 0; i < 7; i++) gr.addColorStop(i / 6, "hsl(" + i * 60 + " 100% 69%)");
    c.fillStyle = gr;
    c.beginPath();
    c.arc(128, 128, 107, 0, turn);
    c.arc(128, 128, 76, 0, turn, true);
    c.fill();
  });
  plane(spin, luminous(0xffffff, { map: rgb, alphaTest: 0.5 }), 0, 0, 5.3, 127, 127);
  const grilleMap = drawing(512, 512, (c, w, h) => {
    c.fillStyle = "#f2f1ec";
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "destination-out";
    for (let i = -7; i <= 7; i++)
      for (let j = -7; j <= 7; j++) {
        const y = 256 + i * 34,
          x = 256 + (j + 0.5 * (i % 2)) * 39;
        if (Math.hypot(x - 256, y - 256) > 229) continue;
        c.beginPath();
        for (let k = 0; k < 6; k++)
          c.lineTo(x + 18 * Math.sin((turn * k) / 6), y + 18 * Math.cos((turn * k) / 6));
        c.closePath();
        c.fill();
      }
  });
  plane(tower, finish(0xffffff, 0.48, 0.32, { map: grilleMap, alphaTest: 0.5 }), 22, 215, 30, 111, 111);
  for (const s of [-1, 1])
    for (const a of [-1, 1]) disc(tower, m.steel, 22 + s * 51, 215 + a * 51, 32, 3.2, 4, 6);
  // The converter shelf carries the four-sided amplifier, a small USB
  // controller on yellow headers, and the white jumper strip beside it.
  const rack = group(back, 105, 117, 78);
  box(rack, m.white, 0, 96, 0, 225, 185, 206, 3);
  box(rack, m.aged, 0, -6, 0, 244, 18, 228, 2);
  box(rack, m.steel, 23, 95, 106, 147, 169, 13, 2);
  const amplifier = group(rack, -19, 93, 136);
  box(amplifier, m.black, 0, 0, 0, 120, 148, 58, 6);
  box(amplifier, m.charcoal, 0, 0, 29, 114, 141, 3, 1);
  const badge = drawing(320, 512, (c) => {
    c.fillStyle = "#151618";
    c.fillRect(0, 0, 320, 512);
    c.translate(160, 256);
    c.rotate(-half);
    c.textAlign = "center";
    c.fillStyle = "#ee402e";
    c.fillRect(-256, -23, 512, 7);
    c.font = "900 italic 34px Arial";
    c.fillText("POWER", 0, -43);
    c.font = "bold italic 39px Arial";
    c.fillStyle = "#aaa9a4";
    c.fillText("Pioneer", 0, 44);
    for (const s of [-1, 1])
      for (const dir of [-1, 1]) {
        c.fillStyle = "#2c2c2f";
        c.beginPath();
        c.moveTo(130 * s, 138 * dir);
        c.lineTo(72 * s, 26 * dir);
        c.lineTo(85 * s, 26 * dir);
        c.lineTo(163 * s, 138 * dir);
        c.fill();
      }
  });
  plane(amplifier, finish(0xffffff, 0.36, 0.26, { map: badge }), 0, 0, 30.9, 112, 139);
  for (let x = -53; x < 60; x += 9) box(amplifier, m.black, x, -72, 11, 4, 11, 23);
  box(amplifier, m.red, 0, 73, 12, 109, 4, 19);
  for (let i = 0; i < 9; i++) {
    const x = -46 + i * 11.5;
    box(amplifier, m.void, x, 79, 12, 11, 10, 16);
    box(amplifier, m.brass, x, 84, 12, 7, 2, 11);
    cylinder(amplifier, m.screw, x, 86, 12, 3, 2.5, 10);
    box(amplifier, m.black, x, 87.4, 12, 4, 0.2, 0.87).rotation.y = 0.174 * i;
  }
  box(amplifier, luminous(0x617aff), -54, 76, 24, 4, 4, 4);
  const converter = group(rack, 48, 190, 4);
  box(converter, m.black, 0, 2, 0, 58, 3, 43, 1);
  box(converter, m.blue, 0, 5, 0, 53, 1.6, 37);
  box(converter, m.black, 1, 7.7, 0, 17, 4.5, 14, 0.6);
  box(converter, m.steel, 25, 9, -1, 14, 8, 11, 1);
  box(converter, m.black, 38, 9, -1, 15, 7.6, 10, 1);
  hose(
    rack,
    m.rubber,
    [
      [91, 199, 3],
      [103, 199, 5],
      [143, 234, 36],
      [141, 352, 127],
      [136, 457, 136],
      [77, 512, 209],
      [-55, 472, 309],
      [-151, 317, 385],
      [-205, 297, 335],
    ],
    2.8,
    false,
    58,
  );
  for (const s of [-1, 1]) {
    box(converter, m.yellow, 0, 9, 17 * s, 49, 6, 5);
    for (let i = 0; i < 12; i++) {
      box(converter, m.brass, -22 + 4 * i, 12, 17 * s, 1, 5, 1);
      box(converter, m.steel, -10 + 2 * i, 6, 7 * s, 1, 1, 4);
    }
    for (const x of [-20, 20]) box(converter, m.charcoal, x, 17, 16 * s, 4.1, 11, 4.6);
  }
  for (const [x, col] of [
    [-19, 0xff4d21],
    [15, 0xfcfd57],
  ])
    box(converter, luminous(col), x, 7, 8, 3, 2, 3);
  const patch = group(rack, -35, 195, 11);
  box(patch, m.white, 0, 0, 0, 76, 11, 67, 1);
  const strip = drawing(612, 520, (c) => {
    c.fillStyle = "#faf9eb";
    c.fillRect(0, 0, 612, 520);
    c.fillStyle = "#b9b6ae";
    c.fillRect(12, 250, 588, 20);
    for (const top of [12, 291])
      for (let i = 0; i < 5; i++) {
        c.fillStyle = "#87857c";
        for (let j = 0; j < 15; j++) c.fillRect(21 + 39 * j, top + 18 + i * 40, 14, 13);
      }
  });
  plane(patch, finish(0xffffff, 0.8, 0.02, { map: strip }), 0, 5.6, 0, 75, 65).rotation.x = -half;
  const leads = [m.black, m.red, m.blue, m.yellow, m.white],
    rnd = seed(52);
  for (let i = 0; i < 10; i++) {
    const x = -66 + i * 4.9,
      z = 4 + (i % 3) * 5;
    const x1 = 28 + 4 * (i % 6),
      z1 = i % 2 ? 20 : -12;
    box(rack, m.black, x, 206, z, 3.9, 11, 4);
    box(rack, m.black, x1, 206, z1, 3.6, 11, 4);
    hose(
      rack,
      leads[i % 5],
      [
        [x, 211, z],
        [x, 222 + rnd() * 13, z],
        [-21, 240 + 28 * rnd(), z - 6],
        [x1, 233 + rnd() * 18, z1],
        [x1, 211, z1],
      ],
      1.13,
      false,
      38,
    );
  }
  for (let i = 0; i < 7; i++) {
    const x = -127 + i * 3.5,
      t = 33 + i * 4.9;
    hose(
      back,
      leads[i % 5],
      [
        [x, 750, 188],
        [x - 14, 576, 156],
        [x + 26, 443, 167],
        [x + 97, 367, 62],
        [t - 5, 350, 59],
        [t, 328, 66],
      ],
      1.45,
    );
    box(back, m.black, t, 323, 66, 4, 11, 4);
  }
  for (const y of [485, 582, 694]) {
    const tie = ring(
      back,
      m.white,
      y === 485 ? -108 : -129,
      y,
      y === 485 ? 161 : y === 582 ? 156 : 177,
      14,
      1.65,
      24,
      6,
    );
    tie.rotation.x = half;
    tie.scale.y = 0.63;
  }
  for (const [i, col] of [m.red, m.black, m.black, m.white].entries()) {
    const x = 40 + i * 23;
    hose(
      back,
      col,
      [
        [x, 296, 226],
        [x, 324, 225],
        [x + 62, 325, 187],
        [202 + i * 8, 237, 217],
        [172 + i * 4, 138, 346],
        [168 + i * 4, 129, 380],
      ],
      2.8,
      false,
      34,
    );
  }
  for (const x of [4, 209]) {
    box(back, m.steel, x, 302, 174, 21, 7, 16, 1);
    cylinder(back, m.screw, x, 306, 174, 3.75, 3, 12);
  }
  for (let i = 0; i < 3; i++) {
    const c = [m.blue, m.yellow, m.white][i];
    hose(
      back,
      c,
      [
        [148 + i * 5, 137, 365],
        [145 + i * 9, 111, 336],
        [128 + i * 6, 108, 294],
        [117 + i * 5, 118, 277],
      ],
      1.74,
    );
  }
  box(back, m.white, 122, 119, 270, 19, 15, 30, 2).rotation.y = 0.21;
  box(back, m.white, 274, 605, 33, 63, 97, 61, 7).rotation.z = -0.36;
  for (const y of [583, 632]) box(back, m.black, 244, y, 73, 35, 29, 45, 5);
  for (const [i, points] of [
    [
      [-206, 281, 341],
      [-218, 220, 370],
      [-177, 155, 367],
      [-15, 158, 341],
      [94, 227, 276],
      [162, 323, 138],
    ],
    [
      [-206, 298, 339],
      [-196, 248, 348],
      [-173, 212, 397],
      [-78, 205, 425],
      [6, 467, 349],
      [-17, 787, 279],
    ],
    [
      [-194, 144, 342],
      [-218, 142, 378],
      [-57, 161, 380],
      [101, 125, 268],
      [198, 210, 151],
      [231, 622, 76],
      [245, 632, 92],
    ],
    [
      [-206, 319, 341],
      [-214, 224, 351],
      [-83, 214, 352],
      [52, 304, 337],
      [135, 527, 200],
      [161, 787, 202],
    ],
    [
      [244, 583, 94],
      [188, 591, 106],
      [182, 471, 127],
      [217, 252, 296],
      [199, 156, 328],
      [165, 142, 366],
    ],
    [
      [-26, 767, 317],
      [6, 604, 355],
      [35, 334, 363],
      [28, 147, 468],
      [-84, 142, 468],
      [-125, 205, 408],
      [-185, 211, 331],
    ],
    [
      [178, 129, 449],
      [197, 86, 503],
      [273, 12, 556],
      [385, 7, 510],
      [531, 5, 402],
      [518, 6, 70],
      [594, 6, -117],
      [536, 5, -194],
      [429, 5, -147],
      [414, 5, 98],
      [474, 8, 149],
      [580, 7, 76],
      [554, 10, -95],
      [486, 11, -242],
    ],
    [
      [-75, 761, 183],
      [-82, 547, 197],
      [-36, 322, 356],
      [83, 248, 293],
      [97, 286, 225],
    ],
  ].entries())
    hose(back, i === 7 ? m.red : m.rubber, points, i === 6 ? 6 : 4.2, false, 44, 9);
  const plug = group(back, 482, 15, -260);
  plug.rotation.y = 0.21;
  box(plug, m.black, 0, 0, 0, 34, 24, 49, 6);
  for (const s of [-1, 1]) box(plug, m.steel, s * 7, 0, -32, 2, 8, 16);
  // Grommets at the shelf and rear frame, and a modest amount of the
  // slack visible in the reference when looking down into the open bay.
  for (const [x, z] of [
    [-117, 188],
    [-26, 314],
    [159, 211],
  ]) {
    cylinder(back, m.rubber, x, 745, z, 19, 6, 20);
    cylinder(back, m.charcoal, x, 742, z, 15, 3, 20);
  }
  for (const y of [113, 345, 572]) {
    box(back, m.white, 295, y, 225, 6, 15, 16, 1);
    box(back, m.white, 290, y, 223, 6, 5, 8);
  }
  batch(back, "rear");
  batch(spin, "rear");
  spin.name = "Cooling fan";
  return spin;
}
