import * as T from "../../web/vendor/three.module.min.js";
import { box, half, hose, mesh, rod } from "./parts.js";
import { wheelHouse } from "./wheels.js";

const { clamp, lerp, smoothstep } = T.MathUtils;

// Bend glass, sheet, seams and lamp surrounds through one deformation.
// Transform two short surface tangents for each normal. This preserves
// the rolled edges of the stampings and removes the false highlights that
// averaging face normals across long thin panels produces.
export function coachwork(parent, d, paint) {
  const { w, l, axle, zcar, truck, belt } = d;
  const rake = zcar ? 0.108 : truck ? 0.109 : 0.049;
  function form(p) {
    const side = Math.abs(p.x) / w;
    const end = smoothstep(Math.abs(p.z), l - (truck ? 0.448 : 0.51), l + 0.04);
    const arch = Math.exp(-(((Math.abs(p.z) - axle) / 0.48) ** 2));
    const flank = smoothstep(side, 0.63, 0.98);
    const crown = (zcar ? 0.041 : truck ? 0.052 : 0.019) * (1 - smoothstep(p.y, 0.21, belt));
    p.x *=
      1 + flank * ((zcar ? 0.026 : truck ? 0.032 : 0.016) * arch - crown - (truck ? 0.065 : 0.042) * end);
    if (!d.open || p.z < 0) {
      p.z -= Math.sign(p.z) * end * rake * side ** 2.32;
      if (zcar && p.z > 0) {
        // Under the front bumper, pull the apron back to the recessed
        // intake. Scale the whole overhang to keep the panels watertight.
        p.z -= 0.184 * smoothstep(p.z, l - 0.528, l + 0.066) * (1 - smoothstep(p.y, 0.326, 0.411));
        p.y -= end * (0.018 + side * 0.012);
      }
    }
    return p;
  }
  const p = new T.Vector3(),
    n = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3();
  for (const o of parent.children) {
    if (!o.isMesh) continue;
    const geo = o.geometry;
    const { position, normal, color } = geo.attributes;
    for (let i = 0; i < position.count; ++i) {
      p.fromBufferAttribute(position, i);
      n.fromBufferAttribute(normal, i);
      if (Math.abs(n.z) < 0.9) u.set(-n.y, n.x, 0);
      else u.set(0, -n.z, n.y);
      v.crossVectors(n, u);
      form(u.multiplyScalar(0.0001).add(p));
      form(v.multiplyScalar(0.0001).add(p));
      form(p);
      n.crossVectors(u.sub(p), v.sub(p)).normalize();
      position.setXYZ(i, p.x, p.y, p.z);
      normal.setXYZ(i, n.x, n.y, n.z);
      if (o.material === paint) {
        const lower = smoothstep(p.y, 0.15, belt);
        const crease = Math.exp(-(((p.y - (belt - 0.075)) / 0.087) ** 2));
        const shade = 0.6 + lower * 0.37 + crease * 0.15;
        color.setXYZ(i, shade, shade, shade);
      }
    }
    geo.computeBoundingSphere();
  }
}

// Only the long trim at the ends needs intermediate sections to follow
// the compound curve. Keep flat panels in the shadowed cabin inexpensive.
export function formedBox(parent, material, x, y, z, w, h, depth, r = 0, steps = 2) {
  const spacing = Math.abs(z) > 1.51 || Math.abs(x) > 0.65 ? 0.165 : 0;
  return box(parent, material, x, y, z, w, h, depth, r, steps, spacing);
}

// Sweep the rubber and bright trim around the same corner radius. Work
// in sections normal to the bumper, prior to the bend of the body panel.
export function bumper(parent, d, end, width, depth, radius, reach) {
  const left = [];
  const { l } = d;
  for (let i = 0; i < 6; i++) {
    left.push([-width, lerp(-reach, depth - radius, i / 6), -1, 0]);
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i * half) / 8;
    const nx = -Math.cos(a),
      nz = Math.sin(a);
    left.push([-width + radius * (1 + nx), depth - radius * (1 - nz), nx, nz]);
  }
  for (let i = 1; i <= 11; i++) left.push([(-width + radius) * (1 - i / 12), depth, 0, 1]);
  const path = [...left, [0, depth, 0, 1], ...left.map(([x, z, nx, nz]) => [-x, z, -nx, nz]).reverse()];
  if (end < 0) path.reverse();

  return (material, section, cap = false) => {
    const n = path.length - 1,
      k = section.length - 1;
    const edge = (u, v) => {
      const [x, z, nx, nz] = path[Math.round(n * u)];
      const [offset, y] = section[Math.round(k * v)];
      return [x + nx * offset, y, end * (l + z + nz * offset)];
    };
    patch(parent, material, edge, n, k);
    if (cap)
      for (const u of [0, 1]) {
        patch(
          parent,
          material,
          (t, v) => {
            const [x, y, z] = edge(u, v);
            return [lerp(x, Math.sign(x) * (d.w - 0.018), t), y, z];
          },
          1,
          k,
        );
      }
  };
}

// Lay out the sections at the actual panel seams. A regular grid on the
// sheet avoids long triangles whose diagonal used to catch the light when
// the front wing was pulled round the nose.
export function patch(parent, m, fn, n = 16, k = 7) {
  const g = new T.PlaneGeometry(1, 1, n, k);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(uv.getX(i), uv.getY(i)));
  g.computeVertexNormals();
  m.side = T.DoubleSide;
  return mesh(parent, m, g);
}

export function profile(d, x, z) {
  const t = Math.max(0, (z - d.windscreen) / (d.l - d.windscreen + 0.01));
  const u = Math.abs(x) / d.w;
  if (d.zcar) {
    const crease = 0.013 * Math.exp(-(((Math.abs(x) - (0.333 - 0.129 * t)) / 0.039) ** 2));
    return d.belt + 0.029 - 0.037 * u * u - 0.208 * t ** 1.57 + crease;
  }
  if (d.truck) {
    const ridge = 0.692 - 0.063 * t;
    return (
      d.belt +
      0.027 -
      0.022 * u * u -
      0.077 * t ** 1.51 -
      0.044 * smoothstep(t, 0.842, 1) -
      0.014 * smoothstep(u, ridge - 0.049, ridge + 0.008) +
      0.005 * Math.exp(-(((u - ridge) / 0.022) ** 2))
    );
  }
  const crease = 0.005 * Math.exp(-(((Math.abs(x) - 0.509) / 0.034) ** 2));
  return d.belt + 0.033 - 0.028 * u * u - 0.065 * t ** 1.38 + crease;
}

export function bonnet(parent, m, d) {
  const { w, l, windscreen, truck } = d;
  const lip = l + 0.01;
  const z = (v) => lerp(windscreen, lip, v);
  const x = (u) => (u * 2 - 1) * w;
  const panel = (u, v) => [x(u), profile(d, x(u), z(v)), z(v)];
  patch(parent, m.body, panel, 52, 19);
  // Turn down the edges to meet the lamp surrounds. The seam changes
  // direction at the leading end of each pressed ridge.
  patch(
    parent,
    m.body,
    (u, v) => {
      const a = x(u);
      return [a, profile(d, a, lip) - 0.078 * v, lip + 0.017 * Math.sin(Math.PI * v)];
    },
    42,
    6,
  );
  for (const s of [-1, 1]) {
    const line = Array.from({ length: 17 }, (_, i) => {
      const v = i / 16,
        a = s * (truck ? 0.651 - 0.082 * v : 0.69);
      return [a, profile(d, a, z(v)) + 0.001, z(v)];
    });
    hose(parent, m.black, line, 0.0028, false, 22, 5);
    const nozzle = line[1];
    box(
      parent,
      m.trim,
      nozzle[0] * 0.71,
      profile(d, nozzle[0] * 0.71, nozzle[2]) + 0.003,
      nozzle[2],
      0.026,
      0.009,
      0.021,
      0.004,
      1,
    );
  }
  hose(
    parent,
    m.trim,
    Array.from({ length: 27 }, (_, i) => panel(i / 26, 0.008)),
    0.004,
    false,
    26,
    5,
  );
}

function shoulder(d, z) {
  if (z >= d.windscreen) {
    const edge = d.l - 0.174;
    if (d.zcar && z > edge) return lerp(profile(d, d.w, edge), 0.587, (z - edge) / 0.248);
    if (d.open) return 0.919 - 0.05 * (z - 0.977);
    return profile(d, d.w, z);
  }
  const y = profile(d, d.w, d.windscreen);
  if (d.truck) return d.belt + 0.008 - 0.017 * smoothstep(z, 0.62, d.windscreen);
  return lerp(d.belt + 0.014, y, smoothstep(z, d.tail, d.windscreen));
}

function wing(parent, m, d, s, base, well) {
  const { l, w, r, axle, truck, zcar } = d;
  const sections = [];
  function add(z, bottom = base) {
    const top = shoulder(d, z),
      drop = top - bottom;
    const roll = Math.min(drop * 0.28, truck ? 0.082 : zcar ? 0.044 : 0.05);
    const inset = truck && z < d.tail ? 0.198 : (zcar || d.open) && z > d.windscreen - 0.01 ? 0.104 : 0.276;
    const lip = d.open && z > d.windscreen ? 0.028 : 0.06;
    const edge = bottom + 0.019;
    const rows = [
      [w - inset, bottom + 0.012],
      [w - 0.014, bottom + 0.001],
      [w - 0.003, bottom + 0.006],
      [w, edge],
    ];
    for (let i = 1; i <= 7; ++i) rows.push([w, lerp(edge, top - roll, i / 7)]);
    for (let i = 1; i <= 5; ++i) {
      const a = (i * half) / 5;
      rows.push([w - 0.035 * (1 - Math.cos(a)), top - roll * (1 - Math.sin(a))]);
    }
    rows.push([w - 0.06, top - 0.0009], [w - inset, top - 0.012], [w - inset, top - lip]);
    sections.push(rows.map(([x, y]) => [x * s, y, z]));
  }
  let from = -l;
  const span = (to) => {
    const count = Math.ceil((to - from) / 0.094);
    for (let i = 0; i < count; i++) add(lerp(from, to, i / count));
  };
  for (const z of [-axle, axle]) {
    span(z - well - 0.012);
    add(z - well - 0.012);
    for (let j = 0; j <= 24; j++) {
      const angle = (Math.PI * j) / 24;
      add(z - (well - 0.011) * Math.cos(angle), r + (well - 0.011) * Math.sin(angle));
    }
    from = z + well + 0.012;
  }
  const end = zcar ? l + 0.074 : l + 0.01;
  span(end);
  add(end);
  if (s > 0) sections.reverse();
  const n = sections.length - 1,
    k = sections[0].length - 1;
  patch(parent, m.body, (u, v) => sections[Math.round(u * n)][Math.round(v * k)], n, k);
  for (const col of [sections[0], sections[n]]) {
    const a = col[0][0];
    patch(
      parent,
      m.body,
      (u, v) => {
        const [x, y, z] = col[Math.round(k * v)];
        return [lerp(x, a, u), y, z];
      },
      3,
      k,
    );
  }
}

// Fold the lip back into a dark liner. Carry the flare down to the sill
// on either side of an axle, including the short vertical returns.
function flare(parent, m, d, s, z, base, well) {
  const { w, r, truck } = d;
  wheelHouse(parent, m, d, s, z, base, well);
  const shape = [
    [-0.02, -0.024],
    [0.002, -0.019],
    [0.011, -0.011],
    [0.012, -0.002],
    [0.009, 0.009],
    [0.002, 0.022],
    [-0.004, 0.032],
  ];
  patch(
    parent,
    m.body,
    (u, v) => {
      const j = Math.round(u * 30);
      const a = clamp((j - 1) / 28, 0, 1) * Math.PI;
      const [p, q] = shape[Math.round(v * (shape.length - 1))];
      const arc = well + q * (truck ? 1.14 : 1);
      const y = j === 0 || j === 30 ? base + 0.009 : r + Math.sin(a) * arc;
      return [s * (w + p * (truck ? 1.62 : 1)), y, z - arc * Math.cos(a)];
    },
    30,
    shape.length - 1,
  );
}

function sideStrip(parent, m, d, s, start, end, h) {
  const { w, truck, zcar } = d;
  const n = Math.ceil((end - start) / 0.088);
  const height = (z) => (!zcar && !truck ? shoulder(d, z) - 0.164 : h);
  const scale = truck ? 0.47 : zcar ? 1 : 0.73;
  const shape = zcar
    ? [
        [-0.004, -0.026],
        [0.009, -0.02],
        [0.012, 0.018],
        [0.007, 0.023],
        [-0.007, 0.025],
      ]
    : [
        [-0.003, -0.025],
        [0.011, -0.022],
        [0.013, -0.012],
        [0.013, 0.017],
        [0.009, 0.023],
        [-0.004, 0.026],
      ];
  const line = (row, u) => {
    const [x, y] = shape[row];
    const cut = Math.abs(y) * 0.68;
    const z = lerp(start + cut, end - cut, u);
    return [s * (w + x), height(z) + y * scale, z];
  };
  patch(
    parent,
    zcar ? m.body : truck ? m.trim : m.black,
    (u, v) => line(Math.round(v * (shape.length - 1)), u),
    n,
    shape.length - 1,
  );
  for (const u of [0, 1])
    patch(
      parent,
      zcar ? m.body : m.trim,
      (t, v) => {
        const [x, y, z] = line(Math.round(v * (shape.length - 1)), u);
        return [lerp(x, s * (w - 0.005), t), y, z];
      },
      1,
      shape.length - 1,
    );
  patch(
    parent,
    zcar ? m.black : m.chrome,
    (u, v) => {
      const z = lerp(start + 0.015, end - 0.015, u);
      return [s * (w + 0.0135), height(z) + scale * (0.009 + v * 0.011), z];
    },
    n,
    1,
  );
}

function doors(parent, m, d, s, base, well) {
  const { l, w, belt, axle, truck, zcar, tail, windscreen, r } = d;
  const rub = truck ? 0.544 : zcar ? 0.548 : 0.554;
  const notch = Math.sqrt((well + 0.022) ** 2 - (rub - r - 0.018) ** 2);
  const edges = [
    [zcar ? -l + 0.224 : -l, -axle - notch],
    [-axle + notch, axle - notch],
    [axle + notch, zcar ? l - 0.165 : l],
  ];
  if (zcar || truck) {
    for (const [from, to] of edges) sideStrip(parent, m, d, s, from, to, rub);
  } else {
    // The 240's bright belt moulding clears both arches in one run.
    sideStrip(parent, m, d, s, -l + 0.088, l - 0.074, rub);
    for (const [from, to] of [
      [-l, -axle - well - 0.014],
      [-axle + well + 0.012, axle - well - 0.012],
      [axle + well + 0.014, l - 0.086],
    ]) {
      formedBox(
        parent,
        m.trim,
        s * (w - 0.004),
        base + 0.084,
        (from + to) / 2,
        0.021,
        0.124,
        to - from,
        0.008,
        1,
      );
      formedBox(parent, m.black, s * (w + 0.008), base + 0.116, (from + to) / 2, 0.006, 0.009, to - from);
    }
  }
  const back = truck ? -0.232 : zcar ? -0.591 : -0.186;
  const front = truck ? 0.946 : zcar ? 0.426 : 0.897;
  const seam = (bottom, top, mid = bottom) => {
    const gap = base + 0.06;
    const y = belt - 0.105;
    hose(
      parent,
      m.black,
      [
        [s * w, gap, bottom],
        [s * (w + 0.001), gap + 0.078, bottom],
        [s * (w + 0.001), rub, mid],
        [s * (w + 0.001), y, top],
        [s * (w + 0.001), belt - 0.056, top],
        [s * (w - 0.004), belt - 0.021, top],
        [s * (w - 0.02), shoulder(d, top) + 0.001, top],
        [s * (w - 0.046), shoulder(d, top) + 0.003, top],
      ],
      0.0034,
      false,
      20,
      5,
    );
  };
  if (zcar) {
    seam(back, -0.733, -0.686);
    seam(front, 0.399, 0.444);
  } else {
    seam(back, back);
    seam(front, truck ? 1.006 : front);
  }
  if (truck) seam(tail, tail);
  else if (!zcar) seam(-0.878, -1.146, -0.948);
  const handles = truck ? [-0.086] : zcar ? [-0.586] : [-0.845, 0.002];
  for (const z of handles) {
    const y = belt - (zcar || truck ? 0.122 : 0.085);
    box(parent, m.black, s * (w + 0.003), y, z, 0.021, 0.064, 0.171, 0.01, 1);
    box(parent, m.trim, s * (w + 0.014), y - 0.006, z, 0.012, 0.041, 0.143, 0.006, 1);
    box(parent, truck ? m.black : m.rim, s * (w + 0.024), y + 0.009, z, 0.017, 0.022, 0.135, 0.008, 1);
    if (zcar) {
      box(parent, m.black, s * (w + 0.011), y - 0.022, z, 0.02, 0.044, 0.168, 0.009, 1);
    }
    if (z === handles.at(-1)) {
      rod(
        parent,
        m.chrome,
        [s * w, y - 0.045, z - 0.063],
        [s * (w + 0.011), y - 0.045, z - 0.063],
        0.009,
        11,
      );
      box(parent, m.black, s * (w + 0.012), y - 0.045, z - 0.063, 0.004, 0.01, 0.002);
    }
  }
  if (s === (truck ? 1 : -1)) {
    // Recessed fuel door. The straight portion between the rounded
    // corners follows the same compound curve as the quarter panel.
    const x = s * (w + 0.001);
    const z = truck ? -0.832 : zcar ? -1.49 : -1.884;
    const y = truck ? 0.854 : zcar ? 0.739 : 0.614;
    const path = Array.from({ length: 24 }, (_, i) => {
      const a = (i * Math.PI) / 12;
      const round = (n) => Math.sign(n) * Math.abs(n) ** 0.37;
      return [x, y + 0.071 * round(Math.sin(a)), z + 0.09 * round(Math.cos(a))];
    });
    hose(parent, m.trim, path, 0.0022, true, 26, 5);
  }
  const beltLine = Array.from({ length: 20 }, (_, i) => {
    const z = lerp(tail, windscreen, i / 19);
    return [s * (w - 0.003), shoulder(d, z) - 0.024, z];
  });
  hose(parent, zcar ? m.black : m.chrome, beltLine, 0.0065, false, 30, 6);
}

export function wings(parent, m, d) {
  const { w, r, axle, truck, zcar } = d;
  const base = truck ? 0.318 : zcar ? 0.22 : 0.199;
  const well = r + 0.048;
  for (const s of [-1, 1]) {
    wing(parent, m, d, s, base, well);
    for (const z of [-axle, axle]) flare(parent, m, d, s, z, base, well);
    doors(parent, m, d, s, base, well);
    box(
      parent,
      zcar ? m.body : m.trim,
      s * (w - 0.02),
      base + 0.029,
      0,
      0.044,
      0.077,
      axle * 2 - 2 * well,
      0.014,
      1,
    );
  }
  return base;
}
