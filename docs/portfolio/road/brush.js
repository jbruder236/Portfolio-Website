import * as T from "../../web/vendor/three.module.min.js";
import { batch, drawing, finish, group, mesh, seed, turn, vec } from "../arcade/parts.js";
import { instances } from "./nature.js";
import { slope, trail } from "./terrain.js";

const { cos, sin, PI, min } = Math;
// Small sprays at the tip of a branch, drawn into one reusable card.
function leaves(rand, broad) {
  return drawing(384, 384, (g, w, h) => {
    function leaf(x, y, a, len, shade) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      const width = len * (broad ? 0.389 : 0.213);
      const tilt = (rand() - 0.46) * width * 0.72;
      g.fillStyle =
        "rgb(" +
        Math.floor(181 * shade) +
        " " +
        Math.floor(213 * shade) +
        " " +
        Math.floor(152 * shade) +
        ")";
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-width, -len * 0.29, -width, -len * 0.686, tilt, -len);
      g.bezierCurveTo(width, -len * 0.773, width, -len * 0.318, 0, 0);
      g.fill();
      g.strokeStyle = "#e8ffc747";
      g.lineWidth = 0.87;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(tilt, -len * 0.82);
      g.stroke();
      g.restore();
    }
    // Open spaces between adjacent sprays let the branches and the sky
    // remain visible. Draw outer twigs first and overlap them toward us.
    for (let j = 0; j < 23; j++) {
      const t = (j % 2 ? -1 : 1) * (1 - j / 25);
      const a = t * 1.086 + (rand() - 0.5) * 0.21;
      const base = w * 0.5 + (rand() - 0.5) * 14;
      const dx = sin(a) * (119 + rand() * 44);
      const height = (0.414 + 0.413 * cos(a * 1.452)) * (0.711 + 0.235 * rand()) * h;
      const skew = (rand() - 0.5) * 36;
      const at = (v) => [base + dx * v + skew * sin(PI * v), h * 0.957 - height * v];
      g.lineWidth = 1.1 + rand() * 2.24;
      g.strokeStyle = broad ? "#736746" : "#716046";
      g.beginPath();
      g.moveTo(base, h * 0.959);
      for (let i = 1; i <= 6; i++) g.lineTo(...at(i / 6));
      g.stroke();
      for (let k = 0; k < 12; k++) {
        const v = 0.243 + 0.744 * (k / 12);
        const [x, y] = at(v);
        const side = k % 2 ? -1 : 1;
        const angle = a + side * (0.487 + rand() * 0.93);
        const shade = (0.596 + v * 0.458) * (0.753 + rand() * 0.362);
        const len = (0.893 + 0.483 * rand()) * (broad ? 24 : 32);
        leaf(x, y, angle, len, shade);
        leaf(
          x + sin(angle) * len * 0.717,
          y - cos(angle) * len * 0.717,
          angle - 0.437 * side,
          len * 0.866,
          shade * 1.084,
        );
        leaf(
          x + sin(angle) * len * 0.818,
          y - cos(angle) * len * 0.818,
          angle + 0.547 * side,
          len * 0.824,
          shade * 0.917,
        );
      }
    }
  });
}

// Taper and twist a limb along a hand-drawn centreline. Local radial
// offsets have the same angle along the wood, so the fluting follows a bend.
function branch(root, bark, points, radius, end = 0, steps = 16) {
  const curve = new T.CatmullRomCurve3(points.map((v) => vec(...v)));
  // Saplings across the water have a projected width of only a few pixels.
  const far = root.position.z < -16;
  const segments = far ? 4 : radius < 0.033 ? 5 : radius < 0.074 ? 6 : 8;
  if (far) steps = Math.max(2, Math.ceil(steps * 0.46));
  const geo = new T.TubeGeometry(curve, steps, 1, segments, false);
  const a = geo.attributes.position,
    c = vec(),
    p = vec();
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    curve.getPointAt(t, c);
    const r = T.MathUtils.lerp(radius, end, t) * (1 + 0.121 * sin(t * 21.43));
    for (let i = 0; i <= segments; i++) {
      const k = j * (segments + 1) + i;
      p.fromBufferAttribute(a, k).sub(c);
      p.multiplyScalar(r * (1 + 0.124 * sin((3 * turn * i) / segments + t * 5.41))).add(c);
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
  const foliage = finish(0xffffff, 0.879, 0.026, {
    map: leaves(seed(73), forest),
    side: T.DoubleSide,
    alphaTest: 0.327,
  });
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
  const birch = finish(0xbab1a4, 0.959, 0, { map: grain });
  const sprays = [];
  const colors = (
    forest
      ? [0x60834a, 0x94b657, 0x356947, 0x689969, 0x889e43]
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
        d: w,
        ax: (rand() - 0.48) * 1.133,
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
  function broadleaf(x, y, z, h, pale = false) {
    const wood = group(trunk, x, y, z);
    const m = pale ? birch : bark;
    const r = h * (0.019 + 0.013 * rand());
    const angle = rand() * turn;
    const center = (t) => [
      h * (0.059 * sin(3.8 * t + angle) * t + 0.024 * sin(t * 4.831)),
      h * t,
      h * 0.041 * cos(2.13 * t + angle) * t,
    ];
    branch(wood, m, [-0.084, 0.04, 0.34, 0.5, 0.768, 0.91, 1].map(center), r, 0.017, 19);
    for (let i = 0; z > -16 && i < 4; i++) {
      const a = angle + i * 1.593;
      branch(
        wood,
        m,
        [
          [0, h * 0.093, 0],
          [2 * r * sin(a), 0.058, 2 * r * cos(a)],
          [4 * r * sin(a), -0.12, 4 * r * cos(a)],
        ],
        r * 0.55,
        r * 0.086,
        5,
      );
    }
    for (let j = 0; j < 8; j++) {
      const root = 0.332 + j * 0.073;
      const a = angle + j * 2.381 + (rand() - 0.5) * 0.49;
      const l = h * (0.161 + 0.091 * rand()) * min(1, (1.027 - root) * 2.86);
      const [u, v, b] = center(root);
      const tip = [u + l * sin(a), v + h * (0.092 + rand() * 0.167), b + l * cos(a)];
      const fork = [u + 0.528 * l * sin(a - 0.099), v + 0.136 * l, b + 0.439 * l * cos(a - 0.099)];
      branch(wood, m, [[u, v, b], fork, tip], r * (0.466 - root * 0.233), 0.009, 7);
      for (let k = -1; k <= 1; k += 2) {
        const f = a + k * (0.866 + rand() * 0.412);
        const end = [
          fork[0] + l * 0.679 * sin(f),
          fork[1] + l * (0.499 + 0.349 * rand()),
          fork[2] + l * 0.679 * cos(f),
        ];
        branch(wood, m, [fork, [end[0], end[1] - 0.168, end[2] - 0.047], end], 0.017, 0.004, 4);
        bush(x + end[0], y + end[1] - 0.158, z + end[2], l * 0.917 + 0.327);
      }
      bush(x + tip[0], y + tip[1] - 0.166, z + tip[2], l + 0.632);
      bush(x + tip[0] * 0.681, y + tip[1] - 0.27, z + tip[2] * 0.674, l + 1.083);
    }
    const [a, b, c] = center(1);
    bush(x + a, y + b - 0.577, z + c, h * 0.391);
  }
  function end() {
    batch(trunk, "limbs");
    const spray = new T.PlaneGeometry(1, 1, 2, 1);
    const p = spray.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i);
      p.setZ(i, 0.217 * (y + 0.38) - 0.568 * x * x + 0.071 * cos(y * 5.393 + x * 4));
    }
    spray.computeVertexNormals();
    instances(root, spray, foliage, sprays, true);
    root.traverse((o) => o.layers.enable(2));
  }
  return { bush, juniper, broadleaf, end };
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
