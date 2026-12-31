// Procedural terrain, clouds and tree line, shared
// by the driving cameras. The sun direction matches the track shadows.
import * as T from "../../web/vendor/three.module.min.js";
import { capeDeck } from "./circuit.js";
import { fir } from "../fir.js";
import { visibleRuns } from "../../web/visible.js";
import { drawing, seed, turn, group, mesh, half, vec } from "./parts.js";

const { smoothstep, lerp, clamp } = T.MathUtils;
const palettes = {
  ridge: {
    sun: vec(0.623, 0.411, 0.755),
    haze: [252, 226, 182],
    high: [85, 154, 211],
    deep: [30, 67, 138],
    cloud: [255, 250, 239],
    lawn: 0xd5b269,
    stone: 0x99704b,
    seed: 4201,
    landSeed: 2550288489,
    groveSeed: 2014007401,
  },
  hills: {
    sun: vec(0.38, 0.263, -0.92),
    haze: [252, 179, 151],
    high: [144, 160, 211],
    deep: [48, 62, 128],
    cloud: [255, 209, 188],
    lawn: 0x879d52,
    stone: 0x574452,
    seed: 7552,
    landSeed: 1604935040,
    groveSeed: 1582194048,
  },
  cape: {
    sun: vec(-0.427, 0.374, -0.831),
    haze: [214, 224, 233],
    high: [94, 158, 199],
    deep: [37, 74, 121],
    cloud: [252, 243, 224],
    lawn: 0x638952,
    stone: 0x46566a,
    seed: 737291,
    landSeed: 4119822347,
    groveSeed: 1268809739,
  },
};

export function noise(size, rnd) {
  const samples = Float32Array.from({ length: size * size }, rnd);
  function read(x, y) {
    return samples[(x & (size - 1)) + (y & (size - 1)) * size];
  }
  return (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = smoothstep(x - i, 0, 1),
      v = smoothstep(y - j, 0, 1);
    return lerp(lerp(read(i, j), read(i + 1, j), u), lerp(read(i, j + 1), read(i + 1, j + 1), u), v);
  };
}

// The garage softboxes would leave white rectangles on the roof all lap.
// Instead reflect the course sky, a broken treeline and the sun in the
// bodywork. Three prefilters this small HDR panorama once per track.
function horizonLight({ sun, deep, high, haze, seed: key }) {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4);
  const field = noise(256, seed(key + 4));
  for (let i = 0; i < w; i++) {
    const a = (i / w - 0.5) * turn;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const trees = 0.01 + field(i / 8, 0) * 0.13 + field(i, 12) * 0.058;
    const hills = 0.08 + field(i / 32, 0) * 0.28;
    for (let j = 0; j < h; j++) {
      const el = (j / h - 0.5) * Math.PI,
        y = Math.sin(el);
      const dot = (dx * sun.x + dz * sun.z) * Math.cos(el) + y * sun.y;
      const highlight = Math.pow(Math.max(0, dot), 128) * 1.9 + Math.pow(Math.max(0, dot), 900) * 4.4;
      const k = 4 * (j * w + i);
      for (let n = 0; n < 3; n++) {
        const shade =
          lerp(lerp(haze[n], high[n], smoothstep(y, 0, 0.32)), deep[n], smoothstep(y, 0.32, 1)) / 255;
        const skylight = shade * shade * 1.55 + highlight * (1 - n * 0.16);
        data[k + n] =
          y < -0.06
            ? 0.11 + 0.042 * (1 + y)
            : y < trees
              ? 0.071 + 0.045 * field(i / 7, j / 8)
              : y < hills
                ? 0.25 + 0.085 * n
                : skylight;
      }
      data[k + 3] = 1;
    }
  }
  const env = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  env.mapping = T.EquirectangularReflectionMapping;
  env.needsUpdate = true;
  return env;
}

// Prebake the same sky to an equirectangular map for CPU rasterizers.
function skyMap({ sun, haze: rim, high, deep, cloud: fluff }) {
  return drawing(1536, 768, (c, w, h) => {
    const seedNoise = noise(128, seed(28));
    const pixels = c.createImageData(w, h);
    for (let j = 0; j < h; j++) {
      const y = Math.max(0, Math.cos((j * Math.PI) / h)),
        a = Math.sin((j * Math.PI) / h);
      for (let i = 0; i < w; i++) {
        const x = -a * Math.cos((i * turn) / w),
          z = a * Math.sin((i * turn) / w);
        const d = Math.sqrt((x - sun.x) ** 2 + (y - sun.y) ** 2 + (z - sun.z) ** 2);
        const ray = Math.exp(-d * 4.83),
          u = (x * 5) / (y + 0.033),
          v = (z * 11) / (y + 0.033);
        const cloud =
          0.54 * seedNoise(u, v) + 0.28 * seedNoise(u * 2, v * 2) + 0.18 * seedNoise(u * 5, v * 5);
        const haze =
          smoothstep(cloud, 0.48, 0.76) * smoothstep(y, 0, 0.21) * (1 - smoothstep(y, 0.27, 0.8)) * 0.56;
        const t = smoothstep(y, 0, 0.91),
          fade = smoothstep(y, 0, 0.388);
        const k = 4 * (i + w * j);
        for (let j = 0; j < 3; j++) {
          const gradient = lerp(lerp(rim[j], high[j], fade), deep[j], t);
          pixels.data[k + j] =
            d < 0.016
              ? j === 2
                ? 226
                : 255
              : lerp(gradient, fluff[j], haze) +
                ray * (j === 0 ? 142 : j === 1 ? 82 : 29) +
                Math.exp(-d * 35) * (j === 0 ? 165 : j === 1 ? 127 : 66);
        }
        pixels.data[k + 3] = 255;
      }
    }
    c.putImageData(pixels, 0, 0);
  });
}
function atmosphere(parent, software, palette, circuit) {
  const { sun } = palette;
  const rnd = seed(1721);
  const map = drawing(
    256,
    256,
    (c, w, h) => {
      const pixels = c.createImageData(w, h);
      for (let i = 0; i < pixels.data.length; i += 4)
        pixels.data.set([rnd() * 255, rnd() * 255, rnd() * 255, 255], i);
      c.putImageData(pixels, 0, 0);
    },
    2,
  );
  map.colorSpace = T.NoColorSpace;
  const shader = { sun: { value: sun }, grain: { value: map } };
  for (const key of ["haze", "high", "deep", "cloud"]) {
    shader[key + "Tone"] = { value: vec(...palette[key]).multiplyScalar(1 / 255) };
  }
  const vertexShader = `
    varying vec3 world;
    void main() {
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }
  `;
  const sky = mesh(
    parent,
    new T.ShaderMaterial({
      uniforms: shader,
      vertexShader,
      side: T.BackSide,
      depthWrite: false,
      fragmentShader: `
      uniform vec3 sun,hazeTone,highTone,deepTone,cloudTone;
      uniform sampler2D grain;
      varying vec3 world;
      void main(){
        vec3 dir=normalize(world-cameraPosition);
        float h=max(0.,dir.y);
        float mu=dot(sun,dir);
        float d=length(sun-dir);
        float warm=pow(max(mu,0.),4.);
        vec3 horizon=mix(hazeTone,vec3(1.,.79,.57),warm*.65);
        vec3 sky=mix(horizon,highTone,smoothstep(.0,.415,h));
        sky=mix(sky,deepTone,smoothstep(.253,.921,h));
        // Long, broken cirrus at different depths.
        vec2 q=dir.xz/(.024+h)*vec2(.012,.023);
        float a=texture2D(grain,q).r*.54+texture2D(grain,q*2.06).g*.26
          +texture2D(grain,q*5.18).b*.14+texture2D(grain,q*9.1).r*.06;
        float cover=smoothstep(.468,.698,a)*smoothstep(.025,.19,h)*(1.-smoothstep(.35,.85,h));
        vec3 cloud=mix(cloudTone,.67*cloudTone+.08,smoothstep(.58,.92,a));
        sky=mix(sky,cloud,.64*cover);
        // Let the halo fall across the cloud bank around a small, sharp core.
        sky+=vec3(.301,.125,.033)*exp(-d*3.2)+vec3(.26,.335,.153)*exp(-d*10.);
        sky+=vec3(.612,.438,.225)*exp(-d*34.);
        sky=mix(sky,vec3(1.,.946,.816),.618*(1.-smoothstep(.0,.098,d)));
        sky=mix(sky,vec3(1.,1.,.971),1.-smoothstep(.013,.016,d));
        gl_FragColor=vec4(sky,1.);
      }`,
    }),
    new T.SphereGeometry(1780, 40, 16),
  );
  if (software)
    sky.material = new T.MeshBasicMaterial({
      map: skyMap(palette),
      fog: false,
      side: T.BackSide,
      depthWrite: false,
    });
  sky.frustumCulled = false;
  sky.renderOrder = 5;
  if (circuit.id === "ridge") return sky;
  const sea = mesh(
    parent,
    new T.ShaderMaterial({
      uniforms: shader,
      vertexShader,
      fragmentShader: `
      uniform vec3 sun;uniform sampler2D grain; varying vec3 world;
      void main(){
        vec3 dir=normalize(world-cameraPosition);
        float far=length(world-cameraPosition);
        vec2 n=texture2D(grain,world.xz*vec2(.002,.023)).rg-.5;
        vec3 reflected=reflect(dir,normalize(vec3(n.x*.12,1.,n.y*.22)));
        float sunPath=pow(max(0.,dot(sun,reflected)),188.);
        vec3 blue=mix(vec3(.116,.337,.398),vec3(.489,.636,.725),smoothstep(.18,1.,reflected.y));
        blue+=vec3(.61,.408,.16)*sunPath;
        blue+=.116*n.x+.041*n.y;
        gl_FragColor=vec4(mix(blue,vec3(.594,.718,.799),smoothstep(38.,608.,far)),1.);
      }`,
    }),
    new T.PlaneGeometry(3200, 3200),
    circuit.bounds.x.mid,
    circuit.id === "hills" ? 6 : 0.2,
    circuit.bounds.z.mid,
  );
  sea.rotation.x = -half;
  return sky;
}

// Layered ridges with continuous circumferential noise. Each row climbs
// the slope towards the skyline. Adjacent rows form real gullies that turn
// into the light as the player crosses the valley.
function ridges(parent, rnd, software, { bounds, id }, sun) {
  const horizon = Math.hypot(bounds.x.span, bounds.z.span) / 2;
  const golden = id === "ridge",
    coast = id === "cape";
  const tone = golden
    ? [0x8e6f4d, 0x6b5d63, 0x626f87]
    : coast
      ? [0x254252, 0x364160, 0x647898]
      : [0x1d3736, 0x3b4158, 0x6d6393];
  const sky = new T.Color(golden ? 0xf5cd9b : coast ? 0xcde2ee : 0xdfb4bf);
  const snow = new T.Color(coast ? 0xf7f7f4 : 0xffe1d1);
  const mist = new T.Color(golden ? 0xe2ccae : coast ? 0xb7cfe3 : 0xd8bfd2);
  const field = noise(128, rnd);
  for (let k = 0; k < 3; k++) {
    const depth = software ? 6 : 12,
      count = software ? 331 : 624;
    const g = new T.PlaneGeometry(1, 1, depth, count);
    const { position: p, uv } = g.attributes;
    const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
    const base = new T.Color(tone[k]),
      c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const t = uv.getX(i),
        a = uv.getY(i) * turn,
        s = Math.sin(a),
        f = Math.cos(a);
      const fold = (scale, spread = 0) =>
        field(s * scale + k * 41 + spread * t, f * scale + spread * (1 - t) + k * 13);
      const spine = (scale, shift) => 1 - Math.abs(2 * fold(scale, shift) - 1);
      const point =
        0.526 * fold(4) +
        0.269 * fold(9) +
        0.126 * fold(19, 0.79) +
        0.064 * fold(46, 1.37) +
        0.023 * fold(117, 4.619);
      const face = spine(14, 1.437) * 0.524 + spine(29, 1.827) * 0.33 + spine(70, 5.32) * 0.146;
      const r = horizon + 191 + k * 177 + (t - 1) * 197 + 88 * fold(6, 0.49) + 13 * (face - 0.5);
      const opening = coast ? 1 - smoothstep(Math.cos(a - 0.116), 0.29, 0.831) : 1;
      const rise = golden ? 0.7 : coast ? 1.113 : 1.04;
      const summit = k === 2 && !golden ? 67 * Math.pow(Math.max(0, Math.cos((a + 1.54) * 3)), 4) : 0;
      const peak =
        rise * (20 + 30 * k + 156 * point + 32 * Math.cos(a * 4 + k * 7) + 24 * fold(3, 0) + summit);
      const flutes = (face - 0.5) * (golden ? 13 : 27) * (1.24 - 0.874 * t);
      const edge = coast ? 0.12 + 0.88 * opening : 1;
      const y = -39 + (42 + (peak - 29 + flutes) * edge) * t ** 0.867;
      p.setXYZ(i, bounds.x.mid + s * r, y, bounds.z.mid + f * r);
    }
    g.computeVertexNormals();
    const normal = g.attributes.normal,
      n = vec(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      const t = uv.getX(i),
        x = p.getX(i),
        z = p.getZ(i),
        y = p.getY(i);
      const grain = field(x * 0.044, z * 0.047);
      n.fromBufferAttribute(normal, i);
      const dot = n.dot(sun);
      const lee = smoothstep(dot, -0.658, 0.5);
      const rim = Math.pow(
        Math.max(0, Math.sin(uv.getY(i) * turn) * sun.x + Math.cos(uv.getY(i) * turn) * sun.z),
        6,
      );
      const ice = smoothstep(y + grain * 53 + n.y * 66, coast ? 278 : 321, coast ? 302 : 343);
      c.copy(base);
      if (!golden) c.lerp(snow, ice * (0.41 + 0.4 * grain));
      c.multiplyScalar(0.294 + 0.929 * lee + grain * 0.359);
      c.r *= 0.861 + lee * 0.258;
      c.b *= 1.23 - lee * 0.491;
      // More aerial perspective in the low valleys than on the sunlit crests.
      c.lerp(sky, 0.081 + k * 0.117 + 0.189 * (1 - t) ** 1.67 + rim * 0.123);
      // Match the hazy distance of the foreground before rising into clear air.
      c.lerp(mist, (coast ? 0.24 : 0.63) * (1 - smoothstep(y, 28, 118)));
      tint.setXYZ(i, c.r, c.g, c.b);
    }
    g.setAttribute("color", tint);
    g.userData.select = visibleRuns(g, depth * 2 * 23);
    mesh(parent, [new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })], g);
  }
}

export function terrainRuns(g) {
  const { widthSegments: w, heightSegments: h } = g.parameters;
  const index = g.index.array;
  const ordered = index.slice();
  const tile = 24;
  let cursor = 0;
  for (let y = 0; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      const left = y % (tile * 2) === 0 ? x : Math.max(0, w - x - tile);
      const right = y % (tile * 2) === 0 ? Math.min(x + tile, w) : w - x;
      for (let row = y; row < Math.min(h, y + tile); row++) {
        const chunk = index.subarray((row * w + left) * 6, (row * w + right) * 6);
        ordered.set(chunk, cursor);
        cursor += chunk.length;
      }
    }
  }
  index.set(ordered);
  g.userData.select = visibleRuns(g, tile * tile * 2);
}

// Grade is blended outwards from the road prism. Lower the shelf at the
// causeway and bridge, so the water does not intersect the track surface.
export function terrainGrid({ bounds, mapPoints, id }, software) {
  const palette = palettes[id];
  const rough = noise(256, seed(palette.landSeed));
  const width = bounds.x.span + 330,
    depth = bounds.z.span + 330;
  const spacing = software ? 9 : 5.1;
  const g = new T.PlaneGeometry(width, depth, Math.ceil(width / spacing), Math.ceil(depth / spacing));
  const { position: p } = g.attributes;
  const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const rock = new T.Color(palette.stone),
    lawn = new T.Color(palette.lawn),
    sand = new T.Color(0xc8a782);
  // Every cell must include the same neighbours within the grading radius.
  // A hard switch to the nearest road created cliffs between adjacent turns
  // and across cells at different elevations. Blend their grades continuously.
  const radius = 169,
    radius2 = radius * radius;
  const buckets = new Map();
  const cell = (v) => Math.floor(v / 48);
  const key = (i, j) => i * 100 + j;
  for (const p of mapPoints) {
    const point = { ...p, dx: Math.sin(p.yaw), dz: Math.cos(p.yaw) };
    for (let i = cell(p.x - radius); i <= cell(p.x + radius); i++)
      for (let j = cell(p.z - radius); j <= cell(p.z + radius); j++) {
        const k = key(i, j);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(point);
      }
  }
  function sample(x, z) {
    let nearest = radius2,
      at,
      rise = 0,
      total = 0;
    for (const v of buckets.get(key(cell(x), cell(z))) || []) {
      const dx = x - v.x,
        dz = z - v.z;
      const d = dx * dx + dz * dz;
      if (d >= radius2) continue;
      if (d < nearest) {
        nearest = d;
        at = v;
      }
      const k = (radius2 - d) / (d + 144),
        weight = k * k * k;
      total += weight;
      rise += weight * (v.y + v.bank * clamp(dz * v.dx - dx * v.dz, -24, 24));
    }
    const dist = Math.sqrt(nearest);
    let grade = lerp(bounds.y.mid, total ? rise / total : bounds.y.mid, 1 - smoothstep(dist, 81, 161));
    if (dist < 40) {
      const dx = x - at.x,
        dz = z - at.z;
      const local = at.y + at.slope * (dx * at.dx + dz * at.dz) + at.bank * (dz * at.dx - dx * at.dz);
      grade = lerp(local, grade, smoothstep(dist, 13, 40));
    }
    const u = rough(x * 0.018, z * 0.018),
      v = rough(x * 0.085, z * 0.085);
    const coast = Math.min(x + 18, 632 - x, 266 + z, 352 - z);
    const edge = smoothstep(coast + u * 27, -17, 51);
    const sound = smoothstep(z - 245 - Math.abs(x - 420) * 0.27, 0, 42);
    const ridge = rough(x * 0.007, z * 0.007);
    const island = grade - 5 + (u - 0.43) * 31 + v * 4 + 48 * Math.max(0, ridge - 0.49);
    let base = lerp(-31, island, edge * (1 - sound));
    if (id !== "cape") {
      const hills = rough(x * 0.0037, z * 0.0037);
      base = 8 + 47 * hills * hills + 43 * ridge * ridge + 12 * u + 2.4 * v;
      if (id === "hills") {
        const lake = Math.hypot((x + 273) / 211, (z - 243) / 105);
        base = lerp(1, base, smoothstep(lake + u * 0.2, 0.87, 1.36));
      } else {
        // Low infield between the hairpin and turn four.
        const bowl = Math.hypot((x - 421) / 284, (z + 90) / 151);
        base = lerp(7 + u * 1.7, base, smoothstep(bowl, 0.77, 1.18));
      }
    }
    const shelf = grade - 1.1;
    const apron = (1 - smoothstep(Math.abs(z - 64), 102, 137)) * (1 - smoothstep(Math.abs(x), 43, 76));
    let h =
      id === "cape"
        ? lerp(lerp(shelf, base, smoothstep(dist, 15.5, 42 + 9 * u)), 8.36, apron)
        : lerp(shelf, base, smoothstep(dist, 22, 109 + 40 * u));
    if (id === "cape" && dist < 69) {
      // Cut a channel under the spans. The bridge carries its own deck.
      const span =
        smoothstep(at.station, capeDeck.start - 10, capeDeck.start + 28) *
        (1 - smoothstep(at.station, capeDeck.end - 24, capeDeck.end + 15));
      h = lerp(h, -7.85, span * (1 - smoothstep(dist, 37, 69)));
    }
    const green = clamp(1.21 - Math.abs((h - grade) * 0.056) - v * 0.37, 0, 1);
    return { h, dist, green, u, v };
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + bounds.x.mid,
      z = -p.getY(i) + bounds.z.mid;
    const { h, green, u, v, dist } = sample(x, z);
    p.setXYZ(i, x, h, z);
    const c = rock
      .clone()
      .lerp(lawn, id === "cape" ? green : 0.35 + u * 0.48 + v * 0.31)
      .lerp(
        sand,
        id === "ridge"
          ? 1 - smoothstep(dist, 14, 35)
          : 1 - smoothstep(h, id === "cape" ? 0.4 : 6, id === "cape" ? 3.7 : 8.1),
      )
      .multiplyScalar(0.6 + u * 0.56 + v * 0.35);
    tint.setXYZ(i, c.r, c.g, c.b);
  }
  g.setAttribute("color", tint);
  g.computeVertexNormals();
  // Interpolate the actual two triangles in a grid cell. The analytic
  // ground differs between vertices, especially along the coast.
  const { widthSegments: cols, heightSegments: rows } = g.parameters;
  const stride = cols + 1;
  function elevation(x, z, color, uv) {
    const u = clamp((x - bounds.x.mid) / width + 0.5, 0, 1) * cols;
    const v = clamp((z - bounds.z.mid) / depth + 0.5, 0, 1) * rows;
    const i = Math.min(cols - 1, Math.floor(u)),
      j = Math.min(rows - 1, Math.floor(v));
    const q = i + j * stride,
      a = u - i,
      b = v - j;
    const far = a + b > 1;
    const start = far ? q + stride + 1 : q;
    const weight = Math.abs(1 - a - b);
    const right = far ? 1 - b : a,
      left = far ? 1 - a : b;
    if (uv) uv.push(u / cols, 1 - v / rows);
    if (color) {
      const sample = (k) =>
        weight * tint.array[3 * start + k] +
        left * tint.array[3 * (q + stride) + k] +
        right * tint.array[3 * (q + 1) + k];
      color.setRGB(sample(0), sample(1), sample(2));
    }
    return weight * p.getY(start) + left * p.getY(q + stride) + right * p.getY(q + 1);
  }
  return { geometry: g, elevation, sample };
}
function ground(parent, software, circuit, palette) {
  const { geometry: g, sample, elevation } = terrainGrid(circuit, software);
  // Fine stipple and broad bands of grass keep the light legible at speed.
  const grain = seed(palette.seed + 91),
    field = noise(64, grain);
  const grass = drawing(
    512,
    512,
    (c, w, h) => {
      const pixels = c.createImageData(w, h);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const n = field(i / 16, j / 16);
          const long = field(i / 32, j / 8);
          const f = 165 + 55 * grain() + 39 * n + 26 * long;
          const k = (j * w + i) * 4;
          pixels.data.set([f, f, Math.min(255, f + 13 * n), 255], k);
        }
      c.putImageData(pixels, 0, 0);
    },
    12,
  );
  grass.anisotropy = 2;
  // Store terrain by square patches in alternating order. The ground
  // is a single indexed grid, so lighting stays continuous on tile edges.
  terrainRuns(g);
  const land = mesh(parent, [new T.MeshLambertMaterial({ vertexColors: true, map: grass })], g);
  land.receiveShadow = true;
  land.castShadow = true;
  function surface(x, z) {
    const q = sample(x, z);
    q.h = elevation(x, z);
    return q;
  }
  return { surface, elevation, grass };
}

function treeLine(parent, sample, rnd, software, { id, road, length, bounds }) {
  const clear = (x, z) =>
    id === "ridge"
      ? Math.abs(z - x * 0.62) < 46 && x < 148 && x > -101
      : x > -61 && x < 68 && z > -67 && z < 190;
  const count = (software ? 598 : 1590) * (id === "ridge" ? 0.71 : 1);
  const poses = [];
  for (let i = 0; i < count * 4 && poses.length < count; i++) {
    let x, z;
    if (i % 3 === 1) {
      const p = road(rnd() * length, (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 23));
      x = p.x;
      z = p.z;
    } else {
      x = (rnd() - 0.5) * (bounds.x.span + 160) + bounds.x.mid;
      z = (rnd() - 0.5) * (bounds.z.span + 160) + bounds.z.mid;
    }
    if (clear(x, z)) continue;
    const { h, dist, green } = sample(x, z);
    if (h < (id === "hills" ? 7.5 : 1.4) || dist < (id === "ridge" ? 22 : 14) || (dist > 65 && green < 0.15))
      continue;
    poses.push({ x, y: h - 1, z, height: 5 + rnd() * 14 });
  }
  const g = new T.PlaneGeometry(1, 1);
  g.translate(0, 0.5, 0);
  const pine =
    id === "ridge"
      ? canopy("oak")
      : fir(seed(927), ["#18232b", "#1e302e", "#24362e", "#294335", "#375343", "#536445", "#7f8c57"]);
  pine.anisotropy = software ? 1 : 4;
  const trees = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({ map: pine, alphaTest: 0.293, side: T.DoubleSide }),
    poses.length * 2,
  );
  const o = new T.Object3D(),
    tint = new T.Color();
  poses.forEach(({ x, y, z, height }, i) => {
    const yaw = rnd() * turn;
    o.position.set(x, y, z);
    o.scale.set(
      height * ((id === "ridge" ? 0.971 : 0.283) + rnd() * 0.292),
      height * (id === "ridge" ? 0.709 : 1.09),
      1,
    );
    const variation = 0.61 + rnd() * 0.733;
    tint.setRGB(variation, variation * (0.93 + rnd() * 0.1), variation);
    for (let j = 0; j < 2; j++) {
      o.rotation.y = yaw + half * j;
      o.updateMatrix();
      trees.setMatrixAt(i * 2 + j, o.matrix);
      trees.setColorAt(i * 2 + j, tint);
    }
  });
  trees.castShadow = true;
  parent.add(trees);
  const outcrop = new T.DodecahedronGeometry(1);
  const p = outcrop.attributes.position;
  const tintRock = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const field = noise(16, seed(593));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const grit = field(4 * x + 3 * y, 2 * z - y);
    const size = 0.87 + grit * 0.37;
    p.setXYZ(i, x * size, y * size + 0.24 * x - 0.12 * z, z * size);
    const gray = Math.max(0.1, 0.31 + 0.4 * y + 0.527 * grit);
    tintRock.setXYZ(i, gray, 0.934 * gray, gray * 0.812);
  }
  outcrop.computeVertexNormals();
  outcrop.setAttribute("color", tintRock);
  const crags = new T.InstancedMesh(
    outcrop,
    new T.MeshLambertMaterial({ color: id === "ridge" ? 0xc6aa85 : 0x988f8e, vertexColors: true }),
    310,
  );
  let used = 0;
  for (let i = 0; i < 480 && used < 310; i++) {
    const p = road(rnd() * length, (rnd() < 0.5 ? -1 : 1) * (16 + rnd() * 35));
    if (clear(p.x, p.z)) continue;
    const q = sample(p.x, p.z);
    if (q.h < (id === "hills" ? 7.5 : 1) || q.dist < (id === "ridge" ? 29 : 17)) continue;
    o.position.set(p.x, q.h - 0.855, p.z);
    o.scale.set(1.184 + rnd() * 3, 1.23 + rnd() ** 2 * (id === "ridge" ? 1.46 : 3.76), 1.186 + rnd() * 2.57);
    o.rotation.set((rnd() - 0.5) * 0.642, rnd() * turn, (rnd() - 0.5) * 0.637);
    o.updateMatrix();
    crags.setMatrixAt(used++, o.matrix);
  }
  crags.count = used;
  crags.receiveShadow = true;
  crags.castShadow = true;
  parent.add(crags);
}

// Layered crowns and small sprays of leaves form the cutout atlas for
// windswept oaks on the ridge and spring blossom around the lake.
function canopy(kind) {
  return drawing(640, 640, (g, w, h) => {
    const rnd = seed(kind === "oak" ? 931 : 689);
    const oak = kind === "oak",
      aspen = kind === "aspen";
    const colors = oak
      ? ["#202716", "#2c391c", "#39401e", "#505d2e", "#737c35", "#95a04f", "#bac571"]
      : aspen
        ? ["#60291d", "#8b4221", "#a86421", "#d28819", "#ecad28", "#ffc348", "#ffe995"]
        : ["#62344a", "#904654", "#aa5969", "#d87a91", "#f69fab", "#ffd0cb", "#fff0e1"];
    const bark = aspen ? "#988d7a" : "#352725";
    // Fork the trunk into limbs before drawing any leaves, so sky can show
    // through the crotch of each branch even on small mip levels.
    const branch = (points, radius) => {
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1],
          [u, v] = points[i];
        const line = (width, color, dx) => {
          g.lineWidth = width;
          g.strokeStyle = color;
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(x + dx, y);
          g.lineTo(u + dx, v);
          g.stroke();
        };
        const thick = radius * (1 - (i - 1) / points.length);
        line(thick, bark, 0);
        line(thick * 0.217, aspen ? "#e0d6ae" : "#735641", thick * 0.261);
      }
    };
    branch(
      aspen
        ? [
            [320, 640],
            [318, 503],
            [321, 326],
            [315, 105],
          ]
        : [
            [320, 640],
            [319, 511],
            [297, 431],
            [328, 316],
            [305, 197],
          ],
      aspen ? 17 : 38,
    );
    const sprays = [];
    for (let j = 0; j < 17; j++) {
      const dir = j % 2 ? 1 : -1,
        f = 1 - j / 18;
      const x = 315 + dir * (f * 216 + 27 * (rnd() - 0.47));
      const y = 104 + f * f * (aspen ? 314 : oak ? 171 : 218) + rnd() * 63;
      const rootX = aspen ? 318 : 301 + rnd() * 26;
      const rootY = aspen ? y + 116 : 432 - 121 * (1 - f) - 18 * Math.sin(j * 2.79);
      branch(
        [
          [rootX, rootY],
          [rootX + (x - rootX) * (0.332 + 0.167 * Math.sin(5.3 * j)), rootY - 37 - 34 * rnd()],
          [x - dir * 36, y + 66],
          [x, y],
        ],
        (aspen ? 8 : 9) + rnd() * 10,
      );
      for (let k = 0; k < 7; k++) {
        const a = rnd() * turn,
          u = x + Math.cos(a) * (14 + 31 * rnd()),
          v = y + Math.sin(a) * 48;
        branch(
          [
            [x, y + 31],
            [u, v],
          ],
          5,
        );
        sprays.push({ x: u, y: v, bright: rnd(), size: 26 + rnd() * 32 });
      }
    }
    for (const { x, y, size, bright } of sprays) {
      const r = size * (oak ? 1.08 : 0.948);
      g.fillStyle = colors[bright > 0.4 ? 1 : 0];
      g.beginPath();
      g.ellipse(x, y + 5, r * 0.742, r * 0.626, 0, 0, turn);
      g.fill();
      for (let j = 0; j < 116; j++) {
        const a = rnd() * turn,
          dist = r * Math.sqrt(rnd());
        const u = Math.cos(a) * dist,
          v = Math.sin(a) * dist;
        const shade = 1.43 + bright * 1.46 + ((u * 0.42 - v) / r) * 1.817 + rnd() * 2.081;
        g.fillStyle = colors[clamp(Math.floor(shade), 0, 6)];
        const s = (oak ? 3 : 2) + rnd() * 6;
        g.beginPath();
        g.ellipse(x + u, y + v * 0.88, s * 0.76, s * 1.21, a * 0.26 - 1.71, 0, turn);
        g.fill();
      }
    }
  });
}

function groves(parent, { road, id }, sample, rnd) {
  const autumn = id === "cape";
  const g = new T.PlaneGeometry(1, 1);
  g.translate(0, 0.5, 0);
  const blossom = canopy(autumn ? "aspen" : "blossom");
  const trees = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({ map: blossom, alphaTest: 0.43, side: T.DoubleSide }),
    780,
  );
  const obj = new T.Object3D(),
    color = new T.Color();
  let n = 0;
  const strips = autumn
    ? [
        [337, 432, -1],
        [658, 856, 1],
        [748, 922, -1],
        [1024, 1198, 1],
        [1381, 1574, -1],
        [2103, 2287, 1],
        [2452, 2511, -1],
      ]
    : [
        [171, 407, 1],
        [326, 573, -1],
        [1132, 1438, 1],
        [1630, 1803, -1],
        [2064, 2389, 1],
        [3190, 3567, 1],
        [3730, 3883, -1],
      ];
  for (const [a, b, side] of strips) {
    for (let s = a; s < b; s += autumn ? 3.3 + rnd() * 4 : 10 + rnd() * 6) {
      const p = road(s, side * (autumn ? 16 + rnd() * 24 : 15 + rnd() * 6));
      const q = sample(p.x, p.z);
      if (q.dist < 14 || q.h < (autumn ? 1.63 : 6.815)) continue;
      const h = 7.11 + rnd() * (autumn ? 9.63 : 5.57);
      obj.position.set(p.x, q.h - 1, p.z);
      obj.scale.set(h * (autumn ? 0.303 + rnd() * 0.18 : 1.072), h, 1);
      color.setRGB(0.76 + rnd() * 0.34, 0.66 + rnd() * 0.35, 0.68 + rnd() * 0.4);
      for (let j = 0; j < 2; j++) {
        obj.rotation.y = p.yaw + half * j + 0.27;
        obj.updateMatrix();
        trees.setMatrixAt(n, obj.matrix);
        trees.setColorAt(n++, color);
      }
    }
  }
  trees.count = n;
  trees.castShadow = true;
  parent.add(trees);
}

export function landscape(scene, software, circuit) {
  const palette = palettes[circuit.id];
  const rnd = seed(palette.groveSeed),
    terrain = group(scene);
  const sun = palette.sun.clone().normalize();
  scene.environment = horizonLight({ ...palette, sun });
  const sky = atmosphere(terrain, software, { ...palette, sun }, circuit);
  ridges(terrain, seed(palette.seed), software, circuit, sun);
  const field = ground(terrain, software, circuit, palette);
  treeLine(terrain, field.surface, rnd, software, circuit);
  if (circuit.id !== "ridge") groves(terrain, circuit, field.surface, rnd);
  return { sky, sun, field };
}
