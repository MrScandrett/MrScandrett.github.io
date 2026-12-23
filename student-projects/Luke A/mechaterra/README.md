# Mechaterra

A real-time team deathmatch prototype where mecha units fight across destructible, depth-extruded 3D-style terrain using Matter.js physics. Physics substeps and a permanent world catch-floor keep mechs from tunnelling through the bottom of the map.

## Run

Open `index.html` in a browser, or run a local static server:

```powershell
npm install
npm run dev
```

Then visit `http://localhost:5173`.

## Controls

- `A` / `D` or arrow keys: move
- `W`, space or up arrow: jump
- `Shift`: fire jetpack and glide
- Mouse: aim
- Hold left mouse: fire selected power
- `1`: Grav Well projectile
- `2`: Excavator terrain blast
- `3`: Bulwark terrain raise
- Mouse wheel: cycle powers
- Click the power cards or use `1` / `2` / `3`: select a power
- `P`, `Esc` or the pause button: pause / resume
- `M` or the speaker button: sound on / off
- Touch screens: ◀ ▶ Jump and Jet buttons; tap the battlefield to aim and fire

## Match Rules

- Two teams, four mechs per side.
- You begin as Team Alpha's lead mech; control transfers to the next surviving ally when your mech is destroyed.
- Team colors and AI difficulty are selected before each match.
- Maps generate as solid destructible terrain without tunnels or chambers.
- Each round ends when a team reaches the score target, eliminates the other side, or time expires.
- The match is best of three rounds, and every round gets freshly shaped hills.
- Excavator and Bulwark reach 560 px from your mech; aim farther and they land at the edge of that range.
- Every power adds heat. Past the red line the mech must cool down before it can fire again.

## Polish Pass

- Cached terrain collision data keeps destructible-terrain physics responsive.
- Real-time round timing remains accurate when rendering slows down.
- Combat feedback includes a custom reticle, camera shake, damage vignette, announcements, and a selectable power dock.
- The setup screen and HUD adapt to desktop and mobile viewports and honor reduced-motion preferences.

## Second Polish Pass

- Movement is frame-rate independent: walking, jumping, jet glide and blast knockback feel the same at 30, 60 or 120 fps (Matter.js 0.20 velocities are per 1/60 s step). Jumps are now a real hop instead of a few pixels.
- Aim guide: a dotted arc shows where a Grav Well will fly, and Excavator/Bulwark show their reach and footprint.
- Each team's mechs are tinted in the team colour picked on the setup screen, and face where they aim.
- Minimap, arrows to off-screen enemies, damage numbers, kill feed, heat meter, and an end-of-match summary.
- Synthesised sound effects (Web Audio, no files), remembered mute setting.
- AI keeps a fighting distance, leads its Grav Well shots, and jumps walls instead of shoving into them.
- Faster blasts: only the part of the terrain a blast touched is re-read and rebuilt, and only the visible part of the world is drawn.
- Loads the 0.2 MB WebP sprites on the class site instead of the 2 MB PNGs.

## Art Assets

- `assets/mecha-spritesheet.png`: 4 by 2 mecha robot spritesheet used for player and NPC rendering.
- `assets/mecha-animation-atlas.png`: 7 by 5 action atlas for idle, running, firing, jetpacking, and running while firing.
