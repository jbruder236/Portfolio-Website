import { wheel } from "./wheels.js";
import { cabin } from "./glazing.js";
import { bonnet, coachwork, formedBox as box, profile, wings } from "./body-panels.js";
import { group, oval, ring, rod, batch, half, finish, luminous } from "./parts.js";
import { paint } from "./finishes.js";
import { nissan, liftAngle } from "./coupe.js";
import { volvo } from "./sedan.js";
import { ranger } from "./ranger.js";

function headrest(parent, m, cloth, slats, back = false) {
  for (const i of [-1, 1]) {
    rod(parent, m.chrome, [i * 0.067, -0.172, 0], [i * 0.067, -0.063, 0], 0.007, 8);
  }
  if (slats) {
    // The open head restraints have two horizontal slots, even on the
    // rear bench. Keep the holes visible from the chase camera.
    const height = back ? 0.081 : 0.087;
    for (const i of [-1, 1]) {
      box(parent, cloth, i * 0.121, 0, 0, 0.031, 2 * height, 0.079, 0.014, 1);
      box(parent, cloth, 0, i * (height - 0.01), 0, 0.262, 0.035, 0.077, 0.016, 1);
    }
    box(parent, cloth, 0, 0, 0, 0.248, 0.027, 0.073, 0.012, 1);
  } else box(parent, cloth, 0, 0, 0, 0.256, 0.133, 0.124, 0.046);
}

function passengers(parent, m, d) {
  const { w, belt, top, truck, zcar, windscreen, tail } = d;
  const saloon = !truck && !zcar;
  const seats = finish(zcar ? 0x30262b : truck ? 0x353d47 : 0x493c35, 0.78, 0.04);
  const back = zcar ? -0.607 : truck ? -0.066 : -0.112;
  const deck = group(parent);
  box(deck, m.rubber, 0, belt - 0.07, (windscreen + tail) / 2, 1.52, 0.082, windscreen - tail, 0.024, 1);
  for (const s of [-1, 1]) {
    box(
      deck,
      m.black,
      s * (w - 0.129),
      belt + 0.009,
      (windscreen + tail) / 2,
      0.145,
      0.065,
      windscreen - tail,
      0.015,
      1,
    );
    const seat = group(deck, s * 0.355, belt + 0.036, back);
    seat.rotation.x = -0.184;
    box(seat, seats, 0, 0, 0, 0.526, 0.328, 0.168, 0.061);
    box(seat, m.trim, 0, 0.008, -0.058, 0.381, 0.239, 0.061, 0.024, 1);
    for (const i of [-1, 1]) {
      box(seat, seats, i * 0.207, 0.014, 0.063, 0.087, 0.284, 0.141, 0.039, 1);
      box(seat, m.rubber, i * 0.154, 0.012, 0.087, 0.006, 0.23, 0.005);
    }
    for (let i = 0; i < 4; i++) box(seat, m.rubber, 0, 0.048 * i - 0.052, 0.085, 0.298, 0.006, 0.006);
    headrest(group(seat, 0, saloon ? 0.253 : 0.231, 0), m, seats, saloon);
    // Short visors fold under the headliner. Straps run inside each post.
    box(deck, m.rubber, 0.341 * s, top - 0.053, d.roofFront - 0.052, 0.435, 0.029, 0.144, 0.014, 1);
    const strap = group(deck, s * (w - 0.168), belt + 0.163, truck ? -0.176 : zcar ? -0.754 : -0.194);
    strap.rotation.z = s * 0.12;
    strap.rotation.x = -0.17;
    box(strap, m.trim, 0, 0, 0, 0.03, 0.341, 0.045, 0.009, 1);
    box(strap, m.black, 0, 0.132, 0.008, 0.036, 0.051, 0.068, 0.012, 1);
  }
  if (saloon) {
    box(deck, seats, 0, belt + 0.017, -1.122, 1.388, 0.219, 0.239, 0.06, 1);
    for (const s of [-1, 1]) headrest(group(deck, s * 0.392, belt + 0.18, -1.112), m, seats, true, true);
  } else if (truck) box(deck, seats, 0, belt + 0.041, back - 0.021, 0.304, 0.305, 0.15, 0.041, 1);
  // The shroud and defroster slots break up the reflection behind the
  // windshield at low angles. The full instruments live in the driver view.
  box(deck, m.rubber, 0, belt + 0.009, windscreen - 0.212, 1.515, 0.147, 0.452, 0.047);
  box(deck, m.black, 0.357, belt + 0.079, windscreen - 0.306, 0.473, 0.123, 0.246, 0.054).rotation.x = 0.155;
  box(deck, m.trim, 0, belt + 0.05, windscreen - 0.313, 0.264, 0.102, 0.191, 0.033, 1);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      box(deck, m.black, s * 0.349, belt + 0.083, windscreen - 0.115 + j * 0.014, 0.472, 0.004, 0.006);
    for (let j = -3; j <= 3; j++)
      box(deck, m.trim, s * 0.636 + j * 0.012, belt + 0.084, windscreen - 0.236, 0.005, 0.003, 0.117);
  }
  const steering = group(deck, 0.359, belt + 0.131, windscreen - 0.492);
  steering.rotation.x = 0.273;
  ring(steering, m.black, 0, 0, 0, 0.167, 0.016, 36, 7);
  rod(steering, m.black, [0, -0.014, 0], [0, -0.037, 0.158], 0.045, 12);
  for (const s of [-1, 1]) {
    box(steering, m.black, 0.115 * s, 0, 0, 0.108, 0.039, 0.042, 0.01, 1).rotation.z = 0.101 * s;
    box(steering, m.trim, 0.064 * s, -0.094, 0, 0.03, 0.136, 0.037, 0.009, 1).rotation.z = 0.31 * s;
  }
  box(steering, m.trim, 0, -0.014, 0, 0.16, 0.105, 0.072, 0.019, 1);
  rod(deck, m.rubber, [0, top - 0.095, d.roofFront - 0.062], [0, top - 0.022, d.roofFront], 0.012);
  box(deck, m.trim, 0, top - 0.104, d.roofFront - 0.056, 0.219, 0.065, 0.039, 0.015);
  box(deck, m.glass, 0, top - 0.104, d.roofFront - 0.077, 0.198, 0.049, 0.008, 0.004, 1);
  if (!truck) {
    box(deck, m.black, 0, belt + 0.018, tail + 0.189, 1.46, 0.056, 0.395, 0.014, 1);
    if (zcar) return;
    box(deck, m.trim, 0, belt + 0.063, tail + 0.126, 0.263, 0.059, 0.125, 0.019, 1);
    box(deck, m.stop, 0, belt + 0.064, tail + 0.059, 0.19, 0.021, 0.021, 0.004, 1);
  }
}

function occupant(root, d) {
  const pilot = group(root);
  const x = 0.355,
    z = d.zcar ? -0.411 : d.truck ? 0.162 : 0.112,
    y = d.belt + 0.087;
  const suit = finish(0x202534, 0.85, 0.02),
    white = finish(0xd8d8d1, 0.32, 0.1),
    glass = finish(0x111a30, 0.13, 0.44);
  oval(pilot, suit, x, y, z, 0.43, 0.369, 0.222, 16);
  const h = Math.min(d.top - 0.144, y + 0.169);
  oval(pilot, white, x, h, z + 0.021, 0.243, 0.265, 0.269, 20);
  oval(pilot, glass, x, h + 0.005, z + 0.092, 0.233, 0.107, 0.163, 16);
  for (const s of [-1, 1]) {
    rod(pilot, suit, [x + 0.141 * s, y + 0.024, z], [x + 0.186 * s, y - 0.033, z + 0.165], 0.059, 10);
    rod(
      pilot,
      suit,
      [x + 0.186 * s, y - 0.033, z + 0.165],
      [x + 0.152 * s, d.belt + 0.129, d.windscreen - 0.486],
      0.045,
      10,
    );
    oval(pilot, suit, x + 0.157 * s, d.belt + 0.136, d.windscreen - 0.486, 0.074, 0.082, 0.091, 10);
    rod(pilot, white, [x + 0.078 * s, y + 0.081, z + 0.057], [x + 0.113 * s, y - 0.116, z + 0.099], 0.016, 5);
  }
  batch(pilot);
  pilot.visible = false;
  return pilot;
}

function lower(parent, m, d) {
  const { w, l, belt, truck, zcar } = d;
  const base = wings(parent, m, d);
  box(parent, m.black, 0, base + 0.097, 0, w * 2 - 0.526, 0.205, l * 2 - 0.028, 0.042);
  if (truck)
    box(
      parent,
      m.body,
      0,
      (belt + base) * 0.5 - 0.064,
      (l - 0.42) / 2,
      w * 2 - 0.512,
      belt - base - 0.251,
      l + 0.352,
      0.043,
    );
  else
    box(
      parent,
      m.body,
      0,
      (belt + base) * 0.5,
      d.open ? (d.windscreen - l) / 2 : -0.14,
      w * 2 - 0.512,
      belt - base - (zcar ? 0.259 : 0.13),
      d.open ? d.windscreen + l - 0.03 : 2 * l - 0.311,
      0.042,
    );
  for (const end of [-1, 1]) {
    const tail = truck && end < 0,
      h = (belt - base) * (tail ? 1 : truck ? 0.755 : zcar && end > 0 ? 0.563 : 0.89);
    box(
      parent,
      m.body,
      0,
      base + h / 2,
      end * (l - (tail ? 0.024 : d.open && end > 0 ? 0.041 : 0.174)),
      w * 2 - 0.074,
      h,
      tail || (d.open && end > 0) ? 0.092 : 0.383,
      0.028,
    );
  }
  if (!d.open && !zcar) bonnet(parent, m, d);
  if (!truck) {
    box(parent, m.body, 0, belt - 0.043, (d.tail - l) / 2, w * 2 - 0.02, 0.119, l + d.tail + 0.055, 0.027);
    box(
      parent,
      m.body,
      0,
      belt - 0.146,
      (d.tail + d.windscreen) / 2,
      w * 2 - 0.064,
      0.163,
      d.windscreen - d.tail,
      0.042,
    );
  }
  box(parent, m.black, 0, base - 0.034, 0, w * 1.27, 0.083, l * 1.53, 0.025, 1);
  if (truck) return;
  // Tuck a round silencer behind the twin tips. The 240 carries
  // a transverse box with a single outlet kicked outboard.
  const dark = luminous(0x110e0c);
  if (zcar) {
    rod(parent, m.rotor, [0.557, 0.195, -l + 0.006], [0.453, 0.202, -l + 0.453], 0.106, 24);
    rod(parent, m.trim, [0.557, 0.195, -l - 0.001], [0.551, 0.195, -l + 0.014], 0.11, 24);
    rod(parent, m.rotor, [0.557, 0.195, -l - 0.003], [0.557, 0.195, -l + 0.005], 0.096, 24);
  } else {
    box(parent, m.rotor, 0.249, 0.162, -l + 0.298, 0.655, 0.136, 0.253, 0.041, 1);
    for (const x of [0.043, 0.455]) box(parent, m.trim, x, 0.16, -l + 0.298, 0.029, 0.143, 0.262, 0.039, 1);
  }
  for (let i = 0; i < (zcar ? 2 : 1); i++) {
    const x = w * 0.603 + i * 0.084;
    const start = [x - 0.041, zcar ? 0.19 : 0.158, -l + 0.235];
    const tip = [x + (zcar ? 0 : 0.087), zcar ? 0.178 : 0.152, -l - (zcar ? 0.156 : 0.157)];
    const r = zcar ? 0.033 : 0.031;
    rod(parent, m.rotor, start, [x, zcar ? 0.19 : 0.153, -l + 0.118], r, 15);
    const edge = [x, zcar ? 0.19 : 0.153, -l + 0.133];
    rod(parent, zcar ? m.chrome : m.rotor, edge, tip, r, 20);
    const point = (amount) => tip.map((value, j) => value + (value - edge[j]) * amount);
    rod(parent, m.rim, point(-0.038), tip, r + 0.002, 20);
    rod(parent, dark, point(-0.01), point(0.003), r - 0.004, 20);
  }
}

export function car(spec, { open = false, parked = open } = {}) {
  const truck = spec.kind === "pickup",
    zcar = spec.kind === "coupe";
  const d = {
    open: open && !truck && !zcar,
    truck,
    zcar,
    w: truck ? 0.89 : zcar ? 0.866 : 0.86,
    l: truck ? 2.244 : zcar ? 2.163 : 2.319,
    r: truck ? 0.348 : 0.311,
    axle: truck ? 1.41732 : zcar ? 1.205 : 1.338,
    top: truck ? 1.59 : zcar ? 1.261 : 1.423,
    belt: truck ? 1.07 : zcar ? 0.875 : 0.91,
    windscreen: truck ? 1.068 : zcar ? 0.668 : 0.932,
    roofFront: truck ? 0.569 : zcar ? -0.069 : 0.428,
    roofBack: truck ? -0.258 : zcar ? -0.893 : -1.166,
    tail: truck ? -0.362 : zcar ? -1.968 : -1.592,
  };
  const m = paint(spec, parked),
    root = group(),
    body = group(root),
    wheels = [];
  const lifts = parked && zcar ? group() : null;
  lower(body, m, d);
  passengers(body, m, d);
  cabin(body, m, d);
  if (truck) ranger(body, m, d);
  else if (zcar) nissan(body, m, d, lifts);
  else volvo(body, m, d);
  batch(body);
  coachwork(body, d, m.body);
  let headlights = null;
  if (lifts) {
    // Form both lids in body coordinates first. Move the origin to the
    // rear hinge only after the lens and paint match the surrounding skin.
    batch(lifts);
    coachwork(lifts, d, m.body);
    lifts.position.set(0, profile(d, 0.538, d.l - 0.516), d.l - 0.516);
    for (const o of lifts.children) o.position.sub(lifts.position);
    root.add(lifts);
    headlights = (lift, light) => {
      lifts.rotation.x = -liftAngle * lift;
      m.lamp.emissiveIntensity = 0.072 + light * 1.78;
      m.indicator.emissiveIntensity = 0.13 + light * 1.26;
      m.tail.emissiveIntensity = 0.07 + light * 0.89;
      m.stop.emissiveIntensity = 0.07 + light * 1.21;
    };
    headlights(0, 0);
  }
  const original = wheel(m, d.r, spec.kind);
  for (const s of [-1, 1])
    for (const end of [-1, 1]) {
      const hub = group(root, s * (truck ? 0.744 : d.w - 0.092), d.r, end * d.axle);
      const rotor = group(hub),
        wheel = original.clone();
      wheel.rotation.y = s * half;
      rotor.add(wheel);
      wheels.push({ hub, rotor, radius: d.r, front: end > 0 });
    }
  // Tail lamp centres for the light spread in the chase camera.
  const lamps = {
    x: truck ? 0.79 : zcar ? 0.571 : 0.767,
    y: truck ? 0.806 : zcar ? 0.737 : 0.611,
    z: -d.l - (zcar ? 0.188 : 0.136),
    width: zcar ? 0.88 : truck ? 0.56 : 0.476,
  };
  const pilot = parked ? null : occupant(body, d);
  return { root, body, wheels, stop: m.stop, lamps, pilot, headlights, dimensions: d };
}
