import * as T from "../../web/vendor/three.module.min.js";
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
  const { group, box, rod, panel, ring, oval, surface, pipe, finish } = createModel();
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
            return [x + 9 * side, y, a + (b - a) * u];
          },
          side === s ? ivory : rubber,
          paint.plain,
        );
      pipe([...front, ...back.reverse(), front[0]], 11, rubber, paint.rubber, 100);
      panel(s * 338.2, 1158, -52, 566, 470, start + (s === 1 ? 5 : 6), [0, s * half, 0]);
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
        return [636 * (u - 0.5), y - 12, z + 8];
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
    // Service shelf and cable loom, visible from the driveway.
    box(0, 321, -202, 617, 21, 377, steel, paint.metal);
    box(0, 116, -386, 626, 31, 38, dark, paint.rubber);
    box(118, 210, -253, 201, 171, 182, ivory, paint.plain);
    box(-137, 223, -310, 143, 140, 14, 0x267359);
    for (let i = 0; i < 6; i++) box(-190 + i * 21, 224, -321, 15, 75, 14, rubber, paint.rubber);
    for (const x of [-132, 132]) box(x, 1188, -383, 132, 51, 17, 0x827d7a, paint.metal);
    for (let i = 0; i < 3; i++)
      pipe(
        [
          [137, 228, -348],
          [102, 325, -370],
          [-116, 388 + i * 20, -413],
          [-137, 229, -329],
        ],
        5,
        [0xdebda5, rubber, 0xcd4134][i],
        paint.rubber,
      );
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
