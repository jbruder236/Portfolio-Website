import * as T from "../../web/vendor/three.module.min.js";
import { drawing, finish, group, mesh, seed, turn } from "../arcade/parts.js";
import { air } from "./sky.js";
import { height, noise, slope } from "./terrain.js";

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
    if ((z < -3.66 && abs(x) < 4.96) || abs(z) < 1.56 || (x > 2.933 && z > 0 && z < 5.89)) continue;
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
    if (abs(z - 0.273) < 1.55 + noise(x * 1.85, z * 1.9) * 0.48 || Math.hypot(x, z) > 7.46) continue;
    if (x > 2.94 && z > 1.47 && x < 6.53 && z < 5.74) continue;
    const f = noise(x * 1.76, z * 1.47);
    if (f < 0.21) continue;
    const y = slope(x, z) - 0.029;
    const h = (0.07 + pow(rand(), 2) * 0.327) * (0.47 + 0.94 * f);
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
      const l = h * 0.61 + 0.165 + rand() * 0.163;
      tip(X, y, Z, a, l + 0.025, base, 0.0072, 0);
      tip(X, y, Z, a + 1.57, l + 0.025, base, 0.007, 0);
      if (kind < 5) {
        for (let s = 0; s < 4; s++) {
          const w = 0.026 - s * 0.0043;
          spikes.push({
            x: X,
            y: y + l + s * 0.031,
            z: Z,
            w,
            h: 0.038,
            d: w,
            ax: 0.43,
            ay: a + s,
            tint: kinds[kind].clone().multiplyScalar(0.91 + 0.29 * s),
          });
        }
      } else {
        hearts.push({ x: X, y: y + l + 0.007, z: Z, w: 0.014, h: 0.013, d: 0.014 });
        petals.push({
          x: X,
          y: y + l,
          z: Z,
          w: 0.038,
          h: 0.011,
          d: 0.038,
          ax: rand() * 0.41,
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
  const paper = finish(0xffffff, 0.899, 0);
  instances(grass, bud, paper, spikes);
  instances(grass, bud, finish(0xff9614, 0.94, 0), hearts);
  instances(grass, bud, paper, petals);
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
    const x = (rand() - 0.5) * 13,
      z = (rand() - 0.555) * 11.51;
    const edge = abs(z - 0.265);
    const boulder = edge > 1.92 && rand() > 0.82 && !(x > 2.94 && z > 1.47 && x < 6.53 && z < 5.74);
    const w = boulder ? 0.099 + rand() ** 2 * 0.361 : 0.0056 + rand() ** 4 * 0.035;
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
export function nature(scene, slow, u) {
  const root = group(scene);
  const firs = groves(root, slow, u),
    field = meadow(root, slow),
    stone = gravel(root, slow);
  return {
    show(id) {
      firs.show(id);
      field.visible = id !== "rock";
      stone.color.setHex(id === "rock" ? 0xff8962 : 0xfff8eb);
    },
  };
}
