import * as T from "../../web/vendor/three.module.min.js";
import { sidePrint } from "./graphics.js";
import { createModel, paint } from "../../web/model.js";

// Measured in mm, in the same local axes as the inspection model. This
// version casts and receives the workshop shadows. It has no independent
// lights, reflections, shadow maps, moving parts or full-resolution decals.
export const placement = { x: 1.015, z: -2.43, yaw: -0.37 };

// Regions of plates.webp, a small render of the cabinet's own UV-mapped
// graphics. Keep the LCD and lightbox emissive and light the ink on the rest.
const plates = [
  [4, 4, 504, 152],
  [4, 164, 504, 284],
  [4, 456, 504, 34],
  [4, 498, 504, 218],
  [4, 724, 268, 280],
  [280, 724, 228, 180],
  [280, 912, 128, 102],
];
const start = 200;
const ivory = 0xfff5e6,
  rubber = 0x161621,
  dark = 0x30303a,
  steel = 0x989694;
const half = Math.PI / 2;

export function standingCabinet() {
  const { group, box, rod, panel, decal, ring, oval, surface, pipe, finish } = createModel();
  function build() {
    // Each horizontal section follows the caster, footrest, dashboard cut
    // and the long sloping back of the header. Add a rubber T-moulding.
    const profile = [
      [46, -316, 399],
      [86, -380, 398],
      [161, -405, 351],
      [345, -405, 238],
      [393, -405, 227],
      [687, -405, 242],
      [729, -405, 267],
      [768, -405, 341],
      [795, -405, 348],
      [939, -405, 259],
      [995, -405, 242],
      [1120, -405, 249],
      [1321, -405, 284],
      [1359, -387, 293],
      [1460, -274, 319],
      [1583, -107, 350],
      [1715, 125, 385],
      [1810, 310, 406],
      [1833, 365, 386],
    ];
    for (const s of [-1, 1]) {
      const x = s * 328;
      const back = profile.map(([y, z]) => [x, y, z]);
      const front = profile.map(([y, , z]) => [x, y, z]);
      for (const side of [-1, 1])
        surface(
          1,
          profile.length - 1,
          (u, v) => {
            const [y, a, b] = profile[Math.round(v * (profile.length - 1))];
            // Increasing depth faces -X. Give each skin its own outward normal.
            return [x + 9 * side, y, a + (b - a) * (side < 0 ? u : 1 - u)];
          },
          side === s ? ivory : rubber,
          paint.plain,
        );
      pipe([...front, ...back.reverse(), front[0]], 11, rubber, paint.rubber, 100);
      decal(sidePrint(s === 1), start + (s === 1 ? 5 : 6));
      box(s * 339, 64, 351, 4, 36, 98, steel, paint.metal);
      for (const [z, y] of [
        [288, 1689],
        [-146, 1513],
        [179, 972],
        [214, 837],
        [18, 753],
        [185, 665],
        [-319, 135],
      ])
        rod([s * 336, y, z], [s * 341, y, z], 6, steel, paint.metal, 7);
      for (const z of [-284, 315]) {
        box(s * 235, 38, z, 23, 22, 39, steel, paint.metal);
        rod([s * 235 - 12, 24, z], [s * 235 + 12, 24, z], 24, rubber, paint.rubber, 12);
      }
      box(s * 300, 1251, 162, 35, 567, 45, rubber, paint.rubber, [-0.147, 0, 0]);
      box(s * 306, 1260, 38, 23, 578, 275, rubber, paint.rubber);
    }
    surface(
      1,
      6,
      (u, v) => {
        const [y, z] = profile[12 + Math.round(v * 6)];
        return [636 * (0.5 - u), y - 12, z + 8];
      },
      dark,
      paint.rubber,
    );
    box(0, 59, 7, 637, 37, 790, rubber, paint.rubber);
    box(0, 89, 0, 634, 17, 788, 0x655e60, paint.rubber);
    box(0, 68, 400, 669, 36, 8, steel, paint.metal);
    box(0, 757, -10, 632, 29, 500, dark, paint.rubber);
    box(0, 423, 222, 636, 671, 23, ivory, paint.plain, [0.02, 0, 0]);
    panel(0, 423, 234, 630, 661, start + 4, [0.02, 0, 0]);
    box(0, 746, 243, 634, 12, 10, steel, paint.metal);
    box(-162, 386, 248, 193, 446, 26, rubber, paint.rubber, [], 12);
    for (const y of [282, 490]) {
      box(-162, y, 258, 169, 204, 21, dark, paint.rubber, [], 8);
      rod([-106, y, 266], [-106, y, 277], 11, steel, paint.metal, 9);
    }
    box(-162, 525, 276, 47, 78, 18, rubber, paint.rubber);
    box(-162, 512, 285, 18, 6, 3, 0xb09561, paint.metal);
    box(-162, 529, 286, 4, 31, 2, 0x030306, paint.rubber);
    box(-162, 438, 275, 62, 51, 21, rubber, paint.rubber);
    box(-162, 447, 286, 45, 11, 2, 0x040409, paint.rubber);
    box(-162, 413, 282, 59, 6, 18, steel, paint.metal);
    box(124, 181, 248, 277, 167, 18, rubber, paint.rubber);
    for (const x of [69, 179]) {
      rod([x, 214, 261], [x, 172, 311], 8, steel, paint.metal, 9);
      box(x, 165, 327, 82, 102, 24, steel, paint.metal, [-0.87, 0, 0], 5);
      for (let i = -3; i <= 3; i++) box(x, 179 + i * 7, 337 - i * 8, 72, 2, 3, dark, paint.rubber);
    }
    box(0, 854, -69, 635, 141, 628, rubber, paint.rubber);
    box(0, 1217, -50, 635, 580, 263, rubber, paint.rubber);
    box(0, 984, 181, 630, 45, 42, dark, paint.rubber, [-0.3, 0, 0]);
    box(0, 1570, 186, 635, 138, 244, rubber, paint.rubber, [0.25, 0, 0]);
    group([0, 1241, 126], [-0.16, 0, 0], () => {
      box(0, 0, -32, 590, 349, 67, dark, paint.rubber, [], 5);
      panel(0, 1, 4, 565, 317.8, start + 1);
    });
    box(0, 1440, 182, 596, 44, 13, steel, paint.metal, [-0.09, 0, 0]);
    panel(0, 1440, 190, 585, 40, start + 2, [-0.09, 0, 0]);
    group([0, 1685, 337], [0.16, 0, 0], () => {
      box(0, 0, -43, 634, 247, 81, rubber, paint.rubber, [], 5);
      box(0, 108, 1, 638, 30, 24, dark, paint.rubber);
      panel(0, 1, 3, 628, 189, start);
      box(0, -95, 4, 635, 2, 3, steel, paint.metal);
      box(0, -122, 0, 638, 7, 11, dark, paint.metal);
    });
    group([0, 875, 276], [-0.53, 0, 0], () => {
      box(0, 0, -42, 640, 270, 89, rubber, paint.rubber, [], 13);
      box(-56, 7, 3, 492, 216, 8, dark, paint.rubber);
      panel(-56, 7, 8, 489, 211, start + 3);
      for (const x of [-273, -214]) {
        rod([x, -47, 8], [x, -47, 21], 18, rubber, paint.rubber, 12);
        rod([x, -47, 21], [x, -47, 25], 12, x === -273 ? 0xffdc39 : 0xff3423, paint.light, 12);
      }
      rod([-12, 8, 11], [-12, 8, 63], 37, rubber, paint.rubber, 14);
      rod([-12, 8, 63], [-12, 8, 90], 16, steel, paint.metal, 12);
      group([-12, 8, 86], [], () => {
        ring(0, 0, 0, 120, 15.7, 0x34343b, paint.leather, [], Math.PI * 2, 39);
        box(0, 0, 0, 224, 28, 14, dark, paint.rubber, [], 4);
        box(0, -59, 0, 29, 117, 14, dark, paint.rubber, [], 4);
        rod([0, 0, -13], [0, 0, 14], 46, dark, paint.rubber, 18);
        rod([0, 0, 13], [0, 0, 19], 33, rubber, paint.rubber, 18);
      });
      box(244, 0, 34, 104, 179, 73, dark, paint.rubber, [], 8);
    });
    box(244, 959, 290, 94, 7, 91, steel, paint.metal);
    for (const x of [209, 279])
      for (const z of [256, 324]) rod([x, 961, z], [x, 967, z], 5, 0xccbbb1, paint.metal, 8);
    box(244, 964, 290, 28, 4, 32, 0x111118, paint.rubber);
    rod([244, 959, 290], [244, 1025, 290], 8, steel, paint.metal, 10);
    oval(244, 1037, 290, 18, 29, 18, dark, paint.rubber);
    // A coarse version of electronics.js on the same service-side axes.
    // The white case and amp stand side by side, with the converter on
    // top of the amp. Leave the lower half open to the driveway.
    group([0, 0, 0], [0, Math.PI, 0], () => {
      const black = 0x0c0c15,
        aged = 0xbe9b65;
      box(0, 1054, 392, 634, 527, 16, 0x252531, paint.rubber);
      box(0, 1323, 392, 634, 17, 16, aged, paint.ply);
      box(0, 1258, 401, 99, 91, 2, 0xd1c19d);
      box(236, 1260, 401, 91, 68, 2, 0x44b683);
      box(-256, 1290, 401, 65, 31, 2, ivory);
      for (const y of [1237, 1250, 1263, 1283]) box(0, y, 402, 72, 5, 2, dark);
      for (const s of [-1, 1]) {
        box(s * 154, 1167, 401, 94, 55, 4, black);
        box(s * 154, 1146, 404, 77, 5, 2, 0x9576be, paint.light);
        box(s * 309, 473, 390, 14, 621, 16, steel, paint.metal);
        box(s * 309, 473, 398, 10, 621, 6, dark);
      }
      box(0, 136, 393, 635, 92, 19, rubber, paint.rubber);
      box(0, 94, 406, 635, 7, 18, aged, paint.ply);
      box(0, 444, -165, 625, 668, 25, rubber, paint.rubber);
      box(0, 780, 74, 634, 19, 638, dark);
      box(167, 130, 413, 55, 47, 31, black);
      box(215, 151, 404, 56, 28, 3, 0xecb639);
      // Mini tower, I/O, power and exhaust.
      box(-151, 252, 134, 175, 308, 361, ivory);
      box(-151, 256, 316, 165, 286, 6, dark);
      box(-151, 256, 322, 161, 282, 7, ivory);
      box(-205, 311, 329, 38, 146, 9, rubber);
      for (let i = 0; i < 5; i++) box(-206, 260 + i * 20, 336, 25, 13, 9, i % 2 ? 0x225cd9 : steel);
      for (let i = 0; i < 3; i++) box(-168, 186 + i * 16, 329, 109, 9, 9, 0x48444d);
      box(-175, 141, 329, 89, 48, 12, rubber);
      box(-159, 146, 336, 12, 18, 4, 0xd11719);
      box(-151, 409, 153, 134, 6, 234, dark);
      box(-99, 413, 292, 15, 3, 7, 0x7e86fc, paint.light);
      rod([-129, 318, 326], [-129, 318, 340], 52, black, paint.rubber, 14);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        box(-129 + 28 * Math.sin(a), 318 + 28 * Math.cos(a), 341, 14, 29, 4, steel, paint.metal, [
          0,
          0,
          -a + 0.34,
        ]);
        ring(
          -129,
          318,
          344,
          44,
          5,
          [0xdf303c, 0xf28230, 0x63de79, 0x36aafa, 0x573ce0, 0xbb35e3][i],
          paint.light,
          [0, 0, a],
          Math.PI / 3,
          3,
        );
      }
      for (let i = -2; i <= 2; i++) box(-129 + i * 18, 318, 350, 4, 100, 4, ivory);
      // Rack, patch strip, amplifier and USB controller.
      box(105, 108, 78, 244, 21, 228, aged, paint.ply);
      box(105, 213, 78, 225, 185, 206, ivory);
      box(128, 212, 184, 147, 169, 13, steel, paint.metal);
      box(86, 210, 214, 120, 148, 58, dark);
      box(86, 210, 244, 113, 141, 3, rubber);
      box(88, 210, 247, 7, 128, 3, 0xeb4a39);
      box(70, 312, 89, 76, 11, 67, ivory);
      box(153, 312, 82, 56, 8, 40, 0x1a4dba);
      for (const s of [-1, 1]) box(153, 318, 82 + s * 17, 47, 8, 5, 0xf1b436);
      for (let i = 0; i < 5; i++) {
        const x = 45 + 9 * i;
        pipe(
          [
            [x, 317, 80],
            [x, 344, 80],
            [89, 369 + i * 6, 92],
            [x + 86, 346, 103],
            [x + 86, 318, 99],
          ],
          2.3,
          [black, 0xc62c25, 0x3164c5, 0xe5ad39, ivory][i],
          paint.rubber,
          8,
        );
      }
      // Keep the plugs attached to the rear rail, I/O and shelf.
      for (const [index, path] of [
        [
          [180, 315, 80],
          [228, 350, 116],
          [239, 571, 235],
          [182, 640, 274],
          [-49, 509, 388],
          [-206, 300, 389],
          [-206, 300, 333],
        ],
        [
          [-110, 780, 190],
          [-105, 562, 286],
          [-59, 406, 411],
          [-70, 177, 423],
          [-190, 153, 403],
          [-191, 146, 333],
        ],
        [
          [-26, 780, 314],
          [3, 558, 357],
          [31, 180, 412],
          [165, 142, 377],
          [186, 209, 164],
        ],
        [
          [-75, 780, 183],
          [-82, 547, 197],
          [-36, 322, 356],
          [83, 248, 293],
          [97, 286, 225],
        ],
        [
          [167, 130, 428],
          [192, 83, 491],
          [262, 15, 536],
          [371, 10, 487],
          [466, 7, 294],
          [456, 7, 10],
          [486, 12, -242],
        ],
      ].entries())
        pipe(path, index === 4 ? 6 : 4.6, index === 3 ? 0xd1251d : rubber, paint.rubber, 12);
      box(482, 15, -260, 34, 24, 49, dark, paint.rubber, [0, 0.21, 0]);
    });
  }
  group([placement.x, 0, placement.z], [0, placement.yaw, 0], build, 0.001);
  const geometry = finish();
  const { paint: ink, uv } = geometry.attributes;
  for (let i = 0; i < ink.count; i++) {
    const id = ink.getW(i) - start;
    if (id < 0) continue;
    const [x, y, w, h] = plates[id];
    uv.setXY(i, (x + 1 + (w - 2) * uv.getX(i)) / 512, (y + 1 + (h - 2) * (1 - uv.getY(i))) / 1024);
    ink.setW(i, id < 2 ? paint.lightbox : paint.decal);
  }
  return geometry;
}

export function workshopCabinet(refresh) {
  const mesh = new T.Mesh(standingCabinet(), null);
  const art = new T.TextureLoader().load(new URL("./plates.webp", import.meta.url).href, () => refresh());
  art.flipY = false;
  art.anisotropy = 4;
  return { mesh, art };
}
