// The body, sill, wipers, dash and steering column share the same metre
// scale. The driver's eyes are at the origin looking down negative Z.
import {
  batch,
  box,
  disc,
  drawing,
  extrude,
  finish,
  group,
  luminous,
  plane,
  ring,
  rod,
  turn,
} from "./parts.js";
import { driverGloves } from "./gloves.js";
import { carDash } from "./car-dash.js";

function panel(base, tint, m, truck, z) {
  const edge = (outline, material, depth, front, lip) => {
    const part = extrude(base, material, outline, depth, lip);
    part.position.z = front - depth / 2 - lip;
  };
  const make = (wide, top, edge, round) => {
    const x = wide * edge;
    return [
      [-wide, -0.387],
      [-wide, -0.262],
      [-x, -top - round],
      [-x * 0.61, -top],
      [x * 0.61, -top],
      [x, -top - round],
      [wide, -0.262],
      [wide, -0.387],
    ];
  };
  if (z) {
    edge(make(0.241, 0.166, 0.743, 0.004), tint, 0.168, -0.786, 0.008);
    edge(make(0.229, 0.178, 0.734, 0.003), m.rubber, 0.014, -0.785, 0.005);
  } else if (truck) {
    edge(make(0.234, 0.166, 0.81, 0.033), tint, 0.164, -0.789, 0.017);
    edge(make(0.219, 0.177, 0.81, 0.033), m.rubber, 0.015, -0.786, 0.013);
  } else {
    box(base, tint, 0.006, -0.303, -0.89, 0.466, 0.267, 0.196, 0.017);
    box(base, m.rubber, 0, -0.274, -0.806, 0.389, 0.189, 0.042, 0.007);
    box(base, m.rubber, 0.018, -0.17, -0.825, 0.502, 0.018, 0.154, 0.006);
  }
  // The black return at the top of the recess reads against the sky
  // even at very low resolutions.
  box(base, m.rubber, 0, -0.174, -0.801, z ? 0.294 : truck ? 0.252 : 0.395, 0.011, 0.117, 0.005);
}

function vent(base, m, x, y, w, h, depth, truck = false) {
  const r = truck ? 0.02 : 0.006;
  box(base, m.charcoal, x, y, depth - 0.023, w, h, 0.048, r);
  box(base, m.rubber, x, y, depth, w - 0.014, h - 0.014, 0.009, r * 0.31);
  const h0 = h / 9;
  for (let j = -3; j <= 3; j++) {
    box(
      base,
      m.charcoal,
      x,
      y + h0 * j,
      depth + 0.003,
      w - 0.016 - (truck && Math.abs(j) === 3 ? 0.012 : 0),
      0.003,
      0.009,
      0.001,
      1,
    );
  }
  if (!truck) {
    for (let k = -2; k <= 2; k++) {
      box(base, m.charcoal, x + (k * w) / 6, y, depth + 0.004, 0.003, h - 0.016, 0.007);
    }
  }
  box(base, m.alloy, x + w * 0.112, y, depth + 0.009, 0.019, 0.006, 0.009, 0.002, 1);
}

function centerStack(base, m, tint, z, truck) {
  if (truck) {
    vent(base, m, -0.323, -0.322, 0.125, 0.104, -0.667, true);
    box(base, m.rubber, 0.385, -0.427, -0.68, 0.303, 0.386, 0.082, 0.035);
    for (const x of [0.325, 0.449]) vent(base, m, x, -0.298, 0.122, 0.078, -0.633, true);
    disc(base, m.rubber, -0.331, -0.422, -0.667, 0.026, 0.021, 20);
    box(base, m.charcoal, -0.331, -0.422, -0.65, 0.032, 0.013, 0.018, 0.005).rotation.z = -0.79;
  } else if (z) {
    // Three round pods on the centre stack angle towards the driver.
    const bank = group(base, 0.397, -0.281, -0.698);
    bank.rotation.y = -0.26;
    box(bank, tint, 0, -0.005, 0, 0.303, 0.136, 0.11, 0.018);
    let clock;
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.092;
      disc(bank, m.rubber, x, 0, 0.048, 0.045, 0.025, 36);
      ring(bank, m.charcoal, x, 0, 0.063, 0.042, 0.004, 36, 6);
      const readout = drawing(192, 100, (g) => {
        g.textBaseline = "middle";
        g.textAlign = "center";
        g.fillStyle = "#b2c4bd";
        g.font = "bold 29px Arial";
        g.fillText(["VOLT", "CLOCK", "TEMP"][i + 1], 96, 18);
        if (i) {
          g.fillStyle = "#72ffcc";
          g.font = "bold 54px monospace";
          g.fillText(i < 0 ? "14.2" : "210", 96, 67);
        }
      });
      if (!i) clock = readout;
      plane(bank, luminous(0xffffff, { map: readout, transparent: true }), x, 0, 0.062, 0.065, 0.036);
    }
    vent(base, m, -0.321, -0.323, 0.121, 0.1, -0.656);
    vent(base, m, 0.391, -0.388, 0.273, 0.069, -0.624);
    for (const s of [-1, 1]) {
      const rail = group(base, 0.209 * s, -0.287, -0.728);
      rail.rotation.y = -s * 0.14;
      box(rail, m.rubber, 0, 0, 0, 0.047, 0.137, 0.083, 0.008);
      for (let i = -1; i <= 1; i++) {
        box(rail, m.charcoal, 0, i * 0.04, 0.043, 0.036, 0.036, 0.019, 0.004);
        box(rail, i === 1 && s < 0 ? m.red : m.alloy, 0, i * 0.04, 0.053, 0.019, 0.003, 0.003);
      }
    }
    let minutes = -1;
    return (seconds) => {
      const now = Math.floor(seconds / 60) + 9;
      if (now === minutes) return;
      minutes = now;
      const g = clock.image.getContext("2d");
      g.clearRect(0, 36, 192, 64);
      g.fillStyle = "#72ffcc";
      g.font = "bold 51px monospace";
      g.fillText(((17 + Math.floor(now / 60)) % 24) + ":" + String(now % 60).padStart(2, "0"), 96, 67);
      clock.needsUpdate = true;
    };
  } else {
    vent(base, m, -0.316, -0.295, 0.104, 0.102, -0.664);
    box(base, m.rubber, 0.367, -0.339, -0.68, 0.258, 0.266, 0.084, 0.009);
    for (const x of [0.311, 0.423]) vent(base, m, x, -0.352, 0.111, 0.076, -0.63);
    for (let i = 0; i < 3; ++i) {
      const at = group(base, -0.221, -0.247 - i * 0.048, -0.731);
      box(at, m.rubber, 0, 0, 0, 0.045, 0.048, 0.045, 0.002);
      if (i === 0) disc(at, m.charcoal, 0, 0, 0.022, 0.016, 0.037, 19);
      else box(at, m.charcoal, 0, 0, 0.024, 0.032, 0.03, 0.011, 0.004);
      box(at, m.alloy, 0, 0.005, i === 0 ? 0.041 : 0.031, 0.012, 0.003, 0.002);
    }
  }
  const h = truck ? -0.406 : -0.26;
  const x = truck ? 0.388 : 0.367;
  box(base, m.charcoal, x, h, -0.632, 0.222, 0.067, 0.018, 0.005);
  box(base, m.rubber, x, h, -0.622, 0.134, 0.031, 0.004, 0.0015);
  for (const side of [-1, 1]) {
    disc(base, m.rubber, x + 0.09 * side, h, -0.609, 0.014, 0.034, 18);
    disc(base, m.charcoal, x + 0.09 * side, h, -0.593, 0.011, 0.007, 18);
  }
  for (let j = -3; j <= 3; j++) {
    box(base, m.charcoal, x + 0.018 * j, h - 0.008, -0.617, 0.014, 0.008, 0.013, 0.001);
    box(base, m.alloy, x + 0.018 * j, h + 0.008, -0.618, 0.002, 0.006, 0.001);
  }
}

function wheelPad(wheel, m, spec, truck, z) {
  const leather = truck ? m.rubber : m.charcoal;
  for (const s of [-1, 1]) {
    const arm = group(wheel, s * 0.13, truck ? 0.005 : 0.013, -0.001);
    arm.rotation.z = s * (truck ? -0.21 : 0.09);
    box(arm, leather, 0, 0, 0, 0.11, 0.041, 0.034, 0.013);
    const strut = group(wheel, s * (truck ? 0.098 : z ? 0.102 : 0.092), -0.088, 0);
    strut.rotation.z = s * (truck ? 0.46 : z ? 0.72 : 0.29);
    box(strut, leather, 0, 0, 0, 0.036, 0.128, 0.026, 0.011);
  }
  const width = truck ? 0.241 : z ? 0.211 : 0.201;
  box(wheel, leather, 0, -0.009, 0.006, width, z ? 0.131 : 0.14, 0.054, truck ? 0.026 : z ? 0.017 : 0.011, 3);
  box(wheel, m.rubber, 0, -0.005, 0.023, width - 0.011, 0.12, 0.031, truck ? 0.015 : 0.006);
  if (z) {
    for (const side of [-1, 1]) {
      box(wheel, m.charcoal, 0.071 * side, -0.006, 0.041, 0.029, 0.069, 0.009, 0.004);
      for (let j = -1; j <= 1; j++) {
        box(wheel, m.rubber, 0.071 * side, j * 0.02 - 0.006, 0.045, 0.025, 0.018, 0.007, 0.002);
        box(wheel, m.alloy, 0.071 * side, j * 0.02 - 0.002, 0.049, 0.012, 0.001, 0.002);
      }
    }
  } else if (truck) {
    for (const side of [-1, 1]) {
      for (let j = -1; j <= 1; j++)
        box(wheel, m.charcoal, 0.096 * side, 0.014 * j - 0.024, 0.039, 0.021, 0.012, 0.009, 0.002);
    }
  } else {
    box(wheel, m.charcoal, 0, -0.044, 0.039, 0.189, 0.003, 0.003);
    box(wheel, m.charcoal, 0, 0.011, 0.037, 0.081, 0.043, 0.008, 0.003);
  }
  const stamp = drawing(288, 124, (g, w, h) => {
    g.fillStyle = z ? "#7a1611" : truck ? "#24304a" : "#23252a";
    g.strokeStyle = z ? "#d5a269" : truck ? "#a6b4bd" : "#414551";
    g.lineWidth = 8;
    g.beginPath();
    if (truck) g.ellipse(w / 2, h / 2, 134, 56, 0, 0, turn);
    else g.rect(z ? 75 : 8, 8, z ? 138 : 272, 108);
    g.fill();
    g.stroke();
    g.fillStyle = z ? "#ebc88e" : truck ? "#d3d8dc" : "#acb4bc";
    g.font = z ? "italic bold 110px Arial" : truck ? "italic bold 81px Arial" : "bold 54px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(z ? "Z" : truck ? "Ford" : spec.make.toUpperCase(), 144, 66);
  });
  plane(
    wheel,
    luminous(0xffffff, { map: stamp, transparent: true }),
    0,
    0.011,
    0.043,
    z ? 0.046 : 0.062,
    z ? 0.022 : 0.027,
  );
}

export function carInterior(base, moving, m, spec, rpm) {
  const nissan = spec.id === "z31";
  const deep = spec.kind === "pickup";
  const tint = finish(spec.kind === "sedan" ? 0x313b45 : deep ? 0xa49174 : 0x28262a, 0.87, 0.06);
  const grille = finish(0x101116, 0.8);
  // Sloping bonnet with a raised shoulder on each side.
  const hood = group(base, 0.31, deep ? -0.409 : nissan ? -0.432 : -0.422, deep ? -1.825 : -1.73);
  hood.rotation.x = nissan ? 0.061 : deep ? 0.034 : 0.008;
  if (deep) box(hood, m.paint, 0, 0.036, -0.058, 0.914, 0.084, 1.51, 0.042);
  if (!deep && !nissan) {
    for (const side of [-1, 1]) box(hood, m.paint, 0.407 * side, 0.044, 0, 0.029, 0.026, 1.41, 0.011);
  }
  box(hood, m.paint, 0, 0, 0, 1.69, 0.097, 1.44, 0.044);
  for (const side of [-1, 1]) {
    const x = 0.73 * side;
    box(hood, m.paint, x, deep ? 0.056 : 0.039, 0, 0.23, 0.055, 1.43, 0.023);
    box(hood, m.rubber, x - 0.117 * side, 0.05, 0, 0.004, 0.002, 1.34);
    if (nissan) box(hood, m.paint, 0.61 * side, 0.053, -0.534, 0.331, 0.019, 0.26, 0.009);
  }
  // Wiper pivots sit just outside the rubber windscreen seal.
  for (const x of [-0.12, 0.53]) {
    rod(base, m.rubber, [x - 0.27, -0.235, -1.19], [x + 0.23, -0.23, -1.28], 0.008, 8);
    rod(base, m.rubber, [x + 0.31, -0.29, -1.1], [x - 0.03, -0.235, -1.23], 0.007, 8);
    rod(base, m.charcoal, [x - 0.27, -0.229, -1.19], [x + 0.23, -0.224, -1.28], 0.002, 6);
  }
  for (const [a, b] of [
    [
      [-0.56, -0.255, -1.13],
      [-0.502, 0.604, nissan ? -0.473 : deep ? -0.737 : -0.635],
    ],
    [
      [1.18, -0.255, -1.12],
      [1.035, 0.604, nissan ? -0.49 : deep ? -0.737 : -0.635],
    ],
  ]) {
    rod(base, tint, a, b, nissan ? 0.062 : deep ? 0.057 : 0.043, 10);
    rod(base, m.rubber, [a[0] + 0.028, a[1], a[2] - 0.052], [b[0] + 0.028, b[1], b[2] - 0.044], 0.036, 10);
    const edge = a[0] < 0 ? -1 : 1;
    rod(base, tint, a, [edge < 0 ? -0.465 : 1.13, -0.166, -0.08], 0.076, 10);
  }
  box(base, m.rubber, 0.255, -0.35, -1.013, 1.97, 0.218, 0.392, 0.043);
  box(base, tint, 0.274, -0.446, -0.841, 1.84, 0.144, 0.324, 0.021);
  for (const [x, w] of [
    [-0.431, 0.412],
    [0.712, 0.973],
  ]) {
    box(base, tint, x, -0.383, -0.841, w, 0.265, 0.324, 0.027);
    box(base, grille, x, -0.248, -0.871, w * 0.83, 0.005, 0.093, 0.002);
    for (let n = 0; n < 6; n++) box(base, tint, x, -0.243, -0.907 + n * 0.014, w * 0.819, 0.004, 0.004);
  }
  for (const x of [-0.121, 0.121]) box(base, m.rubber, x, -0.387, -0.738, 0.233, 0.07, 0.119, 0.013);
  box(base, tint, 0.365, -0.568, -0.668, 0.267, 0.392, 0.056, 0.016);
  panel(base, tint, m, deep, nissan);
  const clock = centerStack(base, m, tint, nissan, deep);
  for (const side of [-1, 1]) {
    box(base, grille, 0.64 * side, -0.38, -0.673, 0.81, 0.013, 0.014, 0.005);
    box(base, m.alloy, 0.64 * side, -0.383, -0.664, 0.81, 0.002, 0.005);
  }
  const dials = carDash(base, moving, m, spec, rpm);
  const column = group(moving, 0, -0.3, -0.52);
  column.rotation.x = -0.249;
  disc(column, m.charcoal, 0, -0.009, -0.095, 0.038, 0.21, 24);
  const wheel = group(column);
  ring(wheel, m.rubber, 0, 0, 0, 0.192, 0.015, 88, 14);
  ring(wheel, m.charcoal, 0, 0, 0.01, 0.181, 0.0027, 88, 7);
  const thread = finish(nissan ? 0x966038 : 0x5d5c5f, 0.89);
  for (let i = 0; i < 104; i++) {
    const a = (i * turn) / 104;
    rod(
      wheel,
      thread,
      [0.181 * Math.cos(a), 0.181 * Math.sin(a), 0.014],
      [0.181 * Math.cos(a + 0.029), 0.181 * Math.sin(a + 0.029), 0.014],
      0.00077,
      4,
    );
  }
  for (const s of [-1, 1]) {
    if (deep && s === 1) {
      rod(column, m.charcoal, [0.019, 0.023, -0.087], [0.168, 0.106, -0.103], 0.008, 10);
      rod(column, m.rubber, [0.162, 0.103, -0.103], [0.229, 0.133, -0.105], 0.015, 16, 0.022);
      continue;
    }
    rod(column, m.rubber, [0.022 * s, 0, -0.055], [s * 0.208, 0.044, -0.069], 0.008, 10);
    box(column, m.charcoal, s * 0.194, 0.044, -0.066, 0.055, 0.021, 0.025, 0.008);
  }
  wheelPad(wheel, m, spec, deep, nissan);

  const hands = driverGloves(column, wheel, m, spec);
  batch(wheel);
  return (p, time, units) => {
    dials(p, time, units);
    clock?.(time);
    hands(p);
  };
}
