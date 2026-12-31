// Optional pure JS tests. No network, audio device or browser is involved.
import test from "node:test";
import assert from "node:assert/strict";
import { frame, panels, gsScreen } from "../docs/web/gs.js";
import { bodywork } from "../docs/portfolio/bodywork.js";
import { parkedFrame } from "../docs/web/gs-frame.js";
import { gsFront, gsReach } from "../docs/web/gs-dimensions.js";
import { sportTourer } from "../docs/web/bikes.js";
import { windscreen } from "../docs/web/tourer.js";
import { hitsPart, visibleRuns } from "../docs/web/visible.js";
import { parkScene, releaseScene } from "../docs/web/resources.js";
import { buildWorkshop, route, heaterCenter } from "../docs/web/workshop.js";
import { standingCabinet, placement } from "../docs/portfolio/arcade/upright.js";
import { fitOut } from "../docs/portfolio/drafting.js";
import { lot, park, threshold } from "../docs/web/street.js";
import { createModel, paint } from "../docs/web/model.js";
import { fillStrip, views, setOrbit } from "../docs/web/garage.js";
import {
  PerspectiveCamera,
  Frustum,
  Matrix4,
  Box3,
  Triangle,
  Vector3,
  Group,
  Scene,
  Raycaster,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  BoxGeometry,
  DirectionalLight,
  Texture,
  WebGLRenderTarget,
  InstancedMesh,
  DoubleSide,
} from "../docs/web/vendor/three.module.min.js";

const close = (a, b, tolerance = 1e-5) => assert.ok(Math.abs(a - b) <= tolerance, a + " differs from " + b);

test("a parked scene drops each upload once without losing its source or disposing another pass", () => {
  const stage = new Group();
  const geo = new BoxGeometry();
  const print = new Texture();
  const labels = new MeshBasicMaterial({ map: print });
  const monitor = new WebGLRenderTarget(64, 32);
  const atlas = new Texture();
  const shader = new ShaderMaterial({
    uniforms: { paper: { value: atlas }, screen: { value: monitor.texture } },
  });
  const feet = new InstancedMesh(geo, labels, 4);
  feet.visible = false;
  const lamp = new DirectionalLight();
  const shade = (lamp.shadow.map = new WebGLRenderTarget(32, 32));
  stage.add(feet, new Mesh(geo, [labels, shader]), lamp);
  const releases = new Map();
  for (const resource of [geo, print, labels, monitor, monitor.texture, shader, feet, shade, atlas])
    resource.addEventListener("dispose", () => releases.set(resource, 1 + (releases.get(resource) || 0)));
  parkScene(stage, new Mesh(geo, labels));
  for (const resource of [geo, print, feet, shade, atlas]) assert.equal(releases.get(resource), 1);
  assert.equal(releases.size, 5);
  assert.equal(lamp.shadow.map, null);
  assert.equal(feet.geometry.attributes.position.count, 24);
  assert.equal(shader.uniforms.paper.value, atlas);
});

test("lost contexts drop shared shader and environment listeners as well as uploads", () => {
  const scene = new Scene();
  scene.background = scene.environment = new Texture();
  const paper = new Texture();
  const stock = new ShaderMaterial({ uniforms: { ink: { value: paper } } });
  const geometry = new BoxGeometry();
  scene.add(new Mesh(geometry, stock), new Mesh(geometry, stock));
  let drops = 0;
  for (const resource of [paper, stock, scene.environment, geometry])
    resource.addEventListener("dispose", () => drops++);
  releaseScene(undefined, scene, scene);
  assert.equal(drops, 4);
  assert.equal(scene.children.length, 2);
  assert.equal(stock.uniforms.ink.value, paper);
});

test("garage has a connected bench-to-window run and finite indexed surfaces", () => {
  const [bench, up, across, turn, down] = route;
  assert.deepEqual(
    route.map((p) => p[0]),
    [0, 0.15, 0.64, 0.84, 1],
  );
  assert.ok(bench[1] > 0 && down[1] < 0 && up[1] - across[1] > 4.1);
  assert.ok(bench[2] < up[2] && down[2] < turn[2]);
  assert.equal(up[2], across[2]);
  assert.equal(across[2], turn[2]);
  assert.equal(across[1], turn[1]);
  assert.ok(turn[3] > across[3]);
  for (const draft of [false, true]) {
    const model = buildWorkshop(draft);
    const { position, normal, paint: ink, uv } = model.attributes;
    for (const attribute of [position, normal, ink, uv]) {
      assert.equal(attribute.count, position.count);
      assert.ok(attribute.array.every(Number.isFinite));
    }
    assert.ok(model.index.array.every((i) => i < position.count));
    assert.equal(model.index.count % 3, 0);
    let contact = Infinity,
      shoulder = 0;
    for (let i = 0; i < position.count; i++) {
      if (ink.getW(i) === paint.tread) {
        contact = Math.min(contact, position.getY(i));
        shoulder = Math.max(shoulder, uv.getY(i));
      }
    }
    close(contact, 0, 0.002);
    close(shoulder, 1);
    model.dispose();
  }
});

test("the parked Ducati is pickable without blocking the open door or cabinet", () => {
  const eye = new Vector3(-0.05, 1.52, 1.78);
  const cast = new Raycaster();
  for (const draft of [false, true]) {
    const geometry = buildWorkshop(draft);
    const hit = hitsPart(geometry, "st4");
    function pick(x, y, z) {
      cast.set(eye, new Vector3(x, y, z).sub(eye).normalize());
      return hit(cast.ray);
    }
    assert.ok(pick(-0.28, 0.836, -1.012));
    assert.ok(pick(-0.34, 0.28, -0.96));
    assert.ok(!pick(0.15, 1.21, -7.96));
    assert.ok(!pick(1.015, 1.26, -2.43));
    geometry.dispose();
  }
});

test("the ST4 fairing leaves the full lamp open and the visor clear of the gauges", () => {
  for (const draft of [false, true]) {
    const parts = createModel(draft);
    sportTourer(parts);
    const geometry = parts.finish();
    const { paint: ink, uv } = geometry.attributes;
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
    const ray = new Raycaster();
    const center = new Vector3(0, 0, -1);
    for (const x of [-0.094, 0, 0.094])
      for (const y of [0.79, 0.827, 0.85]) {
        ray.set(new Vector3(x, y, 1.3), center);
        const [contact] = ray.intersectObject(mesh, false);
        assert.equal(ink.getW(contact.face.a), paint.projector);
        close(contact.uv.x, 0.5 + x / 0.26, 0.035);
      }
    const coatings = new Set();
    for (let i = 0; i < ink.count; i++) {
      const finish = ink.getW(i);
      if (finish !== paint.disc && finish !== paint.projector) continue;
      coatings.add(finish);
      assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1);
      assert.ok(uv.getY(i) >= 0 && uv.getY(i) <= 1);
    }
    assert.equal(coatings.size, 2);
    geometry.dispose();
    mesh.material.dispose();
  }
  const screen = windscreen();
  screen.geometry.computeBoundingBox();
  assert.ok(screen.geometry.boundingBox.max.y > 1.2);
  assert.equal(screen.material.transparent, true);
  assert.equal(screen.material.depthWrite, false);
  screen.geometry.dispose();
  screen.material.dispose();
});

test("the GS preview is removable and both parked models rest on the floor", () => {
  for (const draft of [true, false]) {
    const room = buildWorkshop(draft);
    const { start, end } = room.userData.parts.gs;
    assert.equal(end, room.index.count);
    assert.ok(end - start > 0 && end - start < 16000 * 3);
    room.dispose();
    const m = createModel();
    parkedFrame(m, 0, draft ? undefined : frame);
    const geometry = m.finish();
    const { position, paint: ink } = geometry.attributes;
    const floor = [Infinity, Infinity, Infinity];
    for (let i = 0; i < position.count; i++) {
      const k = ink.getW(i) === paint.tread ? (position.getZ(i) > 0.8 ? 1 : 0) : 2;
      floor[k] = Math.min(floor[k], position.getY(i));
    }
    for (const y of floor) close(y, 0, draft ? 0.005 : 0.001);
    geometry.dispose();
  }
});

test("the GS mudguard clears its front tire and the lens stays ahead of the cowl", () => {
  const m = createModel();
  for (const part of panels) part.build(m);
  const geometry = m.finish();
  for (const attr of Object.values(geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
  const object = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
  for (const x of [-0.046, 0, 0.046])
    for (const y of [0.878, 0.914, 0.954]) {
      const ray = new Raycaster(new Vector3(x, y, 1.65), new Vector3(0, 0, -1));
      const [first] = ray.intersectObject(object);
      assert.ok(first.point.z > 0.786);
      assert.ok([paint.lens, paint.glass].includes(geometry.attributes.paint.getW(first.face.a)));
    }
  for (const angle of [-1.18, -0.6, 0, 0.33, 0.49]) {
    const ray = new Raycaster(
      new Vector3(0, gsFront, gsReach),
      new Vector3(0, Math.cos(angle), Math.sin(angle)),
    );
    const [fender] = ray.intersectObject(object);
    assert.ok(fender.distance > gsFront + 0.008 && fender.distance < gsFront + 0.029);
  }
  const screen = gsScreen();
  assert.ok(screen.material.transparent && !screen.material.depthWrite);
  screen.geometry.dispose();
  screen.material.dispose();
  object.material.dispose();
  geometry.dispose();
});

test("the parked GS can reverse in motion and bakes shadows only after a real change", () => {
  let shadows = 0,
    latches = 0,
    parts,
    shield;
  const room = {
    mount(opaque, clear) {
      parts = opaque;
      shield = clear.children[0];
      for (const part of parts) part.material = { uniforms: { coverage: { value: 1 } } };
      return () => shadows++;
    },
  };
  const bike = bodywork(room, {
    mechanical() {},
    latch() {
      latches++;
    },
  });
  assert.equal(parts.length, 7);
  assert.ok(!shield.visible && parts.every((p) => !p.visible));
  assert.equal(bike.throughDoor(), null);
  bike.set(true);
  bike.draw(performance.now() + 551, false);
  assert.ok(parts.some((p) => p.visible) && parts.some((p) => !p.visible));
  bike.set(false);
  bike.draw(performance.now() + 1600, false);
  assert.ok(!shield.visible && parts.every((p) => !p.visible));
  assert.equal(shadows, 0);
  assert.equal(latches, 1);
  bike.set(true);
  bike.draw(performance.now(), true);
  assert.equal(shadows, 1);
  assert.equal(latches, 1);
  assert.ok(
    shield.visible &&
      parts.every((p) => p.visible && p.position.length() < 1e-7 && p.material.uniforms.coverage.value === 1),
  );
  const kit = bike.throughDoor();
  assert.equal(kit, bike.throughDoor());
  assert.ok(kit.geometry.index.count < 6000 * 3);
  assert.equal(bike.draw(performance.now() + 2345, false), false);
  bike.set(false);
  bike.draw(performance.now() + 788, true, true);
  assert.equal(shadows, 2);
  assert.equal(latches, 1);
  assert.equal(bike.throughDoor(), null);
});

test("each vehicle parked outside maps back through the same garage opening", () => {
  for (const key of ["rv", "volvo", "coupe"]) {
    const exterior = new Group();
    park(exterior, key);
    const [x, z, a] = lot[key];
    const indoor = createModel(true);
    threshold(indoor, () =>
      indoor.group([x, 0, z], [0, a, 0], () => indoor.box(0, 1, 1.37, 0.1, 0.1, 0.1, 0xffffff)),
    );
    const shape = indoor.finish();
    shape.computeBoundingBox();
    const point = shape.boundingBox.getCenter(new Vector3());
    point.multiply(new Vector3(...lot.scale)).add(new Vector3(...lot.garage));
    const outside = exterior.localToWorld(new Vector3(0, 1, 1.37));
    close(outside.distanceTo(point), 0);
    shape.dispose();
  }
});

test("the room visible from the driveway ends at the door and reuses both parked bikes", () => {
  const room = buildWorkshop(true, null, fitOut, false);
  room.computeBoundingBox();
  assert.ok(room.boundingBox.min.z > -3.5);
  const { position, paint: ink } = room.attributes;
  const tires = new Set();
  for (let i = 0; i < position.count; i++) {
    const id = ink.getW(i);
    assert.ok(![paint.road, paint.tree, paint.sky].includes(id));
    if (id === paint.tread && position.getY(i) < 0.01)
      tires.add(position.getZ(i) > -0.5 ? "stripped" : "tourer");
  }
  assert.equal(tires.size, 2);
  assert.ok(room.index.count < 3 * 80000);
  room.dispose();
});

test("the upright sits on the slab and its two lit panels are pickable from the aisle", () => {
  const frame = standingCabinet();
  const { position, normal, paint: ink, uv } = frame.attributes;
  frame.computeBoundingBox();
  close(frame.boundingBox.min.y, 0);
  assert.ok(frame.boundingBox.max.y > 1.83 && frame.boundingBox.max.y < 1.87);
  assert.ok(frame.index.count / 3 < 10000);
  let lit = 0,
    labels = 0;
  for (let i = 0; i < position.count; i++) {
    const id = ink.getW(i);
    assert.ok(Object.values(paint).includes(id));
    close(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)), 1);
    if (id === paint.lightbox || id === paint.decal) {
      if (id === paint.lightbox) lit++;
      else labels++;
      assert.ok(uv.getX(i) > 0 && uv.getX(i) < 1);
      assert.ok(uv.getY(i) > 0 && uv.getY(i) < 1);
    }
  }
  assert.equal(lit, 8);
  // Three rectangular front labels plus both 14-point die-cut sides.
  assert.equal(labels, 3 * 4 + 2 * 14);
  for (const s of [-1, 1]) {
    const count = [];
    const inward = new Vector3(-s, 0, 0).applyAxisAngle(new Vector3(0, 1, 0), placement.yaw);
    for (let i = 0; i < ink.count; i++) {
      if (ink.getW(i) !== paint.decal || inward.dot(new Vector3().fromBufferAttribute(normal, i)) > -0.999)
        continue;
      count.push(position.getY(i));
    }
    assert.equal(count.length, 14);
    close(Math.max(...count), 1.409 - 0.000806 * 11);
    close(Math.min(...count), 1.409 - 0.000806 * 625);
  }
  const mesh = new Mesh(frame, new MeshBasicMaterial({ side: DoubleSide }));
  const eye = new Vector3(-0.05, 1.52, 1.78);
  for (const [height, depth] of [
    [1.241, 0.13],
    [1.685, 0.34],
  ]) {
    const target = new Vector3(
      placement.x + depth * Math.sin(placement.yaw),
      height,
      placement.z + depth * Math.cos(placement.yaw),
    );
    const [hit] = new Raycaster(eye, target.sub(eye).normalize()).intersectObject(mesh);
    assert.equal(ink.getW(hit.face.a), paint.lightbox);
  }
});

test("both window openings give an unobstructed view through studs and sheathing", () => {
  for (const draft of [false, true]) {
    const room = buildWorkshop(draft, null, fitOut);
    const skin = new MeshBasicMaterial({ side: DoubleSide });
    const mesh = new Mesh(room, skin);
    for (const height of [1.143, 1.627])
      for (const z of [-2.068, -1.839, -1.587, 1.853, 2.119, 2.385]) {
        const ray = new Raycaster(new Vector3(2.003, height, z), new Vector3(1, 0, 0), 0, 22);
        const hit = ray.intersectObject(mesh)[0];
        assert.ok(hit && hit.point.x > 3, JSON.stringify([height, z, hit?.point]));
      }
    skin.dispose();
    room.dispose();
  }
});

test("heater stays level across its joist and both ladder feet sit on the slab", () => {
  const model = buildWorkshop();
  const { position, paint: ink } = model.attributes;
  const [cx, cy, cz] = heaterCenter;
  const ends = [[], []],
    shoes = [[], []],
    tray = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    if (ink.getW(i) === paint.heater) {
      assert.ok(y < cy && Math.abs(z - cz) < 0.08);
      ends[Number(x > cx)].push(y);
    }
    if (x < -1.5 && z > -2.45 && z < -1.91 && ink.getW(i) === paint.rubber) {
      if (y < 0.075) shoes[Number(z > -2.175)].push([x, y]);
      if (y > 1.75) tray.push(x);
    }
  }
  assert.ok(ends[0].length && ends[1].length && tray.length);
  close(Math.min(...ends[0]), Math.min(...ends[1]));
  close(Math.max(...ends[0]), Math.max(...ends[1]));
  for (const foot of shoes) {
    close(Math.min(...foot.map(([, y]) => y)), 0);
    assert.ok(Math.min(...foot.map(([x]) => x)) > Math.max(...tray) + 0.2);
  }
  model.dispose();
});

test("orbit limits clear nearby objects, including the coupe in the driveway", () => {
  const model = buildWorkshop(false, null, fitOut);
  const triangle = new Triangle();
  const {
    index,
    attributes: { position },
  } = model;
  const probes = [],
    nearest = new Vector3();
  for (const view of Object.values(views)) {
    for (const dx of [-view.arc, -view.arc / 2, 0, view.arc / 2, view.arc])
      for (const pitch of [view.low, (view.low + view.pitch) / 2, view.pitch, view.high]) {
        probes.push(setOrbit(new Vector3(), view, view.yaw + dx, pitch));
      }
  }
  for (let i = 0; i < index.count; i += 3) {
    triangle.setFromAttributeAndIndices(position, index.getX(i), index.getX(i + 1), index.getX(i + 2));
    assert.ok(
      !probes.some((eye) => triangle.closestPointToPoint(eye, nearest).distanceToSquared(eye) < 0.105 ** 2),
    );
  }
  model.dispose();
});

test("camera culling preserves the full workshop index and skips only triangles outside the lens", () => {
  const room = buildWorkshop(false, null, fitOut),
    frame = visibleRuns(room);
  const { position } = room.attributes,
    indices = room.index.array,
    original = indices.slice();
  const tri = new Triangle(),
    box = new Box3();
  for (const [yaw, pitch, aspect] of [
    [0.961, -0.122, 0.462],
    [0.735, -0.122, 1.6],
    [-2.71, -0.08, 1.6],
    [0, 0, 1.6],
    [-1.35, 0.15, 1],
  ]) {
    const camera = new PerspectiveCamera(aspect <= 1 ? 85 : 53, aspect, 0.08, 42);
    camera.position.set(-0.05, 1.52, 1.78);
    camera.lookAt(Math.sin(yaw) - 0.05, 1.52 + pitch, 1.78 - Math.cos(yaw));
    camera.updateMatrixWorld();
    const view = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    frame(camera);
    let offset = 0,
      count = 0;
    for (const run of [...room.groups, { start: indices.length, count: 0 }]) {
      assert.ok(run.start >= offset && run.count % 3 === 0);
      for (let j = offset; j < run.start; j += 3) {
        tri.setFromAttributeAndIndices(position, indices[j], indices[j + 1], indices[j + 2]);
        box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c);
        assert.equal(view.intersectsBox(box), false);
      }
      count += run.count;
      offset = run.start + run.count;
    }
    assert.ok(count > 0 && count < indices.length * 0.8, "skip off-camera parts of the workshop");
    assert.ok(room.groups.length < 38);
  }
  assert.deepEqual(indices, original, "keep full geometry for shadow maps and restoration");
  room.dispose();
});

test("reflection rows blend locally, while off groups and blackout stay black", () => {
  const colors = Array(100).fill("#000000");
  const data = new Uint8Array(colors.length * 12);
  colors[0] = "#ff0000";
  colors[99] = "#0000ff";
  fillStrip(data, colors);
  const group = (i, row = 0) => [...data.slice((row * 100 + i) * 4, (row * 100 + i) * 4 + 3)];
  assert.deepEqual(group(0), [255, 0, 0]);
  assert.deepEqual(group(1), [0, 0, 0]);
  assert.deepEqual(group(99), [0, 0, 255]);
  assert.ok(group(1, 1)[0] > 0 && group(1, 2)[0] > 0);
  assert.equal(group(0, 2)[2], 0);
  assert.equal(group(99, 2)[0], 0);
  const reversed = colors.toReversed();
  fillStrip(data, reversed);
  assert.deepEqual(group(0), [0, 0, 255]);
  assert.equal(group(1, 1)[0], 0);
  assert.ok(group(1, 1)[2] > 0);
  fillStrip(
    data,
    colors.map(() => "#000000"),
  );
  assert.ok(data.every((x, i) => i % 4 === 3 || x === 0));
  const empty = new Uint8Array(12);
  fillStrip(empty, []);
  assert.equal(empty[0], 0);
  fillStrip(empty, ["#ff0000"]);
  assert.equal(empty[8], 255);
});

test("Flow boosts a dim master once and preserves local light contrast", () => {
  const data = new Uint8Array(24);
  fillStrip(data, ["#804000", "#402000"], 128);
  assert.ok(data[0] > 128 && data[0] < 255);
  close(data[0], 2 * data[4], 1.1);
  assert.equal(data[1], data[4]);
  fillStrip(data, ["#000000", "#000000"], 128);
  assert.ok(data.every((x, i) => i % 4 === 3 || x === 0));
});
