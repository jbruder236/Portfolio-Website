import * as T from "../../web/vendor/three.module.min.js";
import { prints } from "./journal.js";
import { batch, box, disc, drawing, finish, group, mesh, plane, seed, turn } from "../arcade/parts.js";
import { air } from "./sky.js";
import { height, noise, slope, trail } from "./terrain.js";

const { cos, sin, max, abs, pow } = Math;
const { clamp } = T.MathUtils;
export function instances(root, geometry, material, items, cast = false) {
  if (!items.length) return;
  const obj = new T.InstancedMesh(geometry, material, items.length);
  const transform = new T.Object3D();
  for (const [i, it] of items.entries()) {
    const { x, y, z, w, h, d, ax = 0, ay = 0, az = 0, tint } = it;
    transform.position.set(x, y, z);
    transform.rotation.set(ax, ay, az);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    obj.setMatrixAt(i, transform.matrix);
    if (tint) obj.setColorAt(i, tint);
  }
  obj.castShadow = cast;
  obj.receiveShadow = true;
  root.add(obj);
  return obj;
}
// Crossed firs are built in three variants. Groups of branchlets run down
// the sides of each bough. The gaps between them survive the alpha test.
function fir(random) {
  return drawing(320, 640, (g, w, h) => {
    const x = w * 0.5;
    g.fillStyle = "#302b2d";
    g.beginPath();
    g.moveTo(x - 5, h);
    g.lineTo(x, 16);
    g.lineTo(x + 6, h);
    g.fill();
    const green = ["#171d24", "#20242c", "#1b2b2e", "#243333", "#30403c", "#445240", "#5f633f"];
    for (let j = 202; j >= 0; j--) {
      const fraction = (j + 1) / 211;
      const y = 7 + fraction * (483 + 11 * random());
      const s = j % 2 ? 1 : -1;
      const level = 0.91 + 0.15 * sin(j * 0.287);
      const l = (0.22 + 0.78 * random()) * (6 + 157 * pow(fraction, 0.822)) * level;
      const drop = l * (0.273 + random() * 0.476);
      const bend = 0.21 + 0.407 * random();
      const dy = drop * bend;
      g.strokeStyle = green[j % 4];
      g.lineWidth = 0.96 + l * 0.0125;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + l * s * 0.38, y + drop, l * s + x, y + drop - dy);
      g.stroke();
      const tone = random() > 0.828 ? 3 : random() < 0.611 ? 0 : 1;
      for (let k = 0; k < 18; k++) {
        const t = (k + 1) / 19;
        const px = x + l * s * t,
          py = y + drop * t * (2 - t) - dy * t * t;
        const wid = 0.74 + (1 - 0.59 * t) * l * 0.045;
        const len = wid * (1.68 + random() * 2.759);
        g.fillStyle = green[tone + ((random() * 4) | 0)];
        g.beginPath();
        g.moveTo(px - wid * s, py - 2);
        g.lineTo(px + s * (wid + 1), py - 3);
        g.lineTo(px + len * s, py + len * (0.98 + random() * 0.52));
        g.lineTo(px, py + wid);
        g.fill();
        g.strokeStyle = green[((j + k) % 3) + tone];
        g.lineWidth = 0.78 + random() * 1.34;
        g.beginPath();
        g.moveTo(px, py - 1.64);
        g.lineTo(px + len * s * 0.9, py + len * (1.226 + random() * 0.962));
        g.stroke();
      }
    }
    for (let i = 0; i < 39; i++) {
      g.strokeStyle = green[i % 5];
      g.lineWidth = 1.62;
      g.beginPath();
      g.moveTo(x, 5 + i * 1.8);
      g.lineTo(x + (i % 2 ? 1 : -1) * (2 + random() * 0.52 * i), 8 + i * 1.94);
      g.stroke();
    }
  });
}
function groves(root, slow, u) {
  const rand = seed(3081);
  const cluster = group(root);
  const maps = [fir(rand), fir(rand), fir(rand)];
  const mats = maps.map(
    (map) =>
      new T.ShaderMaterial({
        uniforms: { ...u, spruce: { value: map } },
        side: T.DoubleSide,
        vertexShader: `
      varying vec3 tint,view;
      varying vec2 st;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        view=p.xyz-cameraPosition;
        tint=instanceColor;st=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
        fragmentShader:
          air +
          `
      varying vec3 tint,view;
      varying vec2 st;
      uniform sampler2D spruce;
      void main(){
        vec4 foliage=texture2D(spruce,st);
        float dist=length(view);
        if(foliage.a<.376)discard;
        vec3 d=normalize(view);
        float edge=pow(max(0.,dot(d,sun)),6.);
        float rim=edge*pow(1.-foliage.a*.912,2.)*.15;
        vec3 needles=foliage.rgb*tint*(.94+forest*.28)*(.58+.61*st.y);
        vec3 c=needles+vec3(.91,.46,.22)*rim;
        c=mix(c,needles*vec3(.116,.218,.423)+vec3(.06,.18,.29)*rim,night);
        float fog=1.-exp(-dist*.00269);
        vec3 skyLight=mix(vec3(.189,.269,.497),vec3(.629,.361,.341),edge);
        c=mix(c,mix(skyLight,vec3(.038,.074,.157),night),fog*.874);
        gl_FragColor=vec4(c,1.);
      }`,
      }),
  );
  const forest = group(root);
  const near = [[], [], []],
    far = [[], [], []],
    extra = [[], [], []];
  function tree(where, x, y, z, h, full = false, fade = 0) {
    const i = (rand() * 3) | 0;
    const w = h * (0.294 + rand() * 0.174),
      theta = Math.atan2(-x, -z) + 0.38 * (rand() - 0.5);
    const tint = new T.Color().setScalar(0.634 + rand() * 1.06);
    tint.lerp(new T.Color(1.2, 1.31, 1.83), fade);
    const item = { x, y: y + h * 0.491, z, w, h, d: 1, ay: theta, az: (rand() - 0.5) * 0.145, tint };
    where[i].push(item);
    if (full) where[i].push({ ...item, ay: theta + Math.PI * 0.5 });
  }
  for (let i = 0; i < (slow ? 1570 : 3480); i++) {
    const a = rand() * turn,
      r = 17 + rand() * 115;
    const x = sin(a) * r,
      z = -cos(a) * r;
    let y = height(x, z);
    if (y < -0.94 || y > 26 || noise(x * 0.087, z * 0.116) < 0.23) continue;
    if (y > 0) y *= 0.716;
    tree(far, x, y - 0.538, z, 1.41 + rand() * 2.59, false, clamp(r / 240, 0, 0.65));
  }
  for (let i = 0; i < 189; i++) {
    const a = turn * rand(),
      r = 6.06 + rand() * 2.54;
    const x = r * sin(a),
      z = r * cos(a);
    if ((z < -3.66 && abs(x) < 4.96) || abs(z - trail(x)) < 1.96 || (x > 2.933 && z > 0 && z < 5.89))
      continue;
    const h = (1.93 + rand() ** 1.95 * 4.14) * (0.538 + 0.47 * noise(x * 0.593, z * 0.265));
    tree(near, x, slope(x, z) - 0.192, z, h, true);
  }
  for (const [x, z, h] of [
    [-3.57, -5.97, 3.88],
    [3.4, -5.43, 2.54],
    [3.09, -4.63, 1.566],
    [-2.929, -6.02, 1.739],
  ]) {
    tree(near, x, slope(x, z) - 0.116, z, h, true);
  }
  for (let j = 0; j < 106; j++) {
    const x = (rand() - 0.5) * 14,
      z = -9.85 + rand() * 4;
    if (abs(x) < 0.362 * (3.8 - z)) continue;
    tree(extra, x, slope(x, z) - 0.19, z, 3.14 + rand() * 7.25, true);
  }
  for (let j = 0; j < 153; j++) {
    const x = (rand() - 0.5) * 45,
      z = -21.8 - rand() * 7.7;
    const canopy = 3.3 + Math.min(1, abs(x) / 14) * 9.3;
    tree(extra, x, 3.399, z, 1.85 + canopy * (0.49 + rand() * 0.886), false, 0.076);
  }
  // Woods behind the tent close in around the level part of the site.
  for (let j = 0; j < 73; j++) {
    const a = rand() * 2.121 - 0.608,
      r = 7.83 + rand() * 0.979;
    const x = cos(a) * r,
      z = sin(a) * r;
    const view = abs(a - 0.419);
    if (view < 0.292) continue;
    const h = 2.12 + rand() ** 0.82 * 7.11 * clamp((view - 0.19) * 1.819, 0.12, 1);
    tree(extra, x, slope(x, z) - 0.213, z, h, true);
  }
  for (let j = 0; j < 156; j++) {
    const x = -8.36 - rand() * 15.34;
    const z = trail(x) + (j % 2 ? 1 : -1) * (2.28 + rand() * 3.07);
    if (abs(z) > 8.97) continue;
    const y = slope(x, z);
    tree(near, x, y - 0.157, z, 1.47 + rand() ** 0.79 * 4.31, true);
  }
  const flat = new T.PlaneGeometry(1, 1);
  for (let j = 0; j < 3; j++) {
    instances(cluster, flat, mats[j], near[j])?.layers.enable(2);
    instances(cluster, flat, mats[j], far[j])?.layers.enable(2);
    instances(forest, flat, mats[j], extra[j])?.layers.enable(2);
  }

  return {
    show(id) {
      cluster.visible = id !== "rock";
      forest.visible = id === "pines";
    },
  };
}

// The lobes are folded, so the sun can pick out individual petals from
// ground level. A whole raceme is instanced in place of four solid beads.
function flower(tall) {
  const pts = [],
    tones = [];
  const count = tall ? 17 : 9;
  for (let i = 0; i < count; i++) {
    const t = i / count,
      a = i * (tall ? 2.399 : turn / count);
    const th = tall ? 0.54 : 0.296;
    const r = tall ? 1 - 0.615 * t : 1;
    const y = tall ? 1.28 * t : 0;
    const f = (theta, d, h) => {
      pts.push(r * d * cos(a + theta), y + h, r * d * sin(a + theta));
    };
    const h = tall ? 0.165 : 0.298;
    for (const s of [-1, 1]) {
      f(0, 0.012, 0);
      f(th * s, 0.834, h * 1.46);
      f(0, 1, h);
      for (const l of [0.463, 1.07, 0.91]) {
        const c = (tall ? 0.671 + 0.742 * t : 1) * l;
        tones.push(c, c, c);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  g.computeVertexNormals();
  return g;
}

// A few thousand tapered leaves fit in a single indexed field. The roots
// share the irregular gravel surface, including the drop toward the water.
function meadow(root, slow) {
  const rand = seed(129);
  const grass = group(root);
  const pts = [],
    tones = [];
  const palette = [0x4e632d, 0x7b8d3d, 0xa79a41, 0x697946, 0x88a029].map((c) => new T.Color(c));
  const spikes = [],
    hearts = [],
    petals = [];
  function tip(x, y, z, angle, h, tone, w, reach) {
    const dx = w * cos(angle),
      dz = w * sin(angle);
    pts.push(x - dx, y, z - dz, x + dx, y, z + dz, x + sin(angle) * reach, y + h, z - cos(angle) * reach);
    for (const v of [0.31, 0.49, 1.62]) tones.push(tone.r * v, tone.g * v, tone.b * v);
  }
  const kinds = [0x6556c8, 0xa886fb, 0xd85c96, 0x7067ff, 0xe3a1ee, 0xffdda3, 0xffbd56, 0xfff9ee].map(
    (c) => new T.Color(c),
  );
  for (let j = 0; j < (slow ? 2530 : 4720); j++) {
    const x = (rand() - 0.5) * 14,
      z = (rand() - 0.57) * 13;
    if (abs(z - trail(x)) < 1.45 + noise(x * 1.85, z * 1.9) * 0.48 || Math.hypot(x, z) > 7.46) continue;
    if (x > 2.56 && z > 0.82 && x < 7.42 && z < 5.49) continue;
    const f = noise(x * 1.76, z * 1.47);
    if (f < 0.21) continue;
    if (drifts.some(([a, b, w, d]) => Math.hypot((x - a) / w, (z - b) / d) < 0.811)) continue;
    const y = slope(x, z) - 0.029;
    const quiet = 0.29 + 0.71 * clamp(abs(Math.hypot(x, z) - 3.66) / 1.42, 0, 1);
    const h = (0.084 + pow(rand(), 2) * 0.259) * (0.43 + 0.97 * f) * quiet;
    const base = palette[Math.floor(rand() * palette.length)];
    const theta = rand() * turn;
    for (let k = 0; k < 8; k++) {
      const phi = k * 2.13 + theta;
      const r = rand() * 0.134;
      tip(
        x + sin(phi) * r,
        y,
        z + cos(phi) * r,
        phi,
        h * (0.39 + rand() * 0.86),
        base,
        0.009 + 0.014 * rand(),
        0.048 + rand() * 0.138,
      );
    }
    if ((z > 1.3 && abs(x) < 1.45) || noise(x * 1.891, -z * 1.71 + 14) < 0.57 || rand() < 0.61) continue;
    const kind = Math.floor(noise(x * 1.37, z * 0.719 + 36) * 10 + rand()) % 8;
    for (let k = 0; k < 2; k++) {
      const a = rand() * turn;
      const X = x + 0.066 * sin(a),
        Z = z + 0.085 * cos(a);
      const l = h * 0.73 + (0.119 + rand() * 0.127) * quiet;
      tip(X, y, Z, a, l + 0.025, base, 0.0072, 0);
      tip(X, y, Z, a + 1.57, l + 0.025, base, 0.007, 0);
      if (kind < 5) {
        tip(X, y, Z, a + 0.8, l + 0.108, base, 0.0039, 0);
        spikes.push({
          x: X,
          y: y + l - 0.029,
          z: Z,
          w: 0.024,
          h: 0.093,
          d: 0.024,
          ay: a,
          ax: 0.14 * sin(a),
          tint: kinds[kind],
        });
      } else {
        hearts.push({ x: X, y: y + l + 0.006, z: Z, w: 0.012, h: 0.007, d: 0.012 });
        petals.push({
          x: X,
          y: y + l,
          z: Z,
          w: 0.041,
          h: 0.032,
          d: 0.041,
          ax: rand() * 0.46,
          ay: a,
          tint: kinds[kind],
        });
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  geo.computeVertexNormals();
  const mat = finish(0xffffff, 0.969, 0, { side: T.DoubleSide, vertexColors: true });
  mesh(grass, mat, geo);
  const bud = new T.IcosahedronGeometry(1);
  const paper = finish(0xffffff, 0.899, 0, { vertexColors: true, side: T.DoubleSide });
  instances(grass, flower(true), paper, spikes);
  instances(grass, bud, finish(0xff9614, 0.94, 0), hearts);
  instances(grass, flower(false), paper, petals);
  return grass;
}
function gravel(root, slow) {
  const rand = seed(698);
  const chips = [],
    boulders = [];
  const colors = [0x51474a, 0x786d6b, 0x5c504e, 0x726c63, 0x89847d, 0x544c45, 0x3b4046].map(
    (c) => new T.Color(c),
  );
  for (let i = 0; i < (slow ? 1200 : 2380); i++) {
    const west = i % 5 === 0;
    const x = west ? -5.6 - rand() * 12.76 : (rand() - 0.5) * 13,
      z = (rand() - 0.555) * 11.51;
    if (west && abs(z - trail(x)) > 4.51) continue;
    const edge = abs(z - trail(x));
    const boulder = edge > 1.92 && rand() > 0.82 && !(x > 2.56 && z > 0.82 && x < 7.42 && z < 5.49);
    const w = boulder ? 0.076 + rand() ** 2 * (west ? 0.734 : 0.337) : 0.0056 + rand() ** 4 * 0.035;
    if (edge < 1.26 && rand() < 0.34) continue;
    const h = w * (0.293 + rand() * 0.594);
    const tint = colors[(rand() * colors.length) | 0];
    (boulder ? boulders : chips).push({
      x,
      y: slope(x, z) - h * (boulder ? 0.405 : 0.031),
      z,
      w,
      h,
      d: w * (0.47 + 0.728 * rand()),
      ax: rand() * 0.68,
      ay: rand() * turn,
      az: rand() * 0.46,
      tint,
    });
  }
  const rock = finish(0xffffff, 0.95, 0.012, { flatShading: true });
  instances(root, new T.OctahedronGeometry(1), rock, chips);
  instances(root, new T.DodecahedronGeometry(1), rock, boulders, true);
  return rock;
}
const drifts = [
  [-3.61, -2.243, 1.611, 0.614],
  [-5.12, 2.743, 1.953, 0.532],
  [-8.351, 3.797, 2.037, 1.154],
  [-10.11, -1.963, 2.749, 1.182],
  [2.452, 3.6, 1.411, 0.754],
  [4.044, -2.14, 1.655, 0.744],
  [-15.47, 2.372, 3.457, 1.461],
];

// Let the last dirty ribbons of snow melt into the cuts above the pass.
// The rim of each drift sinks through the road mesh, even on steep banks.
function snowfields(parent, slow) {
  const bank = group(parent);
  const snow = finish(0xffffff, 0.83, 0.011, { vertexColors: true });
  for (const [cx, cz, w, d] of drifts) {
    const geo = new T.PlaneGeometry(w * 2.36, d * 2.6, slow ? 20 : 34, slow ? 10 : 18);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position,
      colors = [];
    const c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = cx + p.getX(i),
        z = cz + p.getZ(i);
      const n = noise(x * 3.764, z * 4.49);
      const a = 0.874 - Math.hypot((x - cx) / w, (z - cz) / d) + 0.591 * (n - 0.5);
      const height = Math.min(a - 0.041, (abs(z - trail(x)) - 1.379) * 0.851);
      const h = Math.min(0.18, 0.324 * height);
      p.setXYZ(i, x, slope(x, z) + h - 0.034 + 0.012 * noise(x * 11, z * 17), z);
      c.setRGB(0.854, 0.917, 1.0).multiplyScalar(0.463 + 0.33 * clamp(a * 2.3, 0, 1) + 0.19 * n);
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    mesh(bank, snow, geo);
  }
  batch(bank);
  bank.traverse((o) => o.layers.enable(2));
  return bank;
}

// A brown timber direction board and violet dual-sport blaze, like the
// ones on the forest trail. The board and the folded map agree on the exit.
function direction(root) {
  const x = -5.48,
    z = trail(x) - 2.013;
  const sign = group(root, x, slope(x, z) - 0.08, z);
  sign.rotation.y = 1.147;
  const grain = drawing(256, 512, (g, w, h) => {
    const r = seed(1103);
    g.fillStyle = "#735037";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1250; i++) {
      const u = r() * w,
        v = r() * h;
      g.fillStyle = i % 3 ? "#28181439" : "#ffe2bd28";
      g.fillRect(u, v, 0.48 + r() * 2, r() * h * 0.66);
    }
  });
  const post = finish(0xffffff, 0.926, 0.017, { map: grain });
  const bolt = finish(0xadb0a7, 0.422, 0.612);
  box(sign, post, 0, 0.723, 0, 0.127, 1.88, 0.116, 0.008);
  box(sign, post, 0, 1.146, 0.08, 0.932, 0.379, 0.065, 0.01);
  box(sign, post, 0, 0.929, 0.026, 0.65, 0.049, 0.114, 0.008);
  const face = drawing(768, 304, () => {});
  plane(sign, finish(0xffffff, 0.842, 0.04, { map: face }), 0, 1.146, 0.114, 0.923, 0.362);
  const blaze = drawing(192, 192, (g, w, h) => {
    g.fillStyle = "#f1e9d8";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#953d99";
    g.fillRect(5, 5, 182, 182);
    g.translate(96, 96);
    g.rotate(Math.PI / 4);
    g.fillStyle = g.strokeStyle = "#f7efe4";
    g.textAlign = "center";
    g.font = "bold 21px Arial";
    g.fillText("DUAL", 0, 53);
    g.fillText("SPORT", 0, 78);
    g.lineWidth = 7;
    for (const x of [-45, 45]) {
      g.beginPath();
      g.arc(x, 0, 18, 0, turn);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-74, -32);
    g.lineTo(14, -24);
    g.lineTo(19, -32);
    g.lineTo(45, 0);
    g.lineTo(12, -15);
    g.lineTo(-6, 8);
    g.lineTo(-45, 0);
    g.lineTo(-16, -27);
    g.moveTo(29, -34);
    g.lineTo(15, -49);
    g.lineTo(-5, -49);
    g.stroke();
  });
  box(sign, bolt, 0, 1.556, 0.068, 0.247, 0.247, 0.016, 0.007).rotation.z = Math.PI / 4;
  plane(sign, finish(0xffffff, 0.64, 0.069, { map: blaze }), 0, 1.556, 0.077, 0.246, 0.246).rotation.z =
    Math.PI / 4;
  for (const y of [1.287, 0.994]) disc(sign, bolt, 0, y, 0.114, 0.014, 0.017, 6);
  batch(sign, "trail");
  sign.traverse((o) => o.layers.enable(2));
  function pointTo(current) {
    const next = prints[(prints.findIndex((p) => p.id === current) + 1) % prints.length];
    const g = face.image.getContext("2d"),
      random = seed(5291);
    g.fillStyle = "#5d3e2e";
    g.fillRect(0, 0, 768, 304);
    for (let i = 0; i < 973; i++) {
      g.fillStyle = i % 3 ? "#331f1421" : "#ae906b1c";
      g.fillRect(random() * 768, random() * 304, random() * 504, 1.4);
    }
    g.lineJoin = "round";
    g.lineWidth = 18;
    g.strokeStyle = g.fillStyle = "#fff8df";
    g.beginPath();
    g.moveTo(43, 122);
    g.lineTo(43, 78);
    g.lineTo(92, 78);
    g.moveTo(43, 78);
    g.lineTo(124, 159);
    g.stroke();
    g.font = "bold 94px monospace";
    g.textAlign = "center";
    g.shadowColor = "#201513";
    g.shadowOffsetY = 4;
    g.shadowBlur = 4;
    g.fillText(next.title.toUpperCase(), 429, 145, 550);
    g.font = "bold 56px monospace";
    g.fillText("T R A I L", 390, 237);
    g.shadowOffsetY = g.shadowBlur = 0;
    face.needsUpdate = true;
  }
  return { sign, pointTo };
}

export function nature(scene, slow, u) {
  const root = group(scene);
  const firs = groves(root, slow, u),
    field = meadow(root, slow),
    stone = gravel(root, slow),
    snow = snowfields(root, slow);
  const { sign, pointTo } = direction(root);
  return {
    sign,
    show(id) {
      pointTo(id);
      snow.visible = id === "pass";
      firs.show(id);
      field.visible = id !== "rock";
      stone.color.setHex(id === "rock" ? 0xff8962 : 0xfff8eb);
    },
  };
}
