import { meridian, HALF_ROAD, RAIL } from "./circuit.js";

// Vehicle identities and build descriptions come from the owner's inventory.
// Performance, gearing, liveries and engine sound are arcade tuning, not
// factory data. Shift assist can operate the virtual gearbox on any entry.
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
    grip: 18,
    top: 218,
    gears: 5,
    voice: 3,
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
    grip: 16.8,
    top: 181,
    gears: 4,
    voice: 2,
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
    grip: 15.3,
    top: 173,
    gears: 4,
    voice: 3,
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
    grip: 20.5,
    top: 245,
    gears: 6,
    voice: 1.4,
  },
  {
    id: "gs",
    year: 1984,
    make: "Suzuki",
    name: "GS1150ES",
    detail: "Sport",
    color: 0x21447d,
    kind: "bike",
    thrust: 9.75,
    grip: 18.7,
    top: 226,
    gears: 5,
    voice: 2.6,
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
    grip: 19.7,
    top: 154,
    gears: 6,
    voice: 1,
    trail: true,
  },
  {
    id: "klr",
    year: 2009,
    make: "Kawasaki",
    name: "KLR650",
    detail: "Dual sport",
    color: 0x4a8b35,
    kind: "bike",
    thrust: 7.7,
    grip: 18.3,
    top: 167,
    gears: 5,
    voice: 1,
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
    bike,
    s,
    offset,
    speed: 0,
    across: 0,
    steer: 0,
    gear: 1,
    revs: 0.135,
    shiftTime: 0,
    override: 0,
    lean: 0,
    slip: 0,
    brake: false,
    gas: false,
    gravel: false,
    impact: 0,
    curb: false,
    reverseHold: 0,
    heading: 0,
    finished: 0,
    acceleration: 0,
    warning: false,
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

export function drive(p, keys, auto, { road, safeSpeed } = meridian) {
  const spec = p.spec,
    track = road(p.s);
  const old = p.speed,
    abs = Math.abs(old);
  p.gas = clamp(Number(keys.gas) || 0, 0, 1);
  p.brake = clamp(Number(keys.brake) || 0, 0, 1);
  p.override = Math.max(0, p.override - step);
  p.shiftTime = Math.max(0, p.shiftTime - step);
  p.impact = Math.max(0, p.impact - 2.8 * step);
  if (auto && !p.override) {
    if (p.speed > limit(spec, p.gear) * 0.965) changeGear(p, 1, false);
    else if (p.gear > 1 && p.speed < limit(spec, p.gear - 1) * 0.78) changeGear(p, -1, false);
  }
  const redline = limit(spec, p.gear);
  const shoulder = Math.abs(p.offset) + (p.bike ? 0.12 : 0.71) - HALF_ROAD;
  p.gravel = shoulder > 0.69;
  p.curb = shoulder > 0 && !p.gravel;
  let a = 0;
  if (p.gas && !p.brake) {
    p.reverseHold = 0;
    if (old < 0) a = 15 * p.gas;
    else if (!p.shiftTime && old < redline) {
      const power = clamp(0.49 + (0.96 * old) / redline, 0.4, 1);
      a = p.gas * spec.thrust * (p.gear === 1 ? 1 : power) * (1 - (0.44 * old) / (spec.top / 3.6));
    }
  } else if (p.brake) {
    if (old > 0.01) a = -Math.min(old / step, 16.4 * p.brake);
    else {
      p.reverseHold += step;
      if (p.reverseHold > 0.32) {
        p.gear = 1;
        a = -4.7 * p.brake;
      }
    }
  } else p.reverseHold = 0;
  // Coasting drag, gradients and loose shoulders. Trail bikes can recover
  // from a trip onto the grass with a smaller speed penalty.
  if (abs > 0.1) {
    a -= sign(old) * (0.39 + abs * abs * 0.00064 + (!p.gas ? 1 : 0));
    a -= track.slope * 9.8;
    if (p.gravel) a -= sign(old) * abs * (spec.trail ? 0.18 : 0.42);
    if (p.curb) a -= sign(old) * 0.67;
    if (abs > redline) a -= sign(old) * 7;
  }
  p.speed = clamp(old + a * step, -8.5, spec.top / 3.6);
  if ((!p.gas && !p.brake && abs < 0.12) || (old > 0 && p.speed < 0) || (old < 0 && p.speed > 0)) p.speed = 0;
  p.acceleration = slide(p.acceleration, (p.speed - old) / step, 1.4);
  p.revs = clamp(0.135 + (0.865 * Math.abs(p.speed)) / (p.speed < 0 ? 9 : redline), 0.135, 1.02);
  // Steering targets a slip angle. A small amount of self-alignment keeps
  // keyboard taps useful on straights. Cornering consumes a limited grip
  // budget, so a fast entry pushes the car to the outside of a turn.
  p.steer = slide(
    p.steer,
    keys.left || keys.right ? Number(!!keys.right) - Number(!!keys.left) : clamp(keys.steer || 0, -1, 1),
    step * (keys.left || keys.right ? 4.4 : 6.9),
  );
  const load = p.speed * p.speed * track.bend;
  const grip = spec.grip * (p.gravel ? (spec.trail ? 0.91 : 0.66) : 1) * (1 - 0.14 * p.brake);
  const target = p.steer * clamp(p.speed * 0.65, -5.6, p.bike ? 11.9 : 11.2);
  const desired = (target - p.across) * 4.85 + load * 0.51;
  const force = clamp(desired, -grip, grip);
  p.across = clamp(p.across + (force - load) * step, -abs * 0.63, abs * 0.63);
  p.across = clamp(p.across, -15, 15);
  p.offset += p.across * step;
  const boundary = RAIL - (p.bike ? 0.43 : 1.09);
  if (Math.abs(p.offset) >= boundary) {
    p.offset = sign(p.offset) * (boundary - 0.035);
    if (Math.abs(p.across) > 1.2) {
      p.speed *= 0.71;
      p.impact = 1;
    }
    p.across = -sign(p.offset) * Math.max(0.7, Math.abs(p.across) * 0.4);
  }
  p.slip = clamp((Math.abs(desired) - grip * 0.86) * 0.057, 0, 1);
  const sideforce = clamp((force + 0.22 * load) / spec.grip, -1, 1);
  p.lean += ((p.bike ? 0.71 : -0.052) * sideforce * clamp(abs / 11, 0, 1) - p.lean) * 0.092;
  p.heading = clamp(p.across / Math.max(17, abs), -0.36, 0.36) + p.steer * 0.049;
  const forward = Math.sqrt(Math.max(0, p.speed * p.speed - p.across * p.across)) * sign(p.speed);
  p.s = Math.max(-65, p.s + (forward * step) / clamp(1 - track.bend * p.offset, 0.76, 1.2));
  if (p.s === -65 && p.speed < 0) p.speed = 0;
  p.warning = p.speed > safeSpeed(p.s + Math.max(4, abs * 0.58), spec.grip) * 1.015;
}

function advanceRival(r, i, player, { road, safeSpeed }) {
  // Keep moving beyond the flag instead of parking on the finish line.
  if (r.finished) {
    r.speed = slide(r.speed, 12, step * 7);
    r.s += r.speed * step;
    return;
  }
  const turn = road(r.s + 14).bend;
  // Group the field by the chosen vehicle's performance. A slower car
  // should be able to win with a clean drive, even against a faster bike.
  const pace = clamp(0.776 + i * 0.046 + (player.s - r.s) * 0.00094, 0.635, 0.998);
  const grip = Math.min(r.spec.grip, player.spec.grip * 1.01);
  const target = Math.min(r.spec.top * 0.264, player.spec.top * 0.271, safeSpeed(r.s + 7, grip)) * pace;
  const before = r.speed;
  const thrust = Math.min(r.spec.thrust, player.spec.thrust * 1.074);
  r.speed = slide(r.speed, target, step * (r.speed < target ? thrust * 0.76 : 12));
  r.brake = r.speed < before - 0.04;
  const lane = [-3.7, 0, 3.7][i];
  let offset = lane + Math.sin(r.s * 0.027 + i) * 0.46 + clamp(turn * 50, -0.64, 0.64);
  if (Math.abs(r.s - player.s) < 15 && Math.abs(offset - player.offset) < 2.1) {
    offset += offset < player.offset ? -2.05 : 2.05;
  }
  const was = r.offset;
  r.offset = slide(r.offset, clamp(offset, -5.44, 5.44), step * clamp(r.speed * 0.23, 0.2, 3.8));
  r.heading = (r.offset - was) / step / Math.max(28, r.speed);
  r.lean = clamp((turn * r.speed * r.speed) / 19, -1, 1) * (r.bike ? 0.67 : -0.05);
  r.s += r.speed * step;
}

// The hill circuits put the three cars head to head or grid the four
// bikes. Keep the original mixed field and records on Cape Meridian.
export function opponents(index, circuit) {
  if (circuit === meridian) return [1, 3, 5].map((n) => fleet[(index + n) % fleet.length]);
  const player = fleet[index];
  return fleet.filter((v) => v !== player && (v.kind === "bike") === (player.kind === "bike"));
}
export class Session {
  constructor(index, mode = "race", auto = true, circuit = meridian) {
    this.circuit = circuit;
    this.player = driver(fleet[index]);
    this.rivals =
      mode === "race"
        ? opponents(index, circuit).map((spec, i) => driver(spec, 7 + i * 6, [-3.5, 0, 3.5][i]))
        : [];
    this.mode = mode;
    this.laps = this.rivals.length ? 2 : 1;
    this.auto = auto;
    this.time = 0;
    this.lapStart = 0;
    this.splits = [];
    this.place = this.rivals.length + 1;
    this.samples = [];
    this.replay = null;
  }
  tick(input) {
    const p = this.player;
    if (p.finished) return;
    this.time += step;
    const { length } = this.circuit;
    drive(p, input, this.auto, this.circuit);
    const end = length * this.laps;
    this.rivals.forEach((r, i) => {
      advanceRival(r, i, p, this.circuit);
      if (r.s >= end && !r.finished) r.finished = this.time;
      const gap = r.s - p.s;
      const clearance = (p.bike ? 0.33 : 0.92) + (r.bike ? 0.33 : 0.92);
      const overlap = clearance - Math.abs(p.offset - r.offset);
      const span = (p.bike ? 1 : 2.17) + (r.bike ? 1 : 2.17);
      if (overlap <= 0 || Math.abs(gap) > span || r.finished) return;
      if (Math.abs(gap) > span - 0.63 && overlap > 0.34) {
        if (gap > 0) {
          p.speed = Math.min(p.speed, r.speed * 0.98);
          p.s = r.s - span;
        } else {
          r.speed = Math.min(r.speed, p.speed * 0.995);
          r.s = p.s - span;
        }
      } else {
        p.across = sign(p.offset - r.offset) * Math.max(2, Math.abs(p.across) * 0.53);
        p.offset = clamp(p.offset + sign(p.across) * overlap, -8.8, 8.8);
        p.impact = 0.47;
      }
    });
    this.place = 1 + this.rivals.filter((r) => r.s > p.s || r.finished).length;
    const elapsed = this.time - this.lapStart;
    if (elapsed >= this.samples.length / 10) {
      // Millimetres and milliradians preserve a smooth ghost while keeping
      // all fourteen possible lap records comfortably inside local storage.
      this.samples.push(
        [p.s - this.splits.length * length, p.offset, p.lean, p.heading].map(
          (v) => Math.round(v * 1000) / 1000,
        ),
      );
    }
    if (p.s >= (this.splits.length + 1) * length) {
      this.replay = { time: elapsed, samples: this.samples };
      this.splits.push(elapsed);
      this.lapStart = this.time;
      this.samples = [];
      if (this.splits.length === this.laps) p.finished = this.time;
    }
  }
}
