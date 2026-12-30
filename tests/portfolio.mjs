import test from "node:test";
import assert from "node:assert/strict";
import { transform, signal } from "../docs/portfolio/examples.js";
import { fitOut } from "../docs/portfolio/drafting.js";
import { buildWorkshop } from "../docs/web/workshop.js";

test("the notebook reads the last column of sorted rotations, including the marker", () => {
  assert.deepEqual(transform("BANANA"), {
    rows: ["$BANANA", "A$BANAN", "ANA$BAN", "ANANA$B", "BANANA$", "NA$BANA", "NANA$BA"],
    result: "ANNB$AA",
  });
  assert.equal(transform("").result, "$");
  assert.equal(transform("AAA").result, "AAA$");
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
