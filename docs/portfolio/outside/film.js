import * as T from "../../web/vendor/three.module.min.js";
import { releaseScene } from "../../web/resources.js";

// All passes use the same light response, including while dragging. Resolve
// local contrast in the depth buffer instead of baking an assembly that opens.
const fragment = `
  uniform sampler2D image, range;
  uniform mat4 inverseLens;
  uniform vec2 stepSize;
  varying vec2 texel;
  vec3 point(vec2 uv) {
    vec4 pos=inverseLens*vec4(uv*2.-1.,textureLod(range,uv,0.).r*2.-1.,1.);
    return pos.xyz/pos.w;
  }
  vec3 delta(vec2 direction,vec3 p){
    vec3 a=point(texel+direction)-p,b=p-point(texel-direction);
    return abs(a.z)<abs(b.z)?a:b;
  }
  float occlusion(){
    vec3 p=point(texel);
    if(p.z< -15.)return 1.;
    vec3 n=normalize(cross(delta(vec2(stepSize.x,0.),p),delta(vec2(0.,stepSize.y),p)));
    float radius=clamp(-p.z*.055,.038,.28);
    float px=radius/(max(-p.z,.01)*inverseLens[1][1]*stepSize.y*2.);
    float amount=0.;
    vec2 a=vec2(.93,.37);
    for(int i=0;i<14;i++){
      float t=(float(i)+1.)/14.;
      vec3 d=point(texel+a*stepSize*(1.+min(46.,px)*t*t))-p;
      float l=length(d);
      amount+=max(0.,dot(n,d)/max(l,.00001)-.112)*(1.-smoothstep(.0,radius,l));
      a=mat2(-.73737,.67549,-.67549,-.73737)*a;
    }
    return max(.29,1.-amount*.139);
  }
  void main(){
    vec3 color=texture2D(image,texel).rgb;
    #ifndef SIMPLE
      color*=occlusion();
      vec3 glare=vec3(0.);
      for(int i=0;i<4;i++){
        vec2 d=stepSize*vec2(i>=2?3.5:-3.5,i==0||i==2?-3.5:3.5);
        glare+=max(texture2D(image,texel+d).rgb-.84,vec3(0.));
      }
      color+=min(glare,vec3(3.))*.035;
    #endif
    // A gentle shoulder keeps the cream enamel and the work light distinct.
    color=max(vec3(0.),color-.0035);
    color=color*(1.12+.14*color)/(.95+color*(.8+.18*color));
    color=mix(vec3(dot(color,vec3(.22,.65,.13))),color,1.09);
    vec2 v=texel-.5;
    color*=1.03-.56*dot(v,v);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`;
export function film(renderer, software) {
  const canvas = renderer.domElement;
  const context = renderer.getContext();
  const hdr = !software && !!context.getExtension("EXT_color_buffer_float");
  let surface;
  const screen = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    image: { value: null },
    range: { value: null },
    inverseLens: { value: new T.Matrix4() },
    stepSize: { value: new T.Vector2() },
  };
  screen.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        defines: software ? { SIMPLE: 1 } : {},
        vertexShader: "varying vec2 texel; void main(){texel=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: fragment,
        depthTest: false,
        depthWrite: false,
      }),
    ),
  );
  function release(lost = false) {
    if (surface) {
      surface.dispose();
      uniforms.image.value = uniforms.range.value = null;
      surface = null;
    }
    if (lost) releaseScene(screen);
  }
  function draw(scene, camera, w, h, fast, updateShadow) {
    const limit = software ? (fast ? 164000 : 899000) : fast ? 812000 : 2370000;
    const scale = Math.min(
      fast ? 1.25 : 2,
      Math.max(fast ? 1 : 1.47, window.devicePixelRatio || 1),
      Math.sqrt(limit / (w * h)),
    );
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    if (width < 1 || height < 1) return;
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
    if (!surface)
      surface = new T.WebGLRenderTarget(width, height, {
        type: hdr ? T.HalfFloatType : T.UnsignedByteType,
        depthTexture: new T.DepthTexture(width, height, T.UnsignedIntType),
      });
    surface.setSize(width, height);
    const shadows = renderer.shadowMap;
    const restore = {
      enabled: shadows.enabled,
      type: shadows.type,
      autoUpdate: shadows.autoUpdate,
      needsUpdate: shadows.needsUpdate,
    };
    shadows.enabled = !software;
    shadows.autoUpdate = false;
    shadows.needsUpdate = updateShadow;
    shadows.type = T.PCFShadowMap;
    try {
      renderer.setRenderTarget(surface);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(null);
      Object.assign(shadows, restore);
    }
    uniforms.image.value = surface.texture;
    uniforms.range.value = surface.depthTexture;
    uniforms.inverseLens.value.copy(camera.projectionMatrixInverse);
    uniforms.stepSize.value.set(1 / width, 1 / height);
    renderer.render(screen, lens);
  }
  function prepare(scene, camera) {
    // Compile against a tiny offscreen target, with the same color space
    // as the real pass. Restore the shared garage state before yielding.
    const probe = new T.WebGLRenderTarget(2, 2);
    const shadows = renderer.shadowMap;
    const previous = { enabled: shadows.enabled, type: shadows.type };
    let programs;
    try {
      shadows.enabled = !software;
      shadows.type = T.PCFShadowMap;
      renderer.setRenderTarget(probe);
      programs = renderer.compileAsync(scene, camera);
    } finally {
      renderer.setRenderTarget(null);
      Object.assign(shadows, previous);
      probe.dispose();
    }
    return programs;
  }
  return { draw, release, prepare };
}
