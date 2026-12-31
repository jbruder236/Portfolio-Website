import { batch, box, disc, drawing, extrude, finish, group, half, lathe, ring, rod, turn } from "./parts.js";

// Mould the tread in the tyre's UVs, including both shoulders. On the road
// the grooves can collapse into a mip level instead of flickering spokes.
function tread(truck, coupe) {
  return drawing(1024, 256, (g, w, h) => {
    g.fillStyle = "#e4e4e4";
    g.fillRect(0, 0, w, h);
    for (const side of [-1, 1]) {
      g.save();
      if (side < 0) {
        g.translate(0, h);
        g.scale(1, -1);
      }
      const n = truck ? 48 : 64;
      const pitch = w / n;
      // The two shoulders are half a tread block out of phase.
      g.translate(side < 0 ? pitch / 2 : 0, 0);
      g.fillStyle = "#bbbbbb";
      for (const y of [11, 46, 51]) g.fillRect(-pitch, y, w + pitch, 2);
      g.strokeStyle = "#565656";
      for (let j = -2; j <= n; ++j) {
        const x = j * pitch;
        g.lineWidth = truck ? 5 : 3;
        g.beginPath();
        g.moveTo(x, truck ? 52 : 59);
        g.lineTo(x + 2, 76);
        g.lineTo(x + 8, 93);
        g.moveTo(x + 2, 92);
        g.lineTo(x + 7, 110);
        g.lineTo(x + 13, 120);
        g.stroke();
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x + pitch / 2, 59);
        g.lineTo(x + pitch / 2, 73);
        g.lineTo(x + pitch / 2 + 4, 83);
        g.stroke();
      }
      for (const y of [91, 115]) {
        g.fillStyle = "#525252";
        g.fillRect(-pitch, y, w + pitch, truck ? 5 : 4);
        g.fillStyle = "#ffffff";
        g.fillRect(-pitch, y - 1, w + pitch, 1);
      }
      g.restore();
    }
    // The lathe runs counterclockwise as viewed from the outer bead.
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 16px Arial";
    g.fillStyle = truck ? "#fff" : "#adadad";
    for (const y of [31, h - 31]) {
      g.save();
      g.translate(w / 2, y);
      g.scale(-2, y < h / 2 ? -1 : 1);
      g.fillText(truck ? "225 / 70 R15" : coupe ? "215 / 60 R15" : "185 / 70 R14", 0, 0);
      g.fillText("RADIAL", 171, 0);
      g.fillText("TUBELESS", -171, 0);
      g.restore();
    }
  });
}

function tyre(hub, radius, rim, width, truck, coupe) {
  const map = tread(truck, coupe);
  const rubber = finish(0x252528, 0.83, 0, { map, bumpMap: map, bumpScale: 0.004 });
  const profile = [
    [rim - 0.013, -0.78, 0],
    [rim + 0.012, -0.89, 0.055],
    [radius - 0.056, -1, 0.125],
    [radius - 0.026, -0.956, 0.197],
    [radius - 0.009, -0.852, 0.248],
    [radius, -0.711, 0.304],
  ];
  const points = profile.concat(
    profile
      .slice()
      .reverse()
      .map(([r, x, v]) => [r, -x, 1 - v]),
  );
  const cover = lathe(
    hub,
    rubber,
    0,
    0,
    0,
    points.map(([r, x]) => [r, x * width]),
    48,
  );
  cover.rotation.x = half;
  const { uv } = cover.geometry.attributes;
  for (let i = 0; i < uv.count; ++i) uv.setY(i, points[i % points.length][2]);
}

// Spin the sections about the same axis as the tyre. Keep the vents open
// so the dark steel barrel can be seen through a turning wheel.
function spin(hub, material, profile, segments = 48) {
  lathe(hub, material, 0, 0, 0, profile, segments).rotation.x = half;
}
function pattern(hub, count, build, offset = 0) {
  for (let i = 0; i < count; ++i) {
    const part = group(hub);
    part.rotation.z = ((i + offset) * turn) / count;
    build(part);
  }
}

function z31(hub, m) {
  spin(hub, m.rim, [
    [0.187, 0.082],
    [0.185, 0.094],
    [0.179, 0.101],
    [0.177, 0.097],
    [0.177, 0.076],
  ]);
  spin(hub, m.rim, [
    [0.151, 0.075],
    [0.151, 0.101],
    [0.149, 0.106],
    [0.093, 0.109],
    [0.091, 0.106],
    [0.091, 0.074],
  ]);
  pattern(hub, 12, (part) => box(part, m.rim, 0, 0.164, 0.096, 0.011, 0.031, 0.018));
  disc(hub, m.rotor, 0, 0, 0.081, 0.095, 0.023, 40);
  ring(hub, m.rim, 0, 0, 0.104, 0.09, 0.0035, 48, 5);
  pattern(hub, 5, (part) => {
    // Five exposed nuts in recesses between the points of the centre cap.
    disc(part, m.black, 0, 0.06, 0.097, 0.029, 0.009, 12);
    disc(part, m.rotor, 0, 0.057, 0.101, 0.015, 0.012, 10);
    disc(part, m.chrome, 0, 0.057, 0.11, 0.011, 0.014, 6);
    const key = group(part);
    key.rotation.z = Math.PI / 5;
    extrude(
      key,
      m.rim,
      [
        [-0.018, 0.021],
        [-0.022, 0.086],
        [0.022, 0.086],
        [0.018, 0.021],
      ],
      0.015,
      0.002,
    ).position.z = 0.11;
    extrude(
      key,
      m.trim,
      [
        [-0.009, 0.061],
        [-0.015, 0.077],
        [0.015, 0.077],
        [0.009, 0.061],
      ],
      0.003,
      0.001,
    ).position.z = 0.121;
  });
  disc(hub, m.rim, 0, 0, 0.111, 0.035, 0.019, 24);
  for (const y of [-0.006, 0.006]) box(hub, m.black, 0, y, 0.121, 0.019, 0.003, 0.002);
  box(hub, m.black, 0, 0, 0.121, 0.003, 0.021, 0.002).rotation.z = -0.92;
}

function cover(hub, m) {
  spin(hub, m.rim, [
    [0.19, 0.067],
    [0.19, 0.084],
    [0.186, 0.09],
    [0.171, 0.093],
    [0.166, 0.089],
    [0.166, 0.071],
  ]);
  spin(hub, m.rim, [
    [0.126, 0.084],
    [0.125, 0.098],
    [0.117, 0.101],
    [0.048, 0.114],
    [0.04, 0.111],
    [0.04, 0.094],
  ]);
  ring(hub, m.chrome, 0, 0, 0.09, 0.185, 0.002, 48, 5);
  pattern(hub, 16, (part) => {
    box(part, m.rim, 0, 0.145, 0.085, 0.012, 0.051, 0.023, 0.003, 1).rotation.x = -0.148;
  });
  disc(hub, m.glass, 0, 0, 0.106, 0.043, 0.013, 36);
  ring(hub, m.chrome, 0, 0, 0.114, 0.043, 0.0033, 32, 5);
  box(hub, m.chrome, 0, 0, 0.114, 0.085, 0.006, 0.004).rotation.z = 0.652;
}

function steel(hub, m) {
  // Concave silver stamping, eight ventilation slots and a five-nut cap.
  spin(hub, m.rim, [
    [0.193, 0.068],
    [0.19, 0.098],
    [0.185, 0.104],
    [0.173, 0.095],
    [0.167, 0.085],
    [0.167, 0.069],
  ]);
  spin(hub, m.rim, [
    [0.113, 0.062],
    [0.112, 0.096],
    [0.092, 0.115],
    [0.083, 0.117],
    [0.076, 0.107],
    [0.073, 0.07],
  ]);
  pattern(hub, 8, (part) => {
    const spoke = extrude(
      part,
      m.rim,
      [
        [-0.041, 0.093],
        [-0.025, 0.18],
        [0.025, 0.18],
        [0.041, 0.093],
      ],
      0.018,
      0.004,
    );
    spoke.rotation.x = -0.21;
    spoke.position.z = 0.121;
    box(part, m.chrome, 0, 0.129, 0.097, 0.006, 0.067, 0.006).rotation.x = -0.212;
  });
  disc(hub, m.black, 0, 0, 0.097, 0.079, 0.023, 32);
  disc(hub, m.chrome, 0, 0, 0.112, 0.074, 0.031, 32, 0.067);
  pattern(hub, 5, (part) => {
    disc(part, m.rotor, 0, 0.057, 0.127, 0.014, 0.014, 12);
    disc(part, m.rim, 0, 0.057, 0.137, 0.011, 0.016, 6);
  });
  disc(hub, m.rim, 0, 0, 0.13, 0.042, 0.015, 32, 0.037);
  disc(hub, m.glass, 0, 0, 0.139, 0.013, 0.005, 20).scale.x = 1.96;
}

export function wheel(m, r, kind) {
  const hub = group();
  const truck = kind === "pickup",
    coupe = kind === "coupe";
  const rim = truck ? 0.2 : coupe ? 0.198 : 0.188;
  const width = truck ? 0.1125 : coupe ? 0.1075 : 0.096;
  tyre(hub, r, rim, width, truck, coupe);
  disc(hub, m.black, 0, 0, -0.011, rim - 0.003, 0.144, 48);
  disc(hub, m.rotor, 0, 0, 0.063, rim - 0.072, 0.004, 40);
  spin(hub, m.chrome, [
    [rim - 0.013, -0.084],
    [rim, -0.081],
    [rim, 0.08],
    [rim - 0.001, 0.094],
    [rim - 0.009, 0.098],
    [rim - 0.015, 0.088],
  ]);
  if (coupe) z31(hub, m);
  else if (truck) steel(hub, m);
  else cover(hub, m);
  // Valve seated inside the edge of one vent.
  const valve = group(hub);
  valve.rotation.z = truck ? 0.39 : 0.21;
  disc(valve, m.black, 0, rim - 0.029, 0.097, 0.005, 0.043, 7);
  return batch(hub);
}

// A wheelhouse is open below the hub. A full disc here would poke 62 mm
// through the road and into the reflected wheel on the turntable.
export function wheelHouse(parent, m, d, sign, z, base, well) {
  const { w, r, truck } = d;
  const arc = (radius) => [
    [-radius, base],
    ...Array.from({ length: 25 }, (_, i) => {
      const a = (i * Math.PI) / 24;
      return [-radius * Math.cos(a), r + radius * Math.sin(a)];
    }),
    [radius, base],
  ];
  function shape(line, x, depth) {
    const liner = extrude(parent, m.black, line, depth);
    liner.rotation.y = -half;
    liner.position.set(sign * x, 0, z);
  }
  shape(arc(well + 0.012), w - 0.245, 0.018);
  const edge = w - 0.025,
    centre = w - 0.247;
  shape([...arc(well - 0.023), ...arc(well - 0.008).reverse()], (centre + edge) / 2, edge - centre);
  rod(parent, m.trim, [sign * (centre - 0.01), r, z], [sign * (w - 0.135), r, z], 0.054, 12);
  const length = truck ? 0.191 : 0.215;
  const flap = box(
    parent,
    m.rubber,
    sign * (w - 0.094),
    r - 0.006 - length / 2,
    z - well - 0.031,
    0.17,
    length,
    0.014,
    0.005,
    1,
  );
  flap.rotation.x = 0.09;
}
