// The Python encoder uses a low-valued terminator byte. Use a visible
// sentinel that also sorts before the alphabet for this small example.
export function transform(word) {
  const text = word + "$";
  const rows = Array.from(text, (_, i) => text.slice(i) + text.slice(0, i)).sort();
  return { rows, result: rows.map((row) => row.at(-1)).join("") };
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
