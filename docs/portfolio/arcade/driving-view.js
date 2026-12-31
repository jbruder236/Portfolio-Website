import * as T from "../../web/vendor/three.module.min.js";
import { parkScene, releaseScene } from "../../web/resources.js";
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
  batch,
} from "./parts.js";
import { tyreEffects } from "./traces.js";
import { support, tyres } from "./tyres.js";
import { fleet } from "./simulation.js";
import { angle, raceGap, RAIL } from "./circuit.js";
import { trackside } from "./replay.js";
import { car } from "./cars.js";
import { bike } from "./motorcycles.js";
import * as suzuki from "../../web/gs.js";
import { timeGhost } from "./ghost.js";
import { instruments } from "./instruments.js";
import { speedScale } from "./readouts.js";
import { cockpit } from "./play-cabinet.js";
import { drivingDetail } from "./lod.js";
import { fitVehicle } from "./vehicle-camera.js";
import { buildTrack } from "./track.js";

const { clamp } = T.MathUtils;

// A separate garage turntable keeps car selection lightweight. The large
// open circuit is built only after Start, in the same WebGL context.
function turntable(environment) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x171b27);
  scene.environment = environment;
  scene.environmentIntensity = 1.13;
  scene.fog = new T.FogExp2(0x232332, 0.037);
  const deck = group(scene);
  // A wide pool of light, with a gentle falloff outside the turntable.
  const pool = drawing(384, 384, (g, w, h) => {
    const light = g.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, 93);
    for (const [at, tone] of [
      [0, "#45414d"],
      [0.2, "#353240"],
      [0.44, "#242330"],
      [0.84, "#10121b"],
      [1, "#090b11"],
    ])
      light.addColorStop(at, tone);
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
  });
  const floor = finish(0xffffff, 0.535, 0.21, { map: pool, transparent: true, opacity: 0.84 });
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
  batch(scales);
  const walls = group(deck);
  const wall = finish(0x242735, 0.68, 0.36),
    rim = finish(0x11141c, 0.51, 0.57);
  const glow = luminous(0xffbb6e);
  for (let i = 0; i < 28; i++) {
    const a = (i * turn) / 28;
    const bay = group(walls, 11.2 * Math.sin(a), 0, 11.2 * Math.cos(a));
    bay.rotation.y = a;
    box(bay, wall, 0, 6, 0, 2.55, 13, 0.12);
    box(bay, rim, 1.21, 6, -0.093, 0.108, 13, 0.16);
    for (let j = 0; j < 8; j++) box(bay, rim, 0, 1.6 + j * 0.342, -0.074, 2.45, 0.014, 0.047);
    box(bay, rim, 0, 0.37, -0.22, 2.563, 0.663, 0.32);
    box(bay, i % 4 ? accent : glow, 0, 0.85, -0.36, 2.5, 0.058, 0.073);
    if (i % 4 === 0)
      for (const x of [-0.53, -0.25, 0.03])
        box(bay, accent, x, 2.61, -0.144, 0.151, 2.88, 0.049).rotation.z = 0.31;
  }
  batch(walls);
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
  return { scene, scales, floor };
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
  const model = spec.kind === "bike" ? bike(spec, suzuki) : car(spec);
  const holder = group(),
    isBike = !!model.rider;
  holder.add(model.root);
  for (const w of model.wheels) {
    const { hub, radius } = w;
    w.shadow = shadow(
      holder,
      hub.position.x,
      0.019,
      hub.position.z,
      isBike ? 0.24 : 0.425,
      radius * 1.59,
      0.96,
      0.69,
    );
    w.shadow.rotation.order = "YXZ";
    w.shadow.renderOrder = 5;
  }
  model.patches = tyres(spec);
  const soft = shadow(holder, 0, 0.047, 0, isBike ? 1.6 : 3.91, isBike ? 3.84 : 7, 0.81, 0.38);
  const dense = shadow(holder, 0, 0.05, 0, isBike ? 0.68 : 2.72, isBike ? 2.97 : 5.9, 0.87, 0.54);
  soft.renderOrder = 3;
  dense.renderOrder = 4;
  model.root.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  return { ...model, holder, glow: isBike ? null : brakeLights(holder, model.lamps) };
}
function place(model, p, circuit, player = false) {
  const { body, holder, root, rider, stop, wheels, patches } = model;
  const { at, y, pitch, roll } = support(patches, p, circuit);
  holder.position.set(at.x, y + 0.003, at.z);
  holder.rotation.set(-pitch, at.yaw - p.heading, -roll, "YXZ");
  root.rotation.z = rider ? p.lean : 0;
  root.position.y = 0;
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
  for (const [i, wheel] of wheels.entries()) {
    const path = patches[i];
    wheel.hub.position.y = wheel.radius + path.compression;
    wheel.shadow.scale.setScalar(1);
    wheel.shadow.position.y = path.shadow + 0.018;
    wheel.shadow.rotation.y = wheel.front ? -p.wheel : 0;
    wheel.rotor.rotation.x = (player ? p.tyres[i].travel : p.travel) / wheel.radius;
    if (wheel.axis) wheel.hub.quaternion.setFromAxisAngle(wheel.axis, -p.wheel);
    else if (wheel.front) wheel.hub.rotation.y = -p.wheel;
  }
  if (rider) model.pose(p);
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
    traces,
    ghost,
    selected,
    reflection;
  let videoQuality = 1;
  const pending = [];
  function ready(limit = 2) {
    while (pending.length) {
      if (gl.clientWaitSync(pending[0], 0, 0) === gl.TIMEOUT_EXPIRED) break;
      gl.deleteSync(pending.shift());
    }
    return pending.length < limit;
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
  function resize(driving = false, still = false, close = false) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const budget = driving
      ? (software ? 200000 : 2100000) * videoQuality
      : software && !still
        ? 440000
        : close && !software
          ? 3456000
          : 2090000;
    const scale = Math.min(
      driving ? 1.5 : 2,
      Math.max(software ? 1 : close ? 1.8 : 1.35, devicePixelRatio),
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
    for (const w of wheels) {
      w.hub.quaternion.identity();
      w.hub.position.y = w.radius;
      w.shadow.scale.set(0.73, 0.719, 1);
      w.shadow.position.y = 0.002;
      w.shadow.rotation.y = 0;
      w.rotor.rotation.x = 0;
    }
    reflection = root.clone();
    reflection.scale.y = -1;
    reflection.position.y = -0.022;
    showroom.scene.add(holder, reflection);
    showroom.scales.scale.setScalar(rider ? 0.548 : 1);
  }
  function showcase(yaw, elevation, still, view = { yaw, pitch: Math.atan(elevation) }, picker = true) {
    const size = resize(false, still, !picker);
    if (!size) return;
    const { w, h } = size;
    const cycle = !!selected.rider;
    camera.fov = 31;
    fitVehicle(camera, selected.root, cycle, view, w, h, picker);
    showroom.floor.opacity = 0.756 + 0.167 * T.MathUtils.smoothstep(elevation, 0.035, 0.79);
    render(showroom.scene);
  }
  function clearField() {
    ghost?.dispose();
    ghost = null;
    // Vehicles are shared between tracks and showroom. Detach them before
    // freeing the old course's textures, instance buffers and shadow map.
    for (const model of vehicles) model.holder.removeFromParent();
    vehicles = [];
  }
  function stage(session, replay) {
    const { circuit } = session;
    clearField();
    if (course?.circuit !== circuit) {
      course?.dispose();
      course = buildTrack(software, circuit);
      course.surface?.prepare(renderer);
      traces = tyreEffects(course.scene, circuit);
      renderer.shadowMap.needsUpdate = true;
    }
    traces.reset(session.player.spec);
    vehicles = [session.player, ...session.rivals].map((p, i) => {
      const model = get(p.spec);
      if (software || touch.matches)
        drivingDetail(model, i === 0 ? (software ? 1 : 0) : software ? 2.85 : 1.8);
      model.root.visible = true;
      place(model, p, circuit, i === 0);
      course.scene.add(model.holder);
      return model;
    });
    ghost = replay && session.mode === "trial" ? timeGhost(vehicles[0]) : null;
    if (ghost) course.scene.add(ghost.root);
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
    place(vehicles[0], p, session.circuit, true);
    session.rivals.forEach((r, i) => {
      const model = vehicles[i + 1];
      const gap = raceGap(r.s, p.s, session.circuit.length);
      // The same opponents are visible in both mirrors and after a spin.
      model.holder.visible = !r.retired && Math.abs(gap) < (software ? 143 : 239);
      if (model.holder.visible) place(model, r, session.circuit);
    });
    ghost?.pose(p, road, session.time, replay);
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
      : Math.min(1, v / 7) * Math.sin(12 * p.s) * (0.001 + 0.042 * p.dirtLoad + 0.017 * p.kerbLoad) +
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
    traces.draw(session.time);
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
    sample: (session) => traces.capture(session),
    race,
    showcase,
    grip(event) {
      return controls?.grip(canvas, event);
    },
    software,
    quality(ratio) {
      videoQuality = clamp(ratio, 0.48, 1);
    },
    park() {
      clearField();
      course?.dispose();
      cabin?.dispose();
      course = traces = cabin = null;
      controls?.park();
      parkScene(showroom.scene, ...Array.from(cache.values(), (model) => model.holder));
      for (const fence of pending) gl.deleteSync(fence);
      pending.length = 0;
      renderer.renderLists.dispose();
      renderer.setSize(1, 1, false);
    },
    release() {
      // Keep the field and the tyre traces in memory. Discard GPU objects
      // before Three starts handling resources from the new context.
      pending.length = 0;
      controls?.release();
      cabin?.dispose();
      cabin = null;
      course?.surface?.dispose();
      releaseScene(course?.scene, showroom.scene, ...Array.from(cache.values(), (model) => model.holder));
    },
    restore() {
      pending.length = 0;
      renderer.shadowMap.needsUpdate = true;
    },
  };
}
