/**
 * Pure simulation data & drivetrain/assembly math for the Henry Ford Model T
 * Engineering Anatomy Lab. Zero DOM dependencies so every rule and calculation
 * can be unit-tested in Node.
 */

export const REAR_AXLE_RATIO = 3.63;
export const WHEEL_DIAMETER_IN = 30;

export const GEAR_MODES = {
  neutral: {
    id: 'neutral',
    label: 'Neutral',
    shortLabel: 'N',
    ratio: 0,
    pedalHint: 'Left (C) pedal halfway / hand lever upright',
    description:
      'Engine spins the flywheel and planetary drum assembly freely, while the torque tube and rear wheels stay disconnected.',
  },
  low: {
    id: 'low',
    label: 'Low (2.75:1)',
    shortLabel: 'Low',
    ratio: 2.75,
    pedalHint: 'Hold Left (C) pedal all the way down',
    description:
      'Clamping the low-speed friction band locks the sun gear so planetary gears multiply engine torque 2.75× before the rear axle.',
  },
  high: {
    id: 'high',
    label: 'High (1:1 Direct)',
    shortLabel: 'High',
    ratio: 1.0,
    pedalHint: 'Release Left (C) pedal & push hand lever forward',
    description:
      'Multi-disc clutch plates lock the entire planetary carrier into a single solid shaft for direct 1:1 drive at cruising speed.',
  },
  reverse: {
    id: 'reverse',
    label: 'Reverse (4.0:1)',
    shortLabel: 'Rev',
    ratio: -4.0,
    pedalHint: 'Press Middle (R) pedal while hand lever is upright',
    description:
      'Clamping the reverse drum holds a separate planetary ring gear stationary, reversing output rotation at 4.0:1 torque multiplication.',
  },
};

export const MODEL_T_MODULES = [
  {
    id: 'frame',
    station: 1,
    name: 'Vanadium Steel Ladder Frame',
    shortName: 'Chassis Frame',
    category: 'Structure',
    deps: [],
    accent: '#475569',
    cameraPreset: 'frame',
    explode: [0, 0, 0],
    specs: ['Vanadium alloy steel', 'C-channel side rails', '100 in (2.54 m) wheelbase', 'Hand-crank front mount'],
    tagline: 'Light, springy vanadium-steel spine engineered to flex over rutted dirt roads without snapping.',
    howItWorks:
      'Two stamped C-channel steel side rails are tied together by four riveted crossmembers. Rather than fighting rough farm roads with rigid stiffness, the frame acts like a gentle torsion bar so all four wheels stay planted on uneven ground.',
    fordInnovation:
      'After spotting a French race car wreck in 1905, Ford adopted vanadium alloy steel—giving the Model T roughly twice the tensile strength of ordinary carbon steel at a fraction of the weight.',
    tradeoff:
      'A flexible ladder frame absorbed rough country bumps well, but offered little side-impact rigidity and required flexible three-point mounting for the engine.',
    assemblyNote:
      'Station 1 starts the moving line: bare vanadium-steel rails roll onto the Highland Park track as the foundation for every subsequent bolt-on module.',
  },
  {
    id: 'suspension',
    station: 2,
    name: 'Transverse Leaf Springs & Axles',
    shortName: 'Axles & Wheels',
    category: 'Suspension',
    deps: ['frame'],
    accent: '#b45309',
    cameraPreset: 'suspension',
    explode: [0, -0.14, 0],
    specs: ['2 transverse leaf springs', '3-point wishbone radius rods', '3.63:1 rear bevel diff', '30 in hickory artillery wheels'],
    tagline: 'Three-point suspension and tall 30-inch spoked wheels built for mud, ruts, and wagon tracks.',
    howItWorks:
      'Instead of mounting one spring beside each wheel, Ford bolted a single arched leaf spring sideways across each axle. Triangular wishbone radius rods locate the axles fore-and-aft while letting either wheel climb high over rocks independently.',
    fordInnovation:
      'Using just two transverse springs cut part count, cost, and weight while giving the Model T over 10 inches of ground clearance and 3-point articulation.',
    tradeoff:
      'Tall, narrow clincher tires sliced cleanly through mud, but transverse springs allowed noticeable body roll in sharp turns.',
    assemblyNote:
      'Station 2 attaches the front forged I-beam axle, rear bevel-gear differential, transverse leaf springs, and 12-spoke hickory artillery wheels.',
  },
  {
    id: 'engine',
    station: 3,
    name: '20 HP L-Head Inline-4 Engine',
    shortName: 'Inline-4 Engine',
    category: 'Powertrain',
    deps: ['frame'],
    accent: '#dc2626',
    cameraPreset: 'engine',
    explode: [0.32, 0.56, 0],
    specs: ['2.9 L (177 cu in) inline-4', '20 HP @ 1,600 RPM', 'Firing order 1-2-4-3', 'Detachable cylinder head'],
    tagline: 'Single-piece monobloc iron casting with a removable head—simple enough for a farmer to overhaul with basic wrenches.',
    howItWorks:
      'Four pistons travel up and down inside one cast-iron block, firing in 1-2-4-3 sequence on a four-stroke cycle (intake, compression, power, exhaust). Side valves sit beside the cylinders in an L-shaped pocket driven by a gear-timed camshaft.',
    fordInnovation:
      'Casting all four cylinders in one block (monobloc) with a separate bolt-on cylinder head eliminated tricky individual-cylinder alignment and made valve grinding a backyard job.',
    tradeoff:
      'The L-head combustion chamber kept engine height low and repair simple, though it limited breathing and compression compared with later overhead-valve designs.',
    assemblyNote:
      'Station 3 drops the pre-assembled 20 HP engine onto the frame via an overhead hoist on a 3-point mount so frame flex never twists the block.',
  },
  {
    id: 'transmission',
    station: 4,
    name: 'Planetary Transmission & Flywheel Magneto',
    shortName: 'Planetary Gearbox',
    category: 'Drivetrain',
    deps: ['engine', 'suspension'],
    accent: '#7c3aed',
    cameraPreset: 'drivetrain',
    explode: [-0.26, -0.04, 0.58],
    specs: ['2-speed + reverse planetary', 'Low 2.75:1 · High 1:1 · Rev 4:1', '16-magnet flywheel magneto', 'Enclosed torque-tube drive'],
    tagline: 'Gears stay constantly meshed—pedals tighten friction bands around drums so drivers never grind gears.',
    howItWorks:
      'A central sun gear, orbiting planet gears, and outer drums sit inside an oil-bathed hogshead housing. Pressing a pedal tightens a woven band around one drum to select Low or Reverse; releasing it engages a clutch pack for direct High drive. Meanwhile, 16 V-shaped magnets bolted to the flywheel sweep past stator coils to generate ignition electricity.',
    fordInnovation:
      'Constant-mesh planetary gearing meant novice drivers could shift without double-clutching or stripping sliding gears—and integrating the magneto into the flywheel removed the need for a heavy storage battery.',
    tradeoff:
      'With only two forward speeds and friction bands that wore down over time, drivers needed frequent band adjustments and careful downhill braking.',
    assemblyNote:
      'Station 4 bolts the flywheel magneto and planetary hogshead to the engine rear and couples the enclosed torque tube to the rear differential.',
  },
  {
    id: 'cooling',
    station: 5,
    name: 'Brass Radiator & Thermo-Siphon Cooling',
    shortName: 'Brass Cooling',
    category: 'Cooling',
    deps: ['frame', 'engine'],
    accent: '#d97706',
    cameraPreset: 'engine',
    explode: [0.92, 0.2, 0],
    specs: ['Polished brass shell (1909–16)', 'No water pump (thermo-siphon)', 'Belt-driven 4-blade fan', '3-gallon coolant capacity'],
    tagline: 'Hot water naturally rises into the brass radiator, cools in the airflow, and sinks back to the engine—zero water pump required.',
    howItWorks:
      'As cylinder combustion heats coolant inside the engine jacket, the warmer, less dense water expands and rises through the upper hose into the radiator tank. Air pulled through the honeycomb fins by the belt-driven fan cools the water, making it denser so it sinks down and re-enters the bottom of the block.',
    fordInnovation:
      'Relying on natural convection (thermo-siphon) eliminated water-pump seals, bearings, and shafts that routinely leaked or froze in early automobiles.',
    tradeoff:
      'Because convection pressure is gentle, coolant passages had to be wide and kept full; low coolant or heavy idling on hot days could quickly trigger boiling.',
    assemblyNote:
      'Station 5 bolts the gleaming brass radiator to the front crossmember and clamps the upper and lower thermo-siphon hoses onto the cylinder head.',
  },
  {
    id: 'fuel',
    station: 6,
    name: 'Gravity-Fed Under-Seat Fuel System',
    shortName: 'Gravity Fuel',
    category: 'Fuel',
    deps: ['frame', 'engine'],
    accent: '#059669',
    cameraPreset: 'fuel',
    explode: [0.08, 0.16, -0.78],
    specs: ['10-gallon galvanized tank', 'Under front seat bench', 'Gravity slope to carburetor', 'Brass updraft carburetor'],
    tagline: 'No fuel pump—just gravity pulling gasoline downhill from under the front seat straight into the carburetor.',
    howItWorks:
      'A 10-gallon cylindrical tank sits beneath the front seat cushion, higher than the brass carburetor bolted beside the engine. Gasoline flows steadily downward through a copper line and sediment bulb to a float bowl that meters fuel into the intake airstream.',
    fordInnovation:
      'Deleting the fuel pump, pressure gauge, and hand air pump removed another common failure point and shaved dollars off every Model T.',
    tradeoff:
      'On a very steep hill with less than a third of a tank left, the carburetor rose higher than the fuel tank—forcing Model T drivers to turn around and climb the hill in Reverse!',
    assemblyNote:
      'Station 6 mounts the 10-gallon tank across the mid-frame rails and threads the sloped copper feed line into the updraft carburetor.',
  },
  {
    id: 'controls',
    station: 7,
    name: 'Steering Column, Firewall & 3-Pedal Floorboard',
    shortName: 'Controls & Pedals',
    category: 'Controls',
    deps: ['frame', 'transmission'],
    accent: '#2563eb',
    cameraPreset: 'controls',
    explode: [-0.08, 0.5, -0.44],
    specs: ['3 pedals: Clutch, Rev, Brake', 'Hand throttle & spark levers', '4 wooden trembler coils', 'Planetary steering reduction'],
    tagline: 'No gas pedal on the floor—driving a Model T takes both feet on three pedals and both hands on column levers.',
    howItWorks:
      'Left pedal (C) toggles Low (all the way down), Neutral (halfway), and High (released with the left hand lever pushed forward). Middle pedal (R) engages Reverse, and right pedal (B) clamps the transmission brake drum. Beneath the wooden wheel, small hand levers regulate throttle speed and spark advance, feeding four buzzing ignition coils mounted on the cherrywood firewall.',
    fordInnovation:
      'Placing a compact 4:1 planetary reduction gear right inside the steering wheel hub kept the steering column slim while multiplying the driver’s leverage.',
    tradeoff:
      'Model T controls differed completely from the modern clutch-brake-gas layout, requiring specific retraining when drivers switched to later cars like the 1927 Model A.',
    assemblyNote:
      'Station 7 drops the cherrywood firewall, trembler coil box, 3-pedal linkage, hand brake lever, and slanted steering column into place.',
  },
  {
    id: 'body',
    station: 8,
    name: 'Modular Touring Body, Hood, Fenders & Lamps',
    shortName: 'Body & Lamps',
    category: 'Body',
    deps: ['frame', 'cooling', 'fuel', 'controls'],
    accent: '#111827',
    cameraPreset: 'threeQuarter',
    explode: [-0.15, 0.94, 0],
    specs: ['5-passenger open touring tub', 'Stamped steel panels', '1914 Japan Black enamel', 'Twin acetylene headlamps'],
    tagline: 'A complete pre-painted body dropped onto a rolling chassis in seconds—famous for fast-drying Japan Black enamel.',
    howItWorks:
      'Wood-framed stamped-steel body panels, bench seats, hinged engine hood, sweeping fenders, windshield, and brass acetylene headlamps arrive as finished sub-assemblies. Lowering the body tub onto the running chassis completes the car without touching the mechanical drivetrain underneath.',
    fordInnovation:
      'In 1914 Ford standardized on fast-drying Japan Black baked enamel because colored varnishes took days to cure and bottlenecked the Highland Park assembly line.',
    tradeoff:
      'Single-color standardization unlocked dramatic price drops (from $850 in 1908 toward $260 by 1925), though rival automakers later won buyers with annual style and color choices.',
    assemblyNote:
      'Station 8 is the dramatic Highland Park "body drop": a finished body slides down a ramp onto the running chassis and bolts tight in minutes.',
  },
];

export const MODEL_T_PRESETS = {
  full: {
    id: 'full',
    label: 'Assembled',
    explode: 0,
    xray: false,
    visible: ['frame', 'suspension', 'engine', 'transmission', 'cooling', 'fuel', 'controls', 'body'],
  },
  exploded: {
    id: 'exploded',
    label: 'Exploded',
    explode: 85,
    xray: false,
    visible: ['frame', 'suspension', 'engine', 'transmission', 'cooling', 'fuel', 'controls', 'body'],
  },
  chassis: {
    id: 'chassis',
    label: 'Chassis Only',
    explode: 0,
    xray: false,
    visible: ['frame', 'suspension', 'engine', 'transmission', 'cooling', 'fuel', 'controls'],
  },
  powertrain: {
    id: 'powertrain',
    label: 'Powertrain X-Ray',
    explode: 20,
    xray: true,
    visible: ['frame', 'suspension', 'engine', 'transmission', 'cooling', 'fuel'],
  },
};

export const CAMERA_PRESETS = {
  threeQuarter: { pos: [4.2, 2.55, 4.35], target: [0, 0.78, 0] },
  frame: { pos: [3.2, 1.65, 3.2], target: [0, 0.48, 0] },
  suspension: { pos: [2.7, 0.95, 3.1], target: [0, 0.42, 0] },
  engine: { pos: [2.4, 1.55, 2.15], target: [0.82, 0.78, 0] },
  drivetrain: { pos: [1.55, 1.25, 2.65], target: [-0.05, 0.56, 0] },
  fuel: { pos: [1.3, 1.55, -2.55], target: [-0.2, 0.78, 0] },
  controls: { pos: [-1.15, 2.05, 2.25], target: [0.18, 0.96, -0.25] },
  top: { pos: [0.05, 4.9, 0.25], target: [0, 0.65, 0] },
  side: { pos: [0, 1.2, 4.65], target: [0, 0.72, 0] },
};

const MODULE_MAP = new Map(MODEL_T_MODULES.map((mod) => [mod.id, mod]));

export function getModuleById(id) {
  return MODULE_MAP.get(id) || null;
}

export function computeDrivetrainTelemetry(rpm, gearId) {
  const clampedRpm = Math.max(0, Math.min(2000, Number.isFinite(Number(rpm)) ? Number(rpm) : 0));
  const gear = GEAR_MODES[gearId] || GEAR_MODES.neutral;

  if (gear.ratio === 0) {
    return {
      engineRpm: Math.round(clampedRpm),
      gearId: gear.id,
      gearLabel: gear.label,
      ratio: 0,
      driveshaftRpm: 0,
      wheelRpm: 0,
      speedMph: 0,
      torqueMultiplier: 0,
      direction: 0,
      pedalHint: gear.pedalHint,
    };
  }

  const absRatio = Math.abs(gear.ratio);
  const driveshaftRpm = clampedRpm / absRatio;
  const wheelRpm = driveshaftRpm / REAR_AXLE_RATIO;
  const wheelCircumferenceFt = (Math.PI * WHEEL_DIAMETER_IN) / 12;
  const speedMph = (wheelRpm * wheelCircumferenceFt * 60) / 5280;
  const torqueMultiplier = absRatio * REAR_AXLE_RATIO;
  const direction = gear.ratio < 0 ? -1 : 1;

  return {
    engineRpm: Math.round(clampedRpm),
    gearId: gear.id,
    gearLabel: gear.label,
    ratio: gear.ratio,
    driveshaftRpm: Math.round(driveshaftRpm * 10) / 10,
    wheelRpm: Math.round(wheelRpm * 10) / 10,
    speedMph: Math.round(speedMph * 10) / 10,
    torqueMultiplier: Math.round(torqueMultiplier * 100) / 100,
    direction,
    pedalHint: gear.pedalHint,
  };
}

export function canInstallModule(installedIds, moduleId) {
  const mod = getModuleById(moduleId);
  if (!mod) {
    return {
      ok: false,
      alreadyInstalled: false,
      missingDeps: [],
      reason: 'Unknown Model T sub-assembly.',
    };
  }

  const installed = installedIds instanceof Set ? installedIds : new Set(installedIds || []);
  if (installed.has(moduleId)) {
    return {
      ok: false,
      alreadyInstalled: true,
      missingDeps: [],
      reason: `${mod.name} is already bolted onto the chassis.`,
    };
  }

  const missingDeps = mod.deps.filter((depId) => !installed.has(depId));
  if (missingDeps.length > 0) {
    const missingNames = missingDeps
      .map((depId) => getModuleById(depId)?.name || depId)
      .join(' and ');
    return {
      ok: false,
      alreadyInstalled: false,
      missingDeps,
      reason: `Install ${missingNames} before mounting the ${mod.name}.`,
    };
  }

  return {
    ok: true,
    alreadyInstalled: false,
    missingDeps: [],
    reason: `Ready for Station ${mod.station}: ${mod.assemblyNote}`,
  };
}

export function getAssemblyProgress(installedIds) {
  const installed = installedIds instanceof Set ? installedIds : new Set(installedIds || []);
  const total = MODEL_T_MODULES.length;
  let count = 0;
  let nextSuggestedId = null;

  for (const mod of MODEL_T_MODULES) {
    if (installed.has(mod.id)) {
      count += 1;
    } else if (!nextSuggestedId && mod.deps.every((depId) => installed.has(depId))) {
      nextSuggestedId = mod.id;
    }
  }

  const percent = Math.round((count / total) * 100);
  const lineMinutes = Math.round((count / total) * 93);
  const craftHours = Math.round((count / total) * 12.5 * 10) / 10;

  return {
    count,
    total,
    percent,
    complete: count === total,
    nextSuggestedId,
    lineMinutes,
    craftHours,
  };
}
