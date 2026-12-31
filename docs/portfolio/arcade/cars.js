import * as T from "../../web/vendor/three.module.min.js";
import {
  group,
  box,
  disc,
  oval,
  ring,
  rod,
  hose,
  lathe,
  extrude,
  plane,
  mesh,
  batch,
  turn,
  half,
  finish,
  drawing,
} from "./parts.js";

// Fine fluting and a bright bowl behind the lens. One grayscale moulding
// serves the clear, red and amber plastics on a car.
function optics(headlight) {
  return drawing(288, 176, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    for (const [t, a] of [
      [0, "#5c626a"],
      [0.12, "#abb2b7"],
      [0.29, "#f4f5fa"],
      [0.38, "#c2c6d0"],
      [0.47, "#7e8287"],
      [0.56, "#d9d9d3"],
      [0.78, "#f3f2dd"],
      [0.94, "#b0afa6"],
      [1, "#656262"],
    ])
      sky.addColorStop(t, a);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w * 0.5, h * 0.51);
    g.scale(1.72, 0.812);
    const bowl = g.createRadialGradient(0, 0, 0, 0, 0, 100);
    for (const [t, c] of [
      [0, "#77757463"],
      [0.18, "#fffffd86"],
      [0.25, "#edede87d"],
      [0.43, "#7978722b"],
      [0.62, "#fffde95f"],
      [0.76, "#2a27253d"],
      [1, "#52576300"],
    ])
      bowl.addColorStop(t, c);
    g.fillStyle = bowl;
    g.fillRect(-120, -98, 240, 196);
    g.restore();
    for (const sign of [-1, 1]) {
      g.save();
      g.translate(144, 87);
      g.scale(sign, 1);
      g.fillStyle = "#44495565";
      g.beginPath();
      g.moveTo(119, -49);
      g.lineTo(80, -37);
      g.lineTo(58, 24);
      g.lineTo(112, 42);
      g.fill();
      g.fillStyle = "#fff9dcac";
      g.beginPath();
      g.moveTo(27, -36);
      g.lineTo(104, -42);
      g.lineTo(66, 4);
      g.lineTo(2, -4);
      g.fill();
      g.restore();
    }
    g.fillStyle = "#696e745a";
    g.fillRect(123, 79, 42, 16);
    g.fillStyle = "#fffeded2";
    g.fillRect(129, 81, 28, 9);
    for (let y = 0; y < h;) {
      const dy = headlight ? (y === 0 || y > 131 ? 27 : y === 27 ? 42 : 69) : 20;
      for (let x = 0; x < w;) {
        const dx = headlight ? (x < 52 || x > 218 ? 5 : y === 27 ? 9 : 14) : 12;
        const flute = g.createLinearGradient(x, 0, x + dx, 0);
        flute.addColorStop(0, "#12111d88");
        flute.addColorStop(0.26, "#34343c28");
        flute.addColorStop(0.78, "#ffffffe0");
        flute.addColorStop(1, "#dad9ca56");
        g.fillStyle = flute;
        g.fillRect(x, y, dx, dy);
        if (!headlight) {
          g.fillStyle = "#ffffffa8";
          g.fillRect(x + 2, y + 3, 6, 6);
          g.fillStyle = "#2827368c";
          g.fillRect(x + 3, y + 12, 5, 5);
        }
        x += dx;
      }
      g.fillStyle = "#28273585";
      g.fillRect(0, y, w, 2);
      g.fillStyle = "#f9f9ff91";
      g.fillRect(0, y + 2, w, 2);
      y += dy;
    }
    g.lineWidth = 12;
    g.strokeStyle = "#22233290";
    g.strokeRect(0, 0, w, h);
    g.lineWidth = 3;
    g.strokeStyle = "#fffaeaa8";
    g.strokeRect(7, 7, w - 14, h - 14);
  });
}

// Project a rounded housing onto its face. The stock UVs on the flat
// portion of a fillet would show only the very centre of the reflector.
function lens(parent, material, x, y, z, w, h, d, r) {
  const part = box(parent, material, x, y, z, w, h, d, r);
  const { position: p, normal: n, uv } = part.geometry.attributes;
  for (let i = 0; i < p.count; i++) {
    const rear = n.getZ(i) < 0;
    uv.setXY(i, 0.5 + (p.getX(i) * (rear ? -1 : 1)) / w, 0.5 + p.getY(i) / h);
  }
  return part;
}

function paint(spec, parked) {
  const head = optics(true),
    color = optics(false);
  const facets = { map: color, emissiveMap: color };

  return {
    body: finish(spec.color, 0.23, 0.38),
    black: finish(0x14151a, 0.39, 0.26),
    trim: finish(0x292934, 0.46, 0.19),
    glass: finish(0x162235, 0.095, 0.7),
    rubber: finish(0x161719, 0.79, 0.06),
    chrome: finish(0xd2d4d6, 0.16, 0.91),
    rim: finish(0xbcb9b5, 0.32, 0.78),
    rotor: finish(0x595a62, 0.58, 0.63),
    lamp: finish(0xe1e3e6, 0.19, 0.19, {
      map: head,
      bumpMap: head,
      bumpScale: 0.007,
      emissiveMap: head,
      emissive: 0xfff3d5,
      emissiveIntensity: parked ? 0.14 : 0.51,
    }),
    tail: finish(0xe1241d, 0.19, 0.21, {
      ...facets,
      emissive: 0xdf0420,
      emissiveIntensity: parked ? 0.07 : 0.25,
    }),
    stop: finish(0xe3251c, 0.19, 0.19, {
      ...facets,
      emissive: 0xff0b0d,
      emissiveIntensity: parked ? 0.07 : 0.31,
    }),
    indicator: finish(0xff953a, 0.19, 0.18, {
      ...facets,
      emissive: 0xe84d08,
      emissiveIntensity: parked ? 0.13 : 0.29,
    }),
    clear: finish(0xd6d6cd, 0.18, 0.33, { map: color }),
  };
}

export function badge(parent, x, y, z, w, h, title, fg, bg, back = false) {
  const map = drawing(512, 160, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.fillStyle = fg;
    c.font = "900 125px Arial, sans-serif";
    c.fillText(title, w / 2, 126, w - 40);
  });
  const panel = plane(parent, finish(0xffffff, 0.36, 0.15, { map }), x, y, z, w, h);
  if (back) panel.rotation.y = Math.PI;
  return panel;
}

function wheel(m, r, type) {
  const w = group(),
    rubber = group(w);
  const rim = type === "pickup" ? 0.205 : 0.19;
  lathe(
    rubber,
    m.rubber,
    0,
    0,
    0,
    [
      [rim - 0.01, -0.09],
      [r - 0.056, -0.114],
      [r - 0.021, -0.105],
      [r - 0.005, -0.09],
      [r, -0.063],
      [r, 0.063],
      [r - 0.005, 0.09],
      [r - 0.021, 0.105],
      [r - 0.056, 0.114],
      [rim - 0.01, 0.09],
      [rim - 0.01, -0.09],
    ],
    40,
  );
  rubber.rotation.x = half;
  for (const s of [-1, 1]) {
    ring(w, m.trim, 0, 0, 0.111 * s, rim + 0.05, 0.0035, 40, 5);
    ring(w, m.rubber, 0, 0, 0.102 * s, rim + 0.018, 0.013, 40, 6);
  }
  for (let i = -1; i <= 1; i++) ring(w, m.black, 0, 0, i * 0.042, r, 0.0028, 40, 4);
  disc(w, m.black, 0, 0, 0, rim, 0.172, 40);
  disc(w, m.rotor, 0, 0, 0.088, rim - 0.027, 0.007, 40);
  ring(w, m.chrome, 0, 0, 0.105, rim, 0.011, 40);
  if (type !== "coupe") ring(w, m.rim, 0, 0, 0.097, rim - 0.014, 0.018, 40);
  disc(w, m.rim, 0, 0, 0.121, 0.054, 0.043, 24);
  if (type === "coupe") {
    // Flat, turned face with a dozen rectangular vents and five lug pockets.
    disc(w, m.black, 0, 0, 0.096, 0.177, 0.006, 48);
    ring(w, m.rim, 0, 0, 0.114, 0.183, 0.009, 48, 6);
    disc(w, m.rim, 0, 0, 0.108, 0.148, 0.024, 48);
    ring(w, m.chrome, 0, 0, 0.122, 0.147, 0.004, 48, 6);
    for (let i = 0; i < 12; i++) {
      const slot = group(w);
      slot.rotation.z = (i * turn) / 12;
      box(slot, m.rim, 0, 0.164, 0.109, 0.012, 0.048, 0.024);
    }
    for (let i = 0; i < 5; i++) {
      const pocket = group(w);
      pocket.rotation.z = (i * turn) / 5;
      disc(pocket, m.rotor, 0, 0.079, 0.121, 0.038, 0.009, 10);
      disc(pocket, m.rubber, 0, 0.081, 0.127, 0.033, 0.004, 10);
    }
    disc(w, m.black, 0, 0, 0.142, 0.029, 0.007, 24);
  }
  const count = type === "coupe" ? 0 : type === "sedan" ? 14 : 5;
  for (let i = 0; i < count; i++) {
    const a = group(w);
    a.rotation.z = (i * turn) / count;
    const spoke = box(a, m.rim, 0, 0.106, 0.117, type === "pickup" ? 0.063 : 0.027, 0.146, 0.021);
    spoke.rotation.x = -0.095;
    if (type === "pickup") {
      box(a, m.rotor, 0, 0.133, 0.124, 0.024, 0.072, 0.008);
      box(a, m.chrome, 0.023, 0.117, 0.128, 0.008, 0.119, 0.007);
    }
  }
  if (type === "sedan") disc(w, m.rim, 0, 0, 0.124, 0.109, 0.016, 32, 0.091);
  for (let i = 0; i < 5; i++) {
    const a = (turn * i) / 5;
    disc(
      w,
      type === "coupe" ? m.chrome : m.black,
      Math.cos(a) * 0.04,
      Math.sin(a) * 0.04,
      0.142,
      0.008,
      0.008,
      6,
    );
  }
  disc(w, m.trim, 0, 0, 0.144, 0.023, 0.01, 24);
  return batch(w);
}

// Keep painted panels, rubber seals, the lamp housings and chrome on the
// same compound curve. Split long edges before forming the nose so a grille
// spanning the car follows the bumper instead of cutting through it.
function coachwork(parent, d, paint) {
  const { w, l, axle, zcar, truck, belt } = d;
  const { smoothstep } = T.MathUtils;
  function form(p) {
    const side = Math.abs(p.x) / w;
    const end = smoothstep(Math.abs(p.z), l - 0.51, l + 0.04);
    const arch = Math.exp(-(((Math.abs(p.z) - axle) / 0.48) ** 2));
    const flank = smoothstep(side, 0.63, 0.98);
    const rake = zcar ? 0.108 : truck ? 0.085 : 0.049;
    const crown = (zcar ? 0.041 : truck ? 0.032 : 0.019) * (1 - smoothstep(p.y, 0.21, belt));
    p.x *= 1 + flank * ((zcar ? 0.026 : 0.016) * arch - crown - 0.042 * end);
    if (!d.open || p.z < 0) {
      p.z -= Math.sign(p.z) * end * rake * side ** 2.32;
      if (zcar && p.z > 0) p.y -= end * (0.018 + side * 0.012);
    }
    return p;
  }
  for (const o of parent.children) {
    if (!o.isMesh) continue;
    const geo = o.geometry;
    const { position, normal, uv } = geo.attributes;
    const pos = Array.from({ length: position.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(position, i),
    );
    const norm = Array.from({ length: position.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(normal, i),
    );
    const tex = Array.from({ length: position.count }, (_, i) => new T.Vector2().fromBufferAttribute(uv, i));
    const indices = [],
      midpoints = new Map();
    function triangle(a, b, c) {
      const ab = pos[a].distanceToSquared(pos[b]),
        bc = pos[b].distanceToSquared(pos[c]),
        ca = pos[c].distanceToSquared(pos[a]);
      if (Math.max(ab, bc, ca) < 0.16) {
        indices.push(a, b, c);
        return;
      }
      if (bc > ab && bc >= ca) [a, b, c] = [b, c, a];
      else if (ca > ab && ca > bc) [a, b, c] = [c, a, b];
      const key = Math.min(a, b) * 1e6 + Math.max(a, b);
      let mid = midpoints.get(key);
      if (mid === undefined) {
        mid = pos.length;
        pos.push(pos[a].clone().lerp(pos[b], 0.5));
        tex.push(tex[a].clone().lerp(tex[b], 0.5));
        norm.push(norm[a].clone().lerp(norm[b], 0.5).normalize());
        midpoints.set(key, mid);
      }
      triangle(a, mid, c);
      triangle(mid, b, c);
    }
    const data = geo.getIndex().array;
    for (let i = 0; i < data.length; i += 3) triangle(data[i], data[i + 1], data[i + 2]);
    // Share normals on coplanar faces of an extrusion. The bevels keep
    // their separate normal groups and sharp edges stay sharp.
    if (o.material === paint) {
      const seams = new Map(),
        remap = new Map();
      for (let i = 0; i < indices.length; i++) {
        const j = indices[i],
          p = pos[j],
          n = norm[j];
        if (remap.has(j)) {
          indices[i] = remap.get(j);
          continue;
        }
        const key = [p.x, p.y, p.z, n.x, n.y, n.z].map((v) => Math.round(v * 10000)).join(",");
        if (!seams.has(key)) seams.set(key, j);
        indices[i] = seams.get(key);
        remap.set(j, indices[i]);
      }
    }
    for (const p of pos) form(p);
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        pos.flatMap((p) => p.toArray()),
        3,
      ),
    );
    geo.setAttribute(
      "normal",
      new T.Float32BufferAttribute(
        norm.flatMap((n) => n.toArray()),
        3,
      ),
    );
    geo.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        tex.flatMap((t) => t.toArray()),
        2,
      ),
    );
    geo.setIndex(indices);
    if (o.material === paint) {
      o.material.vertexColors = true;
      const colors = [];
      for (const p of pos) {
        const lower = smoothstep(p.y, 0.15, belt);
        const crease = Math.exp(-(((p.y - (belt - 0.075)) / 0.087) ** 2));
        const shade = 0.6 + lower * 0.37 + crease * 0.15;
        colors.push(shade, shade, shade);
      }
      geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
    }
    geo.computeBoundingSphere();
  }
}

function passengers(parent, m, d) {
  const { belt, top, truck, zcar } = d;
  const seats = finish(zcar ? 0x352933 : truck ? 0x3b424e : 0x403937, 0.78, 0.04);
  const back = zcar ? -0.364 : truck ? -0.079 : -0.112;
  const deck = group(parent);
  box(
    deck,
    m.rubber,
    0,
    belt - 0.025,
    (d.windscreen + d.tail) / 2,
    1.436,
    0.099,
    d.windscreen - d.tail,
    0.024,
  );
  box(deck, m.trim, 0, belt + 0.035, d.windscreen - 0.233, 1.443, 0.118, 0.436, 0.054, 2);
  for (const s of [-1, 1]) {
    const seat = group(deck, s * 0.355, belt + 0.062, back);
    seat.rotation.x = -0.18;
    box(seat, seats, 0, 0, 0, 0.505, 0.307, 0.142, 0.065);
    box(seat, m.trim, 0, 0.008, -0.053, 0.369, 0.212, 0.061, 0.025);
    for (const i of [-1, 1]) {
      box(seat, seats, i * 0.203, 0.006, 0.039, 0.081, 0.267, 0.146, 0.039);
      rod(seat, m.chrome, [i * 0.067, 0.118, 0], [i * 0.067, 0.226, 0], 0.008, 8);
    }
    if (!truck && !zcar) {
      for (const i of [-1, 1]) box(seat, seats, 0, 0.247 + i * 0.042, 0, 0.264, 0.058, 0.099, 0.022);
      for (let i = -2; i <= 2; i++) box(seat, seats, i * 0.051, 0.247, 0, 0.017, 0.067, 0.08, 0.006);
    } else box(seat, seats, 0, 0.231, 0, 0.263, 0.12, 0.124, 0.046);
    box(deck, m.rubber, 0.329 * s, top - 0.039, d.roofFront + 0.024, 0.477, 0.037, 0.179, 0.012);
  }
  if (!truck && !zcar) {
    box(deck, seats, 0, belt + 0.035, -1.04, 1.26, 0.172, 0.216, 0.065);
    for (const i of [-1, 1]) box(deck, seats, 0.372 * i, belt + 0.13, -1.04, 0.248, 0.09, 0.119, 0.043);
  }
  const steering = group(deck, 0.359, belt + 0.128, d.windscreen - 0.492);
  steering.rotation.x = 0.27;
  ring(steering, m.black, 0, 0, 0, 0.167, 0.016, 36, 7);
  box(steering, m.black, 0, 0, 0, 0.325, 0.052, 0.042, 0.007);
  box(steering, m.trim, 0, -0.014, 0, 0.129, 0.102, 0.072, 0.019);
  rod(deck, m.rubber, [0, top - 0.09, d.roofFront - 0.061], [0, top - 0.023, d.roofFront], 0.012);
  box(deck, m.trim, 0, top - 0.102, d.roofFront - 0.056, 0.213, 0.065, 0.031, 0.013);
  if (!truck) {
    box(deck, m.black, 0, belt + 0.038, d.tail + 0.12, 1.28, 0.037, 0.225, 0.017);
    box(deck, m.stop, 0, belt + 0.061, d.tail + 0.093, 0.201, 0.021, 0.048, 0.007);
  }
}

function glassTint(material) {
  const glass = material.clone();
  glass.color.setHex(0x293d52);
  glass.metalness = 0.28;
  glass.roughness = 0.124;
  glass.envMapIntensity = 1.44;
  glass.transparent = true;
  glass.opacity = 0.57;
  glass.depthWrite = false;
  glass.side = T.DoubleSide;
  return glass;
}

function occupant(root, d) {
  const pilot = group(root);
  const x = 0.355,
    z = d.zcar ? -0.142 : d.truck ? 0.162 : 0.112,
    y = d.belt + 0.087;
  const suit = finish(0x202534, 0.85, 0.02),
    white = finish(0xd8d8d1, 0.32, 0.1),
    glass = finish(0x111a30, 0.13, 0.44);
  oval(pilot, suit, x, y, z, 0.43, 0.369, 0.222, 16);
  const h = Math.min(d.top - 0.144, y + 0.169);
  oval(pilot, white, x, h, z + 0.021, 0.243, 0.265, 0.269, 20);
  oval(pilot, glass, x, h + 0.005, z + 0.092, 0.233, 0.107, 0.163, 16);
  for (const s of [-1, 1]) {
    rod(pilot, suit, [x + 0.141 * s, y + 0.024, z], [x + 0.186 * s, y - 0.033, z + 0.165], 0.059, 10);
    rod(
      pilot,
      suit,
      [x + 0.186 * s, y - 0.033, z + 0.165],
      [x + 0.152 * s, d.belt + 0.129, d.windscreen - 0.486],
      0.045,
      10,
    );
    oval(pilot, suit, x + 0.157 * s, d.belt + 0.136, d.windscreen - 0.486, 0.074, 0.082, 0.091, 10);
    rod(pilot, white, [x + 0.078 * s, y + 0.081, z + 0.057], [x + 0.113 * s, y - 0.116, z + 0.099], 0.016, 5);
  }
  batch(pilot);
  pilot.visible = false;
  return pilot;
}

// A grid for continuously crowned glass and painted surfaces.
function patch(parent, m, fn, n = 16, k = 7) {
  const g = new T.PlaneGeometry(1, 1, n, k);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(uv.getX(i), uv.getY(i)));
  g.computeVertexNormals();
  m.side = T.DoubleSide;
  mesh(parent, m, g);
}

// Positive Z points toward the grille. Wheel wells are cut into the outer
// panels, leaving room for the wheels to steer, roll and compress.
function lower(parent, m, d) {
  const { w, l, r, axle, belt, truck, zcar } = d;
  const base = truck ? 0.317 : 0.199;
  const well = r + 0.048;
  const line = [[-l, base]];
  for (const centre of [-axle, axle]) {
    line.push([centre - well, base]);
    for (let i = 0; i <= 24; i++) {
      const a = (i * Math.PI) / 24;
      line.push([centre - well * Math.cos(a), r + well * Math.sin(a)]);
    }
    line.push([centre + well, base]);
  }
  if (zcar)
    line.push(
      [l + 0.041, base],
      [l + 0.041, 0.549],
      [l - 0.174, profile(d, w, l - 0.174) - 0.027],
      [l - 0.516, profile(d, w, l - 0.516) - 0.022],
      [0.87, belt],
    );
  else
    line.push(
      [l, base],
      [l, belt - (zcar ? 0.15 : truck ? 0.047 : 0.073)],
      [l - 0.253, belt - (zcar ? 0.091 : 0.036)],
      [0.87, belt],
    );
  if (truck) line.push([-0.28, belt], [-l, belt]);
  else line.push([-1, belt + 0.016], [-l, belt - 0.02]);
  for (const s of [-1, 1]) {
    const flank = extrude(parent, m.body, line, zcar ? 0.082 : 0.25, 0.018);
    flank.rotation.y = -half;
    flank.position.x = (w - (zcar ? 0.06 : 0.144)) * s;
    box(
      parent,
      zcar ? m.body : m.trim,
      s * (w - 0.024),
      base + 0.025,
      0,
      0.049,
      0.081,
      axle * 2 - 2 * well,
      0.015,
    );
    for (const z of [-axle, axle]) {
      const points = Array.from({ length: 17 }, (_, i) => {
        const a = (i * Math.PI) / 16;
        return [s * (w + 0.002), r + (well + 0.009) * Math.sin(a), z - (well + 0.009) * Math.cos(a)];
      });
      hose(parent, truck ? m.trim : m.body, points, truck ? 0.024 : 0.012, false, 28);
      rod(parent, m.black, [s * (w - 0.295), r, z], [s * (w - 0.255), r, z], well + 0.014, 36);
      box(parent, m.rubber, s * (w - 0.086), r - 0.101, z - well - 0.033, 0.181, 0.239, 0.023, 0.007);
    }
    for (const [from, to] of [
      [-l, -axle - well],
      [-axle + well, axle - well],
      [axle + well, l],
    ]) {
      const h = truck ? 0.531 : zcar ? 0.47 : 0.554;
      box(
        parent,
        zcar ? m.body : m.black,
        s * w,
        h,
        (from + to) / 2,
        0.025,
        truck ? 0.045 : 0.056,
        to - from,
        0.008,
      );
      box(
        parent,
        zcar ? m.black : m.chrome,
        s * (w + 0.009),
        h + 0.025,
        (from + to) / 2,
        0.008,
        0.009,
        to - from,
      );
    }
    const gaps = truck ? [-0.414, -0.352, 1.07] : zcar ? [-0.63, 0.974] : [-1.106, -0.186, 0.897];
    for (const z of gaps) {
      const y = Math.abs(z) > axle - well ? r + well + 0.005 : base + 0.025;
      box(parent, m.black, s * (w - 0.0005), (belt + y) / 2, z, 0.005, belt - y, 0.007);
    }
    const handles = truck ? [-0.159] : zcar ? [-0.426] : [-0.846, 0.002];
    for (const z of handles) {
      box(parent, m.black, s * (w + 0.01), belt - 0.103, z, 0.028, 0.051, 0.165, 0.008);
      box(parent, m.rim, s * (w + 0.026), belt - 0.09, z, 0.01, 0.014, 0.136);
    }
    box(
      parent,
      m.chrome,
      s * w,
      belt - 0.026,
      (d.windscreen + d.tail) / 2,
      0.015,
      0.015,
      d.windscreen - d.tail,
    );
  }
  box(parent, m.black, 0, base + 0.097, 0, w * 2 - 0.526, 0.205, l * 2 - 0.028, 0.042);
  if (truck)
    box(
      parent,
      m.body,
      0,
      (belt + base) * 0.5,
      (l - 0.42) / 2,
      w * 2 - 0.512,
      belt - base - 0.102,
      l + 0.352,
      0.043,
    );
  else
    box(
      parent,
      m.body,
      0,
      (belt + base) * 0.5,
      d.open ? (d.windscreen - l) / 2 : -0.14,
      w * 2 - 0.512,
      belt - base - (zcar ? 0.259 : 0.13),
      d.open ? d.windscreen + l - 0.03 : 2 * l - 0.311,
      0.042,
    );
  for (const end of [-1, 1]) {
    const tail = truck && end < 0,
      h = (belt - base) * (tail ? 1 : zcar && end > 0 ? 0.563 : 0.89);
    box(
      parent,
      m.body,
      0,
      base + h / 2,
      end * (l - (tail ? 0.024 : d.open && end > 0 ? 0.041 : 0.174)),
      w * 2 - 0.074,
      h,
      tail || (d.open && end > 0) ? 0.092 : 0.383,
      0.028,
    );
  }
  // Hood, rear deck and shoulder crease.
  const bonnet = (u, v) => {
    const x = 2 * u - 1;
    return [
      x * w,
      belt + 0.029 - 0.037 * x * x - (zcar ? 0.154 : truck ? 0.047 : 0.074) * Math.pow(v, 1.44),
      d.windscreen + (l - d.windscreen + 0.01) * v,
    ];
  };
  if (!d.open && !zcar) patch(parent, m.body, bonnet, 28, 15);
  for (const s of d.open || zcar ? [] : [-1, 1]) {
    hose(
      parent,
      m.trim,
      Array.from({ length: 13 }, (_, i) => bonnet(0.5 + s * 0.401, i / 12)),
      0.004,
    );
    hose(
      parent,
      m.body,
      Array.from({ length: 13 }, (_, i) => bonnet(0.5 + s * 0.38, i / 12)),
      0.011,
    );
  }
  if (!truck) {
    box(parent, m.body, 0, belt - 0.043, (d.tail - l) / 2, w * 2 - 0.02, 0.119, l + d.tail + 0.055, 0.027);
    box(
      parent,
      m.body,
      0,
      belt - 0.062,
      (d.tail + d.windscreen) / 2,
      w * 2 - 0.064,
      0.163,
      d.windscreen - d.tail,
      0.042,
    );
  }
  box(parent, m.black, 0, base - 0.052, 0, w * 1.53, 0.063, l * 1.7, 0.025);
  for (let i = 0; i < (zcar ? 2 : 1); i++) {
    const x = -w * 0.666 + i * 0.076;
    disc(parent, m.chrome, x, base - 0.013, -l + 0.09, 0.036, 0.39);
    disc(parent, m.black, x, base - 0.013, -l - 0.107, 0.03, 0.006);
  }
}

function cabin(parent, m, d) {
  const { w, belt, top, windscreen, roofFront, roofBack, tail, truck, zcar } = d;
  const start = belt + 0.011;
  const width = (t) => w - 0.059 - (truck ? 0.081 : 0.116) * t;
  // The traces follow the crowned rear glass. A mipmapped roughness
  // texture keeps subpixel elements from flickering in the chase camera.
  const screen = glassTint(m.glass);
  const rear = glassTint(m.glass);
  rear.roughness = 0.39;
  rear.roughnessMap = drawing(256, 512, (ctx, w, h) => {
    ctx.fillStyle = "#3e3e3e";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#9e9e9e";
    for (let i = 1; i < 13; i++) ctx.fillRect(7, (h * i) / 13, w - 14, 1.2);
  });
  rear.roughnessMap.colorSpace = T.NoColorSpace;
  const roofLength = roofFront - roofBack;
  box(
    parent,
    m.body,
    0,
    top,
    (roofBack + roofFront) / 2,
    width(1) * 2 + 0.039,
    0.078,
    roofLength + 0.056,
    0.037,
    4,
  );
  if (zcar) {
    for (const s of [-1, 1]) {
      box(
        parent,
        m.black,
        s * 0.356,
        top + 0.031,
        (roofBack + roofFront) * 0.5,
        0.634,
        0.024,
        0.819,
        0.012,
        1,
      );
      box(
        parent,
        m.glass,
        s * 0.356,
        top + 0.041,
        (roofBack + roofFront) * 0.5,
        0.601,
        0.014,
        0.78,
        0.006,
        1,
      );
    }
  }
  for (const [zBottom, zTop, dir] of [
    [windscreen, roofFront, 1],
    [tail, roofBack, -1],
  ]) {
    const glass = (u, v) => {
      const x = 2 * u - 1;
      const low = truck && dir === -1 ? 1.234 : start;
      return [
        x * width(v),
        low + (top - low) * v,
        zBottom + (zTop - zBottom) * v + dir * ((1 - x * x) * 0.05 + Math.sin(v * Math.PI) * 0.018),
      ];
    };
    patch(parent, dir === 1 ? screen : rear, glass, 26, 12);
    for (const h of [0.005, 0.985])
      hose(
        parent,
        m.black,
        Array.from({ length: 12 }, (_, i) => glass(i / 11, h)),
        0.018,
      );
    for (const x of [0, 1]) {
      const post = dir < 0 && !zcar ? 0.046 : 0.033;
      rod(parent, m.body, glass(x, 0), glass(x, 1), post);
      const edge = x ? 0.979 : 0.021;
      rod(parent, m.black, glass(edge, 0), glass(edge, 1), 0.016);
      hose(parent, zcar ? m.black : m.chrome, [glass(edge, 0), glass(edge, 0.5), glass(edge, 1)], 0.006);
    }
    if (dir === -1 && zcar) {
      rod(parent, m.black, glass(0.57, 0.025), glass(0.361, 0.055), 0.011);
      hose(parent, m.black, [glass(0.15, 0.108), glass(0.319, 0.084), glass(0.566, 0.06)], 0.009);
    }
    if (dir === 1)
      for (const x of [0.064, 0.494]) {
        rod(parent, m.black, glass(x + 0.23, 0.01), glass(x + 0.306, 0.103), 0.009);
        hose(parent, m.black, [glass(x, 0.11), glass(x + 0.21, 0.094), glass(x + 0.376, 0.077)], 0.008);
      }
  }
  for (const s of [-1, 1]) {
    const side = (u, v) => [
      s * (width(v) + 0.023 * Math.sin(Math.PI * u)),
      start + (top - start) * v,
      tail + (roofBack - tail) * v + u * ((windscreen - tail) * (1 - v) + v * roofLength),
    ];
    patch(parent, screen, side);
    rod(parent, m.black, side(0, 0), side(1, 0), 0.039);
    rod(parent, m.body, side(0, 1), side(1, 1), 0.032);
    for (const j of [0.074, 0.956])
      hose(
        parent,
        m.black,
        Array.from({ length: 13 }, (_, i) => side(i / 12, j)),
        0.009,
      );
    for (const i of [0.066, 0.971])
      hose(parent, m.black, [side(i, 0.04), side(i, 0.5), side(i, 0.958)], 0.012);
    const post = zcar ? -0.558 : truck ? -0.162 : -0.175;
    const lower = [s * (width(0) + 0.024), start, post];
    const upper = [s * (width(1) + 0.027), top, post - (zcar ? 0.1 : 0)];
    rod(parent, zcar ? m.body : m.black, lower, upper, truck ? 0.063 : zcar ? 0.071 : 0.047);
    rod(parent, zcar ? m.black : m.body, side(0.031, 0), side(0.032, 1), zcar ? 0.031 : 0.054);
    if (truck) rod(parent, m.body, side(0, 0), side(0, 1), 0.076);
    rod(parent, m.chrome, side(0, 0.032), side(1, 0.032), 0.008);
    rod(parent, m.black, side(0.923, 0.055), [s * (w + 0.061), start + 0.104, windscreen - 0.243], 0.034);
    const mirror = box(
      parent,
      zcar ? m.body : m.trim,
      s * (w + 0.12),
      start + 0.111,
      windscreen - 0.239,
      0.213,
      0.117,
      0.116,
      0.043,
    );
    mirror.rotation.y = -s * 0.18;
    box(
      parent,
      m.chrome,
      s * (w + 0.122),
      start + 0.11,
      windscreen - 0.296,
      0.157,
      0.088,
      0.009,
      0.004,
    ).rotation.y = -s * 0.18;
  }
}

const liftAngle = 0.372;
function profile(d, x, z) {
  const t = (z - d.windscreen) / (d.l - d.windscreen + 0.01);
  const crease = 0.013 * Math.exp(-(((Math.abs(x) - (0.333 - 0.129 * t)) / 0.039) ** 2));
  return d.belt + 0.029 - 0.037 * (x / d.w) ** 2 - 0.154 * Math.max(t, 0) ** 1.44 + crease;
}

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

function nissan(parent, m, d, lifts) {
  const { l, w } = d;
  nose(parent, m, d);
  popUps(lifts || parent, m, d);
  box(parent, m.body, 0, 0.445, l - 0.003, w * 2 + 0.01, 0.285, 0.258, 0.047);
  box(parent, m.body, 0, 0.547, l + 0.067, w * 2 - 0.012, 0.091, 0.145, 0.034);
  box(parent, m.trim, 0, 0.353, l + 0.113, w * 2 - 0.057, 0.012, 0.031, 0.005);
  box(parent, m.body, 0, 0.265, l + 0.018, w * 2 - 0.049, 0.176, 0.192, 0.035);
  box(parent, m.black, 0, 0.264, l + 0.106, 0.922, 0.112, 0.027, 0.013);
  box(parent, m.trim, 0, 0.274, l + 0.121, 0.871, 0.013, 0.011);
  box(parent, m.body, 0, 0.446, l + 0.135, 0.334, 0.109, 0.039, 0.013);
  for (const s of [-1, 1]) {
    disc(parent, m.black, s * 0.116, 0.472, l + 0.157, 0.007, 0.005, 8);
    box(parent, m.black, s * 0.554, 0.441, l + 0.128, 0.247, 0.091, 0.022, 0.013);
    lens(parent, m.indicator, s * 0.554, 0.441, l + 0.141, 0.221, 0.067, 0.016, 0.007);
    for (const x of [-0.095, 0.095]) disc(parent, m.trim, s * 0.554 + x, 0.441, l + 0.151, 0.004, 0.003, 8);
    box(parent, m.body, s * 0.819, 0.247, 0, 0.065, 0.082, 1.69, 0.019);
    box(parent, m.black, s * (w - 0.001), 0.537, l - 0.217, 0.029, 0.05, 0.16, 0.006);
    lens(parent, m.indicator, s * (w + 0.011), 0.537, l - 0.217, 0.012, 0.038, 0.142, 0.004);
  }
  // Across the 1986 hatch, a thin red strip joins the two full-width
  // upper lenses above the recessed plate. The lower row has three cells.
  box(parent, m.black, 0, 0.837, -l + 0.04, 1.565, 0.033, 0.138, 0.013);
  box(parent, m.trim, 0, 0.865, -l + 0.014, 1.592, 0.054, 0.134, 0.018).rotation.x = 0.115;
  box(parent, m.body, 0, 0.316, -l - 0.031, w * 2 + 0.027, 0.243, 0.218, 0.051);
  box(parent, m.body, 0, 0.432, -l - 0.08, w * 2 + 0.009, 0.087, 0.153, 0.021);
  box(parent, m.trim, 0, 0.459, -l - 0.092, w * 2 - 0.056, 0.011, 0.129);
  box(parent, m.black, 0, 0.631, -l - 0.023, w * 2 - 0.06, 0.319, 0.097, 0.024);
  box(parent, m.body, 0, 0.637, -l - 0.026, 1.648, 0.267, 0.101, 0.019);
  box(parent, m.black, 0, 0.598, -l - 0.06, 0.752, 0.222, 0.044, 0.011);
  lens(parent, m.stop, 0, 0.736, -l - 0.075, 0.785, 0.077, 0.023, 0.006);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.597, 0.632, -l - 0.066, 0.465, 0.306, 0.039, 0.014);
    lens(parent, m.stop, s * 0.597, 0.71, -l - 0.087, 0.446, 0.137, 0.026, 0.011);
    lens(parent, m.stop, s * 0.458, 0.555, -l - 0.087, 0.167, 0.123, 0.026, 0.009);
    lens(parent, m.clear, s * 0.597, 0.555, -l - 0.087, 0.099, 0.123, 0.026, 0.009);
    lens(parent, m.indicator, s * 0.738, 0.555, -l - 0.087, 0.16, 0.123, 0.026, 0.009);
    lens(parent, m.stop, s * 0.812, 0.706, -l + 0.038, 0.038, 0.128, 0.142, 0.011);
    lens(parent, m.stop, s * 0.871, 0.468, -l + 0.29, 0.018, 0.041, 0.163, 0.005);
  }
  badge(parent, 0, 0.733, -l - 0.09, 0.238, 0.048, "300ZX", "#181921", "#991e20", true);
  badge(parent, 0, 0.599, -l - 0.085, 0.335, 0.166, "JB  31", "#101329", "#ecebd8", true);
  badge(parent, 0.694, 0.804, -l - 0.05, 0.157, 0.027, "NISSAN", "#eee", "#222326", true);
}

function volvo(parent, m, d) {
  const { w, l } = d;
  for (const s of [-1, 1]) {
    box(parent, m.trim, 0, 0.367, s * (l + 0.013), w * 2 + 0.08, 0.202, 0.249, 0.042);
    box(parent, m.chrome, 0, 0.464, s * (l + 0.068), w * 2 + 0.031, 0.024, 0.107, 0.011);
  }
  box(parent, m.trim, 0, 0.234, l + 0.028, 1.607, 0.089, 0.166, 0.023);
  box(parent, m.rubber, 0, 0.237, l + 0.112, 0.726, 0.057, 0.013, 0.005);
  for (let i = -6; i <= 6; i++) box(parent, m.trim, i * 0.052, 0.237, l + 0.118, 0.017, 0.058, 0.009);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.81, 0.675, l + 0.08, 0.104, 0.017, 0.012);
    rod(parent, m.rubber, [s * 0.364, 0.517, l + 0.097], [s * 0.664, 0.536, l + 0.1], 0.009, 7);
    box(parent, m.black, s * 0.595, 0.238, l + 0.101, 0.199, 0.076, 0.022, 0.012);
    lens(parent, m.clear, s * 0.595, 0.238, l + 0.116, 0.168, 0.056, 0.012, 0.006);
  }
  box(parent, m.chrome, 0, 0.666, l + 0.028, 0.621, 0.367, 0.087, 0.029);
  box(parent, m.black, 0, 0.664, l + 0.078, 0.573, 0.321, 0.018, 0.007);
  for (let i = 0; i < 13; i++) box(parent, m.rim, (i - 6) * 0.042, 0.662, l + 0.087, 0.009, 0.308, 0.008);
  rod(parent, m.chrome, [-0.267, 0.51, l + 0.101], [0.267, 0.825, l + 0.101], 0.013);
  ring(parent, m.chrome, 0, 0.675, l + 0.119, 0.059, 0.009, 24);
  badge(parent, 0, 0.675, l + 0.133, 0.134, 0.036, "VOLVO", "#fff", "#1f3258");
  for (const s of [-1, 1]) {
    box(parent, m.chrome, s * 0.541, 0.663, l + 0.025, 0.444, 0.345, 0.098, 0.026);
    box(parent, m.rubber, s * 0.54, 0.67, l + 0.065, 0.409, 0.291, 0.041, 0.013);
    lens(parent, m.lamp, s * 0.54, 0.67, l + 0.084, 0.398, 0.28, 0.033, 0.014);
    box(parent, m.black, s * 0.812, 0.666, l, 0.111, 0.332, 0.154, 0.018);
    lens(parent, m.clear, s * 0.812, 0.744, l + 0.009, 0.099, 0.144, 0.158, 0.012);
    lens(parent, m.indicator, s * 0.812, 0.59, l + 0.009, 0.099, 0.145, 0.158, 0.012);
    for (const y of [0.591, 0.744]) {
      const side = lens(parent, m.indicator, s * 0.87, y, l, 0.139, 0.133, 0.012, 0.005);
      side.rotation.y = s * half;
    }
    for (const y of [0.538, 0.797]) disc(parent, m.chrome, s * 0.815, y, l + 0.091, 0.006, 0.011, 8);
    // US sedan, viewed from behind. Top row from the plate outwards:
    // fog, reversing lamp, turn signal. The outer bottom unit brightens
    // under braking, along with the high central lamp in the rear glass.
    box(parent, m.black, s * 0.623, 0.67, -l - 0.015, 0.449, 0.259, 0.097, 0.018);
    for (let i = 0; i < 3; i++) {
      const x = s * (0.483 + i * 0.142);
      lens(parent, [m.tail, m.clear, m.indicator][i], x, 0.729, -l - 0.071, 0.137, 0.107, 0.029, 0.007);
      lens(parent, i === 2 ? m.stop : m.tail, x, 0.611, -l - 0.071, 0.137, 0.107, 0.029, 0.007);
    }
    box(parent, m.indicator, s * 0.845, 0.728, -l + 0.013, 0.02, 0.106, 0.151, 0.007);
    box(parent, m.stop, s * 0.845, 0.611, -l + 0.013, 0.02, 0.106, 0.151, 0.007);
    box(parent, m.trim, s * 0.848, 0.669, -l + 0.009, 0.016, 0.009, 0.16);
    box(parent, m.black, s * 0.733, 0.238, l - 0.022, 0.121, 0.085, 0.061);
  }
  badge(parent, 0, 0.348, l + 0.143, 0.337, 0.135, "JB  240", "#192436", "#efeeda");
  box(parent, m.black, 0, 0.615, -l - 0.032, 0.542, 0.207, 0.062, 0.016);
  badge(parent, 0, 0.613, -l - 0.071, 0.345, 0.139, "JB  240", "#192436", "#efeeda", true);
  badge(parent, 0.532, 0.858, -l - 0.032, 0.238, 0.041, "VOLVO", "#f4f6fa", "#2c2b32", true);
  badge(parent, -0.565, 0.858, -l - 0.032, 0.144, 0.041, "240", "#f4f6fa", "#2c2b32", true);
  box(parent, m.black, 0, 0.757, -l - 0.023, 0.271, 0.04, 0.038, 0.01);
}

function ranger(parent, m, d) {
  const { l, w, belt } = d;
  box(parent, m.chrome, 0, 0.445, l + 0.046, w * 2 + 0.067, 0.203, 0.209, 0.044);
  box(parent, m.trim, 0, 0.321, l + 0.077, w * 2 + 0.032, 0.13, 0.125, 0.033);
  box(parent, m.black, 0, 0.743, l + 0.047, 0.888, 0.349, 0.063, 0.021);
  for (let i = -5; i <= 5; i++) box(parent, m.rim, i * 0.075, 0.732, l + 0.089, 0.016, 0.324, 0.022);
  for (let i = -2; i <= 2; i++) box(parent, m.chrome, 0, 0.737 + i * 0.068, l + 0.1, 0.896, 0.028, 0.022);
  const logo = (z) => {
    disc(parent, m.chrome, 0, 0.749, z, 0.063, 0.018).scale.x = 2.04;
    disc(parent, m.glass, 0, 0.749, z + Math.sign(z) * 0.012, 0.055, 0.017).scale.x = 2.04;
    badge(parent, 0, 0.749, z + Math.sign(z) * 0.023, 0.172, 0.058, "Ford", "#fff", "#203557", z < 0);
  };
  logo(l + 0.115);
  for (const s of [-1, 1]) {
    lens(parent, m.lamp, s * 0.608, 0.773, l + 0.048, 0.316, 0.197, 0.073, 0.022);
    lens(parent, m.indicator, s * 0.607, 0.623, l + 0.047, 0.306, 0.082, 0.068, 0.013);
    lens(parent, m.indicator, s * 0.815, 0.758, l - 0.023, 0.109, 0.241, 0.176, 0.019);
    box(parent, m.trim, s * 0.79, 0.767, -l - 0.023, 0.174, 0.395, 0.092, 0.02);
    lens(parent, m.stop, s * 0.79, 0.829, -l - 0.064, 0.154, 0.227, 0.048, 0.016);
    lens(parent, m.clear, s * 0.79, 0.666, -l - 0.066, 0.152, 0.077, 0.047, 0.015);
    lens(parent, m.stop, s * 0.79, 0.593, -l - 0.064, 0.148, 0.046, 0.048, 0.015);
    box(parent, m.trim, s * (w - 0.02), belt + 0.024, (-l - 0.399) / 2, 0.084, 0.046, l - 0.38, 0.014);
    box(parent, m.black, s * 0.697, 0.764, -l - 0.035, 0.011, 0.421, 0.013);
  }
  box(parent, m.black, 0, 0.338, l + 0.165, 0.665, 0.113, 0.022, 0.009);
  box(parent, m.trim, 0, 0.321, l + 0.192, 0.48, 0.043, 0.021, 0.006);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.619, 0.326, l + 0.15, 0.256, 0.096, 0.044, 0.019);
    lens(parent, m.clear, s * 0.619, 0.326, l + 0.176, 0.204, 0.064, 0.016, 0.014);
    const edge = s * 0.912;
    rod(parent, m.chrome, [edge, 0.249, -0.641], [edge, 0.249, 0.876], 0.044, 14);
    box(parent, m.rubber, edge, 0.287, 0.083, 0.118, 0.029, 0.897, 0.009);
    for (const z of [-0.63, 0.867]) rod(parent, m.chrome, [s * 0.77, 0.301, z], [edge, 0.249, z], 0.043);
    for (const x of [0.032, 0.201]) box(parent, m.black, x * s, 1.424, -0.382, 0.018, 0.396, 0.021, 0.004);
  }
  // Recessed, ribbed pickup bed.
  const bed = l - 0.395,
    cz = -0.414 - bed / 2;
  box(parent, m.rubber, 0, 0.626, cz, 1.47, 0.046, bed - 0.06, 0.009);
  for (const side of [-1, 1]) box(parent, m.trim, 0.616 * side, 0.699, -d.axle, 0.19, 0.25, 0.783, 0.085);
  for (let i = -9; i <= 9; i++) box(parent, m.trim, 0.07 * i, 0.653, cz, 0.024, 0.017, bed - 0.118);
  box(parent, m.body, 0, 0.949, -0.367, w * 2 - 0.18, 0.576, 0.099, 0.021);
  box(parent, m.trim, 0, 0.999, -l + 0.02, w * 2 - 0.077, 0.053, 0.095, 0.019);
  box(parent, m.black, 0, 0.89, -l - 0.053, 0.212, 0.068, 0.054, 0.017);
  logo(-l - 0.063);
  box(parent, m.chrome, 0, 0.426, -l - 0.043, w * 2 + 0.064, 0.173, 0.205, 0.043);
  box(parent, m.trim, 0, 0.526, -l - 0.069, w * 2 + 0.056, 0.052, 0.181, 0.019);
  badge(parent, 0, 0.434, -l - 0.149, 0.35, 0.131, "JB  XLT", "#13213c", "#f3f0d7", true);
  badge(parent, 0.441, 0.637, -l - 0.063, 0.26, 0.049, "RANGER", "#eee", "#27282d", true);
  badge(parent, -0.514, 0.636, -l - 0.063, 0.119, 0.049, "XLT", "#eee", "#27282d", true);
  lens(parent, m.stop, 0, 1.61, -0.38, 0.317, 0.048, 0.041, 0.012);
}

export function car(spec, { open = false, parked = open } = {}) {
  const truck = spec.kind === "pickup",
    zcar = spec.kind === "coupe";
  const d = {
    open: open && !truck && !zcar,
    truck,
    zcar,
    w: truck ? 0.89 : zcar ? 0.866 : 0.86,
    l: truck ? 2.383 : zcar ? 2.163 : 2.319,
    r: truck ? 0.35 : 0.311,
    axle: truck ? 1.47 : zcar ? 1.205 : 1.338,
    top: truck ? 1.625 : zcar ? 1.261 : 1.423,
    belt: truck ? 0.98 : zcar ? 0.826 : 0.91,
    windscreen: truck ? 1.068 : zcar ? 1.056 : 0.932,
    roofFront: truck ? 0.569 : zcar ? 0.272 : 0.428,
    roofBack: truck ? -0.314 : zcar ? -0.732 : -1.086,
    tail: truck ? -0.414 : zcar ? -1.968 : -1.592,
  };
  const m = paint(spec, parked),
    root = group(),
    body = group(root),
    wheels = [];
  const lifts = parked && zcar ? group() : null;
  lower(body, m, d);
  passengers(body, m, d);
  cabin(body, m, d);
  if (truck) ranger(body, m, d);
  else if (zcar) nissan(body, m, d, lifts);
  else volvo(body, m, d);
  batch(body);
  coachwork(body, d, m.body);
  let headlights = null;
  if (lifts) {
    // Form both lids in body coordinates first. Move the origin to the
    // rear hinge only after the lens and paint match the surrounding skin.
    batch(lifts);
    coachwork(lifts, d, m.body);
    lifts.position.set(0, profile(d, 0.538, d.l - 0.516), d.l - 0.516);
    for (const o of lifts.children) o.position.sub(lifts.position);
    root.add(lifts);
    headlights = (lift, light) => {
      lifts.rotation.x = -liftAngle * lift;
      m.lamp.emissiveIntensity = 0.072 + light * 1.78;
      m.indicator.emissiveIntensity = 0.13 + light * 1.26;
      m.stop.emissiveIntensity = 0.07 + light * 1.21;
    };
    headlights(0, 0);
  }
  const original = wheel(m, d.r, spec.kind);
  for (const s of [-1, 1])
    for (const end of [-1, 1]) {
      const hub = group(root, s * (d.w - 0.092), d.r, end * d.axle);
      const rotor = group(hub),
        wheel = original.clone();
      wheel.rotation.y = s * half;
      rotor.add(wheel);
      wheels.push({ hub, rotor, radius: d.r, front: end > 0 });
    }
  // Tail lamp centres for the light spread in the chase camera.
  const lamps = {
    x: truck ? 0.79 : zcar ? 0.597 : 0.767,
    y: truck ? 0.813 : zcar ? 0.71 : 0.611,
    z: -d.l - 0.136,
    width: zcar ? 0.88 : truck ? 0.56 : 0.476,
  };
  const pilot = parked ? null : occupant(body, d);
  return { root, body, wheels, stop: m.stop, lamps, pilot, headlights, dimensions: d };
}
