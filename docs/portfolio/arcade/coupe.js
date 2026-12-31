import { bumper, formedBox as box, patch, profile } from "./body-panels.js";
import { disc, group, half, hose, rod } from "./parts.js";
import { badge, lens, plate } from "./finishes.js";

export const liftAngle = 0.372;

// A continuous crown surrounds two real openings. The lower shelf still
// exposes the top part of the lenses when the mechanisms have retracted.
function nose(parent, m, d) {
  const { w, l } = d;
  const hinge = l - 0.516,
    lip = l - 0.174;
  const strip = (x0, x1, z0, z1, n, k, material = m.body, drop = 0) =>
    patch(
      parent,
      material,
      (u, v) => {
        const x = x0 + (x1 - x0) * u,
          z = z0 + (z1 - z0) * v;
        return [x, profile(d, x, z) + drop, z];
      },
      n,
      k,
    );
  strip(-w, w, d.windscreen, hinge, 48, 9);
  strip(-0.341, 0.341, hinge, lip, 24, 6);
  for (const s of [-1, 1]) {
    strip(s * 0.735, s * w, hinge, lip, 6, 6);
    strip(s * 0.341, s * 0.735, hinge, lip, 10, 6, m.black, -0.007);
    hose(
      parent,
      m.black,
      Array.from({ length: 12 }, (_, i) => {
        const z = d.windscreen + ((hinge - d.windscreen) * i) / 11;
        const x = s * (0.689 + (0.046 * i) / 11);
        return [x, profile(d, x, z) + 0.001, z];
      }),
      0.003,
      false,
      16,
      6,
    );
    // Fold the return at either side of each recess into the front valance.
    for (const x of [0.341 * s, 0.735 * s]) {
      patch(
        parent,
        m.body,
        (u, v) => {
          const z = lip + 0.248 * u;
          return [x, 0.587 + (profile(d, x, lip) - 0.587) * (1 - u) * v, z];
        },
        6,
        1,
      );
    }
    box(parent, m.body, s * 0.538, 0.561, l - 0.084, 0.399, 0.055, 0.339, 0.011);
    box(parent, m.black, s * 0.538, 0.611, l - 0.215, 0.391, 0.092, 0.052);
  }
  for (const [a, b] of [
    [-w, -0.735],
    [-0.341, 0.341],
    [0.735, w],
  ]) {
    patch(
      parent,
      m.body,
      (u, v) => {
        const x = a + (b - a) * u;
        return [x, profile(d, x, lip) * (1 - v) + 0.587 * v, lip + 0.248 * v];
      },
      a < 0 && b > 0 ? 22 : 5,
      4,
    );
  }
  hose(
    parent,
    m.trim,
    Array.from({ length: 17 }, (_, i) => {
      const x = -0.34 + i * 0.0425;
      return [x, profile(d, x, lip) + 0.002, lip];
    }),
    0.003,
    false,
    22,
    6,
  );
  const crest = group(parent, 0, 0.678, l - 0.068);
  crest.rotation.x = -1.032;
  disc(crest, m.chrome, 0, 0, 0, 0.043, 0.012, 24);
  disc(crest, m.black, 0, 0, 0.007, 0.035, 0.009, 24);
  for (const y of [-0.017, 0.017]) box(crest, m.chrome, 0, y, 0.014, 0.039, 0.004, 0.003);
  box(crest, m.chrome, 0, 0, 0.014, 0.05, 0.005, 0.003).rotation.z = 0.74;
}

function popUps(parent, m, d) {
  const { l } = d,
    hinge = l - 0.516,
    lip = l - 0.174;
  for (const s of [-1, 1]) {
    const point = (u, v, drop = 0) => {
      const x = s * (0.349 + 0.378 * u),
        z = hinge + 0.006 + (lip - hinge - 0.008) * v;
      return [x, profile(d, x, z) + 0.004 - drop, z];
    };
    patch(parent, m.body, point, 12, 6);
    patch(parent, m.body, (u, v) => point(u, 1, v * 0.014), 12, 1);
    for (const edge of [0, 1]) {
      patch(parent, m.trim, (u, v) => point(edge, u, v * (0.018 + 0.155 * u)), 8, 1);
    }
    const head = group(parent, s * 0.538, 0.608, lip - 0.044);
    head.rotation.x = liftAngle;
    box(head, m.black, 0, 0, -0.029, 0.37, 0.177, 0.082, 0.01, 1);
    box(head, m.rim, s * 0.05, 0, 0.016, 0.236, 0.166, 0.026, 0.02, 2);
    box(head, m.rubber, s * 0.05, 0, 0.027, 0.227, 0.156, 0.019, 0.014, 2);
    lens(head, m.lamp, s * 0.05, 0, 0.037, 0.21, 0.143, 0.02, 0.009);
    box(head, m.trim, -s * 0.119, 0.001, 0.016, 0.089, 0.157, 0.021, 0.009, 1);
    lens(head, m.lamp, -s * 0.119, 0.001, 0.029, 0.066, 0.133, 0.019, 0.006);
    for (const x of [-0.166, 0.166]) disc(head, m.black, x, 0.076, 0.018, 0.005, 0.008, 6);
  }
}

function apron(parent, m, d) {
  const { w, l } = d;
  // A continuous bevel across the front, a short return on the wing
  // and an intake set well behind the leading edge of the nose.
  const run = bumper(parent, d, 1, w + 0.006, 0.154, 0.096, 0.166);
  run(
    m.body,
    [
      [-0.154, 0.201],
      [-0.029, 0.2],
      [-0.007, 0.213],
      [-0.003, 0.225],
      [-0.009, 0.246],
      [-0.04, 0.31],
      [-0.029, 0.333],
      [-0.008, 0.392],
      [0.003, 0.412],
      [0.003, 0.423],
      [-0.005, 0.429],
      [-0.007, 0.438],
      [-0.045, 0.566],
      [-0.051, 0.573],
      [-0.064, 0.58],
      [-0.071, 0.583],
      [-0.12, 0.58],
      [-0.163, 0.563],
      [-0.163, 0.221],
      [-0.154, 0.201],
    ],
    true,
  );
  run(m.trim, [
    [-0.014, 0.427],
    [-0.003, 0.429],
    [-0.004, 0.435],
    [-0.014, 0.436],
  ]);
  run(m.trim, [
    [-0.058, 0.575],
    [-0.061, 0.58],
    [-0.067, 0.582],
    [-0.07, 0.582],
  ]);
  box(parent, m.black, 0, 0.289, l + 0.136, 0.928, 0.103, 0.022, 0.012);
  for (const y of [0.268, 0.312]) box(parent, m.trim, 0, y, l + 0.148, 0.905, 0.01, 0.02, 0.004, 1);
  for (let j = -3; j <= 3; j++) box(parent, m.rubber, j * 0.123, 0.286, l + 0.15, 0.011, 0.089, 0.011);
  // Slight rake in the recesses for the indicators and number bracket.
  const frame = group(parent, 0, 0.504, l + 0.137);
  frame.rotation.x = -0.269;
  box(frame, m.body, 0, 0, 0, 0.342, 0.129, 0.031, 0.011);
  for (const s of [-1, 1]) {
    disc(frame, m.black, s * 0.114, 0.038, 0.017, 0.008, 0.005, 9);
    const lamp = group(parent, s * 0.571, 0.482, l + 0.136);
    lamp.rotation.x = -0.269;
    box(lamp, m.black, 0, 0, 0, 0.243, 0.078, 0.027, 0.011, 1);
    lens(lamp, m.indicator, 0, 0, 0.013, 0.211, 0.062, 0.012, 0.005);
    for (const x of [-0.093, 0.093]) disc(lamp, m.trim, x, 0, 0.02, 0.004, 0.003, 8);
    const mark = group(parent, s * (w + 0.014), 0.536, l - 0.272);
    mark.rotation.y = s * half;
    box(mark, m.black, 0, 0, 0, 0.142, 0.05, 0.016, 0.006, 1);
    lens(mark, m.indicator, 0, 0, 0.011, 0.132, 0.044, 0.018, 0.005);
    // Continue the shut line beside the lift down to the lower lip.
    hose(
      parent,
      m.trim,
      [
        ...Array.from({ length: 6 }, (_, i) => {
          const x = 0.729 + 0.0266 * i;
          return [s * x, profile(d, x, l - 0.174) + 0.001, l - 0.174];
        }),
        [s * (w + 0.001), profile(d, w, l - 0.174) - 0.003, l - 0.174],
        [s * (w + 0.002), profile(d, w, l - 0.174) - 0.024, l - 0.174],
        [s * (w + 0.005), 0.59, l - 0.169],
        [s * (w + 0.005), 0.452, l - 0.169],
        [s * (w + 0.005), 0.338, l - 0.168],
        [s * (w + 0.003), 0.224, l - 0.168],
      ],
      0.0034,
      false,
      35,
      5,
    );
  }
}

// The raised lip sweeps forward at the corners. The central lamp is
// tucked under the spoiler.
function spoiler(parent, m, d) {
  const section = [
    [0.001, 0.898],
    [0.013, 0.929],
    [0.032, 0.943],
    [0.082, 0.963],
    [0.091, 0.972],
    [0.091, 0.98],
    [0.085, 0.987],
    [0.071, 0.989],
    [0.032, 0.982],
    [-0.041, 0.949],
    [-0.099, 0.927],
    [-0.125, 0.915],
    [-0.142, 0.908],
    [-0.153, 0.893],
    [-0.052, 0.887],
    [0.001, 0.898],
  ];
  const point = (u, v) => {
    const a = 2 * u - 1;
    const [z, y] = section[Math.round(v * (section.length - 1))];
    const tip = Math.max(0, (Math.abs(a) - 0.88) / 0.12);
    return [a * 0.736, y - 0.011 * tip * tip, -d.l - z + 0.022 * tip ** 3];
  };
  patch(parent, m.black, point, 36, section.length - 1);
  for (const u of [0, 1])
    patch(
      parent,
      m.black,
      (t, v) => {
        const [x, y, z] = point(u, v);
        return [x * (1 + 0.003 * t), y * (1 - t) + 0.918 * t, z * (1 - t) - d.l * t];
      },
      2,
      section.length - 1,
    );
  box(parent, m.rubber, 0, 0.928, -d.l - 0.017, 0.342, 0.058, 0.093, 0.016);
  lens(parent, m.stop, 0, 0.922, -d.l - 0.067, 0.286, 0.034, 0.014, 0.006);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.723, 0.856, -d.l - 0.109, 0.004, 0.069, 0.013);
    box(parent, m.black, s * 0.746, 0.899, -d.l + 0.094, 0.006, 0.007, 0.226);
  }
  rod(parent, m.chrome, [0.786, 0.88, -d.l + 0.313], [0.786, 0.905, -d.l + 0.313], 0.018, 14, 0.012);
  rod(parent, m.black, [0.786, 0.902, -d.l + 0.313], [0.786, 0.916, -d.l + 0.313], 0.007, 10);
}

function rear(parent, m, d) {
  const { l, w } = d;
  const run = bumper(parent, d, -1, w + 0.017, 0.176, 0.074, 0.207);
  run(
    m.body,
    [
      [-0.159, 0.222],
      [-0.096, 0.216],
      [-0.052, 0.236],
      [-0.04, 0.248],
      [-0.029, 0.277],
      [-0.023, 0.291],
      [-0.013, 0.299],
      [-0.006, 0.321],
      [-0.003, 0.36],
      [-0.008, 0.364],
      [-0.008, 0.37],
      [-0.001, 0.375],
      [0, 0.47],
      [-0.003, 0.484],
      [-0.013, 0.494],
      [-0.036, 0.5],
      [-0.171, 0.5],
      [-0.171, 0.231],
      [-0.159, 0.222],
    ],
    true,
  );
  run(m.trim, [
    [-0.009, 0.362],
    [-0.004, 0.364],
    [-0.004, 0.368],
    [-0.009, 0.372],
  ]);
  run(m.body, [
    [-0.056, 0.49],
    [-0.018, 0.496],
    [-0.027, 0.501],
    [-0.043, 0.506],
    [-0.134, 0.506],
  ]);
  // The garnish has a burgundy centre reflector, and two independent
  // stop lamps. Taper the openings to match the sloped number recess.
  const fascia = bumper(parent, d, -1, w + 0.001, 0.127, 0.079, 0.124);
  fascia(
    m.body,
    [
      [-0.144, 0.477],
      [-0.005, 0.492],
      [-0.002, 0.511],
      [-0.006, 0.71],
      [-0.009, 0.788],
      [-0.018, 0.825],
      [-0.026, 0.849],
      [-0.053, 0.878],
      [-0.103, 0.888],
      [-0.139, 0.884],
    ],
    true,
  );
  box(parent, m.body, 0, 0.854, -l - 0.05, 1.458, 0.071, 0.127, 0.012);
  box(parent, m.black, 0, 0.657, -l - 0.101, 1.622, 0.306, 0.053, 0.016);
  box(parent, m.trim, 0, 0.641, -l - 0.12, 0.725, 0.249, 0.027, 0.013);
  const centre = m.tail.clone();
  centre.color.setHex(0x940f22);
  centre.emissiveIntensity = 0.11;
  lens(parent, centre, 0, 0.775, -l - 0.136, 0.739, 0.058, 0.017, 0.006);
  badge(parent, 0, 0.775, -l - 0.148, 0.298, 0.045, "300ZX", "#19171e", "#9f182c", true);
  for (const s of [-1, 1]) {
    const taper = (o, x0, y0) => {
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) + y0 - 0.525;
        const a = Math.abs(x0 + s * p.getX(i));
        const inset = t * 0.18 + Math.max(t - 0.212, 0) ** 2 * 7 * Math.max(0, (a - 0.672) / 0.155);
        p.setX(i, p.getX(i) - s * inset);
      }
      o.geometry.computeVertexNormals();
    };
    const cell = (material, x, y, width, h) => {
      const o = lens(parent, material, s * x, y, -l - 0.139, width, h, 0.022, 0.008);
      taper(o, x, y);
    };
    taper(box(parent, m.black, s * 0.616, 0.658, -l - 0.113, 0.478, 0.296, 0.043, 0.016), 0.616, 0.658);
    cell(m.stop, 0.614, 0.737, 0.457, 0.121);
    cell(m.tail, 0.472, 0.59, 0.158, 0.094);
    cell(m.clear, 0.607, 0.59, 0.092, 0.094);
    cell(m.indicator, 0.744, 0.59, 0.166, 0.094);
    const marker = group(parent, s * (w + 0.015), 0.542, -l + 0.278);
    marker.rotation.y = s * half;
    box(marker, m.trim, 0, 0, 0, 0.123, 0.054, 0.013, 0.006, 1);
    lens(marker, m.tail, 0, 0, 0.009, 0.111, 0.04, 0.014, 0.005);
  }
  disc(parent, m.chrome, -0.313, 0.553, -l - 0.137, 0.016, 0.009, 13);
  disc(parent, m.black, -0.313, 0.553, -l - 0.143, 0.011, 0.006, 13);
  plate(parent, m, 0.631, -l - 0.154, "31");
  badge(parent, 0.638, 0.862, -l - 0.116, 0.119, 0.024, "NISSAN", "#16171b", "#cdd1d4", true);
  spoiler(parent, m, d);
}

export function nissan(parent, m, d, lifts) {
  nose(parent, m, d);
  popUps(lifts || parent, m, d);
  apron(parent, m, d);
  rear(parent, m, d);
}
