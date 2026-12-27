/* The Model Studio hub: 29 tools, each with a picture from scripts/build/build-model-studio-art.mjs that turns to follow the pointer. */
(() => {
  // [name, page, what it does, picture, 'big' or 'wide']
  const groups = {
    'Build & print': [
      ['Workbench', '/workbench', 'Combine shapes and cut holes', 'workbench', 'big'],
      ['Forge', '/forge', 'Set exact sizes for working parts', 'forge'],
      ['Blueprint', 'cad-and-printing/blueprint-drafting', 'Draw measured views', 'blueprint'],
      ['Brick designer', 'cad-and-printing/brick-system-designer', 'Snap pieces together', 'brick'],
      ['Print Prep', '/print-prep', 'Get a model ready to print', 'prep']
    ],
    'Sculpt by hand': [
      ['Marble Studio', 'sculpture/marble-sculpture', 'Chisel and polish stone', 'marble'],
      ['Clay Studio', 'sculpture/clay-sculpture', 'Shape a clay figure', 'clay'],
      ['Pottery', 'sculpture/pottery', 'Throw or coil a vessel', 'pottery'],
      ['Surface sculpting', 'blender/blender-sculpting', 'Push and pull with a brush', 'sculpt']
    ],
    'Objects & spaces': [
      ['Cityscape', '/lessons/2d-design/perspective-city', 'Draw a plan and watch a skyline rise', 'city', 'wide'],
      ['Shape basics', 'blender/blender-interface-basics', 'Move, turn and scale', 'basics'],
      ['Windows & doors', 'blender/blender-windows-doors', 'Cut openings in walls', 'doors'],
      ['Furniture', 'blender/blender-furniture-design', 'Design a chair that fits', 'furniture'],
      ['Props', 'blender/blender-props-tools', 'Fill a scene with treasure', 'props'],
      ['Environments', 'blender/blender-environments', 'Build a small world', 'environments'],
      ['Geometry nodes', 'blender/blender-geometry-nodes', 'Wire up shapes', 'nodes'],
      ['Code blocks', 'cad-and-printing/tinkercad-codeblocks', 'Model with code', 'codeblocks'],
      ['Moving prints', 'cad-and-printing/print-fidgets', 'Print things that spin', 'fidget'],
      ['Scale models', 'architecture/scale-models', 'Shrink a real building', 'scale'],
      ['Revolve, loft & sweep', 'modeling/profiles-revolve-loft-sweep', 'Turn outlines into forms', 'loft']
    ],
    'Characters & game assets': [
      ['Character designer', 'blender/blender-character-modeling', 'Make a hero from head to toe', 'character', 'big'],
      ['Rigging', 'game-asset-studio/game-asset-character-rigging', 'Give it bones', 'rigging'],
      ['Animation', 'game-asset-studio/game-asset-character-animation', 'Bring it to life', 'animation'],
      ['Game furniture', 'game-asset-studio/game-asset-furniture', 'Props for a game room', 'arcade'],
      ['Modular rooms', 'game-asset-studio/game-asset-modular-rooms', 'Snap a level together', 'rooms'],
      ['Textures', 'game-asset-studio/game-asset-textures', 'Paint every surface', 'textures'],
      ['UV & export', 'game-asset-studio/game-asset-uv-export', 'Unfold a model flat', 'uv'],
      ['Materials & render', 'blender/blender-materials-render', 'Chrome, gold or gloss', 'materials'],
      ['Compositing', 'blender/blender-compositing', 'Stack layers into a picture', 'compositing']
    ]
  };
  const pictures = 'assets/images/model-studio/', FRAMES = 9;
  const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });

  /** Turns the picture with the mouse. The frames load the first time a tile is pointed at. */
  function follow(link, art, name) {
    let frames;
    link.addEventListener('pointerenter', (e) => {
      if (frames || e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      frames = el('span', 'ms-turn');
      const sheet = new Image();
      sheet.onload = () => { frames.style.backgroundImage = `url("${sheet.src}")`; art.append(frames); art.classList.add('ms-turns'); };
      sheet.src = `${pictures}${name}-turn.webp`;
    });
    const face = (i) => { if (frames) frames.style.backgroundPositionX = `${i / (FRAMES - 1) * 100}%`; };
    link.addEventListener('pointermove', (e) => {
      const box = link.getBoundingClientRect();
      face(Math.max(0, Math.min(FRAMES - 1, Math.round((e.clientX - box.left) / box.width * (FRAMES - 1)))));
    });
    link.addEventListener('pointerleave', () => face((FRAMES - 1) / 2));
    face((FRAMES - 1) / 2);
  }

  const studios = document.getElementById('studios');
  Object.entries(groups).forEach(([title, tools], row) => {
    const section = el('section', ''), grid = el('div', 'ms-grid');
    section.append(el('h2', '', title), grid);
    for (const [name, path, hint, picture, size = ''] of tools) {
      const link = el('a', size && `ms-${size}`), words = el('span', 'ms-words'), art = el('span', 'ms-art'), image = new Image();
      link.href = (path.startsWith('/') ? path.slice(1) : 'lessons/3d-design/' + path) + '.html';
      words.append(el('strong', '', name), el('small', '', hint));
      image.alt = '';
      image.width = image.height = 440;
      if (row) image.loading = 'lazy';
      image.src = `${pictures}${picture}.webp`;
      art.append(image);
      link.append(words, art);
      follow(link, art, picture);
      grid.append(link);
    }
    studios.append(section);
  });
})();
