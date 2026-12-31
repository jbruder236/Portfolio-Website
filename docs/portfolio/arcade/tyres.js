import { gsFront, gsRear, gsReach, gsCaster } from "../../web/gs-dimensions.js";
import { HALF_ROAD, KERB, RAIL, bridgeDeck } from "./circuit.js";

// Physical hub spacing in the meshes, separate from the wheelbase used
// to tune the handling. Positive side is the driver's right (local -x).
const spans = {
  z31: [1.205, 0.774],
  240: [1.338, 0.768],
  ranger: [1.41732, 0.744],
  st4: [0.722, 0],
  gs: [gsReach, 0],
  ktm: [0.74, 0],
  klr: [0.74, 0],
};
export function tyres(spec) {
  const [axle, side] = spans[spec.id];
  const wheels = [];
  for (const across of side ? [side, -side] : [0]) {
    for (const forward of [-axle, axle]) {
      wheels.push({
        forward,
        across,
        half: side ? 0.097 : forward > 0 ? 0.051 : spec.id === "st4" ? 0.082 : 0.068,
        s: 0,
        offset: 0,
        kerb: 0,
        gravel: 0,
        concrete: 0,
        height: 0,
        grip: 1,
        looseLoss: spec.trail ? 0.24 : 0.52,
        drive: 0,
        side: 0,
        saturation: 0,
        spin: 0,
        travel: 0,
        scrub: 0,
      });
    }
  }
  return wheels;
}

// Share the actual cross sections with the track mesher. Beyond the
// painted kerb the narrow lip of the gutter precedes the gravel bed.
export const edge = HALF_ROAD + KERB;
export const crest = [
  [HALF_ROAD, 0],
  [HALF_ROAD + 0.128, 0.031],
  [edge - 0.133, 0.041],
  [edge, -0.023],
];
export const runoff = [
  [edge, -0.023],
  [edge + 0.418, -0.04],
  [edge + 0.486, -0.058],
  [RAIL + 0.5, -0.117],
];
export const deck = [
  [edge, -0.023],
  [edge + 0.418, -0.04],
  [RAIL + 0.59, -0.117],
];
export function crossHeight(offset, bridge = false) {
  const x = Math.abs(offset);
  if (x <= HALF_ROAD) return 0;
  const profile = x <= edge ? crest : bridge ? deck : runoff;
  for (let i = 1; i < profile.length; i++) {
    const [x1, y1] = profile[i];
    if (x > x1) continue;
    const [x0, y0] = profile[i - 1];
    return y0 + (y1 - y0) * ((x - x0) / (x1 - x0));
  }
  return profile.at(-1)[1];
}
// The surface is triangular, not a bilinear patch. At the corkscrew a
// change in banking between two stations puts the diagonal up to 35 mm
// above the average crossfall. Resolve the same plane as track.sweep.
export const ribbonSteps = (length) => 4 * Math.round(length / 5.56);
const pavement = [
  [-HALF_ROAD, 0],
  [HALF_ROAD, 0],
];
function corner(q, d, h) {
  return { x: q.x - d * q.dz, y: q.y + h + d * q.bank, z: q.z + d * q.dx };
}
export function treadHeight(circuit, s, offset, x, z) {
  const step = circuit.length / ribbonSteps(circuit.length);
  const lower = Math.floor(s / step) * step;
  const a = circuit.road(lower),
    b = circuit.road(lower + step);
  const d = Math.abs(offset);
  const lane = d <= HALF_ROAD ? pavement : d <= edge ? crest : bridgeDeck(circuit, s) ? deck : runoff;
  const side = lane === pavement || offset >= 0 ? 1 : -1;
  let i = 1;
  while (i + 1 < lane.length && d > lane[i][0]) i++;
  const [left, h] = lane[i - 1],
    [right, k] = lane[i];
  const u = corner(a, side * right, k);
  const v = corner(b, side * left, h);
  const first = side * ((v.x - u.x) * (z - u.z) - (v.z - u.z) * (x - u.x)) < 0;
  const origin = first ? corner(a, side * left, h) : corner(b, side * right, k);
  const ux = u.x - origin.x,
    uz = u.z - origin.z,
    vx = v.x - origin.x,
    vz = v.z - origin.z;
  const dx = x - origin.x,
    dz = z - origin.z;
  const inv = 1 / (ux * vz - vx * uz);
  return origin.y + ((dx * vz - vx * dz) * (u.y - origin.y) + (ux * dz - dx * uz) * (v.y - origin.y)) * inv;
}

function cover(distance, half) {
  return Math.max(0, Math.min(1, 0.5 + (0.5 * distance) / half));
}

function sample(w, circuit) {
  const distance = Math.abs(w.offset);
  const outside = cover(distance - edge, w.half);
  const bridge = outside > 0 && bridgeDeck(circuit, w.s);
  w.kerb = cover(distance - HALF_ROAD, w.half) - outside;
  w.gravel = bridge ? 0 : cover(distance - (edge + 0.452), w.half);
  w.concrete = outside - w.gravel;
  w.height = crossHeight(w.offset, bridge);
  w.grip = 1 - 0.12 * w.kerb - 0.2 * w.concrete - w.looseLoss * w.gravel;
}
// Project each tread into the road frame, including yaw across the kerb.
// Use the local osculating circle so a wheel remains on a curved verge
// even if its axle is well ahead of or behind the vehicle's centre.
export function project(wheels, p, circuit, at = circuit.road(p.s)) {
  const c = Math.cos(p.heading),
    s = Math.sin(p.heading);
  for (const w of wheels) {
    const right = w.across * c + w.forward * s;
    const forward = w.forward * c - w.across * s;
    const shift = forward / Math.max(0.5, 1 - at.bend * (p.offset + right));
    w.s = p.s + shift;
    w.offset = p.offset + right - 0.5 * at.bend * forward * shift;
    sample(w, circuit);
  }
  return wheels;
}
export function contact(p, circuit, at = circuit.road(p.s)) {
  let dirt = 0,
    kerb = 0,
    paved = 0,
    gritPan = 0,
    kerbPan = 0;
  for (const w of project(p.tyres, p, circuit, at)) {
    kerb += w.kerb;
    dirt += w.gravel;
    paved += w.concrete;
    gritPan += w.gravel * w.across;
    kerbPan += w.kerb * w.across;
  }
  const count = p.tyres.length;
  p.kerbLoad = kerb / count;
  p.dirtLoad = dirt / count;
  p.gritPan = gritPan / Math.max(1, dirt);
  p.kerbPan = kerbPan / Math.max(1, kerb);
  p.gravel = dirt > 0.01;
  p.concrete = paved > 0.01 && !p.gravel;
  p.curb = kerb > 0.01 && !p.gravel && !p.concrete;
  return p.tyres;
}

// A leaned bike rolls onto a rounded shoulder. Use its elliptical section
// to estimate contact height. The GS crown is fitted to the workshop's
// 110/90 front and 140/80 rear profiles.
function lift(p, w) {
  const front = w.forward > 0,
    sport = p.spec.id === "st4";
  const crown = p.spec.trail
    ? front
      ? 0.042
      : 0.056
    : sport
      ? front
        ? 0.0421
        : 0.0525
      : front
        ? 0.074
        : 0.09;
  const width = p.spec.trail
    ? front
      ? 0.053
      : 0.074
    : sport
      ? front
        ? 0.059
        : 0.088
      : front
        ? 0.0543
        : 0.0691;
  const radius = p.spec.trail ? (front ? 0.353 : 0.329) : sport ? 0.306 : front ? gsFront : gsRear;
  const a = Math.sin(p.lean),
    b = Math.cos(p.lean);
  const caster = p.spec.trail ? 0.471 : sport ? 0.455 : gsCaster;
  const axis = front ? a * Math.cos(p.wheel) + ((b * caster) / Math.hypot(1, caster)) * Math.sin(p.wheel) : a;
  const radial = Math.sqrt(Math.max(0, 1 - axis * axis));
  return (
    (radius - crown) * radial +
    Math.hypot(width * axis, crown * radial) -
    radius * b +
    (p.spec.trail ? 0.004 : 0)
  );
}

// Find the support plane from the wheel heights. A bike's entire fork
// follows both contacts. The car body takes a fraction of sharp changes
// in crossfall and the individual hubs take up the remaining travel.
export function support(wheels, p, circuit) {
  const at = circuit.road(p.s, p.offset);
  project(wheels, p, circuit, at);
  const s = Math.sin(p.heading),
    c = Math.cos(p.heading);
  const [rr, fr, rl = rr, fl = fr] = wheels;
  const along = at.slope * c + at.bank * s,
    cross = at.bank * c - at.slope * s;
  let pitch = Math.atan(along),
    roll = Math.atan(cross),
    y = 0,
    baseline = 0;
  const sn = Math.sin(at.yaw - p.heading),
    cs = Math.cos(at.yaw - p.heading);
  // Refine the projections against the rendered hub positions. Around a
  // tight banked hairpin the outside wheel travels substantially farther
  // along the centreline. A second pass accounts for the new body tilt.
  const passes = Math.abs(p.offset) > 4 || Math.abs(at.bend) > 0.017 ? 3 : 2;
  for (let pass = 0; pass < passes; pass++) {
    y = 0;
    for (const w of wheels) {
      const cy = w.across * Math.sin(roll);
      const spring =
        pass && !p.bike ? w.level - baseline - w.forward * Math.sin(pitch) - cy * Math.cos(pitch) : 0;
      const across = w.across * Math.cos(roll) + spring * Math.sin(roll);
      const forward = w.forward * Math.cos(pitch) - (cy + spring * Math.cos(roll)) * Math.sin(pitch);
      const x = at.x + sn * forward - cs * across;
      const z = at.z + cs * forward + sn * across;
      const hit = circuit.road(w.s);
      w.s += ((x - hit.x) * hit.dx + (z - hit.z) * hit.dz) / Math.max(0.5, 1 - hit.bend * w.offset);
      const q = circuit.road(w.s);
      w.offset = -(x - q.x) * q.dz + (z - q.z) * q.dx;
      sample(w, circuit);
      w.ground = treadHeight(circuit, w.s, w.offset, x, z);
      w.level = w.ground + (p.bike ? lift(p, w) : 0);
      y += w.level;
    }
    y /= wheels.length;
    baseline = y;
    const fore = (fr.level + fl.level - rr.level - rl.level) / (4 * fr.forward);
    const side = p.bike ? cross : (fr.level + rr.level - fl.level - rl.level) / (4 * fr.across);
    pitch = Math.atan(p.bike ? fore : along + 0.65 * (fore - along));
    roll = Math.atan(cross + 0.59 * (side - cross));
  }
  for (const w of wheels) {
    const base = y + w.forward * Math.sin(pitch) + w.across * Math.sin(roll) * Math.cos(pitch);
    w.compression = p.bike ? 0 : w.level - base;
    w.shadow = w.ground - base;
  }
  return { at, y, pitch, roll };
}
