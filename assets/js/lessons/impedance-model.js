/* ImpedanceModel: the electrical maths behind the Impedance lesson (no DOM).
 *
 * Impedance Z is a complex number of ohms: the real part is resistance (energy turned to
 * heat or sound), the imaginary part is reactance (energy stored and handed back each
 * cycle by a coil's magnetic field or a capacitor's electric field). Everything here is
 * built from three parts and two rules:
 *   resistor Z = R,  inductor Z = jωL,  capacitor Z = 1 / (jωC),  ω = 2πf
 *   series: add impedances;  parallel: add admittances (1/Z).
 * That is enough for a real loudspeaker's impedance curve (voice-coil resistance and
 * inductance plus the cone's mechanical resonance seen as a parallel RLC), a rack of
 * cabinets on one amplifier, and a pickup or microphone driving a cable into an input.
 *
 * Tested in tests/impedance-model.test.mjs. Used by assets/js/lessons/impedance-lab.js.
 */
var ImpedanceModel = (function () {
  var TAU = 2 * Math.PI;

  /* ── Complex numbers as { re, im } ─────────────────────────────────────── */
  function cx(re, im) { return { re: re, im: im || 0 }; }
  function add(a, b) { return cx(a.re + b.re, a.im + b.im); }
  function mul(a, b) { return cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
  function div(a, b) {
    var d = b.re * b.re + b.im * b.im;
    return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  }
  function inv(a) { return div(cx(1, 0), a); }
  function abs(a) { return Math.hypot(a.re, a.im); }
  function phaseDeg(a) { return Math.atan2(a.im, a.re) * 180 / Math.PI; }
  function series() {
    var z = cx(0, 0);
    for (var i = 0; i < arguments.length; i++) z = add(z, arguments[i]);
    return z;
  }
  function parallel() {
    var y = cx(0, 0);
    for (var i = 0; i < arguments.length; i++) {
      var z = arguments[i];
      if (z === Infinity || z == null) continue; // an open circuit adds nothing
      y = add(y, inv(z));
    }
    return inv(y);
  }

  /* ── The three parts ───────────────────────────────────────────────────── */
  function zR(R) { return cx(R, 0); }
  function zL(L, f) { return cx(0, TAU * f * L); }
  function zC(C, f) { return cx(0, -1 / (TAU * f * C)); }
  function xL(L, f) { return TAU * f * L; }
  function xC(C, f) { return 1 / (TAU * f * C); }
  function resonance(L, C) { return 1 / (TAU * Math.sqrt(L * C)); }

  /* ── A moving-coil loudspeaker ─────────────────────────────────────────────
   * Re, Le: the voice coil's DC resistance and inductance (in series).
   * The cone, its suspension and the air it moves show up at the terminals as a
   * parallel R‖L‖C that resonates at fs (Thiele–Small "motional impedance"):
   *   Res = Re·Qms/Qes,  Lces = Res / (2π·fs·Qms),  Ces = Qms / (2π·fs·Res).
   * Ported (bass-reflex) boxes add a series R-L-C branch in parallel with the
   * motional circuit tuned to fb, creating the characteristic double-hump curve. */
  var SPEAKERS = {
    woofer8: { label: '12″ woofer, 8 Ω', nominal: 8, Re: 6.4, Le: 0.00055, fs: 48, Qms: 4.5, Qes: 0.42 },
    ported8: { label: '12″ ported PA box, 8 Ω', nominal: 8, Re: 6.4, Le: 0.00055, fs: 48, Qms: 4.5, Qes: 0.42, fb: 45, alpha: 1.0, Qp: 7 },
    woofer4: { label: '15″ woofer, 4 Ω', nominal: 4, Re: 3.2, Le: 0.0009, fs: 38, Qms: 5.5, Qes: 0.35 },
    mid16: { label: '6″ mid, 16 Ω', nominal: 16, Re: 12.8, Le: 0.0007, fs: 85, Qms: 3, Qes: 0.6 }
  };
  function speakerParts(sp) {
    var Res = sp.Re * sp.Qms / sp.Qes;
    var Lces = Res / (TAU * sp.fs * sp.Qms);
    var Ces = sp.Qms / (TAU * sp.fs * Res);
    var out = { Res: Res, Lces: Lces, Ces: Ces };
    if (sp.fb) {
      var Lbox = Lces / (sp.alpha || 1);
      var Cport = 1 / (Math.pow(TAU * sp.fb, 2) * Lbox);
      var Rport = (TAU * sp.fb * Lbox) / (sp.Qp || 7);
      out.Lbox = Lbox;
      out.Cport = Cport;
      out.Rport = Rport;
    }
    return out;
  }
  function speakerZ(sp, f) {
    var p = speakerParts(sp);
    var motional = sp.fb
      ? parallel(zR(p.Res), zL(p.Lces, f), zC(p.Ces, f), series(zR(p.Rport), zL(p.Lbox, f), zC(p.Cport, f)))
      : parallel(zR(p.Res), zL(p.Lces, f), zC(p.Ces, f));
    return series(zR(sp.Re), zL(sp.Le, f), motional);
  }
  function speakerMotion(sp, f) {
    var p = speakerParts(sp);
    var zCoil = series(zR(sp.Re), zL(sp.Le, f));
    var zTotal = speakerZ(sp, f);
    var zMot = cx(zTotal.re - zCoil.re, zTotal.im - zCoil.im);
    var vMot = div(zMot, zTotal);
    var coneVel = abs(vMot);
    var cone = Math.min(1, coneVel / Math.max(0.35, Math.pow(f / sp.fs, 0.55)));
    var port = 0, portPhase = 0;
    if (sp.fb) {
      var zPort = series(zR(p.Rport), zL(p.Lbox, f), zC(p.Cport, f));
      var iPort = div(vMot, zPort);
      var zCoilFb = series(zR(sp.Re), zL(sp.Le, sp.fb));
      var zTotFb = speakerZ(sp, sp.fb);
      var vMotFb = div(cx(zTotFb.re - zCoilFb.re, zTotFb.im - zCoilFb.im), zTotFb);
      var zPortFb = series(zR(p.Rport), zL(p.Lbox, sp.fb), zC(p.Cport, sp.fb));
      var iPortFb = abs(div(vMotFb, zPortFb));
      port = iPortFb > 0 ? Math.min(1, abs(iPort) / iPortFb) : 0;
      portPhase = phaseDeg(iPort);
    }
    return { cone: cone, port: port, backEmf: coneVel, conePhase: phaseDeg(vMot), portPhase: portPhase };
  }

  /* ── The impedance explorer: which part is on the bench ─────────────────── */
  var DEVICES = {
    resistor: { label: 'Resistor', params: ['R'] },
    inductor: { label: 'Coil (inductor)', params: ['R', 'L'] },
    capacitor: { label: 'Capacitor', params: ['C'] },
    rlc: { label: 'Series R-L-C', params: ['R', 'L', 'C'] },
    crossover: { label: '2-way crossover', params: ['R', 'L', 'C'] },
    speaker: { label: 'Loudspeaker', params: ['speaker'] }
  };
  function crossoverBranches(p, f) {
    var woofer = series(zR(p.R), zL(p.L, f));
    var tweeter = series(zR(p.R), zC(p.C, f));
    return { woofer: woofer, tweeter: tweeter, total: parallel(woofer, tweeter) };
  }
  function crossoverPreset(R, fc) {
    return { R: R, L: R / (TAU * fc), C: 1 / (TAU * fc * R) };
  }
  function crossoverSplit(p, f) {
    var b = crossoverBranches(p, f);
    var iw = inv(b.woofer), it = inv(b.tweeter);
    var pw = abs(iw) * abs(iw) * p.R;
    var pt = abs(it) * abs(it) * p.R;
    var ptot = pw + pt || 1;
    var wGain = p.R / abs(b.woofer);
    var tGain = p.R / abs(b.tweeter);
    return {
      wooferFrac: pw / ptot,
      tweeterFrac: pt / ptot,
      wooferGain: wGain,
      tweeterGain: tGain,
      wooferDb: 20 * Math.log10(wGain),
      tweeterDb: 20 * Math.log10(tGain)
    };
  }
  /* p: { R (Ω), L (H), C (F), speaker (key) }. A coil always has some wire resistance. */
  function deviceZ(kind, p, f) {
    switch (kind) {
      case 'resistor': return zR(p.R);
      case 'inductor': return series(zR(p.R), zL(p.L, f));
      case 'capacitor': return zC(p.C, f);
      case 'rlc': return series(zR(p.R), zL(p.L, f), zC(p.C, f));
      case 'crossover': return crossoverBranches(p, f).total;
      case 'speaker': return speakerZ(SPEAKERS[p.speaker] || SPEAKERS.woofer8, f);
      default: throw new Error('unknown device ' + kind);
    }
  }

  /* n log-spaced frequencies from f0 to f1 (inclusive). */
  function logFreqs(f0, f1, n) {
    var out = [], a = Math.log(f0), b = Math.log(f1);
    for (var i = 0; i < n; i++) out.push(Math.exp(a + (b - a) * i / (n - 1)));
    return out;
  }
  function sweep(fn, f0, f1, n) {
    return logFreqs(f0, f1, n || 200).map(function (f) {
      var z = fn(f);
      return { f: f, z: z, mag: abs(z), phase: phaseDeg(z) };
    });
  }

  /* ── Speaker loads on one amplifier channel ─────────────────────────────────
   * wiring: 'parallel' (daisy-chained, the usual way), 'series', or 'sp'
   * (series-parallel: pairs in series, the pairs in parallel; needs an even count). */
  function loadZ(n, z, wiring) {
    if (wiring === 'series') return n * z;
    if (wiring === 'sp') return n % 2 ? NaN : (2 * z) / (n / 2);
    return z / n;
  }
  /* The same wiring applied to a complex impedance (for whole curves). */
  function loadZc(n, z, wiring) {
    if (wiring === 'series') return mul(cx(n, 0), z);
    if (wiring === 'sp') return n % 2 ? cx(NaN, NaN) : div(mul(cx(2, 0), z), cx(n / 2, 0));
    return div(z, cx(n, 0));
  }

  /* An amplifier is (close to) a voltage source: at full output it holds the same
   * voltage whatever the load, so a lower impedance draws more current and power,
   * P = V²/Z. ratedW8 = its rated power into 8 Ω. Below ampMin it overheats or shuts
   * down; it is only rated down to its minimum load.                                 */
  var SPEAKER_CABLES = {
    awg12: { label: '12 AWG', sub: '5 m · 0.05 Ω', rCable: 0.052, desc: 'Thick 12 AWG speaker cable (5 m)' },
    awg16: { label: '16 AWG', sub: '15 m · 0.39 Ω', rCable: 0.39, desc: 'Medium 16 AWG speaker cable (15 m)' },
    awg22: { label: '22 AWG inst.', sub: '15 m · 1.6 Ω', rCable: 1.58, desc: 'Thin 22 AWG instrument cable (15 m)' }
  };
  function ampLoad(o) {
    var Z = loadZ(o.n, o.z, o.wiring);
    var V = Math.sqrt(o.ratedW8 * 8);
    var P = V * V / Z;
    var I = V / Z;
    var status = !isFinite(Z) ? 'invalid' : Z < o.ampMin - 1e-9 ? 'danger' : Z > 8.01 ? 'quiet' : 'ok';
    return { Z: Z, V: V, P: P, I: I, perBox: P / o.n, status: status };
  }
  function ampLoadCable(o) {
    var Z = loadZ(o.n, o.z, o.wiring);
    var rCable = o.rCable || 0;
    var zAmp = o.zAmp != null ? o.zAmp : 0.04;
    var V = Math.sqrt(o.ratedW8 * 8);
    var Ztotal = Z + rCable;
    var I = V / Ztotal;
    var Ptotal = V * I;
    var Pspeakers = I * I * Z;
    var Pcable = I * I * rCable;
    var perBox = Pspeakers / o.n;
    var cableLossPct = isFinite(Z) ? (100 * rCable / Ztotal) : NaN;
    var damping = isFinite(Z) ? dampingFactor(Z, zAmp, rCable) : NaN;
    var status = !isFinite(Z) ? 'invalid' : Z < o.ampMin - 1e-9 ? 'danger' : Z > 8.01 ? 'quiet' : 'ok';
    var cableWarn = rCable >= 0.5;
    return {
      Z: Z, Ztotal: Ztotal, V: V, I: I, P: Pspeakers, Ptotal: Ptotal,
      Pspeakers: Pspeakers, Pcable: Pcable, cableLossPct: cableLossPct,
      damping: damping, perBox: perBox, status: status, cableWarn: cableWarn
    };
  }
  function branchCurrents(n, totalI, wiring) {
    if (wiring === 'series') return { trunkI: totalI, boxI: totalI };
    if (wiring === 'sp') return { trunkI: totalI, boxI: n % 2 ? NaN : totalI / (n / 2) };
    return { trunkI: totalI, boxI: totalI / n };
  }

  /* ── Sources, cables and inputs ─────────────────────────────────────────────
   * A source is an open-circuit voltage behind its own impedance Zs. Its signal
   * splits between Zs and whatever it is plugged into (Zin in parallel with the
   * cable's capacitance), so the input only sees  Vin/Vs = Zload / (Zs + Zload).
   * Bridging: Zin ≥ 10 × Zs loses under 1 dB. A guitar pickup's Zs is a coil
   * (kΩ and henries), so the cable's capacitance makes a resonant low-pass.
   * Cp is the pickup's own winding capacitance; shunt is the guitar's volume and tone
   * pots (two 500 kΩ to ground), which sit across the output whatever it plugs into. */
  var SOURCES = {
    dynamic: { label: 'Dynamic mic', R: 150, L: 0 },
    pickup: { label: 'Single-coil pickup', R: 6500, L: 2.6, Cp: 120e-12, shunt: 250000 },
    humbucker: { label: 'Humbucker pickup', R: 8500, L: 5.2, Cp: 140e-12, shunt: 250000 },
    keys: { label: 'Keyboard line out', R: 200, L: 0 },
    phone: { label: 'Phone headphone out', R: 2, L: 0 }
  };
  var INPUTS = {
    mic: { label: 'Mic preamp', Z: 2000 },
    line: { label: 'Line input', Z: 10000 },
    hiz: { label: 'Hi-Z instrument input', Z: 1e6 },
    di: { label: 'DI box → mic preamp', Z: 1e6, out: 150, then: 2000 }
  };
  var CABLE_PF_PER_M = 100; // typical instrument / mic cable, 80–150 pF per metre
  var CABLE_TYPES = {
    low: { label: 'Low-cap', pfPerM: 60 },
    std: { label: 'Standard', pfPerM: 100 },
    coiled: { label: 'Coiled', pfPerM: 180 }
  };

  function sourceZ(src, f) {
    var z = series(zR(src.R), zL(src.L || 0, f));
    if (src.Cp) z = parallel(z, zC(src.Cp, f)); // the pickup coil's own winding capacitance
    return z;
  }
  /* Ratio Vin/Vs (complex) for one stage: source Zs → cable C → input Zin. */
  function stage(Zs, Zin, Ccable, f, shunt) {
    var load = Ccable > 0 ? parallel(zR(Zin), zC(Ccable, f)) : zR(Zin);
    if (shunt) load = parallel(load, zR(shunt));
    return div(load, add(Zs, load));
  }
  /* Whole chain: o = { source, input, cableM, cablePfPerM? }. With a DI the long cable
   * runs from the DI's low-impedance output to the desk, and a short 3 m lead goes in.
   * Returns the complex ratio of the voltage at the desk to the source's own voltage (the
   * DI's transformer step-down, about −20 dB, is left out: the mic preamp's gain makes it up). */
  function chain(o, f) {
    var src = SOURCES[o.source], inp = INPUTS[o.input];
    var pfPerM = o.cablePfPerM || CABLE_PF_PER_M;
    var Cpar = src.Cp || 0;
    var zs = series(zR(src.R), zL(src.L || 0, f));
    var v = cx(1, 0);
    var leadC = inp.out ? 3 * pfPerM * 1e-12 : o.cableM * pfPerM * 1e-12;
    // The pickup's winding capacitance sits right across the cable's, so lump them.
    v = mul(v, stage(zs, inp.Z, leadC + Cpar, f, src.shunt));
    if (inp.out) v = mul(v, stage(zR(inp.out), inp.then, o.cableM * CABLE_PF_PER_M * 1e-12, f));
    return v;
  }
  function chainDb(o, f) { return 20 * Math.log10(abs(chain(o, f))); }
  function chainSweep(o, f0, f1, n) {
    return logFreqs(f0 || 20, f1 || 20000, n || 160).map(function (f) { return { f: f, db: chainDb(o, f) }; });
  }
  /* Summary numbers a technician reads off the curve. */
  function chainStats(o) {
    var pts = chainSweep(o, 20, 20000, 240);
    var ref = chainDb(o, 1000);
    // A resonant bump: the highest point above 500 Hz, if it stands over the 1 kHz level.
    // (Only a true local maximum counts, not the edge of a slope falling from the bass.)
    var hi = pts.filter(function (p) { return p.f >= 500; });
    var peak = hi.reduce(function (m, p) { return p.db > m.db ? p : m; }, hi[0]);
    if (peak === hi[0] || peak === hi[hi.length - 1] || peak.db - ref < 1) peak = { f: null, db: ref };
    var corner = null; // first frequency above 1 kHz where the response is 3 dB under 1 kHz
    for (var i = 0; i < pts.length; i++) {
      if (pts[i].f > 1000 && pts[i].db < ref - 3) { corner = pts[i].f; break; }
    }
    var bridgeRatio = INPUTS[o.input].Z / SOURCES[o.source].R;
    var at5k = chainDb(o, 5000);
    var at8k = chainDb(o, 8000);
    return {
      at1k: ref, at5k: at5k, treble5k: at5k - ref, at8k: at8k, treble: at8k - ref,
      peakHz: peak.f, peakDb: peak.db - ref, corner: corner, bridgeRatio: bridgeRatio,
      bridged: bridgeRatio >= 10,
      totalPf: o.cableM * (o.cablePfPerM || CABLE_PF_PER_M)
    };
  }

  /* Plain-RC corner: a resistive source into a cable. */
  function rcCorner(R, C) { return 1 / (TAU * R * C); }
  /* dB lost in a resistive divider. */
  function dividerDb(Zs, Zin) { return 20 * Math.log10(Zin / (Zs + Zin)); }
  /* Amplifier damping factor against speaker and cable resistance. */
  function dampingFactor(zLoad, zAmp, rCable) { return zLoad / (zAmp + (rCable || 0)); }

  return {
    TAU: TAU, cx: cx, add: add, mul: mul, div: div, inv: inv, abs: abs, phaseDeg: phaseDeg,
    series: series, parallel: parallel,
    zR: zR, zL: zL, zC: zC, xL: xL, xC: xC, resonance: resonance,
    SPEAKERS: SPEAKERS, speakerParts: speakerParts, speakerZ: speakerZ, speakerMotion: speakerMotion,
    DEVICES: DEVICES, crossoverBranches: crossoverBranches, crossoverPreset: crossoverPreset, crossoverSplit: crossoverSplit,
    deviceZ: deviceZ, logFreqs: logFreqs, sweep: sweep,
    SPEAKER_CABLES: SPEAKER_CABLES, loadZ: loadZ, loadZc: loadZc, ampLoad: ampLoad, ampLoadCable: ampLoadCable, branchCurrents: branchCurrents,
    SOURCES: SOURCES, INPUTS: INPUTS, CABLE_PF_PER_M: CABLE_PF_PER_M, CABLE_TYPES: CABLE_TYPES,
    sourceZ: sourceZ, stage: stage, chain: chain, chainDb: chainDb,
    chainSweep: chainSweep, chainStats: chainStats, rcCorner: rcCorner, dividerDb: dividerDb,
    dampingFactor: dampingFactor
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ImpedanceModel;
