import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../docs/web/vendor/three.module.min.js";
import { prints, tripKey } from "../docs/portfolio/road/journal.js";
import { batch } from "../docs/portfolio/arcade/parts.js";
import { height, noise, slope, trail } from "../docs/portfolio/road/terrain.js";
import { ledge, pillar } from "../docs/portfolio/road/outcrops.js";

test("three prints round trip without capturing garage or driveway links", () => {
  assert.deepEqual(
    prints.map((p) => tripKey(p.href)),
    ["pass", "rock", "pines"],
  );
  for (const hash of ["#home", "#about", "#driveway/rv", "#roadside", "#garage", "#lights", "#arcade", ""])
    assert.equal(tripKey(hash), "");
  for (const hash of ["#road/", "#road/constructor", "#road/../../other", "#road/pines/foo"])
    assert.equal(tripKey(hash), "pass");
});
test("both contact patches are level and the landscape closes across the rear seam", () => {
  for (const z of [-0.74, 0.74]) assert.equal(Math.abs(slope(z * Math.sin(1.097), z * Math.cos(1.097))), 0);
  for (let r = 7; r < 790; r += 4.31) {
    assert.ok(Math.abs(height(-0.00001, r) - height(0.00001, r)) < 0.006);
    const x = Math.sin(r) * r,
      z = Math.cos(r) * r;
    assert.ok(Number.isFinite(height(x, z)));
    assert.ok(noise(x, z) >= 0 && noise(x, z) < 1);
  }
});
test("the turnout connects to the hillside with no step or ridge across the wheel tracks", () => {
  for (let x = 0; x >= -23.9; x -= 0.125) {
    const y = slope(x, trail(x)),
      next = slope(x - 0.125, trail(x - 0.125));
    assert.ok(Math.abs(y - next) < 0.018, "discontinuous centreline at " + x);
    for (let t = -1.28; t <= 1.28; t += 0.12) {
      const z = trail(x) + t;
      assert.ok(height(x, z) < slope(x, z) - 0.1, "obstructed at " + [x, z]);
    }
  }
});
test("static mesh batches retain the per-vertex snow tint and default untinted faces to white", () => {
  const group = new T.Group(),
    mat = new T.MeshStandardMaterial({ vertexColors: true });
  for (const useTint of [true, false]) {
    const geometry = new T.PlaneGeometry();
    if (useTint)
      geometry.setAttribute(
        "color",
        new T.Float32BufferAttribute(Array.from({ length: 4 }, () => [0.25, 0.5, 1]).flat(), 3),
      );
    group.add(new T.Mesh(geometry, mat));
  }
  batch(group);
  const g = group.children[0].geometry;
  assert.equal(g.attributes.color.count, g.attributes.position.count);
  assert.deepEqual([...g.attributes.color.array].slice(0, 3), [0.25, 0.5, 1]);
  assert.deepEqual([...g.attributes.color.array].slice(-3), [1, 1, 1]);
  g.dispose();
  mat.dispose();
});
test("eroded ledges have valid indices and contribute to the reflected view", () => {
  const root = new T.Group();
  const mat = new T.MeshBasicMaterial();
  for (const sides of [11, 19, 32]) {
    const piece = pillar(root, mat, 1.75, -2.2, -17, 1.35, 3.55, 2.6, ledge, 0.64, 0.18, sides);
    const g = piece.geometry;
    assert.equal(g.index.count % 3, 0);
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count));
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite));
    assert.ok(piece.layers.isEnabled(0) && piece.layers.isEnabled(2));
    g.dispose();
  }
  mat.dispose();
});
