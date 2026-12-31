import * as T from "../../web/vendor/three.module.min.js";
import { createModel, paint } from "../../web/model.js";
import { inlineFour, sportTourer } from "../../web/bikes.js";
import { group, mesh, finish, turn, half, plane, drawing } from "./parts.js";
import { discFinish, optic, windscreen, tourerMark } from "../../web/tourer.js";
import { badge } from "./cars.js";

const { metal, lacquer, rubber, leather, glass, tread, tailLens, reflector } = paint;
const black = 0x181a20,
  iron = 0x535461,
  chrome = 0xe4ded8,
  alloy = 0x929197,
  white = 0xf4f3ee;

// The workshop meshes already carry sRGB paint and finish IDs at each vertex.
// Translate those finishes into the same physical lighting used by the cars.
function material(brake) {
  const mat = finish(0xffffff, 0.51, 0.1, { side: T.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.brake = brake;
    shader.vertexShader =
      "attribute vec4 paint; varying float coat; varying vec2 lensUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n coat=paint.w; lensUV=uv;",
      );
    shader.fragmentShader =
      "varying float coat; varying vec2 lensUV; uniform float brake;\n" +
      optic +
      discFinish +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `
      #include <roughnessmap_fragment>
      if(abs(coat-1.)<.5)roughnessFactor=.34;
      else if(abs(coat-5.)<.5)roughnessFactor=.235;
      else if(abs(coat-7.)<.5 || coat>33.5)roughnessFactor=.14;
      else if(abs(coat-17.)<.5)roughnessFactor=.86;
     `,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          `
      #include <metalnessmap_fragment>
      if(abs(coat-1.)<.5)metalnessFactor=.78;
      else if(abs(coat-5.)<.5)metalnessFactor=.26;
      else if(abs(coat-7.)<.5 || abs(coat-34.)<.5)metalnessFactor=.67;
      if(abs(coat-36.)<.5)totalEmissiveRadiance+=vColor.rgb*(.43+brake*2.6);
      if(abs(coat-35.)<.5)totalEmissiveRadiance+=vColor.rgb*.55;
      if(abs(coat-52.)<.5){diffuseColor.rgb*=rotorTone(lensUV);metalnessFactor=.66;roughnessFactor=.416;}
      if(abs(coat-51.)<.5){
        vec3 glass=touringLens(lensUV,normalize(vViewPosition));
        totalEmissiveRadiance+=glass*glass*.82;
        diffuseColor.rgb*=.087;
        metalnessFactor=.3;
        roughnessFactor=.29;
      }
     `,
        );
  };
  return mat;
}
function geometry(m) {
  const g = m.finish(),
    colors = g.attributes.paint;
  const tint = new T.BufferAttribute(new Float32Array(colors.count * 3), 3),
    c = new T.Color();
  for (let i = 0; i < colors.count; i++) {
    c.setRGB(colors.getX(i) / 255, colors.getY(i) / 255, colors.getZ(i) / 255, T.SRGBColorSpace);
    tint.setXYZ(i, c.r, c.g, c.b);
  }
  g.setAttribute("color", tint);
  return g;
}

function suzuki(m, color) {
  const { shell, box, oval, rod, pipe } = m;
  shell(
    [
      [-0.138, 0.813, 0.03, 0.02],
      [-0.048, 0.839, 0.133, 0.072],
      [0.138, 0.914, 0.197, 0.13, 0.158],
      [0.354, 0.94, 0.187, 0.119, 0.217],
      [0.438, 0.926, 0.08, 0.092, 0.115],
      [0.467, 0.912, 0.01, 0.02],
    ],
    white,
  );
  shell(
    [
      [-1.001, 0.891, 0.04, 0.015],
      [-0.823, 0.916, 0.15, 0.049],
      [-0.477, 0.852, 0.162, 0.071],
      [-0.289, 0.816, 0.156, 0.061],
      [-0.093, 0.827, 0.126, 0.047],
      [-0.028, 0.843, 0.07, 0.019],
    ],
    black,
    leather,
    0.61,
  );
  rod([0, 1.044, 0.231], [0, 1.055, 0.231], 0.058, alloy, metal, 24);
  for (const s of [-1, 1]) {
    const x = s * 0.169;
    shellPanel(
      m,
      s,
      [
        [-0.907, 0.873],
        [-0.48, 0.706],
        [0.028, 0.672],
        [0.054, 0.807],
        [-0.31, 0.81],
        [-0.739, 0.899],
      ],
      0.142,
      color,
    );
    pipe(
      [
        [x * 0.85, 0.813, 0.008],
        [x * 1.16, 0.909, 0.141],
        [x * 1.14, 0.95, 0.331],
        [x * 0.75, 0.958, 0.422],
      ],
      0.023,
      color,
      lacquer,
    );
    pipe(
      [
        [x * 0.85, 0.776, 0.008],
        [x * 1.16, 0.87, 0.141],
        [x * 1.14, 0.91, 0.331],
        [x * 0.75, 0.918, 0.422],
      ],
      0.008,
      0xd31f27,
      lacquer,
    );
    for (const path of [0.052, 0.148]) {
      const a = s * path;
      pipe(
        [
          [a, 0.632, 0.399],
          [a, 0.62, 0.459],
          [a * 0.95, 0.46, 0.47],
          [a * 0.96, 0.27, 0.396],
          [a * 1.146, 0.202, 0.254],
          [x, 0.201, 0.091],
        ],
        0.022,
        chrome,
        metal,
      );
    }
    pipe(
      [
        [x, 0.201, 0.132],
        [x, 0.203, 0.032],
        [x, 0.225, -0.168],
      ],
      0.044,
      chrome,
      metal,
    );
    rod([s * 0.203, 0.306, -0.528], [s * 0.158, 0.746, -0.415], 0.018, alloy, metal);
    rod([x, 0.225, -0.144], [s * 0.235, 0.399, -0.978], 0.071, chrome);
    rod([s * 0.235, 0.399, -0.978], [s * 0.236, 0.4, -0.984], 0.058, black);
    rod([s * 0.236, 0.4, -0.984], [s * 0.237, 0.404, -1.006], 0.032, iron);
    rod([x, 0.74, 0.573], [s * 0.216, 0.949, 0.637], 0.043, color, lacquer);
    box(s * 0.21, 0.846, 0.748, 0.122, 0.065, 0.063, 0xf99613, tailLens, [], 0.018);
    rod([s * 0.173, 1.026, 0.68], [s * 0.336, 1.17, 0.619], 0.012, black);
    oval(s * 0.357, 1.182, 0.602, 0.078, 0.05, 0.034, black);
  }
  shell(
    [
      [0.407, 0.895, 0.061, 0.042],
      [0.503, 0.947, 0.248, 0.127, 0.251],
      [0.695, 0.927, 0.216, 0.119, 0.141],
      [0.786, 0.93, 0.184, 0.095, 0.114],
    ],
    color,
  );
  box(0, 0.919, 0.78, 0.357, 0.189, 0.068, black, rubber, [], 0.023);
  box(0, 0.921, 0.816, 0.312, 0.149, 0.02, 0xe8e7d8, reflector, [], 0.009);
  box(0, 1.12, 0.615, 0.357, 0.292, 0.031, 0x293445, glass, [-0.692, 0, 0], 0.012);
  m.surface(
    14,
    20,
    (u, v) => {
      const a = -0.76 + v * 2.26,
        b = (u - 0.5) * 2,
        r = 0.376 - 0.036 * b * b;
      return [b * 0.088, 0.339 + r * Math.cos(a), 0.751 - r * Math.sin(a)];
    },
    color,
    lacquer,
  );
}

function shellPanel(m, s, p, x, col) {
  const center = p.reduce((v, q) => [v[0] + q[0] / p.length, v[1] + q[1] / p.length], [0, 0]);
  p.forEach(([z, y], i) => {
    const [endZ, endY] = p[(i + 1) % p.length];
    m.surface(
      2,
      2,
      (u, v) => [
        s * (x + 0.012 * (1 - v)),
        center[1] * (1 - v) + (y * (1 - u) + endY * u) * v,
        center[0] * (1 - v) + (z * (1 - u) + endZ * u) * v,
      ],
      col,
      lacquer,
    );
  });
}

function wireWheel(m, front, r, dirt) {
  const { ring, rod, box, surface } = m;
  const rim = r - (front ? 0.084 : 0.112),
    wide = front ? 0.053 : 0.074;
  const axis = [0, half, 0];
  surface(
    46,
    14,
    (u, v) => {
      const a = u * turn,
        theta = v * turn,
        q = r - (r - rim) * 0.5 * (1 - Math.cos(theta));
      return [wide * Math.sin(theta), r + q * Math.cos(a), q * Math.sin(a)];
    },
    black,
    tread,
  );
  for (let i = 0; i < 44; i++) {
    const a = (i * turn) / 44;
    for (const s of [-1, 1]) {
      const rad = r - 0.003;
      box(
        wide * s * (i % 2 ? 0.43 : 0.19),
        r + rad * Math.cos(a),
        rad * Math.sin(a),
        wide * 0.77,
        dirt ? 0.019 : 0.011,
        0.026,
        0x202126,
        tread,
        [a, s * 0.17, 0],
      );
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (turn * i) / 12,
      rad = front ? 0.103 : 0.084;
    const y = r + Math.cos(a) * rad,
      z = Math.sin(a) * rad;
    rod([0.071, y, z], [0.075, y, z], 0.006, black, rubber, 6);
    if (!front && i % 2 === 0) rod([0.077, y, z], [0.113, y, z], 0.007, chrome, metal, 6);
  }
  if (!front) {
    ring(0.109, r, 0, 0.091, 0.008, 0x9e8b66, metal, axis);
    for (let i = 0; i < 9; i++) {
      const a = (turn * i) / 9;
      rod([0.102, r, 0], [0.105, r + Math.cos(a) * 0.085, Math.sin(a) * 0.085], 0.011, iron, metal, 7);
    }
  }
  rod([-0.092, r, 0], [0.092, r, 0], 0.053, alloy);
  rod([0.063, r, 0], [0.07, r, 0], front ? 0.125 : 0.104, iron, metal, 26);
  ring(0.073, r, 0, front ? 0.116 : 0.097, 0.009, chrome, metal, axis);
  for (const s of [-1, 1]) {
    ring(s * wide * 0.67, r, 0, rim, 0.012, dirt ? iron : chrome, metal, axis, turn, 38);
    ring(s * wide * 0.59, r, 0, rim - 0.011, 0.009, alloy, metal, axis);
    for (let j = 0; j < 18; j++) {
      const a = (j * turn) / 18 + (s + 1) * 0.068;
      const b = a + (j % 2 ? 0.48 : -0.48);
      rod(
        [s * 0.035, r + 0.049 * Math.cos(b), 0.049 * Math.sin(b)],
        [s * wide * 0.6, r + rim * Math.cos(a), rim * Math.sin(a)],
        0.0027,
        chrome,
        metal,
        5,
      );
    }
  }
}
// The open side of the drive, the brake line and the engine cradle
// remain visible even on the unladen bike in the showroom.
function trailDetails(m, spec) {
  const { box, rod, ring, pipe, oval } = m;
  const dual = spec.id === "klr";
  const blue = spec.color;
  const axis = [0, half, 0];
  box(0.072, 0.412, 0.629, 0.057, 0.107, 0.047, 0x47444a, metal, [0.25, 0, 0], 0.012);
  pipe(
    [
      [0.086, 0.42, 0.63],
      [0.115, 0.65, 0.584],
      [0.124, 0.91, 0.49],
      [0.104, 1.147, 0.491],
      [0.204, 1.15, 0.398],
    ],
    0.006,
    black,
    rubber,
  );
  for (const side of [-1, 1]) {
    const x = side * 0.102;
    rod([x, 0.359, 0.733], [x, 0.393, 0.72], 0.034, iron);
    box(side * 0.134, 0.594, 0.66, 0.014, 0.079, 0.028, 0xde7e21, reflector, [-0.35, 0, 0]);
    box(side * 0.224, 1.142, 0.376, 0.048, 0.057, 0.067, black, rubber, [], 0.007);
    box(side * 0.224, 1.155, 0.343, 0.029, 0.026, 0.011, side === 1 ? 0xd53119 : iron);
    pipe(
      [
        [side * 0.218, 1.139, 0.37],
        [side * 0.139, 1.172, 0.373],
        [0.053 * side, 1.138, 0.369],
        [side * 0.032, 1.073, 0.416],
      ],
      0.0055,
      black,
      rubber,
    );
    // A pivot, heel plate and serrated peg.
    rod([0.135 * side, 0.478, -0.09], [0.15 * side, 0.478, -0.09], 0.023, chrome, metal, 8);
    box(0.189 * side, 0.41, -0.081, 0.089, 0.019, 0.065, 0x29292d, metal);
    for (let i = 0; i < 4; i++) box((0.162 + 0.016 * i) * side, 0.424, -0.081, 0.009, 0.012, 0.063, iron);
    if (!spec.packed) {
      for (let i = 0; i < 7; i++) {
        const a = (turn * i) / 7;
        const y = 0.492 + Math.cos(a) * 0.064,
          z = 0.099 + Math.sin(a) * 0.064;
        rod([0.173 * side, y, z], [0.182 * side, y, z], 0.0065, chrome, metal, 6);
      }
    }
  }
  // Ribbed radiator core behind the cowls and the coolant return.
  box(0, 0.737, 0.39, 0.252, 0.233, 0.055, 0x25262a, metal, [-0.16, 0, 0]);
  for (let i = 0; i < 10; i++) box(0, 0.64 + i * 0.021, 0.43 - i * 0.0035, 0.237, 0.006, 0.017, iron, metal);
  pipe(
    [
      [-0.115, 0.823, 0.392],
      [-0.159, 0.794, 0.358],
      [-0.161, 0.733, 0.258],
      [-0.102, 0.67, 0.246],
    ],
    0.018,
    black,
    rubber,
  );
  if (!dual) {
    for (const s of [-1, 1]) {
      shellPanel(
        m,
        s,
        [
          [0.319, 0.672],
          [0.377, 0.824],
          [0.217, 0.884],
          [0.024, 0.839],
          [0.206, 0.792],
        ],
        0.18,
        black,
      );
      shellPanel(
        m,
        s,
        [
          [0.305, 0.776],
          [0.353, 0.827],
          [0.097, 0.838],
        ],
        0.192,
        white,
      );
      shellPanel(
        m,
        s,
        [
          [-0.702, 0.874],
          [-0.616, 0.823],
          [-0.444, 0.756],
          [-0.587, 0.841],
        ],
        0.161,
        blue,
      );
      pipe(
        [
          [0.114 * s, 0.84, -0.643],
          [0.171 * s, 0.835, -0.591],
          [0.164 * s, 0.649, -0.346],
          [0.119 * s, 0.551, -0.243],
        ],
        0.011,
        0xe7651f,
      );
    }
    box(0, 0.26, 0.134, 0.242, 0.063, 0.309, black, rubber, [], 0.025);
    return;
  }
  // Twin headlamp bowls tucked inside the blue cowl.
  box(0, 1.037, 0.649, 0.367, 0.188, 0.112, blue, lacquer, [-0.227, 0, 0], 0.042);
  box(0, 1.028, 0.697, 0.312, 0.144, 0.039, 0x171d2a, rubber, [-0.22, 0, 0], 0.016);
  box(0, 0.948, 0.653, 0.198, 0.067, 0.104, black, rubber, [-0.31, 0, 0], 0.028);
  for (const s of [-1, 1]) {
    box(0.078 * s, 1.041, 0.711, 0.144, 0.106, 0.032, 0xb3bdce, metal, [-0.23, s * 0.178, s * 0.06], 0.016);
    oval(0.079 * s, 1.039, 0.722, 0.06, 0.045, 0.016, 0xe5e3cd, reflector, [-0.23, s * 0.135, 0]);
    for (let i = 0; i < 6; i++)
      box(0.078 * s + (i - 2.5) * 0.016, 1.04, 0.737, 0.002, 0.067, 0.002, 0xd2d3d0, metal, [-0.23, 0, 0]);
    pipe(
      [
        [s * 0.139, 0.958, 0.68],
        [s * 0.159, 1.02, 0.681],
        [s * 0.189, 1.09, 0.62],
        [s * 0.207, 1.091, 0.541],
      ],
      0.02,
      blue,
      lacquer,
    );
    rod([0.164 * s, 0.957, 0.57], [0.253 * s, 0.936, 0.618], 0.011, black);
    shellPanel(
      m,
      s,
      [
        [0.005, 0.845],
        [0.078, 0.931],
        [0.296, 1.044],
        [0.499, 1.066],
        [0.573, 0.956],
        [0.362, 0.839],
        [0.285, 0.65],
      ],
      0.191,
      blue,
    );
    shellPanel(
      m,
      s,
      [
        [0.024, 0.848],
        [0.184, 0.995],
        [0.317, 1.024],
        [0.281, 0.972],
        [0.115, 0.878],
        [0.268, 0.739],
      ],
      0.207,
      0x101d3d,
    );
    shellPanel(
      m,
      s,
      [
        [0.276, 0.741],
        [0.216, 0.791],
        [0.092, 0.906],
        [0.134, 0.882],
      ],
      0.216,
      0xb6c8dc,
    );
    shellPanel(
      m,
      s,
      [
        [0.251, 1.012],
        [0.337, 1.059],
        [0.535, 1.003],
        [0.509, 0.968],
      ],
      0.209,
      0x132c62,
    );
    shellPanel(
      m,
      s,
      [
        [0.337, 1.039],
        [0.517, 1.007],
        [0.473, 0.993],
      ],
      0.218,
      0x557fc3,
    );
    shellPanel(
      m,
      s,
      [
        [-0.617, 0.8],
        [-0.296, 0.858],
        [-0.126, 0.75],
        [-0.057, 0.775],
        [-0.081, 0.713],
        [-0.503, 0.737],
      ],
      0.164,
      0x1a1f28,
    );
    shellPanel(
      m,
      s,
      [
        [-0.531, 0.832],
        [-0.301, 0.833],
        [-0.113, 0.717],
        [-0.313, 0.806],
      ],
      0.174,
      0x99b7e3,
    );
    for (const [y, z] of [
      [0.808, 0.086],
      [0.93, 0.368],
      [1.024, 0.468],
    ])
      rod([0.208 * s, y, z], [0.218 * s, y, z], 0.007, alloy, metal, 6);
    if (!spec.packed)
      pipe(
        [
          [s * 0.147, 0.541, -0.031],
          [s * 0.212, 0.424, 0.014],
          [s * 0.216, 0.327, 0.252],
          [s * 0.158, 0.611, 0.423],
          [s * 0.097, 0.702, 0.344],
        ],
        0.014,
        iron,
      );
  }
  if (!spec.packed) box(0, 0.28, 0.131, 0.298, 0.076, 0.38, alloy, metal, [], 0.023);
}

function trailBike(m, spec, rolling) {
  const { rod, box, ring, pipe, shell, oval } = m,
    dirt = spec.id === "ktm",
    col = spec.color;
  const axle = 0.74;
  trailDetails(m, spec);
  for (const front of [false, true]) {
    const r = front ? 0.353 : 0.329;
    wireWheel(rolling(front, front ? axle : -axle, r), front, r, dirt);
  }
  for (const s of [-1, 1]) {
    const x = s * 0.102;
    rod([x, 0.323, -0.748], [x, 0.473, -0.019], 0.044, alloy);
    rod([x, 0.418, -0.16], [x, 0.8, -0.724], 0.016, chrome);
    rod([x, 0.821, -0.769], [x, 0.803, 0.078], 0.016, iron);
    rod([x, 0.413, -0.087], [s * 0.084, 0.993, 0.451], 0.026, dirt ? 0xc56124 : iron);
    pipe(
      [
        [x, 0.444, -0.079],
        [x, 0.248, 0.001],
        [x, 0.256, 0.266],
        [0, 0.939, 0.445],
      ],
      0.021,
      iron,
    );
    rod([x, 0.354, 0.745], [x, 0.897, 0.487], 0.024, chrome);
    rod([x, 0.733, 0.572], [x, 1.064, 0.405], 0.032, dirt ? 0xb79753 : alloy);
    rod([x, 0.939, 0.468], [s * 0.038, 0.939, 0.465], 0.033, iron);
    rod([x, 1.045, 0.419], [s * 0.049, 1.045, 0.417], 0.026, alloy);
    if (dirt) rod([x, 0.406, 0.753], [x, 0.658, 0.639], 0.033, white, lacquer);
    else
      for (let i = 0; i < 16; i++)
        rod(
          [x, 0.664 + i * 0.015, 0.598 - i * 0.007],
          [x, 0.675 + i * 0.015, 0.594 - i * 0.007],
          0.033,
          black,
          rubber,
          10,
        );
    rod([0, 0.492, 0.099], [s * 0.167, 0.492, 0.099], 0.106, iron);
    rod([s * 0.166, 0.492, 0.099], [s * 0.173, 0.492, 0.099], 0.091, alloy);
    ring(s * 0.174, 0.492, 0.099, 0.076, 0.008, iron, metal, [0, half, 0]);
    for (let i = 0; i < 8; i++) box(s * 0.071, 0.586 + 0.015 * i, 0.188, 0.142, 0.008, 0.177, alloy);
    rod([x, 0.435, -0.084], [s * 0.223, 0.435, -0.084], 0.019, iron);
    rod([s * 0.152, 0.399, -0.081], [s * 0.238, 0.399, -0.081], 0.012, chrome);
    pipe(
      [
        [0, 1.062, 0.428],
        [x, 1.084, 0.423],
        [s * 0.174, 1.142, 0.403],
        [s * 0.372, 1.137, 0.326],
      ],
      0.015,
      chrome,
    );
    rod([s * 0.235, 1.137, 0.371], [s * 0.394, 1.137, 0.326], 0.024, black, rubber);
    rod([s * 0.216, 1.122, 0.389], [s * 0.38, 1.132, 0.394], 0.006, chrome);
    if (!dirt) {
      if (!spec.packed) {
        rod([s * 0.217, 1.125, 0.39], [s * 0.363, 1.321, 0.38], 0.01, black);
        oval(s * 0.377, 1.356, 0.39, 0.065, 0.047, 0.034, black);
        oval(s * 0.377, 1.356, 0.363, 0.061, 0.042, 0.012, chrome);
      }
      oval(s * 0.263, 0.938, 0.62, 0.045, 0.03, 0.037, 0xf97b18, tailLens);
      rod([x, 0.835, -0.686], [x, 0.967, -0.922], 0.012, iron);
    }
    shellPanel(
      m,
      s,
      [
        [-0.787, 0.889],
        [-0.526, 0.707],
        [-0.094, 0.675],
        [0.084, 0.831],
        [-0.304, 0.883],
      ],
      0.146,
      dirt ? white : col,
    );
    shellPanel(
      m,
      s,
      [
        [-0.054, 0.877],
        [0.283, 0.626],
        [0.464, 0.832],
        [0.369, 0.984],
        [0.166, 0.965],
      ],
      dirt ? 0.165 : 0.196,
      col,
    );
    rod([x, 0.583, 0.33], [x, 0.891, 0.371], 0.034, black);
    pipe(
      [
        [x, 0.893, -0.756],
        [x * 0.8, 0.975, -0.92],
        [x, 0.96, -0.986],
      ],
      0.012,
      black,
    );
    box(s * 0.096, 0.811, -0.946, 0.048, 0.039, 0.032, 0xff9419, tailLens, [], 0.008);
  }
  box(0, 0.454, 0.131, 0.272, 0.214, 0.316, iron, metal, [], 0.056);
  box(0, 0.703, 0.216, 0.221, 0.119, 0.202, iron, metal, [], 0.029);
  rod([0, 0.447, -0.096], [0, 0.785, -0.28], 0.056, iron);
  pipe(
    Array.from({ length: 49 }, (_, i) => [
      0.058 * Math.sin(i),
      0.47 + i * 0.006,
      0.058 * Math.cos(i) - 0.115 - i * 0.0034,
    ]),
    0.009,
    0xe79c38,
  );
  pipe(
    [
      [-0.086, 0.705, 0.251],
      [-0.12, 0.621, 0.376],
      [-0.148, 0.559, 0.304],
      [-0.162, 0.524, 0.053],
      [-0.154, 0.627, -0.29],
      [-0.175, 0.74, -0.55],
    ],
    0.025,
    chrome,
  );
  rod([-0.157, 0.699, -0.419], [-0.173, 0.856, -0.94], 0.068, alloy);
  rod([-0.173, 0.856, -0.94], [-0.173, 0.861, -0.956], 0.041, black);
  for (const [y, end] of [
    [0.235, 0.41],
    [0.423, 0.51],
  ]) {
    rod([0.112, y, -0.744], [0.128, end, -0.051], 0.009, iron, metal, 8);
    for (let i = 1; i < 29; i++) {
      const t = i / 29;
      const b = y + (end - y) * t,
        z = -0.744 + 0.693 * t;
      rod([0.117 + 0.016 * t, b, z], [0.123 + 0.016 * t, b, z], 0.0052, 0xab9974, metal, 5);
    }
  }
  shell(
    [
      [-1.088, 0.967, 0.022, 0.006],
      [-0.92, 0.959, 0.114, 0.024],
      [-0.593, 0.869, 0.132, 0.047],
      [-0.091, 0.818, 0.097, 0.026],
    ],
    col,
  );
  shell(
    [
      [-0.757, 0.922, 0.096, 0.014],
      [-0.576, 0.906, 0.139, 0.045],
      [-0.238, 0.867, 0.144, 0.058],
      [0.027, 0.881, 0.112, 0.063],
      [0.26, 0.984, 0.077, 0.027],
    ],
    black,
    leather,
  );
  shell(
    [
      [-0.071, 0.794, 0.094, 0.023],
      [0.082, 0.85, 0.147, 0.11],
      [0.247, 0.9, dirt ? 0.139 : 0.199, 0.133],
      [0.37, 0.914, 0.136, 0.12],
      [0.434, 0.906, 0.074, 0.031],
    ],
    col,
  );
  rod([0, 1.024, 0.263], [0, 1.054, 0.263], 0.047, black);
  shell(
    [
      [0.494, 0.77, 0.087, 0.022],
      [0.609, 0.834, 0.088, 0.02],
      [0.75, 0.843, 0.093, 0.024],
      [0.887, 0.838, 0.102, 0.027],
      [0.979, 0.822, 0.105, 0.023],
      [1.043, 0.802, 0.099, 0.018],
      [1.077, 0.784, 0.073, 0.011],
      [1.088, 0.779, 0.049, 0.008],
    ],
    col,
  );
  shell(
    [
      [0.353, 0.959, 0.058, 0.044],
      [0.51, 0.987, dirt ? 0.133 : 0.232, 0.139],
      [0.638, 1.01, dirt ? 0.126 : 0.181, 0.148],
      [0.673, 1.027, 0.089, 0.117],
    ],
    dirt ? white : col,
  );
  if (dirt) box(0, 1.032, 0.674, 0.138, 0.133, 0.044, 0xf1efde, reflector, [-0.26, 0, 0], 0.019);
  if (!dirt) {
    if (!spec.packed) {
      const rim = [];
      const point = (u, v) => [
        (u - 0.5) * (0.397 - 0.101 * v),
        1.109 + 0.295 * v - 0.037 * (u * 2 - 1) ** 2,
        0.66 - 0.17 * v - 0.066 * (u * 2 - 1) ** 2,
      ];
      m.surface(18, 9, point, 0x384963, glass);
      for (let i = 0; i <= 12; i++) rim.push(point(i / 12, 1));
      pipe(rim, 0.004, 0x697480, metal);
      for (const s of [0, 1]) {
        rod(point(s, 0), point(s, 1), 0.006, black);
        for (const v of [0.12, 0.29]) {
          const [x, y, z] = point(s ? 0.927 : 0.073, v);
          rod([x, y, z], [x, y, z + 0.009], 0.006, alloy, metal, 8);
        }
      }
    }
    box(0, 0.967, -0.795, 0.297, 0.023, 0.39, black, metal, [], 0.009);
    for (let i = -3; i <= 3; i++) box(0.04 * i, 0.987, -0.805, 0.017, 0.018, 0.331, iron);
  }
  box(0, 0.904, -1.017, 0.173, 0.063, 0.041, 0xc50d1c, tailLens, [], 0.016);
  box(0, 0.811, -0.99, 0.167, 0.145, 0.017, black, rubber, [0.315, 0, 0]);
}

// Joint positions refer to the individual saddle, bars and footrests. The
// rider moves with the bike, with a lower tuck on the two road machines.
function riderModel(spec) {
  const m = createModel(),
    { box, oval, rod, pipe, sleeve } = m;
  const trail = spec.trail,
    gs = spec.id === "gs";
  const color = spec.color;
  const seat = trail ? 0.931 : gs ? 0.865 : 0.823;
  const hip = [0, seat + 0.087, trail ? -0.193 : -0.302];
  const shoulder = [0, seat + (trail ? 0.566 : 0.471), trail ? 0.012 : 0.049];
  const head = [0, shoulder[1] + 0.191, shoulder[2] + (trail ? 0.087 : 0.17)];
  const suit = 0x24242b;
  oval(...hip, 0.192, 0.122, 0.173, black, leather);
  rod(hip, shoulder, 0.134, suit, leather, 18);
  oval(0, shoulder[1] - 0.074, shoulder[2] - 0.063, 0.229, 0.157, 0.143, suit, leather, [
    trail ? 0.38 : 0.64,
    0,
    0,
  ]);
  rod(shoulder, head, 0.084, black, rubber);
  const stripe = 0xf7ede2;
  for (const s of [-1, 1]) {
    const b = [s * 0.181, shoulder[1] - 0.017, shoulder[2]];
    const elbow = [s * 0.275, shoulder[1] - 0.215, shoulder[2] + 0.122];
    const wrist = [s * 0.287, trail ? 1.148 : 1.007, trail ? 0.336 : 0.391];
    sleeve([b, elbow, wrist], 0.076, suit);
    oval(...b, 0.086, 0.076, 0.103, color, leather);
    rod(
      [s * 0.22, b[1] - 0.067, b[2] + 0.044],
      [s * 0.233, b[1] - 0.104, b[2] + 0.069],
      0.079,
      stripe,
      leather,
      16,
    );
    oval(...elbow, 0.073, 0.072, 0.073, black);
    oval(...wrist, 0.059, 0.054, 0.081, black, leather);
    oval(s * 0.288, wrist[1] + 0.021, wrist[2] + 0.023, 0.057, 0.037, 0.044, color);
    const knee = [s * (trail ? 0.218 : 0.224), seat - 0.234, trail ? 0.174 : 0.092];
    const boot = [s * 0.192, trail ? 0.458 : 0.386, trail ? -0.09 : -0.229];
    sleeve([[s * 0.105, seat + 0.056, hip[2]], knee], 0.112, suit);
    sleeve([knee, boot], 0.087, black);
    oval(...knee, 0.082, 0.092, 0.086, color, leather);
    oval(s * 0.207, boot[1] + 0.019, boot[2] + 0.059, 0.064, 0.071, 0.144, black, rubber);
    rod(boot, [boot[0], boot[1] + 0.144, boot[2] + 0.064], 0.064, iron, leather);
    rod(
      [boot[0], boot[1] + 0.144, boot[2] + 0.064],
      [boot[0], boot[1] + 0.161, boot[2] + 0.073],
      0.065,
      stripe,
    );
    pipe(
      [
        [s * 0.176, shoulder[1] + 0.006, shoulder[2] - 0.076],
        [s * 0.092, shoulder[1] - 0.04, shoulder[2] - 0.175],
        [s * 0.06, shoulder[1] - 0.16, shoulder[2] - 0.189],
        [s * 0.107, seat + 0.189, hip[2] - 0.087],
      ],
      0.017,
      stripe,
      leather,
    );
  }
  oval(...head, 0.146, 0.156, 0.169, stripe, lacquer);
  oval(head[0], head[1] - 0.049, head[2] + 0.067, 0.145, 0.113, 0.146, color, lacquer);
  oval(head[0], head[1] + 0.005, head[2] + 0.077, 0.151, 0.092, 0.146, 0x172331, glass);
  for (const s of [-1, 1]) {
    rod([s * 0.134, head[1], head[2] + 0.017], [s * 0.156, head[1], head[2] + 0.017], 0.031, black);
    pipe(
      [
        [s * 0.043, head[1] + 0.153, head[2] + 0.024],
        [s * 0.045, head[1] + 0.12, head[2] - 0.104],
        [s * 0.042, head[1] + 0.026, head[2] - 0.161],
        [s * 0.042, head[1] - 0.059, head[2] - 0.145],
      ],
      0.009,
      color,
      lacquer,
    );
  }
  box(0, head[1] - 0.036, head[2] - 0.165, 0.122, 0.024, 0.011, black, rubber, [], 0.004);
  return geometry(m);
}

export function bike(spec) {
  const root = group(),
    body = group(root),
    wheels = [],
    stop = { value: 0 };
  const m = createModel(),
    mat = material(stop);
  function rolling(front, z, radius) {
    const hub = group(root, 0, radius, z),
      rotor = group(hub);
    const builder = createModel();
    wheels.push({ hub, rotor, radius, front, builder });
    return builder;
  }
  if (spec.id === "st4") {
    sportTourer(m, rolling);
    body.add(windscreen());
  } else if (spec.id === "gs") {
    inlineFour(m, rolling);
    suzuki(m, spec.color);
  } else trailBike(m, spec, rolling);
  mesh(body, mat, geometry(m));
  for (const wheel of wheels) {
    mesh(wheel.rotor, mat, geometry(wheel.builder), 0, -wheel.radius, 0);
    delete wheel.builder;
  }
  const plate = spec.trail
    ? [0.81, -1.002, 0.316]
    : spec.id === "gs"
      ? [0.67, -1.005, -0.26]
      : [0.66, -1.025, 0.325];
  badge(
    body,
    0,
    plate[0],
    plate[1],
    0.187,
    0.098,
    spec.id.toUpperCase(),
    "#132133",
    "#ececdf",
    true,
  ).rotation.x = plate[2];
  if (spec.id === "st4") {
    const ink = finish(0xffffff, 0.34, 0.12, { map: drawing(512, 512, tourerMark), alphaTest: 0.32 });
    for (const s of [-1, 1])
      plane(body, ink, s * 0.259, 0.638, 0.542, 0.181, 0.089).rotation.set(0.168, s * half, 0);
  } else if (spec.id === "gs") {
    for (const s of [-1, 1])
      badge(body, s * 0.2, 0.888, 0.199, 0.167, 0.046, "SUZUKI", "#163977", "#eee").rotation.y = s * half;
  }
  if (spec.trail && !spec.packed) {
    const klr = spec.id === "klr";
    for (const s of [-1, 1]) {
      const mark = badge(
        body,
        s * (klr ? 0.222 : 0.172),
        klr ? 0.853 : 0.801,
        klr ? 0.235 : -0.424,
        0.143,
        0.05,
        klr ? "KLR" : "250",
        "#fbf7f0",
        klr ? "#1642ac" : "#141825",
      );
      mark.rotation.order = "YXZ";
      mark.rotation.y = s * half;
      mark.rotation.z = s * (klr ? 0.109 : 0.067);
    }
  }
  const rider = mesh(body, mat, riderModel(spec));
  rider.visible = false;
  return { root, body, wheels, rider, stop };
}
