import test from "node:test";
import assert from "node:assert/strict";
import { route, outsideKey, vehicle } from "../docs/portfolio/outside/notes.js";
import { camper } from "../docs/portfolio/outside/threshold.js";
import { buildWorkshop } from "../docs/web/workshop.js";

test("every outside view opens from a canonical fragment and goes back to the right vehicle", () => {
  const groups = {
    "": ["driveway"],
    volvo: ["volvo", "intake", "cooling", "spark"],
    rv: ["rv", "frame", "house", "aisle", "galley", "power", "battery", "inverter", "breakers", "monitor"],
  };
  for (const [name, keys] of Object.entries(groups)) {
    for (const key of keys) {
      assert.equal(vehicle(key), name);
      assert.equal(outsideKey(route(key)), key);
    }
  }
  assert.equal(route("home"), "#home");
  assert.equal(route("driveway"), "#driveway");
  assert.equal(route("spark"), "#driveway/volvo/spark");
  assert.equal(route("house"), "#driveway/rv/house");
});

test("unrecognized fragments can't select a different model or override a portfolio route", () => {
  for (const part of ["rv/spark", "volvo/monitor", "constructor", "__proto__", "galley", "rv/", "rv/rv"]) {
    assert.equal(outsideKey("#driveway/" + part), "driveway");
  }
  for (const hash of ["#home", "#lights", "#arcade", "#driveways", "#compression", ""]) {
    assert.equal(outsideKey(hash), "");
  }
});

test("the lightweight camper at the threshold adds valid geometry in both room meshes", () => {
  for (const draft of [true, false]) {
    const room = buildWorkshop(draft);
    const expanded = buildWorkshop(draft, null, camper);
    const added = (expanded.index.count - room.index.count) / 3;
    assert.ok(added > 0 && added < 10000, added);
    assert.ok(expanded.attributes.position.array.every(Number.isFinite));
    assert.ok(expanded.index.array.every((i) => i < expanded.attributes.position.count));
    room.dispose();
    expanded.dispose();
  }
});
