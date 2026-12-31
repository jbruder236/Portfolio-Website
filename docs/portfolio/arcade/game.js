import { drivingView } from "./driving-view.js";
import { buildDisplay } from "./display.js";
import { fleet, driver, Session, step, grid, changeGear, stopwatch } from "./simulation.js";
import { engine, freeRev } from "./engine.js";
import { inspection } from "./vehicle-camera.js";
import { speedScale } from "./readouts.js";
import { Recording } from "./replay.js";
import { pollController } from "./controller.js";
import { circuits, meridian, ridge } from "./circuit.js";
import { barShift, motionControls, swipe } from "./tilt.js";

const control = {
  ArrowUp: "gas",
  KeyW: "gas",
  ArrowDown: "brake",
  KeyS: "brake",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};
const cameras = ["chase", "nose", "far", "cabinet"];
const prefix = "garage-seven.v1.";
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key));
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {
    // Private browsing and full storage still allow an in-memory session.
  }
}
function personalBest(id) {
  const value = read(id);
  if (
    !value ||
    !Number.isFinite(value.time) ||
    value.time <= 0 ||
    !value.clean ||
    !Array.isArray(value.sectors) ||
    value.sectors.length !== 3 ||
    !value.sectors.every(Number.isFinite) ||
    !Array.isArray(value.samples) ||
    !value.samples.every((a) => Array.isArray(a) && a.length === 4 && a.every(Number.isFinite))
  )
    return null;
  return value;
}

export function createGame(dialog, exit, cabinet) {
  const units = speedScale(read("mph"), navigator.language);
  const ui = buildDisplay(dialog, units),
    motor = engine();
  const display = drivingView(ui.canvas, cabinet, units);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  // Keep the user's preferences. Records from the old handling model
  // remain in storage and are never compared against unassisted laps.
  let course = circuits.find((c) => c.id === read("track")) ?? (read("vehicle") ? meridian : ridge);
  const bestKey = (mode, v) => "grip2." + course.id + "." + mode + "." + v.id;
  const records = new Map();
  function bestsFor(mode) {
    const key = course.id + "." + mode;
    if (!records.has(key))
      records.set(
        key,
        fleet.map((v) => personalBest(bestKey(mode, v))),
      );
    return records.get(key);
  }
  const held = new Map(),
    strokes = new Map(),
    pads = new Map();
  let tilt = false,
    returnTo;
  const motion = motionControls((status, message) => {
    if (tilt && (status === "rotate" || status === "error")) {
      if (status === "error") {
        tilt = false;
        ui.tilt(false);
      }
      if (dialog.open && ["drive", "select", "pause"].includes(state)) {
        returnTo = state;
        stateTo("tilt");
      }
    }
    ui.motionStatus(status, message);
    request();
  });
  function touchMode() {
    motion.close();
    tilt = false;
    ui.tilt(false);
  }
  function setupTilt() {
    if (!["pause", "select", "drive"].includes(state)) return;
    returnTo = state;
    stateTo("tilt");
    if (!motion.ready) motion.connect();
    else ui.motionStatus("ready");
  }
  function doneTilt(enabled) {
    if (state !== "tilt") return;
    if (enabled) {
      if (!motion.center()) return;
      tilt = true;
      ui.tilt(true);
    } else touchMode();
    if (returnTo === "select") choose();
    else if (returnTo === "pause" || contextLost || document.hidden) stateTo("pause");
    else {
      motor.enable();
      stateTo("drive");
      flash(enabled ? "Tilt on · Swipe ↑ ↓ to shift" : "Touch controls");
    }
  }
  let index = Math.max(
    0,
    fleet.findIndex((s) => s.id === read("vehicle")),
  );
  let remembered = index;
  let mode = read("mode") === "trial" ? "trial" : "race";
  let bests = bestsFor(mode);
  function gearbox(i) {
    const spec = fleet[i];
    return read("auto." + spec.id) ?? (spec.kind === "sedan" || spec.kind === "pickup");
  }
  let automatic = gearbox(index);
  let pad = null;
  let swap = read("swapPedals") === true;
  let state,
    session,
    countdown,
    ghost,
    camera = 0,
    recording;
  const lenses = ["trackside", "chase", "nose"];
  let lens = reduce.matches ? 1 : 0,
    playing = false,
    position = 0,
    fromReplay,
    reviewed;
  let stamp, accumulator, frame, lastDraw, toastUntil, previousCount;
  let touched,
    dirty,
    contextLost = false;
  let quality = 1,
    lag = 0,
    adjusted = 0,
    ticket = 0;

  const studio = inspection(ui.canvas, {
    expanded: () => state === "inspect",
    enter: inspect,
    repaint() {
      touched = performance.now();
      dirty = true;
      request();
    },
  });
  let blip = null;
  function inspect() {
    if (state !== "select") return;
    studio.reset();
    stateTo("inspect");
    ui.inspect(1);
  }
  function closeInspect() {
    if (state !== "inspect") return;
    studio.reset();
    studio.view.pitch = Math.min(studio.view.pitch, 0.51);
    touched = performance.now();
    stateTo("select");
    ui.select(index, mode, automatic, bests[index], course);
  }
  function changeModel(next) {
    const { pitch, yaw } = studio.view;
    choose(next);
    Object.assign(studio.view, { pitch, yaw });
    inspect();
  }
  function stopRev() {
    if (!blip) return;
    blip = null;
    motor.quiet();
    ui.rev();
  }
  function rev(source, hold = 0) {
    if (state !== "inspect") return;
    const now = performance.now();
    if (!blip) {
      motor.enable();
      ui.sound(motor.on);
      blip = { player: driver(fleet[index]), since: now };
    }
    // A quick tap is a short blip. Longer presses sustain the throttle
    // up to the limiter. A forgotten touch cannot leave the motor running.
    blip.source = source;
    blip.down = now;
    blip.until = now + (hold || 165);
    request();
  }
  function releaseRev(id) {
    if (blip?.source === id) blip.source = null;
  }
  function runMotor(now) {
    if (!blip) return;
    const { player, source, down, since, until } = blip;
    const held = source != null && now - down < 3100;
    const gas = held || now < until;
    const rpm = freeRev(player, gas, (now - since) * 0.001);
    blip.since = now;
    if (!gas && player.revs < 0.14) return stopRev();
    // The outlet moves to the other side as the visitor walks around.
    const yaw = studio.view.yaw;
    motor.update(player, [], false, 0, () => ({
      pan: 0.48 * Math.sin(yaw),
      ratio: 1,
      range: 14 + 6 * Math.cos(yaw),
    }));
    ui.rev(rpm, player.revs);
    request();
  }
  function inspectKey(k) {
    switch (k) {
      case "Escape":
      case "KeyI":
        return closeInspect();
      case "ArrowLeft":
      case "KeyA":
        return studio.orbit(-0.12, 0);
      case "ArrowRight":
      case "KeyD":
        return studio.orbit(0.12, 0);
      case "ArrowUp":
      case "KeyW":
        return studio.orbit(0, 0.074);
      case "ArrowDown":
      case "KeyS":
        return studio.orbit(0, -0.074);
      case "Minus":
      case "NumpadSubtract":
        return action("reduce");
      case "Equal":
      case "NumpadAdd":
        return action("enlarge");
      case "Home":
      case "Digit0":
        return action("fit");
      case "BracketLeft":
        return changeModel(index - 1);
      case "BracketRight":
        return changeModel(index + 1);
      case "Space":
        return rev("key");
    }
    if (/^Digit[1-7]$/.test(k)) changeModel(Number(k.at(-1)) - 1);
  }

  function request() {
    if (dialog.open && !document.hidden && !frame && !contextLost) frame = requestAnimationFrame(draw);
  }
  function cancel(keepGesture = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    stamp = lastDraw = 0;
    if (!keepGesture) studio.clear();
    stopRev();
    held.clear();
    strokes.clear();
    pads.clear();
    dialog.classList.remove("on-rim", "turning");
    motion.clear();
    for (const el of dialog.querySelectorAll(".pressed")) el.classList.remove("pressed");
  }
  function stateTo(next) {
    cancel(next === "inspect" && state === "select");
    const changed = state !== next;
    state = next;
    ui.state(next);
    // A start, resume or back button disappears when it is activated.
    // Keep the next Tab inside the dialog without stealing focus when a
    // keyboard user is still working down the vehicle list.
    if (changed && ["drive", "select", "load", "inspect"].includes(next))
      dialog.focus({ preventScroll: true });
    if (state !== "drive") motor.quiet();
    if (["pause", "help", "finish", "tracks", "tilt"].includes(next))
      ui.overlay(next, session, bests[index], ghost, recording?.begin);
    dirty = true;
    request();
  }
  function remember() {
    remembered = index;
    save("vehicle", fleet[index].id);
  }
  function choose(next = index, persist = true) {
    session = recording = null;
    index = (next + fleet.length) % fleet.length;
    automatic = gearbox(index);
    if (persist) remember();
    save("track", course.id);
    stateTo("select");
    display.choose(index);
    studio.home();
    touched = performance.now();
    ui.select(index, mode, automatic, bests[index], course);
  }
  function eventMode(next) {
    mode = next;
    bests = bestsFor(mode);
    save("mode", mode);
    ui.select(index, mode, automatic, bests[index], course);
  }
  function flash(message) {
    ui.flash(message);
    toastUntil = session.time + 1.46;
  }
  function sound() {
    motor.toggle(state === "drive" || (state === "replay" && playing) || (state === "inspect" && !!blip));
    ui.sound(motor.on);
    save("mute", !motor.on);
  }
  function assist() {
    automatic = !automatic;
    save("auto." + fleet[index].id, automatic);
    ui.assist(automatic);
    if (state === "drive" || state === "pause") {
      session.auto = automatic;
      session.player.override = 0;
      flash(automatic ? "Automatic gearbox" : "Manual gearbox");
    } else ui.select(index, mode, automatic, bests[index], course);
  }
  function start() {
    remember();
    const seq = ++ticket;
    stateTo("load");
    session = new Session(index, mode, automatic, course);
    motor.enable();
    motor.update(session.player);
    ui.sound(motor.on);
    countdown = 3.22;
    accumulator = 0;
    lastDraw = adjusted = lag = 0;
    previousCount = 4;
    ghost = bests[index];
    recording = new Recording(session);
    ui.flash("");
    toastUntil = 0;
    const loading = () => dialog.open && seq === ticket && state === "load";
    // First-time shader compilation and shadow rendering can take several
    // frames. Keep the track card up until the grid has reached the GPU.
    function reveal() {
      if (!loading()) return;
      if (contextLost) return;
      if (!display.ready(1)) {
        requestAnimationFrame(reveal);
        return;
      }
      stateTo("drive");
      ui.meter(session, countdown, bests[index]);
      if (document.hidden) stateTo("pause");
    }
    // Paint the loading state first, then upload the selected field.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!loading() || contextLost) return;
        try {
          display.stage(session, ghost);
          display.race(session, cameras[camera], countdown, ghost, reduce.matches);
          requestAnimationFrame(reveal);
        } catch (err) {
          console.warn("Unable to load the circuit", err);
          choose();
        }
      }),
    );
  }
  function tick() {
    const input = tilt ? motion.read(step) : { ...pad?.input };
    for (const val of held.values()) {
      if (val === "gas") input.brake = 0;
      if (val === "brake") input.gas = 0;
      input[val] = true;
    }
    for (const value of pads.values()) {
      if (value.axis === "steer") input.steer = value.request;
      else {
        input.gas = Math.max(0, value.request);
        input.brake = Math.max(0, -value.request);
      }
    }
    if (countdown > 0) {
      grid(session.player, input);
      countdown -= step;
      if (Math.ceil(countdown) !== previousCount) {
        previousCount = Math.ceil(countdown);
        motor.click(countdown > 0 ? 722 : 1170, countdown > 0 ? 0.124 : 0.32);
      }
      return;
    }
    const clean = session.clean;
    if (!session.time) recording.record(session);
    session.tick(input);
    if (recording.record(session)) display.sample(session);
    if (clean && !session.clean) flash("Track limits · No record");
    if (session.replay) {
      const lap = session.replay;
      session.replay = null;
      if (lap.clean && (!bests[index] || lap.time < bests[index].time)) {
        bests[index] = lap;
        save(bestKey(mode, fleet[index]), lap);
      }
      flash("Lap " + session.splits.length + "   " + stopwatch(lap.time));
    }
    if (session.time > toastUntil) ui.flash("");
    if (session.player.finished) stateTo("finish");
  }
  function seek(time, run = false) {
    if (state !== "replay") return;
    position = time > recording.end - 0.001 ? recording.end : Math.max(recording.begin, time);
    const roll = run && position < recording.end;
    if (roll !== playing) {
      playing = roll;
      if (playing) motor.enable();
      else motor.quiet();
    }
    stamp = 0;
    dirty = true;
    request();
  }
  ui.playback.range.addEventListener("input", (e) => seek(e.target.valueAsNumber));
  function watch(gate) {
    if (!["pause", "finish"].includes(state) || !recording || recording.end < 0.45) return;
    fromReplay = state;
    stateTo("replay");
    reviewed = gate;
    ui.playback.load(recording, session, ghost);
    const start = gate ?? (fromReplay === "pause" ? recording.end - 15 : recording.begin);
    seek(start, !reduce.matches);
  }
  function leaveReplay() {
    if (state !== "replay") return;
    playing = false;
    stateTo(fromReplay);
    if (reviewed != null) dialog.querySelector(`[data-film-start="${reviewed}"]`)?.focus();
    if (display.ready()) display.race(session, cameras[camera], countdown, ghost, reduce.matches);
  }
  function draw(now) {
    frame = 0;
    if (!dialog.open || document.hidden || contextLost) return;
    const lastPad = pad;
    pad = pollController(lastPad, state, swap);
    if (pad?.profile !== lastPad?.profile) ui.controller(pad?.profile, swap);
    if (pad) {
      // Button edges still work in a motionless showroom and pause menu.
      request();
      if (pad.action && document.hasFocus()) {
        action(pad.action);
        if (!dialog.open) return;
      }
    } else if (lastPad && state === "drive") stateTo("pause");
    const elapsed = stamp ? Math.min((now - stamp) / 1000, 0.2) : 0;
    stamp = now;
    if (state === "replay") {
      if (!dirty && !playing) return;
      const view = lenses[lens];
      if (playing) {
        position = Math.min(recording.end, position + elapsed);
        if (position >= recording.end) {
          playing = false;
          motor.quiet();
        }
      }
      const clip = recording.at(position);
      if (display.ready()) {
        const listener = display.race(clip, view, -1, null, reduce.matches);
        if (playing) motor.update(clip.player, clip.rivals, view === "nose", course.length, listener);
        dirty = false;
      }
      ui.playback.update(clip, playing, view);
      if (playing || dirty) request();
      return;
    }
    if (state === "tilt") {
      ui.gauge(motion.read(elapsed), true);
      if (motion.ready) request();
      return;
    }
    if (state === "select" || state === "inspect") {
      const expanded = state === "inspect";
      const still = expanded || reduce.matches || display.software;
      const { view, dragging } = studio;
      const auto = !still && !dragging && now - touched > 2500;
      if (expanded) {
        if (pad?.input.steer && document.hasFocus()) studio.orbit(1.68 * pad.input.steer * elapsed, 0);
        runMotor(now);
        ui.inspect(view.zoom);
      }
      if (auto) view.yaw += elapsed * 0.143;
      if ((dirty || auto) && display.ready()) {
        display.showcase(view.yaw, Math.tan(view.pitch), still && !dragging, view, !expanded);
        dirty = false;
      }
      if (!still || dirty) request();
      return;
    }
    if (state === "drive") {
      accumulator += elapsed;
      while (accumulator >= step) {
        accumulator -= step;
        tick();
        if (state !== "drive") break;
      }
      motor.update(session.player, session.rivals, camera === 1, session.circuit.length);
      if (display.ready()) {
        if (!display.software && lastDraw && countdown <= 0) {
          lag = lag * 0.935 + 0.065 * (now - lastDraw);
          // Change pixel budget in steps. Reallocating a drawing buffer
          // on every slow frame makes a mobile GPU fall further behind.
          if (now - adjusted > 1100) {
            quality =
              lag > 35 ? Math.max(0.5, quality - 0.125) : lag < 21 ? Math.min(1, quality + 0.125) : quality;
            display.quality(quality);
            adjusted = now;
          }
        }
        lastDraw = now;
        display.race(session, cameras[camera], countdown, ghost, reduce.matches);
      }
      ui.meter(session, countdown, bests[index]);
      if (tilt) ui.gauge(session.player);
      if (state === "drive") request();
    } else if (dirty && session && (state === "pause" || state === "finish")) {
      // A resize or a restored context needs a new background under the
      // timing sheet. Never advance the clock or inputs while paused.
      if (!display.ready()) return request();
      display.race(session, cameras[camera], countdown, ghost, reduce.matches);
      dirty = false;
    }
  }
  function shift(by) {
    if (state !== "drive" || countdown > 0) return;
    if (changeGear(session.player, by)) return;
    if (by < 0 && session.player.gear > 1 && !session.player.shiftTime) flash("Slow down to shift");
  }
  function action(name) {
    switch (name) {
      case "tilt":
        setupTilt();
        break;
      case "buttons":
      case "accept":
        doneTilt(name === "accept");
        break;
      case "center":
        if (tilt && state === "drive" && motion.center()) flash("Tilt centered");
        break;
      case "inspect":
        return inspect();
      case "closeInspect":
        return closeInspect();
      case "priorModel":
        return changeModel(index - 1);
      case "laterModel":
        return changeModel(index + 1);
      case "fit":
        studio.home();
        return studio.orbit(0, 0);
      case "enlarge":
        return studio.zoom(1.38);
      case "reduce":
        return studio.zoom(1 / 1.38);
      case "tracks":
        stateTo("tracks");
        break;
      case "exit":
        exit();
        break;
      case "prev":
        choose(index - 1);
        break;
      case "next":
        choose(index + 1);
        break;
      case "closeHelp":
      case "select":
        choose();
        break;
      case "help":
        stateTo("help");
        break;
      case "review":
        watch();
        break;
      case "backToRace":
        leaveReplay();
        break;
      case "earlier":
      case "later":
        seek(position + (name === "earlier" ? -5 : 5), playing);
        break;
      case "transport":
        if (state === "replay") seek(position >= recording.end ? recording.begin : position, !playing);
        break;
      case "start":
      case "restart":
        start();
        break;
      case "recover":
        if ((state === "drive" || state === "pause") && countdown <= 0 && session.recover()) {
          if (state === "pause") action("resume");
          flash("Recovered · No record");
        }
        break;
      case "pause":
        if (state === "drive") stateTo("pause");
        break;
      case "resume":
        if (!contextLost && state === "pause") {
          motor.enable();
          stateTo("drive");
        }
        break;
      case "sound":
        sound();
        break;
      case "event":
        eventMode(mode === "trial" ? "race" : "trial");
        break;
      case "units":
        units.miles = !units.miles;
        save("mph", units.miles);
        ui.showUnits();
        break;
      case "pedals":
        swap = !swap;
        save("swapPedals", swap);
        ui.controller(pad?.profile, swap);
        if (state === "drive") flash(swap ? "Left trigger accelerates" : "Right trigger accelerates");
        break;
      case "assist":
        assist();
        break;
      case "cabinet":
      case "camera":
        if (state === "replay") {
          lens = (lens + 1) % lenses.length;
          dirty = true;
          request();
        } else if (state === "drive") {
          camera = name === "cabinet" ? (camera === 3 ? 0 : 3) : (camera + 1) % cameras.length;
          dialog.classList.toggle("driver-view", camera === 1);
          dialog.classList.toggle("cabinet-view", camera === 3);
          for (const [id, pad] of pads) if (pad.turn) pads.delete(id);
          dialog.classList.remove("on-rim", "turning");
          flash(["Chase view", "", "Far view", tilt ? "Cabinet view" : "Drag the wheel to steer"][camera]);
          dialog.querySelector('[data-action="cabinet"]').setAttribute("aria-pressed", String(camera === 3));
        }
        break;
      case "down":
        shift(-1);
        break;
      case "up":
        shift(1);
        break;
    }
  }

  dialog.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const { index: i, mode: gameMode, action: key } = button.dataset;
    if (key === "rev") {
      // A keyboard or assistive-tech activation has no pointer press.
      if (e.detail === 0) rev(null, 485);
      return;
    }
    if (button.dataset.filmStart != null) watch(Number(button.dataset.filmStart));
    else if (button.dataset.track) {
      course = circuits.find((c) => c.id === button.dataset.track);
      bests = bestsFor(mode);
      choose();
    } else if (i != null) choose(Number(i));
    else if (gameMode) eventMode(gameMode);
    else action(key);
    // Keep the Space shortcut available after using the pointer to choose.
    if (state === "select" && e.detail > 0) dialog.focus({ preventScroll: true });
  });
  function press(e) {
    if (!dialog.open || e.metaKey || e.altKey || e.ctrlKey || e.isComposing) return;
    const k = e.code;
    const movement = control[k];
    if (k === "Tab" || k === "F11") return;
    if (
      state === "replay" &&
      e.target === ui.playback.range &&
      ["Home", "End", "PageUp", "PageDown"].includes(k)
    )
      return;
    if ((k === "Enter" || k === "Space") && e.target.matches("button:focus-visible")) return;
    if (k === "F5") return;
    e.preventDefault();
    e.stopPropagation();
    if (state === "inspect" && k !== "KeyM") {
      if (!e.repeat || movement || /^(Equal|Minus|NumpadSubtract|NumpadAdd)$/.test(k)) inspectKey(k);
      return;
    }
    if (e.repeat) return;
    if (k === "KeyF" && pad) {
      action("pedals");
      return;
    }
    if (k === "KeyM") {
      sound();
      return;
    }
    if (state === "replay") {
      if (k === "Escape") leaveReplay();
      else if (k === "KeyC") action("camera");
      else if (k === "Comma" || k === "Period") seek(position + (k === "Comma" ? -0.05 : 0.05));
      else if (k === "ArrowLeft" || k === "ArrowRight") action(k === "ArrowLeft" ? "earlier" : "later");
      else if (["KeyP", "Enter", "Space"].includes(k)) action("transport");
      return;
    }
    if ((state === "pause" || state === "finish") && k === "KeyV") {
      watch();
      return;
    }
    if (state === "select") {
      if (movement === "left" || movement === "right") choose(index + (movement === "left" ? -1 : 1));
      else if (/^Digit[1-7]$/.test(k)) choose(Number(k.at(-1)) - 1);
      else if (k === "Enter" || k === "Space") start();
      else if (k === "KeyT") assist();
      else if (k === "KeyI") inspect();
      else if (k === "KeyL") action("tracks");
      else if (k === "Slash" || k === "KeyH") stateTo("help");
      else if (k === "Escape") exit();
    } else if (state === "drive") {
      if (movement) held.set(k, movement);
      else if (k === "KeyP" || k === "Escape") stateTo("pause");
      else if (k === "KeyC") action("camera");
      else if (k === "KeyR") action("recover");
      else if (k === "KeyV") action("cabinet");
      else if (k === "KeyT") assist();
      else if (k === "KeyQ" || k === "ShiftLeft") shift(-1);
      else if (k === "KeyE" || k === "ShiftRight") shift(1);
    } else if (state === "pause") {
      if (["KeyP", "Escape", "Space", "Enter"].includes(k)) action("resume");
      else if (k === "KeyR") start();
      else if (k === "KeyQ") choose();
    } else if (state === "finish") {
      if (["Enter", "Space", "KeyR"].includes(k)) start();
      else if (k === "Escape" || k === "KeyQ") choose();
    } else if (state === "tilt" && k === "Escape") doneTilt(false);
    else if (state === "tracks" && k === "Escape") choose();
    else if (state === "help" && ["Escape", "Space", "Enter", "Slash"].includes(k)) choose();
    else if (state === "load" && k === "Escape") exit();
  }
  window.addEventListener("gamepadconnected", request);
  window.addEventListener("gamepaddisconnected", request);
  window.addEventListener("keydown", press, true);
  window.addEventListener("keyup", (e) => {
    if (!dialog.open) return;
    if (e.code === "Space") releaseRev("key");
    held.delete(e.code);
  });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (state === "drive") stateTo("pause");
    else if (state === "inspect") closeInspect();
    else if (state === "select") exit();
    else if (state === "replay") leaveReplay();
    else if (state === "tilt") doneTilt(false);
    else choose();
  });
  function grab(e) {
    if (state === "drive" && camera === 3 && !tilt && e.target === ui.canvas) return display.grip(e);
  }
  dialog.addEventListener("pointerdown", (e) => {
    if (state === "inspect" || state === "select") {
      const blip = e.target.closest('[data-action="rev"]');
      if (blip && e.button === 0) {
        blip.setPointerCapture(e.pointerId);
        rev(e.pointerId);
      }
      if (e.target === ui.canvas) studio.down(e);
      return;
    }
    const button = e.target.closest("[data-input]");
    const turn = e.button === 0 && grab(e);
    if (turn) {
      if (Array.from(pads.values()).some((value) => value.axis === "steer")) return;
      ui.canvas.setPointerCapture(e.pointerId);
      pads.set(e.pointerId, { axis: "steer", turn, request: turn(e) });
      dialog.classList.add("turning");
      e.preventDefault();
    } else if (state === "drive" && button) {
      const bar = button.parentElement;
      const axis = bar.dataset.axis;
      if (Array.from(pads.values()).some((value) => value.axis === axis)) return;
      button.setPointerCapture(e.pointerId);
      const box = bar.getBoundingClientRect();
      pads.set(e.pointerId, { axis, bar, box, request: 0, flick: barShift(e, ui.canvas.clientHeight) });
      slidePad(e);
      e.preventDefault();
    } else if (state === "drive" && e.pointerType === "touch" && !e.target.closest("button")) {
      ui.canvas.setPointerCapture(e.pointerId);
      strokes.set(e.pointerId, e);
    }
  });
  ui.canvas.addEventListener(
    "wheel",
    (e) => {
      if (state === "select" || state === "inspect") studio.wheel(e);
    },
    { passive: false },
  );
  ui.canvas.addEventListener("contextmenu", (e) => {
    if (state === "inspect" || state === "select") e.preventDefault();
  });
  // Both touch bars are continuous axes. A tap on an arrow or a pedal
  // still reaches full lock or pressure. Slide across centre to feather
  // either input, or swipe vertically without lifting either thumb.
  function slidePad(e) {
    const pad = pads.get(e.pointerId);
    if (!pad) return;
    if (pad.turn) {
      pad.request = pad.turn(e);
      return;
    }
    const u = (e.clientX - pad.box.left) / pad.box.width - 0.5;
    const magnitude = Math.min(1, Math.max(0, (Math.abs(u) - 0.035) / 0.215));
    pad.request = Math.sign(u) * magnitude;
    pad.bar.firstElementChild.classList.toggle("pressed", pad.request < 0);
    pad.bar.lastElementChild.classList.toggle("pressed", pad.request > 0);
  }
  function stroke(e) {
    const pad = pads.get(e.pointerId);
    if (pad?.flick) {
      const by = pad.flick(e);
      if (by) shift(by);
      return;
    }
    const first = strokes.get(e.pointerId);
    if (!first) return;
    const by = swipe(first, e, ui.canvas.clientHeight);
    if (by) {
      strokes.delete(e.pointerId);
      shift(by);
    }
  }
  function release(e) {
    strokes.delete(e.pointerId);
    const pad = pads.get(e.pointerId);
    if (pad?.turn) dialog.classList.remove("turning");
    else if (pad) for (const b of pad.bar.children) b.classList.remove("pressed");
    pads.delete(e.pointerId);
    e.target.classList.remove("pressed");
  }
  dialog.addEventListener("pointercancel", release);
  function releasePointer(e) {
    if (e.type === "pointerup") stroke(e);
    releaseRev(e.pointerId);
    studio.up(e);
    release(e);
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    dialog.addEventListener(name, releasePointer);
  dialog.addEventListener("pointermove", (e) => {
    if (camera === 3 && e.pointerType === "mouse" && !e.buttons)
      dialog.classList.toggle("on-rim", Boolean(grab(e)));
    slidePad(e);
    stroke(e);
    studio.move(e);
  });
  function hide() {
    if (!dialog.open) return;
    if (state === "drive") stateTo("pause");
    if (state === "replay") seek(position);
    if (state === "inspect" || state === "select") {
      studio.clear();
      stopRev();
    }
    if (document.hidden) cancel();
  }
  window.addEventListener("blur", hide);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hide();
    else {
      dirty = true;
      request();
    }
  });
  new ResizeObserver(() => {
    dirty = true;
    request();
  }).observe(ui.canvas);
  ui.canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    contextLost = true;
    hide();
    cancel();
    display.release();
  });
  ui.canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    display.restore();
    if (dialog.open && state === "load") return start();
    dirty = true;
    request();
  });
  if (read("mute") === true) motor.toggle(false);
  ui.sound(motor.on);
  return {
    open(muted = false, vehicle = null) {
      const audible = !muted && read("mute") !== true;
      if (motor.on !== audible) motor.toggle(false);
      ui.sound(motor.on);
      dialog.showModal();
      dialog.tabIndex = -1;
      dialog.focus({ preventScroll: true });
      const destination = { z31: "Driveway", gs: "About", st4: "Garage" }[vehicle] || "Cabinet";
      dialog.querySelector(".leave span").textContent = destination;
      dialog.querySelector('.choices [data-action="exit"]').textContent = destination;
      for (const link of dialog.querySelectorAll('[data-action="exit"]'))
        link.setAttribute("aria-label", (link.title = "Back to " + destination.toLowerCase()));
      choose(vehicle ? fleet.findIndex((spec) => spec.id === vehicle) : remembered, false);
    },
    close() {
      ticket++;
      playing = false;
      session = recording = null;
      pad = null;
      touchMode();
      ui.controller(null, swap);
      motor.quiet();
      cancel();
      if (dialog.open) dialog.close();
      display.park();
    },
  };
}
