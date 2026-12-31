import test from "node:test";
import { speedScale } from "../docs/portfolio/arcade/readouts.js";
import { mirrorU } from "../docs/portfolio/arcade/instruments.js";
import { driverGloves } from "../docs/portfolio/arcade/gloves.js";
import { bike } from "../docs/portfolio/arcade/motorcycles.js";
import * as suzuki from "../docs/web/gs.js";
import { gsCaster, gsFront, gsRear, gsReach } from "../docs/web/gs-dimensions.js";
import { outfit } from "../docs/portfolio/arcade/rider.js";
import { gripWheel } from "../docs/portfolio/arcade/cabinet.js";
import { terrainGrid, terrainRuns } from "../docs/portfolio/arcade/scenery.js";
import {
  Group,
  PlaneGeometry,
  Vector3,
  Scene,
  PerspectiveCamera,
  MeshLambertMaterial,
} from "../docs/web/vendor/three.module.min.js";
import { tyreEffects } from "../docs/portfolio/arcade/traces.js";
import { contact, tyres, treadHeight, support, ribbonSteps } from "../docs/portfolio/arcade/tyres.js";
import { Recording, trackside } from "../docs/portfolio/arcade/replay.js";
import { times, referenceClock, replayTiming } from "../docs/portfolio/arcade/timing.js";
import { freeRev } from "../docs/portfolio/arcade/engine.js";
import { magnify } from "../docs/portfolio/arcade/vehicle-camera.js";
import { chasePose } from "../docs/portfolio/arcade/driving-view.js";
import { brakingBoards, bridgeHangers, sweep } from "../docs/portfolio/arcade/track.js";
import { sampleController } from "../docs/portfolio/arcade/controller.js";
import assert from "node:assert/strict";
import { lapInput } from "./driver-inputs.mjs";
import {
  bridgeDeck,
  capeDeck,
  angle,
  circuits,
  meridian,
  RAIL,
  raceGap,
  ridge,
} from "../docs/portfolio/arcade/circuit.js";
import { barShift, deflection, orientation, swipe } from "../docs/portfolio/arcade/tilt.js";
import { projectRoute } from "../docs/portfolio/arcade/routes.js";
import {
  Session,
  fleet,
  step,
  driver,
  changeGear,
  grid,
  drive,
  stopwatch,
} from "../docs/portfolio/arcade/simulation.js";

const { length } = meridian;

test("digital dashes, playback and the speedometer share one reversible unit setting", () => {
  const display = speedScale(null, "en-US");
  assert.equal(display.label, "mph");
  assert.equal(display.speed(10.72896), 24);
  assert.equal(display.speed(-4.4704), 10);
  display.miles = false;
  assert.equal(display.label, "km/h");
  assert.equal(display.speed(10.72896), 39);
  assert.equal(speedScale(null, "en-GB").miles, true);
  assert.equal(speedScale(null, "en-CA").miles, false);
  assert.equal(speedScale(false, "en-US").miles, false);
  assert.equal(speedScale(true, "de-DE").miles, true);
});

test("only the seven vehicles in the owner's garage are selectable", () => {
  assert.deepEqual(
    fleet.map((v) => [v.year, v.make, v.name]),
    [
      [1986, "Nissan", "300ZX"],
      [1991, "Volvo", "240"],
      [1999, "Ford", "Ranger XLT"],
      [2001, "Ducati", "ST4"],
      [1984, "Suzuki", "GS1150ES"],
      [2008, "KTM", "250 XCF-W"],
      [2009, "Kawasaki", "KLR650"],
    ],
  );
  assert.match(fleet[0].detail, /Naturally aspirated · Manual/);
  assert.match(fleet[1].detail, /B230F naturally aspirated · Automatic/);
  assert.match(fleet[2].detail, /3.0-liter V6 · Automatic/);
});

for (const circuit of circuits)
  test(circuit.name + " centreline, bank, verge, and braking profile meet at the seam", () => {
    const { road, wrap, length, safeSpeed } = circuit;
    const project = projectRoute(circuit);
    for (let s = -length; s <= length; s += 0.75) {
      const a = road(s),
        b = road(s + length),
        r = road(s, RAIL);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-7);
      assert.ok(Math.abs(Math.hypot(a.x - r.x, a.z - r.z) - RAIL) < 1e-7);
      assert.ok(Math.abs(a.bend) * RAIL < 0.7);
      assert.ok(Math.abs(a.slope) < 0.19);
      assert.ok(safeSpeed(s) > 13);
      const [x, y] = project(r);
      assert.ok(x > 0 && x < 456 && y > 0 && y < 400);
    }
    assert.ok(Math.abs(wrap(-4) - (length - 4)) < 1e-8);
    assert.equal(wrap(length), 0);
    assert.equal(stopwatch(59.9999), "1:00.000");
  });

test("the smoothed landscape joins at grid boundaries and stays clear of the banked road", () => {
  for (const circuit of circuits)
    for (const software of [false, true]) {
      const { geometry: g, elevation } = terrainGrid(circuit, software);
      const p = g.attributes.position,
        stride = g.parameters.widthSegments + 1;
      const maxSlope = circuit.id === "cape" ? 2.88 : 1.72;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          y = p.getY(i);
        assert.ok(Math.abs(elevation(x, z) - y) < 0.00015);
        if (i >= stride) assert.ok(Math.abs(y - p.getY(i - stride)) < maxSlope * (z - p.getZ(i - stride)));
        if (i % stride) assert.ok(Math.abs(y - p.getY(i - 1)) < maxSlope * (x - p.getX(i - 1)));
      }
      for (let s = 0; s < circuit.length; s += 0.5)
        for (const d of [-RAIL, -6, -3, 0, 3, 6, RAIL]) {
          const at = circuit.road(s, d),
            h = elevation(at.x, at.z);
          assert.ok(at.y - h > 0.28);
          if (circuit.id === "cape" && s >= capeDeck.start + 29 && s <= capeDeck.end - 25) assert.ok(h < 0);
        }
      g.dispose();
    }
});

test("distance boards count down to turns, face approaching traffic and clear gantries", () => {
  for (const circuit of circuits) {
    const boards = brakingBoards(circuit);
    assert.ok(boards.some((b) => b.metres === 150));
    for (const [i, { s, metres, side, entry }] of boards.entries()) {
      assert.ok(Math.abs(entry - s - metres) < 1e-7);
      assert.ok(circuit.road(entry + 12).bend * side < -0.006);
      assert.ok(circuit.gates.every(([gate]) => Math.abs(gate - s) > 7));
      if (i) assert.ok(s - boards[i - 1].s >= 35);
      if (metres > 50) {
        assert.equal(boards[i + 1].entry, entry);
        assert.equal(boards[i + 1].metres, metres - 50);
      }
      const eye = circuit.road(s - 48);
      const board = circuit.road(s, side * 11.34);
      const dx = board.x - eye.x,
        dz = board.z - eye.z;
      for (const v of [eye, board]) {
        assert.ok((dx * v.dx + dz * v.dz) / Math.hypot(dx, dz) > 0.75, circuit.name + " at " + s);
      }
      if (bridgeDeck(circuit, s)) {
        assert.ok(bridgeHangers.every((station) => Math.abs(station - s) > 2.4));
      }
    }
  }
});

test("rear views flip once and the pods show the correct sides of the track", () => {
  assert.equal(mirrorU(0, 0), 1);
  assert.equal(mirrorU(0, 1), 0);
  assert.ok(mirrorU(-1, 0.5) > 0.5 && mirrorU(1, 0.5) < 0.5);
  assert.ok(mirrorU(-1, 1) < 0.5 && mirrorU(1, 0) > 0.5, "both pods keep the lane directly behind in view");
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    assert.ok(Math.abs(mirrorU(1, u) + mirrorU(-1, 1 - u) - 1) < 1e-6);
    assert.ok(mirrorU(-1, u) > mirrorU(1, u));
    if (u > 0) for (const s of [-1, 1]) assert.ok(mirrorU(s, u) < mirrorU(s, u - 0.1));
  }
});

test("both car cuffs stay attached to the rim through full lock and backwards seeks", () => {
  for (const i of [0, 1, 2]) {
    const session = new Session(i, "trial", true, ridge),
      player = session.player;
    const recording = new Recording(session, 12);
    const wheel = new Group(),
      column = new Group(),
      rubber = new MeshLambertMaterial();
    const move = driverGloves(column, wheel, { rubber, charcoal: rubber }, player.spec);
    assert.equal(column.children.length, 2);
    const grip = () => {
      const inverse = wheel.quaternion.clone().invert();
      return column.children.map((arm) => arm.position.clone().applyQuaternion(inverse));
    };
    move(player);
    const atRest = grip(),
      angles = [];
    for (let j = 0; j <= 240; j++) {
      session.time = j / 20;
      player.steer = Math.sin((j * Math.PI) / 40);
      player.wheel = (j < 160 ? 0.55 : 0.082) * player.steer;
      recording.record(session);
      move(player);
      angles.push(wheel.rotation.z);
    }
    assert.ok(angles[20] < -1.98 && angles[60] > 1.98);
    assert.ok(Math.abs(angles[180]) < 1.1);
    for (let j = 240; j >= 0; j--) {
      move(recording.at(j / 20).player);
      assert.ok(Math.abs(wheel.rotation.z - angles[j]) < 1e-6);
      for (const [n, v] of grip().entries()) {
        assert.ok(v.distanceTo(atRest[n]) < 1e-6);
        assert.ok(Math.abs(Math.hypot(v.x, v.y) - 0.192) < 0.012);
        assert.ok(Math.abs(column.children[n].quaternion.length() - 1) < 1e-6);
      }
    }
  }
});

test("the GS wheel meshes turn on the same axles that sample the road", () => {
  const spec = fleet.find((item) => item.id === "gs");
  const { wheels, body } = bike(spec, suzuki);
  const patches = tyres(spec);
  assert.equal(wheels.length, patches.length);
  assert.ok(body.getObjectByName("GS1150ES windscreen"));
  for (const [i, { hub, front, rotor, radius }] of wheels.entries()) {
    assert.equal(front, i === 1);
    assert.equal(radius, front ? gsFront : gsRear);
    assert.equal(hub.position.z, patches[i].forward);
    const wheel = rotor.children[0];
    const pos = wheel.geometry.attributes.position;
    const point = new Vector3();
    for (const angle of [0, 0.4, 2.5, 4.1]) {
      rotor.rotation.x = angle;
      wheel.updateWorldMatrix(true, false);
      let minY = Infinity;
      for (let j = 0; j < pos.count; j++) {
        point.fromBufferAttribute(pos, j).applyMatrix4(wheel.matrixWorld);
        minY = Math.min(point.y, minY);
      }
      assert.ok(Math.abs(minY) < 0.002, "wheel rolls without lifting or sinking");
    }
  }
});

test("gloves stay on the grips as forks, body and elbows move independently", () => {
  for (const spec of fleet.filter((p) => p.kind === "bike")) {
    const body = new Group(),
      hub = new Group();
    const [r, z, k] = spec.trail
      ? [0.353, 0.74, -0.471]
      : spec.id === "gs"
        ? [gsFront, gsReach, -gsCaster]
        : [0.306, 0.722, -0.455];
    hub.position.set(0, r, z);
    const material = new MeshLambertMaterial();
    const { rider, helmet, pose } = outfit(body, { hub }, spec, material, (m) => m.finish());
    const axis = new Vector3(0, 1, k).normalize();
    const hands = rider.children.filter((p) => p.name === "Glove");
    const arms = rider.children.filter((p) => p.name === "Gauntlet");
    assert.equal(hands.length, 2);
    for (const part of rider.children) {
      assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
      assert.ok(part.geometry.attributes.normal.array.every(Number.isFinite));
    }
    const neutral = () => {
      hub.quaternion.identity();
      body.rotation.x = 0;
      pose({ wheel: 0, speed: 0, lean: 0, acceleration: 0 });
      return helmet.position.clone();
    };
    const before = neutral();
    const grips = hands.map((p) => p.position.clone().sub(hub.position));
    for (const wheel of [-0.447, 0, 0.447])
      for (const lean of [-0.86, 0, 0.86])
        for (const acceleration of [-12, 0, 8]) {
          hub.quaternion.setFromAxisAngle(axis, -wheel);
          body.rotation.x = -0.0016 * acceleration;
          pose({ lean, wheel, speed: wheel === 0 ? 54 : 4, acceleration });
          for (const [i, arm] of arms.entries()) {
            const end = new Vector3(0, 0.303 * arm.scale.y, 0)
              .applyQuaternion(arm.quaternion)
              .add(arm.position);
            const grip = grips[i].clone().applyQuaternion(hub.quaternion).add(hub.position);
            assert.ok(end.distanceTo(hands[i].position) < 1e-6);
            assert.ok(end.applyQuaternion(body.quaternion).distanceTo(grip) < 1e-6);
            assert.ok(Math.abs(arm.scale.y - 1) < 1e-6);
          }
        }
    pose({ wheel: 0, lean: 0, speed: 63, acceleration: 0 });
    assert.ok(helmet.position.y < before.y - 0.04);
    assert.ok(before.distanceTo(neutral()) < 1e-6);
    rider.children.forEach((o) => o.geometry.dispose());
    material.dispose();
  }
});

test("a throttle blip and steering on the grid cannot advance the timer or gain distance", () => {
  const session = new Session(0);
  const p = session.player;
  for (let j = 0; j < 84; j++) grid(p, { gas: 1, steer: 0.29 });
  assert.ok(p.revs >= 1 && p.limiter && p.wheel > 0);
  assert.equal(p.s, 0);
  assert.equal(p.travel, 0);
  assert.equal(session.time, 0);
  for (let j = 0; j < 35; j++) grid(p, { brake: 1 });
  assert.ok(p.revs < 0.25 && !p.limiter && p.brake);
  assert.equal(p.speed, 0);
  session.tick({ gas: 1 });
  assert.ok(p.speed > 0 && session.time > 0);
});

test("gear limits, downshift protection, brake and reverse apply to every entry", () => {
  for (const spec of fleet) {
    const manual = driver(spec),
      assisted = driver(spec);
    for (let i = 0; i < 5 / step; i++) {
      drive(manual, { gas: true }, false);
      drive(assisted, { gas: true }, true);
    }
    assert.equal(manual.gear, 1);
    assert.ok(assisted.gear > 1);
    assert.ok(assisted.speed > manual.speed);
    assert.ok(changeGear(manual, 1));
    assert.equal(manual.gear, 2);
    assert.equal(changeGear(manual, 1), false);
    manual.speed = spec.top / 3.6;
    manual.shiftTime = 0;
    assert.equal(changeGear(manual, -1), false);
    for (let i = 0; i < 8 / step; i++) drive(manual, { brake: true }, false);
    assert.ok(manual.speed < 0 && manual.speed >= -8.5);
    assert.equal(manual.gear, 1);
    for (let i = 0; i < 2 / step; i++) drive(manual, { gas: true }, false);
    assert.ok(manual.speed > 0);
  }
});

test("steering, releasing the wheel and hitting a barrier affect the simulation", () => {
  const p = driver(fleet[1]);
  p.speed = 23;
  for (let i = 0; i < 20; i++) drive(p, { right: true }, true);
  assert.ok(p.offset > 0 && p.across > 0);
  for (let i = 0; i < 40; i++) drive(p, {}, true);
  assert.equal(p.steer, 0);
  for (let i = 0; i < 40; i++) drive(p, { left: true }, true);
  assert.ok(p.across < 0);
  p.offset = -8.799;
  p.heading = -0.48;
  const prior = p.speed;
  drive(p, { left: true }, true);
  assert.ok(Math.abs(p.offset) < RAIL && p.impact > 0 && p.speed < prior * 0.75);
});

test("the road turning beneath the car does not change its world heading", () => {
  const p = driver(fleet[0], 145);
  const start = ridge.road(p.s).yaw;
  p.speed = 32;
  p.gear = 3;
  for (let i = 0; i < 50; i++) drive(p, {}, false, ridge);
  assert.ok(Math.abs(angle(start, ridge.road(p.s).yaw - p.heading)) < 1e-9);
  assert.ok(Math.abs(p.offset) > 0.45);
  assert.equal(p.steer, 0);
});

test("braking and cornering compete for grip and a steering release preserves momentum", () => {
  const test = (brake) => {
    const p = driver(fleet[0]);
    p.speed = 28;
    p.gear = 3;
    for (let i = 0; i < 26; i++) drive(p, { steer: 1, brake }, false, meridian);
    return p;
  };
  const open = test(0),
    hard = test(1);
  assert.ok(hard.speed < open.speed - 2.2);
  assert.ok(hard.cornering < open.cornering);
  const heading = open.heading;
  for (let i = 0; i < 20; i++) drive(open, {}, false, meridian);
  assert.equal(open.steer, 0);
  assert.ok(open.heading > heading && open.across > 1);
});

for (const circuit of circuits)
  for (const mode of ["trial", "race"])
    test("all seven can finish " + circuit.name + " " + mode + " using only driver inputs", () => {
      const { length } = circuit;
      for (const [index, spec] of fleet.entries()) {
        const s = new Session(index, mode, true, circuit),
          p = s.player;
        const carsOnly = circuit !== meridian && spec.kind !== "bike";
        assert.equal(s.rivals.length, mode === "race" ? (carsOnly ? 2 : 3) : 0);
        if (carsOnly) assert.ok(s.rivals.every((p) => !p.bike));
        assert.equal(s.laps, mode === "race" ? 2 : 1);
        assert.ok(!s.rivals.some((r) => r.spec === spec));
        let t = 0;
        while (!p.finished && t < step * 18000) {
          s.tick(lapInput(p, circuit));
          t += step;
          assert.ok(Number.isFinite(p.speed));
          assert.ok(Math.abs(p.offset) < RAIL);
          for (let i = 1; i < s.rivals.length; i++)
            for (let j = 0; j < i; j++) {
              const a = s.rivals[i],
                b = s.rivals[j];
              if (Math.abs(raceGap(a.s, b.s, length)) < a.halfLength + b.halfLength)
                assert.ok(Math.abs(a.offset - b.offset) >= a.halfWidth + b.halfWidth);
            }
          if (s.replay) {
            const { time, samples, speeds, sectors, clean } = s.replay;
            assert.equal(speeds.length, samples.length + 1);
            assert.ok(speeds.every(Number.isInteger));
            assert.ok(Math.abs(speeds.at(-1) * 0.1 - p.speed) < 0.5);
            if (!p.finished) assert.equal(s.speeds[0], speeds.at(-1));
            assert.ok(clean);
            assert.equal(sectors.length, 3);
            assert.ok(sectors[0] < sectors[1] && sectors[1] < sectors[2]);
            assert.equal(time, sectors[2]);
            assert.ok(Math.abs(samples.length - 10 * time) < 1.1);
            assert.ok(samples[0][0] < 3);
            assert.ok(samples.at(-1)[0] > length - 9);
            assert.ok(samples.every((values) => values.every(Number.isFinite)));
            s.replay = null;
          }
        }
        assert.ok(p.finished > 0, spec.id);
        assert.ok(p.s >= length * s.laps);
        assert.equal(s.splits.length, s.laps);
        assert.equal(s.place, 1, spec.id + " should be able to win with a clean lap");
        if (s.rivals.length) {
          const margin = p.s - Math.max(...s.rivals.map((r) => r.s));
          assert.ok(margin > 0 && margin / (s.laps * length) < 0.06, spec.id + " race margin " + margin);
        }
        s.tick({ gas: true });
        assert.equal(s.time, p.finished);
      }
    });

test("full throttle with no steering hits a barrier and cannot complete any course", () => {
  for (const circuit of circuits)
    for (const [index, spec] of fleet.entries()) {
      const s = new Session(index, "trial", true, circuit);
      let contact = false;
      while (s.time < 175) {
        s.tick({ gas: true });
        if (s.player.contact) contact = true;
      }
      assert.ok(contact, spec.id);
      assert.ok(!s.clean && !s.splits.length && s.player.s < circuit.length * 0.3, spec.id);
    }
});

test("rivals run their own pace without waiting for a trailing player", () => {
  const stopped = new Session(0),
    running = new Session(0);
  // Keep both fields clear of avoidance manoeuvres and collisions.
  running.player.s = 140;
  stopped.player.s = -35;
  for (let i = 0; i < 60 * 9; i++) {
    stopped.tick({});
    running.tick({ gas: 1 });
  }
  assert.ok(running.player.s > 100);
  assert.deepEqual(
    stopped.rivals.map((r) => r.speed),
    running.rivals.map((r) => r.speed),
  );
  while (stopped.time < 370) stopped.tick({});
  assert.ok(stopped.rivals.every((r) => r.finished && r.s > 2 * length + 1));
});

test("manual recovery costs time and distance and invalidates only this lap", () => {
  const s = new Session(0);
  assert.equal(s.recover(), false);
  for (let i = 0; i < 301; i++) s.tick({ gas: true });
  const prev = s.player.s;
  assert.ok(s.recover());
  assert.equal(s.clean, false);
  assert.ok(s.player.s < prev && !s.player.speed && !s.player.heading);
  assert.ok(!s.recover());
  for (let i = 0; i < 80; i++) s.tick({ gas: true });
  assert.equal(s.player.speed, 0);
  while (!s.player.finished && s.time < 310) s.tick(lapInput(s.player, meridian));
  assert.ok(s.player.finished && s.lastLap.clean);
});

test("a standing lap is possible with only 10 Hz digital input changes", () => {
  for (const c of circuits)
    for (let index = 0; index < fleet.length; index++) {
      const session = new Session(index, "trial", true, c),
        p = session.player;
      let input;
      for (let frame = 0; frame < 12000 && !p.finished; frame++) {
        if (frame % 6 === 0) {
          const x = lapInput(p, c, 0.8, 0.62),
            target = x.steer - p.steer * 0.76;
          input = { gas: x.gas > 0.32, brake: x.brake > 0.27, left: target < -0.059, right: target > 0.059 };
        }
        session.tick(input);
      }
      assert.ok(p.finished && session.lastLap.clean, c.id);
    }
});

test("a rear impact slows the following car without invalidating lap progress", () => {
  const session = new Session(1);
  const p = session.player;
  const lead = session.rivals[0];
  p.offset = lead.offset;
  p.speed = 20;
  lead.s = 4.3;
  lead.speed = 4;
  session.tick({ gas: true });
  assert.ok(p.speed < lead.speed && p.s < lead.s);
  assert.ok(session.place > 1);
  assert.deepEqual(session.splits, []);
});

test("a pass on the next lap leaves space for a stationary vehicle even through a change of direction", () => {
  for (const [circuit, index, station, offset, heading = 0] of [
    [ridge, 5, 0.75, 0],
    [circuits[1], 2, 0.25, -3.45],
    [meridian, 0, 0.98, 3.21],
    [ridge, 0, 19 / 26, 0.426, -1.61],
    [meridian, 1, 6 / 26, 3, -1.17],
  ]) {
    const s = new Session(index, "race", true, circuit);
    const p = s.player;
    p.s = circuit.length * station;
    p.heading = heading;
    p.offset = offset;
    for (let i = 0; i < 60 * 340; i++) {
      s.tick({});
      assert.equal(p.impact, 0);
      if (s.rivals.every((r) => r.retired)) break;
    }
    assert.equal(p.s, circuit.length * station);
    assert.ok(s.rivals.every((r) => r.retired && r.finished));
    assert.equal(s.place, 1 + s.rivals.length);
    assert.deepEqual(s.splits, []);
  }
});

test("a physical collision over the lap seam never awards a lap or pushes through the reversing car", () => {
  for (const direction of [-1, 1]) {
    const s = new Session(1),
      p = s.player,
      r = s.rivals[0];
    const separation = p.halfLength + r.halfLength;
    p.offset = r.offset;
    p.s = 1;
    p.heading = direction < 0 ? Math.PI : 0;
    p.speed = direction < 0 ? 10 : -5;
    r.s = length + p.s - separation - 0.02;
    r.speed = 8;
    s.tick({});
    assert.ok(p.impact > 0 && Math.abs(p.speed) < 0.1 && r.speed < 0.1);
    assert.ok(raceGap(p.s, r.s, length) >= separation - 0.001);
    assert.ok(p.s < 1 && r.s < length);
    assert.deepEqual(s.splits, []);
  }
});

test("the chase camera stays inside both barriers through a spin, even on the hairpin", () => {
  for (const { road, length } of circuits)
    for (const s of [4, 44, 378, 1930, 2454.21, length - 3])
      for (const offset of [-7.35, 7.35])
        for (let a = -3.14; a < 3.14; a += 0.09) {
          const at = road(s, offset);
          const cam = chasePose(road, { s, offset, bike: false }, at, at.yaw - a, 10.87, 4.89, 0, 0.219);
          let station = s;
          for (let n = 0; n < 16; n++) {
            const p = road(station);
            station += ((cam.x - p.x) * p.dx + (cam.z - p.z) * p.dz) * 0.73;
          }
          const centre = road(station);
          assert.ok(Math.hypot(cam.x - centre.x, cam.z - centre.z) < RAIL - 0.25);
          assert.ok(cam.y > centre.y + 1 && Math.abs(cam.tilt) < Math.PI / 2);
        }
});

test("the car stops at the reverse limit and can drive forward again", () => {
  const p = driver(fleet[1]);
  for (let i = 0; i < 12 / step; i++) drive(p, { brake: true }, true);
  assert.equal(p.s, -65);
  assert.equal(p.speed, 0);
  for (let i = 0; i < 2 / step; i++) drive(p, { gas: true }, true);
  assert.ok(p.s > -65 && p.speed > 0);
});
function controller(axis = 0, buttons = {}) {
  return {
    mapping: "standard",
    index: 0,
    connected: true,
    axes: [axis, 0],
    buttons: Array.from({ length: 16 }, (_, i) => ({
      pressed: buttons[i] > 0.5,
      value: buttons[i] || 0,
    })),
  };
}

test("first-arrival timing handles braking, a stop, reversing and the partial final sample", () => {
  const lap = { clean: true, time: 0.785, samples: [0, 2, 4, 4, 3, 2, 5, 6].map((s) => [s, 0, 0, 0]) };
  const at = referenceClock(lap, 7);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, [a, b]);
  near(at(-2), 0);
  near(at(1), 0.05);
  near(at(4), 0.2);
  near(at(4.5), 0.5 + (0.1 * 2.5) / 3);
  near(at(6.5), 0.7425);
  near(at(7), 0.785);
  near(at(8), 0.785);
  near(at(1), 0.05);
  assert.equal(referenceClock(null, 7), null);
  assert.equal(referenceClock({ ...lap, clean: false }, 7), null);
  assert.equal(referenceClock({ ...lap, samples: [] }, 7), null);
});

test("a finish within one physics tick ranks the actual first crossing", () => {
  for (const lead of [0.12, 0.36]) {
    const game = new Session(0, "race", true, ridge);
    game.splits.push(85);
    game.time = 178;
    game.lapStart = 85;
    game.sectors = [30, 60];
    const end = 2 * ridge.length;
    Object.assign(game.player, { s: end - 0.24, speed: 30, offset: 3, gear: 3 });
    Object.assign(game.rivals[0], { s: end - lead, speed: 30, offset: -3 });
    game.tick({});
    assert.ok(game.player.finished > 178 && game.player.finished < 178 + step);
    assert.ok(game.rivals[0].finished > 178 && game.rivals[0].finished < 178 + step);
    assert.equal(game.place, lead < 0.24 ? 2 : 1);
    assert.equal(game.splits[1], game.lastLap.sectors[2]);
    assert.equal(game.time, game.splits[0] + game.splits[1]);
  }
});

test("a bounded replay keeps the whole field and never rewinds the live session", () => {
  const s = new Session(0);
  const movie = new Recording(s, 2);
  movie.record(s);
  for (let tick = 0; tick < 303; tick++) {
    s.tick({ gas: 1 });
    movie.record(s);
  }
  const before = JSON.stringify(s);
  assert.ok(Math.abs(movie.begin - 3.05) < 0.001);
  assert.equal(movie.end, s.time);
  const beginning = movie.at(-70).player.s;
  assert.ok(movie.at(4).player.s > beginning);
  const finish = movie.at(500);
  for (const [i, car] of [s.player, ...s.rivals].entries()) {
    const copy = i ? finish.rivals[i - 1] : finish.player;
    assert.notEqual(car, copy);
    for (const key of ["s", "offset", "gear", "revs", "speed", "heading", "wheel", "travel"])
      assert.ok(Math.abs(copy[key] - car[key]) < 0.001, key);
  }
  for (let i = 0; i < s.player.tyres.length; i++) {
    const tyre = finish.player.tyres[i];
    assert.ok(Math.abs(tyre.travel - s.player.tyres[i].travel) < 0.001);
    assert.ok(Math.abs(tyre.scrub - s.player.tyres[i].scrub) < 1e-6);
  }
  movie.at(4.1);
  assert.equal(JSON.stringify(s), before);
  assert.equal(movie.at(movie.begin).player.s, beginning);
});

test("a replay takes the short path across a spin, cuts across a recovery, and preserves the finish time", () => {
  const s = new Session(0, "trial");
  const movie = new Recording(s);
  s.player.heading = 3.1;
  movie.record(s);
  s.player.heading = -3.1;
  s.player.s = 0.52;
  s.time = 0.05;
  movie.record(s);
  assert.ok(Math.abs(movie.at(0.025).player.heading - Math.PI) < 1e-6);
  s.recover();
  s.time = 0.1;
  movie.record(s);
  assert.ok(movie.at(0.09).player.s > 0.51);
  assert.equal(movie.at(0.1).player.s, 0);
  s.player.s = 2;
  s.player.finished = s.time = 7 / 60;
  movie.record(s);
  assert.equal(movie.at(1).time, s.time);
  assert.equal(movie.at(1).player.s, 2);
});

test("trackside pictures and sound reverse correctly when seeking through a pass", () => {
  const scene = new Session(0, "trial", true, ridge);
  const camera = new PerspectiveCamera(50, 1.6, 0.1, 2000);
  function pose(s) {
    const p = scene.player;
    p.s = s;
    p.speed = 28;
    const hear = trackside(camera, scene, scene.circuit.road(s));
    return { location: camera.position.toArray(), aim: camera.quaternion.toArray(), heard: hear(p) };
  }
  const approach = pose(3),
    exit = pose(44);
  assert.deepEqual(exit.location, approach.location);
  assert.ok(approach.heard.ratio > 1 && exit.heard.ratio < 1);
  assert.ok(approach.heard.pan < -0.4 && exit.heard.pan > 0.4);
  assert.deepEqual(approach, pose(3));
  assert.notDeepEqual(pose(68).location, approach.location);
});

test("trackside lenses keep the driver in frame through spins, camera cuts and the timing line", () => {
  const lens = new PerspectiveCamera(50, 1.6, 0.077, 2100);
  const point = new Vector3();
  for (const circuit of circuits) {
    for (const [mode, index, aspect] of [
      ["race", 0, 19.5 / 9],
      ["trial", 5, 9 / 19.5],
    ]) {
      lens.aspect = aspect;
      const scene = new Session(index, mode, true, circuit);
      const p = scene.player;
      const position = (s, offset, heading, speed) => {
        Object.assign(p, { s, offset, heading, speed });
        const at = circuit.road(s, offset);
        const hear = trackside(lens, scene, at);
        lens.updateProjectionMatrix();
        lens.updateMatrixWorld();
        point.set(at.x, at.y + 0.86, at.z).project(lens);
        assert.ok(
          Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && Math.abs(point.z) < 1,
          `${circuit.id} lost ${p.spec.id} at ${s}, offset ${offset}`,
        );
        const { range, ratio, pan } = hear(p);
        assert.ok(range > 0 && Number.isFinite(range) && ratio > 0.7 && ratio < 1.5 && Math.abs(pan) <= 1);
      };
      for (let s = -60; s < circuit.length + 70; s += 6) {
        position(s, -6, 0, 68);
        position(s, 6, Math.PI, 26);
        position(s, 0, Math.PI / 2, 0);
      }
      position(0, 0, 0, 0);
      const start = lens.position.toArray();
      for (const s of [-0.04, circuit.length - 0.04, circuit.length * 2]) {
        position(s, 0, 0, 0);
        assert.deepEqual(start, lens.position.toArray());
      }
    }
  }
});

test("replay compares speed by distance right through the partial last sample and across laps", () => {
  const run = {
    laps: 2,
    circuit: { length: 10 },
    lapHistory: [
      { time: 0.5, sectors: [0.13, 0.33, 0.5] },
      { time: 0.45, sectors: [0.1, 0.36, 0.45] },
    ],
  };
  const best = { clean: true, time: 0.35, samples: [[0], [2], [5], [8]], speeds: [0, 250, 350, 450, 500] };
  const compare = replayTiming(run, best);
  assert.equal(compare(0.12999, 1).sector, 1);
  assert.equal(compare(0.13, 2).sector, 2);
  assert.equal(compare(0.33, 5).sector, 3);
  assert.equal(compare(0.35, 3.5).pace, 30);
  assert.equal(compare(0.44, 9).pace, 47.5);
  assert.ok(Math.abs(compare(0.44, 9).delta - 0.115) < 1e-8);
  assert.deepEqual(compare(0.5, 10), { lap: 2, sector: 1, delta: 0, pace: 0 });
  assert.equal(compare(0.6, 12).sector, 2);
  assert.equal(compare(0.85, 13.5).pace, compare(0.35, 3.5).pace);
  assert.equal(compare(0.95, 20).pace, 50);
  assert.equal(compare(0.95, 20).sector, 3);
});

test("paused replays can use a previous record without speeds or a new car with no times", () => {
  const run = { laps: 1, circuit: { length: 10 }, lapHistory: [], sectors: [0.13] };
  const old = { clean: true, time: 0.25, samples: [[0], [3], [9]] };
  for (const speeds of [undefined, [], [0, 200, NaN, 250]]) {
    const compare = replayTiming(run, { ...old, speeds });
    assert.deepEqual(compare(0.3, 10), { lap: 1, sector: 2, delta: 0.3 - 0.25, pace: null });
  }
  assert.equal(replayTiming(run, old)(0, -3).delta, null);
  assert.deepEqual(replayTiming(run, null)(0.1, 1), { lap: 1, sector: 1, delta: null, pace: null });
});

test("lap-by-lap splits compare to the incoming best, even if the last lap is invalid", () => {
  const s = new Session(1);
  const previous = { time: 110, sectors: [30, 75, 110], clean: true };
  const best = { time: 108, sectors: [30.25, 74, 108], clean: true };
  s.lapHistory = [best, { time: 107, sectors: [32, 77, 107], clean: false }];
  s.time = 215;
  const result = times(s, best, previous);
  assert.match(result, /New best lap!/);
  assert.match(result, /No record/);
  assert.match(result, /3:35.000/);
  assert.match(result, /\+0.250/);
  assert.match(result, /−1.250/);
  assert.equal(result.match(/data-improved/g).length, 3);
  assert.doesNotMatch(result, /data-film-start/);
  const trimmed = times(s, best, previous, 34);
  assert.deepEqual(
    Array.from(trimmed.matchAll(/data-film-start="([\d.]+)"/g), (m) => +m[1]),
    [74, 108, 140, 185],
  );
  assert.match(trimmed, /Replay lap 2, sector 2, 45.000 seconds/);
  assert.equal(times(s, best, previous, 0).match(/data-film-start/g).length, 6);
});

test("the finish sheet names the leader or the next vehicle and gives a gap", () => {
  const s = new Session(0, "race", true, ridge);
  s.player.finished = s.time = 230;
  s.rivals[0].s = 2 * ridge.length - 17.6;
  assert.match(times(s), /17.6 m ahead of <strong>Volvo 240/);
  s.rivals[0].finished = 229.862;
  assert.match(times(s), /0.138 s behind <strong>Volvo 240/);
});

test("both arcade firmware mappings use one edge per button press", () => {
  for (const [profile, start, view, down, up] of [
    ["menu", 0, 1, 12, 13],
    ["drive", 9, 8, 1, 2],
  ]) {
    const pad = (button) => controller(0, { [button]: 1 });
    const initial = sampleController(pad(start), null, "select");
    assert.equal(initial.action, "start");
    assert.equal(initial.profile, profile);
    const held = sampleController(pad(start), initial, "drive");
    assert.equal(held.action, undefined);
    const ready = sampleController(controller(), held, "drive");
    for (const [button, action] of [
      [view, "camera"],
      [down, "down"],
      [up, "up"],
      [start, "pause"],
    ]) {
      const event = sampleController(pad(button), ready, "drive");
      assert.equal(event.action, action);
      assert.equal(sampleController(pad(button), event, "drive").action, undefined);
    }
    assert.equal(sampleController(pad(view), ready, "pause").action, "select");
    assert.equal(sampleController(pad(start), ready, "pause").action, "resume");
    assert.equal(sampleController(pad(view), ready, "select").action, "event");
    assert.equal(sampleController(pad(3), ready, "pause").action, "review");
    assert.equal(sampleController(pad(start), ready, "replay").action, "transport");
    assert.equal(sampleController(pad(view), ready, "replay").action, "backToRace");
  }
  assert.equal(sampleController(null, null, "drive"), null);
  assert.equal(sampleController({ ...controller(), mapping: "" }, null, "drive"), null);
});

test("analog wheel has a neutral zone and the pedals can swap", () => {
  const atRest = sampleController(controller(0.175, { 7: 0.02 }), null, "select");
  assert.equal(atRest.input.steer, 0);
  assert.equal(atRest.input.gas, 0);
  const max = sampleController(controller(1, { 7: 1 }), atRest, "select");
  assert.equal(max.action, "next");
  assert.equal(max.input.gas, 1);
  assert.equal(sampleController(controller(0.85), max, "select").action, undefined);
  const input = sampleController(controller(0.6, { 6: 0.48 }), max, "drive", true).input;
  assert.equal(input.brake, 0);
  assert.ok(input.steer > 0.49 && input.steer < 0.51);
  assert.ok(input.gas > 0.4 && input.gas < 0.5);
  const half = driver(fleet[0]),
    full = driver(fleet[0]);
  for (let i = 0; i < 30; i++) {
    drive(half, input, true);
    drive(full, { gas: true, right: true }, true);
  }
  assert.ok(half.speed > 0 && half.speed < full.speed);
  assert.ok(half.steer > 0 && half.steer < full.steer);
});

test("only slipping treads mark the road, with no bridge dust or trails across resets", () => {
  const scene = new Scene();
  const fx = tyreEffects(scene, meridian);
  const [rubber, dust] = scene.children;
  const s = new Session(0, "trial", true, meridian);
  const p = s.player;
  const record = (position, offset, t) => {
    Object.assign(p, { s: position, offset, speed: 36 });
    s.time = t;
    fx.capture(s);
    fx.draw(t);
  };
  fx.reset(p.spec);
  record(0, 0, 0);
  record(1.8, 0, 0.05);
  assert.ok(!rubber.visible && !dust.visible);
  p.tyres[2].scrub = 1;
  record(3.6, 0, 0.1);
  record(5.4, 0, 0.15);
  assert.ok(rubber.visible && dust.visible);
  assert.equal(rubber.geometry.drawRange.count, 6);
  assert.ok(dust.geometry.drawRange.count >= 4);
  const samples = dust.geometry.attributes.deposit;
  for (let i = 0; i < dust.geometry.drawRange.count; i++) assert.equal(samples.getY(i), 0);
  fx.draw(0.01);
  assert.ok(!rubber.visible && !dust.visible);
  fx.draw(1.2);
  assert.ok(rubber.visible && !dust.visible);
  fx.draw(0.15);
  assert.ok(rubber.visible && dust.visible);
  s.recovery = 1.8;
  record(6, 0, 0.2);
  s.recovery = 0;
  record(7.8, -2, 0.25);
  assert.equal(rubber.geometry.drawRange.count, 6);
  fx.reset(p.spec);
  p.tyres[2].scrub = 0;
  record(1889, 7.4, 0);
  assert.ok(!dust.visible && !rubber.visible);
  record(188, 7.4, 1);
  assert.ok(dust.visible && !rubber.visible);
  assert.equal(dust.geometry.drawRange.count, 2);
  assert.ok(samples.getY(0) > 0.9 && samples.getY(1) > 0.9);
  assert.ok([rubber, dust].every((item) => item.geometry.attributes.position.array.every(Number.isFinite)));
});

test("one pair on loose ground brakes asymmetrically, with opposite yaw on the other side", () => {
  const flat = { id: "dry", road: () => ({ yaw: 0, slope: 0, bank: 0, bend: 0 }) };
  for (const spec of fleet.slice(0, 3)) {
    const stop = (offset) => {
      const p = driver(spec, 0, offset);
      p.speed = 30;
      p.gear = 3;
      for (let k = 0; k < 28; k++) drive(p, { brake: 1 }, false, flat);
      return p;
    };
    const right = stop(7.29),
      left = stop(-7.29),
      dry = stop(0);
    assert.equal(right.steer, 0);
    assert.equal(left.steer, 0);
    assert.ok(right.dirtLoad > 0.42 && right.dirtLoad <= 0.5);
    assert.ok(right.gritPan > 0.51 && left.gritPan < -0.51);
    assert.ok(right.heading < -0.03 && left.heading > 0.03);
    assert.ok(right.speed > dry.speed);
    assert.ok(Math.abs(right.speed - left.speed) < 1e-7);
    assert.equal(dry.heading, 0);
    assert.ok(right.tyres[1].travel < right.tyres[3].travel);
  }
});

test("a diagonal kerb strike loads one wheel and the outside tyre travels farther", () => {
  const p = driver(fleet[0], 8, 5.9);
  p.heading = 0.24;
  const t = contact(p, meridian);
  assert.equal(t.filter((w) => w.kerb > 0.9).length, 1);
  assert.ok(p.kerbPan > 0.5 && p.kerbLoad > 0.2 && p.kerbLoad < 0.28);
  const q = driver(fleet[0]);
  q.speed = 20;
  q.gear = 2;
  for (let i = 0; i < 33; i++) drive(q, { steer: 0.74 }, false, meridian);
  assert.ok(q.tyres[3].travel > q.tyres[1].travel);
  assert.ok(q.tyres[2].travel > q.tyres[0].travel);
});

test("wheel support uses the two real road triangles across a change in banking", () => {
  for (const circuit of circuits) {
    const count = ribbonSteps(circuit.length);
    const asphalt = sweep(
      circuit,
      new Scene(),
      new MeshLambertMaterial(),
      [
        [
          [-6.65, 0],
          [6.65, 0],
        ],
      ],
      { stations: count },
    );
    const {
      index,
      attributes: { position },
    } = asphalt.geometry;
    for (let i = 0; i < count; i += 23) {
      for (const side of [0, 3]) {
        const j = i * 6 + side;
        const center = new Vector3();
        for (let k = j; k < j + 3; k++)
          center.add(new Vector3().fromBufferAttribute(position, index.getX(k)));
        center.multiplyScalar(1 / 3);
        const s = ((i + (side === 0 ? 1 : 2) / 3) * circuit.length) / count;
        const h = treadHeight(circuit, s, 0, center.x, center.z);
        assert.ok(Math.abs(h - center.y) < 0.00008, [s, h, center.y]);
      }
    }
    asphalt.geometry.dispose();
    asphalt.material[0].dispose();
  }
});

test("a leaned bike loads both tyres and the car's independent hubs follow the kerb", () => {
  for (const spec of fleet) {
    const p = driver(spec, 2491.305, 6.19);
    p.heading = -0.28;
    const w = tyres(spec);
    const level = support(w, p, ridge);
    assert.ok(Number.isFinite(level.y));
    if (p.bike) {
      p.lean = 0.73;
      const leaning = support(w, p, ridge);
      assert.ok(leaning.y > level.y + 0.01);
    } else {
      assert.ok(w.some((t) => Math.abs(t.compression) > 0.004));
      assert.ok(w.every((t) => Math.abs(t.compression) < 0.07));
    }
  }
});

test("the concrete shoulder on both bridge spans stays dry on lap two and has no gravel effects", () => {
  const station = (capeDeck.start + capeDeck.end) * 0.5;
  for (const route of circuits) {
    const p = driver(fleet[0], station + route.length, 7.67);
    drive(p, {}, true, route);
    assert.equal(p.concrete, route === meridian);
    assert.equal(p.gravel, route !== meridian);
    assert.equal(p.curb, false);
  }
  assert.ok(bridgeDeck(meridian, station - meridian.length));
  for (const justOutside of [capeDeck.start - 1, capeDeck.end + 1])
    assert.ok(!bridgeDeck(meridian, justOutside));
});

test("terrain tiles keep every triangle even when the final tile is partial", () => {
  for (const [w, h] of [
    [9, 7],
    [48, 89],
    [137, 101],
  ]) {
    const land = new PlaneGeometry(1024, 820, w, h);
    const faces = () => {
      const list = [];
      for (let i = 0; i < land.index.count; i += 3) list.push(land.index.array.subarray(i, i + 3).join(","));
      return list.sort();
    };
    const before = faces();
    terrainRuns(land);
    assert.deepEqual(faces(), before);
    land.dispose();
  }
});

test("road runs continue through a spin, a rear-view pass and the timing line", () => {
  const lens = new PerspectiveCamera(62, 1.67, 0.08, 2100);
  const project = ({ x, y, z }) => new Vector3(x, y, z);
  for (const circuit of circuits) {
    const s = new Scene();
    const mesh = sweep(
      circuit,
      s,
      new MeshLambertMaterial(),
      [
        [
          [-6.65, 0],
          [6.65, 0],
        ],
      ],
      { spacing: 1.54 },
    );
    const geo = mesh.geometry;
    const rows = geo.index.count / 6;
    assert.ok(Array.isArray(mesh.material));
    for (const at of [1, 37, circuit.length * 0.48, circuit.length - 9]) {
      const v = circuit.road(at);
      lens.position.set(v.x, v.y + 1.71, v.z);
      for (const dir of [-1, 1, -1]) {
        lens.lookAt(v.x + dir * v.dx, v.y + dir * v.slope + 1.61, v.z + dir * v.dz);
        lens.updateMatrixWorld();
        geo.userData.select(lens);
        for (let gap = 3; gap < 500; gap += 3) {
          const look = circuit.wrap(at + gap * dir);
          const p = project(circuit.road(look)).project(lens);
          if (Math.abs(p.x) >= 1 || Math.abs(p.y) >= 1 || Math.abs(p.z) >= 1) continue;
          const index = Math.floor((look * rows) / circuit.length) * 6;
          assert.ok(
            geo.groups.some(({ start, count }) => index >= start && index < start + count),
            `${circuit.id} missing road ${dir * gap} m from ${at}`,
          );
        }
      }
    }
    geo.dispose();
    mesh.material[0].dispose();
  }
});

test("the three routes have unique lengths and the ridge has a steep left-right descent", () => {
  assert.deepEqual(
    circuits.map((c) => [c.id, Math.round(c.length)]),
    [
      ["ridge", 3602],
      ["hills", 4026],
      ["cape", 2655],
    ],
  );
  assert.ok(ridge.road(2436).bend < -0.023);
  assert.ok(ridge.road(2494).bend > 0.023);
  assert.ok(ridge.road(2494).slope < -0.15);
  assert.ok(ridge.road(2420).y - ridge.road(2557).y > 17);
  const a = new Session(0, "trial", true, ridge);
  const b = new Session(0, "trial", true, meridian);
  for (let i = 0; i < 300; i++) {
    a.tick({ gas: 1 });
    b.tick({ gas: 1 });
  }
  assert.ok(a.player.s < b.player.s);
});
test("the cabinet wheel follows the sloped rim past six o'clock and unwinds at both stops", () => {
  const deck = new Group(),
    rim = new Group();
  deck.add(rim);
  deck.rotation.set(-0.53, 0.29, 0.05);
  deck.scale.setScalar(0.001);
  rim.position.set(-12, 8, 86);
  deck.updateMatrixWorld();
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    const canvas = { getBoundingClientRect: () => ({ left: 17, top: 23, width, height }) };
    const cam = new PerspectiveCamera(44, width / height, 0.01, 6);
    cam.position.set(0.08, 0.33, 0.69);
    cam.lookAt(0, 0.14, 0.13);
    cam.updateMatrixWorld();
    const pt = (angle, radius = 120) => {
      const p = new Vector3(radius * Math.sin(angle), radius * Math.cos(angle), 0)
        .add(rim.position)
        .applyMatrix4(deck.matrixWorld)
        .project(cam);
      return { clientX: 17 + (width * (1 + p.x)) / 2, clientY: 23 + (height * (1 - p.y)) / 2 };
    };
    rim.rotation.z = 0;
    const turn = gripWheel(rim, cam, canvas, pt(3));
    assert.ok(Math.abs(turn(pt(-3)) - (Math.PI * 2 - 6) / 1.86) < 1e-7);
    rim.rotation.z = -0.52;
    rim.updateMatrixWorld();
    assert.equal(turn(pt(-1)), 1);
    assert.equal(turn(pt(-0.9)), 1);
    assert.ok(Math.abs(turn(pt(-1.3)) - (1 - 0.4 / 1.86)) < 1e-7);
    turn(pt(-3));
    assert.equal(turn(pt(1.34)), -1);
    assert.ok(turn(pt(1.5)) > -0.95);
    assert.equal(gripWheel(rim, cam, canvas, pt(0, 204)), undefined);
    rim.rotation.z = 0;
    const push = gripWheel(rim, cam, canvas, pt(0, 0));
    assert.ok(Math.abs(push(pt(Math.PI / 2, 62)) - 0.5) < 1e-6);
  }
});

test("screen-relative tilt axes work in portrait, inverted and both landscape directions", () => {
  const cases = [
    [0, [33, 0], [18, 0], [48, 0], [33, 13]],
    [90, [0, -33], [0, -18], [0, -48], [13, -33]],
    [180, [-33, 0], [-18, 0], [-48, 0], [-33, -13]],
    [270, [0, 33], [0, 18], [0, 48], [-13, 33]],
    [-90, [0, 33], [0, 18], [0, 48], [-13, 33]],
  ];
  for (const [angle, base, gas, brake, right] of cases) {
    const zero = orientation(...base, angle);
    const input = (v) => deflection(orientation(...v, angle), zero);
    assert.equal(input(base).pedal, 0);
    assert.ok(input(gas).pedal > 0.88);
    assert.ok(input(brake).pedal < -0.88);
    assert.ok(input(right).steer > 0.25);
    assert.ok(!input(right).pedal);
    assert.ok(!input(gas).steer);
    assert.ok(!input(brake).steer);
  }
  assert.equal(orientation(null, 0, 90), null);
  assert.equal(orientation(23, NaN, 0), null);
  assert.equal(orientation(12, 91, 0), null);
});
test("tilt dead band, calibration, sign and saturation", () => {
  const center = { pitch: 31, roll: 3 };
  const input = (roll, pitch) => deflection({ pitch, roll }, center);
  assert.ok(!input(1, 33).steer && !input(1, 33).pedal);
  assert.ok(input(-7, 29).steer < 0 && input(-7, 29).steer > -0.5);
  assert.ok(input(6, 20).pedal > 0.55 && input(6, 20).pedal < 0.7);
  assert.equal(input(-50, 0).steer, -1);
  assert.equal(input(4, -20).pedal, 1);
  assert.equal(input(4, 74).pedal, -1);
  assert.ok(!deflection({ pitch: -179, roll: 0 }, { pitch: 179, roll: 0 }).pedal);
});
test("a thumb can shift after holding a pedal and shift again without releasing it", () => {
  const point = (clientX, clientY, timeStamp) => ({ clientX, clientY, timeStamp });
  const flick = barShift(point(300, 730, 0), 844);
  assert.equal(flick(point(300, 630, 4400)), 1);
  assert.equal(flick(point(300, 605, 4520)), 0);
  assert.equal(flick(point(300, 701, 4630)), 0);
  assert.equal(flick(point(300, 730, 4650)), 0);
  assert.equal(flick(point(302, 650, 5250)), 1);
  assert.equal(flick(point(300, 731, 5320)), 0);
  assert.equal(flick(point(194, 728, 6314)), 0);
  assert.equal(flick(point(190, 801, 6420)), -1);
  assert.equal(flick(point(190, 730, 6640)), 0);
  assert.equal(flick(point(190, 710, 6690)), 0);
  assert.equal(flick(point(190, 657, 7620)), 0);
});
test("gear swipes ignore taps, horizontal drags and long touches on either side", () => {
  for (const x of [42, 340]) {
    const from = { clientX: x, clientY: 376, timeStamp: 200 };
    const drag = (dx, dy, dt = 137, height = 844) =>
      swipe(from, { clientX: x + dx, clientY: 376 + dy, timeStamp: 200 + dt }, height);
    assert.equal(drag(-3, -98), 1);
    assert.equal(drag(12, 85), -1);
    assert.equal(drag(1, -29), 0);
    assert.equal(drag(54, -70), 0);
    assert.equal(drag(0, 121, 930), 0);
    assert.equal(drag(0, 0), 0);
    assert.equal(drag(0, 36, 121, 360), -1);
  }
});

test("a model pinch keeps the detail under the fingers, bounds the pan and resets at 1×", () => {
  const view = { x: 0, y: 0, zoom: 1, width: 440, height: 240 };
  magnify(view, 2, [55, -24], [62, -20]);
  assert.equal(view.zoom, 2);
  assert.ok(Math.abs((55 - view.x * view.width) * view.zoom - 62) < 1e-7);
  assert.ok(Math.abs((-24 - view.y * view.height) * view.zoom + 20) < 1e-7);
  magnify(view, 10, [0, 0], [5000, -7000]);
  assert.equal(view.zoom, 4);
  assert.equal(view.x, -0.375);
  assert.equal(view.y, 0.375);
  magnify(view, 0.01);
  assert.equal(view.zoom, 1);
  assert.ok(!view.x && !view.y);
});

test("all seven showroom engines hit the limiter and settle to idle without travelling", () => {
  const plateaus = new Set();
  for (const spec of fleet) {
    const p = driver(spec);
    const idle = freeRev(p, false, 0);
    let peak = 0, cuts = 0;
    for (let n = 0; n < 120; ++n) {
      const rpm = freeRev(p, true, 1 / 60);
      peak = Math.max(peak, rpm);
      if (p.limiter) ++cuts;
    }
    assert.ok(cuts > 0 && cuts < 120 && peak > 4 * idle, spec.id);
    plateaus.add(peak);
    for (let n = 0; n < 200; ++n) freeRev(p, false, 1 / 50);
    assert.ok(freeRev(p, false, 0) <= idle + 1);
    assert.equal(p.speed, 0);
    assert.equal(p.travel, 0);
    assert.equal(p.limiter, false);
  }
  assert.equal(plateaus.size, 7);
});
