import test from "node:test";
import assert from "node:assert/strict";
import {
  transform,
  signal,
  flow,
  measureBands,
  bandInk,
  edges,
  encodeWord,
  readBack,
} from "../docs/portfolio/examples.js";
import { steering, timing } from "../docs/portfolio/fieldnotes.js";
import { fitOut } from "../docs/portfolio/drafting.js";
import { buildWorkshop } from "../docs/web/workshop.js";

test("the arcade calibration follows the Arduino integer step and clips to the configured range", () => {
  const raw = [0, 189, 512, 523, 524, 525, 635, 1023];
  assert.deepEqual(raw.map(steering), [-350, -349, -71, -61, 60, 60, 154, 350]);
  for (let v = 1; v <= 1023; v++) {
    assert.ok(steering(v) >= steering(v - 1));
    assert.ok(Math.abs(steering(v)) >= 60);
  }
});

test("the timing demonstration holds ordered packets and identifies misses past the buffer ceiling", () => {
  for (let spread = 0; spread <= 100; spread++) {
    const { delay, frames } = timing(spread);
    assert.equal(delay, Math.min(83, Math.max(17, spread + 4)));
    assert.equal(frames.length, 16);
    assert.equal(
      frames.some((f) => f.arrival > f.due),
      spread > 83,
    );
    for (let i = 1; i < frames.length; i++) {
      assert.ok(frames[i].arrival > frames[i - 1].arrival);
      assert.ok(Math.abs(frames[i].due - frames[i - 1].due - 1000 / 60) < 1e-8);
    }
  }
});

test("the notebook reads the last column of sorted rotations, including the marker", () => {
  assert.deepEqual(transform("BANANA"), {
    rows: ["$BANANA", "A$BANAN", "ANA$BAN", "ANANA$B", "BANANA$", "NA$BANA", "NANA$BA"],
    result: "ANNB$AA",
  });
  assert.equal(transform("").result, "$");
  assert.equal(transform("AAA").result, "AAA$");
});

test("the notebook packs and decodes the actual ranks, including repeats and the stop marker", () => {
  const x = encodeWord("BANANA");
  assert.deepEqual(x.ranks, [65, 78, 0, 67, 20, 3, 0]);
  assert.equal(x.bits, "0100110010010111000111");
  const words = ["A", "MISSISSIP", "ABABABABA", "ABCDEFGHI", "ZZZZZZZZZ", "RACECAR", "SUSPENSE"];
  for (let i = 0; i < 512; i++)
    words.push(i.toString(2).padStart(9, "0").replaceAll("1", "B").replaceAll("0", "A"));
  for (const word of words) {
    const { bits, codes, restored } = encodeWord(word);
    assert.equal(restored, word);
    assert.equal(readBack(bits + "0000", codes), word, "end marker discards byte padding");
    assert.ok(
      Array.from(codes.values()).every((a) =>
        Array.from(codes.values()).every((b) => a === b || !b.startsWith(a)),
      ),
    );
  }
});

test("the lighting preview produces six bounded levels and 100 RGB groups", () => {
  const silence = Array(6).fill(0);
  const bass = [1, 1, 0, 0, 0, 0];
  const air = [0, 0, 0, 0, 1, 1];
  const palettes = ["warm", "aurora", "sunset"];
  for (const name of palettes) {
    const frames = [null, silence, bass, air].map((bands) => signal(1.4, name, bands));
    for (const { colors, levels } of frames) {
      assert.equal(colors.length, 100);
      assert.ok(colors.every((c) => /^#[0-9a-f]{6}$/.test(c)));
      assert.equal(levels.length, 6);
      assert.ok(levels.every((n) => n >= 0 && n <= 1));
    }
    assert.notDeepEqual(frames[1].colors, frames[2].colors);
    assert.notDeepEqual(frames[2].colors, frames[3].colors);
  }
  assert.equal(new Set(palettes.map((p) => signal(0, p).colors[0])).size, 3);
});

test("the monitor and listening keys agree at every FFT bin, including band boundaries", () => {
  for (const rate of [16000, 44100, 48000, 96000, 192000]) {
    const input = new Float32Array(1024).fill(-Infinity);
    const measure = measureBands(rate, input.length),
      columns = new Float32Array(72);
    for (let i = 0; i < input.length; i++) {
      const hz = (rate * i) / 2048;
      input[i] = -18;
      const levels = measure(input, columns);
      for (let b = 0; b < 6; b++) {
        const expected = Number(hz >= edges[b] && hz < edges[b + 1]);
        assert.equal(levels[b], expected);
        assert.equal(Math.max(...columns.subarray(b * 12, b * 12 + 12)), expected);
      }
      input[i] = -Infinity;
    }
    assert.deepEqual(measure(input, columns), [0, 0, 0, 0, 0, 0]);
    assert.ok(columns.every((x) => x === 0));
  }
});

test("Flow distinguishes a rest frame, a quiet input and transient energy", () => {
  assert.deepEqual(edges, [40, 160, 400, 1000, 2500, 6000, 12000]);
  const update = flow();
  const low = [1, 0, 0, 0, 0, 0];
  const high = [0, 0, 0, 0, 0, 1];
  const silence = Array(6).fill(0);
  for (const palette of ["spectrum", "warm", "aurora", "sunset"]) {
    assert.equal(new Set(update(0, palette, null, 0).colors).size > 4, true);
    const a = update(0.1, palette, low, 0.1);
    const b = update(0.1, palette, high, 0.1);
    assert.deepEqual(a.colors, b.colors, "sampling the same moment twice cannot run the animation faster");
    let next;
    for (let i = 1; i <= 100; i++) next = update(0.1 + i * 0.04, palette, high, 0.1);
    assert.notDeepEqual(a.colors, next.colors);
    assert.ok(next.colors.every((c) => /^#[0-9a-f]{6}$/.test(c)));
    assert.equal(next.colors.length, 100);
    assert.ok(update(4.2, palette, high, 0.1, 5).colors.every((c) => c === bandInk(palette, 5)));
    assert.ok(update(4.3, palette, low, 0.1, 0, 0).colors.every((c) => c === "#000000"));
    for (let i = 1; i <= 80; i++) next = update(4.3 + i * 0.04, palette, silence, 0, 0);
    assert.ok(
      next.colors.every((c) => c === "#000000"),
      "a silent file does not animate the strip",
    );
  }
});

test("the portfolio furniture is built into both resolutions without changing the Studio default", () => {
  for (const draft of [true, false]) {
    const studio = buildWorkshop(draft);
    const geometry = buildWorkshop(draft, null, fitOut);
    assert.ok(geometry.index.count > studio.index.count);
    studio.dispose();
    assert.ok(geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(geometry.index.array.every((i) => i < geometry.attributes.position.count));
    geometry.dispose();
  }
});
