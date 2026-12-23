/**
 * Pure physics, gain-staging, balanced-line, and pedagogical model for
 * Lesson 1: Live Audio Signal Chain & Gain Staging.
 *
 * Works identically in Node tests (CommonJS) and the browser (window.SignalChainModel).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SignalChainModel = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STAGES = [
    {
      id: 'mic',
      num: '1',
      icon: '🎤',
      name: 'Microphone',
      sub: 'capture',
      domain: 'Acoustic → ~2 mV',
      connector: 'Capsule / XLR Out',
      fact: '<strong>Microphone — acoustic energy becomes voltage:</strong> Air pressure moves a diaphragm to produce a tiny <em>mic-level</em> signal (~−60 to −30 dBu, just millivolts). Dynamic mics generate voltage passively; condenser mics need <strong>+48 V</strong> phantom power for their internal impedance converter.'
    },
    {
      id: 'cable',
      num: '2',
      icon: '🔌',
      name: 'Balanced XLR',
      sub: 'carry',
      domain: 'Pin 2 (+) / Pin 3 (−)',
      connector: '3-pin XLR / Stage Snake',
      fact: '<strong>Balanced XLR &amp; stage snake — reject hum over distance:</strong> Pin 1 shields, Pin 2 carries hot (+), and Pin 3 carries inverted cold (−). Any stage hum picked up along a 30 m snake hits both wires equally and cancels when the preamp subtracts Pin 3 from Pin 2.'
    },
    {
      id: 'preamp',
      num: '3',
      icon: '🎛',
      name: 'Preamp / Gain',
      sub: 'boost',
      domain: 'Mic → +4 dBu (−18 dBFS)',
      connector: 'Headamp + ADC',
      fact: '<strong>Preamp &amp; Pad — set −18 dBFS nominal level:</strong> The headamp lifts millivolts by +10 to +60 dB up to internal line level (+4 dBu ≈ 1.23 V). Target peaks around <strong>−18 dBFS</strong> to leave 18 dB of headroom; engage the <strong>−20 dB Pad</strong> when loud sources overload even at low gain.'
    },
    {
      id: 'eq',
      num: '4',
      icon: '🎚',
      name: 'HPF &amp; EQ',
      sub: 'shape',
      domain: '80 Hz HPF · Tone',
      connector: 'Channel Processing',
      fact: '<strong>High-pass filter &amp; EQ — clear low-end mud first:</strong> Engaging an 80–100 Hz high-pass filter strips footfalls, mic handling thumps, and P-pops before they waste amplifier power or trigger compressor pumping.'
    },
    {
      id: 'fader',
      num: '5',
      icon: '🎚️',
      name: 'Channel Fader',
      sub: 'mix',
      domain: 'Unity = 0 dB',
      connector: 'Mute + Post-Preamp Fader',
      fact: '<strong>Channel fader &amp; Mute — balance in context:</strong> When preamp gain is staged cleanly around −18 dBFS, the fader stays near <strong>unity (0 dB)</strong> where slider resolution is finest. Remember: pulling a fader down reduces volume, <em>not</em> preamp distortion.'
    },
    {
      id: 'master',
      num: '6',
      icon: '🎼',
      name: 'Master Bus',
      sub: 'sum',
      domain: 'Main L/R · +4 dBu',
      connector: 'XLR Main Out',
      fact: '<strong>Master bus — final sum &amp; headroom:</strong> Every unmuted channel adds energy here. Keep the master fader near 0 dB with peaks below −6 dBFS so loud chorus moments never hit 0 dBFS digital clipping.'
    },
    {
      id: 'amp',
      num: '7',
      icon: '⚡',
      name: 'Amplifier',
      sub: 'power',
      domain: '+34 dBu · 20–40 V',
      connector: 'NL4 Speakon',
      fact: '<strong>Power amplifier — voltage to high-current watts:</strong> Steps line voltage (~1.23 V) up to tens of volts (e.g., 40 V RMS = 200 W into 8 Ω). Always power amps ON <em>last</em> and OFF <em>first</em> so upstream clicks never reach the speakers.'
    },
    {
      id: 'speaker',
      num: '8',
      icon: '🔊',
      name: 'Speaker',
      sub: 'deliver',
      domain: 'Watts → Acoustic SPL',
      connector: 'Mains / Stage Wedge',
      fact: '<strong>Loudspeaker — electrical power back to air waves:</strong> Converts amplifier current into acoustic SPL. Aim main cabinets at the audience and keep them ahead of open stage microphones to protect gain before feedback.'
    }
  ];

  var SIGNAL_LEVELS = [
    {
      id: 'mic',
      name: 'Microphone Level',
      dbu: -50,
      rangeDbu: '−60 to −40 dBu',
      vrmsApprox: '~2.5 mV',
      connector: '3-pin XLR (balanced)',
      impedance: '150–600 Ω → 2 kΩ input',
      note: 'Tiny millivolt signal from a capsule or passive DI box. Needs a mic preamp (+20 to +60 dB) before mixing.'
    },
    {
      id: 'instrument',
      name: 'Instrument Level (Hi-Z)',
      dbu: -20,
      rangeDbu: '−30 to −10 dBu',
      vrmsApprox: '~77 mV',
      connector: '¼″ TS (unbalanced)',
      impedance: '6–15 kΩ → 1 MΩ Hi-Z / DI',
      note: 'Passive guitar/bass pickups and piezo acoustic pickups. High source impedance; keep TS runs short (< 6 m) or use a DI box.'
    },
    {
      id: 'line',
      name: 'Pro Line Level',
      dbu: 4,
      rangeDbu: '+4 dBu nominal (+22 dBu peak)',
      vrmsApprox: '1.23 V RMS',
      connector: 'Balanced XLR or ¼″ TRS',
      impedance: '100–600 Ω → 10 kΩ+ input',
      note: 'Studio & live console standard (−18 dBFS on digital desks). Strong enough to travel between mixer, EQ, and amp racks cleanly.'
    },
    {
      id: 'speaker',
      name: 'Speaker Level',
      dbu: 34,
      rangeDbu: '+26 to +44 dBu (100–1000 W)',
      vrmsApprox: '~40 V RMS (200 W @ 8 Ω)',
      connector: 'NL4 Speakon (heavy 12–14 AWG)',
      impedance: 'Amp < 0.1 Ω → 4–8 Ω cabinet',
      note: 'High voltage AND high current from a power amplifier. Never plug into a mixer input, and never use thin shielded mic/instrument cable.'
    }
  ];

  var CONNECTORS = [
    {
      key: 'xlr',
      name: 'XLR (3-pin balanced)',
      pins: 'Pin 1 Ground · Pin 2 Hot (+) · Pin 3 Cold (−)',
      level: 'Mic level or balanced Line level',
      summary: 'Latching balanced cable for mics, DI outputs, stage snakes, and console-to-amp feeds.'
    },
    {
      key: 'trs',
      name: 'TRS ¼″ (Tip · Ring · Sleeve)',
      pins: 'Tip (+) · Ring (−) · Sleeve (Ground) — 2 insulator rings',
      level: 'Balanced Line level or Stereo headphones',
      summary: 'Two black rings separate three conductors. Carries balanced mono line audio or unbalanced L/R stereo.'
    },
    {
      key: 'ts',
      name: 'TS ¼″ (Tip · Sleeve)',
      pins: 'Tip (Signal) · Sleeve (Ground) — 1 insulator ring',
      level: 'Unbalanced Instrument level',
      summary: 'One black ring, two conductors. For short (< 6 m) runs from electric guitar, bass, or keys to an amp or DI box.'
    },
    {
      key: 'speakon',
      name: 'NL4 Speakon',
      pins: '1+/1− (+ 2+/2− for bi-amp) twist-lock contacts',
      level: 'Speaker level (high voltage & high current)',
      summary: 'Recessed twist-lock connector from power amplifier to passive loudspeaker. Safe against shorting and accidental unplugging.'
    }
  ];

  var CABLE_QUIZ = [
    {
      q: 'The lead vocalist’s dynamic mic needs a 50-foot run across stage to the snake. Which cable?',
      a: 'xlr',
      why: 'XLR — balanced (cancels hum over long runs) and locks securely onto mics and stage boxes.'
    },
    {
      q: 'A guitarist plugs straight into a stage amp 6 feet away. Which ¼″ cable?',
      a: 'ts',
      why: 'TS — one ring, unbalanced instrument cable. Fine for short runs to an amp or DI box.'
    },
    {
      q: 'A balanced mono line feed from the mixer’s aux output to a powered stage wedge. Which ¼″ cable?',
      a: 'trs',
      why: 'TRS — two rings, balanced. Rejects interference just like XLR when connecting balanced line gear.'
    },
    {
      q: 'A heavy-duty twist-lock speaker cable carrying 800 watts from a power amp to a passive cabinet:',
      a: 'speakon',
      why: 'NL4 Speakon — heavy-gauge twist-lock connector engineered for high amplifier voltage and current.'
    },
    {
      q: 'Which connector carries +48 V phantom power safely to a condenser microphone with a locking latch?',
      a: 'xlr',
      why: 'XLR — delivers +48 V equally on Pins 2 and 3 while locking so a tripped cord cannot pull free.'
    },
    {
      q: 'Count the dark insulator rings on a ¼″ plug: TWO rings means…',
      a: 'trs',
      why: 'Tip-Ring-Sleeve (TRS). Two insulator rings separate three conductors for balanced mono or stereo.'
    },
    {
      q: 'A keyboardist plugs into a passive DI box sitting 3 feet away at the riser. Which cable connects keys → DI?',
      a: 'ts',
      why: 'TS — short unbalanced instrument patch into the DI box, which then converts the signal to balanced XLR.'
    },
    {
      q: 'Why must you NEVER use an unshielded heavy Speakon cable for a mic, or a thin TS guitar cord between amp and speaker?',
      a: 'speakon',
      why: 'NL4 Speakon carries thick low-gauge wire for watts of speaker power; thin instrument cable overheats and drops damping.'
    }
  ];

  var FAULT_SCENARIOS = [
    {
      id: 'f-phantom',
      title: 'Dead Condenser at Podium',
      symptom: 'The lectern condenser mic has zero signal on the Preamp meter, even with +40 dB of gain.',
      meterClue: 'Preamp: −∞ dBFS · Channel: −∞ dBFS · Dynamic handheld on ch. 2 works fine.',
      choices: [
        'Raise the master fader to +10 dB',
        'Mute the channel, engage +48 V phantom power, then unmute',
        'Engage the −20 dB Pad and 80 Hz HPF',
        'Swap the XLR cable for a TS ¼″ guitar cable'
      ],
      answerIdx: 1,
      explanation: 'Condenser microphones require +48 V phantom power to run their internal electronics. Dynamic mics do not, which is why ch. 2 worked. Always mute first to avoid a speaker pop.',
      labState: {
        sourceLevel: 52, micType: 'condenser', phantomOn: false, padOn: false,
        preampGain: 40, hpfOn: false, channelMuted: false, channelFader: 0, masterFader: 0
      }
    },
    {
      id: 'f-clip-fader',
      title: 'Crunchy Vocal Even at Low Volume',
      symptom: 'The vocalist sounds harsh and square-clipped in the PA even though the Master meter reads −18 dBFS.',
      meterClue: 'Preamp Clip LED: LIT (+4.0 dBFS) · Channel: −14.0 dBFS · Master: −18.0 dBFS.',
      choices: [
        'Lower the channel fader another 6 dB',
        'Pull the preamp gain / trim down (or engage the −20 dB Pad)',
        'Turn off the 80 Hz high-pass filter',
        'Boost the master fader back to 0 dB'
      ],
      answerIdx: 1,
      explanation: 'The clipping happened at the preamp BEFORE the fader. Lowering the fader only makes an already-clipped waveform quieter. Reduce preamp gain or engage the −20 dB Pad.',
      labState: {
        sourceLevel: 82, micType: 'condenser', phantomOn: true, padOn: false,
        preampGain: 42, hpfOn: true, channelMuted: false, channelFader: -18, masterFader: 0
      }
    },
    {
      id: 'f-starved-hiss',
      title: 'Loud Console Hiss Behind a Quiet Actor',
      symptom: 'A quiet dialogue mic is audible in the house, but a noticeable hiss rises whenever you bring the channel up.',
      meterClue: 'Preamp: −38 dBFS · Channel Fader: +10 dB · Master Fader: +8 dB.',
      choices: [
        'Turn preamp gain up toward −18 dBFS and return faders toward 0 dB unity',
        'Turn preamp gain down to 0 dB and push master fader higher',
        'Engage the −20 dB Pad on the channel',
        'Switch to an unbalanced TS cable'
      ],
      answerIdx: 0,
      explanation: 'Starving the preamp leaves the voice close to the downstream console noise floor; pushing faders +18 dB boosts all that bus hiss along with the voice. Stage the preamp properly first.',
      labState: {
        sourceLevel: 35, micType: 'dynamic', phantomOn: false, padOn: false,
        preampGain: 10, hpfOn: true, channelMuted: false, channelFader: 10, masterFader: 8
      }
    },
    {
      id: 'f-belting-pad',
      title: 'Horn Section Overloading at Minimum Gain',
      symptom: 'A loud trumpet player clips the preamp even with preamp trim near the bottom of its range.',
      meterClue: 'Preamp: +2.0 dBFS (Gain at +20 dB) · Source SPL: Belting.',
      choices: [
        'Switch off +48 V on a dynamic mic',
        'Engage the −20 dB Pad before the preamp, then re-stage gain',
        'Lower the channel fader to −20 dB',
        'Plug the XLR into an NL4 Speakon jack'
      ],
      answerIdx: 1,
      explanation: 'A −20 dB Pad attenuates hot input voltage before the first active headamp stage so the preamp can operate comfortably in its clean sweet spot.',
      labState: {
        sourceLevel: 95, micType: 'condenser', phantomOn: true, padOn: false,
        preampGain: 20, hpfOn: true, channelMuted: false, channelFader: 0, masterFader: 0
      }
    },
    {
      id: 'f-hum-snake',
      title: '60 Hz Buzz Across the Stage',
      symptom: 'A keyboard patched with a 35 m ¼″ TS cord crossing lighting power cables hums loudly at 60 Hz.',
      meterClue: 'Continuous 60 Hz + 120 Hz harmonic buzz even when keyboardist stops playing.',
      choices: [
        'Boost 60 Hz on the EQ',
        'Insert a DI box near the keyboard and run balanced XLR to the snake',
        'Turn on +48 V phantom power on the unbalanced TS adapter',
        'Lower the master fader and raise the amplifier gain'
      ],
      answerIdx: 1,
      explanation: 'Long unbalanced TS cables act like antennas for stage dimmer EMI. Converting to balanced XLR with a DI box lets the console preamp subtract the induced hum via CMRR.',
      labState: null
    }
  ];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function dbuToVrms(dbu) {
    if (dbu === -Infinity || !Number.isFinite(dbu)) return 0;
    return 0.7745966692414834 * Math.pow(10, dbu / 20);
  }

  function vrmsToDbu(vrms) {
    if (!vrms || vrms <= 0) return -Infinity;
    return 20 * Math.log10(vrms / 0.7745966692414834);
  }

  function dbfsToDbu(dbfs, refOffset) {
    if (dbfs === -Infinity || !Number.isFinite(dbfs)) return -Infinity;
    var offset = typeof refOffset === 'number' ? refOffset : 22; // -18 dBFS = +4 dBu
    return dbfs + offset;
  }

  function formatVoltage(vrms) {
    if (!vrms || vrms < 1e-6) return '0 mV';
    if (vrms < 0.1) return (vrms * 1000).toFixed(1) + ' mV';
    if (vrms < 1) return (vrms * 1000).toFixed(0) + ' mV';
    return vrms.toFixed(2) + ' V';
  }

  function formatDb(db) {
    if (db === -Infinity || !Number.isFinite(db) || db <= -80) return '−∞';
    var sign = db > 0.05 ? '+' : '';
    return sign + db.toFixed(1) + ' dBFS';
  }

  function formatGainDb(db) {
    if (db === -Infinity || !Number.isFinite(db) || db <= -60) return '−∞ dB';
    return (db > 0 ? '+' : '') + db.toFixed(1) + ' dB';
  }

  function computeGainChain(rawState) {
    var st = rawState || {};
    var sourceLevel = clamp(Number(st.sourceLevel != null ? st.sourceLevel : 50), 0, 100);
    var micType = st.micType === 'condenser' ? 'condenser' : 'dynamic';
    var phantomOn = Boolean(st.phantomOn);
    var padOn = Boolean(st.padOn);
    var preampGain = clamp(Number(st.preampGain != null ? st.preampGain : 28), 0, 60);
    var hpfOn = st.hpfOn !== false;
    var channelMuted = Boolean(st.channelMuted);
    var channelFader = clamp(Number(st.channelFader != null ? st.channelFader : 0), -60, 10);
    var masterFader = clamp(Number(st.masterFader != null ? st.masterFader : 0), -60, 10);

    var micPowered = micType === 'dynamic' || phantomOn;
    var micDb = -Infinity;
    if (sourceLevel > 0 && micPowered) {
      micDb = -66 + (sourceLevel / 100) * 42 + (micType === 'condenser' ? 8 : 0) - (padOn ? 20 : 0);
    }

    var preDb = micDb === -Infinity ? -Infinity : micDb + preampGain;
    var preClipped = preDb > 0;
    var preOutDb = preDb === -Infinity ? -Infinity : Math.min(preDb, 0);

    var chDb = (channelMuted || channelFader <= -60 || preOutDb === -Infinity)
      ? -Infinity
      : preOutDb + channelFader;
    var chClipped = chDb > 0;
    var chOutDb = chDb === -Infinity ? -Infinity : Math.min(chDb, 0);

    var masterDb = (masterFader <= -60 || chOutDb === -Infinity)
      ? -Infinity
      : chOutDb + masterFader;
    var masterClipped = masterDb > 0;
    var masterOutDb = masterDb === -Infinity ? -Infinity : Math.min(masterDb, 0);

    var anyClipped = preClipped || chClipped || masterClipped;
    var clipPropagated = preClipped && !channelMuted && masterOutDb > -80;

    // Two-stage noise floor:
    // 1) Input-referred preamp EIN (-94 dBFS) rises with preamp gain, passes through faders.
    // 2) Console/DAC bus noise (-58 dBFS) rises with post-preamp fader boost.
    var postGainDb = (channelMuted || channelFader <= -60 || masterFader <= -60)
      ? -Infinity
      : channelFader + masterFader;

    var einAfterPreDb = -94 + preampGain;
    var inputNoiseOutDb = postGainDb === -Infinity ? -Infinity : einAfterPreDb + postGainDb;
    var busNoiseOutDb = (channelMuted || masterFader <= -60)
      ? -Infinity
      : -62 + Math.max(0, channelFader) + masterFader;

    var noisePower = 0;
    if (inputNoiseOutDb > -120) noisePower += Math.pow(10, inputNoiseOutDb / 10);
    if (busNoiseOutDb > -120) noisePower += Math.pow(10, busNoiseOutDb / 10);
    var noiseFloorDb = noisePower > 0 ? 10 * Math.log10(noisePower) : -Infinity;

    var snrDb = (masterOutDb > -80 && noiseFloorDb > -120)
      ? clamp(masterOutDb - noiseFloorDb, 0, 96)
      : -Infinity;

    var headroomDb = preDb === -Infinity ? Infinity : Math.max(0, -preDb);
    var masterDbu = dbfsToDbu(masterOutDb);
    var masterVrms = dbuToVrms(masterDbu);
    var micVrms = dbuToVrms(dbfsToDbu(micDb));

    // Per-stage status for the 8-stage chain visualizer
    function signalHealth(db, damaged) {
      if (db === -Infinity || db <= -75) return 'dead';
      if (damaged) return 'damaged';
      if (db > 0) return 'clipped';
      if (db > -6) return 'hot';
      if (db < -28) return 'low';
      return 'nominal';
    }

    var micState = !micPowered || sourceLevel <= 0 ? 'dead' : (micDb > -6 ? 'hot' : 'nominal');
    var cableState = micState;
    var preState = preDb === -Infinity ? 'dead' : (preClipped ? 'clipped' : signalHealth(preDb, false));
    var eqState = preDb === -Infinity ? 'dead' : signalHealth(preOutDb, preClipped);
    var faderState = channelMuted ? 'muted' : (preDb === -Infinity ? 'dead' : (chClipped ? 'clipped' : signalHealth(chOutDb, preClipped)));
    var masterState = (channelMuted || masterOutDb === -Infinity)
      ? 'dead'
      : (masterClipped ? 'clipped' : signalHealth(masterOutDb, preClipped || chClipped));
    var ampState = masterState;
    var speakerState = masterState;

    var stageStates = {
      mic: { state: micState, badge: !micPowered ? 'No +48V' : (sourceLevel <= 0 ? 'Silent' : formatVoltage(micVrms)) },
      cable: { state: cableState, badge: micState === 'dead' ? 'Idle' : 'XLR Bal' },
      preamp: { state: preState, badge: preDb === -Infinity ? '−∞' : (preClipped ? 'CLIP' : preDb.toFixed(0) + ' dBFS') },
      eq: { state: eqState, badge: eqState === 'dead' ? 'Idle' : (hpfOn ? 'HPF 80 Hz' : 'Bypass') },
      fader: { state: faderState, badge: channelMuted ? 'MUTED' : formatGainDb(channelFader).replace(' dB', 'dB') },
      master: { state: masterState, badge: masterOutDb === -Infinity ? '−∞' : (masterClipped ? 'CLIP' : masterOutDb.toFixed(0) + ' dBFS') },
      amp: { state: ampState, badge: masterOutDb === -Infinity ? 'Idle' : formatVoltage(masterVrms) },
      speaker: { state: speakerState, badge: speakerState === 'dead' ? 'Idle' : (clipPropagated || anyClipped ? 'Distorted' : 'Clean') }
    };

    var verdict;
    if (micType === 'condenser' && !phantomOn) {
      verdict = {
        code: 'no_phantom',
        cls: 'bad',
        text: '🔇 Condenser mic has no +48 V phantom power — mute channel, turn +48 V ON, then unmute.'
      };
    } else if (channelMuted) {
      verdict = {
        code: 'muted',
        cls: 'warn',
        text: '⏸ Channel MUTE is engaged — preamp still sees ' + formatDb(preDb) + ', so you can safely toggle +48 V or verify trim.'
      };
    } else if (sourceLevel <= 0) {
      verdict = {
        code: 'silent',
        cls: '',
        text: 'Source is silent — bring up Source SPL to stage preamp gain.'
      };
    } else if (preClipped && channelFader < -3) {
      verdict = {
        code: 'clip_propagated',
        cls: 'bad',
        text: '⚠️ Preamp is clipping (' + formatDb(preDb) + ')! Lowering the fader made Master quieter (' + formatDb(masterOutDb) + '), NOT cleaner — pull Preamp Gain down or engage −20 dB Pad.'
      };
    } else if (preClipped) {
      verdict = {
        code: 'pre_clip',
        cls: 'bad',
        text: '🔴 Preamp clipping (' + formatDb(preDb) + ') — turn Preamp Gain down (or engage −20 dB Pad) until peaks sit near −18 to −10 dBFS.'
      };
    } else if (chClipped || masterClipped) {
      verdict = {
        code: 'post_clip',
        cls: 'bad',
        text: '🔴 Post-fader clipping — return ' + (chClipped ? 'Channel Fader' : 'Master Fader') + ' back toward unity (0 dB).'
      };
    } else if (preDb < -28) {
      var hissNote = (channelFader > 3 || masterFader > 3)
        ? ' Boosting faders lifts console hiss (SNR ' + snrDb.toFixed(0) + ' dB).'
        : '';
      verdict = {
        code: 'starved',
        cls: 'warn',
        text: '🔉 Preamp starved (' + formatDb(preDb) + ') — raise Preamp Gain toward −18 dBFS instead of compensating with faders.' + hissNote
      };
    } else if (preDb >= -22 && preDb <= -6 && Math.abs(channelFader) <= 4 && Math.abs(masterFader) <= 4 && masterOutDb > -24) {
      verdict = {
        code: 'ideal',
        cls: 'good',
        text: '🟢 Clean gain staging: ' + formatDb(preDb) + ' at preamp (' + headroomDb.toFixed(1) + ' dB headroom), faders near unity, SNR ' + snrDb.toFixed(0) + ' dB.'
      };
    } else if (preDb > -6) {
      verdict = {
        code: 'hot',
        cls: 'warn',
        text: '🟡 Running hot at preamp (' + formatDb(preDb) + ', only ' + headroomDb.toFixed(1) + ' dB headroom) — pull Preamp Gain down slightly for loud peaks.'
      };
    } else {
      verdict = {
        code: 'adjust',
        cls: '',
        text: 'Preamp is clean (' + formatDb(preDb) + '). Keep channel and master faders near unity (0 dB) for best SNR.'
      };
    }

    return {
      sourceLevel: sourceLevel,
      micType: micType,
      phantomOn: phantomOn,
      padOn: padOn,
      preampGain: preampGain,
      hpfOn: hpfOn,
      channelMuted: channelMuted,
      channelFader: channelFader,
      masterFader: masterFader,
      micPowered: micPowered,
      micDb: micDb,
      preDb: preDb,
      preOutDb: preOutDb,
      chDb: chDb,
      chOutDb: chOutDb,
      masterDb: masterDb,
      masterOutDb: masterOutDb,
      preClipped: preClipped,
      chClipped: chClipped,
      masterClipped: masterClipped,
      anyClipped: anyClipped,
      clipPropagated: clipPropagated,
      noiseFloorDb: noiseFloorDb,
      snrDb: snrDb,
      headroomDb: headroomDb,
      masterDbu: masterDbu,
      masterVrms: masterVrms,
      stageStates: stageStates,
      verdict: verdict
    };
  }

  function computeBalancedLine(rawState) {
    var st = rawState || {};
    var cableMode = st.cableMode === 'unbalanced' ? 'unbalanced' : 'balanced';
    var diBox = Boolean(st.diBox);
    var lengthM = clamp(Number(st.lengthM != null ? st.lengthM : 30), 3, 60);
    var interference = clamp(Number(st.interference != null ? st.interference : 75), 0, 100);

    var isBalanced = cableMode === 'balanced' || diBox;
    var cmrrDb = isBalanced ? 48 : 0;

    // Induced EMI rises with cable length (20*log10) and dimmer/AC proximity
    var emiFrac = interference / 100;
    var inducedDb = emiFrac <= 0.01
      ? -90
      : clamp(-52 + 20 * Math.log10(lengthM / 3) + 20 * Math.log10(emiFrac), -90, -10);

    var residualHumDb = Math.max(-96, inducedDb - cmrrDb);
    var humLinear = residualHumDb <= -88 ? 0 : clamp(Math.pow(10, residualHumDb / 20), 0, 0.85);
    var safeRunLabel = isBalanced ? '100+ m clean' : '≤ 6 m max';

    var verdict;
    if (interference < 5) {
      verdict = {
        cls: 'good',
        text: 'No AC/dimmer EMI nearby — both cables stay quiet, though balanced XLR protects you if lighting dimmers turn on mid-show.'
      };
    } else if (isBalanced && residualHumDb <= -55) {
      verdict = {
        cls: 'good',
        text: (diBox && cableMode === 'unbalanced' ? 'DI box + balanced XLR ' : 'Balanced XLR ') +
          'cancels ' + cmrrDb + ' dB of common-mode hum (residual ' + residualHumDb.toFixed(0) + ' dBFS) across ' + lengthM + ' m.'
      };
    } else if (isBalanced) {
      verdict = {
        cls: 'warn',
        text: 'Balanced CMRR rejects ' + cmrrDb + ' dB, leaving faint residual hum (' + residualHumDb.toFixed(0) + ' dBFS) — route audio perpendicular to dimmer power.'
      };
    } else {
      verdict = {
        cls: 'bad',
        text: 'Unbalanced ' + lengthM + ' m TS cable acts as an antenna (' + residualHumDb.toFixed(0) + ' dBFS 60 Hz hum)! Switch to Balanced XLR or insert a DI box.'
      };
    }

    return {
      cableMode: cableMode,
      diBox: diBox,
      isBalanced: isBalanced,
      lengthM: lengthM,
      interference: interference,
      cmrrDb: cmrrDb,
      inducedDb: inducedDb,
      residualHumDb: residualHumDb,
      humLinear: humLinear,
      safeRunLabel: safeRunLabel,
      verdict: verdict
    };
  }

  function evaluatePatch(sourceKey, destKey) {
    var srcMap = {
      mic: { label: 'Dynamic Mic', dbu: -50, level: 'Mic (~2.5 mV)' },
      guitar: { label: 'Electric Guitar', dbu: -20, level: 'Hi-Z Instrument (~77 mV)' },
      line: { label: 'Mixer Line Out', dbu: 4, level: 'Pro Line (+4 dBu / 1.23 V)' },
      amp: { label: 'Power Amp Out', dbu: 34, level: 'Speaker (200 W / 40 V)' }
    };
    var dstMap = {
      preamp: { label: 'Mic Preamp (XLR)', dbu: -50, maxDbu: -10 },
      hiz: { label: 'Hi-Z / DI Input', dbu: -20, maxDbu: 10 },
      'line-in': { label: 'Line Input (TRS)', dbu: 4, maxDbu: 22 },
      speaker: { label: 'Passive Speaker', dbu: 34, maxDbu: 46 }
    };

    var src = srcMap[sourceKey] || srcMap.mic;
    var dst = dstMap[destKey] || dstMap.preamp;
    var dbDiff = src.dbu - dst.dbu;
    var vRatio = Math.pow(10, dbDiff / 20);

    var key = sourceKey + '->' + destKey;
    var table = {
      'mic->preamp': {
        status: 'match',
        headline: 'Clean Match — Mic into Mic Preamp',
        detail: 'Mic level (~2.5 mV) feeds a 2 kΩ balanced preamp that adds +30 to +55 dB cleanly up to +4 dBu.',
        fix: 'Use balanced XLR. Set preamp peaks around −18 dBFS.'
      },
      'mic->hiz': {
        status: 'warn',
        headline: 'Too Quiet — Mic into Hi-Z Instrument Input',
        detail: 'A 1 MΩ instrument input lacks the 40–55 dB gain a mic needs, and TS adapters break balanced hum rejection.',
        fix: 'Plug microphones into a balanced XLR Mic Preamp.'
      },
      'mic->line-in': {
        status: 'warn',
        headline: '54 dB Too Quiet — Mic into Line Input',
        detail: 'Line inputs expect 1.23 V (+4 dBu), about 500× stronger than a mic’s 2.5 mV output. Result: barely audible signal buried in noise.',
        fix: 'Route the mic through a Mic Preamp before the line stage.'
      },
      'mic->speaker': {
        status: 'danger',
        headline: 'No Sound — Mic Cannot Drive a Speaker',
        detail: 'A 2.5 mV microphone has milliwatts of energy—thousands of times too weak to move a speaker cone.',
        fix: 'Send Mic → Preamp → Console → Power Amplifier → Speaker.'
      },
      'guitar->preamp': {
        status: 'warn',
        headline: 'Impedance & Level Mismatch — Guitar into Mic Preamp',
        detail: 'A 2 kΩ mic input loads down a high-impedance pickup, rolling off treble and sounding dull.',
        fix: 'Insert an active/passive DI box or plug into a 1 MΩ Hi-Z input.'
      },
      'guitar->hiz': {
        status: 'match',
        headline: 'Clean Match — Guitar into 1 MΩ Hi-Z / DI Input',
        detail: 'High input impedance preserves pickup sparkle and feeds the amp or converts cleanly to balanced mic-level XLR.',
        fix: 'Keep unbalanced TS cable under 6 m before the DI or amp.'
      },
      'guitar->line-in': {
        status: 'warn',
        headline: '24 dB Quiet & Dull — Guitar into Line Input',
        detail: '10 kΩ line input slightly loads passive pickups and lacks +24 dB of gain to reach +4 dBu.',
        fix: 'Use a DI box or dedicated Hi-Z instrument input.'
      },
      'guitar->speaker': {
        status: 'danger',
        headline: 'No Sound — Unamplified Guitar into Passive Speaker',
        detail: 'Pickups produce millivolts with zero current capacity to drive an 8 Ω loudspeaker.',
        fix: 'Plug into a guitar amplifier or PA preamp + power amp.'
      },
      'line->preamp': {
        status: 'bad',
        headline: 'Severe Overload (+54 dB Hot) — Line Output into Mic Preamp',
        detail: '1.23 V line signal slams a mic preamp designed for millivolts, causing immediate square-wave clipping.',
        fix: 'Use a Line Input (TRS), or engage a −20/−30 dB Pad if only XLR is available.'
      },
      'line->hiz': {
        status: 'warn',
        headline: 'Hot & Unbalanced — Pro Line Output into Hi-Z Input',
        detail: 'Line level (+4 dBu) is 24 dB hotter than typical pickups and risks distorting an amp’s input tube/stage.',
        fix: 'Patch line outputs into a balanced Line Input (TRS/XLR).'
      },
      'line->line-in': {
        status: 'match',
        headline: 'Clean Match — +4 dBu Line Out into +4 dBu Line In',
        detail: 'Unity voltage transfer (1.23 V → 1.23 V) with low output impedance driving a 10 kΩ+ bridging input.',
        fix: 'Use balanced XLR or TRS cables between console, processor, and power amps.'
      },
      'line->speaker': {
        status: 'warn',
        headline: 'Barely Audible & Risky — Line Output into Passive Speaker',
        detail: 'Console line outputs are designed for 10 kΩ inputs, not 8 Ω speakers. Little sound and possible op-amp overload.',
        fix: 'Insert a Power Amplifier between the mixer line output and passive speaker.'
      },
      'amp->preamp': {
        status: 'danger',
        headline: 'HARDWARE DANGER — Speaker Output into Mic Preamp!',
        detail: '40 V / 200 W speaker output is ~84 dB hotter (16,000× the voltage!) than a mic input—instantly destroys the preamp.',
        fix: 'NEVER connect a power amp output to any mixer input. Only connect speakers via NL4 Speakon.'
      },
      'amp->hiz': {
        status: 'danger',
        headline: 'HARDWARE DANGER — Speaker Output into Hi-Z Input!',
        detail: 'Tens of volts from a power amp will fry input protection diodes and preamps immediately.',
        fix: 'Use a speaker-level load box/attenuator designed for amp outputs, or tap a Line Out.'
      },
      'amp->line-in': {
        status: 'danger',
        headline: 'HARDWARE DANGER — Speaker Output into Line Input!',
        detail: '30 dB+ over max line headroom with high current capability—will smoke console input stages.',
        fix: 'Only feed Line Inputs from preamps, mixers, or dedicated line-level direct outs.'
      },
      'amp->speaker': {
        status: 'match',
        headline: 'Clean Match — Power Amp Output into Passive Speaker',
        detail: 'High-current 40 V amp drive matches an 8 Ω loudspeaker cabinet cleanly.',
        fix: 'Use locking NL4 Speakon cable (12–14 AWG), never thin instrument cable.'
      }
    };

    var entry = table[key];
    return {
      source: src,
      dest: dst,
      dbMismatch: dbDiff,
      voltageRatio: vRatio,
      status: entry.status === 'bad' ? 'danger' : entry.status,
      headline: entry.headline,
      detail: entry.detail,
      fix: entry.fix
    };
  }

  var MISSIONS = [
    {
      id: 'm1',
      title: '1 · Clean Dynamic Vocal (−18 dBFS)',
      tab: 'gain',
      prompt: 'Stage the dynamic vocal cleanly: preamp between −20 and −10 dBFS, faders within ±3 dB of unity, unmuted.',
      hint: 'Leave faders near 0 dB and adjust Preamp Gain until Preamp reads around −18 dBFS.',
      preset: {
        sourceLevel: 50, micType: 'dynamic', phantomOn: false, padOn: false,
        preampGain: 8, hpfOn: true, channelMuted: false, channelFader: 0, masterFader: 0
      },
      check: function (ctx) {
        var g = ctx.gain;
        var c1 = !g.channelMuted && g.micType === 'dynamic';
        var c2 = g.preDb >= -20 && g.preDb <= -10 && !g.preClipped;
        var c3 = Math.abs(g.channelFader) <= 3 && Math.abs(g.masterFader) <= 3;
        return {
          done: c1 && c2 && c3,
          criteria: [
            { label: 'Dynamic mic unmuted', ok: c1 },
            { label: 'Preamp −20 to −10 dBFS', ok: c2 },
            { label: 'Faders within ±3 dB of 0', ok: c3 }
          ]
        };
      }
    },
    {
      id: 'm2',
      title: '2 · Power a Condenser Safely (+48 V)',
      tab: 'gain',
      prompt: 'Mute the channel BEFORE turning +48 V ON for the condenser mic, then unmute and hit −20 to −10 dBFS.',
      hint: 'Click Mute ON → click +48 V ON → click Mute OFF → dial Gain to −18 dBFS.',
      preset: {
        sourceLevel: 52, micType: 'condenser', phantomOn: false, padOn: false,
        preampGain: 22, hpfOn: true, channelMuted: false, channelFader: 0, masterFader: 0
      },
      check: function (ctx) {
        var g = ctx.gain;
        var c1 = g.micType === 'condenser' && g.phantomOn;
        var c2 = Boolean(ctx.safePhantomUsed);
        var c3 = !g.channelMuted && g.preDb >= -20 && g.preDb <= -10 && !g.preClipped;
        return {
          done: c1 && c2 && c3,
          criteria: [
            { label: 'Condenser +48 V ON', ok: c1 },
            { label: 'Toggled +48 V while muted', ok: c2 },
            { label: 'Unmuted & staged −20..−10 dBFS', ok: c3 }
          ]
        };
      }
    },
    {
      id: 'm3',
      title: '3 · Tame a Belting Singer (−20 dB Pad)',
      tab: 'gain',
      prompt: 'Keep Source SPL ≥ 85%, engage the −20 dB Pad, and stage the preamp cleanly between −20 and −6 dBFS.',
      hint: 'Turn −20 dB Pad ON first, then set Preamp Gain so peaks sit cleanly below −6 dBFS.',
      preset: {
        sourceLevel: 92, micType: 'condenser', phantomOn: true, padOn: false,
        preampGain: 34, hpfOn: true, channelMuted: false, channelFader: 0, masterFader: 0
      },
      check: function (ctx) {
        var g = ctx.gain;
        var c1 = g.sourceLevel >= 85;
        var c2 = g.padOn;
        var c3 = !g.channelMuted && g.preDb >= -20 && g.preDb <= -6 && !g.preClipped;
        return {
          done: c1 && c2 && c3,
          criteria: [
            { label: 'Belting source (≥ 85%)', ok: c1 },
            { label: '−20 dB Pad engaged', ok: c2 },
            { label: 'Clean preamp −20..−6 dBFS', ok: c3 }
          ]
        };
      }
    },
    {
      id: 'm4',
      title: '4 · Prove Faders Can’t Fix Preamp Clipping',
      tab: 'gain',
      prompt: 'First pull Channel Fader down while the preamp clips (Master ≤ −12 dBFS). Then lower Preamp Gain to restore clean rounded peaks.',
      hint: 'Step 1: Pull Channel Fader to −18 dB while Preamp stays clipped. Step 2: Pull Preamp Gain down & return fader to 0 dB.',
      preset: {
        sourceLevel: 80, micType: 'dynamic', phantomOn: false, padOn: false,
        preampGain: 48, hpfOn: true, channelMuted: false, channelFader: 0, masterFader: 0
      },
      check: function (ctx) {
        var g = ctx.gain;
        var sawPropagated = Boolean(ctx.sawClipPropagated);
        var fixed = !g.preClipped && !g.anyClipped && !g.channelMuted && g.preDb >= -20 && g.preDb <= -6;
        return {
          done: sawPropagated && fixed,
          criteria: [
            { label: 'Observed clipped preamp at quiet Master (≤ −12 dBFS)', ok: sawPropagated },
            { label: 'Restored clean preamp (−20..−6 dBFS)', ok: fixed }
          ]
        };
      }
    },
    {
      id: 'm5',
      title: '5 · Kill the 60 Hz Stage Hum',
      tab: 'balanced',
      prompt: 'Switch to the Balanced Cable & Hum lab and eliminate the 60 Hz dimmer buzz across the 35 m run (residual ≤ −55 dBFS).',
      hint: 'Switch to Balanced XLR or insert a DI box so Pin 2 − Pin 3 cancels common-mode interference.',
      preset: {
        cableMode: 'unbalanced', diBox: false, lengthM: 35, interference: 85
      },
      check: function (ctx) {
        var b = ctx.balanced;
        var c1 = b.lengthM >= 25 && b.interference >= 60;
        var c2 = b.isBalanced;
        var c3 = b.residualHumDb <= -55;
        return {
          done: c1 && c2 && c3,
          criteria: [
            { label: 'Long run (≥ 25 m) in high EMI', ok: c1 },
            { label: 'Balanced line or DI box active', ok: c2 },
            { label: 'Residual hum ≤ −55 dBFS', ok: c3 }
          ]
        };
      }
    },
    {
      id: 'm6',
      title: '6 · Diagnose 3 Stage Faults',
      tab: 'cables',
      prompt: 'Open Tab 4 → Stage Fault Finder and solve at least 3 live-sound faults accurately.',
      hint: 'Check the Preamp vs. Master meter clues in each fault case to pick the earliest-stage fix.',
      preset: null,
      check: function (ctx) {
        var solved = Number(ctx.faultsSolved || 0);
        return {
          done: solved >= 3,
          criteria: [
            { label: 'Faults solved: ' + Math.min(solved, 3) + ' / 3', ok: solved >= 3 }
          ]
        };
      }
    }
  ];

  return {
    STAGES: STAGES,
    SIGNAL_LEVELS: SIGNAL_LEVELS,
    CONNECTORS: CONNECTORS,
    CABLE_QUIZ: CABLE_QUIZ,
    FAULT_SCENARIOS: FAULT_SCENARIOS,
    MISSIONS: MISSIONS,
    dbuToVrms: dbuToVrms,
    vrmsToDbu: vrmsToDbu,
    dbfsToDbu: dbfsToDbu,
    formatVoltage: formatVoltage,
    formatDb: formatDb,
    formatGainDb: formatGainDb,
    computeGainChain: computeGainChain,
    computeBalancedLine: computeBalancedLine,
    evaluatePatch: evaluatePatch
  };
});
