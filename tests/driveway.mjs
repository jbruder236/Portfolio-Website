import test from "node:test";
import assert from "node:assert/strict";
import { route, outsideKey, vehicle } from "../docs/portfolio/outside/notes.js";
import { camper } from "../docs/portfolio/outside/threshold.js";
import { buildWorkshop } from "../docs/web/workshop.js";
import { coachPoint, coachWidth } from "../docs/portfolio/outside/coach.js";
import { pressing } from "../docs/portfolio/outside/pressings.js";
import { Raycaster, Vector3, Mesh } from "../docs/web/vendor/three.module.min.js";
import { dryLeaves } from "../docs/portfolio/outside/neighborhood.js";
import { coupeBounds, headlightState, liftTime } from "../docs/portfolio/outside/z31.js";
import { hoodPanel } from "../docs/portfolio/outside/volvo.js";
import { beltPath, pulleys, pulsePosition } from "../docs/portfolio/outside/redblock.js";

test("fallen leaves form a single indexed surface above the pavement", () => {
  const g = dryLeaves(
    [
      [1, 3, 0.06, 1],
      [4, 3, 0.11, 2],
      [-3, 5, 0.09, -3],
    ],
    () => 0.5,
  );
  assert.equal(g.index.count, 3 * 8 * 3);
  const { position, normal, color } = g.attributes;
  for (let j = 0; j < position.count; j++) {
    assert.ok(position.getY(j) > 0.001);
    assert.ok(normal.getY(j) > 0.7);
    assert.ok(color.getX(j) > 0);
  }
  assert.ok(g.index.array.every((i) => i < position.count));
  g.dispose();
});

test("orbit keeps the camper framed and presents only exterior markers on the visible wall", () => {
  assert.equal(coachPoint("power", Math.PI), null);
  assert.equal(coachPoint("frame", Math.PI), null);
  assert.equal(coachPoint("house", 0), null);
  assert.ok(coachPoint("house", Math.PI)[2] < 0);
  assert.ok(coachPoint("frame", 0)[2] > 0);
  for (let i = 0; i < 360; i++) {
    const a = (Math.PI * i) / 180;
    for (const pitch of [-0.105, 0, 0.2, 0.7, 1.15]) {
      const width = coachWidth(a, pitch, 9.17);
      assert.ok(width > 2 && width < 12, width);
    }
    if (Math.abs(Math.sin(a)) > 0.5)
      for (const to of ["frame", "house", "power"]) assert.ok(coachPoint(to, a)[0] * Math.sin(a) > 0);
  }
});

test("pressed sheet retains a clear window or closes into the bottom of a bowl", () => {
  const sections = [
    [0.63, 0.411, 0.061, 0],
    [0.591, 0.366, 0.054, 0],
    [0.57, 0.329, 0.048, -0.09],
  ];
  const ray = new Raycaster(new Vector3(0.1, 0, 1), new Vector3(0, 0, -1));
  for (const closed of [false, true]) {
    const item = new Mesh(pressing(sections, closed));
    const hits = ray.intersectObject(item);
    assert.equal(hits.length, closed ? 1 : 0);
    if (closed) assert.ok(Math.abs(hits[0].point.z + 0.09) < 1e-6);
    for (const attribute of Object.values(item.geometry.attributes))
      assert.ok(attribute.array.every(Number.isFinite));
    assert.ok(item.geometry.index.array.every((i) => i < item.geometry.attributes.position.count));
    item.geometry.dispose();
    item.material.dispose();
  }
});

test("Z31 lamps are dark through the lift, reach the stop, and reverse from the current angle", () => {
  assert.equal(headlightState(0, 1, 86).lift, 0);
  const rising = headlightState(0, 1, 452);
  assert.ok(rising.moving && rising.lift > 0.48 && rising.lift < 0.53);
  assert.equal(rising.light, 0);
  const reversing = headlightState(rising.lift, 0, 0);
  assert.equal(reversing.lift, rising.lift);
  assert.equal(headlightState(1, 0, 0).light, 0);
  assert.deepEqual(headlightState(0, 1, liftTime), { lift: 1, light: 1, moving: false });
  assert.deepEqual(headlightState(rising.lift, 0, liftTime), { lift: 0, light: 0, moving: false });
});

test("both bumpers fit at oblique angles and the orbit is symmetric", () => {
  for (let i = 0; i <= 360; i++) {
    const a = (i * Math.PI) / 180;
    for (const tilt of [0.018, 0.186, 0.5, 0.92, 1.26]) {
      const { width, height, offset } = coupeBounds(a, tilt, 5.86);
      const other = coupeBounds(-a, tilt, 5.86);
      assert.ok(width > 2 && width < 6.5 && height > 1 && height < 6.5);
      assert.ok(Math.abs(offset) < 0.86);
      assert.ok(Math.abs(offset + other.offset) < 1e-7);
      assert.ok(Math.abs(width - other.width) < 1e-7);
    }
  }
});

test("the crowned hood stays finite at both ends of the sheet", () => {
  const panel = hoodPanel();
  panel.computeBoundingSphere();
  assert.ok(panel.boundingSphere.radius > 0.9 && panel.boundingSphere.radius < 1);
  for (const name of ["position", "normal"]) assert.ok(panel.attributes[name].array.every(Number.isFinite));
  panel.dispose();
});

test("the four accessory belts run tangent to their pulleys", () => {
  for (const order of [
    [0, 1, 2],
    [0, 3],
    [3, 4],
  ]) {
    const circles = order.map((i) => pulleys[i]);
    const path = beltPath(circles);
    let links = 0;
    for (const [i, [x, y, nx, ny]] of path.entries()) {
      const [x0, y0, nx0, ny0] = path.at(i - 1);
      assert.ok(circles.every(([u, v, r]) => Math.hypot(x - u, y - v) >= r - 1e-7));
      if (Math.hypot(x - x0, y - y0) > 0.015) {
        links++;
        for (const [u, v] of [
          [nx, ny],
          [nx0, ny0],
        ])
          assert.ok(Math.abs(u * (x - x0) + v * (y - y0)) < 1e-6);
      }
    }
    assert.equal(links, order.length);
  }
});

test("the ignition highlight travels from the coil to each plug in firing order", () => {
  const order = [1, 3, 4, 2];
  for (let n = 0; n < 12; n++) {
    const phase = n * 840 + 500;
    const here = order.filter((cylinder) => {
      const t = pulsePosition(4 - cylinder, phase);
      return t >= 0 && t <= 1;
    });
    assert.deepEqual(here, [order[n % 4]]);
    assert.ok(pulsePosition("coil", phase) < 0);
  }
  assert.ok(pulsePosition("branch", 0) < 0 && pulsePosition("boot", 0) < 0);
});

test("every outside view opens from a canonical fragment and goes back to the right vehicle", () => {
  const groups = {
    "": ["driveway"],
    "300zx": ["300zx"],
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
  assert.equal(route("300zx"), "#driveway/300zx");
  assert.equal(route("house"), "#driveway/rv/house");
});

test("unrecognized fragments can't select a different model or override a portfolio route", () => {
  for (const part of [
    "rv/spark",
    "300zx/300zx",
    "300zx/volvo",
    "volvo/monitor",
    "constructor",
    "__proto__",
    "galley",
    "rv/",
    "rv/rv",
  ]) {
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
