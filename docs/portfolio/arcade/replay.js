import { angle } from "./circuit.js";
import { driver } from "./simulation.js";

// A separate rolling recording of the current event. Only the small clean
// ghost goes into storage. This buffer never leaves the tab or feeds a
// single steering, gear or pedal input back into the simulation.
const rate = 20;
const shared = [
  "s",
  "offset",
  "speed",
  "travel",
  "heading",
  "wheel",
  "lean",
  "acceleration",
  "brake",
  "revs",
  "gear",
  "retired",
];
const telemetry = [
  ...shared,
  "gas",
  "steer",
  "yawRate",
  "across",
  "lateral",
  "impact",
  "slip",
  "frontSlip",
  "rearSlip",
  "dirtLoad",
  "kerbLoad",
  "gritPan",
  "kerbPan",
  "curb",
  "gravel",
  "shiftTime",
  "limiter",
];
const discrete = new Set(["gear", "retired", "limiter", "gravel", "curb"]);
export class Recording {
  constructor(session, seconds = 480) {
    this.live = [session.player, ...session.rivals];
    this.cast = this.live.map((p) => driver(p.spec));
    this.frame = {
      circuit: session.circuit,
      time: 0,
      player: this.cast[0],
      rivals: this.cast.slice(1),
    };
    this.stride =
      1 + telemetry.length + shared.length * session.rivals.length + 2 * session.player.tyres.length;
    this.size = 1 + Math.ceil(seconds * rate);
    this.data = new Float32Array(this.size * this.stride);
    this.last = -1;
    this.begin = this.end = 0;
  }
  record(session) {
    if (!session.player.finished && session.time * rate + 1e-5 < this.last + 1) return;
    let pos = (++this.last % this.size) * this.stride;
    this.end = session.time;
    this.begin = Math.max(0, this.last + 1 - this.size) / rate;
    this.data[pos++] = session.recovery;
    for (let i = 0; i < this.live.length; i++) {
      const driver = this.live[i];
      for (const key of i ? shared : telemetry) this.data[pos++] = driver[key] || 0;
    }
    for (const w of session.player.tyres) {
      this.data[pos++] = w.travel;
      this.data[pos++] = w.scrub;
    }
    return true;
  }
  at(time) {
    if (this.last < 0) return this.frame;
    const t = (this.frame.time = Math.min(this.end, Math.max(this.begin, time)));
    const n = Math.min(Math.max(0, this.last - 1), Math.floor(t * rate));
    let a = (n % this.size) * this.stride;
    let b = (Math.min(n + 1, this.last) % this.size) * this.stride;
    const span = n + 1 === this.last ? this.end - n / rate : 1 / rate;
    const f = span > 0 ? Math.min(1, Math.max(0, (t - n / rate) / span)) : 0;
    const data = this.data;
    // A recovery is a cut. Avoid sweeping through the field on the
    // way back to the tarmac. Other vehicles keep moving through it.
    const cut = data[b] > data[a] || (data[a] && !data[b]);
    this.frame.recovery = data[f < 1 ? a : b];
    a++;
    b++;
    for (let j = 0; j < this.cast.length; j++) {
      const p = this.cast[j];
      for (const key of j ? shared : telemetry) {
        const from = data[a++],
          to = data[b++];
        if (cut && j === 0) p[key] = f < 1 ? from : to;
        else if (discrete.has(key)) p[key] = f < 0.5 ? from : to;
        else p[key] = from + (key === "heading" ? angle(from, to) : to - from) * f;
      }
    }
    for (const w of this.frame.player.tyres) {
      const t = cut ? (f < 1 ? 0 : 1) : f;
      w.travel = data[a] + t * (data[b] - data[a]);
      w.scrub = data[a + 1] + t * (data[b + 1] - data[a + 1]);
      a += 2;
      b += 2;
    }
    return this.frame;
  }
}

// Pick longer takes along a straight, shorter ones where a guardrail or a
// crest would hide the car. At the landmarks, place one high camera on the
// outside of the course so a replay also shows the bend or span as a whole.
const cameras = new WeakMap();
const overlooks = {
  ridge: [
    [433, 521, 480, -17, 19],
    [2396, 2493, 2445, 19, 30],
    [3203, 3284, 3248, -21, 17],
  ],
  hills: [
    [599, 727, 653, 13, 14],
    [936, 1058, 993, 10, 18],
    [1648, 1778, 1724, -11, 27],
    [2638, 2774, 2690, -9, 12],
    [3785, 3899, 3841, -19, 29],
  ],
  cape: [
    [535, 615, 584, 17, 21],
    [1761, 1820, 1831, -24, 36],
    [2037, 2110, 2023, 21, 32],
    [2412, 2487, 2450, 15, 23],
  ],
};
function cameraPlan(circuit) {
  const { road, length, id } = circuit;
  const plan = [{ end: 55, base: road(24, 9.06), level: 4.34, wide: false }];
  let start = 55;
  const wide = overlooks[id] || [];
  let next = 0;
  while (start < length - 5) {
    const vista = wide[next];
    if (vista && vista[0] === start) {
      const [, end, s, x, level] = vista;
      plan.push({ end, base: road(s, x), level, wide: true, side: Math.sign(x) });
      next++;
      start = end;
      continue;
    }
    const stop = Math.min(length - 5, vista?.[0] ?? Infinity);
    let end = start,
      change = 0,
      bend = 0;
    do {
      const p = road(end);
      change += Math.abs(p.bend) * 4;
      bend += p.bend * 4;
      end += 4;
    } while (end < stop && end - start < 133 && (end - start < 56 || change < 0.99));
    if (stop - end < 38) end = stop;
    else if (stop - end < 56) end = stop - 56;
    const shot = plan.length;
    const station = start + (end - start) * [0.63, 0.49, 0.77, 0.36, 0.57][shot % 5];
    const side = Math.abs(bend) > 0.24 ? Math.sign(bend) : shot % 2 ? 1 : -1;
    const level = [1.71, 4.38, 1.43, 5.68, 1.91, 2.14][shot % 6];
    const base = road(station, side * 9.06);
    // Leave a sightline over the roofs of other cars on long approaches.
    const byGantry = circuit.gates.some(([s]) => Math.abs(station - s) < 30);
    plan.push({
      end,
      base,
      side,
      wide: false,
      withTraffic: Math.min(byGantry ? 4.4 : 7.6, (station - start) * 0.076),
      level: Math.max(level, 1.61 + change * 1.97),
    });
    start = end;
  }
  return plan;
}
function shotAt(circuit, s) {
  if (!cameras.has(circuit)) cameras.set(circuit, cameraPlan(circuit));
  const station = circuit.wrap(s + 5) - 5;
  return cameras.get(circuit).find((shot) => shot.end > station);
}

// A set of trackside positions with long lenses on the straights and
// shorter cuts on tight bends. Aim each camera as the driver goes past.
// The view is a pure function of position so scrubbing works in reverse.
export function trackside(camera, session, at) {
  const { road } = session.circuit;
  const p = session.player;
  const { base, wide, level, side = 1, withTraffic = 0 } = shotAt(session.circuit, p.s);
  const clearance = Math.max(0, side * p.offset - 3.3);
  const height = Math.max(
    level,
    1.2 + 0.74 * clearance,
    session.rivals.length ? Math.max(3.84, withTraffic) : 0,
  );
  camera.position.set(base.x, base.y + height, base.z);
  const distance = Math.hypot(base.x - at.x, base.z - at.z, height + base.y - at.y);
  const lead = Math.max(-0.35, Math.min(1.4, p.speed * 0.034));
  const aim = at.yaw - p.heading;
  camera.lookAt(at.x + Math.sin(aim) * lead, at.y + (p.bike ? 0.925 : 0.86), at.z + Math.cos(aim) * lead);
  const framing = (p.bike ? 4.8 : 6.7) + distance * (wide ? 0.397 : 0.164);
  camera.zoom = 1;
  camera.fov = Math.min(
    113,
    (Math.atan2(framing / Math.min(1.68, camera.aspect), distance * 2) * 360) / Math.PI,
  );
  camera.clearViewOffset();

  // Listen from the same fixed point as the lens. Radial velocity changes
  // sign at the pass, whether playback started here or arrived by seeking.
  return (source) => {
    const pos = source === p ? at : road(source.s, source.offset);
    const u = base.x - pos.x,
      v = base.z - pos.z;
    const range = Math.max(1, Math.hypot(u, v, base.y + height - pos.y - 0.65));
    const heading = pos.yaw - source.heading;
    const x = source.speed * Math.sin(heading) - source.lateral * Math.cos(heading);
    const z = source.speed * Math.cos(heading) + source.lateral * Math.sin(heading);
    const radial = (u * x + v * z) / range;
    // A stereo pair on the tripod stays aimed across the tarmac while
    // the operator follows the field. A camera-locked pan by itself
    // would put the car in the centre for the entire pass.
    const fixed = (-side * (u * base.dx + v * base.dz)) / range;
    const moving = ((at.x - base.x) * -v + (at.z - base.z) * u) / (range * distance);
    const pan = 0.64 * fixed + 0.36 * moving;
    return { range, ratio: 343 / (343 - radial), pan: Math.min(1, Math.max(-1, pan)) };
  };
}
