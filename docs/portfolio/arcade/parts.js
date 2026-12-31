// Shared mesh tools for the cabinet, vehicle showcase and race. Local axes
// are +Z forward, +X right on the cabinet, and +Y up. Objects use their own
// fabrication units until they are attached to a world measured in metres.
import * as T from "../../web/vendor/three.module.min.js";

export const half = Math.PI / 2,
  turn = 2 * Math.PI;
export const vec = (x, y, z) => new T.Vector3(x, y, z);
export const finish = (color, roughness = 0.58, metalness = 0.06, options = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...options });
export const luminous = (color, options = {}) => new T.MeshBasicMaterial({ color, ...options });

export function group(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group();
  obj.position.set(x, y, z);
  parent?.add(obj);
  return obj;
}

export function mesh(parent, material, geometry, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  obj.castShadow = obj.receiveShadow = material.isMeshStandardMaterial && !material.transparent;
  parent.add(obj);
  return obj;
}

// Project vertices on the edges of a subdivided cuboid onto a rolling
// sphere. Flat faces keep their own UVs and blend smoothly into the fillet.
function rounded(w, h, d, r, steps, across, along) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const n = new T.Vector3(across, 1, along);
  const scale = n.clone().addScalar(steps * 2);
  const g = new T.BoxGeometry(2, 2, 2, scale.x, scale.y, scale.z);
  const { position, normal } = g.attributes;
  const center = vec(),
    v = vec();
  const extents = vec(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < position.count; ++i) {
    v.fromBufferAttribute(position, i).multiply(scale);
    center.copy(v).divide(n).clampScalar(-1, 1);
    // Each fillet step is one interval regardless of the subdivision
    // count on the flat portion of that axis.
    v.x -= center.x * n.x;
    v.y -= center.y * n.y;
    v.z -= center.z * n.z;
    v.normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(r).add(center.multiply(extents));
    position.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

export function box(parent, m, x, y, z, w, h, d, r = 0, steps = 2, spacing = 0) {
  const across = spacing ? Math.max(1, Math.ceil((w - 2 * r) / spacing)) : 1;
  const along = spacing ? Math.max(1, Math.ceil((d - 2 * r) / spacing)) : 1;
  const shape = r ? rounded(w, h, d, r, steps, across, along) : new T.BoxGeometry(w, h, d, across, 1, along);
  return mesh(parent, m, shape, x, y, z);
}
export function cylinder(parent, m, x, y, z, r, length, sides = 32, top = r) {
  return mesh(parent, m, new T.CylinderGeometry(top, r, length, sides), x, y, z);
}
export function disc(parent, m, x, y, z, r, depth, sides, top) {
  const obj = cylinder(parent, m, x, y, z, r, depth, sides, top);
  obj.rotation.x = half;
  return obj;
}
export function ring(parent, m, x, y, z, r, t, steps = 56, radialSteps = 10) {
  return mesh(parent, m, new T.TorusGeometry(r, t, radialSteps, steps), x, y, z);
}
export function oval(parent, m, x, y, z, w, h, d, sides = 24) {
  const obj = mesh(parent, m, new T.SphereGeometry(1, sides, Math.max(5, sides / 2)), x, y, z);
  obj.scale.set(w / 2, h / 2, d / 2);
  return obj;
}
const up = vec(0, 1, 0);
export function rod(parent, m, a, b, r, sides = 12, top = r) {
  const start = vec(...a),
    end = vec(...b);
  const obj = cylinder(parent, m, 0, 0, 0, r, start.distanceTo(end), sides, top);
  obj.position.lerpVectors(start, end, 0.5);
  obj.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
  return obj;
}
export function hose(parent, m, points, r, closed = false, resolution = points.length * 4, sides = 8) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => vec(...p)),
    closed,
  );
  return mesh(parent, m, new T.TubeGeometry(curve, resolution, r, sides, closed));
}
export function lathe(parent, m, x, y, z, profile, sides = 48) {
  return mesh(
    parent,
    m,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      sides,
    ),
    x,
    y,
    z,
  );
}
export function extrude(parent, m, outline, depth, bevel = 0) {
  const shape = outline instanceof T.Shape ? outline : new T.Shape(outline.map((p) => new T.Vector2(...p)));
  const geometry = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: !!bevel,
    bevelSegments: 3,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 24,
  });
  geometry.translate(0, 0, -depth / 2);
  return mesh(parent, m, geometry);
}
export function plane(parent, m, x, y, z, w, h, columns = 1) {
  return mesh(parent, m, new T.PlaneGeometry(w, h, columns), x, y, z);
}

// Combine static parts that share a finish. This leaves moving controls,
// wheels, lamps and selectable subassemblies independently addressable.
export function batch(root, id) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const groups = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    const entry = groups.get(o.material) || { items: [], vertices: 0, indices: 0 };
    entry.items.push([g, new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld)]);
    entry.vertices += g.attributes.position.count;
    entry.indices += g.index?.count ?? g.attributes.position.count;
    groups.set(o.material, entry);
  });
  root.clear();
  const v = vec();
  for (const [material, { items, vertices, indices }] of groups) {
    const result = new T.BufferGeometry();
    const pos = new T.BufferAttribute(new Float32Array(vertices * 3), 3);
    const nor = new T.BufferAttribute(new Float32Array(vertices * 3), 3);
    const uv = new T.BufferAttribute(new Float32Array(vertices * 2), 2);
    const colors = material.vertexColors ? new T.BufferAttribute(new Float32Array(vertices * 3), 3) : null;
    const index = vertices < 65536 ? new Uint16Array(indices) : new Uint32Array(indices);
    let base = 0,
      offset = 0;
    for (const [geometry, matrix] of items) {
      const { position, normal, uv: st, color } = geometry.attributes;
      const normalMatrix = new T.Matrix3().getNormalMatrix(matrix);
      for (let i = 0; i < position.count; ++i) {
        v.fromBufferAttribute(position, i).applyMatrix4(matrix);
        pos.setXYZ(base + i, v.x, v.y, v.z);
        v.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
        nor.setXYZ(base + i, v.x, v.y, v.z);
        if (st) uv.setXY(base + i, st.getX(i), st.getY(i));
        if (colors) {
          if (color) colors.setXYZ(base + i, color.getX(i), color.getY(i), color.getZ(i));
          else colors.setXYZ(base + i, 1, 1, 1);
        }
      }
      const n = geometry.index?.count ?? position.count;
      for (let i = 0; i < n; ++i) index[offset++] = base + (geometry.index?.getX(i) ?? i);
      base += position.count;
      geometry.dispose();
    }
    result.setAttribute("position", pos);
    result.setAttribute("normal", nor);
    result.setAttribute("uv", uv);
    if (colors) result.setAttribute("color", colors);
    result.setIndex(new T.BufferAttribute(index, 1));
    mesh(root, material, result).userData.part = id;
  }
  return root;
}

export function drawing(w, h, paint, repeat = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  if (repeat !== 1) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(repeat, repeat);
  }
  return map;
}
export function seed(value) {
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
export function shadow(parent, x, y, z, w, d, opacity = 0.82, sharpness = 0.45, color = 0x000000) {
  const map = drawing(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "white");
    grad.addColorStop(sharpness, "#fffd");
    grad.addColorStop(1, "#fff0");
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
  });
  const obj = plane(
    parent,
    luminous(color, { map, opacity, transparent: true, depthWrite: false }),
    x,
    y,
    z,
    w,
    d,
  );
  obj.rotation.x = -half;
  return obj;
}

// HDR softboxes and wall reflections. The renderer prefilters this once for
// all roughness levels. No network request for an environment or studio HDRI.
export function lightRig(sky = [0.41, 0.46, 0.57], floor = [0.095, 0.075, 0.068]) {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const el = (j / h - 0.5) * Math.PI;
    for (let i = 0; i < w; i++) {
      const az = (i / w - 0.5) * turn;
      const base = el < 0 ? floor : sky;
      const stripe = Math.abs(el - 0.93) < 0.045 && Math.abs(az) < 2.3;
      const window = el > 0.025 && el < 0.6 && Math.abs(az + 1.16) < 0.55 && i % 20 > 1 && j % 24 > 1;
      const warm = el > 0.025 && el < 0.8 && Math.abs(az - 1.2) < 0.14;
      for (let k = 0; k < 3; k++) {
        data[(j * w + i) * 4 + k] =
          base[k] * (0.4 + 0.6 * Math.abs(Math.sin(el))) +
          (stripe ? 4 : 0) +
          (window ? [2.6, 3.4, 4.3][k] : 0) +
          (warm ? [4, 2.1, 0.86][k] : 0);
      }
      data[(j * w + i) * 4 + 3] = 1;
    }
  }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
