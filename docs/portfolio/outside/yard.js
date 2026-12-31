import * as T from "../../web/vendor/three.module.min.js";
import { park } from "../../web/street.js";
import { parkScene, releaseScene } from "../../web/resources.js";
import { vec } from "../arcade/parts.js";
import { route, outsideKey, vehicle, equipment } from "./notes.js";
import { street, reflections } from "./street.js";
import { volvo240 } from "./volvo.js";
import { coachmen, coachPoint, coachWidth } from "./coach.js";
import { gesture } from "./gesture.js";
import { film } from "./film.js";

const { clamp, lerp } = T.MathUtils;
const $ = (s) => document.querySelector(s);
const body = document.body;
const yardView = {
  center: [0, 1.41, -0.99],
  distance: 8.72,
  yaw: -0.188,
  pitch: 0.067,
  height: 6.39,
  width: 6.88,
};

export function outdoors({ roomAtlas, canvas, renderer, software, sound, reduce, request, active }) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, 0.025, 72);
  const { lamp, work, wall, coupe, clearView, doorway } = street(scene, request, software, roomAtlas);
  const entrance = new T.Box3(vec(-1.33, 0.02, 9.3), vec(1.75, 2.66, 9.6));
  const volvo = volvo240(),
    rv = coachmen();
  park(volvo.root, "volvo");
  park(rv.root, "rv");
  scene.add(volvo.root, rv.root);
  reflections(scene);
  const models = { volvo, rv, "300zx": coupe };
  // Test the line to a marker against the other parked vehicle in its own
  // coordinates. A tap on a visible corner can still open the real mesh.
  const blockers = [
    [coupe.root, new T.Box3(vec(-0.85, 0.18, -2.14), vec(0.85, 1.22, 2.12))],
    [volvo.root, new T.Box3(vec(-0.87, 0.18, -2.25), vec(0.87, 1.31, 2.2))],
    [rv.root, new T.Box3(vec(-1.19, 0.23, -3.72), vec(1.19, 3.19, 1.81))],
    [rv.root, new T.Box3(vec(-1.04, 0.31, 1.81), vec(1.04, 2.22, 3.27))],
    [rv.root, new T.Box3(vec(-1.09, 2.22, 1.81), vec(1.09, 3.11, 3.49))],
  ];
  const sightline = new T.Ray(),
    intercept = vec();
  function obscured(to, target) {
    for (const [root, bounds] of blockers) {
      if (root === models[to]?.root) continue;
      const { origin, direction } = sightline;
      root.worldToLocal(origin.copy(camera.position));
      root.worldToLocal(direction.copy(target)).sub(origin);
      const range = direction.lengthSq();
      direction.normalize();
      if (sightline.intersectBox(bounds, intercept) && origin.distanceToSquared(intercept) < range)
        return true;
    }
    return false;
  }
  const filmPass = film(renderer, software);
  let key,
    type,
    model,
    view,
    from,
    pose,
    animating,
    change = 0,
    settling = 0,
    moving = false;
  let engine = false,
    started = 0,
    lit = true,
    lightDirty = true,
    spinTimer;
  const bearings = new Map();
  const cameraState = { dx: 0, dy: 0, scale: 1, x: 0, y: 0 };
  const pins = [];
  const caster = new T.Raycaster();
  const copy = document.querySelector("#driveway");
  const start = $("#ignition"),
    cabin = $("#cabin-light");
  function motor(value) {
    clearTimeout(spinTimer);
    engine = value;
    if (value) started = performance.now();
    start.setAttribute("aria-pressed", String(engine));
    start.querySelector("span").textContent = engine ? "Stop engine" : "Start engine";
    sound.engine(engine);
    request();
  }
  start.onclick = () => motor(!engine);
  const lights = $("#popups");
  lights.onclick = () => {
    coupe.toggle(reduce.matches);
    lights.setAttribute("aria-pressed", String(coupe.raised));
    lights.querySelector("span").textContent = coupe.raised ? "Lights off" : "Lights on";
    sound.headlights(coupe.raised);
    lightDirty = true;
    request();
  };
  // Each press lights the corresponding membrane switch and its gauge.
  // The sample values belong to the model, with no connection to a vehicle.
  let sample = -1;
  const readings = [
    "The grey water tank is one-third full.",
    "The black water tank is empty.",
    "The fresh water tank is two-thirds full.",
    "The house battery is charging.",
    "The propane tank is two-thirds full.",
  ];
  $("#panel-test").onclick = () => {
    sample = (sample + 1) % readings.length;
    rv.test(sample);
    const p = copy.querySelector(".live-note");
    p.textContent = "Sample " + (sample + 1) + " of 5. " + readings[sample];
    request();
  };
  function cover(stage) {
    if (key === "frame") rv.cover(stage);
    else if (key === "galley") rv.galley(stage);
    else return;
    lightDirty = true;
    request();
  }
  for (const button of copy.querySelectorAll("#repair button")) {
    button.addEventListener("click", () => cover(button.dataset.layer));
  }
  cabin.onclick = () => {
    lit = !lit;
    cabin.setAttribute("aria-pressed", String(lit));
    cabin.querySelector("span").textContent = lit ? "Lights off" : "Lights on";
    rv.light(lit);
    updateLight();
    request();
  };
  function listen() {
    const inCabin = ["house", "aisle", "galley", "power"].includes(key);
    sound.orient(inCabin ? "cabin" : "driveway", view.yaw + cameraState.dx);
  }
  function movingView() {
    moving = true;
    clearTimeout(settling);
    settling = setTimeout(() => {
      moving = false;
      request();
    }, 180);
    request();
  }
  function reset() {
    Object.assign(cameraState, { dx: 0, dy: 0, scale: 1, x: 0, y: 0 });
    if (view) listen();
    request();
  }
  function adjust(dx, dy, factor = 1, pan = false) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const { scale } = cameraState;
    const k = clamp(2.24 / Math.min(w, h), 0.0018, 0.006) / Math.sqrt(scale);
    if (pan) {
      cameraState.x = clamp(cameraState.x - dx / w, -0.36, 0.36);
      cameraState.y = clamp(cameraState.y - dy / h, -0.32, 0.32);
    } else {
      const [min, max] = view.tilt || [-0.1, 1.32];
      cameraState.dx = clamp(cameraState.dx + dx * k, -view.orbit, view.orbit);
      cameraState.dy = clamp(cameraState.dy + dy * k, min - view.pitch, max - view.pitch);
    }
    cameraState.scale = clamp(scale * factor, 0.77, 3.5);
    listen();
    movingView();
  }
  function visible(hit) {
    if (hit.object.material?.transparent) return false;
    for (let part = hit.object; part; part = part.parent) if (!part.visible) return false;
    return true;
  }
  function pick(e) {
    if (animating || (!pins.length && !["monitor", "300zx"].includes(key))) return;
    const box = canvas.getBoundingClientRect();
    caster.setFromCamera(
      { x: (2 * (e.clientX - box.left)) / box.width - 1, y: 1 - (2 * (e.clientY - box.top)) / box.height },
      camera,
    );
    if (!type) {
      const hit = caster.intersectObjects([rv.root, volvo.root, coupe.root], true).find(visible);
      if (hit) {
        let mesh = hit.object;
        while (mesh.parent !== scene) mesh = mesh.parent;
        return mesh === volvo.root ? "volvo" : mesh === coupe.root ? "300zx" : "rv";
      }
      if (caster.ray.intersectsBox(entrance)) return "home";
    }
    if (model) {
      const hits = caster.intersectObject(model.root, true);
      if (key === "300zx") {
        const part = hits.find(visible);
        if (part && coupe.hit(part.point)) return () => lights.click();
        return;
      }
      const hit = hits.find((m) => m.object.userData.part && visible(m));
      if (key === "monitor" && hit) {
        const choose = (index) => () => {
          sample = index - 1;
          $("#panel-test").click();
        };
        const contact = hit.object.material.userData.switchIndex;
        if (contact !== undefined) return choose(contact);
        if (hit.object.material.map?.userData.gauge) {
          const x = hit.uv.x * 512,
            y = (1 - hit.uv.y) * 640;
          const index = Math.round((y - 119) / 88);
          if (x > 226 && x < 512 && index >= 0 && index < 5) return choose(index);
        }
        // Give fingers room to hit the closely spaced switch stems.
        // Project into the board even if the finger caught the metal bezel.
        const board = hits.find((h) => h.object.material.map?.userData.switches && visible(h));
        if (board && board.distance - hit.distance < 0.032) {
          const y = 0.147 * (board.uv.y - 0.5);
          const index = Math.round((0.037 - y) / 0.0235);
          if (board.uv.x > 0.57 && board.uv.x < 0.96 && index >= 0 && index < 5) return choose(index);
        }
      }
      if (hit && pins.some((p) => p.to === hit.object.userData.part)) return hit.object.userData.part;
    }
    const closest = pins.find(
      ({ link, x, y }) => !link.hidden && Math.hypot(x - e.clientX, y - e.clientY) < 33,
    );
    return closest?.to;
  }
  const gestures = gesture({ canvas, pinBox: $("#yard-pins"), active, adjust, pick, reset, route });
  function newPins() {
    const data = model
      ? model.pins(key)
      : [
          ["volvo", "Volvo 240", [0, 0.92, 1.7], volvo.root],
          ["rv", "Coachmen", [0, 1.841, 3.12], rv.root],
          ["300zx", "300ZX", [0, 0.82, 1.42], coupe.root],
          ["home", "Back to garage", [0.21, 2.17, 9.36], scene],
        ];
    const parent = $("#yard-pins");
    parent.replaceChildren();
    pins.length = 0;
    for (const [to, label, point, root = model?.root] of data) {
      const link = document.createElement("a");
      link.href = route(to);
      link.draggable = false;
      link.className = "pin";
      link.setAttribute("aria-label", label);
      link.append(Object.assign(document.createElement("span"), { textContent: label }));
      link.hidden = true;
      parent.append(link);
      pins.push({ to, link, anchor: root.localToWorld(vec(...point)) });
    }
  }
  function place(w, h) {
    const bounds = copy.getBoundingClientRect();
    const p = vec();
    const placed = [];
    for (const pin of pins) {
      const { link, anchor } = pin;
      p.copy(anchor);
      if (key === "rv") {
        const local = coachPoint(pin.to, view.yaw - rv.root.rotation.y + cameraState.dx);
        if (!local) {
          link.hidden = true;
          continue;
        }
        rv.root.localToWorld(p.set(...local));
      }
      if (!type && pin.to !== "home") {
        const back = 0.5 - 0.5 * Math.cos(cameraState.dx);
        const root = models[pin.to].root;
        p.lerp(
          root.localToWorld(
            vec(
              0,
              pin.to === "rv" ? 2.826 : pin.to === "volvo" ? 1.44 : 1.26,
              pin.to === "rv" ? -1.31 : -0.45,
            ),
          ),
          back,
        );
      }
      if (!type && obscured(pin.to, p)) {
        link.hidden = true;
        continue;
      }
      p.project(camera);
      const x = (pin.x = (p.x + 1) * w * 0.5),
        y = (pin.y = (1 - p.y) * h * 0.5);
      link.hidden =
        animating ||
        (pin.to === "home" && Math.cos(view.yaw + cameraState.dx) > -0.85) ||
        p.z > 1 ||
        p.z < 0 ||
        x < 25 ||
        x > w - 25 ||
        y < 76 ||
        y > h - 32 ||
        (x < bounds.right + 18 && y > bounds.top - 14) ||
        placed.some((m) => Math.hypot(m.x - x, m.y - y) < Math.min(61, Math.max(50, Math.min(w, h) * 0.133)));
      if (link.hidden) continue;
      placed.push(pin);
      link.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
      link.style.setProperty("--shift", clamp(0, 80 - x, w - x - 80) + "px");
    }
    for (const pin of placed) {
      const { link, x, y } = pin;
      // A tilted three-quarter view can put a label over another hit target.
      const clear =
        !type &&
        !moving &&
        y > (h <= 500 ? 119 : 134) &&
        !placed.some(
          (other) =>
            pin !== other &&
            Math.abs(other.x - x) < 109 &&
            (Math.abs(other.y - y) < 35 || Math.abs(other.y - y + 42) < 36),
        );
      link.classList.toggle("read", clear);
    }
  }

  function target(aspect) {
    const portrait = aspect <= 1;
    const { center, distance, yaw, pitch, height, width } = view;

    const rear = type ? 0 : 0.5 - 0.5 * Math.cos(cameraState.dx);
    const tilt = pitch + cameraState.dy + 0.162 * rear,
      turn = yaw + cameraState.dx + 0.286 * rear;
    // Step back past the tail of the longer vehicle on the return arc.
    const radius = distance + 2.74 * rear;
    const r = radius * Math.cos(tilt);
    const offset = vec(r * Math.sin(turn), radius * Math.sin(tilt), r * Math.cos(turn));
    const eye = view.station ? model.root.localToWorld(vec(...view.station)) : offset.clone().add(center);
    const margin = portrait
      ? 0
      : clamp((copy.getBoundingClientRect().right + 18) / canvas.clientWidth, 0.29, 0.496);
    const available = portrait ? 1 : !type ? 0.688 : 1 - margin;
    let span = Math.max(height, (portrait ? width : width * 0.922) / (aspect * available));
    if (key === "rv") {
      const fit = coachWidth(turn - rv.root.rotation.y, tilt, distance);
      span = Math.max(span, fit / (aspect * available));
    }
    let shift = 0;
    if (model?.bounds) {
      const size = model.bounds(turn - model.root.rotation.y, tilt, distance);
      span = Math.max(span, size.width / (aspect * available), size.height / (portrait ? 0.55 : 0.836));
      shift = size.offset / (span * aspect);
    }
    const dx = portrait ? 0 : !type ? -0.46 * margin + 0.051 : -0.503 * margin;
    const dy = portrait ? (type ? 0.132 : 0.092) : 0.034;
    return {
      eye,
      center: view.station ? eye.clone().sub(offset) : center.clone(),
      zoom: cameraState.scale,
      fov: T.MathUtils.radToDeg(2 * Math.atan(span / (2 * distance))),
      x: dx + shift + cameraState.x,
      y: dy + cameraState.y,
    };
  }
  function frame(w, h, t) {
    const next = target(w / h);
    if (animating) {
      next.eye.lerp(from.eye, 1 - t);
      next.center.lerp(from.center, 1 - t);
      for (const k of ["zoom", "fov", "x", "y"]) next[k] = lerp(from[k], next[k], t);
    }
    pose = next;
    clearView(next.eye, next.center);
    camera.position.copy(next.eye);
    camera.fov = next.fov;
    camera.zoom = next.zoom;
    camera.lookAt(next.center);
    camera.setViewOffset(w, h, w * next.x, h * next.y, w, h);
    camera.updateMatrixWorld();
    doorway(camera, entrance, key === "driveway" || key === "rv" || key === "frame" || animating);
    place(w, h);
  }
  function updateLight() {
    const detailed = type === "volvo" || equipment.includes(key);
    const center = view.center;
    lamp.target.position.copy(center);
    lamp.position.copy(center).add(detailed ? vec(-1.7, 5, 2.5) : vec(3, 8, 5));
    const width = detailed ? 1.49 : type === "rv" ? 5 : type === "300zx" ? 3 : 8;
    Object.assign(lamp.shadow.camera, { left: -width, right: width, top: width, bottom: -width, far: 24 });
    lamp.shadow.camera.updateProjectionMatrix();
    lamp.shadow.normalBias = detailed ? 0.0015 : 0.008;
    // Reposition the two fills instead of changing the number of lights.
    // Otherwise the GPU needs new material programs on entering the cabin.
    const indoors = ["aisle", "house", "galley", "power"].includes(key);
    if (indoors) {
      work.position.copy(rv.root.localToWorld(vec(-0.078, 2.888, 0.031)));
      wall.position.copy(rv.root.localToWorld(vec(0.128, 2.802, -2.036)));
    } else {
      work.position.copy(center).add(type === "300zx" ? vec(-1.42, 2.2, 1.8) : vec(-0.32, 1, 0.48));
      wall.position.set(-2.62, 3.23, 5.66);
    }
    work.intensity = indoors ? (lit ? 4.25 : 0) : detailed ? 3.6 : type === "300zx" ? 6.2 : 0;
    wall.intensity = indoors ? (lit ? 3.7 : 0) : 87;
    wall.color.setHex(indoors ? 0xffdab7 : 0xffaf68);
    wall.distance = indoors ? 4.5 : 17;
    lamp.intensity = ["aisle", "galley"].includes(key) ? 0.28 : 1.16;
    lightDirty = true;
  }
  function enter() {
    const prev = key;
    if (prev && (pins.length || prev === "300zx")) bearings.set(prev, { ...cameraState });
    key = outsideKey();
    sample = -1;
    type = vehicle(key);
    model = models[type];
    gestures.stop();
    reset();
    if (bearings.has(key)) Object.assign(cameraState, bearings.get(key));
    const spec = model ? model.views[key] : { ...yardView, orbit: Infinity, tilt: [-0.042, 0.65] };
    const center = vec(...spec.center);
    if (model) model.root.localToWorld(center);
    view = { orbit: 1.22, ...spec, center, yaw: spec.yaw + (model?.root.rotation.y || 0) };
    from = pose;
    // Cut between interior and exterior views rather than moving through
    // the walls. Within a view family, travel through free space.
    animating =
      !!from &&
      !!prev &&
      prev !== key &&
      !reduce.matches &&
      ((type === "volvo" && ["driveway", "volvo"].includes(vehicle(prev) || prev)) ||
        (prev === "volvo" && key === "driveway") ||
        [key, prev].every((k) => ["300zx", "driveway"].includes(k)) ||
        [key, prev].every((k) => ["rv", "frame", "driveway"].includes(k)));
    if (animating) {
      const next = target(canvas.clientWidth / canvas.clientHeight);
      // A half turn can put the destination on the far side of the RV.
      const facing = pose.eye
        .clone()
        .sub(pose.center)
        .normalize()
        .dot(next.eye.clone().sub(next.center).normalize());
      if (facing < 0.06) animating = false;
    }
    change = performance.now();
    listen();
    if (engine && type !== "volvo") motor(false);
    volvo.select(key, animating);
    rv.select(key, animating);
    if (copy.dataset.layer) cover(copy.dataset.layer);
    coupe.root.visible = type !== "rv";
    updateLight();
    newPins();
    request();
  }
  function draw(now) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!view || !w || !h || !active()) return;
    const elapsed = animating ? clamp((now - change) / 960, 0, 1) : 1;
    const t = elapsed * elapsed * (3 - 2 * elapsed);
    const arrived = animating && elapsed === 1;
    if (elapsed === 1) animating = false;
    rv.root.visible = !type || type === "rv" || animating;
    volvo.root.visible = type !== "rv" && (type !== "300zx" || animating);
    const lifting = coupe.update(now);
    volvo.update(t, engine && !reduce.matches ? Math.max(0, now - started) : 0);
    frame(w, h, t);
    const rotating = engine && !reduce.matches;
    const tracing = rv.update(now, reduce.matches);
    const fast = moving || animating || rotating || tracing || lifting;
    filmPass.draw(scene, camera, w, h, fast, lightDirty || (animating && type === "volvo"));
    lightDirty = animating || lifting;
    clearTimeout(spinTimer);
    if (animating || arrived || lifting) request();
    else if (rotating || tracing) spinTimer = setTimeout(request, software ? 80 : 21);
    return !fast;
  }
  function leave() {
    if (!key) return;
    if (location.hash === "#arcade/drive/300zx") bearings.set(key, { ...cameraState });
    else bearings.clear();
    key = null;
    pose = null;
    clearTimeout(settling);
    moving = false;
    gestures.stop();
    if (engine) motor(false);
    filmPass.release();
    parkScene(scene);
    $("#yard-pins").replaceChildren();
    body.classList.remove("outdoors");
  }
  return {
    ready: filmPass.prepare(scene, camera),
    enter,
    leave,
    draw,
    release() {
      clearTimeout(spinTimer);
      clearTimeout(settling);
      moving = false;
      gestures.stop();
      if (engine) motor(false);
      filmPass.release(true);
      releaseScene(scene);
    },
    restore() {
      lightDirty = true;
      request();
    },
  };
}
