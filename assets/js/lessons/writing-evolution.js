(() => {
  'use strict';

  // From Ox Head to A: every interactive in the writing-evolution lesson.
  // Proto-Sinaitic, Phoenician and archaic Greek letters are drawn as simplified SVG strokes
  // (no font on school computers carries them). Egyptian signs use the local Noto font;
  // Hebrew, Arabic, Greek, Cyrillic, Chinese, Japanese and Korean use the system's fonts.

  const root = document.querySelector('.wr-page');
  if (!root) return;
  const $ = (id) => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === false || value == null) continue;
      if (key === 'class') el.className = value;
      else if (key === 'text') el.textContent = value;
      else el.setAttribute(key, value === true ? '' : value);
    }
    kids.flat().forEach((kid) => { if (kid != null) el.append(kid); });
    return el;
  }

  function strokeSvg(d, label, cls = 'wr-svg') {
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', cls);
    if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); }
    else svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
    return svg;
  }

  const shuffle = (list) => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  // --- 1. LETTER LINEAGES -----------------------------------------------------------------
  // ps = Proto-Sinaitic picture, ph = Phoenician, ag = archaic Greek (left-to-right form).
  // turn/flip describe how the Phoenician shape became the Greek one (degrees; mirror).
  const LETTERS = [
    { key: 'A', name: 'ʾālep', word: 'ox', hiero: '𓃾', hieroCode: 'F1, ox head', sound: 'a catch in the throat (glottal stop): a consonant',
      ps: 'M28 38 Q30 86 50 86 Q70 86 72 38 Q50 28 28 38 Z M28 38 Q12 30 16 12 M72 38 Q88 30 84 12 M42 56 l0 0 M58 56 l0 0',
      ph: 'M20 20 L76 50 L20 80 M58 14 L44 88', ag: 'M20 80 L50 24 L80 80 M14 42 L88 58', turn: -90,
      gr: 'Α α', la: 'A a', cousins: { Hebrew: 'א', Arabic: 'ا', Greek: 'Α', Cyrillic: 'А' },
      story: 'The ox head lay on its side in Phoenician. Greek has no throat-catch sound, so Greeks recycled ʾālep as the vowel a and turned it until the horns pointed down. Turn our A upside down and you can still see the horns.' },
    { key: 'B', name: 'bēt', word: 'house', hiero: '𓉐', hieroCode: 'O1, house plan', sound: 'b',
      ps: 'M18 22 H82 V82 H18 V60 M18 42 V22', ph: 'M66 88 V22 L32 34 L66 52', ag: 'M34 88 V22 L68 34 L34 52 L68 70 L34 88', flip: true,
      gr: 'Β β', la: 'B b', cousins: { Hebrew: 'ב', Arabic: 'ب', Greek: 'Β', Cyrillic: 'Б · В' },
      story: 'A floor plan of a house with a doorway became a closed loop on a stem. Greek writers flipped it when they switched to left-to-right writing and gave it a second bowl. Cyrillic made two letters from it: Б (b) and В (v).' },
    { key: 'C', name: 'gīml', word: 'throwing stick (perhaps camel)', hiero: '𓌙', hieroCode: 'T14, throwing stick', sound: 'g',
      ps: 'M24 84 Q28 36 76 20', ph: 'M36 86 L62 16 L80 40', ag: 'M72 18 L34 50 L72 82', turn: 0,
      gr: 'Γ γ', la: 'C c · G g', cousins: { Hebrew: 'ג', Arabic: 'ج', Greek: 'Γ', Cyrillic: 'Г' },
      story: 'Some Greek towns wrote gamma as a pointed <. The Etruscans, who taught the Romans, had no g sound, so the letter came to stand for k. That is why C can say “k”. Around 230 BCE Romans added a bar to C to make a new letter for g: G.' },
    { key: 'D', name: 'dālet', word: 'door', hiero: '𓉿', hieroCode: 'O31, door', sound: 'd',
      ps: 'M30 14 H70 V86 H30 Z M60 52 l0 0', ph: 'M68 16 L30 52 H68 Z M68 52 V88', ag: 'M50 18 L84 82 H16 Z', flip: true,
      gr: 'Δ δ', la: 'D d', cousins: { Hebrew: 'ד', Arabic: 'د', Greek: 'Δ', Cyrillic: 'Д' },
      story: 'A door became a little flag-shaped triangle. Greek stood the triangle up as delta, Δ. Romans rounded one side, and D was born. The word “delta” for a river mouth comes from the letter’s shape.' },
    { key: 'E', name: 'hē', word: 'person calling out, arms raised', hiero: '𓀠', hieroCode: 'A28, man with raised arms', sound: 'h',
      ps: 'M50 34 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M50 43 V66 M50 66 L36 90 M50 66 L64 90 M50 52 L28 30 L24 14 M50 52 L72 30 L76 14',
      ph: 'M70 14 V90 M70 18 H28 M70 42 H28 M70 66 H28', ag: 'M30 14 V90 M30 18 H72 M30 42 H72 M30 66 H72', flip: true,
      gr: 'Ε ε', la: 'E e', cousins: { Hebrew: 'ה', Arabic: 'ه', Greek: 'Ε', Cyrillic: 'Е · Э' },
      story: 'A person with raised arms shrank to a comb-like sign for h. Greeks, again short of vowels, made it e. Mirror it and trim the tail and you have E.' },
    { key: 'F', name: 'wāw', word: 'hook or peg', hiero: null, hieroCode: 'no agreed model', sound: 'w',
      ps: 'M50 88 V40 Q50 18 70 22 Q80 32 66 40', ph: 'M50 88 V42 M50 42 Q32 34 32 14 M50 42 Q68 34 68 14', ag: 'M36 14 V88 M36 16 H74 M36 46 H66', turn: 0,
      gr: 'Ϝ (digamma) · Υ υ', la: 'F f · U V W Y', cousins: { Hebrew: 'ו', Arabic: 'و', Greek: 'Ϝ · Υ', Cyrillic: 'У' },
      story: 'One peg, five modern letters. Greeks split wāw in two: digamma (Ϝ, a w sound) and upsilon (Υ, a vowel). Romans gave digamma the f sound: F. Upsilon became V, which later split into U and V, doubled into W, and returned to Latin from Greek as Y.' },
    { key: 'H', name: 'ḥēt', word: 'fence or courtyard', hiero: '𓉗', hieroCode: 'O6, enclosure', sound: 'a rough h (ḥ)',
      ps: 'M20 18 V86 M80 18 V86 M20 36 H80 M20 52 H80 M20 68 H80', ph: 'M30 14 V88 M70 14 V88 M30 36 H70 M30 60 H70', ag: 'M28 14 V86 M72 14 V86 M28 14 H72 M28 50 H72 M28 86 H72', turn: 0,
      gr: 'Η η', la: 'H h', cousins: { Hebrew: 'ח', Arabic: 'ح', Greek: 'Η', Cyrillic: 'И' },
      story: 'A fence became a ladder. Some Greeks used it for h, others for the long vowel ē. Rome borrowed the h use; Greek and then Cyrillic (И) kept the vowel.' },
    { key: 'I', name: 'yōd', word: 'arm and hand', hiero: '𓂝', hieroCode: 'D36, forearm', sound: 'y',
      ps: 'M14 74 L44 54 L76 54 M76 54 L88 40 M76 54 L90 62', ph: 'M30 24 H66 L36 56 H70 M58 24 L72 12', ag: 'M44 14 L60 36 L40 62 L58 88', turn: 0,
      gr: 'Ι ι', la: 'I i · J j', cousins: { Hebrew: 'י', Arabic: 'ي', Greek: 'Ι', Cyrillic: 'І · Й' },
      story: 'An arm became a zigzag and then a straight stroke: iota, the smallest letter (hence “not one iota”). J was only split off from I in the 1500s.' },
    { key: 'K', name: 'kap', word: 'palm of the hand', hiero: '𓂧', hieroCode: 'D46, hand', sound: 'k',
      ps: 'M50 90 V52 M50 52 L26 22 M50 52 L40 12 M50 52 L60 12 M50 52 L74 22', ph: 'M58 88 V44 M58 44 L30 16 M58 44 V14 M58 44 L82 18', ag: 'M32 14 V86 M74 14 L32 52 L74 86', flip: true,
      gr: 'Κ κ', la: 'K k', cousins: { Hebrew: 'כ', Arabic: 'ك', Greek: 'Κ', Cyrillic: 'К' },
      story: 'An open hand with fingers spread became a trident, then K. Latin hardly used K once C did the job, which is why English spells “cat” with a C.' },
    { key: 'L', name: 'lāmed', word: 'shepherd’s crook or ox goad', hiero: '𓋿', hieroCode: 'S39, crook', sound: 'l',
      ps: 'M44 86 V30 Q44 12 62 14 Q76 18 72 34', ph: 'M62 14 L40 66 L72 74', ag: 'M36 14 V82 H70', turn: 0,
      gr: 'Λ λ', la: 'L l', cousins: { Hebrew: 'ל', Arabic: 'ل', Greek: 'Λ', Cyrillic: 'Л' },
      story: 'Athens wrote lambda as Λ, but the Greek colonists in Italy wrote it like an L. Rome learned the western Greek alphabet, so we got L, not Λ.' },
    { key: 'M', name: 'mēm', word: 'water', hiero: '𓈖', hieroCode: 'N35, ripple of water', sound: 'm',
      ps: 'M8 48 L22 30 L36 48 L50 30 L64 48 L78 30 L92 48', ph: 'M14 36 L28 18 L42 36 L56 18 V88', ag: 'M86 36 L72 18 L58 36 L44 18 V88', flip: true,
      gr: 'Μ μ', la: 'M m', cousins: { Hebrew: 'מ', Arabic: 'م', Greek: 'Μ', Cyrillic: 'М' },
      story: 'Ripples of water kept their zigzag for 4,000 years. Look at M and you are still looking at waves.' },
    { key: 'N', name: 'nūn', word: 'snake (or fish)', hiero: '𓆓', hieroCode: 'I10, cobra', sound: 'n',
      ps: 'M14 70 Q28 40 44 58 Q60 78 74 48 Q80 34 90 38', ph: 'M40 16 L60 34 L56 88', ag: 'M28 86 V16 L70 74 V22', flip: true,
      gr: 'Ν ν', la: 'N n', cousins: { Hebrew: 'נ', Arabic: 'ن', Greek: 'Ν', Cyrillic: 'Н' },
      story: 'A snake became a lightning-bolt squiggle, then N. Cyrillic Н looks like our H but says n: same ancestor, different road.' },
    { key: 'O', name: 'ʿayin', word: 'eye', hiero: '𓁹', hieroCode: 'D4, eye', sound: 'a throat sound English does not have',
      ps: 'M10 50 Q50 18 90 50 Q50 82 10 50 Z M50 50 m-11 0 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0', ph: 'M50 50 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0', ag: 'M50 50 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0 M50 50 l0 0', turn: 0,
      gr: 'Ο ο · Ω ω', la: 'O o', cousins: { Hebrew: 'ע', Arabic: 'ع', Greek: 'Ο', Cyrillic: 'О' },
      story: 'An eye lost its pupil and became a circle. Greek had no use for the throat sound, so the eye became the vowel o. Later Greeks made a long-o letter, omega (Ω), from an opened-up O.' },
    { key: 'P', name: 'pē', word: 'mouth', hiero: '𓂋', hieroCode: 'D21, mouth', sound: 'p',
      ps: 'M14 46 Q50 22 86 46 Q50 72 14 46 Z', ph: 'M62 88 V40 Q60 18 36 24', ag: 'M34 88 V20 H66 V44', flip: true,
      gr: 'Π π', la: 'P p', cousins: { Hebrew: 'פ', Arabic: 'ف', Greek: 'Π', Cyrillic: 'П' },
      story: 'A mouth became a hook, then a gate: Greek Π. Romans closed the short leg into a loop, P, which happens to look like Greek rho (Ρ = r). Same shape, different letters.' },
    { key: 'Q', name: 'qōp', word: 'meaning uncertain', hiero: null, hieroCode: 'no agreed model', sound: 'a k made deep in the throat',
      ps: 'M50 88 V54 M50 34 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0', ph: 'M50 14 V88 M50 38 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0', ag: 'M50 88 V58 M50 34 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0', turn: 0,
      gr: 'Ϙ (koppa)', la: 'Q q', cousins: { Hebrew: 'ק', Arabic: 'ق', Greek: 'Ϙ', Cyrillic: 'Ҁ (as a numeral)' },
      story: 'A circle on a stick. Greek dropped koppa from spelling (it survived as the numeral 90), but the western Greek alphabet that reached Rome still had it, and the stick became Q’s tail.' },
    { key: 'R', name: 'rēš', word: 'head', hiero: '𓁶', hieroCode: 'D1, head in profile', sound: 'r',
      ps: 'M40 86 V64 M40 64 Q20 58 22 38 Q26 16 50 16 Q72 18 74 38 L82 48 L72 52 Q66 64 40 64', ph: 'M64 88 V16 L32 30 L64 46', ag: 'M36 88 V16 L68 30 L36 46', flip: true,
      gr: 'Ρ ρ', la: 'R r', cousins: { Hebrew: 'ר', Arabic: 'ر', Greek: 'Ρ', Cyrillic: 'Р' },
      story: 'A head in profile became a flag on a pole: Greek rho, Ρ. Rome already used that shape for P, so it added a leg to make R.' },
    { key: 'S', name: 'šīn', word: 'tooth (or bow)', hiero: null, hieroCode: 'no agreed model', sound: 'sh',
      ps: 'M14 34 Q24 78 36 50 Q50 20 64 50 Q76 78 86 34', ph: 'M14 24 L32 76 L50 40 L68 76 L86 24', ag: 'M72 14 L30 32 L68 50 L30 68 L72 86', turn: 90,
      gr: 'Σ σ ς', la: 'S s', cousins: { Hebrew: 'ש', Arabic: 'ش', Greek: 'Σ', Cyrillic: 'С · Ш' },
      story: 'A W-shaped sign turned on its side to become Greek sigma, Σ. Romans smoothed the zigzag into the curve S.' },
    { key: 'T', name: 'tāw', word: 'mark or sign', hiero: '𓏴', hieroCode: 'Z9, crossed sticks', sound: 't',
      ps: 'M22 22 L78 78 M78 22 L22 78', ph: 'M50 12 V88 M14 40 H86', ag: 'M16 18 H84 M50 18 V88', turn: 0,
      gr: 'Τ τ', la: 'T t', cousins: { Hebrew: 'ת', Arabic: 'ت', Greek: 'Τ', Cyrillic: 'Т' },
      story: 'An X-mark, the oldest signature in the world, became a cross and then T. It was the last letter of the Phoenician alphabet; Greek and Latin added more after it.' },
    { key: 'Z', name: 'zayin', word: 'weapon (meaning debated)', hiero: null, hieroCode: 'no agreed model', sound: 'z',
      ps: 'M30 18 H70 M50 18 V82 M30 82 H70', ph: 'M28 18 H72 M50 18 V82 M28 82 H72', ag: 'M24 18 H76 M50 18 V82 M24 82 H76', turn: 0,
      gr: 'Ζ ζ', la: 'Z z', cousins: { Hebrew: 'ז', Arabic: 'ز', Greek: 'Ζ', Cyrillic: 'З' },
      story: 'Romans dropped Z as useless, then brought it back from Greek in the first century BCE for Greek words, and put it at the end of the line. That is why Z comes last though zayin was seventh.' }
  ];
  const byKey = Object.fromEntries(LETTERS.map((l) => [l.key, l]));

  const STAGES = [
    { id: 'hiero', label: 'Egyptian picture', date: 'c. 3000 BCE' },
    { id: 'ps', label: 'Proto-Sinaitic', date: 'c. 1850 BCE' },
    { id: 'ph', label: 'Phoenician', date: 'c. 1050 BCE' },
    { id: 'ag', label: 'Early Greek', date: 'c. 750 BCE' },
    { id: 'gr', label: 'Classical Greek', date: 'c. 400 BCE' },
    { id: 'la', label: 'Latin', date: 'c. 100 CE' }
  ];

  function stageNode(letter, stage, big) {
    const cls = big ? 'wr-svg wr-svg--big' : 'wr-svg';
    if (stage === 'hiero') {
      return letter.hiero
        ? h('span', { class: 'wr-hiero', 'aria-label': `Egyptian hieroglyph ${letter.hieroCode}`, role: 'img', text: letter.hiero })
        : h('span', { class: 'wr-none', text: '?' });
    }
    if (stage === 'ps' || stage === 'ph' || stage === 'ag') {
      const d = letter[stage];
      return strokeSvg(d, `${STAGES.find((s) => s.id === stage).label} form of ${letter.name}`, cls);
    }
    return h('span', { class: 'wr-text-glyph', lang: stage === 'gr' ? 'el' : 'la', text: stage === 'la' ? letter.la.split(' · ')[0] : letter.gr.split(' ')[0] });
  }

  function initLineage() {
    const picker = $('wr-letter-picker');
    const strip = $('wr-stage-strip');
    const stack = $('wr-morph-stack');
    const slider = $('wr-morph');
    const readout = $('wr-morph-readout');
    if (!picker || !strip || !stack || !slider) return;
    let current = LETTERS[0];

    LETTERS.forEach((letter) => {
      const btn = h('button', { type: 'button', 'aria-pressed': 'false', 'data-key': letter.key, text: letter.key });
      btn.addEventListener('click', () => select(letter));
      picker.append(btn);
    });

    function layerTransform(stageIndex, v, letter) {
      // Between Phoenician (2) and early Greek (3) the shape turns and/or mirrors.
      if (stageIndex !== 2 && stageIndex !== 3) return '';
      const p = Math.min(1, Math.max(0, v - 2));
      const turn = letter.turn || 0;
      const flip = !!letter.flip;
      if (stageIndex === 2) {
        const sx = flip ? 1 - 2 * p : 1;
        return `rotate(${(turn * p).toFixed(1)}deg) scaleX(${sx.toFixed(3)})`;
      }
      const sx = flip ? 2 * p - 1 : 1;
      return `rotate(${(turn * (p - 1)).toFixed(1)}deg) scaleX(${sx.toFixed(3)})`;
    }

    function paintMorph() {
      const v = Number(slider.value) / 100;
      [...stack.children].forEach((layer, i) => {
        const o = Math.max(0, 1 - Math.abs(v - i) * 1.6);
        layer.style.opacity = o.toFixed(3);
        layer.style.transform = layerTransform(i, v, current);
      });
      const nearest = STAGES[Math.round(v)];
      slider.setAttribute('aria-valuetext', `${nearest.label}, ${nearest.date}`);
      readout.textContent = `${nearest.label} · ${nearest.date}`;
      strip.querySelectorAll('.wr-stage').forEach((card, i) => card.classList.toggle('is-near', i === Math.round(v)));
    }

    function select(letter) {
      current = letter;
      picker.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === letter.key)));
      strip.replaceChildren(...STAGES.map((s, i) => {
        const card = h('button', { type: 'button', class: 'wr-stage', 'data-stage': i },
          h('span', { class: 'wr-stage-glyph' }, stageNode(letter, s.id)),
          h('strong', { text: s.label }),
          h('small', { text: s.date }));
        card.addEventListener('click', () => { slider.value = String(i * 100); paintMorph(); });
        return card;
      }));
      stack.replaceChildren(...STAGES.map((s) => h('div', { class: 'wr-morph-layer' }, stageNode(letter, s.id, true))));
      $('wr-letter-name').textContent = `${letter.name} · “${letter.word}”`;
      $('wr-letter-sound').textContent = `Phoenician sound: ${letter.sound}. Greek: ${letter.gr}. Latin: ${letter.la}.`;
      $('wr-letter-story').textContent = letter.story;
      $('wr-hiero-note').textContent = letter.hiero
        ? `Egyptian model often proposed: ${letter.hieroCode}. Scholars debate exactly which signs the first alphabet writers had in mind.`
        : `Egyptian model: ${letter.hieroCode}.`;
      const cousins = $('wr-cousins');
      cousins.replaceChildren(...Object.entries(letter.cousins).map(([script, glyph]) =>
        h('div', { class: 'wr-cousin' },
          h('span', { class: 'wr-cousin-glyph', lang: { Hebrew: 'he', Arabic: 'ar', Greek: 'el', Cyrillic: 'ru' }[script], dir: script === 'Hebrew' || script === 'Arabic' ? 'rtl' : 'ltr', text: glyph }),
          h('small', { text: script }))));
      paintMorph();
    }

    slider.addEventListener('input', paintMorph);
    $('wr-morph-play')?.addEventListener('click', (event) => {
      const btn = event.currentTarget;
      if (btn.dataset.playing === '1') { btn.dataset.playing = '0'; return; }
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) { slider.value = '500'; paintMorph(); return; }
      btn.dataset.playing = '1';
      btn.textContent = '■ Stop';
      slider.value = '0';
      const start = performance.now();
      const step = (now) => {
        if (btn.dataset.playing !== '1') { btn.textContent = '▶ Play 4,000 years'; return; }
        const t = Math.min(1, (now - start) / 7000);
        slider.value = String(Math.round(t * 500));
        paintMorph();
        if (t < 1) requestAnimationFrame(step);
        else { btn.dataset.playing = '0'; btn.textContent = '▶ Play 4,000 years'; }
      };
      requestAnimationFrame(step);
    });
    select(LETTERS[0]);
  }

  // --- 2. NAME MACHINE --------------------------------------------------------------------
  const PHOEN = { b: 'B', c: 'K', d: 'D', f: 'P', g: 'C', h: 'H', j: 'I', k: 'K', l: 'L', m: 'M', n: 'N', p: 'P', q: 'Q', r: 'R', s: 'S', t: 'T', v: 'F', w: 'F', y: 'I', z: 'Z' };
  const GREEK_VOWELS = { a: 'A', e: 'E', i: 'I', o: 'O', u: 'F' };
  const GREEK_MULTI = [['th', 'θ'], ['ph', 'φ'], ['ch', 'χ'], ['ps', 'ψ'], ['ks', 'ξ'], ['ou', 'ου']];
  const GREEK = { a: 'α', b: 'β', c: 'κ', d: 'δ', e: 'ε', f: 'φ', g: 'γ', h: '', i: 'ι', j: 'ι', k: 'κ', l: 'λ', m: 'μ', n: 'ν', o: 'ο', p: 'π', q: 'κ', r: 'ρ', s: 'σ', t: 'τ', u: 'ου', v: 'β', w: 'ου', x: 'ξ', y: 'υ', z: 'ζ' };
  const CYR_MULTI = [['shch', 'щ'], ['sh', 'ш'], ['ch', 'ч'], ['zh', 'ж'], ['ts', 'ц'], ['ya', 'я'], ['yu', 'ю'], ['yo', 'ё'], ['kh', 'х'], ['ph', 'ф'], ['th', 'т']];
  const CYR = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'дж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'й', z: 'з' };

  function translit(word, multi, single) {
    let out = '';
    for (let i = 0; i < word.length;) {
      const hit = multi.find(([from]) => word.startsWith(from, i));
      if (hit) { out += hit[1]; i += hit[0].length; continue; }
      out += single[word[i]] ?? word[i];
      i += 1;
    }
    return out;
  }
  const capitalise = (s) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

  function initNameMachine() {
    const input = $('wr-name');
    const out = $('wr-name-phoenician');
    if (!input || !out) return;
    const modeInputs = root.querySelectorAll('input[name="wr-name-mode"]');
    const render = () => {
      const raw = (input.value || '').toLowerCase().replace(/[^a-z\s'-]/g, '').slice(0, 24);
      const greekMode = [...modeInputs].find((r) => r.checked)?.value === 'greek';
      const glyphs = [];
      let dropped = 0;
      for (const ch of raw.replace(/[\s'-]+/g, ' ').trim()) {
        if (ch === ' ') { glyphs.push(null); continue; }
        let key = PHOEN[ch];
        if ('aeiou'.includes(ch)) key = greekMode ? GREEK_VOWELS[ch] : null;
        if (ch === 'x') { glyphs.push(byKey.K, byKey.S); continue; }
        if (!key) { dropped += 1; continue; }
        glyphs.push(byKey[key]);
      }
      // Phoenician runs right to left: the row is drawn with flex-direction: row-reverse.
      out.replaceChildren(...glyphs.map((g) => g
        ? h('span', { class: 'wr-name-glyph', title: g.name }, strokeSvg(g.ph, null), h('small', { text: g.name }))
        : h('span', { class: 'wr-name-gap', 'aria-hidden': 'true' })));
      out.setAttribute('aria-label', glyphs.length ? `Your name in Phoenician letters, right to left: ${glyphs.filter(Boolean).map((g) => g.name).join(', ')}` : 'Type a name to see it in Phoenician');
      const words = raw.split(/[\s'-]+/).filter(Boolean);
      $('wr-name-greek').textContent = words.map((w) => capitalise(translit(w, GREEK_MULTI, GREEK).replace(/σ$/, 'ς'))).join(' ') || '—';
      $('wr-name-cyrillic').textContent = words.map((w) => capitalise(translit(w, CYR_MULTI, CYR))).join(' ') || '—';
      $('wr-name-note').textContent = !raw
        ? ''
        : greekMode
          ? 'Greek move: the spare throat letters ʾālep, hē, ʿayin, plus yōd and wāw, now carry the vowels. Anyone can read it aloud now.'
          : dropped
            ? `${dropped} vowel${dropped === 1 ? '' : 's'} vanished. Phoenician wrote consonants only; a reader who knew the language filled the vowels in.`
            : 'No vowels to lose. Lucky name!';
    };
    input.addEventListener('input', render);
    modeInputs.forEach((r) => r.addEventListener('change', render));
    render();
  }

  // --- 3. ORACLE BONES TO MODERN CHINESE ---------------------------------------------------
  const HANZI = [
    { modern: '人', pinyin: 'rén', meaning: 'person', d: 'M54 12 L46 50 L28 88 M48 40 L70 70', note: 'A person in profile, bending forward with an arm out. The modern form keeps two strokes: body and arm.' },
    { modern: '日', pinyin: 'rì', meaning: 'sun, day', d: 'M50 50 m-32 0 a32 32 0 1 0 64 0 a32 32 0 1 0 -64 0 M40 50 H60', note: 'A sun with a mark in the middle. A brush cannot make neat circles fast, so the circle became a box.' },
    { modern: '月', pinyin: 'yuè', meaning: 'moon, month', d: 'M62 12 Q20 50 62 88 Q44 50 62 12 Z M44 46 L54 52', note: 'A crescent moon, always drawn as a crescent so it could not be confused with the full-circle sun.' },
    { modern: '山', pinyin: 'shān', meaning: 'mountain', d: 'M10 82 L24 46 L36 82 L50 18 L64 82 L76 46 L90 82 Z', note: 'Three peaks, the middle one tallest. Turn the modern 山 into solid triangles and you are back to the bone.' },
    { modern: '木', pinyin: 'mù', meaning: 'tree, wood', d: 'M50 10 V90 M50 32 L26 12 M50 32 L74 12 M50 68 L26 90 M50 68 L74 90', note: 'A trunk with branches above and roots below. Two trees make 林 (grove), three make 森 (forest).' },
    { modern: '水', pinyin: 'shuǐ', meaning: 'water', d: 'M50 10 Q62 30 46 50 Q34 70 50 90 M26 24 l0 0 M30 50 l0 0 M26 76 l0 0 M74 24 l0 0 M70 50 l0 0 M74 76 l0 0', note: 'A flowing stream with drops on each side. Squeezed into the left side of a character, it shrinks to three drops: 氵, as in 河 (river).' },
    { modern: '目', pinyin: 'mù', meaning: 'eye', d: 'M10 50 Q50 20 90 50 Q50 80 10 50 Z M50 50 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0', note: 'An eye drawn lying down. To fit tall columns of writing, scribes stood it on end, the same kind of 90° turn the ox head made on its way to A.' },
    { modern: '雨', pinyin: 'yǔ', meaning: 'rain', d: 'M12 18 H88 M22 18 V30 M50 18 V30 M78 18 V30 M30 44 l0 0 M50 48 l0 0 M70 44 l0 0 M30 68 l0 0 M50 72 l0 0 M70 68 l0 0', note: 'Drops falling from a line of sky. The dots are still there inside 雨.' },
    { modern: '子', pinyin: 'zǐ', meaning: 'child', d: 'M50 26 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 M50 40 V90 M24 56 H76', note: 'A baby with a big head and arms out. 子 is now part of many words, including 字 (written character): a child under a roof.' }
  ];

  function initHanzi() {
    const grid = $('wr-hanzi');
    if (!grid) return;
    HANZI.forEach((item) => {
      const card = h('button', { type: 'button', class: 'wr-hanzi-card', 'aria-pressed': 'false' },
        h('span', { class: 'wr-hanzi-face wr-hanzi-front' }, strokeSvg(item.d, `Oracle-bone drawing: guess the meaning`)),
        h('span', { class: 'wr-hanzi-face wr-hanzi-back' },
          h('span', { class: 'wr-hanzi-modern', lang: 'zh-Hans', text: item.modern }),
          h('strong', { text: `${item.pinyin} · ${item.meaning}` })));
      card.addEventListener('click', () => {
        const open = card.getAttribute('aria-pressed') !== 'true';
        card.setAttribute('aria-pressed', String(open));
        $('wr-hanzi-note').textContent = open ? `${item.modern} (${item.meaning}): ${item.note}` : '';
      });
      grid.append(card);
    });
  }

  // --- 4. KANA FROM KANJI -------------------------------------------------------------------
  // Standard source characters (man'yōgana) for each kana.
  const KANA_ROWS = [
    ['a', 'あ安', 'ア阿'], ['i', 'い以', 'イ伊'], ['u', 'う宇', 'ウ宇'], ['e', 'え衣', 'エ江'], ['o', 'お於', 'オ於'],
    ['ka', 'か加', 'カ加'], ['ki', 'き幾', 'キ幾'], ['ku', 'く久', 'ク久'], ['ke', 'け計', 'ケ介'], ['ko', 'こ己', 'コ己'],
    ['sa', 'さ左', 'サ散'], ['shi', 'し之', 'シ之'], ['su', 'す寸', 'ス須'], ['se', 'せ世', 'セ世'], ['so', 'そ曽', 'ソ曽'],
    ['ta', 'た太', 'タ多'], ['chi', 'ち知', 'チ千'], ['tsu', 'つ川', 'ツ川'], ['te', 'て天', 'テ天'], ['to', 'と止', 'ト止'],
    ['na', 'な奈', 'ナ奈'], ['ni', 'に仁', 'ニ二'], ['nu', 'ぬ奴', 'ヌ奴'], ['ne', 'ね祢', 'ネ祢'], ['no', 'の乃', 'ノ乃'],
    ['ha', 'は波', 'ハ八'], ['hi', 'ひ比', 'ヒ比'], ['fu', 'ふ不', 'フ不'], ['he', 'へ部', 'ヘ部'], ['ho', 'ほ保', 'ホ保'],
    ['ma', 'ま末', 'マ末'], ['mi', 'み美', 'ミ三'], ['mu', 'む武', 'ム牟'], ['me', 'め女', 'メ女'], ['mo', 'も毛', 'モ毛'],
    ['ya', 'や也', 'ヤ也'], ['yu', 'ゆ由', 'ユ由'], ['yo', 'よ与', 'ヨ与'],
    ['ra', 'ら良', 'ラ良'], ['ri', 'り利', 'リ利'], ['ru', 'る留', 'ル流'], ['re', 'れ礼', 'レ礼'], ['ro', 'ろ呂', 'ロ呂'],
    ['wa', 'わ和', 'ワ和'], ['wo', 'を遠', 'ヲ乎']
  ];

  function initKana() {
    const grid = $('wr-kana-grid');
    const morph = $('wr-kana-morph');
    const blur = $('wr-kana-squint');
    if (!grid || !morph || !blur) return;
    let script = 'hira';
    let row = KANA_ROWS[0];
    const kanjiEl = $('wr-kana-kanji');
    const kanaEl = $('wr-kana-kana');

    function paint() {
      const v = Number(blur.value) / 100;
      kanjiEl.style.opacity = (1 - v).toFixed(2);
      kanjiEl.style.filter = `blur(${(v * 3).toFixed(1)}px)`;
      kanaEl.style.opacity = v.toFixed(2);
      kanaEl.style.filter = `blur(${((1 - v) * 3).toFixed(1)}px)`;
    }
    function show(r) {
      row = r;
      const pair = script === 'hira' ? r[1] : r[2];
      kanjiEl.textContent = pair[1];
      kanaEl.textContent = pair[0];
      $('wr-kana-caption').textContent = script === 'hira'
        ? `${pair[0]} (${r[0]}) is the kanji ${pair[1]} written fast with a brush, as one flowing shape.`
        : `${pair[0]} (${r[0]}) is a piece of the kanji ${pair[1]}: monks kept only a few strokes as a shorthand.`;
      grid.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.romaji === r[0])));
      paint();
    }
    function build() {
      grid.replaceChildren(...KANA_ROWS.map((r) => {
        const pair = script === 'hira' ? r[1] : r[2];
        const b = h('button', { type: 'button', 'data-romaji': r[0], 'aria-pressed': 'false', 'aria-label': `${pair[0]}, ${r[0]}` },
          h('span', { lang: 'ja', text: pair[0] }), h('small', { text: r[0] }));
        b.addEventListener('click', () => show(r));
        return b;
      }));
      show(row);
    }
    root.querySelectorAll('[data-kana-script]').forEach((btn) => btn.addEventListener('click', () => {
      script = btn.dataset.kanaScript;
      root.querySelectorAll('[data-kana-script]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      build();
    }));
    blur.addEventListener('input', paint);
    build();
  }

  // --- 5. HANGUL BLOCK BUILDER ---------------------------------------------------------------
  // Unicode composes a syllable as 0xAC00 + (initial × 21 + vowel) × 28 + final.
  const H_INITIAL = [['ㄱ', 0, 'g', 'the back of the tongue lifting to block the throat'], ['ㄴ', 2, 'n', 'the tip of the tongue touching the ridge behind the teeth'], ['ㄷ', 3, 'd', 'ㄴ with an extra stroke: a stronger stop at the same spot'], ['ㄹ', 5, 'r/l', 'the tongue flicking'], ['ㅁ', 6, 'm', 'the closed mouth (lips together)'], ['ㅂ', 7, 'b', 'ㅁ with strokes added: the lips burst open'], ['ㅅ', 9, 's', 'a tooth'], ['ㅇ', 11, '(silent)', 'the open throat; at the start of a syllable it is silent'], ['ㅈ', 12, 'j', 'ㅅ with a stroke added: a harder tooth sound'], ['ㅎ', 18, 'h', 'the throat circle with breath above it']];
  const H_VOWEL = [['ㅏ', 0, 'a', 'person ㅣ with the sky-dot on the outside (east)'], ['ㅓ', 4, 'eo', 'the dot on the inside (west)'], ['ㅗ', 8, 'o', 'earth ㅡ with the dot above'], ['ㅜ', 13, 'u', 'the dot below the earth line'], ['ㅡ', 18, 'eu', 'flat earth'], ['ㅣ', 20, 'i', 'a standing person']];
  const H_FINAL = [['none', 0, ''], ['ㄱ', 1, 'k'], ['ㄴ', 4, 'n'], ['ㄹ', 8, 'l'], ['ㅁ', 16, 'm'], ['ㅂ', 17, 'p'], ['ㅇ', 21, 'ng']];

  function initHangul() {
    const out = $('wr-hangul-block');
    if (!out) return;
    const state = { i: 0, v: 0, f: 0 };
    const groups = [['wr-hangul-initial', H_INITIAL, 'i'], ['wr-hangul-vowel', H_VOWEL, 'v'], ['wr-hangul-final', H_FINAL, 'f']];
    function render() {
      const [ji, ii, ri, why] = H_INITIAL[state.i];
      const [jv, vi, rv, vwhy] = H_VOWEL[state.v];
      const [jf, fi, rf] = H_FINAL[state.f];
      const syllable = String.fromCharCode(0xAC00 + (ii * 21 + vi) * 28 + fi);
      out.textContent = syllable;
      out.setAttribute('aria-label', `Hangul syllable ${syllable}`);
      $('wr-hangul-roman').textContent = `${ri === '(silent)' ? '' : ri.split('/')[0]}${rv}${rf}`;
      $('wr-hangul-why').textContent = `${ji} draws ${why}. ${jv} is ${vwhy}.${fi ? ` ${jf} sits underneath as the final sound.` : ''}`;
      groups.forEach(([id, , k]) => $(id).querySelectorAll('button').forEach((b, idx) => b.setAttribute('aria-pressed', String(idx === state[k]))));
    }
    groups.forEach(([id, list, k]) => {
      const box = $(id);
      list.forEach((item, idx) => {
        const b = h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': `${item[0]} ${item[2] || 'no final'}` },
          h('span', { lang: 'ko', text: item[0] === 'none' ? '∅' : item[0] }), h('small', { text: item[2] || 'none' }));
        b.addEventListener('click', () => { state[k] = idx; render(); });
        box.append(b);
      });
    });
    render();
  }

  // --- 6. WHAT KIND OF WRITING IS IT? --------------------------------------------------------
  const TYPES = {
    logo: 'Logographic: a sign for each word or idea',
    syll: 'Syllabary: a sign for each syllable',
    abjad: 'Abjad: consonants only',
    abugida: 'Abugida: consonant + vowel mark',
    alpha: 'Alphabet: consonants and vowels as equal letters',
    feat: 'Featural alphabet: letter shapes show how sounds are made'
  };
  const SAMPLES = [
    { text: '漢字', lang: 'zh', script: 'Chinese characters', answer: 'logo', why: 'Each character is a meaningful unit (a word or part of one). Most also carry a sound hint, so “logographic” is shorthand for a mixed system.' },
    { text: 'ひらがな', lang: 'ja', script: 'Japanese hiragana', answer: 'syll', why: 'ひ = hi, ら = ra, が = ga, な = na. One sign per syllable.' },
    { text: 'ᏣᎳᎩ', lang: 'chr', script: 'Cherokee syllabary', answer: 'syll', why: 'Ꮳ = tsa, Ꮃ = la, Ꭹ = gi: “Tsalagi”, Cherokee. Sequoyah gave each Cherokee syllable its own sign (86 at first, 85 today).' },
    { text: 'שָׁלוֹם', lang: 'he', script: 'Hebrew', answer: 'abjad', why: 'The four letters ש-ל-ו-ם are consonants (ו doubles as a vowel helper). The small dots and dashes are optional vowel points added later.' },
    { text: 'سلام', lang: 'ar', script: 'Arabic', answer: 'abjad', why: 'س-ل-ا-م: s-l-ā-m. Short vowels are usually left out; readers supply them.' },
    { text: 'नमस्ते', lang: 'hi', script: 'Devanagari (Hindi)', answer: 'abugida', why: 'न = na (the a is built in). Add a mark and the vowel changes: ते = te. The consonant is the base; vowels ride on it.' },
    { text: 'ሰላም', lang: 'am', script: 'Ge’ez (Amharic)', answer: 'abugida', why: 'ሰ = se, ላ = la, ም = m(ə). Each consonant shape is tweaked to show its vowel.' },
    { text: 'Αλφάβητο', lang: 'el', script: 'Greek', answer: 'alpha', why: 'Α-λ-φ-ά-β-η-τ-ο: vowels and consonants are full, equal letters. Greek was the first script to do this consistently.' },
    { text: 'Алфавит', lang: 'ru', script: 'Russian (Cyrillic)', answer: 'alpha', why: 'А-л-ф-а-в-и-т: alfavit. Every vowel is written.' },
    { text: '한글', lang: 'ko', script: 'Korean Hangul', answer: 'feat', why: 'ㅎ+ㅏ+ㄴ = 한, ㄱ+ㅡ+ㄹ = 글. Letters stack into syllable blocks, and their shapes picture the mouth and tongue.' },
    { text: '𓂋𓈖', lang: 'egy', script: 'Egyptian hieroglyphs', answer: 'logo', why: 'Hieroglyphs mixed word signs, sound signs and meaning markers. 𓂋𓈖 spells rn, “name”, with sound signs. A trick question: most early scripts were mixtures.', egyptian: true },
    { text: 'ᓀᐦᐃᔭᐍᐏᐣ', lang: 'cr', script: 'Cree syllabics', answer: 'abugida', why: 'The shape gives the consonant; which way it faces gives the vowel: ᐱ pi, ᐯ pe, ᐳ po, ᐸ pa. Rotation as grammar!' }
  ];

  function initSorter() {
    const card = $('wr-sort-sample');
    const opts = $('wr-sort-options');
    const fb = $('wr-sort-feedback');
    const scoreEl = $('wr-sort-score');
    if (!card || !opts) return;
    let deck = shuffle(SAMPLES);
    let i = 0, right = 0, tries = 0, answered = false;
    function deal() {
      answered = false;
      const s = deck[i % deck.length];
      card.replaceChildren(
        h('span', { class: `wr-sort-text${s.egyptian ? ' wr-hiero' : ''}`, lang: s.lang, text: s.text }),
        h('small', { text: s.script }));
      fb.textContent = '';
      opts.querySelectorAll('button').forEach((b) => { b.disabled = false; b.classList.remove('is-right', 'is-wrong'); });
    }
    Object.entries(TYPES).forEach(([key, label]) => {
      const b = h('button', { type: 'button', 'data-type': key, text: label });
      b.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        tries += 1;
        const s = deck[i % deck.length];
        const ok = key === s.answer;
        if (ok) right += 1;
        b.classList.add(ok ? 'is-right' : 'is-wrong');
        opts.querySelector(`[data-type="${s.answer}"]`).classList.add('is-right');
        fb.textContent = `${ok ? 'Yes.' : `Not quite: it is ${TYPES[s.answer].split(':')[0].toLowerCase()}.`} ${s.why}`;
        scoreEl.textContent = `${right} of ${tries}`;
      });
      opts.append(b);
    });
    $('wr-sort-next')?.addEventListener('click', () => { i += 1; if (i % deck.length === 0) deck = shuffle(SAMPLES); deal(); });
    deal();
  }

  // --- 7. EVIDENCE CHECK -------------------------------------------------------------------
  function initQuiz() {
    root.querySelectorAll('.wr-quiz').forEach((quiz) => {
      const fb = quiz.querySelector('.wr-quiz-feedback');
      quiz.querySelectorAll('button[data-correct]').forEach((btn) => btn.addEventListener('click', () => {
        quiz.querySelectorAll('button[data-correct]').forEach((b) => b.classList.remove('is-right', 'is-wrong'));
        const ok = btn.dataset.correct === 'true';
        btn.classList.add(ok ? 'is-right' : 'is-wrong');
        fb.textContent = `${ok ? 'Correct. ' : 'Try again. '}${btn.dataset.explain}`;
      }));
    });
  }

  initLineage();
  initNameMachine();
  initHanzi();
  initKana();
  initHangul();
  initSorter();
  initQuiz();
})();
