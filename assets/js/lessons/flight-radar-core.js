/* Flight radar: pure, DOM-free model for lessons/engineering/mechanical-and-civil-design/air-traffic-control.html
 *
 *   normalize(raw)          one aircraft list from any feed we read: adsb.lol / adsb.fi ({ ac | aircraft: [...] },
 *                           feet + knots) or OpenSky ({ states: [[...]] }, metres + m/s). Private planes broadcast
 *                           their tail number as a callsign, so anything that isn't an airline-style callsign is blanked.
 *   toLocal / fromLocal     lat/lon <-> nautical miles east/north of a centre (flat-earth, fine inside ~100 nm)
 *   advance(ac, s, opts)    spherical rhumb-line dead reckoning with optional fieldElev touchdown clamping
 *   rangeBearing(a, b)      great-circle distance (nm) and true bearing (deg) from a to b
 *   conflicts(list)         pairs closer than the radar minimum, 3 nm sideways AND 1,000 ft up/down (above 4,000 ft)
 *   cpa / predictConflicts  closest point of approach & 2-minute predictive conflict alerts
 *   dataBlock(ac)           the controller's label: callsign / altitude in hundreds of feet + climb arrow + speed
 *   KORD_MAP                Chicago O'Hare (KORD) runways, Lake Michigan shoreline, Class B shelves & C90 airports
 *
 * Units are the ones pilots and controllers use: feet, knots (nm per hour), feet per minute, degrees true.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FlightRadar = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NM_PER_DEG_LAT = 60;            // one minute of latitude is one nautical mile: that's how the nm was defined
  const EARTH_R_NM = 3440.065;
  const SEPARATION = { nm: 3, ft: 1000, minAlt: 4000 };
  const FT_PER_M = 3.28084, KT_PER_MS = 1.943844;
  const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;

  // ICAO three-letter airline codes heard around US airports (the first three letters of a callsign).
  const AIRLINES = {
    AAL: 'American', ACA: 'Air Canada', AFR: 'Air France', AIC: 'Air India', AMX: 'Aeroméxico', ANA: 'All Nippon',
    ASA: 'Alaska', ASH: 'Mesa', AWI: 'Air Wisconsin', BAW: 'British Airways', CKS: 'Kalitta Air', CMP: 'Copa',
    CPA: 'Cathay Pacific', DAL: 'Delta', DLH: 'Lufthansa', EDV: 'Endeavor (Delta Connection)', EIN: 'Aer Lingus',
    ENY: 'Envoy (American Eagle)', ETD: 'Etihad', FDX: 'FedEx', FFT: 'Frontier', GJS: 'GoJet (United Express)',
    GTI: 'Atlas Air', IBE: 'Iberia', ICE: 'Icelandair', JAL: 'Japan Airlines', JAS: 'Jet Aviation', JBU: 'JetBlue',
    JIA: 'PSA (American Eagle)', JRE: 'flyExclusive', JZA: 'Jazz (Air Canada Express)', KAL: 'Korean Air',
    KLM: 'KLM', LOT: 'LOT Polish', MXY: 'Breeze', NJM: 'Northern Jet', NKS: 'Spirit', AAY: 'Allegiant',
    PDT: 'Piedmont (American Eagle)', QTR: 'Qatar', QXE: 'Horizon', RPA: 'Republic', SCX: 'Sun Country',
    SKW: 'SkyWest', SWA: 'Southwest', SWR: 'Swiss', TAP: 'TAP Portugal', THY: 'Turkish', TWY: 'Solairus',
    UAE: 'Emirates', UAL: 'United', UCA: 'CommuteAir', UPS: 'UPS', VIV: 'Viva Aerobus', VJA: 'VistaJet',
    VOI: 'Volaris', WUP: 'Wheels Up', GAJ: 'Wheels Up', WJA: 'WestJet', ABX: 'ABX Air', EJA: 'NetJets',
    LXJ: 'Flexjet', CFS: 'Empire', CPZ: 'Compass', KAP: 'Cape Air',
  };

  const WAKE_LABELS = { S: 'Small', L: 'Large', B757: 'B757', H: 'Heavy', J: 'Super' };

  const AIRCRAFT_TYPES = {
    A20N: { name: 'Airbus A320neo', wake: 'L' },
    A21N: { name: 'Airbus A321neo', wake: 'L' },
    A319: { name: 'Airbus A319', wake: 'L' },
    A320: { name: 'Airbus A320', wake: 'L' },
    A321: { name: 'Airbus A321', wake: 'L' },
    A332: { name: 'Airbus A330-200', wake: 'H' },
    A333: { name: 'Airbus A330-300', wake: 'H' },
    A339: { name: 'Airbus A330-900neo', wake: 'H' },
    A359: { name: 'Airbus A350-900', wake: 'H' },
    A35K: { name: 'Airbus A350-1000', wake: 'H' },
    A388: { name: 'Airbus A380-800', wake: 'J' },
    B38M: { name: 'Boeing 737 MAX 8', wake: 'L' },
    B39M: { name: 'Boeing 737 MAX 9', wake: 'L' },
    B712: { name: 'Boeing 717-200', wake: 'L' },
    B737: { name: 'Boeing 737-700', wake: 'L' },
    B738: { name: 'Boeing 737-800', wake: 'L' },
    B739: { name: 'Boeing 737-900', wake: 'L' },
    B744: { name: 'Boeing 747-400', wake: 'H' },
    B748: { name: 'Boeing 747-8', wake: 'H' },
    B752: { name: 'Boeing 757-200', wake: 'B757' },
    B753: { name: 'Boeing 757-300', wake: 'B757' },
    B763: { name: 'Boeing 767-300', wake: 'H' },
    B764: { name: 'Boeing 767-400', wake: 'H' },
    B772: { name: 'Boeing 777-200', wake: 'H' },
    B77W: { name: 'Boeing 777-300ER', wake: 'H' },
    B788: { name: 'Boeing 787-8 Dreamliner', wake: 'H' },
    B789: { name: 'Boeing 787-9 Dreamliner', wake: 'H' },
    B78X: { name: 'Boeing 787-10 Dreamliner', wake: 'H' },
    BCS1: { name: 'Airbus A220-100', wake: 'L' },
    BCS3: { name: 'Airbus A220-300', wake: 'L' },
    BE55: { name: 'Beechcraft Baron 55', wake: 'S' },
    C172: { name: 'Cessna 172 Skyhawk', wake: 'S' },
    C182: { name: 'Cessna 182 Skylane', wake: 'S' },
    C208: { name: 'Cessna 208 Caravan', wake: 'S' },
    C56X: { name: 'Cessna Citation Excel', wake: 'S' },
    C68A: { name: 'Cessna Citation Latitude', wake: 'S' },
    C700: { name: 'Cessna Citation Longitude', wake: 'S' },
    CL35: { name: 'Bombardier Challenger 350', wake: 'S' },
    CL60: { name: 'Bombardier Challenger 600', wake: 'S' },
    CRJ2: { name: 'Bombardier CRJ-200', wake: 'L' },
    CRJ7: { name: 'Bombardier CRJ-700', wake: 'L' },
    CRJ9: { name: 'Bombardier CRJ-900', wake: 'L' },
    DH8D: { name: 'De Havilland Dash 8 Q400', wake: 'L' },
    E145: { name: 'Embraer ERJ-145', wake: 'L' },
    E170: { name: 'Embraer E170', wake: 'L' },
    E190: { name: 'Embraer E190', wake: 'L' },
    E55P: { name: 'Embraer Phenom 300', wake: 'S' },
    E75L: { name: 'Embraer E175 (Long Wing)', wake: 'L' },
    F900: { name: 'Dassault Falcon 900', wake: 'S' },
    FA7X: { name: 'Dassault Falcon 7X', wake: 'S' },
    GA7C: { name: 'Gulfstream G700', wake: 'L' },
    GLEX: { name: 'Bombardier Global Express', wake: 'L' },
    GLF4: { name: 'Gulfstream IV', wake: 'L' },
    GLF5: { name: 'Gulfstream G550', wake: 'L' },
    GLF6: { name: 'Gulfstream G650', wake: 'L' },
    LJ45: { name: 'Learjet 45', wake: 'S' },
    MD11: { name: 'McDonnell Douglas MD-11', wake: 'H' },
    PA28: { name: 'Piper PA-28 Cherokee', wake: 'S' },
    PC12: { name: 'Pilatus PC-12', wake: 'S' },
    PC24: { name: 'Pilatus PC-24', wake: 'S' },
    SR22: { name: 'Cirrus SR22', wake: 'S' },
  };

  // Chicago O'Hare (KORD) / C90 TRACON video map data (AirNav runway thresholds & Lake Michigan shoreline).
  const KORD_MAP = {
    center: [41.9786, -87.9048],
    elevationFt: 680,
    magVar: -4,
    facility: 'C90 TRACON · KORD',
    runways: [
      { id: '9L/27R', ends: [[42.002825, -87.926676], [42.002808, -87.899139]], approachWest: true },
      { id: '9C/27C', ends: [[41.988303, -87.931572], [41.988381, -87.890211]], approachWest: false },
      { id: '9R/27L', ends: [[41.983894, -87.931525], [41.983900, -87.890156]], approachWest: false },
      { id: '10L/28R', ends: [[41.968994, -87.931531], [41.969069, -87.883728]], approachWest: false },
      { id: '10C/28C', ends: [[41.965703, -87.931522], [41.965767, -87.891811]], approachWest: true },
      { id: '10R/28L', ends: [[41.957200, -87.927861], [41.957247, -87.900289]], approachWest: true },
      { id: '4L/22R', ends: [[41.981639, -87.913889], [41.997528, -87.896111]], approachWest: false },
      { id: '4R/22L', ends: [[41.953331, -87.899419], [41.968619, -87.874514]], approachWest: false },
    ],
    airports: [
      { id: 'MDW', name: 'Chicago Midway', lat: 41.7860, lon: -87.7524 },
      { id: 'PWK', name: 'Chicago Executive', lat: 42.1142, lon: -87.9015 },
      { id: 'DPA', name: 'DuPage', lat: 41.9078, lon: -88.2486 },
      { id: 'ARR', name: 'Aurora Municipal', lat: 41.7719, lon: -88.4757 },
      { id: 'UGN', name: 'Waukegan National', lat: 42.4222, lon: -87.8679 },
      { id: 'GYY', name: 'Gary / Chicago', lat: 41.6163, lon: -87.4128 },
      { id: 'LOT', name: 'Lewis University', lat: 41.6072, lon: -88.0962 },
      { id: 'ENW', name: 'Kenosha Regional', lat: 42.5957, lon: -87.9278 },
      { id: 'MKE', name: 'Milwaukee Mitchell', lat: 42.9472, lon: -87.8966 },
      { id: 'RFD', name: 'Chicago Rockford', lat: 42.1954, lon: -89.0972 },
    ],
    shoreline: [
      [43.030, -87.895], [42.940, -87.848], [42.845, -87.820], [42.732, -87.780],
      [42.590, -87.818], [42.482, -87.806], [42.365, -87.820], [42.260, -87.824],
      [42.160, -87.768], [42.052, -87.672], [41.976, -87.648], [41.905, -87.624],
      [41.883, -87.614], [41.855, -87.608], [41.795, -87.580], [41.725, -87.530],
      [41.675, -87.488], [41.628, -87.420], [41.618, -87.320], [41.622, -87.190],
      [41.662, -87.055], [41.725, -86.905], [41.798, -86.748], [41.895, -86.608],
      [42.008, -86.520], [42.115, -86.486], [42.255, -86.360], [42.404, -86.283],
    ],
    classBShelves: [
      { r: 5, label: 'SFC–100' },
      { r: 10, label: '19–100' },
      { r: 15, label: '30–100' },
      { r: 25, label: '36–100' },
      { r: 30, label: '40–100 · VEIL' },
    ],
  };

  const SQUAWKS = { '7500': 'Hijack', '7600': 'Radio failure', '7700': 'Emergency', '1200': 'VFR (not talking to ATC)' };

  const AIRLINE_CALLSIGN = /^[A-Z]{3}\d[0-9A-Z]{0,3}$/;
  const cleanCallsign = (s) => {
    const cs = String(s || '').trim().toUpperCase();
    return AIRLINE_CALLSIGN.test(cs) ? cs : '';
  };
  const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);

  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return [];
    const out = [];
    if (Array.isArray(raw.states)) {          // OpenSky: positional arrays, SI units
      for (const s of raw.states) {
        if (!Array.isArray(s) || typeof s[5] !== 'number' || typeof s[6] !== 'number') continue;
        const ground = s[8] === true;
        out.push({
          cs: cleanCallsign(s[1]), type: '', lat: s[6], lon: s[5],
          alt: ground ? 0 : Math.round(num(s[7]) * FT_PER_M),
          gs: Math.round(num(s[9]) * KT_PER_MS), trk: Math.round(num(s[10])),
          vs: ground ? 0 : Math.round(num(s[11]) * FT_PER_M * 60), sq: String(s[14] || ''),
        });
      }
      return out;
    }
    const list = Array.isArray(raw.aircraft) ? raw.aircraft : Array.isArray(raw.ac) ? raw.ac : [];
    for (const a of list) {
      if (!a || typeof a.lat !== 'number' || typeof a.lon !== 'number') continue;
      const ground = a.alt_baro === 'ground' || a.alt === 0;
      out.push({
        cs: cleanCallsign(a.flight != null ? a.flight : a.cs), type: String(a.t || a.type || '').slice(0, 4),
        lat: a.lat, lon: a.lon,
        alt: ground ? 0 : Math.round(num(a.alt_baro, num(a.alt))),
        gs: Math.round(num(a.gs)), trk: Math.round(num(a.track, num(a.trk))),
        vs: ground ? 0 : Math.round(num(a.baro_rate, num(a.vs))), sq: String(a.squawk || a.sq || ''),
      });
    }
    return out;
  }

  function toLocal(lat, lon, center) {
    return { x: (lon - center[1]) * NM_PER_DEG_LAT * Math.cos(rad(center[0])), y: (lat - center[0]) * NM_PER_DEG_LAT };
  }
  function fromLocal(x, y, center) {
    return { lat: center[0] + y / NM_PER_DEG_LAT, lon: center[1] + x / (NM_PER_DEG_LAT * Math.cos(rad(center[0]))) };
  }

  function rhumbMove(latDeg, lonDeg, trkDeg, distNm) {
    const phi1 = rad(latDeg), lam1 = rad(lonDeg), brg = rad(trkDeg);
    const delta = distNm / EARTH_R_NM;
    const dPhi = delta * Math.cos(brg);
    let phi2 = phi1 + dPhi;
    const maxPhi = rad(89.9);
    if (phi2 > maxPhi) phi2 = maxPhi;
    if (phi2 < -maxPhi) phi2 = -maxPhi;
    const dPsi = Math.log(Math.tan(Math.PI / 4 + phi2 / 2) / Math.tan(Math.PI / 4 + phi1 / 2));
    const q = Math.abs(dPsi) > 1e-12 ? (phi2 - phi1) / dPsi : Math.cos(phi1);
    const lam2 = lam1 + (delta * Math.sin(brg)) / (Math.abs(q) > 1e-12 ? q : 1e-12);
    const lonOut = ((deg(lam2) + 540) % 360) - 180;
    return { lat: deg(phi2), lon: lonOut };
  }

  // Spherical rhumb-line dead reckoning with optional field-elevation touchdown clamping.
  // Climbs and descents stop at the airport elevation (or 0 ft) and at a 41,000 ft ceiling.
  function advance(ac, seconds, opts = {}) {
    if (!ac.alt || seconds === 0) return { ...ac };
    const floor = Math.max(0, num(opts.fieldElev, 0));
    const vsPerSec = ac.vs / 60;
    const rawAlt = ac.alt + vsPerSec * seconds;

    if (seconds > 0 && ac.vs < 0 && rawAlt <= floor) {
      const tLand = Math.max(0, (ac.alt - floor) / (-vsPerSec));
      const moveS = Math.min(seconds, tLand);
      const pos = rhumbMove(ac.lat, ac.lon, ac.trk, ac.gs * moveS / 3600);
      return { ...ac, lat: pos.lat, lon: pos.lon, alt: 0, gs: 0, vs: 0, landed: true };
    }

    const pos = rhumbMove(ac.lat, ac.lon, ac.trk, ac.gs * seconds / 3600);
    let alt = rawAlt, vs = ac.vs;
    if (seconds < 0) {
      const minBackAlt = Math.max(floor, 1);
      if (alt < minBackAlt) { alt = minBackAlt; vs = 0; }
      if (alt >= 41000) { alt = 41000; vs = 0; }
      return { ...ac, lat: pos.lat, lon: pos.lon, alt: Math.round(alt), vs };
    }
    if (alt <= 0) { alt = 0; vs = 0; }
    if (alt >= 41000) { alt = 41000; vs = 0; }
    return { ...ac, lat: pos.lat, lon: pos.lon, alt: Math.round(alt), vs };
  }

  function rangeBearing(a, b) {
    const p1 = rad(a.lat), p2 = rad(b.lat), dl = rad(b.lon - a.lon);
    const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    const nm = 2 * EARTH_R_NM * Math.asin(Math.min(1, Math.sqrt(h)));
    const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return { nm, bearing: (deg(Math.atan2(y, x)) + 360) % 360 };
  }

  // Two airborne planes are in conflict only if they are too close BOTH sideways and vertically.
  // Below SEPARATION.minAlt the tower and approach use other rules (visual separation, side-by-side
  // parallel approaches to runways 1+ mile apart), so lining up for O'Hare's parallels is not an alert.
  function conflicts(list, rule = SEPARATION) {
    const out = [], floor = rule.minAlt || 0;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.alt || a.alt < floor) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.alt || b.alt < floor) continue;
        const ft = Math.abs(a.alt - b.alt);
        if (ft >= rule.ft) continue;
        const { nm } = rangeBearing(a, b);
        if (nm < rule.nm) out.push({ a: i, b: j, nm, ft });
      }
    }
    return out;
  }

  function cpa(a, b, maxSeconds = 120, rule = SEPARATION, opts = {}) {
    if (!a.alt || !b.alt || maxSeconds <= 0) {
      return { tCpa: 0, minNm: Infinity, ftAtCpa: Infinity, conflictAt: null, conflictNm: null, conflictFt: null, point: null };
    }
    const mid = [(a.lat + b.lat) / 2, (a.lon + b.lon) / 2];
    const pa = toLocal(a.lat, a.lon, mid), pb = toLocal(b.lat, b.lon, mid);
    const va = { x: (a.gs / 3600) * Math.sin(rad(a.trk)), y: (a.gs / 3600) * Math.cos(rad(a.trk)) };
    const vb = { x: (b.gs / 3600) * Math.sin(rad(b.trk)), y: (b.gs / 3600) * Math.cos(rad(b.trk)) };
    const dx = pb.x - pa.x, dy = pb.y - pa.y;
    const dvx = vb.x - va.x, dvy = vb.y - va.y;
    const A = dvx * dvx + dvy * dvy;
    const B = 2 * (dx * dvx + dy * dvy);
    const C = dx * dx + dy * dy - rule.nm * rule.nm;

    const tCpa = A > 1e-12 ? Math.max(0, Math.min(maxSeconds, -B / (2 * A))) : 0;
    const aCpa = advance(a, tCpa, opts), bCpa = advance(b, tCpa, opts);
    const minNm = rangeBearing(aCpa, bCpa).nm;
    const ftAtCpa = aCpa.alt && bCpa.alt ? Math.abs(aCpa.alt - bCpa.alt) : Infinity;

    let tH0 = 0, tH1 = -1;
    if (A <= 1e-12) {
      if (C < 0) { tH0 = 0; tH1 = maxSeconds; }
    } else {
      const disc = B * B - 4 * A * C;
      if (disc > 0) {
        const s = Math.sqrt(disc);
        tH0 = Math.max(0, (-B - s) / (2 * A));
        tH1 = Math.min(maxSeconds, (-B + s) / (2 * A));
      }
    }

    let conflictAt = null, conflictNm = Infinity, conflictFt = Infinity, point = null;
    if (tH0 <= tH1) {
      const times = [tH0, tH1];
      for (let t = Math.ceil(tH0); t < tH1; t += 2) times.push(t);
      const dvs = (a.vs - b.vs) / 60;
      if (Math.abs(dvs) > 1e-9) {
        const dAlt = a.alt - b.alt;
        for (const target of [0, rule.ft - 1, -(rule.ft - 1)]) {
          const tv = (target - dAlt) / dvs;
          if (tv >= tH0 && tv <= tH1) times.push(tv);
        }
      }
      times.sort((u, v) => u - v);
      const floor = rule.minAlt || 0;
      for (let i = 0; i < times.length; i++) {
        if (i > 0 && Math.abs(times[i] - times[i - 1]) < 1e-4) continue;
        const t = times[i];
        const aa = advance(a, t, opts), bb = advance(b, t, opts);
        if (!aa.alt || aa.alt < floor || !bb.alt || bb.alt < floor) continue;
        const ft = Math.abs(aa.alt - bb.alt);
        if (ft >= rule.ft) continue;
        const nm = rangeBearing(aa, bb).nm;
        if (nm < rule.nm) {
          if (conflictAt === null) {
            conflictAt = t;
            point = { lat: (aa.lat + bb.lat) / 2, lon: (aa.lon + bb.lon) / 2 };
          }
          if (nm < conflictNm) conflictNm = nm;
          if (ft < conflictFt) conflictFt = ft;
        }
      }
    }

    return {
      tCpa,
      minNm,
      ftAtCpa,
      conflictAt,
      conflictNm: conflictAt !== null ? conflictNm : null,
      conflictFt: conflictAt !== null ? conflictFt : null,
      point,
    };
  }

  function predictConflicts(list, horizonSec = 120, rule = SEPARATION, opts = {}) {
    const floor = rule.minAlt || 0;
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.alt) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.alt) continue;
        const nowFt = Math.abs(a.alt - b.alt);
        const nowNm = rangeBearing(a, b).nm;
        if (a.alt >= floor && b.alt >= floor && nowNm < rule.nm && nowFt < rule.ft) continue;
        const maxCloseNm = (a.gs + b.gs) * horizonSec / 3600;
        if (nowNm - maxCloseNm > rule.nm + 0.5) continue;
        const maxCloseFt = (Math.abs(a.vs) + Math.abs(b.vs)) * horizonSec / 60;
        if (nowFt - maxCloseFt > rule.ft + 100) continue;
        const maxAltReach = Math.max(a.alt + Math.max(0, a.vs) * horizonSec / 60, b.alt + Math.max(0, b.vs) * horizonSec / 60);
        if (maxAltReach < floor) continue;
        const res = cpa(a, b, horizonSec, rule, opts);
        if (res.conflictAt !== null && res.conflictAt > 0 && res.conflictAt <= horizonSec) {
          out.push({
            a: i,
            b: j,
            inSeconds: Math.round(res.conflictAt),
            nm: res.conflictNm,
            ft: res.conflictFt,
            point: res.point,
          });
        }
      }
    }
    out.sort((u, v) => u.inSeconds - v.inSeconds);
    return out;
  }

  function nearestTraffic(list, idx) {
    const target = list[idx];
    if (!target || !target.alt) return null;
    let best = null;
    for (let i = 0; i < list.length; i++) {
      if (i === idx) continue;
      const other = list[i];
      if (!other || !other.alt) continue;
      const rb = rangeBearing(target, other);
      if (!best || rb.nm < best.nm) {
        best = { index: i, nm: rb.nm, ft: Math.abs(target.alt - other.alt), bearing: rb.bearing };
      }
    }
    return best;
  }

  function phase(ac) {
    if (!ac.alt) return 'ground';
    if (ac.vs > 300) return 'climbing';
    if (ac.vs < -300) return 'descending';
    return 'level';
  }

  const pad3 = (n) => String(Math.max(0, Math.min(999, Math.round(n)))).padStart(3, '0');
  function dataBlock(ac) {
    const arrow = { climbing: '↑', descending: '↓' }[phase(ac)] || ' ';
    return [ac.cs || 'GA', ac.alt ? pad3(ac.alt / 100) + arrow + ' ' + pad3(ac.gs) : 'GND ' + pad3(ac.gs)];
  }

  const airline = (cs) => AIRLINES[String(cs || '').slice(0, 3)] || '';
  const squawkMeaning = (sq) => SQUAWKS[sq] || '';
  const flightLevel = (alt) => (alt >= 18000 ? 'FL' + pad3(alt / 100) : alt.toLocaleString('en-US') + ' ft');
  const trueToMag = (trueDeg, magVarDeg = -4) => ((Math.round(trueDeg - magVarDeg) % 360) + 360) % 360;
  function aircraftInfo(code) {
    const key = String(code || '').trim().toUpperCase();
    const rec = AIRCRAFT_TYPES[key];
    if (!rec) return null;
    return { code: key, name: rec.name, wake: rec.wake, wakeLabel: WAKE_LABELS[rec.wake] || rec.wake };
  }

  return {
    SEPARATION, AIRLINES, SQUAWKS, WAKE_LABELS, AIRCRAFT_TYPES, KORD_MAP,
    normalize, toLocal, fromLocal, advance, rangeBearing, conflicts, cpa, predictConflicts, nearestTraffic,
    phase, dataBlock, airline, squawkMeaning, flightLevel, cleanCallsign, trueToMag, aircraftInfo,
  };
});
