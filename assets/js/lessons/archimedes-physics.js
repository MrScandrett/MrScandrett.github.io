/**
 * Archimedes' Principle — Pure Physics & Fluid Mechanics Engine
 * UMD module: works in browser (window.ArchimedesPhysics) and Node tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ArchimedesPhysics = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const G = 9.81; // m/s^2
  const ATM_KPA = 101.325;
  const GOLD_DENSITY = 19.30; // g/cm^3
  const SILVER_DENSITY = 10.49; // g/cm^3

  const FLUIDS = [
    {
      id: 'oil',
      name: 'Olive Oil',
      density: 0.92,
      viscosity: 0.35,
      color: 'rgba(234, 179, 8, 0.56)',
      deepColor: 'rgba(161, 98, 7, 0.80)',
      surfaceColor: 'rgba(254, 240, 138, 0.88)',
      liquidKind: 'oil',
      note: 'Olive oil (0.92 g/cm³) is less dense than water — ice (0.92 g/cm³) stays barely suspended or sinks!'
    },
    {
      id: 'water',
      name: 'Fresh Water',
      density: 1.00,
      viscosity: 0.08,
      color: 'rgba(56, 189, 248, 0.50)',
      deepColor: 'rgba(2, 132, 199, 0.78)',
      surfaceColor: 'rgba(224, 242, 254, 0.90)',
      liquidKind: 'water',
      note: 'Our standard reference fluid: 1.00 g/cm³ = 1.00 kg/L = 1,000 kg/m³.'
    },
    {
      id: 'seawater',
      name: 'Ocean Seawater',
      density: 1.03,
      viscosity: 0.09,
      color: 'rgba(20, 184, 166, 0.52)',
      deepColor: 'rgba(15, 118, 110, 0.80)',
      surfaceColor: 'rgba(204, 251, 241, 0.90)',
      liquidKind: 'water',
      note: 'Dissolved salts lift density to ~1.03 g/cm³, making cargo ships ride slightly higher than in rivers.'
    },
    {
      id: 'deadsea',
      name: 'Dead Sea Brine',
      density: 1.24,
      viscosity: 0.15,
      color: 'rgba(14, 165, 233, 0.56)',
      deepColor: 'rgba(7, 89, 133, 0.84)',
      surfaceColor: 'rgba(186, 230, 253, 0.92)',
      liquidKind: 'water',
      note: 'Extreme salinity (~1.24 g/cm³) buoys up eggs and human swimmers effortlessly.'
    },
    {
      id: 'honey',
      name: 'Honey',
      density: 1.42,
      viscosity: 0.92,
      color: 'rgba(245, 158, 11, 0.62)',
      deepColor: 'rgba(180, 83, 9, 0.88)',
      surfaceColor: 'rgba(254, 243, 199, 0.90)',
      liquidKind: 'honey',
      note: 'Dense (1.42 g/cm³) and viscous: objects experience strong buoyancy and heavy fluid drag.'
    },
    {
      id: 'mercury',
      name: 'Mercury',
      density: 13.55,
      viscosity: 0.14,
      color: 'rgba(169, 184, 196, 0.82)',
      deepColor: 'rgba(71, 85, 105, 0.96)',
      surfaceColor: 'rgba(241, 245, 249, 0.96)',
      liquidKind: 'mercury',
      note: 'Liquid metal at 13.55 g/cm³: solid granite and solid steel float high on top, while gold still sinks.'
    }
  ];

  const OBJECTS = [
    {
      id: 'cork',
      name: 'Cork',
      icon: '🍾',
      massKg: 0.25,
      volumeL: 1.00,
      density: 0.25,
      color: '#d4a96a',
      accent: '#854d0e',
      note: 'Cellular bark packed with trapped air — floats 75% above fresh water.'
    },
    {
      id: 'hollow-steel',
      name: 'Hollow Steel Cube',
      icon: '🚢',
      massKg: 0.45,
      volumeL: 1.00,
      density: 0.45,
      color: '#64748b',
      accent: '#334155',
      note: 'Made of steel (7.85 g/cm³) enclosing air, giving an average density of 0.45 g/cm³.'
    },
    {
      id: 'wood',
      name: 'Pine Wood',
      icon: '🪵',
      massKg: 0.55,
      volumeL: 1.00,
      density: 0.55,
      color: '#b47436',
      accent: '#713f12',
      note: 'Floats roughly halfway submerged (55%) in fresh water.'
    },
    {
      id: 'ice',
      name: 'Ice',
      icon: '🧊',
      massKg: 0.92,
      volumeL: 1.00,
      density: 0.92,
      color: '#bae6fd',
      accent: '#0284c7',
      note: 'Expanded hydrogen-bonded crystal sits 92% below the waterline in fresh water.'
    },
    {
      id: 'egg',
      name: 'Fresh Egg',
      icon: '🥚',
      massKg: 1.03,
      volumeL: 1.00,
      density: 1.03,
      color: '#fef3c7',
      accent: '#b45309',
      note: 'Sinks in tap water (1.00), hovers in seawater (1.03), and floats in Dead Sea brine (1.24).'
    },
    {
      id: 'granite',
      name: 'Granite Rock',
      icon: '🪨',
      massKg: 2.70,
      volumeL: 1.00,
      density: 2.70,
      color: '#9ca3af',
      accent: '#4b5563',
      note: 'Sinks in water and honey, yet floats high on liquid mercury (2.70 < 13.55).'
    },
    {
      id: 'steel',
      name: 'Solid Steel',
      icon: '⚙️',
      massKg: 7.85,
      volumeL: 1.00,
      density: 7.85,
      color: '#6e7c8c',
      accent: '#334155',
      note: 'Solid metal with zero air pockets — sinks in water, floats ~58% submerged in mercury.'
    },
    {
      id: 'gold',
      name: 'Pure Gold',
      icon: '🪙',
      massKg: 19.30,
      volumeL: 1.00,
      density: 19.30,
      color: '#facc15',
      accent: '#a16207',
      note: 'Denser than liquid mercury (19.30 > 13.55): pure gold sinks in every fluid in this lab.'
    }
  ];

  const REFERENCE_MATERIALS = [
    { id: 'cork', icon: '🍾', name: 'Cork', density: 0.25, massKg: 0.25, volumeL: 1.00, kind: 'object' },
    { id: 'hollow-steel', icon: '🚢', name: 'Hollow Steel Hull', density: 0.45, massKg: 0.45, volumeL: 1.00, kind: 'object' },
    { id: 'wood', icon: '🪵', name: 'Pine Wood', density: 0.55, massKg: 0.55, volumeL: 1.00, kind: 'object' },
    { id: 'gasoline', icon: '⛽', name: 'Gasoline', density: 0.70, massKg: 0.70, volumeL: 1.00, kind: 'custom' },
    { id: 'ice', icon: '🧊', name: 'Ice', density: 0.92, massKg: 0.92, volumeL: 1.00, kind: 'object' },
    { id: 'human', icon: '🏊', name: 'Human Body (avg)', density: 1.00, massKg: 1.00, volumeL: 1.00, kind: 'custom' },
    { id: 'egg', icon: '🥚', name: 'Fresh Egg', density: 1.03, massKg: 1.03, volumeL: 1.00, kind: 'object' },
    { id: 'granite', icon: '🪨', name: 'Granite Rock', density: 2.70, massKg: 2.70, volumeL: 1.00, kind: 'object' },
    { id: 'aluminum', icon: '🥫', name: 'Solid Aluminum', density: 2.70, massKg: 2.70, volumeL: 1.00, kind: 'custom' },
    { id: 'steel', icon: '⚙️', name: 'Solid Steel', density: 7.85, massKg: 7.85, volumeL: 1.00, kind: 'object' },
    { id: 'lead', icon: '⚓', name: 'Lead', density: 11.34, massKg: 11.34, volumeL: 1.00, kind: 'custom' },
    { id: 'gold', icon: '🪙', name: 'Pure Gold', density: 19.30, massKg: 19.30, volumeL: 1.00, kind: 'object' }
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Compute instantaneous forces, displacement, and equilibrium status for a submerged/floating object.
   */
  function computeTankState({ massKg, volumeL, fluidDensity, submergedFraction }) {
    const safeMass = Math.max(0.01, Number(massKg) || 0.01);
    const safeVol = Math.max(0.05, Number(volumeL) || 0.05);
    const safeFluid = Math.max(0.05, Number(fluidDensity) || 1.0);
    const sub = clamp(Number(submergedFraction) || 0, 0, 1);

    const density = safeMass / safeVol;
    const weightN = safeMass * G;
    const displacedVolumeL = safeVol * sub;
    const displacedMassKg = safeFluid * displacedVolumeL;
    const buoyantForceN = displacedMassKg * G;
    const apparentWeightN = Math.max(0, weightN - buoyantForceN);
    const normalForceN = Math.max(0, weightN - buoyantForceN);

    const isNeutral = Math.abs(density - safeFluid) < 0.005;
    let status = 'sink';
    if (isNeutral) status = 'neutral';
    else if (density < safeFluid) status = 'float';

    const eqSubmergedFraction = isNeutral
      ? 1
      : density < safeFluid
        ? clamp(density / safeFluid, 0, 1)
        : 1;

    return {
      density,
      weightN,
      displacedVolumeL,
      displacedMassKg,
      buoyantForceN,
      apparentWeightN,
      normalForceN,
      eqSubmergedFraction,
      status
    };
  }

  /**
   * Compute coupled submergence fraction and risen waterline height in one closed-form step.
   */
  function computeImmersionGeometry(y, blockH, waterTop, risePerLiter, volumeL) {
    const denom = Math.max(4, blockH - risePerLiter * volumeL);
    const submergedFraction = clamp((y + blockH / 2 - waterTop) / denom, 0, 1);
    const displacedVolumeL = volumeL * submergedFraction;
    const effectiveWaterTop = waterTop - risePerLiter * displacedVolumeL;
    return { submergedFraction, displacedVolumeL, effectiveWaterTop };
  }

  /**
   * Advance 1D vertical rigid-body motion inside the fluid tank.
   */
  function stepVerticalBody(state, params, dt) {
    const safeDt = clamp(Number(dt) || 0, 0, 0.04);
    const blockH = Math.max(12, Number(params.blockH) || 56);
    const waterTop = Number(params.waterTop) || 110;
    const tankBottom = Number(params.tankBottom) || 340;
    const risePerLiter = Math.max(0, Number(params.risePerLiter) || 0);
    const massKg = Math.max(0.01, Number(params.massKg) || 1.0);
    const volumeL = Math.max(0.05, Number(params.volumeL) || 1.0);
    const fluidDensity = Math.max(0.05, Number(params.fluidDensity) || 1.0);
    const viscosity = clamp(Number(params.viscosity) || 0.08, 0.02, 1.5);
    const pxPerMeter = Math.max(20, Number(params.pxPerMeter) || 55);

    const floorY = tankBottom - blockH / 2 - 4;
    const ceilingY = blockH / 2 + 8;

    let y = clamp(Number(state.y) || ceilingY, ceilingY, floorY);
    let vy = Number(state.vy) || 0;
    const wasInWater = Boolean(state.inWater);
    let justEnteredWater = false;
    let impactSpeed = 0;

    const substeps = 4;
    const subDt = safeDt / substeps;

    for (let i = 0; i < substeps; i += 1) {
      const geom = computeImmersionGeometry(y, blockH, waterTop, risePerLiter, volumeL);
      const tankState = computeTankState({
        massKg,
        volumeL,
        fluidDensity,
        submergedFraction: geom.submergedFraction
      });

      const netForceN = tankState.weightN - tankState.buoyantForceN;
      let accY = (netForceN / massKg) * pxPerMeter;

      if (geom.submergedFraction > 0) {
        // Viscous + wave-making drag scaled by fluid viscosity, submergence, and object inertia.
        const effectiveSub = Math.max(0.35, geom.submergedFraction);
        const linDrag = (2.8 + viscosity * 16.0) * effectiveSub / Math.max(0.35, Math.pow(massKg, 0.45));
        const quadDrag = (0.006 + viscosity * 0.018) * geom.submergedFraction;
        accY -= vy * linDrag + vy * Math.abs(vy) * quadDrag;
      } else {
        accY -= vy * 0.15; // slight air drag
      }

      vy += accY * subDt;
      y += vy * subDt;

      if (y >= floorY) {
        y = floorY;
        if (vy > 0) vy = 0;
      } else if (y < ceilingY) {
        y = ceilingY;
        if (vy < 0) vy = 0;
      }
    }

    const finalGeom = computeImmersionGeometry(y, blockH, waterTop, risePerLiter, volumeL);
    const inWater = finalGeom.submergedFraction > 0.02;
    if (!wasInWater && inWater && vy > 18) {
      justEnteredWater = true;
      impactSpeed = vy;
    }

    const onFloor = y >= floorY - 0.5 && vy >= -0.5;
    const tankState = computeTankState({
      massKg,
      volumeL,
      fluidDensity,
      submergedFraction: finalGeom.submergedFraction
    });

    return {
      y,
      vy,
      inWater,
      submergedFraction: finalGeom.submergedFraction,
      effectiveWaterTop: finalGeom.effectiveWaterTop,
      onFloor,
      justEnteredWater,
      impactSpeed,
      state: tankState
    };
  }

  /**
   * Compute King Hiero's crown alloy properties against a pure-gold reference of equal mass.
   */
  function computeCrownAlloy({ massG = 1000, goldFraction = 0.7, fluidDensity = 1.0 } = {}) {
    const safeMassG = Math.max(10, Number(massG) || 1000);
    const gf = clamp(Number(goldFraction), 0, 1);
    const sf = 1 - gf;
    const safeFluid = Math.max(0.1, Number(fluidDensity) || 1.0);

    const volumeCm3 = safeMassG * (gf / GOLD_DENSITY + sf / SILVER_DENSITY);
    const density = safeMassG / volumeCm3;
    const refVolumeCm3 = safeMassG / GOLD_DENSITY;
    const extraVolumeCm3 = volumeCm3 - refVolumeCm3;

    const airWeightN = (safeMassG / 1000) * G;
    const buoyantForceN = (safeFluid * volumeCm3 / 1000) * G;
    const apparentWeightN = Math.max(0, airWeightN - buoyantForceN);

    const refBuoyantForceN = (safeFluid * refVolumeCm3 / 1000) * G;
    const refApparentWeightN = Math.max(0, airWeightN - refBuoyantForceN);

    // Positive tilt tilts left side (pure gold reference) downward because it has larger apparent weight.
    const diffN = refApparentWeightN - apparentWeightN;
    const torqueBalanceDeg = clamp((diffN / Math.max(0.1, airWeightN)) * 180, -24, 24);
    const isPureGold = gf >= 0.995;

    return {
      massG: safeMassG,
      goldFraction: gf,
      silverFraction: sf,
      density,
      volumeCm3,
      refVolumeCm3,
      extraVolumeCm3,
      airWeightN,
      buoyantForceN,
      apparentWeightN,
      refBuoyantForceN,
      refApparentWeightN,
      torqueBalanceDeg,
      isPureGold
    };
  }

  /**
   * Recover pure-gold mass fraction (0..1) from a measured gold-silver alloy density.
   */
  function solveGoldFractionFromDensity(measuredDensity) {
    const rho = Math.max(0.1, Number(measuredDensity) || GOLD_DENSITY);
    const num = (1 / SILVER_DENSITY) - (1 / rho);
    const den = (1 / SILVER_DENSITY) - (1 / GOLD_DENSITY);
    return clamp(num / den, 0, 1);
  }

  /**
   * Compute steel ship hull displacement, draft, freeboard, and Plimsoll load status.
   */
  function computeShipHull({ hullMassTons = 500, hollowness = 0.75, cargoTons = 300, fluidDensity = 1.025 } = {}) {
    const safeHull = Math.max(10, Number(hullMassTons) || 500);
    const safeHollow = clamp(Number(hollowness), 0, 1);
    const safeCargo = Math.max(0, Number(cargoTons) || 0);
    const safeFluid = Math.max(0.5, Number(fluidDensity) || 1.025);

    const solidSteelVolumeM3 = safeHull / 7.85;
    const outerVolumeM3 = solidSteelVolumeM3 + Math.pow(safeHollow, 1.5) * 2136.31;
    const totalMassTons = safeHull + safeCargo;
    const avgDensity = totalMassTons / outerVolumeM3;
    const draftFraction = avgDensity / safeFluid;
    const freeboardPct = Math.max(0, (1 - draftFraction) * 100);
    const displacedTons = Math.min(totalMassTons, outerVolumeM3 * safeFluid);

    let status = 'safe';
    if (draftFraction >= 1.0) status = 'sunk';
    else if (draftFraction > 0.78) status = 'overloaded';

    return {
      outerVolumeM3,
      totalMassTons,
      avgDensity,
      draftFraction,
      freeboardPct,
      displacedTons,
      status
    };
  }

  /**
   * Compute submarine average density, buoyancy trim, and hydrostatic pressure at depth.
   */
  function computeSubmarine({ ballastPct = 48.8, depthM = 0, fluidDensity = 1.025 } = {}) {
    const dryMassTons = 1600;
    const hullVolumeM3 = 2000;
    const ballastCapacityM3 = 900;
    const safeBallast = clamp(Number(ballastPct) || 0, 0, 100);
    const safeDepth = Math.max(0, Number(depthM) || 0);
    const safeFluid = Math.max(0.5, Number(fluidDensity) || 1.025);

    const ballastMassTons = (safeBallast / 100) * ballastCapacityM3 * safeFluid;
    const totalMassTons = dryMassTons + ballastMassTons;
    const avgDensity = totalMassTons / hullVolumeM3;
    const netBuoyancyRatio = (safeFluid - avgDensity) / safeFluid;

    const pressureKPa = ATM_KPA + (safeFluid * 1000 * G * safeDepth) / 1000;
    const pressureAtm = pressureKPa / ATM_KPA;
    const neutralBallastPct = clamp(((hullVolumeM3 * safeFluid - dryMassTons) / (ballastCapacityM3 * safeFluid)) * 100, 0, 100);

    let state = 'negative';
    if (Math.abs(avgDensity - safeFluid) < 0.008) state = 'neutral';
    else if (avgDensity < safeFluid) state = 'positive';

    return {
      totalMassTons,
      avgDensity,
      netBuoyancyRatio,
      pressureKPa,
      pressureAtm,
      state,
      neutralBallastPct
    };
  }

  function findFluid(id) {
    return FLUIDS.find(f => f.id === id) || FLUIDS[1];
  }

  function findObject(id) {
    return OBJECTS.find(o => o.id === id) || OBJECTS[0];
  }

  /* ========================================================================
     SHIPYARD SANDBOX — MULTI-MATERIAL HULL, FLOODING, STABILITY & CHALLENGES
     ======================================================================== */
  const SHIP_GRID_COLS = 8;
  const SHIP_GRID_ROWS = 5;

  const SHIP_MATERIALS = [
    {
      id: 'air',
      name: 'Sealed Air',
      short: 'Air',
      icon: '💨',
      density: 0.001,
      role: 'lift',
      roleLabel: 'Lift',
      color: '#e0f2fe',
      darkColor: '#0c4a6e',
      accent: '#0284c7',
      note: 'Trapped air pocket (0.001 g/cm³). Huge lift — but only if walls seal the sides and bottom! Leaks flood instantly.'
    },
    {
      id: 'cork',
      name: 'Cork Core',
      short: 'Cork',
      icon: '🍾',
      density: 0.25,
      role: 'lift',
      roleLabel: 'Float',
      color: '#d4a96a',
      darkColor: '#926330',
      accent: '#854d0e',
      note: 'Cellular bark packed with air (0.25 g/cm³). Unsinkable floatation that cannot flood.'
    },
    {
      id: 'wood',
      name: 'Pine Timber',
      short: 'Pine',
      icon: '🪵',
      density: 0.55,
      role: 'hull',
      roleLabel: 'Hull',
      color: '#b47436',
      darkColor: '#854d1e',
      accent: '#713f12',
      note: 'Classic shipbuilding wood (0.55 g/cm³). Watertight and buoyant — seals trapped air inside hulls.'
    },
    {
      id: 'ice',
      name: 'Ice Slab',
      short: 'Ice',
      icon: '🧊',
      density: 0.92,
      role: 'tricky',
      roleLabel: 'Tricky',
      color: '#bae6fd',
      darkColor: '#38bdf8',
      accent: '#0284c7',
      note: 'Floats 92% submerged in fresh water (1.00), yet sinks in olive oil (0.92)!'
    },
    {
      id: 'cargo',
      name: 'Cargo Crate',
      short: 'Cargo',
      icon: '📦',
      density: 1.03,
      role: 'cargo',
      roleLabel: 'Payload',
      color: '#f59e0b',
      darkColor: '#b45309',
      accent: '#78350f',
      note: 'Dense freight (1.03 g/cm³ — same as a fresh egg). Sinks in fresh water unless carried by a buoyant hull.'
    },
    {
      id: 'granite',
      name: 'Granite Block',
      short: 'Granite',
      icon: '🪨',
      density: 2.70,
      role: 'heavy',
      roleLabel: 'Heavy',
      color: '#9ca3af',
      darkColor: '#4b5563',
      accent: '#374151',
      note: 'Solid rock (2.70 g/cm³). Terrible hull material — useful for ballast or "Designed to Sink" builds.'
    },
    {
      id: 'steel',
      name: 'Solid Steel',
      short: 'Steel',
      icon: '⚙️',
      density: 7.85,
      role: 'heavy',
      roleLabel: 'Heavy',
      color: '#64748b',
      darkColor: '#334155',
      accent: '#1e293b',
      note: 'Solid steel plate (7.85 g/cm³). Sinks alone in water — only floats when enclosing air or on liquid mercury.'
    },
    {
      id: 'lead',
      name: 'Lead Keel',
      short: 'Lead',
      icon: '⚓',
      density: 11.34,
      role: 'ballast',
      roleLabel: 'Keel',
      color: '#475569',
      darkColor: '#1e293b',
      accent: '#0f172a',
      note: 'Super-dense keel ballast (11.34 g/cm³). Place low to stop capsizing — too much sinks the ship.'
    },
    {
      id: 'gold',
      name: 'Gold Vault',
      short: 'Gold',
      icon: '🪙',
      density: 19.30,
      role: 'cargo',
      roleLabel: 'Treasure',
      color: '#facc15',
      darkColor: '#ca8a04',
      accent: '#854d0e',
      note: 'Pure gold cargo (19.30 g/cm³). Denser than even mercury — demands huge buoyancy or brine!'
    }
  ];

  const SHIP_MAT_MAP = Object.create(null);
  SHIP_MATERIALS.forEach(m => { SHIP_MAT_MAP[m.id] = m; });

  function findShipMaterial(id) {
    return SHIP_MAT_MAP[id] || null;
  }

  function createEmptyShipGrid(cols = SHIP_GRID_COLS, rows = SHIP_GRID_ROWS) {
    return Array.from({ length: rows }, () => Array(cols).fill(null));
  }

  function parseBlueprint(rowsStr) {
    const map = {
      '.': null,
      A: 'air',
      K: 'cork',
      W: 'wood',
      I: 'ice',
      C: 'cargo',
      G: 'granite',
      S: 'steel',
      L: 'lead',
      O: 'gold'
    };
    const grid = createEmptyShipGrid(SHIP_GRID_COLS, SHIP_GRID_ROWS);
    rowsStr.forEach((line, r) => {
      if (r >= SHIP_GRID_ROWS) return;
      const chars = line.replace(/\s+/g, '').split('');
      chars.forEach((ch, c) => {
        if (c < SHIP_GRID_COLS) grid[r][c] = map[ch] || null;
      });
    });
    return grid;
  }

  const SHIP_BLUEPRINTS = [
    {
      id: 'hollow-barge',
      name: 'Hollow Barge',
      tag: 'Floats',
      fluidId: 'seawater',
      desc: 'Wood hull trapping dry air pockets around two cargo crates — rides high and upright.',
      grid: parseBlueprint([
        '........',
        '.WACCAW.',
        '.WAAAAW.',
        '.WAAAAW.',
        '.WWWWWW.'
      ])
    },
    {
      id: 'steel-hull',
      name: 'Steel Freighter',
      tag: 'Perfect Ship',
      fluidId: 'seawater',
      desc: '2 solid steel keel blocks + 2 cargo crates buoyed by cork lining and sealed air.',
      grid: parseBlueprint([
        '........',
        'WAC..CAW',
        'WAAAAAAW',
        'WAAAAAAW',
        'WKSKKSKW'
      ])
    },
    {
      id: 'steel-brick',
      name: 'Steel Brick',
      tag: 'Sinks',
      fluidId: 'seawater',
      desc: 'Solid steel with zero trapped air — classic "wrong resource" demonstration.',
      grid: parseBlueprint([
        '........',
        '........',
        '..SSSS..',
        '..SSSS..',
        '........'
      ])
    },
    {
      id: 'tippy-tower',
      name: 'Tippy Tower',
      tag: 'Capsizes',
      fluidId: 'water',
      desc: 'Heavy granite balanced high on a narrow cork stack — floats, then capsizes sideways!',
      grid: parseBlueprint([
        '...G....',
        '...KK...',
        '...KK...',
        '...KK...',
        '...KK...'
      ])
    },
    {
      id: 'sinker-raft',
      name: 'Fool\'s Raft',
      tag: 'Sinks',
      fluidId: 'seawater',
      desc: 'Looks buoyant with cork on top, but hidden granite drags average density above seawater.',
      grid: parseBlueprint([
        '........',
        '........',
        '..KKKK..',
        '..G..G..',
        '..GGGG..'
      ])
    },
    {
      id: 'clear',
      name: 'Clear Drydock',
      tag: 'Empty',
      fluidId: null,
      desc: 'Start from an empty blueprint grid.',
      grid: createEmptyShipGrid()
    }
  ];

  const SHIP_CHALLENGES = [
    {
      id: 'sandbox',
      name: 'Free Sandbox',
      short: 'Free Build',
      fluidId: null,
      goal: 'Experiment with any mix of buoyant, structural, heavy, and tricky materials in any fluid.'
    },
    {
      id: 'perfect-ship',
      name: 'The Perfect Steel Ship',
      short: 'Perfect Ship',
      fluidId: 'seawater',
      goal: 'Build an upright, leak-free vessel with ≥ 2 Solid Steel + ≥ 2 Cargo Crates that floats safely (draft ≤ 78%) in Ocean Seawater.'
    },
    {
      id: 'heavy-ballast',
      name: 'Lead Keel Stability',
      short: 'Keel Balance',
      fluidId: 'water',
      goal: 'Carry ≥ 4 Cargo Crates with ≥ 1 Lead Keel in Fresh Water — upright (|tilt| ≤ 8°), zero leaks, draft ≤ 85%.'
    },
    {
      id: 'gold-vault',
      name: 'Gold Vault Barge',
      short: 'Gold Vault',
      fluidId: 'deadsea',
      goal: 'Haul ≥ 1 Gold Vault (19.30 g/cm³) across Dead Sea Brine (1.24) upright with zero leaks and draft ≤ 88%.'
    },
    {
      id: 'ice-oil-trap',
      name: 'Ice & Oil Trap',
      short: 'Ice / Oil',
      fluidId: 'water',
      goal: 'Use ≥ 4 Ice Slabs so your build floats in Fresh Water (1.00) yet sinks in Olive Oil (0.92) — aim for 0.92 < ρ < 1.00.'
    },
    {
      id: 'designed-to-sink',
      name: 'Designed to Sink!',
      short: 'Sink It',
      fluidId: 'seawater',
      goal: 'Disguise ≥ 3 Cork or Pine blocks inside a vessel that STILL sinks to the seabed in Ocean Seawater (ρ > 1.03).'
    },
    {
      id: 'neutral-barge',
      name: 'Neutral Sub-Barge',
      short: 'Neutral Trim',
      fluidId: 'seawater',
      goal: 'Build ≥ 6 leak-free blocks tuned to match Ocean Seawater (0.98 ≤ ρ ≤ 1.08) so it hovers mid-depth.'
    },
    {
      id: 'mercury-raft',
      name: 'Steel on Mercury',
      short: 'Mercury Raft',
      fluidId: 'mercury',
      goal: 'Use ≥ 6 Solid Steel blocks with NO Air, Cork, or Pine — sinks in Fresh Water yet floats upright on Mercury (13.55).'
    }
  ];

  /**
   * Analyze a 2D ship grid for mass, displacement, hull flooding, center of mass,
   * center of buoyancy, draft, static tilt, and stability margin.
   */
  function analyzeShipGrid(grid, { fluidDensity = 1.025 } = {}) {
    const safeFluid = Math.max(0.1, Number(fluidDensity) || 1.025);
    const rows = Array.isArray(grid) ? grid.length : SHIP_GRID_ROWS;
    const cols = rows > 0 && Array.isArray(grid[0]) ? grid[0].length : SHIP_GRID_COLS;

    const counts = Object.create(null);
    SHIP_MATERIALS.forEach(m => { counts[m.id] = 0; });

    let cellCount = 0;
    let minCol = cols;
    let maxCol = -1;
    let minRow = rows;
    let maxRow = -1;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const id = grid[r] && grid[r][c];
        if (!id || !SHIP_MAT_MAP[id]) continue;
        cellCount += 1;
        counts[id] += 1;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
      }
    }

    if (cellCount === 0) {
      return {
        empty: true,
        cols,
        rows,
        cellCount: 0,
        counts,
        sealedAirCount: 0,
        floodedAirCount: 0,
        floodedCells: [],
        overtopped: false,
        totalMassT: 0,
        volumeM3: 0,
        displacementM3: 0,
        avgDensity: 0,
        effectiveDensity: 0,
        weightN: 0,
        maxBuoyantN: 0,
        eqBuoyantN: 0,
        draftFraction: 0,
        freeboardPct: 100,
        comX: cols / 2,
        comY: rows / 2,
        cobX: cols / 2,
        cobY: rows / 2,
        beam: 0,
        height: 0,
        minCol: 0,
        maxCol: 0,
        minRow: 0,
        maxRow: 0,
        tiltDeg: 0,
        stabilityMargin: 0,
        capsized: false,
        status: 'empty',
        floatsInFluid(rho) { return false; }
      };
    }

    // BFS flood-fill from left, right, and bottom boundaries (below the hull's top rim)
    // through empty/air cells to detect unsealed air compartments that leak water.
    const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
    const queue = [];

    function pushIfOpen(r, c) {
      if (r < 0 || r >= rows || c < 0 || c >= cols || visited[r][c]) return;
      const id = grid[r][c];
      if (!id || id === 'air') {
        // Prevent open sky above or at the top deck rim from flooding an open-top cargo hold.
        if (r <= minRow && !id) return;
        visited[r][c] = true;
        queue.push([r, c]);
      }
    }

    for (let c = 0; c < cols; c += 1) {
      pushIfOpen(rows - 1, c); // bottom boundary
    }
    for (let r = minRow + 1; r < rows; r += 1) {
      pushIfOpen(r, 0);        // left hull wall boundary
      pushIfOpen(r, cols - 1); // right hull wall boundary
    }

    while (queue.length > 0) {
      const [cr, cc] = queue.shift();
      pushIfOpen(cr - 1, cc);
      pushIfOpen(cr + 1, cc);
      pushIfOpen(cr, cc - 1);
      pushIfOpen(cr, cc + 1);
    }

    // Collect flooded air cells & compute un-flooded structural/sealed volume and mass
    const floodedCells = [];
    let sealedAirCount = 0;
    let floodedAirCount = 0;
    let totalMassT = 0;
    let displacementM3 = 0;
    let massX = 0;
    let massY = 0;
    let volX = 0;
    let volY = 0;

    // Track dry mass (if no flooding occurred, useful for checking Ice/Oil density etc.)
    let dryMassT = 0;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const id = grid[r][c];
        if (!id || !SHIP_MAT_MAP[id]) continue;
        const mat = SHIP_MAT_MAP[id];
        const cx = c + 0.5;
        const cy = r + 0.5;
        dryMassT += mat.density;

        if (id === 'air') {
          if (visited[r][c]) {
            floodedAirCount += 1;
            floodedCells.push({ r, c });
            // Flooded air holds surrounding fluid instead of displacing it
            totalMassT += safeFluid;
            massX += safeFluid * cx;
            massY += safeFluid * cy;
          } else {
            sealedAirCount += 1;
            totalMassT += mat.density;
            displacementM3 += 1;
            massX += mat.density * cx;
            massY += mat.density * cy;
            volX += cx;
            volY += cy;
          }
        } else {
          totalMassT += mat.density;
          displacementM3 += 1;
          massX += mat.density * cx;
          massY += mat.density * cy;
          volX += cx;
          volY += cy;
        }
      }
    }

    const dryAvgDensity = dryMassT / cellCount;
    const avgDensity = totalMassT / cellCount;
    const comX = massX / Math.max(0.001, totalMassT);
    const comY = massY / Math.max(0.001, totalMassT);
    const cobX = displacementM3 > 0 ? volX / displacementM3 : comX;
    const cobY = displacementM3 > 0 ? volY / displacementM3 : comY;

    const beam = maxCol - minCol + 1;
    const height = maxRow - minRow + 1;

    // Effective density compared to fluid (when flooded air exists, displaced volume drops!)
    const effectiveDensity = displacementM3 > 0 ? totalMassT / cellCount : Infinity;
    const draftFraction = effectiveDensity / safeFluid;
    const freeboardPct = Math.max(0, (1 - draftFraction) * 100);
    const overtopped = sealedAirCount > 0 && draftFraction >= 1.0;

    // Force units: 1 cell = 1 m^3 -> 1 metric ton = 1000 kg -> weight = tons * 9.81 kN
    const weightN = dryMassT * G;
    const maxBuoyantN = displacementM3 * safeFluid * G;
    const eqBuoyantN = Math.min(weightN, maxBuoyantN);

    // Static stability: wide beam restores tilt; high CoM above CoB causes capsize
    const dx = comX - cobX; // positive = heavy right -> clockwise positive tilt
    const lever = cobY - comY; // positive = CoM higher than CoB (top-heavy)
    const formBonus = (beam * beam) / Math.max(1, 10 * height);
    const stabilityMargin = formBonus - lever;
    const capsized = stabilityMargin < -0.05 && draftFraction > 0.08 && draftFraction < 1.15;

    let tiltDeg = 0;
    if (capsized) {
      const dir = Math.abs(dx) > 0.03 ? Math.sign(dx) : 1;
      tiltDeg = dir * clamp(58 + Math.abs(stabilityMargin) * 28, 52, 86);
    } else {
      const stiffness = Math.max(0.35, stabilityMargin + 0.55);
      tiltDeg = clamp((dx * 22) / stiffness, -42, 42);
    }

    const isNeutral = Math.abs(effectiveDensity - safeFluid) < 0.045;
    let status = 'safe';
    if (displacementM3 === 0 || effectiveDensity > safeFluid + 0.045) status = 'sunk';
    else if (isNeutral) status = 'neutral';
    else if (capsized) status = 'capsized';
    else if (floodedAirCount > 0) status = 'leaking';
    else if (draftFraction > 0.78) status = 'overloaded';

    return {
      empty: false,
      cols,
      rows,
      cellCount,
      counts,
      sealedAirCount,
      floodedAirCount,
      floodedCells,
      overtopped,
      dryMassT,
      dryAvgDensity,
      totalMassT,
      volumeM3: cellCount,
      displacementM3,
      avgDensity,
      effectiveDensity,
      weightN,
      maxBuoyantN,
      eqBuoyantN,
      draftFraction,
      freeboardPct,
      comX,
      comY,
      cobX,
      cobY,
      beam,
      height,
      minCol,
      maxCol,
      minRow,
      maxRow,
      tiltDeg,
      stabilityMargin,
      capsized,
      status,
      floatsInFluid(rho) {
        return displacementM3 > 0 && effectiveDensity < rho;
      }
    };
  }

  /**
   * Evaluate whether the current ship analysis passes a Shipyard Challenge.
   */
  function evaluateShipChallenge(challengeId, analysis, fluidDensity = 1.025) {
    if (!challengeId || challengeId === 'sandbox') {
      return { id: 'sandbox', passed: false, checks: [], summary: 'Free build — switch to a challenge to test your engineering!' };
    }
    if (!analysis || analysis.empty) {
      return { id: challengeId, passed: false, checks: [{ ok: false, label: 'Place blocks on the drydock grid to start.' }], summary: 'Empty drydock.' };
    }

    const c = analysis.counts;
    const checks = [];

    if (challengeId === 'perfect-ship') {
      checks.push({ ok: c.steel >= 2, label: `Solid Steel blocks: ${c.steel} / 2+` });
      checks.push({ ok: c.cargo >= 2, label: `Cargo Crates: ${c.cargo} / 2+` });
      checks.push({ ok: analysis.floodedAirCount === 0, label: analysis.floodedAirCount === 0 ? 'Hull watertight (0 leaks)' : `${analysis.floodedAirCount} air cell(s) leaking!` });
      checks.push({ ok: analysis.draftFraction <= 0.78 && analysis.avgDensity < fluidDensity, label: `Safe draft ≤ 78% (${Math.min(100, Math.round(analysis.draftFraction * 100))}%)` });
      checks.push({ ok: !analysis.capsized && Math.abs(analysis.tiltDeg) <= 10, label: `Upright |tilt| ≤ 10° (${Math.abs(analysis.tiltDeg).toFixed(0)}°)` });
    } else if (challengeId === 'heavy-ballast') {
      checks.push({ ok: c.cargo >= 4, label: `Cargo Crates: ${c.cargo} / 4+` });
      checks.push({ ok: c.lead >= 1, label: `Lead Keel blocks: ${c.lead} / 1+` });
      checks.push({ ok: analysis.floodedAirCount === 0, label: analysis.floodedAirCount === 0 ? 'Hull watertight (0 leaks)' : `${analysis.floodedAirCount} air cell(s) leaking!` });
      checks.push({ ok: analysis.draftFraction <= 0.85 && analysis.avgDensity < 1.00, label: `Floats in Fresh Water ≤ 85% draft (${Math.min(100, Math.round(analysis.draftFraction * 100))}%)` });
      checks.push({ ok: !analysis.capsized && Math.abs(analysis.tiltDeg) <= 8, label: `Stable |tilt| ≤ 8° (${Math.abs(analysis.tiltDeg).toFixed(0)}°)` });
    } else if (challengeId === 'gold-vault') {
      checks.push({ ok: c.gold >= 1, label: `Gold Vaults: ${c.gold} / 1+` });
      checks.push({ ok: analysis.floodedAirCount === 0, label: analysis.floodedAirCount === 0 ? 'Hull watertight (0 leaks)' : `${analysis.floodedAirCount} air cell(s) leaking!` });
      checks.push({ ok: analysis.draftFraction <= 0.88 && analysis.avgDensity < 1.24, label: `Floats in Dead Sea ≤ 88% draft (${Math.min(100, Math.round(analysis.draftFraction * 100))}%)` });
      checks.push({ ok: !analysis.capsized && Math.abs(analysis.tiltDeg) <= 10, label: `Upright |tilt| ≤ 10° (${Math.abs(analysis.tiltDeg).toFixed(0)}°)` });
    } else if (challengeId === 'ice-oil-trap') {
      const floatWater = analysis.displacementM3 > 0 && analysis.avgDensity < 1.00;
      const sinkOil = analysis.displacementM3 === 0 || analysis.avgDensity > 0.92;
      checks.push({ ok: c.ice >= 4, label: `Ice Slabs: ${c.ice} / 4+` });
      checks.push({ ok: floatWater, label: `Floats in Fresh Water 1.00 (${analysis.avgDensity.toFixed(2)} < 1.00)` });
      checks.push({ ok: sinkOil, label: `Sinks in Olive Oil 0.92 (${analysis.avgDensity.toFixed(2)} > 0.92)` });
    } else if (challengeId === 'designed-to-sink') {
      const buoyantCount = c.cork + c.wood;
      checks.push({ ok: buoyantCount >= 3, label: `Cork / Pine blocks disguised: ${buoyantCount} / 3+` });
      checks.push({ ok: analysis.avgDensity > 1.03, label: `Sinks in Seawater (${analysis.avgDensity.toFixed(2)} > 1.03)` });
    } else if (challengeId === 'neutral-barge') {
      checks.push({ ok: analysis.cellCount >= 6, label: `Blocks placed: ${analysis.cellCount} / 6+` });
      checks.push({ ok: analysis.floodedAirCount === 0, label: analysis.floodedAirCount === 0 ? 'No flooded air leaks' : `${analysis.floodedAirCount} air cell(s) leaking!` });
      checks.push({ ok: analysis.avgDensity >= 0.98 && analysis.avgDensity <= 1.08, label: `Neutral ρ (0.98–1.08): ${analysis.avgDensity.toFixed(2)} g/cm³` });
    } else if (challengeId === 'mercury-raft') {
      const banned = c.air + c.cork + c.wood;
      checks.push({ ok: c.steel >= 6, label: `Solid Steel blocks: ${c.steel} / 6+` });
      checks.push({ ok: banned === 0, label: banned === 0 ? 'No Air, Cork, or Pine used' : `Remove ${banned} light block(s)` });
      checks.push({ ok: analysis.avgDensity > 1.00, label: `Sinks in Fresh Water (${analysis.avgDensity.toFixed(2)} > 1.00)` });
      checks.push({ ok: analysis.avgDensity < 13.55 && analysis.avgDensity / 13.55 <= 0.70, label: `Floats on Mercury ≤ 70% draft (${Math.round((analysis.avgDensity / 13.55) * 100)}%)` });
      checks.push({ ok: !analysis.capsized && Math.abs(analysis.tiltDeg) <= 10, label: `Upright |tilt| ≤ 10° (${Math.abs(analysis.tiltDeg).toFixed(0)}°)` });
    }

    const passed = checks.length > 0 && checks.every(ch => ch.ok);
    const done = checks.filter(ch => ch.ok).length;
    return {
      id: challengeId,
      passed,
      checks,
      summary: passed
        ? `Challenge Complete! (${done}/${checks.length} specs met)`
        : `${done}/${checks.length} specs met — keep engineering!`
    };
  }

  return {
    G,
    ATM_KPA,
    GOLD_DENSITY,
    SILVER_DENSITY,
    FLUIDS,
    OBJECTS,
    REFERENCE_MATERIALS,
    SHIP_GRID_COLS,
    SHIP_GRID_ROWS,
    SHIP_MATERIALS,
    SHIP_BLUEPRINTS,
    SHIP_CHALLENGES,
    clamp,
    findFluid,
    findObject,
    findShipMaterial,
    createEmptyShipGrid,
    analyzeShipGrid,
    evaluateShipChallenge,
    computeTankState,
    computeImmersionGeometry,
    stepVerticalBody,
    computeCrownAlloy,
    solveGoldFractionFromDensity,
    computeShipHull,
    computeSubmarine
  };
});
