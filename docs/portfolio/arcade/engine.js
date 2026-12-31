// The motor runs continuously. Only the mechanical transients, loose
// stones and rubber scrub in trackside.mp3 are sampled.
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

export function engine() {
  let ctx, out, filter, exhaust, motor, inlet, rush, noise, rumble, curb, distant, other, pan;
  let crank, induction, vibration;
  let sound = true,
    standby,
    profile,
    roadPack,
    grit,
    rubber,
    lastDriver;
  let impact = 0,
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
  function loop(start, end) {
    const volume = gain(0, out);
    const src = ctx.createBufferSource();
    src.buffer = roadPack;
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
      g = gain(level, out);
    src.buffer = roadPack;
    src.playbackRate.value = pitch;
    src.connect(g);
    src.onended = () => g.disconnect();
    src.start(ctx.currentTime, start, length);
  }
  async function loadRoad() {
    try {
      const response = await fetch(new URL("./trackside.mp3", import.meta.url));
      if (!response.ok) return;
      roadPack = await ctx.decodeAudioData(await response.arrayBuffer());
      grit = loop(2.1, 4.1);
      rubber = loop(4.2, 5.35);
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
    const block = eq("highpass", 37, -1, out);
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
    rush = gain(0, eq("bandpass", 760, 0.48, out));
    noise = gain(0, eq("lowpass", 275, -2, block));
    vibration = gain(0, motor.detune);
    const scatter = eq("lowpass", 58, -2, vibration);
    floor.connect(scatter);
    floor.connect(rush);
    floor.connect(noise);
    floor.connect(inlet);
    floor.start();
    // A low road resonance, roughened at kerb joints.
    curb = gain(0, eq("lowpass", 210, 0.7, block));
    rumble = oscillator("triangle", curb);
    pan = ctx.createStereoPanner?.();
    if (pan) pan.connect(out);
    distant = gain(0, eq("lowpass", 710, -2, pan || out));
    other = oscillator("sawtooth", distant);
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
  function update(p, rivals = [], nose = false) {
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
    const rpm = idle + (redline - idle) * revs + jitter;
    const cut = p.limiter && Math.sin(now * 65) < 0;
    const load = p.brake || p.shiftTime || cut ? 0 : p.gas;
    const body = nose && !p.bike;
    const speed = Math.abs(p.speed);
    const rolling = bound(speed / 29);
    const slip = rolling * (p.gravel ? 0 : p.slip);
    const gravel = p.gravel ? rolling : 0;
    set(motor.frequency, rpm / 120, 0.024);
    set(crank.frequency, rpm / 60, 0.025);
    set(induction.gain, (phases.length > 2 ? 0.11 : 0.07) * (0.33 + load * 0.82 + revs * 0.25));
    set(vibration.gain, 265 + 130 * load + 430 * (1 - revs));
    set(exhaust.gain, (p.bike ? 1.17 : 1) * (0.15 + 0.18 * load + 0.025 * revs), 0.022);
    set(
      filter.frequency,
      (voice * (0.92 + revs * 1.62 + load * 1.5) + 410 * load * revs) * (body ? 0.61 : 1),
    );
    set(inlet.gain, (0.052 + revs * 0.096) * load, 0.023);
    set(rush.gain, (body ? 0.135 : 0.255) * (speed / 62) ** 1.8);
    set(
      noise.gain,
      0.077 + rolling * 0.217 + (p.curb ? 0.52 * rolling : 0) + 0.22 * gravel + 0.63 * p.impact,
    );
    set(curb.gain, rolling * (p.curb ? 0.126 : 0) + 0.18 * p.impact, 0.014);
    set(rumble.frequency, Math.max(37, speed * 3.4));
    if (grit) {
      set(grit.speed, 0.5 + 0.65 * rolling);
      set(grit.level, 0.79 * gravel, 0.071);
      set(rubber.speed, 0.53 + slip * 0.37 + 0.045 * Math.sin(now * 14));
      set(rubber.level, 0.32 * slip ** 1.35, 0.072);
    }
    if (p.impact > 0.33 && impact < 0.12) play(0.8, 1.2, 0.84 * p.impact, 0.84 + Math.random() * 0.17);
    impact = p.impact;
    if (gear !== p.gear) {
      play(gear < p.gear ? 0 : 0.4, 0.394, 0.35, p.bike ? 1.26 : 0.94);
      gear = p.gear;
    }
    let nearest = null,
      distance = 50;
    for (const r of rivals) {
      const d = Math.hypot(r.s - p.s, r.offset - p.offset);
      if (d < distance) {
        nearest = r;
        distance = d;
      }
    }
    if (nearest) {
      const r = nearest;
      const closing = (p.speed - r.speed) * Math.sign(r.s - p.s);
      const freq = (42 + ((r.speed * 4.9) % 161)) * (1 + closing / 345);
      set(other.frequency, freq, 0.115);
      if (pan) set(pan.pan, (r.offset - p.offset) / Math.max(distance, 1), 0.08);
    }
    set(distant.gain, bound(1 - distance / 50) ** 2 * 0.075, 0.083);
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
