import { formedBox as box } from "./body-panels.js";
import { drawing, finish, plane } from "./parts.js";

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
export function lens(parent, material, x, y, z, w, h, d, r) {
  const part = box(parent, material, x, y, z, w, h, d, r);
  const { position: p, normal: n, uv } = part.geometry.attributes;
  for (let i = 0; i < p.count; i++) {
    const rear = n.getZ(i) < 0;
    uv.setXY(i, 0.5 + (p.getX(i) * (rear ? -1 : 1)) / w, 0.5 + p.getY(i) / h);
  }
  return part;
}

export function paint(spec, parked) {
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
    if (bg === "transparent") {
      c.strokeStyle = "#1f242b";
      c.lineWidth = 13;
      c.strokeText(title, w / 2, 126, w - 40);
    }
    c.fillText(title, w / 2, 126, w - 40);
  });
  const panel = plane(
    parent,
    finish(0xffffff, 0.36, 0.15, { map, alphaTest: bg === "transparent" ? 0.45 : 0 }),
    x,
    y,
    z,
    w,
    h,
    4,
  );
  if (back) panel.rotation.y = Math.PI;
  return panel;
}

// The race plates use the same fictional initials in the showroom, on
// the track and in the yard. Never read a registration out of a photo.
export function plate(parent, m, y, z, suffix) {
  const front = z > 0,
    dir = front ? 1 : -1;
  const map = drawing(448, 224, (g, w, h) => {
    g.fillStyle = "#eae5d3";
    g.fillRect(0, 0, w, h);
    g.lineWidth = 6;
    g.strokeStyle = "#807d75";
    g.strokeRect(5, 5, w - 10, h - 10);
    g.textAlign = "center";
    g.fillStyle = "#a14125";
    g.font = "bold 29px Arial";
    g.fillText("GARAGE  SEVEN", w / 2, 45);
    g.fillStyle = "#172638";
    g.font = "900 139px Arial";
    g.fillText("JB  " + suffix, w / 2, 177, 379);
    for (const x of [58, 390]) {
      for (const y of [29, 194]) {
        g.beginPath();
        g.arc(x, y, 9, 0, 2 * Math.PI);
        g.fillStyle = "#505158";
        g.fill();
        g.fillStyle = "#d5d2c4";
        g.fillRect(x - 5, y - 3, 9, 2);
      }
    }
  });
  box(parent, m.black, 0, y, z - dir * 0.022, 0.342, 0.18, 0.032, 0.012, 1);
  const face = plane(parent, finish(0xf7f8fd, 0.34, 0.084, { map }), 0, y, z, 0.321, 0.16, 6);
  if (!front) face.rotation.y = Math.PI;
}
