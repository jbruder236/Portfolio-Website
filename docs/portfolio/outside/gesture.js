export function gesture({ canvas, pinBox, active, adjust, pick, reset, route }) {
  const body = document.body;
  const held = new Map();
  let pin,
    drag = false,
    lastTap;
  function stop() {
    held.clear();
    pin = null;
    drag = false;
    canvas.style.cursor = "";
    body.classList.remove("dragging");
  }
  function down(e) {
    if (!active() || e.button === 1 || held.size >= 2) return;
    const link = e.target.closest(".pin");
    if (!held.size) {
      pin = link;
      drag = e.button === 2;
    } else drag = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    held.set(e.pointerId, e);
  }
  function distance() {
    const [a, b] = held.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  function move(e) {
    if (!active()) return;
    const old = held.get(e.pointerId);
    if (!old) {
      if (e.pointerType === "mouse" && !held.size && e.target === canvas)
        canvas.style.cursor = pick(e) ? "pointer" : "";
      return;
    }
    const dx = old.clientX - e.clientX,
      dy = e.clientY - old.clientY;
    if (!drag && Math.hypot(dx, dy) < 5) return;
    lastTap = null;
    drag = true;
    body.classList.add("dragging");
    canvas.style.cursor = "";
    const pinch = held.size === 2;
    const before = pinch ? distance() : 0;
    held.set(e.pointerId, e);
    if (pinch) adjust(dx / 2, dy / 2, before >= 8 ? distance() / before : 1, true);
    else adjust(dx, dy, 1, e.shiftKey || e.buttons === 2);
  }
  function up(e) {
    if (!held.delete(e.pointerId) || held.size) return;
    if (e.type === "pointerup" && !drag && active()) {
      const key = pin ? null : pick(e);
      if (!key && !pin) {
        if (
          lastTap &&
          e.timeStamp - lastTap.timeStamp < 315 &&
          Math.hypot(e.clientX - lastTap.clientX, e.clientY - lastTap.clientY) < 34
        ) {
          reset();
          lastTap = null;
        } else lastTap = e;
      } else if (typeof key === "function") key();
      else {
        const next = pin || (key && Array.from(pinBox.children).find((link) => link.hash === route(key)));
        next?.click();
      }
    }
    stop();
  }
  for (const target of [canvas, pinBox]) {
    target.addEventListener("pointerdown", down);
    target.addEventListener("pointermove", move);
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
      target.addEventListener(name, up);
    target.addEventListener("contextmenu", (e) => {
      if (active()) e.preventDefault();
    });
    target.addEventListener(
      "wheel",
      (e) => {
        if (!active() || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        adjust(0, 0, Math.exp(Math.max(-0.24, Math.min(0.24, -e.deltaY * (e.deltaMode ? 0.028 : 0.0019)))));
      },
      { passive: false },
    );
  }
  pinBox.addEventListener("click", (e) => {
    if (e.detail) e.preventDefault();
  });
  canvas.addEventListener("keydown", (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    const arrow = { ArrowLeft: [-46, 0], ArrowRight: [46, 0], ArrowUp: [0, 35], ArrowDown: [0, -35] }[e.key];
    if (e.key === "Home") reset();
    else if (arrow) adjust(...arrow, 1, e.shiftKey);
    else if (["=", "+", "-"].includes(e.key)) adjust(0, 0, e.key === "-" ? 1 / 1.15 : 1.15);
    else return;
    e.preventDefault();
  });
  window.addEventListener("blur", () => {
    if (active()) stop();
  });
  return { stop };
}
