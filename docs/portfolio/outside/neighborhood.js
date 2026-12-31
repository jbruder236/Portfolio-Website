import * as T from "../../web/vendor/three.module.min.js";
import {
  box,
  mesh,
  group,
  plane,
  batch,
  rod,
  finish,
  luminous,
  drawing,
  extrude,
  half,
  turn,
  seed,
} from "../arcade/parts.js";

// The concrete ends precisely at the sill. Keep a single set of coordinates
// for the construction joints, tire marks and leaf shadows.
const front = -10.65,
  back = 9.65,
  span = back - front,
  width = 12;
function apronTexture(rand, leaves) {
  return drawing(960, 1624, (g, w, h) => {
    const img = g.createImageData(w, h),
      data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const b = 94 + rand() ** 2 * 43 + (rand() - 0.5) * 16;
      data[i] = b;
      data[i + 1] = b;
      data[i + 2] = b + 5;
      data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.scale(w / width, h / span);
    g.translate(width / 2, -front);
    const shade = g.createLinearGradient(-6, 0, 6, 0);
    for (const [p, c] of [
      [0, "#0c0f22ae"],
      [0.024, "#15152128"],
      [0.2, "#39313118"],
      [0.61, "#36343708"],
      [0.93, "#26213120"],
      [1, "#11172981"],
    ])
      shade.addColorStop(p, c);
    g.fillStyle = shade;
    g.fillRect(-6, front, 12, span);
    for (let i = 0; i < 113; i++) {
      const x = rand() * 12 - 6,
        z = front + rand() * span,
        b = 0.2 + rand() * 2.8;
      const m = g.createRadialGradient(x, z, 0.01, x, z, b);
      m.addColorStop(0, i % 4 === 0 ? "#e3dac615" : "#2d2a390f");
      m.addColorStop(1, "#22202700");
      g.fillStyle = m;
      g.fillRect(x - b, z - b, b * 2, b * 2);
    }
    for (let j = 0; j < 9850; j++) {
      const x = rand() * 12 - 6,
        z = front + rand() * span;
      g.fillStyle = j % 7 ? "#29253655" : "#e3d6b845";
      g.fillRect(x, z, 0.012 + rand() * 0.032, 0.01 + rand() * 0.016);
    }
    for (let i = 0; i < 38; i++) {
      let x = rand() * 13 - 6.5,
        z = Math.floor(rand() * 5) * 4.08 + front;
      const yaw = (rand() - 0.5) * 3.8;
      for (let a = 0; a < 3; a++) {
        g.strokeStyle = ["#24273592", "#30304061", "#2622354d"][a];
        g.lineWidth = 0.016 - a * 0.0039;
        g.beginPath();
        g.moveTo(x, z);
        for (let k = 0; k < 5; k++) {
          const t = yaw + rand() * 1.9 - 0.95;
          x += Math.sin(t) * 0.114;
          z += Math.cos(t) * 0.101;
          g.lineTo(x, z);
        }
        g.stroke();
      }
    }
    // Individual rubber tracks fan out as the vehicles turn onto the apron.
    for (const [x, z, dx] of [
      [-4.45, -3, 0.3],
      [-1.87, -1.5, 0.72],
      [2.4, -1.2, -0.54],
      [4.2, 5.3, 0.19],
      [-2, 6.6, 0.07],
    ]) {
      for (const s of [-1, 1])
        for (let i = 0; i < 18; i++) {
          const k = (i - 9) * 0.013 + s * 0.801;
          g.strokeStyle = "rgba(27,27,39," + (0.016 + rand() * 0.044) + ")";
          g.lineWidth = 0.015 + rand() * 0.028;
          g.beginPath();
          g.moveTo(x - dx + k + rand() * 0.11, front);
          g.quadraticCurveTo(x + k - dx * 2.1, z - (z - front) * 0.54, x + k, z + rand() * 1.4 - 0.7);
          g.stroke();
        }
    }
    for (let i = 0; i <= 5; i++) {
      const z = front + i * 4.06;
      g.fillStyle = "#18182164";
      g.fillRect(-6, z, 12, 0.023);
      g.fillStyle = "#dbd1c541";
      g.fillRect(-6, z + 0.024, 12, 0.012);
    }
    for (const x of [-2.09, 1.95]) {
      g.fillStyle = "#12152356";
      g.fillRect(x, front, 0.018, span);
      g.fillStyle = "#d7dcdd38";
      g.fillRect(x + 0.02, front, 0.012, span);
    }
    for (const [x, z, r, t] of leaves) {
      g.fillStyle = "#161424aa";
      g.beginPath();
      g.ellipse(x + 0.003, z, r * 0.51, r * 0.223, t, 0, turn);
      g.fill();
    }
    const step = g.createLinearGradient(0, 8.55, 0, back);
    step.addColorStop(0, "#261f2e00");
    step.addColorStop(1, "#22151b90");
    g.fillStyle = step;
    g.fillRect(-6, 8.55, 12, 1.14);
  });
}

// A thin, folded silhouette. Hundreds of scattered leaves share one
// draw call and the ridge catches light separately from the curled tips.
export function dryLeaves(leaves, random) {
  const geometry = new T.BufferGeometry();
  const xyz = [],
    rgb = [],
    index = [];
  const palette = [0x906237, 0xb17c44, 0x6c4231, 0xa34e26, 0xb68a4a, 0x987146].map((c) => new T.Color(c));
  for (const [x, z, size, angle] of leaves) {
    const first = xyz.length / 3;
    const a = Math.cos(angle) * size,
      b = Math.sin(angle) * size;
    const c = palette[Math.floor(random() * palette.length)];
    const rise = 0.047 + random() * 0.1;
    for (const [u, v, h, light] of [
      [-0.55, 0, 0.076, 0.77],
      [-0.16, -0.201, 0, 0.82],
      [-0.13, 0, 0.043, 1.12],
      [-0.18, 0.182, 0.013, 1],
      [0.207, -0.153, 0.013, 0.8],
      [0.198, 0.181, 0.036, 1],
      [0.221, 0, 0.062, 1.11],
      [0.54, 0, rise, 0.92],
    ]) {
      xyz.push(x + u * a - v * b, 0.004 + h * size, z + u * b + v * a);
      rgb.push(c.r * light, c.g * light, c.b * light);
    }
    for (const i of [0, 2, 1, 0, 3, 2, 2, 4, 1, 2, 6, 4, 3, 6, 2, 3, 5, 6, 6, 7, 4, 5, 7, 6])
      index.push(first + i);
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// Project broad contact shadows into the grass below the houses, trees
// and fence, well beyond the range of the close-up vehicle shadow camera.
function lawns() {
  const rand = seed(7123);
  const map = drawing(768, 768, (g, w, h) => {
    g.fillStyle = "#38473f";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = i % 2 ? "#161a2536" : "#8880521f";
      g.fillRect(rand() * w, rand() * h, 1 + 2 * rand(), 1.73);
    }
    g.translate(w / 2, h / 2);
    g.scale(w / 86, h / 86);
    function pool(x, z, rx, rz, color) {
      g.save();
      g.translate(x, z);
      g.scale(rx, rz);
      const m = g.createRadialGradient(0, 0, 0.01, 0, 0, 1);
      m.addColorStop(0, color);
      m.addColorStop(1, "#1a172900");
      g.fillStyle = m;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    for (let i = -2; i <= 2; i++) pool(i * 14.55 - 5.7, -23.5, 9.3, 6.6, "#0f1121f9");
    for (const x of [-28, -16.4, -13.95, -7.19, 8.15, 13.65, 18.19, 26])
      pool(x, -18.6, 2.4, 1.7, "#0b0c169e");
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) pool(s * 16.9, 11.69 - i * 9.25, 6.8, 10, "#10131edf");
      pool(s * 6.82, -0.419, 1.45, 19, "#0d0f1ec3");
      for (const [x, z] of [
        [9.47, -8.42],
        [10.36, 1.397],
        [9.97, 10.13],
      ])
        pool(s * x, z, 3.4, 2.45, "#131320cc");
      for (let i = 0; i < 30; i++)
        pool((-4 + i * 0.77) * s, (rand() - 0.5) * 37, 1.3 + rand() * 2, 1.7, "#19182431");
    }
  });
  return finish(0xffffff, 0.94, 0, { map });
}
export function pavement(world) {
  const rand = seed(481);
  const leaves = Array.from({ length: 435 }, () => [
    (rand() > 0.5 ? -1 : 1) * (5.872 - rand() ** 3 * 5.872),
    rand() * 18.46 - 9.88,
    0.052 + rand() * 0.104,
    rand() * turn,
  ]);
  const litter = mesh(
    world,
    finish(0xffffff, 0.91, 0.02, { vertexColors: true, side: T.DoubleSide }),
    dryLeaves(leaves, rand),
  );
  litter.castShadow = false;
  const map = apronTexture(rand, leaves);
  const apron = plane(
    world,
    finish(0xdddce5, 0.79, 0.015, { map, bumpMap: map, bumpScale: 0.018 }),
    0,
    0,
    (front + back) * 0.5,
    width,
    span,
  );
  apron.rotation.x = -half;
  const edge = group(world);
  const road = finish(0x343441, 0.91),
    curb = finish(0x868491, 0.87),
    grass = lawns();
  box(edge, road, 0, -0.088, -13.5, 80, 0.12, 5.74);
  plane(edge, grass, 0, -0.066, 0, 86, 86).rotation.x = -half;
  box(edge, curb, 0, -0.037, front, 12, 0.064, 0.133);
  for (const s of [-1, 1]) {
    box(edge, curb, 6 * s, 0.016, -0.407, 0.18, 0.112, 19.92);
    box(edge, curb, 19 * s, -0.019, -10.6, 25.9, 0.148, 1.22);
    box(edge, curb, 6.59 * s, -0.013, 8.591, 1.123, 0.112, 2.172);
  }
  box(edge, curb, 0, -0.029, -16.48, 69, 0.126, 0.804);
  batch(edge);
}

// Six panes share a strip of backgrounds. A few have light falling through
// shades or past a lamp. The mullions, reveals and sills are real geometry.
export function panes() {
  const map = drawing(1152, 256, (g) => {
    for (let i = 0; i < 6; i++) {
      g.save();
      g.translate(192 * i, 0);
      g.beginPath();
      g.rect(0, 0, 192, 256);
      g.clip();
      const night = i === 5;
      const light = g.createRadialGradient(i % 2 ? 119 : 67, i % 2 ? 127 : 167, 2, 99, 150, 205);
      const tones = [
        ["#fff6d4", "#ffc380", "#c06441", "#462439"],
        ["#fff5d8", "#ffd89c", "#dd9264", "#68444d"],
        ["#ffc778", "#e5884b", "#904342", "#241d32"],
        ["#efb97a", "#d99062", "#ab6144", "#3e2437"],
        ["#696175", "#43476b", "#222837", "#141729"],
        ["#302736", "#202439", "#1f2534", "#111528"],
      ][i];
      for (let j = 0; j < 4; j++) light.addColorStop([0, 0.31, 0.62, 1][j], tones[j]);
      g.fillStyle = light;
      g.fillRect(0, 0, 192, 256);
      if (i <= 2 || night) {
        for (let s of [-1, 1]) {
          g.save();
          g.translate(s === 1 ? 0 : 192, 0);
          g.scale(s, 1);
          for (let j = 0; j < 9; j++) {
            g.fillStyle = j % 2 === 0 ? "#54253834" : "#42233a24";
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(7 + j * 8, 0);
            g.quadraticCurveTo(6 + j * 2, 195, 8 + j * 5, 259);
            g.lineTo(0, 259);
            g.fill();
          }
          g.restore();
        }
      }
      if (i === 0) {
        g.fillStyle = "#77413c";
        g.fillRect(0, 225, 192, 32);
        g.fillRect(67, 178, 6, 59);
        g.fillRect(39, 220, 59, 6);
        g.fillStyle = "#ffebbf";
        g.beginPath();
        g.moveTo(47, 135);
        g.lineTo(94, 135);
        g.lineTo(111, 181);
        g.lineTo(32, 181);
        g.fill();
      }
      if (i === 1 || i === 3 || i === 4) {
        for (let y = 0; y < [0, 67, 0, 269, 103][i]; y += 11) {
          g.fillStyle = i === 4 ? "#1d182885" : "#461f3165";
          g.fillRect(0, y, 192, 8);
          g.fillStyle = "#eac79437";
          g.fillRect(0, y + 8, 192, 2);
        }
      }
      const glint = g.createLinearGradient(0, 0, 0, 256);
      glint.addColorStop(0, "#7593cd4d");
      glint.addColorStop(0.51, "#ba957b20");
      glint.addColorStop(0.53, "#15172b39");
      glint.addColorStop(1, "#120f220c");
      g.fillStyle = glint;
      g.fillRect(0, 0, 192, 256);
      g.restore();
    }
  });
  const glass = luminous(0xffffff, { map, toneMapped: false });
  return (wall, x, y, z, w, h, t) => {
    const p = plane(wall, glass, x, y, z, w, h);
    const { uv } = p.geometry.attributes;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (t + 0.018 + 0.964 * uv.getX(i)) / 6, 0.01 + 0.98 * uv.getY(i));
    return p;
  };
}

function clapboards() {
  const map = drawing(192, 512, (g, w, h) => {
    for (let j = 0; j < 32; j++) {
      const y = (j * h) / 32;
      const grad = g.createLinearGradient(0, y, 0, y + 16);
      grad.addColorStop(0, "#808089");
      grad.addColorStop(0.18, "#babac9");
      grad.addColorStop(0.77, "#dedde0");
      grad.addColorStop(1, "#fbf9ee");
      g.fillStyle = grad;
      g.fillRect(0, y, w, 16);
    }
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "#15152c9f");
    shade.addColorStop(0.16, "#2b254203");
    shade.addColorStop(0.78, "#241e3507");
    shade.addColorStop(1, "#141326a0");
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
  });
  return [0x65708a, 0x806b62, 0x56636e, 0x857f70, 0x646f61].map((c) => finish(c, 0.86, 0.03, { map }));
}

export function houses(scene, lights) {
  const rand = seed(1210);
  const block = group(scene);
  const walls = clapboards();
  const trim = finish(0xb2aba2, 0.71),
    cool = finish(0x323340, 0.85),
    roof = finish(0x232333, 0.88),
    brick = finish(0x674640, 0.82),
    stone = finish(0x5f616c, 0.94);
  const sconce = luminous(0xffd49e);
  const foliage = [0x243d39, 0x1f3538, 0x37483c].map((c) => finish(c, 0.92));
  function cottage(x, z, a, s, i) {
    const home = group(block, x, 0, z);
    const plank = walls[i % walls.length];
    home.rotation.y = a;
    home.scale.set(s * (i % 4 === 2 ? 0.93 : 1), s, s);
    const floors = [2, 2, 1, 2, 1, 2, 1, 2, 1, 2, 2][i],
      height = 0.44 + floors * 2.61;
    const slope = [0.48, 0.56, 0.42, 0.43][i % 4];
    const peak = height + 3 * slope;
    box(home, plank, 0, height * 0.5, 0, 8.95, height, 6);
    box(home, stone, 0, 0.089, 0, 9.047, 0.464, 6.105);
    const gable = extrude(
      home,
      plank,
      [
        [-3, height - 0.04],
        [0, peak],
        [3, height - 0.04],
      ],
      8.95,
    );
    gable.rotation.y = half;
    for (const sign of [-1, 1]) {
      box(home, trim, sign * 4.465, height * 0.5, 3.023, 0.145, height, 0.108);
      const shingle = box(
        home,
        roof,
        0,
        peak - 1.731 * slope + 0.076,
        sign * 1.731,
        9.58,
        0.187,
        3.564 * Math.hypot(1, slope),
      );
      shingle.rotation.x = sign * Math.atan(slope);
      box(home, cool, 0, height - 0.437 * slope, sign * 3.471, 9.63, 0.224, 0.132);
      box(home, trim, 0, height - 0.452 * slope, sign * 3.524, 9.643, 0.104, 0.062);
      for (const side of [-1, 1])
        box(
          home,
          trim,
          side * 4.785,
          peak - 1.731 * slope,
          sign * 1.731,
          0.074,
          0.181,
          3.524 * Math.hypot(1, slope),
        ).rotation.x = shingle.rotation.x;
      const end = group(home, sign * 4.472, 0, 0);
      end.rotation.y = sign * half;
      box(end, cool, 0, height + 0.323, 0, 0.76, 0.568, 0.117);
      for (let j = 0; j < 4; j++) box(end, plank, 0, height + 0.145 + 0.104 * j, 0.059, 0.66, 0.064, 0.069);
      for (let j = 0; j < floors; j++)
        for (const k of [-1, 1]) {
          const y = 1.79 + 2.53 * j;
          box(end, trim, k * 1.49, y, 0.036, 1.11, 1.593, 0.113);
          lights(end, k * 1.49, y, 0.101, 0.946, 1.419, rand() < 0.34 ? 3 : 5);
          box(end, cool, k * 1.49, y, 0.119, 0.968, 0.064, 0.053);
        }
    }
    const chimney = (i % 2 ? 1 : -1) * 2.971;
    box(home, brick, chimney, peak - 0.522, -0.83, 0.68, 2.093, 0.744);
    box(home, stone, chimney, peak + 0.558, -0.83, 0.774, 0.093, 0.84);
    box(home, cool, chimney, peak + 0.682, -0.83, 0.42, 0.162, 0.303);
    const door = [-1, 0, 1, 0, -1][i % 5] * 1.667;
    for (let level = 0; level < floors; level++)
      for (let j = -2; j <= 2; j++) {
        const x = j * 1.667,
          y = level * 2.57 + 1.746;
        if (x === door && !level) continue;
        box(home, trim, x, y, 3.079, 1.166, 1.667, 0.171);
        const pane = rand() < 0.5 ? Math.floor(rand() * 4) : 4 + Math.floor(rand() * 2);
        lights(home, x, y, 3.173, 1.008, 1.492, pane);
        const bars = i % 2 ? cool : trim;
        if (i % 3 !== 2) box(home, bars, x, y, 3.195, 0.041, 1.483, 0.034);
        box(home, bars, x, y + 0.067, 3.195, 1.026, 0.071, 0.045);
        box(home, trim, x, y - 0.827, 3.118, 1.276, 0.078, 0.269);
        if (i % 3 === 1)
          for (const f of [-1, 1]) box(home, cool, x + f * 0.681, y, 3.082, 0.168, 1.598, 0.129);
      }
    const face = group(home, door, 0, 3);
    box(face, trim, 0, 1.465, 0.078, 1.304, 2.397, 0.18);
    box(face, i % 3 ? cool : brick, 0, 1.441, 0.186, 1.083, 2.287, 0.093);
    lights(face, 0, 2.038, 0.239, 0.757, 0.616, i % 2 ? 3 : 0);
    for (const sign of [-1, 1]) box(face, plank, 0.219 * sign, 0.942, 0.239, 0.294, 0.896, 0.023);
    box(face, cool, 0.819, 2, 0.167, 0.211, 0.447, 0.293);
    box(face, sconce, 0.819, 2.017, 0.277, 0.172, 0.31, 0.173);
    const cover = i % 3 === 2 ? 4.84 : 2.4;
    box(face, stone, 0, 0.152, 0.773, cover, 0.409, 1.609);
    box(face, stone, 0, 0.047, 1.69, 1.99, 0.249, 0.379);
    box(face, roof, 0, 2.925, 0.781, cover + 0.22, 0.16, 2.049).rotation.x = 0.211;
    box(face, trim, 0, 2.661, 1.779, cover + 0.2, 0.172, 0.144);
    for (const f of [-1, 1]) {
      box(face, trim, f * (cover * 0.5 - 0.128), 1.486, 1.342, 0.119, 2.412, 0.118);
      box(face, cool, f * (cover * 0.5 - 0.128), 0.718, 1.342, 0.235, 0.771, 0.219);
    }
    if (a === 0) {
      const len = (-16.86 - z) / s - 4.868;
      box(face, stone, 0, -0.042, 1.859 + len * 0.5, 1.61, 0.109, len);
    }
    for (let j = -5; j <= 5; j++) {
      if (Math.abs(j * 0.78 - door) < cover * 0.5 + 0.29) continue;
      const h = 0.38 + rand() * 0.45;
      const b = mesh(
        home,
        foliage[Math.floor(rand() * foliage.length)],
        new T.IcosahedronGeometry(1, 1),
        j * 0.78,
        0.116,
        3.51 + rand() * 0.28,
      );
      b.scale.set(0.56, h, 0.568);
      b.rotation.y = rand() * turn;
    }
  }
  for (let i = 0; i < 5; i++)
    cottage(-5.69 + (i - 2) * 14.55, -24.4 - rand() * 2.5, 0, 0.86 + rand() * 0.181, i);
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      cottage(s * 17.96, 11.69 - i * 9.25, -s * half, 0.819 + rand() * 0.072, 5 + i + (s === 1 ? 3 : 0));
  batch(block);
  // Each house is well beyond the active vehicle's shadow frustum. Keep
  // that pass reserved for tools, tires and the cable on the driveway.
  for (const o of block.children) o.castShadow = false;
}
