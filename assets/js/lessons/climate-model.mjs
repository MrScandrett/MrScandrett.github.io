/**
 * Pure physics, energy-balance, local probe, tipping-point, and inquiry-mission model
 * for the Climate Modeling Simulator.
 */

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export const PRESETS = Object.freeze({
  iceage: Object.freeze({
    label: 'Ice Age (LGM)',
    co2: 190,
    solar: 98.5,
    ice: 100,
    deforest: 0,
    ch4: 380,
    ocean: 70,
    aerosols: 0,
  }),
  preindustrial: Object.freeze({
    label: 'Pre-industrial',
    co2: 280,
    solar: 100,
    ice: 100,
    deforest: 0,
    ch4: 722,
    ocean: 70,
    aerosols: 0,
  }),
  today: Object.freeze({
    label: 'Today',
    co2: 429,
    solar: 100,
    ice: 60,
    deforest: 30,
    ch4: 1930,
    ocean: 70,
    aerosols: 0,
  }),
  paris: Object.freeze({
    label: 'Paris path',
    co2: 450,
    solar: 100,
    ice: 50,
    deforest: 40,
    ch4: 2000,
    ocean: 70,
    aerosols: 0,
  }),
  bau: Object.freeze({
    label: 'Business as usual',
    co2: 700,
    solar: 100,
    ice: 20,
    deforest: 70,
    ch4: 3200,
    ocean: 55,
    aerosols: 0,
  }),
  pinatubo: Object.freeze({
    label: 'Volcanic Pulse',
    co2: 429,
    solar: 100,
    ice: 60,
    deforest: 30,
    ch4: 1930,
    ocean: 70,
    aerosols: 80,
  }),
  petm: Object.freeze({
    label: 'Hothouse (PETM)',
    co2: 700,
    solar: 100,
    ice: 0,
    deforest: 80,
    ch4: 3800,
    ocean: 45,
    aerosols: 0,
  }),
});

/**
 * Calibrated radiative-forcing and two-layer energy-balance climate response.
 * Accepts either (co2, solar, ice, deforest, ch4, ocean, aerosols?) or a state object.
 */
export function computeClimate(co2OrState, solar, ice, deforest, ch4, ocean, aerosolsArg = 0) {
  const s = typeof co2OrState === 'object' && co2OrState !== null
    ? co2OrState
    : { co2: co2OrState, solar, ice, deforest, ch4, ocean, aerosols: aerosolsArg };

  const C0 = 280;
  const M0 = 722;
  const aerosols = clamp(Number(s.aerosols ?? 0), 0, 100);

  const co2Force = 5.35 * Math.log(Math.max(150, s.co2) / C0);
  const ch4Force = 0.036 * (Math.sqrt(Math.max(250, s.ch4)) - Math.sqrt(M0));
  // 1% TSI change at 340 W/m² TOA with ~0.30 albedo = 0.01 * 340 * 0.70 = 2.38 W/m²
  const solarForce = (s.solar - 100) * 2.38;
  const albedoForce = (100 - s.ice) * 0.012;
  const defoForce = s.deforest * 0.008;
  const aerosolForce = -(aerosols / 100) * 3.0;

  const rawForcing = co2Force + ch4Force + solarForce + albedoForce + defoForce + aerosolForce;

  const oceanDamping = clamp(1 - 0.25 * (s.ocean / 70), 0.55, 1.0);
  const totalForcing = rawForcing * oceanDamping;

  const inertiaFactor = 1.0 - 0.50 * Math.pow(s.ocean / 100, 0.85);
  const feedbackAmp = rawForcing >= 0
    ? 1.0 + 0.068 * Math.max(0, rawForcing - 4.0)
    : 1.0 + 0.045 * Math.max(0, -rawForcing - 3.5);
  const tempAnomaly = clamp(totalForcing * 0.78 * inertiaFactor * feedbackAmp, -15, 15);
  const equilibriumTemp = clamp(totalForcing * 0.78 * feedbackAmp, -15, 15);
  const oceanLagC = equilibriumTemp - tempAnomaly;

  let seaLevel;
  if (tempAnomaly >= 0) {
    const posTemp = tempAnomaly;
    const stericRise = posTemp * 0.14 * (0.65 + 0.35 * (s.ocean / 70));
    const meltRise = posTemp * 0.055 + Math.pow(Math.max(0, posTemp - 1.1), 1.65) * 0.16;
    seaLevel = clamp(stericRise + meltRise, 0, 15);
  } else {
    seaLevel = clamp(tempAnomaly * 1.4, -15, 0);
  }

  const oceanPH = clamp(8.18 - 0.66 * Math.log10(Math.max(150, s.co2) / C0), 7.5, 8.5);
  const iceLeft = clamp(s.ice - Math.max(0, tempAnomaly) * 3.2 - Math.min(0, tempAnomaly) * 2.5, 0, 100);

  return {
    co2Force,
    ch4Force,
    solarForce,
    albedoForce,
    defoForce,
    aerosolForce,
    rawForcing,
    totalForcing,
    tempAnomaly,
    equilibriumTemp,
    oceanLagC,
    seaLevel,
    oceanPH,
    iceLeft,
  };
}

/**
 * Computes global mean planetary energy fluxes (W/m²) consistent with Figure 1.
 */
export function computeEnergyBudget(state, climate) {
  const SIGMA = 5.670374419e-8;
  const aerosols = clamp(Number(state.aerosols ?? 0), 0, 100);
  const incomingSolar = 340 * (state.solar / 100);
  const albedo = clamp(
    0.30 - (100 - state.ice) * 0.000353 + Math.max(0, -climate.tempAnomaly) * 0.012 + (aerosols / 100) * 0.012,
    0.18,
    0.58
  );
  const reflectedSolar = incomingSolar * albedo;
  const absorbedSolar = incomingSolar - reflectedSolar;
  const surfaceTempK = 287.15 + climate.tempAnomaly;
  const surfaceIR = SIGMA * Math.pow(Math.max(180, surfaceTempK), 4);
  const netImbalance = climate.totalForcing;
  const outgoingIR = Math.max(60, absorbedSolar - netImbalance);
  const greenhouseTrapped = Math.max(0, surfaceIR - outgoingIR);
  const backRadiation = Math.max(80, 333 + (greenhouseTrapped - 147.5) * 1.15);
  const effectiveTempK = Math.pow(outgoingIR / SIGMA, 0.25);
  const effectiveTempC = effectiveTempK - 273.15;
  const greenhouseWarmingC = surfaceTempK - effectiveTempK;

  return {
    incomingSolar,
    albedo,
    reflectedSolar,
    absorbedSolar,
    surfaceTempK,
    surfaceTempC: surfaceTempK - 273.15,
    surfaceIR,
    outgoingIR,
    greenhouseTrapped,
    backRadiation,
    netImbalance,
    effectiveTempK,
    effectiveTempC,
    greenhouseWarmingC,
  };
}

/**
 * Evaluates 6 major Earth-system tipping elements against current model state.
 */
export function evaluateTippingPoints(state, climate) {
  const t = climate.tempAnomaly;
  const ph = climate.oceanPH;
  const iceLeft = climate.iceLeft;
  const deforest = Number(state.deforest ?? 0);

  return [
    {
      id: 'coral',
      name: 'Tropical Coral Reefs',
      shortName: 'Coral Reefs',
      thresholdLabel: '+1.5°C / pH 7.98',
      status: (t >= 1.5 || ph < 7.98) ? 'crossed' : (t >= 1.2 || ph < 8.05) ? 'stressed' : 'safe',
      detail: 'Marine heatwaves and aragonite loss bleach warm-water reef ecosystems.',
      lat: -18,
      lon: 147,
    },
    {
      id: 'arctic-ice',
      name: 'Arctic Summer Sea Ice',
      shortName: 'Arctic Sea Ice',
      thresholdLabel: '+1.8°C / <28% Ice',
      status: (t >= 1.8 || iceLeft < 28) ? 'crossed' : (t >= 1.4 || iceLeft < 45) ? 'stressed' : 'safe',
      detail: 'Exposed dark Arctic ocean absorbs >90% sunlight, multiplying regional warming.',
      lat: 78,
      lon: 20,
    },
    {
      id: 'greenland',
      name: 'Greenland Ice Sheet',
      shortName: 'Greenland Ice',
      thresholdLabel: '+1.5–2.0°C',
      status: t >= 2.0 ? 'crossed' : t >= 1.5 ? 'stressed' : 'safe',
      detail: 'Surface melt lowers elevation into warmer air, locking in multi-meter sea rise.',
      lat: 72,
      lon: -42,
    },
    {
      id: 'permafrost',
      name: 'Boreal Permafrost',
      shortName: 'Permafrost',
      thresholdLabel: '+1.6–2.2°C',
      status: t >= 2.2 ? 'crossed' : t >= 1.6 ? 'stressed' : 'safe',
      detail: 'Thawing frozen soils release trapped methane (CH₄) and CO₂ into the air.',
      lat: 67,
      lon: 88,
    },
    {
      id: 'wais',
      name: 'West Antarctic Ice Sheet',
      shortName: 'West Antarctica',
      thresholdLabel: '+1.8–2.5°C',
      status: t >= 2.5 ? 'crossed' : t >= 1.8 ? 'stressed' : 'safe',
      detail: 'Warming ocean water undermines marine-grounded glaciers from below.',
      lat: -75,
      lon: -100,
    },
    {
      id: 'amazon',
      name: 'Amazon Rainforest',
      shortName: 'Amazon Basin',
      thresholdLabel: '+3.0°C or Deforest ≥65%',
      status: (t >= 3.0 || (deforest >= 65 && t >= 2.0)) ? 'crossed' : (t >= 2.2 || deforest >= 45) ? 'stressed' : 'safe',
      detail: 'Drought and clearing disrupt moisture recycling, risking savanna shift.',
      lat: -4,
      lon: -62,
    },
  ];
}

function classifyProbeRegion(lat, lon, isLand) {
  if (lat >= 59 && lat <= 84 && lon >= -74 && lon <= -12 && isLand) return 'Greenland';
  if (lat >= 65 && !isLand) return 'Arctic Ocean';
  if (lat <= -62 && isLand) return 'Antarctic Ice Sheet';
  if (lat <= -52 && !isLand) return 'Southern Ocean';
  if (lat >= -15 && lat <= 10 && lon >= -78 && lon <= -46 && isLand) return 'Amazon Basin';
  if (lat >= 12 && lat <= 34 && lon >= -16 && lon <= 58 && isLand) return 'Sahara & Arabia';
  if (lat >= 55 && lon >= 45 && lon <= 170 && isLand) return 'Boreal Siberia';
  if (lat >= -26 && lat <= -10 && lon >= 142 && lon <= 168 && !isLand) return 'Coral Sea / Reef Belt';
  if (lat >= 25 && lat <= 64 && lon >= -75 && lon <= -8 && !isLand) return 'North Atlantic';
  if (Math.abs(lat) <= 15 && !isLand && (lon <= -80 || lon >= 125)) return 'Equatorial Pacific';
  if (Math.abs(lat) >= 60) return isLand ? 'High-Latitude Land' : 'Polar Seas';
  if (Math.abs(lat) <= 23.5) return isLand ? 'Tropical Landmass' : 'Tropical Ocean';
  return isLand ? 'Mid-Latitude Continent' : 'Temperate Ocean';
}

/**
 * Computes localized surface anomaly and albedo at a clicked (lat, lon) coordinate,
 * matching the GPU Earth shader's Arctic/Antarctic and continental amplification.
 */
export function computeLocalProbe({ lat, lon, isLand, state, climate }) {
  const latNorm = clamp(lat / 90, -1, 1);
  const northPolar = smoothstep(0.35, 0.92, latNorm) * 1.05;
  const southPolar = smoothstep(0.45, 0.92, -latNorm) * 0.55;
  const polarAmp = 0.82 + northPolar + southPolar;
  const landAmp = isLand ? 1.24 : 0.88;
  const multiplier = polarAmp * landAmp;
  const localAnomaly = climate.tempAnomaly * multiplier;

  const iceLatDeg = clamp(75 - (state.ice / 100) * 25 + climate.tempAnomaly * 3.5, 5, 89);
  const isIceCovered = Math.abs(lat) >= iceLatDeg - (isLand ? 4.0 : 0);
  const surfaceType = isIceCovered
    ? (isLand ? 'Continental Ice / Snow' : 'Polar Sea Ice')
    : (isLand ? 'Continental Land' : 'Open Ocean');

  const localAlbedo = isIceCovered
    ? (isLand ? 0.78 : 0.62)
    : (isLand ? 0.22 + (state.deforest / 100) * 0.06 : 0.07);

  const regionName = classifyProbeRegion(lat, lon, isLand);
  const localPH = isLand ? null : climate.oceanPH;

  let note;
  if (Math.abs(lat) >= 60) {
    note = isIceCovered
      ? 'Bright polar ice reflects most sunlight, but snow/ice feedback amplifies local temperature shifts.'
      : 'Ice-free high latitudes absorb dark-surface solar heat, driving strong Arctic amplification.';
  } else if (isLand) {
    note = 'Continents have low heat capacity compared to oceans, warming and cooling ~35% faster.';
  } else {
    note = 'Open ocean absorbs >90% of incident sunlight and buffers temperature swings via deep mixing.';
  }

  return {
    lat,
    lon,
    isLand,
    isIceCovered,
    surfaceType,
    regionName,
    localPH,
    multiplier,
    localAnomaly,
    localAlbedo,
    note,
  };
}

export const MISSIONS = Object.freeze([
  Object.freeze({
    id: 'paris-rescue',
    title: 'Keep Warming Under +1.5°C',
    goal: 'Adjust greenhouse gases, ice, or forests to bring Temp Anomaly below +1.5°C while keeping Solar near 100% and CO₂ under 450 ppm.',
    hint: 'Try reducing CO₂ below 410 ppm, lowering CH₄, or restoring forest cover (Deforestation < 20%).',
  }),
  Object.freeze({
    id: 'snowball-earth',
    title: 'Trigger Deep Glaciation',
    goal: 'Cool the planet to −2.0°C or lower by combining reduced greenhouse gases or dimmer sunlight with high polar ice albedo.',
    hint: 'Click the Ice Age preset or drop CO₂ below 210 ppm, Solar below 99%, and raise Ice Cover to 100%.',
  }),
  Object.freeze({
    id: 'arctic-amp',
    title: 'Measure Polar Amplification',
    goal: 'Switch to Heat Map mode and click the globe to probe both a high-Arctic site (≥60°N) and a tropical site (within ±25°).',
    hint: 'Open the Heat Map tab, click Greenland or the Arctic Ocean, then click near the Equator.',
  }),
  Object.freeze({
    id: 'tipping-drift',
    title: 'Observe Coupled Feedback Drift',
    goal: 'Enable Coupled Feedback Drift while Temp Anomaly is above +1.8°C to watch permafrost CH₄ and ice retreat compound.',
    hint: 'Raise CO₂ or choose Business as usual, then toggle Coupled Feedback Drift to Active.',
  }),
]);

/**
 * Evaluates which inquiry missions have been completed (sticky once achieved).
 */
export function evaluateMissions({
  state,
  climate,
  mode,
  feedbackDriftEnabled,
  probedArctic,
  probedTropics,
  userInteracted = true,
  completedIds = new Set(),
}) {
  const next = new Set(completedIds);

  if (
    userInteracted &&
    climate.tempAnomaly < 1.5 &&
    state.solar >= 99.8 &&
    state.solar <= 100.2 &&
    state.co2 < 450
  ) {
    next.add('paris-rescue');
  }

  if (climate.tempAnomaly <= -2.0) {
    next.add('snowball-earth');
  }

  if (mode === 'temperature' && probedArctic && probedTropics) {
    next.add('arctic-amp');
  }

  if (feedbackDriftEnabled && climate.tempAnomaly > 1.8) {
    next.add('tipping-drift');
  }

  return next;
}

/**
 * Returns live per-check progress and quick action metadata for each mission card.
 */
export function getMissionProgress({
  state,
  climate,
  mode,
  feedbackDriftEnabled,
  probedArctic,
  probedTropics,
  userInteracted = true,
}) {
  return {
    'paris-rescue': {
      summary: `Current ΔT: ${climate.tempAnomaly >= 0 ? '+' : ''}${climate.tempAnomaly.toFixed(2)}°C`,
      checks: [
        { label: 'ΔT < +1.5°C', met: userInteracted && climate.tempAnomaly < 1.5 },
        { label: 'CO₂ < 450 ppm', met: state.co2 < 450 },
        { label: 'Solar ~100%', met: state.solar >= 99.8 && state.solar <= 100.2 },
      ],
    },
    'snowball-earth': {
      summary: `Target ≤ −2.0°C (now ${climate.tempAnomaly >= 0 ? '+' : ''}${climate.tempAnomaly.toFixed(1)}°C)`,
      checks: [
        { label: 'ΔT ≤ −2.0°C', met: climate.tempAnomaly <= -2.0 },
      ],
      action: { label: 'Try Ice Age Preset', type: 'preset', value: 'iceage' },
    },
    'arctic-amp': {
      summary: `${(probedArctic ? 1 : 0) + (probedTropics ? 1 : 0)}/2 zones probed`,
      checks: [
        { label: 'Heat Map mode', met: mode === 'temperature' },
        { label: 'Arctic probed (≥60°N)', met: Boolean(probedArctic) },
        { label: 'Tropics probed (±25°)', met: Boolean(probedTropics) },
      ],
      action: { label: 'Open Heat Map', type: 'mode', value: 'temperature' },
    },
    'tipping-drift': {
      summary: feedbackDriftEnabled ? 'Drift active' : 'Drift on hold',
      checks: [
        { label: 'ΔT > +1.8°C', met: climate.tempAnomaly > 1.8 },
        { label: 'Drift Active', met: Boolean(feedbackDriftEnabled) },
      ],
      action: { label: 'Load High Emissions', type: 'preset', value: 'bau' },
    },
  };
}
