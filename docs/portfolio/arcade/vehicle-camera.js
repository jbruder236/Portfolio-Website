// Frame a rotating vehicle from its actual silhouette. Retain just the
// two extreme X coordinates in each transverse slice. The first visit
// samples the finished body, wheels, mirrors and bars, without the rider,
// the reflected copy, invisible helpers or the floor.
import { MathUtils, Vector3 } from "../../web/vendor/three.module.min.js";
const { clamp } = MathUtils;
const shapes = new WeakMap();

function outline(root, bike) {
  if (shapes.has(root)) return shapes.get(root);
  const rows = new Map();
  const p = new Vector3();
  const step = bike ? 0.027 : 0.046;
  root.updateWorldMatrix(true, true);
  root.traverseVisible((o) => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.position;
    for (let i = 0; i < a.count; ++i) {
      p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
      const key = Math.round(p.y / step) * 1024 + Math.round(p.z / step);
      const ends = rows.get(key);
      if (!ends) rows.set(key, [p.clone(), p.clone()]);
      else if (p.x < ends[0].x) ends[0].copy(p);
      else if (p.x > ends[1].x) ends[1].copy(p);
    }
  });
  const vertices = Array.from(rows.values()).flat();
  shapes.set(root, vertices);
  return vertices;
}

export function fitVehicle(camera, root, bike, view, w, h, picker = false) {
  const centre = bike ? 0.624 : 0.7;
  const radius = bike ? 4.69 : 9.31;
  const { yaw, pitch, zoom, x, y } = view;
  const planar = radius * Math.cos(pitch);
  camera.position.set(planar * Math.sin(yaw), centre + radius * Math.sin(pitch), planar * Math.cos(yaw));
  camera.lookAt(0, centre, 0);
  camera.updateMatrixWorld();
  const p = new Vector3();
  let left = Infinity,
    right = -Infinity,
    low = Infinity,
    high = -Infinity;
  for (const v of outline(root, bike)) {
    p.copy(v).applyMatrix4(camera.matrixWorldInverse);
    const a = p.x / -p.z,
      b = p.y / -p.z;
    left = Math.min(left, a);
    right = Math.max(right, a);
    low = Math.min(low, b);
    high = Math.max(high, b);
  }
  // In a narrow viewport fill the width even when looking end-on. Keep
  // the tops and bottoms of the tyres clear of the headers in landscape.
  const width = right - left,
    height = high - low;
  const f = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
  const scale = Math.min((0.91 * w) / width, Math.min(0.69 * h, h - 144) / height, f * 1.85, 3.73 * w);
  view.width = Math.max(1, scale) * width;
  view.height = Math.max(1, scale) * height;
  if (picker) {
    // Use the empty area between the toolbar and the vehicle controls.
    // In portrait, tall bikes need more room above the wheels than cars.
    const portrait = w / h <= 1.05;
    const top = portrait ? Math.max(62, h * 0.088) : Math.max(55, h * 0.122);
    const bottom = portrait ? h * 0.39 - 26 : h * 0.75 - (h <= 580 ? 24 : 32);
    const xRoom = w * (portrait ? 0.91 : h <= 580 ? 0.533 : 0.582);
    const base = Math.max(
      1,
      Math.min(xRoom / width, (bottom - top) / height, portrait ? 2.09 * w : 1.126 * f),
    );
    camera.zoom = base / f;
    view.preview = { x: portrait ? 0 : 0.152 * w, y: (top + bottom - h) * 0.5, ratio: scale / base };
    const shift = (portrait ? 0 : -0.152 * w) + (right + left) * 0.5 * base;
    const lift = (h - bottom - top) * 0.5 - (high + low) * 0.5 * base;
    camera.setViewOffset(w, h, shift, lift, w, h);
    return;
  }
  const base = Math.max(1, scale);
  const midX = (right + left) * 0.5 + x * width;
  const midY = (high + low) * 0.5 - y * height;
  camera.zoom = (base * zoom) / f;
  camera.setViewOffset(w, h, base * zoom * midX, -base * zoom * midY, w, h);
}

// Camera offsets are fractions of the *model*, not of the viewport.
// A pinch is measured in CSS pixels between successive touch samples.
// Resolve the point under the fingers at the old scale, then put it back
// under their new midpoint, including any simultaneous two-finger pan.
export function magnify(view, scale, origin = [0, 0], target = origin) {
  const before = view.zoom;
  const zoom = clamp(scale * before, 1, 4);
  const edge = 0.5 * (1 - 1 / zoom);
  const axis = (i, offset, span) =>
    clamp(offset + (origin[i] / before - target[i] / zoom) / Math.max(1, span), -edge, edge);
  view.x = axis(0, view.x, view.width);
  view.y = axis(1, view.y, view.height);
  view.zoom = zoom;
}

export function inspection(canvas, { expanded, enter, repaint }) {
  const view = { width: 1, height: 1 };
  const pointers = new Map();
  let tap, follow, wheelOrigin;
  function reset() {
    Object.assign(view, { zoom: 1, x: 0, y: 0 });
  }
  function home() {
    reset();
    view.yaw = 0.96;
    view.pitch = Math.atan(0.223);
  }
  home();
  const point = (e) => [e.clientX - canvas.clientWidth / 2, e.clientY - canvas.clientHeight / 2];
  const pair = () => {
    const [a, b] = [...pointers.values()];
    return {
      span: Math.max(12, Math.hypot(a[0] - b[0], a[1] - b[1])),
      mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    };
  };
  function orbit(azimuth, inclination) {
    view.yaw += azimuth;
    view.pitch = clamp(view.pitch + inclination, 0.015, expanded() ? 1.44 : 0.57);
    repaint();
  }
  function zoom(factor, from, to) {
    magnify(view, factor, from, to);
    repaint();
  }
  function clear() {
    pointers.clear();
    tap = follow = wheelOrigin = null;
  }
  // When a spread starts on the smaller selector, remember the part
  // that was between the fingers before the model moved to the centre.
  function previewPoint(p) {
    const preview = view.preview;
    return preview ? [(p[0] - preview.x) * preview.ratio, (p[1] - preview.y) * preview.ratio] : p;
  }
  function down(e) {
    wheelOrigin = null;
    if (pointers.size >= 2 || (e.button !== 0 && e.button !== 2)) return;
    const p = point(e);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, p);
    tap = pointers.size === 1 && !e.shiftKey && e.button === 0 ? p : null;
    if (pointers.size === 2 && !expanded()) {
      enter();
      const { mid } = pair();
      const focus = previewPoint(mid);
      follow = [focus[0] - mid[0], focus[1] - mid[1]];
    }
  }
  function move(e) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const p = point(e);
    if (pointers.size === 2) {
      const old = pair();
      pointers.set(e.pointerId, p);
      const next = pair();
      if (follow)
        for (const i of [0, 1]) {
          old.mid[i] += follow[i];
          next.mid[i] += follow[i];
        }
      zoom(next.span / old.span, old.mid, next.mid);
      return;
    }
    if (tap && Math.hypot(tap[0] - p[0], tap[1] - p[1]) < 5) return;
    tap = null;
    pointers.set(e.pointerId, p);
    if (expanded() && (e.shiftKey || e.buttons & 2)) zoom(1, prev, p);
    else {
      const k = expanded() ? Math.min(0.011, 5.9 / canvas.clientWidth) / Math.sqrt(view.zoom) : 0.008;
      orbit((prev[0] - p[0]) * k, (p[1] - prev[1]) * (expanded() ? k * 0.62 : 0.003));
    }
  }
  function up(e) {
    if (!pointers.delete(e.pointerId)) return;
    follow = null;
    const click = tap;
    tap = null;
    if (click && e.type === "pointerup") {
      if (expanded()) {
        if (view.zoom > 1.12) reset();
        else zoom(2.38, click, [0, 0]);
      } else {
        const w = canvas.clientWidth,
          h = canvas.clientHeight,
          vertical = w / h < 1.05;
        if (
          Math.abs(e.clientX / w - (vertical ? 0.5 : 0.652)) < (vertical ? 0.47 : 0.302) &&
          Math.abs(e.clientY / h - (vertical ? 0.272 : 0.453)) < (vertical ? 0.167 : 0.24)
        )
          enter();
      }
    }
    repaint();
  }
  return {
    view,
    reset,
    home,
    clear,
    down,
    move,
    up,
    orbit,
    zoom,
    get dragging() {
      return !!pointers.size;
    },
    wheel(e) {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      if (!expanded()) {
        if (e.deltaY >= 0) return;
        enter();
        wheelOrigin = { x: e.clientX, y: e.clientY, focus: previewPoint(point(e)) };
      }
      if (wheelOrigin && Math.hypot(wheelOrigin.x - e.clientX, wheelOrigin.y - e.clientY) > 8)
        wheelOrigin = null;
      const delta = clamp(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1), -260, 260);
      zoom(Math.exp(-delta * 0.0021), wheelOrigin?.focus ?? point(e));
    },
  };
}
