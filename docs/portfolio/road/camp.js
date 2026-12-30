import * as T from "../../web/vendor/three.module.min.js";
import {
  batch,
  box,
  cylinder,
  drawing,
  finish,
  group,
  half,
  hose,
  luminous,
  mesh,
  oval,
  ring,
  rod,
  seed,
  shadow,
} from "../arcade/parts.js";

const { abs, sin, cos, sqrt, PI } = Math;
const { lerp } = T.MathUtils;

function cloth(parent, material, point, m = 27, n = 16) {
  const g = new T.PlaneGeometry(1, 1, m, n);
  const pos = g.attributes.position,
    uv = g.attributes.uv;
  for (let j = 0; j < pos.count; j++) pos.setXYZ(j, ...point(uv.getX(j), uv.getY(j)));
  g.computeVertexNormals();
  return mesh(parent, material, g);
}

function tent(camp, fly, grey, trim, rim, web) {
  const body = group(camp);
  // Arched yellow fly over a separate, open grey inner. The two crossed
  // poles follow the same curved skin as the seams and the guy lines.
  function dome(a, t, k = 0) {
    const w = 1.003 - 0.061 * t * t + k;
    const h = 1.434 * sqrt(1 - 0.447 * t * t) + k;
    const pleat = 0.013 * sin(a * 18 + t * 5) * abs(t) + 0.0044 * sin(36 * a + t * 18);
    return [w * sin(a) * (1 + pleat), 0.072 + (h + pleat) * cos(a), -0.166 + 1.038 * t];
  }
  cloth(body, fly, (u, v) => dome((u - 0.5) * PI, v * 2 - 1), 51, 28);
  cloth(body, fly, (u, v) => {
    const a = (u - 0.5) * PI;
    const [x, y, z] = dome(a, -1);
    return [x, 0.017 + v * (y - 0.017), z - 0.153 * sin(v * PI) * cos(a)];
  });
  const cover = finish(0x212832, 0.947, 0.021, { side: T.DoubleSide });
  cloth(body, cover, (u, v) => {
    const [x, y, z] = dome((u - 0.5) * PI, v * 1.93 - 1.003, -0.052);
    return [x, y, z];
  });
  box(body, trim, 0, 0.038, -0.165, 1.952, 0.119, 2.134, 0.024);
  const path = (at, n = 34) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
  for (const s of [-1, 1]) {
    hose(
      body,
      web,
      path((t) => dome((t - 0.5) * PI, (t * 2 - 1) * s, 0.007)),
      0.014,
    );
    hose(
      body,
      rim,
      path((t) => dome((t - 0.5) * PI, (t * 2 - 1) * s, 0.017)),
      0.008,
    );
    hose(
      body,
      web,
      path((t) => dome((t - 0.5) * PI, s, 0.009)),
      0.011,
    );
    hose(
      body,
      web,
      path((t) => dome(s * half, t * 2 - 1, 0.007)),
      0.012,
    );
    // Rolled door and the grey reveal sewn along the entrance.
    const jamb = (a, t) => {
      const p = dome(a * half * s, 1, -0.004);
      const x = s * (0.554 + 0.08 * a) * sin(a * 1.94);
      const y = 0.091 + 0.886 * cos(a * half);
      return [lerp(x, p[0], t), lerp(y, p[1], t), 0.883 + 0.032 * sin(a * 14 + t * 10)];
    };
    cloth(body, grey, jamb, 27, 8);
    hose(
      body,
      trim,
      path((t) => jamb(t, 0)),
      0.017,
    );
    hose(
      body,
      grey,
      [
        [s * 0.617, 0.103, 0.905],
        [s * 0.652, 0.329, 0.93],
        [s * 0.604, 0.573, 0.912],
        [s * 0.441, 0.794, 0.896],
      ],
      0.04,
    );
    for (const y of [0.211, 0.547])
      rod(body, web, [s * 0.625, y, 0.936], [s * 0.625, y + 0.044, 0.936], 0.043);
    // The front awning is pitched under two thin supporting rods.
    cloth(body, fly, (u, v) => {
      const a = lerp(0.431, half, u);
      const p = dome(a * s, 1, 0.008);
      const x = s * (0.672 + u * 0.37);
      const h = 1.052 * (1 - u) + 0.042;
      return [
        lerp(p[0], x, v) - s * 0.034 * sin(u * PI) * sin(v * PI),
        lerp(p[1], h, v) - 0.073 * sin(v * PI),
        lerp(p[2], 1.906 - 0.494 * u, v),
      ];
    });
    rod(body, rim, [s * 0.73, 0.05, 1.984], [s * 0.672, 1.12, 1.906], 0.013);
    rod(body, web, [s * 0.672, 1.098, 1.906], [s * 1.038, 0.052, 1.412], 0.014);
    const cord = finish(0xd5cac2, 0.79);
    for (const [x, z, y, X, Z] of [
      [0.672, 1.906, 1.109, 1.452, 2.182],
      [0.893, -0.93, 0.515, 1.576, -0.954],
    ]) {
      rod(body, cord, [x * s, y, z], [X * s, 0.05, Z], 0.004);
      rod(body, rim, [X * s, -0.048, Z], [X * s, 0.085, Z], 0.009);
      rod(body, fly, [X * s, 0.069, Z], [X * s, 0.119, Z], 0.013);
    }
  }
  cloth(body, grey, (u, v) => {
    const a = u * 2 - 1,
      p = dome(a * 0.431, 1, 0.014);
    return [
      lerp(p[0], 0.681 * a, v),
      lerp(p[1], 1.072 + 0.02 * a * a, v) - 0.084 * sin(v * PI) + 0.011 * sin(u * 27),
      lerp(0.868, 1.918, v),
    ];
  });
  hose(
    body,
    web,
    [
      [-0.683, 1.096, 1.909],
      [-0.35, 1.077, 1.915],
      [0, 1.073, 1.918],
      [0.349, 1.073, 1.915],
      [0.683, 1.098, 1.909],
    ],
    0.012,
  );

  const tarp = finish(0x797e71, 0.941, 0.012, { side: T.DoubleSide });
  cloth(body, tarp, (u, v) => [
    (u - 0.5) * 1.171,
    0.035 + 0.013 * sin(u * 24 + v * 0.7) + 0.004 * sin(v * 31),
    0.872 + v * 1.041,
  ]);
  box(body, finish(0xc7782c, 0.947), -0.236, 0.161, -0.041, 0.643, 0.114, 1.767, 0.049);
  const sleeping = finish(0x355f72, 0.799);
  for (let j = 0; j < 13; j++)
    box(body, sleeping, -0.237, 0.247, -0.728 + 0.109 * j, 0.625, 0.131, 0.163, 0.064);
  oval(body, grey, -0.263, 0.29, 0.583, 0.535, 0.223, 0.32);
  batch(body, "camp");
  shadow(camp, 0, 0.023, 0.187, 3.17, 3.977, 0.897, 0.76);
}

function table(parent, lamp) {
  const t = group(parent, -2.01, 0, 0.445);
  t.rotation.y = -0.23;
  const bamboo = finish(0xae753f, 0.887),
    aluminum = finish(0xb9bbb8, 0.37, 0.786);
  const trim = finish(0x18212b, 0.671);
  for (const side of [-1, 1]) {
    for (const o of [-1, 1])
      rod(t, aluminum, [o * 0.203, 0.012, side * 0.26], [-o * 0.233, 0.442, side * 0.26], 0.014);
    rod(t, trim, [side * 0.215, 0.448, -0.322], [side * 0.215, 0.448, 0.322], 0.022);
  }
  for (let i = 0; i < 9; i++) box(t, bamboo, 0, 0.473, (i - 4) * 0.076, 0.515, 0.029, 0.071, 0.005);
  const enamel = finish(0xd6e7d7, 0.329, 0.174);
  cylinder(t, enamel, -0.103, 0.543, 0.19, 0.049, 0.113, 21);
  ring(t, enamel, -0.164, 0.546, 0.19, 0.037, 0.008, 17);
  cylinder(t, trim, -0.103, 0.601, 0.19, 0.051, 0.006, 25);
  cylinder(t, finish(0x422c25, 0.21), -0.103, 0.604, 0.19, 0.045, 0.002, 22);
  const thermos = finish(0x3c614b, 0.529, 0.41);
  cylinder(t, thermos, 0.121, 0.653, -0.175, 0.058, 0.334, 26);
  cylinder(t, aluminum, 0.121, 0.848, -0.175, 0.056, 0.055, 22);
  for (const y of [0.51, 0.812]) cylinder(t, trim, 0.121, y, -0.175, 0.06, 0.029, 21);
  const glass = luminous(0xffe1ac);
  for (const [y, r, h] of [
    [0.529, 0.072, 0.083],
    [0.747, 0.086, 0.027],
    [0.773, 0.059, 0.032],
  ])
    cylinder(t, trim, 0.034, y, 0.061, r, h, 21);
  cylinder(t, glass, 0.034, 0.653, 0.061, 0.061, 0.159, 28);
  for (const a of [0, half, PI, -half]) {
    const x = 0.034 + 0.067 * sin(a),
      z = 0.061 + 0.067 * cos(a);
    rod(t, trim, [x, 0.56, z], [x, 0.744, z], 0.004, 6);
  }
  ring(t, aluminum, 0.034, 0.792, 0.061, 0.082, 0.005, 20);
  batch(t, "camp table");
  lamp.position.copy(t.localToWorld(new T.Vector3(0.034, 0.692, 0.061)));
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      color: 0xffa24c,
      map: drawing(128, 128, (g, w, h) => {
        const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        glow.addColorStop(0, "white");
        glow.addColorStop(0.24, "#ffffff54");
        glow.addColorStop(0.62, "#ffffff17");
        glow.addColorStop(1, "#ffffff00");
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);
      }),
    }),
  );
  halo.scale.setScalar(0.874);
  halo.position.set(0.037, 0.661, 0.139);
  halo.renderOrder = 8;
  t.add(halo);
  return (dark) => {
    glass.color.setRGB(0.801 + dark * 3.96, 0.661 + dark * 0.973, 0.51 - dark * 0.309);
    lamp.intensity = dark * 2.22;
    halo.material.opacity = dark * 0.69;
  };
}

export function campsite(parent, lamp, inside) {
  const camp = group(parent, 5.138, -0.033, 3.043);
  camp.rotation.y = -1.675;
  const textile = drawing(
    156,
    156,
    (g, w, h) => {
      const random = seed(941);
      g.fillStyle = "#f2eedf";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#27262823";
      for (let i = 0; i < 156; i += 13) {
        g.fillRect(i, 0, 1, h);
        g.fillRect(0, i, w, 1);
      }
      for (let i = 0; i < 1948; i++) g.fillRect(random() * w, random() * h, 2, 2);
    },
    4,
  );
  const glow = drawing(128, 128, (g, w, h) => {
    const l = g.createRadialGradient(68, 86, 3, 68, 86, 78);
    l.addColorStop(0, "#fff1c2");
    l.addColorStop(0.39, "#ffeab2");
    l.addColorStop(0.75, "#b79141");
    l.addColorStop(1, "#875c38");
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
  });
  const fly = finish(0xa5d734, 0.83, 0.011, { map: textile, emissiveMap: glow, side: T.DoubleSide });
  const grey = finish(0xd2d3de, 0.818, 0.019, { map: textile, side: T.DoubleSide });
  const trim = finish(0x282630, 0.789),
    rim = finish(0xc5c3bd, 0.433, 0.719),
    web = finish(0x534f3e, 0.84);
  tent(camp, fly, grey, trim, rim, web);
  const lantern = table(camp, lamp);
  camp.traverse((o) => o.layers.enable(2));
  inside.position.copy(camp.localToWorld(new T.Vector3(-0.146, 0.463, 0.913)));
  return (dark) => {
    fly.emissive.setRGB(0.028 + dark * 1.249, 0.029 + dark * 0.514, 0.004 + dark * 0.058);
    grey.emissive.setRGB(0.034 + dark * 0.327, 0.032 + dark * 0.171, 0.052 + dark * 0.051);
    inside.intensity = dark * 3.194;
    lantern(dark);
  };
}
