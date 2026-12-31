import * as T from "../../web/vendor/three.module.min.js";
import { controlDeck, operator } from "./cabinet.js";
import { luminous } from "./parts.js";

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
  const display = luminous(0xffffff, { map: screen.texture });
  rig.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    if (o.material.name === "Cabinet LCD") o.material = display;
    if (o.userData.part === "rear" || o.userData.part === "marquee") o.visible = false;
  });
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
    draw(renderer, p, w, h) {
      if (gear !== p.gear) direction = Math.sign(p.gear - gear);
      gear = p.gear;
      const flick = direction * Math.sin(Math.min(1, p.shiftTime / (p.bike ? 0.115 : 0.17)) * Math.PI);
      move(p.steer, flick, Number(p.gas), Number(p.brake));
      camera.aspect = w / h;
      camera.zoom = Math.min(1.028, camera.aspect * 1.08);
      camera.position.set(0, 1.134, 0.96);
      camera.lookAt(0, 1.093, 0.13);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
  };
}
