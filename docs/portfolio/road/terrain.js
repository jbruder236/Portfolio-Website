import * as T from "../../web/vendor/three.module.min.js";
import { drawing, finish, group, mesh, plane, seed, turn } from "../arcade/parts.js";
import { air } from "./sky.js";

const { sin, cos, max, min, abs, exp, pow } = Math;
const { lerp, clamp } = T.MathUtils;
function hash(x, y) {
  let k = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801);
  k = Math.imul(k ^ (k >>> 16), 0x85ebca6b);
  k = Math.imul(k ^ (k >>> 13), 0xc2b2ae35);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}
const ease = (x) => x * x * (3 - 2 * x);
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = ease(x - i),
    v = ease(z - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
function ridges(x, z, octaves = 6) {
  let sum = 0,
    amp = 0.556;
  for (let i = 0; i < octaves; i++) {
    sum += amp * (1 - abs(noise(x, z) * 2 - 1));
    amp *= 0.479;
    [x, z] = [1.781 * x + 1.183 * z, -1.183 * x + 1.781 * z];
  }
  return sum;
}

// A series of ridges rises out of a single continuous height field. Put the
// highest peak to the right of the gap where the sun sets over the reservoir.
const peaks = [
  [0.189, 253, 94],
  [0.38, 232, 67],
  [-0.61, 221, 73],
  [-0.416, 245, 62],
  [0.992, 225, 93],
  [1.581, 264, 88],
  [-1.428, 211, 80],
  [2.4, 206, 93],
  [-2.98, 288, 89],
  [-1.889, 201, 66],
].map(([a, d, h]) => [d * sin(a), -d * cos(a), h]);
export function height(x, z) {
  const r = Math.hypot(x, z),
    a = Math.atan2(x, -z);
  const ridge = ridges(0.046 * x + 42, 0.046 * z - 9);
  const valley = 1 - 0.897 * exp(-pow((a + 0.154) * 2.971, 2));
  const shore = 52 + 19 * sin(a * 5) + 19 * cos(a * 3) + 10 * sin(a * 10);
  const shoreY = (r - shore) * 0.36 + 10 * (ridge - 0.535);
  const flank = 6 + 21 * valley + 28 * (ridge - 0.641);
  const shoulder = 3 + 59 * (ridges(x * 0.028, z * 0.028 + 43) - 0.36);
  const mid = flank + shoulder - abs(r - 137 - 14 * sin(a * 7.0)) * 0.51;

  let summit = -100;
  for (const [cx, cz, h] of peaks) {
    const dx = x - cx,
      dz = z - cz;
    summit = max(summit, h - 0.729 * Math.hypot(dx, dz));
  }
  summit += 47 * (ridges(x * 0.026 + 18, z * 0.024 + 15) - 0.595) + 11 * (ridge - 0.5);
  const far = 114 + 125 * (ridges(x * 0.011 + 1, z * 0.009) - 0.54) + 32 * sin(9 * a) - abs(r - 557) * 0.69;
  const edge = max(0, 1 - r / 38);
  const below =
    -8 + (noise(x * 0.27, z * 0.27) - 0.48) * 3 + max(0, 12 - r) * 1.215 + edge * 7.3 * (1 - max(0, cos(a)));
  const surface = lerp(
    -1.82,
    max(below, min(shoreY, max(flank * 0.62, mid)), summit, far),
    ease(clamp((r - 7) / 8, 0, 1)),
  );
  // Cut the approach through the distant terrain. The denser local mesh
  // carries the shoulders and tyre grooves until the last bend.
  if (x < -8 && x > -26) {
    const blend = ease(clamp(3.4 - abs(z - trail(x)), 0, 1)) * ease(clamp((x + 26) / 2, 0, 1));
    return lerp(surface, min(-1.94, surface), blend);
  }
  return surface;
}
const rockVertex = `
  varying vec3 pos;
  varying vec3 N;
  void main(){
    pos=(modelMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }
`;
const rockFragment =
  air +
  `
  varying vec3 pos;
  varying vec3 N;
  void main(){
    // The virtual camera is underwater. Only objects above the
    // waterline can appear in the reflected image.
    if (cameraPosition.y < -1.746 && pos.y < -1.746) discard;
    vec3 view=pos-cameraPosition;
    vec3 d=normalize(view);
    float dist=length(view);
    vec3 n=normalize(N);
    vec2 path=pos.xz+pos.y*vec2(.496,.128);
    float fm=noise2(path*1.002);
    float grain=noise2(vec2(pos.x+.34*pos.z,pos.y*.249+pos.z*.363)*2.28);
    n=normalize(n+vec3(fm-.5,.087,grain-.51)*.726);
    float direct=smoothstep(-.14,.85,dot(n,sun));
    float steep=1.-n.y;
    vec3 base=mix(vec3(.066,.102,.132),vec3(.194,.147,.133),fm+grain*.27);
    float layer=noise2(vec2(path.x*.152,path.y*.114+pos.y));
    float snow=smoothstep(34.,51.,pos.y+grain*14.+9.*fm-19.*steep);
    snow*=smoothstep(.42,.63,n.y+(fm-.5)*.72+(grain-.5)*.86);
    float meadow=smoothstep(.64,.961,n.y+.12*fm)*(1.-smoothstep(14.,38.,pos.y+14.*grain));
    base=mix(base,mix(vec3(.02,.064,.061),vec3(.212,.204,.056),smoothstep(.413,.814,layer)),meadow);
    base*=.61+.91*layer;
    vec3 pine=mix(vec3(.007,.021,.032),vec3(.026,.064,.058),grain);
    float trees=smoothstep(.49,.64,n.y+grain*.39)*smoothstep(-2.,3.,pos.y+.65*grain)*(1.-smoothstep(5.,20.,pos.y+fm*13.));
    base=mix(base,pine,trees*.87);
    // Red Rock uses stepped beds and sun-warmed faces with a darker patina.
    float beds=sin(pos.y*2.37+layer+pos.x*.11);
    vec3 sandstone=mix(vec3(.242,.057,.028),vec3(.733,.286,.114),fm+.071*beds);
    sandstone=mix(sandstone,vec3(.068,.119,.238)*(.68+.78*layer),smoothstep(72.,218.,dist));
    base=mix(base,sandstone*(.69+.52*grain+.085*beds),desert);
    base=mix(base,vec3(1.12,1.067,1.18),snow*(1.-desert));
    vec3 directColor=vec3(1.48,.83,.52)*direct;
    vec3 col=base*(vec3(.338,.419,.59)*(.59+.49*n.y)+directColor);
    col=mix(col,base*(vec3(.044,.081,.224)+direct*vec3(.09,.146,.245)),night);
    float fog=1.-exp(-dist*.00269);
    vec3 tint=mix(vec3(.189,.269,.497),vec3(.629,.361,.341),pow(max(0.,dot(d,sun)),6.));
    tint=mix(tint,vec3(.038,.074,.157),night);
    col=mix(col,tint,fog*.793);
    float cloud=exp(-max(0.,pos.y+3.)/7.9)*(1.-exp(-dist*.007));
    col=mix(col,haze(d),cloud*.251);
    gl_FragColor=vec4(col,1.);
  }
`;
// The ridge surrounds the camera. A single bounding sphere always encloses
// the viewer, even when most of its triangles are behind them. Keep the
// shared vertex buffers, including continuous normals at each join. Cull
// angular sections using smaller radial bounds for every camera pass.
const regions = new WeakMap();
function landscape(scene) {
  if (!regions.has(scene)) {
    const parts = [];
    regions.set(scene, parts);
    const frustum = new T.Frustum(),
      vp = new T.Matrix4(),
      box = new T.Box3();
    scene.onBeforeRender = (_renderer, _scene, camera) => {
      frustum.setFromProjectionMatrix(
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      for (const { section, bounds } of parts) {
        if (!section.layers.test(camera.layers)) continue;
        section.visible = bounds.some((b) =>
          frustum.intersectsBox(box.copy(b).applyMatrix4(section.matrixWorld)),
        );
      }
    };
  }
  return regions.get(scene);
}
export function sections(scene, source, count) {
  const geometry = source.geometry;
  const positions = geometry.attributes.position,
    indices = geometry.index.array;
  const bins = Array.from({ length: count }, () => ({ ids: [], boxes: new Map() }));
  const point = new T.Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    point.fromBufferAttribute(positions, indices[i]);
    const a = Math.atan2(point.x, -point.z) / turn + 0.5;
    const bin = bins[Math.min(count - 1, Math.floor(a * count))];
    const range = Math.floor(Math.log2(1 + Math.hypot(point.x, point.z)) * 1.75);
    let volume = bin.boxes.get(range);
    if (!volume) bin.boxes.set(range, (volume = new T.Box3()));
    for (let j = i; j < i + 3; j++) {
      const v = indices[j];
      bin.ids.push(v);
      volume.expandByPoint(point.fromBufferAttribute(positions, v));
    }
  }
  const parts = landscape(scene);
  for (const bin of bins) {
    if (!bin.ids.length) continue;
    const piece = new T.BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) piece.setAttribute(name, attribute);
    piece.setIndex(bin.ids);
    const section = source.clone(false);
    section.geometry = piece;
    section.frustumCulled = false;
    source.parent.add(section);
    parts.push({ section, bounds: Array.from(bin.boxes.values()) });
  }
  source.removeFromParent();
  geometry.dispose();
}

function distant(root, u, slow) {
  const sides = slow ? 297 : 508,
    rings = slow ? 56 : 83;
  const data = [],
    ix = [];
  for (let j = 0; j <= rings; j++) {
    const r = 6.83 + 800 * pow(j / rings, 2.291);
    for (let i = 0; i < sides; i++) {
      const a = turn * (i / sides - 0.5);
      const x = sin(a) * r,
        z = -cos(a) * r;
      const h = height(x, z);
      const y = h > 0 ? h * 0.716 : h;
      data.push(x, y, z);
      if (j) {
        const c = i + j * sides,
          f = ((i + 1) % sides) + j * sides;
        ix.push(c - sides, f - sides, c, f - sides, f, c);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(data, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: rockVertex,
    fragmentShader: rockFragment,
    side: T.DoubleSide,
  });
  return mesh(root, mat, geo);
}

// The water gets a low-resolution second view of the real ridgeline. Draw
// just the distant layer from below the water plane and project it back onto
// the lake. Tiny changes in normal move the reflection in the shallows.
function lake(root, u, renderer, slow) {
  const level = -1.746;
  const texture = new T.WebGLRenderTarget(slow ? 360 : 768, slow ? 270 : 536, { type: T.UnsignedByteType });
  const mirror = new T.PerspectiveCamera();
  mirror.layers.set(2);
  const vp = new T.Matrix4(),
    forward = new T.Vector3();
  const uniforms = { ...u, reflection: { value: texture.texture }, reflectedView: { value: vp } };
  const sheet = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 pos; varying vec4 vRef; uniform mat4 reflectedView;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);pos=w.xyz;vRef=reflectedView*w;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:
      air +
      `
      uniform sampler2D reflection;
      varying vec3 pos;
      varying vec4 vRef;
      void main(){
        vec3 d=normalize(pos-cameraPosition);
        vec2 uv=vRef.xy/vRef.w*.5+.5;
        vec2 flow=pos.xz*vec2(1.93,21.35);
        vec2 ripple=texture2D(weather,(flow+vec2(elapsed*.84,elapsed*1.4))/256.).xy-.5;
        ripple+=texture2D(weather,(flow*vec2(.34,.16)+vec2(elapsed*.614,0.))/256.).xy-.5;
        vec3 reflected=texture2D(reflection,clamp(uv+ripple*.023,.001,.999)).rgb;
        vec3 deep=mix(mix(vec3(.012,.131,.202),vec3(.008,.066,.06),forest),vec3(.004,.027,.063),night);
        float water=clamp(.70-1.54*abs(d.y)+.08*ripple.x,.16,.91);
        float spark=pow(max(0.,dot(normalize(sun+vec3(.02*ripple.x,.32*ripple.y,0.)),reflect(d,vec3(0,1,0)))),1212.);
        vec3 c=mix(deep,reflected,water)+spark*mix(vec3(2.24,1.04,.41),vec3(.126,.317,.63),night);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const water = plane(root, sheet, 0, level, 0, 268, 268);
  water.rotation.x = -Math.PI * 0.5;
  return {
    draw(scene, camera) {
      if (!water.visible) return;
      mirror.position.copy(camera.position);
      mirror.position.y = 2 * level - mirror.position.y;
      camera.getWorldDirection(forward);
      forward.y *= -1;
      mirror.up.set(0, -1, 0);
      mirror.lookAt(forward.add(mirror.position));
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      mirror.updateMatrixWorld();
      vp.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      try {
        renderer.setRenderTarget(texture);
        renderer.render(scene, mirror);
      } finally {
        renderer.setRenderTarget(null);
      }
    },
    show(on) {
      water.visible = on;
    },
    release() {
      texture.dispose();
    },
  };
}

function groundTexture() {
  const rand = seed(971);
  return drawing(
    768,
    768,
    (g, w, h) => {
      const pix = g.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        const x = i % w,
          y = (i / w) | 0;
        const value =
          135 +
          rand() * 81 +
          39 * (noise(x * 0.071, y * 0.071) - 0.5) +
          21 * (noise(x * 0.216, y * 0.216) - 0.5);
        pix.data[i * 4] = value + 11;
        pix.data[i * 4 + 1] = value;
        pix.data[i * 4 + 2] = value - 9;
        pix.data[i * 4 + 3] = 255;
      }
      g.putImageData(pix, 0, 0);
      for (let i = 0; i < 13000; i++) {
        g.fillStyle = i % 3 === 0 ? "#fff1c483" : "#1b0c1173";
        const x = rand() * w,
          y = rand() * h,
          l = 1 + rand() ** 4 * 6;
        g.fillRect(x, y, l, 0.84 + l * 0.48);
      }
    },
    6,
  );
}
// A worn spur rounds the shoulder behind the bike and disappears into the
// higher ground to the west. Share its centreline with the meadow and trees.
export function trail(x) {
  return (
    0.23 +
    0.209 * sin(0.55 * x) +
    0.835 * ease(clamp((-x - 4) / 5, 0, 1)) -
    6.222 * ease(clamp((-x - 9) / 14, 0, 1))
  );
}
export function slope(x, z) {
  const r = Math.hypot(x, z);
  const t = clamp((r - 1.255) / 2, 0, 1);
  const b =
    noise(x * 0.44 + 81, z * 0.41) * 0.217 + noise(x * 1.38, z * 1.389) * 0.064 + noise(x * 7, z * 7) * 0.028;
  const verge = clamp((-z - 1.35) * 1.27, 0, 1);
  const shoulder = Math.max(-3.4, (b - 0.149) * ease(t) + 0.089 * verge - 0.052 * pow(max(0, r - 3.42), 2));
  const shelf =
    ease(clamp((9.31 - r) / 1.16, 0, 1)) *
    ease(clamp((x - 1.26) / 1.96, 0, 1)) *
    ease(clamp((z + 0.49) / 1.06, 0, 1));
  const base = lerp(shoulder, (b - 0.149) * 0.076 - 0.031, shelf);
  const west = ease(clamp((-x - 1.25) / 4.75, 0, 1));
  const dz = z - trail(x);
  const bank = ease(clamp((abs(dz) - 1.33) * 0.36, 0, 1));
  const ridge = dz < 0 ? 1.19 + 0.63 * noise(x * 0.86, z * 0.37) : 0.28 + 0.72 * noise(x * 1.68, z * 0.67);
  const blend = ease(clamp((x + 28) / 3, 0, 1)) * ease(clamp((10 - abs(z)) / 2.1, 0, 1));
  const road = (b - 0.149) * (0.275 + 5.16 * bank) + max(0, -x - 4) * 0.052 + bank * ridge;
  const edge = 1 - ease(clamp((abs(dz) - 4.375 - 0.347 * max(0, -x - 5)) / 3.05, 0, 1));
  return lerp(base, road, west * edge * blend);
}

// Sand in the voids and a chevron imprint left by the tread. The two ruts
// share one mipmapped mask, with independent phase and local erosion.
function tracks(mat) {
  const rand = seed(393);
  const print = drawing(512, 128, (g, w, h) => {
    const shade = g.createLinearGradient(0, 0, 0, h);
    for (const [p, c] of [
      [0, "#000"],
      [0.14, "#1a1a1a"],
      [0.3, "#707070"],
      [0.7, "#6d6d6d"],
      [0.91, "#1f1f1f"],
      [1, "#000"],
    ])
      shade.addColorStop(p, c);
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    for (let i = -1; i <= 16; i++) {
      for (const s of [-1, 1]) {
        g.save();
        g.translate(i * 32 + (s < 0 ? 8 : 0), 64);
        g.scale(1, s);
        g.fillStyle = "#eaeaea";
        g.beginPath();
        g.moveTo(0, 5);
        g.lineTo(18, 3);
        g.lineTo(29, 28);
        g.lineTo(19, 38);
        g.lineTo(12, 33);
        g.fill();
        g.fillStyle = "#a0a0a0";
        g.fillRect(12, 37, 19, 10);
        g.restore();
      }
    }
    for (let i = 0; i < 4800; i++) {
      g.fillStyle = rand() < 0.7 ? "#00000052" : "#1818184b";
      g.fillRect(rand() * w, rand() * h, rand() * 7 + 1, rand() * 3 + 1);
    }
  });
  print.wrapS = T.RepeatWrapping;
  print.colorSpace = T.NoColorSpace;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.treadMask = { value: print };
    shader.vertexShader =
      "attribute vec2 route; varying vec2 roadUV;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nroadUV=route;");
    shader.fragmentShader =
      "varying vec2 roadUV; uniform sampler2D treadMask;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
      #include <map_fragment>
      float center=roadUV.y;
      float offset=(abs(center)-.765)/.423;
      float track=texture2D(treadMask,vec2(.667*roadUV.x+.371*sign(center),.5+offset)).r;
      float patchiness=.6+.22*sin(3.44*roadUV.x+center)+.206*cos(roadUV.x*1.8-center*1.5);
      float wear=1.-smoothstep(2.3,5.2,roadUV.x);
      float rut=track*wear*patchiness*(1.-smoothstep(.37,.49,abs(offset)));
      diffuseColor.rgb*=1.-.657*rut;
    `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.432*rut,.39,.99);
    `,
        );
  };
  mat.addEventListener("dispose", () => print.dispose());
}
function apron(root) {
  const map = groundTexture();
  const mat = finish(0xffffff, 0.906, 0.034, { map, bumpMap: map, bumpScale: 0.38, vertexColors: true });
  tracks(mat);
  const route = [],
    geo = new T.PlaneGeometry(38, 20, 210, 111);
  map.repeat.x *= 1.9;
  geo.translate(-9, 0, 0);
  geo.rotateX(-Math.PI / 2);
  const a = geo.attributes.position;
  const c = new T.Color(),
    data = [],
    soil = new T.Color(0xa7866e),
    stone = new T.Color(0x716362);
  const turf = new T.Color(0x87823e);
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i),
      h = slope(x, z);
    a.setY(i, h);
    const dz = z - trail(x);
    const verge = clamp((abs(dz) - 1.07) * 1.6 + (noise(x * 0.909, z * 1.47) - 0.51) * 1.48, 0, 1);
    const turnout = ease(clamp((x - 2.3) * 0.37, 0, 1)) * ease(clamp((z - 0.505) * 0.6, 0, 1));
    route.push(x, dz + 0.064 * sin(x * 1.67 + dz));
    c.copy(soil)
      .lerp(stone, 0.5 + noise(x * 1.3, z * 1.337) * 0.47)
      .lerp(turf, verge * (0.98 - 0.77 * turnout));
    const track = exp(-pow((abs(dz) - 0.78) * 4, 2)) * clamp((5 - x) / 2, 0, 1);
    c.multiplyScalar(0.5 + 0.71 * noise(x * 0.95, z * 1.94) + 0.33 * noise(x * 4, z * 3) - 0.17 * track);
    data.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(data, 3));
  geo.setAttribute("route", new T.Float32BufferAttribute(route, 2));
  geo.computeVertexNormals();
  const ground = mesh(root, mat, geo);
  ground.castShadow = false;
  return ground;
}

export function country(scene, uniforms, renderer, software) {
  const root = group(scene);
  const wall = group(root),
    peaks = distant(wall, uniforms, software);
  peaks.layers.enable(2);
  sections(scene, peaks, 18);
  const reflections = lake(root, uniforms, renderer, software);
  const path = apron(root);
  sections(scene, path, 8);
  return {
    reflect: reflections.draw,
    release: reflections.release,
    show(id) {
      const desert = id === "rock",
        forest = id === "pines";
      uniforms.desert.value = +desert;
      uniforms.forest.value = +forest;
      path.material.color.setHex(desert ? 0xff9b73 : forest ? 0xb4c489 : 0xffffff);
      wall.rotation.y = desert ? 2.08 : 0;
      wall.scale.y = desert ? 0.384 : 1;
      reflections.show(!desert);
    },
  };
}
