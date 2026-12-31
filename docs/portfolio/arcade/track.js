import * as T from "../../web/vendor/three.module.min.js";
import { seed, drawing, turn, group, mesh, box, rod, hose, plane, batch, half } from "./parts.js";
import { visibleRuns } from "../../web/visible.js";
import { sunlight } from "./sunlight.js";
import { pavement, deposits, kerbs, runoff } from "./paving.js";
import { HALF_ROAD, KERB, RAIL, capeDeck, bridgeDeck } from "./circuit.js";
import { landscape } from "./scenery.js";
import { pitLane } from "./paddock.js";

const mat = (color) => new T.MeshLambertMaterial({ color });
const color = (c) => new T.Color(c);
const { smoothstep } = T.MathUtils;

// Coordinates along each centreline, including the entries to heavy braking
// zones. Markers face approaching traffic even on the downhill section.
const circuits = {
  ridge: {
    accent: 0x1262aa,
    stripe: 0x2f8fde,
    fog: 0xe2ccae,
    sun: 0xffe0b4,
    sky: 0xd0dfff,
    title: "MONTEREY RIDGE",
    sign: "MONTEREY",
    tagline: "C A L I F O R N I A",
    corners: [
      [405, 150],
      [744, 100],
      [963, 100],
      [1420, 150],
      [1922, 150],
      [2408, 150],
      [2680, 100],
      [2960, 100],
      [3213, 150],
    ],
  },
  hills: {
    accent: 0xb21145,
    stripe: 0xec2650,
    fog: 0xd8bfd2,
    sun: 0xffcb98,
    sky: 0xe8deff,
    title: "ORCHARD HILLS",
    sign: "ORCHARD",
    tagline: "L A K E S I D E   P A R K",
    corners: [
      [542, 150],
      [849, 100],
      [1006, 50],
      [1219, 100],
      [1473, 50],
      [1605, 50],
      [2004, 150],
      [2531, 100],
      [2908, 50],
      [3604, 150],
      [3851, 50],
    ],
  },
  cape: {
    accent: 0xc83020,
    stripe: 0xd93620,
    fog: 0xb7cfe3,
    sun: 0xffe1ba,
    sky: 0xd1e6ff,
    title: "CAPE MERIDIAN",
    sign: "MERIDIAN",
    tagline: "C O A S T   C I R C U I T",
    corners: [
      [335, 150],
      [535, 100],
      [722, 50],
      [1102, 50],
      [1209, 50],
      [1370, 50],
      [1511, 50],
      [1701, 50],
      [2114.6, 150],
      [2208, 50],
      [2287, 50],
      [2435, 50],
    ],
  },
};

// Sweep one or more arbitrary sections along the centreline. Duplicating
// stations at material breaks keeps the rumble strips crisp at speed.
export function sweep({ length, road }, parent, material, profiles, options = {}) {
  const { start = 0, end = length, spacing = 2, pattern, repeat = 16 } = options;
  const vertices = [],
    indices = [],
    uv = [],
    colors = [];
  const n = options.stations ?? Math.ceil((end - start) / spacing);
  const rows = Array.from({ length: n + 1 }, (_, i) => road(start + (i * (end - start)) / n));
  function stamp(i, section) {
    const p = rows[i],
      s = start + (i * (end - start)) / n;
    const root = vertices.length / 3;
    section.forEach(([d, y, tone = 0xffffff, u], j) => {
      const c = color(pattern ? pattern(Math.min(n - 1, i), s, tone) : tone);
      const x = p.x - d * p.dz,
        z = p.z + d * p.dx;
      let h = p.y + y + p.bank * d;
      if (options.land) {
        // Carry the field's UVs and vertex colour onto the embankment.
        // Let the outer edge follow the ground, even at the bridge landings.
        const base = options.land.elevation(x, z, c, uv);
        const t = smoothstep(Math.abs(d), RAIL + 0.5, 15.6);
        h = T.MathUtils.lerp(h, base - 0.17, t);
        c.multiplyScalar(0.85 + 0.15 * t);
      } else uv.push(u ?? j / (section.length - 1), s / repeat);
      vertices.push(x, h, z);
      colors.push(c.r, c.g, c.b);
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
  // Interleave all profiles by distance and group about 85 metres at a
  // time. The camera may see far behind the car or across another sector.
  // A fixed range relative to the driver would drop both of those stretches.
  if (end - start > 139) {
    const stride = indices.length / n;
    let cursor = 0,
      shift = 0;
    for (const section of profiles) {
      const width = (section.length - 1) * 6;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < width; j++) g.index.array[i * stride + shift + j] = indices[cursor++];
      shift += width;
    }
    g.userData.select = visibleRuns(g, (Math.ceil((85 * n) / (end - start)) * stride) / 3);
  }
  material.vertexColors = true;
  material.side = T.DoubleSide;
  const o = mesh(parent, g.userData.select ? [material] : material, g);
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

function trackSurface(scene, software, circuit, style, receive, land) {
  const { length, road } = circuit;
  const ribbon = (...args) => sweep(circuit, ...args);
  const w = HALF_ROAD;
  // Every layer uses the same arc-length stations. In particular the
  // rumble strip cannot lift away from the asphalt at a sharp crest.
  const stations = 4 * Math.round(length / 5.56);
  const asphalt = ribbon(
    scene,
    receive(pavement(software)),
    [
      [
        [-w, 0],
        [w, 0],
      ],
    ],
    { stations, repeat: length / Math.round(length / 17.58) },
  );
  deposits(asphalt.geometry, circuit);
  const kerb = [],
    rails = [],
    posts = [],
    flashes = [],
    walls = [];
  const loose = [],
    paved = [],
    verge = [],
    edge = w + KERB;
  const coast = circuit.id === "cape";
  const dry = circuit.id === "ridge";
  const gravel = dry ? 0xd2b086 : coast ? 0xb7ad92 : 0xad9c85;
  for (const sign of [-1, 1]) {
    const at = (profile) => profile.map(([x, ...rest]) => [x * sign, ...rest]);
    // A stone-filled shoulder beyond the kerb and a concrete gutter.
    // The bridge carries the full width on a suspended slab.
    loose.push(
      at([
        [edge, -0.023, 0xcac4b8, 0],
        [edge + 0.418, -0.04, 0xb1a99a, 0.14],
        [edge + 0.486, -0.058, gravel, 0.163],
        [RAIL + 0.5, -0.117, gravel, 1],
      ]),
    );
    verge.push(
      at([
        [RAIL + 0.5, -0.117],
        [11.76, -0.181],
        [13.48, -0.293],
        [15.6, -0.51],
      ]),
    );
    if (coast)
      paved.push(
        at([
          [edge, -0.023, 0xdbd7c9, 0],
          [edge + 0.418, -0.04, 0xb6afab, 0.14],
          [RAIL + 0.59, -0.117, 0xaaa59f, 1],
          [11.78, -0.179, 0x90857d, 1.492],
          [11.78, -1.42, 0x68677a, 1.903],
          [0, -1.42, 0x50505f, 5.81],
        ]),
      );
    kerb.push(
      at([
        [w, 0],
        [w + 0.128, 0.031],
        [edge - 0.133, 0.041],
        [edge, -0.023],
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
  const run = (first, last, spacing) => ({
    start: (first * length) / stations,
    end: (last * length) / stations,
    stations: last - first,
    repeat: spacing,
  });
  const first = Math.round((capeDeck.start * stations) / length);
  const last = Math.round((capeDeck.end * stations) / length);
  const field = (spacing) =>
    coast ? run(last, first + stations, spacing) : run(0, stations, length / Math.round(length / spacing));
  ribbon(scene, receive(runoff(software)), loose, field(6.63));
  ribbon(scene, new T.MeshLambertMaterial({ map: land.grass }), verge, { ...field(12.6), land });
  if (coast) ribbon(scene, receive(runoff(software, true)), paved, run(first, last, 8.15));
  ribbon(scene, receive(kerbs(software)), kerb, {
    stations,
    repeat: (4 * length) / stations,
    pattern: (i) => (Math.floor(i / 2) % 2 ? 0xf8f4e8 : style.stripe),
  });
  ribbon(scene, mat(0xffffff), rails, { stations: stations / 2 });
  if (coast)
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
  repeated(scene, new T.BoxGeometry(), receive(mat(0xffffff)), stripes, false, true);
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
// Leave room for both the light box and the long chase boom at the grid.
const startClearance = 0.91;
function gantry(parent, s, materials, title, subtitle, road) {
  const p = road(s);
  const extra = s < 100 ? startClearance : 0;
  const gate = group(parent, p.x, p.y + extra, p.z);
  gate.rotation.y = p.yaw + Math.PI;
  const { dark, silver, red, roof } = materials;
  for (const dir of [-1, 1]) {
    box(gate, dark, dir * 11.45, 3.86 - extra * 0.5, 0, 0.7, 8.11 + extra, 0.87);
    box(gate, red, dir * 11.45, 2.53, 0, 0.747, 4.23, 0.91);
    for (const dz of [-1, 1])
      rod(gate, silver, [dir * 11.45, 4.54, 0.26 * dz], [dir * 8.32, 6.27, 0.26 * dz], 0.135, 8);
  }
  box(gate, dark, 0, 7.43, 0, 23.94, 2.83, 1.09);
  box(gate, red, 0, 6.044, 0, 24.05, 0.194, 1.11);
  box(gate, silver, 0, 8.897, 0, 24.2, 0.17, 1.23);
  const emblem = printed(print(title, subtitle));
  plane(gate, emblem, 0, 7.473, 0.565, 14.69, 2.444);
  plane(gate, emblem, 0, 7.473, -0.565, 14.69, 2.444).rotation.y = Math.PI;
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
  const station = circuit.id === "ridge" ? 36 : 87;
  const p = circuit.road(station);
  const pivot = group(base, p.x, p.y, p.z);
  pivot.rotation.set(Math.atan(p.slope), p.yaw + Math.PI, 0, "YXZ");
  const { dark, roof, silver, red } = m;
  pitLane(pivot, m, circuit, station, circuits[circuit.id].title);
  // Grandstand opposite the garages. Individual irregular crowd silhouettes.
  const stand = group(pivot, -24, 0, -6);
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

export const bridgeHangers = Array.from({ length: 41 }, (_, i) => 1802 + i * 6.15);

function bridge(parent, m, road) {
  const { red, dark, silver } = m;
  const concrete = mat(0x948c85);
  const abutment = (s, x, h) => {
    const p = road(s, x);
    return [p.x, p.y + h, p.z];
  };
  // Frame each hanger on the cross section of the banked deck. The
  // stringers pass through both spans and end behind the abutments.
  const lower = [[], []],
    upper = [[], []];
  for (let j = 0; j < bridgeHangers.length; j++) {
    const s = bridgeHangers[j],
      at = road(s);
    const cross = group(parent, at.x, at.y, at.z);
    cross.rotation.set(-Math.atan(at.slope), at.yaw, -Math.atan(at.bank), "YXZ");
    const pier = j % 20 === 0;
    box(cross, dark, 0, -1.48, 0, 23.87, 0.52, 0.55);
    if (pier) {
      box(cross, concrete, 0, -2.65, 0, 25.06, 1.94, 3.45);
      box(cross, dark, 0, -1.73, 0, 24.97, 0.23, 3.76);
      box(cross, silver, 0, -3.61, 0, 24.77, 0.25, 3.58);
    }
    for (const dir of [-1, 1]) {
      const x = dir * 11.42;
      const side = Number(dir > 0);
      lower[side].push(abutment(s, x, -1.496));
      upper[side].push(abutment(s, x, -0.14));
      box(cross, red, x, -0.126, 0, 0.5, 0.56, 0.641);
      if (!pier) continue;
      // Pin the curved tubes into a pair of cheeks over the concrete cap.
      box(cross, dark, x, 0.032, 0, 1.498, 0.436, 3.49);
      box(cross, red, x, 0.32, 0, 1.408, 0.36, 2.83);
      box(cross, red, x, 0.86, 0, 1.26, 1.12, 1.535, 0.109, 1);
      rod(cross, dark, [x - 0.712, 1, 0], [x + 0.712, 1, 0], 0.438, 12);
      rod(cross, silver, [x - 0.765, 1, 0], [x + 0.765, 1, 0], 0.284, 12);
      const foot = road(s, dir * 9.57);
      rod(parent, concrete, [foot.x, -8, foot.z], [foot.x, foot.y - 2.63, foot.z], 1.889, 14, 1.344);
      rod(parent, dark, [foot.x, -2, foot.z], [foot.x, 0.839, foot.z], 2.063, 14);
      rod(parent, concrete, [foot.x, 0.837, foot.z], [foot.x, 1.319, foot.z], 2.146, 14);
      rod(parent, dark, [foot.x, foot.y - 4.3, foot.z], [foot.x, foot.y - 3.23, foot.z], 1.455, 14, 1.782);
    }
  }
  for (const line of lower) hose(parent, dark, line, 0.447, false, 73, 7);
  for (const line of upper) hose(parent, red, line, 0.227, false, 73, 7);
  // Twin spans at the southern shore. Each hanger follows the deck's curve.
  for (const start of [0, 20]) {
    for (const dir of [-1, 1]) {
      const arc = [];
      for (let i = 0; i <= 20; i++) {
        const s = bridgeHangers[start + i];
        const upper = abutment(s, dir * 11.42, 1 + Math.sin((i * Math.PI) / 20) * 17.5);
        arc.push(upper);
        if (start === 20 && !i) continue; // The first arch already supplies this pier.
        rod(parent, red, abutment(s, dir * 11.42, -1.3), upper, 0.112, 7);
        if (i > 2 && i < 18 && i % 3 === 0 && dir === 1) {
          rod(parent, red, upper, abutment(s, -11.42, 1 + Math.sin((i * Math.PI) / 20) * 17.5), 0.264, 8);
          rod(
            parent,
            red,
            upper,
            abutment(bridgeHangers[start + i + 2], -11.42, 1 + Math.sin(((i + 2) * Math.PI) / 20) * 17.5),
            0.151,
            8,
          );
        }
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

// [Turn-in station, approach length] in metres along the centreline.
// These references are fixed in the scene, independent of the driver and car.
export function brakingBoards({ id, road }) {
  const result = [];
  for (const [entry, range] of circuits[id].corners) {
    const side = -Math.sign(road(entry + 12).bend);
    for (let metres = range; metres >= 50; metres -= 50) {
      result.push({ s: entry - metres, entry, metres, side });
    }
  }
  return result;
}

function markers(scene, parent, m, circuit, style) {
  const { length, road } = circuit;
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
  const distances = [50, 100, 150].map((metres) =>
    printed(
      drawing(384, 244, (c, w, h) => {
        c.fillStyle = "#131524";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#fffdf3";
        c.fillRect(7, 7, w - 14, h - 14);
        c.fillStyle = "#111221";
        c.textAlign = "center";
        c.font = "900 182px Arial";
        c.fillText(metres, w / 2, 181, 345);
        c.fillStyle = "#" + color(style.accent).getHexString();
        c.fillRect(7, 211, w - 14, 26);
      }),
    ),
  );
  const flags = [
    printed(print(style.sign, style.tagline)),
    printed(print("GARAGE SEVEN", "M O T O R   C L U B", "#17151e", "#fcf3e3")),
  ];
  const uprights = [],
    backing = [];
  const post = (foot, face, angle, w, h, height) => {
    const panel = plane(parent, face, foot.x, foot.y + height, foot.z, w, h);
    panel.rotation.y = angle;
    // Behind the face even in a steep bend. Centre posts intersected the digits.
    const behind = (depth) => ({
      ...foot,
      x: foot.x - depth * Math.sin(angle),
      z: foot.z - depth * Math.cos(angle),
    });
    backing.push({ p: behind(0.061), yaw: angle, dy: height, scale: [w + 0.037, h + 0.037, 0.092] });
    uprights.push({ p: behind(0.16), yaw: angle, dy: 0.695, scale: [0.123, 2.98, 0.128] });
  };
  const distancePosts = brakingBoards(circuit);
  for (const { s, metres, side } of distancePosts) {
    const span = bridgeDeck(circuit, s);
    const q = road(s, side * (span ? 10.94 : 11.34));
    post(q, distances[metres / 50 - 1], q.yaw + Math.PI, span ? 2.07 : 2.62, span ? 1.417 : 1.684, 2.12);
  }
  const clear = (s, side, distance) =>
    !distancePosts.some((o) => o.side === side && Math.abs(o.s - s) < distance) &&
    !circuit.gates.some(([gate]) => Math.abs(gate - s) < 7);
  for (let s = 0; s < length; s += 14) {
    const p = road(s);
    if (Math.abs(p.bend) < 0.009) continue;
    const dir = Math.sign(p.bend);
    if (!clear(s, -dir, 7.6)) continue;
    const foot = road(s, -dir * 11.55);
    post(foot, signs[dir > 0 ? 1 : 0], p.yaw + Math.PI + 0.36 * dir, 3.09, 1.396, 1.945);
  }
  // Keep boards out of the pit lane and clear of the span hangers.
  for (let i = 0; i < 3; i++) {
    const p = road(i * 16.52, -12.72);
    const flag = plane(parent, flags[0], p.x - p.dx * 0.115, p.y + 4.81, p.z - p.dz * 0.115, 5.5, 1.02);
    flag.rotation.set(0, p.yaw + Math.PI + 0.35, half, "YXZ");
    uprights.push({ p, dy: 3.47, scale: [0.061, 8.12, 0.061] });
  }
  // A short run following the barrier on the outside of selected bends.
  // Each face looks back toward the road. Leave chicanes free of signage.
  for (const [index, [start, range]] of style.corners.entries()) {
    if (range < 100) continue;
    const dir = Math.sign(road(start + 12).bend);
    for (let j = 0; j < 4; j++) {
      const s = start + 40 + j * 5.45;
      if (bridgeDeck(circuit, s) || !clear(s, -dir, 11)) continue;
      const g = new T.PlaneGeometry(1, 1, 8);
      const { uv, position } = g.attributes;
      for (let k = 0; k < uv.count; k++) {
        const along = s + dir * (uv.getX(k) - 0.5) * 5.379;
        const p = road(along, -dir * (RAIL - 0.117));
        position.setXYZ(k, p.x, p.y + 0.038 + uv.getY(k) * 0.96, p.z);
      }
      g.computeVertexNormals();
      mesh(parent, flags[index % 2], g);
    }
  }
  repeated(scene, new T.BoxGeometry(), m.silver, uprights, true);
  repeated(scene, new T.BoxGeometry(), m.dark, backing, true);
}

export function buildTrack(software, circuit) {
  const { id, road, bounds } = circuit;
  const style = circuits[id];
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(style.fog, software ? 0.00267 : 0.00203);
  scene.environmentIntensity = 0.912;
  const { sky, sun, field, surface } = landscape(scene, software, circuit);
  const shadows = sunlight(sun);
  trackSurface(scene, software, circuit, style, shadows.receiver, field);
  const structures = group(scene);
  const mats = {
    dark: mat(0x282735),
    roof: mat(0xdedbd5),
    silver: mat(0xa4a5ad),
    red: mat(style.accent),
    glass: new T.MeshStandardMaterial({ color: 0x314363, roughness: 0.17, metalness: 0.67 }),
  };
  paddock(structures, mats, seed(1102), circuit);
  if (id === "cape") {
    const spans = group(scene);
    bridge(spans, mats, road);
    batch(spans);
    surface.span(spans);
    for (const part of spans.children) part.castShadow = part.receiveShadow = true;
  }
  spectatorBanks(structures, mats, circuit);
  gantry(structures, 52, mats, style.title, style.tagline, road);
  circuit.gates.forEach(([s, title], i) =>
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
  const lights = new T.HemisphereLight(style.sky, 0xb5a19d, id === "hills" ? 1.054 : 0.875);
  scene.add(lights);
  const light = new T.DirectionalLight(style.sun, id === "ridge" ? 4.46 : id === "hills" ? 4.28 : 4.12);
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
  light.shadow.radius = 1.56;
  scene.add(light.target, light);
  // Start lights live outside the static structures and change with the clock.
  const base = road(52);
  const start = group(scene, base.x, base.y + startClearance, base.z);
  start.rotation.y = base.yaw + Math.PI;
  const bulbs = Array.from({ length: 5 }, (_, i) => {
    const lens = new T.MeshBasicMaterial({ color: 0x722423 });
    mesh(start, lens, new T.CircleGeometry(0.249, 18), (i - 2) * 0.847, 5.414, 0.426);
    return lens;
  });
  const terrain = [];
  scene.traverse((m) => {
    if (m.geometry?.userData.select) terrain.push(m);
  });
  // The map covers the entire circuit. Bake static casters in full once,
  // then select terrain for each live view including the rear-facing camera.
  scene.onBeforeRender = (renderer, _, camera) => {
    for (const mesh of terrain) {
      const g = mesh.geometry;
      if (mesh.castShadow && renderer.shadowMap.needsUpdate) {
        g.clearGroups();
        g.addGroup(0, g.index.count, 0);
      } else g.userData.select(camera);
    }
  };
  return {
    scene,
    sky,
    sun,
    bulbs,
    shade: shadows.pose,
    surface,
    circuit,
    dispose() {
      surface?.dispose();
      const resources = new Set();
      scene.traverse((o) => {
        if (o.geometry) resources.add(o.geometry);
        if (o.isInstancedMesh) resources.add(o);
        for (const m of [o.material].flat()) {
          if (!m) continue;
          resources.add(m);
          if (m.map) resources.add(m.map);
          if (m.uniforms?.grain) resources.add(m.uniforms.grain.value);
        }
      });
      scene.environment.dispose();
      light.dispose();
      resources.forEach((r) => r.dispose());
      scene.clear();
    },
  };
}
