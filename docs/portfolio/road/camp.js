import * as T from "../../web/vendor/three.module.min.js";
import { slope } from "./terrain.js";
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

function trailKit(body, trim, rim, web) {
  const shell = finish(0xe9e8da, 0.234, 0.266);
  const underside = finish(0x181c26, 0.393, 0.068);
  const lens = finish(0x29415a, 0.132, 0.68, { side: T.DoubleSide });
  const helmet = group(body, 0.35, 0.041, 1.39);
  helmet.rotation.y = -1.185;
  // A projecting peak, a wraparound visor with recessed hinges, and the
  // extended chin piece of the white dual-sport helmet.
  oval(helmet, shell, 0, 0.162, -0.009, 0.272, 0.296, 0.33, 32);
  oval(helmet, trim, 0, 0.047, -0.018, 0.254, 0.096, 0.286, 24);
  box(helmet, shell, 0, 0.081, 0.115, 0.219, 0.113, 0.17, 0.052, 4).rotation.x = -0.286;
  box(helmet, trim, 0, 0.088, 0.196, 0.099, 0.041, 0.022, 0.01, 3).rotation.x = -0.346;
  for (let j = -1; j <= 1; j++) box(helmet, web, 0, 0.089 + j * 0.011, 0.21, 0.071, 0.003, 0.005);
  const at = (s, v) => {
    const a = s * 1.52;
    return [
      0.14 * sin(a) * (1 - 0.12 * v * v),
      0.118 + 0.103 * v + 0.023 * s * s,
      0.019 + (0.167 - 0.035 * v) * cos(a),
    ];
  };
  cloth(helmet, lens, (u, v) => at(2 * u - 1, v), 32, 8);
  const edge = (v) => Array.from({ length: 23 }, (_, i) => at((i - 11) / 11, v));
  for (const v of [0, 1]) hose(helmet, underside, edge(v), 0.005, false, 25, 6);
  const crest = shell.clone();
  crest.side = T.DoubleSide;
  cloth(
    helmet,
    crest,
    (u, v) => {
      const s = 2 * u - 1;
      return [
        s * (0.108 + 0.015 * v),
        0.255 - 0.036 * s * s - 0.021 * v + 0.034 * sin(v * PI),
        0.061 + 0.193 * v - 0.065 * s * s,
      ];
    },
    18,
    8,
  );
  for (const s of [-1, 1]) {
    hose(
      helmet,
      shell,
      [
        [s * 0.092, 0.236, 0.117],
        [s * 0.115, 0.243, 0.151],
        [s * 0.124, 0.199, 0.19],
      ],
      0.006,
      false,
      9,
      6,
    );
    rod(helmet, trim, [s * 0.125, 0.176, 0.008], [s * 0.144, 0.176, 0.008], 0.029, 16);
    rod(helmet, rim, [s * 0.144, 0.176, 0.008], [s * 0.148, 0.176, 0.008], 0.013, 8);
    hose(
      helmet,
      shell,
      [
        [s * 0.138, 0.178, 0.024],
        [s * 0.129, 0.201, 0.078],
        [s * 0.112, 0.239, 0.148],
      ],
      0.009,
      false,
      10,
      6,
    );
    hose(
      helmet,
      underside,
      [
        [s * 0.061, 0.276, 0.059],
        [s * 0.077, 0.287, -0.019],
        [s * 0.065, 0.266, -0.102],
      ],
      0.008,
      false,
      10,
      6,
    );
    hose(
      helmet,
      trim,
      [
        [s * 0.129, 0.13, 0.017],
        [s * 0.132, 0.112, -0.024],
        [s * 0.114, 0.105, -0.085],
        [s * 0.084, 0.103, -0.124],
        [s * 0.058, 0.114, -0.153],
        [s * 0.002, 0.128, -0.171],
      ],
      0.007,
      false,
      22,
      6,
    );
    const boot = group(body, -0.33 + s * 0.067, 0.043, 1.453 + s * 0.046);
    boot.rotation.y = -0.249 + s * 0.146;
    box(boot, trim, 0, 0.019, 0, 0.122, 0.036, 0.294, 0.015);
    box(boot, web, 0, 0.069, -0.006, 0.119, 0.099, 0.277, 0.047, 3);
    box(boot, trim, 0, 0.064, 0.092, 0.123, 0.082, 0.107, 0.036, 3);
    box(boot, web, 0, 0.163, -0.071, 0.114, 0.215, 0.129, 0.049, 3).rotation.x = -0.093;
    for (let j = 0; j < 3; j++) {
      box(boot, trim, 0, 0.127 + 0.056 * j, -0.054, 0.121, 0.035, 0.129, 0.017);
      box(boot, rim, s * 0.056, 0.127 + 0.056 * j, -0.022, 0.016, 0.025, 0.042, 0.004);
    }
    box(boot, trim, 0, 0.139, -0.127, 0.093, 0.159, 0.033, 0.016, 3).rotation.x = -0.09;
    box(boot, rim, 0, 0.179, -0.145, 0.071, 0.013, 0.004, 0.002).rotation.x = -0.09;
    box(boot, trim, 0, 0.264, -0.14, 0.027, 0.067, 0.012, 0.005).rotation.x = -0.238;
    for (let i = 0; i < 8; i++) box(boot, trim, 0, 0.011, 0.125 - i * 0.036, 0.123, 0.019, 0.021, 0.004);
    const cuff = ring(boot, trim, 0, 0.274, -0.079, 0.051, 0.012, 18, 6);
    cuff.rotation.x = half;
    cuff.scale.y = 1.16;
    oval(boot, underside, 0, 0.275, -0.079, 0.099, 0.008, 0.117, 16);
  }
}
function floorAt(parent, x, z) {
  const point = parent.localToWorld(new T.Vector3(x, 0, z));
  return slope(point.x, point.z) - point.y;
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
  const cover = finish(0x657071, 0.947, 0.021, { map: grey.map, side: T.DoubleSide });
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
      false,
      36,
      6,
    );
    hose(
      body,
      rim,
      path((t) => dome((t - 0.5) * PI, (t * 2 - 1) * s, 0.017)),
      0.008,
      false,
      36,
      6,
    );
    hose(
      body,
      web,
      path((t) => dome((t - 0.5) * PI, s, 0.009)),
      0.011,
      false,
      36,
      6,
    );
    hose(
      body,
      web,
      path((t) => dome(s * half, t * 2 - 1, 0.007)),
      0.012,
      false,
      36,
      6,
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
      false,
      36,
      6,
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
    rod(
      body,
      rim,
      [s * 0.73, floorAt(body, s * 0.73, 1.984) - 0.018, 1.984],
      [s * 0.672, 1.12, 1.906],
      0.013,
    );
    rod(body, web, [s * 0.672, 1.098, 1.906], [s * 1.038, 0.052, 1.412], 0.014);
    const cord = finish(0xd5cac2, 0.79);
    for (const [x, z, y, X, Z] of [
      [0.672, 1.906, 1.109, 1.452, 2.182],
      [0.893, -0.93, 0.515, 1.576, -0.954],
    ]) {
      const ground = floorAt(body, X * s, Z);
      rod(body, cord, [x * s, y, z], [X * s, ground + 0.037, Z], 0.004);
      rod(body, rim, [X * s, ground - 0.048, Z], [X * s, ground + 0.075, Z], 0.009);
      rod(body, fly, [X * s, ground + 0.047, Z], [X * s, ground + 0.091, Z], 0.013);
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

  // Woven groundsheet. The contact patches are baked in its own UVs so
  // the shadows follow the folds even when the lantern is the only light.
  const mat = drawing(640, 576, (g, w, h) => {
    g.fillStyle = "#8a9689";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i <= w; i += 3) {
      g.fillStyle = i % 12 ? "#2f31312a" : "#e8e7ce2b";
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
    g.strokeStyle = "#5b5e58";
    g.lineWidth = 11;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.lineWidth = 1.96;
    g.strokeStyle = "#e8dfc47b";
    g.setLineDash([6, 3]);
    g.strokeRect(6, 6, w - 12, h - 12);
    for (const [x, z, a, b] of [
      [0.35, 1.375, 0.213, 0.266],
      [-0.26, 1.396, 0.103, 0.186],
      [-0.406, 1.492, 0.108, 0.207],
    ]) {
      g.save();
      g.translate((x / 1.171 + 0.5) * w, (1 - (z - 0.872) / 1.041) * h);
      g.scale((a * w) / 1.171, (b * h) / 1.041);
      const shade = g.createRadialGradient(0, 0, 0.173, 0, 0, 1.25);
      shade.addColorStop(0, "#0d0b0af1");
      shade.addColorStop(0.43, "#0d0b0aac");
      shade.addColorStop(1, "#24171100");
      g.fillStyle = shade;
      g.fillRect(-1.25, -1.25, 2.5, 2.5);
      g.restore();
    }
  });
  const tarp = finish(0xffffff, 0.941, 0.012, { map: mat, side: T.DoubleSide });
  cloth(body, tarp, (u, v) => [
    (u - 0.5) * 1.171,
    0.039 + 0.006 * sin(u * 24 + v * 0.7) + 0.002 * sin(v * 31),
    0.872 + v * 1.041,
  ]);
  box(body, finish(0xc7782c, 0.947), -0.236, 0.161, -0.041, 0.643, 0.114, 1.767, 0.049);
  const sleeping = finish(0x42728d, 0.825, 0.032, { map: grey.map });
  for (let j = 0; j < 13; j++)
    box(body, sleeping, -0.237, 0.247, -0.728 + 0.109 * j, 0.625, 0.131, 0.163, 0.064);
  box(body, grey, -0.263, 0.369, -0.669, 0.56, 0.163, 0.34, 0.078, 4).rotation.y = 0.073;
  // A packed stuff sack beside the pillow, with two cinch straps.
  const sack = group(body, 0.372, 0.238, -0.726);
  sack.rotation.y = -0.182;
  const bag = finish(0x9e582c, 0.867, 0.045, { map: grey.map });
  box(sack, bag, 0, 0, 0, 0.455, 0.298, 0.313, 0.136, 4);
  for (const s of [-1, 1]) {
    ring(sack, trim, 0.105 * s, 0, 0, 0.152, 0.014, 32, 6).rotation.y = half;
    box(sack, web, 0.105 * s, 0.02, 0.153, 0.053, 0.066, 0.015, 0.006);
    box(sack, rim, 0.105 * s, 0.031, 0.163, 0.032, 0.016, 0.009, 0.003);
  }
  hose(
    sack,
    trim,
    [
      [-0.112, 0.145, 0],
      [-0.071, 0.193, 0],
      [0.066, 0.189, 0],
      [0.112, 0.145, 0],
    ],
    0.014,
    false,
    14,
    6,
  );
  // Join the two zipper tapes at the crown of the door.
  box(body, trim, 0, 0.976, 0.885, 0.056, 0.044, 0.038, 0.01);
  rod(body, rim, [0, 0.967, 0.861], [0, 0.932, 0.849], 0.005, 8);
  ring(body, rim, 0, 0.926, 0.843, 0.01, 0.0025, 12, 5);
  // Soft liner, stitched inner ribs, mesh pocket and an overhead lantern.
  const tape = finish(0x686863, 0.882);
  for (const j of [-0.778, -0.284, 0.294, 0.899]) {
    hose(
      body,
      tape,
      path((t) => dome((t - 0.5) * PI, j, -0.067)),
      0.006,
      false,
      42,
      6,
    );
  }
  for (const s of [-1, 1]) {
    hose(
      body,
      trim,
      path((t) => dome(s * 0.994, t * 1.91 - 1, -0.07)),
      0.007,
      false,
      26,
      6,
    );
  }
  const rear = finish(0x444758, 0.94, 0.011, { map: grey.map, side: T.DoubleSide });
  cloth(body, rear, (u, v) => {
    const a = (u - 0.5) * PI;
    const [x, y, z] = dome(a, -1, -0.054);
    return [x, 0.041 + v * (y - 0.041), z + 0.012 + 0.019 * sin(a * 21) * v];
  });
  const pocket = finish(0x22282c, 0.94, 0.013, { map: grey.map });
  box(body, pocket, 0.382, 0.336, -1.165, 0.517, 0.302, 0.035, 0.014);
  box(body, tape, 0.382, 0.493, -1.158, 0.524, 0.017, 0.049, 0.005);
  box(body, web, 0.492, 0.52, -1.173, 0.161, 0.123, 0.024, 0.01).rotation.z = -0.096;
  box(body, grey, 0.481, 0.557, -1.173, 0.149, 0.05, 0.025, 0.004).rotation.z = -0.096;
  const light = luminous(0xfff3ca);
  rod(body, web, [0.213, 1.405, 0.115], [0.213, 1.229, 0.115], 0.004, 6);
  ring(body, rim, 0.213, 1.217, 0.115, 0.024, 0.003, 12, 5);
  cylinder(body, trim, 0.213, 1.183, 0.115, 0.079, 0.046, 24);
  cylinder(body, light, 0.213, 1.131, 0.115, 0.071, 0.071, 24);
  cylinder(body, trim, 0.213, 1.091, 0.115, 0.072, 0.012, 24);
  trailKit(body, trim, rim, web);
  batch(body, "camp");
  shadow(camp, 0, 0.011, 0.187, 3.17, 3.977, 0.739, 0.56);
  return { body, light, cover };
}

function table(parent, lamp) {
  const t = group(parent, -1.87, 0, 0.659);
  t.position.y = floorAt(parent, t.position.x, t.position.z);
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
  return {
    table: t,
    shine(dark) {
      glass.color.setRGB(0.801 + dark * 3.96, 0.661 + dark * 0.973, 0.51 - dark * 0.309);
      lamp.intensity = dark * 2.22;
      halo.material.opacity = dark * 0.69;
    },
  };
}

export function campsite(parent, lamp, inside) {
  const camp = group(parent, 5.138, -0.033, 3.043);
  camp.rotation.y = -2.435;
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
  const { body, light, cover } = tent(camp, fly, grey, trim, rim, web);
  const { table: picnic, shine } = table(camp, lamp);
  camp.traverse((o) => o.layers.enable(2));
  inside.position.copy(camp.localToWorld(new T.Vector3(0.201, 1.003, 0.16)));
  return {
    body,
    picnic,
    camp,
    light,
    illuminate(dark) {
      light.color.setRGB(0.661 + dark * 3.9, 0.661 + dark * 1.6, 0.611 + dark * 0.114);
      fly.emissive.setRGB(0.028 + dark * 1.249, 0.029 + dark * 0.514, 0.004 + dark * 0.058);
      grey.emissive.setRGB(0.034 + dark * 0.327, 0.032 + dark * 0.171, 0.052 + dark * 0.051);
      cover.emissive.setRGB(0.012 + dark * 0.057, 0.016 + dark * 0.027, 0.019 + dark * 0.006);
      inside.intensity = dark * 1.78;
      shine(dark);
    },
  };
}
