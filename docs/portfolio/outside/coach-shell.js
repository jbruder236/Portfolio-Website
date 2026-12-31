import { trim, pane } from "./pressings.js";
import * as T from "../../web/vendor/three.module.min.js";
import {
  group,
  box,
  batch,
  cylinder,
  disc,
  drawing,
  extrude,
  finish,
  half,
  hose,
  oval,
  mesh,
  plane,
  ring,
  rod,
  shadow,
  turn,
} from "../arcade/parts.js";

// The chassis, cab, cladding and cab-over are independent assemblies. Looking
// at the passenger side, drawing coordinates run from the rear towards +Z.
const sides = [-1, 1];
function profile(parent, m, points, x, depth, bevel = 0.0) {
  const piece = extrude(parent, m, points, depth, bevel);
  piece.rotation.y = -half;
  piece.position.x = x;
  return piece;
}
function decal(parent, map, x, y, z, w, h, a = 0) {
  const s = plane(parent, finish(0xffffff, 0.5, 0.16, { map, alphaTest: 0.38 }), x, y, z, w, h);
  s.rotation.y = a;
  return s;
}
function arc(z, y, r, n = 20) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / n);
    return [z + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });
}
function runningGear(root, m) {
  const parts = group(root);
  const { tire, black, chrome, rim, paint, iron } = m;
  box(parts, black, 0, 0.461, -0.21, 1.29, 0.19, 6.87, 0.047);
  for (const s of sides) box(parts, iron, s * 0.55, 0.482, -0.295, 0.12, 0.216, 6.58, 0.028);
  for (const z of [-1.577, 2.932]) {
    rod(parts, iron, [-0.93, 0.368, z], [0.93, 0.368, z], 0.099, 16);
    const dual = z < 0;
    for (const s of sides) {
      const axle = group(parts, s * (dual ? 0.998 : 0.911), 0.367, z);
      axle.rotation.y = s * half;
      for (const offset of dual ? [-0.208, 0] : [0]) {
        disc(axle, tire, 0, 0, offset, 0.367, 0.184, 42);
        for (const side of sides) ring(axle, tire, 0, 0, offset + 0.083 * side, 0.307, 0.056, 44, 8);
        for (let i = 0; i < 5; i++) ring(axle, black, 0, 0, offset - 0.066 + i * 0.033, 0.361, 0.008, 44, 5);
      }
      disc(axle, iron, 0, 0, 0.113, 0.253, 0.053, 36);
      disc(axle, rim, 0, 0, 0.145, 0.217, 0.032, 36);
      ring(axle, chrome, 0, 0, 0.144, 0.229, 0.016, 44, 7);
      disc(axle, chrome, 0, 0, 0.168, 0.097, 0.09, 24);
      for (let i = 0; i < 8; i++) {
        const a = (i * turn) / 8;
        disc(axle, black, 0.17 * Math.cos(a), 0.17 * Math.sin(a), 0.164, 0.034, 0.012, 14);
        disc(axle, chrome, 0.123 * Math.cos(a), 0.123 * Math.sin(a), 0.177, 0.017, 0.044, 6);
      }
      const shroud = arc(z, 0.375, 0.426, 26).map(([z, y]) => [s * (dual ? 1.224 : 1.02), y, z]);
      hose(parts, dual ? rim : paint, shroud, 0.027, false, 35, 8);
      box(parts, tire, s * (dual ? 1.036 : 0.92), 0.277, z - 0.449, 0.27, 0.315, 0.029, 0.013);
    }
  }
  box(parts, chrome, 0, 0.411, -3.761, 2.46, 0.174, 0.225, 0.035);
  box(parts, tire, 0, 0.444, -3.869, 2.48, 0.041, 0.022);
  disc(parts, iron, 0, 0.37, -3.747, 0.086, 0.421);
  batch(parts);
  shadow(root, 0, 0.012, 0, 4.032, 9.25, 0.96, 0.71);
  shadow(root, 0, 0.014, -0.481, 3.609, 8.822, 0.91, 0.68);
  for (const z of [-1.577, 2.932]) for (const x of sides) shadow(root, x, 0.022, z, 0.93, 1.258, 0.89);
}

function drivingSeats(v, m) {
  const charcoal = finish(0x343339, 0.92, 0.02);
  const cloth = finish(0x716b65, 0.93, 0.04);
  const pale = finish(0xb5ab9c, 0.86, 0.08);
  const stripe = finish(0xa76339, 0.88, 0.03);
  box(v, pale, 0, 2.009, 2.021, 1.894, 0.091, 0.961, 0.043);
  box(v, charcoal, 0, 1.107, 2.361, 1.778, 0.042, 1.647);
  // Shoulder belts, individual armrests and cloth high-back seats.
  for (const s of sides) {
    const seat = group(v, s * 0.497, 1.004, 2.021);
    box(seat, charcoal, 0, 0.121, 0, 0.561, 0.242, 0.536, 0.064);
    box(seat, cloth, 0, 0.223, 0, 0.448, 0.115, 0.509, 0.052);
    const recline = group(seat, 0, 0.476, -0.164);
    recline.rotation.x = -0.122;
    box(recline, charcoal, 0, 0, 0, 0.527, 0.539, 0.161, 0.079, 3);
    box(recline, cloth, 0, 0.006, 0.066, 0.392, 0.45, 0.079, 0.032);
    for (const y of [-0.091, -0.063]) box(recline, stripe, 0, y, 0.106, 0.384, 0.014, 0.005);
    for (const t of sides) cylinder(recline, m.rim, t * 0.104, 0.255, 0, 0.011, 0.13, 10);
    box(recline, charcoal, 0, 0.336, 0, 0.352, 0.19, 0.151, 0.068, 3);
    box(recline, cloth, 0, 0.342, 0.066, 0.292, 0.135, 0.029, 0.014);
    box(seat, charcoal, -0.269 * s, 0.391, 0.036, 0.07, 0.068, 0.397, 0.031);
    box(v, pale, s * 0.659, 1.555, 1.521, 0.468, 0.902, 0.083, 0.021);
    rod(v, charcoal, [s * 0.799, 1.171, 1.773], [s * 0.836, 1.888, 1.644], 0.022, 6);
    box(v, m.iron, s * 0.828, 1.874, 1.682, 0.067, 0.109, 0.051, 0.019);
    box(v, pale, s * 0.436, 1.919, 2.342, 0.614, 0.129, 0.081, 0.026).rotation.x = -0.24;
  }
  box(v, charcoal, 0, 1.498, 1.531, 0.901, 0.934, 0.042, 0.02);
  // Two-level dash with defroster and raised instrument binnacle.
  box(v, cloth, 0, 1.165, 2.775, 1.786, 0.186, 0.517, 0.07);
  box(v, charcoal, 0, 1.241, 2.8, 1.741, 0.086, 0.465, 0.032);
  for (const s of sides) {
    for (let i = 0; i < 12; i++) box(v, m.iron, s * (0.174 + 0.039 * i), 1.285, 2.934, 0.019, 0.003, 0.067);
    box(v, m.black, s * 0.756, 1.288, 2.803, 0.136, 0.009, 0.075, 0.004);
  }
  box(v, charcoal, 0.477, 1.298, 2.705, 0.513, 0.146, 0.288, 0.059);
  box(v, m.iron, 0.477, 1.315, 2.56, 0.466, 0.081, 0.01);
  const steering = group(v, 0.482, 1.383, 2.414);
  steering.rotation.x = 0.47;
  ring(steering, m.black, 0, 0, 0, 0.187, 0.018, 41, 9);
  for (const a of [-0.17, Math.PI + 0.17, 3 * half]) {
    rod(steering, charcoal, [0, 0, 0], [0.18 * Math.cos(a), 0.18 * Math.sin(a), 0], 0.022, 8);
  }
  box(steering, charcoal, 0, 0, 0, 0.197, 0.127, 0.071, 0.028);
  rod(v, m.iron, [0.486, 1.383, 2.414], [0.482, 1.237, 2.644], 0.042);
  rod(v, m.black, [0, 1.909, 2.516], [0, 1.819, 2.429], 0.014, 9);
  box(v, m.black, 0, 1.816, 2.428, 0.256, 0.071, 0.035, 0.015);
}
function windscreen(v, m, tint) {
  // Crown all three layers together so the gasket hugs the glass. The
  // wiper blades are sampled over the same curve, including their ends.
  const screen = group(v, 0, 1.575, 2.741);
  screen.rotation.x = -0.676;
  const crown = (x, y) => 0.055 * (1 - (x / 0.937) ** 2) - 0.012 * y * y;
  const seal = trim(
    screen,
    m.black,
    [
      [1.876, 1.095, 0.144, -0.048],
      [1.876, 1.095, 0.138, 0.022],
      [1.864, 1.087, 0.136, 0.037],
      [1.74, 0.979, 0.084, 0.041],
      [1.728, 0.966, 0.078, 0.033],
      [1.725, 0.963, 0.075, 0.021],
    ],
    false,
    7,
    16,
  );
  // Split the two long, straight edges of each radius ring before bending.
  // Use the same projected outline as the transparent pane below.
  const geo = seal.geometry;
  const corners = geo.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    const x = corners.getX(i),
      y = corners.getY(i);
    corners.setZ(i, corners.getZ(i) + crown(x, y));
  }
  geo.computeVertexNormals();
  const sheet = new T.PlaneGeometry(1.751, 0.986, 36, 10);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    const arc = Math.max(0, Math.abs(y) - 0.424);
    const u = x * (1 - 0.062 * (arc / 0.069) ** 2);
    p.setXYZ(i, u, y, 0.024 + crown(u, y));
  }
  sheet.computeVertexNormals();
  mesh(screen, tint, sheet);
  for (const s of sides) {
    box(screen, m.paint, s * 0.932, 0, 0.01, 0.098, 1.099, 0.097, 0.042);
    const anchor = s * 0.231;
    const wiper = (x, y, z) => [x, y, crown(x, y) + z];
    const mount = wiper(anchor, -0.515, 0.062);
    disc(screen, m.tire, ...mount, 0.023, 0.033, 11);
    const x = s * 0.446;
    rod(screen, m.black, mount, wiper(x, -0.389, 0.073), 0.009, 8);
    rod(screen, m.iron, wiper(x - 0.107, -0.395, 0.063), wiper(x + 0.106, -0.381, 0.063), 0.007, 7);
    hose(
      screen,
      m.tire,
      Array.from({ length: 9 }, (_, i) => wiper(x + (i - 4) * 0.083, -0.399 + (i - 4) * 0.006, 0.042)),
      0.008,
      false,
      12,
      7,
    );
    for (const d of [-1, 1])
      rod(
        screen,
        m.iron,
        wiper(x + d * 0.086, -0.391 + d * 0.006, 0.064),
        wiper(x + d * 0.191, -0.398 + d * 0.012, 0.043),
        0.006,
        7,
      );
  }
}

function doorWindow(extra = 0, path = new T.Path()) {
  path.moveTo(1.762 - extra, 1.235 - extra);
  path.lineTo(1.789 - extra, 1.793);
  path.quadraticCurveTo(1.81 - extra, 1.898 + extra, 1.89, 1.899 + extra);
  path.lineTo(2.189, 1.891 + extra);
  path.quadraticCurveTo(2.293 + extra, 1.883 + extra, 2.352 + extra, 1.799);
  path.lineTo(2.789 + extra, 1.235 - extra);
  path.closePath();
  return path;
}
function doors(v, m, front, s, tint) {
  const side = new T.Shape(front.map((pt) => new T.Vector2(...pt)));
  side.holes.push(doorWindow());
  profile(v, m.paint, side, 0.887 * s, 0.224, 0.028);
  const seal = doorWindow(0.015, new T.Shape());
  seal.holes.push(doorWindow(-0.042));
  profile(v, m.black, seal, 1.026 * s, 0.039, 0.004);
  const window = new T.ShapeGeometry(doorWindow(-0.039, new T.Shape()), 12);
  const glass = mesh(v, tint, window, s * 1.023, 0, 0);
  glass.rotation.y = -half;
  const trimX = s * 1.039;
  profile(
    v,
    m.black,
    [
      [2.594, 1.241],
      [2.591, 1.472],
      [2.797, 1.232],
    ],
    trimX,
    0.011,
  );
  box(v, m.black, trimX, 1.061, 1.752, 0.028, 0.201, 0.076, 0.024);
  box(v, m.tire, 1.057 * s, 1.074, 1.73, 0.016, 0.134, 0.024, 0.008);
  rod(v, m.rim, [1.052 * s, 0.998, 1.754], [1.058 * s, 0.998, 1.754], 0.011, 10);
  box(v, m.iron, 1.028 * s, 0.561, 2.034, 0.009, 0.138, 0.996);
  for (const [z, y, h] of [
    [1.627, 1.102, 1.462],
    [2.613, 0.996, 0.479],
  ]) {
    box(v, m.iron, s * 1.03, y, z, 0.006, h, 0.009);
    for (const k of [-1, 1]) box(v, m.rim, s * 1.032, y + k * h * 0.34, z, 0.007, 0.088, 0.01);
  }
  hose(
    v,
    m.iron,
    [
      [s * 1.03, 1.231, 2.613],
      [s * 1.03, 1.249, 2.845],
      [s * 1.03, 1.887, 2.35],
      [s * 1.03, 1.953, 2.199],
      [s * 1.03, 1.961, 1.744],
      [s * 1.03, 1.832, 1.626],
    ],
    0.004,
    false,
    32,
    6,
  );
  box(v, m.black, s * 1.057, 0.421, 2.029, 0.102, 0.094, 0.793, 0.021);
  box(v, m.paint, s * 1.035, 0.28, 1.989, 0.259, 0.061, 0.836, 0.016);
  box(v, m.tire, s * 1.095, 0.321, 1.991, 0.141, 0.022, 0.677);
  for (let j = 0; j < 3; j++) box(v, m.rim, s * (1.049 + j * 0.041), 0.334, 1.992, 0.013, 0.006, 0.651);
  // Two black swing arms and a convex lower mirror.
  for (const y of [1.249, 1.406]) {
    rod(v, m.black, [s * 1.039, y, 2.598], [s * 1.094, y, 2.566], 0.036, 14);
    rod(v, m.tire, [s * 1.087, y, 2.569], [s * 1.339, y + 0.018, 2.253], 0.017, 13);
    rod(v, m.black, [s * 1.301, y + 0.02, 2.301], [s * 1.341, y + 0.016, 2.251], 0.023, 11);
  }
  const mirror = group(v, s * 1.337, 1.383, 2.236);
  mirror.rotation.y = s * 0.265;
  box(mirror, m.black, 0, 0, 0, 0.207, 0.327, 0.118, 0.046, 3);
  const lens = group(mirror, 0, 0, -0.059);
  lens.rotation.y = Math.PI;
  pane(lens, m.chrome, 0.178, 0.293, 0.031, 0.002);
  box(lens, m.black, 0, -0.069, 0.004, 0.184, 0.009, 0.006);
  oval(lens, m.rim, 0, -0.105, 0.003, 0.155, 0.062, 0.021, 12);
}
function cabLamp(v, m, s, mat) {
  const lens = group(v, 0.768 * s, 0.828, 3.71);
  trim(lens, m.rim, [
    [0.378, 0.437, 0.035, -0.023],
    [0.373, 0.432, 0.032, 0.021],
    [0.359, 0.422, 0.031, 0.028],
  ]);
  for (const [y, h, material] of [
    [0.085, 0.218, mat],
    [-0.123, 0.138, m.amber],
  ]) {
    const inset = group(lens, 0, y, 0.025);
    trim(inset, m.tire, [
      [0.349, h + 0.014, 0.022, 0],
      [0.344, h + 0.011, 0.021, 0.013],
      [0.332, h, 0.015, 0.018],
    ]);
    trim(inset, material, [
      [0.32, h - 0.007, 0.015, 0.016],
      [0.318, h - 0.014, 0.012, 0.031],
      [0.291, h - 0.035, 0.009, 0.039],
    ]);
    for (const side of sides) disc(inset, m.rim, 0.158 * side, 0, 0.03, 0.005, 0.009, 8);
  }
  box(v, m.amber, 0.976 * s, 0.846, 3.6, 0.081, 0.284, 0.226, 0.031);
  for (let j = 0; j < 4; j++) box(v, m.rim, 1.017 * s, 0.75 + j * 0.064, 3.602, 0.003, 0.004, 0.172);
}
function lampGlass() {
  const map = drawing(256, 120, (g, w, h) => {
    const glint = g.createRadialGradient(123, 54, 14, 123, 54, 114);
    glint.addColorStop(0, "#fff8dc");
    glint.addColorStop(0.44, "#cdd3dc");
    glint.addColorStop(0.77, "#938e85");
    glint.addColorStop(1, "#616372");
    g.fillStyle = glint;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 43; i++) {
      g.fillStyle = "#131b3929";
      g.fillRect(6 * i, 0, 1, h);
      g.fillStyle = "#ffffff76";
      g.fillRect(6 * i + 1, 0, 2, h);
    }
    for (let j = 0; j < 8; j++) {
      g.fillStyle = "#4c353f5c";
      g.fillRect(0, j * 15, w, 2);
      g.fillStyle = "#ffffff76";
      g.fillRect(0, j * 15 + 2, w, 1);
    }
  });
  return finish(0xfffaf4, 0.186, 0.52, {
    map,
    emissive: 0xffe9ce,
    emissiveMap: map,
    emissiveIntensity: 0.37,
  });
}
function cab(root, m) {
  const v = group(root);
  const { paint, black, iron, chrome, rim } = m;
  const mat = lampGlass();
  // Narrow van cab, deep windscreen, creased fenders, split grille.
  box(v, paint, 0, 0.7, 2.55, 1.586, 0.617, 2.116, 0.089);
  box(v, paint, 0, 1.052, 3.326, 1.605, 0.231, 0.581, 0.021);
  const front = [
    [1.532, 0.29],
    [1.532, 1.914],
    [1.615, 2.041],
    [2.222, 2.017],
    [2.461, 1.93],
    [3.03, 1.202],
    [3.431, 1.148],
    [3.628, 1.031],
    [3.66, 0.46],
    [3.382, 0.372],
    ...arc(2.932, 0.373, 0.449).reverse(),
    [2.482, 0.29],
  ];
  const tint = finish(0x385976, 0.265, 0.076, {
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    side: T.DoubleSide,
  });
  for (const s of sides) doors(v, m, front, s, tint);
  drivingSeats(v, m);
  windscreen(v, m, tint);
  box(v, paint, 0, 2.018, 1.962, 1.997, 0.097, 0.884, 0.042);
  box(v, paint, 0, 1.132, 3.278, 1.814, 0.124, 0.702, 0.061).rotation.x = 0.154;
  box(v, chrome, 0, 0.808, 3.631, 1.969, 0.536, 0.157, 0.047);
  box(v, black, 0, 0.802, 3.718, 1.16, 0.47, 0.035, 0.015);
  for (let j = 0; j < 4; j++) box(v, rim, 0, 0.64 + 0.105 * j, 3.752, 1.145, 0.036, 0.061, 0.012);
  for (let j = -7; j <= 7; j++) box(v, iron, 0.075 * j, 0.821, 3.748, 0.017, 0.412, 0.034);
  oval(v, chrome, 0, 0.816, 3.789, 0.252, 0.118, 0.055);
  oval(v, finish(0x152e5b, 0.2, 0.56), 0, 0.816, 3.802, 0.216, 0.096, 0.053);
  box(v, chrome, 0, 0.474, 3.667, 2.006, 0.219, 0.276, 0.046);
  box(v, black, 0, 0.568, 3.744, 2.011, 0.049, 0.15, 0.019);
  box(v, iron, 0, 0.321, 3.674, 1.951, 0.124, 0.187, 0.032);
  for (const s of sides) {
    cabLamp(v, m, s, mat);
    for (let i = 0; i < 5; i++)
      box(v, black, (0.076 + i * 0.083) * s, 0.321, 3.77, 0.067, 0.061, 0.011, 0.003, 1);
    box(v, black, 0.672 * s, 0.471, 3.81, 0.181, 0.047, 0.011, 0.004);
  }
  const plate = drawing(256, 88, (g, w, h) => {
    g.fillStyle = "#f5ebe0";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#292c47";
    g.font = "bold 59px monospace";
    g.fillText("FREEDOM", 8, 64, 240);
  });
  decal(v, plate, 0, 0.455, 3.818, 0.356, 0.129);
  batch(v);
}

function graphics(s) {
  return drawing(1536, 768, (g, w, h) => {
    if (s > 0) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    g.fillStyle = "#f2f0e7";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#d6d2d0";
    g.fillRect(0, h * 0.792, w, 117);
    g.fillStyle = "#1b325f";
    g.fillRect(0, h * 0.943, w, 13);
    g.fillStyle = "#93353a";
    g.fillRect(0, h * 0.964, w, 5);
    const swipe = (path, color) => {
      g.fillStyle = color;
      g.fill(new Path2D(path));
    };
    swipe("M -10 236 Q 95 -25 496 31 Q 166 31 -10 296 Z", "#aa3548");
    swipe("M -10 312 Q 173 -9 640 58 Q 167 45 -10 353 Z", "#454968");
    swipe("M -12 407 Q 183 134 590 85 Q 203 122 -12 452 Z", "#9d9da6");
    swipe("M -30 158 C 450 606 1126 293 1517 592 C 1197 399 424 590 -30 267 Z", "#263562");
    swipe("M -5 195 C 398 631 1206 239 1532 712 C 1269 352 461 659 -5 292 Z", "#96253b");
    swipe("M 54 287 C 405 612 1080 336 1403 585 Q 1170 497 912 508 Q 304 601 54 287 Z", "#9a989e");
    swipe("M 1467 427 Q 1576 370 1480 457 Q 1308 594 933 667 Q 1479 544 1467 427 Z", "#95263a");
  });
}
function logo() {
  return drawing(688, 140, (g) => {
    g.fillStyle = "#332e37";
    g.textAlign = "center";
    g.font = "italic bold 120px Georgia, serif";
    g.fillText("Coachmen", 344, 109, 646);
    g.fillStyle = "#a08e7e";
    g.fillText("Coachmen", 341, 106, 646);
  });
}
function windowFrame(p, m, x, y, z, h, d, glow, center = true) {
  const frame = group(p, x, y, z);
  frame.rotation.y = Math.sign(x) * half;
  const r = Math.min(0.078, h * 0.143);
  const bevel = (inset, depth) => [d - inset * 2, h - inset * 2, r - inset, depth];
  trim(
    frame,
    m.black,
    [
      bevel(0, -0.031),
      bevel(0, 0.005),
      bevel(0.005, 0.014),
      bevel(0.028, 0.019),
      bevel(0.034, 0.014),
      bevel(0.034, -0.006),
    ],
    false,
  );
  trim(frame, m.iron, [bevel(0.004, 0.014), bevel(0.008, 0.016)], false);
  pane(frame, glow ? m.tint : m.glass, d - 0.064, h - 0.064, r - 0.032, 0.007);
  if (center) {
    box(frame, m.black, 0, 0, 0.018, 0.023, h - 0.046, 0.024, 0.004);
    box(frame, m.rim, 0.012, 0, 0.027, 0.004, h - 0.056, 0.004);
    box(frame, m.black, -0.023, -0.047, 0.026, 0.02, 0.064, 0.01, 0.003);
    box(frame, m.paint, 0, h * 0.5 + 0.024, 0.002, d + 0.059, 0.023, 0.079, 0.009);
  }
}
function cabinGlow() {
  // Suggest raised shades and lockers without constructing the full
  // furnishings until someone actually steps inside.
  return drawing(512, 256, (g, w, h) => {
    const light = g.createLinearGradient(0, 0, 0, h);
    light.addColorStop(0, "#55413d");
    light.addColorStop(0.23, "#ffdd8f");
    light.addColorStop(0.66, "#ff9e53");
    light.addColorStop(1, "#462e2d");
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c78a53";
    for (let i = 0; i < 3; i++) {
      g.fillRect(47 + i * 161, 0, 149, 82);
      g.fillStyle = "#3b2b22";
      g.fillRect(54 + i * 161, 0, 134, 75);
      g.fillStyle = "#c78a53";
    }
    g.fillStyle = "#382732";
    g.fillRect(0, 0, w, 33);
    g.fillRect(32, 80, 448, 6);
    g.fillStyle = "#fff5cd";
    g.fillRect(75, 86, 237, 6);
    g.fillStyle = "#6c4334";
    g.fillRect(192, 118, 142, 67);
    g.fillStyle = "#3d2a2f";
    g.fillRect(197, 123, 132, 57);
    g.fillRect(0, 217, w, 39);
    g.fillStyle = "#ffc47b";
    g.fillRect(261, 125, 6, 55);
    g.fillStyle = "#230f2459";
    for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 9) g.fillRect(0, y, w, 2);
    for (const x of [0, 439]) {
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i % 2 ? "#553529" : "#8d6042";
        g.fillRect(x + i * 8, 0, 8, h);
      }
    }
  });
}
function flank(root, m, s) {
  const entry = group();
  const wall = group(root),
    { paint, rim, black, iron, amber } = m;
  const x = 1.204 * s;
  const line = [
    [-3.666, 0.422],
    [-3.666, 3.186],
    [1.534, 3.186],
    [1.534, 0.422],
    [-1.127, 0.422],
    ...arc(-1.577, 0.373, 0.451).reverse(),
    [-2.029, 0.422],
  ];
  profile(wall, paint, line, x, 0.064, 0.009);
  decal(wall, graphics(s), s * 1.248, 1.992, -1.066, 5.204, 2.371, s * half);
  for (const k of [-3.623, 1.502]) box(wall, rim, 1.256 * s, 1.81, k, 0.038, 2.742, 0.048, 0.014);
  box(wall, rim, s * 1.248, 3.18, -1.071, 0.045, 0.053, 5.188, 0.015);
  box(wall, rim, s * 1.254, 0.855, -1.06, 0.04, 0.037, 5.198, 0.011);
  if (s === -1) {
    windowFrame(wall, m, 1.274 * s, 2.121, -0.526, 0.82, 1.195, true);
    windowFrame(wall, m, 1.274 * s, 2.046, -2.763, 0.731, 1.106, false);
    box(entry, iron, 1.263 * s, 1.748, 0.933, 0.075, 2.18, 0.778, 0.036);
    box(entry, paint, 1.307 * s, 1.749, 0.933, 0.026, 2.097, 0.708, 0.013);
    windowFrame(entry, m, 1.341 * s, 2.229, 0.934, 0.646, 0.461, false, false);
    box(entry, black, 1.344 * s, 1.689, 0.657, 0.045, 0.174, 0.093, 0.013);
    for (let k = 0; k < 3; k++)
      box(entry, iron, s * 1.352, 1.016 + 0.711 * k, 1.288, 0.03, 0.147, 0.048, 0.013);
    hose(
      entry,
      iron,
      [
        [s * 1.363, 1.45, 1.426],
        [s * 1.503, 1.47, 1.426],
        [s * 1.49, 1.803, 1.426],
        [s * 1.354, 1.84, 1.426],
      ],
      0.023,
    );
    for (let i = 0; i < 2; i++) {
      const x = (1.287 + 0.142 * i) * s,
        y = 0.618 - 0.149 * i;
      box(entry, black, x, y, 0.936, 0.316, 0.057, 0.669, 0.016);
      box(entry, rim, x + s * 0.149, y + 0.015, 0.936, 0.023, 0.025, 0.665, 0.005);
      for (let k = 0; k < 4; k++)
        box(entry, iron, x + s * (0.047 + k * 0.027), y + 0.029, 0.936, 0.009, 0.007, 0.631);
    }
    for (const z of [0.679, 1.197]) {
      rod(entry, iron, [s * 1.218, 0.701, z], [s * 1.464, 0.454, z], 0.025, 6);
      rod(entry, iron, [s * 1.192, 0.488, z], [s * 1.444, 0.461, z], 0.021, 6);
      disc(entry, rim, s * 1.31, 0.615, z, 0.028, 0.044, 8);
    }
    for (const y of [1.451, 1.839]) rod(entry, rim, [s * 1.228, y, 1.426], [s * 1.375, y, 1.426], 0.035, 14);
    box(entry, iron, s * 1.367, 1.69, 0.663, 0.015, 0.099, 0.062, 0.004);
    rod(entry, rim, [s * 1.37, 1.622, 0.661], [s * 1.376, 1.622, 0.661], 0.01, 10);
    box(entry, iron, 1.322 * s, 1.241, 0.934, 0.004, 0.027, 0.703);
    box(entry, black, 1.325 * s, 1.253, 0.935, 0.007, 0.007, 0.703);
    box(entry, iron, 1.309 * s, 2.974, 0.933, 0.061, 0.049, 0.802, 0.011);
    box(entry, m.bulb, 1.34 * s, 2.971, 0.933, 0.042, 0.047, 0.228, 0.012);
    rod(wall, paint, [s * 1.337, 3.033, -3.32], [s * 1.337, 3.033, 1.355], 0.071, 14);
    for (const z of [-3.294, 1.348]) box(wall, rim, s * 1.321, 2.027, z, 0.092, 1.989, 0.052, 0.015);
  } else {
    windowFrame(wall, m, x + 0.065, 2.151, -0.251, 0.404, 0.758, true);
    windowFrame(wall, m, x + 0.065, 2.155, -2.889, 0.695, 1.04, false);
  }
  const service = group();
  for (const [z, w] of [
    [-2.79, 1.167],
    [-0.369, 0.822],
  ]) {
    const rimBox = group(service, s * 1.25, 0.973, z);
    rimBox.rotation.y = s * half;
    trim(rimBox, m.iron, [
      [w, 0.528, 0.055, -0.009],
      [w, 0.528, 0.055, 0.019],
      [w - 0.011, 0.517, 0.049, 0.022],
    ]);
    trim(rimBox, m.rim, [
      [w - 0.024, 0.504, 0.047, 0.022],
      [w - 0.03, 0.493, 0.039, 0.028],
    ]);
    trim(rimBox, m.paint, [
      [w - 0.046, 0.477, 0.038, 0.028],
      [w - 0.057, 0.47, 0.035, 0.038],
    ]);
    for (const k of [-1, 1]) {
      disc(rimBox, m.black, k * w * 0.338, -0.135, 0.04, 0.031, 0.015, 15);
      disc(rimBox, m.rim, k * w * 0.338, -0.135, 0.049, 0.017, 0.007, 12);
      box(rimBox, m.iron, k * w * 0.338, -0.135, 0.053, 0.021, 0.005, 0.003);
      rod(rimBox, m.rim, [k * w * 0.35, 0.256, 0.036], [k * w * 0.222, 0.256, 0.036], 0.013, 9);
    }
  }
  for (const z of [-3.367, 1.401]) box(wall, amber, s * 1.274, 0.645, z, 0.033, 0.062, 0.1, 0.015);
  box(wall, paint, s * 1.278, 2.774, -1.247, 0.076, 0.291, 0.374, 0.011);
  for (let i = 0; i < 6; i++) box(wall, iron, 1.321 * s, 2.678 + i * 0.039, -1.247, 0.013, 0.011, 0.251);
  batch(wall);
  if (entry.children.length) wall.add(batch(entry, "house"));
  wall.add(batch(service, "power"));
  return wall;
}

// The extrusion duplicates vertices per face. Blend coincident normals
// along the rolled sheet to remove wide bands at grazing angles.
function soften(geometry) {
  const { position, normal } = geometry.attributes;
  const shared = new Map(),
    normals = [];
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)]
      .map((v) => Math.round(v * 50000))
      .join(",");
    const n = shared.get(key) || new T.Vector3();
    n.add(new T.Vector3().fromBufferAttribute(normal, i));
    shared.set(key, n);
    normals.push(n);
  }
  for (let i = 0; i < normals.length; i++) {
    const n = normals[i].normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
}
function overhang(root, m, mark) {
  const nose = group(root),
    { paint, rim, black, amber } = m;
  const shape = new T.Shape();
  shape.moveTo(1.485, 2.096);
  shape.lineTo(3.036, 2.096);
  shape.bezierCurveTo(3.316, 2.096, 3.365, 2.386, 3.238, 2.615);
  shape.lineTo(2.982, 3.06);
  shape.quadraticCurveTo(2.902, 3.181, 2.734, 3.184);
  shape.lineTo(1.485, 3.184);
  shape.closePath();
  const outer = profile(nose, paint, shape, 0, 2.405, 0.029);
  soften(outer.geometry);
  for (const s of sides) {
    const x = s * 1.234;
    windowFrame(nose, m, x, 2.789, 2.033, 0.426, 0.75, false, false);
    decal(nose, mark, 1.245 * s, 2.361, 2.045, 1.15, 0.207, s * half);
    const seam = [
      [1.53, 2.093],
      [2.916, 2.093],
      [3.159, 2.136],
      [3.278, 2.259],
      [3.299, 2.467],
      [3.204, 2.69],
      [2.955, 3.122],
      [2.781, 3.201],
      [1.53, 3.201],
    ];
    hose(
      nose,
      rim,
      seam.map(([z, y]) => [x, y, z]),
      0.023,
      false,
      44,
      9,
    );
    box(nose, amber, x, 3.064, 2.764, 0.041, 0.047, 0.079, 0.012);
  }
  const label = decal(nose, mark, 0, 2.799, 3.17, 1.209, 0.224);
  label.rotation.x = -0.522;
  for (const x of [-1.074, -0.209, 0, 0.209, 1.074]) {
    box(nose, black, x, 3.113, 2.974, 0.154, 0.071, 0.067, 0.019).rotation.x = -0.49;
    box(nose, amber, x, 3.126, 3.009, 0.139, 0.056, 0.059, 0.024).rotation.x = -0.5;
  }
  box(nose, rim, 0, 2.118, 3.16, 2.402, 0.039, 0.056, 0.01);
  return batch(nose, "frame");
}
function roof(root, m) {
  const top = group(root),
    { paint, black, iron, rim, cap } = m;
  box(top, paint, 0, 3.196, -1.059, 2.467, 0.103, 5.279, 0.043);
  for (const z of [1.029, -2.661]) {
    box(top, rim, 0, 3.252, z, 0.48, 0.046, 0.453, 0.015);
    box(top, cap, 0, 3.314, z, 0.439, 0.084, 0.422, 0.031);
  }
  box(top, black, 0, 3.275, -0.793, 0.746, 0.064, 0.929, 0.031);
  box(top, paint, 0, 3.412, -0.793, 0.849, 0.237, 1.016, 0.085);
  for (const s of sides)
    for (let i = 0; i < 12; i++)
      box(top, iron, s * 0.423, 3.398, -0.758 - 0.039 * i, 0.008, 0.111, 0.014, 0.003);
  for (let i = 0; i < 5; i++) box(top, iron, 0, 3.361 + 0.021 * i, -1.302, 0.596, 0.01, 0.009, 0.004);
  cylinder(top, rim, 0.583, 3.319, -1.797, 0.065, 0.188);
  cylinder(top, paint, 0.583, 3.413, -1.797, 0.092, 0.048);
  return batch(top);
}
function back(root, m, mark) {
  const end = group(root);
  const { paint, glass, black, chrome, rim } = m;
  box(end, paint, 0, 1.808, -3.676, 2.414, 2.768, 0.114, 0.036);
  box(end, black, 0, 2.167, -3.743, 1.463, 0.688, 0.054, 0.025);
  box(end, glass, 0, 2.167, -3.772, 1.391, 0.614, 0.028, 0.011);
  box(end, rim, 0, 2.167, -3.794, 0.026, 0.614, 0.038);
  const freedom = drawing(640, 140, (g) => {
    g.textAlign = "center";
    g.font = "italic bold 122px Georgia,serif";
    g.fillStyle = "#253263";
    g.fillText("Freedom", 320, 111);
  });
  decal(end, freedom, 0, 2.842, -3.743, 1.427, 0.321, Math.PI);
  decal(end, mark, 0, 2.645, -3.744, 0.717, 0.133, Math.PI);
  for (const s of sides) {
    box(end, black, s * 1.017, 0.873, -3.754, 0.244, 0.243, 0.056, 0.011);
    for (const y of [0.822, 0.934]) box(end, m.red, s * 1.017, y, -3.798, 0.22, 0.1, 0.035, 0.012);
    rod(end, chrome, [0.865 + s * 0.128, 0.957, -3.926], [0.865 + s * 0.128, 3.346, -3.926], 0.017);
    for (const y of [1.25, 1.99, 2.776])
      rod(end, chrome, [0.865 + s * 0.128, y, -3.913], [0.865 + s * 0.128, y, -3.68], 0.014);
  }
  for (let y = 1.068; y < 3.34; y += 0.237) rod(end, chrome, [0.737, y, -3.926], [0.993, y, -3.926], 0.017);
  for (const x of [-1.108, -0.166, 0, 0.166, 1.108])
    box(end, m.red, x, 3.082, -3.752, 0.112, 0.064, 0.043, 0.018);
  return batch(end);
}
export function shell(root, m) {
  const mark = logo();
  m.tint.emissiveMap = cabinGlow();
  const outside = group(root);
  runningGear(outside, m);
  cab(outside, m);
  const rear = back(outside, m, mark);
  const nose = overhang(outside, m, mark);
  const top = roof(outside, m);
  const passenger = flank(outside, m, -1);
  const driver = flank(outside, m, 1);
  box(outside, m.iron, 0, 0.798, -1.058, 2.406, 0.124, 5.191, 0.029);
  for (const s of sides) box(outside, m.black, s * 0.888, 0.656, -0.127, 0.571, 0.316, 2.01, 0.02);
  return { outside, passenger, driver, nose, top, rear };
}
