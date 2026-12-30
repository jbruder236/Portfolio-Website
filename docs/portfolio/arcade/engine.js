// Procedural motor and road effects only. No soundtrack, external samples or
// network access. Start the audio graph from an explicit user action.
export function engine() {
  let ctx, out, exhaust, drive, tyres, tone, buzz, filter;
  let sound = true,
    impact = 0,
    standby;
  function volume(value) {
    if (out) out.gain.setTargetAtTime(sound ? value : 0, ctx.currentTime, 0.028);
  }
  function quiet() {
    volume(0);
    clearTimeout(standby);
    if (ctx) standby = setTimeout(() => ctx.suspend().catch(() => {}), 155);
  }
  function enable() {
    clearTimeout(standby);
    if (!sound) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        const gain = (value, node) => {
          const g = ctx.createGain();
          g.gain.value = value;
          g.connect(node);
          return g;
        };
        const oscillator = (type, node) => {
          const o = ctx.createOscillator();
          o.type = type;
          o.frequency.value = 36;
          o.connect(node);
          o.start();
          return o;
        };
        const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const floor = ctx.createBufferSource();
        floor.buffer = noise;
        floor.loop = true;
        const compressor = ctx.createDynamicsCompressor();
        compressor.connect(ctx.destination);
        out = gain(0, compressor);
        filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.Q.value = 1.13;
        filter.connect(out);
        drive = gain(0.16, filter);
        tone = oscillator("sawtooth", drive);
        buzz = oscillator("triangle", gain(0.17, filter));
        exhaust = gain(0, filter);
        floor.connect(exhaust);
        tyres = gain(0, out);
        const band = ctx.createBiquadFilter();
        band.type = "bandpass";
        band.frequency.value = 1360;
        band.Q.value = 0.84;
        band.connect(tyres);
        floor.connect(band);
        floor.start();
      }
      ctx.resume().catch(() => {});
      volume(0.34);
    } catch {
      sound = false;
    }
  }
  function click(frequency = 756, duration = 0.12) {
    if (!ctx || !sound) return;
    const t = ctx.currentTime,
      pip = ctx.createOscillator(),
      v = ctx.createGain();
    pip.frequency.value = frequency;
    v.gain.value = 0.196;
    v.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    pip.connect(v);
    v.connect(out);
    pip.start(t);
    pip.stop(t + duration);
  }
  return {
    enable,
    click,
    quiet,
    toggle(playing) {
      sound = !sound;
      if (playing && sound) enable();
      else quiet();
    },
    get on() {
      return sound;
    },
    update(p) {
      if (!sound || !ctx) return;
      const now = ctx.currentTime;
      const freq = 18 + p.revs * (p.bike ? 179 : 96) * p.spec.voice;
      const open = p.gas && !p.brake && p.shiftTime === 0;
      const set = (v, x, t = 0.044) => v.setTargetAtTime(x, now, t);
      set(tone.frequency, freq);
      set(buzz.frequency, freq * 0.502);
      set(drive.gain, open ? 0.24 : 0.088, 0.021);
      set(exhaust.gain, open ? 0.18 : 0.093);
      set(filter.frequency, 115 + freq * (open ? 3.8 : 1.91));
      const road = Math.min(1, Math.abs(p.speed) / 24);
      set(
        tyres.gain,
        road * (0.021 + p.slip * 0.11 + (p.gravel ? 0.149 : p.curb ? 0.09 : 0.0)) + 0.34 * p.impact,
      );
      if (p.impact > 0.65 && impact < 0.15) click(75, 0.25);
      impact = p.impact;
    },
  };
}
