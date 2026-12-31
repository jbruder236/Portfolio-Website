// Keep scene graphs, compiled materials, typed arrays and decoded images.
// Three uploads their buffers again on the next draw. In particular this
// also frees the other copy of the cabinet in the game's WebGL context.
// Call only when neither view that shares a mesh is drawing it.
export function parkScene(...roots) {
  const data = new Set();
  const materials = new Set();
  function image(value) {
    if (value?.isTexture && !value.isRenderTargetTexture && !value.isDepthTexture) data.add(value);
  }
  function collect(node) {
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
}
