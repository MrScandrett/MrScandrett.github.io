/**
 * Gustave Eiffel 3D Construction Timelapse (1887–1889) — DOM-free data & engineering math.
 *
 * All dimensions reflect Gustave Eiffel's 1889 tower specifications (300 m iron structure,
 * 312 m with original flagpole, 125 m base width, 7,300 t wrought iron, 18,038 prefabricated
 * parts, ~2,500,000 rivets) from ground-breaking on Jan 28, 1887 to opening on Mar 31, 1889.
 */

export const START_DATE_UTC = Date.UTC(1887, 0, 28);
export const TOTAL_DAYS = 793; // Jan 28, 1887 -> Mar 31, 1889 (includes 1888 leap day)
export const TOWER_HEIGHT_M = 300;
export const FLAGPOLE_TOP_M = 312;
export const BASE_WIDTH_M = 125;
export const TOTAL_IRON_TONNES = 7300;
export const TOTAL_PARTS = 18038;
export const TOTAL_RIVETS = 2500000;

export const PLATFORM_HEIGHTS_M = {
  first: 57.6,
  second: 115.7,
  intermediate: 195.8,
  third: 276.1,
  crown: 300.0,
};

// Real outer half-width (metres from central axis) at key elevations.
export const OUTER_PROFILE_POINTS = [
  [0, 62.5],
  [30, 47.0],
  [57.6, 35.35],
  [115.7, 20.45],
  [155, 13.8],
  [195.8, 9.6],
  [240, 7.0],
  [276.1, 5.4],
  [300, 1.6],
];

// Inner edge half-width of each of the 4 inclined piers until they merge at ~136 m.
export const INNER_PROFILE_POINTS = [
  [0, 37.1],
  [30, 24.8],
  [57.6, 18.5],
  [90, 11.6],
  [115.7, 7.0],
  [136, 0.0],
];

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function clamp01(v) {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Monotonic piecewise cubic Hermite interpolation (Fritsch–Carlson) so the curved
 * wind-moment silhouette never overshoots or wobbles between real surveyed heights.
 */
function interpolateMonotonic(points, x) {
  const n = points.length;
  if (x <= points[0][0]) return points[0][1];
  if (x >= points[n - 1][0]) return points[n - 1][1];

  const slopes = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    slopes[i] = (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]);
  }

  const tangents = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) * 0.5;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const norm = Math.hypot(a, b);
      if (norm > 3) {
        const scale = 3 / norm;
        tangents[i] = scale * a * slopes[i];
        tangents[i + 1] = scale * b * slopes[i];
      }
    }
  }

  let idx = 0;
  for (let i = 0; i < n - 1; i++) {
    if (x >= points[i][0] && x <= points[i + 1][0]) {
      idx = i;
      break;
    }
  }

  const x0 = points[idx][0];
  const x1 = points[idx + 1][0];
  const y0 = points[idx][1];
  const y1 = points[idx + 1][1];
  const h = x1 - x0;
  const t = (x - x0) / h;
  const t2 = t * t;
  const t3 = t2 * t;

  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return h00 * y0 + h10 * h * tangents[idx] + h01 * y1 + h11 * h * tangents[idx + 1];
}

export function getOuterHalfWidth(hMeters) {
  const h = Math.max(0, Math.min(TOWER_HEIGHT_M, Number(hMeters) || 0));
  return interpolateMonotonic(OUTER_PROFILE_POINTS, h);
}

export function getInnerHalfWidth(hMeters) {
  const h = Math.max(0, Number(hMeters) || 0);
  if (h >= 136) return 0;
  return Math.max(0, interpolateMonotonic(INNER_PROFILE_POINTS, h));
}

export function formatDateFromDay(day) {
  const clamped = Math.max(0, Math.min(TOTAL_DAYS, Math.round(Number(day) || 0)));
  const d = new Date(START_DATE_UTC + clamped * 86400000);
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export const CAMERA_PRESETS = {
  hero: {
    id: 'hero',
    label: 'Hero 3/4',
    pos: [30, 18.0, 38],
    target: [0, 15.2, 0],
  },
  follow: {
    id: 'follow',
    label: 'Follow Build',
    pos: [20, 12, 22],
    target: [0, 6, 0],
  },
  foundations: {
    id: 'foundations',
    label: 'Foundations & Jacks',
    pos: [12.5, 4.4, 13.5],
    target: [4.8, 1.1, 4.8],
  },
  platform1: {
    id: 'platform1',
    label: '1st Platform & Scaffolds',
    pos: [15.5, 7.6, 16.5],
    target: [0, 4.8, 0],
  },
  cranes: {
    id: 'cranes',
    label: 'Creeper Cranes',
    pos: [12.5, 16.5, 13.5],
    target: [0, 14.5, 0],
  },
  summit: {
    id: 'summit',
    label: 'Summit Spire',
    pos: [8.8, 29.5, 9.6],
    target: [0, 27.8, 0],
  },
  lowAngle: {
    id: 'lowAngle',
    label: 'Looking Up',
    pos: [1.6, 1.2, 7.2],
    target: [0, 17.0, 0],
  },
};

export const PAINT_FINISHES = {
  venetian1889: {
    id: 'venetian1889',
    label: '1889 Venetian Red',
    year: '1889',
    hex: 0x8b3a2b,
    roughness: 0.52,
    metalness: 0.48,
    note: 'Two thick coats of red iron-oxide paint applied before opening day to protect the puddled wrought iron from Seine humidity.',
  },
  ochre1899: {
    id: 'ochre1899',
    label: '1899 Ochre-Yellow',
    year: '1899',
    hex: 0xb67b32,
    roughness: 0.5,
    metalness: 0.45,
    note: 'Repainted in warm yellow-ochre gradient tones for the 1900 Exposition Universelle.',
  },
  bronzeModern: {
    id: 'bronzeModern',
    label: 'Modern Eiffel Bronze',
    year: '1968–Present',
    hex: 0x746253,
    roughness: 0.46,
    metalness: 0.52,
    note: 'The signature three-shade "Eiffel Tower Brown" gradient, darker at the base and lighter toward the sky.',
  },
  rawIron: {
    id: 'rawIron',
    label: 'Raw Puddled Iron',
    year: 'Workshop',
    hex: 0x4b535d,
    roughness: 0.42,
    metalness: 0.72,
    note: 'Bare riveted wrought-iron lattice members as delivered from Eiffel’s Levallois-Perret factory.',
  },
};

export const SCALE_MONUMENTS = [
  { id: 'notre-dame', name: 'Notre-Dame de Paris', heightM: 69, year: '1345' },
  { id: 'pyramid', name: 'Great Pyramid of Giza', heightM: 146, year: 'c. 2560 BCE' },
  { id: 'washington', name: 'Washington Monument', heightM: 169, year: '1884' },
];

export const CONSTRUCTION_PHASES = [
  {
    id: 'foundations',
    index: 1,
    badge: 'Phase 1 · Foundations',
    dateRange: 'Jan – Jun 1887',
    startPct: 0.0,
    endPct: 0.12,
    startDay: 0,
    endDay: 95,
    heightRangeM: '0 – 4 m',
    title: 'Caissons, Masonry Massifs & Hydraulic Jacks',
    shortTitle: 'Foundations',
    cameraPreset: 'foundations',
    specs: ['4 pier pits', '4 compressed-air caissons', '16 × 800-t jacks', '5 months digging'],
    summary: 'Crews excavated 15 m deep along the marshy Seine edge on the North and West piers, sinking pressurized wrought-iron caissons so workers could pour concrete underwater. Each leg rests on twin inclined stone masonry pedestals fitted with giant hydraulic jack shoes.',
    engineeringTrick: 'Rather than vertical columns, Eiffel angled the masonry piers at 54° so the weight and wind thrust travel straight down the leg axis into solid rock.',
    safetyNote: 'Compressed-air caissons kept river water out with pressurized air; workers entered through airlocks and rested in decompression chambers.',
  },
  {
    id: 'lower-legs',
    index: 2,
    badge: 'Phase 2 · Lower Piers',
    dateRange: 'Jul – Dec 1887',
    startPct: 0.12,
    endPct: 0.28,
    startDay: 95,
    endDay: 222,
    heightRangeM: '4 – 30 m',
    title: 'Four Leaning Iron Legs & Creeper Cranes',
    shortTitle: 'Lower Legs',
    cameraPreset: 'hero',
    specs: ['54° lean angle', '0.1 mm hole precision', '4 creeper cranes', '≤ 3 t per piece'],
    summary: 'Prefabricated lattice girders arrived by barge and rail from Eiffel’s Levallois-Perret workshop, ready to rivet immediately. Four steam-powered creeper cranes rode up the interior elevator tracks inside each leg, hoisting new girders from above.',
    engineeringTrick: 'No piece weighed more than 3 tonnes, and every rivet hole was pre-drilled to 0.1 mm accuracy—if a hole misaligned on site, it went back to the factory.',
    safetyNote: 'Self-supporting cantilevers held steady up to 30 m height without props, anchored solely by massive bolts embedded in the masonry.',
  },
  {
    id: 'scaffolds',
    index: 3,
    badge: 'Phase 3 · Timber Staging',
    dateRange: 'Dec 1887 – Mar 1888',
    startPct: 0.28,
    endPct: 0.4,
    startDay: 222,
    endDay: 317,
    heightRangeM: '30 – 55 m',
    title: 'Twelve Timber Pyramids & Sand Boxes',
    shortTitle: 'Timber Scaffolds',
    cameraPreset: 'platform1',
    specs: ['12 wooden towers', '30–45 m tall', 'Precision sand boxes', 'Temporary props'],
    summary: 'Beyond 30 m, the four leaning legs could no longer support their own overhang until joined. Carpenters built twelve massive pyramidal timber scaffolds under the legs and central beams, capped with iron cylinders filled with dry sand.',
    engineeringTrick: 'Opening a valve at the bottom of a sand box let fine sand trickle out, lowering a 400-tonne iron girder fraction of a millimetre at a time.',
    safetyNote: 'Wide plank walkways, perimeter guardrails, and catch screens protected crews working 45 m above the Champ-de-Mars.',
  },
  {
    id: 'first-platform',
    index: 4,
    badge: 'Phase 4 · 1st Platform Ring',
    dateRange: 'Mar – May 1888',
    startPct: 0.4,
    endPct: 0.52,
    startDay: 317,
    endDay: 412,
    heightRangeM: '55 – 64 m',
    title: 'Jack Alignment, Belt Girder & Arches',
    shortTitle: '1st Platform',
    cameraPreset: 'platform1',
    specs: ['57.6 m elevation', '7.4 m deep belt', '4 decorative arches', 'Scaffolds removed'],
    summary: 'With the legs poised just shy of meeting, engineers pumped the 800-tonne hydraulic jacks at the pier feet and bled the sand boxes until all four massive box-girders locked cleanly onto the 1st platform ring. Once riveted and adorned with four iron arches, the timber towers came down.',
    engineeringTrick: 'Stephen Sauvestre’s four arches look structural, yet they actually hang from the 1st-platform belt truss—the curved legs carry all the load.',
    safetyNote: 'Eiffel installed an on-site canteen on the 1st platform so workers did not waste lunch energy climbing down and back up ladders.',
  },
  {
    id: 'second-platform',
    index: 5,
    badge: 'Phase 5 · 2nd Platform',
    dateRange: 'May – Aug 1888',
    startPct: 0.52,
    endPct: 0.68,
    startDay: 412,
    endDay: 539,
    heightRangeM: '64 – 120 m',
    title: 'Climbing Cranes Reach the 2nd Deck',
    shortTitle: '2nd Platform',
    cameraPreset: 'cranes',
    specs: ['115.7 m elevation', '40.9 m deck span', 'Jul 14 fireworks', '4 leg cranes'],
    summary: 'Above the 1st platform, the legs curve steeper upward and temporary upper timber trusses brace the junction at 115.7 m. Crews finished the 2nd platform deck in August 1888, having already celebrated Bastille Day with fireworks from the half-built deck.',
    engineeringTrick: 'Because the four legs steepen sharply here, wind-induced shear is neutralized cleanly along the converging box-trusses.',
    safetyNote: 'Four-person riveting gangs—heater, holder-on, snap-setter, and hammerer—closed glowing red rivets using portable forge hearths.',
  },
  {
    id: 'upper-shaft',
    index: 6,
    badge: 'Phase 6 · Upper Shaft',
    dateRange: 'Aug – Dec 1888',
    startPct: 0.68,
    endPct: 0.86,
    startDay: 539,
    endDay: 682,
    heightRangeM: '120 – 272 m',
    title: 'Four Legs Merge into the Tapering Spire',
    shortTitle: 'Upper Shaft',
    cameraPreset: 'cranes',
    specs: ['Merged at 136 m', '196 m transfer deck', '2 tandem cranes', 'Open wind lattice'],
    summary: 'At 136 m the four separate piers fuse into one slender square lattice tower. Two tandem steam creeper cranes leapfrogged up the central vertical elevator shaft—one lifting iron to the transfer level, the other hoisting it to the top.',
    engineeringTrick: 'Over 80% of the upper shaft is open air, letting high-altitude gales whistle straight through the lattice rather than pushing a solid wall.',
    safetyNote: 'Movable timber safety platforms wrapped tightly around the active riveting bays, catching dropped tools and rivets.',
  },
  {
    id: 'summit',
    index: 7,
    badge: 'Phase 7 · Summit & Cupola',
    dateRange: 'Dec 1888 – Mar 1889',
    startPct: 0.86,
    endPct: 0.95,
    startDay: 682,
    endDay: 753,
    heightRangeM: '272 – 300 m',
    title: '3rd Platform, Laboratory & Iron Campanile',
    shortTitle: 'Summit Cupola',
    cameraPreset: 'summit',
    specs: ['276.1 m deck', '300 m iron crown', 'Eiffel summit lab', 'Cranes dismantled'],
    summary: 'In winter frosts high above Paris, ironworkers cantilevered the 3rd observation gallery at 276 m, enclosed Eiffel’s weather laboratory and small apartment in glass, and topped off the ribbed campanile dome at 300 m before dismantling the cranes piece by piece.',
    engineeringTrick: 'Each crane lowered the dismantled parts of its twin down the elevator shaft, leaving only light wooden derricks to remove the final hoist.',
    safetyNote: 'Remarkably, only one worker died during the 26-month construction of the tower itself—an extraordinary safety record for 19th-century high-iron work.',
  },
  {
    id: 'opening',
    index: 8,
    badge: 'Phase 8 · Opening Day',
    dateRange: 'Mar 15 – 31, 1889',
    startPct: 0.95,
    endPct: 1.0,
    startDay: 753,
    endDay: 793,
    heightRangeM: '300 – 312 m',
    title: 'Venetian Red Coat & Tricolor Flag Raised',
    shortTitle: 'Opening Day',
    cameraPreset: 'hero',
    specs: ['Mar 31, 1889', '18,038 parts', '2.5M rivets', 'Tallest for 41 yrs'],
    summary: 'Painters brushed on the final coat of Venetian Red iron-oxide paint while the Champ-de-Mars staging yard cleared into manicured World’s Fair lawns. On March 31, 1889, Gustave Eiffel led officials up 1,710 steps to hoist a giant French tricolor flag at 312 m.',
    engineeringTrick: 'Completed in 2 years, 2 months, and 5 days—on schedule and on budget—by treating a 300-metre skyscraper like a precision factory kit.',
    safetyNote: 'Built as a 20-year temporary gateway for the 1889 Exposition Universelle, Eiffel’s radio antennas later made the tower indispensable.',
  },
];

export function getPhaseById(id) {
  return CONSTRUCTION_PHASES.find((p) => p.id === id) || null;
}

export function getPhaseAtProgress(progress01) {
  const p = clamp01(progress01);
  for (let i = CONSTRUCTION_PHASES.length - 1; i >= 0; i--) {
    const phase = CONSTRUCTION_PHASES[i];
    if (p >= phase.startPct) return phase;
  }
  return CONSTRUCTION_PHASES[0];
}

function computeHeightM(p) {
  // Piecewise monotonic elevation matching real construction checkpoints:
  // 0->0.12: 0..4m, 0.12->0.40: 4..55m, 0.40->0.52: 55..64m,
  // 0.52->0.68: 64..120m, 0.68->0.86: 120..272m, 0.86->0.95: 272..300m, 0.95->1: 300m
  const stops = [
    [0.0, 0],
    [0.12, 4],
    [0.28, 30],
    [0.4, 55],
    [0.52, 64],
    [0.68, 120],
    [0.86, 272],
    [0.95, 300],
    [1.0, 300],
  ];
  for (let i = 1; i < stops.length; i++) {
    const [p0, h0] = stops[i - 1];
    const [p1, h1] = stops[i];
    if (p <= p1) {
      const t = (p - p0) / (p1 - p0);
      return h0 + (h1 - h0) * t;
    }
  }
  return TOWER_HEIGHT_M;
}

function computeActiveCrew(p) {
  if (p < 0.04) return Math.round(90 + (p / 0.04) * 60);
  if (p < 0.12) return 150;
  if (p < 0.68) return Math.round(180 + Math.sin(((p - 0.12) / 0.56) * Math.PI) * 120);
  if (p < 0.92) return Math.round(250 - ((p - 0.68) / 0.24) * 80);
  return Math.round(170 - ((p - 0.92) / 0.08) * 35);
}

export function getConstructionState(progress01) {
  const p = clamp01(progress01);
  const day = Math.round(p * TOTAL_DAYS);
  const dateLabel = formatDateFromDay(day);
  const monthNumber = Math.max(1, Math.min(26, Math.floor(p * 25.999) + 1));
  const phase = getPhaseAtProgress(p);
  const span = phase.endPct - phase.startPct;
  const phaseProgress = span > 0 ? clamp01((p - phase.startPct) / span) : 1;

  const heightM = computeHeightM(p);
  const flagpoleHeightM = heightM + smoothstep(0.95, 0.99, p) * (FLAGPOLE_TOP_M - TOWER_HEIGHT_M);

  // Monotonic material progress curves from 0 -> 1
  const ironFrac = p <= 0.12
    ? 0.02 * (p / 0.12)
    : p <= 0.95
      ? 0.02 + 0.98 * ((p - 0.12) / 0.83)
      : 1.0;

  const rivetsFrac = p <= 0.12
    ? 0.0
    : p <= 0.96
      ? (p - 0.12) / 0.84
      : 1.0;

  const ironTonnes = Math.round(ironFrac * TOTAL_IRON_TONNES);
  const partsCount = Math.round(ironFrac * TOTAL_PARTS);
  const rivetsCount = Math.round(rivetsFrac * TOTAL_RIVETS);

  // Sub-component lifecycles
  const foundationProgress = smoothstep(0.0, 0.12, p);
  const excavationFill = smoothstep(0.12, 0.42, p);
  const lowerLegsProgress = smoothstep(0.12, 0.43, p);

  // Timber scaffolds rise 0.26..0.36, stay 1.0 until 0.48, dismantle 0.48..0.54
  let scaffoldProgress = 0;
  if (p >= 0.26 && p < 0.36) {
    scaffoldProgress = smoothstep(0.26, 0.36, p);
  } else if (p >= 0.36 && p <= 0.48) {
    scaffoldProgress = 1;
  } else if (p > 0.48 && p < 0.54) {
    scaffoldProgress = 1 - smoothstep(0.48, 0.54, p);
  }

  const deck1Progress = smoothstep(0.4, 0.49, p);
  const archesProgress = smoothstep(0.43, 0.52, p);
  const midLegsProgress = smoothstep(0.52, 0.66, p);

  // Temporary 2nd-platform assembly trusses
  let midScaffoldProgress = 0;
  if (p >= 0.58 && p < 0.63) {
    midScaffoldProgress = smoothstep(0.58, 0.63, p);
  } else if (p >= 0.63 && p <= 0.66) {
    midScaffoldProgress = 1;
  } else if (p > 0.66 && p < 0.7) {
    midScaffoldProgress = 1 - smoothstep(0.66, 0.7, p);
  }

  const deck2Progress = smoothstep(0.62, 0.69, p);
  const upperShaftProgress = smoothstep(0.68, 0.87, p);
  const intermediateDeckProgress = smoothstep(0.76, 0.8, p);
  const deck3Progress = smoothstep(0.86, 0.91, p);
  const cupolaProgress = smoothstep(0.89, 0.95, p);
  const flagProgress = smoothstep(0.95, 1.0, p);
  const gardenProgress = smoothstep(0.9, 1.0, p);

  let craneMode = 'none';
  let craneHeightM = 0;
  if (p >= 0.12 && p < 0.68) {
    craneMode = 'leg';
    if (p < 0.43) {
      craneHeightM = 5 + ((p - 0.12) / 0.31) * 53;
    } else if (p < 0.52) {
      craneHeightM = 58 + ((p - 0.43) / 0.09) * 4;
    } else {
      craneHeightM = 62 + ((p - 0.52) / 0.16) * 54;
    }
  } else if (p >= 0.68 && p < 0.94) {
    craneMode = 'shaft';
    craneHeightM = 116 + ((p - 0.68) / 0.26) * 162;
  }

  return {
    progress: p,
    day,
    dateLabel,
    monthNumber,
    phase,
    phaseIndex: phase.index,
    phaseProgress,
    heightM,
    flagpoleHeightM,
    ironTonnes,
    partsCount,
    rivetsCount,
    activeCrew: computeActiveCrew(p),
    foundationProgress,
    excavationFill,
    lowerLegsProgress,
    scaffoldProgress,
    deck1Progress,
    archesProgress,
    midLegsProgress,
    midScaffoldProgress,
    deck2Progress,
    upperShaftProgress,
    intermediateDeckProgress,
    deck3Progress,
    cupolaProgress,
    flagProgress,
    gardenProgress,
    craneMode,
    craneHeightM,
  };
}
