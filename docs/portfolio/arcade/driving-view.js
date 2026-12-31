import * as T from "../../web/vendor/three.module.min.js";
import {
  box,
  group,
  shadow,
  ring,
  plane,
  drawing,
  lightRig,
  finish,
  luminous,
  half,
  turn,
  seed,
} from "./parts.js";
import { fleet } from "./simulation.js";
import { angle, raceGap, RAIL } from "./circuit.js";
import { trackside } from "./replay.js";
import { car } from "./cars.js";
import { bike } from "./motorcycles.js";
import { instruments } from "./instruments.js";
import { speedScale } from "./readouts.js";
import { cockpit } from "./play-cabinet.js";
import { drivingDetail } from "./lod.js";
import { buildTrack } from "./track.js";

const { clamp, lerp } = T.MathUtils;

// A separate garage turntable keeps car selection lightweight. The large
// open circuit is built only after Start, in the same WebGL context.
function turntable(environment) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x171b27);
  scene.environment = environment;
  scene.environmentIntensity = 1.13;
  scene.fog = new T.FogExp2(0x232332, 0.037);
  const deck = group(scene);
  const floor = finish(0x33313b, 0.5, 0.28, { transparent: true, opacity: 0.84 });
  const surface = plane(deck, floor, 0, -0.011, 0, 52, 52);
  surface.rotation.x = -half;
  surface.renderOrder = 2;
  const scales = group(deck);
  const neutral = luminous(0x92877e),
    accent = luminous(0xff712f);
  for (const [r, t, m] of [
    [3.19, 0.011, neutral],
    [3.337, 0.027, accent],
    [3.418, 0.008, neutral],
    [5.222, 0.006, neutral],
  ]) {
    const stripe = ring(scales, m, 0, 0.002, 0, r, t, 168, 5);
    stripe.rotation.x = half;
  }

  for (let i = 0; i < 120; i++) {
    const a = (turn * i) / 120;
    const major = i % 10 === 0;
    const line = box(
      scales,
      major ? accent : neutral,
      3.69 * Math.sin(a),
      0.001,
      3.69 * Math.cos(a),
      major ? 0.042 : 0.017,
      0.004,
      major ? 0.268 : 0.09,
    );
    line.rotation.y = a;
  }
  const wall = finish(0x242735, 0.68, 0.36),
    rim = finish(0x11141c, 0.51, 0.57);
  const glow = luminous(0xffbb6e);
  for (let i = 0; i < 28; i++) {
    const a = (i * turn) / 28;
    const bay = group(scene, 11.2 * Math.sin(a), 0, 11.2 * Math.cos(a));
    bay.rotation.y = a;
    box(bay, wall, 0, 3, 0, 2.55, 7, 0.12);
    box(bay, rim, 1.21, 3, -0.093, 0.108, 7, 0.16);
    for (let j = 0; j < 8; j++) box(bay, rim, 0, 1.6 + j * 0.342, -0.074, 2.45, 0.014, 0.047);
    box(bay, rim, 0, 0.37, -0.22, 2.563, 0.663, 0.32);
    box(bay, i % 4 ? accent : glow, 0, 0.85, -0.36, 2.5, 0.058, 0.073);
    if (i % 4 === 0)
      for (const x of [-0.53, -0.25, 0.03])
        box(bay, accent, x, 2.61, -0.144, 0.151, 2.88, 0.049).rotation.z = 0.31;
  }
  scene.add(new T.HemisphereLight(0xd8e2ff, 0x5a5966, 0.91));
  const key = new T.DirectionalLight(0xffe3c6, 2.52);
  key.position.set(5, 6, 2.8);
  scene.add(key);
  const blue = new T.DirectionalLight(0xb5d8ff, 2.85);
  blue.position.set(-2, 3, -5);
  scene.add(blue);
  for (const s of [-1, 1]) {
    const fill = new T.PointLight(s > 0 ? 0xff6e36 : 0xa8caff, 17, 12, 2);
    fill.position.set(2 * s, 3, -3);
    scene.add(fill);
  }
  return { scene, scales };
}
// Two small additive lamp haloes. Keep them off the cloned showroom car
// and ghost, and depth-test against the car instead of drawing through it.
function brakeLights(holder, lamps) {
  const map = drawing(96, 96, (c, w, h) => {
    const glow = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    glow.addColorStop(0, "#ffd6ab");
    glow.addColorStop(0.35, "#ff4116b0");
    glow.addColorStop(1, "#ff221000");
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
  });
  const light = luminous(0xff613d, {
    map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const flare = group(holder, 0, lamps.y, lamps.z);
  for (const sign of [-1, 1]) {
    plane(flare, light, sign * lamps.x, 0, 0, lamps.width, 0.49).rotation.y = Math.PI;
  }
  return (power) => {
    flare.visible = power > 0;
    light.opacity = 0.24 + 0.61 * power;
  };
}
function prepare(spec) {
  const model = spec.kind === "bike" ? bike(spec) : car(spec);
  const holder = group(),
    isBike = !!model.rider;
  holder.add(model.root);
  for (const { hub, radius } of model.wheels)
    shadow(holder, hub.position.x, 0.039, hub.position.z, isBike ? 0.24 : 0.425, radius * 1.59, 0.96, 0.69);
  const soft = shadow(holder, 0, 0.047, 0, isBike ? 1.6 : 3.91, isBike ? 3.84 : 7, 0.81, 0.38);
  const dense = shadow(holder, 0, 0.05, 0, isBike ? 0.68 : 2.72, isBike ? 2.97 : 5.9, 0.87, 0.54);
  soft.renderOrder = 3;
  dense.renderOrder = 4;
  model.root.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  return { ...model, holder, glow: isBike ? null : brakeLights(holder, model.lamps) };
}
function place(model, p, road) {
  const { x, y, z, yaw, bank, slope } = road(p.s, p.offset);
  const { body, holder, root, rider, stop, wheels } = model;
  holder.position.set(x, y + 0.013, z);
  const c = Math.cos(p.heading),
    s = Math.sin(p.heading);
  const pitch = Math.atan(slope * c + bank * s);
  const roll = Math.atan(bank * c - slope * s);
  holder.rotation.set(-pitch, yaw - p.heading, -roll, "YXZ");
  root.rotation.z = rider ? p.lean : 0;
  root.position.y = rider ? 0.056 * Math.abs(p.lean) : 0;
  body.rotation.z = rider ? 0 : p.lean;
  body.rotation.x = -0.0016 * p.acceleration;
  if (rider) {
    rider.visible = true;
    stop.value = p.brake ? 1 : 0;
  } else {
    if (model.pilot) model.pilot.visible = true;
    stop.emissiveIntensity = p.brake ? 0.66 + 1.4 * p.brake : 0.23;
    model.glow(Number(p.brake));
  }
  for (const wheel of wheels) {
    wheel.rotor.rotation.x = p.travel / wheel.radius;
    if (wheel.axis) wheel.hub.quaternion.setFromAxisAngle(wheel.axis, -p.wheel);
    else if (wheel.front) wheel.hub.rotation.y = -p.wheel;
  }
  if (rider) model.pose(p);
}

// A small ring buffer leaves tyre dust on loose shoulders. Position and
// lifetime are advanced by the simulation clock, including after a pause.
function dustCloud(scene, road) {
  const count = 68;
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const g = new T.BufferGeometry();
  g.setAttribute("position", pos);
  g.setAttribute("color", colors);
  const puff = drawing(32, 32, (c) => {
    const fade = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    fade.addColorStop(0, "#fffa");
    fade.addColorStop(1, "#fff0");
    c.fillStyle = fade;
    c.fillRect(0, 0, 32, 32);
  });
  const dust = new T.Points(
    g,
    new T.PointsMaterial({
      size: 1.32,
      vertexColors: true,
      map: puff,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  dust.frustumCulled = false;
  dust.renderOrder = 5;
  scene.add(dust);
  const stamps = Array.from({ length: count }, () => ({ t: -2 })),
    rnd = seed(111);
  let next = 0,
    previous = 0;
  return (p, t) => {
    if (t <= previous || t - previous > 0.26) for (const stamp of stamps) stamp.t = -2;
    previous = t;
    if ((p.gravel || p.slip > 0.66 || p.impact > 0.2) && p.speed > 6) {
      const w = p.bike ? 0.09 : 0.77;
      for (const s of [-1, 1]) {
        const back = p.bike ? 0.71 : 1.28;
        const at = road(p.s - back * Math.cos(p.heading), p.offset - back * Math.sin(p.heading) + w * s);
        stamps[next] = { ...at, t, r: rnd() - 0.5, soil: p.gravel };
        next = (next + 1) % count;
      }
    }
    stamps.forEach(({ x, y, z, t: birth, r, soil }, i) => {
      const age = t - birth;
      if (age < 0 || age > 0.73) {
        pos.setXYZ(i, 0, -99, 0);
        colors.setXYZ(i, 0, 0, 0);
        return;
      }
      const shine = (1 - age / 0.73) * (soil ? 0.051 : 0.044);
      pos.setXYZ(i, x + r * age * 2, y + 0.07 + age * (1.1 + r), z + age * r);
      colors.setXYZ(i, shine, shine * (soil ? 0.6 : 0.95), shine * (soil ? 0.29 : 1));
    });
    pos.needsUpdate = colors.needsUpdate = true;
  };
}

// Project the end of the boom onto the curved road. When backing against
// the Armco or spinning beside the pits, lift the camera and aim back at
// the vehicle instead of passing through the buildings outside the rail.
export function chasePose(road, p, at, yaw, chase, height, pitch, horizon) {
  let x = at.x - Math.sin(yaw) * chase;
  let z = at.z - Math.cos(yaw) * chase;
  let y = at.y + height - pitch * chase;
  let tilt = Math.atan(pitch) - horizon,
    lift = 0;
  if (chase > 0) {
    let station = p.s - (chase * Math.cos(yaw - at.yaw)) / clamp(1 - at.bend * p.offset, 0.54, 1.46);
    let base = road(station);
    for (let i = 0; i < 4; i++) {
      const tangent = (x - base.x) * base.dx + (z - base.z) * base.dz;
      if (Math.abs(tangent) < 0.01) break;
      const lateral = (z - base.z) * base.dx - (x - base.x) * base.dz;
      station += tangent / clamp(1 - base.bend * lateral, 0.4, 2.2);
      base = road(station);
    }
    const distance = (x - base.x) * -base.dz + (z - base.z) * base.dx;
    const limit = RAIL - 0.38;
    const shift = Math.sign(distance) * Math.max(0, Math.abs(distance) - limit);
    if (shift) {
      x += base.dz * shift;
      z -= base.dx * shift;
      const run = Math.hypot(at.x - x, at.z - z);
      lift = clamp(1 - (run / chase) ** 2, 0, 1);
      const focus = p.bike ? 0.77 : 0.64;
      const baseAngle = Math.atan2(height - focus - pitch * chase, chase);
      y += lift * (4.86 - height) - at.bank * shift;
      // Shortening the boom would amplify yaw by as much as fourteen
      // times here. Ease off the correction as we look straight down.
      const correction = angle(yaw, Math.atan2(at.x - x, at.z - z));
      yaw += correction * T.MathUtils.smoothstep(run, 0, 4.35);
      tilt -= Math.atan2(y - at.y - focus, run) - baseAngle + lift * 0.115;
    }
  }
  return { x, y, z, yaw, tilt, lift };
}

export function drivingView(canvas, cabinet, units = speedScale(false)) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl) throw new Error("WebGL 2 unavailable");
  const touch = matchMedia("(pointer: coarse)");
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const software =
    info &&
    /swiftshader|software|llvmpipe|softpipe|basic render driver/i.test(
      gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    );
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: false });
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const camera = new T.PerspectiveCamera(39, 1, 0.077, 2110);
  const environment = lightRig([0.59, 0.624, 0.786], [0.177, 0.152, 0.142]);
  const showroom = turntable(environment);
  const cache = new Map();
  function get(spec) {
    if (!cache.has(spec.id)) cache.set(spec.id, prepare(spec));
    return cache.get(spec.id);
  }
  let controls,
    cabin,
    course,
    vehicles = [],
    dust,
    ghost,
    selected,
    reflection;
  const ghostGlass = luminous(0x70eafb, { opacity: 0.21, transparent: true, depthWrite: false });
  let videoQuality = 1;
  const pending = [];
  function ready() {
    while (pending.length) {
      if (gl.clientWaitSync(pending[0], 0, 0) === gl.TIMEOUT_EXPIRED) break;
      gl.deleteSync(pending.shift());
    }
    return pending.length < 2;
  }
  function render(scene, monitor) {
    if (scene) renderer.render(scene, camera);
    if (monitor) monitor();
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (sync) {
      pending.push(sync);
      gl.flush();
    }
  }
  function resize(driving = false, still = false) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const budget = driving
      ? (software ? 200000 : 2100000) * videoQuality
      : software && !still
        ? 440000
        : 2090000;
    const scale = Math.min(
      driving ? 1.5 : 2,
      Math.max(software ? 1 : 1.35, devicePixelRatio),
      Math.sqrt(budget / (w * h)),
    );
    const width = Math.floor(w * scale),
      height = Math.floor(h * scale);
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
    camera.aspect = w / h;
    camera.clearViewOffset();
    return { w, h };
  }
  function choose(i) {
    if (selected) showroom.scene.remove(selected.holder, reflection);
    selected = get(fleet[i]);
    drivingDetail(selected, 0);
    selected.holder.visible = true;
    const { root, holder, rider, body, wheels } = selected;
    holder.position.set(0, 0, 0);
    holder.rotation.set(0, 0, 0);
    root.rotation.z = 0;
    root.position.y = 0;
    root.visible = true;
    body.rotation.set(0, 0, 0);
    if (rider) {
      rider.visible = false;
      selected.stop.value = 0;
    } else {
      if (selected.pilot) selected.pilot.visible = false;
      selected.stop.emissiveIntensity = 0.23;
      selected.glow(0);
    }
    for (const w of wheels) w.hub.quaternion.identity();
    reflection = root.clone();
    reflection.scale.y = -1;
    reflection.position.y = -0.015;
    showroom.scene.add(holder, reflection);
    showroom.scales.scale.setScalar(rider ? 0.548 : 1);
  }
  function showcase(yaw, elevation, still) {
    const size = resize(false, still);
    if (!size) return;
    const { w, h } = size;
    const cycle = !!selected.rider;
    const vertical = w / h < 1.05;
    const radius = cycle ? 4.69 : 9.31;
    const height = cycle ? 0.624 : 0.683;
    camera.position.set(radius * Math.sin(yaw), height + radius * elevation, radius * Math.cos(yaw));
    camera.lookAt(0, height, 0);
    camera.fov = 31;
    camera.zoom = vertical ? Math.min(0.61, (w / h) * 0.91) : Math.min(1.09, (w / h) * 0.641);
    camera.setViewOffset(w, h, vertical ? 0 : -0.152 * w, (vertical ? 0.228 : 0.047) * h, w, h);
    camera.updateMatrixWorld();
    render(showroom.scene);
  }
  function stage(session, replay) {
    const { circuit } = session;
    if (ghost) ghost.removeFromParent();
    for (const model of vehicles) model.holder.removeFromParent();
    // Vehicles are shared between tracks and showroom. Detach them before
    // freeing the old course's textures, instance buffers and shadow map.
    if (course?.circuit !== circuit) {
      course?.dispose();
      course = buildTrack(software, circuit);
      course.surface?.prepare(renderer);
      dust = dustCloud(course.scene, circuit.road);
      renderer.shadowMap.needsUpdate = true;
    }
    vehicles = [session.player, ...session.rivals].map((p, i) => {
      const model = get(p.spec);
      if (software || touch.matches)
        drivingDetail(model, i === 0 ? (software ? 1 : 0) : software ? 2.85 : 1.8);
      model.root.visible = true;
      place(model, p, circuit.road);
      course.scene.add(model.holder);
      return model;
    });
    ghost = null;
    if (replay && session.mode === "trial") {
      ghost = vehicles[0].root.clone();
      ghost.traverse((o) => {
        if (o.isMesh) o.material = ghostGlass;
      });
      course.scene.add(ghost);
    }
  }
  function race(session, view, countdown, replay, reduce) {
    const size = resize(true);
    if (!size) return;
    const { road } = session.circuit;
    const p = session.player;
    const inCabinet = view === "cabinet";
    if (inCabinet) {
      controls ??= cockpit(cabinet, environment);
      camera.aspect = 16 / 9;
    }
    const at = road(p.s, p.offset);
    place(vehicles[0], p, road);
    session.rivals.forEach((r, i) => {
      const model = vehicles[i + 1];
      const gap = raceGap(r.s, p.s, session.circuit.length);
      // The same opponents are visible in both mirrors and after a spin.
      model.holder.visible = !r.retired && Math.abs(gap) < (software ? 143 : 239);
      if (model.holder.visible) place(model, r, road);
    });
    if (ghost && !replay) ghost.visible = false;
    if (ghost && replay) {
      const f = session.time * 10,
        i = Math.floor(f);
      const a = replay.samples[i],
        b = replay.samples[i + 1];
      ghost.visible = !!b && Math.abs(a[0] - p.s) > 2.5;
      if (ghost.visible) {
        const [s, offset, lean, heading] = a.map((v, k) =>
          k === 3 ? v + angle(v, b[k]) * (f - i) : lerp(v, b[k], f - i),
        );
        const q = road(s, offset);
        ghost.position.set(q.x, q.y + 0.05, q.z);
        ghost.rotation.set(-Math.atan(q.slope), q.yaw - heading, lean - q.bank, "YXZ");
      }
    }
    course.bulbs.forEach((m, i) =>
      m.color.setHex(countdown <= 0 ? 0x6aff8d : countdown < 3 - i * 0.44 ? 0xff2b23 : 0x461612),
    );
    vehicles[0].holder.visible = view !== "nose";
    const nose = view === "nose",
      bike = p.bike;
    const chase = view === "far" ? 10.87 : nose ? -0.36 : bike ? 5.49 : 7.57;
    const h = view === "far" ? 4.89 : nose ? (bike ? 1.43 : 1.13) : bike ? 2.24 : 2.91;
    const v = Math.abs(p.speed);
    // Aim along the car. A small chase lag reveals slip without pointing
    // through the bend for the driver. In the nose view the camera is rigid.
    const yaw = at.yaw - p.heading + (nose || reduce ? 0 : Math.atan(p.yawRate * 0.13));
    const pitch = at.slope * Math.cos(p.heading) + at.bank * Math.sin(p.heading);
    const bank = at.bank * Math.cos(p.heading) - at.slope * Math.sin(p.heading);
    const bob = reduce
      ? 0
      : Math.sin(12 * p.s) * (p.gravel ? 0.043 : p.curb ? 0.017 : 0.001) +
        Math.sin(4.15 * p.s) * p.impact * 0.09;
    const horizon = nose ? 0.098 : view === "far" ? 0.219 : bike ? 0.151 : 0.164;
    const pose = chasePose(road, p, at, yaw, chase, h, pitch, horizon);
    camera.position.set(pose.x, pose.y + bob, pose.z);
    camera.rotation.set(
      pose.tilt + (nose && !reduce ? p.acceleration * 0.0018 : 0),
      pose.yaw + Math.PI,
      reduce ? 0 : bank * 0.57 - p.lean * (nose && bike ? 0.43 : 0.05),
      "YXZ",
    );
    camera.fov =
      (nose ? 72 : view === "far" ? 56 : 58) +
      pose.lift * (bike ? 1 : 7) +
      (reduce ? 0 : Math.min(8, v * 0.144));
    camera.zoom = Math.min(1, camera.aspect * 1.35);
    // Leave the mobile controls below the bumper on shorter displays.
    if (!nose && !inCabinet && (touch.matches || size.w <= 760)) {
      camera.setViewOffset(
        size.w,
        size.h,
        0,
        size.h * (camera.aspect < 1.05 ? 0.044 : 0.058),
        size.w,
        size.h,
      );
    }
    const listener = view === "trackside" ? trackside(camera, session, at) : null;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    course.sky.position.copy(camera.position);
    course.shade(vehicles);
    course.surface?.draw(renderer, camera, reduce ? 0 : session.time);
    dust(p, session.time);
    if (inCabinet) {
      const width = software ? 416 : Math.min(1600, Math.max(640, canvas.width));
      controls.screen.setSize(width, Math.round((width * 9) / 16));
      renderer.setRenderTarget(controls.screen);
      renderer.render(course.scene, camera);
      renderer.setRenderTarget(null);
      render(null, () => controls.draw(renderer, p, size.w, size.h));
    } else if (nose) {
      if (cabin?.spec !== p.spec) {
        cabin?.dispose();
        cabin = instruments(p.spec, environment, software, units);
      }
      cabin.rear(renderer, course, at, yaw, pitch, session.time, camera.aspect);
      render(course.scene, () => cabin.draw(renderer, p, size, reduce, session.time, course.sun, camera));
    } else render(course.scene);
    return listener;
  }
  return {
    ready,
    choose,
    stage,
    race,
    showcase,
    grip(event) {
      return controls?.grip(canvas, event);
    },
    software,
    quality(ratio) {
      videoQuality = clamp(ratio, 0.48, 1);
    },
    restore() {
      pending.length = 0;
      renderer.shadowMap.needsUpdate = true;
    },
  };
}
