---
paths:
  - "game-studio.html"
  - "assets/js/game-studio.mjs"
  - "assets/css/game-studio.css"
  - "assets/js/rosetta3d/**"
  - "tests/rosetta3d*"
  - "lessons/game-studio/**"
  - "assets/js/lessons/game-studio-*"
  - "tests/game-studio-lessons.test.mjs"
---

# Game Studio 3D

## Game Studio 3D (Rosetta 3D)

`game-studio.html` + `assets/js/game-studio.mjs` is phases 1–10 of the 3D companion to Rosetta 2D: play a character in a
level (Play), or build one (Build; `?build`, `?level=village` open it that way). **Playtest in 3D** in the Character Studio sends a humanoid-rigged GLB there through `handoff.mjs`.
Pure or nearly pure modules in `assets/js/rosetta3d/`:

- `scene.mjs`: the engine-neutral scene JSON (`classroomos-scene3d`: metres, Y up, yaw 0 faces +Z, like glTF) and its
  validator. Keep new features serialisable; engine exporters will translate this file. It drops unknown fields, so a new field
  must be added there. `testing-grounds.mjs` and `starter-levels.mjs` are the built-in levels.
- `scene-edit.mjs` (pure): every edit, as functions that return a new scene and leave untouched objects `===` (undo and
  `level-view.mjs` rely on it, so never change a scene in place). Also `PIECES` (the Add buttons), `review()` (Level check) and
  file open/save. `editor.mjs` is only the mouse, keys and panel; `level-store.mjs` keeps a student's levels in localStorage.
  Editing a built-in level makes a copy. `world.load(scene)` swaps levels in place; respawn the character after it.
- `terrain.mjs` (pure): sculpted land (`scene.terrain`, a height and paint grid in base64), `water: { level }` and `plants`. It holds
  the file format, collision (`rayLand`, `touchLand`), brushes, landscapes and planting. Every square is split along the same
  diagonal in the collision and in `land-view.mjs`; change both or feet sink. Swap land with `setLand()` in scene-edit.mjs, which
  carries whatever stands on it. `land-tools.mjs` is the brush and panel: a stroke keeps its own unrounded heights and starts from
  the level as it was. The Wilderness level is grown from `SimKit.noise` when first opened, so it is a getter in `LEVELS`.
- `physics.mjs` (pure): loose objects (`object.physics: { weight, bounce, grip }`, boxes and balls) and `scene.joints` (hinge, weld, rope,
  spring). Our own soft-step solver, not a library: contacts found once per step, six substeps, sleeping groups. `createWorld()` makes one only
  when a level has loose objects and rewrites their collision boxes in place, so rays and the character meet them where they are. The tests
  compare it with textbook answers (free fall, sliding, rolling, pendulum and spring periods, floating depth); keep them passing if you touch
  it. Joint points are world positions at the start of the level, so every edit that moves an object must move them (`carryJoints`) and every
  edit that removes one must call `mend()`. A goal with `by: <object id>` waits for that object, not the player. `world.reset()` puts it all back.
- `lighting.mjs` (pure): `scene.sky` (`time, turn, fog, fill, day`) and lamps. A lamp is any object with a `light`, so it moves, copies, falls and
  is carried like the rest. `skyAt()` gives every colour and strength at one moment and must stay smooth through a whole day (a test steps
  through it minute by minute); no `sky` means the light follows the site's day or night theme. Flames stay slow and shallow (flash safety).
- `light-view.mjs` draws it: sky dome, sun or moon, fog, and a fixed set of Three.js lights that the nearest lamps take turns in (`createSlots`
  fades them). Never add a Three.js light per lamp: changing how many there are rebuilds every material. Whatever swaps a level must call
  `lights.sync(level)` beside `levelView.sync(level)`. `lights.update()` is the only place that sets the sun, fog and background.
- `rules.mjs` (pure): game logic as data. `scene.vars` and `scene.rules` (`{ when, if, do, else, once, off }`), and the block lists `WHEN` / `IF` / `DO`
  with each block's fields, starting values and plain-English wording. The editor, the validator and the sentences are all made from those lists, so
  a new block is one entry there plus its case in `game.mjs`. A rule points at things by object id, `&Group`, `#tag` or `@it` (what set it off); `''` is
  an empty slot. Use `mapRefs()` for anything that changes ids, and `goalsOf(scene)` for goals: `scene.zones` also holds areas (`area: true`).
- `sounds.mjs`: synthesized sounds for the `sound` rule step (`SOUNDS` is the list; no audio files). `river` plays until `quiet`, and every reset is quiet
  first. The Sound button appears only in levels with a `sound` step; the switch is shared with River Crossing's board through localStorage.
- `river.mjs` + `river-props.mjs`: the River Crossing level. Models are built in code into the `props.mjs` format, so it stays plain level data. Its rules
  all test the `busy` variable and set it first, so one press gets one answer. Slides count from where a thing began. `rosetta3d.test.mjs` plays both 7-trip routes.
- A `use` prompt shows the label of the first rule whose tests pass, and hides while a rule for that thing is still running. Whoever rides a sliding part
  does not block other parts moving the same way (`world.guard`'s third argument).
- `game.mjs` (pure): runs the rules and finds reached goals. Order each step: `world.step`, `player.step`, `game.step`; restart is `world.reset()`,
  `player.respawn()`, `game.reset()`. Events are edges (arriving, not being there), all noticed before any rule acts. The world does the moving:
  `slide()` (carries riders, waits for a player in the way), `setOff()`, `world.part(id)`. `showParts()` in level-view.mjs draws what is hidden.
- `rule-editor.mjs`: the Rules and Variables cards. `GAME_PIECES` in scene-edit.mjs are pieces that bring their rules; `insert()` gives those new ids,
  shares variables by name, and adds a rule about a tag only once.
- `quest.mjs` (pure): hearts (`scene.health`), the bag (`scene.items`, twelve kinds, pictures from `ICONS`) and goals in order (`after`, `bonus`, `by: '@count'`
  with a variable). `game.mjs` plays them: a hit is ignored for `safe` seconds after the last one, falls are measured from the highest point, and with no hearts
  left the player goes to the checkpoint or the level restarts. A checkpoint is only a rule step (`checkpoint`) that sets `player.place`. A rule may finish a goal
  before its turn. Pieces that hurt return `health: true`, which gives the level hearts. A `touch` rule's `again` repeats it while touching. An item does nothing until
  a rule has `when: { type: 'item' }`. Items are shared by name when pieces are added. `quest-editor.mjs` is the Hearts and bag card and the goal fields.
- `minds.mjs` (pure): the people in a level as data (`scene.people`). A mind is a state machine: `states` with a `do` from `ACTS` and `exits` from
  `EXITS`; `talk` is lines and answers carrying the same IF / DO blocks as rules. A new act or exit is one entry there plus its case in
  `people.mjs`. `PEOPLE_PIECES` are the ready-made ones. A rule names a person's state as `person/state`; anything that walks every rule block must
  use `scripts(scene)`, which includes conversations, and `mapPerson()` when ids change.
- `people.mjs` (pure): runs them: sense, think, act, each with its own `createCharacter(..., { home, hands: false })`. `world.near` makes people solid to each
  other. All of them share a fixed amount of path-finding a step (`WORK`), so a search may take several steps.
- `nav.mjs` (pure): A* over 40 cm squares that asks the world what the controller asks (step, slope, headroom), several floors to a square.
  Whatever opens or shuts a way must raise `world.version`. Walkers don't jump, swim or ride. Nothing here may use `Math.random()`: levels replay the same.
- `crowd-view.mjs` draws them (the dummy, dressed by bone) with speech signs. `person-editor.mjs` is the Selected panel for a person; a stop is
  `person@2` to the editor. `panel-edits.mjs`: every field's edit goes through `later()`, or a click straight after typing is lost.
- `controller.mjs`: the capsule character controller. The capsule floats at knee height and down-rays find the floor, which
  is what climbs stairs; faces steeper than `maxSlope` push sideways only. Settings are heights and speeds, never raw forces.
  Objects with `motion` carry riders: call `world.step(dt)` before `player.step(dt)`. Nothing handles being crushed, so
  movers reach down to the ground and stop at least 1 m short of walls. Crouch stands up only with headroom.
- `camera.mjs`: the five cameras (`MODES`: follow, shoulder, first, side, top) and their wall avoidance.
- `animation-graph.mjs` (pure): which clips play, their weights (always summing to 1) and times. Idle, walk and run mix by speed
  on one stride `phase`; `pace` (foot travel) stops skating and `lead` lines the feet up. Change playback here, not in the mixer.
- `character.mjs`: loads any GLB (packed data only, never outside URLs), finds clips by name into `SLOTS` or takes the student's
  choice (`setSlots`), strips root motion, measures pace and lead, then writes the graph's weights and times to the mixer. After it
  come the hand-made bends (crouch, landing) and `foot-ik.mjs` (each foot reaches the ground under it); both are undone next frame.
  Missing walk/run/jump clips are made only for rigs whose bones carry `userData.canonical`.

`node --test tests/rosetta3d.test.mjs` steers a character through every station, so run it after moving a block or touching
the controller; a new station or starter-level goal needs a route there (Market Town and Ember Keep have their own tests, played from start to finish). Later phases: engine export, publishing.

## The Game Studio 3D pathway (lessons)

`lessons/game-studio/` is the main 3D game course: a pathway page and eight lessons that build Signal Run. It teaches rules, not typed code.

- Use the words on the editor's own buttons and menus. When a panel, block or piece is renamed, search these lessons for the old name.
- Rules shown as data go in `<code data-engine-rules>`, people's states in `<code data-engine-states>`. `tests/game-studio-lessons.test.mjs`
  runs them through the engine's validator, so a wrong block name fails the test.
- `<studio-game level="gatehouse">` (`assets/js/studio-game.mjs`) puts a playable level in a page. The labs in lessons 3 to 6
  draw on `game-studio-stage.mjs`: the engine's own world, level view, lights and figures at 1 unit = 1 m, with labels on a flat canvas above.
  Movement and feedback also use the engine's controller, camera and slides. The guard lab and the runner keep their own simple rules in
  `*-lab.js` and only draw through `*-view.mjs`. A new lab uses that stage, not a flat drawing. Numbers and state names must match the engine.
- Screenshots live in `assets/images/lessons/game-studio/`. Retake the ones that show a panel you change.
- The storage keys still say `godot` (`classroomos-godot-pathway` and others) so students keep their progress. Don't rename them.
