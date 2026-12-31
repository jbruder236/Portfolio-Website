// Both the 3D paper and the flat drawing work in the same 512 × 360
// print coordinates. Keep the selected occurrence through every page turn.
export function readPages({ canvas, enabled, point, mark, paint, sound }) {
  let data, step, selection, press;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function write(example, page, trace, instant = false) {
    if (!instant && example === data && page === step && trace?.index === selection?.index) return;
    const turns = step !== undefined && page !== step && !instant;
    if (turns) sound.paper(page - step);
    else if (!instant && trace && selection?.index !== trace.index && !press) sound.paper(0);
    const turn = turns && data === example ? Math.sign(page - step) : 0;
    data = example;
    step = page;
    selection = trace;
    paint(example, page, trace, turn);
  }
  function go(delta) {
    const n = (step + delta + 4) % 4;
    document.querySelectorAll("#stages button")[n]?.click();
  }
  function local(e) {
    return enabled() && data?.restored ? point(e) : null;
  }
  function entry({ x, y }) {
    const { rows, codes, ranks, restored } = data;
    const offset = Math.max(0, Math.min(rows.length - 1, Math.floor((x - 290) / 16.25)));
    if (x >= 255) {
      if (step === 0 && y > 95 && y < 225) return offset;
      if (step === 3 && y > 95 && y < 225) {
        const i = rows.findIndex(
          (row) =>
            (2 * row.length - 2 - row.indexOf("$")) % row.length === Math.min(restored.length - 1, offset),
        );
        return i;
      }
      return -1;
    }
    if (step <= 1) return clamp(Math.floor((y - 50) / 28), 0, rows.length - 1);
    if (step === 2) {
      const n = clamp(Math.floor((y - 48) / 26), 0, codes.size - 1);
      const rank = Array.from(codes.keys())[n];
      return ranks.indexOf(rank);
    }
    return -1;
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const p = local(e);
    if (!p) return;
    press = { id: e.pointerId, p, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!enabled()) return;
    const p = local(e);
    if (e.pointerType !== "touch") canvas.style.cursor = p ? "pointer" : "";
    if (press?.id !== e.pointerId || !p) return;
    if (!press.drag && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8)
      press.drag = Math.abs(e.clientX - press.x) > Math.abs(e.clientY - press.y) ? "turn" : "read";
    if (press.drag === "read" && p.x < 256) {
      const index = entry(p);
      if (index >= 0 && selection?.index !== index) mark(index);
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (e.pointerId !== press?.id) return;
    const { p, drag, x } = press;
    press = null;
    if (!enabled()) return;
    if (drag === "turn") {
      if (Math.abs(e.clientX - x) > 23) go(e.clientX < x ? 1 : -1);
    } else if (!drag) {
      const index = entry(p);
      if (index < 0) go(p.x >= 256 ? 1 : -1);
      else mark(selection?.index === index ? -1 : index);
    }
  });
  for (const type of ["pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => {
      if (press?.id === e.pointerId) press = null;
    });
  canvas.addEventListener("keydown", (e) => {
    if (!enabled() || !data?.restored || e.altKey || e.metaKey || e.ctrlKey) return;
    const n = data.rows.length;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") go(e.key === "ArrowRight" ? 1 : -1);
    else if (e.key === "ArrowUp") mark(((selection?.index ?? 0) - 1 + n) % n);
    else if (e.key === "ArrowDown") mark(((selection?.index ?? -1) + 1) % n);
    else if (e.key === "Enter") mark(-1);
    else return;
    e.preventDefault();
  });
  return {
    write,
    reset() {
      press = null;
      canvas.style.cursor = "";
    },
  };
}
