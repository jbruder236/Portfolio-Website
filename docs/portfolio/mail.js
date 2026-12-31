import * as T from "../web/vendor/three.module.min.js";

import { printCard } from "./card.js";

const width = 0.17,
  height = width * 0.55;
function ink() {
  const texture = new T.CanvasTexture(printCard());
  texture.anisotropy = 4;
  return texture;
}

// Slide out below the lip while aligned with the letter, then turn the face
// toward the lens. A small curl flattens as the card comes to rest.
function stock() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height, 16, 16),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { ink: { value: ink() }, lift: { value: 0 }, bend: { value: 0 } },
      vertexShader: `
        varying vec2 st;
        uniform float bend;
        void main() {
          st=uv;
          vec3 p=position;
          p.z+=bend*(.007*(1.-4.*pow(abs(uv.y-.5),2.))+.012*(uv.x-.5)*(uv.y-.5));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader: `
        varying vec2 st;
        uniform sampler2D ink;
        uniform float lift, bend;
        void main() {
          vec2 at=(abs(st-.5)-.5)*vec2(1.,.55);
          vec2 corner=max(vec2(0.),at+.016);
          float dist=length(corner);
          if(dist>.016) discard;
          float shadow=mix(.62+.2*(1.-st.y),1.,lift);
          float curve=bend*.14*(st.y-.5);
          vec3 color=texture2D(ink,st).rgb;
          color*=mix(vec3(.91,.79,.67),vec3(1.),lift)*(shadow+curve);
          gl_FragColor=vec4(color,1.);
        }`,
    }),
  );
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

export function post({ room, screen, sound, reduce }) {
  const button = document.querySelector("#letter");
  const card = stock();
  const update = room.mountOverlay(card);
  const base = new T.Vector3(),
    angle = new T.Quaternion();
  screen.clone().invert().decompose(base, angle, new T.Vector3());
  const { smoothstep, clamp } = T.MathUtils;
  const contact = document.querySelector("#contact");
  const slot = { x: 0, y: 0, w: 0, h: 0 },
    front = { ...slot };
  const destination = new T.Vector3(),
    facing = new T.Quaternion();
  let open = false,
    progress = 0,
    start = 0,
    from = 0;
  function place() {
    const { x, y, w, h } = open ? front : slot;
    button.hidden = front.w < 176 || Math.min(w, h) < 36;
    button.style.left = x + "px";
    button.style.top = y + "px";
    button.style.width = w + "px";
    button.style.height = h + "px";
  }
  function position() {
    card.visible = progress > 0;
    if (!card.visible) return;
    const pull = smoothstep(progress, 0, 0.44);
    const lift = smoothstep(progress, 0.34, 1);
    const wave = Math.sin(lift * Math.PI);
    card.position
      .set(-0.004, -0.128 * pull, -0.0074 + 0.017 * smoothstep(progress, 0.35, 0.56))
      .applyQuaternion(angle)
      .add(base)
      .lerp(destination, lift);
    card.quaternion.copy(angle).slerp(facing, lift);
    card.rotateZ(-0.139 * wave);
    card.rotateY(-0.34 * wave);
    card.material.uniforms.lift.value = lift;
    card.material.uniforms.bend.value = wave;
  }
  function frame(camera, w, h) {
    // Project the slot for hit testing. Frame the open card in the free
    // space between the header and the text, including a change of aspect.
    const wide = w > h;
    const panel = contact.getBoundingClientRect();
    const left = wide ? panel.right + 0.03 * w : w * 0.058,
      right = w * 0.942;
    const top = document.querySelector("header").getBoundingClientRect().bottom + 18;
    const bottom = wide ? h - 0.57 * top : panel.top - 15;
    const cx = (left + right) * 0.5,
      cy = (top + bottom) * 0.5;
    const k = Math.max(0, Math.min((right - left) / width, (bottom - top) / height, 660 / width));
    const rect = (x, y, a, b) => ({ x: x - a / 2, y: y - b / 2, w: a, h: b });
    const anchor = base.clone().project(camera);
    const corner = new T.Vector3(0.111, 0.055, 0).applyQuaternion(angle).add(base).project(camera);
    Object.assign(
      slot,
      rect(
        ((1 + anchor.x) * w) / 2,
        ((1 - anchor.y) * h) / 2,
        Math.max(66, Math.abs(corner.x - anchor.x) * w),
        Math.max(47, Math.abs(corner.y - anchor.y) * h),
      ),
    );
    Object.assign(front, rect(cx, cy, width * k, height * k));
    const edge = wide ? front.x : front.y + front.h;
    document.body.style.setProperty("--card-edge", edge + "px");
    const m = camera.projectionMatrix.elements;
    const depth = (w * m[0]) / (2 * Math.max(1, k));
    destination
      .set((depth * ((2 * cx) / w - 1 + m[8])) / m[0], (depth * (1 - (2 * cy) / h + m[9])) / m[5], -depth)
      .applyMatrix4(camera.matrixWorld);
    facing.copy(camera.quaternion);
    place();
    // Leave the download available even when the viewport is too short
    // for a separate card above the contact section.
    if (open && button.hidden) hide();
    position();
  }
  function show(next, resume = false) {
    if (resume) progress = Number(next);
    open = next;
    document.body.classList.toggle("viewing-card", open);
    button.classList.toggle("moving", !reduce.matches && progress !== Number(open));
    button.setAttribute("aria-label", open ? "Put business card back" : "View business card");
    button.setAttribute("aria-expanded", String(open));
    place();
    from = progress;
    start = performance.now();
    if (!resume && !reduce.matches) sound.paper(open ? 1 : -1);
    update();
  }
  function hide() {
    button.hidden = true;
    card.visible = open = false;
    document.body.classList.remove("viewing-card");
    button.classList.remove("moving");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "View business card");
    progress = 0;
    update();
  }
  button.onclick = () => show(!open);
  return {
    frame,
    draw(time) {
      const target = open ? 1 : 0;
      if (progress === target) return;
      const fraction = reduce.matches
        ? 1
        : clamp((time - start) / (Math.abs(target - from) * (open ? 760 : 580)), 0, 1);
      progress = fraction >= 1 ? target : from + (target - from) * fraction;
      if (fraction >= 1) button.classList.remove("moving");
      position();
      update();
    },
    restore: (open) => show(open, true),
    hide,
  };
}
