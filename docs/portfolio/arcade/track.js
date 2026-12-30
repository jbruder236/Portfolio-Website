import * as T from "../../web/vendor/three.module.min.js";
import { seed, drawing, turn, group, mesh, box, rod, hose, plane, batch, half } from "./parts.js";
import { HALF_ROAD, RAIL } from "./circuit.js";
import { landscape, noise } from "./scenery.js";

const mat = (color) => new T.MeshLambertMaterial({ color });
const color = (c) => new T.Color(c);
const { smoothstep } = T.MathUtils;

// Coordinates along each centreline, including the entries to heavy braking
// zones. Markers face approaching traffic even on the downhill section.
const circuits = {
  ridge: {
    accent: 0x1262aa,
    stripe: 0x2f8fde,
    sand: 0xc7aa79,
    shoulder: 0x5b8c72,
    fog: 0xefe3c8,
    sun: 0xffeed5,
    sky: 0xe4f2ff,
    title: "MONTEREY RIDGE",
    sign: "MONTEREY",
    tagline: "C A L I F O R N I A",
    gates: [
      [1260, "GOLDEN VALLEY"],
      [2346, "CORKSCREW"],
    ],
    corners: [447, 736, 948, 1414, 1910, 2400, 2662, 2945, 3206],
  },
  hills: {
    accent: 0xb21145,
    stripe: 0xec2650,
    sand: 0x73934b,
    shoulder: 0x467859,
    fog: 0xf3c1ac,
    sun: 0xffcd89,
    sky: 0xffe5ef,
    title: "ORCHARD HILLS",
    sign: "ORCHARD",
    tagline: "L A K E S I D E   P A R K",
    gates: [
      [1212, "RIDGELINE"],
      [3220, "LAKE RUN"],
    ],
    corners: [530, 814, 975, 1280, 1470, 2010, 2600, 2880, 3667, 3790],
  },
  cape: {
    accent: 0xc83020,
    stripe: 0xd93620,
    sand: 0xa49c62,
    shoulder: 0x867a6c,
    fog: 0xdec2bf,
    sun: 0xffdca3,
    sky: 0xfff4fd,
    title: "CAPE MERIDIAN",
    sign: "MERIDIAN",
    tagline: "C O A S T   C I R C U I T",
    gates: [
      [948, "GARAGE SEVEN"],
      [1762, "CAPE MERIDIAN"],
    ],
    corners: [295, 529, 748, 915, 1140, 1342, 1504, 1727, 1945, 2126, 2278, 2439],
  },
};

function asphalt() {
  const rnd = seed(816701);
  const coarse = noise(16, rnd),
    tar = noise(64, rnd);
  const map = drawing(1024, 1024, (c, w, h) => {
    const img = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = x / w,
          v = y / h;
        const i = 4 * (y * w + x);
        const stripe = tar(u * 192, v * 4);
        const rubber = 1 - smoothstep(Math.abs(Math.abs(u - 0.5) - 0.067), 0.008, 0.09);
        const grain = (rnd() - 0.5) * 46 + (rnd() - 0.5) * 21;
        const value =
          88 +
          grain +
          22 * (coarse(u * 8, v * 16) - 0.5) +
          14 * (tar(u * 64, v * 64) - 0.5) +
          10 * (stripe - 0.5) -
          rubber * (13 + stripe * 7);
        img.data.set([value * 0.965, value, value * 1.07, 255], i);
      }
    c.putImageData(img, 0, 0);
    for (let i = 0; i < 42; i++) {
      c.strokeStyle = "#17162148";
      c.lineWidth = 0.3 + rnd() * 1.4;
      c.beginPath();
      let x = rnd() * w,
        y = rnd() * h;
      c.moveTo(x, y);
      for (let j = 0; j < 18; j++) {
        x += rnd() * 19 - 8;
        y += rnd() * 9;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 4100; i++) {
      c.fillStyle = i % 3 ? "#eee3ca55" : "#1a132366";
      c.fillRect(rnd() * w, rnd() * h, 1.12, 2.1);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

function terrainTexture(tone) {
  const rnd = seed(1944);
  const map = drawing(256, 256, (c, w, h) => {
    c.fillStyle = "#" + tone.toString(16);
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 30000; i++) {
      c.fillStyle = i % 3 ? "#34261349" : "#fff2ad75";
      c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 5);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

// Sweep one or more arbitrary sections along the centreline. Duplicating
// stations at material breaks keeps the rumble strips crisp at speed.
function sweep({ length, road }, parent, material, profiles, options = {}) {
  const { start = 0, end = length, spacing = 2, pattern, repeat = 16 } = options;
  const vertices = [],
    indices = [],
    uv = [],
    colors = [];
  const n = Math.ceil((end - start) / spacing);
  const rows = Array.from({ length: n + 1 }, (_, i) => road(start + (i * (end - start)) / n));
  function stamp(i, section) {
    const p = rows[i],
      s = start + (i * (end - start)) / n;
    const root = vertices.length / 3;
    section.forEach(([d, y, tone = 0xffffff], j) => {
      const c = color(pattern ? pattern(Math.min(n - 1, i), s, tone) : tone);
      vertices.push(p.x - d * p.dz, p.y + y + p.bank * d, p.z + d * p.dx);
      colors.push(c.r, c.g, c.b);
      uv.push(j / (section.length - 1), s / repeat);
    });
    return root;
  }
  for (const section of profiles) {
    let a = stamp(0, section);
    for (let i = 0; i < n; i++) {
      const b = stamp(i + 1, section);
      for (let j = 1; j < section.length; j++) {
        indices.push(a + j - 1, a + j, b + j - 1, b + j - 1, a + j, b + j);
      }
      if (pattern) {
        // Copy the leading paint across the whole slab.
        for (let j = 0; j < section.length * 3; j++) colors[b * 3 + j] = colors[a * 3 + j];
        a = stamp(i + 1, section);
      } else a = b;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Interleave profiles by distance and repeat the first indices at the
  // seam, so a moving draw range culls the whole out-of-sight road at once.
  if (start === 0 && end === length) {
    const stride = indices.length / n;
    let cursor = 0,
      shift = 0;
    for (const section of profiles) {
      const width = (section.length - 1) * 6;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < width; j++) g.index.array[i * stride + shift + j] = indices[cursor++];
      shift += width;
    }
    const ordered = g.index.array;
    const storage = new ordered.constructor(ordered.length + stride * Math.ceil((810 * n) / length));
    storage.set(ordered);
    storage.set(ordered.subarray(0, storage.length - ordered.length), ordered.length);
    g.setIndex(new T.BufferAttribute(storage, 1));
    g.userData.follow = (s, range) =>
      g.setDrawRange(
        Math.floor((((s - 37 + length) % length) / length) * n) * stride,
        Math.ceil((range / length) * n) * stride,
      );
  }
  material.vertexColors = true;
  material.side = T.DoubleSide;
  const o = mesh(parent, material, g);
  o.receiveShadow = true;
  return o;
}

function repeated(parent, geometry, material, poses, shadow = false, surface = false) {
  const instances = new T.InstancedMesh(geometry, material, poses.length);
  const temp = new T.Object3D();
  poses.forEach(({ p, scale, yaw, dy = 0, roll = 0, tint }, i) => {
    temp.position.set(p.x, p.y + dy, p.z);
    temp.rotation.set(
      surface ? -Math.atan(p.slope) : 0,
      yaw ?? p.yaw,
      surface ? -Math.atan(p.bank) : roll,
      "YXZ",
    );
    temp.scale.set(...scale);
    temp.updateMatrix();
    instances.setMatrixAt(i, temp.matrix);
    if (tint != null) instances.setColorAt(i, color(tint));
  });
  instances.castShadow = shadow;
  instances.receiveShadow = true;
  parent.add(instances);
}

function trackSurface(scene, software, circuit, style) {
  const { length, road } = circuit;
  const ribbon = (...args) => sweep(circuit, ...args);
  const w = HALF_ROAD;
  const roadMap = asphalt(),
    grass = terrainTexture(style.sand);
  if (software) {
    roadMap.anisotropy = 2;
    grass.anisotropy = 1;
  }
  ribbon(
    scene,
    new T.MeshPhongMaterial({ map: roadMap, specular: 0x332c2a, shininess: 19 }),
    [
      [
        [-w, 0],
        [w, 0],
      ],
    ],
    { spacing: 1.54, repeat: length / Math.round(length / 17.58) },
  );
  const shoulders = [],
    concrete = [],
    paint = [],
    kerb = [],
    rails = [],
    posts = [],
    flashes = [],
    walls = [];
  for (const sign of [-1, 1]) {
    const at = (profile) => profile.map(([x, y, c]) => [x * sign, y, c]);
    shoulders.push(
      at([
        [w + 0.684, -0.023],
        [11, -0.13],
        [15, -0.36],
        [23, -1.47],
        [26, -3.91],
      ]),
    );
    concrete.push(
      at([
        [w, -0.045],
        [w + 0.69, -0.045],
        [w + 1.3, -0.061],
      ]),
    );
    paint.push(
      at([
        [w - 0.358, 0.016],
        [w - 0.176, 0.016],
      ]),
    );
    kerb.push(
      at([
        [w, 0],
        [w + 0.14, 0.047],
        [w + 0.62, 0.051],
        [w + 0.71, -0.025],
      ]),
    );
    for (const h of [0.224, 0.57]) {
      rails.push(
        at([
          [RAIL, h, 0x5d626c],
          [RAIL - 0.037, h + 0.085, 0xbebec6],
          [RAIL + 0.028, h + 0.158, 0x717580],
          [RAIL - 0.037, h + 0.27, 0xe3e0da],
          [RAIL, h + 0.339, 0x959caa],
        ]),
      );
    }
    walls.push(
      at([
        [RAIL + 0.1, -0.13],
        [RAIL + 0.1, 0.46],
        [RAIL + 0.1, 0.93],
        [RAIL + 0.42, 0.98],
      ]),
    );
    for (let s = 0; s < length; s += 5.6) {
      const p = road(s, sign * (RAIL + 0.115));
      posts.push({ p, dy: 0.38, scale: [0.183, 1.15, 0.124] });
      if (s % 16.8 < 5)
        flashes.push({
          p: road(s, sign * (RAIL - 0.067)),
          dy: 0.837,
          scale: [0.065, 0.103, 0.225],
          tint: sign > 0 ? 0xff8e2b : 0xffebe1,
        });
    }
  }
  ribbon(scene, new T.MeshLambertMaterial({ map: grass }), shoulders, { repeat: 7 });
  ribbon(scene, mat(style.shoulder), concrete);
  ribbon(scene, mat(0xf2eee5), paint);
  ribbon(scene, mat(0xffffff), kerb, { spacing: 2.84, pattern: (i) => (i % 2 ? 0xf5ebe3 : style.stripe) });
  ribbon(scene, mat(0xffffff), rails, { spacing: 3.12 });
  if (circuit.id === "cape")
    ribbon(scene, mat(0xffffff), walls, {
      start: 1724,
      end: 2108,
      spacing: 4,
      pattern: (i) => (i % 4 < 2 ? 0xd5d6d7 : 0x373848),
    });
  const postMat = mat(0x676671);
  postMat.side = T.DoubleSide;
  repeated(
    scene,
    software ? new T.PlaneGeometry(1, 1) : new T.BoxGeometry(),
    postMat,
    software ? posts.filter((_, i) => i % 2 === 1) : posts,
    true,
  );
  repeated(scene, new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xffffff }), flashes);
  // Staggered start grid and a painted chequered finish stripe.
  const stripes = [];
  for (let i = 0; i < 4; i++) {
    const size = 2.65 / 5,
      offset = [0, -3.5, 0, 3.5][i];
    const s = [0, 7, 13, 19][i];
    stripes.push({ p: road(s + 2.65, offset), dy: 0.031, scale: [size * 5, 0.008, 0.14] });
    for (const sign of [-1, 1])
      stripes.push({ p: road(s + 2.132, offset + sign * 1.28), dy: 0.031, scale: [0.139, 0.008, 1.16] });
  }
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 3; j++)
      stripes.push({
        p: road(-0.4 + j * 0.401, (i - 15.5) * 0.402),
        dy: 0.025,
        scale: [0.403, 0.017, 0.402],
        tint: (i + j) % 2 ? 0xfff4e3 : 0x171925,
      });
  repeated(scene, new T.BoxGeometry(), mat(0xffffff), stripes, false, true);
}

function print(text, small, fg = "#f7f6ef", bg = "#1e2231") {
  return drawing(1024, 192, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ff5823";
    for (let i = 0; i < 3; i++) {
      const x = 24 + i * 34;
      c.beginPath();
      c.moveTo(x, 162);
      c.lineTo(x + 57, 26);
      c.lineTo(x + 82, 26);
      c.lineTo(x + 25, 162);
      c.fill();
    }
    c.textAlign = "left";
    c.fillStyle = fg;
    c.font = "italic 900 110px Arial";
    c.fillText(text, 202, small ? 117 : 137, 781);
    if (small) {
      c.font = "700 34px Arial";
      c.fillText(small, 207, 164, 770);
    }
  });
}
const printed = (map) => new T.MeshBasicMaterial({ map });
function gantry(parent, s, materials, title, subtitle, road) {
  const p = road(s);
  const gate = group(parent, p.x, p.y, p.z);
  gate.rotation.y = p.yaw + Math.PI;
  const { dark, silver, red, roof } = materials;
  for (const dir of [-1, 1]) {
    box(gate, dark, dir * 11.45, 3.86, 0, 0.7, 8.11, 0.87);
    box(gate, red, dir * 11.45, 2.53, 0, 0.747, 4.23, 0.91);
    for (const dz of [-1, 1])
      rod(gate, silver, [dir * 11.45, 4.54, 0.26 * dz], [dir * 8.32, 6.27, 0.26 * dz], 0.135, 8);
  }
  box(gate, dark, 0, 7.43, 0, 23.94, 2.83, 1.09);
  box(gate, red, 0, 6.044, 0, 24.05, 0.194, 1.11);
  box(gate, silver, 0, 8.897, 0, 24.2, 0.17, 1.23);
  plane(gate, printed(print(title, subtitle)), 0, 7.473, 0.553, 14.69, 2.444);
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      box(gate, i === 2 ? roof : red, dir * (8.57 + i * 0.746), 7.45, 0.564, 0.6, 2.266, 0.029).rotation.z =
        -0.364;
  }
  if (s < 100) {
    box(gate, dark, 0, 5.37, 0.005, 4.64, 1.1, 0.72);
    for (let i = -2; i <= 2; i++) {
      box(gate, silver, i * 0.847, 5.4, 0.355, 0.687, 0.79, 0.04);
      box(gate, dark, i * 0.847, 5.4, 0.382, 0.63, 0.72, 0.031);
    }
  }
}
function paddock(base, m, rnd, circuit) {
  const p = circuit.road(circuit.id === "ridge" ? 36 : 87);
  const pivot = group(base, p.x, p.y, p.z);
  pivot.rotation.set(Math.atan(p.slope), p.yaw + Math.PI, 0, "YXZ");
  const parent = group(pivot, 0, -9, -63);
  const { dark, roof, silver, red, glass } = m;
  // Pit lane and glazed race control on the start straight.
  const row = group(parent, 22.4, 9, 63);
  box(row, dark, 0, 2, 0, 17, 5.4, 163);
  box(row, silver, 0, 5.1, 0, 18, 0.59, 166);
  box(row, glass, 0, 7.27, 0, 16.42, 3.84, 163);
  box(row, roof, 0, 9.4, 0, 19, 0.77, 165);
  box(row, red, -9.43, 9.42, 0, 0.35, 0.64, 165);
  box(row, dark, -8.53, 8.57, 0, 0.86, 0.39, 165);
  for (let i = -8; i <= 8; i++) {
    const z = i * 9.5;
    box(row, silver, -8.67, 2.25, z, 0.85, 5, 0.46);
    box(row, red, -8.75, 0.96, z, 0.97, 2, 0.52);
    box(row, roof, -8.54, 2.21, z + 3.97, 0.18, 4.42, 6.73);
    box(row, dark, -8.631, 2.19, z + 3.97, 0.147, 3.86, 6.34);
    for (let j = 0; j < 3; j++) box(row, silver, -8.245, 7.2, z + j * 3, 0.25, 3.67, 0.101);
    box(row, red, -8.74, 4.52, z + 4, 0.26, 0.39, 7.38);
    if (i % 2 === 0) {
      box(row, roof, -9.49, 4.68, z + 4, 3.37, 0.28, 8.97).rotation.z = 0.145;
    }
  }
  for (let i = 0; i < 3; i++) {
    box(row, glass, 0, 11 + 3 * i, -63, 15.46, 3, 18);
    box(row, silver, 0, 12.5 + 3 * i, -63, 16.5, 0.38, 19);
  }
  box(row, red, -8.46, 17.96, -63, 0.31, 1.47, 19.8);
  for (let i = 0; i < 3; i++)
    rod(row, silver, [5, 19, -60 + 4 * i], [5, 26 - i * 0.54, -60 + 4 * i], 0.079, 8);
  // Grandstand opposite the garages. Individual irregular crowd silhouettes.
  const stand = group(parent, -24, 9, 57);
  for (let i = 0; i < 11; i++) {
    box(stand, dark, 6.2 - i * 0.926, 0.28 + i * 0.276, 0, 1.043, 2.08 + i * 0.552, 132);
    box(stand, i % 4 ? red : roof, 6.2 - i * 0.926, 1.46 + i * 0.552, 0, 0.715, 0.44, 132);
  }
  for (let i = -5; i <= 5; i++) {
    const z = i * 13;
    rod(stand, silver, [-6, -2, z], [-6, 12.9, z], 0.176, 7);
    rod(stand, dark, [-6, 7.3, z], [5, 10.8, z], 0.167, 7);
    rod(stand, silver, [-6, 12.89, z], [7.35, 10.38, z], 0.076, 7);
  }
  box(stand, roof, 0.56, 11, 0, 15.38, 0.44, 136).rotation.z = -0.091;
  box(stand, red, 8.13, 10.25, 0, 0.185, 0.7, 136);
  box(stand, roof, 7.14, 0.48, 0, 0.87, 2.61, 132);
  box(stand, red, 7.59, 1.47, 0, 0.061, 0.42, 132);
  // Layer spectator silhouettes on the stepped terraces. A cutout strip
  // replaces thousands of individual instances that are only a few pixels tall.
  const crowd = printed(
    drawing(
      2048,
      64,
      (c) => {
        for (let i = 0; i < 49; i++) {
          if (rnd() < 0.12) continue;
          const x = 14 + i * 42 + rnd() * 12,
            t = 5 + rnd() * 16;
          c.fillStyle = ["#a0929b", "#b4271f", "#22243b", "#deded8", "#595265", "#ba5828"][i % 6];
          c.beginPath();
          c.roundRect(x - 13, t + 14, 26, 61, 8);
          c.fill();
          c.fillStyle = ["#ad7256", "#e3b59c", "#7e5447"][i % 3];
          c.beginPath();
          c.arc(x, t + 9, 8, 0, turn);
          c.fill();
          c.fillStyle = i % 3 ? "#282226" : "#8a2126";
          c.beginPath();
          c.arc(x, t + 7, 9, Math.PI, turn);
          c.fill();
        }
      },
      4,
    ),
  );
  crowd.map.repeat.y = 1;
  crowd.alphaTest = 0.5;
  for (let i = 0; i < 11; i++) {
    plane(stand, crowd, 6.18 - i * 0.926, 2.03 + i * 0.552, 0, 130, 1.13).rotation.y = half;
  }
}

function bridge(parent, m, road) {
  const { red, dark, silver } = m;
  const abutment = (s, x, h) => {
    const p = road(s, x);
    return [p.x, p.y + h, p.z];
  };
  // Twin spans at the southern shore. Each hanger follows the deck's curve.
  for (const start of [1802, 1925]) {
    for (const dir of [-1, 1]) {
      const arc = [];
      for (let i = 0; i <= 20; i++) {
        const s = start + 6.15 * i;
        const upper = abutment(s, dir * 11.42, 1 + Math.sin((i * Math.PI) / 20) * 17.5);
        arc.push(upper);
        rod(parent, red, abutment(s, dir * 11.42, -1.3), upper, 0.112, 7);
        if (i > 2 && i < 18 && i % 3 === 0 && dir === 1) {
          rod(parent, red, upper, abutment(s, -11.42, 1 + Math.sin((i * Math.PI) / 20) * 17.5), 0.264, 8);
          rod(
            parent,
            red,
            upper,
            abutment(s + 12, -11.42, 1 + Math.sin(((i + 2) * Math.PI) / 20) * 17.5),
            0.151,
            8,
          );
        }
        if (i % 10 === 0)
          rod(parent, dark, abutment(s, dir * 11.42, -29), abutment(s, dir * 11.42, -0.2), 1.23, 10);
      }
      hose(parent, red, arc, 0.539, false, 40, 8);
      hose(
        parent,
        silver,
        arc.map(([x, y, z]) => [x, y + 0.5, z]),
        0.069,
        false,
        40,
        6,
      );
    }
  }
}

function spectatorBanks(parent, m, { road, id }) {
  // A cluster of track-day canopies, motorhomes and safety fencing.
  // A separate frame on each station follows road slope around corners.
  const rows =
    id === "ridge"
      ? [
          [393, 1],
          [702, -1],
          [1360, 1],
          [2260, 1],
          [2660, 1],
          [3100, -1],
        ]
      : id === "hills"
        ? [
            [675, 1],
            [1970, -1],
            [3650, 1],
          ]
        : [
            [240, -1],
            [690, -1],
            [2180, 1],
          ];
  const cloth = [m.roof, m.red, mat(0xffad25), m.roof, m.dark, mat(0xcb3442)];
  const rnd = seed(493);
  for (const [s, dir] of rows) {
    for (let i = -5; i <= 5; i++) {
      const sign = road(s + i * 8, dir * 17);
      const booth = group(parent, sign.x, sign.y - 0.65, sign.z);
      booth.rotation.y = sign.yaw + (dir < 0 ? Math.PI : 0);
      const paint = cloth[Math.floor(rnd() * cloth.length)];
      if (i % 4 === 2 || i % 4 === -1) {
        box(booth, m.roof, 0, 1.23, 0, 3.1, 3.8, 6.21);
        box(booth, m.dark, 0, 2.17, 0, 3.18, 0.96, 6.26);
        box(booth, paint, 0, 1.33, 0, 3.21, 0.32, 6.28);
        box(booth, m.roof, 0, 3.45, 1.2, 2, 0.64, 1.8);
        continue;
      }
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) box(booth, m.silver, 2.08 * a, 1.3, 2.63 * b, 0.121, 4.4, 0.121);
        box(booth, paint, 0, 4.11, 1.51 * a, 4.66, 0.18, 3.38).rotation.x = 0.422 * a;
      }
      box(booth, paint, 0, 3.28, 0, 4.68, 0.4, 6.14);
      box(booth, m.dark, -0.1, 0.65, 0, 3.2, 2.34, 4.78);
      box(booth, paint, -0.1, 1.7, 0, 3.33, 0.18, 4.9);
    }
  }
}

function markers(scene, parent, m, { length, road }, style) {
  const signs = [-1, 1].map((dir) =>
    printed(
      drawing(512, 240, (c, w, h) => {
        c.fillStyle = "#151724";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ffd64e";
        c.fillRect(12, 12, w - 24, h - 24);
        if (dir < 0) {
          c.translate(w, 0);
          c.scale(-1, 1);
        }
        for (let i = 0; i < 3; i++) {
          c.fillStyle = "#262126";
          const x = 46 + i * 147;
          c.beginPath();
          c.moveTo(x, 14);
          c.lineTo(x + 88, 14);
          c.lineTo(x + 162, 120);
          c.lineTo(x + 88, 226);
          c.lineTo(x, 226);
          c.lineTo(x + 71, 120);
          c.fill();
        }
      }),
    ),
  );
  const distances = [50, 100].map((number) =>
    printed(
      drawing(256, 152, (c, w, h) => {
        c.fillStyle = "#151729";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#f1eee5";
        c.fillRect(6, 6, w - 12, h - 12);
        c.fillStyle = "#12121c";
        c.textAlign = "center";
        c.font = "900 104px Arial";
        c.fillText(number, 128, 115);
      }),
    ),
  );
  const flags = [
    printed(print(style.sign, style.tagline)),
    printed(print("GARAGE SEVEN", "M O T O R   C L U B", "#17151e", "#fcf3e3")),
  ];
  const uprights = [];
  for (let i = 0; i < length; i += 14) {
    const p = road(i);
    if (Math.abs(p.bend) < 0.009) continue;
    const dir = Math.sign(p.bend);
    const foot = road(i, -dir * 10.91);
    const arrow = plane(parent, signs[dir > 0 ? 1 : 0], foot.x, foot.y + 1.925, foot.z, 3.48, 1.556);
    arrow.rotation.y = p.yaw + Math.PI + 0.36 * dir;
    uprights.push({ p: foot, dy: 1, scale: [0.122, 2.2, 0.117] });
  }
  for (const s of style.corners) {
    const d = Math.sign(road(s + 24).bend) || 1;
    distances.forEach((material, i) => {
      const q = road(s - 50 - i * 50, -d * 10.563);
      plane(parent, material, q.x, q.y + 1.92, q.z, 2, 1.33).rotation.y = q.yaw + Math.PI;
      uprights.push({ p: q, dy: 1, scale: [0.105, 2, 0.105] });
    });
  }
  for (const start of [0, ...style.corners.map((s) => s + 53)]) {
    for (let i = 0; i < 8; i++) {
      const p = road(start + i * 8.6, (i % 2 === 1 ? 1 : -1) * 12.35);
      const flag = plane(parent, flags[(start + i) % 2], p.x, p.y + 4.81, p.z, 5.5, 1.02);
      flag.rotation.order = "YXZ";
      flag.rotation.y = p.yaw + Math.PI + 0.35;
      flag.rotation.z = half;
      uprights.push({ p, dy: 3.5, scale: [0.063, 7.8, 0.063] });
    }
  }
  repeated(scene, new T.BoxGeometry(), m.silver, uprights, true);
  // Alternating trackside boards lead the driver out of selected turns.
  for (const s of style.corners) {
    const dir = Math.sign(road(s).bend) || 1;
    for (let j = 0; j < 5; j++) {
      const p = road(s + j * 9.5, -dir * 10.25);
      plane(parent, flags[j % 2], p.x, p.y + 0.856, p.z, 9.3, 1.77).rotation.y = p.yaw + dir * half;
    }
  }
}

export function buildTrack(software, circuit) {
  const { id, road, bounds } = circuit;
  const style = circuits[id];
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(style.fog, software ? 0.00267 : 0.00203);
  scene.environmentIntensity = 1.05;
  const { sky, sun } = landscape(scene, software, circuit);
  trackSurface(scene, software, circuit, style);
  const structures = group(scene);
  const mats = {
    dark: mat(0x282735),
    roof: mat(0xdedbd5),
    silver: mat(0xa4a5ad),
    red: mat(style.accent),
    glass: new T.MeshStandardMaterial({ color: 0x314363, roughness: 0.17, metalness: 0.67 }),
  };
  paddock(structures, mats, seed(1102), circuit);
  if (id === "cape") bridge(structures, mats, road);
  spectatorBanks(structures, mats, circuit);
  gantry(structures, 52, mats, style.title, style.tagline, road);
  style.gates.forEach(([s, title], i) =>
    gantry(structures, s, mats, title, "S E C T O R   0" + (i + 2), road),
  );
  markers(scene, structures, mats, circuit, style);
  batch(structures);
  structures.children.forEach((m) => {
    if (!m.material.isMeshBasicMaterial) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  const lights = new T.HemisphereLight(style.sky, 0xb5a19d, 1.48);
  scene.add(lights);
  const light = new T.DirectionalLight(style.sun, id === "ridge" ? 2.54 : 2.91);
  light.target.position.set(bounds.x.mid, bounds.y.mid, bounds.z.mid);
  light.position.copy(light.target.position).addScaledVector(sun, 870);
  light.castShadow = !software;
  const resolution = matchMedia("(pointer: coarse)").matches ? 2048 : 4096;
  light.shadow.mapSize.set(resolution, resolution);
  Object.assign(light.shadow.camera, {
    left: -690,
    right: 690,
    bottom: -402,
    top: 402,
    near: 120,
    far: 1640,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.bias = -0.000073;
  light.shadow.normalBias = 0.066;
  light.shadow.radius = 2.07;
  scene.add(light.target, light);
  // Start lights live outside the static structures and change with the clock.
  const base = road(52);
  const start = group(scene, base.x, base.y, base.z);
  start.rotation.y = base.yaw + Math.PI;
  const bulbs = Array.from({ length: 5 }, (_, i) => {
    const lens = new T.MeshBasicMaterial({ color: 0x722423 });
    mesh(start, lens, new T.CircleGeometry(0.249, 18), (i - 2) * 0.847, 5.414, 0.426);
    return lens;
  });
  const strips = scene.children.map((m) => m.geometry?.userData.follow).filter(Boolean);
  return {
    scene,
    sky,
    bulbs,
    circuit,
    dispose() {
      const resources = new Set();
      scene.traverse((o) => {
        if (o.geometry) resources.add(o.geometry);
        if (o.isInstancedMesh) resources.add(o);
        if (o.material) {
          resources.add(o.material);
          if (o.material.map) resources.add(o.material.map);
          if (o.material.uniforms?.grain) resources.add(o.material.uniforms.grain.value);
        }
      });
      scene.environment.dispose();
      light.dispose();
      resources.forEach((r) => r.dispose());
      scene.clear();
    },
    follow(s) {
      for (const select of strips) select(s, software ? 353 : 755);
    },
  };
}
