// Original, copyright-safe classroom study definitions for the Charles & Ray Eames lesson.
// Framed as an editorial design monograph: every 3D object is original parametric geometry
// built from engineering principles (lamination, compound curves, shock mounts, modular grids)
// — NOT replicas of trademarked or trade-dress-protected commercial furniture.

export const STUDIES = [
  {
    id: 'plywood',
    plate: '01',
    category: 'Seating Study · Laminated Veneer',
    label: 'Bent-Veneer Chair',
    shortLabel: 'Bent Veneer',
    badge: 'Plate 01 · Compound-Curve Lamination',
    title: 'Lounge Study in Bent Veneer',
    subtitle: 'Two floating shells · Elastomer isolation · Continuous U-arch trestle',
    tagline:
      'Unbroken face veneers float on concealed elastomer shock mounts above a continuous curved wood trestle — revealing fasteners only from behind or in cutaway.',
    principle:
      'Alternating wood veneers (0° / 90° grain) bend into a two-direction saddle curve without splitting, cradling the spine while staying light and remarkably thin.',
    constraint:
      'Keeping the seat and backrest separate lets each curve follow its own anatomy. Bonding rubber shock mounts behind the veneer absorbs flex with zero visible screws on the show face.',
    rightsNote:
      'Original procedural geometry created for classroom study. Demonstrates mid-century laminated-wood engineering principles without reproducing trademarked commercial silhouettes.',
    dimensions: 'W 640 · D 710 · H 790 mm (study scale)',
    morphLabel: 'Press Mold',
    morphHint: 'Flat → Curved',
    morphDefault: 100,
    hasPlies: true,
    hasHeatmap: true,
    hasShuffle: false,
    defaultFinish: 'walnut',
    defaultCam: 'hero',
    specs: [
      { key: 'Structure', value: 'Twin U-arch trestle & split shells' },
      { key: 'Joinery', value: 'Concealed elastomer shock mounts' },
      { key: 'Lamination', value: 'Alternating 0° / 90° veneer plies' },
    ],
    finishes: ['walnut', 'birch', 'terracotta', 'cerulean', 'ochre', 'sage'],
    cameras: {
      hero: { pos: [2.55, 1.38, 2.85], target: [0.02, 0.72, -0.06] },
      side: { pos: [3.25, 0.88, -0.02], target: [0, 0.72, -0.06] },
      top: { pos: [0.04, 3.8, 0.95], target: [0, 0.62, -0.06] },
      detail: { pos: [1.18, 1.02, -1.58], target: [0, 0.92, -0.45] },
    },
    fallbackSvg: `<svg viewBox="0 0 420 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of original bent-veneer lounge chair study">
      <path d="M138 206 C144 146 164 118 214 118 C264 118 282 146 288 206" fill="none" stroke="#7b4c2d" stroke-width="12" stroke-linecap="round"/>
      <path d="M132 142 Q212 158 286 126" fill="none" stroke="#9e663d" stroke-width="12" stroke-linecap="round"/>
      <path d="M276 118 Q292 84 282 52" fill="none" stroke="#9e663d" stroke-width="12" stroke-linecap="round"/>
      <text x="210" y="238" text-anchor="middle" font-family="Georgia, serif" font-size="12" fill="currentColor" opacity="0.72">Plate 01 — Lounge Study in Bent Veneer</text>
    </svg>`,
  },
  {
    id: 'shell',
    plate: '02',
    category: 'Seating Study · Continuous Shell',
    label: 'Continuous Shell',
    shortLabel: 'Molded Shell',
    badge: 'Plate 02 · Single-Piece Shell',
    title: 'Continuous Shell & Tripod Loop',
    subtitle: 'Seamless scoop contour · Brushed spider hub · 3-loop tubular steel',
    tagline:
      'One fluid, doubly-curved shell flares around the hips and shoulders, poised on an original three-loop tubular steel frame joined by a turned timber collar.',
    principle:
      'Like an eggshell, curving a thin sheet in two axes multiplies its structural stiffness. Thick rolled edges dissipate stress with zero seams or glue lines.',
    constraint:
      'A single-step molded shell reduces assembly to one central spider plate and four isolation mounts — trading wood grain warmth for pure monochrome form and durability.',
    rightsNote:
      'Original parametric shell contour on an original 3-loop steel tripod — inspired by seamless shell engineering, not a copy of any commercial plastic chair.',
    dimensions: 'W 610 · D 580 · H 820 mm (study scale)',
    morphLabel: 'Shell Dish',
    morphHint: 'Shallow → Deep',
    morphDefault: 88,
    hasPlies: false,
    hasHeatmap: true,
    hasShuffle: false,
    defaultFinish: 'terracotta',
    defaultCam: 'hero',
    specs: [
      { key: 'Surface', value: 'Seamless doubly-curved scoop' },
      { key: 'Base', value: '3-loop radial tubular tripod' },
      { key: 'Stiffness', value: 'Bi-axial curvature + rolled edge' },
    ],
    finishes: ['terracotta', 'cerulean', 'ochre', 'sage', 'chalk', 'birch'],
    cameras: {
      hero: { pos: [2.42, 1.44, 2.75], target: [0, 0.78, 0] },
      side: { pos: [3.15, 0.92, 0.04], target: [0, 0.78, 0] },
      top: { pos: [0.04, 3.85, 0.85], target: [0, 0.65, 0] },
      detail: { pos: [1.18, 0.74, 1.26], target: [0, 0.56, 0.04] },
    },
    fallbackSvg: `<svg viewBox="0 0 420 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of original continuous shell seat study">
      <path d="M168 208 L210 132 L252 208 M210 132 L210 212" stroke="#2d343e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M142 128 C142 82 178 46 210 46 C242 46 278 82 278 128 C278 148 250 156 210 156 C170 156 142 148 142 128Z" fill="#c1440e" opacity="0.92"/>
      <text x="210" y="238" text-anchor="middle" font-family="Georgia, serif" font-size="12" fill="currentColor" opacity="0.72">Plate 02 — Continuous Shell &amp; Tripod Loop</text>
    </svg>`,
  },
  {
    id: 'pavilion',
    plate: '03',
    category: 'Architectural Study · Modular Steel',
    label: 'Modular Pavilion',
    shortLabel: 'Grid Pavilion',
    badge: 'Plate 03 · Industrial Kit-of-Parts',
    title: 'Three-Bay Steel Grid Pavilion',
    subtitle: 'Repeatable portal bays · Glazing & pigment panels · Tension cross-bracing',
    tagline:
      'Catalog-sized steel bays mix clear glazing, diagonal tension rods, and balanced color blocks — turning industrial components into quiet sunlit architecture.',
    principle:
      'Repeatable steel modules and open-web roof trusses enclose generous volume with minimal mass, eliminating custom-cut structural waste.',
    constraint:
      'Composing opaque pigment panels against open glazing balances daylight, privacy, and visual rhythm — reflecting Ray Eames’s painterly eye for color and proportion.',
    rightsNote:
      'Original 3-bay pavilion proportions exploring modular Case-Study-era framing principles, not a reproduction of the copyrighted Eames House.',
    dimensions: '3 bays × 2 levels · Modular steel frame',
    morphLabel: 'Bay Expansion',
    morphHint: 'Closed → Open',
    morphDefault: 0,
    hasPlies: false,
    hasHeatmap: false,
    hasShuffle: true,
    defaultFinish: 'studioMix',
    defaultCam: 'hero',
    specs: [
      { key: 'Frame', value: '3 × 2 modular steel portal grid' },
      { key: 'Enclosure', value: 'Clear glass + balanced matte panels' },
      { key: 'Bracing', value: 'Slender diagonal tension X-rods' },
    ],
    finishes: ['studioMix', 'terracotta', 'cerulean', 'ochre', 'sage', 'chalk'],
    cameras: {
      hero: { pos: [5.75, 2.75, 6.45], target: [0.05, 1.02, 0.08] },
      side: { pos: [7.4, 1.58, 0.12], target: [0, 1.02, 0] },
      top: { pos: [0.08, 8.2, 2.3], target: [0, 0.72, 0] },
      detail: { pos: [2.85, 1.42, 3.05], target: [0.85, 1.02, 0.35] },
    },
    fallbackSvg: `<svg viewBox="0 0 420 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of original modular steel pavilion study">
      <rect x="82" y="72" width="256" height="122" fill="none" stroke="#1e293b" stroke-width="4"/>
      <rect x="88" y="78" width="76" height="52" fill="#2b6ea3" opacity="0.88"/>
      <rect x="172" y="78" width="76" height="52" fill="#e2e8f0" opacity="0.65"/>
      <rect x="256" y="78" width="76" height="52" fill="#d49a2a" opacity="0.88"/>
      <rect x="88" y="138" width="76" height="52" fill="#e2e8f0" opacity="0.65"/>
      <rect x="172" y="138" width="76" height="52" fill="#c1440e" opacity="0.88"/>
      <rect x="256" y="138" width="76" height="52" fill="#4c7c66" opacity="0.88"/>
      <text x="210" y="232" text-anchor="middle" font-family="Georgia, serif" font-size="12" fill="currentColor" opacity="0.72">Plate 03 — Three-Bay Steel Grid Pavilion</text>
    </svg>`,
  },
  {
    id: 'splint',
    plate: '04',
    category: 'Material Study · Orthopedic Form',
    label: 'Curved Splint',
    shortLabel: 'Wood Splint',
    badge: 'Plate 04 · Flat Blank → 3D Form',
    title: 'Tapered Laminate Splint Form',
    subtitle: 'Die-cut veneer blank · Compound trough · Woven strap anchors',
    tagline:
      'A tapered laminated-wood channel morphs from a flat sheet into a rigid, breathable orthopedic cradle — demonstrating the wartime breakthrough behind modern chairs.',
    principle:
      'Curling a thin wood blank around a limb’s transverse curve dramatically boosts longitudinal bending stiffness — the same geometry that keeps a folded sheet of paper straight.',
    constraint:
      'Symmetrical relief slots shed weight, invite airflow, and anchor woven straps without requiring heavy steel hinges or rivets.',
    rightsNote:
      'Original parametric trough study demonstrating the mechanics of thin-shell orthopedic molding (inspired by wartime engineering principles).',
    dimensions: 'L 780 · Tapered U-channel · 3–9 ply',
    morphLabel: 'Press Mold',
    morphHint: 'Flat → Curved',
    morphDefault: 100,
    hasPlies: true,
    hasHeatmap: true,
    hasShuffle: false,
    defaultFinish: 'birch',
    defaultCam: 'hero',
    specs: [
      { key: 'Process', value: 'Heated press compound molding' },
      { key: 'Relief', value: 'Ventilation & strap anchor channels' },
      { key: 'Physics', value: 'Transverse curve resists buckling' },
    ],
    finishes: ['birch', 'walnut', 'terracotta', 'cerulean', 'ochre', 'sage'],
    cameras: {
      hero: { pos: [2.75, 1.48, 2.6], target: [0, 0.44, 0] },
      side: { pos: [3.65, 0.85, 0.06], target: [0, 0.44, 0] },
      top: { pos: [0.04, 3.85, 0.85], target: [0, 0.34, 0] },
      detail: { pos: [1.35, 0.92, 1.25], target: [0.18, 0.42, 0] },
    },
    fallbackSvg: `<svg viewBox="0 0 420 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of original compound-curve splint study">
      <path d="M88 158 C128 84 268 74 334 112 C340 132 328 152 308 160 C230 144 138 158 98 182Z" fill="#d7b689" stroke="#7c5630" stroke-width="2.5"/>
      <text x="210" y="232" text-anchor="middle" font-family="Georgia, serif" font-size="12" fill="currentColor" opacity="0.72">Plate 04 — Tapered Laminate Splint Form</text>
    </svg>`,
  },
];

export const FINISHES = {
  walnut: {
    id: 'walnut',
    label: 'Smoked Walnut',
    kind: 'wood',
    swatch: '#6d4327',
    base: '#6f4529',
    grain: '#432714',
    highlight: '#9c6844',
    roughness: 0.44,
    metalness: 0.03,
  },
  birch: {
    id: 'birch',
    label: 'Soap Birch',
    kind: 'wood',
    swatch: '#d9bc92',
    base: '#d9bc92',
    grain: '#b58d5e',
    highlight: '#ecdbb8',
    roughness: 0.46,
    metalness: 0.02,
  },
  terracotta: {
    id: 'terracotta',
    label: 'Sienna',
    kind: 'shell',
    swatch: '#b84722',
    base: '#b84722',
    roughness: 0.34,
    metalness: 0.04,
  },
  cerulean: {
    id: 'cerulean',
    label: 'Prussian Blue',
    kind: 'shell',
    swatch: '#2a5f8a',
    base: '#2a5f8a',
    roughness: 0.33,
    metalness: 0.04,
  },
  ochre: {
    id: 'ochre',
    label: 'Raw Ochre',
    kind: 'shell',
    swatch: '#c8922f',
    base: '#c8922f',
    roughness: 0.36,
    metalness: 0.03,
  },
  sage: {
    id: 'sage',
    label: 'Mineral Sage',
    kind: 'shell',
    swatch: '#4e6f5d',
    base: '#4e6f5d',
    roughness: 0.38,
    metalness: 0.03,
  },
  chalk: {
    id: 'chalk',
    label: 'Alabaster',
    kind: 'shell',
    swatch: '#e8e2d7',
    base: '#e8e2d7',
    roughness: 0.42,
    metalness: 0.02,
  },
  studioMix: {
    id: 'studioMix',
    label: 'Studio Mix',
    kind: 'mix',
    swatch: 'linear-gradient(135deg,#b84722 0 33%,#2a5f8a 33% 66%,#c8922f 66% 100%)',
    base: '#b84722',
    roughness: 0.36,
    metalness: 0.04,
  },
};

export const PAVILION_PALETTES = [
  ['#b84722', '#2a5f8a', '#c8922f', '#4e6f5d', '#ece6da', '#22272f'],
  ['#2a5f8a', '#e9e3d8', '#b84722', '#c8922f', '#323942', '#4e6f5d'],
  ['#c8922f', '#4e6f5d', '#e9e3d8', '#b84722', '#2a5f8a', '#262b33'],
  ['#4e6f5d', '#b84722', '#2a5f8a', '#e9e3d8', '#c8922f', '#1f252c'],
];

export const PLY_COUNTS = [3, 5, 7, 9];
export const VENEER_THICKNESS_MM = 1.5;

export function getStudyById(id) {
  return STUDIES.find((s) => s.id === id) || STUDIES[0];
}
