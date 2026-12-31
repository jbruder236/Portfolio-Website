// Show the nearest skin of the previous clean lap exactly once per pixel.
// A depth-only pass stops windows, seats and wheels accumulating opacity
// as the two vehicles overlap. Bake only a reduced copy of the model.
import * as T from "../../web/vendor/three.module.min.js";
import { batch, group, mesh } from "./parts.js";
import { drivingDetail } from "./lod.js";
import { angle } from "./circuit.js";

const { lerp, smoothstep } = T.MathUtils;
export function timeGhost(source) {
  const root = source.root.clone();
  // The copy may share buffers with the live car. Never let a merge
  // dispose the live buffers, or turn the showroom reflection blue.
  drivingDetail({ root, rider: source.rider }, 1.78);
  const shell = group();
  const eye = new T.Matrix4();
  root.updateWorldMatrix(true, true);
  eye.copy(root.matrixWorld).invert();
  const surface = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthFunc: T.EqualDepth,
    uniforms: { strength: { value: 1 } },
    vertexShader: `
      varying float edge;
      varying float height;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        vec3 norm=normalize(normalMatrix*normal);
        float front=clamp(dot(norm,-normalize(pos.xyz)),0.,1.);
        edge=pow(1.-front,2.1);
        height=position.y;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader: `
      uniform float strength;
      varying float edge;
      varying float height;
      void main(){
        float lift=clamp(height*.8,0.,1.);
        vec3 col=mix(vec3(.026,.31,.46),vec3(.12,.78,1.),lift);
        col=mix(col,vec3(.72,1.,1.),edge);
        gl_FragColor=vec4(col,(.26+.12*lift+.44*edge)*strength);
        #include <colorspace_fragment>
      }`,
  });
  root.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry.attributes.normal) return;
    const part = mesh(shell, surface, o.geometry.clone());
    part.applyMatrix4(new T.Matrix4().multiplyMatrices(eye, o.matrixWorld));
  });
  batch(shell);
  const skin = shell.children[0];
  const first = surface.clone();
  first.colorWrite = false;
  first.depthWrite = true;
  first.depthFunc = T.LessEqualDepth;
  const seal = mesh(shell, first, skin.geometry);
  for (const o of [skin, seal]) {
    o.castShadow = o.receiveShadow = false;
  }
  seal.renderOrder = 7;
  skin.renderOrder = 8;
  const bike = !!source.rider;

  return {
    root: shell,
    pose(p, road, time, lap) {
      if (!lap) {
        shell.visible = false;
        return;
      }
      const n = time * 10,
        i = Math.floor(n);
      const a = lap.samples[i],
        b = lap.samples[i + 1];
      shell.visible = false;
      if (!b) return;
      const f = n - i;
      const s = lerp(a[0], b[0], f);
      const distance = Math.abs(s - p.s);
      const alpha =
        smoothstep(distance, bike ? 1.8 : 3.1, bike ? 5.5 : 8) * (1 - smoothstep(distance, 126, 183));
      if (alpha <= 0.001) return;
      const at = road(s, lerp(a[1], b[1], f));
      const lean = lerp(a[2], b[2], f);
      const heading = a[3] + angle(a[3], b[3]) * f;
      const c = Math.cos(heading),
        sn = Math.sin(heading);
      shell.position.set(at.x, at.y + 0.013 + (bike ? 0.056 * Math.abs(lean) : 0), at.z);
      shell.rotation.set(
        -Math.atan(at.slope * c + at.bank * sn),
        at.yaw - heading,
        lean - Math.atan(at.bank * c - at.slope * sn),
        "YXZ",
      );
      surface.uniforms.strength.value = alpha;
      shell.visible = true;
    },
    dispose() {
      shell.removeFromParent();
      skin.geometry.dispose();
      first.dispose();
      surface.dispose();
    },
  };
}
