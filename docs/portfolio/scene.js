import { deviceCenter, pickControl } from "./controller.js";
import { createGarage, garageDevice, setOrbit } from "../web/garage.js";
import { Box3, Vector3, Raycaster, MathUtils } from "../web/vendor/three.module.min.js";
import { buildWorkshop } from "../web/workshop.js";
import { hitsPart } from "../web/visible.js";
import { details, paintProgram } from "../web/details.js";
import { paintWord, paintArcade } from "./bench.js";
import { camper } from "./outside/threshold.js";
import { fitOut, prints } from "./drafting.js";
import { workshopCabinet } from "./arcade/upright.js";
import { inspectCabinet } from "./arcade/inspect.js";
import { signal } from "./examples.js";
import { lookAround, eye, field } from "./look.js";

const { clamp, lerp } = MathUtils;
const presets = {
  about: { focus: [-1.17, 0.72, 0.61], radius: 2.36, yaw: 1.821, pitch: 0.169, fov: 52 },
  contact: { focus: [0.73, 1.283, 4.073], yaw: Math.PI - 0.39, pitch: 0.13, radius: 0.951, fov: 48 },
  board: { focus: deviceCenter, yaw: -1.366, pitch: 1.11, radius: 0.317, fov: 48 },
  lights: { focus: [1.95, 1.48, 0.53], yaw: -1.39, pitch: 0.05, radius: 1.02, fov: 54 },
  compression: { focus: [1.747, 0.935, 3.19], yaw: -1.58, pitch: 1.19, radius: 0.51, fov: 47 },
};
const points = {
  road: [-1.934, 1.36, 2.935],
  driveway: [0.15, 1.21, -7.96],
  lights: [1.93, 1.482, 0.54],
  arcade: [1.015, 1.26, -2.43],
  compression: [1.747, 0.936, 3.19],
  about: [-1.22, 0.76, 0.78],
  st4: [-0.28, 0.836, -1.012],
  contact: [0.72, 1.174, 4.064],
};
const targets = {
  road: [
    [-2.01, 1.014, 2.276],
    [-1.9, 1.667, 3.586],
  ],
  driveway: [
    [-1.05, 0.3, -9.85],
    [1.42, 1.6, -7.96],
  ],
  lights: [
    [1.9, 1.16, 0.34],
    [2.02, 1.79, 0.74],
  ],
  compression: [
    [1.6, 0.9, 2.99],
    [1.91, 0.97, 3.37],
  ],
  about: [
    [-1.53, 0.31, -0.09],
    [-0.92, 0.95, 1.65],
  ],
  contact: [
    [0.24, 0.01, 4.04],
    [1.23, 2.12, 4.25],
  ],
};
// Small copies of the three prints are pinned above the notebook.
const postcards = new Box3(new Vector3(2.02, 1.483, 2.739), new Vector3(2.08, 1.805, 3.641));
const tools = new Box3(new Vector3(1.563, 0.928, -1.604), new Vector3(1.906, 1.168, -0.876));
const controller = new Box3(new Vector3(1.68, 0.918, 0.403), new Vector3(1.856, 0.973, 0.667));
// Retain the little CRT as a second way to find the cabinet on the far side.
const keyboard = new Box3(new Vector3(1.634, 0.918, 0.797), new Vector3(1.776, 0.961, 1.122));
const headphones = new Box3(new Vector3(0.647, 0.827, 1.116), new Vector3(0.964, 1.068, 1.317));
const diecast = new Box3(new Vector3(1.907, 0.882, 2.045), new Vector3(2.116, 1.062, 2.426));
const crt = new Box3(new Vector3(1.51, 0.94, -0.65), new Vector3(1.82, 1.22, -0.3));
const body = document.body;
const pins = [...document.querySelectorAll(".pins .pin")].map((link) => {
  const name = link.dataset.project,
    bounds = targets[name];
  return {
    link,
    anchor: new Vector3(...points[name]),
    box: bounds && new Box3(...bounds.map((v) => new Vector3(...v))),
  };
});
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-aspect-ratio: 1/1)");
const canvas = document.querySelector("#garage");
const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });

export function startScene({ sound, mixer, initial, word, mark, play, fallback }) {
  if (!gl) return null;
  let current = initial,
    invalidate = request,
    lens,
    raf,
    timer,
    lost = false,
    paused = false;
  let previous, transition, lastPose;
  const angle = document.querySelector("#rig-view");
  const desk = document.querySelector("#lights");
  const notebook = document.querySelector("#compression");
  const about = document.querySelector("#about");
  const fit = document.querySelector("#bodywork"),
    ride = document.querySelector("#ride-gs");
  let assembly,
    loading,
    fitted = false,
    bikeBox;
  function prepareBike() {
    if (assembly || loading) return;
    loading = import("./bodywork.js")
      .then(({ bodywork }) => {
        assembly = bodywork(room, sound);
        fit.hidden = false;
        invalidate();
      })
      .catch((error) => {
        loading = null;
        console.warn("Bodywork unavailable", error);
      });
  }
  fit.onclick = () => {
    if (current !== "about" || !assembly) return;
    fitted = !fitted;
    assembly.set(fitted);
    const label = fitted ? "Show frame" : "Fit bodywork";
    fit.querySelector("span").textContent = label;
    fit.setAttribute(
      "aria-label",
      fitted ? "Show frame of the Suzuki GS1150ES" : "Fit bodywork to the Suzuki GS1150ES",
    );
    ride.hidden = !fitted;
    invalidate();
  };
  function overBike(e) {
    return (
      current === "about" &&
      assembly &&
      bikeBox &&
      e.clientX >= bikeBox.left &&
      e.clientX <= bikeBox.right &&
      e.clientY >= bikeBox.top &&
      e.clientY <= bikeBox.bottom
    );
  }
  // A touch that opens About from the garage also produces a click on the
  // canvas. Only act on a tap that both began and ended on this view.
  let press;
  canvas.addEventListener("pointerdown", (e) => {
    press = e.isPrimary && e.button === 0 && overBike(e) ? e : null;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      press?.pointerId === e.pointerId &&
      overBike(e) &&
      Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) < 9
    )
      fit.click();
    press = null;
  });
  canvas.addEventListener("pointercancel", () => (press = null));
  canvas.addEventListener("pointermove", (e) => {
    if (current === "about") canvas.style.cursor = overBike(e) ? "pointer" : "";
  });
  let showBoard = true,
    screens,
    probePress,
    code = "flow";
  let fullRoom = initial === "lights" && body.classList.contains("light-room");
  function frameRig(board) {
    mixer.sample(-1);
    probePress = null;
    canvas.style.cursor = "";
    showBoard = board;
    angle.querySelector("span").textContent = board ? "See monitor" : "See controller";
  }
  angle.onclick = () => {
    if (current !== "lights") return;
    previous = lastPose;
    transition = previous && !reduce.matches ? performance.now() : null;
    frameRig(!showBoard);
    invalidate();
  };
  const raycaster = new Raycaster(),
    projection = new Vector3();
  const atRig = () => current === "lights" && !fullRoom && !lost && !paused && !transition && lens;
  function control(e) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      { x: (2 * (e.clientX - left)) / width - 1, y: 1 - (2 * (e.clientY - top)) / height },
      lens,
    );
    return pickControl(raycaster.ray, screens, showBoard);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!atRig() || !e.isPrimary || e.button !== 0) return;
    const target = control(e);
    if (target < 0) return mixer.sample(-1);
    probePress = { id: e.pointerId, target };
    canvas.setPointerCapture(e.pointerId);
    if (showBoard) mixer.sample(target, true);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!atRig()) return;
    const target = control(e);
    if (e.pointerType !== "touch")
      canvas.style.cursor = target < 0 ? "" : showBoard ? "crosshair" : "pointer";
    if (probePress?.id === e.pointerId && showBoard && target >= 0) mixer.sample(target, true);
  });
  function release(e) {
    if (probePress?.id !== e.pointerId) return;
    const { target } = probePress;
    probePress = null;
    if (!atRig() || e.type !== "pointerup") return mixer.sample(-1);
    if (showBoard) mixer.sample(mixer.group);
    else if (control(e) === target) mixer.band(target);
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, release);
  canvas.addEventListener("keydown", (e) => {
    if (!atRig() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!showBoard) {
      if (!e.repeat && /^[1-6]$/.test(e.key)) mixer.band(Number(e.key) - 1);
      return;
    }
    const current = mixer.group;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -10, ArrowDown: 10 }[e.key];
    if (step || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      mixer.sample(e.key === "End" ? 99 : e.key === "Home" || current < 0 ? 0 : clamp(current + step, 0, 99));
    }
  });
  const device = garageDevice(canvas, gl);
  let texture,
    upright,
    onDucati,
    room,
    step = 0;
  const inspector = inspectCabinet({
    canvas,
    active: () => current === "arcade",
    reset: () => invalidate(),
    reduced: reduce,
    compact,
    play,
    mechanical: sound.mechanical,
  });
  const caption = document.querySelector("#piece");
  let aimed,
    pointing = false;
  const look = lookAround({
    canvas,
    pins: pins.map((p) => p.link),
    enabled: () => (current === "home" || fullRoom) && !paused && !lost,
    pick,
    press: (object) => (object.id === "sound" ? sound.pressHeadphones() : () => object.click()),
    hover,
    reduced: reduce,
    changed: () => {
      transition = null;
      invalidate();
    },
  });

  look.room(fullRoom);
  let fresh = false;
  function request() {
    fresh = true;
    schedule();
  }
  function schedule() {
    if (!raf && !document.hidden && !lost && !paused) raf = requestAnimationFrame(draw);
  }
  function pose(aspect) {
    const rig = current === "lights";
    const view = !fullRoom && presets[rig && showBoard ? "board" : current];
    if (view) {
      const frame = compact.matches ? (current === "compression" ? 0.82 : 1.04) : 1.54;
      const next = {
        eye: setOrbit(new Vector3(), view, view.yaw, view.pitch),
        focus: new Vector3(...view.focus),
        fov: view.fov,
        zoom: Math.min(1, aspect / frame),
        x: compact.matches ? 0 : -0.197,
        y: compact.matches ? 0.225 : 0,
      };
      if (current === "contact" && !compact.matches) next.x = aspect > 1.56 ? -0.25 : -0.22;
      if (current === "about") {
        // Fit the tire contact patches, mirrors and stand in the open space.
        // Bounds from the parked model at the fixed lens above are in units
        // of one film height. Keep both states on the same marks.
        const panel = about.getBoundingClientRect();
        const w = canvas.clientWidth,
          h = canvas.clientHeight;
        const left = compact.matches ? 0.044 : panel.right / w + 0.012;
        const right = 0.957;
        const top = (document.querySelector("header").getBoundingClientRect().bottom + 4) / h;
        const bottom = compact.matches ? Math.max(top + 0.132, panel.top / h - 0.004) : 1 - 0.66 * top;
        const zoom = (next.zoom = Math.min(1.225, (aspect * (right - left)) / 0.815, (bottom - top) / 0.619));
        next.x = 0.5 - (left + right) / 2 - (0.0365 * zoom) / aspect;
        next.y = 0.5 - (top + bottom) / 2 + 0.0575 * zoom;
        const cx = ((left + right) * w) / 2,
          cy = ((top + bottom) * h) / 2;
        bikeBox = {
          left: cx - 0.408 * zoom * h,
          right: cx + 0.408 * zoom * h,
          top: cy - 0.31 * zoom * h,
          bottom: cy + 0.31 * zoom * h,
        };
      }
      if (current === "compression") {
        // Bounds of the open covers in film heights. Leave space at the
        // head of the frame for the top corner as it follows the rings.
        const w = canvas.clientWidth,
          h = canvas.clientHeight;
        const panel = notebook.getBoundingClientRect();
        const top = (document.querySelector("header").getBoundingClientRect().bottom + 3) / h;
        const left = compact.matches ? 0.032 : Math.max(0.42, panel.right / w + 0.018);
        const right = compact.matches ? 0.968 : 0.97;
        const bottom = compact.matches ? Math.max(top + 0.17, panel.top / h - 0.012) : 1 - 0.54 * top;
        const zoom = (next.zoom = Math.min(1.205, (aspect * (right - left)) / 0.712, (bottom - top) / 0.524));
        next.x = 0.5 - (left + right) / 2 - (0.014 * zoom) / aspect;
        next.y = 0.5 - (top + bottom) / 2 + 0.032 * zoom;
      }
      if (rig) {
        // The control panel changes height with type size and browser chrome.
        // Fit the complete object in the part of the canvas left for it.
        const panel = desk.getBoundingClientRect();
        const w = canvas.clientWidth,
          h = canvas.clientHeight;
        const top = (document.querySelector("header").getBoundingClientRect().bottom + 4) / h;
        const left = compact.matches ? 0.063 : panel.right / w + 0.008;
        const right = compact.matches ? 0.937 : 0.963;
        const bottom = compact.matches ? panel.top / h - 0.018 : 1 - top * 0.57;
        const width = Math.max(0.24, right - left),
          height = Math.max(0.1, bottom - top);
        next.zoom = showBoard
          ? Math.min(1.17, aspect * width * 0.947, height * 1.437)
          : Math.min(1.21, aspect * width * 2.02, height * 1.466);
        next.x = 0.5 - (left + right) / 2 - (showBoard ? 0.018 * width : 0);
        next.y = 0.5 - (top + bottom) / 2 + (showBoard ? 0.067 * next.zoom : 0);
      }
      return next;
    }
    const { yaw, pitch, zoom } = look;
    const origin = new Vector3(...eye);
    const direction = new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    );
    return {
      eye: origin,
      focus: origin.clone().addScaledVector(direction, 2.35),
      zoom,
      fov: field(aspect),
      x: 0,
      y: 0,
    };
  }

  function bindCamera(canvas, camera, reset) {
    invalidate = reset;
    lens = camera;
    return (aspect) => {
      sound.orient(current, look.yaw);
      if (current === "arcade") {
        inspector.frame(camera, aspect, body.classList.contains("full"));
        return;
      }
      const next = pose(aspect);
      if (transition) {
        const t = clamp((performance.now() - transition) / 670, 0, 1);
        const smooth = t * t * (3 - 2 * t);
        next.eye.lerp(previous.eye, 1 - smooth);
        next.focus.lerp(previous.focus, 1 - smooth);
        for (const key of ["x", "y", "fov", "zoom"]) next[key] = lerp(previous[key], next[key], smooth);
        if (t >= 1) transition = null;
      }
      lastPose = next;
      camera.near = 0.08;
      camera.position.copy(next.eye);
      camera.fov = next.fov;
      camera.zoom = next.zoom;
      camera.lookAt(next.focus);
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      camera.setViewOffset(w, h, next.x * w, next.y * h, w, h);
      camera.updateMatrixWorld();
      if (current === "home" && !transition) positionPins(camera, w, h);
      if (current === "contact") letter?.frame(camera, w, h);
    };
  }

  function positionPins(camera, w, h) {
    let aim = null,
      distance = 0.17;
    const explored = body.classList.contains("explored");
    const markers = [];
    for (const { link, anchor } of pins) {
      projection.copy(anchor).project(camera);
      const x = (w * (1 + projection.x)) / 2,
        y = (h * (1 - projection.y)) / 2;
      const secondary = link.dataset.project === "st4";
      const visible =
        (!secondary ||
          (explored && !markers.some(([u, v]) => Math.abs(u - x) < 51 && Math.abs(v - y) < 57))) &&
        projection.z < 1 &&
        projection.z > 0 &&
        x >= 24 &&
        x <= w - 24 &&
        y > 74 &&
        y < h - 32 &&
        !(y > h - (explored ? 100 : 164) && x < Math.min(w, explored ? 270 : 600));
      link.hidden = !visible;
      if (!visible) continue;
      markers.push([x, y]);
      link.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      link.style.setProperty("--shift", clamp(0, 94 - x, w - x - 94) + "px");
      const d = Math.hypot(x / w - 0.5, 0.48 * (y / h - 0.48));
      if (explored && d < distance && y > 124) {
        aim = link;
        distance = d;
      }
    }
    aimed = aim;
    if (!pointing) for (const { link } of pins) link.classList.toggle("aim", link === aim);
  }
  function pick(e) {
    if (fullRoom || transition || !lens) return;
    const box = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      { x: (2 * (e.clientX - box.left)) / box.width - 1, y: 1 - (2 * (e.clientY - box.top)) / box.height },
      lens,
    );
    if (onDucati(raycaster.ray)) return document.querySelector('[data-project="st4"]');
    const pin = pins.find((p) => p.box && raycaster.ray.intersectsBox(p.box));
    // One marker leaves room to see all three prints. Each frame can
    // also be picked directly, even as the camera looks across the wall.
    if (pin?.link.dataset.project === "road") {
      const hit = raycaster.ray.intersectBox(pin.box, projection);
      if (hit.z > 3.1545) return document.querySelector("#print-pines");
      if (hit.z < 2.7155) return document.querySelector("#print-rock");
    }
    if (pin) return pin.link;
    const note = raycaster.ray.intersectBox(postcards, projection);
    if (note) {
      if (note.z < 3.039) return document.querySelector('[data-project="road"]');
      return document.querySelector(note.z < 3.341 ? "#print-rock" : "#print-pines");
    }
    if (raycaster.ray.intersectsBox(tools)) return document.querySelector("#rv-wiring");
    if (raycaster.ray.intersectsBox(controller)) return document.querySelector('[data-project="lights"]');
    if (raycaster.ray.intersectsBox(keyboard)) return document.querySelector('[data-project="compression"]');
    if (raycaster.ray.intersectsBox(headphones)) return document.querySelector("#sound");
    if (raycaster.ray.intersectsBox(diecast)) return document.querySelector("#model-240");
    if (raycaster.ray.intersectsBox(crt) || raycaster.intersectObject(upright.mesh).length)
      return document.querySelector('[data-project="arcade"]');
  }
  function hover(active, e) {
    // A second way into a project can be on the opposite wall. Show its
    // name at the object being touched, even when the main pin is offscreen.
    if (!active && !pointing) return;
    pointing = !!active;
    canvas.style.cursor = active ? "pointer" : "";
    const anchor = active?.matches(".pin:not([hidden])") && active.getBoundingClientRect();
    const nearby = anchor && Math.hypot(e.clientX - anchor.x - 25, e.clientY - anchor.y - 25) < 78;
    for (const { link } of pins) {
      link.classList.toggle("pointed", !!nearby && active === link);
      link.classList.toggle("aim", !active && link === aimed);
    }
    caption.hidden = !active || !!nearby;
    if (caption.hidden) return;
    const label = active.title || active.textContent.trim();
    if (caption.textContent !== label) caption.textContent = label;
    const touch = e.pointerType === "touch";
    const width = caption.offsetWidth;
    caption.style.left = clamp(e.clientX + (touch ? -width / 2 : 15), 4, innerWidth - width - 8) + "px";
    caption.style.top = clamp(e.clientY - (touch ? 99 : 43), 4, innerHeight - 49) + "px";
  }

  // Each excursion owns its scene graph, with one shared WebGL device.
  const sites = new Map([
    ["driveway", { load: () => import("./outside/yard.js") }],
    ["road", { load: () => import("./road/trip.js") }],
  ]);
  function roomAtlas() {
    if (texture) return texture;
    texture = details();
    prints(texture);
    paintArcade(texture, 0);
    paintWord(texture, word, step);
    return texture;
  }
  function enterRoom() {
    upright = workshopCabinet(() => invalidate());
    room = createGarage(canvas, gl, request, {
      upright,
      device,
      bindCamera,
      exhibit: inspector.setup,
      atlas: roomAtlas,
      stereo: false,
      model: (draft) => {
        const geometry = buildWorkshop(draft, null, (m) => {
          fitOut(m);
          camper(m);
        });
        if (!draft) {
          screens = geometry.userData.screens;
          onDucati = hitsPart(geometry, "st4");
        }
        return geometry;
      },
    });
  }
  let letter, openingLetter;
  function prepareCard() {
    if (letter || openingLetter || !screens?.envelope) return;
    openingLetter = Promise.all([import("./mail.js"), document.fonts.ready])
      .then(([{ post }]) => {
        letter = post({ room, screen: screens.envelope, sound, reduce });
        if (current === "contact") invalidate();
      })
      .catch((error) => {
        openingLetter = null;
        console.warn("Business card unavailable", error);
      });
  }
  let book,
    openingBook,
    trace = null;
  const reading = () => current === "compression" && !transition && !lost && !paused;
  function prepareBook() {
    if (book) return book.open(word, step, trace);
    if (openingBook || !screens?.book) return;
    openingBook = import("./paper.js")
      .then(({ openBook }) => {
        book = openBook({
          canvas,
          room,
          screen: screens.book,
          mark,
          enabled: reading,
          reduce,
          sound,
          rayAt(e) {
            const { left, top, width, height } = canvas.getBoundingClientRect();
            raycaster.setFromCamera(
              { x: (2 * (e.clientX - left)) / width - 1, y: 1 - (2 * (e.clientY - top)) / height },
              lens,
            );
            return raycaster.ray.clone();
          },
        });
        if (current === "compression") book.open(word, step, trace);
      })
      .catch((err) => {
        openingBook = null;
        console.warn("Notebook preview", err);
      });
  }
  function visit() {
    for (const [name, site] of sites) if (name !== current) site.world?.leave();
    const site = sites.get(current);
    if (!site) {
      if (!room) enterRoom();
      if (current === "about") prepareBike();
      if (current === "contact") prepareCard();
      if (current === "compression") prepareBook();
      inspector.select(fullRoom ? "home" : current);
      return;
    }
    if (room) inspector.select(current);
    if (site.world) {
      site.world.enter();
      return;
    }
    if (site.opening) return;
    const name = current;
    site.opening = site
      .load()
      .then(async ({ outdoors }) => {
        const world = outdoors({
          ...device,
          roomAtlas: () => ({ atlas: roomAtlas(), bodywork: () => assembly?.throughDoor() }),
          canvas,
          request,
          reduce,
          sound,
          active: () => !!site.world && current === name && !lost && !paused,
        });
        await world.ready;
        site.world = world;
        if (current === name) {
          world.enter();
          request();
        }
      })
      .catch((error) => {
        console.warn("Could not open " + name, error);
        if (current === name) body.classList.add("yard-error");
        site.opening = null;
      });
  }
  visit();
  function showStage() {
    if (body.classList.contains("ready")) return;
    // Keep the poster underneath the first composited frame. Releasing
    // it afterwards also avoids fetching a second cover on rotation.
    if (!reduce.matches) {
      body.classList.add("arriving");
      setTimeout(() => body.classList.remove("arriving"), 540);
    }
    body.classList.add("ready");
  }
  function draw(time) {
    raf = 0;
    if (lost || document.hidden || paused) return;
    try {
      const site = sites.get(current);
      if (site) {
        clearTimeout(timer);
        if (site.world) {
          // WebKit may discard a frame presented while the canvas is
          // hidden. Reveal first, then confirm once the layer is composited.
          const reveal = !body.matches(".ready.outdoors:not(.yard-error)");
          body.classList.remove("static", "yard-error");
          showStage();
          body.classList.add("outdoors");
          const changed = fresh;
          fresh = false;
          const settled = site.world.draw(time);
          // On WebKit the compositor can display the preceding drawing
          // buffer after a single-frame update. Confirm each new still once.
          if (reveal || (changed && settled)) schedule();
        }
        return;
      }
      body.classList.remove("outdoors");
      if (transition) invalidate();
      if (current === "compression") book?.draw(time);
      if (current === "contact") letter?.draw(time);
      if (assembly?.draw(time, reduce.matches || current !== "about", current !== "about")) invalidate();
      const still = reduce.matches || (current === "arcade" && inspector.software);
      const seconds = still ? 0 : time / 1000;
      inspector.update(seconds);
      const panel = current === "lights";
      const bands = panel || still ? null : sound.bands();
      const { colors, levels, ink, solo, columns, probe, program } = panel
        ? mixer.draw(seconds, still, fullRoom ? look.zoom > 1.27 : !showBoard)
        : signal(seconds, "warm", bands);
      if (panel && (fullRoom || !showBoard) && program !== code) {
        // Only refresh the atlas when the visible editor changes files.
        code = program;
        paintProgram(texture, code);
        room.refreshSurface();
      }
      room.draw(colors, levels, 255, ink, solo, columns, fullRoom, probe);
      body.classList.remove("static");
      showStage();
      clearTimeout(timer);
      if (!still) timer = setTimeout(request, bands || panel ? 36 : 86);
    } catch (error) {
      if (sites.has(current)) {
        body.classList.add("yard-error");
        console.warn("Outdoor preview", error);
        return;
      }
      console.warn("Static bench", error);
      lost = true;
      fallback();
    }
  }

  function select(name, recenter = false) {
    look.stop();
    press = null;
    if (current === "contact" && name !== current) letter?.hide();
    if (current === "compression" && name !== current && book) {
      book.close();
      paintWord(texture, word, step);
    }
    if (current === "about" || current === "lights") canvas.style.cursor = "";
    if (current === "lights") {
      probePress = null;
      mixer.sample(-1);
    }
    const wasWide = fullRoom;
    fullRoom = name === "lights" && body.classList.contains("light-room");
    look.room(fullRoom);
    if (recenter) look.reset();
    for (const { link } of pins) link.hidden = true;
    // Only dolly to the object we were already looking at. A distant jump
    // through the furniture is more disorienting than a clean camera cut.
    const project = current === "home" ? name : current;
    const line = points[project] && new Vector3(...points[project]).sub(new Vector3(...eye)).normalize();
    const toward = new Vector3(Math.sin(look.yaw), 0, -Math.cos(look.yaw));
    previous = lastPose;
    const nearby =
      (current === "home" || name === "home") &&
      ["lights", "compression"].includes(project) &&
      line.dot(toward) > 0.49;
    const changeView = wasWide !== fullRoom && current === "lights" && name === "lights";
    transition = previous && (nearby || changeView) && !reduce.matches ? performance.now() : null;
    if (sites.has(name) && !sites.has(current)) room?.park();
    if (name === "lights" && current !== "lights") frameRig(true);
    current = name;
    visit();
    if (sites.has(name)) request();
    else invalidate();
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
    look.stop();
    for (const site of sites.values()) site.world?.release();
    room?.release();
    fallback();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    mixer.restore();
    room?.restore();
    for (const site of sites.values()) site.world?.restore();
    lost = false;
    invalidate();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      raf = 0;
      look.stop();
    } else request();
  });
  reduce.addEventListener("change", request);
  const resize = new ResizeObserver(() => {
    if (!lost) invalidate();
  });
  resize.observe(canvas);
  resize.observe(desk);
  resize.observe(about);
  resize.observe(notebook);
  resize.observe(document.querySelector("#contact"));
  request();
  return {
    select,
    get cabinet() {
      return inspector.model;
    },
    reframe() {
      invalidate();
    },
    zoomIn() {
      inspector.show("start");
    },
    suspend(value) {
      paused = value;
      if (value) {
        const site = sites.get(current);
        if (site) site.world?.leave();
        else {
          room?.park();
          inspector.park();
        }
      }
      if (!value && current === "arcade") inspector.show("controls", false);
      invalidate();
    },
    write(example, page, selected = null) {
      word = example;
      step = page;
      trace = selected;
      if (current === "compression" && book) book.write(word, step, trace);
      else if (texture) {
        paintWord(texture, word, step);
        invalidate();
      }
    },
    light() {
      request();
    },
  };
}
