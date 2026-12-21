/* 2d-game-engines-bridge.mjs — ES module connecting the First 2D Game Lab
 * to the site's hosted Rosetta 2D engine and its Godot 4, Phaser 3, Tiled JSON,
 * and PNG/Zip exporters.
 */
import {
  Game, Scene, Body, Area, TileMap, Shape, Sprite, Text, register, approach
} from '../rosetta2d/rosetta2d.mjs';
import { exportProject, makeZip } from '../rosetta2d/export/index.mjs';

class StudioPlayer extends Body {
  static type = 'StudioPlayer';
  setup() {
    super.setup();
    this.w = 24;
    this.h = 26;
    this.moveSpeed = 215;
    this.jumpForce = 430;
    this.tags = ['player'];
  }
  ready() {
    const key = this.textureKey || StudioPlayer.defaultTexture;
    if (key && this.game?.assets?.items?.[key]) {
      this.add(new Sprite({ texture: key, w: this.w, h: this.h, serializable: false }));
    } else if (key) {
      this.add(new Sprite({ texture: key, w: this.w, h: this.h, serializable: false }));
    } else {
      this.add(new Shape({ w: this.w, h: this.h, color: this.fill || '#10b981', serializable: false }));
    }
  }
  fixedUpdate(dt) {
    const input = this.game.input;
    const dir = input.axis('left', 'right');
    this.vx = approach(this.vx, dir * this.moveSpeed, 1400 * dt);
    if (this.isTopDown) {
      const dirY = input.axis('up', 'down');
      this.vy = approach(this.vy, dirY * this.moveSpeed, 1400 * dt);
    } else if (input.pressed('jump') && this.onFloor) {
      this.vy = -this.jumpForce;
    }
  }
}

class StudioCoin extends Area {
  static type = 'StudioCoin';
  setup() {
    super.setup();
    this.w = 18;
    this.h = 18;
    this.tags = ['coin'];
  }
  ready() {
    const key = this.textureKey || StudioCoin.defaultTexture;
    if (key) {
      this.add(new Sprite({ texture: key, w: this.w, h: this.h, serializable: false }));
    } else {
      this.add(new Shape({ kind: 'circle', w: this.w, h: this.h, color: this.fill || '#fbbf24', serializable: false }));
    }
    this.on('enter', (other) => {
      if (!other.is('player')) return;
      this.destroy();
      this.parent.emit('coin');
    });
  }
}

class StudioHazard extends Area {
  static type = 'StudioHazard';
  setup() {
    super.setup();
    this.w = 24;
    this.h = 20;
    this.tags = ['hazard'];
  }
  ready() {
    const key = this.textureKey || StudioHazard.defaultTexture;
    if (key) {
      this.add(new Sprite({ texture: key, w: this.w, h: this.h, serializable: false }));
    } else {
      this.add(new Shape({ w: this.w, h: this.h, color: this.fill || '#f43f5e', serializable: false }));
    }
  }
}

class StudioGoal extends Area {
  static type = 'StudioGoal';
  setup() {
    super.setup();
    this.w = 26;
    this.h = 32;
    this.tags = ['goal'];
  }
  ready() {
    const key = this.textureKey || StudioGoal.defaultTexture;
    if (key) {
      this.add(new Sprite({ texture: key, w: this.w, h: this.h, serializable: false }));
    } else {
      this.add(new Shape({ w: this.w, h: this.h, color: this.fill || '#22c55e', serializable: false }));
    }
    this.on('enter', (other) => {
      if (other.is('player')) this.parent.emit('win');
    });
  }
}

register(StudioPlayer, StudioCoin, StudioHazard, StudioGoal);

const EXPORT_SOURCE_NOTE = `// Exported from Mr. Scandrett's ClassroomOS First 2D Game Lab (Rosetta 2D)
class StudioPlayer extends Body {}
class StudioCoin extends Area {}
class StudioHazard extends Area {}
class StudioGoal extends Area {}
`;

function dataUrlToBytes(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  if (parts.length < 2) return null;
  const bin = atob(parts[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function loadImageMap(dataUrls = {}) {
  const out = {};
  const entries = Object.entries(dataUrls).filter(([, url]) => typeof url === 'string' && url.startsWith('data:image/'));
  return Promise.all(entries.map(([key, url]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      out[key] = { img, bytes: dataUrlToBytes(url), ext: 'png', width: img.width || 32, height: img.height || 32 };
      resolve();
    };
    img.onerror = () => resolve();
    img.src = url;
  }))).then(() => out);
}

function buildLegend(theme, solidWorld) {
  return {
    '#': { solid: !!solidWorld, color: theme.tile || '#3b82f6' }
  };
}

function normalizeRows(rows) {
  return (rows || []).map((r) => (Array.isArray(r) ? r.join('') : String(r)));
}

function buildRosettaGame(cfg, loadedImages = {}) {
  const prev = Game.active;
  const isTopDown = cfg.genre === 'maze';
  const gravityY = cfg.genre === 'platformer' && cfg.useGravity ? Number(cfg.gravity || 780) : 0;
  const theme = cfg.theme || {};
  const rows = normalizeRows(cfg.mapRows);
  const T = 32;

  const game = new Game({
    width: 640,
    height: 380,
    pixelArt: true,
    background: theme.skyTop || '#0f172a',
    gravity: gravityY
  });

  // Register any imported sprites on the headless game's asset dictionary
  Object.entries(loadedImages).forEach(([key, item]) => {
    if (item && item.img) game.assets.items[key] = item.img;
  });

  game.input
    .bind('left', ['ArrowLeft', 'KeyA', 'PadLeft'])
    .bind('right', ['ArrowRight', 'KeyD', 'PadRight'])
    .bind('up', ['ArrowUp', 'KeyW', 'PadUp'])
    .bind('down', ['ArrowDown', 'KeyS', 'PadDown'])
    .bind('jump', ['Space', 'ArrowUp', 'KeyW', 'PadA'])
    .bind('fire', ['Space', 'PadA']);

  const scene = new Scene({ name: `ClassroomOS ${cfg.genre}` });

  if ((cfg.genre === 'platformer' || cfg.genre === 'maze') && rows.length) {
    const mapRows = rows.map((r) => r.replace(/[^#]/g, '.'));
    const tileMap = TileMap.fromRows(mapRows, buildLegend(theme, cfg.solidWorld), {
      name: 'Ground',
      tileWidth: T,
      tileHeight: T,
      tileset: loadedImages.tile ? { texture: 'tile', columns: 1, firstId: 1, margin: 0, spacing: 0 } : null
    });
    scene.add(tileMap);

    let hasPlayer = false;
    rows.forEach((row, r) => {
      [...row].forEach((ch, c) => {
        const cx = c * T + T / 2;
        const cy = r * T + T / 2;
        if (ch === 'P') {
          hasPlayer = true;
          scene.add(new StudioPlayer({
            name: 'Player',
            x: cx,
            y: cy,
            moveSpeed: Number(cfg.moveSpeed || 215),
            jumpForce: Number(cfg.jumpForce || 430),
            isTopDown,
            fill: theme.player || '#10b981',
            textureKey: loadedImages.player ? 'player' : ''
          }));
        } else if (ch === 'C') {
          scene.add(new StudioCoin({
            name: `Coin_${c}_${r}`,
            x: cx,
            y: cy,
            fill: theme.coin || '#fbbf24',
            textureKey: loadedImages.coin ? 'coin' : ''
          }));
        } else if (ch === 'X') {
          scene.add(new StudioHazard({
            name: `Hazard_${c}_${r}`,
            x: cx,
            y: cy + 4,
            fill: theme.hazard || '#f43f5e',
            textureKey: loadedImages.hazard ? 'hazard' : ''
          }));
        } else if (ch === 'G') {
          scene.add(new StudioGoal({
            name: 'Goal',
            x: cx,
            y: cy,
            fill: theme.goal || '#22c55e',
            textureKey: loadedImages.goal ? 'goal' : ''
          }));
        }
      });
    });

    if (!hasPlayer) {
      scene.add(new StudioPlayer({
        name: 'Player',
        x: 96,
        y: 160,
        moveSpeed: Number(cfg.moveSpeed || 215),
        jumpForce: Number(cfg.jumpForce || 430),
        isTopDown,
        fill: theme.player || '#10b981',
        textureKey: loadedImages.player ? 'player' : ''
      }));
    }
  } else {
    // Catch or Shooter starter scene
    scene.add(new StudioPlayer({
      name: 'Player',
      x: 320,
      y: 332,
      w: cfg.genre === 'catch' ? 56 : 32,
      h: 24,
      moveSpeed: Number(cfg.moveSpeed || 215),
      isTopDown: false,
      fill: theme.player || '#10b981',
      textureKey: loadedImages.player ? 'player' : ''
    }));
    scene.add(new StudioCoin({
      name: 'SampleCollectible',
      x: 200,
      y: 90,
      fill: theme.coin || '#fbbf24',
      textureKey: loadedImages.coin ? 'coin' : ''
    }));
    scene.add(new StudioHazard({
      name: 'SampleHazard',
      x: 440,
      y: 90,
      fill: cfg.genre === 'shooter' ? (theme.enemy || '#c084fc') : (theme.hazard || '#f43f5e'),
      textureKey: (cfg.genre === 'shooter' && loadedImages.enemy) ? 'enemy' : (loadedImages.hazard ? 'hazard' : '')
    }));
  }

  scene.add(new Text({
    name: 'HUD',
    x: 10,
    y: 10,
    parallax: 0,
    z: 10,
    color: '#ffffff',
    text: `Score: 0  (${cfg.genre})`
  }));

  game.start(scene);
  Game.active = prev;
  return game;
}

function toExporterImages(loadedImages) {
  const out = {};
  Object.entries(loadedImages).forEach(([key, item]) => {
    if (item && item.bytes) {
      out[key] = { bytes: item.bytes, ext: 'png', width: item.width, height: item.height };
    }
  });
  return out;
}

async function exportEngineZip(cfg, spriteDataUrls, target) {
  const loadedImages = await loadImageMap(spriteDataUrls);
  const game = buildRosettaGame(cfg, loadedImages);
  StudioPlayer.defaultTexture = loadedImages.player ? 'player' : '';
  StudioCoin.defaultTexture = loadedImages.coin ? 'coin' : '';
  StudioHazard.defaultTexture = loadedImages.hazard ? 'hazard' : '';
  StudioGoal.defaultTexture = loadedImages.goal ? 'goal' : '';
  try {
    const { files, report } = exportProject(game, target, {
      sources: { 'studio-game.mjs': EXPORT_SOURCE_NOTE },
      images: toExporterImages(loadedImages)
    });
    const bytes = makeZip(files);
    return {
      bytes,
      fileCount: Object.keys(files).length,
      fileNames: Object.keys(files).sort(),
      report
    };
  } finally {
    StudioPlayer.defaultTexture = '';
    StudioCoin.defaultTexture = '';
    StudioHazard.defaultTexture = '';
    StudioGoal.defaultTexture = '';
  }
}

function exportTiledJson(cfg) {
  const theme = cfg.theme || {};
  const rows = normalizeRows(cfg.mapRows);
  const legend = {
    '#': { solid: !!cfg.solidWorld, kind: 'solid', color: theme.tile || '#3b82f6' },
    'C': { solid: false, kind: 'coin', color: theme.coin || '#fbbf24' },
    'X': { solid: false, kind: 'hazard', color: theme.hazard || '#f43f5e' },
    'G': { solid: false, kind: 'goal', color: theme.goal || '#22c55e' },
    'P': { solid: false, kind: 'spawn', color: theme.player || '#10b981' }
  };
  const map = TileMap.fromRows(rows, legend, {
    name: cfg.genre === 'maze' ? 'MazeLevel' : 'PlatformerLevel',
    tileWidth: 32,
    tileHeight: 32
  });
  const tiled = TileMap.toTiled(map);
  tiled.properties = [
    { name: 'source', type: 'string', value: 'ClassroomOS First 2D Game Lab (Rosetta 2D)' },
    { name: 'genre', type: 'string', value: String(cfg.genre || 'platformer') },
    { name: 'legend', type: 'string', value: '1=# solid, 2=C coin, 3=X hazard, 4=G goal, 5=P spawn' }
  ];
  return JSON.stringify(tiled, null, 2);
}

function importTiledJson(jsonText, cols = 20, rows = 12) {
  const raw = JSON.parse(jsonText);
  const root = TileMap.fromTiled(raw);
  const map = root.children.find((c) => c instanceof TileMap);
  if (!map) throw new Error('No tile layer found in this Tiled JSON file.');

  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'));
  const legendMap = {
    solid: '#',
    coin: 'C',
    gem: 'C',
    pickup: 'C',
    hazard: 'X',
    spike: 'X',
    enemy: 'X',
    goal: 'G',
    exit: 'G',
    flag: 'G',
    spawn: 'P',
    player: 'P'
  };

  let count = 0;
  for (let r = 0; r < Math.min(rows, map.rows); r++) {
    for (let c = 0; c < Math.min(cols, map.columns); c++) {
      const id = map.tileAt(c, r);
      if (!id) continue;
      count++;
      const props = map.tiles[id] || {};
      const kind = String(props.kind || props.type || '').toLowerCase();
      if (legendMap[kind]) grid[r][c] = legendMap[kind];
      else if (props.hazard) grid[r][c] = 'X';
      else if (props.solid !== false) grid[r][c] = '#';
      else grid[r][c] = '.';
    }
  }

  // Also read Tiled object layers for spawns/coins/hazards/goals
  for (const obj of root.objects || []) {
    const c = Math.max(0, Math.min(cols - 1, Math.floor(obj.x / (map.tileWidth || 32))));
    const r = Math.max(0, Math.min(rows - 1, Math.floor(obj.y / (map.tileHeight || 32))));
    const key = String(obj.type || obj.name || '').toLowerCase();
    for (const [k, sym] of Object.entries(legendMap)) {
      if (key.includes(k)) { grid[r][c] = sym; count++; break; }
    }
  }

  return {
    rows: grid.map((row) => row.join('')),
    width: map.columns,
    height: map.rows,
    importedCount: count
  };
}

function exportSpritesZip(spriteDataUrls, theme = {}) {
  const files = {};
  const manifest = {
    source: 'ClassroomOS First 2D Game Lab (Rosetta 2D)',
    format: 'png-sprites-v1',
    sprites: {}
  };
  const slotDefaults = {
    player: theme.player || '#10b981',
    coin: theme.coin || '#fbbf24',
    hazard: theme.hazard || '#f43f5e',
    enemy: theme.enemy || '#c084fc',
    tile: theme.tile || '#3b82f6'
  };

  Object.keys(slotDefaults).forEach((slot) => {
    const url = spriteDataUrls?.[slot];
    if (url && url.startsWith('data:image/')) {
      const bytes = dataUrlToBytes(url);
      if (bytes) {
        files[`sprites/${slot}.png`] = bytes;
        manifest.sprites[slot] = { file: `sprites/${slot}.png`, size: 32, custom: true };
      }
    } else {
      // Generate a crisp fallback SVG sprite so every engine gets a complete asset pack!
      const col = slotDefaults[slot];
      const svg = slot === 'coin'
        ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="${col}"/><circle cx="12" cy="12" r="3" fill="#fff"/></svg>`
        : slot === 'hazard'
          ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><polygon points="16,4 30,28 2,28" fill="${col}"/></svg>`
          : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="6" fill="${col}"/></svg>`;
      files[`sprites/${slot}.svg`] = svg;
      manifest.sprites[slot] = { file: `sprites/${slot}.svg`, size: 32, custom: false };
    }
  });

  files['sprites.json'] = JSON.stringify(manifest, null, 2);
  files['README.txt'] = [
    'ClassroomOS 2D Sprite Pack',
    '============================',
    'Drop these PNG/SVG sprites into ANY 2D game engine:',
    '- Scratch: Costumes -> Upload Costume',
    '- MakeCode Arcade: Assets -> Import',
    '- GDevelop / Construct 3: Add Sprite -> Select PNG',
    '- Godot 4: Drag into FileSystem dock -> Sprite2D texture',
    '- Phaser 3: this.load.image("player", "sprites/player.png")',
    '- Unity 2D: Drag into Assets -> Texture Type: Sprite (2D and UI)',
    '- Pygame: pygame.image.load("sprites/player.png").convert_alpha()'
  ].join('\n');

  const bytes = makeZip(files);
  return { bytes, fileCount: Object.keys(files).length, fileNames: Object.keys(files).sort() };
}

window.RosettaStudioBridge = {
  buildRosettaGame,
  exportGodotZip: (cfg, sprites) => exportEngineZip(cfg, sprites, 'godot'),
  exportPhaserZip: (cfg, sprites) => exportEngineZip(cfg, sprites, 'phaser'),
  exportTiledJson,
  importTiledJson,
  exportSpritesZip
};

document.dispatchEvent(new CustomEvent('rosetta-bridge-ready'));
