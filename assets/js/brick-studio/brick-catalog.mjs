/* brick-catalog.mjs — LEGO System-compatible part definitions, colors, and starter kits.
 *
 * Pure DOM-free data module so both the browser studio and `node --test` can share
 * exact dimensions and catalog metadata.
 *
 * Standard interlocking brick geometry (published tolerances):
 *   Stud pitch = 8.0 mm
 *   Plate height = 3.2 mm (1 brick = 3 plates = 9.6 mm)
 *   Per-side wall clearance = 0.1 mm (e.g. a 2x4 brick is 15.8 mm x 31.8 mm)
 *   Stud = 4.8 mm diameter x 1.7 mm height
 *   Underside tube = 6.51 mm OD / 4.8 mm ID
 *
 * "LEGO" is a trademark of the LEGO Group. ClassroomOS parts are sized to be
 * LEGO System-compatible and carry no official branding.
 */

export const SYSTEM_SPECS = Object.freeze({
  studPitch: 8.0,
  plateHeight: 3.2,
  brickHeight: 9.6,
  wallClearance: 0.1,
  studDiameter: 4.8,
  studHeight: 1.7,
  wallThickness: 1.5,
  roofThickness: 1.2,
  tubeOuterDiameter: 6.51,
  tubeInnerDiameter: 4.8,
  pinHoleDiameter: 4.8,
  gridSize: { x: 16, z: 16 },
});

export const GRID_PRESETS = Object.freeze([12, 16, 24]);

export const CATEGORIES = Object.freeze([
  { id: 'all', label: 'All' },
  { id: 'bricks', label: 'Bricks' },
  { id: 'plates', label: 'Plates' },
  { id: 'tiles', label: 'Tiles' },
  { id: 'slopes', label: 'Slopes' },
  { id: 'special', label: 'Special' },
]);

export const COLORS = Object.freeze([
  { id: 'red', name: 'Bright Red', hex: '#c91a09', darkText: false, group: 'solid' },
  { id: 'blue', name: 'Bright Blue', hex: '#0055bf', darkText: false, group: 'solid' },
  { id: 'yellow', name: 'Bright Yellow', hex: '#f2cd37', darkText: true, group: 'solid' },
  { id: 'green', name: 'Dark Green', hex: '#237841', darkText: false, group: 'solid' },
  { id: 'orange', name: 'Orange', hex: '#fe8a18', darkText: true, group: 'solid' },
  { id: 'white', name: 'White', hex: '#f4f4f4', darkText: true, group: 'solid' },
  { id: 'lbg', name: 'Light Bluish Gray', hex: '#a0a5a9', darkText: true, group: 'solid' },
  { id: 'dbg', name: 'Dark Bluish Gray', hex: '#6c6e68', darkText: false, group: 'solid' },
  { id: 'black', name: 'Black', hex: '#1b2a34', darkText: false, group: 'solid' },
  { id: 'tan', name: 'Tan', hex: '#e4cd9e', darkText: true, group: 'solid' },
  { id: 'brown', name: 'Reddish Brown', hex: '#582a12', darkText: false, group: 'solid' },
  { id: 'lime', name: 'Lime Green', hex: '#bbe90b', darkText: true, group: 'solid' },
  { id: 'azure', name: 'Medium Azure', hex: '#36aebf', darkText: true, group: 'solid' },
  { id: 'purple', name: 'Dark Purple', hex: '#6b3296', darkText: false, group: 'solid' },
  { id: 'coral', name: 'Coral', hex: '#ff6d77', darkText: true, group: 'solid' },
  { id: 'sandGreen', name: 'Sand Green', hex: '#708e7c', darkText: true, group: 'solid' },
  { id: 'darkTan', name: 'Dark Tan', hex: '#958a73', darkText: true, group: 'solid' },
  { id: 'darkBlue', name: 'Dark Blue', hex: '#143044', darkText: false, group: 'solid' },
  { id: 'darkRed', name: 'Dark Red', hex: '#720e0f', darkText: false, group: 'solid' },
  { id: 'transBlue', name: 'Trans-Light Blue', hex: '#7ec8e3', darkText: true, transparent: true, opacity: 0.72, group: 'translucent' },
  { id: 'transYellow', name: 'Trans-Yellow', hex: '#f5cd2f', darkText: true, transparent: true, opacity: 0.72, group: 'translucent' },
  { id: 'transClear', name: 'Trans-Clear', hex: '#e2f1f8', darkText: true, transparent: true, opacity: 0.52, group: 'translucent' },
  { id: 'transOrange', name: 'Trans-Orange', hex: '#f08f1c', darkText: true, transparent: true, opacity: 0.72, group: 'translucent' },
  { id: 'gold', name: 'Warm Gold', hex: '#dba11c', darkText: true, metallic: true, group: 'metallic' },
  { id: 'silver', name: 'Flat Silver', hex: '#aeb8c2', darkText: true, metallic: true, group: 'metallic' },
  { id: 'copper', name: 'Metallic Copper', hex: '#b86f43', darkText: false, metallic: true, group: 'metallic' },
]);

export const COLOR_MAP = Object.freeze(Object.fromEntries(COLORS.map((c) => [c.id, c])));

/* Wedge plates: a W×D plate with one long straight edge and a diagonal cut that
 * runs from a 1-stud tip (z = 0) out to the full width at the wide end (z = D).
 * `outline` is the top-view polygon in local stud units; `cells` (grid occupancy)
 * keep any stud cell whose centre lies inside the cut, and `studCells` keep the
 * cells whose stud clears the diagonal edge. Left wedges mirror right wedges in X. */
function wedgeGeometry(W, D, side) {
  const tip = 1;
  const cutX = (z) => tip + ((W - tip) * z) / D;
  const cells = [];
  const studCells = [];
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const edge = cutX(j + 0.5);
      if (i + 0.5 < edge) cells.push([i, j]);
      if (i + 0.65 <= edge) studCells.push([i, j]);
    }
  }
  let outline = [[0, 0], [tip, 0], [W, D], [0, D]];
  const mirror = ([x, z]) => [W - x, z];
  const mirrorCell = ([i, j]) => [W - 1 - i, j];
  if (side === 'left') {
    outline = outline.map(mirror).reverse();
    return { outline, cells: cells.map(mirrorCell), studCells: studCells.map(mirrorCell) };
  }
  return { outline, cells, studCells };
}

export const PARTS = Object.freeze([
  // Standard Bricks (3 plates = 9.6 mm tall)
  { id: 'brick-1x1', code: '3005', name: 'Brick 1×1', category: 'bricks', studsX: 1, studsZ: 1, plates: 3, shape: 'rect', hasStuds: true, massG: 0.44, description: 'Single-stud pillar brick for corners and accents.' },
  { id: 'brick-1x2', code: '3004', name: 'Brick 1×2', category: 'bricks', studsX: 2, studsZ: 1, plates: 3, shape: 'rect', hasStuds: true, massG: 0.82, description: 'Core masonry brick for interlocking running bond.' },
  { id: 'brick-1x3', code: '3622', name: 'Brick 1×3', category: 'bricks', studsX: 3, studsZ: 1, plates: 3, shape: 'rect', hasStuds: true, massG: 1.22, description: 'Odd-length wall brick for centering openings.' },
  { id: 'brick-1x4', code: '3010', name: 'Brick 1×4', category: 'bricks', studsX: 4, studsZ: 1, plates: 3, shape: 'rect', hasStuds: true, massG: 1.58, description: 'Long wall brick for clean straight spans.' },
  { id: 'brick-1x6', code: '3009', name: 'Brick 1×6', category: 'bricks', studsX: 6, studsZ: 1, plates: 3, shape: 'rect', hasStuds: true, massG: 2.34, description: 'Structural beam brick for bridging wide walls.' },
  { id: 'brick-2x2', code: '3003', name: 'Brick 2×2', category: 'bricks', studsX: 2, studsZ: 2, plates: 3, shape: 'rect', hasStuds: true, massG: 1.15, description: 'Square column brick with central coupling tube.' },
  { id: 'brick-2x3', code: '3002', name: 'Brick 2×3', category: 'bricks', studsX: 3, studsZ: 2, plates: 3, shape: 'rect', hasStuds: true, massG: 1.72, description: 'Medium two-stud-wide structural block.' },
  { id: 'brick-2x4', code: '3001', name: 'Brick 2×4', category: 'bricks', studsX: 4, studsZ: 2, plates: 3, shape: 'rect', hasStuds: true, massG: 2.32, description: 'Iconic 8-stud interlocking brick with three tubes.' },
  { id: 'brick-2x6', code: '2456', name: 'Brick 2×6', category: 'bricks', studsX: 6, studsZ: 2, plates: 3, shape: 'rect', hasStuds: true, massG: 3.45, description: 'Heavy girder brick for bases and hulls.' },
  { id: 'corner-2x2', code: '2357', name: 'Corner Brick 2×2', category: 'bricks', studsX: 2, studsZ: 2, plates: 3, shape: 'corner', cells: [[0, 0], [1, 0], [0, 1]], hasStuds: true, massG: 0.96, description: 'L-shaped brick that locks two walls at 90 degrees.' },

  // Plates (1 plate = 3.2 mm tall)
  { id: 'plate-1x1', code: '3024', name: 'Plate 1×1', category: 'plates', studsX: 1, studsZ: 1, plates: 1, shape: 'rect', hasStuds: true, massG: 0.18, description: 'Thin 1/3-height spacer and micro-detail plate.' },
  { id: 'plate-1x2', code: '3023', name: 'Plate 1×2', category: 'plates', studsX: 2, studsZ: 1, plates: 1, shape: 'rect', hasStuds: true, massG: 0.34, description: 'Two-stud tie plate for locking adjacent bricks.' },
  { id: 'plate-1x3', code: '3623', name: 'Plate 1×3', category: 'plates', studsX: 3, studsZ: 1, plates: 1, shape: 'rect', hasStuds: true, massG: 0.50, description: 'Three-stud trim plate and offset tie bar.' },
  { id: 'plate-1x4', code: '3710', name: 'Plate 1×4', category: 'plates', studsX: 4, studsZ: 1, plates: 1, shape: 'rect', hasStuds: true, massG: 0.65, description: 'Long trim plate and structural strap.' },
  { id: 'plate-1x6', code: '3666', name: 'Plate 1×6', category: 'plates', studsX: 6, studsZ: 1, plates: 1, shape: 'rect', hasStuds: true, massG: 0.98, description: 'Long 6-stud structural tie strap and trim bar.' },
  { id: 'plate-2x2', code: '3022', name: 'Plate 2×2', category: 'plates', studsX: 2, studsZ: 2, plates: 1, shape: 'rect', hasStuds: true, massG: 0.48, description: 'Square platform and cap plate.' },
  { id: 'plate-2x3', code: '3021', name: 'Plate 2×3', category: 'plates', studsX: 3, studsZ: 2, plates: 1, shape: 'rect', hasStuds: true, massG: 0.72, description: 'Medium two-stud-wide baseplate and wing mount.' },
  { id: 'plate-2x4', code: '3020', name: 'Plate 2×4', category: 'plates', studsX: 4, studsZ: 2, plates: 1, shape: 'rect', hasStuds: true, massG: 0.95, description: 'Versatile sub-assembly baseplate.' },
  { id: 'plate-2x6', code: '3795', name: 'Plate 2×6', category: 'plates', studsX: 6, studsZ: 2, plates: 1, shape: 'rect', hasStuds: true, massG: 1.42, description: 'Six-stud chassis and wing spar plate.' },
  { id: 'plate-2x8', code: '3034', name: 'Plate 2×8', category: 'plates', studsX: 8, studsZ: 2, plates: 1, shape: 'rect', hasStuds: true, massG: 1.90, description: 'Long 8-stud bridge girder and vehicle frame plate.' },
  { id: 'plate-4x4', code: '3031', name: 'Plate 4×4', category: 'plates', studsX: 4, studsZ: 4, plates: 1, shape: 'rect', hasStuds: true, massG: 1.88, description: 'Deck plate for floors, roofs, and chassis.' },
  { id: 'plate-4x8', code: '3035', name: 'Plate 4×8', category: 'plates', studsX: 8, studsZ: 4, plates: 1, shape: 'rect', hasStuds: true, massG: 3.72, description: 'Foundation plate for large scenes and vehicles.' },
  { id: 'plate-corner-2x2', code: '2420', name: 'Corner Plate 2×2', category: 'plates', studsX: 2, studsZ: 2, plates: 1, shape: 'corner', cells: [[0, 0], [1, 0], [0, 1]], hasStuds: true, massG: 0.36, description: 'L-shaped plate for tying right-angle wall seams.' },
  { id: 'plate-round-1x1', code: '4073', name: 'Round Plate 1×1', category: 'plates', studsX: 1, studsZ: 1, plates: 1, shape: 'round', hasStuds: true, massG: 0.16, description: 'Tiny round 1-plate stud for lights, buttons, and nozzles.' },
  { id: 'plate-round-2x2', code: '4032', name: 'Round Plate 2×2', category: 'plates', studsX: 2, studsZ: 2, plates: 1, shape: 'round', hasStuds: true, massG: 0.38, description: 'Circular 2×2 drum cap, rotor hub, or turret ring.' },
  { id: 'plate-jumper-1x2', code: '3794', name: 'Jumper Plate 1×2', category: 'plates', studsX: 2, studsZ: 1, plates: 1, shape: 'rect', studCells: [[0.5, 0]], hasStuds: true, massG: 0.32, description: 'Single centred stud for half-stud offsets and centred details.' },
  { id: 'wedge-plate-3x2-right', code: '43722', name: 'Wedge Plate 3×2 Right', category: 'plates', studsX: 2, studsZ: 3, plates: 1, shape: 'wedge', ...wedgeGeometry(2, 3, 'right'), mirrorPartId: 'wedge-plate-3x2-left', hasStuds: true, massG: 0.42, description: 'Small angled wing tip, fin, or hull point (right hand).' },
  { id: 'wedge-plate-3x2-left', code: '43723', name: 'Wedge Plate 3×2 Left', category: 'plates', studsX: 2, studsZ: 3, plates: 1, shape: 'wedge', ...wedgeGeometry(2, 3, 'left'), mirrorPartId: 'wedge-plate-3x2-right', hasStuds: true, massG: 0.42, description: 'Small angled wing tip, fin, or hull point (left hand).' },
  { id: 'wedge-plate-6x3-right', code: '54383', name: 'Wedge Plate 6×3 Right', category: 'plates', studsX: 3, studsZ: 6, plates: 1, shape: 'wedge', ...wedgeGeometry(3, 6, 'right'), mirrorPartId: 'wedge-plate-6x3-left', hasStuds: true, massG: 1.30, description: 'Long tapered wing or starship hull plate (right hand).' },
  { id: 'wedge-plate-6x3-left', code: '54384', name: 'Wedge Plate 6×3 Left', category: 'plates', studsX: 3, studsZ: 6, plates: 1, shape: 'wedge', ...wedgeGeometry(3, 6, 'left'), mirrorPartId: 'wedge-plate-6x3-right', hasStuds: true, massG: 1.30, description: 'Long tapered wing or starship hull plate (left hand).' },

  // Smooth Tiles (1 plate = 3.2 mm tall, studless top)
  { id: 'tile-1x1', code: '3070', name: 'Tile 1×1', category: 'tiles', studsX: 1, studsZ: 1, plates: 1, shape: 'tile', hasStuds: false, massG: 0.14, description: 'Smooth 1×1 mosaic tile and crisp pixel cap.' },
  { id: 'tile-1x2', code: '3069', name: 'Tile 1×2', category: 'tiles', studsX: 2, studsZ: 1, plates: 1, shape: 'tile', hasStuds: false, massG: 0.28, description: 'Smooth studless cap for decks, signs, and docks.' },
  { id: 'tile-1x3', code: '63864', name: 'Tile 1×3', category: 'tiles', studsX: 3, studsZ: 1, plates: 1, shape: 'tile', hasStuds: false, massG: 0.42, description: 'Smooth 3-stud trim plank and dash inlay.' },
  { id: 'tile-1x4', code: '2431', name: 'Tile 1×4', category: 'tiles', studsX: 4, studsZ: 1, plates: 1, shape: 'tile', hasStuds: false, massG: 0.56, description: 'Smooth 4-stud trim plank or stripe.' },
  { id: 'tile-grille-1x2', code: '2412', name: 'Grille Tile 1×2', category: 'tiles', studsX: 2, studsZ: 1, plates: 1, shape: 'tile', grille: true, hasStuds: false, massG: 0.26, description: 'Slotted vent tile for engines, radiators, and machinery.' },
  { id: 'tile-2x2', code: '3068', name: 'Tile 2×2', category: 'tiles', studsX: 2, studsZ: 2, plates: 1, shape: 'tile', hasStuds: false, massG: 0.42, description: 'Smooth square floor tile or panel.' },
  { id: 'tile-2x4', code: '87079', name: 'Tile 2×4', category: 'tiles', studsX: 4, studsZ: 2, plates: 1, shape: 'tile', hasStuds: false, massG: 0.84, description: 'Wide smooth floor deck or roof panel tile.' },
  { id: 'tile-round-1x1', code: '98138', name: 'Round Tile 1×1', category: 'tiles', studsX: 1, studsZ: 1, plates: 1, shape: 'roundTile', hasStuds: false, massG: 0.13, description: 'Smooth circular 1×1 cap for gauges, vents, and lenses.' },

  // Slopes & Arches (2–3 plates tall)
  { id: 'slope-1x1', code: '54200', name: 'Cheese Slope 30° 1×1', category: 'slopes', studsX: 1, studsZ: 1, plates: 2, shape: 'cheese', hasStuds: false, massG: 0.22, description: 'Compact 2-plate wedge for sleek noses, fins, and roofs.' },
  { id: 'slope-grille-1x2', code: '61409', name: 'Grille Slope 18° 1×2', category: 'slopes', studsX: 2, studsZ: 1, plates: 2, shape: 'cheese', grille: true, hasStuds: false, massG: 0.40, description: 'Low 2-plate slope with vent ribs for hulls and intakes.' },
  { id: 'slope-1x2', code: '3040', name: 'Slope 45° 1×2', category: 'slopes', studsX: 1, studsZ: 2, plates: 3, shape: 'slope', hasStuds: true, massG: 0.58, description: 'Narrow 45-degree wedge with one top stud.' },
  { id: 'slope-2x2', code: '3039', name: 'Slope 45° 2×2', category: 'slopes', studsX: 2, studsZ: 2, plates: 3, shape: 'slope', hasStuds: true, massG: 1.02, description: 'Classic roof and cockpit 45-degree slope.' },
  { id: 'slope-33-2x3', code: '3298', name: 'Slope 33° 2×3', category: 'slopes', studsX: 2, studsZ: 3, plates: 3, shape: 'slope', hasStuds: true, massG: 1.48, description: 'Shallow 33-degree wedge for aerodynamic hoods and roofs.' },
  { id: 'slope-2x4', code: '3037', name: 'Slope 45° 2×4', category: 'slopes', studsX: 4, studsZ: 2, plates: 3, shape: 'slope', hasStuds: true, massG: 2.02, description: 'Wide 4-stud roof pitch slope.' },
  { id: 'slope-corner-2x2', code: '3045', name: 'Corner Slope 45° 2×2', category: 'slopes', studsX: 2, studsZ: 2, plates: 3, shape: 'slopeCorner', hasStuds: true, massG: 0.94, description: 'Convex outer 45-degree hip-roof corner with one top stud.' },
  { id: 'slope-double-2x2', code: '3043', name: 'Gable Roof Ridge 2×2', category: 'slopes', studsX: 2, studsZ: 2, plates: 3, shape: 'slopeDouble', hasStuds: false, massG: 0.88, description: 'Symmetric double-sided 45-degree roof peak.' },
  { id: 'slope-inv-1x2', code: '3665', name: 'Inverted Slope 45° 1×2', category: 'slopes', studsX: 1, studsZ: 2, plates: 3, shape: 'invSlope', hasStuds: true, massG: 0.56, description: 'Under-wing and hull overhang slope with two top studs.' },
  { id: 'slope-inv-2x2', code: '3660', name: 'Inverted Slope 45° 2×2', category: 'slopes', studsX: 2, studsZ: 2, plates: 3, shape: 'invSlope', hasStuds: true, massG: 0.98, description: 'Wide inverted overhang slope for wings, hulls, and bridges.' },
  { id: 'arch-1x3', code: '4490', name: 'Arch 1×3', category: 'slopes', studsX: 3, studsZ: 1, plates: 3, shape: 'arch', hasStuds: true, massG: 0.82, description: 'Compact 1-stud arched doorway or bridge opening.' },
  { id: 'arch-1x4', code: '3659', name: 'Arch 1×4', category: 'slopes', studsX: 4, studsZ: 1, plates: 3, shape: 'arch', hasStuds: true, massG: 1.15, description: 'Spans a 2-stud opening while carrying weight above.' },
  { id: 'arch-1x6', code: '3455', name: 'Arch 1×6', category: 'slopes', studsX: 6, studsZ: 1, plates: 3, shape: 'arch', hasStuds: true, massG: 1.78, description: 'Wide 4-stud clear-span arch for gates and viaducts.' },

  // Special & Technic
  { id: 'round-1x1', code: '3062', name: 'Round Brick 1×1', category: 'special', studsX: 1, studsZ: 1, plates: 3, shape: 'round', hasStuds: true, massG: 0.36, description: 'Cylindrical post, lantern, or thruster barrel.' },
  { id: 'round-2x2', code: '3941', name: 'Round Brick 2×2', category: 'special', studsX: 2, studsZ: 2, plates: 3, shape: 'round', hasStuds: true, massG: 0.95, description: 'Cylindrical tower drum, booster, or silo column.' },
  { id: 'cone-1x1', code: '4589', name: 'Cone 1×1', category: 'special', studsX: 1, studsZ: 1, plates: 3, shape: 'cone', hasStuds: true, massG: 0.28, description: 'Tapered 1×1 nozzle, spire tip, or traffic cone.' },
  { id: 'cone-2x2', code: '3942', name: 'Cone 2×2', category: 'special', studsX: 2, studsZ: 2, plates: 6, shape: 'cone', hasStuds: true, massG: 1.18, description: 'Tall 2-brick rocket nose cone or turret spire.' },
  { id: 'window-1x4x2', code: '60592', name: 'Window Frame 1×4×2', category: 'special', studsX: 4, studsZ: 1, plates: 6, shape: 'window', hasStuds: true, massG: 1.48, description: 'Two-brick-tall hollow frame for walls and cabins.' },
  { id: 'technic-1x2', code: '3700', name: 'Technic Brick 1×2', category: 'special', studsX: 2, studsZ: 1, plates: 3, shape: 'technic', hasStuds: true, massG: 0.72, description: 'Compact axle-bearing brick with one 4.8 mm pin bore.' },
  { id: 'technic-1x4', code: '3701', name: 'Technic Brick 1×4', category: 'special', studsX: 4, studsZ: 1, plates: 3, shape: 'technic', hasStuds: true, massG: 1.42, description: 'Brick with three 4.8 mm cross-pin holes for axles.' },
  { id: 'technic-1x6', code: '3894', name: 'Technic Brick 1×6', category: 'special', studsX: 6, studsZ: 1, plates: 3, shape: 'technic', hasStuds: true, massG: 2.12, description: 'Long 6-stud chassis beam with five 4.8 mm pin holes.' },
  { id: 'bracket-1x2-1x4', code: '2436', name: 'Bracket 1×2 – 1×4', category: 'special', studsX: 4, studsZ: 1, plates: 3, shape: 'bracket', studPlates: 1, studCells: [[1, 0], [2, 0]], sideStudCells: [0, 1, 2, 3], hasStuds: true, massG: 0.78, description: 'Turns 4 studs sideways (SNOT) on a 1×2 base for engines and side details.' },
]);

export const PART_MAP = Object.freeze(Object.fromEntries(PARTS.map((p) => [p.id, p])));

export const STARTER_KITS = Object.freeze({
  lighthouse: {
    id: 'lighthouse',
    name: 'Micro Lighthouse',
    subtitle: 'Striped coastal tower with rock plinth, wooden dock, and glowing lantern room.',
    bricks: [
      // Foundation rock & dock (y = 0)
      { partId: 'plate-4x8', colorId: 'dbg', x: 4, y: 0, z: 4, rot: 0 },
      { partId: 'plate-4x8', colorId: 'dbg', x: 4, y: 0, z: 8, rot: 0 },
      { partId: 'plate-2x4', colorId: 'tan', x: 12, y: 0, z: 6, rot: 0 },
      // Plinth, dock planks & bollard (y = 1)
      { partId: 'plate-4x4', colorId: 'lbg', x: 6, y: 1, z: 6, rot: 0 },
      { partId: 'tile-1x4', colorId: 'brown', x: 12, y: 1, z: 6, rot: 0 },
      { partId: 'tile-1x4', colorId: 'brown', x: 12, y: 1, z: 7, rot: 0 },
      { partId: 'round-1x1', colorId: 'yellow', x: 11, y: 1, z: 5, rot: 0 },
      // Course 1: white tower walls (y = 2..4)
      { partId: 'brick-1x4', colorId: 'white', x: 6, y: 2, z: 6, rot: 0 },
      { partId: 'brick-1x4', colorId: 'white', x: 6, y: 2, z: 9, rot: 0 },
      { partId: 'brick-1x2', colorId: 'white', x: 6, y: 2, z: 7, rot: 90 },
      { partId: 'brick-1x2', colorId: 'white', x: 9, y: 2, z: 7, rot: 90 },
      // Course 2: red stripe, rotated 90° bond (y = 5..7)
      { partId: 'brick-1x4', colorId: 'red', x: 6, y: 5, z: 6, rot: 90 },
      { partId: 'brick-1x4', colorId: 'red', x: 9, y: 5, z: 6, rot: 90 },
      { partId: 'brick-1x2', colorId: 'red', x: 7, y: 5, z: 6, rot: 0 },
      { partId: 'brick-1x2', colorId: 'red', x: 7, y: 5, z: 9, rot: 0 },
      // Course 3: white stripe (y = 8..10)
      { partId: 'brick-1x4', colorId: 'white', x: 6, y: 8, z: 6, rot: 0 },
      { partId: 'brick-1x4', colorId: 'white', x: 6, y: 8, z: 9, rot: 0 },
      { partId: 'brick-1x2', colorId: 'white', x: 6, y: 8, z: 7, rot: 90 },
      { partId: 'brick-1x2', colorId: 'white', x: 9, y: 8, z: 7, rot: 90 },
      // Course 4: red stripe (y = 11..13)
      { partId: 'brick-1x4', colorId: 'red', x: 6, y: 11, z: 6, rot: 90 },
      { partId: 'brick-1x4', colorId: 'red', x: 9, y: 11, z: 6, rot: 90 },
      { partId: 'brick-1x2', colorId: 'red', x: 7, y: 11, z: 6, rot: 0 },
      { partId: 'brick-1x2', colorId: 'red', x: 7, y: 11, z: 9, rot: 0 },
      // Gallery deck (y = 14)
      { partId: 'plate-4x4', colorId: 'black', x: 6, y: 14, z: 6, rot: 0 },
      // Lantern room (y = 15..17)
      { partId: 'brick-2x2', colorId: 'yellow', x: 7, y: 15, z: 7, rot: 0 },
      { partId: 'round-1x1', colorId: 'transBlue', x: 6, y: 15, z: 6, rot: 0 },
      { partId: 'round-1x1', colorId: 'transBlue', x: 9, y: 15, z: 6, rot: 0 },
      { partId: 'round-1x1', colorId: 'transBlue', x: 6, y: 15, z: 9, rot: 0 },
      { partId: 'round-1x1', colorId: 'transBlue', x: 9, y: 15, z: 9, rot: 0 },
      // Roof cap & finial (y = 18..25)
      { partId: 'plate-4x4', colorId: 'black', x: 6, y: 18, z: 6, rot: 0 },
      { partId: 'slope-2x2', colorId: 'red', x: 6, y: 19, z: 6, rot: 180 },
      { partId: 'slope-2x2', colorId: 'red', x: 8, y: 19, z: 6, rot: 180 },
      { partId: 'slope-2x2', colorId: 'red', x: 6, y: 19, z: 8, rot: 0 },
      { partId: 'slope-2x2', colorId: 'red', x: 8, y: 19, z: 8, rot: 0 },
      { partId: 'plate-2x2', colorId: 'black', x: 7, y: 22, z: 7, rot: 0 },
      { partId: 'round-1x1', colorId: 'yellow', x: 7, y: 23, z: 7, rot: 0 },
    ],
  },
  rover: {
    id: 'rover',
    name: 'Dream Space Rover',
    subtitle: 'Exploration rover with Technic axle beams, sloped canopy, and sensor mast.',
    bricks: [
      // Chassis foundation (y = 0)
      { partId: 'plate-4x8', colorId: 'dbg', x: 4, y: 0, z: 6, rot: 0 },
      // Wheel-pod Technic beams (y = 1..3)
      { partId: 'technic-1x4', colorId: 'black', x: 4, y: 1, z: 6, rot: 0 },
      { partId: 'technic-1x4', colorId: 'black', x: 8, y: 1, z: 6, rot: 0 },
      { partId: 'technic-1x4', colorId: 'black', x: 4, y: 1, z: 9, rot: 0 },
      { partId: 'technic-1x4', colorId: 'black', x: 8, y: 1, z: 9, rot: 0 },
      // Core hull (y = 1..3)
      { partId: 'brick-2x6', colorId: 'white', x: 5, y: 1, z: 7, rot: 0 },
      { partId: 'brick-1x2', colorId: 'orange', x: 4, y: 1, z: 7, rot: 90 },
      { partId: 'brick-1x2', colorId: 'orange', x: 11, y: 1, z: 7, rot: 90 },
      // Upper deck plates (y = 4)
      { partId: 'plate-4x4', colorId: 'lbg', x: 5, y: 4, z: 6, rot: 0 },
      { partId: 'plate-2x4', colorId: 'orange', x: 9, y: 4, z: 7, rot: 0 },
      { partId: 'tile-1x2', colorId: 'yellow', x: 4, y: 4, z: 7, rot: 90 },
      // Cockpit canopy & cargo bay (y = 5..7)
      { partId: 'slope-2x2', colorId: 'transBlue', x: 9, y: 5, z: 7, rot: 270 },
      { partId: 'brick-2x3', colorId: 'white', x: 6, y: 5, z: 7, rot: 0 },
      { partId: 'brick-1x2', colorId: 'orange', x: 5, y: 5, z: 7, rot: 90 },
      // Sensor roof & radar mast (y = 8..13)
      { partId: 'plate-2x2', colorId: 'dbg', x: 6, y: 8, z: 7, rot: 0 },
      { partId: 'tile-1x2', colorId: 'blue', x: 8, y: 8, z: 7, rot: 90 },
      { partId: 'round-1x1', colorId: 'lbg', x: 6, y: 9, z: 7, rot: 0 },
      { partId: 'round-1x1', colorId: 'yellow', x: 6, y: 12, z: 7, rot: 0 },
      { partId: 'tile-1x2', colorId: 'red', x: 11, y: 5, z: 7, rot: 90 },
    ],
  },
  cottage: {
    id: 'cottage',
    name: 'Cozy Arch Cottage',
    subtitle: 'Garden cottage with arched doorway, window frame, sloped red roof, and chimney.',
    bricks: [
      // Lawn foundation (y = 0)
      { partId: 'plate-4x8', colorId: 'green', x: 4, y: 0, z: 4, rot: 0 },
      { partId: 'plate-4x8', colorId: 'green', x: 4, y: 0, z: 8, rot: 0 },
      // Garden walk & porch floor (y = 1)
      { partId: 'tile-1x2', colorId: 'lbg', x: 7, y: 1, z: 10, rot: 0 },
      { partId: 'plate-4x4', colorId: 'tan', x: 6, y: 1, z: 5, rot: 0 },
      // Lower walls (y = 2..4)
      { partId: 'brick-1x4', colorId: 'tan', x: 6, y: 2, z: 5, rot: 0 },
      { partId: 'brick-1x2', colorId: 'tan', x: 6, y: 2, z: 6, rot: 90 },
      { partId: 'brick-1x2', colorId: 'tan', x: 9, y: 2, z: 6, rot: 90 },
      { partId: 'arch-1x4', colorId: 'brown', x: 6, y: 2, z: 8, rot: 0 },
      // Upper walls + window (y = 5..7)
      { partId: 'brick-1x4', colorId: 'tan', x: 6, y: 5, z: 5, rot: 0 },
      { partId: 'brick-1x2', colorId: 'tan', x: 6, y: 5, z: 6, rot: 90 },
      { partId: 'brick-1x2', colorId: 'tan', x: 9, y: 5, z: 6, rot: 90 },
      { partId: 'brick-1x4', colorId: 'tan', x: 6, y: 5, z: 8, rot: 0 },
      // Roof eaves plate (y = 8)
      { partId: 'plate-4x4', colorId: 'brown', x: 6, y: 8, z: 5, rot: 0 },
      // Pitched red roof & chimney (y = 9..14)
      { partId: 'slope-2x4', colorId: 'red', x: 6, y: 9, z: 5, rot: 180 },
      { partId: 'slope-2x4', colorId: 'red', x: 6, y: 9, z: 7, rot: 0 },
      { partId: 'brick-1x1', colorId: 'dbg', x: 6, y: 12, z: 6, rot: 0 },
      { partId: 'round-1x1', colorId: 'lbg', x: 6, y: 15, z: 6, rot: 0 },
      // Garden flower & tree post (y = 1..6)
      { partId: 'round-1x1', colorId: 'brown', x: 4, y: 1, z: 5, rot: 0 },
      { partId: 'brick-2x2', colorId: 'green', x: 4, y: 4, z: 4, rot: 0 },
      { partId: 'plate-1x1', colorId: 'yellow', x: 10, y: 1, z: 10, rot: 0 },
      { partId: 'plate-1x1', colorId: 'red', x: 11, y: 1, z: 9, rot: 0 },
    ],
  },
  starfighter: {
    id: 'starfighter',
    name: 'Micro Starfighter',
    subtitle: 'Symmetric delta-wing starfighter with inverted wing slopes, cheese bevels, and glowing thrusters.',
    bricks: [
      // Landing skids & keel (y = 0)
      { partId: 'plate-2x4', colorId: 'dbg', x: 7, y: 0, z: 4, rot: 90 },
      { partId: 'plate-2x4', colorId: 'dbg', x: 7, y: 0, z: 8, rot: 90 },
      { partId: 'plate-1x2', colorId: 'lbg', x: 5, y: 0, z: 7, rot: 0 },
      { partId: 'plate-1x2', colorId: 'lbg', x: 9, y: 0, z: 7, rot: 0 },
      // Delta wing & nose deck (y = 1)
      { partId: 'plate-4x8', colorId: 'lbg', x: 4, y: 1, z: 6, rot: 0 },
      { partId: 'plate-2x3', colorId: 'azure', x: 7, y: 1, z: 3, rot: 90 },
      { partId: 'plate-2x2', colorId: 'dbg', x: 7, y: 1, z: 10, rot: 0 },
      // Fuselage, nose cone & wingtip inverted slopes (y = 2..4)
      { partId: 'brick-2x6', colorId: 'white', x: 7, y: 2, z: 5, rot: 90 },
      { partId: 'slope-2x2', colorId: 'azure', x: 7, y: 2, z: 3, rot: 180 },
      { partId: 'plate-2x2', colorId: 'dbg', x: 7, y: 2, z: 11, rot: 0 },
      { partId: 'slope-inv-2x2', colorId: 'azure', x: 3, y: 2, z: 7, rot: 90 },
      { partId: 'slope-inv-2x2', colorId: 'azure', x: 11, y: 2, z: 7, rot: 270 },
      // Leading-edge cheese slopes & wing pods (y = 2)
      { partId: 'slope-1x1', colorId: 'white', x: 5, y: 2, z: 6, rot: 90 },
      { partId: 'slope-1x1', colorId: 'white', x: 6, y: 2, z: 6, rot: 180 },
      { partId: 'slope-1x1', colorId: 'white', x: 9, y: 2, z: 6, rot: 180 },
      { partId: 'slope-1x1', colorId: 'white', x: 10, y: 2, z: 6, rot: 270 },
      { partId: 'round-1x1', colorId: 'dbg', x: 5, y: 2, z: 8, rot: 0 },
      { partId: 'round-1x1', colorId: 'dbg', x: 10, y: 2, z: 8, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transYellow', x: 5, y: 2, z: 9, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transYellow', x: 10, y: 2, z: 9, rot: 0 },
      // Rear twin thrusters (y = 3)
      { partId: 'round-1x1', colorId: 'dbg', x: 7, y: 3, z: 11, rot: 0 },
      { partId: 'round-1x1', colorId: 'dbg', x: 8, y: 3, z: 11, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transYellow', x: 7, y: 3, z: 12, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transYellow', x: 8, y: 3, z: 12, rot: 0 },
      // Canopy, spine & wingtip accents (y = 5)
      { partId: 'slope-2x2', colorId: 'transBlue', x: 7, y: 5, z: 5, rot: 180 },
      { partId: 'tile-2x2', colorId: 'white', x: 7, y: 5, z: 7, rot: 0 },
      { partId: 'plate-2x2', colorId: 'azure', x: 7, y: 5, z: 9, rot: 0 },
      { partId: 'tile-1x2', colorId: 'coral', x: 3, y: 5, z: 7, rot: 90 },
      { partId: 'tile-1x2', colorId: 'coral', x: 12, y: 5, z: 7, rot: 90 },
      { partId: 'plate-round-1x1', colorId: 'transBlue', x: 5, y: 5, z: 8, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transBlue', x: 10, y: 5, z: 8, rot: 0 },
      // Dorsal twin stabilizer fins (y = 6..8)
      { partId: 'slope-1x2', colorId: 'azure', x: 7, y: 6, z: 9, rot: 180 },
      { partId: 'slope-1x2', colorId: 'azure', x: 8, y: 6, z: 9, rot: 180 },
    ],
  },
  gate: {
    id: 'gate',
    name: 'Arch Bridge Gate',
    subtitle: 'Twin-turret viaduct gate with 6-stud arch span, corner slopes, and conical spires.',
    bricks: [
      // Bridge causeway foundation (y = 0)
      { partId: 'plate-4x8', colorId: 'lbg', x: 4, y: 0, z: 4, rot: 0 },
      { partId: 'plate-4x8', colorId: 'lbg', x: 4, y: 0, z: 8, rot: 0 },
      // Pier plinths, tiled roadbed & corner buttresses (y = 1..3)
      { partId: 'tile-2x4', colorId: 'sandGreen', x: 6, y: 1, z: 7, rot: 0 },
      { partId: 'plate-2x4', colorId: 'darkTan', x: 4, y: 1, z: 6, rot: 90 },
      { partId: 'plate-2x4', colorId: 'darkTan', x: 10, y: 1, z: 6, rot: 90 },
      { partId: 'slope-corner-2x2', colorId: 'sandGreen', x: 4, y: 1, z: 4, rot: 180 },
      { partId: 'slope-corner-2x2', colorId: 'sandGreen', x: 10, y: 1, z: 4, rot: 270 },
      { partId: 'slope-corner-2x2', colorId: 'sandGreen', x: 4, y: 1, z: 10, rot: 90 },
      { partId: 'slope-corner-2x2', colorId: 'sandGreen', x: 10, y: 1, z: 10, rot: 0 },
      // Twin 1x6 arches & flanking pier columns (y = 2..4)
      { partId: 'arch-1x6', colorId: 'darkTan', x: 5, y: 2, z: 7, rot: 0 },
      { partId: 'arch-1x6', colorId: 'darkTan', x: 5, y: 2, z: 8, rot: 0 },
      { partId: 'brick-1x2', colorId: 'darkTan', x: 4, y: 2, z: 7, rot: 90 },
      { partId: 'brick-1x2', colorId: 'darkTan', x: 11, y: 2, z: 7, rot: 90 },
      // Parapet deck (y = 5)
      { partId: 'plate-2x8', colorId: 'darkTan', x: 4, y: 5, z: 7, rot: 0 },
      // Twin turret cones, crest & lanterns (y = 6..11)
      { partId: 'cone-2x2', colorId: 'sandGreen', x: 4, y: 6, z: 7, rot: 0 },
      { partId: 'cone-2x2', colorId: 'sandGreen', x: 10, y: 6, z: 7, rot: 0 },
      { partId: 'plate-round-2x2', colorId: 'darkTan', x: 7, y: 6, z: 7, rot: 0 },
      { partId: 'tile-1x2', colorId: 'gold', x: 7, y: 7, z: 7, rot: 0 },
      { partId: 'tile-1x2', colorId: 'gold', x: 7, y: 7, z: 8, rot: 0 },
      { partId: 'cone-1x1', colorId: 'gold', x: 6, y: 6, z: 7, rot: 0 },
      { partId: 'cone-1x1', colorId: 'gold', x: 9, y: 6, z: 7, rot: 0 },
      { partId: 'cone-1x1', colorId: 'gold', x: 6, y: 6, z: 8, rot: 0 },
      { partId: 'cone-1x1', colorId: 'gold', x: 9, y: 6, z: 8, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transOrange', x: 6, y: 9, z: 7, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transOrange', x: 9, y: 9, z: 7, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transOrange', x: 6, y: 9, z: 8, rot: 0 },
      { partId: 'plate-round-1x1', colorId: 'transOrange', x: 9, y: 9, z: 8, rot: 0 },
    ],
  },
  blank: {
    id: 'blank',
    name: 'Empty 16×16 Baseplate',
    subtitle: 'Start from scratch on a clean 16×16 stud baseplate.',
    bricks: [],
  },
});

/* Local (rot = 0) top-stud cells for a part: [dx, dz] where the stud centre sits
 * at (dx + 0.5, dz + 0.5) stud units. Fractional cells offset studs (jumper plates). */
export function getPartStudCells(part) {
  if (!part || !part.hasStuds) return [];
  if (part.studCells) return part.studCells;
  if (part.cells) return part.cells;
  if (part.shape === 'slope') return Array.from({ length: part.studsX }, (_, dx) => [dx, 0]);
  if (part.shape === 'slopeCorner') return [[0, 0]];
  if (part.shape === 'cone' && part.studsX === 2) return [[0.5, 0.5]];
  return Array.from({ length: part.studsX * part.studsZ }, (_, i) => [i % part.studsX, Math.floor(i / part.studsX)]);
}
