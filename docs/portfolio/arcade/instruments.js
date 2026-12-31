// Driver's-eye layer in metres. Instrument needles, the steering shaft,
// moving bars and the rear view are rendered in 3D with their own near
// plane, independent of the circuit's kilometre-scale depth buffer.
import * as T from "../../web/vendor/three.module.min.js";
import {
  batch,
  box,
  disc,
  drawing,
  extrude,
  finish,
  group,
  half,
  hose,
  luminous,
  mesh,
  plane,
  ring,
  rod,
} from "./parts.js";

const turn = 2 * Math.PI;
const start = 0.75 * Math.PI;
const sweep = 1.5 * Math.PI;
const clamp = T.MathUtils.clamp;
const rpms = { z31: 6500, 240: 5920, ranger: 5260, st4: 9700, gs: 10200, ktm: 11300, klr: 7660 };

function face(label, maximum, interval, redline, ink) {
  return drawing(384, 384, (c) => {
    c.translate(192, 192);
    const light = c.createLinearGradient(0, -180, 0, 180);
    light.addColorStop(0, "#05080d");
    light.addColorStop(0.55, "#1a2025");
    light.addColorStop(1, "#0e1114");
    c.fillStyle = light;
    c.fillRect(-192, -192, 384, 384);
    c.lineWidth = 9;
    c.strokeStyle = "#090c11";
    c.beginPath();
    c.arc(0, 0, 186, 0, turn);
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = ink;
    c.beginPath();
    c.arc(0, 0, 170, start, start + sweep);
    c.stroke();
    if (redline) {
      c.beginPath();
      c.arc(0, 0, 161, start + (redline / maximum) * sweep, start + sweep);
      c.strokeStyle = "#ff451e";
      c.lineWidth = 18;
      c.stroke();
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 26px Arial";
    const major = maximum / interval;
    for (let i = 0; i <= major * 5; i++) {
      const a = start + (sweep * i) / (major * 5);
      const x = Math.cos(a),
        y = Math.sin(a),
        big = i % 5 === 0;
      c.fillStyle = c.strokeStyle = ink;
      c.lineWidth = big ? 4 : 1.8;
      c.beginPath();
      c.moveTo(x * 167, y * 167);
      c.lineTo(x * (big ? 144 : 155), y * (big ? 144 : 155));
      c.stroke();
      if (big) c.fillText(String((i * interval) / 5), 115 * x, 115 * y);
    }
    c.font = "bold 19px Arial";
    c.fillStyle = ink;
    c.fillText(label, 0, 73);
    if (!redline) {
      c.fillStyle = "#0a0708";
      c.fillRect(-62, -68, 124, 28);
      c.fillStyle = "#f2e1be";
      c.font = "20px monospace";
      c.fillText("0 0 0 0 0", 0, -52);
    }
  });
}

function dial(base, moving, mat, x, y, z, r, label, limit, interval, red, ivory) {
  disc(base, mat.rubber, x, y, z - 0.012, r + 0.007, 0.026, 48);
  ring(base, mat.alloy, x, y, z + 0.003, r + 0.001, 0.002, 48, 6);
  ring(base, mat.charcoal, x, y, z + 0.006, r - 0.001, 0.003, 48, 6);
  const map = face(label, limit, interval, red, ivory);
  mesh(base, luminous(0xffffff, { map }), new T.CircleGeometry(r - 0.002, 64), x, y, z + 0.004);
  const needle = group(moving, x, y, z + 0.008);
  const pointer = extrude(
    needle,
    mat.red,
    [
      [-0.24 * r, -0.036 * r],
      [0.82 * r, -0.012 * r],
      [0.82 * r, 0.012 * r],
      [-0.24 * r, 0.036 * r],
    ],
    0.001,
  );
  pointer.position.z = 0.0002;
  disc(base, mat.rubber, x, y, z + 0.011, r * 0.105, 0.005, 16);
  disc(base, mat.alloy, x, y, z + 0.014, r * 0.055, 0.001, 16);
  return (value) => (needle.rotation.z = -start - sweep * clamp(value / limit, 0, 1));
}

function cluster(base, moving, mat, spec, bike) {
  const z = bike ? -0.768 : -0.789;
  const y = bike ? -0.24 : -0.278;
  const ca = spec.id === "z31" ? "#ffc079" : spec.id === "240" ? "#eaf7d3" : "#e5f6fa";
  const max = Math.ceil(rpms[spec.id] / 2000) * 2 + 2;
  const analog = bike && spec.trail;
  const rev = dial(
    base,
    moving,
    mat,
    analog ? -0.092 : -0.069,
    y,
    z,
    analog ? 0.036 : 0.057,
    "×1000",
    max,
    max > 10 ? 2 : 1,
    rpms[spec.id] / 1000,
    ca,
  );
  const speed = dial(
    base,
    moving,
    mat,
    analog ? 0 : 0.069,
    y,
    analog ? z + 0.009 : z,
    0.058,
    "km/h",
    Math.ceil(spec.top / 40) * 40,
    20,
    0,
    ca,
  );
  function auxiliary(x, title) {
    const set = dial(base, moving, mat, x, y, z - 0.002, 0.034, title, 1, 0.5, 0, ca);
    set(title === "FUEL" ? 0.74 : 0.42);
  }
  if (analog) auxiliary(0.092, "TEMP");
  else if (!bike) {
    auxiliary(0.175, "TEMP");
    auxiliary(-0.175, "FUEL");
  }
  const led = luminous(0x253426);
  const left = analog ? -0.098 : 0;
  const row = y + (analog ? -0.052 : 0.051);
  for (let i = -1; i <= 1; i++)
    box(base, led, left + i * 0.01, row, z + 0.009, 0.007, 0.006, 0.003, 0.001, 1);
  const map = drawing(512, 80, (c) => {
    c.fillStyle = "#111617";
    c.fillRect(0, 0, 512, 80);
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.font = "bold 61px monospace";
    c.fillStyle = ca;
    [..."R123456N"].forEach((s, i) => c.fillText(s, i * 64 + 32, 43));
  });
  map.repeat.x = 1 / 8;
  const off = analog ? 0.091 : 0;
  const lower = y - (analog ? 0.054 : 0.002);
  box(base, mat.rubber, off, lower, z, 0.032, 0.037, 0.012, 0.004);
  plane(base, luminous(0xffffff, { map }), off, lower, z + 0.009, 0.024, 0.03);
  return (p) => {
    rev((p.revs * rpms[spec.id]) / 1000);
    speed(Math.abs(p.speed) * 3.6);
    map.offset.x = (p.speed < 0 ? 0 : p.gear) / 8;
    led.color.setHex(p.revs > 0.925 ? 0xff4b1d : p.revs > 0.76 ? 0xf3a032 : 0x23382f);
  };
}

function car(base, moving, m, spec) {
  const nissan = spec.id === "z31";
  const deep = spec.kind === "pickup";
  const tint = finish(spec.kind === "sedan" ? 0x3e4049 : deep ? 0x303641 : 0x242632, 0.87, 0.06);
  const grille = finish(0x101116, 0.8);
  // Sloping bonnet with a raised shoulder on each side.
  const hood = group(base, 0.31, -0.432, -1.73);
  hood.rotation.x = 0.037;
  box(hood, m.paint, 0, 0, 0, 1.69, 0.097, 1.44, 0.044);
  for (const side of [-1, 1]) {
    const x = 0.73 * side;
    box(hood, m.paint, x, 0.039, 0, 0.23, 0.055, 1.43, 0.023);
    box(hood, m.rubber, x - 0.117 * side, 0.05, 0, 0.004, 0.002, 1.34);
    if (nissan) box(hood, m.paint, 0.61 * side, 0.053, -0.534, 0.331, 0.019, 0.26, 0.009);
  }
  // Wiper pivots sit just outside the rubber windscreen seal.
  for (const x of [-0.12, 0.53]) {
    rod(base, m.rubber, [x - 0.27, -0.235, -1.19], [x + 0.23, -0.23, -1.28], 0.008, 8);
    rod(base, m.rubber, [x + 0.31, -0.29, -1.1], [x - 0.03, -0.235, -1.23], 0.007, 8);
    rod(base, m.charcoal, [x - 0.27, -0.229, -1.19], [x + 0.23, -0.224, -1.28], 0.002, 6);
  }
  for (const [a, b] of [
    [
      [-0.56, -0.255, -1.13],
      [-0.52, 0.36, -0.473],
    ],
    [
      [1.18, -0.255, -1.12],
      [1.04, 0.36, -0.49],
    ],
  ]) {
    rod(base, tint, a, b, 0.062, 10);
    rod(base, m.rubber, [a[0] + 0.028, a[1], a[2] - 0.052], [b[0] + 0.028, b[1], b[2] - 0.044], 0.036, 10);
    const edge = a[0] < 0 ? -1 : 1;
    rod(base, tint, a, [edge < 0 ? -0.465 : 1.13, -0.166, -0.08], 0.076, 10);
  }
  box(base, m.rubber, 0.255, -0.35, -1.013, 1.97, 0.218, 0.392, 0.043);
  box(base, tint, 0.274, -0.446, -0.841, 1.84, 0.144, 0.324, 0.021);
  for (const [x, w] of [
    [-0.431, 0.412],
    [0.712, 0.973],
  ]) {
    box(base, tint, x, -0.383, -0.841, w, 0.265, 0.324, 0.027);
    box(base, grille, x, -0.248, -0.871, w * 0.83, 0.005, 0.093, 0.002);
    for (let n = 0; n < 6; n++) box(base, tint, x, -0.243, -0.907 + n * 0.014, w * 0.819, 0.004, 0.004);
  }
  for (const x of [-0.121, 0.121]) box(base, m.rubber, x, -0.387, -0.738, 0.233, 0.07, 0.119, 0.013);
  box(base, tint, 0.334, -0.5, -0.659, 0.31, 0.38, 0.056, 0.016);
  const brow = extrude(
    base,
    tint,
    [
      [-0.235, -0.43],
      [-0.235, -0.265],
      [-0.193, -0.22],
      [-0.109, -0.184],
      [0.104, -0.184],
      [0.196, -0.216],
      [0.235, -0.258],
      [0.235, -0.43],
    ],
    0.175,
    0.009,
  );
  brow.position.z = -0.9;
  const bevel = extrude(
    base,
    m.rubber,
    [
      [-0.221, -0.37],
      [-0.221, -0.26],
      [-0.175, -0.223],
      [-0.108, -0.198],
      [0.108, -0.198],
      [0.193, -0.235],
      [0.221, -0.268],
      [0.221, -0.37],
    ],
    0.014,
    0.006,
  );
  bevel.position.z = -0.811;
  for (const x of [-0.323, 0.298, 0.432]) {
    box(base, m.charcoal, x, -0.322, -0.66, 0.127, 0.084, 0.058, 0.008);
    box(base, grille, x, -0.32, -0.631, 0.114, 0.068, 0.01, 0.003);
    for (let j = -3; j <= 3; j++) box(base, tint, x, -0.32 + 0.009 * j, -0.62, 0.11, 0.0028, 0.01, 0.001, 1);
    box(base, m.alloy, x + 0.02, -0.32, -0.613, 0.025, 0.007, 0.013, 0.003, 1);
  }
  for (const side of [-1, 1]) {
    box(base, grille, 0.64 * side, -0.38, -0.673, 0.81, 0.013, 0.014, 0.005);
    box(base, m.alloy, 0.64 * side, -0.383, -0.664, 0.81, 0.002, 0.005);
  }
  const dials = cluster(base, moving, m, spec, false);
  const column = group(moving, 0, -0.29, -0.526);
  column.rotation.x = -0.249;
  disc(column, m.charcoal, 0, 0, -0.09, 0.052, 0.2, 24);
  const wheel = group(column);
  ring(wheel, m.rubber, 0, 0, 0, 0.181, 0.017, 88, 14);
  ring(wheel, m.charcoal, 0, 0, 0.01, 0.169, 0.0027, 88, 7);
  const thread = finish(nissan ? 0xa24426 : 0x696770, 0.89);
  for (let i = 0; i < 104; i++) {
    const a = (i * turn) / 104;
    rod(
      wheel,
      thread,
      [0.17 * Math.cos(a), 0.17 * Math.sin(a), 0.014],
      [0.17 * Math.cos(a + 0.029), 0.17 * Math.sin(a + 0.029), 0.014],
      0.00077,
      4,
    );
  }
  for (const s of [-1, 1]) {
    const grip = group(wheel, 0.122 * s, 0.014, -0.005);
    grip.rotation.z = s * 0.146;
    box(grip, m.charcoal, 0, 0, 0, 0.117, 0.041, 0.021, 0.009);
    box(grip, m.rubber, 0, 0.008, 0.011, 0.095, 0.016, 0.005, 0.002);
    if (!nissan) rod(wheel, m.rubber, [s * 0.051, -0.028, 0], [s * 0.123, -0.131, 0], 0.014);
    rod(column, m.rubber, [0.022 * s, 0, -0.055], [s * 0.208, 0.044, -0.069], 0.008, 10);
    box(column, m.charcoal, s * 0.194, 0.044, -0.066, 0.055, 0.021, 0.025, 0.008);
  }
  if (nissan) box(wheel, m.charcoal, 0, -0.114, 0, 0.032, 0.125, 0.021, 0.01);
  box(wheel, m.charcoal, 0, 0, 0.002, 0.18, 0.097, 0.063, 0.024);
  box(wheel, m.rubber, 0, 0.006, 0.026, 0.156, 0.066, 0.027, 0.013);
  const stamp = drawing(256, 88, (c, w, h) => {
    c.font = nissan ? "italic bold 76px Arial" : "bold 42px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#d0d3d5";
    c.fillText(nissan ? "Z" : spec.make.toUpperCase(), w / 2, h / 2);
  });
  plane(wheel, luminous(0xffffff, { map: stamp, transparent: true }), 0, 0.014, 0.041, 0.069, 0.024);
  batch(wheel);
  return (p) => {
    dials(p);
    wheel.rotation.z = -p.steer * 1.14 - p.wheel * 1.68;
  };
}
function moto(base, moving, m, spec) {
  const sport = !spec.trail;
  const accent = finish(spec.id === "klr" ? 0x184bb9 : spec.color, 0.32, 0.22);
  const shield = luminous(0x5f8aab, {
    opacity: 0.16,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  });
  // Bow the screen around the instruments. Leave a narrow edge in the
  // rider's peripheral vision rather than tinting the entire circuit.
  const rim = [];
  const points = [],
    index = [];
  const high = spec.id === "ktm" ? -0.182 : sport ? -0.047 : -0.02;
  for (let i = 0; i <= 32; i++) {
    const t = i / 16 - 1,
      x = t * 0.229;
    const y = high - 0.098 * t ** 4,
      z = -1.05 + t * t * 0.207;
    rim.push([x, y, z]);
    points.push(x, y, z, x * 1.07, -0.36, z - 0.053);
    if (i) {
      const j = 2 * i;
      index.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  const foil = new T.BufferGeometry();
  foil.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  foil.setIndex(index);
  foil.computeVertexNormals();
  mesh(base, shield, foil);
  hose(base, luminous(0xb5c8d9, { transparent: true, opacity: 0.47 }), rim, 0.002, false, 36, 5);
  const profile = [
    [-0.178, -0.375],
    [-0.176, -0.253],
    [-0.14, -0.19],
    [-0.07, -0.149],
    [0, -0.144],
    [0.067, -0.149],
    [0.14, -0.19],
    [0.176, -0.25],
    [0.178, -0.375],
  ];
  const fairing = extrude(base, accent, profile, 0.097, 0.015);
  fairing.position.z = -0.905;
  const dash = extrude(
    base,
    m.rubber,
    profile.map(([x, y]) => [x * 0.919, y - 0.006]),
    0.088,
    0.008,
  );
  dash.position.z = -0.839;
  const dials = cluster(base, moving, m, spec, true);
  // Steering head, lower yoke and the crown of the fuel tank fill the
  // gap between the forks when the whole assembly is visible in portrait.
  box(base, m.charcoal, 0, -0.407, -0.593, 0.365, 0.145, 0.206, 0.043);
  box(base, accent, 0, -0.449, -0.358, 0.433, 0.256, 0.345, 0.113, 4);
  box(base, m.rubber, 0, -0.344, -0.501, 0.155, 0.044, 0.11, 0.02);
  for (const side of [-1, 1]) {
    rod(base, m.charcoal, [0.096 * side, -0.352, -0.562], [0.106 * side, -0.603, -0.756], 0.031);
    box(base, m.rubber, 0.197 * side, -0.378, -0.643, 0.079, 0.168, 0.212, 0.028);
  }
  const bars = group(moving, 0, -0.317, -0.537);
  for (const side of [-1, 1]) {
    box(base, accent, side * 0.168, -0.318, -0.769, 0.055, 0.132, 0.244, 0.02).rotation.z = 0.306 * side;
    disc(base, m.alloy, side * 0.113, -0.333, -0.767, 0.006, 0.02, 6);
    if (spec.id === "klr") {
      box(bars, m.alloy, side * 0.039, 0.026, 0.013, 0.019, 0.037, 0.031, 0.004);
    }
    box(bars, m.alloy, side * 0.04, 0.018, 0.003, 0.036, 0.04, 0.071, 0.01);
    for (const z of [-0.019, 0.023]) {
      const bolt = disc(bars, m.rubber, 0.04 * side, 0.036, z, 0.008, 0.013, 6);
      bolt.rotation.x = 0;
    }
    const run = group(bars, 0.276 * side, 0.073, 0.077);
    run.rotation.y = -0.34 * side;
    run.rotation.z = 0.057 * side;
    rod(run, m.rubber, [0.075 * side, 0, 0], [-0.073 * side, 0, 0], 0.021);
    for (let j = -6; j <= 6; j++)
      rod(run, m.charcoal, [j * 0.01, 0, 0], [j * 0.01 + 0.003, 0, 0], 0.0215, 14);
    box(run, m.charcoal, -0.073 * side, 0.0, 0.0, 0.051, 0.059, 0.067, 0.012);
    rod(run, m.rubber, [-0.078 * side, 0.01, -0.014], [-0.105 * side, 0.014, -0.058], 0.009);
    box(run, side > 0 ? m.red : m.alloy, -0.073 * side, 0.017, 0.033, 0.03, 0.02, 0.008, 0.003);
    rod(run, m.alloy, [-0.106 * side, 0.004, -0.009], [0.074 * side, 0.032, -0.092], 0.005);
    disc(bars, m.charcoal, side * 0.094, -0.017, -0.014, 0.032, 0.089, 14);
    disc(bars, m.alloy, side * 0.094, -0.017, 0.034, 0.028, 0.012, 10);
    disc(bars, m.rubber, side * 0.094, -0.017, 0.041, 0.016, 0.006, 6);
    // Braided cable and ferrules lead back to the steering head.
    hose(
      bars,
      m.rubber,
      [
        [0.215 * side, 0.059, 0.061],
        [side * 0.178, 0.049, 0.029],
        [side * 0.122, 0.083, -0.03],
        [side * 0.031, 0.072, -0.034],
        [side * 0.012, 0.008, -0.041],
      ],
      0.0052,
    );
    hose(
      bars,
      m.charcoal,
      [
        [0.219 * side, 0.058, 0.06],
        [side * 0.169, 0.044, 0.016],
        [side * 0.13, 0.075, -0.035],
        [side * 0.075, 0.074, -0.065],
        [side * 0.008, -0.032, -0.105],
      ],
      0.0031,
    );
  }
  hose(
    bars,
    sport ? m.charcoal : m.alloy,
    [
      [-0.302, 0.076, 0.084],
      [-0.189, 0.059, 0.043],
      [-0.124, 0.021, 0],
      [0.124, 0.021, 0],
      [0.189, 0.059, 0.043],
      [0.302, 0.076, 0.084],
    ],
    0.013,
  );
  box(bars, m.charcoal, 0, 0.0, -0.017, 0.172, 0.04, 0.059, 0.009);
  disc(bars, m.rubber, 0, 0.047, -0.091, 0.024, 0.041, 20);
  disc(bars, m.alloy, 0, 0.047, -0.068, 0.018, 0.009, 20);
  box(bars, m.rubber, 0, 0.05, -0.046, 0.006, 0.034, 0.043, 0.002).rotation.z = 0.32;
  ring(bars, m.alloy, 0.007, 0.044, -0.029, 0.014, 0.0017, 16, 6);
  batch(bars);
  return (p) => {
    dials(p);
    bars.rotation.y = clamp(p.wheel * 0.49, -0.19, 0.19);
    bars.rotation.z = p.steer * 0.018;
  };
}

export function instruments(spec, environment, software) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.015, 4);
  const cabin = group(scene),
    base = group(cabin),
    moving = group(cabin);
  const bike = spec.kind === "bike";
  scene.environment = environment;
  scene.environmentIntensity = 0.45;
  scene.add(new T.HemisphereLight(0xe8f3ff, 0xa68c76, 1.14));
  const daylight = new T.DirectionalLight(0xffe5c7, 1.85);
  daylight.position.set(-1.2, 2, 0.52);
  scene.add(daylight);
  const m = {
    alloy: finish(0xa1a8b4, 0.36, 0.64),
    rubber: finish(0x171920, 0.76, 0.02),
    charcoal: finish(0x32323b, 0.59),
    red: luminous(0xff4825),
    paint: finish(spec.color, 0.29, 0.29),
  };
  const update = bike ? moto(base, moving, m, spec) : car(base, moving, m, spec);
  batch(base);
  const rearCamera = new T.PerspectiveCamera(24, 4, 0.21, 2110);
  const target = new T.WebGLRenderTarget(software ? 264 : 464, software ? 66 : 116, {
    colorSpace: T.SRGBColorSpace,
  });
  const glass = luminous(0xf2f5ff, { map: target.texture });
  const mirrors = group(scene);
  function mirror(sign, x, y, width, height) {
    const mount = group(mirrors, x, y, 0);
    box(mount, m.rubber, 0, 0, 0, width + 0.02, height + 0.019, 0.033, 0.011);
    const display = plane(mount, glass, 0, 0, 0.017, width, height);
    const uv = display.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = 1 - uv.getX(i);
      uv.setX(i, !sign ? u : u * 0.366 + (sign > 0 ? 0.477 : 0.157));
    }
    if (!sign) {
      rod(mount, m.rubber, [0, 0.014, -0.02], [0, 0.59, -0.067], 0.013);
      box(mount, m.charcoal, 0, -height * 0.5 - 0.01, 0.011, 0.031, 0.009, 0.014, 0.002);
    } else {
      rod(mount, m.rubber, [0, 0, -0.01], [-0.081 * sign, -0.125, 0.01], 0.006);
      rod(mount, m.charcoal, [-0.081 * sign, -0.125, 0.01], [-0.148 * sign, -0.174, 0.11], 0.007);
      rod(mount, m.rubber, [-0.148 * sign, -0.174, 0.11], [-0.15 * sign, -0.255, 0.104], 0.009);
    }
  }
  if (bike) for (const s of [-1, 1]) mirror(s, 0.332 * s, -0.093, 0.121, 0.078);
  else mirror(0, 0, 0, 0.304, 0.075);
  batch(mirrors);
  scene.traverse((n) => {
    n.castShadow = n.receiveShadow = false;
  });
  let last = -1;
  return {
    spec,
    rear(renderer, course, at, yaw, pitch, time, aspect, s) {
      mirrors.visible = !bike || aspect > 1.14;
      if (!mirrors.visible || (time >= last && time - last < (software ? 0.18 : 0.066))) return;
      last = time;
      rearCamera.position.set(
        at.x + Math.sin(yaw) * -0.7,
        at.y + (bike ? 1.52 : 1.24),
        at.z - Math.cos(yaw) * 0.7,
      );
      rearCamera.rotation.set(-Math.atan(pitch) - 0.036, yaw, 0, "YXZ");
      course.follow(s - 265);
      renderer.setRenderTarget(target);
      renderer.render(course.scene, rearCamera);
      renderer.setRenderTarget(null);
      course.follow(s);
    },
    draw(renderer, p, size, reduce) {
      const aspect = size.w / size.h;
      camera.aspect = aspect;
      camera.zoom = clamp(aspect * 1.62, 0.69, 1);
      camera.updateProjectionMatrix();
      const portrait = aspect < 1.05;
      cabin.position.y =
        (portrait && bike ? -0.033 : 0) + (reduce ? 0 : clamp(p.acceleration * 0.0011, -0.013, 0.013));
      if (bike) {
        mirrors.position.set(0, 0, -0.697);
        mirrors.scale.setScalar(0.973);
      } else {
        const distance = 0.859;
        const scale = clamp(aspect * 0.89, 0.68, 1.05);
        mirrors.scale.setScalar(scale);
        mirrors.position.set((aspect > 1.05 ? 0.135 : 0.035) * aspect, 0.328 / camera.zoom, -distance);
      }
      update(p);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = true;
    },
    dispose() {
      const dispose = new Set();
      scene.traverse((o) => {
        if (o.geometry) dispose.add(o.geometry);
        if (o.material) dispose.add(o.material);
        if (o.material?.map && o.material !== glass) dispose.add(o.material.map);
      });
      dispose.forEach((o) => o.dispose());
      target.dispose();
    },
  };
}
