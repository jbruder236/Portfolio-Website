// The tape follows the music in the room, never the ear's distance from
// the speaker. Effects and the outside ambience stay out of its analyser.
import { edges } from "./examples.js";
const preference = "workbench.muted";
export function setupSound(button) {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  let ambience;
  let muted = false,
    paused = false,
    context,
    master,
    filters,
    dry,
    soloChannels,
    track,
    analyser,
    bins,
    samples,
    limits;
  let room = "home",
    bearing = 1,
    sleeping,
    clips,
    requested,
    pending = 0;
  const music = {},
    air = {},
    ridge = {},
    falls = {};
  try {
    muted = localStorage.getItem(preference) === "yes";
  } catch {}
  const active = () => !muted && !paused && !document.hidden;
  const running = () => context?.state === "running" || !!(ambience && !ambience.paused);
  function label() {
    const on = active() && running();
    button.setAttribute("aria-pressed", String(!!on));
    button.toggleAttribute("data-muted", muted);
    button.title = on ? "Mute sound" : "Enable sound";
    button.setAttribute("aria-label", button.title);
  }
  label();
  function automate(parameter, value, delay = 0.17) {
    if (parameter && Math.abs(parameter.value - value) > 0.0001)
      parameter.setTargetAtTime(value, context.currentTime, delay);
  }
  const traveling = () => room === "pass" || room === "rock" || room === "pines";
  // A link straight to the mountains needs no garage soundtrack. The other
  // loops keep their place at zero gain if we come back through the prints.
  function layers() {
    if (!context || !active()) return;
    if (traveling()) {
      loop(ridge, "./road/ridge.mp3", ridge.gain);
      if (room === "pines") loop(falls, "./road/falls.mp3", falls.gain);
    } else {
      loop(air, "./evening.mp3", air.gain);
      loop(music, "./workbench.mp3", music.feed);
    }
  }
  function orient(page, angle) {
    const changed = room !== page;
    room = page;
    bearing = angle;
    if (!context) {
      if (changed && ambience && active()) sync();
      return;
    }
    if (changed) layers();
    const forest = page === "pines";
    const road = traveling();
    automate(ridge.gain.gain, forest ? 0.085 : road ? 0.199 : 0, 0.361);
    automate(falls.gain.gain, forest ? 0.198 + 0.063 * Math.cos(angle) : 0, 0.298);
    automate(falls.pan?.pan, forest ? -0.59 * Math.sin(angle) : 0);
    if (road) {
      automate(music.gain.gain, 0, 0.23);
      automate(air.gain.gain, 0, 0.28);
      return;
    }
    const outside = page === "driveway",
      inCabin = page === "cabin";
    const close = page === "lights",
      garage = page === "home";
    const facing = Math.cos(angle - 1.02);
    automate(music.pan?.pan, garage ? 0.58 * Math.sin(1.02 - angle) : outside ? -0.41 * Math.sin(angle) : 0);
    automate(air.pan?.pan, garage ? -0.42 * Math.sin(angle) : 0);
    automate(
      air.gain.gain,
      outside ? 0.85 : inCabin ? 0.23 : close ? 0.13 : garage ? 0.45 + 0.236 * Math.cos(angle) : 0.28,
    );
    automate(
      music.gain.gain,
      outside
        ? 0.034 - 0.018 * Math.cos(angle)
        : inCabin
          ? 0.009
          : close
            ? 0.5
            : garage
              ? 0.107 + 0.071 * facing
              : page === "arcade"
                ? 0.077
                : 0.036,
    );
    automate(
      filters.frequency,
      outside
        ? 650 - 150 * Math.cos(angle)
        : inCabin
          ? 290
          : close
            ? 16500
            : garage
              ? 2600 + 1750 * facing
              : 1050,
    );
  }
  async function buffer(file) {
    const response = await fetch(new URL(file, import.meta.url));
    if (!response.ok) throw new Error(`${file} is unavailable`);
    return context.decodeAudioData(await response.arrayBuffer());
  }
  function source(data, output) {
    const node = context.createBufferSource();
    node.buffer = data;
    node.connect(output);
    return node;
  }
  function channel(bus) {
    bus.gain = context.createGain();
    bus.gain.gain.value = 0;
    bus.pan = context.createStereoPanner?.();
    if (bus.pan) bus.gain.connect(bus.pan).connect(master);
    else bus.gain.connect(master);
  }
  async function loop(bus, file, target) {
    if (bus.started) return;
    bus.started = true;
    try {
      const node = source(await buffer(file), target);
      node.loop = true;
      node.start();
      bus.playing = true;
    } catch {
      bus.started = false;
    }
  }
  // One small on-demand sound sheet. Stop any previous movement when
  // someone skips directly through the build or navigates back quickly.
  let movement,
    movementSource,
    stop,
    sequence = 0;
  const actions = {
    steps: [0, 1.5, 0.27, 1.04],
    hood: [1.5, 1, 0.31, 0.92],
    hinge: [2.5, 3.4, 0.145, 1.28],
    coin: [5.9, 0.82, 0.31, 1],
    push: [6.72, 0.72, 0.2, 1.04],
  };
  function endMovement() {
    sequence++;
    if (movementSource) {
      movementSource.gain.gain.setTargetAtTime(0, context.currentTime, 0.022);
      movementSource.node.stop(context.currentTime + 0.13);
      movementSource = null;
    }
  }
  async function action(key) {
    if (!context || !active()) return;
    endMovement();
    const id = sequence;
    try {
      movement ??= buffer("./movement.mp3");
      const data = await movement;
      if (id !== sequence || !active()) return;
      const [start, length, level, rate] = actions[key];
      const gain = context.createGain();
      gain.gain.value = level;
      gain.connect(master);
      const node = source(data, gain);
      node.playbackRate.value = rate;
      node.onended = () => {
        gain.disconnect();
        if (movementSource?.node === node) movementSource = null;
      };
      movementSource = { node, gain };
      node.start(0, start, length);
    } catch {
      movement = null;
    }
  }
  function visit(next) {
    const prior = stop;
    if (prior === "lights" && next !== "lights") {
      discardTrack();
      solo(-1);
    }
    stop = next;
    if (!prior || prior === next || !context || !active()) return;
    endMovement();
    if (next === "volvo" && !["spark", "intake", "cooling"].includes(prior)) action("hood");
    else if (next === "house" && !["aisle", "galley"].includes(prior)) action("hinge");
    else if (next === "arcade") action("coin");
    else if ((next === "driveway" && prior === "home") || (prior === "driveway" && next === "home"))
      action("steps");
  }
  function click(index = 1) {
    if (!active() || !context) return;
    if (!clips) {
      pending = index;
      return;
    }
    const tap = context.createGain();
    tap.gain.value = index === 0 ? 0.25 : 0.18;
    tap.connect(master);
    const node = source(clips, tap);
    node.onended = () => tap.disconnect();
    node.start(0, index * 0.64, 0.64);
  }
  // One continuous recording runs from the starter into the idle. Killing
  // the ignition also cancels a pending decode if the visitor leaves early.
  let idleBuffer,
    engineOn = false,
    idleSource,
    ignition = 0;
  async function engine(on) {
    engineOn = on;
    const ticket = ++ignition;
    if (idleSource) {
      idleSource.gain.gain.setTargetAtTime(0, context.currentTime, 0.052);
      idleSource.clip.stop(context.currentTime + 0.36);
      idleSource = null;
    }
    if (!on || !active() || !context) return;
    try {
      idleBuffer ??= buffer("./outside/idle.mp3");
      const data = await idleBuffer;
      if (ticket !== ignition) return;
      const gain = context.createGain();
      gain.gain.value = 0.29;
      gain.connect(master);
      const clip = source(data, gain);
      clip.loop = true;
      clip.loopStart = 4.9;
      clip.loopEnd = Math.min(data.duration, 11.1);
      clip.onended = () => gain.disconnect();
      idleSource = { clip, gain };
      clip.start();
    } catch {
      idleBuffer = null;
    }
  }
  // Side-by-side listening paths keep the analyser ahead of both filters
  // and the volume control. Changing bands crossfades instead of retuning a
  // filter while it is audible. The room and switches remain on their own bus.
  let chosen = -1;
  function solo(index) {
    chosen = index;
    if (!dry) return;
    automate(dry.gain, index < 0 ? 1 : 0, 0.014);
    soloChannels.forEach((bus, i) => automate(bus.gain, index === i ? (i > 2 ? 1.6 : 1) : 0, 0.014));
  }
  function listeningPaths() {
    music.feed = context.createGain();
    music.feed.connect(analyser);
    dry = context.createGain();
    analyser.connect(dry).connect(filters);
    filters.connect(music.gain);
    soloChannels = edges.slice(0, -1).map((lower, index) => {
      const high = context.createBiquadFilter(),
        low = context.createBiquadFilter();
      high.type = "highpass";
      low.type = "lowpass";
      high.frequency.value = lower;
      low.frequency.value = Math.min(context.sampleRate * 0.49, edges[index + 1]);
      high.Q.value = low.Q.value = -3;
      const gain = context.createGain();
      gain.gain.value = 0;
      analyser.connect(high).connect(low).connect(gain).connect(filters);
      return gain;
    });
    solo(chosen);
  }
  function discardTrack() {
    if (!track) return;
    const { player, source, url } = track;
    track = null;
    player.onerror = null;
    player.pause();
    source.disconnect();
    player.removeAttribute("src");
    player.load();
    URL.revokeObjectURL(url);
    automate(music.feed.gain, 1, 0.032);
  }
  // Stream directly from the visitor's device. No upload, persisted path or
  // whole-file decode. A navigation away from this exhibit releases the file.
  function useTrack(file, fail) {
    discardTrack();
    if (!file) return;
    if (!context && active()) sync();
    if (!context || !active()) return fail();
    const player = new Audio();
    player.loop = true;
    let node;
    try {
      node = context.createMediaElementSource(player);
      node.connect(analyser);
    } catch {
      return fail();
    }
    const entry = { player, source: node, url: URL.createObjectURL(file) };
    track = entry;
    function failed() {
      if (entry !== track) return;
      discardTrack();
      fail();
    }
    player.onerror = failed;
    player.src = entry.url;
    player
      .play()
      .then(() => {
        if (entry === track) automate(music.feed.gain, 0, 0.018);
      })
      .catch(() => {
        if (active()) failed();
      });
  }
  function prepare() {
    context = new AudioEngine();
    context.onstatechange = label;
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    channel(ridge);
    channel(falls);
    channel(air);
    channel(music);
    filters = context.createBiquadFilter();
    filters.type = "lowpass";
    filters.Q.value = -1;
    analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.48;
    bins = new Float32Array(analyser.frequencyBinCount);
    samples = new Float32Array(analyser.fftSize);
    limits = edges.map((hz) =>
      Math.min(bins.length, Math.ceil((hz * analyser.fftSize) / context.sampleRate)),
    );
    listeningPaths();
    orient(room, bearing);
  }
  function sync() {
    clearTimeout(sleeping);
    // Some embedded browsers have a media player but no Web Audio API.
    if (!AudioEngine) {
      if (!ambience) {
        ambience = new Audio();
        ambience.loop = true;
        ambience.addEventListener("playing", label);
        ambience.addEventListener("error", () => {
          button.hidden = true;
        });
      }
      if (active()) {
        const file =
          room === "pines"
            ? "./road/falls.mp3"
            : traveling()
              ? "./road/ridge.mp3"
              : room === "lights"
                ? "./workbench.mp3"
                : "./evening.mp3";
        const href = new URL(file, import.meta.url).href;
        if (ambience.src !== href) {
          ambience.volume = traveling() ? 0.217 : 0.42;
          ambience.src = href;
        }
        if (ambience.paused) ambience.play().then(label).catch(label);
      } else ambience.pause();
      label();
      return;
    }
    if (!active()) {
      endMovement();
      track?.player.pause();
      label();
      if (!master) return;
      master.gain.setTargetAtTime(0, context.currentTime, 0.018);
      sleeping = setTimeout(() => {
        if (!active()) context.suspend().catch(() => {});
      }, 140);
      return;
    }
    try {
      if (!context) prepare();
      context.resume().then(label).catch(label);
      if (track?.player.paused) {
        const saved = track;
        saved.player
          .play()
          .then(() => {
            if (track === saved) automate(music.feed.gain, 0, 0.018);
          })
          .catch(() => {
            if (active() && track === saved) saved.player.onerror?.();
          });
      }
      master.gain.setTargetAtTime(1, context.currentTime, 0.04);
      if (!requested) {
        requested = buffer("./switches.mp3")
          .then((data) => {
            clips = data;
            click(pending);
          })
          .catch(() => {
            requested = null;
          });
      }
      layers();
      if (engineOn && !idleSource) engine(true);
    } catch {
      label();
    }
  }
  // Use a real gesture even on desktop. Safari may unlock audio on touchend.
  function unlock(event) {
    if (!event.isTrusted || !active() || button.contains(event.target) || event.key === "Tab") return;
    if (!running()) sync();
  }
  for (const event of ["pointerup", "touchend", "keydown"])
    document.addEventListener(event, unlock, { capture: true, passive: true });
  button.onclick = () => {
    muted = active() && running();
    try {
      localStorage.setItem(preference, muted ? "yes" : "no");
    } catch {}
    sync();
    if (!muted && clips) click(0);
  };
  document.addEventListener("visibilitychange", () => {
    if (context || ambience) sync();
  });
  // Listen after the marker handlers. Touch activates a marker on pointerup,
  // then some browsers send a second, cancelled compatibility click.
  document.addEventListener("click", (e) => {
    if (e.target.closest("#sound,#game")) return;
    const el = e.target.closest("a,button");
    if (!el || (e.defaultPrevented && el.matches(".pin"))) return;
    const hash = el.hash;
    if (el.id === "panel-test" || el.dataset.part) return void action("push");
    if (
      hash === "#arcade" ||
      hash === "#driveway/volvo" ||
      hash === "#driveway/rv/house" ||
      (hash === "#driveway" && stop === "home") ||
      (hash === "#home" && stop === "driveway")
    )
      return;
    click(hash === "#compression" ? 2 : el.id === "play" ? 3 : 1);
  });
  return {
    engine,
    mechanical: () => action("push"),
    visit,
    solo,
    useTrack,
    canListen: !!AudioEngine,
    orient,
    pause(value) {
      paused = value;
      if (context || ambience) sync();
    },
    get muted() {
      return muted;
    },
    power() {
      if (!samples) return 0;
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += sample * sample;
      return Math.sqrt(sum / samples.length);
    },
    bands() {
      if (!active() || (!music.playing && !track) || context?.state !== "running") return null;
      analyser.getFloatFrequencyData(bins);
      return limits.slice(0, -1).map((start, band) => {
        let peak = -Infinity;
        for (let i = start; i < limits[band + 1]; i++) peak = Math.max(peak, bins[i]);
        // Give short high-frequency transients enough room on the display
        // without amplifying them in the output. Silence remains black.
        const floor = -88 - 4 * band;
        const ceiling = -18 - 3 * band;
        return Math.max(0, Math.min(1, (peak - floor) / (ceiling - floor))) ** 2;
      });
    },
  };
}
