// Standing conversion. Dimensions are in millimetres, estimated from the
// side elevation, front and reverse views in the owner's conversion album.
import * as T from "../../web/vendor/three.module.min.js";
import { parkScene } from "../../web/resources.js";
import {
  group,
  box,
  cylinder,
  disc,
  ring,
  oval,
  rod,
  hose,
  lathe,
  extrude,
  plane,
  mesh,
  batch,
  half,
  turn,
  finish,
  luminous,
  seed,
  shadow,
  lightRig,
  drawing,
} from "./parts.js";
import { graphics, vinyl, sign, dashboard, grille, gearGate, splash } from "./graphics.js";
import { electronics } from "./electronics.js";

import { placement } from "./upright.js";

function finishes() {
  const grain = drawing(
    384,
    384,
    (c, w, h) => {
      const r = seed(17),
        pixels = c.createImageData(w, h);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const v = 80 + r() * 158;
        pixels.data.set([v, v, v, 255], i);
      }
      c.putImageData(pixels, 0, 0);
    },
    3,
  );
  grain.colorSpace = T.NoColorSpace;
  const textured = (col, rough, scale = 0.00011) =>
    finish(col, rough, 0.05, { bumpMap: grain, bumpScale: scale });
  return {
    cream: textured(0xfaf5ed, 0.41, 0.00005),
    black: textured(0x19191e, 0.5),
    charcoal: textured(0x29292f, 0.56),
    vinyl: textured(0x242329, 0.48, 0.00014),
    tread: textured(0x434242, 0.9, 0.00026),
    rubber: finish(0x111015, 0.6),
    void: finish(0x06060a, 0.98),
    steel: finish(0x999697, 0.41, 0.8),
    chrome: finish(0xe0dcd5, 0.2, 0.89),
    aged: finish(0x987b5a, 0.5, 0.54),
    brass: finish(0xd6a76a, 0.34, 0.8),
    white: finish(0xe7e3df, 0.41, 0.26),
    screw: finish(0xb7b5aa, 0.28, 0.72),
    ply: finish(0x9e7952, 0.86),
    red: finish(0xa91612, 0.42),
    blue: finish(0x214e98, 0.5),
    yellow: finish(0xd49821, 0.5),
  };
}

function screw(parent, m, x, y, z, r = 5) {
  disc(parent, m.screw, x, y, z, r, 1.8, 16, r * 0.9);
  box(parent, m.rubber, x, y, z + 1, r, 1, 0.4);
  box(parent, m.rubber, x, y, z + 1, 1, r, 0.4);
}

// The rebates at the knee, footrest, rear caster and the continuous radiused
// slope from the marquee are part of the silhouette, on both sides.
function cheek(parent, m, s, art) {
  const path = new T.Shape();
  path.moveTo(406, 1809);
  path.bezierCurveTo(408, 1831, 392, 1845, 362, 1832);
  path.bezierCurveTo(57, 1707, -238, 1514, -391, 1355);
  path.quadraticCurveTo(-406, 1339, -406, 1315);
  path.lineTo(-406, 160);
  path.quadraticCurveTo(-406, 56, -315, 46);
  path.lineTo(399, 46);
  path.quadraticCurveTo(408, 73, 393, 94);
  path.lineTo(238, 343);
  path.quadraticCurveTo(225, 365, 227, 393);
  path.lineTo(242, 682);
  path.bezierCurveTo(244, 741, 293, 738, 336, 764);
  path.quadraticCurveTo(361, 775, 341, 808);
  path.lineTo(264, 933);
  path.bezierCurveTo(234, 978, 235, 1001, 248, 1119);
  path.bezierCurveTo(269, 1326, 338, 1527, 406, 1797);
  path.closePath();
  const panel = extrude(parent, m.cream, path, 18, 1.2);
  panel.rotation.y = -half;
  panel.position.x = s * 328;
  const edge = path.getSpacedPoints(200).slice(0, -1);
  hose(
    parent,
    m.rubber,
    edge.map((v) => [s * 326, v.y, v.x]),
    10.1,
    true,
    390,
    10,
  );
  hose(
    parent,
    m.rubber,
    edge.map((v) => [s * 337.7, v.y, v.x]),
    1.52,
    true,
    383,
    6,
  );
  const inside = extrude(parent, m.black, path, 0.6);
  inside.rotation.y = -half;
  inside.position.x = s * 317;
  if (!art) return;
  const outer = group(parent, s * 338, 0, 0);
  outer.rotation.y = s * half;
  vinyl(parent, s === 1 ? art.side : art.left, s === 1);
  for (const [z, y, r] of [
    [288, 1689, 8],
    [-146, 1513, 8],
    [179, 972, 7],
    [199, 860, 5],
    [214, 837, 5],
    [18, 753, 10],
    [185, 665, 6],
    [-319, 135, 6],
  ]) {
    disc(outer, m.steel, -s * z, y, 1, r, 2, 24);
    disc(outer, m.screw, -s * z, y, 3, r * 0.72, 3, 6);
    box(outer, m.rubber, -s * z, y, 4.6, r * 0.78, 1.7, 0.3).rotation.z = y * 0.51;
  }
  // Foot plate, latches and wear along the bottom of the laminate.
  box(outer, m.steel, -s * 351, 64, 2, 98, 36, 4, 2);
  screw(outer, m, -s * 312, 67, 4);
  box(outer, m.steel, s * 152, 104, 3, 28, 63, 5, 2);
  box(outer, m.aged, s * 152, 119, 8, 22, 19, 9, 1);
  hose(
    outer,
    m.chrome,
    [
      [s * 164, 85, 8],
      [s * 164, 135, 11],
      [s * 152, 139, 12],
      [s * 140, 135, 11],
      [s * 140, 85, 8],
    ],
    2.7,
  );
  box(outer, m.steel, s * 152, 94, 14, 21, 37, 6, 2).rotation.x = 0.24;
  const rnd = seed(21 + s);
  for (let i = 0; i < 55; i++) {
    const z = -260 + rnd() * 570,
      r = rnd();
    box(
      outer,
      i % 3 ? m.ply : m.rubber,
      z,
      47 + rnd() * 6,
      0.34,
      r * 1.8 + 0.35,
      1 + r * 6,
      0.24,
    ).rotation.z = rnd() * 1.3;
  }
}

function shell(parent, m, art) {
  for (const s of [-1, 1]) cheek(parent, m, s, art);
  // Bend the upper enclosure to the same arc as the cheek panels.
  const roof = new T.Shape();
  roof.moveTo(380, 1819);
  roof.bezierCurveTo(56, 1690, -237, 1501, -396, 1339);
  roof.lineTo(-396, 1318);
  roof.bezierCurveTo(-237, 1480, 56, 1669, 380, 1798);
  roof.closePath();
  extrude(parent, m.black, roof, 634).rotation.y = -half;
  box(parent, m.rubber, 0, 59, 7, 637, 37, 790, 5);
  box(parent, m.ply, 0, 90, -76, 634, 17, 625);
  box(parent, m.tread, 0, 89, 301, 632, 17, 195, 4);
  for (let i = -29; i <= 29; i++) box(parent, m.tread, i * 10.5, 98.2, 312, 5, 2.6, 174);
  box(parent, m.steel, 0, 68, 400, 669, 36, 8, 3);
  box(parent, m.aged, 0, 53, 406, 666, 4, 3);
  for (const s of [-1, 1]) {
    screw(parent, m, s * 306, 68, 405);
    for (const z of [-284, 315]) {
      const cast = group(parent, s * 235, 0, z);
      box(cast, m.steel, 0, 44, 0, 35, 13, 53);
      for (const a of [-1, 1]) box(cast, m.aged, a * 13, 32, 0, 4, 28, 39, 2);
      cylinder(cast, m.rubber, 0, 24, 0, 24, 21).rotation.z = half;
      cylinder(cast, m.chrome, 0, 24, 0, 8, 34, 12).rotation.z = half;
    }
  }
  // Interior braces are visible through the open back.
  box(parent, m.black, 0, 760, -10, 634, 22, 490);
  box(parent, m.ply, 0, 750, 13, 618, 4, 450);
  for (const s of [-1, 1]) box(parent, m.black, s * 288, 450, 167, 44, 706, 86);
  box(parent, m.rubber, 0, 829, -69, 635, 127, 628, 9);
  box(parent, m.black, 0, 919, -15, 634, 117, 408);
  box(parent, m.black, 0, 1238, -55, 635, 526, 254);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 309, 1263, 155, 16, 562, 174).rotation.x = 0.145;
    // The lower bezel is slanted away from the player.
    box(parent, m.charcoal, s * 301, 1249, 162, 19, 541, 38).rotation.x = -0.147;
  }
  box(parent, m.charcoal, 0, 984, 181, 630, 45, 42, 4).rotation.x = -0.3;
  box(parent, m.rubber, 0, 1000, 132, 602, 35, 80);
  box(parent, m.black, 0, 1026, 103, 613, 17, 73);
  box(parent, m.black, 0, 1570, 186, 635, 138, 244, 6).rotation.x = 0.25;
  box(parent, m.charcoal, 0, 1516, 238, 636, 179, 28).rotation.x = 0.97;
  for (const x of [-251, -102, 102, 251]) screw(parent, m, x, 1485, 232, 4.5);
  batch(parent, "shell");
}

function display(parent, m, art, monitor) {
  const tv = group(parent, 0, 1241, 126);
  tv.rotation.x = -0.16;
  box(tv, m.black, 0, 0, -34, 590, 349, 65, 11);
  box(tv, m.charcoal, 0, 0, -9, 586, 344, 22, 5);
  box(tv, m.void, 0, 1, 1, 572, 325, 5, 2);
  const screen = luminous(0xffffff, { map: monitor ?? splash() });
  screen.name = "Cabinet LCD";
  plane(tv, screen, 0, 1, 4, 565, 317.8);
  // Optical glass produces a restrained environment reflection over the LCD.
  plane(tv, finish(0xffffff, 0.12, 0.55, { transparent: true, opacity: 0.065 }), 0, 1, 4.45, 566, 318);
  box(tv, luminous(0x9fffc8), 256, -166, 2.5, 5, 1.3, 1);
  box(tv, m.steel, 0, -166, 2.2, 22, 2, 0.4);
  for (let i = -1; i <= 1; i++)
    hose(
      parent,
      m.rubber,
      [
        [132 + i * 8, 1122, 82],
        [99 + i * 10, 1040, 113],
        [106 + i * 16, 1010, 128],
        [86 + i * 9, 974, 101],
      ],
      2.4,
    );
  if (!art) return batch(parent, "display");
  const card = group(parent, 0, 1440, 182);
  card.rotation.x = -0.09;
  box(card, m.steel, 0, 0, 0, 596, 44, 13, 3);
  sign(
    card,
    finish(0xffffff, 0.46, 0.05, { map: art.card }),
    0,
    0,
    6.6,
    585,
    40,
    [800, 96],
    [
      [14, 38],
      [796, 14],
      [9, 90],
      [796, 66],
    ],
  );
  batch(parent, "display");
}

function marquee(parent, m, art) {
  const lightbox = group(parent, 0, 1685, 337);
  lightbox.rotation.x = 0.16;
  box(lightbox, m.rubber, 0, 0, -43, 634, 247, 81, 6);
  box(lightbox, m.black, 0, 108, 1, 638, 30, 24, 3);
  const light = luminous(0xfffefa, { map: art.header });
  light.name = "Marquee lightbox";
  const tint = { value: new T.Color(1.32, 0.93, 0.58) };
  light.onBeforeCompile = (shader) => {
    shader.uniforms.tint = tint;
    shader.fragmentShader =
      "uniform vec3 tint;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec2 p = (vMapUv-0.5)*vec2(2.,1.);
      float bulb = exp(-4.*dot(p,p));
      float edge = 0.9 - 0.44*dot(p,p);
      diffuseColor.rgb *= edge*vec3(1.35,1.29,1.24)+tint*(0.66+1.8*bulb);
      diffuseColor.rgb += tint*(0.019+0.085*bulb);
    `,
      );
  };
  sign(
    lightbox,
    light,
    0,
    1,
    3,
    628,
    189,
    [800, 282],
    [
      [12, 10],
      [787, 41],
      [22, 244],
      [764, 269],
    ],
  );
  box(lightbox, m.steel, 0, -95, 4, 635, 2, 3);
  plane(lightbox, finish(0xffffff, 0.4, 0.48, { map: grille(1536, 64, 127, 6) }), 0, -108, 2, 633, 25);
  box(lightbox, m.charcoal, 0, -123, 0, 638, 7, 11, 3);
  batch(parent, "marquee");
  return tint;
}

function coinDoor(parent, m) {
  const door = group(parent, -162, 386, 238);
  function panel(material, y, z, w, h, r, d) {
    const s = new T.Shape();
    const a = w / 2 - r,
      b = h / 2 - r;
    s.moveTo(-a, -h / 2);
    s.lineTo(a, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b);
    s.lineTo(w / 2, b);
    s.quadraticCurveTo(w / 2, h / 2, a, h / 2);
    s.lineTo(-a, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b);
    s.lineTo(-w / 2, -b);
    s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
    s.closePath();
    extrude(door, material, s, d, 1.72).position.set(0, y, z);
  }
  panel(m.rubber, 0, 3, 193, 446, 33, 14);
  panel(m.steel, 0, 9, 184, 438, 29, 5);
  panel(m.black, 0, 12, 182, 436, 29, 7);
  for (const y of [-104, 104]) {
    panel(m.void, y, 16, 167, 203, 19, 4);
    panel(m.black, y, 20, 162, 198, 17, 6);
    disc(door, m.steel, 56, y - 6, 27, 12, 6);
    disc(door, m.chrome, 56, y - 6, 32, 8, 6);
    box(door, m.rubber, 56, y - 6, 35, 2.5, 10, 2);
    for (const a of [-1, 1]) screw(door, m, a * 72, y + 87, 24, 3);
  }
  box(door, m.charcoal, 0, 139, 30, 48, 78, 18, 6);
  box(door, m.rubber, 0, 153, 43, 30, 34, 10, 4);
  box(door, m.aged, 0, 130, 42, 21, 7, 7, 2);
  box(door, m.void, 0, 153, 49, 3, 25, 2);
  box(door, m.charcoal, 0, 48, 32, 64, 52, 22, 7);
  box(door, m.rubber, 0, 49, 43, 51, 38, 5, 2);
  box(door, m.void, 0, 59, 46, 46, 14, 4);
  box(door, m.black, 0, 29, 49, 58, 9, 18, 3);
  box(door, m.steel, 0, 123, 46, 17, 2, 3);
}

function feet(parent, m, art) {
  const wall = group(parent, 0, 423, 222);
  wall.rotation.x = 0.02;
  box(wall, m.cream, 0, 0, 0, 636, 671, 23, 3);
  plane(wall, finish(0xffffff, 0.45, 0.03, { map: art.front }), 0, 0, 11.75, 630, 661);
  box(wall, m.steel, 0, 323, 13, 635, 18, 6);
  box(wall, m.rubber, 0, 335, 12, 640, 6, 14);
  for (const x of [-291, -96, 100, 294]) screw(wall, m, x, 322, 18, 5.5);
  for (const x of [-272, -55]) disc(wall, m.brass, x, -166, 13, 5, 3);
  coinDoor(parent, m);
  batch(parent, "front");
}

function pedals(parent, m) {
  const bracket = group(parent, 124, 181, 240);
  const actions = [];
  box(bracket, m.black, 0, 0, 0, 277, 167, 14, 7);
  box(bracket, m.void, 0, -4, 8, 244, 134, 4, 2);
  for (const x of [-122, 122]) for (const y of [-68, 68]) screw(bracket, m, x, y, 7);
  for (const x of [-55, 55]) {
    box(bracket, m.charcoal, x, 27, 23, 40, 62, 33, 5);
    rod(bracket, m.steel, [x - 27, 33, 32], [x + 27, 33, 32], 7);
    rod(bracket, m.steel, [x, 34, 32], [x, -9, 71], 6);
    const pedal = group(bracket, x, -21, 84);
    pedal.rotation.x = -0.87;
    box(pedal, m.aged, 0, 0, -7, 80, 98, 29, 6);
    box(pedal, m.steel, 0, 0, 9, 82, 102, 14, 5);
    for (let i = -8; i <= 8; i++) box(pedal, m.screw, 0, i * 5, 16, 73, 1.75, 1.6);
    box(pedal, m.chrome, 0, -45, 15, 72, 1, 2);
    pedal.name = x > 0 ? "Throttle" : "Brake";
    actions.push(batch(pedal, "pedals"));
    pedal.removeFromParent();
  }
  batch(parent, "pedals");
  bracket.clear();
  parent.add(bracket);
  bracket.add(...actions);
}

function controls(parent, m) {
  const fascia = group(parent, 0, 875, 276);
  fascia.rotation.x = -0.53;
  box(fascia, m.black, 0, 0, -42, 640, 270, 89, 16, 4);
  box(fascia, m.charcoal, -56, 7, 3, 492, 216, 8, 4);
  plane(fascia, finish(0xffffff, 0.34, 0.36, { map: dashboard() }), -56, 7, 7.4, 489, 211);
  for (const x of [-290, -124, 178]) for (const y of [103, -90]) screw(fascia, m, x, y, 8, 5);
  for (const x of [-310, 306]) screw(fascia, m, x, 0, 2.7, 6);
  const grilleMat = finish(0xffffff, 0.38, 0.66, { map: grille(128, 128, 8, 8) });
  const bell = mesh(fascia, grilleMat, new T.CircleGeometry(17, 48), 149, 78, 8);
  bell.rotation.z = 0.3;
  ring(fascia, m.steel, 149, 78, 9, 17, 1.3);
  // Illuminated arcade buttons protrude through the original printed layout.
  for (const [x, color] of [
    [-273, 0xffc118],
    [-214, 0xf32827],
  ]) {
    disc(fascia, m.rubber, x, -47, 12, 17, 9);
    ring(fascia, m.charcoal, x, -47, 17, 14.8, 2.5);
    const plastic = finish(color, 0.19, 0.06, { emissive: color, emissiveIntensity: 0.68 });
    disc(fascia, plastic, x, -47, 19, 12.8, 7, 48, 12);
    oval(fascia, plastic, x, -47, 22.2, 23.6, 23.6, 2.7);
    ring(fascia, luminous(x < -250 ? 0xffed93 : 0xff6754), x, -47, 22.5, 11.4, 0.4);
  }
  for (const x of [-119, -106, -93, -80])
    for (const y of [-36, -55]) {
      disc(fascia, m.steel, x, y, 9, 4, 3, 6);
      rod(fascia, m.chrome, [x, y, 9], [x, y + 3, 16], 1.5);
    }
  // Wheel column, gaiter and hub, with an independent rotating wheel.
  disc(fascia, m.black, -12, 8, 14, 56, 13, 48, 49);
  disc(fascia, m.steel, -12, 8, 30, 30, 36);
  for (let i = 0; i < 7; i++) disc(fascia, m.rubber, -12, 8, 23 + i * 5, 39 - i * 1.6, 4, 48, 37 - i * 1.6);
  disc(fascia, m.chrome, -12, 8, 67, 16, 34);
  const wheel = group(fascia, -12, 8, 86);
  ring(wheel, m.vinyl, 0, 0, 0, 120, 15.7, 112, 24);
  ring(wheel, m.rubber, 0, 0, -13, 127, 1.3, 104, 6);
  for (let i = 0; i < 36; i++) {
    const a = (i * turn) / 36;
    oval(wheel, m.vinyl, 115 * Math.cos(a), 115 * Math.sin(a), -9.9, 16, 16, 12, 12);
  }
  for (const angle of [0, Math.PI, -half]) {
    const spoke = group(wheel);
    spoke.rotation.z = angle;
    const rim = extrude(
      spoke,
      m.vinyl,
      [
        [8, 36],
        [32, 24],
        [56, 13],
        [91, 12],
        [108, 16],
        [110, -15],
        [91, -12],
        [53, -13],
        [19, -31],
      ],
      15,
      4.7,
    );
    rim.rotation.y = 0.014;
    box(spoke, m.rubber, 83, 0, 11.99, 1.3, 27, 1);
    for (let i = 0; i < 7; i++) {
      const x = 55 + 7 * (i % 4),
        y = i < 4 ? 4 : -4;
      oval(spoke, m.rubber, x, y, 12, 5.7, 5.7, 4.2, 12);
    }
  }
  disc(wheel, m.vinyl, 0, 0, 0, 48, 23, 64, 43);
  ring(wheel, m.rubber, 0, 0, 11, 36.5, 2.8, 64);
  disc(wheel, m.rubber, 0, 0, 13, 34, 6, 64, 32);
  oval(wheel, m.vinyl, 0, 0, 15, 64, 64, 9, 56);
  box(wheel, m.rubber, 0, -14, 18.64, 44, 1.3, 1);
  wheel.removeFromParent();
  // Shifter enclosure, formed from a single bent housing.
  const gear = group(fascia, 244, 0, 6);
  box(gear, m.void, 0, 2, 1, 108, 198, 8, 3);
  const housing = extrude(
    gear,
    m.black,
    [
      [0, -92],
      [16, -92],
      [85, 40],
      [7, 87],
      [0, 91],
    ],
    94,
    2,
  );
  housing.rotation.y = -half;
  // The sloping dashboard supports a horizontal metal gate. Its top
  // plate and lever stay level in cabinet space, including at full zoom.
  const cap = group(gear, 0, 65, 47);
  cap.rotation.x = 0.53 - half;
  box(cap, m.steel, 0, 0, 0, 94, 91, 3.2, 0.6);
  box(cap, m.aged, 0, 0, 2, 84, 86, 1.8, 0.4);
  plane(cap, finish(0xffffff, 0.46, 0.24, { map: gearGate() }), 0, 0, 3.1, 83, 85);
  for (const x of [-35, 35])
    for (const y of [-36, 36]) {
      disc(cap, m.aged, x, y, 3, 5.6, 1.3);
      screw(cap, m, x, y, 4.5, 4.7);
    }
  box(cap, m.void, 0, 0, 3.5, 27, 34, 2.4, 1);
  box(cap, m.rubber, 0, 0, 4.9, 23, 27, 1.7, 0.7);
  box(cap, m.charcoal, 0, 0, 6, 22, 20, 2, 0.6);
  const stick = group(cap, 0, 0, 5);
  stick.rotation.x = 0.53;
  cylinder(stick, m.chrome, 0, 24, 0, 8, 54);
  cylinder(stick, m.steel, 0, 47, 0, 10, 6);
  lathe(stick, m.vinyl, 0, 48, 0, [
    [0, 0],
    [11, 0],
    [13, 2],
    [18, 33],
    [18, 39],
    [17, 44],
    [14, 48],
    [10, 51],
    [5, 52.5],
    [0, 53],
  ]);
  wheel.name = "Wheel";
  stick.name = "Shifter";
  stick.removeFromParent();
  batch(parent, "controls");
  fascia.clear();
  fascia.add(wheel);
  parent.add(fascia);
  batch(wheel, "controls");
  stick.position.set(244, 65 + 5 * Math.cos(0.53), 53 + 5 * Math.sin(0.53));
  fascia.add(stick);
  batch(stick, "controls");
}

// Visitors can arrive on the grid before they have entered the room.
// Assemble the same visible parts without the case art or service bay.
export function controlDeck(monitor) {
  const root = new T.Group();
  root.scale.setScalar(0.001);
  const m = finishes();
  shell(group(root), m);
  pedals(group(root), m);
  controls(group(root), m);
  display(group(root), m, null, monitor);
  weather(root, m);
  return root;
}

export function makeCabinet({ scene, renderer, software, refresh }) {
  const root = group(scene, placement.x, 0, placement.z);
  root.rotation.y = placement.yaw;
  root.scale.setScalar(0.001);
  const art = graphics(refresh),
    m = finishes();
  shell(group(root), m, art);
  feet(group(root), m, art);
  pedals(group(root), m);
  controls(group(root), m);
  const tint = marquee(group(root), m, art);
  display(group(root), m, art);
  const fan = electronics(group(root), m);
  weather(root, m);
  const operate = operator(root);
  root.name = "Rally upright";
  const names = [
    "Laminate and chassis",
    "Coin door and front panel",
    "Pedals",
    "Dashboard",
    "Marquee",
    "Widescreen",
    "Service bay",
  ];
  root.children.forEach((part, i) => (part.name = names[i]));
  shadow(root, 0, 4, 4, 1440, 1500, 0.92, 0.42);
  shadow(root, 0, 7, 5, 1080, 1270, 0.87, 0.56);
  shadow(root, 20, 5, 360, 1290, 790, 0.26, 0.09, 0x8e4e24);
  shadow(root, 135, 5, -390, 1050, 810, 0.27, 0.11, 0x456eca);
  root.updateMatrixWorld(true);

  scene.environment = lightRig();
  scene.environmentIntensity = 0.52;
  scene.add(new T.HemisphereLight(0xf2f6ff, 0xe3c2ad, 0.52));
  const focus = group(scene, placement.x, 1, placement.z);
  function light(color, power, x, y, z) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(focus.position.x + x, focus.position.y + y, focus.position.z + z);
    light.target = focus;
    scene.add(light);
    return light;
  }
  const key = light(0xfff4e9, 1.96, 1.6, 1.7, 2.9);
  light(0xcedfff, 1.09, -2.6, 0.7, -0.21);
  light(0xe1edff, 1.14, 1.5, 1.7, -2.8);
  const bounce = new T.PointLight(0xffc083, 1.06, 2.45, 1.3);
  bounce.position.set(1124, 1552, 644);
  root.add(bounce);
  const sky = new T.PointLight(0x82bbff, 0.85, 2.09, 1.2);
  sky.position.set(-981, 1534, -301);
  root.add(sky);
  const glow = new T.PointLight(0xffb157, 0.083, 0.69, 1.5);
  glow.position.set(0, 1582, 340);
  root.add(glow);
  const worklight = new T.PointLight(0xd5e6ff, 0.46, 1.2, 1.2);
  worklight.position.set(68, 662, -349);
  root.add(worklight);
  const screenLight = new T.PointLight(0xa6caed, 0.105, 0.64, 1.5);
  screenLight.position.set(-90, 1200, 350);
  root.add(screenLight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  key.castShadow = true;
  const res = software ? 1024 : 2048;
  key.shadow.mapSize.set(res, res);
  Object.assign(key.shadow.camera, { left: -1.01, right: 1.01, top: 1.27, bottom: -1.27, near: 0.5, far: 6 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.00019;
  key.shadow.normalBias = 0.0018;
  key.shadow.radius = 3.2;

  const colors = [
    new T.Color(1.9, 0.81, 0.33),
    new T.Color(1.4, 0.22, 0.49),
    new T.Color(0.25, 0.49, 2.5),
    new T.Color(0.22, 1.15, 1.1),
  ];
  let shadowReady = false;
  return {
    root,
    operate(...inputs) {
      operate(...inputs);
      shadowReady = false;
    },
    update(seconds, inspect) {
      if (!shadowReady) {
        renderer.shadowMap.needsUpdate = true;
        shadowReady = true;
      }
      if (!inspect) return;
      const p = (seconds / 4) % colors.length,
        i = Math.floor(p);
      tint.value
        .copy(colors[i])
        .lerp(colors[(i + 1) % colors.length], 0.5 - 0.5 * Math.cos((p - i) * Math.PI));
      glow.color.copy(tint.value);
      fan.rotation.z = seconds * 1.02;
    },
    restore() {
      shadowReady = false;
    },
    park() {
      parkScene(root, key);
      shadowReady = false;
    },
  };
}

// Project sub-millimetre grain in fabrication units. The photographic print
// keeps its original UVs. Scuffs on the painted parts catch grazing light.
function weather(root, m) {
  const rnd = seed(1945);
  const relief = drawing(768, 768, (c, w, h) => {
    c.fillStyle = "#fbfbfb";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 24500; i++) {
      c.fillStyle = i % 2 ? "#7257330e" : "#ffffff58";
      c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 0.6, 1 + rnd());
    }
    for (let i = 0; i < 635; i++) {
      const x = rnd() * w,
        y = rnd() * h;
      c.strokeStyle = i % 6 ? "#5949300d" : "#24180021";
      c.lineWidth = 0.35 + rnd() * 0.6;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rnd() * 18 - 9, y + rnd() * 34 - 16);
      c.stroke();
    }
    for (let i = 0; i < 32; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        r = 11 + rnd() * 63;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "#6d51330c");
      g.addColorStop(1, "#69482300");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  relief.wrapS = relief.wrapT = T.RepeatWrapping;
  for (const material of [m.cream, m.black, m.vinyl, m.tread, m.charcoal]) material.map = relief;
  root.traverse((o) => {
    if (!o.isMesh || o.material.map !== relief) return;
    const { position: p, normal: n, uv } = o.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(n.getX(i)),
        y = Math.abs(n.getY(i)),
        z = Math.abs(n.getZ(i));
      const a = x > y && x > z ? p.getZ(i) : p.getX(i);
      const b = y > x && y > z ? p.getZ(i) : p.getY(i);
      uv.setXY(i, a / 593, b / 593);
    }
  });
}

const steeringLock = 1.86; // radians from centre to either stop

// Intersect the pointer ray with the sloping wheel plane, in the mount's
// frame. Using the rotating wheel's own frame would feed our output back
// into the drag. Track deltas so the grip stays under the same fingertip
// through the bottom of the circle and unwinds immediately at either stop.
export function gripWheel(wheel, camera, canvas, event) {
  if (!wheel?.parent || !camera) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const inverse = wheel.parent.matrixWorld.clone().invert();
  const plane = new T.Plane(new T.Vector3(0, 0, 1), -wheel.position.z);
  const ray = new T.Raycaster(),
    xy = new T.Vector2(),
    hit = new T.Vector3();
  function contact(e) {
    xy.set(((e.clientX - rect.left) * 2) / rect.width - 1, 1 - ((e.clientY - rect.top) * 2) / rect.height);
    ray.setFromCamera(xy, camera);
    return ray.ray.applyMatrix4(inverse).intersectPlane(plane, hit)?.sub(wheel.position);
  }
  const first = contact(event);
  if (!first || first.length() > 163) return;
  const lock = (value) => T.MathUtils.clamp(value, -1, 1);
  let steer = lock(-wheel.rotation.z / steeringLock);
  // A horizontal push on the hub also works in the tight inspection view.
  if (first.length() < 63) {
    const x = first.x,
      start = steer;
    return (e) => lock(start + ((contact(e)?.x ?? x) - x) / 124);
  }
  let last = Math.atan2(first.x, first.y);
  return (e) => {
    const point = contact(e);
    if (!point || point.length() < 46) {
      last = null;
      return steer;
    }
    const now = Math.atan2(point.x, point.y);
    if (last !== null) {
      const delta = now - last;
      steer = lock(steer + Math.atan2(Math.sin(delta), Math.cos(delta)) / steeringLock);
    }
    last = now;
    return steer;
  };
}

// One set of linkages for the interactive inspection and driving cameras.
export function operator(root) {
  const wheel = root.getObjectByName("Wheel"),
    stick = root.getObjectByName("Shifter");
  const gas = root.getObjectByName("Throttle"),
    brake = root.getObjectByName("Brake");
  return (steer = 0, shift = 0, throttle = 0, stop = 0) => {
    wheel.rotation.z = -steer * steeringLock;
    stick.rotation.x = 0.53 + shift * 0.29;
    gas.rotation.x = -0.87 + throttle * 0.31;
    brake.rotation.x = -0.87 + stop * 0.3;
  };
}
