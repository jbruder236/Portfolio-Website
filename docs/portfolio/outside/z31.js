import * as T from "../../web/vendor/three.module.min.js";
import { car } from "../arcade/cars.js";
import { drawing, group, plane, shadow, half } from "../arcade/parts.js";

const { smoothstep, lerp, clamp } = T.MathUtils;
export const liftTime = 790;
export function headlightState(start, target, elapsed) {
  const progress = clamp((elapsed - 108) / (liftTime - 108), 0, 1);
  const lift = lerp(start, target, smoothstep(progress, 0, 1));
  // Open the circuit before moving the units down. Close it near the
  // upper end stop. The lens only partly clears the valance at rest.
  const light = target ? smoothstep(lift, 0.64, 0.99) : 0;
  return { lift, light, moving: elapsed < liftTime && start !== target };
}

// An oblique lens brings the near bumper closer than the far quarter.
// Fit and centre the projected silhouette, leaving the zoom control free.
const center = [0, 0.675, 0];
const outline = [
  [0.816, 0.19, 2.27],
  [0.823, 0.59, 2.24],
  [0.86, 0.84, 1.18],
  [0.965, 0.89, 0.851],
  [0.619, 1.274, 0.292],
  [0.665, 1.28, -0.737],
  [0.825, 0.198, -2.268],
  [0.836, 0.876, -2.219],
  [0.867, 0, 1.205],
  [0.867, 0, -1.205],
];
export function coupeBounds(yaw, pitch, distance) {
  const sa = Math.sin(yaw),
    ca = Math.cos(yaw),
    sb = Math.sin(pitch),
    cb = Math.cos(pitch);
  let left = 0,
    right = 0,
    height = 0;
  for (const [x, y, z] of outline) {
    for (const s of [-1, 1]) {
      const depth = s * x * sa + z * ca;
      const up = y - center[1];
      const zoom = distance / (distance - depth * cb - up * sb);
      const u = (s * x * ca - z * sa) * zoom;
      left = Math.min(left, u);
      right = Math.max(right, u);
      height = Math.max(height, Math.abs((up * cb - depth * sb) * zoom));
    }
  }
  return { width: right - left + 0.43, offset: (left + right) / 2, height: 2 * height };
}

export function z31() {
  const { root, headlights } = car({ kind: "coupe", color: 0xb51923 }, { parked: true });
  shadow(root, 0, 0.012, 0, 3.55, 6.22, 0.99, 0.62);
  // Two tapered pools on the concrete. Shade the alpha along the throw
  // and across the beam so their overlap remains visible on the apron.
  const lamp = drawing(128, 256, (c, w, h) => {
    const img = c.createImageData(w, h);
    for (let j = 0; j < h; j++) {
      const y = j / h;
      const fade = smoothstep(y, 0.005, 0.22) * (1 - smoothstep(y, 0.23, 0.98));
      for (let i = 0; i < w; i++) {
        const x = (i / w - 0.5) / (0.063 + 0.42 * y);
        const level = (1 - smoothstep(Math.abs(x), 0.09, 1)) ** 1.1;
        const k = 4 * (j * w + i);
        img.data.set([255, 215, 143, Math.round(255 * fade * level)], k);
      }
    }
    c.putImageData(img, 0, 0);
  });
  const flare = drawing(128, 128, (c) => {
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, color] of [
      [0, "#fffbd0ce"],
      [0.22, "#fff3c355"],
      [0.54, "#ffc26218"],
      [1, "#ed932500"],
    ])
      fade.addColorStop(at, color);
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
  });
  const light = (map) =>
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const spill = light(lamp),
    halo = light(flare);
  const lights = group(root);
  for (const s of [-1, 1]) {
    const pool = plane(lights, spill, s * 0.602, 0.019, 5.28, 3.32, 6.51);
    pool.rotation.x = -half;
    plane(lights, halo, s * 0.578, 0.732, 2.087, 0.94, 0.69);
  }
  let goal = 0,
    from = 0,
    since = -liftTime,
    lift = 0;
  lights.visible = false;
  return {
    root,
    views: {
      "300zx": {
        center,
        distance: 5.86,
        yaw: -0.691,
        pitch: 0.186,
        height: 3.05,
        width: 4.23,
        orbit: Infinity,
        tilt: [0.018, 1.26],
      },
    },
    pins: () => [],
    bounds: coupeBounds,
    get raised() {
      return !!goal;
    },
    toggle(reduce) {
      from = lift;
      goal = 1 - goal;
      since = performance.now() - (reduce ? liftTime : 0);
    },
    hit(point) {
      const p = root.worldToLocal(point.clone());
      return p.z > 1.61 && Math.abs(Math.abs(p.x) - 0.538) < 0.268 && p.y > 0.39;
    },
    update(now) {
      const state = headlightState(from, goal, now - since);
      lift = state.lift;
      headlights(lift, state.light);
      lights.visible = state.light > 0;
      spill.opacity = 0.45 * state.light;
      halo.opacity = 0.45 * state.light;
      return state.moving;
    },
  };
}
