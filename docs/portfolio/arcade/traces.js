// Marks, grit and smoke are stamped by the 20 Hz recorder. Emission is
// independent of the screen refresh rate. Shaders use the event clock,
// so pausing and dragging the playhead backwards freeze or undo a slide.
import * as T from "../../web/vendor/three.module.min.js";
import { HALF_ROAD } from "./circuit.js";
import { project, tyres, treadHeight } from "./tyres.js";

const rubberVertex = `
 attribute vec4 deposit;
 varying vec4 strip;
 uniform float clock;
 void main(){
   strip=vec4(deposit.xyz,clock-deposit.w);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const rubberFragment = `
 varying vec4 strip;
 void main(){
   if(strip.w<0.)discard;
   float x=abs(strip.x);
   float side=1.-smoothstep(.68,1.,x);
   float groove=smoothstep(.8,.99,cos(strip.x*17.3));
   float grain=fract(52.982*fract(dot(floor(strip.xy*vec2(6.,27.)),vec2(.06711,.00584))));
   float wear=.8+.2*grain-.31*groove;
   gl_FragColor=vec4(.034,.03,.037,side*wear*strip.z);
 }`;
const dustVertex = `
 attribute vec4 deposit;
 uniform float pixels,clock;
 varying float opacity,soil;
 void main(){
   float t=clock-deposit.w;
   if(t<0.||t>.93){
     gl_Position=vec4(-3.,0.,0.,1.);
     gl_PointSize=1.;
     opacity=0.;soil=0.;return;
   }
   float r=deposit.x;
   soil=deposit.y;
   vec3 drift=vec3(.35+1.95*r, 1.17+.72*r-.32*soil, -.22+1.25*r);
   vec4 eye=modelViewMatrix*vec4(position+t*drift,1.);
   float radius=.28+.36*deposit.z+(.93+.79*r)*t;
   gl_PointSize=clamp(pixels*projectionMatrix[1][1]*radius/max(-eye.z,.25),1.,256.);
   gl_Position=projectionMatrix*eye;
   opacity=(1.-smoothstep(.04,.93,t))*deposit.z*smoothstep(.34,1.36,-eye.z);
 }`;
const dustFragment = `
 varying float opacity,soil;
 void main(){
   vec2 d=gl_PointCoord*2.-1.;
   float r=dot(d,d);
   float haze=1.-smoothstep(.0,.92,r);
   vec3 tint=mix(vec3(.75,.774,.82),vec3(.77,.611,.415),soil);
   gl_FragColor=vec4(tint,haze*haze*opacity*(.118+.079*soil));
 }`;

// Each entry contains one tyre-width strip or one expanding particle.
// Only changed slots are uploaded. Even a long spin uses two draw calls.
function layer(scene, uniforms, points) {
  const capacity = points ? 8192 : 4096,
    stride = points ? 1 : 4;
  const size = capacity * stride;
  const g = new T.BufferGeometry();
  const attribute = (n) => new T.BufferAttribute(new Float32Array(n * size), n).setUsage(T.DynamicDrawUsage);
  const xyz = attribute(3),
    stamp = attribute(4);
  g.setAttribute("position", xyz);
  g.setAttribute("deposit", stamp);
  if (!points) {
    const indices = new Uint16Array(6 * capacity);
    for (let i = 0; i < capacity; i++) {
      const k = 4 * i;
      indices.set([k, k + 1, k + 2, k + 1, k + 3, k + 2], 6 * i);
    }
    g.setIndex(new T.BufferAttribute(indices, 1));
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    polygonOffset: !points,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: points ? dustVertex : rubberVertex,
    fragmentShader: points ? dustFragment : rubberFragment,
  });
  const o = points ? new T.Points(g, material) : new T.Mesh(g, material);
  o.frustumCulled = false;
  o.renderOrder = points ? 5 : 1;
  scene.add(o);
  let count = 0,
    latest = 0,
    first = 0;
  return {
    object: o,
    xyz,
    stamp,
    reset() {
      count = 0;
      first = Infinity;
      latest = -Infinity;
      o.visible = false;
      g.setDrawRange(0, 0);
    },
    add(t) {
      const start = (count++ % capacity) * stride;
      for (const a of [xyz, stamp]) {
        a.addUpdateRange(start * a.itemSize, stride * a.itemSize);
        a.needsUpdate = true;
      }
      latest = Math.max(latest, t);
      first = Math.min(first, t);
      g.setDrawRange(0, Math.min(capacity, count) * (points ? 1 : 6));
      return start;
    },
    at(t) {
      o.visible = t >= first && (!points || t <= latest + 0.94);
    },
  };
}

export function tyreEffects(scene, circuit) {
  const uniforms = { clock: { value: 0 }, pixels: { value: 400 } };
  const marks = layer(scene, uniforms, false),
    dust = layer(scene, uniforms, true);
  const viewport = new T.Vector4();
  dust.object.onBeforeRender = (renderer) => {
    uniforms.pixels.value = renderer.getCurrentViewport(viewport).w * 0.5;
  };
  let patches;
  function reset(spec) {
    patches = tyres(spec);
    marks.reset();
    dust.reset();
  }
  function edge(w, dir, x, z, dx, dz, at) {
    const d = dir * w.half * 0.99;
    const u = dz * d,
      v = -dx * d;
    const along = u * at.dx + v * at.dz,
      across = v * at.dx - u * at.dz;
    const h = treadHeight(circuit, w.s + along, w.offset + across, x + u, z + v);
    return [x + u, h + 0.008, z + v];
  }
  function rubber(w, at, t, amount, y) {
    const { x, z } = at;
    const last = w.previous;
    const next = { x, z, y: y + 0.008, t, amount, length: 0 };
    w.previous = amount > 0 ? next : null;
    if (!last || t - last.t > 0.075) return;
    const a = x - last.x,
      b = z - last.z;
    const span = Math.hypot(a, b);
    if (span < 0.04 || span > 4.6) return;
    const dx = a / span,
      dz = b / span;
    next.length = last.length + span;
    const slot = marks.add(t);
    for (const j of [0, 1]) {
      const dir = j * 2 - 1;
      const start = last[j] ?? [last.x + dz * dir * w.half, last.y, last.z - dx * dir * w.half];
      const end = (next[j] = edge(w, dir, x, z, dx, dz, at));
      marks.xyz.setXYZ(slot + j, ...start);
      marks.xyz.setXYZ(slot + j + 2, ...end);
      marks.stamp.setXYZW(slot + j, dir, last.length, last.length ? last.amount : 0, last.t);
      marks.stamp.setXYZW(slot + j + 2, dir, next.length, amount, t);
    }
  }
  function capture({ player: p, time: t, recovery }) {
    const speed = Math.hypot(p.speed, p.lateral);
    if (recovery || speed < 2.5) {
      for (const w of patches) w.previous = w.cloud = null;
      return;
    }
    project(patches, p, circuit);
    for (const [i, w] of patches.entries()) {
      const slide = p.tyres[i].scrub;
      const onRoad = Math.abs(w.offset) + w.half < HALF_ROAD;
      const mark = onRoad ? 0.62 * T.MathUtils.smoothstep(slide, 0.19, 0.85) : 0;
      const loose = w.gravel * T.MathUtils.smoothstep(speed, 3, 17);
      const smoke = T.MathUtils.smoothstep(slide, 0.59, 0.98) * T.MathUtils.smoothstep(speed, 4, 15);
      const force = Math.max(loose, smoke);
      if (force <= 0.01) w.cloud = null;
      if (!force && !mark && !w.previous) continue;
      const at = circuit.road(w.s, w.offset);
      const height = treadHeight(circuit, w.s, w.offset, at.x, at.z);
      if (onRoad && (mark || w.previous)) {
        rubber(w, at, t, mark, height);
      } else w.previous = null;
      if (force > 0.01) {
        // Set spacing in metres to keep a coherent trail at high speed.
        // Preserve the actual sub-frame birth times through a replay seek.
        const a = w.cloud;
        const b = (w.cloud = { x: at.x, y: height + 0.073, z: at.z, t });
        const span = a && t - a.t <= 0.075 ? Math.hypot(a.x - b.x, a.z - b.z) : 0;
        const steps = span > 4.6 ? 1 : Math.min(5, Math.max(1, Math.ceil(span / 0.53)));
        for (let k = 0; k < steps; k++) {
          const f = k / steps;
          const when = k ? t + (a.t - t) * f : t;
          const slot = dust.add(when);
          const r = Math.sin(when * 424.439 + i * 577.81) * 28371.49;
          const x = k ? b.x + (a.x - b.x) * f : b.x;
          const y = k ? b.y + (a.y - b.y) * f : b.y;
          const z = k ? b.z + (a.z - b.z) * f : b.z;
          dust.xyz.setXYZ(slot, x, y, z);
          dust.stamp.setXYZW(slot, r - Math.floor(r) - 0.5, w.gravel, force, when);
        }
      }
    }
  }
  return {
    reset,
    capture,
    draw(t) {
      uniforms.clock.value = t;
      marks.at(t);
      dust.at(t);
    },
  };
}
