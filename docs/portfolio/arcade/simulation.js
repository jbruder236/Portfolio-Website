import { contact, tyres } from "./tyres.js";
import { angle, meridian, HALF_ROAD, RAIL, raceGap } from "./circuit.js";

// Vehicle identities and build descriptions come from the owner's inventory.
// Gearing, grip and engine response are tuned for the game. The optional
// automatic gearbox only changes gears. The driver controls both pedals.
export const fleet = [
  {
    id: "z31",
    year: 1986,
    make: "Nissan",
    name: "300ZX",
    detail: "Naturally aspirated · Manual",
    color: 0xb51923,
    kind: "coupe",
    thrust: 7.52,
    top: 218,
    gears: 5,
  },
  {
    id: "240",
    year: 1991,
    make: "Volvo",
    name: "240",
    detail: "Sedan · B230F naturally aspirated · Automatic",
    color: 0xc4ced0,
    kind: "sedan",
    thrust: 5.9,
    top: 181,
    gears: 4,
  },
  {
    id: "ranger",
    year: 1999,
    make: "Ford",
    name: "Ranger XLT",
    detail: "3.0-liter V6 · Automatic",
    color: 0x1d537b,
    kind: "pickup",
    thrust: 6.4,
    top: 173,
    gears: 4,
  },
  {
    id: "st4",
    year: 2001,
    make: "Ducati",
    name: "ST4",
    detail: "Sport touring",
    color: 0xc0171c,
    kind: "bike",
    thrust: 10.97,
    top: 245,
    gears: 6,
  },
  {
    id: "gs",
    year: 1984,
    make: "Suzuki",
    name: "GS1150ES",
    detail: "Sport",
    color: 0xc50f24,
    kind: "bike",
    thrust: 9.75,
    top: 226,
    gears: 5,
  },
  {
    id: "ktm",
    year: 2008,
    make: "KTM",
    name: "250 XCF-W",
    detail: "Enduro",
    color: 0xff6413,
    kind: "bike",
    thrust: 8.2,
    top: 154,
    gears: 6,
    trail: true,
  },
  {
    id: "klr",
    year: 2009,
    make: "Kawasaki",
    name: "KLR650",
    detail: "Dual sport",
    color: 0x1244af,
    kind: "bike",
    thrust: 7.7,
    top: 167,
    gears: 5,
    trail: true,
  },
];

export const step = 1 / 60;
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const slide = (v, target, max) => v + clamp(target - v, -max, max);
const sign = (x) => Math.sign(x) || 1;
const gearing = {
  4: [0.355, 0.598, 0.821, 1],
  5: [0.293, 0.477, 0.663, 0.836, 1],
  6: [0.262, 0.415, 0.573, 0.727, 0.871, 1],
};
const limit = (spec, gear) => (spec.top / 3.6) * gearing[spec.gears][gear - 1];

export function stopwatch(seconds) {
  const t = Math.round(seconds * 1000);
  return (
    Math.floor(t / 60000) +
    ":" +
    String(Math.floor(t / 1000) % 60).padStart(2, "0") +
    "." +
    String(t % 1000).padStart(3, "0")
  );
}
export function driver(spec, s = 0, offset = 0) {
  const bike = spec.kind === "bike";
  return {
    spec,
    asphaltGrip: chassis[spec.id][2] * 9.81,
    // Include the bumpers and mirrors of each body in its footprint.
    halfWidth: bike ? 0.422 : 0.982,
    halfLength: bike ? 1.14 : spec.kind === "pickup" ? 2.55 : spec.kind === "sedan" ? 2.48 : 2.3,
    bike,
    s,
    offset,
    speed: 0,
    across: 0,
    lateral: 0,
    yawRate: 0,
    travel: 0,
    wheel: 0,
    frontSlip: 0,
    rearSlip: 0,
    contact: false,
    cornering: 0,
    traction: 0,
    steer: 0,
    gear: 1,
    revs: 0.135,
    clutch: 0,
    shiftTime: 0,
    override: 0,
    lean: 0,
    slip: 0,
    brake: false,
    gas: false,
    tyres: tyres(spec),
    dirtLoad: 0,
    gritPan: 0,
    kerbPan: 0,
    kerbLoad: 0,
    gravel: false,
    concrete: false,
    impact: 0,
    curb: false,
    reverseHold: 0,
    heading: 0,
    finished: 0,
    acceleration: 0,
  };
}
export function changeGear(p, delta, byHand = true) {
  if (p.speed < 0 || p.shiftTime > 0 || p.finished) return false;
  const next = clamp(p.gear + delta, 1, p.spec.gears);
  if (next === p.gear || p.speed > limit(p.spec, next) * 1.1) return false;
  p.gear = next;
  p.shiftTime = p.bike ? 0.115 : 0.17;
  if (byHand) p.override = 2.4;
  return true;
}

// Right is positive. speed, lateral and yawRate live in the vehicle frame.
// Conversion to metres along and across the road happens only after solving
// tyre forces. No line, corner radius or target speed is fed to the wheel.
const chassis = {
  // wheelbase, static front weight, peak lateral g, steering response, load transfer
  z31: [2.52, 0.53, 1.13, 1.0, 0.177],
  240: [2.64, 0.54, 1.02, 0.91, 0.205],
  ranger: [3.08, 0.58, 0.94, 0.83, 0.236],
  st4: [1.43, 0.51, 1.23, 1.07, 0.28],
  gs: [1.54, 0.49, 1.12, 0.97, 0.27],
  ktm: [1.48, 0.48, 1.02, 1.08, 0.29],
  klr: [1.49, 0.48, 0.98, 0.94, 0.3],
};
const gravity = 9.81;
const dt = step / 2;

function powertrain(p, speed) {
  const { spec, gear } = p;
  const redline = limit(spec, gear);
  const fraction = speed / redline;
  p.limiter = fraction >= 1 && p.gas > 0;
  if (p.brake > 0) {
    if (p.reverseHold > 0.4) return -4.1 * p.brake;
    return -Math.min(Math.max(0, speed) / dt, p.brake * p.asphaltGrip * 0.96);
  }
  if (speed < 0) return Math.min(-speed / dt, 10 * p.gas);
  if (p.shiftTime > 0 || p.limiter) return 0;
  const torque = gear === 1 ? 1 : clamp(0.18 + 1.6 * fraction - 0.82 * fraction ** 2, 0.18, 1);
  return p.gas * spec.thrust * torque * (1 - (0.47 * speed) / (spec.top / 3.6));
}

// A smooth peak followed by sliding friction. Both axes draw from the
// same contact patch. Hard braking leaves very little grip for turning.
function tyre(slip, stiffness) {
  return Math.sin(1.47 * Math.atan(stiffness * slip));
}

// The input force is per axle. Solve the two sides independently, then
// average them. A bike has one patch per axle, with no left/right moment.
function friction(w, demand, normal, lateral, limit) {
  const load = normal * w.grip;
  const fx = clamp(demand, -limit * load, limit * load);
  const fy = lateral * load;
  const scale = Math.max(1, Math.hypot(fx, fy) / load);
  w.drive = fx / scale;
  w.side = fy / scale;
  w.saturation = (demand - w.drive) / load;
}

// The cars have rounded corners. A bike tapers to the tyres on each end.
function extent(p, along, across) {
  const corner = p.bike ? p.halfWidth : 0.16;
  return (p.halfLength - corner) * Math.abs(along) + (p.halfWidth - corner) * Math.abs(across) + corner;
}

function integrate(p, track, road) {
  const { bike, spec } = p;
  const [wheelbase, front, , response, height] = chassis[spec.id];
  const u = p.speed,
    v = p.lateral,
    w = p.yawRate,
    speed = Math.abs(u);
  const a = wheelbase * (1 - front),
    b = wheelbase * front;
  // A progressive steering rack gives fine centre adjustment on straights
  // and full mechanical lock at parking speeds, even in reverse.
  const rack = Math.atan(
    Math.min(
      bike ? 0.48 : 0.615,
      (wheelbase * (p.asphaltGrip * 1.55)) / (u * u + 12) + (bike ? 0.054 : 0.039),
    ),
  );
  const lock = p.steer * (0.69 + 0.31 * p.steer ** 2) * rack;
  p.wheel = lock;
  const grip = p.asphaltGrip;
  const demand = powertrain(p, u);
  const transfer = clamp(((height * p.traction) / gravity) * 0.5, -0.09, 0.1);
  const frontLoad = grip * (front - transfer);
  const rearLoad = grip - frontLoad;
  const braking = demand * u < 0;
  const bias = braking ? clamp(front - transfer + 0.095, 0.41, 0.86) : 0;
  const frontSlip = lock - Math.atan2(v + a * w, Math.max(5, u));
  const rearSlip = -Math.atan2(v - b * w, Math.max(5, u));
  const frontUse = tyre(frontSlip, response * 8.8);
  const rearUse = tyre(rearSlip, response * 11.7);
  const [rearRight, frontRight, rearLeft = rearRight, frontLeft = frontRight] = p.tyres;
  for (const wheel of p.tyres) {
    if (wheel.forward > 0) friction(wheel, demand * bias, frontLoad, frontUse, 0.97);
    else friction(wheel, demand * (1 - bias), rearLoad, rearUse, 0.98);
  }
  const driveF = (frontLeft.drive + frontRight.drive) * 0.5;
  const driveR = (rearLeft.drive + rearRight.drive) * 0.5;
  const fyF = (frontLeft.side + frontRight.side) * 0.5;
  const fyR = (rearLeft.side + rearRight.side) * 0.5;
  // Unequal longitudinal forces rotate the chassis. On a split surface
  // under braking the high-grip side tends to pull the nose toward it.
  const frontDiff =
    (frontLeft.drive - frontRight.drive) * Math.cos(lock) -
    (frontLeft.side - frontRight.side) * Math.sin(lock);
  const split = frontRight.across * 0.5 * (frontDiff + rearLeft.drive - rearRight.drive);
  p.traction += (driveF + driveR - p.traction) * 0.11;
  const projectedF = fyF * Math.cos(lock) + driveF * Math.sin(lock);
  const lateral = projectedF + fyR;
  const dynamic = clamp((u - 4) / 4, 0, 1);
  // Blend the no-slip bicycle solution in at walking pace where dividing
  // by forward speed is ill conditioned. Reverse follows the actual lock.
  const turn = (u * Math.tan(lock)) / wheelbase;
  const yawAcceleration =
    (a * projectedF - b * fyR + split) / (wheelbase ** 2 * (bike ? 0.29 : 0.275)) - w * (bike ? 1.32 : 1.0);
  p.yawRate = turn * (1 - dynamic) + (w + dt * yawAcceleration) * dynamic;
  const midRate = (p.yawRate + w) / 2;
  p.lateral = b * turn * (1 - dynamic) + (v + (lateral - u * midRate) * dt) * dynamic;
  const drag =
    speed > 0.05
      ? 0.23 +
        0.00072 * speed ** 2 +
        (p.gas || p.shiftTime ? 0 : 0.45 + 1.1 * p.revs) +
        p.dirtLoad * (Math.min(2.6, speed * (spec.trail ? 0.048 : 0.081)) + 0.51) +
        p.kerbLoad * 0.51 +
        (speed > limit(spec, p.gear) ? 5 : 0)
      : 0;
  const grade = speed > 0.1 ? gravity * track.slope * Math.cos(p.heading) : 0;
  const acceleration = driveF + driveR - dynamic * (fyF * Math.sin(lock) - v * midRate) - grade;
  let next = slide(u + acceleration * dt, 0, drag * dt);
  if (u * next < 0 || (Math.abs(next) < 0.12 && !demand)) next = 0;
  p.speed = clamp(next, -8.5, spec.top / 3.6);
  p.acceleration += (clamp((p.speed - u) / dt, -15, 13) - p.acceleration) * 0.115;
  p.cornering = dynamic * lateral + (1 - dynamic) * turn * u;
  p.frontSlip = dynamic * Math.abs(frontSlip);
  p.rearSlip = dynamic * Math.abs(rearSlip);
  // The outer wheels turn farther. Excess torque can also spin a rear
  // wheel or slow a braked tread. These readings drive the sound, tyre
  // marks and the rim rotations. They never feed a steering correction.
  p.slip = 0;
  for (const wheel of p.tyres) {
    const front = wheel.forward > 0;
    const sideways = front ? p.frontSlip : p.rearSlip;
    const across = v + wheel.forward * midRate;
    const along = p.speed - wheel.across * midRate;
    const rolling = front ? along * Math.cos(lock) + across * Math.sin(lock) : along;
    const overshoot = clamp(wheel.saturation, -1, 1);
    const spin = braking ? rolling * overshoot : overshoot * Math.min(10, 1.72 + speed * 0.45);
    wheel.spin += ((u >= 0 ? spin : 0) - wheel.spin) * 0.118;
    const rotation = rolling + wheel.spin;
    wheel.travel += (braking && rotation * rolling < 0 ? 0 : rotation) * dt;
    const scrub = clamp((sideways - 0.064) * 8, 0, 1);
    const slide = clamp((Math.abs(wheel.spin) / Math.max(5, speed) - 0.135) * 2.52, 0, 1);
    wheel.scrub = Math.max(scrub, slide);
    p.slip = Math.max(p.slip, wheel.scrub * (1 - wheel.gravel));
  }
  // Advance the world pose in the local tangent frame. Even when we're
  // sideways or the track turns underneath us, the heading stays inertial.
  const h = p.heading + midRate * dt * 0.5;
  const c = Math.cos(h),
    s = Math.sin(h);
  const along = (p.speed * c - p.lateral * s) * dt;
  const across = (p.speed * s + p.lateral * c) * dt;
  const ds = along / clamp(1 - track.bend * p.offset, 0.4, 1.6);
  const nextS = Math.max(-65, p.s + ds);
  const nextRoad = road(nextS);
  const yawDelta = angle(track.yaw, nextRoad.yaw);
  p.heading = angle(0, p.heading + midRate * dt + yawDelta);
  p.offset += across + 0.5 * along * yawDelta;
  p.s = nextS;
  p.travel += p.speed * dt;
  if (p.s === -65 && ds < 0) p.speed = 0;
  p.across = Math.sin(p.heading) * p.speed + Math.cos(p.heading) * p.lateral;
  // The projected width grows when the car is sideways. Keep the heading
  // at impact. Scraping a rail costs speed, it never guides you round it.
  const boundary = RAIL - 0.056 - extent(p, Math.sin(p.heading), Math.cos(p.heading));
  if (Math.abs(p.offset) > boundary) {
    const normal = sign(p.offset);
    const hit = Math.max(0, p.across * normal);
    p.offset = normal * (boundary - 0.012);
    p.impact = Math.max(p.impact, clamp(hit * 0.16, 0.08, 1));
    const tangent = p.speed * Math.cos(p.heading) - p.lateral * Math.sin(p.heading);
    const keep = Math.max(0.28, 0.97 - 0.051 * hit);
    p.across = -normal * hit * 0.16;
    p.speed = tangent * keep * Math.cos(p.heading) + p.across * Math.sin(p.heading);
    p.lateral = p.across * Math.cos(p.heading) - tangent * keep * Math.sin(p.heading);
    p.yawRate *= 0.38;
    p.contact = true;
  }
  return nextRoad;
}

function controls(p, keys) {
  p.gas = clamp(Number(keys.gas) || 0, 0, 1);
  p.brake = clamp(Number(keys.brake) || 0, 0, 1);
  const digital = keys.left || keys.right;
  const request = digital ? Number(!!keys.right) - Number(!!keys.left) : clamp(keys.steer || 0, -1, 1);
  const unwind = p.steer * request < 0 || Math.abs(p.steer) > Math.abs(request);
  p.steer = slide(p.steer, request, step * (unwind ? 5.55 : digital ? 2.45 : 6.9));
}

// The clutch stays disengaged during the lights. Pedal and steering input
// are live in the gauges, the sound and the wheels before the clock starts.
export function grid(p, keys) {
  controls(p, keys);
  p.wheel = p.steer * (0.69 + 0.31 * p.steer ** 2) * Math.atan(p.bike ? 0.48 : 0.615);
  const target = 0.135 + 0.894 * p.gas;
  p.revs += (target - p.revs) * (p.gas ? (p.bike ? 0.138 : 0.094) : 0.065);
  p.limiter = p.revs >= 1;
  p.clutch = Math.max(0, p.revs - 0.135);
}

export function drive(p, keys, auto, circuit = meridian) {
  const { road } = circuit;
  const { spec } = p;
  controls(p, keys);
  p.override = Math.max(0, p.override - step);
  p.shiftTime = Math.max(0, p.shiftTime - step);
  p.impact = Math.max(0, p.impact - 2.8 * step);
  p.contact = false;
  if (auto && !p.override) {
    if (p.speed > limit(spec, p.gear) * 0.969) changeGear(p, 1, false);
    else if (p.gear > 1 && p.speed < limit(spec, p.gear - 1) * 0.78) changeGear(p, -1, false);
  }
  const start = road(p.s);
  contact(p, circuit, start);
  if (p.brake > 0 && p.speed <= 0.01) p.reverseHold += step;
  else p.reverseHold = 0;
  if (p.reverseHold > 0.4) p.gear = 1;
  const next = integrate(p, start, road);
  contact(p, circuit, next);
  integrate(p, next, road);
  const revs = 0.135 + (0.865 * Math.abs(p.speed)) / (p.speed < 0 ? 9 : limit(spec, p.gear));
  p.clutch = Math.max(0, p.clutch - step * (p.bike ? 1.57 : 1.024));
  p.revs += (clamp(Math.max(revs, 0.135 + p.clutch), 0.135, 1.02) - p.revs) * (p.shiftTime > 0 ? 0.19 : 0.43);
  const lean = p.bike ? Math.atan(p.cornering / gravity) : (-0.052 * p.cornering) / gravity;
  p.lean += (lean - p.lean) * (p.bike ? 0.109 : 0.083);
}

// A few seconds before a pass, reserve room on the side the other driver
// already occupies. Every driver can still brake and turn independently.
function passingRoom(r, i, field, player, length, offset) {
  const edge = 6.06;
  let left = -edge,
    right = edge;
  const gap = raceGap(player.s, r.s, length);
  const approach = Math.max(0, sign(gap) * (r.speed - player.speed * Math.cos(player.heading)));
  const passing = Math.abs(gap) < 22 + approach * 1.21;
  const width = extent(player, Math.sin(player.heading), Math.cos(player.heading));
  for (const [j, other] of field.entries()) {
    if (j === i || other.retired) continue;
    const ahead = raceGap(other.s, r.s, length);
    const reach = 12 + Math.max(0, sign(ahead) * (r.speed - other.speed)) * 1.28;
    const clearance = r.halfWidth + other.halfWidth + 0.32;
    if (Math.abs(ahead) < reach) {
      if (j > i) right = Math.min(right, other.offset - clearance);
      else left = Math.max(left, other.offset + clearance);
    }
    if (passing && Math.abs(ahead) < 36) {
      // Reserve the next lane early, but don't use a distant car's
      // current position to force its neighbour back into traffic.
      const room = other.halfWidth + width + 0.31;
      if (j > i && other.passSide === -1) right = Math.min(right, player.offset - room - clearance);
      if (j < i && other.passSide === 1) left = Math.max(left, player.offset + room + clearance);
    }
  }
  // Commit to a side on approach. Re-choosing at the apex can steer
  // straight through a slower vehicle as the racing line crosses it.
  if (passing) {
    const room = r.halfWidth + width + 0.31;
    const a = player.offset - room,
      b = player.offset + room;
    // Other rivals can yield sideways. The edge cannot. Pick the open
    // side of a spun vehicle even if the next lane has to make room.
    if (a < -edge) r.passSide = 1;
    else if (b > edge) r.passSide = -1;
    else if (!r.passSide && a < left && b <= right) r.passSide = 1;
    else if (!r.passSide && b > right && a >= left) r.passSide = -1;
    else if (!r.passSide) r.passSide = sign(r.offset - player.offset);
    else if ((player.offset - r.offset) * r.passSide > room) r.passSide *= -1;
    offset = r.passSide < 0 ? Math.min(offset, a) : Math.max(offset, b);
  } else r.passSide = 0;
  return clamp(clamp(offset, left, right), -edge, edge);
}
// Set the class and handicap at the grid, once. Neither race position nor
// the distance to the player influences anybody's pace after the start.
function competitor(spec, i, player, circuit) {
  const r = driver(spec, 7 + i * 6, [-3.5, 0, 3.5][i]);
  // Bring slower entries within a quarter of the gap to the player's class.
  const match = (value, ref) => ref - 0.25 * Math.max(0, ref - value);
  const grip = match(r.asphaltGrip, player.asphaltGrip);
  const pace =
    [0.793, 0.816, 0.83][i] +
    0.1 * (player.asphaltGrip / gravity - 1) +
    (player.bike ? 0.015 : 0) -
    (circuit === meridian ? 0.016 : 0);
  r.setup = {
    pace,
    grip,
    top: match(spec.top, player.spec.top) / 3.6,
    thrust: Math.min(match(spec.thrust, player.spec.thrust), grip * 0.57),
  };
  return r;
}
function advanceRival(r, i, player, { road, safeSpeed, length }, field) {
  // Keep rolling clear of the line. Retire beyond the draw distance,
  // before a second pass of the same finished opponent becomes possible.
  if (r.finished && r.s - length * 2 > 275) {
    r.retired = true;
    return;
  }
  const { pace, grip, top, thrust } = r.setup;
  const target = Math.min(r.finished ? 21 : top * 0.97, safeSpeed(r.s + 8 - 2 * i, grip) * pace);
  const before = r.speed;
  const acceleration = thrust * (0.84 - (0.45 * r.speed) / top) - 0.00055 * r.speed ** 2;
  r.speed = slide(before, target, step * (before < target ? Math.max(0.21, acceleration) : grip * 0.86));
  r.brake = r.speed < before - 0.04;
  r.acceleration += (clamp((r.speed - before) / step, -12, 10) - r.acceleration) * 0.19;
  r.shiftTime = Math.max(0, r.shiftTime - step);
  if (r.speed > limit(r.spec, r.gear) * 0.985) changeGear(r, 1, false);
  else if (r.gear > 1 && r.speed < limit(r.spec, r.gear - 1) * 0.786) changeGear(r, -1, false);
  r.revs += (clamp(0.135 + (0.865 * r.speed) / limit(r.spec, r.gear), 0.135, 1) - r.revs) * 0.19;
  const line = road(r.s + 6);
  const turn = line.bend;
  const apex = clamp(turn * 112, -2.4, 2.4);
  const approach = clamp(road(r.s + 44).bend * 95, -1.85, 1.85);
  const lane = [-3.25, 0, 3.25][i];
  const offset = passingRoom(
    r,
    i,
    field,
    player,
    length,
    lane + clamp(0.66 * apex - 0.49 * approach, -1.17, 1.17),
  );
  const was = r.offset;
  r.offset = slide(r.offset, offset, step * clamp(r.speed * 0.192, 0.26, 4.25));
  r.heading += (Math.atan2((r.offset - was) / step, Math.max(10, r.speed)) - r.heading) * 0.11;
  r.lean +=
    ((r.bike ? Math.atan((turn * r.speed ** 2) / gravity) : (-0.05 * turn * r.speed ** 2) / grip) - r.lean) *
    0.077;
  r.wheel = Math.atan(turn * chassis[r.spec.id][0]);
  r.s += (r.speed * step) / clamp(1 - turn * r.offset, 0.81, 1.2);
  r.travel += r.speed * step;
}

// The hill circuits put the three cars head to head or grid the four
// bikes. Keep the original mixed field and records on Cape Meridian.
export function opponents(index, circuit) {
  if (circuit === meridian) return [1, 3, 5].map((n) => fleet[(index + n) % fleet.length]);
  const player = fleet[index];
  return fleet.filter((v) => v !== player && (v.kind === "bike") === (player.kind === "bike"));
}
// Interpolate at a physical timing line, including when two drivers
// cross it in the same simulation step.
function crossing(before, after, line, now) {
  if (before >= line || after <= before) return now;
  return now - step * clamp((after - line) / (after - before), 0, 1);
}

function lapSample(p, s, offset, lean, heading, origin, age) {
  const f = clamp(1 - age / step, 0, 1);
  return [
    s + (p.s - s) * f - origin,
    offset + (p.offset - offset) * f,
    lean + (p.lean - lean) * f,
    heading + angle(heading, p.heading) * f,
  ].map((v) => Math.round(v * 1000) / 1000);
}

export class Session {
  constructor(index, mode = "race", auto = true, circuit = meridian) {
    this.circuit = circuit;
    this.player = driver(fleet[index]);
    this.rivals =
      mode === "race"
        ? opponents(index, circuit).map((spec, i) => competitor(spec, i, this.player, circuit))
        : [];
    this.mode = mode;
    this.laps = this.rivals.length ? 2 : 1;
    this.auto = auto;
    this.time = 0;
    this.lapStart = 0;
    this.splits = [];
    this.lapHistory = [];
    this.sectors = [];
    this.lastSector = null;
    this.clean = true;
    this.recovery = 0;
    this.place = this.rivals.length + 1;
    this.samples = [];
    this.speeds = [];
    this.replay = null;
  }
  recover() {
    const p = this.player;
    if (!this.time || this.recovery || p.finished) return false;
    // Never gain distance with a reset. Leave space for passing traffic.
    const s = Math.max(this.splits.length * this.circuit.length, p.s - 5);
    Object.assign(p, driver(p.spec, Math.min(s, p.s), 0));
    this.recovery = 1.8;
    this.clean = false;
    return true;
  }
  tick(input) {
    const p = this.player;
    if (p.finished) return;
    const { s: before, offset, lean, heading, speed } = p;
    this.time += step;
    const { length } = this.circuit;
    if (this.recovery > 0) {
      this.recovery = Math.max(0, this.recovery - step);
      if (!this.recovery) {
        const lanes = [0, -3.8, 3.8, -5.2, 5.2];
        p.offset =
          lanes.find(
            (x) =>
              !this.rivals.some((r) => Math.abs(raceGap(r.s, p.s, length)) < 6 && Math.abs(x - r.offset) < 2),
          ) ?? 0;
      }
    } else {
      drive(p, input, this.auto, this.circuit);
      if (p.contact || Math.abs(p.offset) > HALF_ROAD + (p.bike ? 0.8 : 1.38)) this.clean = false;
    }
    const end = length * this.laps;
    this.rivals.forEach((r, i) => {
      const last = r.s;
      advanceRival(r, i, p, this.circuit, this.rivals);
      if (r.s >= end && !r.finished) r.finished = crossing(last, r.s, end, this.time);
      const gap = raceGap(r.s, p.s, length);
      const sn = Math.sin(p.heading),
        cs = Math.cos(p.heading);
      const clearance = extent(p, sn, cs) + r.halfWidth;
      const overlap = clearance - Math.abs(p.offset - r.offset);
      const separation = extent(p, cs, sn) + r.halfLength;
      if (this.recovery || overlap <= 0 || Math.abs(gap) > separation || r.retired) return;
      if (Math.abs(gap) > separation - 1.16 && overlap > 0.28) {
        // Compare velocity along the road, including when reversing,
        // facing back through a turn or meeting traffic a lap ahead.
        const along = p.speed * cs - p.lateral * sn;
        p.impact = Math.max(p.impact, clamp(Math.abs(along - r.speed) * 0.061, 0, 0.89));
        const change = gap > 0 ? Math.min(0, r.speed * 0.98 - along) : Math.max(0, -along);
        p.speed += cs * change;
        p.lateral -= sn * change;
        if (gap > 0) {
          p.s = Math.max(-65, p.s + gap - separation);
        } else {
          r.speed = clamp(along * 0.995, 0, r.speed);
          r.s -= gap + separation;
        }
      } else {
        p.across = sign(p.offset - r.offset) * Math.max(2, Math.abs(p.across) * 0.53);
        p.lateral += p.across * Math.cos(p.heading);
        const edge = RAIL - extent(p, sn, cs) - 0.056;
        p.offset = clamp(p.offset + sign(p.across) * overlap, -edge, edge);
        p.impact = 0.47;
      }
    });
    const origin = this.splits.length * length;
    const finish = origin + length;
    const complete = p.s >= finish;
    const lapEnd = complete ? crossing(before, p.s, finish, this.time) : this.time;
    const elapsed = lapEnd - this.lapStart;
    const sector = this.sectors.length + 1;
    const line = origin + (this.circuit.gates[sector - 1]?.[0] ?? length);
    if (p.s >= line) {
      const time = crossing(before, p.s, line, this.time);
      this.lastSector = { sector, elapsed: time - this.lapStart, time, clean: this.clean };
      this.sectors.push(this.lastSector.elapsed);
    }
    // Store each 100 ms reading at its actual position, including
    // the first sample of a flying lap.
    // Velocity in tenths of a metre per second, at each ghost sample
    // and at the exact finish. A separate channel keeps older ghosts valid.
    const paceAt = (t) =>
      Math.round(10 * (p.speed + (speed - p.speed) * clamp((this.time - t) / step, 0, 1)));
    const next = this.lapStart + this.samples.length / 10;
    if (lapEnd + 1e-7 >= next) {
      this.samples.push(lapSample(p, before, offset, lean, heading, origin, this.time - next));
      this.speeds.push(paceAt(next));
    }
    if (complete) {
      this.lastLap = this.replay = {
        time: elapsed,
        samples: this.samples,
        speeds: [...this.speeds, paceAt(lapEnd)],
        sectors: this.sectors,
        clean: this.clean,
      };
      this.sectors = [];
      this.speeds = [];
      this.clean = true;
      this.lapHistory.push({ time: elapsed, sectors: this.lastLap.sectors, clean: this.lastLap.clean });
      this.splits.push(elapsed);
      this.lapStart = lapEnd;
      if (this.splits.length === this.laps) {
        p.finished = this.time = lapEnd;
        this.samples = [];
      } else {
        this.samples = [lapSample(p, before, offset, lean, heading, finish, this.time - lapEnd)];
        this.speeds.push(paceAt(lapEnd));
      }
    }
    this.place =
      1 +
      this.rivals.filter((r) =>
        p.finished ? r.finished && r.finished < p.finished : r.finished || r.s > p.s,
      ).length;
  }
}
