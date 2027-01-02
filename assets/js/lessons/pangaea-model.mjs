/**
 * Pure scientific data, paleogeographic markers, seafloor spreading math,
 * drift speed calculations, mission evaluators, and quiz grading for the
 * Pangaea & Continental Drift lesson.
 *
 * Coastline polygons themselves come exclusively from EarthEngine's 25
 * MULLER2019 GPlates snapshots (0–240 Ma in 10 Ma steps). Marker tracks here
 * are illustrative educational pins anchored to verified continental centroids.
 */

export const KEYFRAME_AGES = Object.freeze([240, 200, 160, 120, 80, 40, 0]);

export const GEOLOGIC_PERIODS = Object.freeze([
  {
    id: 'triassic',
    name: 'Triassic',
    era: 'Mesozoic Era',
    startMa: 252,
    endMa: 201,
    color: '#c084fc',
    badgeBg: 'rgba(192, 132, 252, 0.2)',
    summary: 'Peak Pangaea assembly; vast arid interiors, early dinosaurs, and mammal-like reptiles.'
  },
  {
    id: 'jurassic',
    name: 'Jurassic',
    era: 'Mesozoic Era',
    startMa: 201,
    endMa: 145,
    color: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.2)',
    summary: 'Central Atlantic rifting splits Laurasia from Gondwana; lush coastal basins expand.'
  },
  {
    id: 'cretaceous',
    name: 'Cretaceous',
    era: 'Mesozoic Era',
    startMa: 145,
    endMa: 66,
    color: '#4ade80',
    badgeBg: 'rgba(74, 222, 128, 0.2)',
    summary: 'South Atlantic opens, India detaches and races north, high sea levels flood continents.'
  },
  {
    id: 'paleogene',
    name: 'Paleogene',
    era: 'Cenozoic Era',
    startMa: 66,
    endMa: 23,
    color: '#fbbf24',
    badgeBg: 'rgba(251, 191, 36, 0.2)',
    summary: 'India collides with Eurasia raising the Himalayas; Australia separates from Antarctica.'
  },
  {
    id: 'neogene',
    name: 'Neogene & Quaternary',
    era: 'Cenozoic Era',
    startMa: 23,
    endMa: 0,
    color: '#fb923c',
    badgeBg: 'rgba(251, 146, 60, 0.2)',
    summary: 'Continents approach modern positions; Antarctic ice sheets expand and Panama closes.'
  }
]);

export function getGeologicPeriod(ageMa) {
  const age = Math.max(0, Math.min(240, Number(ageMa) || 0));
  if (age > 201) return GEOLOGIC_PERIODS[0];
  if (age > 145) return GEOLOGIC_PERIODS[1];
  if (age > 66) return GEOLOGIC_PERIODS[2];
  if (age > 23) return GEOLOGIC_PERIODS[3];
  return GEOLOGIC_PERIODS[4];
}

export const NARRATIVE_FRAMES = Object.freeze([
  {
    time: 240,
    title: 'Pangaea assembled',
    summary: 'Most major landmasses are locked together in a single supercontinent surrounded by the global Panthalassa Ocean. The Atlantic Ocean has not opened yet, and the southern continents travel together as Gondwana.',
    ocean: 'No Atlantic Ocean yet',
    motion: 'Supercontinent still joined',
    atlanticKmApprox: 0,
    indiaLatApprox: -50,
    guide: [
      'Africa and South America are locked along their continental shelves.',
      'North America and Eurasia form the northern supercontinent mass (Laurasia).',
      'India, Australia, and Antarctica sit far south inside Gondwana.'
    ],
    note: 'MULLER2019 model snapshots (EarthByte, CC BY 4.0) shown at discrete 10 Ma ages.'
  },
  {
    time: 200,
    title: 'Rifting begins',
    summary: 'Mantle heat and lithospheric stretching crack Pangaea. Massive rift volcanism erupts along eastern North America and northwest Africa as North America begins edging away.',
    ocean: 'Atlantic rift beginning',
    motion: 'First major splits',
    atlanticKmApprox: 400,
    indiaLatApprox: -49,
    guide: [
      'Spot the first narrow rift opening between North America and Northwest Africa.',
      'South America still fits tightly against Africa.',
      'India remains anchored between Africa, Madagascar, and Antarctica.'
    ],
    note: 'Continental drift becomes visible once rifting begins, though most landmasses remain clustered.'
  },
  {
    time: 160,
    title: 'Central Atlantic opens',
    summary: 'Seafloor spreading widens the Central Atlantic Ocean. North America and Eurasia separate while Gondwana begins fracturing along eastern Africa.',
    ocean: 'Young Atlantic basin',
    motion: 'North Atlantic widening',
    atlanticKmApprox: 1600,
    indiaLatApprox: -48,
    guide: [
      'North America moves steadily northwest away from Africa.',
      'South America and Africa still fit like puzzle pieces.',
      'Australia and Antarctica remain joined in the far south.'
    ],
    note: 'Ocean basins grow continuously at mid-ocean ridges as new basaltic crust forms.'
  },
  {
    time: 120,
    title: 'South Atlantic opens',
    summary: 'A rift unzips the South Atlantic from south to north. South America pulls away from Africa, India detaches from Gondwana, and Australia begins loosening from Antarctica.',
    ocean: 'Atlantic clearly opening',
    motion: 'South America separates',
    atlanticKmApprox: 2900,
    indiaLatApprox: -47,
    guide: [
      'Compare South America and Africa: their matching coastlines are clearly drifting apart.',
      'India is breaking free to begin its rapid northward crossing of the Tethys Ocean.',
      'Notice how high Cretaceous latitudes stay ice-free on this warm planet.'
    ],
    note: 'Separated but still close, South America and Africa show why Wegener spotted the jigsaw fit.'
  },
  {
    time: 80,
    title: 'India races north',
    summary: 'The Atlantic widens rapidly. India sprints northward across the Tethys Ocean at ~15 cm/yr—the fastest plate motion in recent Earth history—while Australia splits away from Antarctica.',
    ocean: 'Atlantic widening fast',
    motion: 'India sprinting north',
    atlanticKmApprox: 4200,
    indiaLatApprox: -30,
    guide: [
      'Track India crossing the southern Indian Ocean toward Eurasia.',
      'The Atlantic Ocean now forms a continuous north–south seaway.',
      'Australia drifts northeast while Antarctica settles over the South Pole.'
    ],
    note: 'Rapid subduction along the northern Tethys margin pulled the Indian plate northward.'
  },
  {
    time: 40,
    title: 'Collision course',
    summary: 'India collides with Eurasia, buckling the crust upward to raise the Himalayas and Tibetan Plateau. Antarctica becomes isolated by deep ocean currents and starts to freeze.',
    ocean: 'Mature Atlantic basin',
    motion: 'Himalayan uplift underway',
    atlanticKmApprox: 5000,
    indiaLatApprox: 9,
    guide: [
      'India is slamming into southern Asia, closing the ancient Tethys Ocean.',
      'Australia pulls well clear of Antarctica, allowing circum-Antarctic currents to form.',
      'Africa creeps north toward Europe, narrowing the Mediterranean.'
    ],
    note: 'Changing ocean gateways redirect ocean currents and reshape global climate.'
  },
  {
    time: 0,
    title: 'Modern arrangement',
    summary: 'Continents reach their present-day positions. The Atlantic continues widening by ~2.5 cm per year, India remains welded into Asia, and Antarctica sits isolated under thick polar ice.',
    ocean: 'Wide Atlantic Ocean',
    motion: 'Drift continues (~2–7 cm/yr)',
    atlanticKmApprox: 5600,
    indiaLatApprox: 23,
    guide: [
      'The Americas sit thousands of kilometers west of Europe and Africa.',
      'The Himalayan mountain belt marks the ongoing India–Asia collision.',
      'Today is just one snapshot—plates continue moving every year.'
    ],
    note: 'Plates still move at roughly the speed your fingernails grow.'
  }
]);

export function getNarrativeFrame(ageMa) {
  const age = Math.max(0, Math.min(240, Number(ageMa) || 0));
  return NARRATIVE_FRAMES.reduce(
    (best, frame) => (Math.abs(frame.time - age) < Math.abs(best.time - age) ? frame : best),
    NARRATIVE_FRAMES[0]
  );
}

/**
 * Verified continental centroids anchored directly to GPlates MULLER2019 polygons
 * at the 7 keyframe ages (all verified with d3.geoContains === true).
 */
const CONTINENT_TRACKS = Object.freeze([
  {
    id: 'north-america',
    name: 'North America',
    track: { 240: [-27.2, 10.7], 200: [-29.2, 20.4], 160: [-35.0, 26.2], 120: [-41.9, 35.6], 80: [-61.4, 48.0], 40: [-82.1, 49.8], 0: [-93.6, 49.8] }
  },
  {
    id: 'south-america',
    name: 'South America',
    track: { 240: [-33.9, -30.7], 200: [-36.5, -21.4], 160: [-37.7, -22.5], 120: [-34.6, -22.3], 80: [-43.9, -17.3], 40: [-52.6, -12.6], 0: [-58.9, -8.9] }
  },
  {
    id: 'africa',
    name: 'Africa',
    track: { 240: [-3.5, -51.6], 200: [-11.1, -43.6], 160: [-10.1, -42.8], 120: [-2.1, -40.3], 80: [8.7, -27.9], 40: [14.1, -17.5], 0: [22.2, -10.7] }
  },
  {
    id: 'eurasia',
    name: 'Eurasia',
    track: { 240: [23.7, 31.5], 200: [27.2, 35.3], 160: [25.4, 37.5], 120: [26.0, 41.6], 80: [23.5, 49.6], 40: [28.3, 55.3], 0: [37.9, 57.1] }
  },
  {
    id: 'india',
    name: 'India',
    track: { 240: [52.9, -49.7], 200: [39.7, -48.8], 160: [41.1, -48.5], 120: [46.6, -47.8], 80: [51.5, -30.0], 40: [65.6, 8.5], 0: [78.0, 23.2] }
  },
  {
    id: 'australia',
    name: 'Australia',
    track: { 240: [116.6, -52.7], 200: [107.1, -60.8], 160: [106.6, -57.7], 120: [115.7, -50.6], 80: [126.3, -49.2], 40: [125.0, -47.1], 0: [134.2, -25.6] }
  },
  {
    id: 'antarctica',
    name: 'Antarctica',
    track: { 240: [67.7, -72.4], 200: [35.5, -72.4], 160: [43.6, -72.2], 120: [73.2, -74.6], 80: [93.4, -78.7], 40: [86.9, -78.8], 0: [89.0, -79.3] }
  }
]);

const FOSSIL_SUITES = Object.freeze([
  {
    id: 'mesosaurus',
    name: 'Mesosaurus',
    shortName: 'Mesosaurus',
    color: '#38bdf8',
    summary: 'Freshwater reptile (~280 Ma) found only in coastal Brazil and Namibia—impossible to swim across a wide salty Atlantic.',
    sites: [
      {
        region: 'SE South America',
        track: { 240: [-27.5, -41.9], 200: [-30.1, -32.6], 160: [-31.3, -33.7], 120: [-28.2, -33.5], 80: [-37.5, -28.5], 40: [-46.2, -23.8], 0: [-52.5, -20.1] }
      },
      {
        region: 'SW Africa',
        track: { 240: [-9.9, -56.4], 200: [-17.5, -48.4], 160: [-16.5, -47.6], 120: [-8.5, -45.1], 80: [2.3, -32.7], 40: [7.7, -22.3], 0: [15.8, -15.5] }
      }
    ]
  },
  {
    id: 'cynognathus',
    name: 'Cynognathus',
    shortName: 'Cynognathus',
    color: '#fb923c',
    summary: 'Triassic land-dwelling reptile (~240 Ma) whose fossils span central South America and southern Africa.',
    sites: [
      {
        region: 'South America',
        track: { 240: [-32.3, -32.3], 200: [-34.9, -23.0], 160: [-36.1, -24.1], 120: [-33.0, -23.9], 80: [-42.3, -18.9], 40: [-51.0, -14.2], 0: [-57.3, -10.5] }
      },
      {
        region: 'Southern Africa',
        track: { 240: [-6.7, -48.4], 200: [-14.3, -40.4], 160: [-13.3, -39.6], 120: [-5.3, -37.1], 80: [5.5, -24.7], 40: [10.9, -14.3], 0: [19.0, -7.5] }
      }
    ]
  },
  {
    id: 'lystrosaurus',
    name: 'Lystrosaurus',
    shortName: 'Lystrosaurus',
    color: '#fbbf24',
    summary: 'Early Triassic land herbivore found across Africa, India, and Antarctica.',
    sites: [
      {
        region: 'Africa',
        track: { 240: [-3.5, -51.6], 200: [-11.1, -43.6], 160: [-10.1, -42.8], 120: [-2.1, -40.3], 80: [8.7, -27.9], 40: [14.1, -17.5], 0: [22.2, -10.7] }
      },
      {
        region: 'India',
        track: { 240: [52.9, -49.7], 200: [39.7, -48.8], 160: [41.1, -48.5], 120: [46.6, -47.8], 80: [51.5, -30.0], 40: [65.6, 8.5], 0: [78.0, 23.2] }
      },
      {
        region: 'Antarctica',
        track: { 240: [67.7, -72.4], 200: [35.5, -72.4], 160: [43.6, -72.2], 120: [73.2, -74.6], 80: [93.4, -78.7], 40: [86.9, -78.8], 0: [89.0, -79.3] }
      }
    ]
  },
  {
    id: 'glossopteris',
    name: 'Glossopteris',
    shortName: 'Glossopteris',
    color: '#4ade80',
    summary: 'Permian seed fern with heavy seeds—its fossils unite all five southern Gondwana landmasses, including ice-covered Antarctica.',
    sites: [
      {
        region: 'South America',
        track: { 240: [-33.9, -30.7], 200: [-36.5, -21.4], 160: [-37.7, -22.5], 120: [-34.6, -22.3], 80: [-43.9, -17.3], 40: [-52.6, -12.6], 0: [-58.9, -8.9] }
      },
      {
        region: 'Africa',
        track: { 240: [-3.5, -51.6], 200: [-11.1, -43.6], 160: [-10.1, -42.8], 120: [-2.1, -40.3], 80: [8.7, -27.9], 40: [14.1, -17.5], 0: [22.2, -10.7] }
      },
      {
        region: 'India',
        track: { 240: [52.9, -49.7], 200: [39.7, -48.8], 160: [41.1, -48.5], 120: [46.6, -47.8], 80: [51.5, -30.0], 40: [65.6, 8.5], 0: [78.0, 23.2] }
      },
      {
        region: 'Antarctica',
        track: { 240: [67.7, -72.4], 200: [35.5, -72.4], 160: [43.6, -72.2], 120: [73.2, -74.6], 80: [93.4, -78.7], 40: [86.9, -78.8], 0: [89.0, -79.3] }
      },
      {
        region: 'Australia',
        track: { 240: [116.6, -52.7], 200: [107.1, -60.8], 160: [106.6, -57.7], 120: [115.7, -50.6], 80: [126.3, -49.2], 40: [125.0, -47.1], 0: [134.2, -25.6] }
      }
    ]
  }
]);

function interpolateTrack(track, ageMa) {
  const age = Math.max(0, Math.min(240, Number(ageMa) || 0));
  if (track[age]) return track[age];
  // KEYFRAME_AGES is descending: [240, 200, 160, 120, 80, 40, 0]
  for (let i = 0; i < KEYFRAME_AGES.length - 1; i++) {
    const hi = KEYFRAME_AGES[i];
    const lo = KEYFRAME_AGES[i + 1];
    if (age <= hi && age >= lo) {
      const t = (hi - age) / (hi - lo);
      const a = track[hi];
      const b = track[lo];
      return [
        Number((a[0] + (b[0] - a[0]) * t).toFixed(2)),
        Number((a[1] + (b[1] - a[1]) * t).toFixed(2))
      ];
    }
  }
  return track[0];
}

export function getContinentLabels(ageMa) {
  const age = Math.max(0, Math.min(240, Number(ageMa) || 0));
  return CONTINENT_TRACKS.map((entry) => ({
    id: entry.id,
    name: entry.name,
    coords: interpolateTrack(entry.track, age)
  }));
}

export function getFossilMarkers(ageMa) {
  const age = Math.max(0, Math.min(240, Number(ageMa) || 0));
  return FOSSIL_SUITES.map((suite) => ({
    id: suite.id,
    name: suite.name,
    shortName: suite.shortName,
    color: suite.color,
    summary: suite.summary,
    points: suite.sites.map((site) => ({
      region: site.region,
      coords: interpolateTrack(site.track, age)
    }))
  }));
}

export const TECTONIC_EVENTS = Object.freeze([
  {
    id: 'panthalassa',
    label: 'Panthalassa Ocean',
    kind: 'ocean',
    minAge: 180,
    maxAge: 240,
    coords: [-140, 5],
    detail: 'Single global super-ocean surrounding Pangaea.'
  },
  {
    id: 'tethys',
    label: 'Tethys Ocean',
    kind: 'ocean',
    minAge: 50,
    maxAge: 240,
    coords: [55, 10],
    detail: 'Equatorial embayment between Laurasia and Gondwana that closed as India and Africa moved north.'
  },
  {
    id: 'central-rift',
    label: 'Central Atlantic Rift',
    kind: 'divergent',
    minAge: 150,
    maxAge: 210,
    coords: [-22, 16],
    detail: 'Crustal stretching and flood basalts crack Pangaea between North America and NW Africa.'
  },
  {
    id: 'south-rift',
    label: 'South Atlantic Rift',
    kind: 'divergent',
    minAge: 90,
    maxAge: 140,
    coords: [-18, -32],
    detail: 'Divergent rifting unzips South America away from Africa.'
  },
  {
    id: 'mid-atlantic',
    label: 'Mid-Atlantic Ridge',
    kind: 'divergent',
    minAge: 0,
    maxAge: 110,
    coords: [-32, 15],
    detail: 'Active divergent boundary creating new basaltic ocean floor at ~2.5 cm/yr.'
  },
  {
    id: 'india-collision',
    label: 'Himalayan Collision Zone',
    kind: 'convergent',
    minAge: 0,
    maxAge: 50,
    coords: [82, 29],
    detail: 'Convergent continental collision between India and Eurasia raising the Himalayas.'
  },
  {
    id: 'circumpolar',
    label: 'Southern Ocean Opening',
    kind: 'divergent',
    minAge: 0,
    maxAge: 50,
    coords: [120, -60],
    detail: 'Australia pulls away from Antarctica, opening deep circumpolar circulation.'
  }
]);

export function getTectonicEvents(ageMa) {
  const age = Math.max(0, Math.min(240, Number(ageMa) || 0));
  return TECTONIC_EVENTS.filter((ev) => age >= ev.minAge && age <= ev.maxAge);
}

export function classifyPaleolatitude(lat) {
  const absLat = Math.abs(Number(lat) || 0);
  if (absLat < 23.5) {
    return {
      belt: 'Tropical / Equatorial',
      clue: 'Warm year-round solar angle; supports coral reefs, evaporites, and tropical coal swamps.'
    };
  }
  if (absLat < 35) {
    return {
      belt: 'Subtropical Arid Belt',
      clue: 'Descending dry air masses favor vast deserts and red sandstone beds.'
    };
  }
  if (absLat < 60) {
    return {
      belt: 'Temperate Belt',
      clue: 'Seasonal mid-latitude climate with shifting storm tracks and forested basins.'
    };
  }
  return {
    belt: 'Subpolar / Polar',
    clue: 'Low sun angles and long winters; cold enough for continental ice sheets when ocean gateways isolate poles.'
  };
}

/**
 * Seafloor spreading calculation.
 * 1 cm/yr = 1e-5 km/yr = 10 km/Ma.
 * Therefore crustAgeMa = distanceKm / (halfRateCmPerYr * 10).
 */
export function computeSeafloorMetrics(distanceKm, halfRateCmPerYr) {
  const d = Math.abs(Number(distanceKm) || 0);
  const halfRate = Math.max(0.1, Number(halfRateCmPerYr) || 2.5);
  const fullRateCmPerYr = Number((halfRate * 2).toFixed(2));
  const crustAgeMa = Number((d / (halfRate * 10)).toFixed(2));
  return {
    distanceKm: Number(d.toFixed(1)),
    halfRateCmPerYr: Number(halfRate.toFixed(2)),
    fullRateCmPerYr,
    crustAgeMa,
    isSymmetric: true
  };
}

export const SPEED_PRESETS = Object.freeze([
  { id: 'atlantic', label: 'Mid-Atlantic Ridge', rateCmPerYr: 2.5, note: 'Typical slow seafloor spreading rate' },
  { id: 'fingernail', label: 'Fingernail Growth', rateCmPerYr: 3.5, note: 'Human fingernail growth (~3.5 cm/yr)' },
  { id: 'san-andreas', label: 'San Andreas Fault', rateCmPerYr: 5.0, note: 'Transform slip between Pacific & N. American plates' },
  { id: 'australia', label: 'Australia Drift', rateCmPerYr: 7.0, note: 'Fastest major continent moving northward today' },
  { id: 'india', label: 'India (Cretaceous)', rateCmPerYr: 15.0, note: 'Peak sprint across the Tethys Ocean (~80–55 Ma)' }
]);

export function computeDriftDistance(rateCmPerYr, years) {
  const rate = Math.max(0, Number(rateCmPerYr) || 0);
  const yrs = Math.max(0, Number(years) || 0);
  const cm = rate * yrs;
  const meters = cm / 100;
  const km = cm / 100000;
  const miles = km * 0.621371;

  let benchmark = 'Less than a finger width';
  if (km >= 40075) benchmark = `${(km / 40075).toFixed(1)}× Earth's circumference`;
  else if (km >= 5570) benchmark = `${(km / 5570).toFixed(1)}× the New York–London Atlantic crossing`;
  else if (km >= 1000) benchmark = 'Continental-scale ocean basin opening';
  else if (km >= 42.195) benchmark = `${(km / 42.195).toFixed(1)}× marathon distances`;
  else if (km >= 1) benchmark = `${km.toFixed(1)} km (across a city)`;
  else if (meters >= 100) benchmark = 'Length of a soccer pitch';
  else if (meters >= 10) benchmark = 'Length of a school classroom';
  else if (meters >= 1) benchmark = 'About one adult stride';

  return { cm, meters, km, miles, benchmark };
}

export const MISSIONS = Object.freeze([
  {
    id: 'pangaea-fossils',
    title: 'Connect Gondwana Fossils',
    detail: 'Inspect Pangaea (200–240 Ma) with the Fossil Clues overlay turned on.'
  },
  {
    id: 'atlantic-unzip',
    title: 'Compare Then & Now',
    detail: 'Turn on the 0 Ma Outline overlay while viewing an ancient snapshot (100+ Ma).'
  },
  {
    id: 'globe-south-pole',
    title: 'Rotate to Gondwana',
    detail: 'Switch to 3D Globe view and tilt into the Southern Hemisphere (≤ −25° lat).'
  },
  {
    id: 'probe-paleolatitude',
    title: 'Probe Ancient Crust',
    detail: 'Click directly on the map or globe at 100+ Ma to inspect paleolatitude.'
  }
]);

export function evaluateMissions(telemetry) {
  const t = telemetry || {};
  const completed = {
    'pangaea-fossils': Boolean(t.sawPangaeaFossils),
    'atlantic-unzip': Boolean(t.comparedAncientWithModern),
    'globe-south-pole': Boolean(t.visitedGlobeSouth),
    'probe-paleolatitude': Boolean(t.probedAncientCrust)
  };
  const count = Object.values(completed).filter(Boolean).length;
  return { completed, count, total: MISSIONS.length };
}

export const QUIZ_QUESTIONS = Object.freeze([
  {
    id: 'pd-q1',
    prompt: '1. Why did geologists initially reject Alfred Wegener’s 1912 continental drift hypothesis?',
    answer: 'mechanism',
    options: [
      { value: 'fossils', label: 'His fossil evidence was discovered to be fabricated' },
      { value: 'mechanism', label: 'He lacked a credible physical mechanism explaining how solid continents could move across Earth' },
      { value: 'coastlines', label: 'Bathymetric mapping proved Africa and South America cannot fit together' }
    ],
    explanation: 'Wegener proposed continents plowed through solid ocean basalt via tidal forces; the true mechanism—rigid lithospheric plates carried by seafloor spreading and subduction—was discovered in the 1960s.'
  },
  {
    id: 'pd-q2',
    prompt: '2. Which physical force is recognized by geophysicists as the dominant driver of plate motion?',
    answer: 'slab-pull',
    options: [
      { value: 'tides', label: 'Tidal drag from the Moon’s gravitational pull' },
      { value: 'slab-pull', label: 'Slab pull: cold, dense oceanic lithosphere sinking into the mantle at subduction trenches' },
      { value: 'coriolis', label: 'Earth’s rotational Coriolis force pushing continents westward' }
    ],
    explanation: 'Cooling oceanic lithosphere becomes denser than the underlying asthenosphere and sinks at subduction zones, pulling the rest of the tectonic plate behind it.'
  },
  {
    id: 'pd-q3',
    prompt: '3. How did symmetrical magnetic stripes on the seafloor prove seafloor spreading?',
    answer: 'spreading',
    options: [
      { value: 'magnetism', label: 'They showed Earth’s magnetic poles have remained frozen in one direction' },
      { value: 'spreading', label: 'Cooling basalt at mid-ocean ridges records geomagnetic reversals, producing mirror-image age bands on both sides of the ridge' },
      { value: 'iron', label: 'Iron mines on continents magnetized the surrounding ocean water' }
    ],
    explanation: 'Because magma cools symmetrically on both flanks of a mid-ocean ridge, Vine, Matthews, and Morley realized alternating normal/reversed stripes act like a two-sided tape recorder of ocean growth.'
  },
  {
    id: 'pd-q4',
    prompt: '4. According to the GPlates reconstruction, in what order did the Atlantic Ocean open?',
    answer: 'north-first',
    options: [
      { value: 'simultaneous', label: 'The entire Atlantic from Greenland to Antarctica split open at the exact same instant at 240 Ma' },
      { value: 'north-first', label: 'The Central/North Atlantic began opening first (~200–160 Ma), followed later by the South Atlantic (~130–120 Ma)' },
      { value: 'south-first', label: 'The South Atlantic opened at 240 Ma while North America stayed welded to Africa until 10 Ma' }
    ],
    explanation: 'Rifting began between North America and NW Africa around 200 Ma; South America did not begin pulling away from Africa until roughly 130–120 Ma.'
  },
  {
    id: 'pd-q5',
    prompt: '5. If a mid-ocean ridge spreads at a half-rate of 2.5 cm/yr (5.0 cm/yr total widening), how wide is the ocean basin after 100 million years?',
    answer: '5000km',
    options: [
      { value: '500km', label: '500 km' },
      { value: '2500km', label: '2,500 km' },
      { value: '5000km', label: '5,000 km' }
    ],
    explanation: '5.0 cm/yr × 100,000,000 yr = 5 × 10⁸ cm = 5,000 km—comparable to the width of the modern Atlantic Ocean!'
  }
]);

export function gradeQuiz(answers) {
  const input = answers || {};
  let score = 0;
  const details = QUIZ_QUESTIONS.map((q) => {
    const selected = input[q.id] || '';
    const correct = selected === q.answer;
    if (correct) score += 1;
    return {
      id: q.id,
      selected,
      correct,
      explanation: q.explanation
    };
  });
  return { score, total: QUIZ_QUESTIONS.length, details };
}

/* ── Extended Textbook & Plate Visualization Helpers ── */

/**
 * Parsons & Sclater (1977) thermal boundary-layer subsidence estimate for
 * oceanic seafloor depth as a function of lithospheric age (Ma).
 * Returns depth below sea level in km.
 */
export function parsonsSclaterDepthKm(ageMa) {
  const t = Math.max(0, Number(ageMa) || 0);
  if (t <= 70) return Number((2.5 + 0.35 * Math.sqrt(t)).toFixed(2));
  // Plate cooling asymptote toward ~6.4 km for very old crust
  const d = 6.4 - 3.2 * Math.exp(-t / 62.8);
  return Number(Math.min(6.2, Math.max(5.43, d)).toFixed(2));
}

/**
 * Compute approximate plate speed (cm/yr) from a volcanic hotspot chain
 * distance (km) and radiometric age difference (Ma).
 * 1 km / 1 Ma = 0.1 cm/yr.
 */
export function computeHotspotSpeed(distanceKm, ageDiffMa) {
  const d = Math.max(0, Number(distanceKm) || 0);
  const dt = Math.max(0.01, Number(ageDiffMa) || 1);
  return Number((d / dt * 0.1).toFixed(2));
}

function sphericalDistanceKm(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Real great-circle velocity vectors derived directly from the verified
 * GPlates MULLER2019 continental centroid tracks.
 */
export function getContinentVelocityVectors(ageMa) {
  const age = Math.max(0, Math.min(240, Number(ageMa) || 0));
  // Step forward in geologic time (toward smaller Ma); at 0 Ma look back 20 Ma.
  const tStart = age <= 10 ? 20 : age;
  const tEnd = age <= 10 ? 0 : Math.max(0, age - 20);
  const dtMa = Math.max(1, tStart - tEnd);

  return CONTINENT_TRACKS.map((entry) => {
    const from = interpolateTrack(entry.track, tStart);
    const to = interpolateTrack(entry.track, tEnd);
    const distKm = sphericalDistanceKm(from, to);
    const cmPerYr = Number(((distKm / dtMa) * 0.1).toFixed(1));
    return {
      id: entry.id,
      name: entry.name,
      origin: interpolateTrack(entry.track, age),
      from,
      to,
      cmPerYr
    };
  });
}

export const MAJOR_PLATE_METADATA = Object.freeze({
  PA: { type: 'Oceanic', speedCmYr: '7–11', color: '#38bdf8', note: 'Largest tectonic plate (~103 million km²); bordered by the Pacific Ring of Fire subduction trenches.' },
  NA: { type: 'Mixed', speedCmYr: '2–3', color: '#a78bfa', note: 'Carries North America, Greenland, and the western North Atlantic seafloor from the Mid-Atlantic Ridge.' },
  SA: { type: 'Mixed', speedCmYr: '2.5–3.5', color: '#4ade80', note: 'Drifts westward away from Africa while overriding the subducting Nazca Plate beneath the Andes.' },
  AF: { type: 'Mixed', speedCmYr: '2–2.5', color: '#fbbf24', note: 'Slow-moving plate splitting internally along the East African Rift Valley.' },
  EU: { type: 'Mixed', speedCmYr: '1–2', color: '#fb923c', note: 'Mostly continental Eurasia; absorbing India’s collision along the Himalayan–Tibetan orogen.' },
  AU: { type: 'Mixed', speedCmYr: '6–7', color: '#2dd4bf', note: 'Fastest-moving major continent today, advancing northeast toward Indonesia and Eurasia.' },
  IN: { type: 'Mixed', speedCmYr: '4–5', color: '#f472b6', note: 'Once raced at ~15 cm/yr in the Cretaceous; still drives Himalayan uplift and earthquakes.' },
  AN: { type: 'Mixed', speedCmYr: '1–2', color: '#bae6fd', note: 'Surrounded almost entirely by divergent spreading ridges; centered over the South Pole.' },
  NZ: { type: 'Oceanic', speedCmYr: '6–8', color: '#60a5fa', note: 'Subducts rapidly beneath South America along the Peru–Chile Trench, raising the Andes.' },
  CO: { type: 'Oceanic', speedCmYr: '6–7', color: '#818cf8', note: 'Small, dense oceanic plate sinking beneath Central America and Mexico.' },
  JF: { type: 'Oceanic', speedCmYr: '3–4', color: '#34d399', note: 'Remnant of the ancient Farallon Plate; feeds the Cascade volcanoes and megathrust quakes.' },
  AR: { type: 'Continental', speedCmYr: '2–3', color: '#facc15', note: 'Splitting from Africa at the Red Sea and colliding north into Eurasia (Zagros Mountains).' },
  PH: { type: 'Oceanic', speedCmYr: '6–8', color: '#fb7185', note: 'Oceanic plate ringed by deep trenches including the Mariana Trench (~11 km deep).' },
  CA: { type: 'Mixed', speedCmYr: '2', color: '#c084fc', note: 'Small plate bordered by the Lesser Antilles subduction arc and northern transform faults.' },
  SC: { type: 'Oceanic', speedCmYr: '2', color: '#67e8f9', note: 'Narrow plate wedged between South America and Antarctica.' }
});

export const BOUNDARY_REGIMES = Object.freeze([
  {
    id: 'divergent',
    title: 'Divergent Boundary',
    subtitle: 'Seafloor Spreading & Continental Rifting',
    stress: 'Tensional (pulling apart)',
    crustAction: 'Constructive — creates new basaltic crust',
    depthQuakes: 'Shallow (0–30 km)',
    magmatism: 'Decompression melting of mantle → basalt',
    rate: '1–16 cm/yr full spreading',
    examples: 'Mid-Atlantic Ridge, East Pacific Rise, Red Sea, East African Rift',
    summary: 'As plates separate, hot asthenospheric mantle rises and undergoes decompression melting. Basaltic magma fills the axial rift, solidifying into pillow lavas, sheeted dikes, and gabbro while locking in Earth’s magnetic polarity.'
  },
  {
    id: 'convergent-oc',
    title: 'Convergent · Oceanic–Continental',
    subtitle: 'Subduction Trench & Continental Volcanic Arc',
    stress: 'Compressional (pushing together)',
    crustAction: 'Destructive — dense oceanic slab recycled',
    depthQuakes: 'Shallow to deep (0–700 km, Wadati–Benioff zone)',
    magmatism: 'Flux melting from slab water → andesite/rhyolite',
    rate: '3–10 cm/yr convergence',
    examples: 'Andes Mountains (Peru–Chile Trench), Cascades (Juan de Fuca)',
    summary: 'Older, denser oceanic basalt (~3.0 g/cm³) dives beneath buoyant continental granite (~2.7 g/cm³). Water expelled from the sinking slab lowers mantle melting temperature, triggering explosive continental arc volcanism.'
  },
  {
    id: 'convergent-oo',
    title: 'Convergent · Oceanic–Oceanic',
    subtitle: 'Deep Ocean Trench & Volcanic Island Arc',
    stress: 'Compressional (subduction)',
    crustAction: 'Destructive — older, colder oceanic plate sinks',
    depthQuakes: 'Shallow to deep (0–700 km)',
    magmatism: 'Flux melting → basaltic–andesitic island arcs',
    rate: '5–11 cm/yr convergence',
    examples: 'Mariana Trench (~10.9 km deep), Japan, Aleutian Islands, Tonga',
    summary: 'When two oceanic plates collide, the older, colder, and therefore denser plate subducts beneath the younger one. Melt rises through the overriding seafloor to build curved chains of volcanic islands.'
  },
  {
    id: 'convergent-cc',
    title: 'Convergent · Continental–Continental',
    subtitle: 'Orogenic Collision & Suture Zone',
    stress: 'Extreme compression & crustal shortening',
    crustAction: 'Crustal thickening (~60–75 km double root)',
    depthQuakes: 'Shallow to intermediate, very high magnitude',
    magmatism: 'Minimal active volcanism; regional metamorphism',
    rate: '2–5 cm/yr collision',
    examples: 'Himalayas & Tibetan Plateau, Alps, Zagros Mountains',
    summary: 'After an intervening ocean fully subducts, buoyant continental blocks resist sinking. Thrust faults stack crust upward and downward into towering mountain belts supported by deep isostatic roots.'
  },
  {
    id: 'transform',
    title: 'Transform Boundary',
    subtitle: 'Strike-Slip Offsets & Fracture Zones',
    stress: 'Shear (horizontal grinding past)',
    crustAction: 'Conservative — crust neither created nor destroyed',
    depthQuakes: 'Shallow (0–25 km), frequent & damaging',
    magmatism: 'Virtually none (rare small pull-apart basins)',
    rate: '2–6 cm/yr lateral slip',
    examples: 'San Andreas Fault (CA), Alpine Fault (NZ), North Anatolian Fault',
    summary: 'First recognized by J. Tuzo Wilson (1965), transform faults link offset segments of spreading ridges and subduction zones across Earth’s curved surface, accommodating lateral slip without creating or destroying crust.'
  },
  {
    id: 'hotspot',
    title: 'Intraplate Mantle Hotspot',
    subtitle: 'Fixed Plume & Age-Progressive Seamount Chain',
    stress: 'Thermal uplift & intraplate volcanism',
    crustAction: 'Adds volcanic shields atop moving plate',
    depthQuakes: 'Shallow harmonic tremor & dike swarms',
    magmatism: 'Deep plume decompression → ocean-island basalt',
    rate: 'Track records absolute plate motion (~8–9 cm/yr)',
    examples: 'Hawaiʻi–Emperor Seamount Chain, Yellowstone, Réunion, Galápagos',
    summary: 'Because a mantle plume stays nearly stationary while a lithospheric plate glides over it, older volcanoes drift away, cool, erode, and subside—creating a measurable ruler of both plate speed and direction changes (note the sharp ~47 Ma bend in the Hawaiʻi–Emperor chain).'
  }
]);

export const EARTH_LAYERS_TABLE = Object.freeze([
  { layer: 'Continental Crust', kind: 'Chemical', depth: '0–35 (to 70) km', density: '2.6–2.8 g/cm³', state: 'Solid, brittle', composition: 'Granitic / felsic rocks (Si, Al, O)' },
  { layer: 'Oceanic Crust', kind: 'Chemical', depth: '0–7 km', density: '2.9–3.0 g/cm³', state: 'Solid, brittle', composition: 'Basalt & gabbro (Fe, Mg, Si)' },
  { layer: 'Lithosphere', kind: 'Mechanical', depth: '0–100+ km', density: '2.7–3.3 g/cm³', state: 'Rigid plates', composition: 'Crust + uppermost lithospheric mantle' },
  { layer: 'Asthenosphere', kind: 'Mechanical', depth: '~100–410 km', density: '3.3–3.6 g/cm³', state: 'Ductile solid creep', composition: 'Hot peridotite (~1–2% partial melt)' },
  { layer: 'Lower Mantle (Mesosphere)', kind: 'Both', depth: '660–2,890 km', density: '4.4–5.6 g/cm³', state: 'Stiff, convecting solid', composition: 'High-pressure Mg-silicate perovskite' },
  { layer: 'Outer Core', kind: 'Both', depth: '2,890–5,150 km', density: '9.9–12.2 g/cm³', state: 'Liquid (blocks S-waves)', composition: 'Molten Fe–Ni alloy (geodynamo!)' },
  { layer: 'Inner Core', kind: 'Both', depth: '5,150–6,371 km', density: '12.8–13.1 g/cm³', state: 'Solid (extreme pressure)', composition: 'Crystalline Fe–Ni alloy (~5,400 °C)' }
]);

export const SUPERCONTINENT_CYCLE = Object.freeze([
  { name: 'Nuna / Columbia', age: '~1.8–1.5 Ga', note: 'Early Proterozoic assembly uniting ancestral cores of North America, Baltica, and Siberia.' },
  { name: 'Rodinia', age: '~1.1–0.75 Ga', note: 'Neoproterozoic supercontinent whose breakup triggered equatorial rifting and Snowball Earth glaciations.' },
  { name: 'Pannotia', age: '~0.63–0.55 Ga', note: 'Short-lived assembly near the Ediacaran–Cambrian boundary just before the Cambrian explosion.' },
  { name: 'Pangaea', age: '~335–175 Ma', note: 'Most recent supercontinent, uniting Laurasia and Gondwana around the Tethys Ocean.' },
  { name: 'Future Assembly?', age: '+200–250 Ma', note: 'Geologists model candidates such as Pangaea Proxima (Atlantic closes), Amasia (Arctic closes), or Aurica.' }
]);

export const BONUS_CHALLENGE_QUESTIONS = Object.freeze([
  {
    id: 'pd-b1',
    prompt: 'Challenge 1: Why does oceanic crust rarely exceed ~200 million years in age, while continental cratons survive for >3 billion years?',
    options: [
      { value: 'erosion', label: 'Ocean water chemically dissolves basalt in 200 million years' },
      { value: 'density', label: 'Cold oceanic lithosphere grows denser than the asthenosphere and subducts, whereas buoyant granite resists subduction' },
      { value: 'volcanoes', label: 'Continents stopped experiencing plate motion during the Jurassic' }
    ],
    answer: 'density',
    explanation: 'Oceanic basalt cools into dense lithosphere (>3.3 g/cm³ including mantle lid) and gets recycled into subduction trenches, while felsic continental crust (~2.7 g/cm³) stays too buoyant to sink.'
  },
  {
    id: 'pd-b2',
    prompt: 'Challenge 2: Hawaiʻi (0 Ma) sits ~2,400 km southeast of Midway Atoll (~27.7 Ma). Roughly how fast has the Pacific Plate moved over the hotspot?',
    options: [
      { value: 'slow', label: '~0.9 cm/yr' },
      { value: 'fast', label: '~8.7 cm/yr' },
      { value: 'extreme', label: '~87 cm/yr' }
    ],
    answer: 'fast',
    explanation: 'v = d / t = 2,400 km / 27.7 Ma = 86.6 km/Ma ≈ 8.7 cm/yr — confirming GPS satellite measurements of the Pacific Plate!'
  },
  {
    id: 'pd-b3',
    prompt: 'Challenge 3: What does the sharp 1963 seismic discovery of a Wadati–Benioff zone (earthquakes sloping from 0 to ~700 km deep) reveal?',
    options: [
      { value: 'slab', label: 'A cold, brittle oceanic slab descending deep into the hot mantle beneath a trench' },
      { value: 'tide', label: 'Tidal flexing of continental shelf sands' },
      { value: 'ridge', label: 'Shallow tension faults at mid-ocean spreading ridges' }
    ],
    answer: 'slab',
    explanation: 'Deep earthquakes only occur inside cold, brittle rock. An inclined plane of foci down to ~700 km directly maps a subducting oceanic plate entering the mantle.'
  }
]);
