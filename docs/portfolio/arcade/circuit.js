// One continuous centreline drives the road mesh, collision model, cameras,
// course map, rivals and replay. Distances are metres, time is in seconds.
import { CatmullRomCurve3, Vector3, MathUtils } from "../../web/vendor/three.module.min.js";

export const HALF_ROAD = 6.65,
  KERB = 0.69,
  RAIL = 9.9;
export const capeDeck = { start: 1779, end: 2074 };
export function bridgeDeck(circuit, s) {
  if (circuit.id !== "cape") return false;
  const station = circuit.wrap(s);
  return station >= capeDeck.start && station < capeDeck.end;
}
const { lerp, clamp } = MathUtils;
const cape = [
  [0, 9, 150],
  [0, 9, 0],
  [6, 12, -110],
  [61, 18, -210],
  [158, 20, -235],
  [236, 16, -198],
  [241, 12, -119],
  [193, 9, -43],
  [203, 8, 27],
  [263, 8, 61],
  [345, 9, 11],
  [398, 16, -118],
  [482, 26, -185],
  [560, 30, -166],
  [587, 33, -99],
  [519, 41, 32],
  [543, 39, 116],
  [593, 31, 197],
  [550, 26, 276],
  [379, 19, 330],
  [258, 16, 309],
  [183, 17, 238],
  [116, 17, 234],
  [89, 14, 311],
  [29, 12, 345],
  [0, 9, 289],
];

// Heights and radii are hand-tuned for the chase camera. Monterey follows
// the real circuit's sequence of corners. The blind left and right plunge
// about 18 m before the long downhill sweeper.
const monterey = [
  [0, 16, 0],
  [86, 21, 51],
  [155, 20, 74],
  [256, 14, 74],
  [332, 11, 71],
  [364, 10, 60],
  [379, 9, 36],
  [380, 9, 18],
  [366, 9, -1],
  [339, 9, -4],
  [256, 8, 25],
  [218, 8, 24],
  [165, 8, 6],
  [137, 8, -21],
  [135, 8, -62],
  [164, 8, -151],
  [193, 9, -211],
  [232, 9, -234],
  [288, 10, -237],
  [410, 11, -239],
  [470, 12, -231],
  [567, 14, -194],
  [603, 15, -190],
  [643, 16, -207],
  [665, 18, -241],
  [665, 21, -297],
  [624, 34, -508],
  [609, 36, -574],
  [589, 36, -608],
  [553, 38, -623],
  [465, 45, -627],
  [251, 60, -637],
  [181, 63, -648],
  [149, 62, -646],
  [132, 59, -631],
  [115, 54, -604],
  [90, 49, -595],
  [51, 43, -598],
  [-38, 32, -600],
  [-77, 29, -587],
  [-95, 27, -546],
  [-90, 25, -499],
  [-58, 20, -392],
  [-54, 18, -352],
  [-72, 16, -326],
  [-132, 13, -284],
  [-223, 10, -229],
  [-247, 10, -203],
  [-241, 10, -174],
  [-191, 10, -126],
  [-94, 12, -53],
];

// Long acceleration run, linked uphill esses, a double apex around an
// orchard, lakeside straight and a short chicane back onto the grid.
const orchard = [
  [0, 9, 150],
  [0, 9, -60],
  [0, 10, -259],
  [-14, 10, -331],
  [-64, 10, -381],
  [-142, 12, -385],
  [-219, 14, -332],
  [-253, 16, -256],
  [-298, 21, -211],
  [-365, 27, -220],
  [-451, 35, -286],
  [-514, 40, -277],
  [-549, 42, -212],
  [-536, 41, -140],
  [-460, 35, -97],
  [-351, 31, -105],
  [-268, 26, -68],
  [-191, 19, 29],
  [-189, 17, 78],
  [-236, 17, 103],
  [-381, 18, 70],
  [-470, 19, 76],
  [-567, 22, 130],
  [-597, 25, 194],
  [-579, 30, 255],
  [-506, 34, 311],
  [-442, 34, 398],
  [-380, 32, 431],
  [-276, 25, 425],
  [62, 12, 373],
  [135, 11, 350],
  [156, 10, 299],
  [133, 9, 261],
  [86, 9, 251],
  [41, 9, 265],
  [10, 9, 246],
  [0, 9, 211],
];

// Signed distance to the closest copy of another vehicle on a closed lap.
export function raceGap(lead, follow, length) {
  const gap = lead - follow;
  return length ? gap - Math.round(gap / length) * length : gap;
}

export const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

function circuit(id, name, region, points, gates, scale = 1) {
  const line = new CatmullRomCurve3(
    points.map((p) => new Vector3(p[0] * scale, p[1], p[2] * scale)),
    true,
  );
  line.arcLengthDivisions = 4800;
  const length = line.getLength();
  const count = Math.round(length);
  const wrap = (s) => s - length * Math.floor(s / length);

  const point = (s) => line.getPointAt(wrap(s) / length);
  const direction = (s) => {
    const a = point(s - 1.4),
      b = point(s + 1.4);
    return Math.atan2(b.x - a.x, b.z - a.z);
  };
  const path = Array.from({ length: count }, (_, i) => {
    const s = (i * length) / count;
    const p = point(s),
      yaw = direction(s);
    // Positive curvature turns right as seen from the chase camera.
    const bend = angle(direction(s + 7), direction(s - 7)) / 14;
    const slope = (point(s + 2).y - point(s - 2).y) / 4;
    const bank = -clamp(bend * 2.96, -0.078, 0.078);
    return { x: p.x, y: p.y, z: p.z, yaw, bend, slope, bank, station: s };
  });
  function road(distance, offset = 0) {
    const u = (wrap(distance) * count) / length,
      i = Math.floor(u),
      t = u - i;
    const a = path[i % count],
      b = path[(i + 1) % count];
    const yaw = a.yaw + angle(a.yaw, b.yaw) * t;
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    const bank = lerp(a.bank, b.bank, t);
    return {
      x: lerp(a.x, b.x, t) - dz * offset,
      y: lerp(a.y, b.y, t) + bank * offset,
      z: lerp(a.z, b.z, t) + dx * offset,
      dx,
      dz,
      yaw,
      bank,
      slope: lerp(a.slope, b.slope, t),
      bend: lerp(a.bend, b.bend, t),
    };
  }

  // A braking envelope for rivals only. Integrate backwards to allow
  // each driver time to slow down before the apex.
  const pace = new Float32Array(count);
  for (let i = 2 * count - 1; i >= 0; i--) {
    const j = i % count;
    const turn = Math.sqrt(17 / Math.max(0.0001, Math.abs(path[j].bend)));
    const next = pace[(j + 1) % count];
    pace[j] = Math.min(66, turn, Math.sqrt(next * next + (2 * 10.7 * length) / count));
  }
  function safeSpeed(distance, grip = 17) {
    return pace[Math.floor((wrap(distance) * count) / length) % count] * Math.sqrt(grip / 17);
  }
  const mapPoints = path.filter((_, i) => i % 5 === 0);
  const bounds = {};
  for (const key of ["x", "y", "z"]) {
    const values = mapPoints.map((p) => p[key]);
    const min = Math.min(...values),
      max = Math.max(...values);
    bounds[key] = { min, max, mid: (min + max) / 2, span: max - min };
  }
  return { id, name, region, gates, length, road, safeSpeed, wrap, mapPoints, bounds };
}

export const meridian = circuit("cape", "Cape Meridian", "Coast", cape, [
  [948, "GARAGE SEVEN"],
  [1762, "CAPE MERIDIAN"],
]);
export const ridge = circuit(
  "ridge",
  "Monterey Ridge",
  "Corkscrew",
  monterey,
  [
    [1260, "GOLDEN VALLEY"],
    [2346, "CORKSCREW"],
  ],
  1.0847,
);
export const hills = circuit(
  "hills",
  "Orchard Hills",
  "Lakeside",
  orchard,
  [
    [1212, "RIDGELINE"],
    [3220, "LAKE RUN"],
  ],
  1.18,
);
export const circuits = [ridge, hills, meridian];
