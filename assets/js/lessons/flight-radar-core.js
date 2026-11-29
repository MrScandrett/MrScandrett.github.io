/* Flight radar: pure, DOM-free model for lessons/engineering/mechanical-and-civil-design/air-traffic-control.html
 *
 *   normalize(raw)          one aircraft list from any feed we read: adsb.lol / adsb.fi ({ ac | aircraft: [...] },
 *                           feet + knots) or OpenSky ({ states: [[...]] }, metres + m/s). Private planes broadcast
 *                           their tail number as a callsign, so anything that isn't an airline-style callsign is blanked.
 *   toLocal / fromLocal     lat/lon <-> nautical miles east/north of a centre (flat-earth, fine inside ~100 nm)
 *   advance(ac, s)          dead reckoning: where the plane will be after s seconds on its current track, speed, climb
 *   rangeBearing(a, b)      great-circle distance (nm) and true bearing (deg) from a to b
 *   conflicts(list)         pairs closer than the radar minimum, 3 nm sideways AND 1,000 ft up/down (above 4,000 ft)
 *   dataBlock(ac)           the controller's label: callsign / altitude in hundreds of feet + climb arrow + speed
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
    GTI: 'Atlas Air', IBE: 'Iberia', ICE: 'Icelandair', JAL: 'Japan Airlines', JBU: 'JetBlue', JIA: 'PSA (American Eagle)',
    JZA: 'Jazz (Air Canada Express)', KAL: 'Korean Air', KLM: 'KLM', LOT: 'LOT Polish', MXY: 'Breeze', NKS: 'Spirit',
    AAY: 'Allegiant', QTR: 'Qatar', QXE: 'Horizon', RPA: 'Republic', SCX: 'Sun Country', SKW: 'SkyWest', SWA: 'Southwest',
    SWR: 'Swiss', TAP: 'TAP Portugal', THY: 'Turkish', UAE: 'Emirates', UAL: 'United', UPS: 'UPS', VIV: 'Viva Aerobus',
    VOI: 'Volaris', WUP: 'Wheels Up', WJA: 'WestJet', ABX: 'ABX Air', EJA: 'NetJets', LXJ: 'Flexjet', CFS: 'Empire', CPZ: 'Compass',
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

  // Dead reckoning: distance = speed × time along the track, climb = rate × time.
  // Climbs and descents stop at the ground and at a 41,000 ft ceiling instead of running away.
  function advance(ac, seconds) {
    if (!ac.alt) return { ...ac };
    const d = ac.gs * seconds / 3600;
    const lat = ac.lat + d * Math.cos(rad(ac.trk)) / NM_PER_DEG_LAT;
    const lon = ac.lon + d * Math.sin(rad(ac.trk)) / (NM_PER_DEG_LAT * Math.cos(rad(ac.lat)));
    let alt = ac.alt + ac.vs * seconds / 60, vs = ac.vs;
    if (alt <= 0) { alt = 0; vs = 0; }
    if (alt >= 41000) { alt = 41000; vs = 0; }
    return { ...ac, lat, lon, alt: Math.round(alt), vs };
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

  return {
    SEPARATION, AIRLINES, SQUAWKS, normalize, toLocal, fromLocal, advance, rangeBearing, conflicts,
    phase, dataBlock, airline, squawkMeaning, flightLevel, cleanCallsign,
  };
});
