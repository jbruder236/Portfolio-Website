// The Python encoder uses a low-valued terminator byte. Use a visible
// sentinel that also sorts before the alphabet for this small example.
export function transform(word) {
  const text = word + "$";
  const rows = Array.from(text, (_, i) => text.slice(i) + text.slice(0, i)).sort();
  return { rows, result: rows.map((row) => row.at(-1)).join("") };
}

// The Python project reserves byte 17 as a terminator. The demo accepts
// A–Z exclusively, so the marker never collides with a character in a word.
const endByte = 17;
function moveFront(items, inverse) {
  const dict = Array.from({ length: 256 }, (_, i) => i);
  return items.map((value) => {
    const rank = inverse ? value : dict.indexOf(value);
    const byte = dict.splice(rank, 1)[0];
    dict.unshift(byte);
    return inverse ? byte : rank;
  });
}
function prefixCodes(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  const trees = Array.from(counts, ([value, count]) => ({ value, count }));
  while (trees.length > 1) {
    trees.sort((a, b) => a.count - b.count);
    const [zero, one] = trees.splice(0, 2);
    trees.push({ zero, one, count: zero.count + one.count });
  }
  const codes = new Map();
  function walk(tree, prefix) {
    if (tree.zero) {
      walk(tree.zero, prefix + "0");
      walk(tree.one, prefix + "1");
    } else codes.set(tree.value, prefix || "0");
  }
  walk(trees[0], "");
  return codes;
}

// Read the payload back through the actual code table. Inverting the last
// column by reconstructing its rows is easy to see on paper for nine letters.
export function readBack(bits, codes) {
  const dictionary = new Map(Array.from(codes, ([rank, code]) => [code, rank]));
  const ranks = [];
  let prefix = "";
  for (const bit of bits) {
    prefix += bit;
    if (!dictionary.has(prefix)) continue;
    const rank = dictionary.get(prefix);
    if (rank === endByte) break;
    ranks.push(rank);
    prefix = "";
  }
  const last = moveFront(ranks, true).map((v) => (v === endByte ? "$" : String.fromCharCode(v)));
  let rows = last.map(() => "");
  for (let i = 0; i < last.length; i++) rows = rows.map((s, k) => last[k] + s).sort();
  return rows.find((row) => row.endsWith("$"))?.slice(0, -1) ?? "";
}

export function encodeWord(word) {
  const { rows, result } = transform(word);
  const bytes = Array.from(result, (c) => (c === "$" ? endByte : c.charCodeAt(0)));
  const ranks = moveFront(bytes, false);
  const message = [...ranks, endByte];
  const codes = prefixCodes(message);
  const bits = message.map((r) => codes.get(r)).join("");
  const restored = readBack(bits, codes);
  return { rows, result, ranks, codes, bits, restored };
}

// Tag an occurrence by its rotation, not by the letter. In particular,
// the three A's of BANANA have different destinations on the way back.
// The last byte of a rotation precedes its first byte in the original.
export function traceByte(example, index) {
  const { rows, result, ranks, codes, restored } = example;
  const row = rows[index];
  if (!row || !restored) return null;
  const origin = (2 * row.length - 2 - row.indexOf("$")) % row.length;
  const rank = ranks[index];
  const code = codes.get(rank);
  const offset = ranks.slice(0, index).reduce((n, r) => n + codes.get(r).length, 0);
  const symbol = result[index];
  const position = origin === restored.length ? "the end marker" : "letter " + (origin + 1);
  const explanation = [
    "Row " + (index + 1) + " ends in " + symbol + ". It came from " + position + ". Follow it to Rank.",
    rank === 0
      ? symbol + " repeats immediately, so its rank is 0. Look for that rank in Pack."
      : symbol + " is at rank " + rank + ". Move it to the front, then look for " + rank + " in Pack.",
    "Rank " +
      rank +
      " becomes " +
      code +
      ". " +
      (code.length === 1
        ? "It takes bit " + (offset + 1)
        : "It fills bits " + (offset + 1) + "–" + (offset + code.length)) +
      ".",
    symbol === "$"
      ? "The $ locates the original row. It drops out of the restored word."
      : code +
        " decodes to rank " +
        rank +
        ". Undoing the moves and sort puts " +
        symbol +
        " back at " +
        position +
        ".",
  ];
  return { index, origin, symbol, rank, code, offset, explanation };
}

const gradients = {
  warm: [
    [255, 75, 17],
    [36, 106, 255],
  ],
  aurora: [
    [14, 234, 185],
    [95, 36, 255],
  ],
  sunset: [
    [255, 32, 122],
    [132, 20, 253],
  ],
};

// Map the virtual strip onto the same 100 groups as the real installation.
// Bass warms the bench. A brighter high end draws cool hues across the beam.
export function signal(seconds, palette, bands) {
  const levels =
    bands ??
    [0.32, 0.49, 0.24, 0.14, 0.35, 0.21].map((value, i) => value + 0.1 * Math.sin(seconds * (i + 2) + i));
  const [low, high] = gradients[palette];
  const power = bands ? Math.min(1, 0.4 + 0.74 * levels[0] + 0.29 * levels[1]) : 1;
  const drift = bands ? (levels[4] + levels[5] - levels[0]) * 0.68 : 0;
  const colors = Array.from({ length: 100 }, (_, i) => {
    const wave = Math.sin(i * 0.089 + seconds * 0.47);
    const mix = Math.max(0, Math.min(1, (i - 6) / 16 + 0.14 * wave + drift));
    const rgb = low.map((v, j) => (v + (high[j] - v) * mix) * power);
    return "#" + rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");
  });
  return { colors, levels };
}

export const edges = [40, 160, 400, 1000, 2500, 6000, 12000];

// Same analyser, two scales. The close-up monitor shows twelve log-spaced
// columns inside each control. The low octaves can have fewer FFT samples
// than display columns. Share a sample there without crossing band edges.
export function measureBands(rate, count) {
  const bin = (hz) => Math.min(count, Math.ceil((hz * count * 2) / rate));
  const limits = edges.map(bin);
  const ranges = edges.slice(0, -1).map((lo, i) => {
    const upper = edges[i + 1];
    const cut = (n) => bin(lo * Math.pow(upper / lo, n / 12));
    return Array.from({ length: 12 }, (_, k) => {
      const start = Math.max(limits[i], Math.min(cut(k), limits[i + 1] - 1));
      return [start, Math.min(limits[i + 1], Math.max(start + 1, cut(k + 1)))];
    });
  });
  return (bins, columns = null) =>
    ranges.map((range, band) => {
      // Lift short high-frequency transients for display only. Silence stays black.
      const floor = -88 - 4 * band;
      const ceiling = -18 - 3 * band;
      const level = (a, b) => {
        let peak = -Infinity;
        for (let i = a; i < b; i++) peak = Math.max(peak, bins[i]);
        return Math.max(0, Math.min(1, (peak - floor) / (ceiling - floor)));
      };
      if (columns) {
        for (let k = 0; k < 12; k++) columns[band * 12 + k] = level(...range[k]);
      }
      return level(limits[band], limits[band + 1]) ** 2;
    });
}
export const bandNames = ["Bass", "Body", "Mids", "Lead", "Air", "Shine"];

// The physical strip's Flow effect in a browser-sized form. The full arc
// matches the Pi's band order. Three shorter arcs suit the garage at night.
// Work on an unwrapped hue scale so passing red never reverses the gradient.
export const paths = {
  spectrum: [0, 36, 115.2, 180, 237.6, 313.2],
  warm: [4, 15, 29, 43, 24, -8],
  aurora: [152, 174, 188, 203, 224, 258],
  sunset: [18, 0, -20, -39, -61, -91],
};
export function tint(hue, brightness = 1) {
  const h = (hue / 60 + 6) % 6;
  let color = 0;
  for (const offset of [5, 3, 1]) {
    const angle = (offset + h) % 6;
    const scale = 1 - Math.max(0, Math.min(1, angle, 4 - angle));
    color = color * 256 + Math.round(scale * brightness * 255);
  }
  return "#" + color.toString(16).padStart(6, "0");
}
export const bandInk = (palette, i) => tint(paths[palette][i]);
const approach = (now, target, ease, limit) => now + limit * Math.tanh(((target - now) * ease) / limit);
const sum = (values) => values.reduce((a, b) => a + b, 0);
export function flow() {
  let previous,
    reference,
    smoothed,
    volume,
    pool,
    hue,
    last,
    quiet = 0,
    key;
  return (seconds, palette, input, rms, solo = -1, brightness = 1) => {
    const dt = Math.max(0, Math.min(1 / 30, seconds - (previous ?? seconds)));
    previous = seconds;
    const path = paths[palette];
    const levels = input ?? [0.52, 0.26, 0.15, 0.31, 0.19, 0.39];
    const mode = palette + "/" + solo + "/" + !!input;
    if (key !== mode) {
      key = mode;
      reference = null;
      hue = null;
      quiet = 0;
    }
    const total = sum(levels);
    const playing = input && total > 0 && rms >= 0.0008;
    quiet = playing ? 0 : quiet + dt;
    if (quiet > 1.8) reference = null;
    let stops;
    if (playing) {
      const balance = levels.map((v) => v / total);
      const loudness = balance.map((v) => Math.log(rms) + 0.5 * Math.log(0.05 + v));
      if (!reference) {
        reference = balance.slice();
        smoothed = balance.slice();
        volume = loudness.slice();
        pool = balance.map(() => 0.765);
      }
      const smooth = 1 - Math.exp(-dt / 0.115),
        drift = 1 - Math.exp(-dt / 3);
      const weights = balance.map((v, i) => {
        smoothed[i] += (v - smoothed[i]) * smooth;
        reference[i] += (v - reference[i]) * drift;
        volume[i] += (loudness[i] - volume[i]) * (1 - Math.exp(-dt / 1.8));
        const goal = 0.765 + 0.235 * Math.tanh(1.8 * (loudness[i] - volume[i]));
        const ease = 1 - Math.exp(-dt / (goal > pool[i] ? 0.065 : 0.2));
        pool[i] = approach(pool[i], goal, ease, 2 * dt || 1);
        return smoothed[i] ** 1.7 / (0.04 + reference[i]) ** 1.05;
      });
      let edge = 0;
      const width = sum(weights);
      stops = weights.slice(0, -1).map((v) => (edge += v / width));
    }
    const positions = new Float32Array(100);
    let visible = 0;
    const colors = Array.from({ length: 100 }, (_, group) => {
      const x = group / 99,
        j = Math.min(4, Math.floor(x * 5)),
        mix = x * 5 - j;
      let value = 1,
        color = path[j] + (path[j + 1] - path[j]) * mix;
      if (playing) {
        const u = 0.5 + (x - 0.5) * 0.67;
        color = path[0];
        for (let k = 0; k < stops.length; k++)
          color += 0.5 * (path[k + 1] - path[k]) * (1 + Math.tanh((u - stops[k]) / 0.15));
        if (hue) color = approach(hue[group], color, 1 - Math.exp(-dt / 0.2), dt * 93.75 || 1);
        value = pool[j] + (pool[j + 1] - pool[j]) * mix;
      } else if (input) {
        color = hue?.[group] ?? color;
        value = (last ?? 0) * Math.exp(-dt / 0.085);
      }
      if (solo >= 0) {
        color = path[solo];
        if (playing) value = Math.min(1, Math.sqrt(levels[solo]) * 1.45);
      }
      positions[group] = color;
      visible += value;
      return tint(color, value * brightness);
    });
    // A pause fades the previous frame, retaining the last hue distribution.
    hue = positions;
    last = visible / colors.length;
    return { colors, levels };
  };
}
