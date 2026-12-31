import { bandInk, bandNames, edges, flow } from "./examples.js";

const $ = (selector) => document.querySelector(selector);
const range = (i) => {
  const unit = edges[i + 1] > 1000 ? 1000 : 1;
  return `${edges[i] / unit}–${edges[i + 1] / unit} ${unit === 1 ? "Hz" : "kHz"}`;
};

export function createMixer(sound, invalidate) {
  const drawFlow = flow();
  const panel = $("#console"),
    note = $("#mix-note"),
    led = $("#leds").getContext("2d");
  const dimmer = $("#brightness"),
    open = $("#open-track"),
    eject = $("#eject-track"),
    file = $("#audio-file");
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
    boardOnly = false,
    timer,
    warning,
    active = false;
  const meters = bandNames.map((name, i) => {
    const button = document.createElement("button");
    button.innerHTML = `<i><b></b></i><span>${name}</span>`;
    button.title = `${name} · ${range(i)}`;
    button.setAttribute("aria-label", "Solo " + button.title);
    button.setAttribute("aria-pressed", "false");
    button.onclick = () => {
      solo = i === solo ? -1 : i;
      sound.solo(solo);
      update();
    };
    $("#meters").appendChild(button);
    return { button, level: button.querySelector("b") };
  });
  function message(text) {
    if (note.textContent !== text) note.textContent = text;
  }
  function update() {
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
    if (boardOnly) preview();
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
  function resetFile() {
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
        message("Can’t play this file");
        warning = setTimeout(() => {
          warning = null;
          update();
        }, 3000);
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
    if (playback && !held && bands) snapshot = { seconds, bands, power, columns: sound.spectrum };
    if (held && snapshot && !still) ({ seconds, bands, power } = snapshot);
    const frame = drawFlow(seconds, palette, bands, power, solo, Number(dimmer.value) / 100);
    if (!warning) {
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
    meters.forEach(({ level }, i) => {
      level.style.transform = "scaleY(" + Math.sqrt(frame.levels[i]).toFixed(3) + ")";
    });
    if (led) {
      led.clearRect(0, 0, 500, 10);
      frame.colors.forEach((color, i) => {
        led.fillStyle = color;
        led.fillRect(5 * i, 0, 4, 10);
      });
    }
    return {
      ...frame,
      ink,
      solo,
      columns: detail && bands ? (held ? snapshot?.columns : sound.spectrum) : null,
    };
  }
  // Use the very same panel and data with or without a WebGL context.
  function preview() {
    clearTimeout(timer);
    if (!boardOnly || !active || document.hidden) return;
    draw(performance.now() / 1000, reduce.matches);
    if (!reduce.matches) timer = setTimeout(preview, 60);
  }
  document.addEventListener("visibilitychange", preview);
  reduce.addEventListener("change", preview);
  new MutationObserver(() => {
    if (active) update();
  }).observe($("#sound"), { attributes: true, attributeFilter: ["data-muted"] });
  resetFile();
  panel.hidden = false;
  return {
    draw,
    select(visible) {
      if (active === visible) return;
      active = visible;
      if (!visible) {
        clearTimeout(timer);
        clearTimeout(warning);
        solo = -1;
        resetFile();
      } else {
        update();
        draw(0, true);
      }
    },
    fallback() {
      boardOnly = true;
      preview();
    },
  };
}
