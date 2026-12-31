// Playwright evaluates this file in a local page at the root of the
// Pages export. Render the top-down demos and the view into the garage
// with the same meshes, atlas, lighting and camera as the interactive room.
async () => {
  const [
    { createGarage, setOrbit },
    { buildWorkshop },
    { Vector3 },
    { details },
    { paintWord, paintArcade },
    { fitOut, prints },
    { workshopCabinet },
    { signal, encodeWord },
    { bodywork },
  ] = await Promise.all([
    import("./web/garage.js"),
    import("./web/workshop.js"),
    import("./web/vendor/three.module.min.js"),
    import("./web/details.js"),
    import("./portfolio/bench.js"),
    import("./portfolio/drafting.js"),
    import("./portfolio/arcade/upright.js"),
    import("./portfolio/examples.js"),
    import("./portfolio/bodywork.js"),
  ]);
  const canvas = document.querySelector("#garage");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
  let screens,
    view,
    frame,
    invalidate,
    ready = false;
  const refresh = () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        const { colors, levels } = signal(0, "warm");
        room.draw(colors, levels, 255);
      });
  };
  const room = createGarage(canvas, gl, refresh, {
    stereo: false,
    upright: workshopCabinet(() => {
      ready = true;
      invalidate();
    }),
    model(draft) {
      const geometry = buildWorkshop(draft, null, fitOut, false);
      if (!draft) screens = geometry.userData.screens;
      return geometry;
    },
    atlas() {
      const texture = details();
      prints(texture);
      paintArcade(texture, 0);
      paintWord(texture, encodeWord("BANANA"));
      return texture;
    },
    bindCamera(_, camera, reset) {
      invalidate = reset;
      return (aspect) => {
        camera.near = 0.045;
        camera.aspect = aspect;
        camera.up.set(0, 1, 0);
        camera.zoom = 1;
        camera.clearViewOffset();
        let target, height, distance;
        if (view === "notebook" || view === "controller") {
          const book = view === "notebook";
          // Looking straight down the panel normal keeps both surfaces
          // rectangular. At 3:2 the film spans 450 x 300 mm on the mat
          // and 420 x 280 mm on the bench. See stills.js for the overlays.
          const matrix = (book ? screens.book : screens.board).clone().invert();
          target = new Vector3(book ? 0 : -0.61, book ? 0 : 0.011, 0).applyMatrix4(matrix);
          camera.up.set(0, 1, 0).transformDirection(matrix);
          height = book ? 0.3 : 0.28;
          distance = 0.334;
          camera.position.copy(target).y += distance;
        } else if (view === "entrance") {
          target = new Vector3(0, 1.24, -3.43);
          height = 2.48;
          distance = 2.852;
          camera.position.copy(target).z -= distance;
        } else if (view === "mail") {
          const contact = { focus: [0.73, 1.283, 4.073], radius: 0.951 };
          setOrbit(camera.position, contact, Math.PI - 0.39, 0.13);
          target = new Vector3(...contact.focus);
          height = 0.796;
          distance = contact.radius;
        } else {
          const bike = { focus: [-1.17, 0.72, 0.61], radius: 2.36 };
          setOrbit(camera.position, bike, 1.821, 0.169);
          target = new Vector3(...bike.focus);
          height = 2.158;
          distance = bike.radius;
        }
        camera.fov = (360 / Math.PI) * Math.atan((0.5 * height) / distance);
        camera.lookAt(target);
        if (view === "motorcycle" || view === "assembled")
          camera.setViewOffset(1500, 1000, -38, 61, 1500, 1000);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
      };
    },
  });
  const bike = bodywork(room, { mechanical() {} });
  window.cabinetReady = () => ready;
  window.take = (key) => {
    view = key;
    bike.set(view === "assembled");
    bike.draw(performance.now(), true, true);
    invalidate();
    refresh();
  };
};
