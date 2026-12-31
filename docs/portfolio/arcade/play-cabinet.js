import * as T from "../../web/vendor/three.module.min.js";
import { parkScene, releaseScene } from "../../web/resources.js";
import { controlDeck, gripWheel, operator } from "./cabinet.js";
import { box, finish, luminous } from "./parts.js";

// A slim RPM bar for the game, bolted to the lower bezel without changing
// the printed dashboard or the cabinet on display in the workshop.
function shiftLights(rig) {
  const count = 15,
    lit = new T.Color(),
    matrix = new T.Matrix4();
  box(rig, finish(0x1f2029, 0.32, 0.3), 0, 1051, 172, 241, 24, 19, 4);
  const strip = new T.InstancedMesh(new T.BoxGeometry(12, 12, 2), luminous(0xffffff), count);
  for (let i = 0; i < count; i++) strip.setMatrixAt(i, matrix.makeTranslation(15 * (i - 7), 1051, 182));
  rig.add(strip);
  let last = -1;
  return (revs) => {
    const n = T.MathUtils.clamp(Math.floor((revs - 0.16) * 18.5), 0, count);
    if (n === last) return;
    last = n;
    for (let i = 0; i < count; i++) {
      lit.setHex(i >= n ? 0x353542 : i >= 12 ? 0xff4231 : i >= 9 ? 0xffb33f : 0x5dffbd);
      strip.setColorAt(i, lit);
    }
    strip.instanceColor.needsUpdate = true;
  };
}

// The fourth driving camera is looking at the physical monitor. Render the
// simulation into its 16:9 screen, then move the actual linkages in front of it.
export function cockpit(source, environment) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(44, 1, 0.01, 6);
  const screen = new T.WebGLRenderTarget(960, 540, { colorSpace: T.SRGBColorSpace });
  const rig = source ? source.clone() : controlDeck(screen.texture);
  rig.visible = true;
  rig.position.set(0, 0, 0);
  rig.rotation.set(0, 0, 0);
  scene.add(rig);
  const move = operator(rig);
  const wheel = rig.getObjectByName("Wheel");
  const display = luminous(0xffffff, { map: screen.texture });
  rig.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    if (o.material.name === "Cabinet LCD") o.material = display;
    if (o.userData.part === "rear" || o.userData.part === "marquee") o.visible = false;
  });
  const revs = shiftLights(rig);
  scene.environment = environment;
  scene.environmentIntensity = 0.55;
  scene.background = new T.Color(0x0a0c17);
  scene.add(new T.HemisphereLight(0xdce8ff, 0xf1be86, 0.62));
  const key = new T.DirectionalLight(0xffe9d8, 2.57);
  key.position.set(1.1, 2.6, 2.9);
  scene.add(key);
  const fill = new T.DirectionalLight(0xb5deff, 1.12);
  fill.position.set(-1.9, 0.9, 0.5);
  scene.add(fill);
  let gear = 1,
    direction = 1;
  return {
    screen,
    park() {
      screen.dispose();
      parkScene(rig);
    },
    release() {
      screen.dispose();
      releaseScene(rig);
    },
    grip(canvas, event) {
      return gripWheel(wheel, camera, canvas, event);
    },
    draw(renderer, p, w, h) {
      if (gear !== p.gear) direction = Math.sign(p.gear - gear);
      gear = p.gear;
      const flick = direction * Math.sin(Math.min(1, p.shiftTime / (p.bike ? 0.115 : 0.17)) * Math.PI);
      move(p.steer, flick, Number(p.gas), Number(p.brake));
      revs(p.revs);
      camera.aspect = w / h;
      camera.zoom = Math.min(1.028, camera.aspect * 1.08);
      camera.position.set(0, 1.134, 0.96);
      camera.lookAt(0, 1.093, 0.13);
      // Raise the wheel above the shift buttons on shorter phones.
      const rise = Math.max(0, Math.min((camera.aspect - 0.46) * 0.79, 0.098, 0.42 - 0.46 * camera.aspect));
      if (rise) camera.setViewOffset(w, h, 0, rise * h, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
  };
}
