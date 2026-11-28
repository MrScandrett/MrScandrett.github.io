// Pure DOM-free physical volcanology, telemetry, phase, conduit diagnostics,
// and environment placement math for the Volcano Simulator.

export const RHO_CRUST = 2700; // kg/m^3
export const CONDUIT_GRAVITY = 9.81; // m/s^2

export const MAGMA_DENSITIES = {
  vesuvius79: 2380,
  tambora1815: 2500,
  krakatoa1883: 2420,
  sthelenr1980: 2400,
  pinatubo1991: 2420,
  eyja2010: 2550,
  maunaloa2022: 2650,
  yellowstone: 2300,
  default: 2450,
};

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function viscosityLabel(v) {
  if (v < 25) return 'Basaltic (~50% SiO₂)';
  if (v < 50) return 'Andesitic (~58% SiO₂)';
  if (v < 75) return 'Dacitic (~65% SiO₂)';
  return 'Rhyolitic (~73% SiO₂)';
}

export function vtypeName(t) {
  return {
    shield: 'Shield Volcano',
    strato: 'Stratovolcano',
    caldera: 'Caldera',
    super: 'Supervolcano',
    cinder: 'Cinder Cone',
  }[t] || t;
}

export function matchesPresetFilter(ev, filter) {
  if (!ev) return false;
  if (filter === 'all') return true;
  if (filter === 'plinian') return ev.column >= 20 || ev.vei >= 4;
  if (filter === 'effusive') return ev.viscosity < 30 || ev.vtype === 'shield';
  if (filter === 'caldera') return ev.vtype === 'caldera' || ev.vtype === 'super';
  if (filter === 'super') return ev.id === 'taupo' || ev.id === 'yellowstone';
  return false;
}

export function formatTimelineTimestamp(timeline, ev) {
  if (ev && ev.duration) {
    const elapsedHours = timeline * ev.duration;
    const h = Math.floor(elapsedHours);
    const m = Math.floor((elapsedHours - h) * 60);
    return `T+${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
  }
  const totalSec = Math.floor(timeline * 86400);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `T+${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function evaluatePhase(record, ev, timeline, mode, vtype) {
  if (!record || !record.timeline) {
    const pct = Math.round(timeline * 100) + '% through the eruption';
    return {
      isParametric: true,
      phaseLabel: 'Parametric model: ' + pct,
      ariaText: pct,
      activeIdx: -1,
      frameCount: 0,
      phasePill: 'MODEL',
      phaseTitle: 'Parametric ' + vtypeName(vtype) + ' · no recorded phases',
      intensity: null,
      pyro: null,
    };
  }
  const frames = record.timeline;
  const n = Math.max(0, frames.findLastIndex((f) => timeline >= f.at));
  const a = frames[n];
  const b = frames[Math.min(n + 1, frames.length - 1)];
  const phaseLabel = (mode === 'historical' ? 'Historical phase: ' : 'Reference phase only: ') + a.label;
  let intensity = null;
  let pyro = null;
  if (mode === 'historical' && ev) {
    const span = a === b ? 0 : (timeline - a.at) / (b.at - a.at);
    const ramp = clamp((span - 0.75) / 0.25, 0, 1);
    const t = ramp * ramp * (3 - 2 * ramp);
    intensity = ev.intensity * lerp(a.intensity, b.intensity, t);
    pyro = ev.pyro * lerp(a.pyro, b.pyro, t);
  }
  return {
    isParametric: false,
    phaseLabel,
    ariaText: a.label,
    activeIdx: n,
    frameCount: frames.length,
    phasePill: `PHASE ${n + 1} / ${frames.length}`,
    phaseTitle: a.label || 'Active Phase',
    intensity,
    pyro,
  };
}

export function computeTelemetry({ state, ev, record, activeEruption }) {
  const isHistorical = state.mode === 'historical';

  // Mass Discharge Rate (MDR) via Sparks (1986): H_t = 1.67 * M_dot^0.259
  let mdrKgPerSec = 0;
  if (state.intensity > 0 && state.column > 0) {
    const theoreticalMaxMdr = Math.pow(state.column / 1.67, 3.861);
    mdrKgPerSec = theoreticalMaxMdr * (state.intensity / 100);
  }

  let mdrHtml;
  if (mdrKgPerSec < 10) {
    mdrHtml = '0.0 <small>kg/s</small>';
  } else if (mdrKgPerSec < 1e5) {
    mdrHtml = `${(mdrKgPerSec / 1000).toFixed(1)} <small>t/s</small>`;
  } else if (mdrKgPerSec < 1e8) {
    mdrHtml = `${(mdrKgPerSec / 1e6).toFixed(2)} <small>×10⁶ kg/s</small>`;
  } else {
    mdrHtml = `${(mdrKgPerSec / 1e8).toFixed(2)} <small>×10⁸ kg/s</small>`;
  }
  const mdrMeterPct = mdrKgPerSec > 1 ? clamp(Math.log10(mdrKgPerSec) / 8.8 * 100, 0, 100) : 0;

  let maxDRE = 1.0;
  if (record && record.ejecta && typeof record.ejecta === 'string') {
    const match = record.ejecta.match(/([0-9.]+)\s*km/);
    if (match) maxDRE = parseFloat(match[1]);
  } else if (ev && ev.vei !== undefined) {
    const dreByVei = [0.00001, 0.0001, 0.002, 0.02, 0.2, 2.5, 20.0, 120.0, 1100.0];
    maxDRE = dreByVei[ev.vei] || 1.0;
  }
  const curDRE = maxDRE * Math.min(1.0, Math.pow(state.timeline / 0.85, 1.6));
  const volHtml = curDRE < 0.01
    ? `${(curDRE * 1000).toFixed(1)} <small>×10⁶ m³</small>`
    : `${curDRE.toFixed(2)} <small>km³ DRE</small>`;

  let dynamicVei = 0;
  if (curDRE >= 1000) dynamicVei = 8;
  else if (curDRE >= 100) dynamicVei = 7;
  else if (curDRE >= 10) dynamicVei = 6;
  else if (curDRE >= 1) dynamicVei = 5;
  else if (curDRE >= 0.1) dynamicVei = 4;
  else if (curDRE >= 0.01) dynamicVei = 3;
  else if (curDRE >= 0.001) dynamicVei = 2;
  else if (curDRE >= 0.0001) dynamicVei = 1;
  const veiText = `VEI ${dynamicVei} · ${isHistorical ? 'Historical' : 'Model'}`;

  const colHtml = `${state.column.toFixed(1)} <small>km</small>`;
  let stratClass, stratText;
  if (state.column > 20) {
    stratClass = 'telem-pill strat-high';
    stratText = 'Upper Stratosphere';
  } else if (state.column > 11) {
    stratClass = 'telem-pill strat-mid';
    stratText = 'Lower Stratosphere';
  } else {
    stratClass = 'telem-pill strat-low';
    stratText = 'Troposphere (ABL)';
  }

  const meltTempC = Math.round(1220 - (state.viscosity / 100) * 440);
  const tempHtml = `${meltTempC.toLocaleString()} <small>°C</small>`;
  let compText;
  if (state.viscosity < 25) compText = 'Basaltic · 50% SiO₂';
  else if (state.viscosity < 50) compText = 'Andesitic · 58% SiO₂';
  else if (state.viscosity < 75) compText = 'Dacitic · 65% SiO₂';
  else compText = 'Rhyolitic · 74% SiO₂';

  let so2Html;
  if (state.column >= 11 && curDRE > 0.01) {
    const partitionFactor = (100 - state.viscosity) / 100 * 1.8 + 0.3;
    const so2Mt = Math.min(60.0, curDRE * partitionFactor * 0.85);
    so2Html = `${so2Mt.toFixed(1)} <small>Mt SO₂</small>`;
  } else {
    so2Html = '0.0 <small>Mt</small>';
  }

  const isStHelensBlast = activeEruption === 'sthelenr1980' && state.timeline >= 0.15 && state.timeline <= 0.32;
  let hazardClass, hazardText;
  if (isStHelensBlast || (state.intensity > 15 && state.pyro > 20)) {
    hazardClass = 'telem-hazard-status status-danger';
    const pFront = Math.round(35 + (state.pyro / 100) * 85 + (state.intensity / 100) * 25);
    const pDyn = (2.5 + Math.pow(state.pyro / 100, 2) * 32.0).toFixed(1);
    const pTemp = Math.round(450 + (state.pyro / 100) * 380);
    hazardText = `DANGER: Pyroclastic Density Current (${pFront} m/s · ${pDyn} kPa · ${pTemp} °C)`;
  } else if (state.intensity > 40 && state.column > 25) {
    hazardClass = 'telem-hazard-status status-plume';
    hazardText = 'EXTREME: Umbrella Cloud & Stratospheric Plume';
  } else if (activeEruption === 'eyja2010' && state.timeline >= 0.14 && state.timeline <= 0.40) {
    hazardClass = 'telem-hazard-status status-ice';
    hazardText = 'ALERT: Jökulhlaup Subglacial Outburst Flood';
  } else if (state.intensity > 35 && state.viscosity < 35) {
    hazardClass = 'telem-hazard-status status-lava';
    hazardText = 'HAZARD: Rapid Basaltic Effusion & Inundation';
  } else if (state.intensity > 20) {
    hazardClass = 'telem-hazard-status status-warn';
    hazardText = 'ADVISORY: Ash Fall & Airborne Tephra Hazard';
  } else {
    hazardClass = 'telem-hazard-status status-green';
    hazardText = 'Quiescent · Pre-Eruptive Baseline';
  }

  return {
    mdrHtml,
    mdrMeterPct,
    volHtml,
    veiText,
    colHtml,
    stratClass,
    stratText,
    tempHtml,
    compText,
    so2Html,
    hazardClass,
    hazardText,
  };
}

export function computePdcMetrics({ state, activeEruption }) {
  const isStHelensBlast = activeEruption === 'sthelenr1980' && state.timeline >= 0.15 && state.timeline <= 0.32;
  if (isStHelensBlast) {
    const spd = Math.round(110 + (state.intensity / 100) * 45);
    return {
      speedText: `${spd} m/s (${Math.round(spd * 3.6)} km/h)`,
      dynText: `${(18.0 + (state.intensity / 100) * 24.0).toFixed(1)} kPa`,
      tempText: '780 °C',
      runoutText: '28.5 km',
      regimeHtml: 'Regime: <strong>Directed Lateral Blast</strong> — Supersonic northward decompression blast unroofing cryptodome; extreme dynamic pressure (>30 kPa) felling timber and obliterating topography across 600 km².',
    };
  }
  if (state.pyro >= 12 && state.intensity > 5) {
    const pdcSpeed = Math.round(35 + (state.pyro / 100) * 80 + (state.intensity / 100) * 35);
    const pdcDyn = (2.5 + Math.pow(state.pyro / 100, 2) * 34.0).toFixed(1);
    const pdcTemp = Math.round(420 + (state.pyro / 100) * 420);
    const pdcRunout = (3.2 + (state.pyro / 100) * 16.5).toFixed(1);
    const regimeHtml = state.pyro > 65
      ? 'Regime: <strong>Total Column Collapse</strong> — Mass eruption rate overwhelms convective air entrainment; dense fountain collapse cascades radially down all flanks in continuous ground-hugging density currents.'
      : 'Regime: <strong>Partial Column Collapse & Valley Inundation</strong> — Pulsing annular collapse sheets channelizing into radial ravines with co-ignimbrite ash surge lofting.';
    return {
      speedText: `${pdcSpeed} m/s (${Math.round(pdcSpeed * 3.6)} km/h)`,
      dynText: `${pdcDyn} kPa`,
      tempText: `${pdcTemp} °C`,
      runoutText: `${pdcRunout} km`,
      regimeHtml,
    };
  }
  return {
    speedText: '0 m/s',
    dynText: '0.0 kPa',
    tempText: 'Ambient',
    runoutText: '0.0 km',
    regimeHtml: 'Regime: <strong>Buoyant Plume</strong> — Convective air entrainment sustains upward thermal ascent; column remains gravitationally stable.',
  };
}

/**
 * Pure mirror of VolcanoConduitEngine.recalculateDiagnostics so HUD & Plumbing
 * readouts stay accurate before the 3D cutaway engine is lazily loaded.
 */
export function computeConduitDiagnostics({
  profile,
  eruptionId = 'vesuvius79',
  timeline = 0,
  intensity = 0,
  mode = 'historical',
  customChambers = null,
  customConduits = null,
  customAquifers = null,
}) {
  if (!profile) return null;
  const rows = profile.stages || [];
  let stage = { at: 0, key: 'Baseline', label: 'Baseline', activity: 0, withdrawal: 0, collapse: 0 };
  if (rows.length) {
    const idx = Math.max(0, rows.findLastIndex((s) => timeline >= s.at));
    const a = rows[idx];
    const b = rows[Math.min(idx + 1, rows.length - 1)];
    const t = a === b ? 0 : (timeline - a.at) / (b.at - a.at);
    stage = {
      ...a,
      collapse: a.collapse + (b.collapse - a.collapse) * t,
      withdrawal: a.withdrawal + (b.withdrawal - a.withdrawal) * t,
    };
  }

  const chambers = mode === 'exploration' && customChambers ? customChambers : (profile.reservoirs || []);
  const conduits = mode === 'exploration' && customConduits ? customConduits : (profile.dikes || []);
  const aquifers = mode === 'exploration' && customAquifers ? customAquifers : (profile.aquifers || []);

  let totalVolumeKm3 = 0;
  let meltVolumeKm3 = 0;
  const erupted = profile.eruptedDRE?.value;
  const withdrawn = erupted ? ((erupted[0] + erupted[1]) / 2) * stage.withdrawal : 0;
  let primaryDepthKm = 7.0;
  let maxRadiusKm = 0;

  for (const ch of chambers) {
    if (!ch) continue;
    const vol = ch.reservoirVolumeKm3 || ((4 / 3) * Math.PI * ch.rxKm * ch.rxKm * ch.ryKm);
    meltVolumeKm3 += Math.max(0, vol * (ch.meltFraction ?? 0.35) - (ch === chambers[0] ? withdrawn : 0));
    totalVolumeKm3 += vol;
    if (ch.rxKm > maxRadiusKm) {
      maxRadiusKm = ch.rxKm;
      primaryDepthKm = ch.depthKm;
    }
  }

  const rhoMagma = MAGMA_DENSITIES[eruptionId] || MAGMA_DENSITIES.default;
  const deltaRho = RHO_CRUST - rhoMagma;
  const depthMeters = primaryDepthKm * 1000;
  const buoyancyMPa = (deltaRho * CONDUIT_GRAVITY * depthMeters) / 1e6;
  const rockPressureMPa = (RHO_CRUST * CONDUIT_GRAVITY * depthMeters) / 1e6;

  const surfaceVents = [];
  for (const c of conduits) {
    if (c.y2 <= 0.25 || c.y1 <= 0.25) {
      const ventX = c.y2 <= 0.25 ? c.x2 : c.x1;
      const normalizedX = ventX / ((profile.widthKm || 16) / 2);
      surfaceVents.push({ xKm: ventX, normalizedX: Math.max(-1, Math.min(1, normalizedX)) });
    }
  }

  let hasSteamInteraction = false;
  for (const aq of aquifers) {
    for (const c of conduits) {
      const midX = (c.x1 + c.x2) / 2;
      const midY = (c.y1 + c.y2) / 2;
      if (Math.hypot(midX - aq.x, midY - aq.depthKm) < aq.rxKm + 0.5) {
        hasSteamInteraction = true;
        break;
      }
    }
  }

  const hasPath = conduits.some((c) => !c.sill && Math.min(c.y1, c.y2) <= 0.3);
  const active = intensity > 0 && timeline > 0 && timeline < 1 && (mode === 'exploration' || stage.activity > 0) && hasPath;

  const conduitRadiusM = 15;
  const conduitArea = Math.PI * conduitRadiusM * conduitRadiusM;
  const ascentSpeed = active ? (1.5 + (intensity / 100) * 8.5) : 0;
  const massFluxTps = active ? Math.round((rhoMagma * conduitArea * ascentSpeed) / 1000) : 0;
  const exitVel = active ? Math.round(ascentSpeed * (12 + (intensity / 100) * 32)) : 0;
  const vesicularity = active ? Math.min(78, Math.round(38 + (intensity / 100) * 40)) : 0;

  return {
    primaryDepthKm: Number(primaryDepthKm.toFixed(1)),
    totalVolumeKm3: Number(totalVolumeKm3.toFixed(1)),
    rockPressureMPa: Number(rockPressureMPa.toFixed(1)),
    buoyancyMPa: Number(buoyancyMPa.toFixed(1)),
    meltVolumeKm3: Number(meltVolumeKm3.toFixed(1)),
    eruptedDRE: profile.eruptedDRE?.value,
    mode,
    ventCount: surfaceVents.length,
    surfaceVents,
    hasSteamInteraction,
    massFluxTps,
    exitVel,
    vesicularity,
    stageLabel: stage.label,
  };
}

/**
 * Pure vegetation & settlement placement matching the original 8,000-sample loop.
 * Returns packed Float32Arrays (5 floats per instance: x, y, z, scale, rot).
 */
export function computeEnvironmentPlacements({
  size,
  vtype,
  eruption,
  maxH,
  craterX,
  craterZ,
  heightAt,
  slopeAt,
  random,
}) {
  const MAX_TREES = 3000;
  const MAX_HOUSES = 300;
  const trees = new Float32Array(MAX_TREES * 5);
  const houses = new Float32Array(MAX_HOUSES * 5);
  let treeCount = 0;
  let houseCount = 0;

  for (let i = 0; i < 8000; i++) {
    const x = (random() - 0.5) * size;
    const z = (random() - 0.5) * size;
    const r = Math.hypot(x, z);
    const h = heightAt(x, z);

    if (h < 0.2) continue;
    const slopeGrade = slopeAt(x, z);
    if (slopeGrade > 0.65) continue;
    if (Math.hypot(x - craterX, z - craterZ) < 3.2) continue;

    let allowTree = true;
    if (eruption === 'eyja2010') {
      if (h > maxH * 0.22 || random() > 0.25) allowTree = false;
    } else if (eruption === 'maunaloa2022' || vtype === 'shield') {
      if (h > maxH * 0.28 || r < size * 0.22) allowTree = false;
    } else if (vtype === 'caldera' && h < 2.5) {
      allowTree = false;
    }

    if (allowTree && h < maxH * 0.62 && r > size * 0.08) {
      if (treeCount < MAX_TREES && random() > 0.42) {
        const scale = 0.5 + random() * 0.6;
        const rot = random() * Math.PI;
        const off = treeCount * 5;
        trees[off] = x;
        trees[off + 1] = h;
        trees[off + 2] = z;
        trees[off + 3] = scale;
        trees[off + 4] = rot;
        treeCount++;
      }
    }

    const allowHouse = (eruption === 'vesuvius79')
      ? (r > size * 0.24 && h < maxH * 0.26 && slopeGrade < 0.22 && random() > 0.82)
      : (eruption !== 'maunaloa2022' && eruption !== 'eyja2010' && r > size * 0.26 && h < maxH * 0.24 && slopeGrade < 0.20 && random() > 0.94);

    if (allowHouse && houseCount < MAX_HOUSES) {
      const scale = 0.7 + random() * 0.4;
      const rot = random() * Math.PI;
      const off = houseCount * 5;
      houses[off] = x;
      houses[off + 1] = h;
      houses[off + 2] = z;
      houses[off + 3] = scale;
      houses[off + 4] = rot;
      houseCount++;
    }
  }

  return {
    trees: trees.slice(0, treeCount * 5),
    treeCount,
    houses: houses.slice(0, houseCount * 5),
    houseCount,
  };
}
