// Enhanced interactive infographic suite for lessons/bible-studies/genesis.html.
// Uses local BSB scripture data (public domain) and EarthEngine Natural Earth
// coastlines for real geographic context.

const DAY_ART = {
  // Day 1: Light separated from darkness
  d1: `<svg viewBox="0 0 80 80" role="img" aria-label="Day 1: light separated from darkness">
    <rect width="40" height="80" fill="#1d2f3b"/>
    <rect x="40" width="40" height="80" fill="#f5de9a"/>
    <circle cx="40" cy="40" r="19" fill="#1d2f3b"/>
    <path d="M40 21 A19 19 0 0 1 40 59 Z" fill="#fff7da"/>
    <path d="M40 0 V80" stroke="#c9993c" stroke-width="1.5" stroke-dasharray="3 3"/>
  </svg>`,
  // Day 2: Sky above, waters below
  d2: `<svg viewBox="0 0 80 80" role="img" aria-label="Day 2: sky expanse above waters below">
    <rect width="80" height="80" fill="#cfe4ef"/>
    <path d="M10 38 Q22 25 36 33 Q48 22 64 33 Q72 32 74 38 Z" fill="#ffffff" opacity=".9"/>
    <path d="M0 50 Q20 42 40 50 T80 50 V80 H0 Z" fill="#2f6f85"/>
    <path d="M0 62 Q20 55 40 62 T80 62" fill="none" stroke="#9ad0de" stroke-width="2.2"/>
    <path d="M0 72 Q20 66 40 72 T80 72" fill="none" stroke="#9ad0de" stroke-width="1.6" opacity=".7"/>
  </svg>`,
  // Day 3: Dry land rising and plants sprouting
  d3: `<svg viewBox="0 0 80 80" role="img" aria-label="Day 3: dry land and plants">
    <rect width="80" height="80" fill="#dcebe4"/>
    <path d="M0 56 Q22 44 45 52 Q64 40 80 48 V80 H0 Z" fill="#a87e4e"/>
    <path d="M0 68 Q30 62 80 69 V80 H0 Z" fill="#2f6f85" opacity=".45"/>
    <path d="M40 52 V28" stroke="#396634" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 42 Q26 40 24 30 Q36 30 40 42 Z" fill="#528945"/>
    <path d="M40 36 Q54 34 57 24 Q44 24 40 36 Z" fill="#6aa456"/>
    <circle cx="40" cy="24" r="5" fill="#d99a32"/>
  </svg>`,
  // Day 4: Sun, moon, and stars
  d4: `<svg viewBox="0 0 80 80" role="img" aria-label="Day 4: sun, moon, and stars">
    <rect width="40" height="80" fill="#1d2f3b"/>
    <rect x="40" width="40" height="80" fill="#f5de9a"/>
    <circle cx="58" cy="36" r="11" fill="#d98722"/>
    <g stroke="#d98722" stroke-width="2" stroke-linecap="round">
      <line x1="58" y1="18" x2="58" y2="21"/><line x1="58" y1="51" x2="58" y2="54"/>
      <line x1="43" y1="36" x2="46" y2="36"/><line x1="70" y1="36" x2="73" y2="36"/>
      <line x1="47" y1="25" x2="49.5" y2="27.5"/><line x1="66.5" y1="44.5" x2="69" y2="47"/>
      <line x1="69" y1="25" x2="66.5" y2="27.5"/><line x1="49.5" y1="44.5" x2="47" y2="47"/>
    </g>
    <path d="M22 26 A11 11 0 1 0 28 46 A9 9 0 1 1 22 26 Z" fill="#f7e3a6"/>
    <circle cx="12" cy="18" r="1.8" fill="#fff7da"/>
    <circle cx="31" cy="15" r="1.4" fill="#fff7da"/>
    <circle cx="14" cy="60" r="1.5" fill="#fff7da"/>
    <circle cx="30" cy="63" r="2" fill="#fff7da"/>
  </svg>`,
  // Day 5: Birds in sky and fish in sea
  d5: `<svg viewBox="0 0 80 80" role="img" aria-label="Day 5: birds and sea creatures">
    <rect width="80" height="80" fill="#cfe4ef"/>
    <path d="M14 24 Q20 17 26 24 Q32 17 38 24" fill="none" stroke="#1e3c4c" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M44 17 Q49 11 54 17 Q59 11 64 17" fill="none" stroke="#1e3c4c" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M34 35 Q39 30 44 35 Q49 30 54 35" fill="none" stroke="#1e3c4c" stroke-width="2" stroke-linecap="round"/>
    <path d="M0 46 Q20 39 40 46 T80 46 V80 H0 Z" fill="#2f6f85"/>
    <path d="M22 61 Q34 51 48 61 Q34 71 22 61 Z" fill="#f0c86d"/>
    <path d="M22 61 L13 55 L13 67 Z" fill="#f0c86d"/>
    <circle cx="42" cy="59.5" r="1.7" fill="#1d2f3b"/>
    <path d="M56 70 Q62 65 69 70 Q62 75 56 70 Z" fill="#9ed5e0"/>
    <path d="M56 70 L51 67 L51 73 Z" fill="#9ed5e0"/>
  </svg>`,
  // Day 6: Land animals and humanity
  d6: `<svg viewBox="0 0 80 80" role="img" aria-label="Day 6: land animals and humanity">
    <rect width="80" height="80" fill="#efe6cf"/>
    <path d="M0 56 Q26 48 52 54 Q68 50 80 55 V80 H0 Z" fill="#b38452"/>
    <circle cx="24" cy="30" r="6" fill="#21465a"/>
    <path d="M16 56 V43 Q16 37 24 37 Q32 37 32 43 V56 Z" fill="#21465a"/>
    <circle cx="38" cy="32" r="5.5" fill="#9e532b"/>
    <path d="M31 56 V44 Q31 39 38 39 Q45 39 45 44 V56 Z" fill="#9e532b"/>
    <ellipse cx="60" cy="47" rx="11" ry="6.5" fill="#5e4b3c"/>
    <circle cx="70" cy="41" r="4.5" fill="#5e4b3c"/>
    <line x1="53" y1="52" x2="52" y2="60" stroke="#5e4b3c" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="65" y1="52" x2="66" y2="60" stroke="#5e4b3c" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,
  // Day 7: Sabbath rest & blessing
  d7: `<svg viewBox="0 0 80 80" role="img" aria-label="Day 7: rest, blessing, and sanctification">
    <rect width="80" height="80" fill="#213d4d"/>
    <circle cx="40" cy="44" r="26" fill="#d9a845" opacity=".28"/>
    <circle cx="40" cy="44" r="16" fill="#f3d280"/>
    <path d="M0 52 Q20 45 40 50 Q60 45 80 52 V80 H0 Z" fill="#172d3a"/>
    <path d="M22 60 Q40 56 58 60" fill="none" stroke="#f3d280" stroke-width="2" stroke-linecap="round" opacity=".8"/>
    <path d="M30 67 Q40 64 50 67" fill="none" stroke="#f3d280" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
  </svg>`
};

const FRACTURE_PROMISE_STOPS = [
  {
    short: 'Creation',
    range: 'Gen 1–2',
    y: 26,
    fractureTitle: 'Not a fracture — a baseline',
    fracture: 'Creation starts ordered, good, blessed, and rested. There is no shame, exile, or violence yet — just humanity bearing God’s image in a garden.',
    promiseTitle: 'Commission & rest',
    promise: '“Be fruitful and multiply… fill the earth” (1:28), with a seventh day set apart for rest (2:1–3). Every later promise measures restoration against this beginning.',
    linkChapter: 1,
    linkVerse: 28
  },
  {
    short: 'Eden',
    range: 'Gen 3',
    y: 78,
    fractureTitle: 'Distrust, shame, and exile',
    fracture: 'Adam and Eve hide, blame one another, and are sent out from the garden and the tree of life (3:7–24). Work and childbirth now carry pain.',
    promiseTitle: 'A promised offspring & garments',
    promise: 'A future offspring will crush the serpent (3:15), and God personally clothes them before exile (3:21) — judgment stays paired with care.',
    linkChapter: 3,
    linkVerse: 15
  },
  {
    short: 'Flood',
    range: 'Gen 6–9',
    y: 112,
    fractureTitle: 'Violence fills the earth',
    fracture: 'Cain’s murder spreads into global corruption. God grieves over what humanity has become and judges the earth with floodwaters (6:5–13).',
    promiseTitle: 'Covenant with every creature',
    promise: 'God saves Noah’s household, repeats the creation blessing (9:1), and hangs the bow in the clouds as a covenant never to destroy all life by flood again (9:8–17).',
    linkChapter: 9,
    linkVerse: 13
  },
  {
    short: 'Babel',
    range: 'Gen 11',
    y: 94,
    fractureTitle: 'Pride & scattered nations',
    fracture: 'Humanity tries to “make a name for ourselves” in one tower to avoid scattering. Languages are confused and people disperse (11:1–9).',
    promiseTitle: 'One family for all families',
    promise: 'Immediately in 12:1–3, God answers Babel by calling Abram: “I will make your name great… and all the families of the earth will be blessed through you.”',
    linkChapter: 12,
    linkVerse: 2
  },
  {
    short: 'Patriarchs',
    range: 'Gen 12–36',
    y: 58,
    fractureTitle: 'Delay, deceit & rivalry',
    fracture: 'Barrenness tests the promise for decades; Abraham hides his wife; Jacob deceives Esau; brothers fight and families fracture across Canaan and Haran.',
    promiseTitle: 'The promise keeps moving',
    promise: 'Isaac is born, Jacob receives a new name (Israel), and God repeatedly confirms land, descendants, and presence — carrying the promise through flawed people.',
    linkChapter: 15,
    linkVerse: 5
  },
  {
    short: 'Egypt',
    range: 'Gen 37–50',
    y: 34,
    fractureTitle: 'Betrayal & exile from Canaan',
    fracture: 'Joseph’s brothers sell him into slavery and fake his death. Famine drives Jacob’s whole household out of the promised land into Egypt.',
    promiseTitle: '“God intended it for good”',
    promise: 'God repeats the oath to Jacob as he leaves (“I will make you into a great nation there,” 46:3), and Joseph saves the family to keep the story alive (50:20).',
    linkChapter: 50,
    linkVerse: 20
  }
];

const JOURNEY_PLACES = {
  Ur: [46.10, 30.96, [8, 16], 'start'],
  Haran: [39.03, 36.86, [0, -11], 'middle'],
  Shechem: [35.28, 32.21, [9, -2], 'start'],
  Hebron: [35.10, 31.53, [-9, 4], 'end'],
  Beersheba: [34.84, 31.25, [-9, 14], 'end'],
  Goshen: [31.85, 30.55, [-8, 16], 'end']
};

const JOURNEY_LEGS = [
  {
    label: '1 · Ur to Haran',
    ref: 'Genesis 11:31',
    from: 'Ur',
    to: 'Haran',
    who: 'Terah, Abram, Sarai & Lot',
    title: 'Leaving Mesopotamia',
    note: 'Terah’s family leaves Ur along the fertile arc north toward Haran, where Nahor’s branch settles (11:29–32).',
    context: 'Ur (Tell el-Muqayyar) is the leading southern-Mesopotamian identification; Haran sits near the modern Turkey–Syria border.'
  },
  {
    label: '2 · Haran to Canaan',
    ref: 'Genesis 12:1–7',
    from: 'Haran',
    to: 'Shechem',
    who: 'Abram & Sarai',
    title: 'Answering the call',
    note: 'Abram leaves familiar kin and walks south into Canaan. At Shechem, God promises the land to his offspring and Abram builds his first altar (12:6–7).',
    context: 'The promise arrives before Abram owns any land in Canaan.'
  },
  {
    label: '3 · Hill country & Negev',
    ref: 'Genesis 13:18; 21:31–33',
    from: 'Shechem',
    to: 'Beersheba',
    via: ['Hebron'],
    who: 'Abraham, Sarah & Isaac',
    title: 'Putting down roots as strangers',
    note: 'Abraham settles by the oaks of Mamre in Hebron and makes a treaty at Beersheba, on Canaan’s southern edge.',
    context: 'By the end of Abraham’s life (ch. 23), the family owns only a burial cave near Hebron.'
  },
  {
    label: '4 · Jacob’s loop',
    ref: 'Genesis 28:1–5; 31–33',
    from: 'Beersheba',
    to: 'Haran',
    roundTrip: true,
    who: 'Jacob, Leah & Rachel',
    title: 'Exile, marriage, and return',
    note: 'Fleeing Esau, Jacob returns north to Laban in Haran, marries Leah and Rachel, then journeys back to Canaan with twelve children.',
    context: 'Rebekah, Leah, and Rachel all come from Nahor’s branch in the region of Haran.'
  },
  {
    label: '5 · Down to Egypt',
    ref: 'Genesis 37:28; 46:1–7',
    from: 'Hebron',
    to: 'Goshen',
    who: 'Joseph, Jacob & 70 household members',
    title: 'Genesis ends in Egypt',
    note: 'Famine pulls the whole family southwest out of Canaan into the eastern Nile Delta (Goshen), setting the stage for Exodus 1.',
    context: 'Goshen’s exact borders are debated; scholars place it in the eastern Nile Delta (Wadi Tumilat).'
  }
];

function linkReaderPassage(main, chapter, verse) {
  const select = main.querySelector('.bpl-passage-select');
  if (!select) return;
  const match = Array.from(select.options).find((option) => {
    const [, c, start, end] = option.textContent.match(/^Genesis (\d+):(\d+)(?:–(\d+))?$/) || [];
    const s = Number(start);
    const e = Number(end || start);
    return Number(c) === chapter && s <= verse && verse <= e;
  });
  if (match) {
    select.value = match.value;
    select.dispatchEvent(new Event('change'));
    select.focus({ preventScroll: true });
  }
}

export function renderGlanceStrip(main, element, GENESIS_CHAPTERS, GENESIS_SECTIONS) {
  const totalVerses = GENESIS_CHAPTERS.reduce((a, b) => a + b, 0);
  const primeval = GENESIS_CHAPTERS.slice(0, 11).reduce((a, b) => a + b, 0);
  const patriarchal = totalVerses - primeval;
  const primevalPct = ((primeval / totalVerses) * 100).toFixed(1);
  const patriarchalPct = ((patriarchal / totalVerses) * 100).toFixed(1);
  const headingCount = GENESIS_SECTIONS.length - 1;

  const strip = element('section', 'gi-glance');
  strip.id = 'genesis-at-a-glance';
  strip.setAttribute('aria-label', 'Genesis at a glance');

  const kpi = (num, label, sub) => {
    const card = element('article', 'gi-kpi');
    card.append(
      element('span', 'gi-kpi__label', label),
      element('strong', 'gi-kpi__num', num),
      element('span', 'gi-kpi__sub', sub)
    );
    return card;
  };

  const ratioCard = element('article', 'gi-kpi gi-kpi--split');
  ratioCard.append(
    element('span', 'gi-kpi__label', 'Where the book spends time'),
    element('strong', 'gi-kpi__num', `${primevalPct}% / ${patriarchalPct}%`)
  );
  const bar = element('div', 'gi-ratio-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', `${primevalPct} percent in chapters 1 to 11, ${patriarchalPct} percent in chapters 12 to 50`);
  const barW = element('div', 'gi-ratio-bar__world');
  barW.style.width = `${primevalPct}%`;
  const barF = element('div', 'gi-ratio-bar__family');
  barF.style.width = `${patriarchalPct}%`;
  bar.append(barW, barF);
  const leg = element('div', 'gi-ratio-legend');
  leg.innerHTML = `<span><b>Ch. 1–11</b> · ${primeval.toLocaleString()} vv</span><span><b>Ch. 12–50</b> · ${patriarchal.toLocaleString()} vv</span>`;
  ratioCard.append(bar, leg);

  strip.append(
    kpi('50 / 1,533', 'Chapters · Verses', 'One connected scroll from Eden to Egypt (BSB counts)'),
    ratioCard,
    kpi(String(headingCount), 'Toledot headings', '“This is the account of …” divides the entire book'),
    kpi('4 generations', 'Family arc', 'Abraham → Isaac → Jacob → Joseph fill 80.5% of Genesis')
  );

  const hero = main.querySelector('.bpl-hero');
  if (hero) hero.after(strip);
}

export async function renderGenesisPairs({ main, element, button, loadBook }) {
  const pairs = [
    ['Creation & flood', 'Echo · Commission', '⇄', 'Which instructions does God repeat after the flood?',
      [1, 28, 'Be fruitful and multiply'], [9, 1, 'Be fruitful and multiply'],
      'Both blessings call people to fill the earth. Read Genesis 9:2–3. What has changed between people and animals?'],
    ['Eden', 'Contrast · Grace', '→', 'Who makes the first coverings? Who makes the next ones?',
      [3, 7, 'made coverings for themselves'], [3, 21, 'He clothed them'],
      'Adam and Eve sew leaves together. God later clothes them, even as they face exile. How does that detail complicate a reading of this chapter as punishment alone?'],
    ['Babel & Abram', 'Reversal · Call', '↺', 'Who wants to make a name, and who offers to give one?',
      [11, 4, 'make a name for ourselves'], [12, 2, 'make your name great'],
      'The builders want to stay together. Abram is asked to leave home. Read Genesis 12:3 to see who else stands to benefit from his journey.'],
    ['Abram & Jacob', 'Promise carried', '↷', 'Which promise travels with Jacob into Egypt?',
      [12, 2, 'a great nation'], [46, 3, 'a great nation'],
      'God repeats the promise to Abram’s grandson. Find the word “there.” Why might Jacob need to hear it before leaving Canaan?'],
    ['Joseph', 'Reversal · Providence', '↺', 'How does Joseph use the power his brothers once feared?',
      [37, 8, 'rule us'], [50, 20, 'preserve the lives of many people'],
      'Joseph calls their intentions evil even as he describes a good outcome. Read the next verse. What practical promise does he make to their families?']
  ];

  const book = await loadBook('bsb/genesis');
  const panel = element('section', 'gen-pairs');
  panel.id = 'gen-pairs';
  panel.setAttribute('aria-label', 'Compare passages in Genesis');
  const choices = element('div', 'gen-choices');
  const study = element('div', 'gen-study');
  study.setAttribute('aria-live', 'polite');

  function arcSvg(chA, chB) {
    const xPos = (ch) => 18 + ((ch - 1) / 49) * 684;
    const x1 = xPos(chA);
    const x2 = xPos(chB);
    const mid = (x1 + x2) / 2;
    const span = chB - chA;
    const arcY = span === 0 ? 12 : Math.max(8, 36 - Math.min(28, span * 0.72));
    const ticks = [1, 12, 25, 37, 50].map((c) => {
      const tx = xPos(c);
      return `<line x1="${tx}" y1="42" x2="${tx}" y2="48" stroke="currentColor" opacity=".45"/><text x="${tx}" y="60" text-anchor="${c === 1 ? 'start' : c === 50 ? 'end' : 'middle'}" font-size="10" fill="currentColor" opacity=".68">${c === 1 ? 'Ch 1' : c}</text>`;
    }).join('');
    const curve = span === 0
      ? `<circle cx="${x1}" cy="34" r="9" fill="none" stroke="var(--gi-gold)" stroke-width="2.5"/>`
      : `<path d="M${x1} 42 Q${mid} ${arcY} ${x2} 42" fill="none" stroke="var(--gi-gold)" stroke-width="2.6" stroke-linecap="round"/>`;
    return `<svg class="gi-pair-arc" viewBox="0 0 720 66" role="img" aria-label="Arc connecting Genesis chapter ${chA} and chapter ${chB}">
      <line x1="18" y1="42" x2="702" y2="42" stroke="currentColor" stroke-width="3" opacity=".18" stroke-linecap="round"/>
      ${ticks}
      ${curve}
      <circle cx="${x1}" cy="42" r="5" fill="var(--gi-world)" stroke="var(--gi-canvas)" stroke-width="2"/>
      <circle cx="${x2}" cy="42" r="5" fill="var(--gi-chosen)" stroke="var(--gi-canvas)" stroke-width="2"/>
    </svg>`;
  }

  function show(index) {
    const [, badge, glyph, question, left, right, note] = pairs[index];
    Array.from(choices.children).forEach((node, i) => node.setAttribute('aria-pressed', String(i === index)));

    const chDiff = right[0] - left[0];
    const spanText = chDiff === 0
      ? `Inside chapter ${left[0]} · ${right[1] - left[1]} verses apart`
      : chDiff === 1
        ? `Ch. ${left[0]} → Ch. ${right[0]} · Adjacent chapter turn`
        : `Ch. ${left[0]} → Ch. ${right[0]} · ${chDiff} chapters apart`;

    const arcWrap = element('div', 'gi-pair-arc-wrap');
    arcWrap.setAttribute('data-contrast-guard-skip', '');
    const arcHead = element('div', 'gi-pair-arc-head');
    arcHead.append(element('span', 'gi-pair-badge', badge), element('span', 'gi-pair-span', spanText));
    arcWrap.append(arcHead);
    const arcHolder = element('div');
    arcHolder.innerHTML = arcSvg(left[0], right[0]);
    arcWrap.append(arcHolder);

    const spread = element('div', 'gen-spread');
    [left, right].forEach(([chapter, verse, phrase], sideIdx) => {
      const card = element('article');
      const text = book[chapter - 1][verse - 1];
      const ref = `Genesis ${chapter}:${verse}`;
      const link = element('a', '', ref + ' ↗');
      link.href = '#bpl-read';
      link.setAttribute('aria-label', 'Read ' + ref + ' in context');
      link.onclick = () => linkReaderPassage(main, chapter, verse);
      const quote = element('p');
      const start = text.indexOf(phrase);
      if (start < 0) quote.textContent = text;
      else quote.append(text.slice(0, start), element('mark', '', phrase), text.slice(start + phrase.length));
      card.append(link, quote);
      spread.append(card);
      if (sideIdx === 0) {
        const bridge = element('div', 'gi-pair-bridge');
        bridge.setAttribute('aria-hidden', 'true');
        bridge.append(element('span', 'gi-pair-bridge__glyph', glyph), element('span', '', chDiff === 0 ? 'Turn' : 'Link'));
        spread.append(bridge);
      }
    });

    const reveal = element('details');
    reveal.append(element('summary', '', 'Show connections & highlight key phrases'), element('p', '', note));
    reveal.ontoggle = () => spread.classList.toggle('revealed', reveal.open);
    study.replaceChildren(arcWrap, element('h2', '', question), spread, reveal);
  }

  pairs.forEach(([label, , , , left, right], index) => {
    const btn = button('', () => show(index));
    btn.append(document.createTextNode(label), element('small', '', `${left[0]}:${left[1]} ↔ ${right[0]}:${right[1]}`));
    choices.append(btn);
  });

  panel.append(choices, study, element('small', '', 'Berean Standard Bible · Public domain · Dashed underlines mark the phrases to compare.'));
  show(0);

  const anchor = main.querySelector('#genesis-at-a-glance') || main.querySelector('.bpl-hero');
  if (anchor) anchor.after(panel);

  const flow = main.querySelector('.bpl-learning-flow');
  if (flow) {
    for (const [id, label] of [['gen-pairs', 'Compare'], ['gi-arc', 'Story arc'], ['gi-journey', 'Map'], ['promise-family', 'Family tree']]) {
      const link = element('a', '', label);
      link.href = '#' + id;
      flow.append(link);
    }
  }
}

export function renderToledotInfographic(lab, { element, detail, reference, readPassage, GENESIS_CHAPTERS, GENESIS_KINDS, GENESIS_SECTIONS }) {
  const firstVerse = [0];
  for (const count of GENESIS_CHAPTERS) firstVerse.push(firstVerse.at(-1) + count);
  const total = firstVerse.at(-1);
  const verseNum = ([c, v]) => firstVerse[c - 1] + v;
  const x = ([c, v]) => 22 + (firstVerse[c - 1] + v - 1) / total * 716;
  const xEnd = ([c, v]) => x([c, v + 1]);

  const countsByKind = { prologue: 0, world: 0, line: 0, branch: 0 };
  const sectionSizes = GENESIS_SECTIONS.map(([, k, a, b]) => {
    const n = verseNum(b) - verseNum(a) + 1;
    countsByKind[k] += n;
    return n;
  });

  let current = 0;
  const wrap = element('div', 'gi-toledot-wrap');

  const controls = element('div', 'bible-lab-controls');
  const selectLabel = element('label', 'bible-lab-select', 'Jump to a heading');
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', 'Genesis section heading');
  GENESIS_SECTIONS.forEach(([title], i) => {
    const label = `${i ? `${i} · ${title}` : title} (${sectionSizes[i]} vv)`;
    picker.append(new Option(label, String(i)));
  });
  picker.addEventListener('change', () => show(Number(picker.value)));
  selectLabel.append(picker);

  const prev = document.createElement('button');
  prev.type = 'button';
  prev.textContent = '← Previous';
  prev.addEventListener('click', () => show(current - 1));

  const next = document.createElement('button');
  next.type = 'button';
  next.textContent = 'Next →';
  next.addEventListener('click', () => show(current + 1));

  controls.append(selectLabel, prev, next);

  const graphicWrap = element('div', 'gi-toledot-graphic');
  graphicWrap.setAttribute('data-contrast-guard-skip', '');
  const legendBar = element('div', 'gi-toledot-legend');
  const kindColors = {
    prologue: 'var(--gi-prologue)',
    world: 'var(--gi-world)',
    line: 'var(--gi-chosen)',
    branch: 'var(--gi-branch)'
  };
  Object.entries(GENESIS_KINDS).forEach(([k, [, label]]) => {
    const pct = ((countsByKind[k] / total) * 100).toFixed(1);
    const item = element('span', 'gi-legend-item');
    const swatch = element('span', 'gi-legend-swatch');
    swatch.style.background = kindColors[k];
    item.append(swatch, document.createTextNode(`${label} · ${countsByKind[k].toLocaleString()} vv (${pct}%)`));
    legendBar.append(item);
  });

  // 3 nested zoom cycles callout
  const zoomRow = element('div', 'gi-zoom-cycles');
  const cycles = [
    ['Zoom 1 · World → Abraham', [[4, 'Noah’s sons (41)'], [5, 'Shem (17)'], [6, 'Terah (377)']]],
    ['Zoom 2 · Ishmael → Isaac', [[7, 'Ishmael (7)'], [8, 'Isaac (364)']]],
    ['Zoom 3 · Esau → Jacob', [[9, 'Esau (44)'], [10, 'Jacob (448)']]]
  ];
  const zoomChips = [];
  cycles.forEach(([kicker, items]) => {
    const card = element('div', 'gi-zoom-card');
    card.append(element('span', 'gi-zoom-card__kicker', kicker));
    const flow = element('div', 'gi-zoom-card__flow');
    items.forEach(([idx, label], j) => {
      if (j > 0) flow.append(element('span', '', '→'));
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'gi-zoom-chip';
      chip.dataset.section = String(idx);
      chip.textContent = label;
      chip.addEventListener('click', () => show(idx));
      zoomChips.push(chip);
      flow.append(chip);
    });
    card.append(flow);
    zoomRow.append(card);
  });

  const detailHost = element('div');
  wrap.append(controls, graphicWrap, legendBar, zoomRow, detailHost);
  lab.append(wrap);

  function show(index) {
    current = Math.max(0, Math.min(GENESIS_SECTIONS.length - 1, index));
    picker.value = String(current);
    prev.disabled = current === 0;
    next.disabled = current === GENESIS_SECTIONS.length - 1;

    zoomChips.forEach((chip) => {
      chip.classList.toggle('is-active', Number(chip.dataset.section) === current);
    });

    const [title, kind, from, to, heading, contents, notice] = GENESIS_SECTIONS[current];
    const vv = sectionSizes[current];
    const pct = ((vv / total) * 100).toFixed(1);
    const ch12X = x([12, 1]);

    const blocks = GENESIS_SECTIONS.map(([t, k, a, b], i) => {
      const left = x(a);
      const width = Math.max(5, xEnd(b) - left);
      const chosen = i === current;
      const y = chosen ? 76 : 86;
      const h = chosen ? 54 : 36;
      const showCount = width >= 30;
      return `<g class="gi-toledot-block" role="button" tabindex="0" data-idx="${i}" aria-label="${i ? 'Account ' + i + ': ' + t : t}, ${sectionSizes[i]} verses">
        <rect class="gi-toledot-rect" x="${left + 0.8}" y="${y}" width="${width - 1.6}" height="${h}" rx="3" fill="${kindColors[k]}" opacity="${chosen ? '1' : '0.78'}" stroke="${chosen ? 'var(--gi-ink)' : 'transparent'}" stroke-width="${chosen ? '2.5' : '1'}"/>
        ${showCount ? `<text class="gi-toledot-count" x="${left + width / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="${chosen ? 12 : 10.5}" font-weight="800" pointer-events="none">${sectionSizes[i]}</text>` : ''}
      </g>`;
    }).join('');

    // Smart clamped callout label above the bar so it never collides with the Ch 12 divider
    const mid = (x(from) + xEnd(to)) / 2;
    const calloutText = current ? `Account ${current}: ${title} · ${vv} vv (${pct}%)` : `${title} · ${vv} vv (${pct}%)`;
    const anchor = mid < 190 ? 'start' : mid > 570 ? 'end' : 'middle';
    const textX = mid < 190 ? Math.max(24, mid - 6) : mid > 570 ? Math.min(736, mid + 6) : mid;

    const ticks = [1, 12, 25, 37, 50].map((c) => {
      const tx = x([c, 1]);
      return `<line x1="${tx}" y1="138" x2="${tx}" y2="145" stroke="var(--gi-ink)" stroke-width="1.4" opacity=".6"/><text x="${tx}" y="160" text-anchor="${c === 1 ? 'start' : c === 50 ? 'end' : 'middle'}" font-size="11.5" font-weight="700" class="gi-toledot-svg-muted">${c === 1 ? 'Ch. 1' : 'Ch. ' + c}</text>`;
    }).join('');

    // Separate composition bar directly beneath showing Ch. 1-11 vs Ch. 12-50
    const primevalW = ch12X - 22;
    const familyW = 738 - ch12X;

    graphicWrap.innerHTML = `<svg viewBox="0 0 760 202" role="img" aria-label="Genesis 1 to 50 drawn to scale by verses. Click any block to inspect it.">
      <!-- Top scope brackets cleanly above callout track -->
      <line x1="22" y1="26" x2="${ch12X - 4}" y2="26" stroke="var(--gi-world)" stroke-width="2.5" opacity=".7"/>
      <line x1="${ch12X + 4}" y1="26" x2="738" y2="26" stroke="var(--gi-chosen)" stroke-width="2.5" opacity=".7"/>
      <text x="${22 + primevalW / 2}" y="18" text-anchor="middle" font-size="11" font-weight="800" class="gi-toledot-scope--world">Ch. 1–11 · Whole world (19.5%)</text>
      <text x="${ch12X + familyW / 2}" y="18" text-anchor="middle" font-size="11" font-weight="800" class="gi-toledot-scope--family">Ch. 12–50 · One family (80.5%)</text>

      <!-- Active section callout on its own track (no divider collision!) -->
      <line x1="${mid}" y1="60" x2="${mid}" y2="75" class="gi-toledot-callout-line"/>
      <rect x="${Math.max(16, Math.min(480, textX - (anchor === 'start' ? 8 : anchor === 'end' ? 240 : 120)))}" y="37" width="0" height="0" opacity="0"/>
      <text x="${textX}" y="53" text-anchor="${anchor}" font-size="12.5" font-weight="800" class="gi-toledot-svg-ink">${calloutText}</text>

      <!-- Ch. 12 vertical divider stays inside the bar band so it never crosses callout text -->
      <line x1="${ch12X}" y1="73" x2="${ch12X}" y2="136" class="gi-toledot-divider"/>

      ${blocks}
      ${ticks}

      <!-- Bottom proportion summary bar -->
      <text x="22" y="180" font-size="10.5" font-weight="700" class="gi-toledot-svg-muted">Click any block above to explore — numbers inside blocks are exact BSB verse counts.</text>
      <rect x="22" y="187" width="${primevalW}" height="6" rx="3" fill="var(--gi-world)" opacity=".82"/>
      <rect x="${ch12X + 2}" y="187" width="${familyW - 2}" height="6" rx="3" fill="var(--gi-chosen)" opacity=".82"/>
    </svg>`;

    graphicWrap.querySelectorAll('.gi-toledot-block').forEach((g) => {
      const idx = Number(g.dataset.idx);
      g.addEventListener('click', () => show(idx));
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          show(idx);
        }
      });
    });

    const range = `Genesis ${from[0]}:${from[1]}–${to[0] === from[0] ? '' : to[0] + ':'}${to[1]}`;
    const card = detail(
      current ? `The account of ${title.toLowerCase().startsWith('the ') ? title.toLowerCase() : title}` : title,
      `${range} · ${GENESIS_KINDS[kind][1]}`,
      [['What follows', contents], ['Notice', notice]]
    );
    card.classList.add('gi-toledot-detail');

    const halfLabel = from[0] < 12 && to[0] >= 12
      ? 'Bridges Ch. 11 → family story'
      : from[0] < 12
        ? 'Whole-world half'
        : 'Family-story half';
    const metrics = element('div', 'gi-section-metrics');
    metrics.innerHTML = `
      <span class="gi-metric-pill"><b>${vv.toLocaleString()}</b> verses</span>
      <span class="gi-metric-pill"><b>${pct}%</b> of Genesis</span>
      <span class="gi-metric-pill">${halfLabel}</span>
    `;
    const quote = element('div', 'bible-lab-heading-verse');
    card.querySelector('h3').after(metrics, element('h4', '', (current ? 'The heading · ' : 'The close · ') + reference(heading) + ' · BSB'), quote);
    readPassage(quote, heading);
    detailHost.replaceChildren(card);
  }

  show(0);
}

export function renderFormingAndFilling({ element, button, select }) {
  const realms = [
    ['Day 1', 'Light and darkness separated', 'Genesis 1:3–5', 'd1', '#b88424'],
    ['Day 2', 'Sky above, waters below', 'Genesis 1:6–8', 'd2', '#356f7d'],
    ['Day 3', 'Dry land and plants', 'Genesis 1:9–13', 'd3', '#4f7742']
  ];
  const fillers = [
    ['Day 4', 'Sun, moon, and stars', 'Genesis 1:14–19', 0, 'd4', 'They “rule the day and the night” and “separate the light from the darkness” (1:18), echoing Day 1 word for word.'],
    ['Day 5', 'Sea creatures and birds', 'Genesis 1:20–23', 1, 'd5', 'Fish fill the waters and birds fill the sky that Day 2 separated.'],
    ['Day 6', 'Land animals and humans', 'Genesis 1:24–31', 2, 'd6', 'They live on Day 3’s dry land, and Day 3’s plants are given to them for food (1:29–30).']
  ];

  const section = element('div', 'gi-forming');
  const head = element('div', 'gi-forming-head');
  const headText = element('div');
  headText.append(
    element('h3', '', 'Forming and filling: the symmetry of Genesis 1'),
    element('p', '', 'Genesis 1:2 calls the earth “formless and void.” Days 1–3 give it form by separating realms; Days 4–6 fill those realms. Match each filling day to watch the connecting ribbons draw.')
  );
  const actions = element('div', 'gi-forming-actions');
  head.append(headText, actions);

  const board = element('div', 'gi-forming-board');
  const leftLabel = element('p', 'gi-forming-col-label gi-forming-col-label--left', 'Days 1–3 · Forming');
  const rightLabel = element('p', 'gi-forming-col-label gi-forming-col-label--right', 'Days 4–6 · Filling');
  const leftCol = element('div', 'gi-forming-col gi-forming-col--left');
  const bridge = element('div', 'gi-forming-bridge');
  bridge.setAttribute('aria-hidden', 'true');
  const rightCol = element('div', 'gi-forming-col gi-forming-col--right');

  const leftCards = realms.map(([day, title, ref, art, color]) => {
    const card = element('article', 'gi-day-card');
    const icon = element('div', 'gi-day-icon');
    icon.innerHTML = DAY_ART[art];
    const body = element('div');
    const meta = element('div', 'gi-day-meta');
    const dot = element('span', 'gi-day-dot');
    dot.style.background = color;
    meta.append(dot, document.createTextNode(`${day} · ${ref}`));
    body.append(meta, element('h4', '', title));
    card.append(icon, body);
    leftCol.append(card);
    return card;
  });

  const choices = fillers.map(([day, title, ref, , art], i) => {
    const card = element('article', 'gi-day-card');
    const icon = element('div', 'gi-day-icon');
    icon.innerHTML = DAY_ART[art];
    const body = element('div');
    const meta = element('div', 'gi-day-meta');
    meta.textContent = `${day} · ${ref}`;
    const pick = select(`${day} fills…`, ['Choose a realm', ...realms.map(([d, r]) => `${d} · ${r}`)], () => {
      card.dataset.state = '';
      why.textContent = '';
      result.replaceChildren();
      day7.classList.remove('is-lit');
      drawRibbons(false);
    });
    const why = element('p', 'gi-day-why');
    body.append(meta, element('h4', '', title), pick.wrapper, why);
    card.append(icon, body);
    rightCol.append(card);
    return { pick, card, why };
  });

  board.append(leftLabel, rightLabel, leftCol, bridge, rightCol);

  const day7 = element('div', 'gi-day7-banner');
  const d7Icon = element('div', 'gi-day-icon');
  d7Icon.innerHTML = DAY_ART.d7;
  const d7Body = element('div');
  d7Body.append(
    element('div', 'gi-day-meta', 'Day 7 · Capstone · Genesis 2:1–3'),
    element('p', '', 'No realm is formed or filled, and there is no “evening and morning.” God rests, blesses the day, and sets it apart.')
  );
  day7.append(d7Icon, d7Body);

  const result = element('div', 'bible-lab-result');
  result.setAttribute('aria-live', 'polite');

  let lastChecked = false;
  function drawRibbons(checked = lastChecked) {
    lastChecked = checked;
    const bridgeRect = bridge.getBoundingClientRect();
    const h = Math.max(1, bridgeRect.height);
    const w = Math.max(1, bridgeRect.width);
    const centerY = (el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2 - bridgeRect.top;
    };
    const paths = choices.map(({ pick, card }, rightIdx) => {
      const val = Number(pick.input.value) - 1;
      if (val < 0 || val > 2) return '';
      const target = fillers[rightIdx][3];
      const ok = val === target;
      const y1 = bridgeRect.height > 0 ? centerY(leftCards[val]) : [56, 172, 288][val];
      const y2 = bridgeRect.height > 0 ? centerY(card) : [56, 172, 288][rightIdx];
      const vw = bridgeRect.height > 0 ? w : 92;
      const color = checked ? (ok ? 'var(--gi-right)' : 'var(--gi-wrong)') : realms[val][4];
      const dash = checked && !ok ? ' stroke-dasharray="6 4"' : '';
      return `<path d="M0 ${y1} C${vw * 0.5} ${y1}, ${vw * 0.5} ${y2}, ${vw} ${y2}" fill="none" stroke="${color}" stroke-width="${checked ? 4 : 3.5}" stroke-linecap="round"${dash} opacity=".92"/>
        <circle cx="4" cy="${y1}" r="4.5" fill="${color}"/>
        <circle cx="${vw - 4}" cy="${y2}" r="4.5" fill="${color}"/>`;
    }).join('');
    const vbH = bridgeRect.height > 0 ? h : 344;
    const vbW = bridgeRect.height > 0 ? w : 92;
    bridge.innerHTML = `<svg viewBox="0 0 ${vbW} ${vbH}">${paths}</svg>`;
  }
  window.addEventListener('resize', () => drawRibbons(lastChecked));

  const checkBtn = button('Check matches', () => {
    let right = 0;
    choices.forEach(({ pick, card, why }, i) => {
      const ok = Number(pick.input.value) - 1 === fillers[i][3];
      right += ok ? 1 : 0;
      card.dataset.state = ok ? 'right' : 'wrong';
      why.textContent = (ok ? '✓ ' : `✗ Matches ${realms[fillers[i][3]][0]}. `) + fillers[i][5];
    });
    drawRibbons(true);
    day7.classList.toggle('is-lit', right === 3);
    result.replaceChildren(
      element('p', '', `${right} of 3 matched.`),
      element('p', 'bible-lab-caption', 'Readers who take the days in sequence and readers who see a literary framework both notice this symmetry. It shows how Genesis 1 is built; on its own it does not settle how long the days were.')
    );
  });

  const revealBtn = button('Show full pattern', () => {
    choices.forEach(({ pick, card, why }, i) => {
      pick.input.value = String(fillers[i][3] + 1);
      card.dataset.state = 'right';
      why.textContent = '✓ ' + fillers[i][5];
    });
    drawRibbons(true);
    day7.classList.add('is-lit');
    result.replaceChildren(element('p', '', 'All 3 pairs connected — Days 1–3 form the three realms that Days 4–6 fill, crowned by rest on Day 7.'));
  });

  const resetBtn = button('Reset', () => {
    choices.forEach(({ pick, card, why }) => {
      pick.input.value = '0';
      card.dataset.state = '';
      why.textContent = '';
    });
    drawRibbons(false);
    day7.classList.remove('is-lit');
    result.replaceChildren();
  });

  actions.append(checkBtn, revealBtn, resetBtn);
  drawRibbons(false);
  section.append(head, board, day7, result);
  return section;
}

export function renderFracturePromiseArc({ main, element }) {
  const card = element('section', 'bpl-card gi-arc-card');
  card.id = 'gi-arc';
  card.setAttribute('aria-labelledby', 'gi-arc-title');

  const head = element('div', 'gi-arc-head');
  const titleBox = element('div');
  const h2 = element('h2', '', 'The rhythm of Genesis: fracture & promise');
  h2.id = 'gi-arc-title';
  titleBox.append(element('p', 'bpl-label', 'Visual story arc'), h2);
  head.append(titleBox, element('p', '', 'Follow the tension from Eden to Egypt. Select any stop to see what breaks and what God promises next.'));

  const graphicWrap = element('div', 'gi-arc-graphic');
  graphicWrap.setAttribute('data-contrast-guard-skip', '');
  const panel = element('div', 'gi-arc-panel');
  panel.setAttribute('aria-live', 'polite');
  const metaRow = element('div', 'gi-arc-meta');

  let active = 0;

  function draw() {
    const xs = [68, 198, 328, 458, 588, 718];
    const curve = FRACTURE_PROMISE_STOPS.map((s, i) => `${i === 0 ? 'M' : 'L'}${xs[i]} ${s.y}`).join(' ');
    const smooth = `M${xs[0]} ${FRACTURE_PROMISE_STOPS[0].y} ` +
      FRACTURE_PROMISE_STOPS.slice(1).map((s, i) => {
        const px = xs[i];
        const py = FRACTURE_PROMISE_STOPS[i].y;
        const mx = (px + xs[i + 1]) / 2;
        return `C${mx} ${py}, ${mx} ${s.y}, ${xs[i + 1]} ${s.y}`;
      }).join(' ');

    const nodes = FRACTURE_PROMISE_STOPS.map((s, i) => {
      const cx = xs[i];
      const cy = s.y;
      const isOn = i === active;
      const fill = i === 0 ? 'var(--gi-prologue)' : i >= 4 ? 'var(--gi-chosen)' : 'var(--gi-wrong)';
      return `<g class="gi-arc-stop" role="button" tabindex="0" data-stop="${i}" aria-label="${s.short} (${s.range})">
        <rect x="${cx - 52}" y="8" width="104" height="158" rx="8" fill="transparent"/>
        <circle class="gi-arc-ring" cx="${cx}" cy="${cy}" r="${isOn ? 14 : 10}" fill="var(--gi-surface)" stroke="${isOn ? 'var(--gi-navy)' : fill}" stroke-width="${isOn ? 3.5 : 2.5}"/>
        <circle cx="${cx}" cy="${cy}" r="${isOn ? 6 : 4.5}" fill="${fill}"/>
        <text x="${cx}" y="142" text-anchor="middle" font-size="12" font-weight="${isOn ? 800 : 700}" fill="${isOn ? 'var(--gi-navy)' : 'var(--gi-ink)'}">${s.short}</text>
        <text x="${cx}" y="158" text-anchor="middle" font-size="10.5" fill="var(--gi-muted)">${s.range}</text>
      </g>`;
    }).join('');

    graphicWrap.innerHTML = `<svg viewBox="0 0 786 184" role="img" aria-label="Six-stop tension arc from Creation through Egypt">
      <line x1="28" y1="38" x2="758" y2="38" stroke="var(--gi-right)" stroke-width="1" stroke-dasharray="4 4" opacity=".45"/>
      <text x="758" y="20" text-anchor="end" font-size="10" font-weight="800" fill="var(--gi-right)">SHALOM / PROMISE</text>
      <line x1="28" y1="124" x2="758" y2="124" stroke="var(--gi-wrong)" stroke-width="1" stroke-dasharray="4 4" opacity=".45"/>
      <text x="28" y="139" font-size="10" font-weight="800" fill="var(--gi-wrong)">DEEPEST FRACTURE</text>
      <g transform="translate(0,12)">
        <path d="${smooth}" fill="none" stroke="var(--gi-gold)" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>
        <path d="${curve}" fill="none" opacity="0"/>
        ${nodes}
      </g>
    </svg>`;

    graphicWrap.querySelectorAll('.gi-arc-stop').forEach((node) => {
      const idx = Number(node.dataset.stop);
      node.addEventListener('click', () => { active = idx; draw(); });
      node.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          active = idx;
          draw();
        }
      });
    });

    const stop = FRACTURE_PROMISE_STOPS[active];
    const frac = element('article', 'gi-arc-box gi-arc-box--fracture');
    frac.append(
      element('p', 'gi-arc-box__kicker', active === 0 ? 'Starting point' : 'Fracture'),
      element('h3', '', stop.fractureTitle),
      element('p', '', stop.fracture)
    );
    const prom = element('article', 'gi-arc-box gi-arc-box--promise');
    prom.append(
      element('p', 'gi-arc-box__kicker', 'Promise & mercy'),
      element('h3', '', stop.promiseTitle),
      element('p', '', stop.promise)
    );
    panel.replaceChildren(frac, prom);

    const readLink = element('a', '', `Read Genesis ${stop.linkChapter}:${stop.linkVerse} in context ↗`);
    readLink.href = '#bpl-read';
    readLink.onclick = () => linkReaderPassage(main, stop.linkChapter, stop.linkVerse);
    metaRow.replaceChildren(element('span', '', `Stop ${active + 1} of 6 · ${stop.short} (${stop.range})`), readLink);
  }

  card.append(head, graphicWrap, panel, metaRow);
  draw();

  const lab = main.querySelector('#bible-signature-lab');
  if (lab) lab.after(card);
}

export function renderJourneyMap({ main, element, button }) {
  const engine = window.EarthEngine;
  if (!engine || !window.d3) return;

  const card = element('section', 'bpl-card gi-journey-card');
  card.id = 'gi-journey';
  card.setAttribute('aria-labelledby', 'gi-journey-title');

  const h2 = element('h2', '', 'Follow the promise across the map');
  h2.id = 'gi-journey-title';
  card.append(
    element('p', 'bpl-label', 'Real-geography route infographic'),
    h2,
    element('p', '', 'Genesis moves across three major regions: Mesopotamia in the east, Canaan along the Mediterranean, and Egypt to the southwest. Step through the five movements below.')
  );

  const stepsRow = element('div', 'gi-journey-steps');
  stepsRow.setAttribute('role', 'group');
  stepsRow.setAttribute('aria-label', 'Movements in Genesis');

  const layout = element('div', 'gi-journey-layout');
  const mapBox = element('div', 'gi-journey-map');
  mapBox.setAttribute('data-contrast-guard-skip', '');
  const detailBox = element('aside', 'gi-map-detail');
  detailBox.setAttribute('aria-live', 'polite');
  layout.append(mapBox, detailBox);

  const credit = element('p', 'gi-map-credit', 'Coastlines: Natural Earth 1:50m (public domain) via EarthEngine. Straight connectors show approximate narrative sequence between named places, not exact ancient caravan tracks. Ur, Haran, and Goshen placements follow standard scholarly identifications.');
  card.append(stepsRow, layout, credit);

  const width = 760;
  const height = 400;
  const projection = engine.projection('equirectangular', {
    geometry: { type: 'MultiPoint', coordinates: [[29, 28.5], [48.5, 38.5]] },
    extent: [[20, 20], [width - 20, height - 20]]
  });

  let landPath = '';
  let active = 0;

  function render() {
    Array.from(stepsRow.children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)));
    const leg = JOURNEY_LEGS[active];

    const legCoords = (l) => [
      JOURNEY_PLACES[l.from].slice(0, 2),
      ...(l.via || []).map((n) => JOURNEY_PLACES[n].slice(0, 2)),
      JOURNEY_PLACES[l.to].slice(0, 2)
    ];

    const kmBetween = (coords) => {
      let sum = 0;
      for (let i = 1; i < coords.length; i++) sum += window.d3.geoDistance(coords[i - 1], coords[i]) * 6371;
      return Math.round(sum / 10) * 10;
    };

    const activeCoords = legCoords(leg);
    const activeKm = kmBetween(activeCoords) * (leg.roundTrip ? 2 : 1);

    const routesSvg = JOURNEY_LEGS.map((l, i) => {
      const pts = legCoords(l).map((c) => projection(c).join(',')).join(' ');
      const cls = i === active ? 'gi-map-route gi-map-route--active' : 'gi-map-route';
      return `<polyline class="${cls}" points="${pts}"/>`;
    }).join('');

    const pinsSvg = Object.entries(JOURNEY_PLACES).map(([name, [lon, lat, [dx, dy], anchor]]) => {
      const [px, py] = projection([lon, lat]);
      const isEnd = name === leg.from || name === leg.to || (leg.via || []).includes(name);
      return `<g>
        <circle cx="${px}" cy="${py}" r="${isEnd ? 6.5 : 4}" fill="${isEnd ? 'var(--gi-gold)' : 'var(--gi-world)'}" stroke="var(--gi-ink)" stroke-width="${isEnd ? 2 : 1.2}"/>
        <text class="gi-map-label" x="${px + dx}" y="${py + dy}" text-anchor="${anchor}">${name}</text>
      </g>`;
    }).join('');

    mapBox.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Map of the ancient Near East highlighting ${leg.from} to ${leg.to}">
      <path class="gi-map-land" d="${landPath}"/>
      ${routesSvg}
      ${pinsSvg}
      <text x="${width - 18}" y="26" text-anchor="end" font-size="11" font-weight="800" fill="var(--gi-ink)" opacity=".7">N ↑</text>
    </svg>`;

    detailBox.replaceChildren(
      element('p', 'bpl-label', leg.ref),
      element('h3', '', leg.title),
      element('p', '', leg.note),
      element('p', 'gi-kpi__sub', `Who: ${leg.who}`),
      element('p', 'gi-kpi__sub', `Straight-line span${leg.roundTrip ? ' (round trip)' : ''}: ~${activeKm.toLocaleString()} km`),
      element('p', 'gi-kpi__sub', leg.context)
    );
  }

  JOURNEY_LEGS.forEach((leg, i) => {
    const b = button(leg.label, () => { active = i; render(); });
    b.className = 'gi-journey-step';
    stepsRow.append(b);
  });

  render();
  engine.load().then((data) => {
    landPath = engine.path(projection, data.land);
    render();
  }).catch(() => {});

  const arcCard = main.querySelector('#gi-arc') || main.querySelector('#bible-signature-lab');
  if (arcCard) arcCard.after(card);
}
