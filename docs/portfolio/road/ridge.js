import * as T from "../../web/vendor/three.module.min.js";
import { batch, group, mesh, plane, seed } from "../arcade/parts.js";
import { shrubs } from "./brush.js";
import { strata, pillar, ledge } from "./outcrops.js";
import { air } from "./sky.js";
import { noise, slope } from "./terrain.js";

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

function gorge(root, u, slow, plants) {
  const rand = seed(5483),
    mat = strata(u);
  const rocks = group(root);
  // Each slab sits slightly proud of the one above. Leave a dark hollow
  // behind the curtain so daylight is visible between the individual runs.
  patch(rocks, mat, 106, 57, (s, t) => {
    const x = lerp(-16, 16, s),
      y = crest(x) - t * 9.67;
    const seam = sin(t * 88 + x * 0.273);
    const ledges = noise(x * 0.741, y * 2.36);
    const face = lip(x) - 0.24 + 0.19 * seam + 0.358 * ledges + 0.317 * noise(x, y) - 0.702 * min(1, t * 13);
    return [x, y, face];
  });
  patch(rocks, mat, 126, 9, (s, t) => {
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
    // Flanking walls rise above the water and taper toward the camera.
    for (let i = 0; i < 9; i++) {
      const x = side * (6.64 + i * 0.939 + rand() * 1.02);
      const z = -17.863 + i * 0.849 + rand() * 1.123;
      const H = 5.44 + i * 0.492 + rand() * 2.472;
      for (let j = 0; j < 6; j++) {
        const h = 0.13 + (H + 3.8) / 6;
        const w = 1.696 + rand() * 0.873;
        const y = H - (j + 1) * (h - 0.073);
        pillar(
          rocks,
          mat,
          x + side * j * 0.186,
          y,
          z,
          w,
          h,
          2.662 + rand() * 1.24,
          ledge,
          0.47,
          (rand() - 0.5) * 0.26,
          14,
        );
      }
      for (let j = 0; j < 5; j++)
        plants.bush(x + rand() * 2 - 1.03, H - 0.493, z + rand() * 1.42, 1.867 + rand() * 1.819);
    }
    for (let j = 0; j < 22; j++) {
      const x = side * (6.13 + rand() * 4.331),
        z = -17 + rand() * 7.011,
        h = 1.472 + rand() * 3.867;
      pillar(rocks, mat, x, -3.82, z, 1.541, h, 1.482, ledge, 0.581, 0.166, 12);
      plants.bush(x, h - 4.03, z, 1.239 + rand() * 1.44);
    }
  }
  for (let j = 0; j < 48; j++) {
    const x = rand() * 29 - 14;
    if (abs(x) > 2.739 || rand() > 0.7)
      plants.bush(x, crest(x) - 0.287, -20.316 - rand() * 4, 0.52 + rand() * 2.74);
  }
  // A broken ledge catches the left curtain partway down. A second rock
  // turns the much narrower current at the right out into the pool.
  for (let i = 0; i < 21; i++) {
    const x = -5.4 + rand() * 6.612;
    pillar(
      rocks,
      mat,
      x,
      -2.973,
      -16.29,
      0.618 + rand() * 0.811,
      3.65 + rand() * 0.811,
      1.16,
      ledge,
      0.589,
      -0.089,
      15,
    );
  }
  pillar(rocks, mat, 2.073, -3.412, -16.477, 1.037, 8.808, 1.118, ledge, 0.539, -0.018, 17);
  for (let j = 0; j < 13; j++) {
    pillar(
      rocks,
      mat,
      2.141 + 0.149 * sin(j),
      4.861 - j * 0.472,
      -16.018,
      0.936 + rand() * 0.231,
      0.429 + rand() * 0.539,
      0.821 + rand() * 0.394,
      ledge,
      0.577,
      (rand() - 0.5) * 0.362,
      13,
    );
  }
  for (let i = 0; i < 8; i++) plants.bush(1.561 + 0.174 * i, 5.365, -15.406, 0.713 + 0.996 * rand());
  pillar(rocks, mat, 4.349, -3.826, -15.317, 1.69, 4.17, 1.467, ledge, 0.621, -0.235);
  for (let j = 0; j < (slow ? 25 : 48); j++) {
    const x = rand() * 13.71 - 6.874,
      z = -16.479 + rand() * 6.934;
    if (abs(x) < 2.45 || (x > 3.58 && x < 5.237)) continue;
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
  // Low undergrowth carries the island into the foreground without
  // hiding the view across the water from the tent.
  for (let i = 0; i < 82; i++) {
    const a = (rand() - 0.197) * 1.913,
      r = 6.69 + rand() * 0.831;
    const x = cos(a) * r,
      z = sin(a) * r;
    if (x > 3.31 && z > -0.493 && z < 4.781 && x < 7.316) continue;
    plants.bush(x, slope(x, z) - 0.113, z, 0.624 + rand() * 0.988);
  }
  for (const side of [-1, 1]) plants.juniper(side * 4.839, slope(4.839 * side, -4.613), -4.613, 1.787);
  batch(rocks, "gorge");
  rocks.traverse((o) => o.layers.enable(2));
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
function cascade(root, u, x0, x1, { lower = false, right = false, veil = false } = {}) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...u,
      span: { value: x1 - x0 },
      offset: { value: x0 },
      veil: { value: +veil },
      lower: { value: +lower },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: streamVertex,
    fragmentShader:
      air +
      `
      varying vec2 st;
      varying vec3 pos;
      uniform float span,offset,veil,lower;
      void main(){
        float s=st.x;
        float t=1.-st.y;
        float path=s*span+offset;
        float run=1.18*t-elapsed*(.867+.31*lower);
        float wiggle=.037*noise2(vec2(path*4.62,run*11.5))+.029*noise2(vec2(path*1.37,t*6.));
        float x=path+wiggle;
        float inside=smoothstep(.0,.07,min(s,1.-s)+wiggle*.626-.021);
        float band=.47*n2(vec2(8.17*x,2.1))+.34*n2(vec2(18.62*x,4.))+.19*n2(vec2(x*67.,11.));
        float wave=noise2(vec2(9.13*x,run*3.79));
        float striae=n2(vec2(x*41.,run*8.648));
        float spray=n2(vec2(x*67.,run*36.419));
        float foam=.189*smoothstep(.709,1.,t)+.068*lower+.105*(1.-smoothstep(.01,.15,t));
        float weight=.62*band+.248*wave+.183*striae+.112*spray+foam-.061;
        weight-=.203*smoothstep(.646,.997,texture2D(weather,vec2(path*2.3,3.21)/256.).a);
        float opaque=smoothstep(.314,.573,weight)*inside;
        float tint=smoothstep(.271,.838,weight);
        vec3 deep=vec3(.052,.163,.188);
        vec3 light=vec3(1.106,1.193,1.338);
        vec3 color=mix(deep,light,tint);
        color*=mix(vec3(1.),vec3(.126,.224,.442),night);
        float strength=mix(.95,.166,veil);
        gl_FragColor=vec4(color,opaque*strength);
      }`,
  });
  const o = patch(root, mat, 42, 24, (s, t) => {
    const a = lerp(x0, x1, s);
    const drop = lower ? 1.33 : crest(a) + 0.153;
    const end = lower || right ? pool - 0.263 : 0.773;
    const warp = (noise(a * 6.81, t * 1.066) - 0.53) * 0.349;
    const cross = (s - 0.5) * t * t;
    const x = a + warp * t + (lower ? 0.716 : right ? 1.253 : 0.181) * cross + (right ? 0.737 * t * t : 0);
    const y = drop - (drop - end) * t * t + warp * t * 0.601;
    const z = lower ? -14.834 + t * 1.884 : lip(a) - 0.176 + t * (right ? 3.144 : 2.385);
    return [x, y, z + 0.197 * warp + (veil ? 0.291 + warp * 0.711 : 0)];
  });
  o.renderOrder = lower ? 5 : veil ? 4 : 3;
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
  const spray = plane(root, mat, x, y + 0.178, z, w, 1.391);
  spray.layers.enable(2);
  spray.renderOrder = 6;
  if (terrace) return;
  const floor = plane(root, mat, x, pool + 0.03, z + 0.138, w, 4.38);
  floor.rotation.x = -Math.PI * 0.5;
  floor.renderOrder = 7;
}

export function waterfall(scene, u, slow) {
  const root = group(scene);
  const plants = shrubs(group(root), true);
  gorge(root, u, slow, plants);
  plants.end();
  for (const veil of [false, true]) {
    cascade(root, u, -4.931, 1.192, { veil });
    cascade(root, u, 3.144, 4.94, { right: true, veil });
  }
  cascade(root, u, -5.338, 1.363, { lower: true });
  froth(root, u, -1.91, 1.21, -14.53, 7.443, true);
  froth(root, u, -2.039, pool, -13.379, 8.122);
  froth(root, u, 4.533, pool, -13.163, 3.713);
  return root;
}
