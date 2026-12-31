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
    this.stride = 1 + telemetry.length + shared.length * session.rivals.length;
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
    return this.frame;
  }
}

// A set of trackside positions with long lenses on the straights and
// shorter cuts on tight bends. Aim each camera as the driver goes past.
// The view is a pure function of position so scrubbing works in reverse.
export function trackside(camera, session, at) {
  const { road } = session.circuit;
  const p = session.player;
  const shot = Math.floor((p.s + 5) / 60);
  const station = shot === 0 ? 24 : 33 + shot * 60;
  const corner = road(station).bend;
  const side = Math.abs(corner) > 0.006 ? Math.sign(corner) : shot % 2 || shot === 0 ? 1 : -1;
  const base = road(station, side * 9.06);
  const high = Math.min(1, Math.abs(corner) * 39);
  const level = [1.52, 3.37, 1.21, 4.75, 2.02, 2.76][((shot % 6) + 6) % 6];
  const clearance = Math.max(0, side * p.offset - 3.3);
  const height = Math.max(shot === 0 ? 4.34 : level, 1.23 + high * 2.45, 1.2 + 0.73 * clearance);
  camera.position.set(base.x, base.y + height, base.z);
  const distance = Math.hypot(base.x - at.x, base.z - at.z, height + base.y - at.y);
  const lead = Math.max(-0.35, Math.min(1.4, p.speed * 0.034));
  const aim = at.yaw - p.heading;
  camera.lookAt(at.x + Math.sin(aim) * lead, at.y + (p.bike ? 0.925 : 0.86), at.z + Math.cos(aim) * lead);
  const framing = (p.bike ? 4.8 : 6.7) + distance * 0.183;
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
    const pan = ((at.x - base.x) * -v + (at.z - base.z) * u) / (range * distance);
    return { range, ratio: 343 / (343 - radial), pan: Math.min(1, Math.max(-1, pan)) };
  };
}
