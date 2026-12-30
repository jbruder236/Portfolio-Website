// Evaluated by Playwright on the isolated export page.
async function exportModel() {
  const T = await import("three");
  const { GLTFExporter } = await import("./GLTFExporter.js");
  const { makeCabinet } = await import("./portfolio/arcade/cabinet.js");
  const { applyOcclusion } = await import("./portfolio/arcade/occlusion.js");

  const loaded = new Promise((resolve, reject) => {
    T.DefaultLoadingManager.onLoad = resolve;
    T.DefaultLoadingManager.onError = reject;
  });
  const { root } = makeCabinet({
    scene: new T.Scene(),
    renderer: { shadowMap: {} },
    refresh() {},
  });
  await Promise.all([loaded, applyOcclusion(root, () => {})]);

  // Leave out stage lighting and the contact shadow planes. Keep the
  // original millimetre dimensions under a scene scale of 0.001 m per mm.
  for (const child of [...root.children]) {
    if (child.isLight || (child.isMesh && !child.userData.part)) child.removeFromParent();
  }
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.userData.description = "Standing arcade conversion. Dimensions estimated from photographs.";
  let visibility;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const m = obj.material;
    // TEXCOORD_n must start at zero. On unprinted pieces the contact
    // atlas is the only texture. Reuse its data in the first UV channel.
    if (!m.map) {
      const geometry = obj.geometry;
      if (m.aoMap) {
        visibility ??= m.aoMap.clone();
        visibility.channel = 0;
        m.aoMap = visibility;
        geometry.setAttribute("uv", geometry.attributes.uv1);
        geometry.deleteAttribute("uv1");
      } else geometry.deleteAttribute("uv");
    }
    // Omit the submillimetre bump detail for core glTF viewer support.
    if (m.bumpMap) {
      m.bumpMap = null;
      m.bumpScale = 1;
    }
    if (m.name === "Marquee lightbox") {
      // glTF keeps a static warm tint in place of the cycling shader.
      obj.material = new T.MeshStandardMaterial({
        map: m.map,
        emissive: 0xffdfa4,
        emissiveMap: m.map,
        roughness: 0.32,
      });
    }
  });
  // Native transform tracks allow a viewer to try the five mechanical
  // linkages without bundling Three.js or the web application in the model.
  function rotate(name, axis, times, angles) {
    const part = root.getObjectByName(name);
    const keys = angles.flatMap((angle) => {
      const euler = part.rotation.clone();
      euler[axis] += angle;
      return new T.Quaternion().setFromEuler(euler).toArray();
    });
    return new T.QuaternionKeyframeTrack(part.uuid + ".quaternion", times, keys);
  }
  const spin = Array.from({ length: 25 }, (_, i) => i / 4);
  const animation = new T.AnimationClip("Control check", 6, [
    rotate("Wheel", "z", [0, 0.35, 1.22, 2.9, 4.27, 5.3, 6], [0, 0, 1.23, -1.43, 0.52, 0, 0]),
    rotate("Shifter", "x", [0, 1.22, 1.39, 1.5, 3.36, 3.53, 3.68, 6], [0, 0, 0.29, 0, 0, -0.29, 0, 0]),
    rotate("Throttle", "x", [0, 0.52, 1.17, 1.32, 1.55, 3.3, 3.52, 6], [0, 0.29, 0.29, 0, 0.31, 0.24, 0, 0]),
    rotate("Brake", "x", [0, 3.54, 3.84, 4.5, 5, 6], [0, 0, 0.29, 0.29, 0, 0]),
    rotate(
      "Cooling fan",
      "z",
      spin,
      spin.map((t) => t * Math.PI),
    ),
  ]);

  const bytes = await new GLTFExporter().parseAsync(root, {
    binary: true,
    animations: [animation],
  });
  const link = document.createElement("a");
  link.download = "rally-upright.glb";
  link.href = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
  link.click();
}
