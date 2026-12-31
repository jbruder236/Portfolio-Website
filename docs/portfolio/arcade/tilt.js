// Project the device's vertical into screen coordinates first. Swapping the
// raw Euler angles breaks near the ±90° roll boundary in landscape.
const rad = Math.PI / 180;
export function orientation(beta, gamma, angle) {
  if (![beta, gamma, angle].every(Number.isFinite) || Math.abs(beta) > 180 || Math.abs(gamma) > 90)
    return null;
  const turn = angle * rad;
  const right = Math.sin(gamma * rad) * Math.cos(beta * rad);
  const up = Math.sin(beta * rad);
  const out = Math.cos(beta * rad) * Math.cos(gamma * rad);
  const x = right * Math.cos(turn) + up * Math.sin(turn);
  const y = up * Math.cos(turn) - right * Math.sin(turn);
  return {
    roll: Math.atan2(x, Math.hypot(y, out)) / rad,
    pitch: Math.atan2(y, out) / rad,
  };
}

const signed = (value, dead, full) =>
  Math.sign(value) * Math.min(1, Math.max(0, (Math.abs(value) - dead) / (full - dead)));
export function deflection(pose, neutral) {
  if (!pose || !neutral) return { steer: 0, pedal: 0 };
  const delta = neutral.pitch - pose.pitch;
  const pitch = delta - 360 * Math.round(delta / 360);
  const roll = signed(pose.roll - neutral.roll, 2.3, 26);
  return {
    steer: roll * (0.66 + 0.34 * Math.abs(roll)),
    pedal: signed(pitch, 2.4, 16),
  };
}

// One gear per stroke, independent of which thumb initiated it. Ignore
// slow drags, taps and horizontal gestures. Distances are CSS pixels.
export function swipe(from, to, height) {
  const dy = from.clientY - to.clientY;
  if (to.timeStamp - from.timeStamp > 730 || Math.abs(dy) < Math.min(56, Math.max(32, 0.067 * height)))
    return 0;
  if (Math.abs(dy) < Math.abs(to.clientX - from.clientX) * 1.5) return 0;
  return Math.sign(dy);
}

// Rest your thumb on the pedal as long as you like. Start timing
// when it leaves the row, then wait for it to return before rearming.
// The return stroke can never undo a shift.
export function barShift(press, height) {
  const home = press.clientY;
  const band = Math.min(16, Math.max(10, height * 0.021));
  let start = null,
    locked = false,
    x = press.clientX;
  return (e) => {
    if (Math.abs(e.clientY - home) <= band) {
      start = null;
      locked = false;
      x = e.clientX;
      return 0;
    }
    if (locked) return 0;
    start ??= { clientX: x, clientY: home, timeStamp: e.timeStamp };
    const by = swipe(start, e, height);
    if (by) locked = true;
    return by;
  };
}

const screenAngle = () => window.screen.orientation?.angle ?? window.orientation ?? 0;

// The owner calls connect directly from a tap, while a permission request
// still has user activation. A cancelled request may settle after closing.
export function motionControls(notify) {
  let pose,
    neutral,
    latest,
    angle,
    generation = 0,
    timeout,
    rotation;
  let steer = 0,
    pedal = 0;
  const screen = window.screen.orientation;
  function clear() {
    steer = pedal = 0;
  }
  function center() {
    if (!pose) return false;
    neutral = pose;
    clear();
    return true;
  }
  function close() {
    generation++;
    clearTimeout(timeout);
    clearTimeout(rotation);
    rotation = 0;
    window.removeEventListener("deviceorientation", sample);
    window.removeEventListener("orientationchange", rotate);
    screen?.removeEventListener?.("change", rotate);
    latest = pose = neutral = null;
    clear();
  }
  function fail(reason) {
    close();
    notify("error", reason);
  }
  function rotate() {
    if (!latest || angle === screenAngle()) return;
    angle = screenAngle();
    pose = neutral = null;
    clear();
    notify("rotate");
    clearTimeout(rotation);
    // Let the phone settle before accepting a new neutral position.
    rotation = setTimeout(() => {
      rotation = 0;
      if (latest) sample(latest);
    }, 340);
  }
  function sample(e) {
    const next = orientation(e.beta, e.gamma, screenAngle());
    if (!next) {
      // A browser can send an empty event if the sensor becomes unavailable.
      // Release the pedals immediately, but tolerate a brief interruption.
      if (pose) {
        pose = latest = null;
        clear();
        notify("waiting");
        timeout = setTimeout(
          () => fail("Motion data stopped. Use the touch buttons or try tilt again."),
          2200,
        );
      }
      return;
    }
    latest = e;
    if (angle !== screenAngle()) rotate();
    if (rotation) return;
    const resumed = !pose;
    pose = next;
    if (resumed) {
      clearTimeout(timeout);
      if (!neutral) center();
      notify("ready");
    }
  }
  async function connect() {
    close();
    const token = generation;
    const api = window.DeviceOrientationEvent;
    if (!window.isSecureContext)
      return fail(
        "Open the portfolio over HTTPS to enable tilt. Touch buttons and swipe shifting are available here.",
      );
    if (!api) return fail("This browser has no motion sensor. Use the touch buttons and swipe to shift.");
    notify("waiting");
    try {
      if (typeof api.requestPermission === "function") {
        const result = await api.requestPermission();
        if (token !== generation) return;
        if (result !== "granted")
          return fail("Motion access is off. Allow it in your browser settings or use the touch buttons.");
      }
      angle = screenAngle();
      window.addEventListener("deviceorientation", sample);
      window.addEventListener("orientationchange", rotate);
      screen?.addEventListener?.("change", rotate);
      timeout = setTimeout(
        () => fail("No motion data arrived. Check motion permissions or use the touch buttons."),
        3500,
      );
    } catch {
      if (token === generation) fail("This browser blocked motion access. Try the touch buttons.");
    }
  }
  return {
    connect,
    close,
    center,
    clear,
    get ready() {
      return !!neutral && !!pose;
    },
    // Low-pass signed pedal travel before splitting it. A quick reversal
    // cannot apply brake and accelerator simultaneously.
    read(dt) {
      const target = deflection(pose, neutral);
      const smooth = 1 - Math.exp(-dt * 19);
      steer += (target.steer - steer) * smooth;
      pedal += (target.pedal - pedal) * smooth;
      if (Math.abs(steer) < 0.001) steer = 0;
      if (Math.abs(pedal) < 0.001) pedal = 0;
      return { steer, gas: Math.max(0, pedal), brake: Math.max(0, -pedal) };
    },
  };
}
