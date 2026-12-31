// Animate a short, occluded highlight in the lengthwise UV of a tube.
// The wire stays in the same static batch as its connections.
export function traceLight(base) {
  const material = base.clone();
  const location = { value: -2 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.run = location;
    shader.vertexShader =
      "varying float lengthwise;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nlengthwise=uv.x;");
    shader.fragmentShader =
      "varying float lengthwise; uniform float run;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
      #include <emissivemap_fragment>
      float lightBand=1.-smoothstep(.018,.14,abs(lengthwise-run));
      totalEmissiveRadiance+=vec3(2.2,1.14,.28)*lightBand;
    `,
      );
  };
  return { material, location };
}
