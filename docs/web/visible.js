import * as T from "./vendor/three.module.min.js";

// Test the actual silhouette within a merged mesh, including the gaps
// between the wheels. Reuse the index buffer and stop at the first hit.
export function hitsPart(geometry, name) {
  const { start, end } = geometry.userData.parts[name];
  const indices = geometry.index.array;
  const position = geometry.attributes.position;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    hit = new T.Vector3();
  const runs = [];
  const bounds = new T.Box3();
  for (let begin = start; begin < end; begin += 384) {
    const last = Math.min(begin + 384, end);
    const box = new T.Box3();
    for (let i = begin; i < last; i++) box.expandByPoint(a.fromBufferAttribute(position, indices[i]));
    bounds.union(box);
    runs.push({ begin, last, box });
  }
  return (ray) => {
    if (!ray.intersectsBox(bounds)) return false;
    for (const { begin, last, box } of runs) {
      if (!ray.intersectsBox(box)) continue;
      for (let i = begin; i < last; i += 3) {
        a.fromBufferAttribute(position, indices[i]);
        b.fromBufferAttribute(position, indices[i + 1]);
        c.fromBufferAttribute(position, indices[i + 2]);
        if (ray.intersectTriangle(a, b, c, false, hit)) return true;
      }
    }
    return false;
  };
}

// Cull contiguous runs of a static mesh in world coordinates without moving any vertices
// or reordering coplanar faces. Coalescing visible neighbours keeps the
// number of submissions small. Use the full index when baking static shadows.
export function visibleRuns(geometry, triangles = 640) {
  const { position } = geometry.attributes;
  const indices = geometry.index.array;
  const stride = 3 * triangles;
  const bounds = [],
    point = new T.Vector3(),
    frustum = new T.Frustum(),
    clip = new T.Matrix4();
  for (let begin = 0; begin < indices.length; begin += stride) {
    const end = Math.min(indices.length, begin + stride);
    const box = new T.Box3();
    for (let i = begin; i < end; i++) box.expandByPoint(point.fromBufferAttribute(position, indices[i]));
    bounds.push(box.expandByScalar(0.0001));
  }
  return (camera) => {
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    let start = -1,
      end = 0;
    geometry.clearGroups();
    for (let i = 0; i < bounds.length; i++) {
      if (!frustum.intersectsBox(bounds[i])) continue;
      const begin = i * stride;
      if (start < 0) start = begin;
      // It's cheaper to draw an occasional small gap than to send
      // another draw command just for its far boundary.
      if (begin - end > stride && start < end) {
        geometry.addGroup(start, end - start, 0);
        start = begin;
      }
      end = Math.min(indices.length, begin + stride);
    }
    if (start >= 0) geometry.addGroup(start, end - start, 0);
  };
}
