// Four rider's-eye consoles. Keep the numbered scales on static textures.
// The needles pivot in 3D. Only a change in the reading dirties an LCD.
import * as T from "../../web/vendor/three.module.min.js";
import {
  box,
  disc,
  drawing,
  extrude,
  finish,
  group,
  luminous,
  mesh,
  plane,
  ring,
  rod,
  turn,
  hose,
} from "./parts.js";
import { klrFace } from "./klr-face.js";

const clamp = T.MathUtils.clamp;
const PI = Math.PI;
const mph = 2.236936292;

function scaleLabel(g, text, x, y, size, ink) {
  g.fillStyle = ink;
  g.font = "bold " + size + "px Arial";
  g.fillText(text, x, y);
}

function scale(tach, suzuki, limit, start, sweep) {
  const green = tach && !suzuki;
  const ink = suzuki ? "#ff9354" : green ? "#9eec72" : "#fffde5";
  return drawing(448, 448, (g) => {
    g.translate(224, 224);
    const face = g.createLinearGradient(-20, -222, 80, 212);
    face.addColorStop(0, "#101820");
    face.addColorStop(0.66, suzuki ? "#231d1c" : "#1d2427");
    face.addColorStop(1, "#080a0e");
    g.fillStyle = face;
    g.fillRect(-224, -224, 448, 448);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const step = tach ? 1 : 10;
    const count = tach ? 5 : 2;
    const position = (value) => start + (sweep * value) / limit;
    if (tach && suzuki) {
      g.strokeStyle = "#e24021";
      g.lineWidth = 15;
      g.beginPath();
      g.arc(0, 0, 179, position(9), position(12));
      g.stroke();
    }
    if (!suzuki) {
      g.lineWidth = 3;
      g.strokeStyle = ink;
      g.beginPath();
      g.arc(0, 0, 192, start, start + sweep);
      g.stroke();
    }
    for (let i = 0; i <= (limit * count) / step; i++) {
      const v = (i * step) / count;
      const a = position(v),
        x = Math.cos(a),
        y = Math.sin(a);
      const major = i % count === 0;
      const d = major ? 159 : 174;
      g.strokeStyle = ink;
      g.lineWidth = major ? 6 : 3;
      g.beginPath();
      g.moveTo(195 * x, 195 * y);
      g.lineTo(d * x, d * y);
      g.stroke();
      if (!major) continue;
      if (tach || v % 20 === 0 || !suzuki) scaleLabel(g, String(v), 135 * x, 135 * y, tach ? 35 : 23, ink);
    }
    if (tach) {
      if (green) scaleLabel(g, "DUCATI", 0, -78, 21, "#dbdacc");
      scaleLabel(g, "×1000", suzuki ? -56 : 73, suzuki ? 72 : 81, 23, ink);
    } else {
      const max = limit * 1.609344;
      for (let i = 40; i < max; i += 40) {
        const a = position(i / 1.609344);
        scaleLabel(g, String(i), 96 * Math.cos(a), 96 * Math.sin(a), 16, suzuki ? "#e88953" : "#aaa798");
      }
      scaleLabel(g, "mph", suzuki ? -102 : 91, 81, 22, ink);
    }
  });
}

function instrument(base, moving, m, config) {
  const { x, y, z, r, map, limit, needle = 0xfa4829, start = 0.75 * PI, sweep = 1.494 * PI } = config;
  disc(base, m.rubber, x, y, z - 0.019, r + 0.006, 0.033, 44);
  ring(base, m.charcoal, x, y, z, r + 0.001, 0.0042, 44, 6);
  ring(base, m.alloy, x, y, z + 0.003, r - 0.001, 0.001, 44, 5);
  mesh(base, luminous(0xffffff, { map }), new T.CircleGeometry(r - 0.001, 52), x, y, z);
  const arm = group(moving, x, y, z + 0.004);
  const hand = extrude(
    arm,
    luminous(needle),
    [
      [-0.216 * r, -0.034 * r],
      [0.85 * r, -0.012 * r],
      [0.85 * r, 0.012 * r],
      [-0.216 * r, 0.034 * r],
    ],
    0.0012,
  );
  hand.position.z = 0.0001;
  disc(base, m.charcoal, x, y, z + 0.007, r * 0.116, 0.005, 19);
  disc(base, m.alloy, x, y, z + 0.01, r * 0.038, 0.001, 12);
  return (v) => (arm.rotation.z = -start - sweep * clamp(v / limit, 0, 1));
}

// Update only the narrow mechanical counter strip between the dial and
// the hand. Travel is part of the recorded sample, including on rewind.
function counter(base, x, y, z) {
  const map = drawing(160, 42, () => {});
  plane(base, luminous(0xffffff, { map }), x, y, z, 0.043, 0.012);
  let prev = -1;
  return (p) => {
    const v = Math.floor(Math.abs(p.travel) / 160.9344);
    if (prev === v) return;
    prev = v;
    const g = map.image.getContext("2d");
    g.fillStyle = "#07090e";
    g.fillRect(0, 0, 160, 42);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 37px monospace";
    const str = String(v % 10000).padStart(4, "0");
    for (let i = 0; i < 4; i++) {
      const light = i === 3;
      g.fillStyle = light ? "#bbbda5" : "#141517";
      g.fillRect(4 + i * 39, 1, 34, 40);
      g.fillStyle = light ? "#131611" : "#e9e9dd";
      g.fillText(str.charAt(i), 21 + i * 39, 23);
    }
    map.needsUpdate = true;
  };
}

function shiftLamp(base, m, x, y, z) {
  const lamp = luminous(0x343022);
  for (let i = -1; i <= 1; i++) disc(base, lamp, x + i * 0.013, y, z, 0.0045, 0.005, 14);
  return (value) => lamp.color.setHex(value > 0.929 ? 0xff4b1d : value > 0.77 ? 0xeeb72d : 0x343022);
}
function gear(base, m, x, y, z, h) {
  const map = drawing(512, 80, (c, w, height) => {
    c.fillStyle = "#a5b68e";
    c.fillRect(0, 0, w, height);
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.font = "bold 69px monospace";
    c.fillStyle = "#152017";
    [..."R123456N"].forEach((s, i) => c.fillText(s, i * 64 + 32, 42));
  });
  map.repeat.x = 1 / 8;
  box(base, m.rubber, x, y, z - 0.005, h * 0.89, h * 1.31, 0.009, 0.005);
  plane(base, luminous(0xffffff, { map }), x, y, z + 0.001, h * 0.697, h);
  return (p) => (map.offset.x = (p.speed < -0.075 ? 0 : p.gear) / 8);
}

function enduro(base, m, z, accent) {
  // The trail computer sits on a rubber mount over the front number board.
  box(base, accent, 0, -0.298, z - 0.165, 0.294, 0.171, 0.101, 0.043);
  box(base, m.rubber, 0, -0.267, z - 0.065, 0.213, 0.105, 0.092, 0.023);
  box(base, m.charcoal, 0, -0.253, z - 0.025, 0.198, 0.095, 0.043, 0.017);
  for (const side of [-1, 1]) {
    box(base, m.alloy, side * 0.076, -0.326, z - 0.021, 0.021, 0.102, 0.024, 0.004);
    disc(base, m.rubber, 0.086 * side, -0.251, z, 0.01, 0.008, 14);
    disc(base, side > 0 ? accent : m.alloy, 0.086 * side, -0.251, z + 0.004, 0.0074, 0.003, 14);
  }
  const map = drawing(352, 154, () => {});
  plane(base, luminous(0xffffff, { map }), 0, -0.253, z + 0.002, 0.142, 0.061);
  let last = "";
  return (p) => {
    const speed = Math.round(Math.abs(p.speed) * 3.6),
      trip = (Math.abs(p.travel) / 1000).toFixed(1),
      ratio = p.speed < 0 ? "R" : p.gear;
    const load = Math.floor(p.revs * 16);
    const key = [speed, trip, ratio, load].join("-");
    if (last === key) return;
    last = key;
    const g = map.image.getContext("2d");
    g.fillStyle = "#ced1a7";
    g.fillRect(0, 0, 352, 154);
    g.fillStyle = "#202615";
    g.fillRect(1, 107, 350, 3);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i >= load ? "#b5ba93" : i > 13 ? "#aa410d" : "#30351e";
      g.fillRect(7 + i * 21, 5, 18, 6 + i * 0.541);
    }
    g.textAlign = "right";
    g.font = "italic bold 95px monospace";
    g.fillStyle = "#191f11";
    g.fillText(speed, 179, 99);
    g.font = "bold 25px Arial";
    g.fillText("KM/H", 255, 99);
    g.font = "bold 29px monospace";
    g.fillText("TRIP " + trip + " KM", 340, 141);
    g.fillRect(274, 23, 69, 79);
    g.fillStyle = "#dee0bc";
    g.font = "bold 76px monospace";
    g.fillText(ratio, 331, 90);
    map.needsUpdate = true;
  };
}

function trail(base, moving, m, z, accent, rpm) {
  const h = -0.234;
  const dark = finish(0x4b4c50, 0.597, 0.182);
  const panel = [
    [-0.165, -0.33],
    [-0.167, -0.218],
    [-0.116, -0.171],
    [0, -0.152],
    [0.12, -0.175],
    [0.166, -0.208],
    [0.155, -0.33],
    [0, -0.361],
  ];
  extrude(base, m.rubber, panel, 0.054, 0.012).position.z = z - 0.058;
  extrude(
    base,
    dark,
    panel.map(([x, y]) => [x * 0.93, (y - h) * 0.88 + h]),
    0.018,
    0.008,
  ).position.z = z - 0.034;
  for (const s of [-1, 1]) {
    box(base, accent, s * 0.176, -0.322, z - 0.031, 0.046, 0.16, 0.117, 0.019).rotation.z = s * 0.254;
    disc(base, m.charcoal, s * 0.139, -0.295, z - 0.012, 0.008, 0.008, 6);
  }
  const rev = instrument(base, moving, m, {
    x: -0.096,
    y: h,
    z,
    r: 0.043,
    map: klrFace(0, false),
    limit: 10,
  });
  const speed = instrument(base, moving, m, {
    x: -0.002,
    y: h,
    z: z + 0.018,
    r: 0.061,
    map: klrFace(1, false),
    limit: 120,
  });
  const temp = instrument(base, moving, m, {
    x: 0.093,
    y: h,
    z,
    r: 0.039,
    map: klrFace(2, false),
    limit: 1,
    start: 1.14 * PI,
    sweep: 0.721 * PI,
  });
  temp(0.413);
  const trip = counter(base, -0.002, h - 0.021, z + 0.019);
  const lamp = shiftLamp(base, m, -0.098, h - 0.062, z - 0.011);
  const indicate = gear(base, m, 0.093, h - 0.058, z - 0.008, 0.023);
  return (p) => {
    rev((p.revs * rpm) / 1000);
    speed(Math.abs(p.speed) * mph);
    trip(p);
    lamp(p.revs);
    indicate(p);
  };
}

function sport(base, moving, m, z, rpm, suzuki) {
  const dark = finish(suzuki ? 0x232733 : 0x414348, 0.66, 0.27);
  const y = suzuki ? -0.251 : -0.234;
  const r = suzuki ? 0.059 : 0.062;
  const top = suzuki ? -0.14 : -0.129;
  const right = suzuki ? -0.251 : -0.205;
  const x = suzuki ? 0.065 : 0.067;
  const profile = suzuki
    ? [
        [-0.175, -0.332],
        [-0.146, top],
        [0.146, top],
        [0.175, -0.332],
      ]
    : [
        [-0.15, -0.317],
        [-0.145, -0.204],
        [-0.129, -0.176],
        [-0.099, -0.155],
        [0.054, top],
        [0.101, -0.137],
        [0.143, -0.168],
        [0.147, -0.336],
      ];
  extrude(base, m.rubber, profile, 0.066, 0.014).position.z = z - 0.074;
  extrude(
    base,
    dark,
    profile.map(([x, y]) => [x * 0.95, (y + 0.229) * 0.947 - 0.229]),
    0.036,
    0.009,
  ).position.z = z - 0.041;
  let indicate, lamp;
  if (suzuki) {
    for (const s of [-1, 1]) {
      const row = drawing(96, 281, (g) => {
        const colors = ["#c98426", s < 0 ? "#126647" : "#15296f", "#701f22", "#781e23"];
        const labels = s < 0 ? ["TURN", "NEUTRAL", "OIL", "LAMP"] : ["TURN", "HIGH", "STAND", "TAIL"];
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = "#1c151c";
        g.fillRect(0, 0, 96, 281);
        for (let i = 0; i < 4; i++) {
          g.fillStyle = colors[i];
          g.fillRect(4, 6 + i * 70, 88, 58);
          scaleLabel(g, labels[i], 48, 36 + i * 70, 18, "#fff3e6");
        }
      });
      plane(base, luminous(0xffffff, { map: row }), s * 0.147, -0.232, z - 0.012, 0.028, 0.119).rotation.z =
        0.12 * s;
      const marks = drawing(180, 72, (g) => {
        g.fillStyle = "#1e2128";
        g.fillRect(0, 0, 180, 72);
        g.textAlign = "center";
        const ink = "#ea915d";
        for (let j = 0; j <= 4; j++) {
          const a = PI * (1.192 + j * 0.154);
          g.lineWidth = 6;
          g.strokeStyle = ink;
          g.beginPath();
          g.moveTo(90 + Math.cos(a) * 75, 83 + Math.sin(a) * 75);
          g.lineTo(90 + Math.cos(a) * 59, 83 + Math.sin(a) * 59);
          g.stroke();
        }
        scaleLabel(g, s < 0 ? "FUEL" : "OIL TEMP", 90, 66, 18, ink);
        g.lineWidth = 8;
        g.strokeStyle = "white";
        g.beginPath();
        g.moveTo(90, 47);
        g.lineTo(90 - s * 19, 17);
        g.stroke();
      });
      plane(base, luminous(0xffffff, { map: marks }), s * 0.068, -0.165, z - 0.012, 0.064, 0.026);
    }
    indicate = gear(base, m, 0, -0.167, z - 0.01, 0.027);
    lamp = shiftLamp(base, m, 0, -0.198, z - 0.012);
  } else {
    indicate = gear(base, m, 0.017, -0.289, z - 0.009, 0.033);
    lamp = shiftLamp(base, m, -0.038, -0.151, z - 0.012);
    disc(base, m.rubber, 0.011, -0.248, z - 0.011, 0.012, 0.01, 19);
    disc(base, m.charcoal, 0.011, -0.248, z - 0.005, 0.009, 0.009, 19);
  }
  const cfg = (tach) => {
    const limit = tach ? (suzuki ? 12 : 13) : suzuki ? 160 : 180;
    const start = PI * (suzuki ? 1 : 0.54),
      sweep = PI * (suzuki ? 1.14 : tach ? 1.247 : 1.514);
    const ink = suzuki ? 0xf4eed0 : tach ? 0x64ed55 : 0xf5f9ec;
    return {
      x: tach ? x : -x,
      y: tach ? right : y,
      z,
      r,
      start,
      sweep,
      limit,
      needle: ink,
      map: scale(tach, suzuki, limit, start, sweep),
    };
  };
  const speed = instrument(base, moving, m, cfg(false));
  const rev = instrument(base, moving, m, cfg(true));
  const trip = counter(base, -x, y + 0.016, z + 0.001);
  return (p) => {
    rev((p.revs * rpm) / 1000);
    speed(Math.abs(p.speed) * mph);
    trip(p);
    lamp(p.revs);
    indicate(p);
  };
}

// Both screen edges sit behind the instruments, leaving the centre clear.
export function bikeDash(base, moving, m, spec, rpm) {
  const klr = spec.id === "klr",
    ktm = spec.id === "ktm",
    gs = spec.id === "gs";
  const accent = finish(klr ? 0x124bb8 : spec.color, 0.32, 0.22);
  const z = -0.761;
  if (!ktm) {
    const shield = luminous(0x5482a3, {
      opacity: 0.14,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const w = gs ? 0.252 : klr ? 0.23 : 0.196;
    const h = gs ? -0.044 : klr ? -0.01 : -0.046;
    const rim = [],
      points = [],
      index = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 18 - 1,
        x = w * t,
        y = h - (gs ? 0.062 : klr ? 0.093 : 0.034) * t ** 4;
      const z = -0.986 + 0.124 * t * t;
      rim.push([x, y, z]);
      points.push(x, y, z, x * (gs ? 0.89 : 1.13), -0.348, z - 0.081);
      if (i) {
        const k = i * 2;
        index.push(k - 2, k - 1, k, k, k - 1, k + 1);
      }
    }
    const foil = new T.BufferGeometry();
    foil.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    foil.setIndex(index);
    foil.computeVertexNormals();
    mesh(base, shield, foil);
    hose(base, luminous(0xb5c8d9, { transparent: true, opacity: 0.51 }), rim, 0.0021, false, 36, 5);
    for (const s of [-1, 1]) {
      const edge = rim[s === 1 ? 36 : 0];
      const post = klr ? m.rubber : accent;
      hose(
        base,
        post,
        [edge, [s * w * 0.986, -0.167, -0.872], [s * 0.197, -0.269, -0.861], [s * 0.162, -0.306, -0.802]],
        klr ? 0.006 : 0.011,
        false,
        14,
        7,
      );
      for (const [x, y, z] of [
        [w * 0.986, -0.167, -0.872],
        [0.197, -0.269, -0.861],
      ])
        disc(base, m.alloy, s * x, y, z + 0.009, 0.0048, 0.006, 7);
    }
  }
  const dials = ktm
    ? enduro(base, m, z, accent)
    : klr
      ? trail(base, moving, m, z, accent, rpm)
      : sport(base, moving, m, z, rpm, gs);
  return { dials, accent };
}
