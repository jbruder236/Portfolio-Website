// Procedural terrain, clouds and tree line, shared
// by the driving cameras. The sun direction matches the track shadows.
import * as T from "../../web/vendor/three.module.min.js";
import { drawing, seed, turn, group, mesh, half, vec } from "./parts.js";

const { smoothstep, lerp, clamp } = T.MathUtils;
const palettes = {
  ridge: {
    sun: vec(0.82, 0.405, 0.42),
    haze: [252, 226, 182],
    high: [87, 167, 227],
    deep: [30, 67, 138],
    cloud: [255, 250, 239],
    lawn: 0xc0a363,
    stone: 0x998068,
    seed: 4201,
  },
  hills: {
    sun: vec(0.38, 0.137, -0.92),
    haze: [252, 179, 151],
    high: [144, 160, 211],
    deep: [48, 62, 128],
    cloud: [255, 209, 188],
    lawn: 0x82984f,
    stone: 0x574452,
    seed: 7552,
  },
  cape: {
    sun: vec(-0.312, 0.322, -0.929),
    haze: [233, 193, 178],
    high: [119, 153, 203],
    deep: [37, 74, 121],
    cloud: [243, 206, 200],
    lawn: 0x879453,
    stone: 0x575560,
    seed: 737291,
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
            d < 0.044
              ? j === 2
                ? 226
                : 255
              : lerp(gradient, fluff[j], haze) + ray * (j === 0 ? 163 : j === 1 ? 93 : 34);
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
        vec2 q=dir.xz/(.024+h)*vec2(.023,.049);
        float a=texture2D(grain,q).r*.54+texture2D(grain,q*2.06).g*.26
          +texture2D(grain,q*5.18).b*.14+texture2D(grain,q*9.1).r*.06;
        float cover=smoothstep(.508,.65,a)*smoothstep(.025,.19,h)*(1.-smoothstep(.35,.85,h));
        vec3 cloud=mix(cloudTone,.67*cloudTone+.08,smoothstep(.46,.728,a));
        sky=mix(sky,cloud,.65*cover);
        sky+=vec3(.31,.135,.044)*exp(-d*3.2)+vec3(.27,.36,.18)*exp(-d*11.);
        sky=mix(sky,vec3(1.,1.,.864),1.-smoothstep(.042,.046,d));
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
        vec3 blue=mix(vec3(.17,.31,.435),vec3(.597,.645,.758),smoothstep(.52,1.,reflected.z*-.5+.5));
        blue+=vec3(.61,.408,.16)*sunPath;
        blue+=.075*n.x;
        gl_FragColor=vec4(mix(blue,vec3(.906,.731,.684),smoothstep(90.,930.,far)),1.);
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

function ridges(parent, rnd, software, { bounds, id }) {
  const horizon = Math.hypot(bounds.x.span, bounds.z.span) / 2;
  const tone = id === "ridge" ? [0x966f4d, 0x827077, 0x73819c] : [0x545379, 0x777498, 0x9986a1];
  const field = noise(128, rnd);
  for (let k = 0; k < 3; k++) {
    const g = new T.PlaneGeometry(1, 1, software ? 186 : 368, software ? 3 : 9);
    const { position: p, uv } = g.attributes,
      colors = [];
    const base = new T.Color(tone[k]);
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i),
        a = u * turn;
      const sin = Math.sin(a),
        cos = Math.cos(a);
      const fold = (f, t = 0) => field(f * sin + t + k * 18, f * cos + t);
      const r = horizon + 139 + k * 145 + fold(8) * 107 - (1 - v) * 129;
      const peak = 27 + 48 * k + 97 * fold(4) + 52 * fold(9) + 31 * fold(27) + 21 * fold(71);
      const slope = (0.66 + fold(16, v * 0.79) * 0.44) * (0.135 + 0.865 * v);
      const height = -37 + peak * slope * (id === "hills" ? 1.33 : id === "ridge" ? 0.78 : 1);
      const c = base.clone().multiplyScalar(0.38 + 0.61 * v + 0.48 * fold(15, v));
      if (v > 0.77 && height > 218 + 22 * fold(35)) c.lerp(new T.Color(0xffece2), 0.5);
      colors.push(c.r, c.g, c.b);
      p.setXYZ(i, bounds.x.mid + sin * r, height, bounds.z.mid + cos * r);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const ridge = mesh(
      parent,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }),
      g,
    );
    const tint = ridge.geometry.attributes.color;
    const far = new T.Color(id === "ridge" ? 0xeccfaf : id === "hills" ? 0xffcdb0 : 0xeabcad);
    for (let j = 0; j < tint.count; j++) {
      const c = new T.Color()
        .fromBufferAttribute(tint, j)
        .lerp(far, 0.43 + 0.16 * k + 0.12 * (1 - uv.getY(j)));
      tint.setXYZ(j, c.r, c.g, c.b);
    }
  }
}

// Grade is blended outwards from the road prism. Lower the shelf at the
// causeway and bridge, so the water does not intersect the track surface.
function ground(parent, rnd, software, { bounds, mapPoints, id }, palette) {
  const rough = noise(256, rnd);
  const width = bounds.x.span + 330,
    depth = bounds.z.span + 330;
  const spacing = software ? 9 : 5.1;
  const g = new T.PlaneGeometry(width, depth, Math.ceil(width / spacing), Math.ceil(depth / spacing));
  const { position: p } = g.attributes;
  const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const rock = new T.Color(palette.stone),
    lawn = new T.Color(palette.lawn),
    sand = new T.Color(0xc8a782);
  // Sort into small cells once. For nearby samples do the full search
  // only among stations around that cell. Far hills can use a coarser line.
  const coarse = mapPoints.filter((_, i) => i % 6 === 0);
  const buckets = new Map();
  const cell = (v) => Math.floor(v / 52);
  const key = (i, j) => i * 100 + j;
  for (const p of mapPoints) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const k = key(cell(p.x) + i, cell(p.z) + j);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(p);
      }
  }
  function sample(x, z) {
    let nearest = Infinity,
      at;
    for (const v of buckets.get(key(cell(x), cell(z))) || coarse) {
      const dx = x - v.x,
        dz = z - v.z;
      const d = dx * dx + dz * dz;
      if (d < nearest) {
        nearest = d;
        at = v;
      }
    }
    const dist = Math.sqrt(nearest);
    const u = rough(x * 0.018, z * 0.018),
      v = rough(x * 0.085, z * 0.085);
    const coast = Math.min(x + 18, 632 - x, 266 + z, 352 - z);
    const edge = smoothstep(coast + u * 27, -17, 51);
    const sound = smoothstep(z - 245 - Math.abs(x - 420) * 0.27, 0, 42);
    const ridge = rough(x * 0.007, z * 0.007);
    const island = at.y - 5 + (u - 0.43) * 31 + v * 4 + 48 * Math.max(0, ridge - 0.49);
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
    const shelf = at.y + at.bank * ((z - at.z) * Math.sin(at.yaw) - (x - at.x) * Math.cos(at.yaw)) - 1.1;
    const apron = (1 - smoothstep(Math.abs(z - 64), 102, 137)) * (1 - smoothstep(Math.abs(x), 43, 76));
    const h =
      id === "cape"
        ? lerp(lerp(shelf, base, smoothstep(dist, 11, 34 + 13 * u)), 8.36, apron)
        : lerp(shelf, base, smoothstep(dist, 22, 109 + 40 * u));
    const green = clamp(1.21 - Math.abs((h - at.y) * 0.056) - v * 0.37, 0, 1);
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
  const land = mesh(parent, new T.MeshLambertMaterial({ vertexColors: true, map: grass }), g);
  land.receiveShadow = true;
  land.castShadow = true;
  return sample;
}

// Two interlocking, alpha-tested bough profiles per tree. The branch atlas
// is generated locally. Geometry stays stable during the chase camera pan.
function branches() {
  return drawing(384, 768, (c, w, h) => {
    const rnd = seed(720);
    c.fillStyle = "#635044";
    c.beginPath();
    c.moveTo(180, h);
    c.lineTo(192, 0);
    c.lineTo(204, h);
    c.fill();
    for (let i = 0; i < 176; i++) {
      const y = 664 * (1 - i / 176) + 16;
      const s = i % 2 ? 1 : -1;
      const len = 9 + (53 + rnd() * 104) * Math.pow(y / 680, 0.69);
      const dy = (0.14 + 0.29 * rnd()) * len;
      const bright = rnd() > 0.53;
      c.fillStyle = bright ? "#567052" : "#2b4438";
      c.beginPath();
      c.moveTo(192, y - 39);
      c.lineTo(192 + s * len, y + dy);
      c.lineTo(192, y + 26);
      c.fill();
      for (let j = 0; j < 30; j++) {
        const t = rnd(),
          x = 192 + s * len * t,
          b = y + t * dy;
        const lift = 11 + rnd() * 46 * (1 - t * 0.72);
        c.fillStyle = bright ? (j % 2 ? "#536947" : "#718c59") : j % 2 ? "#2c4637" : "#344e38";
        c.beginPath();
        c.moveTo(x, b - lift * 0.73);
        c.lineTo(x + s * (6 + 17 * rnd()), b + lift * 0.55);
        c.lineTo(x - s * 8, b + lift * 0.2);
        c.fill();
      }
    }
  });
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
  const pine = id === "ridge" ? canopy(false) : branches();
  pine.anisotropy = software ? 1 : 4;
  const trees = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({ map: pine, alphaTest: 0.47, side: T.DoubleSide }),
    poses.length * 2,
  );
  const o = new T.Object3D(),
    tint = new T.Color();
  poses.forEach(({ x, y, z, height }, i) => {
    const yaw = rnd() * turn;
    o.position.set(x, y, z);
    o.scale.set(
      height * ((id === "ridge" ? 1.05 : 0.32) + rnd() * 0.26),
      height * (id === "ridge" ? 0.76 : 1),
      1,
    );
    const variation = 0.5 + rnd() * 0.72;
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
  const crags = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshLambertMaterial({ color: 0x7b7375 }),
    310,
  );
  let used = 0;
  for (let i = 0; i < 480 && used < 310; i++) {
    const p = road(rnd() * length, (rnd() < 0.5 ? -1 : 1) * (16 + rnd() * 35));
    if (clear(p.x, p.z)) continue;
    const q = sample(p.x, p.z);
    if (q.h < (id === "hills" ? 7.5 : 1) || q.dist < (id === "ridge" ? 29 : 17)) continue;
    o.position.set(p.x, q.h - 1.5, p.z);
    o.scale.set(2 + rnd() * 3, 2 + rnd() * 5, 2 + rnd() * 3);
    o.rotation.set(rnd(), rnd() * turn, rnd());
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
function canopy(bloom) {
  return drawing(512, 512, (c) => {
    const rnd = seed(932);
    const colors = bloom
      ? ["#683b55", "#b05f73", "#e78f9d", "#ffcad0", "#fff1e5"]
      : ["#2e3124", "#3a4425", "#566132", "#748141", "#a9aa63"];
    c.strokeStyle = "#47372c";
    c.lineCap = "round";
    c.lineWidth = 29;
    c.beginPath();
    c.moveTo(246, 512);
    c.lineTo(252, 340);
    c.lineTo(238, 238);
    c.stroke();
    for (let i = 0; i < 16; i++) {
      const x = 85 + rnd() * 342,
        y = 90 + Math.abs(x - 244) * 0.66 + rnd() * 74;
      c.lineWidth = 6 + rnd() * 9;
      c.beginPath();
      c.moveTo(251, 366);
      c.quadraticCurveTo(x, 291, x, y);
      c.stroke();
      for (let j = 0; j < 50; j++) {
        const u = x + (rnd() - 0.5) * 114,
          v = y + (rnd() - 0.5) * 104;
        for (let k = 0; k < 24; k++) {
          c.fillStyle = colors[Math.min(4, Math.floor(rnd() * 2 + k / 9))];
          c.beginPath();
          c.ellipse(
            u + (rnd() - 0.5) * 47,
            v + (rnd() - 0.5) * 33 - k * 1.64,
            5 + rnd() * 9,
            2 + rnd() * 7,
            -0.3,
            0,
            turn,
          );
          c.fill();
        }
      }
    }
  });
}

function groves(parent, { road }, sample, rnd) {
  const g = new T.PlaneGeometry(1, 1);
  g.translate(0, 0.5, 0);
  const blossom = canopy(true);
  const trees = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({ map: blossom, alphaTest: 0.43, side: T.DoubleSide }),
    420,
  );
  const obj = new T.Object3D(),
    color = new T.Color();
  let n = 0;
  for (const [a, b, side] of [
    [171, 407, 1],
    [326, 573, -1],
    [1132, 1438, 1],
    [1630, 1803, -1],
    [2064, 2389, 1],
    [3190, 3567, 1],
    [3730, 3883, -1],
  ]) {
    for (let s = a; s < b; s += 10 + rnd() * 6) {
      const p = road(s, side * (15 + rnd() * 6));
      const q = sample(p.x, p.z);
      if (q.dist < 14) continue;
      const h = 9 + rnd() * 6;
      obj.position.set(p.x, q.h - 1, p.z);
      obj.scale.set(h * 1.07, h, 1);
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
  const rnd = seed(palette.seed),
    terrain = group(scene);
  const sun = palette.sun.clone().normalize();
  scene.environment = horizonLight({ ...palette, sun });
  const sky = atmosphere(terrain, software, { ...palette, sun }, circuit);
  ridges(terrain, rnd, software, circuit);
  const sample = ground(terrain, rnd, software, circuit, palette);
  treeLine(terrain, sample, rnd, software, circuit);
  if (circuit.id === "hills") groves(terrain, circuit, sample, rnd);
  return { sky, sun };
}
