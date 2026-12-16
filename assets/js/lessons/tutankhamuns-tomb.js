(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  // ── 1. Ten-Season Excavation Timeline Explorer ──
  const stops = [
    {
      season: '1917–1922 · Five Dry Seasons',
      pct: 0,
      cataloged: '0 / 5,398 objects cataloged',
      title: 'Five seasons clearing Valley bedrock square by square',
      body: 'Most explorers dug trenches at random. Howard Carter gridded the Valley of the Kings down to solid limestone—finding almost nothing until November 1922, when only one unsearched triangle of Ramesses VI workmen’s huts remained.',
      takeaway: 'Method: Systematic grid excavation prevented skipping the buried corner.'
    },
    {
      season: 'Nov 4–26, 1922 · Steps, Seals & Candle Test',
      pct: 3,
      cataloged: 'Outer seals logged · Corridor cleared',
      title: 'Sixteen buried steps, two sealed doorways, and the candle test',
      body: 'Water boy Hussein Abdel-Rasul uncovered the first stone step on November 4. After verifying intact royal seals beneath a patched robber hole, Carter reburied the stairs for three weeks so witnesses and Antiquities officials could attend. On November 26, he tested escaping tomb air with a lit candle before peering inside.',
      takeaway: 'Method: Reburying and documenting seals preserved forensic proof of ancient tampering.'
    },
    {
      season: 'Dec 1922–1923 · Clearing the Antechamber',
      pct: 18,
      cataloged: '~700 / 5,398 objects cataloged',
      title: 'Photo-mapping every layer in the Antechamber',
      body: 'Rather than hauling objects straight to trucks, Carter numbered each item, Harry Burton photographed it in place from a darkroom in Tomb KV55, and chemist Alfred Lucas consolidated flaking gilt and beaded sandals in Tomb KV15 before anything moved.',
      takeaway: 'Method: Context (exact spatial coordinates) reveals how funerary rituals worked.'
    },
    {
      season: 'Feb 1923–Oct 1925 · Four Shrines & Three Coffins',
      pct: 52,
      cataloged: '~2,800 / 5,398 objects cataloged',
      title: 'Dismantling nested shrines inside a tight painted room',
      body: 'Opening the sealed north partition wall revealed four gilded wooden shrines with barely 40 centimeters of clearance to the limestone walls. Dismantling 80+ mortise-and-tenon timbers, hoisting the cracked 1.25-ton granite sarcophagus lid, and separating three nested coffins took over two full field seasons.',
      takeaway: 'Method: Overhead steel hoisting frames protected fragile painted plaster walls.'
    },
    {
      season: '1926–1932 · Treasury, Annex & Final Catalog',
      pct: 100,
      cataloged: '5,398 / 5,398 objects cataloged',
      title: 'Emptying the Treasury and densely packed Annex',
      body: 'Carter’s team spent six more years conserving the Anubis shrine, alabaster canopic chest, and roughly 2,000 tightly stacked jars, games, stools, and bows in the Annex. Every card, drawing, and glass negative entered the Griffith Institute archive.',
      takeaway: 'Method: Ten years of slow documentation turned KV62 into modern archaeology’s benchmark.'
    }
  ];

  const stopButtons = document.querySelectorAll('#timeline [data-stop]');
  const stopDetail = $('#stop-detail');
  const seasonLabel = $('#tut-season-label');
  const catalogLabel = $('#tut-catalog-label');
  const progressFill = $('#tut-progress-fill');

  function showStop(index) {
    const idx = Math.max(0, Math.min(stops.length - 1, Number(index) || 0));
    const item = stops[idx];
    if (stopDetail) {
      stopDetail.replaceChildren();
      const h = document.createElement('h3');
      h.textContent = item.title;
      const p = document.createElement('p');
      p.textContent = item.body;
      const note = document.createElement('p');
      note.className = 'tut-stage-note';
      note.textContent = item.takeaway;
      stopDetail.append(h, p, note);
    }
    if (seasonLabel) seasonLabel.textContent = item.season;
    if (catalogLabel) catalogLabel.textContent = item.cataloged;
    if (progressFill) progressFill.style.width = item.pct + '%';
    stopButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.stop) === idx));
    });
  }

  stopButtons.forEach((btn) => {
    btn.addEventListener('click', () => showStop(btn.dataset.stop));
  });
  if (stopButtons.length) showStop(0);

  // ── 2. Forensic Seal & Evidence Inspector ──
  const evidenceBundles = {
    outer_door: {
      obs: 'Observation (Nov 4, 1922): The upper-left corner of the first plastered doorway is patched with darker repair mortar stamped only with the Necropolis jackal seal. Lower untouched plaster bears Tutankhamun’s Nebkheperure cartouche.',
      interp: 'Supported inference: Ancient tomb robbers cut a small hole near the top corner shortly after the burial, and necropolis priests caught the breach and resealed it. The intact lower royal seals prove the doorway was never fully dismantled.'
    },
    corridor_fill: {
      obs: 'Observation (Nov 1922): Behind Door 1, the 9-meter corridor is packed to the ceiling with clean white limestone chips—except along the upper corner, where darker mixed rubble traces a refilled crawl tunnel containing dropped alabaster vessels.',
      interp: 'Supported inference: Two different ancient intrusions happened before Ramesses VI’s workmen built huts overhead. Priests hurriedly swept up scattered oils and small valuables into the dark tunnel before re-plastering the outer doorway.'
    },
    north_wall: {
      obs: 'Observation (Feb 1923): Across the north wall of the Antechamber stand two life-sized black-and-gold guardian ka-statues flanking a floor-to-ceiling plastered wall. Near floor level, a small hole has been re-mortared and stamped.',
      interp: 'Supported inference: The wall hid the Burial Chamber itself. An ancient intruder had poked through near the floor, probably checked inside, and priests sealed the opening so well that the wall looked solid from across the room.'
    },
    shrine_cord: {
      obs: 'Observation (Jan 1924): Opening the outer golden shrine reveals an inner second shrine whose bronze door staples are tied with a twisted linen cord holding an unbroken clay Necropolis seal.',
      interp: 'Supported inference: Decisive forensic proof that no robber ever reached the innermost shrines, quartzite sarcophagus, or royal coffins. Tutankhamun’s burial rested undisturbed for over 3,200 years.'
    }
  };

  const evSelect = $('#tut-evidence');
  const evObs = $('#tut-evidence-obs');
  const evInterp = $('#tut-evidence-interp');
  const evBtn = $('#tut-evidence-btn');

  function updateEvidence() {
    if (!evSelect || !evObs || !evInterp) return;
    const bundle = evidenceBundles[evSelect.value] || evidenceBundles.outer_door;
    evObs.textContent = bundle.obs;
    evInterp.textContent = 'Select "Interpret the evidence" to test your conclusion.';
  }

  if (evSelect) {
    evSelect.addEventListener('change', updateEvidence);
    updateEvidence();
  }
  if (evBtn && evSelect && evInterp) {
    evBtn.addEventListener('click', () => {
      const bundle = evidenceBundles[evSelect.value] || evidenceBundles.outer_door;
      evInterp.textContent = bundle.interp;
    });
  }

  // ── 3. Tomb Air & Candle Flame Simulator ──
  const slider = $('#o2-slider');
  const o2Val = $('#o2-val');
  const ch4Toggle = $('#ch4-toggle');
  const o2Readout = $('#o2-readout');
  const flameOuter = $('#flame-outer');
  const flameInner = $('#flame-inner');
  const flameHalo = $('#flame-halo');
  const smokeWisp = $('#smoke-wisp');
  const flashBurst = $('#flash-burst');
  const o2BarFill = $('#o2-bar-fill');
  const o2SvgLabel = $('#o2-svg-label');
  const airBadge = $('#air-status-badge');

  function updateO2() {
    if (!slider) return;
    const o2 = parseFloat(slider.value);
    const hasGas = !!(ch4Toggle && ch4Toggle.checked);
    if (o2Val) o2Val.textContent = o2.toFixed(1) + '%';

    const pctWidth = Math.max(0, Math.min(100, ((o2 - 12) / 9) * 100));
    if (o2BarFill) o2BarFill.setAttribute('width', (pctWidth * 1.8).toFixed(1));
    if (o2SvgLabel) o2SvgLabel.textContent = 'O₂ ' + o2.toFixed(1) + '%';

    let mode = 'safe';
    let badgeText = 'STEADY FLAME';
    let readoutText = '';
    let barColor = '#59c4a6';

    if (hasGas && o2 >= 16) {
      mode = 'danger';
      badgeText = 'IGNITION HAZARD!';
      barColor = '#ef4444';
      readoutText = 'Ignition hazard (' + o2.toFixed(1) + '% O₂ + methane/pocket gas): An open flame ignites trapped flammable gases inside a sealed tomb! This is why modern archaeologists never use candles—they test air first with electronic multi-gas sensors.';
    } else if (hasGas && o2 < 16) {
      mode = 'danger';
      badgeText = 'EXTINGUISHED + TOXIC GAS';
      barColor = '#ef4444';
      readoutText = 'Hypoxic + gas-contaminated (' + o2.toFixed(1) + '% O₂): Too little oxygen keeps the match from flaring, yet toxic or flammable gas pockets still make entry deadly without ventilation and electronic gas monitors.';
    } else if (o2 >= 19.5) {
      mode = 'safe';
      badgeText = 'STEADY FLAME';
      barColor = '#59c4a6';
      readoutText = 'Normal breathable air (' + o2.toFixed(1) + '% O₂, near ambient 20.9%): Candle burns tall and steady. Carter observed warm chamber air make the flame flicker briefly, then steady—though modern teams still scan for CO₂, radon, and mold spores first.';
    } else if (o2 >= 16) {
      mode = 'caution';
      badgeText = 'WEAK / FLICKERING';
      barColor = '#f59e0b';
      readoutText = 'Oxygen-depleted (' + o2.toFixed(1) + '% O₂): Candle flame shrinks, dims, and flickers dangerously as rising CO₂ crowds out oxygen. Excavators must ventilate the shaft before entering.';
    } else {
      mode = 'danger';
      badgeText = 'FLAME OUT · HYPOXIC';
      barColor = '#ef4444';
      readoutText = 'Hypoxic / suffocating (' + o2.toFixed(1) + '% O₂): Combustion cannot sustain below ~15–16% O₂, so the candle extinguishes immediately. Entering without mechanical ventilation is fatal.';
    }

    if (o2BarFill) o2BarFill.setAttribute('fill', barColor);
    if (airBadge) airBadge.textContent = badgeText;

    // Update SVG flame graphics
    if (flameOuter && flameInner && flameHalo && smokeWisp && flashBurst) {
      if (hasGas && o2 >= 16) {
        flameOuter.setAttribute('opacity', '0.95');
        flameOuter.setAttribute('transform', 'translate(160 112) scale(1.65 1.75)');
        flameInner.setAttribute('opacity', '1');
        flameInner.setAttribute('transform', 'translate(160 112) scale(1.4 1.5)');
        flameHalo.setAttribute('opacity', '0.95');
        smokeWisp.setAttribute('opacity', '0');
        flashBurst.setAttribute('opacity', '0.92');
      } else if (o2 >= 19.5) {
        flameOuter.setAttribute('opacity', '0.95');
        flameOuter.setAttribute('transform', 'translate(160 112) scale(1 1)');
        flameInner.setAttribute('opacity', '1');
        flameInner.setAttribute('transform', 'translate(160 112) scale(1 1)');
        flameHalo.setAttribute('opacity', '0.55');
        smokeWisp.setAttribute('opacity', '0');
        flashBurst.setAttribute('opacity', '0');
      } else if (o2 >= 16) {
        const s = 0.55 + ((o2 - 16) / 3.5) * 0.35;
        flameOuter.setAttribute('opacity', '0.82');
        flameOuter.setAttribute('transform', 'translate(160 112) scale(' + s.toFixed(2) + ' ' + s.toFixed(2) + ')');
        flameInner.setAttribute('opacity', '0.75');
        flameInner.setAttribute('transform', 'translate(160 112) scale(' + (s * 0.85).toFixed(2) + ' ' + (s * 0.85).toFixed(2) + ')');
        flameHalo.setAttribute('opacity', '0.28');
        smokeWisp.setAttribute('opacity', '0.25');
        flashBurst.setAttribute('opacity', '0');
      } else {
        flameOuter.setAttribute('opacity', '0');
        flameInner.setAttribute('opacity', '0');
        flameHalo.setAttribute('opacity', '0');
        smokeWisp.setAttribute('opacity', '0.85');
        flashBurst.setAttribute('opacity', '0');
      }
    }

    if (o2Readout) {
      o2Readout.textContent = readoutText;
      o2Readout.className = 'tut-air-status' + (mode === 'caution' ? ' is-caution' : mode === 'danger' ? ' is-danger' : '');
    }
  }

  if (slider) {
    slider.addEventListener('input', updateO2);
    if (ch4Toggle) ch4Toggle.addEventListener('change', updateO2);
    updateO2();
  }

  // ── 4. Alfred Lucas's 4-Case Conservation Bench ──
  const cases = {
    sandals: {
      tab: '1. Beaded Sandals',
      title: 'Case 1: Beaded Ceremonial Sandals (Antechamber)',
      condition: 'Linen backing threads have turned powdery brown, and hundreds of tiny faience and gold beads lie loose in their original mosaic pattern.',
      choices: [
        {
          id: 'brush',
          label: 'Dry-brush dust off immediately and pack in dry straw',
          ok: false,
          fb: 'Too destructive: dry brushing snaps brittle linen threads and scatters loose faience beads, erasing the geometric pattern forever.'
        },
        {
          id: 'wax',
          label: 'Photograph in place, then drip melted paraffin wax to lock beads and linen',
          ok: true,
          fb: 'Correct: Harry Burton photographed the sandals in situ, and Alfred Lucas dripped heated paraffin wax as a reversible consolidant so every bead stayed locked in its original woven pattern during transport.'
        },
        {
          id: 'wash',
          label: 'Wash dirt off with mild soap and warm water',
          ok: false,
          fb: 'Unsafe for ancient organics: water swells desiccated fibers, dissolves ancient animal glues, and washes away mineral pigments.'
        }
      ]
    },
    chariot: {
      tab: '2. Gilded Chariot',
      title: 'Case 2: Gilded Chariot Wood & Gesso (Antechamber)',
      condition: 'Stacked chariot frames have thin hammered gold leaf over flaking chalk-and-glue gesso that peels away at the slightest vibration.',
      choices: [
        {
          id: 'scrape',
          label: 'Peel loose gold flakes into labeled envelopes and reglue back in Cairo',
          ok: false,
          fb: 'Destructive loss of joinery: once detached from their uneven wooden substrate, crushed gold foil fragments can rarely be matched back to exact reliefs.'
        },
        {
          id: 'consolidate',
          label: 'Record layer numbers, stabilize gesso with dilute consolidant, and lift on padded trays',
          ok: true,
          fb: 'Correct: Lucas stabilized lifting gesso with controlled paraffin or dilute celluloid solution before Carter’s Egyptian crew rigged padded wooden stretchers down the corridor.'
        },
        {
          id: 'steam',
          label: 'Steam the warped wood beams straight before crating',
          ok: false,
          fb: 'Catastrophic warping: introducing steam swells 3,300-year-old wood unevenly, cracking joints and blowing gesso off the surface.'
        }
      ]
    },
    mask: {
      tab: '3. Resin-Fused Coffins',
      title: 'Case 3: Resin-Fused Coffins & Gold Mask (Burial Chamber)',
      condition: 'Ancient priests poured buckets of aromatic plant oils and conifer resins over the innermost gold coffin and mask; over millennia, the mixture hardened like black pitch.',
      choices: [
        {
          id: 'chisel',
          label: 'Drive cold steel wedges between the coffin and mask to pop them apart',
          ok: false,
          fb: 'Severe mechanical risk: cold resin is brittle and bonded tightly to thin beaten gold—hammering wedges tears and dents the solid gold artwork.'
        },
        {
          id: 'acid',
          label: 'Pour strong hydrochloric acid over the coffin to dissolve the black crust',
          ok: false,
          fb: 'Chemical disaster: strong acids attack inlaid semi-precious stones, glass, wood fibers, and copper alloys in the gold solder.'
        },
        {
          id: 'thermal',
          label: 'Sample resin chemistry first, document undisturbed areas, and use gentle controlled warming',
          ok: true,
          fb: 'Correct for 1925 field conditions: Lucas analyzed the resin’s melting point (~100°C) and used carefully monitored localized heat and solvents—though today’s conservators rely first on non-invasive CT scans to leave intact ritual deposits undisturbed.'
        }
      ]
    },
    trumpet: {
      tab: '4. Silver Trumpet',
      title: 'Case 4: Tarnished Silver Trumpet (Burial Chamber)',
      condition: 'Hammered silver sheet barely 0.25 mm thick is darkened by brittle silver-chloride corrosion and mineral crusts.',
      choices: [
        {
          id: 'sand',
          label: 'Polish away tarnish by scrubbing with fine desert sand',
          ok: false,
          fb: 'Abrasive damage: quartz sand scratches soft archaeological silver and can punch straight through 0.25 mm brittle sheet walls.'
        },
        {
          id: 'micro',
          label: 'Test corrosion chemistry and clean gently with reversible mechanical tools',
          ok: true,
          fb: 'Correct: Lucas identified the mineral tarnish chemically and used restrained, gentle cleaning so the fragile instrument survived intact (and famously played in a 1939 BBC broadcast).'
        },
        {
          id: 'bleach',
          label: 'Soak overnight in industrial bleach and boiling brine',
          ok: false,
          fb: 'Corrosive failure: chloride-rich bleach accelerates silver-chloride embrittlement and causes hairline cracking.'
        }
      ]
    }
  };

  const caseOrder = ['sandals', 'chariot', 'mask', 'trumpet'];
  const solvedCases = new Set();
  let activeCaseId = 'sandals';

  const caseTabsEl = $('#tut-cons-cases');
  const caseBriefEl = $('#tut-cons-brief');
  const caseChoicesEl = $('#tut-cons');
  const caseFbEl = $('#tut-cons-fb');
  const scoreEl = $('#tut-cons-score');

  function updateScore() {
    if (scoreEl) {
      scoreEl.textContent = solvedCases.size + ' / ' + caseOrder.length + ' artifacts conserved safely';
    }
  }

  function renderBench(caseId) {
    activeCaseId = cases[caseId] ? caseId : 'sandals';
    const current = cases[activeCaseId];

    if (caseTabsEl) {
      caseTabsEl.replaceChildren();
      caseOrder.forEach((id) => {
        const c = cases[id];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.case = id;
        btn.setAttribute('aria-pressed', String(id === activeCaseId));
        btn.textContent = (solvedCases.has(id) ? '✓ ' : '') + c.tab;
        btn.addEventListener('click', () => renderBench(id));
        caseTabsEl.appendChild(btn);
      });
    }

    if (caseBriefEl) {
      caseBriefEl.replaceChildren();
      const h = document.createElement('h4');
      h.textContent = current.title;
      const p = document.createElement('p');
      p.textContent = current.condition;
      caseBriefEl.append(h, p);
    }

    if (caseChoicesEl) {
      caseChoicesEl.replaceChildren();
      current.choices.forEach((ch) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.cons = ch.id;
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = ch.label;
        btn.addEventListener('click', () => {
          caseChoicesEl.querySelectorAll('button').forEach((b) => {
            b.setAttribute('aria-pressed', String(b === btn));
          });
          if (ch.ok) solvedCases.add(activeCaseId);
          updateScore();
          if (caseFbEl) {
            caseFbEl.textContent = ch.fb;
            caseFbEl.className = 'tut-feedback ' + (ch.ok ? 'is-ok' : 'is-warn');
          }
          // Refresh tab checkmarks without losing focus
          if (caseTabsEl) {
            caseTabsEl.querySelectorAll('button').forEach((tb) => {
              const id = tb.dataset.case;
              tb.textContent = (solvedCases.has(id) ? '✓ ' : '') + cases[id].tab;
            });
          }
        });
        caseChoicesEl.appendChild(btn);
      });
    }

    if (caseFbEl) {
      caseFbEl.textContent = solvedCases.has(activeCaseId)
        ? 'Solved: you can review the options or pick another artifact case above.'
        : 'Choose the conservation procedure Alfred Lucas’s lab would approve.';
      caseFbEl.className = 'tut-feedback';
    }
    updateScore();
  }

  if (caseTabsEl && caseChoicesEl) {
    renderBench('sandals');
  }
})();
