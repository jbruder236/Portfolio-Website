// Keep scene graphs, compiled materials, typed arrays and decoded images.
// Three uploads their buffers again on the next draw. In particular this
// also frees the other copy of the cabinet in the game's WebGL context.
// Call only when neither view that shares a mesh is drawing it.
export function parkScene(...roots) {
  drop(roots, false);
}

// A lost context also invalidates the material programs and environment
// maps. Detach their listeners while Three still owns the affected context.
// Keep the graph and CPU copies so the camera and inputs can stay put.
export function releaseScene(...roots) {
  drop(roots, true);
}

function drop(roots, lost) {
  const data = new Set();
  const materials = new Set();
  function image(value) {
    if (value?.isTexture && !value.isRenderTargetTexture && !value.isDepthTexture) data.add(value);
  }
  function collect(node) {
    if (lost && node.isScene) {
      image(node.environment);
      image(node.background);
    }
    if (node.geometry) data.add(node.geometry);
    if (node.isInstancedMesh) data.add(node);
    if (node.material) {
      if (Array.isArray(node.material)) node.material.forEach((m) => materials.add(m));
      else materials.add(node.material);
    }
    const shadow = node.shadow;
    if (shadow?.map) {
      shadow.dispose();
      shadow.map = shadow.mapPass = null;
    }
  }
  for (const root of roots) root?.traverse(collect);
  for (const material of materials) {
    for (const value of Object.values(material)) image(value);
    if (material.uniforms) for (const uniform of Object.values(material.uniforms)) image(uniform.value);
  }
  for (const resource of data) resource.dispose();
  if (lost) for (const material of materials) material.dispose();
}
