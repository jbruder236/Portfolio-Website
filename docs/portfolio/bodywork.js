import * as T from "../web/vendor/three.module.min.js";
import { createModel } from "../web/model.js";
import { gsParked } from "../web/bikes.js";
import { panels, gsScreen } from "../web/gs.js";
import { wallOffset } from "../web/workshop.js";

// Same geometry as Garage Seven, in the local axes of the parked bike.
// The steering angle only applies to the front mudguard.
const { at, rotation, yaw } = gsParked(wallOffset);
const tilt = new T.Quaternion().setFromEuler(new T.Euler(...rotation));
const blue = 0x21447d;
function part(m, { build, steers }) {
  m.group(at, rotation, () => {
    if (steers) m.group([0, 0, 0.751], [0, yaw, 0], () => m.group([0, 0, -0.751], [], () => build(m, blue)));
    else build(m, blue);
  });
}
function windscreen() {
  const screen = gsScreen();
  screen.position.set(...at);
  screen.quaternion.copy(tilt);
  return screen;
}

export function bodywork(room, sound) {
  const clear = new T.Group(),
    glass = windscreen();
  clear.add(glass);
  const parts = panels.map((panel) => {
    const m = createModel();
    part(m, panel);
    const mesh = new T.Mesh(m.finish(), null);
    mesh.visible = false;
    return { ...panel, mesh, offset: new T.Vector3(...panel.offset).applyQuaternion(tilt) };
  });
  glass.visible = false;
  const relight = room.mount(
    parts.map((p) => p.mesh),
    clear,
  );
  let progress = 0,
    previous = null,
    fitted = false,
    stamped = false,
    distant;
  return {
    set(value) {
      if (value === fitted) return;
      fitted = value;
      previous = performance.now();
      sound.mechanical();
    },
    draw(now, instant, silent) {
      const end = Number(fitted);
      if (progress === end) return false;
      const dt = Math.max(0, (now - previous) / 1340);
      previous = now;
      progress = instant ? end : fitted ? Math.min(1, progress + dt) : Math.max(0, progress - dt);
      for (const { mesh, offset, delay, shield } of parts) {
        const t = T.MathUtils.clamp((progress - delay) / 0.498, 0, 1);
        const move = 1 - T.MathUtils.smootherstep(t, 0.023, 1);
        mesh.position.copy(offset).multiplyScalar(move);
        mesh.visible = t > 0;
        const opacity = T.MathUtils.smoothstep(t, 0, 0.305);
        mesh.material.uniforms.coverage.value = opacity;
        if (shield) {
          glass.visible = t > 0;
          glass.material.uniforms.visibility.value = opacity;
          glass.position.set(...at).add(mesh.position);
        }
      }
      // A mid-travel reversal keeps the original transform and never stamps
      // a moving part into the room's shadow maps.
      if (progress === end) {
        if (stamped !== fitted) relight();
        stamped = fitted;
        if (!instant && !silent) sound.latch();
      }
      return true;
    },
    throughDoor() {
      if (!fitted) return null;
      if (!distant) {
        const m = createModel(true);
        for (const panel of panels) part(m, panel);
        distant = { geometry: m.finish(), shield: windscreen() };
      }
      return distant;
    },
  };
}
