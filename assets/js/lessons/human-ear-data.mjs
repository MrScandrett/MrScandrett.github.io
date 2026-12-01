/**
 * Pure anatomical data, presets, and cochlear spiral math for the Human Ear 3D
 * Anatomy & Sound Relay Workbench. Zero DOM dependencies so every constant
 * and helper can be unit-tested in Node.
 */

import {
  FREQ_MIN,
  FREQ_MAX,
  DB_MIN,
  DB_MAX,
  clamp,
  cochlearPlace,
  computeRelayState,
} from './human-ear-physics.mjs';

export {
  FREQ_MIN,
  FREQ_MAX,
  DB_MIN,
  DB_MAX,
  clamp,
  cochlearPlace,
  computeRelayState,
};

export const COCHLEA_TURNS = 2.5;

/**
 * Maps normalized tonotopic cochlear position `place` in [0, 1]
 * (0 = stiff base near 8000 Hz, 1 = flexible apex near 200 Hz)
 * to spiral angle in radians across the 2.5-turn (5π rad) cochlear duct.
 */
export function getCochlearTurnAngle(place) {
  const p = clamp(place, 0, 1);
  return p * COCHLEA_TURNS * Math.PI * 2;
}

export const CAMERA_PRESETS = {
  overview: {
    label: '3/4 Cutaway',
    pos: [0.35, 1.85, 6.25],
    target: [0.15, 0.05, 0.05],
  },
  outer: {
    label: 'Pinna & Canal',
    pos: [-2.45, 0.85, 3.65],
    target: [-1.85, 0.05, 0.05],
  },
  ossicles: {
    label: 'Eardrum & Ossicles',
    pos: [-0.25, 0.65, 2.55],
    target: [-0.35, 0.08, 0.04],
  },
  windows: {
    label: 'Windows & Tube',
    pos: [0.25, -0.35, 2.75],
    target: [0.18, -0.32, 0.05],
  },
  cochlea: {
    label: 'Cochlea & Nerve',
    pos: [1.55, 0.95, 2.85],
    target: [1.55, 0.05, 0.02],
  },
  balance: {
    label: 'Semicircular Canals',
    pos: [0.78, 1.75, 2.55],
    target: [0.62, 0.55, -0.12],
  },
  top: {
    label: 'Superior Plan',
    pos: [0.15, 5.85, 0.95],
    target: [0.15, 0.0, 0.0],
  },
};

export const EAR_MODULES = [
  {
    id: 'pinna',
    order: 1,
    name: 'Auricle (Pinna) & External Auditory Canal',
    shortName: 'Pinna & Canal',
    region: 'Outer Ear',
    accent: '#0f766e',
    cameraPreset: 'outer',
    explode: [-1.15, 0.08, 0.35],
    specs: [
      'Elastic cartilage auricle',
      '~2.5 cm S-curved ear canal',
      '~3–4 kHz canal resonance',
      'Cerumen (wax) protection',
    ],
    tagline:
      'Funnel-shaped acoustic collector that gathers air pressure waves and boosts speech frequencies before they strike the eardrum.',
    structure:
      'Ridges of elastic cartilage — the outer helix, inner antihelix, tragus, and deep concha bowl — funnel sound into a gently S-shaped canal lined with skin, hairs, and cerumen glands.',
    physiology:
      'Because the ~2.5 cm canal behaves like a quarter-wave resonant pipe closed at the eardrum, it naturally amplifies frequencies between 2,000 and 5,000 Hz by roughly 10–15 dB while pinna folds encode elevation cues.',
    clinicalNote:
      'Impacted earwax, swimmer’s ear (otitis externa), or a foreign object in the canal blocks air conduction before vibrations even reach the tympanic membrane.',
  },
  {
    id: 'temporal_bone',
    order: 2,
    name: 'Temporal Bone & Mastoid Air Cells',
    shortName: 'Temporal Bone',
    region: 'Skull Housing',
    accent: '#64748b',
    cameraPreset: 'overview',
    explode: [0, 0.72, -0.78],
    specs: [
      'Dense petrous bone capsule',
      'Honeycomb mastoid air cells',
      'Protects inner labyrinth',
      'Bone-conduction pathway',
    ],
    tagline:
      'The hardest bone in the human skull — shielding the delicate inner ear while conducting solid vibrations directly to the cochlea.',
    structure:
      'The petrous ridge of the temporal bone encases the middle and inner ear inside dense cortical bone, flanked posteriorly by spongy, air-filled mastoid cells that lighten the skull and buffer middle-ear pressure.',
    physiology:
      'Solid vibrations applied to the skull or jawbone travel directly through the temporal bone’s rigid bony labyrinth, compressing cochlear fluid without needing the eardrum or ossicles.',
    clinicalNote:
      'Bone-anchored hearing aids (BAHAs), bone-conduction headphones, and tuning-fork tests (Rinne and Weber) all exploit the temporal bone to bypass conductive outer- or middle-ear loss.',
  },
  {
    id: 'tympanic',
    order: 3,
    name: 'Tympanic Membrane (Eardrum)',
    shortName: 'Eardrum',
    region: 'Middle Ear',
    accent: '#0891b2',
    cameraPreset: 'ossicles',
    explode: [-0.42, 0.05, 0.25],
    specs: [
      '~55 mm² effective area',
      'Conical apex (umbo)',
      'Tilted ~55° to canal',
      '3-layer collagen membrane',
    ],
    tagline:
      'A taut, translucent conical diaphragm that converts airborne pressure oscillations into mechanical displacement.',
    structure:
      'Anchored in a fibrocartilaginous ring (annulus), the pearly-gray membrane slopes inward like a shallow speaker cone toward a central apex called the umbo, where the malleus handle attaches.',
    physiology:
      'Radial and circular collagen fibers prevent the membrane from ringing after a sound stops, allowing rapid tracking of high-frequency pressure pulses with an area roughly 17 times larger than the stapes footplate.',
    clinicalNote:
      'Middle-ear fluid buildup (otitis media) or a perforation damps eardrum motion sharply — causing conductive hearing loss that bone conduction bypasses.',
  },
  {
    id: 'ossicles',
    order: 4,
    name: 'Auditory Ossicles: Malleus, Incus & Stapes',
    shortName: '3 Ossicles',
    region: 'Middle Ear',
    accent: '#d97706',
    cameraPreset: 'ossicles',
    explode: [0.05, 0.36, 0.32],
    specs: [
      'Smallest bones in body',
      '~1.3× lever arm ratio',
      '~20× total pressure boost',
      'Impedance matching bridge',
    ],
    tagline:
      'A three-bone mechanical lever chain that solves the physics mismatch between light air and dense cochlear fluid.',
    structure:
      'The malleus (hammer) attaches along the eardrum, articulates via a saddle joint with the incus (anvil), and drives the stirrup-shaped stapes whose 3.2 mm² footplate sits in the oval window.',
    physiology:
      'Without the ossicles, 99.9% of airborne sound energy would bounce off the watery inner ear. Combining the eardrum-to-stapes area ratio (~17:1) with the ossicular lever (~1.3:1) yields roughly a 20× pressure amplification.',
    clinicalNote:
      'Otosclerosis fuses the stapes footplate to the oval window so the chain cannot piston freely — a classic cause of conductive loss treatable by stapedectomy or bone conduction.',
  },
  {
    id: 'eustachian',
    order: 5,
    name: 'Tympanic Cavity, Round Window & Eustachian Tube',
    shortName: 'Eustachian & Window',
    region: 'Middle Ear',
    accent: '#0d9488',
    cameraPreset: 'windows',
    explode: [0.08, -0.68, 0.22],
    specs: [
      'Air-filled middle cavity',
      '~35 mm Eustachian tube',
      'Pressure-relief round window',
      'Anti-phase fluid release',
    ],
    tagline:
      'Equalizes middle-ear air pressure with the throat and provides an elastic release valve for incompressible inner-ear fluid.',
    structure:
      'The mucosal tympanic cavity houses the ossicles, opens inferiorly into the Eustachian (auditory) tube leading to the nasopharynx, and borders the flexible round window membrane below the oval window.',
    physiology:
      'Because cochlear fluid cannot be compressed, every inward push of the stapes at the oval window forces the round window membrane to bulge outward in opposite phase. Swallowing briefly opens the Eustachian tube to equalize cabin or altitude pressure.',
    clinicalNote:
      'Swelling from a cold blocks the Eustachian tube, trapping negative pressure or fluid in the middle ear and stiffening the eardrum.',
  },
  {
    id: 'vestibule',
    order: 6,
    name: 'Vestibule & Three Semicircular Canals',
    shortName: 'Balance Canals',
    region: 'Inner Ear · Balance',
    accent: '#2563eb',
    cameraPreset: 'balance',
    explode: [0.46, 0.62, -0.25],
    specs: [
      '3 orthogonal loops (~90°)',
      'Ampulla cupula sensors',
      'Utricle & saccule otoliths',
      '3D angular acceleration',
    ],
    tagline:
      'Your body’s built-in 3-axis gyroscope and accelerometer, sharing the fluid labyrinth right beside the cochlea.',
    structure:
      'The central vestibule (containing the utricle and saccule) connects to three mutually perpendicular semicircular canals — anterior, posterior, and lateral — each ending in a swollen ampulla housing a gelatinous cupula.',
    physiology:
      'When your head rotates in pitch, roll, or yaw, endolymph inertia lags behind the bone, deflecting hair cells in the ampullae while otolith organs sense gravity and linear acceleration.',
    clinicalNote:
      'Displaced calcium carbonate crystals (canaliths) inside a semicircular canal trigger vertigo (BPPV), demonstrating how closely fluid motion encodes head orientation.',
  },
  {
    id: 'cochlea',
    order: 7,
    name: 'Spiral Cochlea, Basilar Membrane & Organ of Corti',
    shortName: 'Spiral Cochlea',
    region: 'Inner Ear · Hearing',
    accent: '#7c3aed',
    cameraPreset: 'cochlea',
    explode: [0.82, -0.18, 0.36],
    specs: [
      '2.5 turns (~35 mm uncoiled)',
      'Base = 8–20 kHz (stiff)',
      'Apex = 20–200 Hz (wide)',
      '~16,000 sensory hair cells',
    ],
    tagline:
      'A snail-shaped biological spectrum analyzer that sorts every frequency onto a physical place along its 2.5-turn spiral.',
    structure:
      'A bony spiral tube coiled 2.5 turns around a central modiolus contains three fluid-filled ducts: scala vestibuli, scala media, and scala tympani, separated by the tapered basilar membrane supporting the Organ of Corti.',
    physiology:
      'Because the basilar membrane is narrow and stiff at the base near the oval window and 5× wider and floppy at the apex, high-pitched waves peak near the base while low-pitched waves travel all the way to the apex before bending hair-cell stereocilia.',
    clinicalNote:
      'Loud noise or aging first damages basal outer hair cells, explaining why high-frequency hearing drops earliest — a sensorineural loss that bone conduction cannot bypass.',
  },
  {
    id: 'nerve',
    order: 8,
    name: 'Vestibulocochlear Nerve (Cranial Nerve VIII)',
    shortName: 'Auditory Nerve',
    region: 'Neural Pathway',
    accent: '#9333ea',
    cameraPreset: 'cochlea',
    explode: [1.38, 0.14, -0.12],
    specs: [
      '~30,000 spiral ganglion axons',
      'Cochlear + vestibular trunks',
      'Tonotopic fiber map',
      'Routes to brainstem',
    ],
    tagline:
      'Carries phase-locked electrical action potentials from cochlear hair cells and balance organs straight to the brainstem.',
    structure:
      'Bipolar spiral ganglion neurons inside the cochlear core collect synaptic impulses from inner hair cells and merge with vestibular nerve fibers inside the internal acoustic meatus to form Cranial Nerve VIII.',
    physiology:
      'Higher sound intensity recruits more nerve fibers and raises firing rates (impulses per second), while which axons fire preserves the cochlea’s frequency place map all the way to auditory cortex.',
    clinicalNote:
      'A cochlear implant bypasses damaged hair cells by placing tiny electrodes along the spiral scala tympani to stimulate CN VIII axons directly.',
  },
];

export const EAR_PRESETS = {
  assembled: {
    label: 'Assembled',
    explode: 0,
    xray: false,
    camera: 'overview',
    visible: EAR_MODULES.map((m) => m.id),
  },
  exploded: {
    label: 'Exploded',
    explode: 85,
    xray: false,
    camera: 'overview',
    visible: EAR_MODULES.map((m) => m.id),
  },
  ossicles: {
    label: 'Ossicle Focus',
    explode: 0,
    xray: true,
    camera: 'ossicles',
    selected: 'ossicles',
    visible: EAR_MODULES.map((m) => m.id),
  },
  innerEar: {
    label: 'Inner Ear & Cochlea',
    explode: 0,
    xray: true,
    camera: 'cochlea',
    selected: 'cochlea',
    visible: ['temporal_bone', 'tympanic', 'ossicles', 'eustachian', 'vestibule', 'cochlea', 'nerve'],
  },
};

export function getModuleById(id) {
  return EAR_MODULES.find((m) => m.id === id) || null;
}
