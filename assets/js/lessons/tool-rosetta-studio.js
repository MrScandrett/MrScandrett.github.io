/* tool-rosetta-studio.js — Interactive side-by-side concept & code translator.
 * Pairs with assets/js/tool-rosetta.js and data/tool-rosetta.json.
 */
(function () {
  'use strict';

  var ENGINES = [
    { id: 'course',    name: 'JS / Canvas',  lang: 'JavaScript' },
    { id: 'r2d',       name: 'Rosetta 2D',   lang: 'JavaScript' },
    { id: 'godot',     name: 'Godot 4',      lang: 'GDScript' },
    { id: 'unity',     name: 'Unity 6',      lang: 'C#' },
    { id: 'pygame',    name: 'Pygame',       lang: 'Python' },
    { id: 'phaser',    name: 'Phaser 3',     lang: 'JavaScript' },
    { id: 'gamemaker', name: 'GameMaker',    lang: 'GML' }
  ];

  var ROLES = {
    setup:     { label: 'Setup',     hint: 'Runs once when the scene or script starts.' },
    input:     { label: 'Input',     hint: 'Reads what the player presses, holds, or clicks.' },
    update:    { label: 'Update',    hint: 'Changes positions, timers, or values scaled by delta time.' },
    condition: { label: 'Check',     hint: 'Tests a rule (collision, ground, score goal) before acting.' },
    event:     { label: 'Action',    hint: 'Triggers an immediate response (jump, spawn, score, destroy, or emit a signal).' },
    state:     { label: 'State',     hint: 'Tracks which mode the player, enemy, or game is in right now.' },
    save:      { label: 'Save',      hint: 'Writes or reads progress so it survives closing the game.' }
  };

  var PATTERNS = [
    {
      id: 'loop',
      label: 'Game Loop & dt',
      concepts: ['loop.frame', 'loop.fixed', 'loop.order'],
      summary: 'Every engine repeats the same cycle: read input, advance simulation by elapsed time (dt), then draw.',
      gotcha: 'Unit mismatch trap: Godot, Unity, Pygame, and Rosetta 2D give delta time in seconds; Phaser gives milliseconds; GameMaker gives microseconds.',
      snippets: {
        course: [
          ['setup',  'let last = performance.now();'],
          ['update', 'function frame(now) {'],
          ['update', '  const dt = (now - last) / 1000;'],
          ['update', '  last = now;'],
          ['update', '  x += speed * dt;'],
          ['setup',  '  requestAnimationFrame(frame);'],
          ['',       '}']
        ],
        r2d: [
          ['setup',  'const scene = new Scene({'],
          ['update', '  update(dt) { // dt in seconds'],
          ['update', '    player.x += speed * dt;'],
          ['',       '  }'],
          ['setup',  '});']
        ],
        godot: [
          ['setup',  'extends Node2D'],
          ['update', 'func _process(delta: float) -> void:'],
          ['update', '    position.x += speed * delta'],
          ['',       '# Fixed physics step:'],
          ['update', 'func _physics_process(delta: float) -> void:'],
          ['update', '    move_and_slide()']
        ],
        unity: [
          ['setup',  'public class Mover : MonoBehaviour {'],
          ['update', '  void Update() { // seconds'],
          ['update', '    float dt = Time.deltaTime;'],
          ['update', '    transform.position += Vector3.right * speed * dt;'],
          ['',       '  }'],
          ['',       '}']
        ],
        pygame: [
          ['setup',  'clock = pygame.time.Clock()'],
          ['update', 'while running:'],
          ['update', '    dt = clock.tick(60) / 1000 # seconds'],
          ['update', '    player.x += speed * dt'],
          ['setup',  '    pygame.display.flip()']
        ],
        phaser: [
          ['setup',  'class Play extends Phaser.Scene {'],
          ['update', '  update(time, delta) { // ms!'],
          ['update', '    const dt = delta / 1000;'],
          ['update', '    this.player.x += this.speed * dt;'],
          ['',       '  }'],
          ['',       '}']
        ],
        gamemaker: [
          ['setup',  '// Step Event'],
          ['update', 'var dt = delta_time / 1000000; // µs!'],
          ['update', 'x += move_speed * dt;']
        ]
      }
    },
    {
      id: 'move',
      label: 'Input & Move',
      concepts: ['core.input', 'move.body'],
      summary: 'Read a left/right axis from the keyboard or controller, then turn that direction into velocity or position.',
      gotcha: 'Always normalize or clamp diagonal input in 2D top-down games so moving diagonally is not 1.41× faster than moving straight.',
      snippets: {
        course: [
          ['setup',  'const keys = {};'],
          ['input',  'addEventListener("keydown", e => keys[e.code] = true);'],
          ['input',  'addEventListener("keyup", e => keys[e.code] = false);'],
          ['update', 'const dir = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);'],
          ['update', 'player.x += dir * speed * dt;']
        ],
        r2d: [
          ['input',  'const dir = input.axis("left", "right");'],
          ['update', 'player.vx = dir * speed;'],
          ['update', 'player.x += player.vx * dt;']
        ],
        godot: [
          ['input',  'var dir := Input.get_axis("left", "right")'],
          ['update', 'velocity.x = dir * SPEED'],
          ['update', 'move_and_slide()']
        ],
        unity: [
          ['input',  'float dir = Input.GetAxisRaw("Horizontal");'],
          ['update', 'rb.linearVelocity = new Vector2(dir * speed, rb.linearVelocity.y);']
        ],
        pygame: [
          ['input',  'keys = pygame.key.get_pressed()'],
          ['input',  'dir = (keys[pygame.K_RIGHT] - keys[pygame.K_LEFT])'],
          ['update', 'player.x += dir * speed * dt']
        ],
        phaser: [
          ['setup',  'this.cursors = this.input.keyboard.createCursorKeys();'],
          ['input',  'const dir = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);'],
          ['update', 'this.player.setVelocityX(dir * this.speed);']
        ],
        gamemaker: [
          ['input',  'var dir = keyboard_check(vk_right) - keyboard_check(vk_left);'],
          ['update', 'hsp = dir * move_speed;'],
          ['update', 'x += hsp;']
        ]
      }
    },
    {
      id: 'jump',
      label: 'Gravity & Jump',
      concepts: ['move.gravity', 'move.forgiveness'],
      summary: 'Pull the player downward every step. Only launch upward when grounded — or within a short coyote-time window.',
      gotcha: 'Remember screen Y flips! In Canvas, Pygame, Phaser, Godot 2D, and GameMaker, +Y points DOWN. In Unity and Godot 3D, +Y points UP.',
      snippets: {
        course: [
          ['update', 'vy += GRAVITY * dt; // +Y is down'],
          ['condition', 'if (onGround) coyote = 0.1;'],
          ['input',  'if (jumpPressed && coyote > 0) {'],
          ['event',  '  vy = -JUMP_SPEED; coyote = 0;'],
          ['',       '}']
        ],
        r2d: [
          ['update', 'player.vy += GRAVITY * dt;'],
          ['condition', 'if (player.grounded) coyote = 0.1;'],
          ['input',  'if (input.pressed("jump") && coyote > 0) {'],
          ['event',  '  player.vy = -JUMP_FORCE;'],
          ['',       '}']
        ],
        godot: [
          ['update', 'if not is_on_floor():'],
          ['update', '    velocity.y += GRAVITY * delta'],
          ['condition', 'else: coyote = 0.1'],
          ['input',  'if Input.is_action_just_pressed("jump") and coyote > 0:'],
          ['event',  '    velocity.y = -JUMP_VELOCITY; coyote = 0']
        ],
        unity: [
          ['condition', 'if (grounded) coyote = 0.1f;'],
          ['input',  'if (Input.GetButtonDown("Jump") && coyote > 0f) {'],
          ['event',  '  rb.linearVelocity = new Vector2(rb.linearVelocity.x, jumpForce);'],
          ['',       '} // +Y is up in Unity']
        ],
        pygame: [
          ['update', 'vy += GRAVITY * dt  # +Y is down'],
          ['condition', 'if on_ground: coyote = 0.1'],
          ['input',  'if jump_pressed and coyote > 0:'],
          ['event',  '    vy = -JUMP_SPEED; coyote = 0']
        ],
        phaser: [
          ['setup',  'this.player.setGravityY(900);'],
          ['condition', 'if (this.player.body.blocked.down) this.coyote = 0.1;'],
          ['input',  'if (Phaser.Input.Keyboard.JustDown(this.space) && this.coyote > 0) {'],
          ['event',  '  this.player.setVelocityY(-420); this.coyote = 0;'],
          ['',       '}']
        ],
        gamemaker: [
          ['update', 'vsp += grav; // +Y is down'],
          ['condition', 'if (place_meeting(x, y + 1, obj_wall)) coyote = 6;'],
          ['input',  'if (keyboard_check_pressed(vk_space) && coyote > 0) {'],
          ['event',  '    vsp = -jump_force; coyote = 0;'],
          ['',       '}']
        ]
      }
    },
    {
      id: 'overlap',
      label: 'Overlap & Signal',
      concepts: ['col.overlap', 'core.events'],
      summary: 'Detect when a player touches a pickup without bouncing off it, then emit an event so the HUD updates cleanly.',
      gotcha: 'Do not tie score logic directly to the coin graphics — remove the coin after sending the event so one frame cannot award two points.',
      snippets: {
        course: [
          ['condition', 'const hit = a.x < b.x + b.w && a.x + a.w > b.x &&'],
          ['condition', '            a.y < b.y + b.h && a.y + a.h > b.y;'],
          ['event',  'if (hit) { score += 1; coin.alive = false; }']
        ],
        r2d: [
          ['setup',  'coin.on("overlap", other => {'],
          ['condition', '  if (other.tag !== "player") return;'],
          ['event',  '  scene.emit("coinCollected", 1);'],
          ['event',  '  coin.destroy();'],
          ['',       '});']
        ],
        godot: [
          ['setup',  'signal collected(points: int)'],
          ['condition', 'func _on_body_entered(body: Node) -> void:'],
          ['condition', '    if body.is_in_group("player"):'],
          ['event',  '        collected.emit(1)'],
          ['event',  '        queue_free()']
        ],
        unity: [
          ['setup',  'public event Action<int> Collected;'],
          ['condition', 'void OnTriggerEnter2D(Collider2D other) {'],
          ['condition', '  if (!other.CompareTag("Player")) return;'],
          ['event',  '  Collected?.Invoke(1);'],
          ['event',  '  Destroy(gameObject);'],
          ['',       '}']
        ],
        pygame: [
          ['condition', 'if player_rect.colliderect(coin_rect):'],
          ['event',  '    score += 1'],
          ['event',  '    coins.remove(coin_rect)']
        ],
        phaser: [
          ['setup',  'this.physics.add.overlap(player, coins, (p, coin) => {'],
          ['event',  '  this.events.emit("score", 1);'],
          ['event',  '  coin.destroy();'],
          ['',       '});']
        ],
        gamemaker: [
          ['condition', '// Collision Event with obj_coin'],
          ['event',  'global.score += 1;'],
          ['event',  'instance_destroy(other);']
        ]
      }
    },
    {
      id: 'spawn',
      label: 'Spawn & Destroy',
      concepts: ['core.prefab', 'core.spawn', 'core.destroy'],
      summary: 'Create copies of a reusable template (bullet, enemy, particle) at runtime and remove them when off-screen or spent.',
      gotcha: 'If you never destroy spawned objects, memory and frame time climb steadily until the game stutters.',
      snippets: {
        course: [
          ['setup',  'const bullets = [];'],
          ['event',  'bullets.push({ x: player.x, y: player.y, vy: -420 });'],
          ['update', 'for (const b of bullets) b.y += b.vy * dt;'],
          ['condition', 'bullets = bullets.filter(b => b.y > -20);']
        ],
        r2d: [
          ['setup',  'const b = scene.spawn("bullet", player.x, player.y);'],
          ['update', 'b.vy = -420;'],
          ['condition', 'if (b.y < -20) b.destroy();']
        ],
        godot: [
          ['setup',  'const BULLET := preload("res://bullet.tscn")'],
          ['event',  'var b := BULLET.instantiate()'],
          ['event',  'b.global_position = global_position'],
          ['event',  'get_tree().current_scene.add_child(b)'],
          ['condition', '# inside bullet: queue_free()']
        ],
        unity: [
          ['setup',  'public GameObject bulletPrefab;'],
          ['event',  'Instantiate(bulletPrefab, firePoint.position, Quaternion.identity);'],
          ['condition', '// inside bullet: Destroy(gameObject, 2f);']
        ],
        pygame: [
          ['setup',  'bullets = []'],
          ['event',  'bullets.append(pygame.Rect(px, py, 6, 14))'],
          ['update', 'for b in bullets: b.y -= 420 * dt'],
          ['condition', 'bullets = [b for b in bullets if b.bottom > 0]']
        ],
        phaser: [
          ['setup',  'const b = this.bullets.get(player.x, player.y);'],
          ['event',  'b.setActive(true).setVisible(true).setVelocityY(-420);'],
          ['condition', 'if (b.y < -20) b.destroy();']
        ],
        gamemaker: [
          ['event',  'var b = instance_create_layer(x, y, "Instances", obj_bullet);'],
          ['update', 'b.vspeed = -7;'],
          ['condition', 'if (y < -20) instance_destroy();']
        ]
      }
    },
    {
      id: 'state',
      label: 'State Machine',
      concepts: ['state.machine', 'state.play'],
      summary: 'Keep mutually exclusive modes (patrol, chase, hurt, idle) in one named state so behaviors cannot accidentally collide.',
      gotcha: 'Change state through a single helper/match block — scattering booleans like isChasing + isStunned + isIdle creates impossible combos.',
      snippets: {
        course: [
          ['state',  'let state = "patrol";'],
          ['condition', 'if (state === "patrol" && dist < 140) state = "chase";'],
          ['update', 'if (state === "chase") moveTowardPlayer(dt);'],
          ['state',  'if (state === "hurt") timer -= dt;']
        ],
        r2d: [
          ['state',  'enemy.fsm.set("patrol");'],
          ['condition', 'if (dist < 140) enemy.fsm.set("chase");'],
          ['update', 'enemy.fsm.on("chase", dt => moveToward(player, dt));']
        ],
        godot: [
          ['state',  'enum State { PATROL, CHASE, HURT }'],
          ['state',  'var state: State = State.PATROL'],
          ['update', 'match state:'],
          ['condition', '    State.PATROL: if dist < 140: state = State.CHASE'],
          ['update', '    State.CHASE: move_toward_player(delta)']
        ],
        unity: [
          ['state',  'enum State { Patrol, Chase, Hurt }'],
          ['state',  'State state = State.Patrol;'],
          ['update', 'switch (state) {'],
          ['condition', '  case State.Patrol: if (dist < 140f) state = State.Chase; break;'],
          ['update', '  case State.Chase: MoveTowardPlayer(); break;'],
          ['',       '}']
        ],
        pygame: [
          ['state',  'state = "patrol"'],
          ['condition', 'if state == "patrol" and dist < 140: state = "chase"'],
          ['update', 'elif state == "chase": move_toward_player(dt)']
        ],
        phaser: [
          ['state',  'this.state = "patrol";'],
          ['condition', 'if (this.state === "patrol" && dist < 140) this.state = "chase";'],
          ['update', 'if (this.state === "chase") this.chase(dt);']
        ],
        gamemaker: [
          ['state',  'enum State { PATROL, CHASE, HURT }'],
          ['state',  'state = State.PATROL;'],
          ['update', 'switch (state) {'],
          ['condition', '  case State.PATROL: if (dist < 140) state = State.CHASE; break;'],
          ['update', '  case State.CHASE: chase_player(); break;'],
          ['',       '}']
        ]
      }
    },
    {
      id: 'tile',
      label: 'Tile Grid Lookup',
      concepts: ['tile.data', 'tile.paint', 'col.solid'],
      summary: 'Store a level as a 2D array of integers or characters, then convert world pixels (x, y) into grid indices (col, row).',
      gotcha: 'Always clamp or bounds-check col/row before reading the grid so checking just outside the level edge does not crash.',
      snippets: {
        course: [
          ['setup',  'const TILE = 32;'],
          ['setup',  'const map = [[1,1,1],[1,0,1],[1,1,1]];'],
          ['condition', 'const col = Math.floor(x / TILE);'],
          ['condition', 'const row = Math.floor(y / TILE);'],
          ['condition', 'const solid = map[row]?.[col] === 1;']
        ],
        r2d: [
          ['setup',  'const tile = map.tileAt(x, y);'],
          ['condition', 'if (tile && tile.solid) blockMovement();']
        ],
        godot: [
          ['condition', 'var cell: Vector2i = tilemap.local_to_map(pos)'],
          ['condition', 'var data := tilemap.get_cell_tile_data(cell)'],
          ['condition', 'var solid := data != null']
        ],
        unity: [
          ['condition', 'Vector3Int cell = tilemap.WorldToCell(pos);'],
          ['condition', 'bool solid = tilemap.HasTile(cell);']
        ],
        pygame: [
          ['setup',  'TILE = 32'],
          ['condition', 'col, row = int(x // TILE), int(y // TILE)'],
          ['condition', 'solid = grid[row][col] == 1']
        ],
        phaser: [
          ['condition', 'const tile = layer.getTileAtWorldXY(x, y);'],
          ['condition', 'const solid = Boolean(tile && tile.collides);']
        ],
        gamemaker: [
          ['condition', 'var tile = tilemap_get_at_pixel(tilemap_id, x, y);'],
          ['condition', 'var solid = tile > 0;']
        ]
      }
    },
    {
      id: 'save',
      label: 'Save & Load',
      concepts: ['ship.save'],
      summary: 'Serialize only the facts you need (best score, unlocked level, settings) into JSON so players can resume later.',
      gotcha: 'Wrap file/storage reads in safe defaults and version your save shape so missing keys never break returning players.',
      snippets: {
        course: [
          ['save',   'const data = { best: score, level: 2 };'],
          ['save',   'localStorage.setItem("save", JSON.stringify(data));'],
          ['save',   'const saved = JSON.parse(localStorage.getItem("save") || "{}");']
        ],
        r2d: [
          ['save',   'store.save("progress", { best: score, level: 2 });'],
          ['save',   'const saved = store.load("progress", { best: 0, level: 1 });']
        ],
        godot: [
          ['save',   'var f := FileAccess.open("user://save.json", FileAccess.WRITE)'],
          ['save',   'f.store_string(JSON.stringify({ "best": score, "level": 2 }))'],
          ['save',   'var data = JSON.parse_string(FileAccess.get_file_as_string("user://save.json"))']
        ],
        unity: [
          ['save',   'string json = JsonUtility.ToJson(saveData);'],
          ['save',   'File.WriteAllText(path, json);'],
          ['save',   'SaveData loaded = JsonUtility.FromJson<SaveData>(File.ReadAllText(path));']
        ],
        pygame: [
          ['save',   'import json, pathlib'],
          ['save',   'pathlib.Path("save.json").write_text(json.dumps({"best": score}))'],
          ['save',   'data = json.loads(pathlib.Path("save.json").read_text())']
        ],
        phaser: [
          ['save',   'localStorage.setItem("game-save", JSON.stringify({ best: score }));'],
          ['save',   'const data = JSON.parse(localStorage.getItem("game-save") || "{}");']
        ],
        gamemaker: [
          ['save',   'var s = json_stringify({ best: global.score });'],
          ['save',   'var f = file_text_open_write("save.json"); file_text_write_string(f, s); file_text_close(f);']
        ]
      }
    }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function engineById(id) {
    for (var i = 0; i < ENGINES.length; i++) if (ENGINES[i].id === id) return ENGINES[i];
    return ENGINES[0];
  }

  function patternById(id) {
    for (var i = 0; i < PATTERNS.length; i++) if (PATTERNS[i].id === id) return PATTERNS[i];
    return PATTERNS[0];
  }

  function snippetText(rows) {
    return (rows || []).map(function (r) { return r[1]; }).join('\n');
  }

  function mount(host) {
    if (!host) return;
    var state = {
      patternId: 'loop',
      fromId: 'course',
      toId: 'godot',
      activeRole: 'update',
      mode: 'compare',
      quizScore: 0,
      quizTotal: 0,
      quizAnswered: false,
      concepts: []
    };

    try {
      var saved = JSON.parse(localStorage.getItem('classroomos:rosetta-studio:v1') || 'null');
      if (saved) {
        if (saved.fromId && engineById(saved.fromId).id === saved.fromId) state.fromId = saved.fromId;
        if (saved.toId && engineById(saved.toId).id === saved.toId) state.toId = saved.toId;
      }
    } catch (e) {}

    function persist() {
      try {
        localStorage.setItem('classroomos:rosetta-studio:v1', JSON.stringify({
          fromId: state.fromId,
          toId: state.toId
        }));
      } catch (e) {}
    }

    function syncTableSelection() {
      if (window.ToolRosetta && window.ToolRosetta.setSelected && state.data) {
        var now = window.ToolRosetta.getSelected(state.data, 'game').slice();
        [state.fromId, state.toId].forEach(function (id) {
          if (now.indexOf(id) === -1) now.push(id);
        });
        window.ToolRosetta.setSelected(state.data, 'game', now);
      }
    }

    host.textContent = '';

    var studio = host.closest('[data-creation-app]') || host;
    var primary = host;

    // Top bar
    var top = el('div', 'tr-studio-top');
    var brand = el('div', 'tr-studio-brand');
    brand.appendChild(el('p', 'tr-eyebrow', 'Game Design & Development · Interactive Reference'));
    brand.appendChild(el('h1', 'tr-studio-title', 'Tool Rosetta: One Idea, Every Engine'));
    top.appendChild(brand);

    var actions = el('div', 'tr-studio-actions');
    var btnCompare = el('button', 'tr-mode-btn', 'Compare Code');
    btnCompare.type = 'button';
    btnCompare.setAttribute('aria-pressed', 'true');
    var btnQuiz = el('button', 'tr-mode-btn', 'Spot the Equivalent');
    btnQuiz.type = 'button';
    btnQuiz.setAttribute('aria-pressed', 'false');
    actions.appendChild(btnCompare);
    actions.appendChild(btnQuiz);
    top.appendChild(actions);
    primary.appendChild(top);

    // Pattern tabs
    var tabs = el('div', 'tr-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Game development patterns');
    PATTERNS.forEach(function (p) {
      var b = el('button', 'tr-tab', p.label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.dataset.pattern = p.id;
      b.setAttribute('aria-selected', p.id === state.patternId ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.patternId = p.id;
        state.quizAnswered = false;
        var firstRole = (patternById(p.id).snippets[state.fromId] || []).find(function (r) { return r[0]; });
        state.activeRole = firstRole ? firstRole[0] : 'update';
        render();
      });
      tabs.appendChild(b);
    });
    primary.appendChild(tabs);

    // Controls row: From / Swap / To / Quick Search
    var controls = el('div', 'tr-controls');
    function makePicker(labelText, value, onChange) {
      var wrap = el('label', 'tr-picker');
      wrap.appendChild(document.createTextNode(labelText));
      var sel = el('select', 'tr-select');
      ENGINES.forEach(function (en) {
        var opt = el('option', null, en.name);
        opt.value = en.id;
        if (en.id === value) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener('change', function () { onChange(sel.value); });
      wrap.appendChild(sel);
      return { wrap: wrap, sel: sel };
    }

    var fromPicker = makePicker('From', state.fromId, function (val) {
      state.fromId = val;
      if (state.toId === val) state.toId = val === 'godot' ? 'unity' : 'godot';
      state.quizAnswered = false;
      persist();
      syncTableSelection();
      render();
    });
    var swapBtn = el('button', 'tr-lang-swap', '⇄');
    swapBtn.type = 'button';
    swapBtn.title = 'Swap engines';
    swapBtn.setAttribute('aria-label', 'Swap source and target engines');
    swapBtn.addEventListener('click', function () {
      var tmp = state.fromId;
      state.fromId = state.toId;
      state.toId = tmp;
      state.quizAnswered = false;
      persist();
      render();
    });
    var toPicker = makePicker('To', state.toId, function (val) {
      state.toId = val;
      if (state.fromId === val) state.fromId = val === 'course' ? 'godot' : 'course';
      state.quizAnswered = false;
      persist();
      syncTableSelection();
      render();
    });

    // Quick search across all 96 concepts
    var searchWrap = el('div', 'tr-quick-search-wrap');
    var searchInput = el('input', 'tr-quick-search');
    searchInput.type = 'search';
    searchInput.placeholder = 'Jump to any of 96 concepts…';
    searchInput.setAttribute('aria-label', 'Jump to any Tool Rosetta concept');
    var searchPop = el('div', 'tr-search-pop');
    searchPop.hidden = true;
    searchWrap.appendChild(searchInput);
    searchWrap.appendChild(searchPop);

    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim().toLowerCase();
      searchPop.textContent = '';
      if (!q || !state.concepts.length) {
        searchPop.hidden = true;
        return;
      }
      var hits = state.concepts.filter(function (c) {
        var vals = [c.idea, c.what, c.topic].concat(Object.keys(c.cells || {}).map(function (k) { return c.cells[k]; }));
        return vals.join(' ').toLowerCase().indexOf(q) !== -1;
      }).slice(0, 8);
      if (!hits.length) {
        var empty = el('div', 'tr-search-hit', 'No matching concept found.');
        empty.style.cursor = 'default';
        searchPop.appendChild(empty);
      } else {
        hits.forEach(function (c) {
          var b = el('button', 'tr-search-hit');
          b.type = 'button';
          b.appendChild(el('strong', null, c.idea));
          b.appendChild(el('small', null, c.family.toUpperCase() + ' · ' + c.topic + (c.what ? ' — ' + c.what : '')));
          b.addEventListener('click', function () {
            searchPop.hidden = true;
            searchInput.value = '';
            var target = document.getElementById('rosetta-' + c.id);
            if (target) {
              target.scrollIntoView({ behavior: 'smooth', block: 'center' });
              if (history.replaceState) history.replaceState(null, '', '#rosetta-' + c.id);
            } else {
              var sec = document.getElementById({ model: 'modeling', image: 'images' }[c.family] || 'engines');
              if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          });
          searchPop.appendChild(b);
        });
      }
      searchPop.hidden = false;
    });
    document.addEventListener('click', function (e) {
      if (!searchWrap.contains(e.target)) searchPop.hidden = true;
    });

    controls.appendChild(fromPicker.wrap);
    controls.appendChild(swapBtn);
    controls.appendChild(toPicker.wrap);
    controls.appendChild(searchWrap);
    primary.appendChild(controls);

    // Side-by-side compare container
    var compare = el('div', 'tr-compare');
    function makePane(side) {
      var pane = el('section', 'tr-pane');
      var head = el('div', 'tr-pane-head');
      var title = el('div', 'tr-pane-title');
      var nameEl = el('strong', null, '');
      var langEl = el('span', 'tr-pane-lang', '');
      title.appendChild(nameEl);
      title.appendChild(langEl);
      var copyBtn = el('button', 'tr-copy-btn', 'Copy');
      copyBtn.type = 'button';
      copyBtn.addEventListener('click', function () {
        var engId = side === 'from' ? state.fromId : state.toId;
        var text = snippetText(patternById(state.patternId).snippets[engId]);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            copyBtn.textContent = 'Copied';
            setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1200);
          });
        }
      });
      head.appendChild(title);
      head.appendChild(copyBtn);
      var list = el('div', 'tr-code-list');
      list.setAttribute('role', 'region');
      pane.appendChild(head);
      pane.appendChild(list);
      return { pane: pane, nameEl: nameEl, langEl: langEl, list: list };
    }
    var fromPane = makePane('from');
    var toPane = makePane('to');
    compare.appendChild(fromPane.pane);
    compare.appendChild(toPane.pane);
    primary.appendChild(compare);

    // Explanation + role filter pills
    var explain = el('div', 'tr-explain');
    var explainCopy = el('div', 'tr-explain-copy');
    var rolePills = el('div', 'tr-role-pills');
    explain.appendChild(explainCopy);
    explain.appendChild(rolePills);
    primary.appendChild(explain);

    // Gotcha line
    var gotchaLine = el('div', 'tr-gotcha-line');
    primary.appendChild(gotchaLine);

    // Quiz pane
    var quizBox = el('div', 'tr-quiz');
    quizBox.hidden = true;
    primary.appendChild(quizBox);

    function renderCodePane(paneObj, engId, pattern) {
      var eng = engineById(engId);
      paneObj.nameEl.textContent = eng.name;
      paneObj.langEl.textContent = eng.lang;
      paneObj.list.setAttribute('aria-label', eng.name + ' code for ' + pattern.label);
      paneObj.list.textContent = '';
      var rows = pattern.snippets[engId] || [];
      rows.forEach(function (pair, idx) {
        var role = pair[0];
        var code = pair[1];
        var line = el('div', 'tr-code-line');
        line.dataset.role = role;
        if (role && role === state.activeRole) {
          line.classList.add('is-active', 'is-role-' + role);
        }
        line.appendChild(el('span', 'tr-line-num', String(idx + 1)));
        var codeSpan = el('code', null, code);
        line.appendChild(codeSpan);
        if (role && ROLES[role]) {
          line.appendChild(el('span', 'tr-line-tag', ROLES[role].label));
          line.tabIndex = 0;
          line.setAttribute('role', 'button');
          line.setAttribute('aria-label', 'Highlight ' + ROLES[role].label + ' lines across both engines');
          var activate = function () {
            state.activeRole = role;
            renderHighlights(pattern);
          };
          line.addEventListener('click', activate);
          line.addEventListener('mouseenter', function () {
            if (state.mode === 'compare') {
              state.activeRole = role;
              renderHighlights(pattern);
            }
          });
          line.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              activate();
            }
          });
        }
        paneObj.list.appendChild(line);
      });
    }

    function renderHighlights(pattern) {
      studio.querySelectorAll('.tr-code-line').forEach(function (line) {
        var r = line.dataset.role;
        line.className = 'tr-code-line';
        if (r && r === state.activeRole) {
          line.classList.add('is-active', 'is-role-' + r);
        }
      });
      rolePills.querySelectorAll('.tr-role-pill').forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.role === state.activeRole ? 'true' : 'false');
      });
      var info = ROLES[state.activeRole];
      explainCopy.textContent = '';
      if (info) {
        explainCopy.appendChild(el('strong', null, info.label + ':'));
        explainCopy.appendChild(document.createTextNode(' ' + info.hint + ' — ' + pattern.summary));
      } else {
        explainCopy.appendChild(document.createTextNode(pattern.summary));
      }
    }

    function renderQuiz(pattern) {
      quizBox.textContent = '';
      var fromEng = engineById(state.fromId);
      var toEng = engineById(state.toId);
      var fromRows = (pattern.snippets[state.fromId] || []).filter(function (r) { return r[0]; });
      var src = fromRows[Math.min(1, fromRows.length - 1)] || fromRows[0];
      if (!src) return;
      var targetRole = src[0];
      var matchRow = (pattern.snippets[state.toId] || []).find(function (r) { return r[0] === targetRole; })
        || (pattern.snippets[state.toId] || []).find(function (r) { return r[0]; });
      if (!matchRow) return;

      var distractors = [];
      PATTERNS.forEach(function (p) {
        if (p.id === pattern.id) return;
        (p.snippets[state.toId] || []).forEach(function (r) {
          if (r[0] && r[1] !== matchRow[1] && distractors.indexOf(r[1]) === -1) {
            distractors.push(r[1]);
          }
        });
      });
      // Deterministic-feeling pick based on pattern + engine pair so layout is stable
      var seed = (pattern.id.length * 7 + state.toId.length * 3) % Math.max(1, distractors.length);
      var choices = [matchRow[1]];
      for (var i = 0; i < distractors.length && choices.length < 4; i++) {
        choices.push(distractors[(seed + i * 3) % distractors.length]);
      }
      choices.sort();

      var prompt = el('p', 'tr-quiz-prompt',
        'In ' + fromEng.name + ' (' + (ROLES[targetRole] ? ROLES[targetRole].label : targetRole) + '), you see:');
      quizBox.appendChild(prompt);
      quizBox.appendChild(el('pre', 'tr-quiz-source', src[1].trim()));
      quizBox.appendChild(el('p', 'tr-quiz-prompt', 'Which line does the same job in ' + toEng.name + '?'));

      var opts = el('div', 'tr-quiz-options');
      var feedback = el('span', null, 'Score: ' + state.quizScore + ' / ' + state.quizTotal);

      choices.forEach(function (txt) {
        var b = el('button', 'tr-quiz-opt', txt.trim());
        b.type = 'button';
        b.addEventListener('click', function () {
          if (state.quizAnswered) return;
          state.quizAnswered = true;
          state.quizTotal += 1;
          var ok = txt === matchRow[1];
          if (ok) state.quizScore += 1;
          b.classList.add(ok ? 'is-correct' : 'is-wrong');
          if (!ok) {
            opts.querySelectorAll('.tr-quiz-opt').forEach(function (other) {
              if (other.textContent === matchRow[1].trim()) other.classList.add('is-correct');
            });
          }
          feedback.textContent = (ok ? 'Exact match! ' : 'Not quite — highlighted in green. ')
            + 'Score: ' + state.quizScore + ' / ' + state.quizTotal;
        });
        opts.appendChild(b);
      });
      quizBox.appendChild(opts);

      var foot = el('div', 'tr-quiz-foot');
      foot.appendChild(feedback);
      var nextBtn = el('button', 'tr-btn', 'Next pattern →');
      nextBtn.type = 'button';
      nextBtn.addEventListener('click', function () {
        var idx = PATTERNS.findIndex(function (p) { return p.id === state.patternId; });
        state.patternId = PATTERNS[(idx + 1) % PATTERNS.length].id;
        state.quizAnswered = false;
        render();
      });
      foot.appendChild(nextBtn);
      quizBox.appendChild(foot);
    }

    function render() {
      var pattern = patternById(state.patternId);
      fromPicker.sel.value = state.fromId;
      toPicker.sel.value = state.toId;

      tabs.querySelectorAll('.tr-tab').forEach(function (t) {
        t.setAttribute('aria-selected', t.dataset.pattern === state.patternId ? 'true' : 'false');
      });

      btnCompare.setAttribute('aria-pressed', state.mode === 'compare' ? 'true' : 'false');
      btnQuiz.setAttribute('aria-pressed', state.mode === 'quiz' ? 'true' : 'false');

      var isQuiz = state.mode === 'quiz';
      compare.hidden = isQuiz;
      explain.hidden = isQuiz;
      quizBox.hidden = !isQuiz;

      if (isQuiz) {
        renderQuiz(pattern);
      } else {
        renderCodePane(fromPane, state.fromId, pattern);
        renderCodePane(toPane, state.toId, pattern);
        var rolesPresent = [];
        (pattern.snippets[state.fromId] || []).concat(pattern.snippets[state.toId] || []).forEach(function (r) {
          if (r[0] && ROLES[r[0]] && rolesPresent.indexOf(r[0]) === -1) rolesPresent.push(r[0]);
        });
        if (rolesPresent.indexOf(state.activeRole) === -1) state.activeRole = rolesPresent[0] || '';
        rolePills.textContent = '';
        rolesPresent.forEach(function (r) {
          var pill = el('button', 'tr-role-pill', ROLES[r].label);
          pill.type = 'button';
          pill.dataset.role = r;
          pill.setAttribute('aria-pressed', r === state.activeRole ? 'true' : 'false');
          pill.addEventListener('click', function () {
            state.activeRole = r;
            renderHighlights(pattern);
          });
          rolePills.appendChild(pill);
        });
        renderHighlights(pattern);
      }

      gotchaLine.textContent = '';
      gotchaLine.appendChild(el('b', null, 'Watch out: '));
      gotchaLine.appendChild(document.createTextNode(pattern.gotcha));
    }

    btnCompare.addEventListener('click', function () {
      state.mode = 'compare';
      render();
    });
    btnQuiz.addEventListener('click', function () {
      state.mode = 'quiz';
      state.quizAnswered = false;
      render();
    });

    render();

    if (window.ToolRosetta && window.ToolRosetta.load) {
      window.ToolRosetta.load().then(function (data) {
        state.data = data;
        state.concepts = data.concepts || [];
        searchInput.placeholder = 'Jump to any of ' + state.concepts.length + ' concepts…';
      }).catch(function () {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      mount(document.querySelector('[data-rosetta-studio]'));
    });
  } else {
    mount(document.querySelector('[data-rosetta-studio]'));
  }
})();
