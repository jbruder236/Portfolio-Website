import * as T from "../../web/vendor/three.module.min.js";
import { applyOcclusion } from "./occlusion.js";
import { gripWheel, makeCabinet } from "./cabinet.js";
import { placement } from "./upright.js";

const { clamp, lerp } = T.MathUtils;
const $ = (q) => document.querySelector(q);
const views = {
  // Yaw, elevation, orbit radius, height, optional X and Z on the cabinet.
  shell: [0.51, 0.114, 4.32, 0.951],
  controls: [0.085, 0.449, 1.45, 0.787],
  shifter: [0.45, 0.74, 0.578, 0.958, 0.227, 0.292],
  computer: [3.37, 0.31, 1.04, 0.294, 0.127, -0.285],
  board: [2.897, 0.636, 0.699, 0.318, -0.112, -0.122],
  pedals: [-0.225, 0.316, 1.335, 0.223],
  front: [0.17, 0.189, 1.906, 0.382],
  display: [0, 0.156, 1.205, 1.22],
  marquee: [-0.18, 0.02, 1.577, 1.678],
  rear: [3.29, 0.218, 1.97, 0.387],
  art: [1.46, 0.092, 2.19, 1.129],
  start: [0, 0.16, 0.75, 1.22],
};
const copy = {
  controls:
    "I mapped the wheel to the left stick and corrected its center in code. Drag the rim or press ← and →. Click to drive.",
  shifter:
    "The lever closes one switch in each direction. Pull it up or down, or hold Q or E. Let go to see it spring back.",
  computer:
    "A compact PC sits behind the coin door. One cable carries video up to the display. The Arduino sends control inputs over USB.",
  board:
    "The small board reads three analog signals and four switches. My Arduino sketch maps them to a controller the PC already understands.",
  pedals:
    "I mapped each pedal to a separate trigger. Press the metal pads here or hold ↑ for throttle and ↓ for brake.",
  rear: "I fitted the PC and controller on one service shelf. Select the white case on the left or trace the wiring into the board on the right.",
  front:
    "I kept the coin door and race number on the front. The door now opens onto the space I used for the PC.",
  display:
    "I fitted a widescreen HD display behind the old bezel. Select the screen to take one of my seven vehicles out on track.",
  marquee:
    "The marquee is a lightbox. Watch the color at its edges spill onto the cabinet as the backlight cycles.",
  art: "The two sides tell different stories. Look for the Celica on the red and green side, then spin around to find the Lancia on the blue side.",
};
const parentTab = {
  shifter: "controls",
  computer: "rear",
  board: "rear",
  front: "shell",
  display: "shell",
  art: "shell",
  marquee: "shell",
};
const labels = {
  view: "View display",
  computer: "PC & cooling",
  board: "Controller board",
  shifter: "Gear selector",
  controls: "Steering & shifter",
  shell: "Full cabinet",
  rear: "PC & wiring",
  front: "Coin door",
  pedals: "Pedals",
  marquee: "Marquee",
  display: "Play Garage Seven",
  art: "Side artwork",
  start: "Play Garage Seven",
};

export function inspectCabinet({ canvas, active, reset, reduced, compact, play, mechanical }) {
  let cabinet,
    provider,
    animation,
    part = "shell",
    time = 0;
  const preset = (id) => [...views[id], 0, 0].slice(0, 6);
  let view = preset("shell");
  const story = $("#part-story"),
    tooltip = $("#piece");
  copy.shell = story.textContent.trim();
  const tabs = [...document.querySelectorAll(".assembly button")];
  const ray = new T.Raycaster(),
    local = new T.Vector3();
  const pointers = new Map();
  let moved = false,
    shading = false;
  const inputs = new Set();
  const heldParts = new Map();
  const touchCopy = {
    controls:
      "I mapped the wheel to the left stick and corrected its center in code. Drag the rim to turn, tap the shifter to inspect it or tap the wheel to drive.",
    pedals:
      "Each pedal has its own sensor. The PC reads them as separate triggers, so you can press the throttle and brake together. Try holding both pads.",
    shifter:
      "The lever closes a different switch in each direction. Drag the knob up or down and let go to see it spring back.",
  };
  function dropGrip(id) {
    if (heldParts.delete(id)) linkage();
  }
  function linkage() {
    if (!cabinet) return;
    const held = (...codes) => Number(codes.some((code) => inputs.has(code)));
    const grips = [...heldParts.values()];
    const turn = grips.find((g) => g.part === "Wheel")?.input;
    const shift = grips.find((g) => g.part === "Shifter")?.input;
    const pressed = (name) => Number(grips.some((g) => g.part === name));
    cabinet.operate(
      turn ?? held("ArrowRight", "KeyD") - held("ArrowLeft", "KeyA"),
      shift ?? held("KeyE") - held("KeyQ"),
      pressed("Throttle") || held("ArrowUp", "KeyW"),
      pressed("Brake") || held("ArrowDown", "KeyS"),
    );
    if (provider.software) reset();
    else provider.refresh();
  }
  function release() {
    if (!inputs.size && !heldParts.size) return;
    inputs.clear();
    heldParts.clear();
    linkage();
  }
  window.addEventListener("blur", release);
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        !active() ||
        document.querySelector("dialog[open]") ||
        !["controls", "pedals", "shifter"].includes(part) ||
        e.shiftKey ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        document.body.classList.contains("launching")
      )
        return;
      if (e.code === "Enter" && document.activeElement === canvas) {
        e.preventDefault();
        play();
        return;
      }
      if (!/^(Arrow(Left|Right|Up|Down)|Key[WASDQE])$/.test(e.code)) return;
      e.preventDefault();
      if (!e.repeat) {
        inputs.add(e.code);
        linkage();
      }
    },
    true,
  );
  window.addEventListener("keyup", (e) => {
    if (inputs.delete(e.code)) linkage();
  });
  function setup(context) {
    provider = context;
    return {
      inspecting: active,
      restore() {
        cabinet?.restore();
      },
      update(inspecting) {
        if (inspecting) cabinet?.update(time, true);
      },
    };
  }
  function select(name) {
    const visible = name === "arcade";
    if (!cabinet && visible) cabinet = makeCabinet(provider);
    release();
    if (name === "arcade" && !shading) {
      shading = true;
      applyOcclusion(cabinet.root, provider.refresh).catch((e) =>
        console.warn("Cabinet ambient lighting", e),
      );
    }
    if (cabinet?.root.visible && !visible) cabinet.park();
    if (cabinet) cabinet.root.visible = visible;
    pointers.clear();
    animation = null;
    tooltip.hidden = true;
    if (name === "arcade") show("shell", false);
  }
  function fly(next, animate = true) {
    if (!animate || reduced.matches) {
      animation = null;
      view = next.slice();
    } else {
      const target = next.slice();
      // Interpolate angles through the closest side and keep the orbit
      // outside the case, including when moving from the front to the PC.
      target[0] = view[0] + Math.atan2(Math.sin(next[0] - view[0]), Math.cos(next[0] - view[0]));
      animation = { start: performance.now(), from: view.slice(), to: target };
    }
    tooltip.hidden = true;
    reset();
  }
  function show(id, animate = true) {
    release();
    const target = preset(id);
    if (id === "art" && Math.sin(view[0]) < 0) target[0] *= -1;
    if (id !== "start") {
      part = id;
      story.textContent = matchMedia("(pointer: coarse)").matches ? (touchCopy[id] ?? copy[id]) : copy[id];
      for (const btn of tabs)
        btn.setAttribute("aria-pressed", String(btn.dataset.part === (parentTab[id] || id)));
    }
    fly(target, animate);
  }
  function frame(camera, aspect, full) {
    const [yaw, elevation, radius, y, u, v] = view;
    const angle = placement.yaw + yaw;
    const x = placement.x + u * Math.cos(placement.yaw) + v * Math.sin(placement.yaw);
    const z = placement.z + v * Math.cos(placement.yaw) - u * Math.sin(placement.yaw);
    camera.position.set(
      x + radius * Math.sin(angle) * Math.cos(elevation),
      y + radius * Math.sin(elevation),
      z + radius * Math.cos(angle) * Math.cos(elevation),
    );
    camera.lookAt(x, y, z);
    camera.aspect = aspect;
    camera.near = Math.max(0.012, radius - 0.84 - Math.hypot(u, v) - Math.abs(Math.sin(elevation)) * 1.2);
    camera.fov = 34;
    const launching = document.body.classList.contains("launching");
    const small = compact.matches && !full;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    camera.zoom = launching
      ? Math.max(1.3, aspect * 1.34)
      : full
        ? Math.min(1, aspect * (part === "shell" ? 1.75 : 0.87))
        : small
          ? Math.min(0.49, aspect * (part === "shell" ? 1.63 : 0.85))
          : Math.min(1, aspect * (part === "shell" ? 1 : 0.461));
    camera.setViewOffset(
      w,
      h,
      full || small || launching ? 0 : -0.185 * w,
      launching || full ? 0 : (small ? 0.208 : 0.025) * h,
      w,
      h,
    );
    camera.updateMatrixWorld();
  }
  function update(seconds) {
    time = seconds;
    if (!active() || !animation) return;
    const t = clamp((performance.now() - animation.start) / 740, 0, 1);
    view = animation.from.map((v, i) => lerp(v, animation.to[i], t * t * (3 - 2 * t)));
    if (t === 1) animation = null;
    reset();
  }
  function drag(dx, dy, scale = 1, pan = false) {
    const unit = 1 / Math.min(canvas.clientHeight, canvas.clientWidth);
    const [yaw, elevation, radius, y, u, v] = view;
    // Pan in the camera plane. Keep the centre near the physical object,
    // including when zooming with a pinch or inspecting the rear electronics.
    const factor = pan ? unit * radius * 0.74 : 0;
    const across = dx * factor,
      front = -dy * Math.sin(elevation) * factor;
    animation = null;
    view = [
      pan ? yaw : yaw + dx * unit * 4.8,
      pan ? elevation : clamp(elevation + dy * unit * 3.2, -1.46, 1.46),
      clamp(radius * scale, 0.445, 6.6),
      clamp(y + dy * factor * Math.cos(elevation), 0.01, 1.87),
      clamp(u + across * Math.cos(yaw) + front * Math.sin(yaw), -0.342, 0.342),
      clamp(v - across * Math.sin(yaw) + front * Math.cos(yaw), -0.41, 0.41),
    ];
    tooltip.hidden = true;
    reset();
  }
  let lens;
  function pick(e, camera = lens, control = false) {
    if (!cabinet?.root.visible || !camera || animation) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      camera,
    );
    const hit = ray.intersectObject(cabinet.root).find((h) => h.object.userData.part);
    if (!hit) return;
    let id = hit.object.userData.part;
    cabinet.root.worldToLocal(local.copy(hit.point));
    if (control) {
      const name = hit.object.parent.name;
      if (part === "controls" && name === "Wheel") return name;
      if (part === "shifter" && name === "Shifter") return name;
      if (
        part === "pedals" &&
        id === "pedals" &&
        local.y < 226 &&
        local.y > 92 &&
        Math.abs(local.x - 124) < 110
      )
        return local.x > 124 ? "Throttle" : "Brake";
      return;
    }
    if (id === "controls") {
      if (local.x > 182) id = "shifter";
      else if (local.x < -248 && local.y < 900) id = "start";
      else if (local.x < -186 && local.y < 900 && part === "controls") id = "view";
      else if (part === "controls" && Math.abs(local.x + 12) < 143) id = "start";
    }
    if (id === "rear" && ["rear", "computer", "board"].includes(part) && local.y < 457 && local.y > 171) {
      if (local.x > 36 && local.x < 267) id = "computer";
      if (local.x < 0 && local.x > -254) id = "board";
    }
    if (id === "shell" && Math.abs(local.x) > 334 && local.y > 890 && local.y < 1410) id = "art";
    return id;
  }
  const distance = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (!active() || (e.button !== 0 && e.button !== 2) || pointers.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    const grabbed = e.button === 0 && !e.shiftKey && pick(e, lens, true);
    const pedal = grabbed === "Throttle" || grabbed === "Brake";
    if (pointers.size === 2 && (!pedal || heldParts.size !== 1)) {
      // A second finger starts a pinch unless it is on the other pedal.
      release();
    } else if (grabbed) {
      const turn =
        grabbed === "Wheel" ? gripWheel(cabinet.root.getObjectByName("Wheel"), lens, canvas, e) : null;
      heldParts.set(e.pointerId, { part: grabbed, turn, x: e.clientX, y: e.clientY, input: pedal ? 1 : 0 });
      if (pedal) {
        mechanical?.();
        linkage();
      }
    }
    moved = pointers.size > 1 || pedal;
    tooltip.hidden = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!active()) return;
    const prev = pointers.get(e.pointerId);
    if (!prev) {
      if (e.pointerType === "touch") return;
      const id = pick(e);
      canvas.style.cursor = id ? "pointer" : "";
      tooltip.hidden = !id;
      if (!id) return;
      tooltip.textContent = labels[id];
      tooltip.style.left = clamp(e.clientX + 15, 4, innerWidth - tooltip.offsetWidth - 8) + "px";
      tooltip.style.top = clamp(e.clientY - 38, 4, innerHeight - 49) + "px";
      return;
    }
    const dx = prev.clientX - e.clientX,
      dy = e.clientY - prev.clientY;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    canvas.style.cursor = "grabbing";
    const grip = heldParts.get(e.pointerId);
    if (grip) {
      const unit = clamp(Math.min(canvas.clientHeight, canvas.clientWidth) * 0.15, 46, 126);
      if (grip.part === "Wheel") grip.input = grip.turn?.(e) ?? clamp((e.clientX - grip.x) / unit, -1, 1);
      if (grip.part === "Shifter") {
        const next = clamp((e.clientY - grip.y) / (unit * 0.55), -1, 1);
        if (Math.abs(next) > 0.83 && Math.abs(grip.input) <= 0.83) mechanical?.();
        grip.input = next;
      }
      pointers.set(e.pointerId, e);
      linkage();
      return;
    }
    const pinch = pointers.size === 2,
      before = pinch ? distance() : 1;
    pointers.set(e.pointerId, e);
    if (pinch) drag(dx * 0.5, dy * 0.5, before / Math.max(distance(), 1), true);
    else drag(dx, dy, 1, e.shiftKey || e.buttons === 2);
  });
  canvas.addEventListener("pointerup", (e) => {
    dropGrip(e.pointerId);
    if (!active() || !pointers.delete(e.pointerId)) return;
    canvas.style.cursor = "";
    if (moved || e.button !== 0) return;
    const id = pick(e);
    if (id === "start" || id === "display") play();
    else if (id) show(id === "view" ? "display" : id);
  });
  canvas.addEventListener("pointerleave", () => (tooltip.hidden = true));
  function cancelGrip(event) {
    pointers.delete(event.pointerId);
    dropGrip(event.pointerId);
    canvas.style.cursor = "";
  }
  canvas.addEventListener("pointercancel", cancelGrip);
  canvas.addEventListener("lostpointercapture", cancelGrip);
  canvas.addEventListener("contextmenu", (e) => {
    if (active()) e.preventDefault();
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!active() || e.ctrlKey) return;
      e.preventDefault();
      drag(0, 0, Math.exp(clamp(e.deltaY * (e.deltaMode ? 18 : 1), -110, 110) * 0.00195));
    },
    { passive: false },
  );
  canvas.addEventListener("keydown", (e) => {
    if (!active() || e.defaultPrevented) return;
    switch (e.key) {
      case "ArrowLeft":
        drag(-20, 0, 1, e.shiftKey);
        break;
      case "ArrowRight":
        drag(20, 0, 1, e.shiftKey);
        break;
      case "ArrowUp":
        drag(0, 18, 1, e.shiftKey);
        break;
      case "ArrowDown":
        drag(0, -18, 1, e.shiftKey);
        break;
      case "Home":
        show("shell");
        break;
      case "+":
      case "=":
        drag(0, 0, 0.84);
        break;
      case "-":
        drag(0, 0, 1.19);
        break;
      case "Enter":
      case " ":
        play();
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  for (const btn of tabs) btn.onclick = () => show(btn.dataset.part);
  $("#spin-left").onclick = () => fly([view[0] - 0.68, ...view.slice(1)]);
  $("#spin-right").onclick = () => fly([view[0] + 0.68, ...view.slice(1)]);
  $("#zoom-out").onclick = () => drag(0, 0, 1.3);
  $("#zoom-in").onclick = () => drag(0, 0, 1 / 1.3);
  $("#center").onclick = () => show("shell");
  return {
    setup,
    select,
    park() {
      if (cabinet?.root.visible) cabinet.park();
    },
    update,
    show,
    get software() {
      return provider?.software;
    },
    get model() {
      return cabinet?.root;
    },
    frame(camera, ...args) {
      lens = camera;
      frame(camera, ...args);
    },
  };
}
