/* coltrane-circle.js — 60-node tone-circle geometry, bebop phrases, and harmonic patterns.
 *
 * Exposes window.ColtraneCircle with pure pattern builders so both the browser UI
 * and Node unit tests can inspect exact node indices, MIDI pitches, and symmetries.
 */
(function (root) {
  'use strict';

  const LABELS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

  const mod = (n, m) => ((n % m) + m) % m;
  const wrap = i => mod(i, 60);
  const pitchOf = i => mod(i, 12);
  const labelOf = pc => LABELS[mod(pc, 12)];

  // Maps any pitch class 0..11 to its unique bold anchor node (0, 5, 10, ..., 55).
  // Since 5 * 5 ≡ 1 (mod 12), k = (5 * pc) % 12 satisfies (5 * k) % 12 === pc.
  const boldNode = pc => mod(5 * mod(pc, 12), 12) * 5;

  // Keeps melodic roots in a singable tenor-sax / piano register (F♯3..G4).
  const baseMidi = pc => {
    const p = mod(pc, 12);
    return p <= 6 ? 60 + p : 48 + p;
  };

  // Places contrabass roots inside the sampled contrabass range (MIDI 30..59).
  const bassMidi = pc => 36 + mod(pc, 12);

  // Places a 3–4 note jazz chord voicing smoothly near C3..G4 (MIDI 48..67).
  function compVoicing(rootPc, intervals) {
    const r = 48 + mod(rootPc, 12);
    return intervals.map(semi => {
      let m = r + semi;
      while (m > 69) m -= 12;
      while (m < 45) m += 12;
      return m;
    }).sort((a, b) => a - b);
  }

  // Applies jazz triplet-feel eighth-note swing (~64% beat division) when enabled.
  function swingBeat(beat, enabled) {
    if (!enabled) return beat;
    const whole = Math.floor(beat + 1e-6);
    const frac = beat - whole;
    if (Math.abs(frac - 0.5) < 0.02) return whole + 0.64;
    return beat;
  }

  function swingDuration(beat, dur, enabled) {
    if (!enabled) return dur;
    const end = beat + dur;
    const sStart = swingBeat(beat, true);
    const sEnd = swingBeat(end, true);
    return Math.max(0.18, (sEnd - sStart) * 0.92);
  }

  function boldPolygon(startNode, stepCount, stride) {
    return Array.from({ length: stepCount }, (_, k) => wrap(startNode + k * stride));
  }

  function addSwingDrums(totalBeats) {
    const drums = [];
    const bars = Math.ceil(totalBeats);
    for (let b = 0; b < bars; b++) {
      drums.push({ beat: b, drum: 'ride', vel: b % 4 === 0 ? 0.52 : 0.4 });
      if (b % 2 === 1) {
        drums.push({ beat: b, drum: 'hat', vel: 0.34 });
      }
      if (b + 0.5 < totalBeats) {
        drums.push({ beat: swingBeat(b + 0.5, true), drum: 'ride', vel: 0.27 });
      }
    }
    return drums;
  }

  function chordToneNodesFor(rootPc, intervals) {
    const anchor = boldNode(rootPc);
    return intervals.map(semi => wrap(anchor + mod(semi, 12)));
  }

  function buildChordPhrase(cfg) {
    const {
      meta, startNode, rootPc, swing, backing,
      bars, segments, traceNodes, geometry, totalBeats
    } = cfg;
    const rootMidi = baseMidi(rootPc);
    const steps = [];
    const compEvents = [];
    const bassEvents = [];
    const ribbon = [];

    segments.forEach((seg, segIdx) => {
      const chordPc = mod(rootPc + seg.relPc, 12);
      const chordRootBold = boldNode(chordPc);
      const chordLabel = labelOf(chordPc) + seg.quality;
      const chordToneNodes = chordToneNodesFor(chordPc, seg.voicing);

      if (backing) {
        const compNotes = compVoicing(chordPc, seg.voicing);
        if (seg.compBeats && seg.compBeats.length) {
          seg.compBeats.forEach(cb => {
            const b = swingBeat(cb[0], swing);
            compEvents.push({ beat: b, dur: cb[1], midi: compNotes, vel: cb[2] || 0.44 });
          });
        } else {
          compEvents.push({ beat: seg.startBeat, dur: Math.max(0.6, seg.len - 0.15), midi: compNotes, vel: 0.44 });
        }
        if (seg.bassLine && seg.bassLine.length) {
          seg.bassLine.forEach(([bOff, relBass, dur]) => {
            bassEvents.push({
              beat: seg.startBeat + bOff,
              dur: dur || 0.9,
              midi: bassMidi(rootPc + relBass),
              vel: 0.72
            });
          });
        } else {
          const walkCount = Math.max(1, Math.floor(seg.len));
          const walkOffsets = seg.walkOffsets || [0, 4, 7, 11];
          for (let w = 0; w < walkCount; w++) {
            const pcOffset = walkOffsets[w % walkOffsets.length];
            bassEvents.push({
              beat: seg.startBeat + w,
              dur: 0.88,
              midi: bassMidi(chordPc + pcOffset),
              vel: w === 0 ? 0.78 : 0.65
            });
          }
        }
      }

      const stepIndices = [];
      seg.notes.forEach(([bOff, semiFromRoot, dur, nodeOverride]) => {
        const rawBeat = seg.startBeat + bOff;
        const beat = swingBeat(rawBeat, swing);
        const sDur = swingDuration(rawBeat, dur, swing);
        const midi = rootMidi + semiFromRoot;
        const pc = mod(rootPc + semiFromRoot, 12);
        let node;
        if (typeof nodeOverride === 'number') {
          node = wrap(nodeOverride);
        } else if (meta.nodeMode === 'bold') {
          node = boldNode(pc);
        } else {
          node = wrap(startNode + semiFromRoot);
        }
        const stepIndex = steps.length;
        stepIndices.push(stepIndex);
        steps.push({
          beat,
          dur: sDur,
          midi,
          vel: Math.abs((rawBeat % 1)) < 0.02 ? 0.86 : 0.72,
          node,
          label: labelOf(pc),
          chordSymbol: chordLabel,
          chordRootNode: chordRootBold,
          chordToneNodes
        });
      });

      ribbon.push({
        label: chordLabel,
        sub: seg.ribbonSub || seg.notes.map(n => labelOf(rootPc + n[1])).join(' '),
        chordRootNode: chordRootBold,
        stepIndices,
        midi: compVoicing(chordPc, seg.voicing)
      });
    });

    const drumEvents = (backing && swing) ? addSwingDrums(totalBeats) : [];
    const computedTrace = traceNodes || steps.map(s => s.node);

    return {
      meta,
      start: startNode,
      rootPc,
      traceNodes: computedTrace,
      geometry,
      steps,
      compEvents,
      bassEvents,
      drumEvents,
      totalBeats,
      ribbon
    };
  }

  const PATTERNS = [
    // Group 1 — Coltrane's Circle Fundamentals
    {
      id: 'fourths',
      name: 'Clockwise · fourths',
      group: 'Coltrane’s Circle Fundamentals',
      mathBadge: 'gcd(5, 12) = 1 · +30° per step',
      hint: 'Tap any bold note to start there. Stepping +5 nodes (30°) zigzags between rings and visits all 12 keys in fourths.',
      defaultSwing: false,
      defaultBacking: true,
      defaultVoice: 'auto',
      snapBold: true,
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;
        const cycle = Array.from({ length: 13 }, (_, k) => wrap(start + k * 5));
        const steps = cycle.map((node, k) => {
          const pc = pitchOf(node);
          const beat = swingBeat(k, swing);
          return {
            beat,
            dur: 0.86,
            midi: 60 + pc,
            vel: k % 4 === 0 ? 0.88 : 0.76,
            node,
            label: labelOf(pc),
            chordSymbol: labelOf(pc) + '7',
            chordRootNode: node,
            chordToneNodes: chordToneNodesFor(pc, [0, 4, 7, 10])
          };
        });
        const compEvents = backing ? cycle.slice(0, 12).map((node, k) => ({
          beat: k,
          dur: 0.88,
          midi: compVoicing(pitchOf(node), k === 11 ? [0, 4, 7, 11] : [0, 4, 7, 10]),
          vel: 0.36
        })) : [];
        const bassEvents = backing ? cycle.map((node, k) => ({
          beat: k,
          dur: 0.86,
          midi: bassMidi(pitchOf(node)),
          vel: 0.68
        })) : [];
        return {
          meta: this,
          start,
          rootPc,
          traceNodes: cycle,
          geometry: { polygons: [], axes: [], highlightRings: [], highlightNodes: cycle.slice(0, 12) },
          steps,
          compEvents,
          bassEvents,
          drumEvents: backing && swing ? addSwingDrums(13) : [],
          totalBeats: 14,
          ribbon: steps.map((s, idx) => ({ label: s.label, chordRootNode: s.node, stepIndices: [idx], midi: [s.midi] }))
        };
      }
    },
    {
      id: 'fifths',
      name: 'Counterclockwise · fifths',
      group: 'Coltrane’s Circle Fundamentals',
      mathBadge: '−5 mod 60 · −30° per step',
      hint: 'Tap a bold note to start there. Moving −5 nodes counterclockwise rises by a perfect fifth at every turn.',
      defaultSwing: false,
      defaultBacking: true,
      defaultVoice: 'auto',
      snapBold: true,
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;
        const cycle = Array.from({ length: 13 }, (_, k) => wrap(start - k * 5));
        const steps = cycle.map((node, k) => {
          const pc = pitchOf(node);
          return {
            beat: swingBeat(k, swing),
            dur: 0.86,
            midi: 60 + pc,
            vel: k % 4 === 0 ? 0.88 : 0.76,
            node,
            label: labelOf(pc),
            chordSymbol: labelOf(pc) + 'maj7',
            chordRootNode: node,
            chordToneNodes: chordToneNodesFor(pc, [0, 4, 7, 11])
          };
        });
        const compEvents = backing ? cycle.slice(0, 12).map((node, k) => ({
          beat: k,
          dur: 0.88,
          midi: compVoicing(pitchOf(node), [0, 4, 7, 11]),
          vel: 0.36
        })) : [];
        const bassEvents = backing ? cycle.map((node, k) => ({
          beat: k,
          dur: 0.86,
          midi: bassMidi(pitchOf(node)),
          vel: 0.68
        })) : [];
        return {
          meta: this,
          start,
          rootPc,
          traceNodes: cycle,
          geometry: { polygons: [], axes: [], highlightRings: [], highlightNodes: cycle.slice(0, 12) },
          steps,
          compEvents,
          bassEvents,
          drumEvents: backing && swing ? addSwingDrums(13) : [],
          totalBeats: 14,
          ribbon: steps.map((s, idx) => ({ label: s.label, chordRootNode: s.node, stepIndices: [idx], midi: [s.midi] }))
        };
      }
    },
    {
      id: 'whole',
      name: 'Twin rings · whole steps',
      group: 'Coltrane’s Circle Fundamentals',
      mathBadge: '2ℤ₁₂ cosets · +12° per step',
      hint: 'Tap either ring. Coltrane split the 12 pitches into two complementary whole-tone rings: six equal steps complete an octave.',
      defaultSwing: false,
      defaultBacking: true,
      defaultVoice: 'auto',
      snapBold: false,
      build(startIndex, options) {
        const start = wrap(startIndex);
        const rootPc = pitchOf(start);
        const backing = options.backing !== false;
        const cycle = Array.from({ length: 7 }, (_, k) => wrap(start + k * 2));
        const steps = cycle.map((node, k) => {
          const pc = pitchOf(node);
          return {
            beat: k,
            dur: 0.86,
            midi: 60 + rootPc + k * 2,
            vel: k === 0 || k === 6 ? 0.88 : 0.76,
            node,
            label: labelOf(pc),
            chordSymbol: labelOf(rootPc) + '7♯5',
            chordRootNode: boldNode(rootPc),
            chordToneNodes: [0, 4, 8, 10].map(s => wrap(start + s))
          };
        });
        const compEvents = backing ? [0, 3].map(b => ({
          beat: b,
          dur: 2.8,
          midi: compVoicing(rootPc, [0, 4, 8, 10]),
          vel: 0.34
        })) : [];
        const bassEvents = backing ? [0, 3, 6].map(b => ({
          beat: b,
          dur: 1.5,
          midi: bassMidi(rootPc),
          vel: 0.65
        })) : [];
        return {
          meta: this,
          start,
          rootPc,
          traceNodes: cycle,
          geometry: {
            polygons: [],
            axes: [],
            highlightRings: [start % 2 === 0 ? 'outer' : 'inner'],
            highlightNodes: cycle.slice(0, 6)
          },
          steps,
          compEvents,
          bassEvents,
          drumEvents: [],
          totalBeats: 8,
          ribbon: steps.map((s, idx) => ({ label: s.label, chordRootNode: s.node, stepIndices: [idx], midi: [s.midi] }))
        };
      }
    },
    {
      id: 'star',
      name: 'Five-octave star · 144°',
      group: 'Coltrane’s Circle Fundamentals',
      mathBadge: 'lcm(5, 12) = 60 · 5×12 symmetry',
      hint: 'Tap any note to rotate the pentagram. Because 5 fifths ≠ 12, the circle wraps five times around—drawing a 144° star through one pitch class.',
      defaultSwing: false,
      defaultBacking: true,
      defaultVoice: 'auto',
      snapBold: false,
      build(startIndex, options) {
        const start = wrap(startIndex);
        const rootPc = pitchOf(start);
        const backing = options.backing !== false;
        const starNodes = [0, 24, 48, 12, 36, 0].map(off => wrap(start + off));
        const octaves = [48, 60, 72, 60, 48, 60];
        const steps = starNodes.map((node, k) => ({
          beat: k * 1.25,
          dur: 1.15,
          midi: octaves[k] + rootPc,
          vel: 0.84,
          node,
          label: labelOf(rootPc),
          chordSymbol: labelOf(rootPc) + ' (5-fold)',
          chordRootNode: node,
          chordToneNodes: starNodes.slice(0, 5)
        }));
        const compEvents = backing ? [0, 3.75].map(b => ({
          beat: b,
          dur: 3.4,
          midi: compVoicing(rootPc, [0, 7, 14, 19]),
          vel: 0.34
        })) : [];
        return {
          meta: this,
          start,
          rootPc,
          traceNodes: starNodes,
          geometry: {
            polygons: [{ nodes: starNodes, cls: 'coltrane-poly' }],
            axes: [],
            highlightRings: [],
            highlightNodes: starNodes.slice(0, 5)
          },
          steps,
          compEvents,
          bassEvents: backing ? [{ beat: 0, dur: 3.5, midi: bassMidi(rootPc), vel: 0.68 }, { beat: 3.75, dur: 3.5, midi: bassMidi(rootPc), vel: 0.68 }] : [],
          drumEvents: [],
          totalBeats: 8,
          ribbon: steps.map((s, idx) => ({ label: s.label + (idx < 5 ? ' · ' + (idx + 1) : ''), chordRootNode: s.node, stepIndices: [idx], midi: [s.midi] }))
        };
      }
    },

    // Group 2 — Bebop & Jazz Mathematics
    {
      id: 'giant-steps',
      name: 'Coltrane Changes · “Giant Steps”',
      group: 'Bebop & Jazz Mathematics',
      mathBadge: '120° triad (+20 mod 60) · V7→I chiral hexagram',
      hint: 'Three tonal centers split the circle into an equilateral triangle (C–A♭–E, or tap B for Coltrane’s original B–G–E♭). Each V7 pulls +5 clockwise into the next third.',
      defaultSwing: true,
      defaultBacking: true,
      defaultVoice: 'sax',
      snapBold: true,
      nodeMode: 'bold',
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const tri = boldPolygon(start, 4, 20);
        const hex = [0, 15, 20, 35, 40, 55, 0].map(off => wrap(start + off));

        const segments = [
          {
            relPc: 0, quality: 'maj7', startBeat: 0, len: 2,
            voicing: [0, 4, 7, 11],
            compBeats: [[0, 0.75, 0.46], [1.5, 0.45, 0.36]],
            bassLine: [[0, 0, 0.85], [1, 7, 0.85]],
            notes: [[0, 0, 0.5], [0.5, 2, 0.5], [1, 4, 0.5], [1.5, 7, 0.5]]
          },
          {
            relPc: 3, quality: '7', startBeat: 2, len: 2,
            voicing: [0, 4, 7, 10],
            compBeats: [[2, 0.65, 0.44], [3.5, 0.45, 0.36]],
            bassLine: [[0, 3, 0.85], [1, 7, 0.85]],
            notes: [[0, 5, 0.5], [0.5, 7, 0.5], [1, 10, 0.5], [1.5, 13, 0.5]]
          },
          {
            relPc: 8, quality: 'maj7', startBeat: 4, len: 2,
            voicing: [0, 4, 7, 11],
            compBeats: [[4, 0.75, 0.46], [5.5, 0.45, 0.36]],
            bassLine: [[0, 8, 0.85], [1, 3, 0.85]],
            notes: [[0, 12, 0.5], [0.5, 10, 0.5], [1, 8, 0.5], [1.5, 7, 0.5]]
          },
          {
            relPc: 11, quality: '7', startBeat: 6, len: 2,
            voicing: [0, 4, 7, 10],
            compBeats: [[6, 0.65, 0.44], [7.5, 0.45, 0.36]],
            bassLine: [[0, 11, 0.85], [1, 3, 0.85]],
            notes: [[0, 6, 0.5], [0.5, 3, 0.5], [1, -1, 0.5], [1.5, -3, 0.5]]
          },
          {
            relPc: 4, quality: 'maj7', startBeat: 8, len: 2,
            voicing: [0, 4, 7, 11],
            compBeats: [[8, 0.75, 0.46], [9.5, 0.45, 0.36]],
            bassLine: [[0, 4, 0.85], [1, 11, 0.85]],
            notes: [[0, -4, 0.5], [0.5, -1, 0.5], [1, 3, 0.5], [1.5, 4, 0.5]]
          },
          {
            relPc: 7, quality: '7', startBeat: 10, len: 2,
            voicing: [0, 4, 7, 10],
            compBeats: [[10, 0.65, 0.44], [11.5, 0.45, 0.36]],
            bassLine: [[0, 7, 0.85], [1, 11, 0.85]],
            notes: [[0, 5, 0.5], [0.5, 4, 0.5], [1, 2, 0.5], [1.5, -1, 0.5]]
          },
          {
            relPc: 0, quality: 'maj7', startBeat: 12, len: 4,
            voicing: [0, 4, 7, 11],
            compBeats: [[12, 1.4, 0.48], [14.5, 0.8, 0.36]],
            bassLine: [[0, 0, 0.9], [1, 4, 0.9], [2, 7, 0.9], [3, 11, 0.9]],
            notes: [[0, 0, 1], [1, 4, 0.5], [1.5, 7, 0.5], [2, 11, 0.5], [2.5, 12, 1.4]]
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          traceNodes: hex,
          geometry: {
            polygons: [
              { nodes: tri, cls: 'coltrane-poly' },
              { nodes: hex, cls: 'coltrane-poly-alt' }
            ],
            axes: [],
            highlightRings: [],
            highlightNodes: tri.slice(0, 3)
          },
          totalBeats: 16
        });
      }
    },
    {
      id: 'bebop-dom',
      name: 'Bebop Dominant · 8-note parity',
      group: 'Bebop & Jazz Mathematics',
      mathBadge: '8-note parity · chord tones on beats 1–2–3–4',
      hint: 'Adding a single chromatic passing tone (♮7) between root and ♭7 aligns all four V7 chord tones (1, ♭7, 5, 3) onto strong beats before resolving +5 to Imaj7.',
      defaultSwing: true,
      defaultBacking: true,
      defaultVoice: 'sax',
      snapBold: false,
      nodeMode: 'local',
      build(startIndex, options) {
        const start = wrap(startIndex);
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const segments = [
          {
            relPc: 0, quality: '7', startBeat: 0, len: 4,
            voicing: [0, 4, 7, 10],
            compBeats: [[0, 0.9, 0.46], [2.5, 0.7, 0.38]],
            walkOffsets: [0, 4, 7, 10],
            notes: [
              [0, 12, 0.5], [0.5, 11, 0.5], [1, 10, 0.5], [1.5, 9, 0.5],
              [2, 7, 0.5], [2.5, 5, 0.5], [3, 4, 0.5], [3.5, 2, 0.5]
            ]
          },
          {
            relPc: 5, quality: 'maj7', startBeat: 4, len: 4,
            voicing: [0, 4, 7, 11],
            compBeats: [[4, 1.4, 0.48], [6.5, 0.8, 0.36]],
            walkOffsets: [0, 4, 7, 9],
            notes: [
              [0, 0, 0.5], [0.5, 2, 0.5], [1, 4, 0.5], [1.5, 5, 0.5],
              [2, 9, 1.8]
            ]
          }
        ];

        const phrase = buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          geometry: {
            polygons: [],
            axes: [[boldNode(rootPc), boldNode(rootPc + 5)]],
            highlightRings: [],
            highlightNodes: [0, 10, 7, 4].map(s => wrap(start + s))
          },
          totalBeats: 8
        });
        return phrase;
      }
    },
    {
      id: 'enclosures',
      name: 'Chromatic Enclosures · Parker orbits',
      group: 'Bebop & Jazz Mathematics',
      mathBadge: 'upper–lower target bracketing across both rings',
      hint: 'Each chord tone is orbited from above and below—crossing back and forth between the outer and inner rings—before locking onto the target pitch.',
      defaultSwing: true,
      defaultBacking: true,
      defaultVoice: 'sax',
      snapBold: false,
      nodeMode: 'local',
      build(startIndex, options) {
        const start = wrap(startIndex);
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const segments = [
          {
            relPc: 0, quality: 'maj7', startBeat: 0, len: 2,
            voicing: [0, 4, 7, 11],
            compBeats: [[0, 0.9, 0.46]],
            bassLine: [[0, 0, 0.85], [1, 4, 0.85]],
            notes: [[0, 5, 0.5], [0.5, 3, 0.5], [1, 4, 0.5], [1.5, 7, 0.5]]
          },
          {
            relPc: 9, quality: '7', startBeat: 2, len: 2,
            voicing: [0, 4, 7, 10],
            compBeats: [[2, 0.8, 0.44]],
            bassLine: [[0, 9, 0.85], [1, 1, 0.85]],
            notes: [[0, 8, 0.5], [0.5, 6, 0.5], [1, 7, 0.5], [1.5, 5, 0.5]]
          },
          {
            relPc: 2, quality: 'm7', startBeat: 4, len: 2,
            voicing: [0, 3, 7, 10],
            compBeats: [[4, 0.9, 0.44]],
            bassLine: [[0, 2, 0.85], [1, 5, 0.85]],
            notes: [[0, 4, 0.5], [0.5, 1, 0.5], [1, 2, 0.5], [1.5, 5, 0.5]]
          },
          {
            relPc: 7, quality: '7', startBeat: 6, len: 2,
            voicing: [0, 4, 7, 10],
            compBeats: [[6, 0.8, 0.46], [7.5, 0.45, 0.36]],
            bassLine: [[0, 7, 0.85], [1, 11, 0.85]],
            notes: [[0, 8, 0.5], [0.5, 6, 0.5], [1, 7, 0.5], [1.5, 11, 0.5]]
          },
          {
            relPc: 0, quality: 'maj7', startBeat: 8, len: 4,
            voicing: [0, 4, 7, 11],
            compBeats: [[8, 1.6, 0.48], [10.5, 0.8, 0.36]],
            walkOffsets: [0, 4, 7, 11],
            notes: [[0, 12, 3.4]]
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          geometry: {
            polygons: [],
            axes: [],
            highlightRings: [],
            highlightNodes: [4, 7, 2, 12].map(s => wrap(start + s))
          },
          totalBeats: 12
        });
      }
    },
    {
      id: 'tritone-sub',
      name: 'Tritone Substitution · ii–♭II7–I',
      group: 'Bebop & Jazz Mathematics',
      mathBadge: '180° diameter (+30 mod 60) · shared {3rd, ♭7th}',
      hint: 'Hear the A/B contrast: G7 and D♭7 sit 180° opposite on the circle yet share the exact same tritone guide tones (B and F), turning V–I into a smooth chromatic slide.',
      defaultSwing: true,
      defaultBacking: true,
      defaultVoice: 'sax',
      snapBold: true,
      nodeMode: 'bold',
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const v7Node = boldNode(rootPc + 7);
        const b2Node = boldNode(rootPc + 1);
        const iiNode = boldNode(rootPc + 2);
        const tritoneA = boldNode(rootPc + 11);
        const tritoneB = boldNode(rootPc + 5);

        const segments = [
          {
            relPc: 2, quality: 'm7', startBeat: 0, len: 2,
            voicing: [0, 3, 7, 10],
            compBeats: [[0, 0.85, 0.44]],
            bassLine: [[0, 2, 0.85], [1, 5, 0.85]],
            notes: [[0, 2, 0.5], [0.5, 5, 0.5], [1, 9, 0.5], [1.5, 12, 0.5]]
          },
          {
            relPc: 7, quality: '7', startBeat: 2, len: 2,
            voicing: [0, 4, 7, 10],
            compBeats: [[2, 0.85, 0.46]],
            bassLine: [[0, 7, 0.85], [1, 11, 0.85]],
            notes: [[0, 11, 0.5], [0.5, 9, 0.5], [1, 7, 0.5], [1.5, 5, 0.5]]
          },
          {
            relPc: 0, quality: 'maj7', startBeat: 4, len: 4,
            voicing: [0, 4, 7, 11],
            compBeats: [[4, 1.5, 0.46], [6.5, 0.8, 0.36]],
            walkOffsets: [0, 4, 7, 11],
            notes: [[0, 4, 1], [1, 7, 0.5], [1.5, 11, 0.5], [2, 12, 1.8]]
          },
          {
            relPc: 2, quality: 'm7', startBeat: 8, len: 2,
            voicing: [0, 3, 7, 10],
            compBeats: [[8, 0.85, 0.44]],
            bassLine: [[0, 2, 0.85], [1, 9, 0.85]],
            notes: [[0, 2, 0.5], [0.5, 5, 0.5], [1, 9, 0.5], [1.5, 12, 0.5]]
          },
          {
            relPc: 1, quality: '7♯11', startBeat: 10, len: 2,
            voicing: [0, 4, 6, 10],
            compBeats: [[10, 0.85, 0.48]],
            bassLine: [[0, 1, 0.85], [1, 1, 0.85]],
            notes: [[0, 11, 0.5], [0.5, 10, 0.5], [1, 7, 0.5], [1.5, 5, 0.5]]
          },
          {
            relPc: 0, quality: 'maj7', startBeat: 12, len: 4,
            voicing: [0, 4, 7, 11],
            compBeats: [[12, 1.5, 0.48], [14.5, 0.8, 0.36]],
            walkOffsets: [0, 4, 7, 11],
            notes: [[0, 4, 1], [1, 2, 0.5], [1.5, 7, 0.5], [2, 0, 1.8]]
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          traceNodes: [iiNode, v7Node, start, iiNode, b2Node, start],
          geometry: {
            polygons: [{ nodes: [iiNode, b2Node, start], cls: 'coltrane-poly-alt' }],
            axes: [[v7Node, b2Node], [tritoneA, tritoneB]],
            highlightRings: [],
            highlightNodes: [v7Node, b2Node, tritoneA, tritoneB]
          },
          totalBeats: 16
        });
      }
    },
    {
      id: 'diminished',
      name: 'Diminished 90° Square · Octatonic',
      group: 'Bebop & Jazz Mathematics',
      mathBadge: '90° square (+15 mod 60) · half-whole symmetry',
      hint: 'Four diminished roots sit at 90° corners on the circle. Combining two adjacent squares forms the 8-note half-whole octatonic scale used over V7♭9.',
      defaultSwing: true,
      defaultBacking: true,
      defaultVoice: 'sax',
      snapBold: true,
      nodeMode: 'bold',
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const sq1 = boldPolygon(start, 5, 15);
        const sq2 = boldPolygon(wrap(start + 1), 5, 15);

        const segments = [
          {
            relPc: 0, quality: '7♭9', startBeat: 0, len: 4,
            voicing: [0, 4, 10, 13],
            compBeats: [[0, 0.9, 0.46], [2.5, 0.7, 0.38]],
            walkOffsets: [0, 3, 6, 9],
            notes: [
              [0, 0, 0.5], [0.5, 1, 0.5], [1, 3, 0.5], [1.5, 4, 0.5],
              [2, 6, 0.5], [2.5, 7, 0.5], [3, 9, 0.5], [3.5, 10, 0.5]
            ]
          },
          {
            relPc: 0, quality: '7♭9', startBeat: 4, len: 2,
            voicing: [0, 4, 10, 13],
            compBeats: [[4, 0.85, 0.44]],
            bassLine: [[0, 0, 0.85], [1, 7, 0.85]],
            notes: [[0, 10, 0.5], [0.5, 7, 0.5], [1, 4, 0.5], [1.5, 1, 0.5]]
          },
          {
            relPc: 5, quality: 'maj7', startBeat: 6, len: 2,
            voicing: [0, 4, 7, 11],
            compBeats: [[6, 1.4, 0.48]],
            bassLine: [[0, 5, 0.9], [1, 0, 0.9]],
            notes: [[0, 3, 0.5], [0.5, 4, 0.5], [1, 5, 0.5], [1.5, 9, 0.5]]
          },
          {
            relPc: 5, quality: 'maj7', startBeat: 8, len: 4,
            voicing: [0, 4, 7, 11],
            compBeats: [[8, 1.5, 0.46]],
            walkOffsets: [0, 4, 7, 11],
            notes: [[0, 12, 2.8]]
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          traceNodes: sq1,
          geometry: {
            polygons: [
              { nodes: sq1, cls: 'coltrane-poly' },
              { nodes: sq2, cls: 'coltrane-poly-alt' }
            ],
            axes: [],
            highlightRings: [],
            highlightNodes: sq1.slice(0, 4)
          },
          totalBeats: 12
        });
      }
    },
    {
      id: 'rhythm-bridge',
      name: 'Rhythm Changes Bridge · III7–VI7–II7–V7',
      group: 'Bebop & Jazz Mathematics',
      mathBadge: '+5 clockwise cycle · 3rd → ♭7th chromatic voice-leading',
      hint: 'Each dominant chord steps +5 clockwise around the bold anchors while its active 3rd drops by one half-step to become the next chord’s ♭7th.',
      defaultSwing: true,
      defaultBacking: true,
      defaultVoice: 'sax',
      snapBold: true,
      nodeMode: 'bold',
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const cycle = [4, 9, 2, 7, 0].map(rel => boldNode(rootPc + rel));
        const segments = [
          {
            relPc: 4, quality: '7', startBeat: 0, len: 4,
            voicing: [0, 4, 7, 10],
            compBeats: [[0, 0.9, 0.45], [2.5, 0.7, 0.36]],
            walkOffsets: [0, 4, 7, 10],
            notes: [
              [0, 4, 0.5], [0.5, 8, 0.5], [1, 11, 0.5], [1.5, 14, 0.5],
              [2, 12, 0.5], [2.5, 11, 0.5], [3, 9, 0.5], [3.5, 8, 0.5]
            ]
          },
          {
            relPc: 9, quality: '7', startBeat: 4, len: 4,
            voicing: [0, 4, 7, 10],
            compBeats: [[4, 0.9, 0.45], [6.5, 0.7, 0.36]],
            walkOffsets: [0, 4, 7, 10],
            notes: [
              [0, 7, 0.5], [0.5, 4, 0.5], [1, 1, 0.5], [1.5, 4, 0.5],
              [2, 7, 0.5], [2.5, 5, 0.5], [3, 4, 0.5], [3.5, 1, 0.5]
            ]
          },
          {
            relPc: 2, quality: '7', startBeat: 8, len: 4,
            voicing: [0, 4, 7, 10],
            compBeats: [[8, 0.9, 0.45], [10.5, 0.7, 0.36]],
            walkOffsets: [0, 4, 7, 10],
            notes: [
              [0, 0, 0.5], [0.5, 2, 0.5], [1, 6, 0.5], [1.5, 9, 0.5],
              [2, 12, 0.5], [2.5, 10, 0.5], [3, 9, 0.5], [3.5, 6, 0.5]
            ]
          },
          {
            relPc: 7, quality: '7', startBeat: 12, len: 2,
            voicing: [0, 4, 7, 10],
            compBeats: [[12, 0.85, 0.46]],
            bassLine: [[0, 7, 0.85], [1, 11, 0.85]],
            notes: [[0, 5, 0.5], [0.5, 2, 0.5], [1, -1, 0.5], [1.5, 2, 0.5]]
          },
          {
            relPc: 0, quality: 'maj7', startBeat: 14, len: 2,
            voicing: [0, 4, 7, 11],
            compBeats: [[14, 1.4, 0.48]],
            bassLine: [[0, 0, 0.9], [1, 7, 0.9]],
            notes: [[0, 0, 0.7], [1, 4, 0.5], [1.5, 7, 0.5]]
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          traceNodes: cycle,
          geometry: {
            polygons: [],
            axes: [],
            highlightRings: [],
            highlightNodes: cycle
          },
          totalBeats: 16
        });
      }
    },

    // Group 3 — Beautiful & Provocative Geometry
    {
      id: 'hexagram',
      name: 'Augmented Star of David · Hexatonic',
      group: 'Beautiful & Provocative Geometry',
      mathBadge: 'Two 120° triangles · 3–1–3–1–3–1 symmetry',
      hint: 'Interlocking an outer-ring and inner-ring equilateral triangle creates a six-pointed star of alternating minor thirds and half-steps—a luminous mirror symmetry.',
      defaultSwing: false,
      defaultBacking: true,
      defaultVoice: 'piano',
      snapBold: true,
      nodeMode: 'bold',
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        // Outer triangle at +0, +20, +40 (even parity) and inner triangle at +15, +35, +55 (odd parity)
        // Pitch classes relative to root: {0, 8, 4} and {3, 11, 7} -> {0, 3, 4, 7, 8, 11}
        const outerTri = boldPolygon(start, 4, 20);
        const innerTri = boldPolygon(wrap(start + 15), 4, 20);
        const hexNodes = [0, 3, 4, 7, 8, 11, 0].map(pc => boldNode(rootPc + pc));

        const segments = [
          {
            relPc: 0, quality: 'maj7♯5', startBeat: 0, len: 4,
            voicing: [0, 4, 8, 11],
            compBeats: [[0, 3.6, 0.36]],
            bassLine: [[0, 0, 1.8], [2, 8, 1.8]],
            notes: [
              [0, 0, 0.45], [0.5, 4, 0.45], [1, 7, 0.45], [1.5, 11, 0.45],
              [2, 8, 0.45], [2.5, 11, 0.45], [3, 15, 0.45], [3.5, 16, 0.45]
            ]
          },
          {
            relPc: 8, quality: 'maj7♯5', startBeat: 4, len: 4,
            voicing: [0, 4, 8, 11],
            compBeats: [[4, 3.6, 0.36]],
            bassLine: [[0, 8, 1.8], [2, 4, 1.8]],
            notes: [
              [0, 15, 0.45], [0.5, 12, 0.45], [1, 11, 0.45], [1.5, 8, 0.45],
              [2, 7, 0.45], [2.5, 4, 0.45], [3, 3, 0.45], [3.5, 0, 0.9]
            ]
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          traceNodes: hexNodes,
          geometry: {
            polygons: [
              { nodes: outerTri, cls: 'coltrane-poly' },
              { nodes: innerTri, cls: 'coltrane-poly-alt' }
            ],
            axes: [],
            highlightRings: [],
            highlightNodes: [...outerTri.slice(0, 3), ...innerTri.slice(0, 3)]
          },
          totalBeats: 8
        });
      }
    },
    {
      id: 'quartal',
      name: 'Quartal Cathedral · “So What” Fourths',
      group: 'Beautiful & Provocative Geometry',
      mathBadge: '5 adjacent +5 fourths · parallel +2 planing',
      hint: 'Stacking five adjacent clockwise nodes builds a spacious fourths chord (McCoy Tyner / Bill Evans). Shifting the whole shape +2 nodes creates modal planing.',
      defaultSwing: false,
      defaultBacking: true,
      defaultVoice: 'piano',
      snapBold: true,
      nodeMode: 'bold',
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const stackA = Array.from({ length: 5 }, (_, k) => wrap(start + k * 5));
        const stackB = stackA.map(n => wrap(n + 2));

        const segments = [
          {
            relPc: 0, quality: 'm11 (quartal)', startBeat: 0, len: 4,
            voicing: [0, 5, 10, 15],
            compBeats: [[0, 1.7, 0.42], [2, 1.6, 0.38]],
            bassLine: [[0, 0, 1.8], [2, 7, 1.8]],
            notes: [[0, 0, 0.9], [1, 5, 0.9], [2, 10, 0.9], [3, 15, 0.9]]
          },
          {
            relPc: 2, quality: 'm11 (planed)', startBeat: 4, len: 2,
            voicing: [0, 5, 10, 15],
            compBeats: [[4, 1.7, 0.44]],
            bassLine: [[0, 0, 1.8]],
            notes: [[0, 17, 0.65], [0.66, 12, 0.65], [1.33, 7, 0.65]]
          },
          {
            relPc: 0, quality: 'm11 (quartal)', startBeat: 6, len: 2,
            voicing: [0, 5, 10, 15],
            compBeats: [[6, 1.7, 0.42]],
            bassLine: [[0, 0, 1.8]],
            notes: [[0, 10, 0.9], [1, 5, 0.9]]
          },
          {
            relPc: 5, quality: 'sus4', startBeat: 8, len: 2,
            voicing: [0, 5, 10, 15],
            compBeats: [[8, 1.7, 0.44]],
            bassLine: [[0, 0, 1.8]],
            notes: [[0, 15, 0.65], [0.66, 10, 0.65], [1.33, 5, 0.65]]
          },
          {
            relPc: 0, quality: 'm11 (quartal)', startBeat: 10, len: 2,
            voicing: [0, 5, 10, 15],
            compBeats: [[10, 1.8, 0.42]],
            bassLine: [[0, 0, 1.8]],
            notes: [[0, 0, 1.8]]
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          traceNodes: stackA,
          geometry: {
            polygons: [{ nodes: stackB, cls: 'coltrane-poly-alt' }],
            axes: [],
            highlightRings: [],
            highlightNodes: stackA
          },
          totalBeats: 12
        });
      }
    },
    {
      id: 'slonimsky',
      name: 'Slonimsky’s Tritone Mirror',
      group: 'Beautiful & Provocative Geometry',
      mathBadge: '3×180° antipodal pairs · {0, 1, 5, 6, 7, 11}',
      hint: 'Coltrane practiced Nicolas Slonimsky’s Thesaurus relentlessly. Three 180° opposite pairs divide the octave across the tritone into stark, futuristic symmetry.',
      defaultSwing: false,
      defaultBacking: true,
      defaultVoice: 'sax',
      snapBold: true,
      nodeMode: 'bold',
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const pairs = [
          [boldNode(rootPc + 0), boldNode(rootPc + 6)],
          [boldNode(rootPc + 5), boldNode(rootPc + 11)],
          [boldNode(rootPc + 1), boldNode(rootPc + 7)]
        ];
        const mirrorTrace = [0, 1, 5, 6, 7, 11, 0].map(pc => boldNode(rootPc + pc));

        const segments = [
          {
            relPc: 0, quality: ' (tritone mirror)', startBeat: 0, len: 4,
            voicing: [0, 6, 11, 13],
            compBeats: [[0, 1.8, 0.38], [2, 1.8, 0.36]],
            bassLine: [[0, 0, 1.8], [2, 6, 1.8]],
            notes: [
              [0, 0, 0.45], [0.5, 1, 0.45], [1, 5, 0.45], [1.5, 6, 0.45],
              [2, 7, 0.45], [2.5, 11, 0.45], [3, 12, 0.45], [3.5, 11, 0.45]
            ]
          },
          {
            relPc: 6, quality: ' (antipode)', startBeat: 4, len: 4,
            voicing: [0, 5, 6, 11],
            compBeats: [[4, 1.8, 0.38], [6, 1.8, 0.36]],
            bassLine: [[0, 6, 1.8], [2, 0, 1.8]],
            notes: [
              [0, 6, 0.45], [0.5, 5, 0.45], [1, 1, 0.45], [1.5, 0, 0.45],
              [2, -1, 0.45], [2.5, 6, 0.45], [3, 0, 0.9]
            ]
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          traceNodes: mirrorTrace,
          geometry: {
            polygons: [],
            axes: pairs,
            highlightRings: [],
            highlightNodes: pairs.flat()
          },
          totalBeats: 8
        });
      }
    },
    {
      id: 'all-interval',
      name: 'All-Interval Wedge · 12 Tones, 11 Intervals',
      group: 'Beautiful & Provocative Geometry',
      mathBadge: '12 unique pitches · every interval 1..11 once',
      hint: 'Opening outward in alternating steps (+1, −2, +3, −4…), this butterfly web touches every pitch class and uses every interval 1 through 11 exactly once, ending 180° opposite.',
      defaultSwing: false,
      defaultBacking: true,
      defaultVoice: 'piano',
      snapBold: true,
      nodeMode: 'bold',
      build(startIndex, options) {
        const start = wrap(5 * Math.round(startIndex / 5));
        const rootPc = pitchOf(start);
        const swing = Boolean(options.swing);
        const backing = options.backing !== false;

        const offsets = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6];
        const wedgeNodes = offsets.map(off => boldNode(rootPc + off));
        const segments = [
          {
            relPc: 0, quality: ' wedge (1..6)', startBeat: 0, len: 4,
            voicing: [0, 6, 7],
            compBeats: [[0, 3.6, 0.32]],
            bassLine: [[0, 0, 3.6]],
            notes: offsets.slice(0, 6).map((off, idx) => [idx * 0.66, off, 0.58])
          },
          {
            relPc: 6, quality: ' wedge (7..11)', startBeat: 4, len: 4,
            voicing: [0, 6, 11],
            compBeats: [[4, 3.6, 0.32]],
            bassLine: [[0, 6, 3.6]],
            notes: offsets.slice(6).map((off, idx) => [idx * 0.66, off, idx === 5 ? 0.9 : 0.58])
          }
        ];

        return buildChordPhrase({
          meta: this,
          startNode: start,
          rootPc,
          swing,
          backing,
          segments,
          traceNodes: wedgeNodes,
          geometry: {
            polygons: [],
            axes: [[wedgeNodes[0], wedgeNodes[11]]],
            highlightRings: [],
            highlightNodes: [wedgeNodes[0], wedgeNodes[11]]
          },
          totalBeats: 8
        });
      }
    }
  ];

  const PATTERN_MAP = Object.fromEntries(PATTERNS.map(p => [p.id, p]));

  function getPatternMeta(id) {
    return PATTERN_MAP[id] || PATTERNS[0];
  }

  function buildPattern(id, startIndex = 0, options = {}) {
    const pattern = getPatternMeta(id);
    return pattern.build(startIndex, options);
  }

  root.ColtraneCircle = {
    LABELS,
    PATTERNS,
    wrap,
    pitchOf,
    labelOf,
    boldNode,
    baseMidi,
    bassMidi,
    compVoicing,
    swingBeat,
    getPatternMeta,
    buildPattern
  };
})(typeof window !== 'undefined' ? window : globalThis);
