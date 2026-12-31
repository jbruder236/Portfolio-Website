// Browser counterparts of the Pi's punch.py, warble.py and sections.py.
// Work in turns, as in colorsys. Every preview uses the same 100 addresses.
import { paths, flow, tint } from "./examples.js";

const N = 100;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const wrap = (h) => h - Math.floor(h);
const delta = (a, b) => wrap(b - a + 0.5) - 0.5;
const blend = (a, b, t) => wrap(a + t * delta(a, b));
const ease = (dt, tau) => -Math.expm1(-dt / tau);
const mix = (a, b, t) => a + (b - a) * t;
const hex = (r, g, b) =>
  "#" + ((Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).padStart(6, "0");

function rgb(h, value = 1) {
  const angle = 6 * wrap(h);
  return [5, 3, 1].map((k) => {
    const t = (angle + k) % 6;
    return value * (1 - clamp(Math.min(t, 4 - t)));
  });
}

function colorMix(weights, colors) {
  let r = 0,
    g = 0,
    b = 0;
  for (let i = 0; i < 6; i++) {
    const k = weights[i],
      c = colors[i];
    r += k * c[0];
    g += k * c[1];
    b += k * c[2];
  }
  const peak = Math.max(r, g, b),
    width = peak - Math.min(r, g, b);
  if (width < 1e-11) return [0, 0];
  const offset = r === peak ? (g - b) / width : g === peak ? 2 + (b - r) / width : 4 + (r - g) / width;
  return [wrap(offset / 6), width / peak];
}

// The 10 Hz history runs even behind the other effects. Selecting Sections
// midway through a song reveals the last ten seconds immediately.
function sections(colors) {
  const history = new Float64Array(N);
  const bases = colors.map((c) => c.map((x) => Math.round(255 * x)));
  let base,
    hue,
    center,
    variance = 0,
    audible = 0,
    head = 0,
    phase = 0;
  function contrast(h, dt) {
    if (center === undefined) {
      center = h;
      return h;
    }
    const alpha = ease(dt, 30),
      d = delta(center, h);
    center = wrap(center + alpha * d);
    variance = (1 - alpha) * (variance + alpha * d * d);
    audible = Math.min(60, audible + dt);
    const strength = clamp(0.06 / Math.sqrt(Math.max(variance, 0.0004)) - 1, 0, 2) * ease(audible, 5);
    const gap = delta(center, h);
    return wrap(h + strength * gap * Math.exp(-0.5 * (gap / 0.08) ** 2));
  }
  return {
    update(dt, bands, playing) {
      const prior = hue;
      if (playing) {
        const [target, sat] = colorMix(
          bands.map((n) => n ** 1.5),
          bases,
        );
        if (sat >= 0.15) {
          const limit = 0.2 * dt;
          base =
            base === undefined
              ? target
              : wrap(base + clamp(delta(base, target) * ease(dt, 0.55), -limit, limit));
          const next = contrast(base, dt);
          hue = hue === undefined ? next : wrap(hue + clamp(delta(hue, next), -limit, limit));
        }
      }
      if (hue === undefined) return;
      if (prior === undefined) history.fill(hue);
      else {
        // Interpolate over skipped sample boundaries at lower frame rates.
        const advance = 10 * dt;
        let total = phase + advance;
        while (total >= 1 - 1e-9) {
          head = (head + N - 1) % N;
          history[head] = blend(prior, hue, clamp(1 - (total - 1) / Math.max(1e-9, advance)));
          total--;
        }
        phase = Math.max(0, total);
      }
    },
    paint() {
      return Array.from({ length: N }, (_, i) => {
        const h = i ? blend(history[(head + i) % N], history[(head + i - 1) % N], phase) : hue;
        return h === undefined ? [0, 0, 0] : rgb(h, 255).map(Math.round);
      });
    },
  };
}

function percussion(colors) {
  const weights = new Float64Array(6);
  let amount = 0.5,
    reference = 0.08,
    level = 0,
    filtered,
    hues;
  let speed = 0.8,
    depth = 0,
    phase = 0;
  return {
    update(dt, bands, rms, playing, style) {
      amount = mix(amount, style === "punch" ? 0.5 : 0.45, ease(dt, 0.12));
      reference = Math.max(0.025, rms, reference * Math.exp(-dt / 6));
      const target = playing ? Math.min(1, rms / reference) : 0;
      level = mix(level, target, ease(dt, target > level ? 0.025 : 0.2 - 0.08 * amount));
      if (playing) {
        const alpha = ease(dt, 0.04 + 0.66 * (1 - amount) ** 4);
        filtered = filtered ? filtered.map((x, i) => mix(x, bands[i], alpha)) : bands.slice();
      }
      const alpha = ease(dt, 0.35);
      let tone = 0,
        total = 0;
      for (let i = 0; i < 6; i++) {
        const v = filtered?.[i] ?? 0;
        total += v;
        tone += i * v;
      }
      speed = mix(speed, 0.65 + (0.65 * tone) / Math.max(1e-9, 5 * total), alpha);
      depth = mix(depth, 0.18 * level, alpha);
      phase = wrap(phase + dt * speed);
    },
    paint(dt, ripple) {
      const bands = filtered?.map((n) => n ** (1 + amount)) ?? [0, 0, 0, 0, 0, 0];
      const wash = 0.25 - 0.1 * amount,
        width = 0.29 - 0.1 * amount;
      const gentle = (1 - amount) ** 2;
      const peak = Math.max(...bands, 1e-9);
      const glow = mix(level ** (1.1 + 0.5 * amount), level ** 0.35, 0.8 * gentle);
      const limit = (0.1 + 3.9 * amount ** 2) * dt;
      const prior = hues;
      hues = new Float64Array(N);
      const pixels = Array.from({ length: N }, (_, i) => {
        const x = i / (N - 1);
        let strength = 0;
        for (let j = 0; j < 6; j++) {
          const t = (x - j / 5) / width;
          weights[j] = bands[j] * mix(wash, 1, Math.exp(-t * t));
          strength = Math.max(strength, weights[j]);
        }
        const [h, sat] = colorMix(weights, colors);
        const goal = wrap(h + 0.08 * amount * (x - 0.5) * level);
        if (!prior) hues[i] = goal;
        else if (sat < 0.12 + 0.18 * (1 - amount)) hues[i] = prior[i];
        else hues[i] = wrap(prior[i] + clamp(delta(prior[i], goal), -limit, limit));
        const power = strength ? mix(strength / peak, 1, 0.35 * gentle) : 0;
        return rgb(hues[i], 255 * (0.025 + 0.975 * glow * power)).map(Math.round);
      });
      if (!ripple) return pixels;
      return pixels.map((_, i) => {
        const radius = Math.abs((2 * i) / (N - 1) - 1),
          wave = Math.sin(2 * Math.PI * (2 * radius - phase));
        const v = clamp(i + (i < N / 2 ? -1 : 1) * wave * depth * 10, 0, N - 1);
        const j = Math.floor(v),
          right = pixels[Math.min(j + 1, N - 1)];
        const gain = 1 - depth * (0.5 + 0.5 * wave);
        return pixels[j].map((a, k) => Math.round(mix(a, right[k], v - j) * gain));
      });
    },
  };
}

// When sound or motion is off, hold one illustrative pattern. The level
// meters use the same fixed rest position as Flow, with no invented beats.
function restFrame(frame, key, style, brightness) {
  if (style === "flow") return frame;
  const stops = paths[key];
  frame.colors = Array.from({ length: N }, (_, i) => {
    const x = i / (N - 1);
    if (style === "sections") {
      const j = Math.min(4, Math.floor(5 * x));
      const amount = clamp((x * 5 - j - 0.76) / 0.24);
      return tint(mix(stops[5 - j], stops[4 - j], amount), brightness);
    }
    const ripple = style === "warble" ? 0.073 * Math.sin(10 * Math.PI * (x - 0.5)) : 0;
    const position = clamp(x + ripple) * 5;
    const j = Math.min(4, Math.floor(position)),
      t = position - j;
    const color = mix(stops[j], stops[j + 1], t * t * (3 - 2 * t));
    return tint(color, brightness * (0.52 + 0.48 * Math.cos(Math.PI * position) ** 2));
  });
  return frame;
}

// One shared input and dimmer. Keep colour smoothing separate from
// the final gain so a blackout is always immediate and truly black.
export function lightPrograms() {
  let last = 0,
    palette,
    style,
    track,
    punch,
    contour,
    prior,
    fade,
    source,
    output;
  let selfFlow = flow(),
    quiet = 0,
    dimmer,
    heard = false;
  return (seconds, key, input, rms, solo, brightness, effect = "flow", file = null) => {
    const now = Number.isFinite(seconds) ? seconds : 0;
    const reset = file !== track;
    const changed = key !== palette || reset;
    const dt = clamp(now - last, 0, 0.25);
    last = now;
    if (changed) {
      palette = key;
      track = file;
      const colors = paths[key].map((h) => rgb(h / 360));
      punch = percussion(colors);
      contour = sections(colors);
      selfFlow = flow();
      heard = false;
      quiet = 0;
    }
    if (changed || style !== effect) {
      prior = null;
      source = reset ? null : output;
      fade = 0;
      style = effect;
    }
    if (dimmer !== brightness) source = null;
    dimmer = brightness;
    if (!input) {
      prior = source = output = null;
      const resting = selfFlow(now, key, null, 0, solo, brightness);
      return solo >= 0 ? resting : restFrame(resting, key, style, brightness);
    }
    const playing = rms >= 0.0008 && Math.max(...input) > 0;
    heard ||= playing;
    quiet = playing ? 0 : quiet + dt;
    const flowFrame = selfFlow(now, key, input, rms, solo, brightness);
    punch.update(dt, input, rms, playing, effect);
    contour.update(dt, input, playing);
    if (solo >= 0) {
      source = output = prior = null;
      return flowFrame;
    }
    const gain = brightness * (playing ? 1 : heard ? Math.exp(-quiet / 0.085) : 0);
    let colors;
    if (effect === "flow") {
      colors = flowFrame.colors;
      prior = null;
    } else {
      const pixels = effect === "sections" ? contour.paint() : punch.paint(dt, effect === "warble");
      const rise = ease(dt, 0.025),
        fall = ease(dt, 0.065);
      if (prior)
        for (let i = 0; i < N; i++) {
          const p = pixels[i],
            old = prior[i];
          for (let k = 0; k < 3; k++) p[k] = mix(old[k], p[k], p[k] > old[k] ? rise : fall);
        }
      prior = pixels;
      colors = pixels.map(([r, g, b]) => {
        const scale = (255 * gain) / Math.max(1e-9, r, g, b);
        return hex(r * scale, g * scale, b * scale);
      });
    }
    // Carry the actually displayed frame across a program change. No
    // full-intensity flash when switching from a dim scene or a pause.
    if (source) {
      if (dt === 0 || brightness === 0) source = null;
      else {
        fade = clamp(fade + dt / 0.45);
        const t = fade * fade * (3 - 2 * fade);
        if (t < 1)
          colors = colors.map((color, i) => {
            const a = parseInt(source[i].slice(1), 16),
              b = parseInt(color.slice(1), 16);
            return hex(
              mix(a >> 16, b >> 16, t),
              mix((a >> 8) & 255, (b >> 8) & 255, t),
              mix(a & 255, b & 255, t),
            );
          });
        else source = null;
      }
    }
    output = colors;
    return { colors, levels: input };
  };
}
