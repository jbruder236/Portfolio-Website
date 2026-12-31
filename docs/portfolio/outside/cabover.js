import * as T from "../../web/vendor/three.module.min.js";
import {
  batch,
  box,
  cylinder,
  disc,
  drawing,
  extrude,
  finish,
  group,
  half,
  hose,
  mesh,
  rod,
  seed,
} from "../arcade/parts.js";

// Discoloration is strongest around the lower edge and the end grain.
// A fixed seed keeps the same water marks as the camera moves.
function weathered(light, dark, side = false) {
  const rand = seed(727);
  const map = drawing(768, 384, (g, w, h) => {
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      const x = rand() * w,
        y = i % 3 ? rand() * h : rand() * 72 + h - 52;
      const r = 18 + rand() * 79;
      const spot = g.createRadialGradient(x, y, 1, x, y, r);
      spot.addColorStop(0, dark + (i % 4 ? "42" : "86"));
      spot.addColorStop(1, dark + "00");
      g.fillStyle = spot;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 6800; i++) {
      const x = rand() * w,
        y = rand() * h;
      g.fillStyle = i % 3 ? dark + "4b" : "#f8e3c828";
      g.fillRect(x, y, 1 + rand() * (side ? 5 : 89), 0.3 + rand() * 2);
    }
    for (let i = 0; i < 1100; i++) {
      const x = rand() * w,
        y = h - rand() * rand() * h;
      g.fillStyle = rand() < 0.65 ? dark + "ac" : "#e1b0785a";
      g.fillRect(x, y, rand() * 7, 1 + rand() * 6);
    }
  });
  return finish(0xffffff, 0.94, 0.02, { map, side: T.DoubleSide });
}

function curvedEnd(frame, m, side, worn) {
  const profile = new T.Shape();
  profile.moveTo(2.742, 2.112);
  profile.lineTo(3.012, 2.112);
  profile.bezierCurveTo(3.295, 2.114, 3.325, 2.421, 3.188, 2.611);
  profile.lineTo(2.955, 3.042);
  profile.quadraticCurveTo(2.876, 3.154, 2.739, 3.166);
  profile.lineTo(2.563, 3.166);
  profile.lineTo(2.563, 3.043);
  profile.lineTo(2.882, 2.416);
  profile.lineTo(2.742, 2.259);
  profile.closePath();
  for (let i = 0; i < 5; i++) {
    const material = worn
      ? [m.stain, m.rot, m.stain, m.rot, m.stain][i]
      : [m.ply, m.pine, m.wood, m.ply, m.pine][i];
    const slab = extrude(frame, material, profile, 0.026, 0.0015);
    slab.rotation.y = -half;
    slab.position.x = (1.064 + 0.029 * i) * side;
    slab.position.y = worn ? -0.012 * i : 0;
    // The original plywood has begun to separate at the damp front corner.
    if (worn) slab.rotation.z = 0.0045 * (i - 2) * side;
  }
  for (const [z, y] of [
    [2.695, 3.09],
    [2.874, 2.914],
    [2.977, 2.716],
    [3.103, 2.511],
    [3.123, 2.322],
    [2.961, 2.172],
  ]) {
    rod(frame, worn ? m.rot : m.rim, [1.178 * side, y, z], [1.199 * side, y, z], 0.012, 14);
    rod(frame, m.iron, [1.199 * side, y, z], [1.201 * side, y, z], 0.006, 6);
  }
}

function wall(frame, m, s, worn) {
  const rail = worn ? m.stain : m.wood,
    pale = worn ? m.rot : m.pine;
  curvedEnd(frame, m, s, worn);
  // Leave a rough opening aligned with the side window in the outer skin.
  for (const y of [2.157, 3.12]) box(frame, rail, s * 1.109, y, 2.169, 0.123, 0.083, 1.326, 0.004);
  for (const z of [1.583, 2.467]) box(frame, rail, s * 1.095, 2.635, z, 0.094, 0.886, 0.073, 0.005);
  for (const y of [2.537, 3.041]) box(frame, pale, 1.104 * s, y, 2.026, 0.102, 0.062, 0.831, 0.004);
  rod(frame, rail, [1.104 * s, 2.194, 1.722], [1.104 * s, 2.507, 2.289], 0.036, 4);
  const scab = box(frame, pale, s * 1.154, 2.615, 2.711, 0.025, 0.074, 0.998, 0.004);
  scab.rotation.x = 1.091;
  for (const z of [1.578, 2.46]) {
    for (const y of [2.154, 2.53, 3.058]) {
      const patch = box(frame, worn ? m.stain : m.rim, 1.166 * s, y, z, 0.004, 0.049, 0.058);
      patch.rotation.x = 0.069;
      for (const k of [-1, 1])
        rod(
          frame,
          m.iron,
          [1.168 * s, y + 0.011 * k, z + 0.017 * k],
          [1.176 * s, y + 0.011 * k, z + 0.017 * k],
          0.005,
          7,
        );
    }
  }
}

// A section of loosened sheet is folded over the top of the opening.
// The underside has ragged veneers at several depths, with curled free ends.
function peeling(frame, m, rand) {
  function sheet(material, columns, rows, surface) {
    const geo = new T.PlaneGeometry(1, 1, columns, rows);
    const { uv, position } = geo.attributes;
    for (let i = 0; i < uv.count; i++) position.setXYZ(i, ...surface(uv.getX(i), uv.getY(i)));
    geo.computeVertexNormals();
    mesh(frame, material, geo);
  }
  sheet(m.liner, 58, 12, (u, v) => {
    const x = (u - 0.5) * 2.356;
    const t = 1 - v;
    return [
      x,
      3.184 - 0.28 * t + 0.216 * t * t + 0.058 * Math.sin(x * 3) * t,
      2.652 + 0.794 * t - 0.048 * Math.sin(3 * x) * t,
    ];
  });
  for (let j = 0; j < 3; j++) {
    const edge = Array.from({ length: 99 }, () => rand() * 0.077);
    sheet([m.liner, m.rot, m.stain][j], 98, 6, (u, v) => {
      const x = (u - 0.5) * 2.373;
      const t = 1 - v;
      const corner = 0.5 + 0.5 * Math.cos(8 * x + 0.5 * j);
      const size =
        (0.031 + edge[Math.round(98 * u)] + 0.036 * j + (0.101 - 0.018 * j) * corner) *
        (0.316 + 0.891 * Math.exp(-3.66 * (x + 0.594) ** 2));
      return [
        x,
        2.209 - 0.018 * j - t * size,
        3.092 + 0.052 * j + t * 0.063 + 0.077 * Math.sin(x * 3.7) * t * t,
      ];
    });
  }
  for (let i = 0; i < 24; i++) {
    const x = -1.157 + 2.314 * rand(),
      r = 0.011 + rand() * 0.032;
    const h = (0.071 + rand() * 0.173) * (0.363 + 0.945 * Math.exp(-4.6 * (x + 0.54) ** 2)),
      lean = rand() * 0.064 - 0.032;
    const strip = extrude(
      frame,
      [m.stain, m.rot, m.ply][i % 3],
      [
        [-r, 0],
        [r, 0],
        [r * 0.93, -h * 0.42],
        [lean, -h],
        [lean - r * 0.28, -h * 0.58],
        [-r, -h * 0.59],
      ],
      0.005,
    );
    strip.position.set(x, 2.17, 3.197 + rand() * 0.046);
    strip.rotation.x = -0.16 - rand() * 0.36;
  }
  for (const s of [-1, 1]) {
    hose(
      frame,
      m.rot,
      [
        [s * 1.169, 2.993, 2.889],
        [s * 1.186, 2.574, 3.211],
        [s * 1.162, 2.31, 3.256],
        [s * 1.135, 2.101, 3.138],
      ],
      0.032,
    );
    for (let j = 0; j < 3; j++) {
      const z = 3.147 - j * 0.058;
      const bracket = box(frame, m.iron, 1.175 * s, 2.153, z, 0.007, 0.085, 0.024);
      bracket.rotation.x = rand() * 0.51;
    }
  }
}

function rebuild(frame, m) {
  // New floor sections, the scarf at the lower rail and the clipped
  // blocking between the battens are visible from opposite approaches.
  for (const x of [-0.768, 0, 0.768]) {
    box(frame, m.wood, x, 2.155, 2.323, 0.075, 0.086, 1.434, 0.004);
    for (const z of [1.651, 2.16, 2.61, 2.941]) cylinder(frame, m.iron, x, 2.199, z, 0.006, 0.004, 8);
  }
  for (const x of [-0.906, -0.516, -0.179, 0.179, 0.516, 0.906])
    box(frame, m.insulation, x, 2.157, 2.324, 0.191, 0.046, 1.317, 0.009);
  for (const s of [-1, 1]) {
    box(frame, m.pine, s * 0.468, 2.234, 3.038, 0.936, 0.063, 0.097, 0.003);
    box(frame, m.wood, s * 0.952, 2.22, 2.769, 0.078, 0.083, 0.568, 0.005);
  }
  box(frame, m.pine, 0, 2.271, 3.035, 0.326, 0.014, 0.118, 0.003);
  for (const x of [-0.129, -0.077, 0.077, 0.129])
    for (const z of [3.003, 3.072]) cylinder(frame, m.iron, x, 2.28, z, 0.006, 0.006, 7);
  for (const x of [-0.672, 0, 0.672]) {
    const brace = box(frame, m.wood, x, 2.787, 2.958, 0.043, 0.711, 0.052, 0.003);
    brace.rotation.x = -0.494;
    for (const [y, z] of [
      [2.501, 3.121],
      [2.766, 3.006],
      [3.037, 2.862],
    ]) {
      disc(frame, m.rim, x, y, z + 0.027, 0.01, 0.009, 12);
      disc(frame, m.iron, x, y, z + 0.031, 0.006, 0.007, 6);
    }
  }
}
export function cabover(root, materials, worn = false) {
  const frame = group(root);
  const m = {
    ...materials,
    pine: finish(0xffdfa6, 0.74, 0.02, { map: materials.wood.map }),
    insulation: finish(0xded8c3, 0.96, 0),
  };
  if (worn) {
    m.stain = weathered("#ae7b4f", "#3d230e");
    m.rot = weathered("#684535", "#140f0b");
    m.liner = weathered("#f2eee1", "#7d6037", true);
  }
  const rand = seed(111);
  wall(frame, m, -1, worn);
  wall(frame, m, 1, worn);
  const rail = worn ? m.stain : m.wood;
  for (const [z, y] of [
    [1.575, 2.155],
    [2.348, 2.155],
    [3.065, 2.163],
    [3.139, 2.263],
    [3.134, 2.49],
    [3.011, 2.752],
    [2.86, 3.027],
    [2.68, 3.126],
    [1.869, 3.121],
  ]) {
    const split = worn && y < 2.28;
    const beam = box(frame, split ? m.rot : rail, 0, y, z, 2.193, 0.067, 0.073, 0.004);
    beam.rotation.z = split ? 0.023 : 0;
    if (z > 2.99 && y > 2.4) beam.rotation.x = -0.43;
    for (const s of [-1, 1]) {
      box(
        frame,
        worn ? m.rot : m.rim,
        s * 1.011,
        y + 0.036 + (split ? s * 0.023 : 0),
        z,
        0.112,
        0.005,
        0.053,
      );
      for (const x of [0.976, 1.037])
        cylinder(frame, m.iron, s * x, y + 0.041 + (split ? s * 0.023 : 0), z, 0.006, 0.008, 8);
    }
  }
  box(frame, worn ? m.stain : m.ply, 0, 2.111, 2.324, 2.303, 0.018, 1.61);
  // Partial rear liner at the roof exposes the joists below.
  box(frame, worn ? m.liner : m.paint, 0, 3.165, 1.756, 2.334, 0.022, 0.484, 0.003);
  box(frame, worn ? m.liner : m.ply, 0, 2.639, 1.552, 2.322, 1.074, 0.039);
  if (worn) peeling(frame, m, rand);
  else rebuild(frame, m);
  return batch(frame);
}
