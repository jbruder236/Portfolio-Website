import * as T from "../../web/vendor/three.module.min.js";
import { throughDoor } from "./through-door.js";
import { trees } from "../../web/street.js";
import {
  batch,
  box,
  disc,
  drawing,
  finish,
  group,
  half,
  hose,
  lightRig,
  luminous,
  mesh,
  plane,
  rod,
  seed,
  shadow,
  turn,
} from "../arcade/parts.js";
import { car } from "../arcade/cars.js";

// Distances are in metres. The open garage faces down the negative Z axis.
const dusk = (hex, args) => luminous(hex, { toneMapped: false, ...args });
function horizon(scene, rand) {
  const map = drawing(3072, 768, (g, w, h) => {
    // This texture only spans the horizon band. Uneven wisps pick up the last
    // strip of light between the treeline and the cloud bank.
    const sky = g.createLinearGradient(0, 0, 0, h);
    for (const [f, c] of [
      [0, "#101632"],
      [0.38, "#29366b"],
      [0.58, "#53598f"],
      [0.72, "#ab7990"],
      [0.8, "#ed9677"],
      [0.85, "#ffbb89"],
      [1, "#354159"],
    ])
      sky.addColorStop(f, c);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1700; i++) {
      g.fillStyle = "rgba(244,241,255," + (0.15 + rand() * 0.67) + ")";
      const s = rand() ** 5 * 1.9 + 0.42;
      g.fillRect(rand() * w, rand() * 480, s, s);
    }
    for (let i = 0; i < 52; i++) {
      const x = rand() * w,
        y = 195 + rand() * 445,
        len = 88 + rand() * 270;
      for (let k = 0; k < 17; k++) {
        const cx = x + (rand() - 0.5) * len,
          cy = y + rand() * 19;
        g.fillStyle = k < 3 ? "#f4a18b0e" : "#28285015";
        g.beginPath();
        g.ellipse(cx, cy, len * (0.1 + rand() * 0.51), 1 + rand() * 6, -0.016, 0, turn);
        g.fill();
      }
    }
    for (let layer = 0; layer < 3; layer++) {
      g.fillStyle = ["#635778", "#434264", "#242d4b"][layer];
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 3) {
        const a = (x / w) * turn;
        const y =
          h * 0.823 +
          layer * 15 +
          18 * Math.sin(6 * a + layer) +
          12 * Math.sin(13 * a + 2 * layer) +
          9 * Math.cos(25 * a + layer) +
          rand() * 7;
        g.lineTo(x, y);
      }
      g.lineTo(w, h);
      g.fill();
    }
    // Irregular ridgelines and a last dark belt of firs at the far curb.
    for (let j = 0; j < 1440; j++) {
      const x = rand() * w,
        foot = 716 + rand() * 18,
        height = 19 + rand() * 39 + 13 * Math.sin(x / 131);
      g.fillStyle = j % 3 ? "#222640" : "#282b46";
      g.beginPath();
      g.moveTo(x, foot - height);
      for (let i = 0; i < 6; i++) {
        g.lineTo(x + height * (0.049 + 0.02 * i), foot - height * (0.78 - 0.13 * i));
        g.lineTo(x + height * (0.019 + 0.015 * i), foot - height * (0.81 - 0.13 * i));
      }
      g.lineTo(x + height * 0.154, h);
      g.lineTo(x - height * 0.154, h);
      for (let i = 5; i >= 0; i--) {
        g.lineTo(x - height * (0.019 + 0.015 * i), foot - height * (0.81 - 0.13 * i));
        g.lineTo(x - height * (0.054 + 0.02 * i), foot - height * (0.78 - 0.13 * i));
      }
      g.fill();
    }
  });
  const sky = mesh(
    scene,
    dusk(0xffffff, { map, side: T.BackSide, fog: false, depthWrite: false }),
    new T.CylinderGeometry(51, 51, 54, 72, 1, true),
    0,
    21.37,
    0,
  );
  sky.renderOrder = -5;
  const original = trees();
  const crown = drawing(1024, 1024, (g, w, h) => {
    g.drawImage(original.image, 0, 0, w, h);
    g.globalCompositeOperation = "destination-in";
    // Keep the tree's fine leaves and break up the ends of the longer limbs.
    const scallop = seed(7401);
    g.beginPath();
    for (let i = 0; i < 360; i++) {
      const a = (i * turn) / 360;
      const radius =
        399 + 32 * Math.sin(a * 7) + 26 * Math.cos(a * 11) + 18 * Math.cos(a * 23) + scallop() * 33;
      g.lineTo(w * 0.499 + Math.cos(a) * radius, h * 0.51 + Math.sin(a) * radius * 1.04);
    }
    g.closePath();
    g.rect(429, 755, 148, 280);
    g.fill();
  });
  original.dispose();
  const mat = dusk(0xc3c6e0, { map: crown, alphaTest: 0.43, side: T.DoubleSide });
  for (let i = 0; i < 17; i++) {
    const a = ((i + 0.41) * turn) / 17,
      h = 6 + rand() * 8,
      r = 16 + rand() * 3.6;
    if (Math.abs(Math.sin(a)) < 0.19) continue;
    const p = plane(scene, mat, r * Math.sin(a), h * 0.45, r * Math.cos(a), h * (0.75 + rand() * 0.41), h);
    p.rotation.y = a + Math.PI;
    p.rotation.z = rand() * 0.28 - 0.14;
    if (i % 2) p.scale.x = -1;
  }
}
function pavement(world, rand) {
  const map = drawing(
    768,
    768,
    (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        let l = 82 + rand() ** 2 * 43 + (rand() - 0.5) * 12;
        for (let k = 0; k < 3; k++) img.data[4 * i + k] = l + k * 3;
        img.data[4 * i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      for (let i = 0; i < 8000; i++) {
        g.fillStyle = i % 7 ? "#25233752" : "#ccc3aa45";
        g.fillRect(w * rand(), h * rand(), 1 + 4 * rand(), 1.5 + rand());
      }
      for (let j = 0; j < 6; j++) {
        let x = rand() * w,
          y = rand() * h;
        g.strokeStyle = "#373445a1";
        g.lineWidth = 1.5 + rand();
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 16; k++) {
          x += 7 + rand() * 9;
          y += rand() * 32 - 15;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    },
    5,
  );
  const apron = plane(
    world,
    finish(0xdddce5, 0.73, 0.04, { map, bumpMap: map, bumpScale: 0.021 }),
    0,
    0,
    -2,
    12,
    22,
  );
  apron.rotation.x = -half;
  const road = finish(0x343441),
    curb = finish(0x858391, 0.87),
    grass = finish(0x263d37);
  box(world, road, 0, -0.08, -13.5, 72, 0.12, 5.7);
  box(world, grass, 0, -0.196, 0, 86, 0.26, 86);
  for (const s of [-1, 1]) {
    box(world, curb, 6 * s, 0.016, -1.34, 0.18, 0.112, 18.5);
    box(world, curb, 19 * s, -0.005, -10.6, 25.9, 0.12, 1.22);
  }
  box(world, curb, 0, -0.029, -16.31, 69, 0.126, 0.65);
  const dry = [0x906237, 0xc98547, 0x6c4231, 0xc14718].map((c) => finish(c, 0.8));
  for (let i = 0; i < 410; i++) {
    const x = (rand() > 0.5 ? -1 : 1) * (5.8 - rand() ** 3 * 5.8),
      z = rand() * 15 - 9;
    const obj = box(world, dry[i % 4], x, 0.007, z, 0.043 + rand() * 0.08, 0.004, 0.024 + rand() * 0.03);
    obj.rotation.set(0.03, rand() * turn, rand() * 0.1 - 0.05);
  }
}
function houses(scene, rand) {
  const block = group(scene);
  const plank = finish(0x556079),
    cool = finish(0x454857),
    roof = finish(0x222230),
    trim = finish(0x898997);
  const dark = finish(0x13172a, 0.16, 0.4),
    window = dusk(0xffce8e),
    amber = dusk(0xff9561);
  function cottage(x, z, a, s) {
    const home = group(block, x, 0, z);
    home.rotation.y = a;
    home.scale.setScalar(s);
    box(home, plank, 0, 2.83, 0, 8.95, 5.75, 6);
    for (let i = 0; i < 34; i++) box(home, cool, 0, 0.12 + i * 0.165, 3.018, 8.97, 0.021, 0.045);
    for (const sign of [-1, 1]) {
      box(home, trim, sign * 4.465, 2.85, 3.023, 0.145, 5.71, 0.108);
      const shingle = box(home, roof, 0, 6.32, 1.63 * sign, 9.67, 0.25, 3.97);
      shingle.rotation.x = sign * 0.459;
      box(home, trim, 0, 5.5, sign * 3.42, 9.58, 0.23, 0.15);
    }
    box(home, cool, -3.02, 6.23, -0.87, 0.64, 2.59, 0.73);
    for (let i = 0; i < 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = j * 1.69,
          y = i * 2.58 + 1.64;
        if (!j && !i) {
          box(home, roof, 0, 1.21, 3.072, 1.34, 2.48, 0.19);
          box(home, trim, 0, 0.16, 3.443, 1.89, 0.366, 1.03);
        } else {
          const lit = rand() > 0.44;
          box(home, trim, x, y, 3.08, 1.16, 1.63, 0.168);
          box(home, lit ? (rand() > 0.52 ? amber : window) : dark, x, y, 3.177, 0.98, 1.47, 0.021);
          box(home, cool, x, y, 3.205, 0.035, 1.47, 0.03);
          box(home, cool, x, y, 3.206, 0.998, 0.078, 0.04);
          if (lit) box(home, plank, x, y + 0.692, 3.201, 1, 0.083 + rand() * 0.37, 0.069);
        }
      }
  }
  for (let i = -2; i <= 2; i++) cottage(-4.96 + i * 14.5, -23.84 - rand() * 3, 0, 0.83 + rand() * 0.22);
  for (let s of [-1, 1]) for (let i = 0; i < 3; i++) cottage(17 * s, 11 - i * 8.68, -s * half, 0.83);
  batch(block);
}
function lanterns(scene) {
  const silver = finish(0x454351, 0.43, 0.65);
  const black = finish(0x201f29);
  const bulb = dusk(0xffebba);
  const map = drawing(96, 96, (g) => {
    const glow = g.createRadialGradient(48, 48, 1, 48, 48, 48);
    for (const [t, c] of [
      [0, "#ffffff"],
      [0.11, "#ffecca8e"],
      [0.37, "#ffac6926"],
      [1, "#f9783000"],
    ])
      glow.addColorStop(t, c);
    g.fillStyle = glow;
    g.fillRect(0, 0, 96, 96);
  });
  const halo = new T.SpriteMaterial({
    map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.76,
    toneMapped: false,
  });
  const spans = [];
  for (let j = 0; j < 2; j++) {
    const gantry = group(scene),
      line = group(gantry);
    const z = 3.21 - j * 11.59;
    const path = (t) => [12 * t - 6, 4.88 - 0.91 * Math.sin(t * Math.PI), z - 0.36 * Math.sin(t * Math.PI)];
    for (let s of [-1, 1]) rod(line, silver, [6 * s, 0, z], [6 * s, 4.96, z], 0.046, 12);
    hose(
      line,
      black,
      Array.from({ length: 9 }, (_, i) => path(i / 8)),
      0.017,
    );
    for (let i = 1; i < 18; i++) {
      const [x, y, z] = path(i / 18);
      rod(line, black, [x, y + 0.008, z], [x, y - 0.1, z], 0.024);
      disc(line, bulb, x, y - 0.14, z, 0.043, 0.054, 12);
      const a = new T.Sprite(halo);
      a.position.set(x, y - 0.14, z);
      a.scale.setScalar(0.81);
      gantry.add(a);
    }
    batch(line);
    spans.push({ node: gantry, plane: z - 0.18, axis: "z" });
  }
  return spans;
}
export function street(scene) {
  const rand = seed(724);
  scene.background = new T.Color(0x101632);
  scene.fog = new T.FogExp2(0x38395d, 0.027);
  scene.environment = lightRig([0.23, 0.35, 0.67], [0.031, 0.041, 0.09]);
  scene.environmentIntensity = 0.46;
  horizon(scene, rand);
  pavement(scene, rand);
  houses(scene, rand);
  const edges = [...lanterns(scene), ...garden(scene, rand)];
  toolTray(scene);
  const coupe = car({ kind: "coupe", color: 0xac191c }).root;
  coupe.position.set(-4.54, 0.01, -1.66);
  coupe.rotation.y = 0.154;
  shadow(coupe, 0, 0.012, 0, 3.55, 6.22, 0.99, 0.62);
  scene.add(coupe);
  // Broad, warm light spilling out of the garage. The street is in cool
  // skylight, with a low rim on the roof and a movable work light for detail.
  const rim = new T.DirectionalLight(0x9bb4ff, 1.87);
  rim.position.set(-4, 6, -9);
  const wall = new T.PointLight(0xffaf68, 87, 17, 2);
  wall.position.set(-2.62, 3.23, 5.66);
  const lamp = new T.DirectionalLight(0xffe4ce, 1.18);
  lamp.position.set(5, 8, 4);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1536, 1536);
  lamp.shadow.normalBias = 0.006;
  lamp.shadow.bias = -0.00035;
  lamp.shadow.radius = 3;
  const fill = new T.HemisphereLight(0xa5c0ff, 0x846798, 0.69);
  const work = new T.PointLight(0xffe3bd, 0, 4.4, 2);
  scene.add(wall, lamp, lamp.target, fill, rim, work);
  function clearView(eye, target) {
    // Cut away the near span when the orbit crosses it. Lamps and their
    // halos travel as a single layer. Both remain visible from the cab.
    for (const { node, plane, axis } of edges)
      node.visible = (target[axis] - plane) * (eye[axis] - plane) >= 0;
  }
  return { lamp, work, wall, coupe, clearView };
}

function garden(scene, rand) {
  const edges = [];
  const fixed = group(scene);
  const fence = finish(0x584844, 0.89),
    stone = finish(0x756e69, 0.94),
    boxColor = finish(0x303542, 0.51, 0.32);
  for (const sign of [-1, 1]) {
    const side = group(scene);
    edges.push({ node: side, plane: 6.56 * sign, axis: "x" });
    for (let i = 0; i < 53; i++) {
      const z = -9.17 + i * 0.322;
      box(side, fence, sign * 6.83, 0.497, z, 0.083, 1.125 + 0.028 * rand(), 0.305);
      if (i % 12 === 0) box(side, fence, sign * 6.75, 0.548, z, 0.17, 1.29, 0.154);
    }
    box(side, fence, sign * 6.74, 0.816, -0.844, 0.079, 0.13, 16.96);
    box(side, stone, sign * 6.73, 0.102, -0.845, 0.184, 0.196, 16.962);
    box(side, fence, sign * 6.372, 0.537, -9.87, 0.114, 1.192, 0.12);
    box(side, boxColor, sign * 6.372, 1.173, -9.87, 0.293, 0.261, 0.538, 0.073);
    box(side, finish(0xc54a32), sign * 6.223, 1.278, -9.922, 0.014, 0.165, 0.028);
    batch(side);
  }
  const pole = finish(0x302833, 0.96);
  for (let i = -2; i <= 2; i++) {
    const x = i * 13.71 + 6.3;
    rod(fixed, pole, [x, 0, -17.159], [x, 7.14, -17.159], 0.12, 11, 0.077);
    box(fixed, pole, x, 6.745, -17.159, 1.847, 0.138, 0.124);
    for (const y of [6.771, 6.398, 5.056]) {
      const offset = rand() * 0.558;
      hose(
        fixed,
        boxColor,
        [
          [x, y, -17.16],
          [x + 6.854, y - 0.699 - offset, -17.22],
          [x + 13.71, y, -17.16],
        ],
        0.016,
        false,
        14,
        5,
      );
    }
  }
  batch(fixed);
  return edges;
}
function toolTray(scene) {
  const p = group(scene, 1.15, 0.028, 2.218);
  p.rotation.y = -0.361;
  const red = finish(0xb22718, 0.38, 0.53),
    dark = finish(0x15161a, 0.59, 0.23),
    steel = finish(0xbdc4c5, 0.24, 0.83);
  box(p, red, 0, 0.099, 0, 0.667, 0.219, 0.317, 0.012);
  box(p, dark, 0, 0.21, 0, 0.622, 0.022, 0.275, 0.007);
  const top = group(p, 0, 0.213, -0.147);
  top.rotation.x = -0.263;
  box(top, red, 0, 0.148, 0, 0.661, 0.295, 0.028, 0.008);
  box(top, finish(0x6e2419), 0, 0.156, 0.017, 0.595, 0.225, 0.011, 0.004);
  for (const s of [-1, 1]) {
    box(p, steel, 0.218 * s, 0.181, 0.167, 0.059, 0.079, 0.017, 0.004);
    box(p, dark, 0.217 * s, 0.181, 0.176, 0.033, 0.017, 0.011, 0.002);
    box(p, steel, s * 0.331, 0.104, 0, 0.018, 0.073, 0.129, 0.009);
  }
  for (let i = 0; i < 10; i++) {
    const r = 0.017 + i * 0.0016;
    cylinderSlot(p, steel, dark, (i - 4.5) * 0.056, 0.241, 0.063, r);
  }
  rod(p, steel, [-0.24, 0.249, -0.052], [0.22, 0.232, -0.064], 0.012);
  rod(p, dark, [-0.24, 0.249, -0.052], [-0.076, 0.242, -0.057], 0.023);
  const cable = finish(0xd3591c, 0.66, 0.05);
  hose(
    p,
    cable,
    [
      [0.24, 0.003, -0.12],
      [0.33, 0.003, -0.53],
      [0.635, 0.002, -0.6],
      [0.887, 0.003, -0.131],
      [0.57, 0.003, 0.42],
      [0.26, 0.002, 0.319],
      [0.372, 0.006, 0.177],
      [0.758, 0.009, 0.399],
      [1.42, 0.009, 1.789],
      [2.2, 0.012, 4.3],
      [1.601, 0.005, 6.625],
    ],
    0.013,
    false,
    61,
    8,
  );
  batch(p);
  shadow(p, 0, -0.014, 0, 1.22, 0.719, 0.87, 0.61);
}
function cylinderSlot(p, steel, dark, x, y, z, r) {
  rod(p, steel, [x, y - 0.026, z], [x, y + 0.021, z], r, 12);
  rod(p, dark, [x, y + 0.022, z], [x, y + 0.023, z], r * 0.756, 6);
}

// The rake of the windscreens catches a thin band of sky. Use the reflected
// direction so the edge and string lights slide as the visitor moves.
export function reflections(scene) {
  const tinted = new Set([0x162235, 0x142138]);
  scene.traverse((o) => {
    const mat = o.material;
    if (!mat?.isMeshStandardMaterial || !tinted.has(mat.color.getHex())) return;
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
        #include <emissivemap_fragment>
        vec3 windowView=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float tilt=windowView.y;
        float stripe=smoothstep(.27,.285,tilt)*smoothstep(-.33,-.30,-tilt);
        float glint=exp(-abs(tilt-.38)*142.);
        float skyline=sin(windowView.x*31.)*.06+cos(windowView.z*89.)*.038;
        float above=smoothstep(.01,.58,tilt+skyline);
        totalEmissiveRadiance+=vec3(.036,.071,.132)*above+
          vec3(.086,.068,.068)*stripe+vec3(.32,.21,.17)*glint;
      `,
      );
    };
  });
}

// Leave the lower facade open for the three-dimensional workshop. Boot
// from a small still, and only construct the interior on a return view.
export function workshop(scene, refresh, software, roomAtlas) {
  const shell = group(scene, 0.21, 0, 9.46);
  shell.rotation.y = Math.PI;
  const wall = finish(0x485169, 0.83),
    trim = finish(0xb6baca, 0.56),
    door = finish(0x817d80, 0.65);
  const iron = finish(0x252530, 0.54, 0.23);
  const brick = drawing(
    384,
    384,
    (g, w, h) => {
      const rng = seed(321);
      g.fillStyle = "#6f625d";
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 12; j++)
        for (let i = -1; i < 6; i++) {
          g.fillStyle = ["#6b453b", "#6b4d42", "#794a42", "#834d3d"][Math.floor(rng() * 4)];
          g.fillRect(i * 64 + (j % 2) * 32, j * 32, 62.5, 30.5);
        }
    },
    5,
  );
  brick.repeat.y = 2;
  const facade = finish(0xc19e93, 0.92, 0.05, { map: brick });
  const map = new T.TextureLoader().load(new URL("./looking-in.webp", import.meta.url).href, refresh);
  map.colorSpace = T.SRGBColorSpace;
  map.repeat.set(0.726, 0.839);
  map.offset.set(0.137, 0);
  box(shell, wall, 0, 4.5, -3.733, 13.9, 2.683, 5.551);
  for (const s of [-1, 1]) {
    box(shell, wall, s * 4.897, 1.584, -3.733, 4.106, 3.178, 5.551);
    box(shell, facade, s * 4.285, 1.59, -0.719, 5.292, 3.252, 1.073);
  }
  box(shell, facade, 0, 2.973, -0.719, 3.299, 0.503, 1.073);
  box(shell, wall, 0, 4.504, -0.537, 13.988, 2.663, 0.84, 0.029);
  for (let i = 0; i < 16; i++) box(shell, iron, 0, 3.294 + i * 0.154, -0.103, 14.023, 0.021, 0.045);
  for (const s of [-1, 1]) {
    box(shell, iron, 0, 6.248, -4 + s * 2.02, 14.56, 0.231, 4.52).rotation.x = s * 0.316;
    box(shell, trim, 0, 5.568, -4 + s * 4.19, 14.574, 0.168, 0.181);
  }
  for (let k = -2; k <= 2; k++) {
    const x = k * 2.591;
    box(shell, trim, x, 4.49, -0.035, 1.45, 1.768, 0.156);
    box(shell, k === 0 || k === 2 ? iron : dusk(0xffc07f), x, 4.497, 0.047, 1.287, 1.591, 0.026);
    box(shell, wall, x, 4.49, 0.076, 1.33, 0.072, 0.045);
    box(shell, wall, x, 4.49, 0.076, 0.061, 1.607, 0.045);
    for (let j = 0; j < 6; j++) box(shell, door, x, 5.269 - j * 0.056, 0.068, 1.276, 0.024, 0.021);
  }
  const poster = group(shell.parent, 0.21, 0, 9.46);
  poster.rotation.y = Math.PI;
  box(poster, iron, 0, 1.372, -0.147, 3.266, 2.784, 0.041);
  plane(poster, dusk(0xffffff, { map, fog: false }), 0, 1.314, -0.102, 3.1, 2.634);
  batch(poster);
  for (const s of [-1, 1]) {
    box(shell, trim, s * 1.621, 1.352, 0.048, 0.176, 2.702, 0.292, 0.021);
    box(shell, iron, s * 1.619, 1.354, 0.21, 0.051, 2.682, 0.043, 0.011);
    box(shell, iron, s * 2.119, 2.094, -0.026, 0.148, 0.495, 0.219);
    box(shell, dusk(0xffdf96), s * 2.119, 2.101, 0.063, 0.134, 0.331, 0.178);
    const aperture = s * 4.206;
    if (s === 1) {
      box(shell, iron, aperture, 1.323, -0.099, 3.412, 2.662, 0.141);
      for (let j = 0; j < 6; j++) box(shell, door, aperture, 0.221 + j * 0.441, 0, 3.355, 0.435, 0.074, 0.01);
      for (let j = 0; j < 4; j++)
        box(shell, wall, aperture + (j - 1.5) * 0.793, 2.45, 0.047, 0.712, 0.255, 0.049, 0.019);
    } else {
      box(shell, trim, aperture, 1.364, -0.092, 1.292, 2.726, 0.219);
      box(shell, iron, aperture, 1.31, 0.032, 1.133, 2.614, 0.056);
      box(shell, dusk(0xffc88c), aperture, 1.91, 0.074, 0.803, 0.912, 0.021);
      box(shell, iron, aperture, 1.91, 0.092, 0.029, 0.929, 0.023);
      box(shell, iron, aperture, 1.91, 0.092, 0.809, 0.029, 0.023);
      box(shell, trim, aperture, 0.098, 0.216, 1.52, 0.21, 0.713, 0.027);
    }
  }
  box(shell, trim, 0, 2.732, 0.06, 3.462, 0.15, 0.279, 0.018);
  box(shell, wall, 0, 2.992, 0.01, 13.96, 0.13, 0.374, 0.019);
  batch(shell);
  let workshop;
  shadow(scene, 0.21, 0.024, 8.948, 4.07, 4.118, 0.45, 0.21, 0xe99d6b).material.blending = T.AdditiveBlending;
  const frustum = new T.Frustum(),
    clip = new T.Matrix4();
  return (camera, entrance, exterior) => {
    if (software) return;
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const visible = camera.position.z < 9.4 && frustum.intersectsBox(entrance);
    if (!workshop && exterior && visible) {
      workshop = throughDoor(scene, roomAtlas(), refresh);
      poster.visible = false;
    }
    if (workshop) workshop.visible = visible;
  };
}
