/* ------------------------------------------------------------------------
 * Crawlspace: the picture, in stone and torchlight.
 *
 * Nothing in this file writes to the simulation. It reads the tiles, monsters,
 * items and player that engine.js owns, and rebuilds its own scene when it
 * notices those have been replaced.
 *
 * Rogue's two states of knowledge, "seen" and "visible", are the lighting
 * model: what you can see now is warm and lit by flame, what you only remember
 * is cold, flat and faintly blue.
 * ---------------------------------------------------------------------- */
import { THREE } from "../../../assets/vendor/three-bundle.min.js";
import { MAP_COLS, MAP_ROWS } from "./engine.js";
import {
  PALETTE,
  TORCH_LIGHT_COUNT,
  createAdventurer,
  createBrazier,
  createCrack,
  createDaze,
  createDoor,
  createDustField,
  createGold,
  createKey,
  createLighting,
  createMonster,
  createPlate,
  createPlinth,
  createPotion,
  createPushBlock,
  createShield,
  createSpear,
  createStairs,
  createThing,
  createThreatMarks,
  createTileLayer,
  createTorch,
  disposeLevel,
  dress,
  flicker,
  seededRandom,
} from "./assets.js";
import { createBedrock, createMist, createSite, createWater, paintKnown, plant, surveySite } from "./scenery.js";

// Map coordinates become world coordinates as col -> x and row -> -y, with
// cell centres on the half. Height runs along +Z, floor surface at zero.
function worldX(col) {
  return col + 0.5;
}
function worldY(row) {
  return -(row + 0.5);
}

export function createRenderer(canvas, game) {
  // How far off vertical the camera sits, and how much of the dungeon it holds.
  // Orthographic, because this is a map you are standing on rather than a view
  // down a corridor: a rat twelve cells away is exactly as big as the one at
  // your feet, which is the only way a grid stays countable.
  const CAMERA_TILT = 0.52;
  const VIEW_ROWS = 11; // on a wide screen
  const VIEW_COLS = 12; // at least this many on a tall one, so a phone sees ahead
  const MAX_PIXELS = 2.4e6; // a 4K projector gets a sharp picture, not a slow one
  const CAMERA_DISTANCE = 60;
  const MOVE_TWEEN = 14; // how sharply a model chases its logical cell
  const DUST_COUNT = 220;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(PALETTE.dark, 1);
  // Firelight close up is many times brighter than the far side of a room, and
  // a linear mapping just clips it to a white disc. Rolling the highlights off
  // is what keeps a torch looking hot instead of looking blown out.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();

  let halfHeight = VIEW_ROWS / 2;
  let halfWidth = halfHeight;
  let quality = 2; // 2: everything. 1: no shadows or mist. 0: a softer picture too.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  camera.up.set(0, 0, 1);

  // The canvas is whatever size the page gives it. Cells stay square and the
  // view shows more or less dungeon to fit.
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h))) * (quality ? 1 : 0.65));
    renderer.setSize(w, h, false);
    halfHeight = Math.max(VIEW_ROWS, (VIEW_COLS * h) / w) / 2;
    halfWidth = (halfHeight * w) / h;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    // The tilt only costs vertical extent, hence the cos: a cell stays square.
    camera.top = halfHeight * Math.cos(CAMERA_TILT);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const lights = createLighting(scene);
  const site = createSite();
  scene.add(createBedrock(site));

  const dust = createDustField(DUST_COUNT);
  scene.add(dust);
  const motes = [];

  const adventurer = createAdventurer();
  const shield = createShield();
  adventurer.add(shield);
  scene.add(adventurer);

  const MOST_MARKS = 60;
  const marks = createThreatMarks(MOST_MARKS);
  scene.add(marks);
  const spears = []; // in the air

  // Everything a level owns hangs off one group, so a descent is one removal.
  let levelGroup = null;
  let tileLayers = [];
  let mist = null;
  let torches = [];
  let stairsModel = null;
  let builtTiles = null; // identity check: every new level is a fresh grid

  // Rendered positions, kept apart from logical ones so models walk between
  // cells instead of teleporting. The simulation never reads any of this.
  const bodies = new Map(); // entity object -> render state
  const playerBody = { x: 0, y: 0, facing: 0, lunge: 0, lungeX: 0, lungeY: 0, hurt: 0, hp: 0, guard: 0, sick: false, weapon: null, armour: null };
  const props = new Map(); // doors, braziers, blocks: whatever is built into the floor
  let lastPaintedTurn = -1;
  let cameraX = 0;
  let cameraY = 0;
  let shake = 0;
  let lookX = 0; // the point on the floor at the middle of the view
  let lookY = 0;

  // Monsters already struck down, still falling over. The game has forgotten
  // them; only the picture is owed an ending.
  const fallen = [];
  const FALL_TIME = 0.45;

  function buildLevel() {
    while (fallen.length) dropModel(fallen.pop().model);
    if (levelGroup) {
      scene.remove(levelGroup);
      disposeLevel(levelGroup);
    }
    levelGroup = new THREE.Group();

    const floors = [];
    const rubble = [];
    const walls = [];
    let stairsCell = null;

    for (let row = 0; row < MAP_ROWS; row++) {
      for (let col = 0; col < MAP_COLS; col++) {
        const t = game.tiles[row][col];
        const cell = { col, row, x: worldX(col), y: worldY(row), seed: col * 4093 + row * 131, tint: tintOf(col, row) };
        if (t === ">") {
          // No flagstone here: a slab over the shaft would cap it, and the whole
          // point of the tile is that the floor stops.
          stairsCell = cell;
        } else if (t === ".") {
          floors.push(cell);
        } else if (t === "#") {
          rubble.push(cell);
        } else if (touchesOpenGround(col, row)) {
          // Only the rock actually facing a room or tunnel gets dressed as
          // masonry. The rest of the map is solid ground and stays unbuilt.
          walls.push(cell);
        }
      }
    }

    // Two courses per wall cell, so the coping line catches the torchlight.
    tileLayers = [
      createTileLayer("floor", floors, site),
      createTileLayer("rubble", rubble, site),
      createTileLayer("wall", walls, site),
      createTileLayer("wallCap", walls, site),
    ];
    // Then a few centuries of neglect. See scenery.js: it is all for show.
    const survey = surveySite(site, game);
    const growth = plant(site, survey, game);
    for (const layer of growth) for (const cell of layer.userData.cells) cell.tint = tintOf(cell.col, cell.row);
    tileLayers.push(...growth);
    const water = createWater(site, survey);
    if (water) levelGroup.add(water);
    mist = createMist(site, survey);
    mist.visible = quality > 1;
    levelGroup.add(mist);
    for (const layer of tileLayers) levelGroup.add(layer);

    stairsModel = createStairs();
    if (stairsCell) {
      stairsModel.position.set(stairsCell.x, stairsCell.y, 0);
      stairsModel.userData.cell = stairsCell;
    }
    levelGroup.add(stairsModel);

    placeTorches();
    scene.add(levelGroup);
    builtTiles = game.tiles;
    lastPaintedTurn = -1;
  }

  // Each region of an Expedition is cut from slightly different stone, so you
  // can tell you have come somewhere new. A classic dungeon is all one quarry.
  const QUARRIES = [null, "#c3d9ee", "#efc7ac", "#c4e2bd"].map((c) => c && new THREE.Color(c));
  function tintOf(col, row) {
    return QUARRIES[game.roomAt(col, row)?.region ?? 0] ?? null;
  }

  function touchesOpenGround(col, row) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = col + dx;
        const y = row + dy;
        if (x < 0 || x >= MAP_COLS || y < 0 || y >= MAP_ROWS) continue;
        if (game.tiles[y][x] !== " ") return true;
      }
    }
    return false;
  }

  // Sconces are bracketed along a room's long walls at regular intervals, not
  // scattered at random. Rogue's rooms are simply lit when you are inside them,
  // and every room has to earn that the honest way here -- so each one gets
  // enough flames to reach its own corners, staggered top against bottom so the
  // floor is never striped.
  function placeTorches() {
    torches = [];
    const pick = seededRandom(game.depth * 104729 + game.rooms.length);
    for (const room of game.rooms) {
      // The wall above the room looks down it (world -Y, the model's own
      // forward, so no turn); the wall below it looks back up (a half turn).
      const edges = [
        { row: room.y - 1, from: room.x + 1, turn: 0 },
        { row: room.y + room.h, from: room.x + 4, turn: Math.PI },
      ];
      for (const edge of edges) {
        if (edge.row < 0 || edge.row >= MAP_ROWS) continue;
        for (let col = edge.from; col < room.x + room.w; col += 6) {
          if (col < 0 || col >= MAP_COLS) continue;
          if (game.tiles[edge.row][col] !== " ") continue; // a doorway, not a wall
          if (game.fixtureAt(col, edge.row)) continue; // a crack, and a sconce would hide it
          const torch = createTorch();
          torch.position.set(worldX(col), worldY(edge.row), 0);
          torch.rotation.z = edge.turn;
          torch.userData.cell = { col, row: edge.row };
          torch.userData.phase = pick() * Math.PI * 2;
          levelGroup.add(torch);
          torches.push(torch);
        }
      }
    }
  }

  // Rogue's two states of knowledge, painted straight onto the stone. Cells you
  // can see keep their warm quarry colour and let the flames do the work; cells
  // you only remember go cold and dim with distance, so an explored level stays
  // readable without ever pretending to be lit.
  const tintNow = new THREE.Color();
  const memoryTint = new THREE.Color(PALETTE.memory);

  function paintVisibility() {
    for (const layer of tileLayers) {
      const cells = layer.userData.cells;
      const shades = layer.userData.shades;
      const placements = layer.userData.matrices;
      const matrices = layer.instanceMatrix.array;
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const known = game.seen[cell.row][cell.col];
        // Stone nobody has walked past is not dark, it is absent: a black block
        // still catches a specular highlight and ghosts through the dark.
        if (known) matrices.set(placements.subarray(i * 16, i * 16 + 16), i * 16);
        else matrices.fill(0, i * 16, i * 16 + 16);
        if (!known) continue;

        const shade = shades[i];
        if (game.visible[cell.row][cell.col]) {
          tintNow.setScalar(shade);
          if (cell.tint) tintNow.multiply(cell.tint);
        } else {
          const dist = Math.hypot(cell.col - game.player.x, cell.row - game.player.y);
          tintNow.copy(memoryTint).multiplyScalar(shade * Math.max(0.45, 1 - dist / 46));
        }
        layer.setColorAt(i, tintNow);
      }
      layer.instanceMatrix.needsUpdate = true;
      if (layer.instanceColor) layer.instanceColor.needsUpdate = true;
    }
    paintKnown(site, game);
    for (const [fixture, prop] of props) dimProp(prop, game.visible[fixture.y][fixture.x] ? 1 : 0.3);
    lastPaintedTurn = game.turnCount;
  }

  // Doors and puzzles are remembered like everything else: still there, but
  // colder and darker. Their marks shine by themselves, so without this a lock
  // three rooms away would hang in the dark like a pair of eyes.
  function dimProp(prop, amount) {
    if (prop.dim === amount) return;
    prop.dim = amount;
    prop.paints ??= paintsOf(prop.model);
    for (const { material, color, glow } of prop.paints) {
      material.color.copy(color).multiplyScalar(amount);
      if (glow !== undefined) material.emissiveIntensity = glow * amount * amount;
    }
  }
  function paintsOf(model) {
    const found = new Map();
    model.traverse(({ material }) => {
      if (material) found.set(material, { material, color: material.color.clone(), glow: material.emissiveIntensity });
    });
    return [...found.values()];
  }

  function castsShadow(model) {
    model.traverse((part) => { if (part.isMesh) part.castShadow = part.receiveShadow = true; });
    return model;
  }

  function dropModel(model) {
    scene.remove(model);
    disposeLevel(model);
  }

  // A sliver of health over anything wounded, so you can tell a fight you are
  // winning from one you should leave. Unhurt monsters keep it to themselves.
  function createHealthBar(model) {
    const height = new THREE.Box3().setFromObject(model).max.z + 0.22;
    const bar = new THREE.Group();
    const strip = (color, order) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ color, depthTest: false, toneMapped: false }));
      sprite.renderOrder = order;
      sprite.center.set(0, 0.5);
      sprite.position.set(-0.35, 0, height);
      bar.add(sprite);
      return sprite;
    };
    strip("#1b0f0c", 10).scale.set(0.7, 0.1, 1);
    bar.userData.fill = strip("#e2685c", 11);
    bar.visible = false;
    return bar;
  }

  // A model is made when its entity first appears and dropped when it dies or
  // the level is replaced -- for a roguelike that is a handful per descent.
  function syncBodies() {
    const live = new Set([...game.monsters, ...game.items]);
    for (const [entity, body] of bodies) {
      if (live.has(entity)) continue;
      bodies.delete(entity);
      if (body.bar) dropModel(body.bar);
      if (body.daze) dropModel(body.daze);
      if (entity.hp <= 0) {
        fallen.push({ model: body.model, left: FALL_TIME });
      } else {
        dropModel(body.model);
      }
    }
    for (const entity of live) {
      if (bodies.has(entity)) continue;
      let model;
      if (entity.kind === "gold") model = createGold(entity.x * 31 + entity.y);
      else if (entity.kind === "potion") model = createPotion();
      else if (entity.kind === "key") model = createKey();
      else if (entity.kind === "thing") model = createThing(entity.id);
      else model = castsShadow(createMonster(entity.ch));
      model.position.set(worldX(entity.x), worldY(entity.y), 0);
      const bar = entity.kind ? null : createHealthBar(model);
      if (bar) scene.add(bar);
      scene.add(model);
      bodies.set(entity, {
        model,
        bar,
        lunge: 0,
        wind: 0, // how far drawn back, for a heavy blow
        x: worldX(entity.x),
        y: worldY(entity.y),
        facing: 0,
        hurt: 0,
        hp: entity.hp ?? 0,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  const PROPS = {
    door: (f) => createDoor(f.lock),
    brazier: (f) => createBrazier(f.notches),
    block: createPushBlock,
    plate: createPlate,
    crack: createCrack,
    plinth: (f) => createPlinth(f.gear),
  };
  const TURNS = { n: 0, w: Math.PI / 2, s: Math.PI, e: -Math.PI / 2 };

  function syncProps() {
    for (const [fixture, prop] of props) {
      if (game.fixtures.includes(fixture)) continue;
      props.delete(fixture);
      dropModel(prop.model);
    }
    for (const fixture of game.fixtures) {
      if (props.has(fixture)) continue;
      const model = castsShadow(PROPS[fixture.kind](fixture));
      // Cracks and doors face along the way through. A door is the same from
      // both sides, so it only ever needs a quarter turn.
      if (fixture.facing) model.rotation.z = fixture.kind === "door" ? Math.abs(TURNS[fixture.facing]) % Math.PI : TURNS[fixture.facing];
      scene.add(model);
      props.set(fixture, { model, x: worldX(fixture.x), y: worldY(fixture.y), sunk: fixture.open || fixture.set ? 1 : 0 });
    }
  }

  // Doors sink into the floor when they open, and the plate goes down with the
  // block on it. Everything else stays where it was built.
  function drawProps(time, dt) {
    for (const [fixture, prop] of props) {
      const { model } = prop;
      prop.x = approach(prop.x, worldX(fixture.x), dt);
      prop.y = approach(prop.y, worldY(fixture.y), dt);
      prop.sunk += ((fixture.open || fixture.set ? 1 : 0) - prop.sunk) * Math.min(1, dt * 3.5);
      model.position.set(prop.x, prop.y, fixture.kind === "door" ? prop.sunk * -1 : prop.sunk * -0.05);
      model.visible = game.seen[fixture.y][fixture.x] && !(fixture.kind === "door" && prop.sunk > 0.97);
      if (fixture.kind === "brazier") {
        const f = fixture.lit ? flicker(time, fixture.x) * (game.visible[fixture.y][fixture.x] ? 1 : 0.5) : 0;
        model.userData.core.scale.setScalar(0.001 + f * 0.75);
        model.userData.halo.scale.setScalar(0.001 + f * 1.6);
      }
      const { gear, halo } = model.userData;
      if (fixture.kind === "plinth" && gear) {
        gear.visible = halo.visible = Boolean(fixture.gear);
        gear.position.z = 0.6 + (calm.matches ? 0 : Math.sin(time * 0.002 + fixture.x) * 0.05);
        gear.rotation.z = calm.matches ? 0 : Math.sin(time * 0.0009 + fixture.x) * 0.25;
      }
      if (fixture.kind === "crack") model.userData.draught.material.opacity = 0.16 + Math.sin(time * 0.002) * 0.08;
    }
  }

  function approach(current, target, dt) {
    return current + (target - current) * Math.min(1, dt * MOVE_TWEEN);
  }

  function turnToward(current, target, rate) {
    const delta = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return current + delta * Math.min(1, rate);
  }

  // A picture nobody can play at is no good, however fine. Time the frames, and
  // if this computer cannot keep up, give up shadows and mist, then sharpness.
  // Judged by the clock and not by a count of frames, because the slowest
  // computers are the ones that should not be kept waiting for it.
  // Thirty frames a second is a tablet saving its battery, and plenty for this.
  const SLOW = 38, CRAWL = 60, WATCH = 1500; // milliseconds: two a frame, and one of watching
  let lastDraw = 0, timed = -8, spent = 0; // the first frames are always slow
  function keepUp(time) {
    const took = time - lastDraw;
    lastDraw = time;
    if (!quality || took > 400 || took <= 0) return; // a hidden tab is not a slow one
    if (++timed > 0) spent += took;
    if (spent < WATCH || timed < 8) return;
    const each = spent / timed;
    if (each > SLOW) {
      quality = each > CRAWL ? 0 : quality - 1;
      lights.lantern.castShadow = false;
      if (mist) mist.visible = false;
      if (!quality) resize();
      timed = -8;
    } else timed = 0;
    spent = 0;
  }

  function draw(time, dt) {
    keepUp(time);
    if (!calm.matches) site.uniforms.uTime.value = time / 1000;
    if (game.tiles !== builtTiles) buildLevel();
    syncBodies();
    syncProps();
    if (game.turnCount !== lastPaintedTurn) paintVisibility();

    drawAdventurer(time, dt);
    drawProps(time, dt);
    drawTorches(time);
    drawEntities(time, dt);
    drawFallen(dt);
    drawThreats(time);
    drawSpears(dt);
    driftDust(dt);
    frameCamera(dt);
    renderer.render(scene, camera);
  }

  function drawAdventurer(time, dt) {
    const wasX = playerBody.x;
    const wasY = playerBody.y;
    playerBody.x = approach(playerBody.x, worldX(game.player.x), dt);
    playerBody.y = approach(playerBody.y, worldY(game.player.y), dt);
    const stepX = playerBody.x - wasX;
    const stepY = playerBody.y - wasY;
    if (Math.abs(stepX) + Math.abs(stepY) > 0.0015) {
      playerBody.facing = turnToward(playerBody.facing, Math.atan2(stepY, stepX), dt * 9);
    }

    if (game.player.hp < playerBody.hp) {
      playerBody.hurt = 0.4;
      shake = calm.matches ? 0 : 0.12;
    }
    playerBody.hp = game.player.hp;
    playerBody.hurt = Math.max(0, playerBody.hurt - dt);
    playerBody.lunge = Math.max(0, playerBody.lunge - dt * 4);
    playerBody.guard = Math.max(0, playerBody.guard - dt);
    shield.visible = playerBody.guard > 0;
    const { weapon = null, armour = null } = game.player.worn ?? {};
    if (weapon !== playerBody.weapon || armour !== playerBody.armour) {
      Object.assign(playerBody, { weapon, armour });
      dress(adventurer, { weapon, armour });
      shield.scale.setScalar(armour === "tower" ? 1.5 : 1);
    }
    const sick = Boolean(game.player.poison);
    if (sick !== playerBody.sick) {
      playerBody.sick = sick;
      adventurer.traverse((part) => part.material?.emissive?.setRGB(0, sick ? 0.04 : 0, sick ? 0.01 : 0));
      if (shield.children[0]) shield.children[0].material.emissive.set("#6b4a1a");
    }

    const stride = Math.abs(Math.sin(time * 0.004)) * 0.02;
    adventurer.position.set(
      playerBody.x + playerBody.lungeX * playerBody.lunge * 0.3,
      playerBody.y + playerBody.lungeY * playerBody.lunge * 0.3,
      stride
    );
    // Every model in the kit is built facing -Y, so a heading of θ is a turn of
    // θ + 90°. Then a stagger when hit, and a slump when killed.
    adventurer.rotation.z = playerBody.facing + Math.PI / 2;
    adventurer.rotation.x = game.gameOver ? 1.3 : playerBody.hurt * 0.3;

    // The lantern is the game's key light. It hangs off the model's own arm, so
    // it swings when the adventurer turns, and it gutters the whole time.
    const gutter = flicker(time, 0);
    adventurer.userData.arm.position.z = 0.52 + Math.sin(time * 0.003) * 0.02;
    adventurer.userData.wick.scale.setScalar(0.32 + gutter * 0.16);
    adventurer.userData.arm.getWorldPosition(lights.lantern.position);
    lights.lantern.position.z = 0.95; // over the wall tops, so the coping catches it
    site.uniforms.uLantern.value.copy(lights.lantern.position);
    // On death the lantern is on the floor, not out: dim, steady, and still
    // showing the shape of whatever finished the job.
    lights.lantern.intensity = game.gameOver ? 2 : 4.6 + gutter * 2;
  }

  // Only sconces in the room you are standing in are burning: the dungeon is not
  // lit for your benefit. A few real lights are recycled to the nearest of them,
  // so the shader's light count never grows with the size of the level.
  function drawTorches(time) {
    const burning = [];
    for (const torch of torches) {
      const cell = torch.userData.cell;
      const lit = game.visible[cell.row][cell.col];
      torch.visible = lit || game.seen[cell.row][cell.col];
      const f = lit ? flicker(time, torch.userData.phase) : 0;
      torch.userData.core.scale.setScalar(0.26 + f * 0.2);
      torch.userData.core.material.opacity = lit ? 0.7 + f * 0.3 : 0;
      torch.userData.halo.scale.setScalar(lit ? 0.9 + f * 0.4 : 0.001);
      if (lit) burning.push({ torch, f, d: Math.hypot(cell.col - game.player.x, cell.row - game.player.y) });
    }
    for (const [fixture, { model }] of props) {
      if (!fixture.lit || !game.visible[fixture.y][fixture.x]) continue;
      burning.push({ torch: model, f: flicker(time, fixture.x), d: Math.hypot(fixture.x - game.player.x, fixture.y - game.player.y) });
    }
    burning.sort((a, b) => a.d - b.d);
    for (let i = 0; i < TORCH_LIGHT_COUNT; i++) {
      const light = lights.torchLights[i];
      const nearest = burning[i];
      if (!nearest) {
        light.intensity = 0;
        continue;
      }
      // Hung where the flame is, out in front of the wall, so it lights the
      // stones it is bolted to.
      const { position, rotation, userData } = nearest.torch;
      const out = userData.cell ? 0.62 : 0;
      light.position.set(position.x + Math.sin(rotation.z) * out, position.y - Math.cos(rotation.z) * out, 0.9);
      light.intensity = 2.6 + nearest.f * 1.4;
    }

    const stairsCell = stairsModel && stairsModel.userData.cell;
    if (stairsCell) {
      stairsModel.visible = game.seen[stairsCell.row][stairsCell.col];
      stairsModel.userData.draught.material.opacity = 0.2 + Math.sin(time * 0.0015) * 0.06;
    }
  }

  function drawEntities(time, dt) {
    for (const [entity, body] of bodies) {
      const model = body.model;
      body.x = approach(body.x, worldX(entity.x), dt);
      body.y = approach(body.y, worldY(entity.y), dt);
      model.visible = game.visible[entity.y][entity.x];

      // Treasure just idles: coins turn on the spot, elixir breathes.
      if (entity.kind) {
        model.position.set(body.x, body.y, Math.sin(time * 0.002 + body.phase) * 0.03);
        model.rotation.z = time * 0.0006 + body.phase;
        continue;
      }

      if (entity.hp < body.hp) body.hurt = 0.3;
      body.hp = entity.hp;
      body.hurt = Math.max(0, body.hurt - dt);

      // Monsters look at what they are walking toward, which down here is you.
      const toPlayer = Math.atan2(worldY(game.player.y) - body.y, worldX(game.player.x) - body.x);
      body.facing = turnToward(body.facing, toPlayer, dt * 6);

      body.wind += ((entity.intent ? 1 : 0) - body.wind) * Math.min(1, dt * 9);
      const bob = Math.sin(time * model.userData.bobSpeed + body.phase) * model.userData.bobHeight + body.wind * 0.12;
      body.lunge = Math.max(0, body.lunge - dt * 4);
      const push = body.lunge * 0.3 - body.hurt * 0.18; // in to strike, back when struck
      model.position.set(body.x + Math.cos(toPlayer) * push, body.y + Math.sin(toPlayer) * push, bob);
      model.rotation.z = body.facing + Math.PI / 2;
      model.rotation.x = -body.hurt * 0.5 - body.wind * 0.35;
      model.scale.setScalar(1 + body.wind * 0.1);
      glow(model, Math.max(body.hurt / 0.3, body.wind > 0.02 ? body.wind * 0.3 : 0));
      drawDaze(entity, body, time);

      body.bar.visible = model.visible && entity.hp < entity.maxHp;
      body.bar.position.set(body.x, body.y, 0);
      body.bar.userData.fill.scale.set(0.7 * (entity.hp / entity.maxHp), 0.1, 1);
    }
  }

  function drawDaze(entity, body, time) {
    if (!entity.stagger && !body.daze) return;
    if (!body.daze) scene.add(body.daze = createDaze());
    body.daze.visible = Boolean(entity.stagger) && body.model.visible;
    body.daze.position.set(body.x, body.y, 1.15);
    if (!calm.matches) body.daze.rotation.z = time * 0.005;
  }

  // The squares about to be hit. Only ones you can see, and always all of those.
  const markAt = new THREE.Matrix4();
  let markedTurn = "";
  function drawThreats(time) {
    marks.material.opacity = calm.matches ? 0.85 : 0.75 + Math.sin(time * 0.007) * 0.2;
    const now = `${game.seed}/${game.depth}/${game.turnCount}`;
    if (now === markedTurn && game.tiles === builtTiles) return;
    markedTurn = now;
    const spots = new Map(game.threats().filter((c) => game.visible[c.y][c.x]).map((c) => [`${c.x},${c.y}`, c]));
    marks.count = Math.min(MOST_MARKS, spots.size);
    [...spots.values()].slice(0, MOST_MARKS).forEach((c, i) => marks.setMatrixAt(i, markAt.makeTranslation(worldX(c.x), worldY(c.y), 0.05)));
    marks.instanceMatrix.needsUpdate = true;
  }

  const SPEAR_SPEED = 16; // cells a second
  function drawSpears(dt) {
    for (let i = spears.length - 1; i >= 0; i--) {
      const { model, to, way } = spears[i];
      const left = Math.hypot(to.x - model.position.x, to.y - model.position.y);
      if (left < 0.3) {
        dropModel(model);
        spears.splice(i, 1);
        continue;
      }
      const go = Math.min(left, dt * SPEAR_SPEED);
      model.position.x += way.x * go;
      model.position.y += way.y * go;
    }
  }
  function throwSpear(from, to) {
    const x = worldX(to.x) - from.x, y = worldY(to.y) - from.y, far = Math.hypot(x, y);
    if (far < 0.3) return;
    const model = createSpear();
    model.position.set(from.x, from.y, 0.62);
    model.rotation.z = Math.atan2(y, x) - Math.PI / 2;
    scene.add(model);
    spears.push({ model, to: { x: worldX(to.x), y: worldY(to.y) }, way: { x: x / far, y: y / far } });
  }

  // Struck flesh catches the light for an instant. Each model owns its
  // materials, so only the one you hit lights up.
  function glow(model, amount) {
    if (!amount && !model.userData.glowing) return;
    model.userData.glowing = amount > 0;
    model.traverse((part) => part.material?.emissive?.setRGB(amount * 0.55, amount * 0.2, amount * 0.1));
  }

  function drawFallen(dt) {
    for (let i = fallen.length - 1; i >= 0; i--) {
      const { model } = fallen[i];
      fallen[i].left -= dt;
      const t = Math.max(0, fallen[i].left / FALL_TIME);
      if (!t) {
        dropModel(model);
        fallen.splice(i, 1);
        continue;
      }
      model.rotation.x = -(1 - t) * 1.4;
      model.position.z = 0;
      model.scale.setScalar(0.35 + 0.65 * t);
      glow(model, t);
    }
  }

  // Motes are recycled around the adventurer rather than scattered through the
  // level: dust nobody can see is dust nobody should pay for.
  function driftDust(dt) {
    const pos = dust.geometry.attributes.position;
    const col = dust.geometry.attributes.color;
    const warm = new THREE.Color(PALETTE.torch);
    for (let i = 0; i < DUST_COUNT; i++) {
      let mote = motes[i];
      if (!mote || mote.life <= 0) {
        mote = motes[i] = {
          dx: (Math.random() - 0.5) * 14,
          dy: (Math.random() - 0.5) * 10,
          z: Math.random() * 1.4,
          rise: 0.04 + Math.random() * 0.12,
          drift: (Math.random() - 0.5) * 0.1,
          life: 2 + Math.random() * 6,
        };
      }
      mote.life -= dt;
      mote.z += mote.rise * dt;
      mote.dx += mote.drift * dt;
      pos.setXYZ(i, playerBody.x + mote.dx, playerBody.y + mote.dy, mote.z);
      // Brightest near the lantern, faded at both ends of its life.
      const near = Math.max(0, 1 - Math.hypot(mote.dx, mote.dy) / 5.5);
      const fade = Math.min(1, mote.life * 0.5) * near * 0.8;
      col.setXYZ(i, warm.r * fade, warm.g * fade, warm.b * fade);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }

  function frameCamera(dt) {
    cameraX += (playerBody.x - cameraX) * Math.min(1, dt * 5);
    cameraY += (playerBody.y - cameraY) * Math.min(1, dt * 5);

    // Stop at the edges of the map so the view never drifts off into bedrock.
    // A view taller than the map sits in the middle of it.
    const marginX = Math.min(halfWidth - 1.5, MAP_COLS / 2);
    const marginY = Math.min(halfHeight - 1.5, MAP_ROWS / 2);
    const x = Math.min(Math.max(cameraX, marginX), MAP_COLS - marginX);
    const y = Math.min(Math.max(cameraY, -MAP_ROWS + marginY), -marginY);

    shake = Math.max(0, shake - dt * 0.6);
    const jolt = shake > 0 ? (Math.random() - 0.5) * shake : 0;

    camera.position.set(
      x + jolt,
      y - Math.sin(CAMERA_TILT) * CAMERA_DISTANCE,
      Math.cos(CAMERA_TILT) * CAMERA_DISTANCE
    );
    camera.lookAt(x, y, 0);
    lookX = x;
    lookY = y;
  }

  let stoodX = -1, stoodY = -1; // a step into a puddle leaves a ring

  // Blows have no place in the turn loop, where they are over in an instant. The
  // renderer hears about them afterwards and acts them out.
  const SWINGS = new Set(["strike", "block", "clash", "stagger"]);
  function nearestFoe() {
    const { x, y } = game.player;
    const far = (m) => Math.hypot(m.x - x, m.y - y);
    return game.monsters.filter((m) => game.visible[m.y][m.x]).sort((a, b) => far(a) - far(b))[0];
  }
  function react(events) {
    const { x, y } = game.player;
    if (!calm.matches && (x !== stoodX || y !== stoodY)) site.uniforms.uStep.value.set(worldX(x), worldY(y), site.uniforms.uTime.value + 0.08);
    stoodX = x;
    stoodY = y;
    for (const { type, monster, to, thrown } of events) {
      const body = bodies.get(monster);
      if ((type === "open" || type === "reveal") && !calm.matches) shake = 0.1; // stone moving, somewhere
      if (SWINGS.has(type) && body) body.lunge = 1;
      if (type === "throw" && body) throwSpear(body, to);
      if (type === "guard") {
        playerBody.guard = 0.6;
        const foe = nearestFoe();
        if (foe) playerBody.facing = Math.atan2(game.player.y - foe.y, foe.x - game.player.x);
      }
      if (thrown) throwSpear(playerBody, monster);
      if (type === "flash" && !calm.matches) shake = 0.08;
      if (type === "hit") {
        const dx = monster.x - game.player.x, dy = game.player.y - monster.y;
        playerBody.lunge = 1;
        const far = Math.max(1, Math.abs(dx), Math.abs(dy)); // a thrust or a throw is no leap
        playerBody.lungeX = dx / far;
        playerBody.lungeY = dy / far;
        playerBody.facing = Math.atan2(dy, dx);
      }
    }
  }

  // From the screen to the floor and back. Both lean on the camera looking
  // straight north: across is x, and up is y once the tilt is undone.
  function offsetFromPlayer(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    const x = lookX + (((clientX - box.left) / box.width) * 2 - 1) * halfWidth;
    const y = lookY - (((clientY - box.top) / box.height) * 2 - 1) * halfHeight;
    return { dx: x - worldX(game.player.x), dy: worldY(game.player.y) - y };
  }

  // Where a cell is over the canvas, in percent, for page elements to sit on.
  function place(col, row) {
    return {
      left: (((worldX(col) - lookX) / halfWidth + 1) / 2) * 100,
      top: ((1 - (worldY(row) - lookY) / halfHeight) / 2) * 100,
    };
  }

  // A new or reopened run starts with everyone already in place, rather than
  // sliding across the map from where the last run ended.
  function settle() {
    playerBody.x = worldX(game.player.x);
    playerBody.y = worldY(game.player.y);
    playerBody.hp = game.player.hp;
    playerBody.facing = 0;
    cameraX = playerBody.x;
    cameraY = playerBody.y;
    shake = 0;
  }

  return { draw, react, settle, offsetFromPlayer, place };
}
