import * as T from "../../web/vendor/three.module.min.js";
import { batch, group, mesh, plane, seed } from "../arcade/parts.js";
import { shrubs } from "./brush.js";
import { strata, pillar, ledge, sculpt } from "./outcrops.js";
import { air } from "./sky.js";
import { noise, slope, sections } from "./terrain.js";

const { sin, cos, abs, min } = Math;
const { lerp } = T.MathUtils;
const pool = -1.746;
const crest = (x) => 5.279 + 0.146 * noise(x * 1.513, 31) + 0.051 * sin(x * 1.347);
const lip = (x) => -17.537 + noise(x * 0.575, 53) * 0.709 + 0.198 * sin(x * 1.3);

function patch(root, mat, n, m, point) {
  const geo = new T.PlaneGeometry(1, 1, n, m);
  const a = geo.attributes.position,
    { uv } = geo.attributes;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, ...point(uv.getX(i), 1 - uv.getY(i)));
  geo.computeVertexNormals();
  const o = mesh(root, mat, geo);
  o.layers.enable(2);
  return o;
}

// A fractured shelf, with a broad top, sharp bedding plane, stepped
// nose and a few broken corners. The next course can sit well back.
function shelf(parent, mat, x, top, z, w, h, d, tilt = 0) {
  const small = h < 0.557 || w < 0.862 || abs(x) > 9.228;
  const profile = small
    ? [
        [0, 0],
        [0.079, 0.844],
        [0.21, 1],
        [0.836, 1.031],
        [0.966, 0.909],
        [1, 0],
      ]
    : [
        [0, 0],
        [0.05, 0.85],
        [0.18, 1],
        [0.43, 0.984],
        [0.754, 1.041],
        [0.9, 0.98],
        [1, 0.911],
        [1, 0],
      ];
  const square = (v) => Math.sign(v) * Math.abs(v) ** 0.406;
  return sculpt(parent, mat, profile.length - 1, small ? 8 : 12, (t, a) => {
    const [v, r] = profile[Math.round(t * (profile.length - 1))];
    const sx = square(cos(a)),
      sz = square(sin(a));
    const shear = noise(1.369 * x + sx * 3.47, z + sz * 2.773) - 0.51;
    const chip = noise(11 * sx + top * 8.12, sz * 12.5 + v * 0.77) - 0.48;
    const f = r * (0.999 + 0.26 * shear + 0.171 * chip);
    const wx = w * sx * f,
      wz = d * sz * f;
    const y = top + (v - 1) * h + wx * tilt + wz * 0.051 + h * (shear * 0.118 + chip * 0.091) * r;
    return [x + wx + 0.088 * wz, y, z + wz - 0.076 * wx];
  });
}
function gorge(root, u, slow, plants) {
  const rand = seed(5483),
    mat = strata(u);
  const rocks = group(root);
  // Each slab sits slightly proud of the one above. Leave a dark hollow
  // behind the curtain so daylight is visible between the individual runs.
  patch(rocks, mat, 79, 36, (s, t) => {
    const x = lerp(-16, 16, s),
      y = crest(x) - t * 9.67;
    const seam = sin(t * 88 + x * 0.273);
    const ledges = noise(x * 0.741, y * 2.36);
    const face = lip(x) - 0.24 + 0.19 * seam + 0.358 * ledges + 0.317 * noise(x, y) - 0.702 * min(1, t * 13);
    return [x, y, face];
  });
  patch(rocks, mat, 81, 6, (s, t) => {
    const x = lerp(-17, 17, s);
    return [x, crest(x) - 0.049 + 0.112 * noise(x * 2, t * 19), lip(x) + 0.091 - t * 14];
  });
  for (let j = 0; j < 34; j++) {
    const x = (rand() - 0.5) * 18;
    pillar(
      rocks,
      mat,
      x,
      crest(x) - 0.64,
      lip(x) - 0.359,
      0.285 + rand() * 0.804,
      0.565 + rand() * 0.164,
      0.426,
      ledge,
      0.473,
      0.076,
      12,
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = side * (7.61 + i * 1.213 + rand() * 0.947);
      const z = -18.04 + i * 1.139 + rand() * 0.522;
      const top = 5.67 + i * 0.666 + rand() * 1.32;
      const dip = (rand() - 0.5) * 0.124;
      let y = top;
      while (y > -3.1) {
        const h = 0.291 + rand() ** 1.57 * 1.094;
        const e = 0.73 * noise(x * 1.04, y * 0.571) + 0.316 * rand();
        const face = x + side * (e - 0.49);
        const front = z + e * 1.14 + 0.376 * rand();
        const w = 1.84 + rand() * 0.508;
        shelf(rocks, mat, face, y, front, w, h * 1.17, 2.26 + e, dip);
        if (rand() > 0.48) {
          // Thin shale fragments and plants root in horizontal cracks.
          const X = face - side * (w * 0.956);
          shelf(rocks, mat, X, y - 0.022, front + 1.21, 0.47 + rand() * 0.637, h * 0.456, 0.62, dip);
          if (rand() > 0.25) plants.bush(X, y - 0.243, front + 1.432, 0.625 + rand() * 0.83);
        }
        y -= h * 0.957;
      }
      for (let j = 0; j < 8; j++)
        plants.bush(x + rand() * 2 - 1.437, top - 0.196, z + 0.7 + rand() * 1.83, 1.017 + rand() * 1.831);
    }
    for (let j = 0; j < 29; j++) {
      const x = side * (6.83 + rand() * 5.43),
        z = -16.3 + rand() * 7.247;
      const y = -1.84 + rand() ** 0.761 * 3.27;
      shelf(rocks, mat, x, y, z, 1.23 + rand() * 1.07, y + 3.721, 1.394, 0.143 * (rand() - 0.5));
      plants.bush(x, y - 0.163, z, 1.618 + rand() * 1.69);
    }
  }
  // A broken line of young trees above the lip, with a gap at midstream.
  for (let j = 0; j < 107; j++) {
    const x = rand() * 26 - 13;
    const z = -21.774 - rand() * 4.982;
    plants.bush(x, crest(x) - 0.358, z, 1.246 + rand() * 3.09);
  }
  // Let the falling water break over a broken terrace halfway down.
  for (let j = 0; j < 22; j++) {
    const x = -5.271 + rand() * 6.48;
    shelf(
      rocks,
      mat,
      x,
      1.043 + rand() * 0.181,
      -16.34,
      0.536 + rand() * 0.689,
      4.108,
      1.32 + rand() * 0.229,
      -0.036,
    );
  }
  for (const [y, x, z, w, h, d] of [
    [5.413, 1.973, -16.775, 1.201, 0.424, 1.046],
    [5.054, 1.915, -16.76, 1.029, 0.258, 1.063],
    [4.861, 1.786, -16.729, 0.976, 0.715, 1.084],
    [4.321, 1.854, -16.871, 0.842, 0.346, 0.918],
    [4.026, 1.873, -16.691, 0.947, 1.608, 0.921],
    [2.736, 1.864, -16.723, 0.861, 0.869, 1.214],
    [2.126, 1.811, -16.632, 1.021, 1.054, 1.108],
    [1.21, 2.021, -16.717, 1.007, 0.433, 1.325],
    [0.945, 1.958, -16.544, 1.253, 1.431, 1.321],
    [-0.16, 2.124, -16.176, 1.363, 2.886, 1.611],
    [0.261, 3.754, -15.854, 1.157, 3.071, 0.851],
    [-0.351, 4.837, -15.5, 1.167, 3.263, 0.853],
  ])
    shelf(rocks, mat, x, y, z, w, h, d, 0.047);
  // Two stray rocks poke through the current at the top. A dark boulder
  // in the pool catches some of the spray off the bottom step.
  shelf(rocks, mat, -3.922, 5.547, -17.346, 0.384, 0.406, 0.406, -0.06);
  shelf(rocks, mat, -0.613, 5.53, -17.147, 0.459, 0.312, 0.377, 0.105);
  shelf(rocks, mat, -3.311, -0.671, -10.985, 1.05, 2.016, 0.857, 0.126);
  shelf(rocks, mat, -3.862, -0.913, -10.951, 0.63, 1.58, 0.738, 0.21);
  for (let j = 0; j < (slow ? 25 : 48); j++) {
    const x = rand() * 13.71 - 6.874,
      z = -16.479 + rand() * 6.934;
    if (abs(x) < 2.79 || (x > 2.572 && x < 5.847)) continue;
    pillar(
      rocks,
      mat,
      x,
      -3.517,
      z,
      0.465 + rand() * 0.837,
      1.764 + rand() ** 1.83 * 1.661,
      0.816 + rand() * 0.241,
      ledge,
      0.819,
      rand() * 0.121,
      11,
    );
  }
  for (let j = 0; j < 119; j++) {
    const x = (rand() - 0.5) * 14.123,
      z = -3.863 - rand() * 4.37;
    if (abs(x) < 2.46) continue;
    plants.bush(x, slope(x, z) - 0.186, z, 0.742 + rand() * 0.867);
  }
  // Low undergrowth carries the forest into the foreground without
  // hiding the view across the water from the tent.
  for (let i = 0; i < 82; i++) {
    const a = (rand() - 0.197) * 1.913,
      r = 6.69 + rand() * 0.831;
    const x = cos(a) * r,
      z = sin(a) * r;
    if (x > 3.31 && z > -0.493 && z < 4.781 && x < 7.316) continue;
    plants.bush(x, slope(x, z) - 0.113, z, 0.624 + rand() * 0.988);
  }
  for (const [x, z, h, pale] of [
    [-4.48, -4.695, 5.31, true],
    [-5.49, -4.694, 5.848],
    [-3.939, -3.317, 2.91],
    [5.428, -4.831, 5.776],
    [4.069, -5.398, 3.33, true],
    [6.439, -3.384, 5.012, true],
    [-4.051, 4.718, 4.037],
    [5.72, 5.21, 5.724, true],
    [-3.764, 5.468, 6.219, true],
    [7.214, 1.679, 4.996],
    [0.041, 5.299, 6.365],
  ])
    plants.broadleaf(x, slope(x, z), z, h, pale);
  for (let i = 0; i < 17; i++) {
    const x = i * 1.2 - 9.6;
    plants.broadleaf(x, 4.819, -23.743 + rand() * 2.246, 1.423 + rand() ** 1.531 * 5.076, i % 3 === 0);
  }
  batch(rocks, "gorge");
  rocks.traverse((o) => o.layers.enable(2));
  return rocks;
}
const streamVertex = `
  varying vec2 st;
  varying vec3 pos;
  void main(){
    st=uv;
    pos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }
`;
function cascade(root, u, x0, x1, { lower = false, right = false } = {}) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...u,
      span: { value: x1 - x0 },
      offset: { value: x0 },
      rightRun: { value: +right },
      lower: { value: +lower },
    },
    transparent: true,
    // Keep the stone behind the curtain out of the contact-shadow pass.
    depthWrite: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: streamVertex,
    fragmentShader:
      air +
      `
      varying vec2 st;
      varying vec3 pos;
      uniform float span, offset, lower, rightRun;
      void main(){
        float s=st.x;
        float t=1.-st.y;
        float path=s*span+offset;
        float run=t-elapsed*(.916+.336*lower-.174*rightRun);
        // t follows a parcel of falling water. Geometry accelerates as
        // t squared, stretching each streak toward the bottom of the fall.
        float split=smoothstep(.13,.92,t);
        float wave=noise2(vec2(path*3.76,run*4.43));
        float jitter=(wave-.47)*(.153+.448*split);
        float x=path+jitter+.028*sin(path*19.+t*3.);
        float bank=min(s,1.-s);
        float inside=smoothstep(.001,.068,bank+(.137+.166*split)*(wave-.616)+.187*jitter);
        float ribs=.657*n2(vec2(4.12*x,2.181))+.343*n2(vec2(13.7*x,3.147));
        float flume=.6*n2(vec2(x*23.83,run*3.241))+.4*n2(vec2(x*36.21,run*9.721));
        float splash=n2(vec2(x*127.,run*53.));
        float breakup=noise2(vec2(x*14.,run*22.16));
        float foam=.058*lower+.195*smoothstep(.794,1.,t)+.105*(1.-smoothstep(.01,.149,t));
        float cut=smoothstep(.11,.23,abs(path+2.601))+.586;
        float fill=.478*ribs+.376*flume+.236*wave+.146*splash+.288*breakup-.371;
        fill+=foam-.18*(1.45-cut)*(1.-lower)*(1.-split);
        float alpha=smoothstep(.214,.506,fill);
        float w=smoothstep(.282,.663,fill);
        vec3 rock=vec3(.021,.042,.044);
        vec3 water=mix(vec3(.095,.237,.251),vec3(.489,.643,.731),wave);
        vec3 spray=vec3(1.128,1.257,1.386)*(.76+.351*breakup);
        vec3 color=mix(mix(rock,water,smoothstep(.11,.442,fill)),spray,w);
        color*=.827+.245*wave+.141*rightRun;
        color*=mix(vec3(1.),vec3(.128,.237,.429),night);
        if(alpha*inside < .126) discard;
        gl_FragColor=vec4(color,alpha*inside);
      }`,
  });
  const o = patch(root, mat, 57, 23, (s, t) => {
    const a = lerp(x0, x1, s);
    const drop = lower ? 1.285 + noise(a * 6, 4) * 0.163 : crest(a) + 0.129;
    const end = lower || right ? pool - 0.239 : 0.877;
    const warp = (noise(a * 6.81, t * 1.066) - 0.53) * 0.287;
    const fan = right ? T.MathUtils.smoothstep(t, 0.516, 1) : t * t;
    const cross = (s - 0.5) * fan;
    const x = a + warp * t + (lower ? 0.622 : right ? 2.744 : 0.265) * cross + (right ? 1.115 * fan : 0);
    const y = drop - (drop - end) * t * t + warp * t * 0.61;
    const z = lower
      ? -14.989 + t * 1.922
      : lip(a) - 0.167 + t * (right ? 2.822 : 2.473) + (right ? 0.848 * fan : 0);
    return [x, y, z + warp * (0.223 + 0.461 * t)];
  });
  o.renderOrder = lower ? 5 : 3;
}

function froth(root, u, x, y, z, w, terrace = false) {
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: streamVertex,
    fragmentShader:
      air +
      `
      varying vec2 st;
      varying vec3 pos;
      void main(){
        vec2 uv=st*2.-1.;
        float mist=noise2(pos.xy*vec2(2.479,4.187)+pos.z*.369+vec2(elapsed*.312,-elapsed*1.219));
        float field=smoothstep(.026,.672,1.-dot(uv,uv)+.94*(mist-.5));
        float alpha=smoothstep(.172,.74,mist)*field;
        gl_FragColor=vec4(mix(vec3(1.261,1.34,1.44),vec3(.126,.224,.442),night),alpha);
      }`,
  });
  const spray = plane(root, mat, x, y + 0.178, z, w, terrace ? 0.887 : 1.384);
  spray.layers.enable(2);
  spray.renderOrder = 6;
  if (terrace) return;
  const floor = plane(root, mat, x, pool + 0.03, z + 0.138, w, 4.38);
  floor.rotation.x = -Math.PI * 0.5;
  floor.renderOrder = 7;
}

// Small repeating ballistic arcs at the ledge and in the plunge pool.
// One set of positions feeds the animated and the still frame.
function droplets(parent, u, slow) {
  const r = seed(507),
    positions = [],
    phases = [];
  for (const [x, y, z, w, count] of [
    [-1.986, 1.09, -14.403, 6.112, 630],
    [-1.873, pool, -12.868, 7.114, 440],
    [4.694, pool, -13.461, 3.323, 279],
  ]) {
    for (let i = 0; i < count * (slow ? 0.36 : 1); i++) {
      positions.push(x + w * (r() - 0.5), y - 0.031, z + 0.842 * (r() - 0.52));
      phases.push(r(), r(), r());
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("phase", new T.Float32BufferAttribute(phases, 3));
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float elapsed;
      attribute vec3 phase;
      varying float dust;
      void main(){
        float t=fract(phase.x+elapsed*(1.84-.81*phase.y));
        vec3 place=position+vec3((phase.z-.5)*1.61*t,(.62+3.27*phase.y)*t*(1.-t),t*(.66+.866*phase.z));
        vec4 eye=modelViewMatrix*vec4(place,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((1.3+phase.x*2.11)*12./-eye.z,1.,6.);
        dust=.818*(1.-t*t);
      }`,
    fragmentShader: `
      varying float dust;
      uniform float night;
      void main(){
        vec2 d=2.*gl_PointCoord-1.;
        gl_FragColor=vec4(mix(vec3(1.3,1.41,1.52),vec3(.162,.31,.558),night),max(0.,1.-dot(d,d))*dust);
      }`,
  });
  const jet = new T.Points(geometry, mat);
  jet.renderOrder = 8;
  parent.add(jet);
}

export function waterfall(scene, u, slow) {
  const root = group(scene);
  const plants = shrubs(group(root), true);
  const walls = gorge(root, u, slow, plants);
  for (const face of [...walls.children]) sections(scene, face, 20);
  plants.end();
  cascade(root, u, -4.87, 1.093);
  cascade(root, u, 2.796, 4.139, { right: true });
  cascade(root, u, -5.338, 1.363, { lower: true });
  froth(root, u, -1.91, 1.21, -14.53, 7.443, true);
  froth(root, u, -2.039, pool, -13.379, 8.122);
  froth(root, u, 4.638, pool, -13.057, 4.633);
  droplets(root, u, slow);
  return root;
}
