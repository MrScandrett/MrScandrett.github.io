# Subject spines: gaps in Physics, Computer Science and Music

Phase 2 of the site direction plan. Every subject shelf is now a spine: `scripts/build/build-subject-spines.mjs`
reads the shelf order in `steam-lessons.html` into `data/subject-spines.json`, and `assets/js/subject-spine.js`
puts a "where this lesson fits" bar at the end of each lesson (previous / next, the chapter, the whole spine,
lessons opened in this browser). **The shelf order is the spine order**, so fixing a gap below means moving or
adding a tile on the shelf; the bar follows on the next `npm run sync:generated`. Mathematics keeps its own,
richer pathway (`data/math-pathway.json`, `docs/math-pathway-gaps.md`), which this file copies the format of.

Snapshot: 2026-12-17.

## Physics & Physical Systems (44 lessons, 6 chapters)

| Chapter | Grades | Lessons |
|---|---|---|
| Level 1 · Electric Charge & Floating | K–2 | 2 |
| Level 2 · Static Electricity | 3–5 | 1 |
| Level 3 · Classical Physics | 6–8 | 11 |
| Level 4 · Motion, Electricity & Magnetism | 9–10 | 20 |
| Level 5 · Modern & Thermal Physics | 11–12 | 7 |
| Advanced Applications · Signals & Fluids | 11–12 | 3 |

### Blocking gaps (a later lesson assumes something never taught)

| # | Gap | Lesson that assumes it | Proposed lesson (place after) | Tangible hook |
|---|---|---|---|---|
| 1 | **Heat and temperature** (filled 2026-12-21 by *Hot & Cold*, end of Level 3) | Thermodynamics, Entropy (L5) | *Hot and Cold* (end of Level 3) | Mix two virtual cups of water and predict the final temperature; particles speed up as you heat them. |
| 2 | **Circuits: current, voltage, resistance** | Coulomb's Law, AC vs DC, Faraday's Law (L4) | Put Engineering's *Ohm's Law* tile on the Physics shelf (start of L4 Electricity) | Already built; it only lives on the Engineering shelf. |
| 3 | **Work and power** | Conservation of Energy (L3), Conservation of Momentum (L4) | *Work, Power & the Joule* (after Newton's Laws) | Lift the same box fast and slow; the energy is the same, the power is not. |

### Smoothing gaps

| # | Gap | Where the jump is | Proposed fix |
|---|---|---|---|
| 4 | **Elementary physics is almost empty** | Level 2 (3–5) has one lesson. | *Pushes, Pulls & Magnets* and *Light & Shadows* for 3–5; *Wright Brothers* (catalog 3–8) could move here. |
| 5 | **Waves sit in two places** | Point Wave and Types of Waves are in L3; Pendulum and Huygens in L4. | Keep one waves run: Pendulum → Point Wave → Types of Waves → Huygens. |
| 6 | **Vectors come after motion in 2D** | Kinematics and Newton's Laws (L3) precede Vectors (L4). | Fine for 1D at 6–8; make 3D Motion name Vectors as its prerequisite. |
| 7 | **Light and optics** | No optics on the Physics shelf (Optics and the prism sit on Design shelves). | Cross-list *Optics* and *Dispersive Prism* at L4. |

## Computer Science (29 lessons, 7 chapters)

| Chapter | Grades | Lessons |
|---|---|---|
| Start here (pathway hub, Code with AI) | — | 2 |
| Level 1 · Computer Parts, Files & Logic | K–2 | 4 |
| OfficeOS · Productivity | 3–12 | 4 |
| Level 2 · Python Foundations | 3–5 | 2 |
| Level 3 · Algorithms & Systems | 6–8 | 9 |
| Level 3 · Pioneers & Lab Guides | — | 5 |
| Level 4 · Strategy Games & Graphs | 9–10 | 3 |

Game builders, the web, AI and robotics have their own shelves; this spine is the computing core.

### Blocking gaps

| # | Gap | Lesson that assumes it | Proposed lesson (place after) | Tangible hook |
|---|---|---|---|---|
| 1 | **Variables, loops and functions after Python Foundations** | Sorting Algorithms, State Machines, Pathfinding (L3) read code with loops and functions. | *Loops & Functions Workshop* (end of Level 2) | Draw a spiral with three lines of code, then fold it into a function. |
| 2 | **Data structures: lists, stacks, queues, graphs** | Pathfinding (queues), Minimum Spanning Tree (graphs) | *Lists, Stacks & Queues* (start of Level 3) and *Graphs: Dots and Lines* (before Pathfinding) | A cafeteria line and a stack of trays, then a map of the school as a graph. |

### Smoothing gaps

| # | Gap | Where the jump is | Proposed fix |
|---|---|---|---|
| 3 | **There is no Level 5 (11–12)** | The capstone chapter has no lesson tiles. | Recursion, complexity (big-O by stopwatch), cryptography (move the Enigma lesson here if it fits). |
| 4 | **Level 4 is three lessons, two of them chess** | Strategy Games & Graphs | Add the data-structures lessons above; move Minimum Spanning Tree after *Graphs*. |
| 5 | **OfficeOS sits between Level 1 and Level 2** | Productivity apps break the K–2 → 3–5 run. | Move OfficeOS after Level 2, or make it a side chapter at the end. |

## Music: Theory, Instruments & Sound (55 lessons, 5 chapters)

| Chapter | Grades | Lessons |
|---|---|---|
| Chapter 1 · Hearing & Vibration | K–2 | 1 |
| Chapter 2 · The Physics of Sound | 6–8 | 4 |
| Chapter 3 · Notation, Instruments & Chords | K–12 | 13 |
| Chapter 4 · Composers & Music History | 9–10 | 36 |
| Chapter 5 · Electronic Music & Signal Processing | 11–12 | 1 |

### Blocking gaps

| # | Gap | Lesson that assumes it | Proposed lesson (place after) | Tangible hook |
|---|---|---|---|---|
| 1 | **Scales, intervals and keys** | Circle of Fifths, Chord Progressions | *Scales & Intervals* (between Sheet Music Trainer and Circle of Fifths) | Build a major scale from whole and half steps on a keyboard; hear each interval. |
| 2 | **Steady beat and pitch for young students** | Chapter 3 is marked K–12 but starts with sheet-music notation. | *Beat, High & Low* (Chapter 1) | Clap along, then sort sounds high to low; no notation yet. |

### Smoothing gaps

| # | Gap | Where the jump is | Proposed fix |
|---|---|---|---|
| 3 | **Physics of sound comes before notation** | Chapter 2 (6–8) sits before the K–12 notation chapter. | Swap Chapters 2 and 3 so the spine starts with making music. |
| 4 | **Composers is 36 lessons in one chapter** | One chapter is two-thirds of the subject. | It already has era groups; consider its own path page (Composers Pathway is the hub). |
| 5 | **Electronic music is one lesson** | Chapter 5 | Put the Music Lab and songwriting / composition on the shelf here. |

## Catalog grades that disagree with the shelf

Phase 1 tightened catalog grades. These lessons now sit in a chapter whose grades don't overlap their own.
Decide per lesson whether the shelf or the catalog is right (`grades` in `data/lessons.json`):

- **Physics:** Van de Graaff Balloon and Archimedes' Principle (shelf K–2, catalog 9–12); Van de Graaff Generator
  (3–5 vs 9–12); Newton's Laws, Universal Gravitation, Point Wave, Physics of Music, Do Atoms Make Music (6–8 vs
  9–12); What Is Electricity? (9–10 vs K–8); Wright Brothers (9–10 vs 3–8).
- **Computer Science:** Anatomy of a Computer, Operating Systems & Terminal (K–2 vs 6–12); Data Lab, Python
  Foundations (3–5 vs 6–12); Liquid Engine Showcase (6–8 vs 9–12).
- **Music:** Human Ear Anatomy (K–2 vs 3–8); Physics of Music, Do Atoms Make Music (6–8 vs 9–12).
