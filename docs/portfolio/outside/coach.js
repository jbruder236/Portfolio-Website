import {
  box,
  batch,
  cylinder,
  drawing,
  extrude,
  finish,
  group,
  half,
  hose,
  rod,
  seed,
} from "../arcade/parts.js";
import { shell } from "./coach-shell.js";
import { vehicle, equipment } from "./notes.js";
import { furnishings } from "./cabin.js";
import { wiring } from "./wiring.js";

function veneer(color) {
  const random = seed(color);
  const map = drawing(384, 256, (g, w, h) => {
    g.fillStyle = "#ffeed6";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const x = random() * w,
        y = random() * h;
      g.strokeStyle = i % 2 ? "#582d0e16" : "#fffcdb41";
      g.lineWidth = 0.4 + random() * 1.93;
      g.beginPath();
      g.moveTo(x - 170, y);
      g.quadraticCurveTo(x, y - 7 + random() * 14, x + 157, y - 2 + random() * 6);
      g.stroke();
    }
  });
  return finish(color, 0.78, 0.03, { map });
}
function cabover(root, m) {
  const frame = group(root);
  const { wood, ply, iron, black, rim } = m;
  const band = [
    [2.867, 2.117],
    [3.019, 2.131],
    [3.172, 2.163],
    [3.254, 2.284],
    [3.267, 2.428],
    [3.209, 2.591],
    [2.93, 3.069],
    [2.816, 3.144],
    [2.702, 3.177],
  ];
  // Laminations follow the original nose radius. The middle stays open
  // so the sistered rails and the cross members are visible from above.
  for (const s of [-1, 1]) {
    const brace = extrude(
      frame,
      ply,
      [...band, [2.304, 3.151], [2.384, 3.072], [2.761, 2.996], [3.129, 2.353], [2.843, 2.239]],
      0.056,
      0.004,
    );
    brace.rotation.y = -half;
    brace.position.x = 1.169 * s;
    for (let i = 0; i < 3; i++)
      hose(
        frame,
        i === 2 ? ply : wood,
        band.map(([z, y]) => [s * (1.083 + i * 0.022), y, z]),
        0.022,
        false,
        38,
        6,
      );
    const beam = box(frame, wood, s * 1.069, 2.548, 2.554, 0.073, 0.08, 1.451, 0.003);
    beam.rotation.x = 0.585;
    for (const y of [2.143, 3.129]) box(frame, wood, 1.091 * s, y, 2.226, 0.11, 0.076, 1.435, 0.006);
    for (const z of [1.541, 1.79, 2.32]) box(frame, ply, 1.095 * s, 2.594, z, 0.066, 0.93, 0.058, 0.004);
    for (let j = 0; j < 5; j++) {
      const [z, y] = band[j + 1];
      rod(frame, iron, [1.159 * s, y, z - 0.034], [1.217 * s, y, z - 0.034], 0.009, 6);
    }
  }
  for (const [z, y] of [
    [1.59, 2.16],
    [2.137, 2.16],
    [2.66, 2.16],
    [3.066, 2.171],
    [3.188, 2.404],
    [3.04, 2.725],
    [2.862, 3.052],
    [2.694, 3.132],
    [1.865, 3.131],
  ]) {
    box(frame, wood, 0, y, z, 2.257, 0.067, 0.072, 0.005);
    for (const s of [-1, 1]) {
      box(frame, rim, s * 1.002, y + 0.036, z, 0.121, 0.005, 0.052);
      for (let i = 0; i < 2; i++)
        cylinder(frame, iron, s * (0.977 + i * 0.054), y + 0.041, z, 0.007, 0.008, 8);
    }
  }
  box(frame, ply, 0, 2.119, 2.324, 2.289, 0.017, 1.611);
  box(frame, ply, 0, 2.646, 1.545, 2.301, 1.083, 0.037);
  for (let j = 0; j < 8; j++) box(frame, wood, 0.265 * j - 0.933, 2.139, 2.359, 0.04, 0.046, 1.374);
  for (let j = 1; j < 5; j++)
    box(frame, wood, j * 0.433 - 1.087, 2.974, 2.896, 0.037, 0.431, 0.057).rotation.x = -0.531;
  return batch(frame);
}

export function coachmen() {
  const root = group();
  const m = {
    paint: finish(0xf2f0e9, 0.42, 0.16),
    rim: finish(0xb1b3b6, 0.36, 0.64),
    black: finish(0x1a1a23, 0.55, 0.14),
    iron: finish(0x464953, 0.58, 0.37),
    tire: finish(0x202126, 0.79, 0.02),
    chrome: finish(0xd7d6df, 0.17, 0.91),
    glass: finish(0x142138, 0.165, 0.69),
    amber: finish(0xff8c25, 0.31, 0.19, { emissive: 0xee6410, emissiveIntensity: 0.59 }),
    bulb: finish(0xf0e4bf, 0.19, 0.34, { emissive: 0xfcedbb, emissiveIntensity: 0.46 }),
    red: finish(0xc92022, 0.34, 0.22, { emissive: 0xc7151a, emissiveIntensity: 0.32 }),
    tint: finish(0x45271a, 0.24, 0.43, { emissive: 0xff842b, emissiveIntensity: 0.23 }),
    cap: finish(0xe3dab0),
    wood: veneer(0xe8b570),
    ply: veneer(0xb27947),
  };
  const skin = shell(root, m);
  let frame,
    interior,
    cables,
    lit = true;
  const views = {
    house: {
      center: [0, 1.91, -0.858],
      distance: 8.3,
      yaw: -1.387,
      pitch: 0.42,
      height: 4.661,
      width: 7.647,
      orbit: 0.89,
      tilt: [0.041, 1.43],
    },
    aisle: {
      center: [0, 2.172, -1.14],
      station: [-0.023, 2.283, 1.273],
      distance: 2.41,
      yaw: 0,
      pitch: 0.085,
      height: 2.932,
      width: 2.73,
      orbit: 1.521,
      tilt: [-0.57, 0.81],
    },
    galley: {
      center: [0.896, 2.054, -0.125],
      station: [-0.531, 2.359, 0.661],
      distance: 1.653,
      yaw: -1.091,
      pitch: 0.191,
      height: 1.751,
      width: 1.903,
      orbit: 0.785,
      tilt: [-0.42, 0.874],
    },
    power: {
      center: [-0.06, 1.748, -0.214],
      distance: 4.324,
      yaw: -1.268,
      pitch: 0.467,
      height: 3.123,
      width: 3.581,
      orbit: 0.55,
      tilt: [0.19, 1.28],
    },
    battery: {
      center: [-0.749, 1.035, -1.172],
      distance: 0.941,
      yaw: -1.873,
      pitch: 1.013,
      height: 0.783,
      width: 1.018,
      orbit: 1.951,
      tilt: [0.25, 1.56],
    },
    inverter: {
      center: [-0.742, 1.003, 0.269],
      distance: 0.861,
      yaw: -1.177,
      pitch: 0.934,
      height: 0.548,
      width: 0.792,
      orbit: 1.463,
      tilt: [0.173, 1.53],
    },
    breakers: {
      center: [0.76, 1.368, -0.618],
      distance: 0.682,
      yaw: -1.438,
      pitch: 0.156,
      height: 0.497,
      width: 0.669,
      orbit: 0.982,
      tilt: [-0.365, 0.864],
    },
    monitor: {
      center: [0.734, 1.58, 0.406],
      distance: 0.541,
      yaw: -1.704,
      pitch: 0.223,
      height: 0.354,
      width: 0.458,
      orbit: 0.981,
      tilt: [-0.496, 0.911],
    },
    rv: {
      center: [0, 1.68, 0.31],
      distance: 10.03,
      yaw: -1.085,
      pitch: 0.206,
      height: 5.95,
      width: 9.56,
      orbit: Infinity,
      tilt: [-0.105, 1.15],
    },
    frame: {
      center: [0, 2.632, 2.5],
      distance: 4.884,
      yaw: -0.732,
      pitch: 0.351,
      height: 2.684,
      width: 3.81,
      orbit: 1.83,
      tilt: [-0.145, 1.45],
    },
  };
  function pins(key) {
    if (key === "rv")
      return [
        ["frame", "Cab-over", [0, 2.753, 3.12]],
        ["house", "Step inside", [-1.34, 1.61, 0.946]],
        ["power", "House power", [-1.317, 0.978, -1.018]],
      ];
    if (key === "house")
      return [
        ["aisle", "Down the aisle", [0, 1.895, 1.118]],
        ["power", "House power", [-0.749, 1.236, -1.174]],
        ["galley", "The galley", [0.892, 2.22, -0.196]],
      ];
    if (key === "aisle")
      return [
        ["power", "Beneath the bench", [-0.448, 1.627, -1.025]],
        ["galley", "The galley", [0.744, 2.134, -0.771]],
      ];
    if (key === "power")
      return [
        ["battery", "House battery", [-0.731, 1.211, -1.278]],
        ["inverter", "Phoenix inverter", [-0.748, 1.062, 0.271]],
        ["breakers", "Breakers", [0.668, 1.43, -0.612]],
        ["monitor", "Tank monitor", [0.734, 1.618, 0.416]],
      ];
    return [];
  }
  function select(key) {
    const first = key === "frame";
    if (first && !frame) frame = cabover(root, m);
    if (frame) frame.visible = first;
    const open = vehicle(key) === "rv" && !first && key !== "rv";
    const detail = equipment.includes(key);
    skin.outside.visible = !detail;
    skin.nose.visible = !first && key !== "power";
    skin.passenger.visible = skin.top.visible = !open;
    skin.driver.visible = skin.rear.visible = !open;
    if (open && !interior) interior = furnishings(root, m);
    if ((key === "power" || detail) && !cables) cables = wiring(root, m);
    interior?.select(key);
    interior?.light(lit);
    cables?.select(key);
    cables?.light(lit);
  }
  return {
    root,
    views,
    pins,
    select,
    test: (index) => cables?.test(index),
    update: (now, reduce) => cables?.update(now, reduce),
    cover(value) {
      skin.nose.visible = value;
      frame.visible = !value;
    },
    light(on) {
      lit = on;
      m.tint.emissiveIntensity = on ? 0.24 : 0;
      interior?.light(on);
      cables?.light(on);
    },
  };
}
