import { MathUtils } from "../web/vendor/three.module.min.js";

const { clamp } = MathUtils;
export const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

// All sight lines share one point on the open floor. This makes a complete
// turn possible without pulling the camera through the bikes or the walls.
export const eye = [-0.05, 1.52, 1.78];
export function field(aspect) {
  const radians = 2 * Math.atan(Math.tan((Math.PI * 23) / 180) / aspect);
  return clamp(MathUtils.radToDeg(radians), 53, 99);
}

export function lookAround({ canvas, pins, enabled, pick, press, hover, changed, reduced }) {
  const fingers = new Map();
  let yaw,
    pitch,
    zoom,
    drag,
    touch,
    vx = 0,
    last,
    frame,
    peek,
    activate,
    garageView;
  const body = document.body;
  function reset() {
    stop();
    const wide = canvas.clientWidth > canvas.clientHeight;
    yaw = garageView ? (wide ? 0.42 : 0.78) : wide ? 0.735 : 0.961;
    pitch = garageView ? 0.098 : -0.122;
    zoom = garageView ? 0.846 : 1;
    body.classList.remove("explored");
  }
  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(peek);
    activate = null;
    fingers.clear();
    vx = 0;
    drag = false;
    body.classList.remove("dragging");
    hover(null);
  }
  reset();
  const travel = () => {
    const [a, b] = fingers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  function adjust(dx, dy, scale = 1) {
    hover(null);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    // One broad swipe is about a quarter turn, independent of screen density.
    const sensitivity = clamp(1.64 / w, 0.0019, 0.0055) / zoom;
    yaw = wrap(yaw + dx * sensitivity);
    pitch = clamp(pitch + dy * sensitivity * 0.82, -0.81, 0.58);
    zoom = clamp(zoom * scale, 0.82, 2.7);
    body.classList.add("explored");
    changed();
  }
  function glide(time) {
    const dt = clamp(time - last, 1, 42);
    last = time;
    vx *= Math.exp(-dt / 104);
    if (Math.abs(vx) < 0.018 || reduced.matches || !enabled()) return;
    adjust(vx * dt, 0);
    frame = requestAnimationFrame(glide);
  }
  function down(e) {
    if (!enabled() || e.button !== 0 || fingers.size >= 2) return;
    cancelAnimationFrame(frame);
    vx = 0;
    last = e.timeStamp;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, e);
    touch = e.pointerType === "touch";
    drag = fingers.size > 1;
    clearTimeout(peek);
    if (drag) {
      body.classList.add("dragging");
      hover(null);
      return;
    }
    const object = e.currentTarget === canvas ? pick(e) : e.currentTarget;
    activate = object && press(object);
    if (touch && object) peek = setTimeout(() => hover(object, e), 225);
  }
  function move(e) {
    if (!enabled()) return;
    const prior = fingers.get(e.pointerId);
    if (!prior) {
      if (e.pointerType !== "touch" && !fingers.size)
        hover(e.currentTarget === canvas ? pick(e) : e.currentTarget, e);
      return;
    }
    const dx = prior.clientX - e.clientX,
      dy = e.clientY - prior.clientY;
    if (!drag && Math.hypot(dx, dy) < 6) return;
    drag = true;
    clearTimeout(peek);
    body.classList.add("dragging");
    const pinch = fingers.size === 2;
    const before = pinch ? travel() : 0;
    fingers.set(e.pointerId, e);
    vx = pinch ? 0 : clamp(dx / Math.max(8, e.timeStamp - last), -0.95, 0.95);
    last = e.timeStamp;
    if (pinch) adjust(dx * 0.5, dy * 0.5, before > 8 ? travel() / before : 1);
    else adjust(dx, dy);
  }
  function up(e) {
    if (!fingers.delete(e.pointerId)) return;
    clearTimeout(peek);
    hover(null);
    if (e.type !== "pointerup") drag = true;
    if (fingers.size) return;
    body.classList.remove("dragging");
    if (e.type !== "pointerup" || !enabled()) return;
    if (!drag) {
      // The target itself is moving during an orbit. Mobile browsers can
      // skip the compatibility click just after a pinch or a fast swipe.
      if (e.currentTarget === canvas || touch) activate?.();
    } else if (!reduced.matches && e.timeStamp - last < 65) {
      last = performance.now();
      frame = requestAnimationFrame(glide);
    }
    activate = null;
  }
  for (const surface of [canvas, ...pins]) {
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerup", up);
    surface.addEventListener("pointercancel", up);
    surface.addEventListener("lostpointercapture", up);
    surface.addEventListener("pointerleave", () => {
      if (enabled()) hover(null);
    });
    if (surface !== canvas) {
      surface.draggable = false;
      surface.addEventListener("click", (e) => {
        // Older mobile browsers deliver a MouseEvent without pointerType.
        if (e.detail && (drag || touch || e.pointerType === "touch")) {
          e.preventDefault();
          e.stopPropagation();
        }
      });
    }
    surface.addEventListener(
      "wheel",
      (e) => {
        if (!enabled() || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        const factor = e.deltaMode ? 14 : 1;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) adjust(e.deltaX * factor, 0);
        else adjust(0, 0, Math.exp(clamp(-e.deltaY * factor, -100, 100) * 0.002));
      },
      { passive: false },
    );
  }
  canvas.addEventListener("keydown", (e) => {
    if (!enabled() || e.ctrlKey || e.metaKey || e.altKey) return;
    const delta = {
      ArrowLeft: [-72, 0],
      ArrowRight: [72, 0],
      ArrowUp: [0, 42],
      ArrowDown: [0, -42],
      "+": [0, 0, 1.14],
      "=": [0, 0, 1.14],
      "-": [0, 0, 1 / 1.14],
    };
    if (e.key === "Home") {
      reset();
      changed();
    } else if (Object.hasOwn(delta, e.key)) adjust(...delta[e.key]);
    else return;
    e.preventDefault();
  });
  window.addEventListener("blur", stop);
  new ResizeObserver(() => {
    if (!body.classList.contains("explored") && !fingers.size) reset();
  }).observe(canvas);
  return {
    stop,
    reset,
    // A separate listening position keeps the visitor's place in the
    // workshop when switching the mixer in and out of the wide view.
    room(on) {
      if (on && !garageView) {
        garageView = { yaw, pitch, zoom, explored: body.classList.contains("explored") };
        reset();
      } else if (!on && garageView) {
        stop();
        ({ yaw, pitch, zoom } = garageView);
        body.classList.toggle("explored", garageView.explored);
        garageView = null;
      }
    },
    get yaw() {
      return yaw;
    },
    get pitch() {
      return pitch;
    },
    get zoom() {
      return zoom;
    },
  };
}
