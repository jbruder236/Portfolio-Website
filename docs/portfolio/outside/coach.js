import { drawing, finish, group, seed } from "../arcade/parts.js";
import { cabover } from "./cabover.js";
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
// Keep the markers on the visible side of the coach. From either end
// one destination has a clear target, the other two are behind the wall.
export function coachPoint(to, angle) {
  const side = Math.sin(angle);
  if (Math.abs(side) < 0.47) {
    if (Math.cos(angle) > 0) return to === "frame" ? [0, 2.65, 3.255] : null;
    return to === "house" ? [0, 2.13, -3.79] : null;
  }
  const s = Math.sign(side);
  if (to === "frame") return [1.243 * s, 2.716, 2.796];
  if (to === "house") return [1.324 * s, s < 0 ? 1.741 : 2.16, s < 0 ? 0.932 : -0.266];
  return [1.279 * s, 0.989, -0.496];
}

// Test the camera's projected footprint against the corners at the nose,
// roof and bumper. A wide, three-quarter view can be wider than a side view.
export function coachWidth(angle, pitch, distance) {
  const a = Math.sin(angle),
    b = Math.cos(angle);
  let width = 0;
  for (const s of [-1, 1]) {
    for (const [x, y, z] of [
      [1.286, 3.226, -3.942],
      [1.286, 0.28, -3.942],
      [1.32, 3.226, 1.53],
      [1.24, 3.17, 2.993],
      [1.24, 2.511, 3.314],
      [1.027, 1.1, 3.879],
      [1.01, 0.321, 3.879],
    ]) {
      const d = distance - (s * x * a + (z - 0.31) * b) * Math.cos(pitch) - (y - 1.68) * Math.sin(pitch);
      const horizontal = Math.abs(s * x * b - (z - 0.31) * a);
      width = Math.max(width, (2 * horizontal * distance) / d);
    }
  }
  return width + 0.355;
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
    tint: finish(0x222537,0.21,0.48,{emissive:0xffdac0,emissiveIntensity:0.82}),
    cap: finish(0xe3dab0),
    wood: veneer(0xe8b570),
    ply: veneer(0xb27947),
  };
  const skin = shell(root, m);
  let frame,
    damaged,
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
      yaw: -1.012,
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
      distance: 9.17,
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
      pitch: 0.267,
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
    if (damaged) damaged.visible = false;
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
    galley: (stage) => interior?.stage(stage),
    cover(stage) {
      if (stage === "before" && !damaged) damaged = cabover(root, m, true);
      if (damaged) damaged.visible = stage === "before";
      skin.nose.visible = stage === "skin";
      frame.visible = stage === "frame";
    },
    light(on) {
      lit = on;
      m.tint.emissiveIntensity = on ? 0.82 : 0;
      interior?.light(on);
      cables?.light(on);
    },
  };
}
