import { wheel } from "./wheels.js";
import { cabin } from "./glazing.js";
import { bonnet, coachwork, formedBox as box, patch, profile, wings } from "./body-panels.js";
import { group, disc, oval, ring, rod, hose, plane, batch, half, finish, drawing } from "./parts.js";

// Fine fluting and a bright bowl behind the lens. One grayscale moulding
// serves the clear, red and amber plastics on a car.
function optics(headlight) {
  return drawing(288, 176, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    for (const [t, a] of [
      [0, "#5c626a"],
      [0.12, "#abb2b7"],
      [0.29, "#f4f5fa"],
      [0.38, "#c2c6d0"],
      [0.47, "#7e8287"],
      [0.56, "#d9d9d3"],
      [0.78, "#f3f2dd"],
      [0.94, "#b0afa6"],
      [1, "#656262"],
    ])
      sky.addColorStop(t, a);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w * 0.5, h * 0.51);
    g.scale(1.72, 0.812);
    const bowl = g.createRadialGradient(0, 0, 0, 0, 0, 100);
    for (const [t, c] of [
      [0, "#77757463"],
      [0.18, "#fffffd86"],
      [0.25, "#edede87d"],
      [0.43, "#7978722b"],
      [0.62, "#fffde95f"],
      [0.76, "#2a27253d"],
      [1, "#52576300"],
    ])
      bowl.addColorStop(t, c);
    g.fillStyle = bowl;
    g.fillRect(-120, -98, 240, 196);
    g.restore();
    for (const sign of [-1, 1]) {
      g.save();
      g.translate(144, 87);
      g.scale(sign, 1);
      g.fillStyle = "#44495565";
      g.beginPath();
      g.moveTo(119, -49);
      g.lineTo(80, -37);
      g.lineTo(58, 24);
      g.lineTo(112, 42);
      g.fill();
      g.fillStyle = "#fff9dcac";
      g.beginPath();
      g.moveTo(27, -36);
      g.lineTo(104, -42);
      g.lineTo(66, 4);
      g.lineTo(2, -4);
      g.fill();
      g.restore();
    }
    g.fillStyle = "#696e745a";
    g.fillRect(123, 79, 42, 16);
    g.fillStyle = "#fffeded2";
    g.fillRect(129, 81, 28, 9);
    for (let y = 0; y < h;) {
      const dy = headlight ? (y === 0 || y > 131 ? 27 : y === 27 ? 42 : 69) : 20;
      for (let x = 0; x < w;) {
        const dx = headlight ? (x < 52 || x > 218 ? 5 : y === 27 ? 9 : 14) : 12;
        const flute = g.createLinearGradient(x, 0, x + dx, 0);
        flute.addColorStop(0, "#12111d88");
        flute.addColorStop(0.26, "#34343c28");
        flute.addColorStop(0.78, "#ffffffe0");
        flute.addColorStop(1, "#dad9ca56");
        g.fillStyle = flute;
        g.fillRect(x, y, dx, dy);
        if (!headlight) {
          g.fillStyle = "#ffffffa8";
          g.fillRect(x + 2, y + 3, 6, 6);
          g.fillStyle = "#2827368c";
          g.fillRect(x + 3, y + 12, 5, 5);
        }
        x += dx;
      }
      g.fillStyle = "#28273585";
      g.fillRect(0, y, w, 2);
      g.fillStyle = "#f9f9ff91";
      g.fillRect(0, y + 2, w, 2);
      y += dy;
    }
    g.lineWidth = 12;
    g.strokeStyle = "#22233290";
    g.strokeRect(0, 0, w, h);
    g.lineWidth = 3;
    g.strokeStyle = "#fffaeaa8";
    g.strokeRect(7, 7, w - 14, h - 14);
  });
}

// Project a rounded housing onto its face. The stock UVs on the flat
// portion of a fillet would show only the very centre of the reflector.
function lens(parent, material, x, y, z, w, h, d, r) {
  const part = box(parent, material, x, y, z, w, h, d, r);
  const { position: p, normal: n, uv } = part.geometry.attributes;
  for (let i = 0; i < p.count; i++) {
    const rear = n.getZ(i) < 0;
    uv.setXY(i, 0.5 + (p.getX(i) * (rear ? -1 : 1)) / w, 0.5 + p.getY(i) / h);
  }
  return part;
}

function paint(spec, parked) {
  const head = optics(true),
    color = optics(false);
  const facets = { map: color, emissiveMap: color };

  return {
    body: finish(spec.color, 0.23, 0.38, { vertexColors: true }),
    black: finish(0x14151a, 0.39, 0.26),
    trim: finish(0x292934, 0.46, 0.19),
    glass: finish(0x162235, 0.095, 0.7),
    rubber: finish(0x161719, 0.79, 0.06),
    chrome: finish(0xd2d4d6, 0.16, 0.91),
    rim: finish(0xbcb9b5, 0.32, 0.78),
    rotor: finish(0x595a62, 0.58, 0.63),
    lamp: finish(0xe1e3e6, 0.19, 0.19, {
      map: head,
      bumpMap: head,
      bumpScale: 0.007,
      emissiveMap: head,
      emissive: 0xfff3d5,
      emissiveIntensity: parked ? 0.14 : 0.51,
    }),
    tail: finish(0xe1241d, 0.19, 0.21, {
      ...facets,
      emissive: 0xdf0420,
      emissiveIntensity: parked ? 0.07 : 0.25,
    }),
    stop: finish(0xe3251c, 0.19, 0.19, {
      ...facets,
      emissive: 0xff0b0d,
      emissiveIntensity: parked ? 0.07 : 0.31,
    }),
    indicator: finish(0xff953a, 0.19, 0.18, {
      ...facets,
      emissive: 0xe84d08,
      emissiveIntensity: parked ? 0.13 : 0.29,
    }),
    clear: finish(0xd6d6cd, 0.18, 0.33, { map: color }),
  };
}

export function badge(parent, x, y, z, w, h, title, fg, bg, back = false) {
  const map = drawing(512, 160, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.fillStyle = fg;
    c.font = "900 125px Arial, sans-serif";
    c.fillText(title, w / 2, 126, w - 40);
  });
  const panel = plane(parent, finish(0xffffff, 0.36, 0.15, { map }), x, y, z, w, h);
  if (back) panel.rotation.y = Math.PI;
  return panel;
}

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
  const back = zcar ? -0.354 : truck ? -0.066 : -0.112;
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
    const strap = group(deck, s * (w - 0.168), belt + 0.163, truck ? -0.176 : zcar ? -0.566 : -0.194);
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
    box(deck, m.trim, 0, belt + 0.063, tail + 0.126, 0.263, 0.059, 0.125, 0.019, 1);
    box(deck, m.stop, 0, belt + 0.064, tail + 0.059, 0.19, 0.021, 0.021, 0.004, 1);
  }
}

function occupant(root, d) {
  const pilot = group(root);
  const x = 0.355,
    z = d.zcar ? -0.142 : d.truck ? 0.162 : 0.112,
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
      (belt + base) * 0.5,
      (l - 0.42) / 2,
      w * 2 - 0.512,
      belt - base - 0.102,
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
      h = (belt - base) * (tail ? 1 : zcar && end > 0 ? 0.563 : 0.89);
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
  for (let i = 0; i < (zcar ? 2 : 1); i++) {
    const x = -w * 0.666 + i * 0.076;
    disc(parent, m.chrome, x, base - 0.013, -l + 0.09, 0.036, 0.39);
    disc(parent, m.black, x, base - 0.013, -l - 0.107, 0.03, 0.006);
  }
}

const liftAngle = 0.372;

// A continuous crown surrounds two real openings. The lower shelf still
// exposes the top part of the lenses when the mechanisms have retracted.
function nose(parent, m, d) {
  const { w, l } = d;
  const hinge = l - 0.516,
    lip = l - 0.174;
  const strip = (x0, x1, z0, z1, n, k, material = m.body, drop = 0) =>
    patch(
      parent,
      material,
      (u, v) => {
        const x = x0 + (x1 - x0) * u,
          z = z0 + (z1 - z0) * v;
        return [x, profile(d, x, z) + drop, z];
      },
      n,
      k,
    );
  strip(-w, w, d.windscreen, hinge, 48, 9);
  strip(-0.341, 0.341, hinge, lip, 24, 6);
  for (const s of [-1, 1]) {
    strip(s * 0.735, s * w, hinge, lip, 6, 6);
    strip(s * 0.341, s * 0.735, hinge, lip, 10, 6, m.black, -0.007);
    hose(
      parent,
      m.black,
      Array.from({ length: 12 }, (_, i) => {
        const z = d.windscreen + ((hinge - d.windscreen) * i) / 11;
        const x = s * (0.689 + (0.046 * i) / 11);
        return [x, profile(d, x, z) + 0.001, z];
      }),
      0.003,
      false,
      16,
      6,
    );
    // Fold the return at either side of each recess into the front valance.
    for (const x of [0.341 * s, 0.735 * s]) {
      patch(
        parent,
        m.body,
        (u, v) => {
          const z = lip + 0.248 * u;
          return [x, 0.587 + (profile(d, x, lip) - 0.587) * (1 - u) * v, z];
        },
        6,
        1,
      );
    }
    box(parent, m.body, s * 0.538, 0.561, l - 0.084, 0.399, 0.055, 0.339, 0.011);
    box(parent, m.black, s * 0.538, 0.611, l - 0.215, 0.391, 0.092, 0.052);
  }
  for (const [a, b] of [
    [-w, -0.735],
    [-0.341, 0.341],
    [0.735, w],
  ]) {
    patch(
      parent,
      m.body,
      (u, v) => {
        const x = a + (b - a) * u;
        return [x, profile(d, x, lip) * (1 - v) + 0.587 * v, lip + 0.248 * v];
      },
      a < 0 && b > 0 ? 22 : 5,
      4,
    );
  }
  hose(
    parent,
    m.trim,
    Array.from({ length: 17 }, (_, i) => {
      const x = -0.34 + i * 0.0425;
      return [x, profile(d, x, lip) + 0.002, lip];
    }),
    0.003,
    false,
    22,
    6,
  );
  const crest = group(parent, 0, 0.678, l - 0.068);
  crest.rotation.x = -1.032;
  disc(crest, m.chrome, 0, 0, 0, 0.043, 0.012, 24);
  disc(crest, m.black, 0, 0, 0.007, 0.035, 0.009, 24);
  for (const y of [-0.017, 0.017]) box(crest, m.chrome, 0, y, 0.014, 0.039, 0.004, 0.003);
  box(crest, m.chrome, 0, 0, 0.014, 0.05, 0.005, 0.003).rotation.z = 0.74;
}

function popUps(parent, m, d) {
  const { l } = d,
    hinge = l - 0.516,
    lip = l - 0.174;
  for (const s of [-1, 1]) {
    const point = (u, v, drop = 0) => {
      const x = s * (0.349 + 0.378 * u),
        z = hinge + 0.006 + (lip - hinge - 0.008) * v;
      return [x, profile(d, x, z) + 0.004 - drop, z];
    };
    patch(parent, m.body, point, 12, 6);
    patch(parent, m.body, (u, v) => point(u, 1, v * 0.014), 12, 1);
    for (const edge of [0, 1]) {
      patch(parent, m.trim, (u, v) => point(edge, u, v * (0.018 + 0.155 * u)), 8, 1);
    }
    const head = group(parent, s * 0.538, 0.608, lip - 0.044);
    head.rotation.x = liftAngle;
    box(head, m.black, 0, 0, -0.029, 0.37, 0.177, 0.082, 0.01, 1);
    box(head, m.rim, s * 0.05, 0, 0.016, 0.236, 0.166, 0.026, 0.02, 2);
    box(head, m.rubber, s * 0.05, 0, 0.027, 0.227, 0.156, 0.019, 0.014, 2);
    lens(head, m.lamp, s * 0.05, 0, 0.037, 0.21, 0.143, 0.02, 0.009);
    box(head, m.trim, -s * 0.119, 0.001, 0.016, 0.089, 0.157, 0.021, 0.009, 1);
    lens(head, m.lamp, -s * 0.119, 0.001, 0.029, 0.066, 0.133, 0.019, 0.006);
    for (const x of [-0.166, 0.166]) disc(head, m.black, x, 0.076, 0.018, 0.005, 0.008, 6);
  }
}

function nissan(parent, m, d, lifts) {
  const { l, w } = d;
  nose(parent, m, d);
  popUps(lifts || parent, m, d);
  box(parent, m.body, 0, 0.445, l - 0.003, w * 2 + 0.01, 0.285, 0.258, 0.047);
  box(parent, m.body, 0, 0.547, l + 0.067, w * 2 - 0.012, 0.091, 0.145, 0.034);
  box(parent, m.trim, 0, 0.353, l + 0.113, w * 2 - 0.057, 0.012, 0.031, 0.005);
  box(parent, m.body, 0, 0.265, l + 0.018, w * 2 - 0.049, 0.176, 0.192, 0.035);
  box(parent, m.black, 0, 0.264, l + 0.106, 0.922, 0.112, 0.027, 0.013);
  box(parent, m.trim, 0, 0.274, l + 0.121, 0.871, 0.013, 0.011);
  box(parent, m.body, 0, 0.446, l + 0.135, 0.334, 0.109, 0.039, 0.013);
  for (const s of [-1, 1]) {
    disc(parent, m.black, s * 0.116, 0.472, l + 0.157, 0.007, 0.005, 8);
    box(parent, m.black, s * 0.554, 0.441, l + 0.128, 0.247, 0.091, 0.022, 0.013);
    lens(parent, m.indicator, s * 0.554, 0.441, l + 0.141, 0.221, 0.067, 0.016, 0.007);
    for (const x of [-0.095, 0.095]) disc(parent, m.trim, s * 0.554 + x, 0.441, l + 0.151, 0.004, 0.003, 8);
    box(parent, m.body, s * 0.819, 0.247, 0, 0.065, 0.082, 1.69, 0.019);
    box(parent, m.black, s * (w - 0.001), 0.537, l - 0.217, 0.029, 0.05, 0.16, 0.006);
    lens(parent, m.indicator, s * (w + 0.011), 0.537, l - 0.217, 0.012, 0.038, 0.142, 0.004);
  }
  // Across the 1986 hatch, a thin red strip joins the two full-width
  // upper lenses above the recessed plate. The lower row has three cells.
  box(parent, m.black, 0, 0.837, -l + 0.04, 1.565, 0.033, 0.138, 0.013);
  box(parent, m.trim, 0, 0.865, -l + 0.014, 1.592, 0.054, 0.134, 0.018).rotation.x = 0.115;
  box(parent, m.body, 0, 0.316, -l - 0.031, w * 2 + 0.027, 0.243, 0.218, 0.051);
  box(parent, m.body, 0, 0.432, -l - 0.08, w * 2 + 0.009, 0.087, 0.153, 0.021);
  box(parent, m.trim, 0, 0.459, -l - 0.092, w * 2 - 0.056, 0.011, 0.129);
  box(parent, m.black, 0, 0.631, -l - 0.023, w * 2 - 0.06, 0.319, 0.097, 0.024);
  box(parent, m.body, 0, 0.637, -l - 0.026, 1.648, 0.267, 0.101, 0.019);
  box(parent, m.black, 0, 0.598, -l - 0.06, 0.752, 0.222, 0.044, 0.011);
  lens(parent, m.stop, 0, 0.736, -l - 0.075, 0.785, 0.077, 0.023, 0.006);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.597, 0.632, -l - 0.066, 0.465, 0.306, 0.039, 0.014);
    lens(parent, m.stop, s * 0.597, 0.71, -l - 0.087, 0.446, 0.137, 0.026, 0.011);
    lens(parent, m.stop, s * 0.458, 0.555, -l - 0.087, 0.167, 0.123, 0.026, 0.009);
    lens(parent, m.clear, s * 0.597, 0.555, -l - 0.087, 0.099, 0.123, 0.026, 0.009);
    lens(parent, m.indicator, s * 0.738, 0.555, -l - 0.087, 0.16, 0.123, 0.026, 0.009);
    lens(parent, m.stop, s * 0.812, 0.706, -l + 0.038, 0.038, 0.128, 0.142, 0.011);
    lens(parent, m.stop, s * 0.871, 0.468, -l + 0.29, 0.018, 0.041, 0.163, 0.005);
  }
  badge(parent, 0, 0.733, -l - 0.09, 0.238, 0.048, "300ZX", "#181921", "#991e20", true);
  badge(parent, 0, 0.599, -l - 0.085, 0.335, 0.166, "JB  31", "#101329", "#ecebd8", true);
  badge(parent, 0.694, 0.804, -l - 0.05, 0.157, 0.027, "NISSAN", "#eee", "#222326", true);
}

function volvo(parent, m, d) {
  const { w, l } = d;
  for (const s of [-1, 1]) {
    box(parent, m.trim, 0, 0.367, s * (l + 0.013), w * 2 + 0.08, 0.202, 0.249, 0.042);
    box(parent, m.chrome, 0, 0.464, s * (l + 0.068), w * 2 + 0.031, 0.024, 0.107, 0.011);
  }
  box(parent, m.trim, 0, 0.234, l + 0.028, 1.607, 0.089, 0.166, 0.023);
  box(parent, m.rubber, 0, 0.237, l + 0.112, 0.726, 0.057, 0.013, 0.005);
  for (let i = -6; i <= 6; i++) box(parent, m.trim, i * 0.052, 0.237, l + 0.118, 0.017, 0.058, 0.009);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.81, 0.675, l + 0.08, 0.104, 0.017, 0.012);
    rod(parent, m.rubber, [s * 0.364, 0.517, l + 0.097], [s * 0.664, 0.536, l + 0.1], 0.009, 7);
    box(parent, m.black, s * 0.595, 0.238, l + 0.101, 0.199, 0.076, 0.022, 0.012);
    lens(parent, m.clear, s * 0.595, 0.238, l + 0.116, 0.168, 0.056, 0.012, 0.006);
  }
  box(parent, m.chrome, 0, 0.666, l + 0.028, 0.621, 0.367, 0.087, 0.029);
  box(parent, m.black, 0, 0.664, l + 0.078, 0.573, 0.321, 0.018, 0.007);
  for (let i = 0; i < 13; i++) box(parent, m.rim, (i - 6) * 0.042, 0.662, l + 0.087, 0.009, 0.308, 0.008);
  rod(parent, m.chrome, [-0.267, 0.51, l + 0.101], [0.267, 0.825, l + 0.101], 0.013);
  ring(parent, m.chrome, 0, 0.675, l + 0.119, 0.059, 0.009, 24);
  badge(parent, 0, 0.675, l + 0.133, 0.134, 0.036, "VOLVO", "#fff", "#1f3258");
  for (const s of [-1, 1]) {
    box(parent, m.chrome, s * 0.541, 0.663, l + 0.025, 0.444, 0.345, 0.098, 0.026);
    box(parent, m.rubber, s * 0.54, 0.67, l + 0.065, 0.409, 0.291, 0.041, 0.013);
    lens(parent, m.lamp, s * 0.54, 0.67, l + 0.084, 0.398, 0.28, 0.033, 0.014);
    box(parent, m.black, s * 0.812, 0.666, l, 0.111, 0.332, 0.154, 0.018);
    lens(parent, m.clear, s * 0.812, 0.744, l + 0.009, 0.099, 0.144, 0.158, 0.012);
    lens(parent, m.indicator, s * 0.812, 0.59, l + 0.009, 0.099, 0.145, 0.158, 0.012);
    for (const y of [0.591, 0.744]) {
      const side = lens(parent, m.indicator, s * 0.87, y, l, 0.139, 0.133, 0.012, 0.005);
      side.rotation.y = s * half;
    }
    for (const y of [0.538, 0.797]) disc(parent, m.chrome, s * 0.815, y, l + 0.091, 0.006, 0.011, 8);
    // US sedan, viewed from behind. Top row from the plate outwards:
    // fog, reversing lamp, turn signal. The outer bottom unit brightens
    // under braking, along with the high central lamp in the rear glass.
    box(parent, m.black, s * 0.623, 0.67, -l - 0.015, 0.449, 0.259, 0.097, 0.018);
    for (let i = 0; i < 3; i++) {
      const x = s * (0.483 + i * 0.142);
      lens(parent, [m.tail, m.clear, m.indicator][i], x, 0.729, -l - 0.071, 0.137, 0.107, 0.029, 0.007);
      lens(parent, i === 2 ? m.stop : m.tail, x, 0.611, -l - 0.071, 0.137, 0.107, 0.029, 0.007);
    }
    box(parent, m.indicator, s * 0.845, 0.728, -l + 0.013, 0.02, 0.106, 0.151, 0.007);
    box(parent, m.stop, s * 0.845, 0.611, -l + 0.013, 0.02, 0.106, 0.151, 0.007);
    box(parent, m.trim, s * 0.848, 0.669, -l + 0.009, 0.016, 0.009, 0.16);
    box(parent, m.black, s * 0.733, 0.238, l - 0.022, 0.121, 0.085, 0.061);
  }
  badge(parent, 0, 0.348, l + 0.143, 0.337, 0.135, "JB  240", "#192436", "#efeeda");
  box(parent, m.black, 0, 0.615, -l - 0.032, 0.542, 0.207, 0.062, 0.016);
  badge(parent, 0, 0.613, -l - 0.071, 0.345, 0.139, "JB  240", "#192436", "#efeeda", true);
  badge(parent, 0.532, 0.858, -l - 0.032, 0.238, 0.041, "VOLVO", "#f4f6fa", "#2c2b32", true);
  badge(parent, -0.565, 0.858, -l - 0.032, 0.144, 0.041, "240", "#f4f6fa", "#2c2b32", true);
  box(parent, m.black, 0, 0.757, -l - 0.023, 0.271, 0.04, 0.038, 0.01);
}

function ranger(parent, m, d) {
  const { l, w, belt } = d;
  box(parent, m.chrome, 0, 0.445, l + 0.046, w * 2 + 0.067, 0.203, 0.209, 0.044);
  box(parent, m.trim, 0, 0.321, l + 0.077, w * 2 + 0.032, 0.13, 0.125, 0.033);
  box(parent, m.black, 0, 0.743, l + 0.047, 0.888, 0.349, 0.063, 0.021);
  for (let i = -5; i <= 5; i++) box(parent, m.rim, i * 0.075, 0.732, l + 0.089, 0.016, 0.324, 0.022);
  for (let i = -2; i <= 2; i++) box(parent, m.chrome, 0, 0.737 + i * 0.068, l + 0.1, 0.896, 0.028, 0.022);
  const logo = (z) => {
    disc(parent, m.chrome, 0, 0.749, z, 0.063, 0.018).scale.x = 2.04;
    disc(parent, m.glass, 0, 0.749, z + Math.sign(z) * 0.012, 0.055, 0.017).scale.x = 2.04;
    badge(parent, 0, 0.749, z + Math.sign(z) * 0.023, 0.172, 0.058, "Ford", "#fff", "#203557", z < 0);
  };
  logo(l + 0.115);
  for (const s of [-1, 1]) {
    lens(parent, m.lamp, s * 0.608, 0.773, l + 0.048, 0.316, 0.197, 0.073, 0.022);
    lens(parent, m.indicator, s * 0.607, 0.623, l + 0.047, 0.306, 0.082, 0.068, 0.013);
    lens(parent, m.indicator, s * 0.815, 0.758, l - 0.023, 0.109, 0.241, 0.176, 0.019);
    box(parent, m.trim, s * 0.79, 0.767, -l - 0.023, 0.174, 0.395, 0.092, 0.02);
    lens(parent, m.stop, s * 0.79, 0.829, -l - 0.064, 0.154, 0.227, 0.048, 0.016);
    lens(parent, m.clear, s * 0.79, 0.666, -l - 0.066, 0.152, 0.077, 0.047, 0.015);
    lens(parent, m.stop, s * 0.79, 0.593, -l - 0.064, 0.148, 0.046, 0.048, 0.015);
    box(parent, m.trim, s * (w - 0.02), belt + 0.024, (-l - 0.399) / 2, 0.084, 0.046, l - 0.38, 0.014);
    box(parent, m.black, s * 0.697, 0.764, -l - 0.035, 0.011, 0.421, 0.013);
  }
  box(parent, m.black, 0, 0.338, l + 0.165, 0.665, 0.113, 0.022, 0.009);
  box(parent, m.trim, 0, 0.321, l + 0.192, 0.48, 0.043, 0.021, 0.006);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.619, 0.326, l + 0.15, 0.256, 0.096, 0.044, 0.019);
    lens(parent, m.clear, s * 0.619, 0.326, l + 0.176, 0.204, 0.064, 0.016, 0.014);
    const edge = s * 0.912;
    rod(parent, m.chrome, [edge, 0.249, -0.641], [edge, 0.249, 0.876], 0.044, 14);
    box(parent, m.rubber, edge, 0.287, 0.083, 0.118, 0.029, 0.897, 0.009);
    for (const z of [-0.63, 0.867]) rod(parent, m.chrome, [s * 0.77, 0.301, z], [edge, 0.249, z], 0.043);
  }
  // Recessed, ribbed pickup bed.
  const bed = l - 0.395,
    cz = -0.414 - bed / 2;
  box(parent, m.rubber, 0, 0.626, cz, 1.47, 0.046, bed - 0.06, 0.009);
  for (const side of [-1, 1]) box(parent, m.trim, 0.616 * side, 0.699, -d.axle, 0.19, 0.25, 0.783, 0.085);
  for (let i = -9; i <= 9; i++) box(parent, m.trim, 0.07 * i, 0.653, cz, 0.024, 0.017, bed - 0.118);
  box(parent, m.body, 0, 0.883, -0.367, w * 2 - 0.18, 0.534, 0.099, 0.021);
  box(parent, m.trim, 0, 0.999, -l + 0.02, w * 2 - 0.077, 0.053, 0.095, 0.019);
  box(parent, m.black, 0, 0.89, -l - 0.053, 0.212, 0.068, 0.054, 0.017);
  logo(-l - 0.063);
  box(parent, m.chrome, 0, 0.426, -l - 0.043, w * 2 + 0.064, 0.173, 0.205, 0.043);
  box(parent, m.trim, 0, 0.526, -l - 0.069, w * 2 + 0.056, 0.052, 0.181, 0.019);
  badge(parent, 0, 0.434, -l - 0.149, 0.35, 0.131, "JB  XLT", "#13213c", "#f3f0d7", true);
  badge(parent, 0.441, 0.637, -l - 0.063, 0.26, 0.049, "RANGER", "#eee", "#27282d", true);
  badge(parent, -0.514, 0.636, -l - 0.063, 0.119, 0.049, "XLT", "#eee", "#27282d", true);
  lens(parent, m.stop, 0, 1.61, -0.38, 0.317, 0.048, 0.041, 0.012);
}

export function car(spec, { open = false, parked = open } = {}) {
  const truck = spec.kind === "pickup",
    zcar = spec.kind === "coupe";
  const d = {
    open: open && !truck && !zcar,
    truck,
    zcar,
    w: truck ? 0.89 : zcar ? 0.866 : 0.86,
    l: truck ? 2.383 : zcar ? 2.163 : 2.319,
    r: truck ? 0.35 : 0.311,
    axle: truck ? 1.47 : zcar ? 1.205 : 1.338,
    top: truck ? 1.625 : zcar ? 1.261 : 1.423,
    belt: truck ? 0.98 : zcar ? 0.826 : 0.91,
    windscreen: truck ? 1.068 : zcar ? 1.056 : 0.932,
    roofFront: truck ? 0.569 : zcar ? 0.272 : 0.428,
    roofBack: truck ? -0.314 : zcar ? -0.732 : -1.166,
    tail: truck ? -0.414 : zcar ? -1.968 : -1.592,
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
      m.stop.emissiveIntensity = 0.07 + light * 1.21;
    };
    headlights(0, 0);
  }
  const original = wheel(m, d.r, spec.kind);
  for (const s of [-1, 1])
    for (const end of [-1, 1]) {
      const hub = group(root, s * (d.w - 0.092), d.r, end * d.axle);
      const rotor = group(hub),
        wheel = original.clone();
      wheel.rotation.y = s * half;
      rotor.add(wheel);
      wheels.push({ hub, rotor, radius: d.r, front: end > 0 });
    }
  // Tail lamp centres for the light spread in the chase camera.
  const lamps = {
    x: truck ? 0.79 : zcar ? 0.597 : 0.767,
    y: truck ? 0.813 : zcar ? 0.71 : 0.611,
    z: -d.l - 0.136,
    width: zcar ? 0.88 : truck ? 0.56 : 0.476,
  };
  const pilot = parked ? null : occupant(body, d);
  return { root, body, wheels, stop: m.stop, lamps, pilot, headlights, dimensions: d };
}
