import * as T from "./vendor/three.module.min.js";
import { buildWorkshop, route, wallOffset } from "./workshop.js";
import { bakedRoom } from "./lighting.js";
import { windscreen } from "./tourer.js";
import { details } from "./details.js";
import { releaseScene } from "./resources.js";

const clamp = T.MathUtils.clamp;
// Keep the depth of the actual scene, so cabinet edges and bike parts
// correctly occlude the luminous strip and the spectrum display.
function relight(target, strip, levels, depth, stereo) {
  const [base, overhead, bench, sill] = target.textures;
  const material = new T.ShaderMaterial({
    uniforms: {
      strip,
      levels,
      spectrum: { value: new Float32Array(18) },
      columns: { value: new Float32Array(72) },
      fine: { value: false },
      listening: { value: false },
      solo: { value: -1 },
      probe: { value: -1 },
      stereo: { value: stereo },
      inspect: { value: false },
      base: { value: base },
      overhead: { value: overhead },
      bench: { value: bench },
      sill: { value: sill },
      depthMap: { value: depth },
    },
    vertexShader: `
      varying vec2 at;
      void main() {
        at=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D strip, base, overhead, bench, sill, depthMap;
      uniform float levels[6], columns[72];
      uniform bool fine;
      uniform vec3 spectrum[6];
      uniform int solo, probe;
      uniform bool stereo, inspect, listening;
      varying vec2 at;
      vec3 reflectLight(vec4 sampleAt) {
        // A surface near the tape resolves a narrower swath of colors. At
        // low irradiance, blend into the broader row for softer spill.
        float strength=max(sampleAt.r,max(sampleAt.g,sampleAt.b));
        float spread=1.-smoothstep(.034,.394,strength);
        return 2.*sampleAt.rgb*texture2D(strip,vec2(sampleAt.a,.5+spread/3.)).rgb;
      }
      void main() {
        float depth=texture2D(depthMap,at).r;
        if (depth>=1.) discard;
        vec4 cached=texture2D(base,at);
        vec4 a=texture2D(overhead,at), b=texture2D(bench,at);
        vec3 glow=reflectLight(a)+reflectLight(b)+reflectLight(texture2D(sill,at));
        float vignette=1.-.235*smoothstep(.23,.771,length(at-.5));
        if (inspect) {
          // The exhibit sits in sharp focus. Defocus the room and ignore
          // obstructions when the camera moves through furniture.
          vec3 soft = vec3(0.);
          for(int i=0;i<12;i++){
            float angle=float(i)*2.4;
            vec2 offset=vec2(cos(angle),sin(angle))*sqrt(float(i)+.5)*.00136;
            soft+=texture2D(base,at+offset).rgb;
          }
          gl_FragColor=vec4((soft/12.+.34*glow)*.42*vignette+vec3(.027,.028,.049),1.);
          gl_FragDepth=1.;
          return;
        }
        // Let the strip take over from the task lights in the listening
        // view. Retain the depth, surface detail and emissive screens.
        vec3 roomTone=cached.rgb;
        if(listening){
          float lit=smoothstep(.57,1.,max(cached.r,max(cached.g,cached.b)));
          roomTone*=mix(vec3(.47,.48,.60),vec3(.91),lit);
          glow*=1.32;
        }
        vec3 color=roomTone+glow/(1.+.47*glow);
        // Roll off reflected highlights before the display transform.
        // Use one gain across RGB so a saturated solo keeps its hue even
        // on a pale wall. Screens and the tape itself stay emissive.
        float peak=max(color.r,max(color.g,color.b));
        float over=max(peak-.613,0.);
        float reflected=smoothstep(0.,.12,max(glow.r,max(glow.g,glow.b)));
        color*=1.-reflected*(over-over/(1.+2.38*over))/max(.001,peak);
        if(cached.a<(stereo ? .65 : .38)) {
          vec2 uv=vec2(a.a,b.a);
          if (cached.a<.38 && uv.y>.478 && uv.y<.501 && uv.x>.049 && uv.x<.951) {
            float cell=(uv.x-.049)/.902*100.;
            vec3 light=texelFetch(strip,ivec2(clamp(int(cell),0,99),0),0).rgb;
            color+=light*(.53+.47*step(.18,fract(cell)));
          }
          uv.y=(uv.y-(cached.a<.38?.583:.111))/(cached.a<.38?.309:.634);
          uv.x=(uv.x-.086)*7.24;
          if(uv.x>=0. && uv.x<6. && uv.y>=0. && uv.y<1.) {
            float value=levels[int(uv.x)];
            float strength=step(fract(uv.x),.798)*step(uv.y,value)*(.61+.39*step(.212,fract(uv.y*15.)));
            if(fine && cached.a<.38) {
              float column=fract(uv.x)*12.68;
              // Each column shares the tint of its solo key.
              value=columns[int(uv.x)*12+min(11,int(column))];
              float top=1.-smoothstep(-.008,.008,uv.y-value);
              strength=step(column,12.)*top*step(.001,value)*(.45+.55*step(.147,fract(column)));
              strength*=.66+.34*smoothstep(.11,.9,uv.y);
              strength+=.32*step(column,12.)*step(.014,value)*step(abs(uv.y-value),.007);
            }
            vec3 phosphor=spectrum[int(uv.x)];
            if (solo>=0 && int(uv.x)!=solo) strength*=.21;
            phosphor=mix(phosphor,vec3(1.),.065+.18*smoothstep(.71,.94,uv.y));
            color+=phosphor*strength;
          }
        }
        if(cached.a>.68 && cached.a<.825) {
          vec2 cell=clamp(vec2(a.a,1.-b.a),0.,.9999)*10.;
          ivec2 pos=ivec2(cell);
          vec3 ink=texelFetch(strip,ivec2(pos.y*10+pos.x,0),0).rgb;
          vec2 corner=abs(fract(cell)-.5);
          float radius=length(corner);
          float edge=max(corner.x,corner.y);
          float rim=1.-smoothstep(.33,.37,edge);
          float face=1.-smoothstep(.205,.255,radius);
          float foot=1.-smoothstep(.35,.39,edge);
          float detailed=1.-smoothstep(.22,1.6,length(fwidth(cell)));
          vec3 baseColor=vec3(.084,.096,.117)*(.723+.21*foot);
          vec3 diffuser=vec3(.444,.467,.461)*rim*(1.-face*.34);
          vec3 lit=diffuser+baseColor+ink*(.24+1.36*face+.96*exp(-radius*radius*8.7));
          color=mix(vec3(.195)+ink,lit,detailed);
          if(probe >= 0) {
            if(pos.y*10+pos.x == probe) {
              // A black keyline leaves the white locator clear on every hue.
              color=mix(color,vec3(.012),smoothstep(.19,.26,edge));
              color=mix(color,vec3(1.),smoothstep(.314,.365,edge));
            } else {
              color *= .68;
            }
          }
        }
        vec3 contrast=mix(color,smoothstep(.0,1.,color),.224);
        gl_FragColor=vec4(contrast*1.11*vignette,1.);
        gl_FragDepth=depth;
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  quad.renderOrder = -1;
  return quad;
}

// Each segment carries its electrical start/end fraction. The luminous core
// uses an exact lookup, while the halo interpolates the second, softer row.
function lightStrip(scene, uniform) {
  const material = new T.ShaderMaterial({
    uniforms: { strip: uniform },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec2 at;
      attribute vec3 path;
      void main(){
        at=uv;
        vec3 across=normalize(cross(path,cameraPosition-position));
        vec3 p=position+across*uv.y*.242;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D strip;
      varying vec2 at;
      void main(){
        float d=abs(at.y);
        int count=textureSize(strip,0).x;
        int group=clamp(int(at.x*float(count)),0,count-1);
        vec3 led=texelFetch(strip,ivec2(group,0),0).rgb;
        vec3 soft=texture2D(strip,vec2(at.x,.5)).rgb;
        float power=max(led.r,max(led.g,led.b));
        float aa=max(fwidth(d),.001);
        float core=1.-smoothstep(.024-aa*.34,.024+aa*.73,d);
        vec3 c=led*(core*2.06+exp(-d*19.)*1.02)+core*vec3(power*.94);
        c+=soft*.78*exp(-5.4*d);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const points = [],
    path = [],
    uv = [],
    indices = [];
  for (let i = 1; i < route.length; i++) {
    const [a, ...start] = route[i - 1],
      [b, ...end] = route[i];
    const base = points.length / 3;
    const delta = end.map((v, j) => v - start[j]);
    points.push(...start, ...start, ...end, ...end);
    for (let j = 0; j < 4; j++) path.push(...delta);
    uv.push(a, -1, a, 1, b, -1, b, 1);
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("path", new T.Float32BufferAttribute(path, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, material);
  mesh.renderOrder = 2;
  scene.add(mesh);
  return mesh;
}

function updateStrip(uniform, colors, master) {
  const count = Math.max(1, colors.length);
  if (uniform.value?.image.width !== count) {
    uniform.value?.dispose();
    uniform.value = new T.DataTexture(new Uint8Array(count * 12), count, 3);
    uniform.value.minFilter = uniform.value.magFilter = T.LinearFilter;
  }
  fillStrip(uniform.value.image.data, colors, master);
  uniform.value.needsUpdate = true;
}

// The display boosts dim LEDs without introducing a nonzero black level.
export function fillStrip(data, colors, master = 0) {
  const count = Math.max(1, colors.length);
  for (let i = 0; i < count; i++) {
    const value = parseInt(colors[i]?.slice(1) || "0", 16);
    const rgb = [value >> 16, (value >> 8) & 255, value & 255];
    // For Flow, lift the entire strip together to keep the pulse intact.
    const peak = Math.max(master, ...rgb);
    const gain = peak ? (peak / 255) ** -0.62 : 0;
    for (let j = 0; j < 3; j++) data[4 * i + j] = Math.round(rgb[j] * gain);
    data[4 * i + 3] = 255;
  }
  // Two bounded sliding averages produce the near and far reflections.
  // Start each from the previous row. Never wrap window spill to the bench.
  for (let row = 0; row < 2; row++) {
    const radius = Math.ceil(count * (row === 0 ? 0.035 : 0.068));
    for (let c = 0; c < 3; c++) {
      const offset = 4 * count * row + c;
      let total = 0;
      for (let i = 0; i < radius; i++) total += data[offset + 4 * i];
      for (let i = 0; i < count; i++) {
        if (i + radius < count) total += data[offset + 4 * (i + radius)];
        if (i > radius) total -= data[offset + 4 * (i - radius - 1)];
        const n = Math.min(count, i + 1 + radius) - Math.max(0, i - radius);
        data[offset + 4 * (count + i)] = Math.round(total / n);
      }
    }
  }
}

// Each position orbits its own subject. Limits keep the eye out of the
// walls, the chair back and the board. Only the viewpoint changes.
export const views = {
  aisle: {
    focus: [0, 1.115, -0.5],
    radius: 4.03,
    yaw: -0.018,
    pitch: 0.1,
    arc: 0.315,
    low: -0.144,
    high: 0.19,
    width: 1.047,
  },
  bench: {
    focus: [1.684 + wallOffset, 1.416, 0.386],
    radius: 2.258,
    yaw: -0.859,
    pitch: 0.042,
    arc: 0.457,
    low: -0.048,
    high: 0.254,
    width: 0.868,
  },
  bikes: {
    focus: [-1.011 - wallOffset, 0.959, 0.612],
    radius: 2.218,
    yaw: 1.739,
    pitch: 0.145,
    arc: 0.389,
    low: 0.105,
    high: 0.464,
    width: 0.949,
  },
  doorway: {
    focus: [0.021, 0.783, 0.229],
    radius: 5.227,
    yaw: Math.PI + 0.069,
    pitch: 0.029,
    arc: 0.188,
    low: -0.045,
    high: 0.196,
    width: 0.655,
  },
};

export function setOrbit(position, view, yaw, pitch) {
  const {
    radius,
    focus: [x, y, z],
  } = view;
  return position.set(
    x + radius * Math.sin(yaw) * Math.cos(pitch),
    y + radius * Math.sin(pitch),
    z + radius * Math.cos(yaw) * Math.cos(pitch),
  );
}

function controls(canvas, camera, repaint) {
  const contacts = new Map();
  const hint = document.getElementById("orbit-hint");
  const picker = document.getElementById("camera-view");
  let view = views[picker.value] || views.aisle,
    yaw = view.yaw,
    pitch = view.pitch,
    zoom = 1,
    roll = 0;
  const gesture = () => {
    const [a, b] = contacts.values();
    return { length: Math.hypot(a.x - b.x, a.y - b.y), angle: Math.atan2(a.y - b.y, a.x - b.x) };
  };
  function move(dx, dy, scale = 1, twist = 0) {
    yaw = clamp(yaw + dx, view.yaw - view.arc, view.yaw + view.arc);
    pitch = clamp(pitch + dy, view.low, view.high);
    zoom = clamp(zoom * scale, 0.84, 1.64);
    roll = clamp(roll + twist, -0.24, 0.24);
    hint.hidden = true;
    repaint();
  }
  function reset() {
    view = views[picker.value];
    yaw = view.yaw;
    pitch = view.pitch;
    zoom = 1;
    roll = 0;
    repaint();
  }
  picker.addEventListener("change", reset);
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || contacts.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener("pointermove", (e) => {
    const prev = contacts.get(e.pointerId);
    if (!prev) return;
    const before = contacts.size === 2 ? gesture() : null;
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) {
      const after = gesture();
      const twist = after.angle - before.angle;
      if (before.length > 4 && after.length > 4)
        move(0, 0, after.length / before.length, Math.atan2(Math.sin(twist), Math.cos(twist)));
    } else if (e.shiftKey) move(0, 0, 1, (e.clientX - prev.x) / canvas.clientWidth);
    else move((prev.x - e.clientX) / canvas.clientWidth, ((e.clientY - prev.y) * 0.62) / canvas.clientHeight);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => contacts.delete(e.pointerId));
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!document.fullscreenElement && !e.ctrlKey && document.activeElement !== canvas) return;
      e.preventDefault();
      move(0, 0, Math.exp(-clamp(e.deltaY, -100, 100) * 0.002));
    },
    { passive: false },
  );
  canvas.addEventListener("keydown", (e) => {
    const arrows = {
      ArrowLeft: [-0.065, 0],
      ArrowRight: [0.065, 0],
      ArrowUp: [0, 0.04],
      ArrowDown: [0, -0.04],
      q: [0, 0, 1, -0.04],
      e: [0, 0, 1, 0.04],
      "+": [0, 0, 1.12],
      "=": [0, 0, 1.12],
      "-": [0, 0, 1 / 1.12],
    };
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^[1-4]$/.test(e.key)) {
      picker.selectedIndex = Number(e.key) - 1;
      reset();
    } else if (e.key === "Home") reset();
    else if (Object.hasOwn(arrows, e.key)) move(...arrows[e.key]);
    else return;
    e.preventDefault();
  });
  document.getElementById("reset-camera").onclick = reset;
  document.getElementById("zoom-in").onclick = () => move(0, 0, 1.12);
  document.getElementById("zoom-out").onclick = () => move(0, 0, 1 / 1.12);
  return (aspect) => {
    camera.aspect = aspect;
    const { width } = view;
    const angle = Math.atan(width / clamp(aspect, 0.755, 2.12) / zoom);
    camera.fov = (angle * 360) / Math.PI;
    setOrbit(camera.position, view, yaw, pitch);
    camera.lookAt(...view.focus);
    camera.rotateZ(roll);
    camera.updateProjectionMatrix();
  };
}

// Rotated subpixel pattern in pixel units. End at the center so the
// strip, screen UVs and occlusion all use the unshifted camera.
const samples = [
  [0.4, 0.2],
  [-0.4, -0.2],
  [-0.2, 0.4],
  [0.2, -0.4],
  [0, 0],
];

// Direct outdoor links can use the same device without first building and
// baking the entire room. Studio still creates its own device by default.
export function garageDevice(canvas, context) {
  // Large canvases benefit from a lower pixel budget while orbiting.
  // CPU rasterizers also need a coarser mesh until the camera settles.
  const info = context.getExtension("WEBGL_debug_renderer_info");
  const software =
    info &&
    /swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/i.test(
      context.getParameter(info.UNMASKED_RENDERER_WEBGL),
    );
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: false, alpha: false });
  return { renderer, software };
}

// A custom camera driver can call invalidate while moving. Only the
// camera-dependent pass is rebuilt, just as it is for Studio's orbit controls.
export function createGarage(canvas, context, repaint, options = {}) {
  const { bindCamera = controls, atlas = details, stereo = true, model = buildWorkshop } = options;
  const { renderer, software } = options.device || garageDevice(canvas, context);
  const scene = new T.Scene();
  scene.background = new T.Color(0x101225);
  const camera = new T.PerspectiveCamera(38, 2, 0.1, 80);

  const cache = new T.WebGLRenderTarget(1, 1, {
    count: 4,
    depthBuffer: false,
  });
  let pass = 0,
    moving = false,
    settle;
  const position = bindCamera(canvas, camera, () => {
    pass = 0;
    moving = true;
    clearTimeout(settle);
    settle = setTimeout(() => {
      moving = false;
      pass = 0;
      repaint();
    }, 225);
    repaint();
  });
  const strip = { value: null };
  updateStrip(strip, []);
  const levels = { value: new Float32Array(6) };
  const backdrop = relight(cache, strip, levels, null, stereo);
  scene.add(backdrop);
  const leds = lightStrip(scene, strip);
  const screen = windscreen(true);
  scene.add(screen);
  // Send shader work to the driver before constructing the workshop.
  renderer.compile(scene, camera);
  const room = bakedRoom(renderer, model, atlas, software, options.upright, camera);
  backdrop.material.uniforms.depthMap.value = room.depth;
  // Portfolio exhibits use the same camera, depth and WebGL context. Studio
  // supplies no exhibit and keeps its existing room and frame budget.
  let revision = 0,
    shield;
  const exhibit = options.exhibit?.({
    scene,
    renderer,
    software,
    refresh() {
      revision++;
      repaint();
    },
  });
  // Do not queue a backlog of outdated viewpoints on a busy GPU. Poll
  // without waiting, then let the next animation frame use fresh input.
  const pending = [];
  function saturated() {
    while (pending.length) {
      if (context.clientWaitSync(pending[0], 0, 0) === context.TIMEOUT_EXPIRED) break;
      context.deleteSync(pending.shift());
    }
    return pending.length >= 2;
  }
  let failed = false,
    signature = "";
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    failed = true;
    console.warn(
      "Garage shader",
      gl.getProgramInfoLog(program),
      gl.getShaderInfoLog(vs),
      gl.getShaderInfoLog(fs),
    );
  };
  return {
    // An exhibit attached to an existing surface shares the room depth
    // test. Updating its artwork need not rebake the room's lighting.
    mountOverlay(layer) {
      scene.add(layer);
      return () => {
        revision++;
        repaint();
      };
    },
    refreshSurface() {
      pass = 0;
    },
    mount(parts, glass, bike) {
      shield = glass;
      scene.add(shield);
      return room.mount(parts, bike);
    },
    park() {
      // Free the screen-sized targets while a second scene uses this GPU.
      clearTimeout(settle);
      cache.dispose();
      room.park();
      pass = 0;
    },
    release() {
      // Detach Three's old framebuffer and texture dispose handlers during
      // context loss, before a later resize can call them on the new context.
      pending.length = 0;
      cache.dispose();
      releaseScene(scene);
      room.release();
    },
    restore() {
      pass = 0;
      failed = false;
      room.restore();
      exhibit?.restore();
    },
    draw(colors, bands, master = 0, ink = null, solo = -1, columns = null, listening = false, probe = -1) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (saturated()) return repaint();
      const motionLimit = document.fullscreenElement ? 665000 : 448000;
      const inspect = !!exhibit?.inspecting();
      backdrop.material.uniforms.inspect.value = inspect;
      leds.visible = screen.visible = !inspect;
      if (shield) shield.visible = !inspect;
      const budget = inspect
        ? moving
          ? software
            ? 193000
            : 1170000
          : software
            ? 1830000
            : 4096000
        : moving
          ? software
            ? 96000
            : motionLimit
          : software
            ? 1150000
            : 2100000;
      const scale = Math.min(
        Math.max(moving ? 1 : 1.35, devicePixelRatio || 1),
        inspect ? 2 : 1.6,
        Math.sqrt(budget / (w * h)),
      );
      const width = Math.round(w * scale),
        height = Math.round(h * scale);
      if (canvas.width !== width || canvas.height !== height) {
        renderer.setSize(width, height, false);
        pass = 0;
      }
      // Only the soft background goes through these seven attachments.
      // Draw the cabinet itself at the full canvas resolution.
      const limit = inspect ? (moving ? 291000 : 610000) : Infinity;
      const ratio = Math.min(1, Math.sqrt(limit / (width * height)));
      const columnsInCache = Math.max(1, Math.round(width * ratio));
      const rowsInCache = Math.max(1, Math.round(height * ratio));
      if (cache.width !== columnsInCache || cache.height !== rowsInCache) {
        cache.setSize(columnsInCache, rowsInCache);
        pass = 0;
      }
      const key =
        width +
        "x" +
        height +
        "/" +
        master +
        colors.join("") +
        (bands || []).join(",") +
        "/" +
        revision +
        "/" +
        solo +
        (ink?.join("") ?? "") +
        "/" +
        listening +
        "/" +
        probe;
      const count = moving || software ? 1 : samples.length;
      if (pass >= count && key === signature && !columns && !backdrop.material.uniforms.fine.value) return;
      if (pass < count) {
        position(w / h);
        // One sample per frame. Camera input immediately replaces any
        // in-progress refinement. Always read the newest LED commands.
        const [x, y] = samples[count === 1 ? samples.length - 1 : pass];
        camera.projectionMatrix.elements[8] += (2 * x) / cache.width;
        camera.projectionMatrix.elements[9] += (2 * y) / cache.height;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        room.bake(camera, cache, moving, pass, inspect);
        if (++pass < count) repaint();
      }
      signature = key;
      updateStrip(strip, colors, master);
      const uniforms = backdrop.material.uniforms;
      uniforms.solo.value = solo;
      uniforms.probe.value = probe;
      uniforms.listening.value = listening;
      uniforms.fine.value = !!columns;
      if (columns) uniforms.columns.value.set(columns);
      for (let i = 0; i < 6; i++) {
        levels.value[i] = Number.isFinite(bands?.[i]) ? Math.sqrt(clamp(bands[i], 0, 1)) : 0;
        const rgb = ink ? parseInt(ink[i].slice(1), 16) : 0x57efcf;
        uniforms.spectrum.value[3 * i] = (rgb >> 16) / 255;
        uniforms.spectrum.value[3 * i + 1] = ((rgb >> 8) & 255) / 255;
        uniforms.spectrum.value[3 * i + 2] = (rgb & 255) / 255;
      }
      exhibit?.update(inspect);
      renderer.render(scene, camera);
      const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (fence) {
        pending.push(fence);
        context.flush();
      }
      if (failed) throw Error("WebGL shader compilation failed");
    },
  };
}
