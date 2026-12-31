import * as T from "../../web/vendor/three.module.min.js";
import { batch, drawing, finish, group, mesh, seed, turn, vec } from "../arcade/parts.js";
import { instances } from "./nature.js";
import { slope, trail } from "./terrain.js";

const { cos, sin } = Math;
// Small sprays at the tip of a branch, drawn into one reusable card.
function leaves(rand) {
  return drawing(256, 228, (g, w, h) => {
    for (let j = 0; j < 71; j++) {
      const a = (rand() - 0.5) * 3.26;
      const len = 31 + rand() * 65;
      const x = w * 0.5 + sin(a) * len,
        y = h * 0.692 - cos(a) * len;
      g.beginPath();
      g.strokeStyle = "#514439";
      g.lineWidth = 1.65;
      g.moveTo(w * 0.5, h * 0.949);
      g.quadraticCurveTo(w * 0.5 + sin(a) * len * 0.692, y + 46, x, y);
      g.stroke();
      for (let k = 0; k < 28; k++) {
        const X = x + rand() * 37 - 18,
          Y = y + rand() * 42 - 21;
        const light = (0.821 + 0.179 * rand()) * (1.2 - (0.741 * Y) / h);
        g.fillStyle =
          "rgb(" +
          Math.floor(197 * light) +
          " " +
          Math.floor(218 * light) +
          " " +
          Math.floor(147 * light) +
          ")";
        g.beginPath();
        g.ellipse(X, Y, rand() * 5 + 2, 1 + rand() * 3, rand() * turn, 0, turn);
        g.fill();
      }
    }
  });
}

// Taper and twist a limb along a hand-drawn centreline. Local radial
// offsets have the same angle along the wood, so the fluting follows a bend.
function branch(root, bark, points, radius, end = 0, steps = 16) {
  const curve = new T.CatmullRomCurve3(points.map((v) => vec(...v)));
  const geo = new T.TubeGeometry(curve, steps, 1, 8, false);
  const a = geo.attributes.position,
    c = vec(),
    p = vec();
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    curve.getPointAt(t, c);
    const r = T.MathUtils.lerp(radius, end, t) * (1 + 0.121 * sin(t * 21.43));
    for (let i = 0; i <= 8; i++) {
      const k = j * 9 + i;
      p.fromBufferAttribute(a, k).sub(c);
      p.multiplyScalar(r * (1 + 0.124 * sin(i * Math.PI * 0.75 + t * 5.41))).add(c);
      a.setXYZ(k, p.x, p.y, p.z);
    }
  }
  geo.computeVertexNormals();
  // Tube coordinates run along u. Put the long grain in that direction.
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  return mesh(root, bark, geo);
}

export function shrubs(root, forest = false) {
  const rand = seed(forest ? 525 : 873);
  const foliage = finish(0xffffff, 0.917, 0.012, { map: leaves(rand), side: T.DoubleSide, alphaTest: 0.397 });
  const trunk = group(root);
  const bark = finish(0x48352b, 0.942, 0.012);
  const grain = drawing(192, 256, (g, w, h) => {
    const random = seed(52);
    g.fillStyle = "#c7b8a1";
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 1300; j++) {
      const x = random() * w,
        y = random() * h;
      g.strokeStyle = j % 4 ? "#29212152" : "#fff6de59";
      g.lineWidth = 0.51 + random() * 2.16;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (random() - 0.5) * 11, y + random() * 99);
      g.stroke();
    }
  });
  const dry = finish(0x928075, 0.948, 0, { map: grain });
  bark.map = grain;
  const sprays = [];
  const colors = (
    forest
      ? [0x375a29, 0x6e9233, 0x24482d, 0x55824a, 0x638337]
      : [0x605b34, 0x4f542b, 0x455735, 0x868142, 0x706840]
  ).map((n) => new T.Color(n));
  function bush(x, y, z, r) {
    const tint = colors[Math.floor(rand() * colors.length)];
    const w = r * (0.889 + rand() * 0.317),
      h = r * (0.518 + rand() * 0.475);
    const a = rand() * turn;
    for (let i = 0; i < 3; i++)
      sprays.push({
        x,
        y: y + h * 0.391,
        z,
        w,
        h,
        d: 1,
        ax: (rand() - 0.5) * 0.671,
        ay: a + i * 1.057,
        az: (rand() - 0.5) * 0.79,
        tint,
      });
  }
  function juniper(x, y, z, s, dead = false) {
    const wood = group(trunk, x, y, z);
    wood.scale.setScalar(s);
    const m = dead ? dry : bark;
    branch(
      wood,
      m,
      [
        [0, -0.284, 0],
        [0.09, 0.054, 0.04],
        [-0.065, 0.274, 0.121],
        [-0.112, 0.557, 0.018],
        [-0.215, 0.728, -0.061],
      ],
      0.142,
      0.061,
    );
    const a = turn * rand();
    for (let j = 0; j < 6; j++) {
      const angle = a + 2.393 * j,
        dx = sin(angle),
        dz = cos(angle),
        w = 0.395 + rand() * 0.528;
      const h = 0.62 + rand() * 0.818;
      const v = [w * dx - 0.102, h, w * dz];
      const b = [0.43 * w * dx - 0.115, 0.631 + h * 0.189, 0.462 * w * dz];
      branch(
        wood,
        m,
        [[-0.104, 0.527, 0.04], b, [w * dx * 0.795 - 0.134, h * 0.91 - 0.04, w * dz * 0.736], v],
        0.063,
        0.012,
        9,
      );
      for (let k = 0; k < 3; k++) {
        const q = [
          v[0] + rand() * 0.733 - 0.364,
          v[1] + rand() * 0.508 - 0.18,
          v[2] + rand() * 0.602 - 0.313,
        ];
        branch(wood, m, [b, [q[0] - 0.106, q[1] * 0.971, q[2] - 0.076], q], 0.027, 0.001, 7);
        if (!dead) bush(x + s * q[0], y + s * (q[1] - 0.176), z + s * q[2], s * (0.492 + rand() * 0.578));
      }
    }
    if (!dead) bush(x, y + s * 0.71, z, s * 1.53);
    return wood;
  }
  function end() {
    batch(trunk, "limbs");
    instances(root, new T.PlaneGeometry(1, 1), foliage, sprays);
    root.traverse((o) => o.layers.enable(2));
  }
  return { bush, juniper, end };
}

export function dryland(parent) {
  const root = group(parent),
    rand = seed(248);
  const grove = shrubs(root);
  for (const [x, z, s, dead] of [
    [-3.29, -5.29, 1.12],
    [-4.726, -3.496, 1.244, true],
    [3.61, -6.921, 1.41, true],
    [5.491, -4.689, 1.071],
    [6.373, 1.14, 0.868],
    [2.193, 6.19, 1.511],
    [-1.989, 5.798, 1.285, true],
    [-6.119, 4.45, 1.49],
    [-9.625, -2.248, 1.238],
    [-11.868, 4.377, 1.681, true],
    [-17.577, 0.457, 1.623],
  ]) {
    grove.juniper(x, slope(x, z), z, s, dead);
  }
  for (let i = 0; i < 181; i++) {
    const x = rand() * 15 - 7.5,
      z = rand() * 14 - 7;
    if (Math.hypot(x, z) > 8.06 || Math.abs(z - trail(x)) < 2.334) continue;
    const r = 0.19 + rand() ** 2 * 0.737;
    grove.bush(x, slope(x, z) - r * 0.119, z, r);
  }
  // Clusters of arcing, sharp leaves emerge from the same low crown.
  const pts = [],
    tones = [];
  const colors = [0x68714d, 0x939a54, 0x656839, 0x9e7e41, 0x7d8f4a, 0x8d884d].map((n) => new T.Color(n));
  for (let n = 0; n < 178; n++) {
    const x = rand() * 12 - 6,
      z = rand() * 11 - 5.51;
    if (Math.abs(z - trail(x)) < 1.804) continue;
    const y = slope(x, z) - 0.057,
      r = (0.21 + rand() * 0.347) * (z > 1.65 && Math.abs(x) < 1.65 ? 0.478 : 1);
    for (let j = 0; j < 25; j++) {
      const t = j / 25,
        a = j * 2.356 + x + rand() * 0.119;
      const c = cos(a),
        s = sin(a),
        w = (0.034 + rand() * 0.038) * r;
      const h = r * (1 - 0.731 * t) * (0.73 + 0.424 * rand()),
        l = r * (0.243 + 0.749 * t) * (0.751 + rand() * 0.61);
      const u = x + s * l * 0.468,
        v = z - c * l * 0.468;
      const mid = y + h * 0.706;
      const p = [x + w * c, y, z + w * s],
        q = [x - w * c, y, z - w * s];
      const left = [u + w * c, mid, v + w * s],
        right = [u - w * c, mid, v - w * s];
      pts.push(...p, ...q, ...left, ...left, ...q, ...right, ...left, ...right, x + s * l, y + h, z - c * l);
      const tone = colors[Math.floor(rand() * colors.length)];
      for (const k of [0.25, 0.19, 0.78, 0.78, 0.19, 0.87, 0.78, 0.87, 1.59])
        tones.push(tone.r * k, tone.g * k, tone.b * k);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  geo.computeVertexNormals();
  mesh(root, finish(0xffffff, 0.949, 0, { side: T.DoubleSide, vertexColors: true }), geo);
  grove.end();
}
