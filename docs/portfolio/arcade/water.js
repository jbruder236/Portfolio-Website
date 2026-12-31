// Depth and cast shadows are stationary, so they can share one small atlas.
// The waterline comes from the same triangles that the player sees.
import * as T from "../../web/vendor/three.module.min.js";
import { half, mesh } from "./parts.js";
import { capeDeck } from "./circuit.js";
const { clamp } = T.MathUtils;

function bed(circuit, land, level, sun) {
  const { bounds, road } = circuit;
  const width = bounds.x.span + 330,
    height = bounds.z.span + 330;
  const originX = bounds.x.mid - width * 0.5,
    originZ = bounds.z.mid - height * 0.5;
  const atlas = new T.Vector4(originX, originZ, 1 / width, 1 / height);
  const res = 512;
  const data = new Uint8Array(res * res * 2);
  // The red channel covers a narrow slice of the depth range near the shore.
  for (let j = 0; j < res; j++) {
    const z = originZ + (height * (j + 0.5)) / res;
    for (let i = 0; i < res; i++) {
      const x = originX + (width * (i + 0.5)) / res;
      const depth = level - land.elevation(x, z);
      data[2 * (j * res + i)] = clamp(Math.round(64 + depth * 18), 0, 255);
    }
  }
  if (circuit.id === "cape") {
    const disc = (x, z, r, strength) => {
      const u = ((x - originX) / width) * res - 0.5,
        v = ((z - originZ) / height) * res - 0.5;
      const size = (r * res) / Math.min(width, height) + 2;
      for (let j = Math.max(0, Math.floor(v - size)); j <= Math.min(res - 1, v + size); j++)
        for (let i = Math.max(0, Math.floor(u - size)); i <= Math.min(res - 1, u + size); i++) {
          const dist = Math.hypot(((i - u) * width) / res, ((j - v) * height) / res);
          const k = 2 * (j * res + i) + 1;
          data[k] = Math.max(data[k], Math.round(strength * clamp((r - dist) * 0.5, 0, 1)));
        }
    };
    for (let s = capeDeck.start + 4; s < capeDeck.end; s += 1.6) {
      const p = road(s),
        reach = (p.y - level) / sun.y;
      disc(p.x - reach * sun.x, p.z - reach * sun.z, 12.83, 239);
      disc(p.x, p.z, 18, 38);
    }
    for (const s of [1802, 1925, 2048])
      for (const side of [-1, 1]) {
        const p = road(s, side * 9.57);
        disc(p.x, p.z, 5.85, 201);
        for (let y = 0; y < p.y - 2; y += 0.48)
          disc(p.x - (sun.x * y) / sun.y, p.z - (sun.z * y) / sun.y, 2.89, 208);
      }
  }
  const map = new T.DataTexture(data, res, res, T.RGFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return { map, atlas };
}

// Reflect the bridge alone. Prime its small target during the course load
// to avoid compiling materials on the approach. Playback uses the race clock.
function mirrorBridge(group, level, uniforms) {
  const other = new T.Scene();
  other.background = new T.Color(0);
  const parts = new T.Group();
  parts.position.y = level * 2;
  parts.scale.y = -1;
  other.add(parts);
  for (const child of group.children) {
    const material = new T.MeshBasicMaterial({ color: child.material.color, side: T.DoubleSide });
    const item = new T.Mesh(child.geometry, material);
    parts.add(item);
  }
  const extent = new T.Box3().setFromObject(parts);
  const frustum = new T.Frustum();
  let buffer;
  function render(renderer, camera) {
    const clip = uniforms.reflectionClip.value;
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    uniforms.reflecting.value = 0;
    if (
      extent.distanceToPoint(camera.position) > 355 ||
      !frustum.setFromProjectionMatrix(clip).intersectsBox(extent)
    )
      return;
    if (!buffer) {
      buffer = new T.WebGLRenderTarget(384, 224);
      uniforms.spanMap.value = buffer.texture;
    }
    const prior = renderer.getRenderTarget(),
      bake = renderer.shadowMap.needsUpdate;
    try {
      renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(buffer);
      renderer.render(other, camera);
      uniforms.reflecting.value = 1;
    } finally {
      renderer.setRenderTarget(prior);
      renderer.shadowMap.needsUpdate = bake;
    }
  }
  return {
    prepare(renderer) {
      const camera = new T.PerspectiveCamera(67, 1.8, 0.1, 800);
      const center = extent.getCenter(new T.Vector3());
      camera.position.copy(center).add(new T.Vector3(53, 46, 89));
      camera.lookAt(center);
      camera.updateMatrixWorld();
      render(renderer, camera);
      uniforms.reflecting.value = 0;
    },
    render,
    dispose() {
      buffer?.dispose();
      for (const part of parts.children) part.material.dispose();
    },
  };
}

export function water(parent, software, circuit, field, shader, vertexShader) {
  const coast = circuit.id === "cape",
    level = coast ? 0.2 : 6;
  const { map, atlas } = bed(circuit, field, level, shader.sun.value);
  const uniforms = {
    ...shader,
    tide: { value: 0 },
    bedMap: { value: map },
    frame: { value: atlas },
    reflectionClip: { value: new T.Matrix4() },
    spanMap: { value: null },
    reflecting: { value: 0 },
  };
  const sea = mesh(
    parent,
    new T.ShaderMaterial({
      uniforms,
      defines: coast && !software ? { SHOW_BRIDGE: 1 } : {},
      vertexShader,
      fragmentShader: `
    uniform vec3 sun;
    uniform sampler2D grain,bedMap;
    uniform float tide;
    uniform vec4 frame;
    #ifdef SHOW_BRIDGE
      uniform sampler2D spanMap;
      uniform mat4 reflectionClip;
      uniform float reflecting;
    #endif
    varying vec3 world;
    void main(){
      vec3 dir=normalize(world-cameraPosition);
      float range=length(world-cameraPosition);
      vec2 coord=(world.xz-frame.xy)*frame.zw;
      vec2 bed=texture2D(bedMap,clamp(coord,0.,1.)).rg;
      float border=max(abs(coord.x-.5),abs(coord.y-.5));
      bed=mix(bed,vec2(1.,0.),smoothstep(.45,.499,border));
      vec2 n=texture2D(grain,world.xz*vec2(.002,.023)+tide*vec2(.0009,-.0033)).rg-.5;
      n+=.55*(texture2D(grain,world.zx*vec2(.012,.0037)+tide*vec2(.0019,.00072)).bg-.5);
      vec3 reflected=reflect(dir,normalize(vec3(n.x*.082,1.,n.y*.148)));
      float sunPath=pow(max(0.,dot(sun,reflected)),188.);
      vec3 blue=mix(vec3(.105,.309,.387),vec3(.378,.553,.673),smoothstep(.28,1.,reflected.y));
      float bank=1.-smoothstep(.254,.887,bed.r+.054*n.y);
      blue=mix(blue,vec3(.168,.492,.481),bank*.851);
      blue+=vec3(.611,.413,.177)*sunPath;
      blue+=.103*n.x+.054*n.y;
      blue*=1.-.414*bed.g;
      #ifdef SHOW_BRIDGE
       if(reflecting>.5){
          vec4 q=reflectionClip*vec4(world,1.);
          vec2 uv=q.xy/(2.*max(.001,q.w))+.5+n*vec2(.017,.073);
          if(q.w>0. && all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
            vec3 v=texture2D(spanMap,uv).rgb;
            float coverage=smoothstep(.002,.021,max(v.r,max(v.g,v.b)));
            vec3 glint=pow(v,vec3(.47))*.579+vec3(.013,.038,.045);
            blue=mix(blue,glint,coverage*(.527+.216*n.y));
          }
       }
      #endif
      float foam=1.-smoothstep(.238,.296,bed.r+.056*n.x);
      blue=mix(blue,vec3(.711,.832,.832),foam*.55);
      gl_FragColor=vec4(mix(blue,vec3(.618,.712,.793),smoothstep(40.,624.,range)),1.);
    }
   `,
    }),
    new T.PlaneGeometry(3200, 3200),
    circuit.bounds.x.mid,
    level,
    circuit.bounds.z.mid,
  );
  sea.rotation.x = -half;
  let reflection;
  return {
    span(group) {
      if (!software) reflection = mirrorBridge(group, level, uniforms);
    },
    prepare(renderer) {
      reflection?.prepare(renderer);
    },
    draw(renderer, camera, time) {
      uniforms.tide.value = time;
      reflection?.render(renderer, camera);
    },
    dispose() {
      map.dispose();
      reflection?.dispose();
    },
  };
}
