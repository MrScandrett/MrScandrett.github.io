(() => {
  'use strict';

  const studio = document.getElementById('studio-section');
  const preview = document.getElementById('preview-stage');
  if (!studio || !preview) return;

  const status = studio.querySelector('.th-project-status');
  const fileInput = studio.querySelector('[data-project-file]');
  const action = name => studio.querySelector('[data-action="' + name + '"]');
  const copyFields = [...studio.querySelectorAll('[data-copy]')];
  const settings = [...studio.querySelectorAll('[data-setting]')];
  const tabs = [...studio.querySelectorAll('.th-tablist [role="tab"]')];
  const panels = [...studio.querySelectorAll('.th-tabpanel[role="tabpanel"]')];
  const presetSelect = document.getElementById('template-preset');
  const accentPicker = document.getElementById('accent-picker');
  const surfaceSelect = document.getElementById('surface-select');
  const previewFields = Object.fromEntries(copyFields.map(field => [
    field.dataset.copy, document.getElementById('pv-' + field.dataset.copy)
  ]));

  const storageKey = 'classroomos:typography-project:v1';
  const version = 1;

  const SURFACES = {
    paper: { paper: '#ffffff', title: '#0f172a', deck: '#334155', body: '#1e293b', muted: '#475569', accent: '#4338ca' },
    warm: { paper: '#faf6ee', title: '#1c1917', deck: '#44403c', body: '#292524', muted: '#57534e', accent: '#9a3412' },
    newsprint: { paper: '#f0eee6', title: '#111827', deck: '#374151', body: '#1f2937', muted: '#4b5563', accent: '#1d4ed8' },
    slate: { paper: '#0f172a', title: '#f8fafc', deck: '#cbd5e1', body: '#e2e8f0', muted: '#94a3b8', accent: '#818cf8' },
    forest: { paper: '#102a22', title: '#f0fdf4', deck: '#bbf7d0', body: '#dcfce7', muted: '#86efac', accent: '#fbbf24' },
    washed: { paper: '#e2e8f0', title: '#94a3b8', deck: '#94a3b8', body: '#94a3b8', muted: '#a1aab8', accent: '#94a3b8' }
  };

  const PAIRING_FACES = {
    editorial: {
      display: '"Fraunces", Georgia, "Times New Roman", serif',
      body: '"DM Sans", "IBM Plex Sans", Arial, sans-serif'
    },
    sans: {
      display: '"DM Sans", "IBM Plex Sans", Arial, sans-serif',
      body: '"DM Sans", "IBM Plex Sans", Arial, sans-serif'
    },
    mono: {
      display: '"JetBrains Mono", "Courier New", monospace',
      body: '"DM Sans", "IBM Plex Sans", Arial, sans-serif'
    },
    classic: {
      display: '"Reader Literata", Georgia, serif',
      body: '"Reader Literata", Georgia, serif'
    },
    museum: {
      display: '"Reader Cinzel", Georgia, serif',
      body: '"Reader Atkinson", Arial, sans-serif'
    },
    humanist: {
      display: '"Reader Fell", Georgia, serif',
      body: '"Reader Lexend", Arial, sans-serif'
    }
  };

  const sampleCopy = Object.fromEntries(Object.entries(previewFields).map(([key, node]) => [
    key, node.textContent.trim()
  ]));

  const defaultSettings = Object.fromEntries(settings.map(field => [
    field.dataset.setting, field.type === 'checkbox' ? field.checked : field.value
  ]));

  const TEMPLATES = {
    editorial: {
      copy: { ...sampleCopy },
      settings: { ...defaultSettings }
    },
    flyer: {
      copy: {
        kicker: 'Friday · 4:00 PM · Main Auditorium',
        title: 'Annual Science Fair 2026',
        deck: 'Student engineering prototypes, live chemistry demonstrations, and community awards.',
        subhead: 'Registration & Poster Setup',
        body: 'All middle school presenters must check in at the south atrium before Thursday at 3:30 PM. Bring your tri-fold poster board, lab notebook, and any safety gear required for your station.',
        caption: 'Open to all families · Admission free · Hosted by STEAM Lab'
      },
      settings: {
        ...defaultSettings,
        pairing: 'sans',
        scale: '1.333',
        weight: '800',
        baseSize: '16',
        leading: '1.45',
        titleTracking: '-0.03',
        tracking: '0',
        measure: '54',
        surface: 'paper',
        align: 'editorial',
        accent: '#4338ca',
        titleLeading: '1.05',
        rhythm: '1.0',
        kickerCaps: true
      }
    },
    placard: {
      copy: {
        kicker: 'Gallery II · Case 04 · Movable Type',
        title: 'Gutenberg Press Specimen, c. 1455',
        deck: 'Cast lead-tin-antimony movable letterforms arranged in a wooden composing stick.',
        subhead: 'How Ink Met Dampened Rag Paper',
        body: 'Each letter was cast in a hand mold so its body height matched every neighboring character on the line. Printers tightened margins with wooden wedges to achieve crisp, repeatable impressions across hundreds of sheets.',
        caption: 'Permanent Collection · Please examine without touching glass.'
      },
      settings: {
        ...defaultSettings,
        pairing: 'museum',
        scale: '1.250',
        weight: '700',
        baseSize: '16',
        leading: '1.55',
        titleTracking: '0.02',
        tracking: '0',
        measure: '52',
        surface: 'warm',
        align: 'left',
        accent: '#9a3412',
        titleLeading: '1.15',
        rhythm: '1.1',
        kickerCaps: true
      }
    },
    fieldguide: {
      copy: {
        kicker: 'Field Spec · Plate 18 · Pacific Tidepool',
        title: 'Ochre Sea Star (Pisaster ochraceus)',
        deck: 'Keystone intertidal predator found along wave-swept rocky headlands.',
        subhead: 'Identification Notes',
        body: 'Five stout arms radiate from a central disc speckled with white ossicles arranged in a net-like pattern. Color varies from deep violet to burnt orange depending on diet and sun exposure.',
        caption: 'Elevation: Mid-to-low intertidal · Avg. radius: 14 cm · Status: Monitored'
      },
      settings: {
        ...defaultSettings,
        pairing: 'mono',
        scale: '1.250',
        weight: '600',
        baseSize: '15',
        leading: '1.55',
        titleTracking: '-0.02',
        tracking: '0',
        measure: '58',
        surface: 'forest',
        align: 'editorial',
        accent: '#fbbf24',
        titleLeading: '1.15',
        rhythm: '1.0',
        kickerCaps: true
      }
    },
    noise: {
      copy: {
        kicker: 'ANNUAL SCIENCE FAIR 2026 JOIN US IN THE AUDITORIUM',
        title: 'ALL STUDENTS REGISTER BEFORE THURSDAY FOR PRIZES',
        deck: 'BRING POSTER BOARDS AND SCIENTIFIC NOTEBOOKS TO THE MAIN HALL AT FOUR PM SHARP.',
        subhead: 'JUDGING RUBRIC AND LAB SAFETY RULES',
        body: 'EXPERIMENTS MUST INCLUDE A HYPOTHESIS DATA TABLE AND CONCLUSION PARAGRAPH NO OPEN FLAMES ARE PERMITTED IN THE MAIN GYMNASIUM TABLES ARE ASSIGNED ALPHABETICALLY BY LAST NAME ON FRIDAY MORNING.',
        caption: 'CONTACT THE SCIENCE OFFICE FOR EXTRA EXTENSION CORDS OR DISPLAY STANDS.'
      },
      settings: {
        ...defaultSettings,
        pairing: 'sans',
        scale: '1.000',
        weight: '400',
        baseSize: '15',
        leading: '1.15',
        titleTracking: '0',
        tracking: '1',
        measure: '78',
        surface: 'newsprint',
        align: 'left',
        accent: '#4b5563',
        titleLeading: '1.35',
        rhythm: '0.6',
        kickerCaps: false,
        guide: true
      }
    }
  };

  const ANATOMY_TERMS = {
    'cap-height': {
      title: 'Cap height',
      desc: 'The height of a flat capital letter (like T or H) above the baseline. Larger cap-to-body ratios let headlines command the eye immediately.'
    },
    'x-height': {
      title: 'x-height',
      desc: 'The height of lowercase letters such as x, a, and e. Fonts with a generous x-height stay legible at small sizes like captions and labels.'
    },
    baseline: {
      title: 'Baseline',
      desc: 'The invisible horizontal floor on which most characters rest. Turn on Grid & specs in the Studio to reveal the rhythmic baseline grid.'
    },
    ascender: {
      title: 'Ascender',
      desc: 'The upward stroke of a lowercase letter (b, d, h, k, l) rising above the x-height—often slightly taller than the cap height.'
    },
    descender: {
      title: 'Descender',
      desc: 'The downward stroke of letters like g, j, p, q, and y dropping below the baseline. Tight line height causes ascenders and descenders to collide.'
    },
    counter: {
      title: 'Counter',
      desc: 'The enclosed or partially enclosed negative space inside letters like o, p, a, and e. Open counters prevent letters from blurring together at small sizes.'
    },
    serif: {
      title: 'Serif',
      desc: 'The small finishing stroke at the end of a main letter stem. Serifs guide the eye horizontally across long editorial paragraphs.'
    },
    leading: {
      title: 'Leading (line height)',
      desc: 'The vertical distance from one baseline to the next. Aim for 1.40–1.65 for body copy, and tighter 1.05–1.20 for bold display headlines.'
    },
    tracking: {
      title: 'Tracking (letter spacing)',
      desc: 'Uniform spacing added or removed across a range of characters. Slightly tighten large headlines (-0.02 em) and widen small uppercase kickers.'
    },
    measure: {
      title: 'Measure (line width)',
      desc: 'The horizontal width of a text block measured in characters (ch). Keeping prose between 45 and 75 ch prevents reader fatigue.'
    }
  };

  const CHALLENGES = {
    flyer: {
      title: 'Rescue the Event Flyer',
      preset: 'noise',
      criteria: {
        scale: s => Number(s.scale) >= 1.25,
        weight: s => Number(s.weight) >= 700,
        leading: s => Number(s.leading) >= 1.35,
        measure: s => Number(s.measure) <= 64
      }
    },
    longread: {
      title: 'Tune a Long-Form Essay',
      starter: {
        copy: { ...sampleCopy },
        settings: {
          ...defaultSettings,
          pairing: 'editorial',
          scale: '1.000',
          weight: '600',
          baseSize: '16',
          leading: '1.1',
          measure: '78',
          rhythm: '0.6',
          surface: 'paper'
        }
      },
      criteria: {
        measure: s => Number(s.measure) >= 50 && Number(s.measure) <= 66,
        leading: s => Number(s.leading) >= 1.45 && Number(s.leading) <= 1.75,
        scale: s => Number(s.scale) >= 1.2 && Number(s.scale) <= 1.333,
        rhythm: s => Number(s.rhythm) >= 1.0
      }
    },
    placard: {
      title: 'Museum Gallery Placard',
      starter: {
        copy: { ...TEMPLATES.placard.copy },
        settings: {
          ...defaultSettings,
          pairing: 'sans',
          scale: '1.125',
          weight: '500',
          baseSize: '16',
          leading: '1.5',
          measure: '72',
          surface: 'washed',
          accent: '#94a3b8'
        }
      },
      criteria: {
        contrast: (_s, stats) => stats.bodyContrast >= 7.0,
        pairing: s => s.pairing === 'museum' || s.pairing === 'classic' || s.pairing === 'humanist',
        scale: s => Number(s.scale) >= 1.25,
        measure: s => Number(s.measure) <= 58
      }
    }
  };

  let previous = null;
  let revision = 0;
  let selectedTier = null;
  let activeChallengeId = null;

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(clean)) return [15, 23, 42];
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function luminance(rgb) {
    const ch = rgb.map(v => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrastRatio(hexA, hexB) {
    const l1 = luminance(hexToRgb(hexA));
    const l2 = luminance(hexToRgb(hexB));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function activateTab(tab) {
    const targetId = tab.getAttribute('aria-controls');
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(p => { p.hidden = p.id !== targetId; });
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      activateTab(next);
      next.focus();
    });
  });

  function readControls() {
    return {
      version,
      copy: Object.fromEntries(copyFields.map(field => [field.dataset.copy, field.value])),
      settings: Object.fromEntries(settings.map(field => [
        field.dataset.setting, field.type === 'checkbox' ? field.checked : field.value
      ]))
    };
  }

  function readProject(data) {
    if (data?.version !== version) throw new Error('Unsupported project version');
    for (const field of copyFields) {
      const key = field.dataset.copy;
      const value = data.copy?.[key];
      if ((key === 'subhead' || key === 'caption') && value === undefined) continue;
      if (typeof value !== 'string' || value.length > field.maxLength ||
          (field.tagName === 'INPUT' && /[\r\n]/.test(value))) {
        throw new Error('Invalid copy');
      }
    }
    const optionalSettings = new Set([
      'measure', 'squint', 'grid', 'baseSize', 'titleTracking',
      'surface', 'align', 'accent', 'titleLeading', 'rhythm', 'kickerCaps'
    ]);
    for (const field of settings) {
      const key = field.dataset.setting;
      const value = data.settings?.[key];
      if (optionalSettings.has(key) && value === undefined) continue;
      if (field.type === 'checkbox') {
        if (typeof value !== 'boolean') throw new Error('Invalid checkbox setting');
      } else if (field.type === 'color') {
        if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw new Error('Invalid color setting');
      } else if (field.type === 'range') {
        const number = Number(value);
        const steps = (number - Number(field.min)) / Number(field.step);
        if (typeof value !== 'string' || !value.trim() || !Number.isFinite(number) ||
            number < Number(field.min) || number > Number(field.max) || Math.abs(steps - Math.round(steps)) > 1e-6) {
          throw new Error('Invalid range setting');
        }
      } else if (![...field.options].some(option => option.value === value)) {
        throw new Error('Invalid select setting');
      }
    }
    return data;
  }

  function setPillState(el, state, text) {
    if (!el) return;
    el.textContent = text;
    el.classList.remove('is-good', 'is-warn', 'is-fail');
    if (state) el.classList.add('is-good' === state || state === 'is-warn' || state === 'is-fail' ? state : 'is-' + state);
  }

  function evaluateChallenges(projectSettings, stats) {
    for (const [id, challenge] of Object.entries(CHALLENGES)) {
      const card = document.querySelector('[data-challenge="' + id + '"]');
      if (!card) continue;
      let met = 0;
      const total = Object.keys(challenge.criteria).length;
      for (const [critKey, testFn] of Object.entries(challenge.criteria)) {
        const ok = Boolean(testFn(projectSettings, stats));
        if (ok) met++;
        const li = card.querySelector('[data-criterion="' + critKey + '"]');
        if (li) li.classList.toggle('is-met', ok);
      }
      const badge = card.querySelector('[data-challenge-badge="' + id + '"]');
      if (badge) {
        badge.textContent = met + '/' + total;
        badge.classList.toggle('is-done', met === total);
      }
      card.classList.toggle('is-active', activeChallengeId === id);
      card.classList.toggle('is-complete', met === total);

      if (activeChallengeId === id) {
        const bar = document.getElementById('studio-challenge-bar');
        const nameEl = document.getElementById('studio-challenge-name');
        const progEl = document.getElementById('studio-challenge-progress');
        if (bar && nameEl && progEl) {
          bar.hidden = false;
          bar.classList.toggle('is-complete', met === total);
          nameEl.textContent = met === total
            ? 'Challenge complete: ' + challenge.title + '!'
            : 'Challenge: ' + challenge.title;
          progEl.textContent = met + '/' + total;
        }
      }
    }
  }

  function render(project) {
    const s = project.settings;
    const base = Number(s.baseSize || 16);
    const ratio = Number(s.scale || 1.25);
    const h3 = base * ratio;
    const h2 = h3 * ratio;
    const h1 = h2 * ratio;
    const captionSize = base / ratio;
    const kickerSize = base * 0.78;
    const weight = Number(s.weight || 700);
    const leading = Number(s.leading || 1.5);
    const titleLeading = Number(s.titleLeading || 1.15);
    const measureCh = Number(s.measure || 60);
    const rhythm = Number(s.rhythm || 1.0);
    const surfaceKey = s.surface && SURFACES[s.surface] ? s.surface : 'paper';
    const palette = SURFACES[surfaceKey];
    const accentHex = s.accent || palette.accent;
    const bodyContrast = contrastRatio(palette.paper, palette.body);
    const titleContrast = contrastRatio(palette.paper, palette.title);

    preview.dataset.pairing = s.pairing || 'editorial';
    preview.dataset.surface = surfaceKey;
    preview.dataset.align = s.align || 'left';
    preview.style.setProperty('--th-base-size', base.toFixed(2) + 'px');
    preview.style.setProperty('--th-title-size', h1.toFixed(2) + 'px');
    preview.style.setProperty('--th-title-weight', String(weight));
    preview.style.setProperty('--th-title-leading', titleLeading.toFixed(2));
    preview.style.setProperty('--th-title-tracking', (s.titleTracking ?? '-0.02') + 'em');
    preview.style.setProperty('--th-subhead-size', h2.toFixed(2) + 'px');
    preview.style.setProperty('--th-deck-size', h3.toFixed(2) + 'px');
    preview.style.setProperty('--th-deck-leading', (leading * 0.95).toFixed(3));
    preview.style.setProperty('--th-body-leading', leading.toFixed(2));
    preview.style.setProperty('--th-body-tracking', (s.tracking ?? '0') + 'px');
    preview.style.setProperty('--th-caption-size', captionSize.toFixed(2) + 'px');
    preview.style.setProperty('--th-measure', measureCh + 'ch');
    preview.style.setProperty('--th-rhythm', rhythm.toFixed(1));
    preview.style.setProperty('--th-baseline-px', (base * leading).toFixed(2) + 'px');
    preview.style.setProperty('--th-accent-color', accentHex);
    preview.style.setProperty('--th-kicker-transform', s.kickerCaps ? 'uppercase' : 'none');
    preview.style.setProperty('--th-kicker-tracking', s.kickerCaps ? '0.1em' : '0.02em');
    preview.classList.toggle('show-heat', Boolean(s.guide));
    preview.classList.toggle('is-squint', Boolean(s.squint));
    preview.classList.toggle('show-grid', Boolean(s.grid));

    const tierSizes = {
      kicker: kickerSize,
      title: h1,
      deck: h3,
      subhead: h2,
      body: base,
      caption: captionSize
    };
    const tierWeights = {
      kicker: 700,
      title: weight,
      deck: 500,
      subhead: weight,
      body: 400,
      caption: 500
    };
    const tierInks = {
      kicker: accentHex,
      title: palette.title,
      deck: palette.deck,
      subhead: palette.title,
      body: palette.body,
      caption: palette.muted
    };
    const tierLabels = {
      kicker: 'Kicker',
      title: 'H1 · r³',
      deck: 'Deck · r¹',
      subhead: 'H2 · r²',
      body: 'Body · r⁰',
      caption: 'Caption · r⁻¹'
    };

    const visibleItems = [];
    const tierOrder = ['kicker', 'title', 'deck', 'subhead', 'body', 'caption'];
    tierOrder.forEach((key, posIndex) => {
      const node = previewFields[key];
      const text = project.copy[key] || '';
      node.textContent = text;
      const anchor = node.parentElement;
      const hidden = !text.trim();
      anchor.hidden = hidden;
      if (hidden) {
        anchor.classList.remove('is-selected');
        if (selectedTier === key) selectedTier = null;
        return;
      }

      const specEl = anchor.querySelector('.th-spec-tag');
      if (specEl) {
        specEl.textContent = tierLabels[key] + ' · ' + tierSizes[key].toFixed(1) + 'px · w' + tierWeights[key];
      }

      const sizeScore = tierSizes[key];
      const weightBoost = 1 + (tierWeights[key] - 400) / 700;
      const inkContrast = Math.min(contrastRatio(tierInks[key], palette.paper), 12) / 12;
      const capAccentBoost = key === 'kicker' && s.kickerCaps ? 1.15 : 1.0;
      const topTieBreaker = 1 + (tierOrder.length - posIndex) * 0.015;
      const salience = sizeScore * weightBoost * (0.45 + 0.55 * inkContrast) * capAccentBoost * topTieBreaker;

      visibleItems.push({ key, anchor, salience });
    });

    preview.querySelector('.th-empty-preview').hidden = visibleItems.length > 0;
    action('export').disabled = visibleItems.length === 0;

    // Rank by visual salience and flag ties within 8%
    const ranked = [...visibleItems].sort((a, b) => b.salience - a.salience);
    let tieCount = 0;
    ranked.forEach((item, idx) => {
      const prev = ranked[idx - 1];
      const next = ranked[idx + 1];
      const tiedWithPrev = prev && Math.abs(prev.salience - item.salience) / prev.salience < 0.08;
      const tiedWithNext = next && Math.abs(item.salience - next.salience) / item.salience < 0.08;
      const isTie = Boolean(tiedWithPrev || tiedWithNext);
      if (isTie) tieCount++;
      const badge = item.anchor.querySelector('.eye-rank');
      if (badge) {
        badge.textContent = isTie ? `${idx + 1}≈` : String(idx + 1);
        badge.classList.toggle('is-tie', isTie);
      }
    });

    // Update slider readouts
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    setText('base-val', base + ' px');
    setText('leading-val', leading.toFixed(2));
    setText('title-tracking-val', Number(s.titleTracking ?? -0.02).toFixed(2) + ' em');
    setText('tracking-val', (s.tracking ?? 0) + ' px');
    const hint = measureCh < 45 ? 'narrow' : measureCh <= 75 ? 'comfortable' : 'wide';
    setText('measure-val', `${measureCh} ch · ${hint}`);
    setText('measure-guide-label', `${measureCh} ch`);
    setText('title-leading-val', titleLeading.toFixed(2));
    setText('rhythm-val', rhythm.toFixed(1) + '×');

    // Update Modular Scale Ladder
    const faces = PAIRING_FACES[preview.dataset.pairing] || PAIRING_FACES.editorial;
    const scaleRows = [
      { key: 'h1', px: h1, face: faces.display, weight },
      { key: 'h2', px: h2, face: faces.display, weight },
      { key: 'h3', px: h3, face: faces.body, weight: 500 },
      { key: 'body', px: base, face: faces.body, weight: 400 },
      { key: 'caption', px: captionSize, face: faces.body, weight: 500 }
    ];
    const maxPx = Math.max(h1, 20);
    for (const row of scaleRows) {
      setText('scale-' + row.key, row.px.toFixed(2) + ' px');
      const bar = document.getElementById('bar-' + row.key);
      if (bar) bar.style.width = Math.max(12, Math.round((row.px / maxPx) * 100)) + '%';
      const spec = document.getElementById('specimen-' + row.key);
      if (spec) {
        spec.style.fontFamily = row.face;
        spec.style.fontWeight = String(row.weight);
        spec.style.fontSize = Math.min(28, Math.max(11.5, row.px * 0.72)).toFixed(1) + 'px';
      }
    }
    document.querySelectorAll('[data-apply-scale]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.applyScale === String(s.scale)));
    });

    // Diagnostic Pills
    const h1ToBody = h1 / base;
    setPillState(
      document.getElementById('metric-ratio'),
      h1ToBody >= 1.7 ? 'good' : h1ToBody >= 1.3 ? 'warn' : 'fail',
      `H1:Body ${h1ToBody.toFixed(2)}×`
    );
    setPillState(
      document.getElementById('metric-measure'),
      measureCh >= 45 && measureCh <= 75 ? 'good' : 'warn',
      `${measureCh} ch · ${measureCh < 45 ? 'Narrow' : measureCh <= 75 ? 'Ideal' : 'Wide'}`
    );
    setPillState(
      document.getElementById('metric-leading'),
      leading >= 1.4 && leading <= 1.7 ? 'good' : leading >= 1.25 ? 'warn' : 'fail',
      `${leading.toFixed(2)} leading`
    );
    const contrastGrade = bodyContrast >= 7 ? 'AAA' : bodyContrast >= 4.5 ? 'AA' : 'Fail';
    setPillState(
      document.getElementById('metric-contrast'),
      bodyContrast >= 7 ? 'good' : bodyContrast >= 4.5 ? 'warn' : 'fail',
      `${bodyContrast.toFixed(1)}:1 · ${contrastGrade}`
    );

    const verdictEl = document.getElementById('metric-verdict');
    if (verdictEl) {
      if (selectedTier) {
        verdictEl.textContent = `Inspecting ${tierLabels[selectedTier]}: ${tierSizes[selectedTier].toFixed(1)}px · weight ${tierWeights[selectedTier]} · double-click to edit.`;
      } else if (bodyContrast < 4.5 || titleContrast < 3) {
        verdictEl.textContent = 'Low ink contrast — switch surface or darken ink above 4.5:1.';
      } else if (h1ToBody < 1.3 || tieCount >= 3) {
        verdictEl.textContent = 'Flat hierarchy — elements compete for attention (raise scale or weight).';
      } else if (leading < 1.25) {
        verdictEl.textContent = 'Cramped leading — open body line height toward 1.45–1.60.';
      } else if (measureCh > 75) {
        verdictEl.textContent = 'Long measure — narrow line width below 75 ch for easier eye return.';
      } else if (ranked[0]?.key === 'title') {
        verdictEl.textContent = 'Clear hierarchy — headline leads decisively.';
      } else {
        verdictEl.textContent = 'Tune scale or weight so the headline anchors the page first.';
      }
    }

    evaluateChallenges(s, { bodyContrast, titleContrast, h1ToBody, tieCount });
  }

  function apply(project) {
    for (const field of copyFields) {
      const val = project.copy[field.dataset.copy];
      field.value = val !== undefined ? val : (sampleCopy[field.dataset.copy] || '');
    }
    for (const field of settings) {
      const key = field.dataset.setting;
      let value = project.settings[key];
      if (value === undefined) value = defaultSettings[key];
      if (field.type === 'checkbox') field.checked = Boolean(value);
      else field.value = value;
    }
    render(readControls());
  }

  function autosave(project) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(project));
      return true;
    } catch {
      announce('Browser autosave is unavailable. Download a project file to keep editing later.');
      return false;
    }
  }

  function announce(message) {
    if (status && status.textContent !== message) status.textContent = message;
  }

  function replace(project, message) {
    previous = readControls();
    action('restore').hidden = false;
    revision++;
    apply(project);
    if (autosave(readControls())) announce(message);
  }

  for (const field of [...copyFields, ...settings]) {
    field.addEventListener('input', () => {
      if (field === surfaceSelect && accentPicker && SURFACES[surfaceSelect.value]) {
        accentPicker.value = SURFACES[surfaceSelect.value].accent;
      }
      revision++;
      const project = readControls();
      render(project);
      if (autosave(project)) announce('Draft saved in this browser.');
    });
  }

  if (presetSelect) {
    presetSelect.addEventListener('change', () => {
      const template = TEMPLATES[presetSelect.value];
      if (!template) return;
      activeChallengeId = null;
      const bar = document.getElementById('studio-challenge-bar');
      if (bar) bar.hidden = true;
      replace(template, `Loaded "${presetSelect.options[presetSelect.selectedIndex].text}" template.`);
    });
  }

  // Click-to-inspect on preview canvas
  preview.querySelectorAll('.eye-anchor').forEach(anchor => {
    anchor.addEventListener('click', () => {
      const tier = anchor.dataset.tier;
      selectedTier = selectedTier === tier ? null : tier;
      preview.querySelectorAll('.eye-anchor').forEach(a => a.classList.toggle('is-selected', a.dataset.tier === selectedTier));
      render(readControls());
    });
    anchor.addEventListener('dblclick', () => {
      const tier = anchor.dataset.tier;
      const copyTab = tabs.find(t => t.getAttribute('aria-controls') === 'th-tab-copy');
      const input = document.getElementById('copy-' + tier);
      if (copyTab && input) {
        activateTab(copyTab);
        input.focus();
      }
    });
  });

  action('new').addEventListener('click', () => {
    activeChallengeId = null;
    const bar = document.getElementById('studio-challenge-bar');
    if (bar) bar.hidden = true;
    const copy = Object.fromEntries(copyFields.map(field => [field.dataset.copy, '']));
    replace({ copy, settings: defaultSettings }, 'Blank project ready. Restore brings back your last project.');
    const copyTab = tabs.find(t => t.getAttribute('aria-controls') === 'th-tab-copy');
    if (copyTab) activateTab(copyTab);
    document.getElementById('copy-title').focus();
  });

  action('sample').addEventListener('click', () => {
    activeChallengeId = null;
    const bar = document.getElementById('studio-challenge-bar');
    if (bar) bar.hidden = true;
    if (presetSelect) presetSelect.value = 'editorial';
    replace({ copy: sampleCopy, settings: defaultSettings }, 'Sample loaded. Restore brings back your last project.');
  });

  action('restore').addEventListener('click', () => replace(previous, 'Previous draft restored.'));

  action('open').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    const openedAt = revision;
    try {
      if (file.size > 64_000) throw new Error('Project file too large');
      const project = readProject(JSON.parse(await file.text()));
      if (revision !== openedAt) {
        announce('The draft changed while the file was opening. Open it again to replace the draft.');
        return;
      }
      activeChallengeId = null;
      const bar = document.getElementById('studio-challenge-bar');
      if (bar) bar.hidden = true;
      replace(project, 'Project opened. Restore brings back your last project.');
    } catch {
      announce('Could not open that file. Choose a valid Typography Hierarchy Studio project.');
    }
  });

  function download(suffix, data, type) {
    const name = previewFields.title.textContent.trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '') || 'typography-project';
    const url = URL.createObjectURL(new Blob([data], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name + suffix;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  action('save').addEventListener('click', () => {
    download('.typography.json', JSON.stringify(readControls(), null, 2), 'application/json');
    announce('Editable project downloaded.');
  });

  action('export').addEventListener('click', () => {
    const doc = document.implementation.createHTMLDocument(previewFields.title.textContent.trim() || 'Typography project');
    doc.documentElement.lang = 'en';
    const charset = doc.createElement('meta');
    charset.setAttribute('charset', 'utf-8');
    const viewport = doc.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    const surfaceKey = preview.dataset.surface || 'paper';
    const paperColor = (SURFACES[surfaceKey] || SURFACES.paper).paper;
    const style = doc.createElement('style');
    style.textContent = document.getElementById('typography-artwork-css').textContent + `
      body { margin: 0; background: ${paperColor}; }
      .th-artwork { box-sizing: border-box; max-width: 48rem; margin: 0 auto; padding: clamp(1.25rem, 5vw, 3rem); min-height: 100vh; }
    `;
    doc.head.prepend(charset, viewport);
    doc.head.append(style);
    const artwork = doc.createElement('main');
    artwork.className = 'th-artwork';
    artwork.dataset.pairing = preview.dataset.pairing;
    artwork.dataset.surface = surfaceKey;
    artwork.dataset.align = preview.dataset.align || 'left';
    artwork.style.cssText = preview.style.cssText;
    const tagFor = { kicker: 'p', title: 'h1', deck: 'p', subhead: 'h2', body: 'p', caption: 'p' };
    for (const [key, source] of Object.entries(previewFields)) {
      if (source.parentElement.hidden) continue;
      const node = doc.createElement(tagFor[key] || 'p');
      node.className = source.className;
      node.textContent = source.textContent;
      artwork.append(node);
    }
    doc.body.append(artwork);
    download('.html', '<!doctype html>\n' + doc.documentElement.outerHTML, 'text/html;charset=utf-8');
    announce('Standalone HTML downloaded.');
  });

  const copyCssBtn = action('copy-css');
  if (copyCssBtn) {
    copyCssBtn.addEventListener('click', async () => {
      const s = readControls().settings;
      const faces = PAIRING_FACES[s.pairing] || PAIRING_FACES.editorial;
      const base = Number(s.baseSize || 16);
      const ratio = Number(s.scale || 1.25);
      const cssText = [
        ':root {',
        `  --font-display: ${faces.display};`,
        `  --font-body: ${faces.body};`,
        `  --type-base: ${base}px;`,
        `  --type-scale: ${ratio};`,
        `  --type-h1: ${(base * ratio * ratio * ratio).toFixed(2)}px;`,
        `  --type-h2: ${(base * ratio * ratio).toFixed(2)}px;`,
        `  --type-h3: ${(base * ratio).toFixed(2)}px;`,
        `  --type-caption: ${(base / ratio).toFixed(2)}px;`,
        `  --type-leading: ${s.leading};`,
        `  --type-measure: ${s.measure}ch;`,
        '}'
      ].join('\n');
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(cssText);
        } else {
          const area = document.createElement('textarea');
          area.value = cssText;
          document.body.append(area);
          area.select();
          document.execCommand('copy');
          area.remove();
        }
        announce('CSS scale tokens copied to clipboard.');
      } catch {
        announce('Could not access clipboard automatically.');
      }
    });
  }

  const printBtn = action('print');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  // Interactive Anatomy Explorer
  const anatomyDetail = document.getElementById('anatomy-detail');
  const anatomyButtons = [...document.querySelectorAll('[data-anatomy-term]')];
  const anatomyGroups = [...document.querySelectorAll('[data-anatomy-group]')];

  function selectAnatomyTerm(term) {
    const info = ANATOMY_TERMS[term];
    if (!info) return;
    anatomyButtons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.anatomyTerm === term)));
    anatomyGroups.forEach(g => g.classList.toggle('is-active', g.dataset.anatomyGroup === term));
    if (anatomyDetail) {
      anatomyDetail.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = info.title;
      anatomyDetail.append(strong, document.createTextNode(' — ' + info.desc));
    }
  }

  anatomyButtons.forEach(btn => {
    btn.addEventListener('click', () => selectAnatomyTerm(btn.dataset.anatomyTerm));
  });
  anatomyGroups.forEach(group => {
    group.addEventListener('click', () => selectAnatomyTerm(group.dataset.anatomyGroup));
  });

  // Lesson shortcut controls
  function scrollToStudio() {
    if (typeof studio.scrollIntoView === 'function') {
      studio.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  document.querySelectorAll('[data-apply-scale]').forEach(btn => {
    btn.addEventListener('click', () => {
      const scaleEl = document.getElementById('scale-select');
      if (!scaleEl) return;
      scaleEl.value = btn.dataset.applyScale;
      scaleEl.dispatchEvent(new Event('input', { bubbles: true }));
      announce(`Scale updated to ${btn.dataset.applyScale}.`);
    });
  });

  document.querySelectorAll('[data-apply-pairing]').forEach(btn => {
    btn.addEventListener('click', () => {
      const pairEl = document.getElementById('type-pairing');
      if (!pairEl) return;
      pairEl.value = btn.dataset.applyPairing;
      pairEl.dispatchEvent(new Event('input', { bubbles: true }));
      activateTab(tabs[0]);
      announce(`Pairing switched to ${pairEl.options[pairEl.selectedIndex].text}.`);
      scrollToStudio();
    });
  });

  document.querySelectorAll('[data-load-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.loadPreset;
      const tpl = TEMPLATES[key];
      if (!tpl) return;
      activeChallengeId = null;
      const bar = document.getElementById('studio-challenge-bar');
      if (bar) bar.hidden = true;
      if (presetSelect) presetSelect.value = key;
      replace(tpl, `Loaded "${key}" comparison into the Studio.`);
      scrollToStudio();
    });
  });

  // Guided Challenges
  document.querySelectorAll('[data-start-challenge]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.startChallenge;
      const challenge = CHALLENGES[id];
      if (!challenge) return;
      activeChallengeId = id;
      const starter = challenge.preset ? TEMPLATES[challenge.preset] : challenge.starter;
      if (presetSelect && challenge.preset) presetSelect.value = challenge.preset;
      replace(starter, `Challenge started: ${challenge.title}`);
      activateTab(tabs[0]);
      scrollToStudio();
    });
  });

  const exitChallengeBtn = document.getElementById('studio-challenge-exit');
  if (exitChallengeBtn) {
    exitChallengeBtn.addEventListener('click', () => {
      activeChallengeId = null;
      const bar = document.getElementById('studio-challenge-bar');
      if (bar) bar.hidden = true;
      render(readControls());
    });
  }

  // Expose pure/DOM helpers safely for automated verification
  window.TypographyHierarchyStudio = {
    contrastRatio,
    readProject,
    TEMPLATES,
    SURFACES
  };

  apply({ copy: sampleCopy, settings: defaultSettings });
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) apply(readProject(JSON.parse(saved)));
  } catch {
    announce('The browser draft could not be loaded. You can open a saved project file.');
  }
})();
