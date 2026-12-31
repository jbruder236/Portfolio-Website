import { bandInk, bandNames, edges } from "./examples.js";
import { lightPrograms } from "./effects.js";

const $ = (selector) => document.querySelector(selector);
const range = (i) => {
  const unit = edges[i + 1] > 1000 ? 1000 : 1;
  return `${edges[i] / unit}–${edges[i + 1] / unit} ${unit === 1 ? "Hz" : "kHz"}`;
};

export function createMixer(sound, invalidate) {
  const render = lightPrograms();
  const panel = $("#console"),
    note = $("#mix-note"),
    swatch = $("#sample-color"),
    story = $(".flow-story"),
    flowStory = story.textContent,
    led = $("#leds").getContext("2d");
  const dimmer = $("#brightness"),
    open = $("#open-track"),
    eject = $("#eject-track"),
    file = $("#audio-file");
  const effect = $("#effect"),
    meterBank = $("#meters");
  const roomControl = effect.parentElement.cloneNode(true);
  const roomEffect = roomControl.querySelector("select");
  roomEffect.id = "room-effect";
  $(".room-tools").append(roomControl);
  const toggle = $("#track-toggle"),
    seek = $("#track-time"),
    elapsed = $("#track-position");
  const timestamp = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  let playback,
    held = false,
    snapshot;
  function position(seconds, duration) {
    seek.max = duration;
    seek.value = seconds;
    seek.setAttribute("aria-valuetext", timestamp(seconds) + " of " + timestamp(duration));
    elapsed.textContent = timestamp(seconds);
  }
  function transport() {
    const stopped = held || sound.muted;
    const label = stopped ? "Play track" : "Pause track";
    toggle.title = label;
    toggle.setAttribute("aria-label", label);
    toggle.classList.toggle("start", stopped);
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let ink,
    solo = -1,
    palette = "spectrum",
    program = "flow",
    revision = 0,
    probe = -1,
    probeTimer,
    swipe,
    suppressClick = false,
    renderBoard = null,
    timer,
    warning,
    active = false;
  const meters = bandNames.map((name, i) => {
    const button = document.createElement("button");
    button.innerHTML = `<i><b></b></i><span>${name}</span>`;
    button.title = `${name} · ${range(i)}`;
    button.setAttribute("aria-label", "Solo " + button.title);
    button.setAttribute("aria-pressed", "false");
    button.onclick = (event) => {
      if (event.detail && suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      listen(i === solo ? -1 : i);
    };
    meterBank.appendChild(button);
    return { button, level: button.querySelector("b"), cap: button.querySelector("i"), peak: 0, until: 0 };
  });
  function listen(band) {
    solo = band;
    sound.solo(band);
    update();
  }
  // A tap latches a band. Slide across the bank to audition several
  // momentarily, returning to the original mix as soon as you let go.
  meterBank.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || swipe) return;
    suppressClick = false;
    const target = e.target.closest("button");
    if (!target) return;
    // Take capture before the browser assigns it to a nested label/bar.
    // Moving capture afterwards can end the gesture early on touchscreens.
    target.setPointerCapture(e.pointerId);
    swipe = { id: e.pointerId, x: e.clientX, target, restore: solo };
  };
  meterBank.onpointermove = (e) => {
    if (swipe?.id !== e.pointerId) return;
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("#meters button");
    if (!target || (!suppressClick && (Math.abs(e.clientX - swipe.x) < 8 || target === swipe.target))) return;
    suppressClick = true;
    const index = meters.findIndex((m) => m.button === target);
    if (solo !== index) listen(index);
  };
  function finishSwipe(e) {
    if (!swipe || (e.pointerId !== undefined && e.pointerId !== swipe.id)) return;
    const { restore, target } = swipe;
    swipe = null;
    if (suppressClick) return listen(restore);
    const released = e.type === "pointerup" && document.elementFromPoint(e.clientX, e.clientY);
    suppressClick = !released || !target.contains(released) || e.pointerType === "touch";
    // Touch browsers may omit the compatibility click after a fast slide.
    if (e.pointerType === "touch" && released && target.contains(released)) target.click();
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture", "blur"])
    window.addEventListener(event, finishSwipe);
  // Use one readout for the controller and tape. Announce a group change
  // just once. Its live hex value sits outside the polite status region.
  function sample(group, hold = false) {
    clearTimeout(probeTimer);
    if (group >= 0 && !hold) probeTimer = setTimeout(() => sample(-1), 3900);
    if (probe === group) return;
    if (warning) {
      clearTimeout(warning);
      warning = null;
    }
    probe = group;
    panel.classList.toggle("sampling", probe >= 0);
    swatch.hidden = probe < 0;
    if (active) {
      if (renderBoard) preview();
      else invalidate();
    }
  }
  // The panel in the room and the orthographic drawing share one probe.
  // Only conversion from a screen position to a group depends on the view.
  function connect(canvas, atRig, control, board = () => true) {
    let probePress;
    canvas.addEventListener("pointerdown", (e) => {
      if (!atRig() || !e.isPrimary || e.button !== 0) return;
      const target = control(e);
      if (target < 0) return sample(-1);
      probePress = { id: e.pointerId, target };
      canvas.setPointerCapture(e.pointerId);
      if (board()) sample(target, true);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!atRig()) return;
      const target = control(e);
      if (e.pointerType !== "touch")
        canvas.style.cursor = target < 0 ? "" : board() ? "crosshair" : "pointer";
      if (probePress?.id === e.pointerId && board() && target >= 0) sample(target, true);
    });
    function release(e) {
      if (probePress?.id !== e.pointerId) return;
      const { target } = probePress;
      probePress = null;
      if (!atRig() || e.type !== "pointerup") return sample(-1);
      if (board()) sample(probe);
      else if (control(e) === target) meters[target]?.button.click();
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
      canvas.addEventListener(type, release);
    canvas.addEventListener("keydown", (e) => {
      if (!atRig() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!board()) {
        if (!e.repeat && /^[1-6]$/.test(e.key)) meters[Number(e.key) - 1].button.click();
        return;
      }
      const current = probe;
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -10, ArrowDown: 10 }[e.key];
      if (step || e.key === "Home" || e.key === "End") {
        e.preventDefault();
        sample(
          e.key === "End"
            ? 99
            : e.key === "Home" || current < 0
              ? 0
              : Math.max(0, Math.min(99, current + step)),
        );
      }
    });

    return () => {
      probePress = null;
    };
  }
  function message(text) {
    if (note.textContent !== text) note.textContent = text;
  }
  function announce(text, ms = 2100) {
    clearTimeout(warning);
    message(text);
    warning = setTimeout(update, ms);
  }
  function chooseEffect(e) {
    program = e.target.value;
    for (const control of [effect, roomEffect]) {
      control.value = program;
      const full = control.selectedOptions[0].text;
      control.parentElement.querySelector("span").textContent = full.split(" · ")[0];
      control.title = "Light motion · " + full;
    }
    story.textContent = {
      flow: flowStory,
      punch:
        "I gave each band a place on the strip. Listen for the kick at one end and cymbals at the other.",
      warble: "I use the high notes to speed up the ripples. Louder hits push them farther from the center.",
      sections:
        "I keep ten seconds of color. Each new shade starts at the bench and travels to the far wall.",
    }[program];
    // Solo uses one solid colour. Choosing a program explicitly returns
    // the LEDs and the headphones to the same full mix, even in room view.
    const wasSolo = solo >= 0;
    listen(-1);
    if (active)
      announce(
        wasSolo
          ? "Back to full mix"
          : {
              flow: "Shifting gradient",
              punch: "Fast accents",
              warble: "Center-out ripples",
              sections: "10 seconds of color",
            }[program],
      );
  }
  effect.onchange = roomEffect.onchange = chooseEffect;
  function update() {
    sample(-1);
    clearTimeout(warning);
    warning = null;
    ink = bandNames.map((_, i) => bandInk(palette, i));
    for (const [i, { button }] of meters.entries()) {
      button.setAttribute("aria-pressed", String(i === solo));
      button.style.setProperty("--tint", ink[i]);
    }
    for (const button of panel.querySelectorAll("[data-light]"))
      button.setAttribute("aria-pressed", String(button.dataset.light === palette));
    $("#brightness-value").textContent = dimmer.value + "%";
    dimmer.style.setProperty("--amount", dimmer.value + "%");
    if (!active) return;
    if (playback) transport();
    if (renderBoard) preview();
    else invalidate();
  }
  for (const key of panel.querySelectorAll("[data-light]"))
    key.onclick = () => {
      palette = key.dataset.light;
      update();
    };
  dimmer.oninput = update;
  const enableAudio = () => {
    if (sound.muted) $("#sound").click();
  };
  open.onclick = () => {
    if (sound.muted) return enableAudio();
    file.click();
  };
  toggle.onclick = () => {
    if (!playback) return;
    held = !(held || sound.muted);
    if (!held) enableAudio();
    playback.hold(held);
    update();
  };
  seek.oninput = () => playback?.seek(seek.valueAsNumber);
  function resetMeter() {
    ++revision;
    for (const meter of meters) meter.peak = meter.until = 0;
  }
  function resetFile() {
    resetMeter();
    playback = snapshot = null;
    held = false;
    panel.classList.remove("local-track");
    toggle.hidden = seek.hidden = elapsed.hidden = true;
    eject.hidden = true;
    open.hidden = !sound.canListen;
    file.value = "";
  }
  file.onchange = () => {
    const media = file.files[0];
    if (!active || !media) return;
    resetMeter();
    open.hidden = true;
    eject.hidden = false;
    held = false;
    snapshot = null;
    panel.classList.add("local-track");
    toggle.hidden = seek.hidden = elapsed.hidden = false;
    position(0, 0);
    transport();
    update();
    playback = sound.useTrack(
      media,
      () => {
        resetFile();
        update();
        announce("Can’t play this file", 3000);
      },
      position,
    );
  };
  eject.onclick = () => {
    sound.useTrack(null);
    resetFile();
    update();
    open.focus({ preventScroll: true });
  };
  function draw(seconds, still, detail = false) {
    // Freeze the captured spectrum on a deliberate pause. Visitors can
    // inspect a hit, change its colour and turn around without restarting it.
    let bands = still || held ? null : sound.bands(detail || !!playback);
    let power = bands ? sound.power() : 0;
    if (playback && !held && bands) snapshot = { seconds, bands, power, columns: sound.spectrum.slice() };
    if (held && snapshot && !still) ({ seconds, bands, power } = snapshot);
    const frame = render(seconds, palette, bands, power, solo, Number(dimmer.value) / 100, program, revision);
    if (probe >= 0) {
      const rgb = frame.colors[probe];
      message("Group " + (probe + 1));
      if (swatch.textContent !== rgb) {
        swatch.textContent = rgb;
        note.style.setProperty("--sample", rgb);
      }
    } else if (!warning) {
      const prompt = sound.canListen && !sound.muted ? "Tap a band to solo" : "Tap a band for color";
      message(solo >= 0 ? bandNames[solo] + " · " + range(solo) : prompt);
    }
    panel.classList.toggle("listening", !!bands && !held);
    panel.classList.toggle("filtered", solo >= 0);
    const caption = sound.muted ? "Sound on" : "Use a track";
    if (open.lastChild.textContent.trim() !== caption) {
      open.lastChild.textContent = caption;
      open.title = sound.muted ? "Enable sound" : "Choose an audio file. It stays on this device.";
    }
    meters.forEach((meter, i) => {
      const height = Math.sqrt(frame.levels[i]);
      meter.level.style.transform = "scaleY(" + height.toFixed(3) + ")";
      // A brief peak hold makes it possible to compare transient levels.
      if (!bands) meter.peak = meter.until = 0;
      else if (height >= meter.peak) {
        meter.peak = height;
        meter.until = seconds + 0.19;
      } else if (seconds > meter.until) {
        meter.peak = Math.max(height, meter.peak - 1.05 * (seconds - meter.until));
        meter.until = seconds;
      }
      meter.cap.style.setProperty(
        "--cap",
        (meter.peak > 0.042 ? 100 - 100 * meter.peak : 100).toFixed(1) + "%",
      );
    });
    if (led) {
      led.clearRect(0, 0, 500, 10);
      frame.colors.forEach((color, i) => {
        led.fillStyle = color;
        led.fillRect(5 * i, 0, 4, 10);
      });
      if (probe >= 0) {
        const start = Math.min(488, Math.max(0, probe * 5 - 4));
        led.fillStyle = "#121018";
        led.fillRect(start, 0, 12, 10);
        led.fillStyle = "#fff";
        led.fillRect(start + 2, 0, 8, 10);
        led.fillStyle = frame.colors[probe];
        led.fillRect(start + 4, 2, 4, 6);
      }
    }
    return {
      ...frame,
      probe,
      program,
      ink,
      solo,
      columns: detail && bands ? (held ? snapshot?.columns : sound.spectrum) : null,
    };
  }
  // Use the very same panel and data with or without a WebGL context.
  function preview() {
    clearTimeout(timer);
    if (!renderBoard || !active || document.hidden) return;
    renderBoard(draw(performance.now() / 1000, reduce.matches));
    if (!reduce.matches) timer = setTimeout(preview, 60);
  }
  document.addEventListener("visibilitychange", preview);
  reduce.addEventListener("change", preview);
  new MutationObserver(() => {
    if (active) update();
  }).observe($("#sound"), { attributes: true, attributeFilter: ["data-muted"] });
  resetFile();
  chooseEffect({ target: effect });
  panel.hidden = false;
  return {
    draw,
    sample,
    connect,
    select(visible) {
      if (active === visible) return;
      active = visible;
      if (!visible) {
        clearTimeout(timer);
        clearTimeout(warning);
        swipe = null;
        sample(-1);
        solo = -1;
        resetFile();
      } else {
        update();
        draw(0, true);
      }
    },
    fallback(paint = () => {}) {
      renderBoard = paint;
      preview();
    },
    restore() {
      renderBoard = null;
      clearTimeout(timer);
    },
  };
}
