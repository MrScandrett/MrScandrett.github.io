// Sample in object space so pores stay registered through remeshing.
export function claySurface(THREE, material) {
  const bytes = new Uint8Array(256 * 256 * 4);
  let seed = 7123;
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  const grain = new THREE.DataTexture(bytes, 256, 256);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.magFilter = THREE.LinearFilter;
  grain.needsUpdate = true;
  const relief = { value: 1 };
  material.onBeforeCompile = shader => {
    shader.uniforms.clayGrain = { value: grain };
    shader.uniforms.clayRelief = relief;
    shader.vertexShader = 'varying vec3 clayPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nclayPos = position;');
    shader.fragmentShader = `
      varying vec3 clayPos;
      uniform mat3 normalMatrix;
      uniform sampler2D clayGrain;
      uniform float clayRelief;
      vec4 clayNoise(vec3 p) {
        return (texture2D(clayGrain,p.xy) + texture2D(clayGrain,p.yz)
          + texture2D(clayGrain,p.zx)) / 3.0 - 0.5;
      }
    ` + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec4 clayFine = clayNoise(clayPos * 0.53);
      vec4 claySoft = clayNoise(clayPos * vec3(0.046,0.099,0.059));
      vec3 claySlope = normalMatrix * (0.27 * clayFine.xyz + 0.085 * claySoft.xyz);
      normal = normalize(normal + clayRelief * claySlope);
      diffuseColor.rgb *= 1.0 + clayRelief * (0.18 * clayFine.w + 0.12 * claySoft.w);
      roughnessFactor = clamp(roughnessFactor + clayRelief * 0.24 * claySoft.w, 0.08, 1.0);
    `);
  };
  return relief;
}
