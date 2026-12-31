import * as T from "../../web/vendor/three.module.min.js";
import { finish, group, hose, mesh, oval, turn } from "./parts.js";

// The steering column is in metres. Patterns below are in millimetres,
// with local +Y along the rim and +Z toward the seated driver.
const radius = 0.192;
const grip = 0.128;

function shell(parent, mat, sections, scale = 1) {
  const points = [],
    colors = [],
    faces = [],
    sides = 22;
  const a = new T.Color();
  for (const [i, [z, x, y, w, h, color]] of sections.entries()) {
    a.setHex(color);
    for (let j = 0; j < sides; j++) {
      const t = (turn * j) / sides;
      const seam = j === 1 || j === sides - 1;
      const grain = 1 + 0.018 * Math.sin(i * 1.45 + j * 0.75) + 0.013 * Math.cos(i * 3 - j * 0.718);
      points.push(scale * (x + w * Math.cos(t) * grain), scale * (y + h * Math.sin(t) * grain), scale * z);
      colors.push(a.r * (seam ? 0.85 : 1), a.g * (seam ? 0.85 : 1), a.b * (seam ? 0.85 : 1));
      if (!i) continue;
      const b = i * sides + j,
        c = i * sides + ((j + 1) % sides);
      faces.push(b - sides, c - sides, c, b - sides, c, b);
    }
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  shape.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return mesh(parent, mat, shape);
}

function glove(hand, s, m, cloth, thread, accent) {
  const palm = group(hand);
  palm.scale.setScalar(0.001);
  const black = 0x16181f,
    gray = 0x333339;
  shell(palm, cloth, [
    [-17, 24 * s, 3, 0, 0, black],
    [-14, 25 * s, 5, 8, 33, black],
    [-6, 27 * s, 5, 11, 41, gray],
    [5, 27 * s, 4, 12, 45, gray],
    [13, 22 * s, 3, 14, 46, gray],
    [23, 14 * s, 1, 23, 46, black],
    [31, 11 * s, 0, 28, 43, gray],
    [45, 9 * s, -2, 28, 39, gray],
    [58, 9 * s, -4, 26, 34, black],
    [68, 9 * s, -6, 24, 32, black],
  ]);
  // The fingertips curl around the outside of the rubber torus and
  // stop behind the wheel. Offset each root to follow its true radius.
  for (let i = 0; i < 4; i++) {
    const y = 34 - 22 * i;
    const r = [11, 11.5, 10.7, 9.5][i];
    const root = s * (Math.sqrt(192 * 192 - y * y) - 192);
    const finger = group(palm, root, y, 0);
    finger.rotation.z = s * Math.asin(y / 192);
    hose(
      finger,
      m.rubber,
      [
        [23 * s, 0, 13],
        [27 * s, 0, 0],
        [23 * s, 0, -14],
        [10 * s, 0, -25],
        [-7 * s, 0, -27],
        [-18 * s, 0, -20],
        [-21 * s, 0, -12],
      ],
      r,
      false,
      16,
      10,
    );
    oval(finger, m.rubber, -21 * s, 0, -12, 2 * r, 2 * r, 2 * r, 10);
    oval(finger, m.charcoal, 32 * s, 0, -3, 14, 19, 22, 12);
    hose(
      finger,
      i === 0 ? accent : thread,
      [
        [35 * s, 6, 9],
        [38 * s, 6, -3],
        [32 * s, 6, -17],
        [17 * s, 6, -29],
      ],
      1.3,
      false,
      6,
      5,
    );
  }
  // The thumb lies over the upper side of the spoke, with a separate
  // reinforcement where the web meets the inner radius of the rim.
  oval(palm, m.charcoal, -5 * s, 18, 31, 45, 54, 36, 16);
  hose(
    palm,
    m.charcoal,
    [
      [-9 * s, 14, 34],
      [-19 * s, 26, 27],
      [-24 * s, 37, 17],
      [-27 * s, 41, 4],
      [-25 * s, 43, -5],
    ],
    13,
    false,
    12,
    10,
  );
  oval(palm, m.rubber, -25 * s, 43, -5, 25, 24, 25, 14);
  hose(
    palm,
    thread,
    [
      [-14 * s, 16, 48],
      [-22 * s, 29, 38],
      [-32 * s, 39, 25],
      [-38 * s, 43, 10],
    ],
    1.2,
    false,
    10,
    5,
  );
  hose(
    palm,
    accent,
    [
      [27 * s, 32, 8],
      [31 * s, 27, 25],
      [34 * s, 21, 36],
      [35 * s, 6, 48],
      [32 * s, -5, 59],
    ],
    2.3,
    false,
    12,
    6,
  );
  for (const i of [-1, 1]) {
    hose(
      palm,
      thread,
      [
        [15 * s, -22 * i, 14],
        [9 * s, -36 * i, 22],
        [-4 * s, -33 * i, 31],
        [-10 * s, -26 * i, 47],
      ],
      1.2,
      false,
      10,
      5,
    );
  }
}

// The gauntlet is wider than the wrist so the end of the glove can move
// inside it. Only the two forearm transforms change each frame.
export function driverGloves(column, wheel, m, spec) {
  const trim = spec.id === "240" ? 0xeab339 : spec.id === "ranger" ? 0x4d95d4 : 0xe24c31;
  const thread = finish(0xd8d5c9, 0.9, 0),
    accent = finish(trim, 0.8, 0);
  const cloth = finish(0xffffff, 0.91, 0, { vertexColors: true });
  const black = 0x161820,
    graphite = 0x333944,
    white = 0xdcdedc;
  const arms = [-1, 1].map((s) => {
    const pivot = group(wheel);
    pivot.rotation.z = s * grip;
    const hand = group(pivot, s * radius, 0, 0);
    glove(hand, s, m, cloth, thread, accent);
    const arm = group(column);
    shell(
      arm,
      cloth,
      [
        [-16, 0, 0, 0, 0, black],
        [-13, 0, 0, 24, 29, black],
        [-6, 0, 0, 34, 38, graphite],
        [0, 0, 0, 37, 41, graphite],
        [4, 0, 0, 38, 41, black],
        [17, 0, 0, 36, 38, black],
        [22, 0, 0, 39, 40, graphite],
        [23, 0, 0, 39, 40, white],
        [25, 0, 0, 39, 40, white],
        [26, 0, 0, 39, 40, black],
        [31, 0, 0, 39, 42, black],
        [32, 0, 0, 39, 42, trim],
        [43, 0, 0, 42, 44, trim],
        [44, 0, 0, 42, 44, black],
        [61, 0, 0, 44, 46, graphite],
        [75, 0, 0, 45, 47, black],
        [85, 0, 0, 47, 50, black],
        [87, 0, 0, 47, 50, graphite],
        [91, 0, 0, 46, 48, black],
        [94, 0, 0, 43, 45, black],
        [102, 0, 0, 49, 51, 0x3e434e],
        [116, 0, 0, 50, 52, black],
        [121, 0, 0, 48, 49, black],
        [125, 0, 0, 53, 55, graphite],
        [148, 0, 0, 55, 56, graphite],
        [159, 0, 0, 50, 53, black],
        [170, 0, 0, 56, 60, graphite],
        [253, 0, 0, 61, 62, graphite],
        [275, 0, 0, 61, 62, black],
        [306, 0, 0, 63, 64, graphite],
      ],
      0.001,
    );
    arm.scale.set(0.9, 0.89, 1);
    return { s, arm };
  });
  const z = new T.Vector3(0, 0, 1),
    out = new T.Vector3();
  return ({ steer, wheel: lock }) => {
    // Fine movement near the centre, with the rest of the steering
    // travel available at low speed. The hands follow the displayed rim.
    const turn = (wheel.rotation.z = -steer * (0.642 + 0.218 * steer * steer) - lock * 2.16);
    for (const { arm, s } of arms) {
      const angle = turn + s * grip;
      const x = s * (radius + 0.009) * Math.cos(angle) + 0.004 * Math.sin(angle);
      const y = s * (radius + 0.009) * Math.sin(angle) - 0.004 * Math.cos(angle);
      arm.position.set(x, y, 0.061);
      out.set(s * 0.184 - x * 0.583, -0.149 - y * 0.615, 0.233).normalize();
      arm.quaternion.setFromUnitVectors(z, out);
      arm.rotateZ(angle);
    }
  };
}
