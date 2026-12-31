import { raceGap } from "./circuit.js";

// A continuous oscillator sets the exact firing rhythm. Layered engine
// textures follow the crank, while shifts, gravel and scrub use trackside.mp3.
const voices = {
  // Idle rpm, redline, exhaust colour, firing phases in two revolutions.
  z31: [805, 6500, 411, [0, 120, 240, 360, 480, 600]],
  240: [760, 5920, 327, [0, 180, 360, 540]],
  ranger: [690, 5260, 275, [0, 120, 240, 360, 480, 600]],
  st4: [1180, 9700, 497, [0, 270]],
  gs: [1010, 10200, 604, [0, 180, 360, 540]],
  ktm: [1740, 11300, 650, [0]],
  klr: [1240, 7660, 348, [0]],
};
const bound = (x) => Math.max(0, Math.min(1, x));

// Sum slightly unequal cylinder pulses in the frequency domain. The
// rotating phase is never restarted by a throttle or gear change.
function firingWave(context, phases) {
  const real = new Float32Array(96),
    imag = new Float32Array(96);
  for (let n = 1; n < real.length; n++) {
    for (let i = 0; i < phases.length; i++) {
      const phase = n * ((phases[i] * Math.PI) / 360 + 0.004 * Math.sin(i * 4));
      const order = n / phases.length;
      const energy = (1 + 0.12 * Math.cos(i * 3.06)) / (1 + order ** 1.29);
      real[n] += energy * Math.cos(phase);
      imag[n] += energy * Math.sin(phase);
    }
  }
  return context.createPeriodicWave(real, imag);
}

// A throttle blip in neutral never advances a live session or changes a
// record. The lighter motorcycle engines spin up more quickly.
export function freeRev(p, throttle, elapsed) {
  const [idle, limit] = voices[p.spec.id];
  const inertia = p.bike ? 0.31 : p.spec.kind === "pickup" ? 0.69 : 0.54;
  const step = Math.min(0.12, Math.max(0, elapsed));
  const before = bound((p.revs - 0.135) / 0.865);
  // Let the engine fall off the limiter and catch again. On release
  // the rpm drops quickly at first, then settles gently back to idle.
  let level = before;
  let cut = p.limiter && throttle;
  for (let left = step; left > 0; left -= 1 / 240) {
    const dt = Math.min(1 / 240, left);
    if (!throttle) level *= Math.exp((-dt * (1.49 + 0.75 * level)) / inertia);
    else if (cut) {
      level -= dt * 0.61;
      if (level < 0.948) cut = false;
    } else {
      level = Math.min(1, level + (dt * (1.36 - 0.91 * level)) / inertia);
      if (level >= 1) cut = true;
    }
  }
  p.gas = !!throttle;
  p.limiter = !!cut;
  p.revs = 0.135 + 0.865 * level;
  return Math.round(idle + (limit - idle) * level);
}

export function engine() {
  let ctx, out, filter, exhaust, motor, inlet, rush, noise, rumble, curb, distant, other, pan;
  let crank, induction, vibration, takes, character, perspective, vehiclePan, shoulder, patches;
  let sound = true,
    standby,
    profile,
    roadPack,
    grit,
    rubber,
    lastDriver;
  let rivalVoice,
    impact = 0,
    gear = 1;
  const waves = new Map();

  function volume(value) {
    if (out) out.gain.setTargetAtTime(sound ? value : 0, ctx.currentTime, 0.025);
  }
  function quiet() {
    volume(0);
    clearTimeout(standby);
    if (ctx) standby = setTimeout(() => ctx.suspend().catch(() => {}), 160);
  }
  function gain(value, node) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(node);
    return g;
  }
  function oscillator(type, node) {
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.value = 23;
    source.connect(node);
    source.start();
    return source;
  }
  function eq(type, frequency, q, node) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(node);
    return f;
  }
  function loop(start, end, buffer = roadPack, target = out) {
    const volume = gain(0, target);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = start;
    src.loopEnd = end;
    src.connect(volume);
    src.start(0, start);
    return { level: volume.gain, speed: src.playbackRate };
  }
  function play(start, length, level, pitch = 1) {
    if (!roadPack) return;
    const src = ctx.createBufferSource(),
      g = gain(level, perspective);
    src.buffer = roadPack;
    src.playbackRate.value = pitch;
    src.connect(g);
    src.onended = () => g.disconnect();
    src.start(ctx.currentTime, start, length);
  }
  async function loadEngines() {
    try {
      const response = await fetch(new URL("./combustion.mp3", import.meta.url));
      if (!response.ok) return;
      const pack = await ctx.decodeAudioData(await response.arrayBuffer());
      // The first zone reuses the Volvo from the driveway. The remaining
      // three are new Sound effects cut at matching combustion cycles.
      // Each cut extends into the next wrap to tolerate decoder padding.
      if (pack.duration < 7.8) return;
      takes = [
        [0.168, 2.088],
        [2.424, 4.344],
        [4.68, 6.6],
        [6.936, 7.656],
      ].map(([a, b]) => loop(a, b, pack, character));
    } catch {
      // Synthesis remains fully playable without the optional texture layer.
    }
  }
  async function loadRoad() {
    try {
      const response = await fetch(new URL("./trackside.mp3", import.meta.url));
      if (!response.ok) return;
      roadPack = await ctx.decodeAudioData(await response.arrayBuffer());
      grit = loop(2.1, 4.1, roadPack, shoulder || perspective);
      rubber = loop(4.2, 5.35, roadPack, perspective);
    } catch {
      // Keep the motor and road noise available on a failed media fetch.
    }
  }
  function build() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioEngine();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -13;
    compressor.ratio.value = 5;
    compressor.knee.value = 9;
    compressor.connect(ctx.destination);
    out = gain(0, compressor);
    // The player's whole sound, including the tyre scrub and gear
    // linkage, moves past the trackside listener as one source.
    vehiclePan = ctx.createStereoPanner?.();
    if (vehiclePan) vehiclePan.connect(out);
    perspective = gain(1, vehiclePan || out);
    shoulder = ctx.createStereoPanner?.();
    shoulder?.connect(perspective);
    patches = ctx.createStereoPanner?.();
    patches?.connect(perspective);
    const block = eq("highpass", 37, -1, perspective);
    filter = eq("lowpass", 600, 0.6, block);
    exhaust = gain(0, filter);
    motor = oscillator("sine", exhaust);
    inlet = gain(0, eq("bandpass", 560, 0.72, block));
    // Crank and intake run at shaft speed, below the six-cylinder
    // firing frequency. Intake noise is modulated by each exhaust pulse.
    induction = gain(0.11, eq("lowpass", 370, -1, block));
    crank = oscillator("triangle", induction);
    const breathe = gain(0.26, inlet.gain);
    motor.connect(breathe);
    const air = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = air.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const floor = ctx.createBufferSource();
    floor.buffer = air;
    floor.loop = true;
    rush = gain(0, eq("bandpass", 760, 0.48, perspective));
    noise = gain(0, eq("lowpass", 275, -2, block));
    vibration = gain(0, motor.detune);
    const scatter = eq("lowpass", 58, -2, vibration);
    floor.connect(scatter);
    floor.connect(rush);
    floor.connect(noise);
    floor.connect(inlet);
    floor.start();
    // A low road resonance, roughened at kerb joints.
    curb = gain(0, eq("lowpass", 210, 0.7, patches || block));
    rumble = oscillator("triangle", curb);
    pan = ctx.createStereoPanner?.();
    if (pan) pan.connect(out);
    distant = gain(0, eq("lowpass", 710, -2, pan || out));
    other = oscillator("sawtooth", distant);
    character = eq("lowpass", 3700, -1, block);
    loadEngines();
    loadRoad();
  }
  function enable() {
    clearTimeout(standby);
    if (!sound) return;
    try {
      if (!ctx) build();
      ctx.resume().catch(() => {});
      volume(0.62);
    } catch {
      sound = false;
    }
  }
  function click(frequency = 756, duration = 0.12) {
    if (!ctx || !sound) return;
    const t = ctx.currentTime,
      pip = ctx.createOscillator(),
      v = gain(0.12, out);
    pip.frequency.value = frequency;
    v.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    pip.connect(v);
    pip.start(t);
    pip.stop(t + duration);
    pip.onended = () => v.disconnect();
  }
  function update(p, rivals = [], nose = false, lapLength, listener = null) {
    if (!sound || !ctx) return;
    const now = ctx.currentTime;
    const set = (param, value, smooth = 0.04) => param.setTargetAtTime(value, now, smooth);
    const [idle, redline, voice, phases] = voices[p.spec.id];
    if (profile !== p.spec) {
      profile = p.spec;
      if (!waves.has(profile)) waves.set(profile, firingWave(ctx, phases));
      motor.setPeriodicWave(waves.get(profile));
    }
    if (p !== lastDriver) {
      gear = p.gear;
      impact = 0;
      lastDriver = p;
    }
    const revs = bound((p.revs - 0.135) / 0.865);
    const jitter = (1 - revs) * (12 * Math.sin(now * 12.8) + 7 * Math.cos(now * 17.2));
    const track = listener?.(p);
    const rpm = (idle + (redline - idle) * revs + jitter) * (track?.ratio ?? 1);
    const presence = track ? Math.min(1, 14 / (track.range + 5)) : 1;
    set(perspective.gain, presence, 0.061);
    if (vehiclePan) set(vehiclePan.pan, track?.pan ?? 0, 0.064);
    if (shoulder) set(shoulder.pan, track ? 0 : p.gritPan * 0.83, 0.045);
    if (patches) set(patches.pan, track ? 0 : p.kerbPan * 0.8, 0.03);
    const cut = p.limiter && Math.sin(now * 65) < 0;
    const load = p.brake || p.shiftTime || cut ? 0 : p.gas;
    const body = nose && !p.bike;
    const speed = Math.abs(p.speed);
    const rolling = bound(speed / 29);
    const slip = bound(speed / 19) * p.slip;
    const gravel = Math.sqrt(p.dirtLoad) * rolling;
    const ridge = Math.sqrt(p.kerbLoad) * rolling;
    if (takes) {
      const thumper = phases.length === 1;
      const twin = p.spec.id === "st4";
      const useSingle = thumper || twin;
      const idleRef = useSingle ? 1562 : 944;
      const runRef = useSingle ? 4637 : phases.length >= 6 ? 2540 : 3575;
      // Blend by shaft speed. Both loops remain running through lift-off
      // and gear changes so short pedal movements never retrigger the tail.
      const fade = bound((rpm / idleRef - 1.19) * 0.725);
      const blend = fade * fade * (3 - 2 * fade);
      const outside = body ? 0.721 : 1;
      const tone = (thumper ? 0.484 : twin ? 0.294 : p.bike ? 0.188 : 0.296 - 0.079 * revs) * outside;
      const response = p.shiftTime || cut ? 0.174 : 0.51 + 0.611 * load;
      for (let i = 0; i < 4; i++) {
        const layer = takes[i],
          low = i % 2 === 0;
        const amount = low ? (1 - blend) * (0.492 + 0.333 * load) : blend * response;
        const selected = i >= 2 === useSingle;
        set(layer.level, selected ? amount * tone : 0, 0.034);
        if (selected)
          set(layer.speed, Math.max(0.433, Math.min(2.932, rpm / (low ? idleRef : runRef))), 0.033);
      }
      set(character.frequency, (1380 + 1870 * revs + 1310 * load) * (body ? 0.49 : 1), 0.042);
    }
    set(motor.frequency, rpm / 120, 0.024);
    set(crank.frequency, rpm / 60, 0.025);
    set(induction.gain, (phases.length > 2 ? 0.11 : 0.07) * (0.33 + load * 0.82 + revs * 0.25));
    set(vibration.gain, 265 + 130 * load + 430 * (1 - revs));
    set(
      exhaust.gain,
      (takes ? (p.bike ? 0.754 : 0.72) : p.bike ? 1.17 : 1) * (0.15 + 0.18 * load + 0.025 * revs),
      0.022,
    );
    set(
      filter.frequency,
      (voice * (0.92 + revs * 1.62 + load * 1.5) + 410 * load * revs) * (body ? 0.61 : 1),
    );
    set(inlet.gain, (0.055 + revs * 0.116) * load, 0.023);
    set(rush.gain, (track ? 0.042 : body ? 0.135 : 0.255) * (speed / 62) ** 1.8);
    set(noise.gain, 0.077 + rolling * 0.217 + 0.52 * ridge + 0.22 * gravel + 0.63 * p.impact);
    set(curb.gain, 0.132 * ridge + 0.18 * p.impact, 0.014);
    set(rumble.frequency, Math.max(37, speed * 3.4));
    if (grit) {
      set(grit.speed, (0.5 + 0.65 * rolling) * (track?.ratio ?? 1));
      set(grit.level, 0.79 * gravel, 0.071);
      set(rubber.speed, (0.53 + slip * 0.37 + 0.045 * Math.sin(now * 14)) * (track?.ratio ?? 1));
      set(rubber.level, 0.32 * slip ** 1.35, 0.072);
    }
    if (p.impact > 0.33 && impact < 0.12) play(0.8, 1.2, 0.84 * p.impact, 0.84 + Math.random() * 0.17);
    impact = p.impact;
    if (gear !== p.gear) {
      play(gear < p.gear ? 0 : 0.4, 0.394, 0.35, p.bike ? 1.26 : 0.94);
      gear = p.gear;
    }
    let nearest = null,
      ahead = 0,
      distance = 50;
    for (const r of rivals) {
      if (r.retired) continue;
      const gap = raceGap(r.s, p.s, lapLength);
      const d = listener ? listener(r).range : Math.hypot(gap, r.offset - p.offset);
      if (d < distance) {
        nearest = r;
        ahead = gap;
        distance = d;
      }
    }
    if (nearest) {
      const r = nearest;
      const side = r.offset - p.offset;
      const [base, top, , firing] = voices[r.spec.id];
      if (rivalVoice !== r.spec) {
        rivalVoice = r.spec;
        if (!waves.has(r.spec)) waves.set(r.spec, firingWave(ctx, firing));
        other.setPeriodicWave(waves.get(r.spec));
      }
      const cycle = base + (top - base) * bound((r.revs - 0.135) / 0.865);
      const along = p.speed * Math.cos(p.heading) - p.lateral * Math.sin(p.heading);
      const closing = ((along - r.speed) * ahead + p.across * side) / Math.max(distance, 1);
      const heard = listener?.(r);
      set(other.frequency, (cycle / 120) * (heard?.ratio ?? 1 + closing / 345), 0.059);
      if (pan)
        set(
          pan.pan,
          heard?.pan ?? (side * Math.cos(p.heading) - ahead * Math.sin(p.heading)) / Math.max(distance, 1),
          0.047,
        );
    }
    set(distant.gain, bound(1 - distance / 50) ** 2 * (body ? 0.073 : 0.105), 0.063);
  }
  return {
    enable,
    click,
    quiet,
    update,
    toggle(playing) {
      sound = !sound;
      if (playing && sound) enable();
      else quiet();
    },
    get on() {
      return sound;
    },
  };
}
