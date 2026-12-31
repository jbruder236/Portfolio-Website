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
  traceByte,
  readBack,
} from "../docs/portfolio/examples.js";
import { steering, timing } from "../docs/portfolio/fieldnotes.js";
import { lightPrograms } from "../docs/portfolio/effects.js";
import { fitOut } from "../docs/portfolio/drafting.js";
import { pickControl } from "../docs/portfolio/controller.js";
import { Vector3, Ray } from "../docs/web/vendor/three.module.min.js";
import { paint } from "../docs/web/model.js";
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

test("a traced occurrence follows the same source letter and exact code, even across a byte boundary", () => {
  const x = encodeWord("BANANA");
  const picked = traceByte(x, 5);
  assert.equal(picked.origin, 3, "the middle A maps back to position four");
  assert.equal(picked.symbol, "A");
  assert.equal(picked.rank, 3);
  assert.equal(picked.offset, 14);
  assert.equal(picked.code, "110");
  assert.equal(traceByte(x, -1), null);
  assert.equal(traceByte(encodeWord(""), 0), null);
  for (const word of ["A", "BANANA", "ALGORITHM", "MISSISSIP", "ABCDEFGHI", "ZZZZZZZZZ", "TATTOO"]) {
    const example = encodeWord(word),
      origins = new Set();
    let offset = 0;
    for (const [i, row] of example.rows.entries()) {
      const selected = traceByte(example, i);
      origins.add(selected.origin);
      assert.equal(selected.symbol, row.at(-1));
      assert.equal((word + "$")[selected.origin], selected.symbol);
      assert.equal(selected.offset, offset);
      offset += selected.code.length;
      assert.equal(example.bits.slice(selected.offset, offset), selected.code);
    }
    assert.equal(origins.size, word.length + 1);
    assert.equal(example.bits.slice(offset), example.codes.get(17));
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

test("Pi reference colors survive irregular rendering intervals across the entire strip", () => {
  // Captured from the Python renderer in RpiLightStripCodes with the
  // spectrum palette, fast pixel smoothing and full master brightness.
  // The first interval is 1/12 s. Treating it as 1/60 changes Warble.
  const reference = {
    flow: [
      "8ec300 57c300 34c300 00c30c 00c34f 0075c3 0100c3",
      "c46700 d08500 dbac00 30a000 00c73c 0073a7 2300d3",
    ],
    punch: [
      "00ff00 27ff00 2dff00 04ff00 00ff43 0071ff 007cff",
      "ff5f12 ff7d00 ff8a00 c4ff05 00ff8c 00efff ff005b",
    ],
    warble: [
      "00ff00 26ff00 2dff00 04ff00 00ff46 0072ff 007bff",
      "ffa200 ff8000 ff8a00 a7ff07 00ff92 00cbff ff0064",
    ],
    sections: [
      "00ff72 00ff72 00ff72 00ff72 00ff72 00ff72 00ff72",
      "43ff00 4aff00 00ff4b 00ff72 00ff72 00ff72 00ff72",
    ],
  };
  for (const [effect, samples] of Object.entries(reference)) {
    let t = 0;
    const render = lightPrograms();
    for (let i = 0; i < 87; i++) {
      t += 1 / (12 + ((i * 77) % 47));
      const levels = Array.from({ length: 6 }, (_, j) => 0.011 + ((j * 3 + Math.floor(i / 8)) % 7) ** 2 / 48);
      const rms = i % 8 === 0 ? 0.25 : 0.033 + i / 1500;
      const { colors } = render(t, "spectrum", levels, rms, -1, 1, effect);
      if (i === 0 || i === 86) {
        const expected = samples[i === 0 ? 0 : 1].split(" ");
        [0, 9, 17, 39, 53, 77, 99].forEach((led, n) => {
          const actual = colors[led].slice(1);
          for (const start of [0, 2, 4]) {
            const component = (s) => parseInt(s.slice(start, start + 2), 16);
            assert.ok(
              Math.abs(component(actual) - component(expected[n])) <= 1,
              effect + " group " + led + " " + actual,
            );
          }
        });
      }
    }
  }
});

test("motion programs share the dimmer, solo, silence, rest and held frame", () => {
  const render = lightPrograms();
  const rest = new Set(),
    held = new Set();
  const levels = [0.25, 0.04, 0.64, 0.35, 0.12, 0.17];
  const quiet = [0, 0, 0, 0, 0, 0];
  const blackout = (frame) => assert.ok(frame.colors.every((c) => c === "#000000"));
  const modes = ["flow", "punch", "warble", "sections"];
  for (const program of modes) {
    const frame = render(0, "spectrum", null, 0, -1, 1, program);
    assert.equal(frame.colors.length, 100);
    rest.add(frame.colors.join());
  }
  assert.equal(rest.size, 4);
  for (let i = 1; i <= 120; i++) render(i / 60, "warm", levels, 0.12, -1, 0.63, "punch");
  for (const program of modes) {
    const draw = () => render(2, "warm", levels, 0.12, -1, 0.63, program);
    const frame = draw();
    assert.deepEqual(draw(), frame);
    held.add(frame.colors.join());
    assert.ok(frame.colors.every((c) => /^#[a-f0-9]{6}$/.test(c)));
  }
  assert.equal(held.size, 4);
  for (const program of modes) {
    const single = lightPrograms();
    blackout(single(0.04, "aurora", quiet, 0, -1, 1, program));
    single(0.1, "aurora", levels, 0.18, -1, 1, program);
    blackout(single(0.18, "aurora", levels, 0.18, -1, 0, program));
    assert.ok(
      single(0.2, "aurora", levels, 0.18, 2, 1, program).colors.every((c) => c === bandInk("aurora", 2)),
    );
    for (let i = 1; i < 70; i++) single(0.2 + i / 60, "aurora", quiet, 0, -1, 1, program);
    blackout(single(1.5, "aurora", quiet, 0, -1, 1, program));
  }
});

test("Sections can reveal the previous phrase without retaining a discarded track", () => {
  const render = lightPrograms();
  const band = (n) => [0, 1, 2, 3, 4, 5].map((k) => (k === n ? 1 : 0));
  for (let i = 0; i < 330; i++)
    render(i / 30, "spectrum", band(i < 225 ? 2 : 4), 0.38, -1, 1, i < 300 ? "flow" : "sections", 1);
  const current = render(11, "spectrum", band(4), 0.38, -1, 1, "sections", 1);
  assert.equal(current.colors[99], bandInk("spectrum", 2));
  assert.notEqual(current.colors[0], current.colors[99]);
  const fresh = render(11.05, "spectrum", band(4), 0.38, -1, 1, "sections", 2);
  assert.ok(fresh.colors.every((c) => c === bandInk("spectrum", 4)));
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
    // Key faces are separate printed patches on the full mesh. The draft
    // has one plate. Both must sit above the bench and inside its tap zone.
    const { position, paint: ink, uv } = geometry.attributes;
    let keyCorners = 0;
    for (let i = 0; i < position.count; i++) {
      if (ink.getW(i) !== paint.tools || uv.getY(i) < 0.42 || uv.getY(i) > 0.75) continue;
      assert.ok(position.getY(i) > 0.936 && position.getY(i) < 0.961);
      assert.ok(position.getX(i) > 1.634 && position.getX(i) < 1.776);
      assert.ok(position.getZ(i) > 0.797 && position.getZ(i) < 1.122);
      keyCorners++;
    }
    assert.equal(keyCorners, 4 * (draft ? 1 : 68));
    // Play the same gestures from oblique viewpoints against the two
    // actual panel transforms. Both full and draft geometry must agree.
    const screens = geometry.userData.screens;
    function pick(board, u, v) {
      const panel = (board ? screens.board : screens.monitor).clone().invert();
      const eye = new Vector3(-0.4, 0.76, 1.3).applyMatrix4(panel);
      const position = new Vector3(u - 0.5, v - 0.5, 0).applyMatrix4(panel);
      return pickControl(new Ray(eye, position.sub(eye).normalize()), screens, board);
    }
    for (let n = 0; n < 100; n++) {
      assert.equal(pick(true, ((n % 10) + 0.5) / 10, 1 - (Math.floor(n / 10) + 0.5) / 10), n);
    }
    for (let band = 0; band < 6; band++) {
      assert.equal(pick(false, 0.086 + (band + 0.4) / 7.24, 0.75), band);
    }
    assert.equal(pick(false, 0.4, 0.19), -1);
    assert.equal(pick(true, 0.41, 1.05), -1);
    geometry.dispose();
  }
});
