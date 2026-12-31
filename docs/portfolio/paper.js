import * as T from "../web/vendor/three.module.min.js";
import { drawSpread } from "./bench.js";
import { readPages } from "./pages.js";

function spread() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const image = new T.CanvasTexture(canvas);
  image.anisotropy = 4;
  return {
    value: image,
    paint(example, step, selection) {
      drawSpread(ctx, example, step, selection, true);
      image.needsUpdate = true;
    },
  };
}

// A unit plane is exactly one spread. The placement matrix comes from
// the desktop model. The local normal is in meters and faces the lamp.
// Integrating a varying tangent angle preserves the length of the sheet
// as the corner lifts first and the binding resists the turn.
const vertex = `
  varying vec2 st;
  varying vec3 at;
  uniform float progress, direction;
  void main() {
    st=uv;
    vec3 p=vec3(position.xy,.00011);
    #ifdef LEAF
      float phase=progress*3.14159265;
      float bend=.87*sin(2.*phase);
      float angle=phase-.5*bend+.41*sin(phase)*(.5-uv.y);
      float end=angle+bend*uv.x;
      vec2 along=abs(bend)<.0005 ? uv.x*vec2(cos(angle),sin(angle))
        : vec2(sin(end)-sin(angle),cos(angle)-cos(end))/bend;
      p.x=direction*.5*along.x;
      p.z+=.00019+.129*along.y;
    #endif
    at=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`;
const fragment = `
  varying vec2 st;
  varying vec3 at;
  uniform sampler2D previous, current;
  uniform float progress, direction;
  void main() {
    vec2 q=st;
    float shadow=1.;
    float lift=sin(progress*3.14159265);
    #ifdef LEAF
      bool prior=gl_FrontFacing==(direction>0.);
      q.x=.5+direction*(prior?.5:-.5)*st.x;
      vec3 physical=at*vec3(.258,.18,1.);
      vec3 normal=normalize(cross(dFdx(physical),dFdy(physical)));
      vec3 lamp=normalize(vec3(.19,.096,.318)-physical);
      shadow=.54+.54*max(0.,dot(normal,lamp))+.18*lift;
    #else
      bool prior=direction*at.x<0. && progress<1.;
      // A soft contact shadow crosses the crease under the bent leaf.
      float reach=.46*direction*cos(progress*3.14159265)-.22*lift;
      float x=at.x*sign(reach);
      float blur=.019+.086*lift;
      float footprint=smoothstep(-blur,blur,x)*(1.-smoothstep(abs(reach)-blur,abs(reach)+blur,x));
      shadow=1.-.35*lift*footprint-.18*lift*exp(-12.*abs(at.x));
    #endif
    vec3 a=texture2D(previous,q).rgb,b=texture2D(current,q).rgb;
    vec3 paper=prior?a:b;
    vec2 l=at.xy-vec2(.52,.33);
    float falloff=1.03-.146*dot(l,l);
    float gutter=1.-.16*exp(-30.*abs(at.x));
    vec3 light=vec3(1.04,.882,.723)*falloff*shadow*gutter;
    vec3 color=paper*light+vec3(.031,.009,.002);
    gl_FragColor=vec4(color,1.);
  }`;

export function openBook({ canvas, room, screen, mark, enabled, rayAt, reduce, sound }) {
  const group = new T.Group();
  group.matrixAutoUpdate = false;
  group.matrix.copy(screen).invert();
  let front = spread(),
    back = spread();
  const uniforms = {
    progress: { value: 1 },
    direction: { value: 1 },
    previous: { value: back.value },
    current: { value: front.value },
  };
  const piece = (turning) => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(1, 1, turning ? 36 : 1, turning ? 10 : 1),
      new T.ShaderMaterial({
        uniforms,
        vertexShader: vertex,
        fragmentShader: fragment,
        side: T.DoubleSide,
        defines: turning ? { LEAF: 1 } : {},
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = turning ? 2 : 1;
    group.add(mesh);
    return mesh;
  };
  piece(false);
  const leaf = piece(true);
  leaf.visible = group.visible = false;
  const refresh = room.mountOverlay(group);
  let start = null;
  function finish() {
    leaf.visible = false;
    uniforms.progress.value = 1;
    start = null;
  }
  function paint(data, step, selection, turn) {
    if (turn && !reduce.matches) {
      [front, back] = [back, front];
      uniforms.previous.value = back.value;
      uniforms.current.value = front.value;
      uniforms.direction.value = turn;
      uniforms.progress.value = 0;
      start = performance.now();
      leaf.visible = true;
    } else finish();
    front.paint(data, step, selection);
    refresh();
  }
  function point(e) {
    const { origin: o, direction: d } = rayAt(e).applyMatrix4(screen);
    if (d.z >= 0 || o.z <= 0) return;
    const t = -o.z / d.z,
      x = 512 * (0.5 + o.x + t * d.x),
      y = 360 * (0.5 - o.y - t * d.y);
    if (x >= -8 && x < 520 && y >= -8 && y < 368) return { x, y };
  }
  const reader = readPages({
    canvas,
    sound,
    mark,
    paint,
    point,
    enabled: () => enabled() && group.visible,
  });
  return {
    write: reader.write,
    open(example, step, trace) {
      group.visible = true;
      back.value.needsUpdate = true;
      reader.write(example, step, trace, true);
    },
    close() {
      if (!group.visible) return;
      group.visible = false;
      reader.reset();
      finish();
      // The folded book is part of the static room. Release the two
      // high-DPI texture allocations while the reader explores elsewhere.
      front.value.dispose();
      back.value.dispose();
      refresh();
    },
    draw(now) {
      if (start === null) return;
      const t = T.MathUtils.clamp((now - start) / 521, 0, 1);
      if (t >= 1 || reduce.matches) finish();
      else uniforms.progress.value = t * t * (3 - 2 * t);
      refresh();
    },
  };
}
