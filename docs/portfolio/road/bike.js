import * as T from "../../web/vendor/three.module.min.js";
import { bike } from "../arcade/motorcycles.js";
import {
  group,
  finish,
  box,
  rod,
  hose,
  disc,
  oval,
  plane,
  shadow,
  drawing,
  turn,
  half,
  batch,
  seed,
} from "../arcade/parts.js";

// The same trail-bike mesh that runs the hill course, packed for a longer trip.
export function packedBike(scene) {
  const { root } = bike({ id: "klr", packed: true, trail: true, color: 0x1244af });
  const m = {
    nylon: finish(0x232633, 0.93),
    black: finish(0x131621, 0.673),
    web: finish(0x353744, 0.8),
    grey: finish(0x848580, 0.72),
    metal: finish(0xb1aca1, 0.35, 0.796),
    paint: finish(0x173eaf, 0.37, 0.18),
    alloy: finish(0x5a5c68, 0.34, 0.66),
    rust: finish(0xff6229, 0.53, 0.19),
  };
  const roadmap = luggage(root, m);
  const mirrors = cockpit(root, m);
  for (const z of [-0.74, 0.74]) shadow(root, 0, 0.014, z, 0.425, 0.678, 0.94, 0.34);
  shadow(root, 0, 0.013, 0, 1.38, 2.56, 0.691, 0.28);
  root.rotation.y = 1.097;
  scene.add(root);
  return { root, mirrors, roadmap };
}

function luggage(root, m) {
  const rig = group(root);
  const textile = drawing(
    192,
    192,
    (g, w, h) => {
      const random = seed(221);
      g.fillStyle = "#d3d2c9";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < h; i += 2) {
        g.fillStyle = i % 4 ? "#201e2426" : "#fffaff2a";
        g.fillRect(i, 0, 1, h);
        g.fillRect(0, i, w, 1);
      }
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = i % 2 ? "#2019181c" : "#ffe6c332";
        g.fillRect(random() * w, random() * h, 2, 1);
      }
    },
    3,
  );
  for (const mat of [m.web, m.nylon]) mat.map = textile;
  const mark = drawing(384, 120, (g, w, h) => {
    g.fillStyle = "#15151c";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e66735";
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(24, 84);
    g.lineTo(63, 23);
    g.lineTo(121, 88);
    g.lineTo(97, 32);
    g.lineTo(51, 91);
    g.stroke();
    g.fillStyle = "#ebe6d7";
    g.font = "italic 900 47px Arial";
    g.fillText("TRAIL", 164, 80, 189);
  });
  for (const s of [-1, 1]) {
    const rackX = 0.202 * s;
    hose(
      rig,
      m.metal,
      [
        [0.094 * s, 0.788, -0.413],
        [rackX, 0.806, -0.414],
        [rackX, 0.586, -0.412],
        [rackX, 0.583, -0.784],
        [rackX, 0.832, -0.827],
        [rackX, 0.821, -0.464],
        [0.102 * s, 0.812, -0.456],
      ],
      0.011,
      false,
      35,
    );
    rod(rig, m.black, [s * 0.108, 0.417, -0.148], [s * 0.205, 0.638, -0.515], 0.017);
    const bag = group(rig, s * 0.287, 0.726, -0.637);
    bag.rotation.set(0.198, 0, -s * 0.117);
    box(bag, m.nylon, 0, 0, 0, 0.224, 0.327, 0.49, 0.063, 4);
    box(bag, m.black, 0, -0.119, 0, 0.228, 0.098, 0.48, 0.038, 3);
    box(bag, m.web, 0, 0.113, -0.005, 0.24, 0.117, 0.503, 0.047, 4);
    box(bag, m.black, 0.074 * s, 0.04, 0, 0.108, 0.149, 0.469, 0.039);
    box(bag, m.nylon, 0.11 * s, -0.058, 0.003, 0.024, 0.116, 0.312, 0.011);
    plane(bag, finish(0xffffff, 0.72, 0.01, { map: mark }), 0.129 * s, -0.068, 0, 0.154, 0.047).rotation.y =
      half * s;
    for (const z of [-0.163, 0.163]) {
      box(bag, m.black, 0.121 * s, 0.03, z, 0.019, 0.256, 0.031, 0.004);
      box(bag, m.black, 0.005 * s, 0.168, z, 0.21, 0.015, 0.031, 0.004);
      box(bag, m.alloy, 0.133 * s, 0.014, z, 0.014, 0.038, 0.049, 0.006);
      box(bag, m.black, 0.143 * s, 0.016, z, 0.006, 0.021, 0.032);
      box(bag, m.grey, 0.138 * s, -0.033, z, 0.009, 0.025, 0.026);
    }
    for (const y of [-0.13, 0.087])
      hose(
        bag,
        m.web,
        [
          [s * 0.04, y, -0.24],
          [s * 0.093, y, -0.223],
          [s * 0.107, y, -0.144],
          [s * 0.109, y, 0.149],
          [s * 0.084, y, 0.225],
          [s * 0.039, y, 0.24],
        ],
        0.0046,
      );
    box(bag, m.rust, 0.012, -0.023, -0.25, 0.119, 0.033, 0.005, 0.002);
    // Side guards and metal skid plate around the single-cylinder engine.
    hose(
      rig,
      m.alloy,
      [
        [s * 0.133, 0.557, -0.017],
        [s * 0.217, 0.439, 0.001],
        [s * 0.22, 0.356, 0.269],
        [s * 0.176, 0.61, 0.428],
        [s * 0.09, 0.696, 0.343],
      ],
      0.014,
    );
    for (let i = 0; i < 6; i++) {
      const t = (i * turn) / 6;
      rod(
        rig,
        m.metal,
        [0.173 * s, 0.492 + 0.062 * Math.sin(t), 0.099 + 0.062 * Math.cos(t)],
        [0.18 * s, 0.492 + 0.062 * Math.sin(t), 0.099 + 0.062 * Math.cos(t)],
        0.005,
        6,
      );
    }
    const logotype = drawing(448, 200, (g, w, h) => {
      g.fillStyle = "#143a95";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#f8f1dc";
      g.font = "italic 900 110px Arial";
      g.fillText("KLR", 49, 113, 298);
      g.fillStyle = "#c1cee8";
      g.font = "italic 800 47px Arial";
      g.fillText("650", 286, 166);
      g.fillStyle = "#e0a14f";
      g.fillRect(53, 143, 208, 10);
    });
    const badge = plane(
      rig,
      finish(0xffffff, 0.42, 0.19, { map: logotype }),
      0.212 * s,
      0.856,
      0.217,
      0.213,
      0.091,
    );
    badge.rotation.order = "YXZ";
    badge.rotation.y = half * s;
    badge.rotation.z = s * 0.19;
  }
  box(rig, m.metal, 0, 0.282, 0.139, 0.305, 0.075, 0.382, 0.03);
  // A hard case on the rack behind a crosswise roll. The continuous
  // reflective strip, buckles and cargo net follow the owner's touring rig.
  const trunk = group(rig, 0, 1.145, -0.919);
  box(trunk, m.black, 0, -0.119, 0, 0.491, 0.069, 0.336, 0.026);
  box(trunk, m.nylon, 0, 0.004, 0, 0.644, 0.277, 0.425, 0.076, 4);
  box(trunk, m.grey, 0, 0.021, 0, 0.665, 0.029, 0.446, 0.014, 2);
  box(trunk, m.web, 0, 0.088, 0, 0.668, 0.117, 0.453, 0.057, 4);
  box(trunk, m.black, 0, 0.001, -0.225, 0.128, 0.109, 0.027, 0.012);
  box(trunk, m.alloy, 0, 0.028, -0.241, 0.086, 0.033, 0.018, 0.007);
  disc(trunk, m.metal, 0, -0.017, -0.246, 0.014, 0.014, 12);
  for (const s of [-1, 1]) {
    box(trunk, m.rust, 0.193 * s, 0.028, -0.221, 0.172, 0.023, 0.008, 0.003);
    for (let i = -2; i <= 2; i++) {
      const x = 0.076 * i;
      hose(
        trunk,
        m.black,
        [
          [x - 0.055 * s, 0.056, -0.218],
          [x - 0.033 * s, 0.146, -0.182],
          [x + 0.01 * s, 0.154, 0],
          [x + 0.05 * s, 0.146, 0.174],
          [x + 0.073 * s, 0.053, 0.22],
        ],
        0.004,
        false,
        14,
        5,
      );
    }
    for (const z of [-0.171, -0.086, 0, 0.086, 0.171]) {
      rod(trunk, m.black, [0, 0.155, z], [s * 0.218, 0.154, z], 0.0026, 6);
    }
    rod(trunk, m.alloy, [0.197 * s, -0.14, 0.084], [0.158 * s, -0.231, 0.209], 0.012);
  }
  const roll = group(rig, 0, 1.065, -0.498);
  roll.scale.set(0.84, 0.88, 0.9);
  box(roll, m.nylon, 0, 0, 0, 0.779, 0.319, 0.434, 0.117, 5);
  box(roll, m.black, 0, 0.03, 0.012, 0.802, 0.267, 0.435, 0.105, 5);
  for (const s of [-1, 1]) {
    box(roll, m.web, 0.364 * s, 0.028, 0, 0.094, 0.227, 0.287, 0.044, 4);
    for (const x of [0.137 * s, 0.287 * s]) {
      hose(
        roll,
        m.black,
        [
          [x, -0.168, 0.039],
          [x, -0.102, 0.209],
          [x, 0.094, 0.218],
          [x, 0.171, 0.121],
          [x, 0.171, -0.103],
          [x, 0.109, -0.211],
          [x, -0.1, -0.214],
          [x, -0.156, -0.075],
        ],
        0.014,
        true,
        31,
      );
      box(roll, m.alloy, x, 0.014, -0.225, 0.052, 0.039, 0.019, 0.005);
      box(roll, m.black, x, 0.014, -0.234, 0.037, 0.02, 0.01, 0.005);
    }
    hose(
      roll,
      m.grey,
      [
        [0, -0.041, -0.218],
        [0.278 * s, -0.051, -0.217],
        [0.369 * s, -0.064, -0.185],
        [0.418 * s, -0.02, -0.062],
        [0.415 * s, -0.041, 0.142],
        [0.338 * s, -0.059, 0.202],
        [0.279 * s, -0.074, 0.222],
      ],
      0.008,
      false,
      27,
    );
  }
  hose(
    roll,
    m.web,
    [
      [-0.121, 0.164, 0.008],
      [-0.096, 0.216, 0],
      [0.093, 0.221, 0],
      [0.118, 0.159, 0.008],
    ],
    0.017,
  );
  const tank = group(rig, 0, 1.048, 0.108);
  tank.rotation.x = -0.19;
  box(tank, m.nylon, 0, 0, 0, 0.229, 0.121, 0.258, 0.041, 4);
  box(tank, m.black, 0, 0.049, 0, 0.226, 0.048, 0.245, 0.024, 4);
  box(tank, m.grey, 0, 0.076, 0, 0.16, 0.006, 0.168, 0.003);
  for (const s of [-1, 1]) box(tank, m.rust, 0.113 * s, 0.006, 0.01, 0.014, 0.026, 0.084, 0.006);
  const roadmap = drawing(512, 576, () => {});
  roadmap.userData.mapPocket = true;
  const paper = plane(
    tank,
    finish(0xffffff, 0.438, 0.08, {
      map: roadmap,
      emissiveMap: roadmap,
      emissive: 0xecd4bc,
      emissiveIntensity: 0.306,
    }),
    0,
    0.08,
    0,
    0.151,
    0.159,
  );
  paper.rotation.order = "YXZ";
  paper.rotation.y = Math.PI;
  paper.rotation.x = -half;
  batch(rig);
  return (title) => paintMap(roadmap, title);
}

function cockpit(root, m) {
  const p = group(root);
  const mirrors = [];
  for (const s of [-1, 1]) {
    rod(p, m.black, [s * 0.216, 1.147, 0.375], [s * 0.317, 1.258, 0.315], 0.014);
    rod(p, m.black, [s * 0.317, 1.258, 0.315], [s * 0.387, 1.306, 0.311], 0.012);
    const frame = group(p, s * 0.387, 1.306, 0.307);
    frame.rotation.order = "YXZ";
    frame.rotation.y = 0.433 * s;
    frame.rotation.x = 0.338;
    disc(frame, m.black, 0, 0, 0, 0.068, 0.021, 36);
    oval(frame, m.black, 0, 0, 0.016, 0.131, 0.13, 0.049, 24);
    disc(frame, m.alloy, 0, 0, -0.011, 0.064, 0.007, 36);
    const glass = new T.MeshBasicMaterial({ color: 0x95abc0 });
    const mirror = new T.Mesh(new T.CircleGeometry(0.061, 42), glass);
    mirror.rotation.y = Math.PI;
    mirror.position.z = -0.016;
    frame.add(mirror);
    mirrors.push(glass);
    box(p, m.black, s * 0.22, 1.131, 0.365, 0.043, 0.073, 0.065, 0.014);
    box(p, s === -1 ? m.rust : m.grey, s * 0.22, 1.151, 0.33, 0.022, 0.022, 0.018, 0.005);
    for (let j = 0; j < 8; j++)
      rod(
        p,
        m.black,
        [s * (0.258 + 0.017 * j), 1.137, 0.364 - 0.005 * j],
        [s * (0.261 + 0.017 * j), 1.137, 0.364 - 0.005 * j],
        0.026,
        10,
      );
    for (let j = 0; j < 2; j++)
      hose(
        p,
        m.black,
        [
          [s * 0.21, 1.154, 0.383],
          [s * 0.163, 1.182 + j * 0.021, 0.338],
          [s * 0.047, 1.122, 0.376],
          [s * 0.059, 1.09, 0.422],
        ],
        0.006,
      );
    box(p, m.paint, s * 0.169, 1.002, 0.635, 0.041, 0.169, 0.075, 0.017).rotation.x = -0.23;
  }
  // Key, clamp plates and curved leads below the binnacle.
  cylinderKey(p, m);
  const cluster = group(p, 0, 1.17, 0.464);
  cluster.rotation.x = 0.493;
  box(cluster, m.black, 0, 0, 0, 0.318, 0.161, 0.067, 0.027, 4);
  box(cluster, m.alloy, 0, 0.014, -0.034, 0.292, 0.124, 0.011, 0.005);
  controls(cluster, m);
  windshield(p, m);
  batch(p);
  return mirrors;
}

function cylinderKey(p, m) {
  const key = group(p, 0, 1.113, 0.405);
  key.rotation.x = 0.72;
  disc(key, m.black, 0, 0, 0, 0.022, 0.037, 18);
  disc(key, m.metal, 0, 0, -0.021, 0.015, 0.008, 18);
  box(key, m.black, 0, 0.005, -0.037, 0.034, 0.006, 0.029, 0.002).rotation.z = 0.35;
  hose(
    key,
    m.metal,
    [
      [0.008, 0, -0.044],
      [0.011, 0.008, -0.059],
      [-0.004, 0.018, -0.06],
      [-0.014, 0.006, -0.047],
      [0.002, 0, -0.04],
    ],
    0.0014,
    true,
    16,
    5,
  );
  for (const s of [-1, 1]) {
    box(p, m.alloy, s * 0.058, 1.073, 0.421, 0.031, 0.044, 0.053, 0.005);
    for (const z of [0.402, 0.439]) disc(p, m.metal, 0.058 * s, 1.097, z, 0.006, 0.008, 6).rotation.x = 0;
  }
  hose(
    p,
    m.grey,
    [
      [0.208, 1.156, 0.354],
      [0.141, 1.142, 0.333],
      [0.064, 1.094, 0.374],
      [-0.046, 1.104, 0.359],
      [-0.112, 1.038, 0.256],
    ],
    0.004,
  );
}

function dial(index) {
  const speed = index === 1,
    tach = index === 0;
  const total = speed ? 12 : tach ? 10 : 2;
  return drawing(448, 448, (g) => {
    g.translate(224, 224);
    let face = g.createLinearGradient(-167, -128, 113, 157);
    face.addColorStop(0, "#3f403f");
    face.addColorStop(0.5, "#1b2023");
    face.addColorStop(1, "#111417");
    g.fillStyle = face;
    g.fillRect(-224, -224, 448, 448);
    g.lineWidth = 9;
    g.strokeStyle = "#716e64";
    g.beginPath();
    g.arc(0, 0, 217, 0, turn);
    g.stroke();
    const start = (speed || tach ? 0.75 : 1.14) * Math.PI;
    const range = (speed || tach ? 1.494 : 0.721) * Math.PI;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (tach) {
      g.strokeStyle = "#b83021";
      g.lineWidth = 55;
      g.beginPath();
      g.arc(0, 0, 177, start + 0.735 * range, start + range);
      g.stroke();
    }
    for (let i = 0; i <= total * 5; i++) {
      const angle = start + (range * i) / (total * 5);
      const long = i % 5 === 0;
      const x = Math.cos(angle),
        y = Math.sin(angle);
      g.lineWidth = long ? 4.4 : 2.34;
      g.strokeStyle = "#ebe7ce";
      g.beginPath();
      g.moveTo(201 * x, 201 * y);
      g.lineTo((long ? 181 : 191) * x, (long ? 181 : 191) * y);
      g.stroke();
      if (long) {
        g.font = "bold " + (speed ? 24 : tach ? 31 : 39) + "px Arial";
        g.fillStyle = "#ece8ce";
        g.fillText(speed ? String(i * 2) : tach ? String(i / 5) : ["C", "", "H"][i / 5], 156 * x, 156 * y);
      }
    }
    if (speed) {
      for (const [y, val] of [
        [-62, "043904"],
        [81, "0000"],
      ]) {
        for (let j = 0; j < val.length; j++) {
          const x = (j - (val.length - 1) * 0.5) * 25;
          g.fillStyle = "#090910";
          g.fillRect(x - 12, y - 17, 23, 35);
          g.fillStyle = "#efe6d7";
          g.font = "bold 27px monospace";
          g.fillText(val[j], x, y);
        }
      }
    }
    g.font = "bold " + (speed ? 27 : 19) + "px Arial";
    g.fillStyle = "#e9e4cc";
    g.fillText(speed ? "mph" : tach ? "x1000 r/min" : "TEMP", 0, speed ? 144 : 86);
    g.rotate(start);
    g.fillStyle = "#eb4535";
    g.beginPath();
    g.moveTo(-45, -7);
    g.lineTo(189, -2);
    g.lineTo(189, 2);
    g.lineTo(-45, 6);
    g.fill();
    g.fillStyle = "#23242b";
    g.beginPath();
    g.arc(0, 0, 18, 0, turn);
    g.fill();
  });
}
function controls(cluster, m) {
  for (const [i, x] of [0.091, -0.008, -0.104].entries()) {
    const r = [0.046, 0.058, 0.037][i];
    const z = i === 1 ? -0.061 : -0.048;
    disc(cluster, m.black, x, 0.012, z + 0.011, r, 0.032, 42);
    disc(cluster, m.metal, x, 0.012, z - 0.005, r * 0.976, 0.004, 42);
    const map = dial(i);
    const glass = new T.Mesh(
      new T.CircleGeometry(r * 0.931, 48),
      finish(0xffffff, 0.32, 0.09, { map, emissiveMap: map, emissive: 0xffdeaa, emissiveIntensity: 0.56 }),
    );
    glass.position.set(x, 0.012, z - 0.008);
    glass.rotation.y = Math.PI;
    cluster.add(glass);
  }
  const neutral = drawing(96, 96, (g) => {
    g.fillStyle = "#12825b";
    g.fillRect(0, 0, 96, 96);
    g.fillStyle = "#f4f6bc";
    g.font = "bold 78px Arial";
    g.fillText("N", 18, 78);
  });
  disc(cluster, m.black, 0.095, -0.052, -0.037, 0.012, 0.014, 20);
  const light = new T.Mesh(
    new T.CircleGeometry(0.009, 18),
    finish(0xffffff, 0.41, 0.01, { map: neutral, emissive: 0x0d703e }),
  );
  light.position.set(0.095, -0.052, -0.046);
  light.rotation.y = half * 2;
  cluster.add(light);
  for (let j = 0; j < 4; j++)
    disc(cluster, j === 2 ? m.rust : m.black, -0.072 + 0.025 * j, -0.054, -0.039, 0.008, 0.012, 18);
}

function windshield(p, m) {
  const shell = group(p, 0, 1.272, 0.537);
  shell.rotation.x = -0.512;
  const i = new T.PlaneGeometry(0.338, 0.389, 16, 11);
  const pts = i.attributes.position;
  for (let j = 0; j < pts.count; j++) {
    const x = pts.getX(j),
      y = pts.getY(j),
      t = x / 0.169;
    pts.setXYZ(j, x * (1.08 - y * 1.27), y - 0.021 * t * t, 0.038 * (1 - t * t));
  }
  i.computeVertexNormals();
  const screen = new T.Mesh(
    i,
    finish(0x556487, 0.16, 0.19, {
      transparent: true,
      opacity: 0.273,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  shell.add(screen);
  for (const s of [-1, 1]) {
    hose(
      shell,
      m.black,
      [
        [s * 0.194, -0.171, -0.01],
        [s * 0.184, -0.019, -0.006],
        [s * 0.165, 0.082, 0],
        [s * 0.137, 0.173, 0],
      ],
      0.0047,
    );
    for (let j = 0; j < 3; j++)
      disc(shell, m.metal, s * (0.162 - j * 0.017), -0.133 + 0.059 * j, 0.007, 0.006, 0.024, 8);
  }
  hose(
    shell,
    m.black,
    [
      [-0.14, 0.173, 0],
      [-0.075, 0.192, 0.029],
      [0, 0.196, 0.038],
      [0.075, 0.192, 0.029],
      [0.14, 0.173, 0],
    ],
    0.0041,
  );
}

// A pair of small, reversed render targets on the bike. They move with
// the bike's bars and only need a refresh if the location or light changes.
export function rearView(renderer, scene, bike, mirrors) {
  const cam = new T.PerspectiveCamera(51, 1, 0.183, 1420);
  cam.layers.set(2);
  const targets = mirrors.map((m) => {
    const target = new T.WebGLRenderTarget(192, 192);
    m.map = target.texture;
    m.map.repeat.x = -1;
    m.map.offset.x = 1;
    m.color.setHex(0xdce0e8);
    return target;
  });
  return {
    draw() {
      try {
        for (let i = 0; i < 2; i++) {
          const s = 2 * i - 1;
          cam.position.copy(bike.localToWorld(new T.Vector3(0.387 * s, 1.306, 0.307)));
          cam.lookAt(bike.localToWorld(new T.Vector3(1.722 * s, 1.816, -5)));
          renderer.setRenderTarget(targets[i]);
          renderer.render(scene, cam);
        }
      } finally {
        renderer.setRenderTarget(null);
      }
    },
    release() {
      for (const target of targets) target.dispose();
    },
  };
}

function paintMap(map, title) {
  const g = map.image.getContext("2d");
  g.fillStyle = "#ead6a0";
  g.fillRect(0, 0, 512, 576);
  g.save();
  g.beginPath();
  g.rect(9, 9, 494, 451);
  g.clip();
  g.fillStyle = "#cad79c";
  g.fillRect(0, 0, 512, 576);
  for (const [x, y, angle] of [
    [-87, -41, 0.51],
    [454, 278, -0.92],
    [184, 524, 0.314],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    for (let j = 0; j < 23; j++) {
      g.strokeStyle = j % 5 ? "#64632d98" : "#74511a";
      g.lineWidth = j % 5 ? 1.49 : 3.1;
      g.beginPath();
      for (let i = 0; i <= 170; i++) {
        const a = (turn * i) / 170,
          r = (28 + j * 13) * (1 + 0.147 * Math.cos(a * 4) + 0.061 * Math.sin(a * 9));
        g.lineTo(r * Math.cos(a), r * 0.863 * Math.sin(a));
      }
      g.closePath();
      g.stroke();
    }
    g.restore();
  }
  g.lineJoin = g.lineCap = "round";
  g.lineWidth = 11;
  g.strokeStyle = "#498eaa";
  g.beginPath();
  g.moveTo(274, 0);
  g.bezierCurveTo(44, 211, 347, 199, 261, 328);
  g.quadraticCurveTo(197, 416, 187, 492);
  g.stroke();
  g.lineWidth = 5;
  g.strokeStyle = "#f5eaba";
  for (let j = 0; j < 4; j++) {
    g.beginPath();
    g.moveTo(-21, 23 + j * 116);
    g.lineTo(207, 244);
    g.lineTo(555, j * 157 - 18);
    g.stroke();
  }
  const route = [
    [49, 420],
    [149, 385],
    [125, 283],
    [239, 304],
    [307, 235],
    [237, 196],
    [306, 152],
    [277, 109],
    [395, 91],
  ];
  for (const [color, width] of [
    ["#89402e", 21],
    ["#ff5d19", 13],
  ]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.beginPath();
    for (const [x, y] of route) g.lineTo(x, y);
    g.stroke();
  }
  for (const [x, y] of [route[0], route.at(-1)]) {
    g.beginPath();
    g.arc(x, y, 18, 0, turn);
    g.fillStyle = "#fff3c4";
    g.fill();
    g.strokeStyle = "#8c241e";
    g.lineWidth = 10;
    g.stroke();
  }
  g.fillStyle = "#121718";
  g.font = "bold 43px serif";
  g.fillText("N", 62, 104);
  g.beginPath();
  g.moveTo(74, 21);
  g.lineTo(91, 65);
  g.lineTo(74, 56);
  g.lineTo(54, 65);
  g.fill();
  for (const x of [167, 347]) {
    g.fillStyle = "#140d1328";
    g.fillRect(x, 0, 12, 498);
    g.fillStyle = "#ffffff55";
    g.fillRect(x + 12, 0, 6, 498);
  }
  g.restore();
  g.fillStyle = "#233330";
  g.fillRect(8, 458, 496, 110);
  g.font = "bold 58px Arial";
  g.fillStyle = "#fff5d7";
  g.fillText(title.toUpperCase(), 28, 534, 347);
  g.strokeStyle = "#ff9c55";
  g.lineWidth = 15;
  g.beginPath();
  g.moveTo(398, 510);
  g.lineTo(473, 510);
  g.moveTo(440, 475);
  g.lineTo(473, 510);
  g.lineTo(440, 546);
  g.stroke();
  map.needsUpdate = true;
}
