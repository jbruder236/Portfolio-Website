import * as T from "../../web/vendor/three.module.min.js";

export function surfaces(root) {
  const result = [];
  root.traverse((o) => {
    if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent) result.push(o);
  });
  return result;
}

function contact(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <aomap_fragment>",
    `
   #include <aomap_fragment>
   #ifdef USE_AOMAP
     // Some of the area lights are represented by unshadowed fills. Use
     // the same local visibility for the light they deliver in recesses.
     reflectedLight.directDiffuse *= mix(.15,1.,ambientOcclusion);
     reflectedLight.directSpecular *= mix(.38,1.,ambientOcclusion);
   #endif
  `,
  );
}

// Only the close-up downloads the optional precomputed visibility. Preserve
// working controls, labels and unbaked materials on older browsers.
export async function applyOcclusion(root, refresh) {
  if (typeof DecompressionStream === "undefined") return;
  const [image, response] = await Promise.all([
    new T.TextureLoader().loadAsync(new URL("./visibility.webp", import.meta.url).href),
    fetch(new URL("./corners.bin", import.meta.url)),
  ]);
  if (!response.ok) throw new Error("Missing cabinet UV data");
  const data = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const records = surfaces(root);
  const counts = new Uint32Array(data, 0, records.length);
  if (records.some((mesh, i) => mesh.geometry.index.count !== counts[i]))
    throw new Error("Rebake cabinet after geometry changes");
  // Only the red component stores visibility. An R8 texture preserves
  // the full resolution and mip levels on both GL devices.
  image.format = T.RedFormat;
  image.channel = 1;
  image.flipY = false;
  image.anisotropy = 4;
  let offset = counts.byteLength;
  for (const o of records) {
    const original = o.geometry;
    const geom = original.toNonIndexed();
    const n = geom.attributes.position.count;
    geom.setAttribute("uv1", new T.BufferAttribute(new Uint16Array(data, offset, n * 2), 2, true));
    offset += n * 4;
    o.geometry = geom;
    original.dispose();
    o.material.aoMap = image;
    o.material.onBeforeCompile = contact;
    o.material.needsUpdate = true;
  }
  refresh();
}
