// Preview materials are cached per source material and released with the source mesh.
const eras = [
  ['studio', 'Modeling studio', 'Compare the original studio lighting with an era preview.'],
  ['layers', 'Layered 2D sprites', 'Orbit toward the side to see the flat cutouts. Their spacing creates parallax.'],
  ['polygon', 'Early polygon arcade', 'Look for hard facets, stepped colors and corners that snap to a coarse screen grid.'],
  ['console', 'Early 3D console', 'Orbit slowly. Projected vertices step across a finer pixel grid as highlights move.'],
  ['gloss', '2000s gloss shading', 'Orbit the character and track the tight highlights sliding across curved surfaces.'],
  ['cel', 'Cel-shaded animation', 'Watch the shadow boundary cross the face in distinct bands.'],
  ['fps', 'Modern FPS', 'A cool, high-contrast grade emphasizes material highlights on the shaded model.'],
  ['rpg', 'Modern fantasy RPG', 'Warm highlights and violet shadows give the same materials a fantasy portrait look.']
];

export const eraControl = '<label>Era preview <select data-character-era>' +
  eras.map(([key, label]) => `<option value="${key}">${label}</option>`).join('') + '</select></label>';

export function eraHint(key) {
  return eras.find(([id]) => id === key)[2];
}

const cache = new WeakMap();
function previewMaterial(source, era) {
  let variants = cache.get(source);
  if (!variants) {
    variants = new Map();
    cache.set(source, variants);
    source.addEventListener('dispose', () => variants.forEach(material => material.dispose()));
  }
  if (variants.has(era)) return variants.get(era);
  const material = source.clone();
  if (era === 'gloss') {
    material.roughness = 0.22;
    material.metalness = 0.22;
  }
  material.flatShading = era === 'polygon';
  material.customProgramCacheKey = () => 'character-era-' + era;
  material.onBeforeCompile = shader => {
    let projection = '';
    if (era === 'layers') {
      projection = `vec4 part = modelMatrix * vec4(transformed, 1.0);
        part.z = modelMatrix[3].z * 0.45 + (part.z - modelMatrix[3].z) * 0.025;
        gl_Position = projectionMatrix * viewMatrix * part;`;
    } else if (era === 'polygon' || era === 'console') {
      const grid = era === 'polygon' ? '80.0' : '160.0';
      // NDC spans the same range on both axes, even in a wide viewport.
      projection = `vec2 snapGrid = ${grid} * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0);
        gl_Position.xy = floor(gl_Position.xy / gl_Position.w * snapGrid + 0.5) / snapGrid * gl_Position.w;`;
    }
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + projection);
    const grade = {
      layers: 'gl_FragColor.rgb = floor(gl_FragColor.rgb * 6.0 + 0.5) / 6.0;',
      polygon: 'gl_FragColor.rgb = floor(gl_FragColor.rgb * 10.0 + 0.5) / 10.0;',
      console: 'gl_FragColor.rgb = floor(gl_FragColor.rgb * 31.0 + 0.5) / 31.0;',
      gloss: '',
      cel: `float lightBand = dot(normalize(normal), normalize(vec3(-0.5, 0.7, 0.6)));
        gl_FragColor.rgb = sqrt(diffuseColor.rgb) * (0.56 + 0.23 * step(0.0, lightBand) + 0.21 * step(0.62, lightBand));`,
      fps: 'gl_FragColor.rgb = (gl_FragColor.rgb - 0.4) * vec3(1.12,1.2,1.28) + vec3(0.36,0.40,0.45);',
      rpg: 'gl_FragColor.rgb = gl_FragColor.rgb * vec3(1.12,0.96,0.83) + vec3(0.075,0.014,0.10) * (1.0 - gl_FragColor.rgb);'
    };
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n' + grade[era]);
  };
  variants.set(era, material);
  return material;
}

export function renderCharacterEra(kit, group, era) {
  const originals = [];
  try {
    group.traverse(mesh => {
      if (!mesh.isMesh) return;
      originals.push([mesh, mesh.material]);
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(material => previewMaterial(material, era))
        : previewMaterial(mesh.material, era);
    });
    kit.renderer.render(kit.scene, kit.camera);
  } finally {
    for (const [mesh, material] of originals) mesh.material = material;
  }
}
