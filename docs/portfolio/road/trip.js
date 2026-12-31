import * as T from "../../web/vendor/three.module.min.js";
import { vec, lightRig } from "../arcade/parts.js";
import { parkScene, releaseScene } from "../../web/resources.js";
import { film } from "../outside/film.js";
import { gesture } from "../outside/gesture.js";
import { tripKey } from "./journal.js";
import { atmosphere } from "./sky.js";
import { campsite } from "./camp.js";
import { waterfall } from "./ridge.js";
import { sandstone } from "./redrock.js";
import { nature } from "./nature.js";
import { country } from "./terrain.js";
import { packedBike, rearView } from "./bike.js";

const { clamp, lerp, radToDeg } = T.MathUtils;
const $ = (s) => document.querySelector(s);
const body = document.body;
// Camera marks at the lip of the turnout. The camera can still turn
// all the way around and find the bike behind it.
const overlooks = {
  pass: { eye: vec(-0.157, 1.774, -3.106), heading: Math.PI + 0.123, pitch: -0.066 },
  rock: { eye: vec(-0.711, 1.857, -2.938), heading: Math.PI - 0.098, pitch: -0.158 },
  pines: { eye: vec(-0.176, 1.746, -2.85), heading: Math.PI - 0.021, pitch: 0.018 },
};
const objectives = {
  pass: [new T.Box3(vec(-81, -1.73, -284), vec(93, 72, -160))],
  rock: [
    new T.Box3(vec(-6.718, 0.6, -18.941), vec(2.166, 8.389, -13.732)),
    new T.Box3(vec(6.38, 0.94, -24.9), vec(11.93, 9.38, -21.14)),
  ],
  pines: [new T.Box3(vec(-6.2, -1.76, -18.5), vec(6.45, 6.13, -11.9))],
};

export function outdoors({ canvas, renderer, software, sound, reduce, request, active }) {
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(46, 1, 0.04, 1420);
  const air = atmosphere(scene);
  const land = country(scene, air, renderer, software);
  const woods = nature(scene, software, air);
  let rock, ridge, flow, site;
  const { root: bike, frame: chassis, mirrors, roadmap, mount } = packedBike(scene);
  const rear = rearView(renderer, scene, chassis, mirrors);
  const stage = film(renderer, software);
  scene.background = new T.Color(0x2b3a51);
  scene.environment = lightRig([0.46, 0.539, 0.697], [0.161, 0.107, 0.07]);
  scene.environmentIntensity = 0.46;
  const sky = new T.HemisphereLight(0xcad9ff, 0xf4a885, 1.36);
  const sun = new T.DirectionalLight(0xffd391, 3.79);
  sun.position.copy(air.sun.value).multiplyScalar(18);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -4.84, right: 4.84, top: 4, bottom: -4, near: 0.1, far: 32 });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.005;
  const rim = new T.DirectionalLight(0xe0eeff, 1.69);
  rim.position.set(3, 4, 4);
  const glow = new T.PointLight(0xffd490, 0, 7);
  // Keep the same set of lights as we move between stops. Changing their
  // intensity is cheap. Adding them on arrival recompiles every material.
  const lamp = new T.PointLight(0xff942e, 0, 3.36);
  const inside = new T.PointLight(0xffbf63, 0, 3.31);
  scene.add(sky, sun, sun.target, rim, glow, lamp, inside);
  const night = $("#night"),
    seat = $("#seat"),
    tent = $("#tent"),
    lookout = $("#lookout");
  let id,
    view = "orbit",
    dark = false,
    animating = false,
    from = 0,
    start = 0;
  let yaw,
    pitch,
    zoom,
    panX,
    panY,
    dirty = true,
    dragging,
    timer;
  const caster = new T.Raycaster();
  const falls = objectives.pines[0];
  const lake = new T.Box3(vec(-39, -1.756, -47), vec(37, -1.736, -8));
  const visible = new T.Frustum(),
    vp = new T.Matrix4(),
    reflected = new T.Matrix4();
  let hinted = false,
    hint;
  function direction() {
    return (
      (view === "lookout"
        ? overlooks[id].heading
        : view === "tent"
          ? site.camp.rotation.y
          : bike.rotation.y) - yaw
    );
  }
  function listen() {
    if (!id) return;
    const shelter = view === "tent";
    const angle = view === "orbit" ? -yaw : Math.PI - direction();
    // The falls sit off to the right of the tent door.
    sound.orient(id, angle + (shelter ? 0.249 : 0), shelter);
  }
  function reset() {
    yaw = 0;
    const tilt = {
      orbit: id === "rock" ? 0.022 : 0.083,
      tent: 0.046,
      saddle: 0.192,
      lookout: overlooks[id]?.pitch,
    };
    pitch = tilt[view];
    zoom = 1;
    panX = 0;
    panY = 0;
    listen();
    request();
  }
  function adjust(dx, dy, factor = 1, pan = false) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const step = clamp(2.05 / Math.min(w, h), 0.0019, 0.006) / Math.sqrt(zoom);
    const looking = view !== "orbit";
    if (pan && !looking) {
      panX = clamp(panX - dx / w, -0.275, 0.275);
      panY = clamp(panY - dy / h, -0.289, 0.288);
    } else {
      yaw += dx * step;
      pitch = clamp(
        pitch + (looking ? -dy : dy) * step * 0.756,
        looking ? -0.899 : -0.116,
        looking ? 0.954 : 1.34,
      );
    }
    zoom = clamp(zoom * factor, 0.755, looking && view !== "lookout" ? 2.06 : 3.36);
    listen();
    dragging = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      dragging = false;
      request();
    }, 185);
    request();
  }
  function frame(w, h) {
    const a = w / h;
    if (view === "orbit") {
      const span = Math.max(3.33, 3.079 / a);
      const d = 3.821;
      const r = d * Math.cos(pitch);
      lens.position.set(r * Math.sin(yaw), 0.872 + d * Math.sin(pitch), r * Math.cos(yaw));
      lens.fov = radToDeg(2 * Math.atan(span / (2 * d)));
      lens.lookAt(0, 0.872, 0);
      lens.setViewOffset(w, h, w * (panX + (a > 1 ? -0.049 : 0)), h * (panY - 0.047), w, h);
    } else {
      lens.clearViewOffset();
      lens.aspect = a;
      // Keep both mirror rims inside a tall phone. The usual seated FOV
      // clips them on 19.5:9 screens, particularly with the browser UI hidden.
      const upright = Math.max(107, radToDeg(2 * Math.atan(0.703 / a)));
      lens.fov = clamp(radToDeg(2 * Math.atan(0.938 / a)), 62, Math.min(115, upright));
      if (view === "tent") lens.fov = clamp(radToDeg(2 * Math.atan(0.578 / a)), 65, 109);
      if (view === "lookout") lens.fov = clamp(radToDeg(2 * Math.atan(0.671 / a)), 57, 108);
      const anchor =
        view === "lookout"
          ? overlooks[id].eye
          : view === "tent"
            ? site.camp.localToWorld(vec(0, 0.513, 0.433))
            : chassis.localToWorld(vec(0, 1.631, -0.357));
      const heading = direction();
      lens.position.copy(anchor);
      lens.lookAt(
        anchor
          .clone()
          .add(
            vec(Math.sin(heading) * Math.cos(pitch), -Math.sin(pitch), Math.cos(heading) * Math.cos(pitch)),
          ),
      );
    }
    lens.zoom = zoom;
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    const at = chassis.localToWorld(vec(0.026, 1.061, 0.113)).project(lens);
    const x = w * (1 + at.x) * 0.5,
      y = h * (1 - at.y) * 0.5;
    if (view === "orbit") {
      marker(seat, clamp(x, 29, w - 29), clamp(y, 96, h - 98), w);
    }
    if (id === "pines" && view !== "tent") {
      const entry = site.camp.localToWorld(vec(0, 0.653, 0.907));
      const pos = entry.clone().project(lens);
      const tx = w * (1 + pos.x) * 0.5,
        ty = h * (1 - pos.y) * 0.5;
      const free =
        pos.z > 0 &&
        pos.z < 1 &&
        tx > 34 &&
        tx < w - 34 &&
        ty > 96 &&
        ty < h - 112 &&
        (view === "saddle" || Math.hypot(tx - x, ty - y) > 82);
      tent.hidden = !free;
      if (free) marker(tent, tx, ty, w);
    } else tent.hidden = true;
  }
  function marker(button, x, y, w) {
    button.style.setProperty("--shift", clamp(0, 83 - x, w - x - 83) + "px");
    button.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
  }
  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    caster.setFromCamera(
      { x: (2 * (e.clientX - rect.x)) / rect.width - 1, y: 1 - (2 * (e.clientY - rect.y)) / rect.height },
      lens,
    );
    const hit = caster
      .intersectObject(bike, true)
      .find((hit) => hit.object.visible && !hit.object.material.transparent);
    if (view === "tent") {
      const near = caster.intersectObject(site.body, true)[0];
      if (near && near.distance < (hit?.distance ?? Infinity)) {
        if (near.object.material === site.light) return () => night.click();
        return;
      }
    }
    if (id === "pines" && view !== "tent") {
      const closest = hit?.distance ?? Infinity;
      const canopy = caster.intersectObject(site.body, true)[0];
      if (canopy && canopy.distance < closest) return () => tent.click();
      const table = caster.intersectObject(site.picnic, true)[0];
      if (table && table.distance < closest) return () => night.click();
    }
    if (!hit) {
      if (view !== "tent" && caster.intersectObject(woods.sign, true).length)
        return () => $("#next-print").click();
      if (view === "orbit" && objectives[id].some((box) => caster.ray.intersectsBox(box)))
        return () => lookout.click();
      return;
    }
    if (view === "saddle" && hit.object.material.map?.userData.mapPocket)
      return () => $("#next-print").click();
    if (view === "tent" || view === "lookout") return () => setView("orbit");
    if (view === "orbit") return () => seat.click();
  }
  const move = gesture({ canvas, pinBox: $("#road-pins"), active, adjust, pick, reset });
  function setView(next, play = true) {
    if (play && next !== view) {
      const destination = { tent: "enterTent", saddle: "standUp", lookout: "steps" };
      const leaving = { tent: "leaveTent", saddle: "standDown", lookout: "steps" };
      sound.trail(destination[next] ?? leaving[view]);
    }
    view = next;
    const seated = view === "saddle",
      sheltered = view === "tent";
    mount(seated);
    dirty = true;
    light(air.night.value);
    if (view !== "orbit") {
      hinted = true;
      seat.classList.remove("aim");
    }
    body.classList.toggle("seated", seated);
    body.classList.toggle("camping", sheltered);
    body.classList.toggle("looking", view === "lookout");
    lookout.setAttribute("aria-pressed", String(view === "lookout"));
    lookout.title = view === "lookout" ? "Back to bike" : "Walk to the overlook";
    lookout.setAttribute("aria-label", lookout.textContent + " " + lookout.title);
    $("#road .return span").textContent = {
      saddle: "Step off",
      tent: "Leave tent",
      lookout: "Back to bike",
      orbit: "Garage",
    }[view];
    seat.hidden = view !== "orbit";
    tent.hidden = true;
    reset();
  }
  seat.onclick = (e) => {
    if (!e.detail && active()) setView("saddle");
  };
  tent.onclick = (e) => {
    if (!e.detail && active() && id === "pines") setView("tent");
  };
  lookout.onclick = () => {
    if (active()) setView(view === "lookout" ? "orbit" : "lookout");
  };
  $("#road .return").onclick = (e) => {
    if (view !== "orbit" && active()) {
      e.preventDefault();
      setView("orbit");
    }
  };
  function light(t) {
    air.night.value = t;
    site?.illuminate(ridge.visible ? t : 0);

    sky.intensity = lerp(1.69, 0.517, t);
    sun.intensity = lerp(3.71, 0.86, t);
    sun.color.set(0xffd787).lerp(new T.Color(0x8ba4ff), t);
    rim.intensity = lerp(1.57, 0.343, t);
    scene.environmentIntensity = lerp(0.43, 0.12, t);
    glow.position.copy(chassis.localToWorld(vec(0.094, 1.165, 0.878)));
    glow.intensity = t * 4.25;
  }
  night.onclick = () => {
    sound.trail("lantern");
    from = air.night.value;
    dark = !dark;
    night.setAttribute("aria-pressed", String(dark));
    night.title = dark ? "Return to daylight" : "Stay until night";
    night.setAttribute("aria-label", night.title);
    start = performance.now();
    animating = !reduce.matches;
    if (!animating) light(+dark);
    dirty = true;
    request();
  };
  function place(id) {
    land.show(id);
    woods.show(id);
    if (id === "rock") rock ??= sandstone(scene, air, software);
    if (rock) rock.visible = id === "rock";
    if (id === "pines" && !ridge) {
      ridge = waterfall(scene, air, software);
      site = campsite(ridge, lamp, inside);
    }
    if (ridge) ridge.visible = id === "pines";
    air.sun.value
      .copy(
        id === "pines"
          ? vec(-0.656, 0.822, -0.89)
          : id === "rock"
            ? vec(-0.16, 0.172, -1)
            : vec(-0.211, 0.207, -1),
      )
      .normalize();
    sun.position.copy(air.sun.value).multiplyScalar(18);
    air.elapsed.value = 0;
    light(air.night.value);
  }
  function enter() {
    interrupted = null;
    id = tripKey();
    move.stop();
    lookout.disabled = false;
    setView(view === "lookout" ? "lookout" : "orbit", false);
    place(id);
    roadmap($("#next-print span").textContent);

    dirty = true;
    request();
  }
  function draw(now) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!active() || !w || !h || !id) return;
    const lit = animating || dirty;
    if (animating) {
      const t = reduce.matches ? 1 : clamp((now - start) / 1140, 0, 1);
      light(lerp(from, +dark, t * t * (3 - 2 * t)));
      if (t === 1) animating = false;
    }
    const fast = dragging || animating;
    const water = id === "pines" ? falls : id === "pass" && view === "lookout" ? lake : null;
    air.elapsed.value = water && !reduce.matches && !software ? now * 0.001 : 0;
    frame(w, h);
    if (!hinted && w > 307 && h > 412) {
      hinted = true;
      seat.classList.add("aim");
      hint = setTimeout(() => seat.classList.remove("aim"), 3050);
    }
    if (lit) rear.draw();
    vp.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse);
    // The water ripples in the shader. Reuse the projected image while
    // the view is still so moving water doesn't draw the valley twice.
    if (lit || !vp.equals(reflected)) {
      land.reflect(scene, lens);
      reflected.copy(vp);
    }
    stage.draw(scene, lens, w, h, fast, dirty);
    dirty = false;
    clearTimeout(flow);
    if (animating) request();
    const flowing =
      !!water && !reduce.matches && !software && visible.setFromProjectionMatrix(vp).intersectsBox(water);
    if (flowing && !fast) flow = setTimeout(request, water === lake ? 60 : 34);
    return !fast && !flowing;
  }
  let interrupted;
  function release(lost = false) {
    if (view !== "orbit") setView("orbit", false);
    lookout.disabled = true;
    lookout.removeAttribute("aria-label");
    lookout.removeAttribute("title");
    tent.hidden = true;
    clearTimeout(timer);
    clearTimeout(flow);
    clearTimeout(hint);
    seat.classList.remove("aim");
    move.stop();
    dragging = false;
    rear.release();
    stage.release(lost);
    land.release();
  }
  function leave() {
    if (!id) return;
    interrupted = null;
    id = null;
    release();
    parkScene(scene);
    body.classList.remove("outdoors", "seated", "camping", "looking");
  }
  place(tripKey() || "pass");
  return {
    ready: stage.prepare(scene, lens),
    enter,
    draw,
    leave,
    release() {
      if (id) interrupted = { view, yaw, pitch, zoom, panX, panY };
      release(true);
      releaseScene(scene);
    },
    restore() {
      if (id && interrupted) {
        lookout.disabled = false;
        setView(interrupted.view, false);
        ({ yaw, pitch, zoom, panX, panY } = interrupted);
        interrupted = null;
        listen();
      }
      dirty = true;
      request();
    },
  };
}
