// Driver's-eye layer in metres. Instrument needles, the steering shaft,
// moving bars and the rear view are rendered in 3D with their own near
// plane, independent of the circuit's kilometre-scale depth buffer.
import { carInterior } from "./car-interior.js";
import { bikeDash } from "./bike-dash.js";
import * as T from "../../web/vendor/three.module.min.js";
import { batch, box, disc, extrude, finish, group, hose, luminous, mesh, ring, rod } from "./parts.js";

const turn = 2 * Math.PI;
const clamp = T.MathUtils.clamp;
const rpms = { z31: 6500, 240: 5920, ranger: 5260, st4: 9700, gs: 10200, ktm: 11300, klr: 7660 };

// Place the glove around the cylindrical grip. The fingers curl over
// its front edge. A raised strip across the knuckles catches daylight.
function gauntlet(run, m, accent, side) {
  const hand = group(run, 0.006 * side, 0.002, 0);
  const shell = m.rubber;
  rod(hand, shell, [0.005 * side, 0.016, 0.041], [0.012 * side, 0.004, 0.139], 0.045, 15, 0.067);
  rod(hand, m.charcoal, [0.009 * side, 0.014, 0.066], [0.012 * side, 0.008, 0.109], 0.056, 15, 0.063);
  rod(hand, accent, [0.009 * side, 0.012, 0.081], [0.009 * side, 0.011, 0.088], 0.06, 16, 0.061);
  box(hand, shell, 0, 0.023, 0.021, 0.106, 0.041, 0.083, 0.019, 3);
  box(hand, m.charcoal, 0, 0.041, 0.015, 0.087, 0.018, 0.037, 0.009);
  for (let i = 0; i < 4; i++) {
    const x = side * (i - 1.5) * 0.024,
      y = 0.037 - 0.0011 * i;
    hose(
      hand,
      shell,
      [
        [x, y, 0.015],
        [x, y, -0.013],
        [x, 0.021, -0.033],
        [x, -0.006, -0.034],
        [x, -0.021, -0.019],
      ],
      0.0115,
      false,
      10,
      8,
    );
    box(hand, i < 2 ? accent : m.charcoal, x, y + 0.009, -0.005, 0.019, 0.009, 0.022, 0.004);
    rod(hand, m.charcoal, [x, y - 0.006, -0.024], [x, 0.021, -0.032], 0.0119, 8);
  }
  hose(
    hand,
    shell,
    [
      [-side * 0.032, 0.023, 0.039],
      [-side * 0.042, 0.008, 0.037],
      [-side * 0.051, -0.012, 0.024],
      [-side * 0.042, -0.024, 0.003],
    ],
    0.016,
    false,
    10,
    8,
  );
}

function moto(base, moving, m, spec) {
  const sport = !spec.trail;
  const { dials, accent } = bikeDash(base, moving, m, spec, rpms[spec.id]);
  // Steering head, lower yoke and the crown of the fuel tank fill the
  // gap between the forks when the whole assembly is visible in portrait.
  box(base, m.charcoal, 0, -0.407, -0.593, 0.365, 0.145, 0.206, 0.043);
  box(base, accent, 0, -0.449, -0.358, 0.433, 0.256, 0.345, 0.113, 4);
  box(base, m.rubber, 0, -0.344, -0.501, 0.155, 0.044, 0.11, 0.02);
  for (const side of [-1, 1]) {
    rod(base, m.charcoal, [0.096 * side, -0.352, -0.562], [0.106 * side, -0.603, -0.756], 0.031);
    box(base, m.rubber, 0.197 * side, -0.378, -0.643, 0.079, 0.168, 0.212, 0.028);
  }
  const bars = group(moving, 0, -0.317, -0.537);
  box(base, m.rubber, 0, -0.367, -0.755, 0.318, 0.119, 0.14, 0.02);
  for (const side of [-1, 1]) {
    if (sport)
      box(base, accent, side * 0.178, -0.353, -0.779, 0.051, 0.139, 0.214, 0.02).rotation.z = 0.306 * side;
    if (spec.id === "ktm") {
      // Open bars and hand guards flanking the trip computer.
      hose(
        bars,
        accent,
        [
          [0.35 * side, 0.068, 0.067],
          [0.391 * side, 0.117, -0.006],
          [0.379 * side, 0.125, -0.058],
          [0.177 * side, 0.128, -0.041],
        ],
        0.013,
        false,
        15,
        7,
      );
      box(bars, accent, side * 0.292, 0.112, -0.046, 0.192, 0.071, 0.026, 0.011).rotation.y = -side * 0.126;
    }
    if (spec.id === "klr") {
      box(bars, m.alloy, side * 0.039, 0.026, 0.013, 0.019, 0.037, 0.031, 0.004);
    }
    if (!sport) box(bars, m.alloy, side * 0.04, 0.018, 0.003, 0.036, 0.04, 0.071, 0.01);
    if (!sport)
      for (const z of [-0.019, 0.023]) {
        const bolt = disc(bars, m.rubber, 0.04 * side, 0.036, z, 0.008, 0.013, 6);
        bolt.rotation.x = 0;
      }
    const run = group(bars, 0.276 * side, 0.073, 0.077);
    run.rotation.y = -0.34 * side;
    run.rotation.z = 0.057 * side;
    gauntlet(run, m, accent, side);
    rod(run, m.rubber, [0.075 * side, 0, 0], [-0.073 * side, 0, 0], 0.021);
    for (let j = -6; j <= 6; j++)
      rod(run, m.charcoal, [j * 0.01, 0, 0], [j * 0.01 + 0.003, 0, 0], 0.0215, 14);
    box(run, m.charcoal, -0.073 * side, 0.0, 0.0, 0.051, 0.059, 0.067, 0.012);
    rod(run, m.rubber, [-0.078 * side, 0.01, -0.014], [-0.105 * side, 0.014, -0.058], 0.009);
    box(run, side > 0 ? m.red : m.alloy, -0.073 * side, 0.017, 0.033, 0.03, 0.02, 0.008, 0.003);
    rod(run, m.alloy, [-0.106 * side, 0.004, -0.009], [0.074 * side, 0.032, -0.092], 0.005);
    disc(bars, m.charcoal, side * 0.094, -0.017, -0.014, 0.032, 0.089, 14);
    disc(bars, m.alloy, side * 0.094, -0.017, 0.034, 0.028, 0.012, 10);
    disc(bars, m.rubber, side * 0.094, -0.017, 0.041, 0.016, 0.006, 6);
    // Braided cable and ferrules lead back to the steering head.
    hose(
      bars,
      m.rubber,
      [
        [0.215 * side, 0.059, 0.061],
        [side * 0.178, 0.049, 0.029],
        [side * 0.122, 0.083, -0.03],
        [side * 0.031, 0.072, -0.034],
        [side * 0.012, 0.008, -0.041],
      ],
      0.0052,
    );
    hose(
      bars,
      m.charcoal,
      [
        [0.219 * side, 0.058, 0.06],
        [side * 0.169, 0.044, 0.016],
        [side * 0.13, 0.075, -0.035],
        [side * 0.075, 0.074, -0.065],
        [side * 0.008, -0.032, -0.105],
      ],
      0.0031,
    );
  }
  hose(
    bars,
    sport ? m.charcoal : m.alloy,
    [
      [-0.302, 0.076, 0.084],
      [-0.189, 0.059, 0.043],
      [-0.124, 0.021, 0],
      [0.124, 0.021, 0],
      [0.189, 0.059, 0.043],
      [0.302, 0.076, 0.084],
    ],
    0.013,
  );
  if (spec.id === "ktm") {
    rod(bars, m.rubber, [-0.149, 0.071, 0.03], [0.149, 0.071, 0.03], 0.028, 19);
    for (const s of [-1, 1]) rod(bars, accent, [s * 0.114, 0.071, 0.03], [s * 0.127, 0.071, 0.03], 0.029, 16);
  }
  if (sport) {
    const casting = spec.id === "st4" ? m.alloy : m.charcoal;
    box(bars, casting, 0, -0.014, 0.006, 0.235, 0.068, 0.041, 0.014);
    for (const s of [-1, 1]) {
      disc(bars, casting, s * 0.094, -0.014, 0.021, 0.044, 0.02, 21);
      disc(bars, m.rubber, s * 0.053, -0.007, 0.028, 0.009, 0.007, 16);
      disc(bars, m.alloy, s * 0.053, -0.007, 0.032, 0.007, 0.003, 6);
      rod(bars, m.charcoal, [s * 0.179, 0.041, 0.018], [s * 0.169, 0.118, 0.017], 0.006, 9);
      rod(bars, m.alloy, [s * 0.17, 0.104, 0.018], [s * 0.17, 0.14, 0.018], 0.022, 14);
      rod(bars, m.rubber, [s * 0.17, 0.139, 0.018], [s * 0.17, 0.15, 0.018], 0.026, 16);
    }
  } else box(bars, m.charcoal, 0, 0.0, -0.017, 0.172, 0.04, 0.059, 0.009);
  if (spec.id !== "ktm") {
    disc(bars, m.rubber, 0, 0.047, -0.091, 0.024, 0.041, 20);
    disc(bars, m.alloy, 0, 0.047, -0.068, 0.018, 0.009, 20);
    box(bars, m.rubber, 0, 0.05, -0.046, 0.006, 0.034, 0.043, 0.002).rotation.z = 0.32;
    ring(bars, m.alloy, 0.007, 0.044, -0.029, 0.014, 0.0017, 16, 6);
  }
  batch(bars);
  return (p, time, units) => {
    dials(p, units);
    bars.rotation.y = clamp(p.wheel * 0.49, -0.19, 0.19);
    bars.rotation.z = p.steer * 0.018;
  };
}

// The rear camera faces away from the driver. Flip its image once, then
// give the left pod the grandstand side and the right pod the pit side.
export function mirrorU(sign, u) {
  if (!sign) return 1 - u;
  return (sign > 0 ? 0.121 : 0.486) + (1 - u) * 0.393;
}

function mirrorPane(mount, glass, m, sign, spec, w, h) {
  const klr = spec.id === "klr";
  const shell = spec.id === "st4" ? m.paint : m.rubber;
  const curve = klr ? 1 : spec.id === "st4" ? 0.784 : sign ? 0.43 : 0.167;
  // Rounded corners use the same outline for the moulding and the glass.
  const points = [];
  const arc = (v) => Math.sign(v) * Math.abs(v) ** curve;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * turn;
    const x = arc(Math.cos(a)),
      y = arc(Math.sin(a));
    points.push([x * w * 0.5, (y + 0.051 * sign * x) * h * 0.5]);
  }
  const body = extrude(mount, shell, points, 0.029, 0.009);
  body.position.z = -0.005;
  extrude(mount, m.rubber, points, 0.006, 0.0045).position.z = 0.014;
  const pane = mesh(
    mount,
    glass,
    new T.ShapeGeometry(new T.Shape(points.map((p) => new T.Vector2(...p)))),
    0,
    0,
    0.0221,
  );
  const { uv, position } = pane.geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, mirrorU(sign, 0.5 + position.getX(i) / w), 0.5 + position.getY(i) / h);
  }
}

export function instruments(spec, environment, software, units) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.015, 4);
  const cabin = group(scene),
    base = group(cabin),
    moving = group(cabin);
  const bike = spec.kind === "bike";
  scene.environment = environment;
  scene.environmentIntensity = 0.45;
  scene.add(new T.HemisphereLight(0xe8f3ff, 0xa68c76, 1.14));
  const daylight = new T.DirectionalLight(0xffe5c7, 1.85);
  daylight.position.set(-1.2, 2, 0.52);
  scene.add(daylight);
  const m = {
    alloy: finish(0xa1a8b4, 0.36, 0.64),
    rubber: finish(0x171920, 0.76, 0.02),
    charcoal: finish(0x32323b, 0.59),
    red: luminous(0xff4825),
    paint: finish(spec.color, 0.29, 0.29),
  };
  const update = bike ? moto(base, moving, m, spec) : carInterior(base, moving, m, spec, rpms[spec.id]);
  batch(base);
  const rearCamera = new T.PerspectiveCamera(24, 4, 0.21, 2110);
  const target = new T.WebGLRenderTarget(software ? 264 : 464, software ? 66 : 116, {
    colorSpace: T.SRGBColorSpace,
  });
  const glass = luminous(0xf2f5ff, { map: target.texture });
  const mirrors = group(scene);
  function mirror(sign, x, y, width, height) {
    const mount = group(mirrors, x, y, 0);
    mirrorPane(mount, glass, m, sign, spec, width, height);
    if (!sign) {
      rod(mount, m.rubber, [0, 0.014, -0.02], [0, 0.59, -0.067], 0.013);
      box(mount, m.charcoal, 0, -height * 0.5 - 0.01, 0.011, 0.031, 0.009, 0.014, 0.002);
    } else {
      rod(mount, m.rubber, [0, 0, -0.01], [-0.081 * sign, -0.125, 0.01], 0.006);
      rod(mount, m.charcoal, [-0.081 * sign, -0.125, 0.01], [-0.148 * sign, -0.174, 0.11], 0.007);
      rod(mount, m.rubber, [-0.148 * sign, -0.174, 0.11], [-0.15 * sign, -0.255, 0.104], 0.009);
    }
  }
  if (bike)
    for (const s of [-1, 1])
      mirror(s, 0.332 * s, -0.093, spec.id === "klr" ? 0.103 : 0.128, spec.id === "klr" ? 0.103 : 0.08);
  else mirror(0, 0, 0, 0.304, 0.075);
  batch(mirrors);
  scene.traverse((n) => {
    n.castShadow = n.receiveShadow = false;
  });
  let last = -1;
  return {
    spec,
    rear(renderer, course, at, yaw, pitch, time, aspect) {
      if (time >= last && time - last < (software ? 0.18 : bike && aspect < 0.81 ? 0.084 : 0.066)) return;
      last = time;
      rearCamera.position.set(
        at.x + Math.sin(yaw) * -0.7,
        at.y + (bike ? 1.52 : 1.24),
        at.z - Math.cos(yaw) * 0.7,
      );
      rearCamera.rotation.set(-Math.atan(pitch) - 0.036, yaw, 0, "YXZ");
      renderer.setRenderTarget(target);
      renderer.render(course.scene, rearCamera);
      renderer.setRenderTarget(null);
    },
    draw(renderer, p, size, reduce, time, sun, eye) {
      // Both cameras share a pose. Express the circuit light in the driver's
      // frame so it crosses the tank and rim as the vehicle turns.
      daylight.position.copy(sun).transformDirection(eye.matrixWorldInverse);
      daylight.intensity = bike ? 2.8 : 1.93;
      const aspect = size.w / size.h;
      camera.aspect = aspect;
      camera.zoom = clamp(aspect * 1.62, 0.69, 1);
      camera.updateProjectionMatrix();
      const portrait = aspect < 1.05;
      cabin.position.y =
        (portrait && bike ? -0.033 : 0) + (reduce ? 0 : clamp(p.acceleration * 0.0011, -0.013, 0.013));
      if (bike) {
        const scale = clamp((aspect / camera.zoom) * 0.935, 0.39, 0.973);
        mirrors.position.set(0, -0.168 * (1 - scale), -0.697);
        mirrors.scale.set(scale, scale, 1);
      } else {
        const distance = 0.859;
        const scale = clamp(aspect * 0.89, 0.68, 1.05);
        mirrors.scale.setScalar(scale);
        mirrors.position.set((aspect > 1.05 ? 0.185 : 0.035) * aspect, 0.328 / camera.zoom, -distance);
      }
      update(p, time, units);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = true;
    },
    dispose() {
      const dispose = new Set();
      scene.traverse((o) => {
        if (o.geometry) dispose.add(o.geometry);
        if (o.material) dispose.add(o.material);
        if (o.material?.map && o.material !== glass) dispose.add(o.material.map);
      });
      dispose.forEach((o) => o.dispose());
      target.dispose();
    },
  };
}
