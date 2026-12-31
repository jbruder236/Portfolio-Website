import * as T from "../../web/vendor/three.module.min.js";
import { box, drawing, group, hose, rod } from "./parts.js";
import { patch } from "./body-panels.js";

const { lerp, smoothstep } = T.MathUtils;
const samples = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

function glazing(material, rear) {
  const glass = material.clone();
  glass.color.setHex(0x293d52);
  glass.metalness = 0.28;
  glass.roughness = 0.124;
  glass.envMapIntensity = 1.44;
  glass.transparent = true;
  glass.opacity = 0.57;
  glass.depthWrite = false;
  glass.side = T.DoubleSide;
  if (!rear) {
    glass.map = drawing(16, 128, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#407297");
      grad.addColorStop(0.15, "#d1e4eb");
      grad.addColorStop(0.3, "#ffffff");
      grad.addColorStop(1, "#dfefef");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
    return glass;
  }
  // Catch narrow glints on the heater wires without subpixel aliasing.
  glass.roughness = 0.39;
  glass.roughnessMap = drawing(256, 512, (g, w, h) => {
    g.fillStyle = "#3e3e3e";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#bcbcbc";
    for (let j = 1; j < 13; ++j) g.fillRect(7, (h * j) / 13, w - 14, 1.3);
  });
  glass.roughnessMap.colorSpace = T.NoColorSpace;
  return glass;
}

function roof(parent, m, d, width) {
  const { roofBack, roofFront, top, zcar, truck } = d;
  const panel = (x, v, raise = 0) => {
    const t = v * 2 - 1;
    return [
      x * (width + 0.017),
      top + 0.016 + 0.038 * (1 - x * x) - 0.013 * t ** 4 + raise,
      lerp(roofBack, roofFront, v) + t * ((1 - x * x) * (truck ? 0.036 : 0.05) + 0.019),
    ];
  };
  patch(parent, m.body, (u, v) => panel(2 * u - 1, v), 28, 16);
  // Fold the steel over the rain channels, into the tops of the pillars.
  for (const s of [-1, 1]) {
    patch(
      parent,
      zcar ? m.black : m.body,
      (u, v) => {
        const [x, y, z] = panel(s, u);
        return [x + s * 0.007 * Math.sin(v * Math.PI), y - 0.045 * v, z];
      },
      20,
      4,
    );
    hose(
      parent,
      zcar || truck ? m.black : m.chrome,
      samples(17, (u) => panel(s, u)),
      0.006,
      false,
      26,
      6,
    );
    patch(
      parent,
      m.body,
      (u, v) => {
        const [x, y, z] = panel(2 * u - 1, (s + 1) / 2);
        return [x, y - v * 0.046, z + s * 0.008 * Math.sin(v * Math.PI)];
      },
      32,
      4,
    );
  }
  if (!zcar) return;
  for (const s of [-1, 1]) {
    // Both removable T-top panels run all the way to the side seals.
    patch(parent, m.black, (u, v) => panel(s * (0.046 + 0.955 * u), 0.096 + 0.819 * v, 0.004), 14, 12);
    patch(parent, m.glass, (u, v) => panel(s * (0.062 + 0.922 * u), 0.11 + 0.793 * v, 0.007), 14, 12);
  }
}

function mirror(parent, m, d, s, edge) {
  const { windscreen, w, zcar, truck, belt } = d;
  const h = zcar ? 0.115 : truck ? 0.19 : 0.14;
  const width = truck ? 0.204 : zcar ? 0.218 : 0.191;
  const z = windscreen - (truck ? 0.286 : zcar ? 0.309 : 0.212);
  const center = belt + (truck ? 0.16 : zcar ? 0.067 : 0.105);
  const x = s * (w + (truck ? 0.143 : 0.093));
  const mount = group(parent, x, center, z);
  mount.rotation.y = -s * (truck ? 0.16 : 0.265);
  const paint = zcar ? m.body : m.black;
  // The mirror grows out of the triangular base at the foot of the A-post.
  const stem = edge(0.091);
  rod(parent, paint, stem, [x - s * 0.059, center - 0.029, z], truck || zcar ? 0.033 : 0.026, 12, 0.04);
  box(mount, paint, 0, 0, 0, width, h, 0.116, zcar ? 0.032 : 0.043);
  box(mount, m.rubber, 0, 0, -0.047, width - 0.009, h - 0.008, 0.036, 0.017);
  box(mount, m.chrome, 0, 0, -0.064, width - 0.028, h - 0.028, 0.008, 0.004, 1);
}

// Each windscreen, side window and pillar uses the same belt line and
// roof datums. Fill the curved return around each corner, with a separate
// black gasket on either side. The pickup has a higher, flat rear window.
export function cabin(parent, m, d) {
  const { w, belt, top, windscreen, roofFront, roofBack, tail, truck, zcar } = d;
  const start = belt + 0.012;
  const width = (t) => w - 0.056 - (truck ? 0.103 : 0.118) * t + 0.018 * Math.sin(t * Math.PI);
  const y = (t) => lerp(start, top, t);
  const z0 = (t) => lerp(tail, roofBack, t);
  const z1 = (t) => lerp(windscreen, roofFront, t);
  const screen = glazing(m.glass, false),
    rear = glazing(m.glass, true);
  roof(parent, m, d, width(1));
  for (const dir of [-1, 1]) {
    const back = dir === -1;
    const sliding = back && truck;
    const bottom = sliding ? (1.168 - start) / (top - start) : 0;
    const end = back ? z0 : z1;
    const pane = (u, t, lift = 0) => {
      const x = 2 * u - 1;
      const bow = sliding ? 0.005 : 0.05 * (1 - x * x) + Math.sin(t * Math.PI) * 0.017;
      return [x * width(t), y(t), end(t) + dir * (lift + bow)];
    };
    patch(parent, back ? rear : screen, (u, v) => pane(u, lerp(bottom, 1, v)), 28, 12);
    for (const t of [bottom + 0.013, 0.989])
      hose(
        parent,
        m.black,
        samples(16, (u) => pane(u, t, 0.005)),
        0.016,
        false,
        28,
        6,
      );
    for (const s of [-1, 1]) {
      const border = (t) =>
        (1 + s * (0.945 - 0.03 * (smoothstep(t, 0.918, 1) + 1 - smoothstep(t, bottom, bottom + 0.084)))) / 2;
      hose(
        parent,
        m.black,
        samples(18, (u) => {
          const t = lerp(bottom, 1, u);
          return pane(border(t), t, 0.004);
        }),
        0.013,
        false,
        26,
        7,
      );
      if (!zcar && !truck)
        hose(
          parent,
          m.chrome,
          samples(13, (u) => {
            const t = lerp(bottom, 1, u);
            return pane(border(t) + s * 0.006, t, 0.015);
          }),
          0.004,
          false,
          16,
          5,
        );
      const depth = back ? (truck ? 0.182 : zcar ? 0.155 : 0.178) : truck ? 0.056 : 0.044;
      patch(
        parent,
        m.body,
        (u, t) => {
          const span = depth + (back && truck ? 0.051 * (1 - t) : 0);
          const [x, , z] = pane(border(t), t, 0.008);
          const corner = end(t),
            edge = s * width(t);
          const roll = [
            [x, z],
            [edge - s * 0.016, corner + dir * 0.013],
            [edge + s * 0.008, corner + dir * 0.005],
            [edge + s * 0.018, corner - dir * 0.018],
            [edge + s * 0.021, corner - dir * span],
            [edge - s * 0.012, corner - dir * span],
          ];
          const at = roll[Math.round(u * 5)];
          return [at[0], y(t), at[1]];
        },
        5,
        16,
      );
    }
    if (sliding) {
      patch(parent, m.body, (u, v) => pane(u, bottom * v, 0.003), 22, 3);
      for (const x of [0.344, 0.656]) {
        hose(
          parent,
          m.black,
          samples(5, (t) => pane(x, lerp(bottom, 1, t), 0.007)),
          0.012,
          false,
          7,
          6,
        );
      }
      box(parent, m.black, 0, y(bottom) + 0.026, z0(bottom) - 0.016, 0.092, 0.038, 0.018, 0.006, 1);
    } else if (back && zcar) {
      rod(parent, m.black, pane(0.57, 0.025, 0.006), pane(0.361, 0.055, 0.011), 0.011);
      hose(
        parent,
        m.black,
        samples(9, (t) => pane(0.15 + 0.416 * t, 0.108 - 0.048 * t, 0.013)),
        0.009,
      );
    } else if (!back) {
      for (const x of [0.064, 0.494]) {
        rod(parent, m.black, pane(x + 0.23, 0.031, 0.013), pane(x + 0.306, 0.115, 0.018), 0.009);
        hose(
          parent,
          m.black,
          samples(8, (t) => pane(x + 0.376 * t, 0.137 - 0.033 * t, 0.013)),
          0.009,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    const side = (z, t, out = 0) => {
      const fraction = (z - z0(t)) / (z1(t) - z0(t));
      return [s * (width(t) + 0.019 * Math.sin(Math.PI * fraction) + out), y(t), z];
    };
    const window = (u, t, out = 0) => side(lerp(z0(t), z1(t), u), t, out);
    patch(parent, screen, (u, v) => window(u, v), 34, 12);
    const rearEdge = (t) => z0(t) + (truck ? 0.182 + 0.051 * (1 - t) : zcar ? 0.155 : 0.178);
    const frontEdge = (t) => z1(t) - (truck ? 0.056 : 0.044);
    for (const [a, b] of [
      [-0.04, 0.056],
      [0.946, 1.005],
    ]) {
      patch(parent, m.black, (u, v) => window(u, lerp(a, b, v), 0.009), 23, 3);
    }
    for (const t of [0.038, 0.966])
      hose(
        parent,
        m.black,
        samples(20, (u) => window(u, t, 0.014)),
        0.009,
        false,
        27,
        6,
      );
    if (!truck)
      hose(
        parent,
        m.chrome,
        samples(20, (u) => window(u, 0.025, 0.023)),
        0.004,
        false,
        25,
        5,
      );
    const post = (axis, span, material, depth) => {
      patch(
        parent,
        material,
        (u, t) => {
          const radius = Math.max(0, Math.abs(u - 0.5) - 0.37) * 7.69;
          return side(axis(t) + (u - 0.5) * span, t, depth - 0.013 * radius * radius);
        },
        6,
        13,
      );
    };
    const corner = (t) => 1 - smoothstep(t, 0.04, 0.116) + 0.78 * smoothstep(t, 0.859, 0.958);
    post((t) => rearEdge(t) + 0.012 * corner(t), 0.037, m.black, 0.027);
    post((t) => frontEdge(t) - 0.017 * corner(t), 0.035, m.black, 0.027);
    if (zcar) {
      post((t) => lerp(-0.786, -0.832, t), 0.166, m.black, 0.027);
      post((t) => lerp(-0.786, -0.832, t), 0.134, m.body, 0.036);
    } else if (!truck) {
      post((t) => lerp(-0.186, -0.239, t), 0.087, m.black, 0.026);
      post((t) => lerp(-0.186, -0.239, t), 0.009, m.trim, 0.029);
      post((t) => lerp(-1.127, -0.914, t), 0.039, m.black, 0.026);
    }
    const mount = (t) => side(frontEdge(t) - 0.063, t, 0.027);
    patch(
      parent,
      m.black,
      (u, v) => {
        const t = 0.025 + v * (truck ? 0.38 : 0.3);
        return side(frontEdge(t) - 0.168 * (1 - v) * u, t, 0.021);
      },
      3,
      5,
    );
    mirror(parent, m, d, s, mount);
  }
}
