import * as T from "../../web/vendor/three.module.min.js";
import { cylinder, disc, drawing, extrude, finish, half, hose, oval, plane, ring, rod } from "./parts.js";
import { formedBox as box } from "./body-panels.js";
import { badge, lens, plate } from "./finishes.js";

const { lerp } = T.MathUtils;

function emblem(parent, m, x, y, z, w) {
  const dir = Math.sign(z);
  const map = drawing(328, 132, (g, a, b) => {
    g.beginPath();
    g.ellipse(a / 2, b / 2, a * 0.49, b * 0.49, 0, 0, 2 * Math.PI);
    g.fillStyle = "#142849";
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = "#d0d3d4";
    g.stroke();
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.font = "italic 700 96px Georgia, serif";
    g.fillText("Ford", a * 0.49, 97, a * 0.69);
  });
  disc(parent, m.chrome, x, y, z, w * 0.215, 0.015, 30).scale.x = 2.39;
  const panel = plane(
    parent,
    finish(0xffffff, 0.22, 0.14, { map, alphaTest: 0.5 }),
    x,
    y,
    z + dir * 0.012,
    w,
    w * 0.406,
    6,
  );
  if (dir < 0) panel.rotation.y = Math.PI;
}

// Round each corner independently. The tapered outer apertures need a
// larger radius at their feet than at the junction with the hood.
function outline(corners) {
  const points = [];
  const at = (i) => new T.Vector2(...corners[(i + corners.length) % corners.length]);
  for (let i = 0; i < corners.length; ++i) {
    const center = at(i);
    const delta = (j) => at(j).sub(center).setLength(corners[i][2]);
    const before = delta(i - 1),
      after = delta(i + 1);
    for (let k = 0; k <= 4; ++k) {
      const t = k / 4;
      points.push(
        center
          .clone()
          .addScaledVector(before, (1 - t) ** 2)
          .addScaledVector(after, t * t),
      );
    }
  }
  return points;
}

function grille(parent, m, l) {
  const border = outline([
    [-0.533, 0.94, 0.042],
    [0.533, 0.94, 0.042],
    [0.377, 0.601, 0.117],
    [-0.377, 0.601, 0.117],
  ]);
  const frame = new T.Shape(border);
  frame.holes.push(
    new T.Path(
      outline([
        [-0.194, 0.881, 0.031],
        [0.194, 0.881, 0.031],
        [0.179, 0.641, 0.034],
        [-0.179, 0.641, 0.034],
      ]),
    ),
  );
  for (const s of [-1, 1])
    frame.holes.push(
      new T.Path(
        outline([
          [s * 0.234, 0.881, 0.027],
          [s * 0.468, 0.881, 0.033],
          [s * 0.355, 0.641, 0.073],
          [s * 0.216, 0.641, 0.023],
        ]),
      ),
    );
  extrude(parent, m.black, new T.Shape(border), 0.046, 0.012).position.z = l + 0.039;
  extrude(parent, m.chrome, frame, 0.033, 0.009).position.z = l + 0.08;
  for (let i = -13; i <= 13; ++i) {
    const x = i * 0.033;
    const h = 0.241 - Math.max(0, Math.abs(x) - 0.345) * 2.16;
    box(parent, m.trim, x, 0.881 - h / 2, l + 0.065, 0.009, h, 0.007);
  }
  box(parent, m.rim, 0, 0.756, l + 0.077, 0.824, 0.028, 0.024, 0.01, 1);
  emblem(parent, m, 0, 0.764, l + 0.106, 0.131);
}

// Sloping inside edge against the grille, clear wrap-around side light
// and a single long turn signal under the two upper lenses.
function lamps(parent, m, l, s) {
  function cell(mat, inner, outer, y, h, z, depth, radius) {
    const w = outer - inner;
    const part = lens(parent, mat, 0, y, l + z, w, h, depth, radius);
    const { position: p } = part.geometry.attributes;
    for (let i = 0; i < p.count; ++i) {
      const u = 0.5 + (s * p.getX(i)) / w;
      const x = inner + u * w;
      const v = p.getY(i) + y;
      const edge = Math.max(0, (x - 0.775) / 0.118);
      const bend = (v - 0.601) * 0.4563 * Math.max(0, (0.743 - x) / 0.345);
      p.setXYZ(i, s * (x + bend), p.getY(i) - 0.018 * edge * edge, p.getZ(i) - 0.056 * edge * edge);
    }
    part.geometry.computeVertexNormals();
  }
  cell(m.black, 0.396, 0.896, 0.765, 0.331, 0.031, 0.091, 0.014);
  cell(m.lamp, 0.402, 0.737, 0.812, 0.205, 0.07, 0.046, 0.013);
  cell(m.clear, 0.746, 0.892, 0.812, 0.203, 0.058, 0.07, 0.011);
  cell(m.indicator, 0.397, 0.892, 0.653, 0.091, 0.07, 0.044, 0.01);
  for (const [y, h, mat] of [
    [0.797, 0.185, m.clear],
    [0.64, 0.079, m.indicator],
  ]) {
    const side = lens(parent, mat, s * 0.892, y, l - 0.034, 0.139, h, 0.012, 0.005);
    side.rotation.y = s * half;
  }
}

function nose(parent, m, d) {
  const { w, l } = d;
  grille(parent, m, l);
  for (const s of [-1, 1]) {
    lamps(parent, m, l, s);
    // The chrome bumper wraps under both side lights.
    box(parent, m.chrome, s * (w - 0.019), 0.501, l - 0.101, 0.078, 0.207, 0.278, 0.037);
    box(parent, m.trim, s * (w - 0.03), 0.355, l - 0.073, 0.07, 0.134, 0.237, 0.032);
    const side = badge(parent, s * (w + 0.004), 0.877, 1.167, 0.172, 0.046, "RANGER", "#f3f7ff", "#243347");
    side.rotation.y = s * half;
    badge(parent, s * (w + 0.006), 0.843, 1.129, 0.085, 0.024, "XLT", "#eee", "#20222a").rotation.y =
      s * half;
  }
  box(parent, m.chrome, 0, 0.501, l + 0.044, w * 2 + 0.049, 0.218, 0.215, 0.048);
  box(parent, m.trim, 0, 0.353, l + 0.037, w * 2 + 0.012, 0.139, 0.189, 0.041);
  box(parent, m.black, 0, 0.421, l + 0.152, 0.824, 0.121, 0.026, 0.013);
  for (const y of [0.4, 0.435]) box(parent, m.trim, 0, y, l + 0.164, 0.784, 0.008, 0.009);
  box(parent, m.black, 0, 0.478, l + 0.172, 0.329, 0.161, 0.031, 0.012, 1);
  for (const x of [-0.11, 0.11]) disc(parent, m.chrome, x, 0.539, l + 0.191, 0.006, 0.004, 8);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.617, 0.337, l + 0.119, 0.19, 0.086, 0.044, 0.016);
    lens(parent, m.clear, s * 0.617, 0.337, l + 0.141, 0.144, 0.059, 0.017, 0.008);
  }
}

// Regular cab and short Styleside box. The front wall of the bed, back
// of the cab and tailgate are three separate stampings.
function bed(parent, m, d) {
  const { w, l, tail, belt, axle } = d;
  const front = tail - 0.044,
    rear = -l + 0.066;
  const length = front - rear,
    center = (rear + front) / 2;
  const upper = belt + 0.02,
    floor = 0.719;
  box(parent, m.body, 0, belt - 0.058, tail + 0.063, w * 2 - 0.149, 0.401, 0.072, 0.024, 1);
  box(parent, m.black, 0, floor - 0.045, center, 1.407, 0.09, length, 0.009, 1);
  for (let i = -9; i <= 9; i++)
    box(parent, m.trim, 0.069 * i, floor + 0.003, center, 0.032, 0.014, length - 0.046, 0.006, 1);
  for (const z of [front, rear]) {
    box(parent, m.rubber, 0, (upper + floor) / 2, z, 1.42, upper - floor, 0.032, 0.009, 1);
    for (let j = -5; j <= 5; j++)
      box(
        parent,
        m.trim,
        0.115 * j,
        (upper + floor) / 2,
        z + 0.015 * Math.sign(center - z),
        0.071,
        upper - floor - 0.076,
        0.018,
        0.009,
        1,
      );
    box(parent, m.trim, 0, upper, z, 1.42, 0.045, 0.067, 0.011, 1);
  }
  for (const s of [-1, 1]) {
    // A continuous liner follows the wheelhouse. Four lashing eyes sit
    // in front of and behind the wells, beneath the stake pockets.
    box(parent, m.rubber, s * 0.71, (upper + floor) / 2, center, 0.045, upper - floor, length, 0.012, 1);
    box(parent, m.trim, s * 0.637, floor + 0.023, -axle, 0.238, 0.263, 0.792, 0.093);
    box(parent, m.black, s * 0.694, upper - 0.065, center, 0.032, 0.081, length, 0.012, 1);
    for (const z of [front - 0.154, rear + 0.188]) {
      box(parent, m.trim, s * 0.676, floor + 0.132, z, 0.029, 0.144, 0.121, 0.014, 1);
      ring(parent, m.chrome, s * 0.655, floor + 0.126, z, 0.026, 0.004, 13, 4).rotation.y = half;
      box(parent, m.black, s * 0.751, upper + 0.018, z, 0.059, 0.009, 0.089, 0.004, 1);
    }
    box(parent, m.trim, s * (w - 0.1), upper - 0.003, center, 0.205, 0.037, length + 0.034, 0.014, 1);
    box(parent, m.rubber, s * (w - 0.008), upper, center, 0.018, 0.041, length + 0.019, 0.006, 1);
    box(parent, m.black, s * (w - 0.003), 0.716, tail - 0.016, 0.015, 0.697, 0.021, 0.006, 1);
  }
  const y = d.top - 0.022,
    z = d.roofBack - 0.029;
  box(parent, m.trim, 0, y, z, 0.358, 0.067, 0.039, 0.014);
  lens(parent, m.stop, 0, y, z - 0.02, 0.19, 0.041, 0.018, 0.006);
  for (const s of [-1, 1]) lens(parent, m.clear, s * 0.132, y, z - 0.02, 0.064, 0.041, 0.018, 0.006);
}

function gate(parent, m, d) {
  const { w, l, belt } = d;
  box(parent, m.body, 0, 0.804, -l - 0.024, 1.391, 0.486, 0.072, 0.028);
  for (const s of [-1, 1]) {
    const x = 0.79 * s;
    box(parent, m.black, s * 0.701, 0.805, -l - 0.041, 0.01, 0.498, 0.013);
    box(parent, m.trim, x, 0.811, -l - 0.035, 0.183, 0.431, 0.102, 0.024);
    box(parent, m.black, 0.868 * s, 0.811, -l + 0.009, 0.041, 0.428, 0.165, 0.019, 1);
    for (const [mat, y, h] of [
      [m.indicator, 0.954, 0.109],
      [m.stop, 0.806, 0.175],
      [m.clear, 0.661, 0.107],
    ]) {
      lens(parent, mat, x, y, -l - 0.074, 0.17, h, 0.067, 0.017);
      const side = lens(parent, mat, s * 0.875, y, -l, 0.17, h - 0.006, 0.041, 0.012);
      side.rotation.y = -s * half;
    }
    // The bumper steps down into the number plate recess.
    box(parent, m.chrome, s * 0.588, 0.448, -l - 0.057, 0.641, 0.196, 0.198, 0.041);
    box(parent, m.black, s * 0.591, 0.545, -l - 0.071, 0.634, 0.049, 0.197, 0.016, 1);
    for (const dz of [-0.043, 0, 0.043])
      box(parent, m.trim, s * 0.591, 0.571, -l - 0.071 + dz, 0.608, 0.006, 0.016);
    box(parent, m.chrome, s * 0.868, 0.448, -l + 0.074, 0.077, 0.192, 0.224, 0.033);
    box(parent, m.black, s * 0.205, 0.445, -l - 0.095, 0.047, 0.082, 0.033, 0.012, 1);
    lens(parent, m.clear, s * 0.191, 0.458, -l - 0.104, 0.019, 0.047, 0.023, 0.004);
  }
  box(parent, m.trim, 0, 0.436, -l - 0.023, 0.595, 0.22, 0.118, 0.018, 1);
  box(parent, m.chrome, 0, 0.347, -l - 0.084, 0.624, 0.077, 0.224, 0.027);
  box(parent, m.black, 0, 0.386, -l - 0.142, 0.559, 0.013, 0.116, 0.005, 1);
  plate(parent, m, 0.466, -l - 0.114, "XLT");
  box(parent, m.trim, 0, belt + 0.021, -l + 0.016, 1.414, 0.049, 0.131, 0.016, 1);
  for (const y of [0.604, 1.017]) box(parent, m.body, 0, y, -l - 0.048, 1.358, 0.044, 0.044, 0.018, 1);
  box(parent, m.black, 0, 0.948, -l - 0.073, 0.235, 0.087, 0.033, 0.016);
  box(parent, m.trim, 0, 0.96, -l - 0.089, 0.165, 0.034, 0.017, 0.008, 1);
  emblem(parent, m, -0.54, 0.681, -l - 0.077, 0.156);
  badge(parent, 0.507, 0.684, -l - 0.071, 0.233, 0.042, "RANGER", "#e4e8eb", "transparent", true);
  // Receiver, spare tyre and centre of the axle seen under the step.
  box(parent, m.black, 0, 0.277, -l - 0.068, 0.105, 0.098, 0.167, 0.013, 1);
  box(parent, m.trim, 0, 0.277, -l - 0.15, 0.086, 0.086, 0.027, 0.005, 1);
  box(parent, m.rubber, 0, 0.277, -l - 0.165, 0.059, 0.059, 0.01);
  cylinder(parent, m.rubber, 0, 0.346, -l + 0.374, 0.32, 0.161, 28);
  cylinder(parent, m.rotor, 0, 0.265, -l + 0.374, 0.161, 0.023, 20);
}

function frame(parent, m, d) {
  const { axle, w, r } = d;
  rod(parent, m.black, [-0.708, r, -axle], [0.708, r, -axle], 0.063, 16);
  oval(parent, m.rubber, 0, r - 0.017, -axle, 0.32, 0.253, 0.279, 16);
  for (const s of [-1, 1]) {
    box(parent, m.trim, s * 0.502, 0.348, 0, 0.081, 0.152, 4.261, 0.014, 1);
    for (let k = 0; k < 3; k++)
      hose(
        parent,
        m.black,
        [
          [s * 0.517, 0.366, -axle - 0.469 + k * 0.068],
          [s * 0.517, 0.225 - 0.013 * k, -axle],
          [s * 0.517, 0.355, -axle + 0.51 - k * 0.071],
        ],
        0.017,
        false,
        12,
        5,
      );
    const edge = s * (w + 0.017);
    for (const z of [-0.344, 0.681]) rod(parent, m.trim, [s * 0.74, 0.344, z], [edge, 0.249, z], 0.036, 9);
    hose(
      parent,
      m.chrome,
      [
        [s * 0.745, 0.285, -0.533],
        [s * 0.841, 0.247, -0.524],
        [edge, 0.249, -0.453],
        [edge, 0.249, 0.802],
        [s * 0.856, 0.254, 0.89],
        [s * 0.745, 0.285, 0.904],
      ],
      0.041,
      false,
      27,
      11,
    );
    box(parent, m.black, edge, 0.281, 0.163, 0.121, 0.036, 0.793, 0.015, 1);
    for (let i = -2; i <= 2; i++)
      box(parent, m.trim, edge + 0.018 * i, 0.302, 0.163, 0.01, 0.011, 0.744, 0.005, 1);
  }
  const pipe = [-0.661, 0.266, -axle - 0.42],
    tip = [-0.864, 0.212, -axle - 0.56];
  hose(parent, m.rotor, [[-0.444, 0.312, -axle - 0.146], pipe, tip], 0.041, false, 12, 11);
  rod(parent, m.chrome, pipe, tip, 0.042, 16);
  rod(parent, m.black, tip, [-0.87, 0.21, -axle - 0.564], 0.035, 16);
}

export function ranger(parent, m, d) {
  nose(parent, m, d);
  bed(parent, m, d);
  gate(parent, m, d);
  frame(parent, m, d);
}
