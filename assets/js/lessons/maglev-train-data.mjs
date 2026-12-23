/**
 * Pure simulation data, mechanical anatomy definitions, camera/deconstruction
 * presets, and physics telemetry math for the 3D EMS Maglev Train Anatomy Lab.
 * Zero DOM dependencies so every calculation can be unit-tested in Node.
 */

export const POLE_PITCH_M = 0.258;
export const AIR_DENSITY_KG_M3 = 1.225;
export const DRAG_CD = 0.26;
export const FRONTAL_AREA_M2 = 11.2;

export const MAGLEV_MODULES = [
  {
    id: 'guideway',
    index: 1,
    name: 'Elevated T-Beam Guideway & Stator Packs',
    shortName: 'T-Beam Guideway',
    category: 'Infrastructure',
    accent: '#64748b',
    cameraPreset: 'crossSection',
    explode: [0, -1.15, 0],
    specs: [
      'Pre-stressed concrete T-beam',
      'Laminated silicon-steel stator packs',
      '3-phase copper windings',
      'Side steel guidance rails',
    ],
    tagline: 'Precision concrete girder carrying the trackside linear motor coils and ferromagnetic reaction rails.',
    howItWorks:
      'Instead of carrying the main propulsion motor onboard, the elevated T-beam embeds laminated stator packs with 3-phase windings along the underside of its two outer wings. Alternating current creates a traveling magnetic wave that pulls the train forward.',
    whyNeeded:
      'Putting the heavy propulsion windings inside the guideway keeps the train lighter and eliminates overhead catenary wires that would snap or spark at 400+ km/h.',
    tradeoff:
      'High upfront civil construction cost: every kilometer of elevated beam must be laser-aligned to millimeter tolerances so the 10 cm suspension loop remains stable.',
  },
  {
    id: 'bogie',
    index: 2,
    name: 'Wrap-Around Levitation Bogie (C-Arm Chassis)',
    shortName: 'Wrap-Around Bogie',
    category: 'Undercarriage',
    accent: '#0a7884',
    cameraPreset: 'underBogie',
    explode: [0, -0.42, 0],
    specs: [
      'Articulated aluminum C-arms',
      'Failsafe wrap-around geometry',
      'Emergency graphite landing skids',
      'Zero wheel-bearing friction',
    ],
    tagline: 'C-shaped structural frames that hook underneath the T-beam wings so the train cannot derail.',
    howItWorks:
      'Two articulated bogie frames straddle the top of the guideway and curl inward underneath the T-beam flanges. Because the support magnets sit below the steel stator rails, pulling upward lifts the bogie and cabin off the beam.',
    whyNeeded:
      'Mechanical interlocking around the T-shaped track physically prevents the vehicle from lifting off or derailing even in severe crosswinds or tight banked curves.',
    tradeoff:
      'Track switches require bending massive steel guideway sections mechanically rather than flipping simple rail tongues.',
  },
  {
    id: 'levitation',
    index: 3,
    name: 'EMS Support Electromagnets (Lift Coils)',
    shortName: 'Lift Magnets',
    category: 'Levitation',
    accent: '#2ec4b6',
    cameraPreset: 'underBogie',
    explode: [0, -0.78, 0.72],
    specs: [
      'Electromagnetic Suspension (EMS)',
      'Copper-wound U-core poles',
      'Attract upward to stator iron',
      'Hovers even at 0 km/h',
    ],
    tagline: 'Upward-facing DC electromagnets mounted inside the lower C-arms that pull the train up toward the track.',
    howItWorks:
      'Direct current energizes copper coils wrapped around laminated steel cores. Because these magnets sit directly underneath the guideway’s ferromagnetic stator packs, magnetic attraction pulls the entire bogie upward until the air gap stabilizes.',
    whyNeeded:
      'Unlike electrodynamic (EDS) maglevs that need rubber wheels below 100 km/h, attractive EMS magnets lift the train cleanly from a complete standstill.',
    tradeoff:
      'Attractive magnetic force grows rapidly as the gap shrinks (inverse-square behavior), making open-loop hovering inherently unstable without millisecond feedback control.',
  },
  {
    id: 'guidance',
    index: 4,
    name: 'Lateral Guidance Magnets & Eddy-Current Brakes',
    shortName: 'Guidance & Brakes',
    category: 'Guidance',
    accent: '#f59e0b',
    cameraPreset: 'crossSection',
    explode: [0, -0.22, -1.05],
    specs: [
      'Side-facing centering coils',
      'Solid steel guidance rails',
      'Non-contact eddy-current brakes',
      'Mechanical skid backup',
    ],
    tagline: 'Side-mounted electromagnets that keep the bogie centered on the T-beam without rubbing against the walls.',
    howItWorks:
      'Paired electromagnets along the inner vertical walls of the C-arm pull horizontally toward steel guide rails on both flanks of the T-beam. When a gust pushes the train sideways, the nearer rail’s pull is countered by boosting the opposite coil.',
    whyNeeded:
      'At 430 km/h, even slight lateral contact would create destructive friction and heat. Magnetic centering plus eddy-current braking handles curves and stops cleanly.',
    tradeoff:
      'Requires dedicated power electronics and cooling channels separate from the vertical lift coils to respond independently to crosswinds.',
  },
  {
    id: 'propulsion',
    index: 5,
    name: 'Linear Synchronous Motor (LSM) & Inverter Bay',
    shortName: 'Linear Motor Bay',
    category: 'Propulsion',
    accent: '#10b981',
    cameraPreset: 'side',
    explode: [0.55, 0.28, 0.95],
    specs: [
      'Onboard excitation field poles',
      'Linear generator pickup coils',
      'Underfloor power inverters',
      'Regenerative braking mode',
    ],
    tagline: 'The onboard magnetic half of a giant “unrolled” electric motor—plus inductive coils that harvest power without wires.',
    howItWorks:
      'The train’s lift magnets double as the rotor poles of a Linear Synchronous Motor: they lock onto the moving magnetic wave running down the guideway stator. Meanwhile, harmonic ripple in the track teeth induces electricity in pickup coils to recharge onboard batteries.',
    whyNeeded:
      'Eliminates heavy traction motors, gearboxes, and axles while turning the guideway itself into an adjustable accelerator and regenerative brake.',
    tradeoff:
      'At low speeds, inductive power harvesting drops to zero, so onboard batteries must supply full levitation current while parked or crawling in stations.',
  },
  {
    id: 'sensors',
    index: 6,
    name: 'Air-Gap Sensors & Active PID Feedback Controller',
    shortName: 'Gap Sensors & PID',
    category: 'Control Loop',
    accent: '#38bdf8',
    cameraPreset: 'underBogie',
    explode: [1.15, 0.62, -0.78],
    specs: [
      'Optical & eddy-current gap probes',
      '4,000+ Hz feedback loop',
      'Dual-redundant PID computers',
      'Chopper current modulators',
    ],
    tagline: 'High-speed electronic nervous system that measures the air gap thousands of times per second and trims coil current.',
    howItWorks:
      'Laser and inductive sensors at all four corners of each bogie continuously sample the distance to the stator rail. Dual-redundant PID controllers adjust PWM power choppers within fractions of a millisecond to damp bounce before the train touches or slams.',
    whyNeeded:
      'Earnshaw’s theorem proves static magnets cannot hold a stable balance on their own; real-time active feedback is what turns magnetic pull into a smooth hover.',
    tradeoff:
      'Adds strict safety-critical software and redundancy requirements—every magnet module uses isolated fail-safe power buses and independent backup channels.',
  },
  {
    id: 'suspension',
    index: 7,
    name: 'Pneumatic Air-Springs & Cabin Subfloor',
    shortName: 'Secondary Air-Springs',
    category: 'Ride Comfort',
    accent: '#a855f7',
    cameraPreset: 'side',
    explode: [0, 0.42, 0],
    specs: [
      '8 pneumatic rubber air-springs',
      'Hydraulic lateral dampers',
      'Honeycomb aluminum subfloor',
      'Decouples bogie micro-vibration',
    ],
    tagline: 'Secondary pneumatic cushions separating the passenger cabin floor from the stiff electromagnetic bogie below.',
    howItWorks:
      'While the primary magnetic suspension holds a tight gap to the beam, pressurized rubber air-springs and hydraulic dampers connect the bogies to the cabin subfloor. They absorb high-frequency chatter from track joints and smooth out curve transitions.',
    whyNeeded:
      'Keeps the passenger ride whisper-quiet and cup-of-coffee steady even when the primary magnets are making 4,000 micro-corrections per second underneath.',
    tradeoff:
      'Adds compressed-air reservoirs, leveling valves, and vertical stack height between the bogie crown and cabin aisle.',
  },
  {
    id: 'body',
    index: 8,
    name: 'Aerodynamic Composite Shell & Passenger Cabin',
    shortName: 'Aerodynamic Body',
    category: 'Aerodynamics',
    accent: '#0ea5e9',
    cameraPreset: 'threeQuarter',
    explode: [0, 1.38, 0],
    specs: [
      'Carbon-aluminum monocoque',
      'Low-drag Cd ~ 0.26 nosecone',
      'Flush panoramic glazing',
      'Pressure-sealed passenger cabin',
    ],
    tagline: 'Lightweight sculpted fuselage engineered to slice through dense air—the only major drag left once wheel friction is gone.',
    howItWorks:
      'A tapered bullet nose parts airflow smoothly over the roof and down the flanks, minimizing wake turbulence and tunnel pressure booms. Flush-bonded windows and smooth skirts keep the boundary layer attached along the full fuselage.',
    whyNeeded:
      'Aerodynamic drag grows with the square of speed (v²): at 430 km/h, pushing air out of the way consumes over 80% of propulsion power.',
    tradeoff:
      'Elongated aerodynamic noses reduce seating length per car and require pressurized HVAC seals for high-speed tunnel entries.',
  },
];

export const DRIVE_MODES = {
  parked: {
    id: 'parked',
    label: 'Parked',
    speedKmh: 0,
    levitating: false,
    targetGapCm: 0,
    currentPct: 0,
    description: 'Magnets de-energized; the bogie rests squarely on its graphite emergency landing skids.',
  },
  hover: {
    id: 'hover',
    label: 'Hover',
    speedKmh: 0,
    levitating: true,
    targetGapCm: 10,
    currentPct: 68,
    description: 'EMS lift coils energized at standstill—train rises cleanly to a 10 cm air gap with zero motion.',
  },
  cruise: {
    id: 'cruise',
    label: 'Cruise 300',
    speedKmh: 300,
    levitating: true,
    targetGapCm: 10,
    currentPct: 74,
    description: 'Traveling 3-phase stator wave accelerates the train smoothly to 300 km/h intercity cruise.',
  },
  highspeed: {
    id: 'highspeed',
    label: 'High Speed 430',
    speedKmh: 430,
    levitating: true,
    targetGapCm: 10,
    currentPct: 84,
    description: 'Peak commercial cruising speed: notice how stator wave frequency and v² air drag surge.',
  },
};

export const CAMERA_PRESETS = {
  threeQuarter: { label: '3/4 Hero', pos: [6.8, 3.3, 6.4], target: [0, 0.75, 0] },
  crossSection: { label: 'Front Cross-Section', pos: [7.6, 0.95, 0.05], target: [0, 0.55, 0] },
  underBogie: { label: 'Underneath Bogie', pos: [2.6, -0.35, 3.45], target: [0.4, 0.15, 0] },
  side: { label: 'Side Profile', pos: [0.1, 1.3, 8.6], target: [0, 0.65, 0] },
  top: { label: 'Top Plan', pos: [0.2, 8.8, 1.8], target: [0, 0.5, 0] },
  explodedOverview: { label: 'Exploded Overview', pos: [7.8, 4.2, 7.6], target: [0, 0.9, 0] },
};

export const DECONSTRUCTION_PRESETS = {
  assembled: {
    id: 'assembled',
    label: 'Assembled',
    explode: 0,
    xray: false,
    fields: true,
    hidden: [],
    camera: 'threeQuarter',
  },
  exploded: {
    id: 'exploded',
    label: 'Exploded',
    explode: 100,
    xray: false,
    fields: true,
    hidden: [],
    camera: 'explodedOverview',
  },
  cutaway: {
    id: 'cutaway',
    label: 'X-Ray Cutaway',
    explode: 0,
    xray: true,
    fields: true,
    hidden: [],
    camera: 'threeQuarter',
  },
  bogie: {
    id: 'bogie',
    label: 'Undercarriage Bogie',
    explode: 25,
    xray: false,
    fields: true,
    hidden: ['body', 'suspension'],
    camera: 'underBogie',
  },
  guideway: {
    id: 'guideway',
    label: 'Bare Guideway',
    explode: 0,
    xray: false,
    fields: true,
    hidden: ['body', 'suspension', 'sensors', 'propulsion', 'guidance', 'levitation', 'bogie'],
    camera: 'crossSection',
  },
};

export function getModuleById(id) {
  return MAGLEV_MODULES.find((mod) => mod.id === id) || MAGLEV_MODULES[0];
}

export function computeMaglevTelemetry({
  speedKmh = 0,
  levitating = true,
  targetGapCm = 10,
  currentPct = 70,
  payloadTons = 38,
  stability = 92,
} = {}) {
  const clampedSpeed = Math.max(0, Math.min(500, Number(speedKmh) || 0));
  const vMs = clampedSpeed / 3.6;
  const statorFreqHz = levitating
    ? Math.round((vMs / (2 * POLE_PITCH_M)) * 10) / 10
    : 0;
  const aeroDragKn =
    Math.round(0.0005 * AIR_DENSITY_KG_M3 * DRAG_CD * FRONTAL_AREA_M2 * vMs * vMs * 10) / 10;
  const actualGapCm = levitating
    ? Math.round(Math.max(2, Math.min(20, Number(targetGapCm) || 10)) * 10) / 10
    : 0;
  const levPowerKw = levitating
    ? Math.round(18 + (Number(currentPct) || 0) * 0.62 + (Number(payloadTons) || 38) * 0.45)
    : 0;

  let statusLabel = 'Parked on Skids';
  let modeHint = 'Landing skids carry the train weight on top of the T-beam.';
  if (levitating) {
    if (clampedSpeed < 5) {
      statusLabel = 'Static EMS Hover';
      modeHint = 'Support coils pull upward against the stator packs to hold the air gap.';
    } else if (stability < 60) {
      statusLabel = 'Active PID Damping';
      modeHint = 'Sensors are trimming magnet current rapidly to steady the hover gap.';
    } else if (clampedSpeed >= 360) {
      statusLabel = 'High-Speed Cruise';
      modeHint = 'Linear motor locks onto the fast stator wave while aerodynamic drag dominates.';
    } else {
      statusLabel = 'Smooth Levitation';
      modeHint = 'Zero rolling friction: lift coils hover while the linear motor pulls forward.';
    }
  }

  return {
    speedKmh: Math.round(clampedSpeed),
    actualGapCm,
    statorFreqHz,
    aeroDragKn,
    levPowerKw,
    statusLabel,
    modeHint,
  };
}

export function evaluateAnatomyGoals({
  inspectedIds = [],
  maxExplode = 0,
  usedCutawayOrHide = false,
  viewedBogieFields = false,
  testedDriveModes = [],
} = {}) {
  const uniqueIds = new Set(inspectedIds);
  const uniqueModes = new Set(testedDriveModes);
  const inspectedAll = MAGLEV_MODULES.every((mod) => uniqueIds.has(mod.id));
  const deconstructed = Number(maxExplode) >= 50 || Boolean(usedCutawayOrHide);
  const inspectedFields = Boolean(viewedBogieFields);
  const testedAction = uniqueModes.has('parked') && (uniqueModes.has('cruise') || uniqueModes.has('highspeed'));

  return {
    inspectedAll,
    deconstructed,
    inspectedFields,
    testedAction,
  };
}
