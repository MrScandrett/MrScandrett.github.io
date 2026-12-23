// Interactive infographic suite for lessons/bible-studies/exodus.html.
// Uses local BSB scripture data (public domain) and EarthEngine Natural Earth
// coastlines for real geographic orientation.

const EXODUS_TOTAL_VERSES = 1213;

const EXODUS_MOVEMENTS = [
  {
    title: 'Oppression & Call',
    short: '1–4',
    ref: 'Exodus 1:1–4:31',
    act: 'Act I · Egypt',
    verses: 100,
    color: 'var(--ei-egypt)',
    preview: [1, 7, 1, 12],
    summary: 'Israel multiplies under harsh forced labor, Moses is rescued from the Nile and flees to Midian, and God reveals His name at the burning bush.',
    notice: 'Chapter 1 echoes Genesis 1:28 (“fruitful… multiplied… filled the land”). God’s promise outlasts Pharaoh’s decree.'
  },
  {
    title: 'Signs & Contest',
    short: '5–11',
    ref: 'Exodus 5:1–11:10',
    act: 'Act I · Egypt',
    verses: 184,
    color: '#b45a2a',
    preview: [5, 1, 5, 2],
    summary: 'Pharaoh asks, “Who is the LORD?” Nine signs escalate across Egypt’s land, sky, and royal household as the narrative tracks whose heart hardens.',
    notice: 'Moses does not merely ask for escape — he demands Israel’s freedom “so that they may hold a feast to Me in the wilderness” (5:1).'
  },
  {
    title: 'Passover & Sea',
    short: '12–15',
    ref: 'Exodus 12:1–15:21',
    act: 'Act I · Egypt',
    verses: 125,
    color: 'var(--ei-sea)',
    preview: [14, 13, 14, 14],
    summary: 'The tenth plague and Passover meal establish Israel’s founding memorial. God parts the sea and Israel answers with the Song of the Sea.',
    notice: 'Narrative (chapter 14) immediately becomes worship and poetry (chapter 15) so the rescue can be remembered and sung.'
  },
  {
    title: 'Wilderness Way',
    short: '15–18',
    ref: 'Exodus 15:22–18:27',
    act: 'Act II · Wilderness',
    verses: 85,
    color: 'var(--ei-wild)',
    preview: [15, 25, 15, 26],
    summary: 'Between Egypt and Sinai, the freed people meet bitter water, hunger, thirst, Amalek, and leadership fatigue — learning daily trust.',
    notice: 'Before receiving the Ten Commandments, Israel receives manna, Sabbath rest (ch. 16), water from the rock, and shared justice (ch. 18).'
  },
  {
    title: 'Sinai Covenant',
    short: '19–24',
    ref: 'Exodus 19:1–24:18',
    act: 'Act III · Sinai',
    verses: 169,
    color: 'var(--ei-sinai)',
    preview: [19, 4, 19, 6],
    summary: 'At Sinai God calls Israel a “kingdom of priests and a holy nation,” speaks the Ten Words, gives the Book of the Covenant, and seals the covenant.',
    notice: 'Exodus 20:2 states the rescue before 20:3 gives the first command. Covenant law describes how a freed people live.'
  },
  {
    title: 'Tabernacle Plans',
    short: '25–31',
    ref: 'Exodus 25:1–31:18',
    act: 'Act III · Sinai',
    verses: 243,
    color: 'var(--ei-plans)',
    preview: [25, 8, 25, 9],
    summary: 'Seven chapters design a portable sanctuary, ark, table, lampstand, altar, priests’ garments, and Sabbath sign — so God can dwell in the camp.',
    notice: 'Many readers rush past these chapters, yet Exodus devotes nearly a third of its length to God’s plan to live with His people.'
  },
  {
    title: 'Calf, Mercy & Glory',
    short: '32–40',
    ref: 'Exodus 32:1–40:38',
    act: 'Act III · Sinai',
    verses: 307,
    color: 'var(--ei-glory)',
    preview: [40, 34, 40, 35],
    summary: 'Israel breaks the covenant with the golden calf. Moses intercedes, God reveals His compassionate name, the sanctuary is built, and the glory fills the tent.',
    notice: 'The book ends not with escape from Egypt, but with God’s presence filling the dwelling place — guiding Israel by cloud and fire.'
  }
];

const PLAGUE_ICONS = {
  blood: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5 C20 5 9 19 9 26 a11 11 0 0 0 22 0 C31 19 20 5 20 5 Z" fill="#a63628"/><path d="M15 26 a5 5 0 0 0 4 5" fill="none" stroke="#f7cfc8" stroke-width="2" stroke-linecap="round"/></svg>`,
  frogs: `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="24" rx="12" ry="9" fill="#4f824b"/><circle cx="14" cy="14" r="4" fill="#4f824b"/><circle cx="26" cy="14" r="4" fill="#4f824b"/><circle cx="14" cy="14" r="1.7" fill="#fff"/><circle cx="26" cy="14" r="1.7" fill="#fff"/><path d="M14 26 q6 4 12 0" fill="none" stroke="#244022" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  gnats: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="12" cy="15" r="2.2" fill="#4f483d"/><circle cx="21" cy="10" r="2.4" fill="#4f483d"/><circle cx="29" cy="17" r="2" fill="#4f483d"/><circle cx="16" cy="25" r="2.5" fill="#4f483d"/><circle cx="26" cy="28" r="2.2" fill="#4f483d"/><circle cx="8" cy="28" r="1.7" fill="#6f6556"/><circle cx="32" cy="10" r="1.6" fill="#6f6556"/></svg>`,
  flies: `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="14" cy="16" rx="7" ry="4" transform="rotate(-24 14 16)" fill="#a8c0c9" opacity=".9"/><ellipse cx="26" cy="16" rx="7" ry="4" transform="rotate(24 26 16)" fill="#a8c0c9" opacity=".9"/><ellipse cx="20" cy="24" rx="5.5" ry="9" fill="#2c3338"/><circle cx="20" cy="14" r="3.6" fill="#1e2326"/></svg>`,
  livestock: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 14 Q11 8 15 12 M31 14 Q29 8 25 12" fill="none" stroke="#7d5837" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="20" cy="23" rx="10" ry="8" fill="#8b623f"/><circle cx="16.5" cy="20" r="1.3" fill="#fff"/><circle cx="23.5" cy="20" r="1.3" fill="#fff"/><ellipse cx="20" cy="27" rx="5" ry="3" fill="#d9c2a6"/></svg>`,
  boils: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="#d9b28c"/><circle cx="15" cy="16" r="4" fill="#a84332"/><circle cx="26" cy="21" r="4.8" fill="#a84332"/><circle cx="16" cy="27" r="3" fill="#b8563f"/><circle cx="14.5" cy="15.2" r="1.3" fill="#f7dec2"/><circle cx="25.2" cy="20" r="1.6" fill="#f7dec2"/></svg>`,
  hail: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 18 Q13 10 20 11 Q26 7 31 13 Q35 14 34 19 H10 Z" fill="#5e7280"/><path d="M21 18 L17 26 H22 L19 35" fill="none" stroke="#e0a92b" stroke-width="2.4" stroke-linejoin="round"/><circle cx="12" cy="27" r="2.6" fill="#cfe4ef"/><circle cx="28" cy="28" r="2.6" fill="#cfe4ef"/><circle cx="25" cy="34" r="2" fill="#cfe4ef"/></svg>`,
  locusts: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 24 Q18 14 33 17 Q24 25 8 24 Z" fill="#6f8034"/><path d="M17 23 L12 31 M22 23 L26 32" stroke="#4a5722" stroke-width="2.2" stroke-linecap="round"/><path d="M31 17 L36 12 M32 19 L37 18" stroke="#4a5722" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  darkness: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="4" width="32" height="32" rx="8" fill="#17242e"/><circle cx="20" cy="20" r="10" fill="#2b3f4e"/><path d="M24 12 A9 9 0 1 0 28 24 A7 7 0 1 1 24 12 Z" fill="#d9c68a" opacity=".5"/></svg>`,
  firstborn: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 34 V16 L20 10 L28 16 V34" fill="none" stroke="#6f5335" stroke-width="2.8" stroke-linejoin="round"/><path d="M11 16 H29" stroke="#a63628" stroke-width="4" stroke-linecap="round"/><path d="M12 17 V24 M28 17 V24" stroke="#a63628" stroke-width="3" stroke-linecap="round"/><rect x="17" y="23" width="6" height="11" fill="#1d3544" opacity=".45"/></svg>`
};

// All heart-hardening subjects verified against Exodus 7–14 (BSB).
const PLAGUES = [
  {
    n: 1, name: 'Blood', icon: 'blood', ref: 'Exodus 7:14–25', cycle: 'Cycle 1 · Morning warning',
    heart: 'passive', heartLabel: 'Passive (“was hardened”)', heartRef: '7:22',
    goshen: false, magicians: 'Imitated the sign',
    contest: 'Often read against Egypt’s dependence on the Nile and its life-giving flood.',
    summary: 'The Nile’s water turns to blood, fish die, and Egyptians dig beside the river for drinking water.'
  },
  {
    n: 2, name: 'Frogs', icon: 'frogs', ref: 'Exodus 8:1–15', cycle: 'Cycle 1 · Direct warning',
    heart: 'pharaoh', heartLabel: 'Pharaoh hardened', heartRef: '8:15',
    goshen: false, magicians: 'Imitated the sign',
    contest: 'Frogs overrun riverbanks, houses, beds, and ovens — turning a familiar creature into chaos.',
    summary: 'When Moses prays and the frogs die, Pharaoh sees relief and hardens his own heart.'
  },
  {
    n: 3, name: 'Gnats', icon: 'gnats', ref: 'Exodus 8:16–19', cycle: 'Cycle 1 · Unannounced',
    heart: 'passive', heartLabel: 'Passive (“was hardened”)', heartRef: '8:19',
    goshen: false, magicians: 'Failed (“finger of God”)',
    contest: 'Dust itself becomes a plague; Pharaoh’s magicians admit they cannot copy it.',
    summary: 'Aaron strikes the dust of Egypt. For the first time, Egypt’s experts confess this is “the finger of God.”'
  },
  {
    n: 4, name: 'Flies', icon: 'flies', ref: 'Exodus 8:20–32', cycle: 'Cycle 2 · Morning warning',
    heart: 'pharaoh', heartLabel: 'Pharaoh hardened', heartRef: '8:32',
    goshen: true, magicians: 'Not mentioned',
    contest: 'A visible distinction begins: the LORD sets apart Goshen where Israel lives.',
    summary: 'Swarms fill Egyptian houses while Goshen is spared — so Pharaoh will know the LORD is in the land.'
  },
  {
    n: 5, name: 'Livestock', icon: 'livestock', ref: 'Exodus 9:1–7', cycle: 'Cycle 2 · Direct warning',
    heart: 'passive', heartLabel: 'Passive (“unyielding”)', heartRef: '9:7',
    goshen: true, magicians: 'Not mentioned',
    contest: 'Strikes economic strength and wealth; Israel’s herds remain completely alive.',
    summary: 'Pharaoh sends observers to check Goshen, confirms not one Israelite animal died, yet stays unyielding.'
  },
  {
    n: 6, name: 'Boils', icon: 'boils', ref: 'Exodus 9:8–12', cycle: 'Cycle 2 · Unannounced',
    heart: 'lord', heartLabel: 'LORD hardened', heartRef: '9:12',
    goshen: false, magicians: 'Unable to stand',
    contest: 'First plague where the explicit subject shifts to “the LORD hardened Pharaoh’s heart.”',
    summary: 'Soot from a kiln turns into painful boils; even the magicians cannot stand before Moses.'
  },
  {
    n: 7, name: 'Hail', icon: 'hail', ref: 'Exodus 9:13–35', cycle: 'Cycle 3 · Morning warning',
    heart: 'pharaoh', heartLabel: 'Pharaoh hardened', heartRef: '9:34',
    goshen: true, magicians: 'Not mentioned',
    contest: 'A warning lets Egyptians who fear the LORD bring servants and livestock inside.',
    summary: 'Fire and hail strike Egypt’s fields, sparing Goshen. Pharaoh briefly confesses “I have sinned,” then reverses.'
  },
  {
    n: 8, name: 'Locusts', icon: 'locusts', ref: 'Exodus 10:1–20', cycle: 'Cycle 3 · Direct warning',
    heart: 'lord', heartLabel: 'LORD hardened', heartRef: '10:20',
    goshen: false, magicians: 'Officials urge surrender',
    contest: 'Officials ask Pharaoh, “Do you not yet realize that Egypt is ruined?”',
    summary: 'An east wind carries locusts that strip every plant the hail left standing.'
  },
  {
    n: 9, name: 'Darkness', icon: 'darkness', ref: 'Exodus 10:21–29', cycle: 'Cycle 3 · Unannounced',
    heart: 'lord', heartLabel: 'LORD hardened', heartRef: '10:27',
    goshen: true, magicians: 'Not mentioned',
    contest: 'Often read against Egyptian reverence for the sun god Ra; Israel has light in their homes.',
    summary: 'Three days of thick darkness freeze Egypt in place, foreshadowing judgment on Egypt’s claims.'
  },
  {
    n: 10, name: 'Firstborn', icon: 'firstborn', ref: 'Exodus 11–12', cycle: 'Climax · Passover night',
    heart: 'lord', heartLabel: 'LORD hardens (11:10; 14:4)', heartRef: '11:10',
    goshen: true, magicians: 'Not mentioned',
    contest: 'Israel is spared through the Passover lamb, blood on the doorposts, and a lasting meal.',
    summary: 'The final blow answers Pharaoh’s violence against Israel’s sons (ch. 1) and turns rescue into an annual memorial.'
  }
];

const ARC_STOPS = [
  {
    short: 'Slavery',
    range: 'Exod 1–2',
    y: 112,
    tensionTitle: 'Bitter labor & threatened sons',
    tension: 'A new king forgets Joseph and forces Israel into ruthless brick-and-mortar labor, even ordering Hebrew newborn boys killed.',
    mercyTitle: 'God hears, remembers & sees',
    mercy: 'The midwives resist, Moses is rescued from the Nile, and 2:24–25 turns the whole story: “God heard… remembered… saw… and took notice.”',
    linkRef: 'Exodus 2:23–25'
  },
  {
    short: 'Bush',
    range: 'Exod 3–4',
    y: 80,
    tensionTitle: 'A reluctant messenger',
    tension: 'Moses asks five questions of doubt — starting with “Who am I?” (3:11) — before confronting an empire.',
    mercyTitle: '“I AM” & “I will be with you”',
    mercy: 'God reveals His covenant name forever (3:14–15) and promises Moses a sign: worship on this very mountain.',
    linkRef: 'Exodus 3:1–15'
  },
  {
    short: 'Sea',
    range: 'Exod 12–15',
    y: 38,
    tensionTitle: 'Pursued to the water’s edge',
    tension: 'Passover brings freedom in haste, only for Egypt’s chariots to pin Israel between the army and the sea.',
    mercyTitle: 'Deliverance becomes a song',
    mercy: 'An east wind divides the sea into dry ground (14:21). Israel crosses and sings: “The LORD is my strength and my song” (15:2).',
    linkRef: 'Exodus 14:21–31'
  },
  {
    short: 'Sinai',
    range: 'Exod 19–24',
    y: 26,
    tensionTitle: 'Awe at a holy mountain',
    tension: 'Thunder, smoke, and trumpet blasts show that approaching a holy God is serious, not casual.',
    mercyTitle: 'A covenant vocation',
    mercy: 'God carries Israel “on eagles’ wings” (19:4), calls them a “kingdom of priests,” and grounds the Ten Commandments in rescue (20:2).',
    linkRef: 'Exodus 20:1–17'
  },
  {
    short: 'Golden Calf',
    range: 'Exod 32–34',
    y: 96,
    tensionTitle: 'Immediate breach of trust',
    tension: 'Weeks after hearing “no other gods,” the people cast a golden calf and credit it with bringing them out of Egypt (32:4).',
    mercyTitle: 'Intercession & the Name proclaimed',
    mercy: 'Moses pleads for the people. God relents and declares Himself “compassionate and gracious, slow to anger, abounding in loving devotion” (34:6).',
    linkRef: 'Exodus 32:1–14'
  },
  {
    short: 'Glory',
    range: 'Exod 40',
    y: 24,
    tensionTitle: 'Even Moses cannot enter yet',
    tension: 'The cloud settles so densely over the Tent of Meeting that Moses stands outside — echoing a tension Leviticus will take up next.',
    mercyTitle: 'God dwells among His people',
    mercy: 'From brick kilns to a sanctuary in the camp: cloud by day and fire by night guide Israel through every journey (40:34–38).',
    linkRef: 'Exodus 40:34–38'
  }
];

const JOURNEY_PLACES = {
  Goshen: [31.85, 30.55, [-8, -10], 'end'],
  'Sea Crossing?': [32.55, 30.12, [10, -8], 'start'],
  'Wilderness of Sin': [33.25, 29.02, [-10, 6], 'end'],
  Rephidim: [33.62, 28.72, [-11, 12], 'end'],
  'Mt. Sinai (trad.)': [33.975, 28.539, [0, 27], 'middle']
};

const ALT_SINAI = {
  label: 'Alternative region (NW Arabia)',
  coords: [35.30, 28.65]
};

const JOURNEY_STOPS = [
  {
    label: '1 · Goshen',
    ref: 'Exodus 1:11; 12:37',
    place: 'Goshen',
    title: 'Leaving the Nile Delta',
    note: 'Israel sets out from Rameses in the eastern Nile Delta toward Succoth, leaving the irrigated farmland behind for the dry desert edge.',
    context: 'Goshen is usually placed around Wadi Tumilat in the eastern Delta, though exact borders are uncertain.'
  },
  {
    label: '2 · Sea crossing',
    ref: 'Exodus 14:2–22',
    place: 'Sea Crossing?',
    title: 'Yam Suph (“Sea of Reeds”)',
    note: 'The Hebrew phrase yam suph is traditionally rendered “Red Sea” and literally means “Sea of Reeds.” Scholars propose several crossings between the Mediterranean lagoons and the gulfs.',
    context: 'This marker indicates the general northern corridor, not a confirmed archaeological site.'
  },
  {
    label: '3 · Wilderness of Sin',
    ref: 'Exodus 16:1–35',
    place: 'Wilderness of Sin',
    title: 'Manna & Sabbath rest',
    note: 'A month after leaving Egypt, hunger tests the people’s trust. God sends daily manna and introduces a double portion for the seventh day.',
    context: 'The wilderness setting makes daily dependence visible in a way irrigated Egypt never did.'
  },
  {
    label: '4 · Rephidim',
    ref: 'Exodus 17:1–16; 18',
    place: 'Rephidim',
    title: 'Water from the rock & shared wisdom',
    note: 'Moses strikes the rock at Horeb for water, Israel faces Amalek, and Moses’ father-in-law Jethro teaches him to share leadership.',
    context: 'Exact wadi identifications along the southwestern Sinai route remain scholarly proposals.'
  },
  {
    label: '5 · Mount Sinai',
    ref: 'Exodus 19:1–2; 40:38',
    place: 'Mt. Sinai (trad.)',
    title: 'Three months to the mountain',
    note: 'Israel camps before Mount Sinai (also called Horeb) for nearly a year of covenant, law, failure, renewal, and building the Tabernacle.',
    context: 'Jebel Musa is the traditional southern Sinai site; toggle the alternative overlay to compare why scholars keep the question open.'
  }
];

function linkReaderPassage(main, refLabel) {
  const select = main.querySelector('.bpl-passage-select');
  if (!select) return;
  const match = Array.from(select.options).find((option) => option.textContent.trim() === refLabel);
  if (match) {
    select.value = match.value;
    select.dispatchEvent(new Event('change'));
    select.focus({ preventScroll: true });
  }
}

export function renderExodusGlance(main, element) {
  const strip = element('section', 'ei-glance');
  strip.id = 'exodus-at-a-glance';
  strip.setAttribute('aria-label', 'Exodus at a glance');

  const kpi = (label, num, sub) => {
    const card = element('article', 'ei-kpi');
    card.append(
      element('span', 'ei-kpi__label', label),
      element('span', 'ei-kpi__num', num),
      element('span', 'ei-kpi__sub', sub)
    );
    return card;
  };

  const split = element('article', 'ei-kpi');
  split.append(
    element('span', 'ei-kpi__label', 'Three movements (by verses)'),
    element('span', 'ei-kpi__num', '3 acts')
  );
  const bar = element('div', 'ei-ratio-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', 'Egypt 409 verses, Wilderness 85 verses, Sinai 719 verses');
  const sEgypt = element('span', 'ei-ratio-bar__egypt');
  sEgypt.style.width = ((409 / EXODUS_TOTAL_VERSES) * 100).toFixed(1) + '%';
  const sWild = element('span', 'ei-ratio-bar__wild');
  sWild.style.width = ((85 / EXODUS_TOTAL_VERSES) * 100).toFixed(1) + '%';
  const sSinai = element('span', 'ei-ratio-bar__sinai');
  sSinai.style.width = ((719 / EXODUS_TOTAL_VERSES) * 100).toFixed(1) + '%';
  bar.append(sEgypt, sWild, sSinai);

  const legend = element('div', 'ei-ratio-legend');
  legend.innerHTML = '<span><b>34%</b> Egypt</span><span><b>7%</b> Wild.</span><span><b>59%</b> Sinai</span>';
  split.append(bar, legend);

  strip.append(
    kpi('Book scale (BSB)', '40 chs.', '1,213 verses · continues Genesis’ story in Egypt'),
    split,
    kpi('Signs & contest', '10 plagues', 'Exod 7–12 · ends in Passover memorial'),
    kpi('Plan for presence', '16 chs.', 'Chs. 25–40 · sanctuary, calf & glory cloud')
  );

  const rail = main.querySelector('.bpl-learning-flow');
  if (rail) rail.after(strip);
}

export async function renderExodusPairs({ main, element, button, loadBook }) {
  const pairs = [
    [
      'Fruitful under pressure', '1:7 ↔ 1:12',
      'Why does Exodus open with the blessing words from Genesis?',
      [1, 7, 'fruitful and increased rapidly; they multiplied'],
      [1, 12, 'the more they were oppressed, the more they multiplied'],
      'Genesis ends with one family in Egypt; Exodus opens with that family filling the land. Oppression tries to reverse creation blessing — and fails.',
      'Genesis echo'
    ],
    [
      'God remembers & acts', '2:24 ↔ 3:8',
      'What moves God from hearing in silence to acting in Egypt?',
      [2, 24, 'remembered His covenant with Abraham, Isaac, and Jacob'],
      [3, 8, 'come down to rescue them'],
      'Exodus ties the rescue straight back to the promises made in Genesis. God does not improvise a rescue; He keeps an oath.',
      'Covenant link'
    ],
    [
      'Hardened heart', '8:15 ↔ 9:12',
      'Who hardens Pharaoh’s heart as the signs unfold?',
      [8, 15, 'he hardened his heart'],
      [9, 12, 'the LORD hardened Pharaoh’s heart'],
      'Exodus uses both subjects without hiding the tension. In the early signs Pharaoh repeatedly chooses resistance; from plague six onward, the Lord is named as the subject too.',
      'Textual tension'
    ],
    [
      'Rescue before law', '20:2 ↔ 20:3',
      'What comes before the very first commandment?',
      [20, 2, 'brought you out of the land of Egypt, out of the house of slavery'],
      [20, 3, 'You shall have no other gods before Me'],
      'Verse 2 is not a command — it is a reminder of deliverance already completed. The commands describe how freed people live, not how slaves earn freedom.',
      'Covenant grammar'
    ],
    [
      'Dwelling & glory', '25:8 ↔ 40:34',
      'Where does the rescue finally lead?',
      [25, 8, 'make a sanctuary for Me, so that I may dwell among them'],
      [40, 34, 'the glory of the LORD filled the tabernacle'],
      'Exodus begins with Pharaoh building storage cities by forced labor and ends with Israel building a sanctuary by willing gifts — so God can live in their midst.',
      'Book arc'
    ]
  ];

  const book = await loadBook('bsb/exodus');
  const panel = element('section', 'exo-pairs');
  panel.id = 'exo-pairs';
  panel.setAttribute('aria-label', 'Compare paired passages in Exodus');
  const choices = element('div', 'exo-choices');
  const study = element('div', 'exo-study');
  study.setAttribute('aria-live', 'polite');

  function show(index) {
    const [, shortRef, question, left, right, note, badge] = pairs[index];
    Array.from(choices.children).forEach((node, i) => node.setAttribute('aria-pressed', String(i === index)));

    const arcWrap = element('div', 'ei-pair-arc-wrap');
    arcWrap.setAttribute('data-contrast-guard-skip', '');
    const arcHead = element('div', 'ei-pair-arc-head');
    const chSpan = right[0] - left[0];
    arcHead.append(
      element('span', 'ei-pair-badge', badge),
      element('span', 'ei-pair-span', chSpan === 0 ? `Same chapter · Exodus ${left[0]}` : `Spans ${chSpan} chapters across Exodus`)
    );
    const lx = 44 + ((left[0] - 1) / 39) * 572;
    const rx = 44 + ((right[0] - 1) / 39) * 572;
    const mx = (lx + rx) / 2;
    const lift = chSpan === 0 ? 18 : Math.min(34, 14 + chSpan * 0.55);
    const closeLabels = chSpan > 0 && rx - lx < 56;
    const chLabels = chSpan === 0
      ? `<text x="${lx}" y="53" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ei-ink)">Ch. ${left[0]}</text>`
      : closeLabels
        ? `<text x="${lx - 9}" y="53" text-anchor="end" font-size="10.5" font-weight="700" fill="var(--ei-ink)">Ch. ${left[0]}</text><text x="${rx + 9}" y="53" text-anchor="start" font-size="10.5" font-weight="700" fill="var(--ei-ink)">Ch. ${right[0]}</text>`
        : `<text x="${lx}" y="53" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ei-ink)">Ch. ${left[0]}</text><text x="${rx}" y="53" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ei-ink)">Ch. ${right[0]}</text>`;
    const arcSvg = `<svg viewBox="0 0 660 56" role="img" aria-label="Chapter span from Exodus ${left[0]} to ${right[0]}">
      <line x1="44" y1="40" x2="616" y2="40" stroke="var(--ei-line)" stroke-width="3" stroke-linecap="round"/>
      <path d="M${lx} 40 Q${mx} ${40 - lift * 1.45} ${rx} 40" fill="none" stroke="var(--ei-gold)" stroke-width="2.6" stroke-dasharray="${chSpan === 0 ? '3 2' : 'none'}"/>
      <circle cx="${lx}" cy="40" r="5.5" fill="var(--ei-egypt)" stroke="var(--ei-surface)" stroke-width="1.5"/>
      <circle cx="${rx}" cy="40" r="5.5" fill="var(--ei-navy)" stroke="var(--ei-surface)" stroke-width="1.5"/>
      ${chLabels}
      <text x="20" y="43" font-size="9.5" fill="var(--ei-muted)">1</text>
      <text x="640" y="43" text-anchor="end" font-size="9.5" fill="var(--ei-muted)">40</text>
    </svg>`;
    const svgBox = element('div');
    svgBox.innerHTML = arcSvg;
    arcWrap.append(arcHead, svgBox);

    const spread = element('div', 'exo-spread');
    for (const [chapter, verse, phrase] of [left, right]) {
      const card = element('article');
      const text = book[chapter - 1][verse - 1];
      const ref = `Exodus ${chapter}:${verse}`;
      const link = element('a', '', ref + ' ↗');
      link.href = '#bpl-read';
      link.setAttribute('aria-label', 'Read ' + ref + ' in context');
      link.onclick = () => {
        const select = main.querySelector('.bpl-passage-select');
        if (!select) return;
        const match = Array.from(select.options).find((option) => {
          const [, c, start, end] = option.textContent.match(/^Exodus (\d+):(\d+)(?:–(\d+))?$/) || [];
          return Number(c) === chapter && Number(start) <= verse && verse <= Number(end || start);
        });
        if (match) {
          select.value = match.value;
          select.dispatchEvent(new Event('change'));
          select.focus({ preventScroll: true });
        }
      };
      const quote = element('p');
      const start = text.indexOf(phrase);
      if (start < 0) quote.textContent = text;
      else quote.append(text.slice(0, start), element('mark', '', phrase), text.slice(start + phrase.length));
      card.append(link, quote);
      spread.append(card);
    }

    const reveal = element('details');
    reveal.append(element('summary', '', 'Show connections'), element('p', '', note));
    reveal.ontoggle = () => spread.classList.toggle('revealed', reveal.open);
    study.replaceChildren(element('h2', '', question), arcWrap, spread, reveal);
  }

  pairs.forEach(([label, shortRef], index) => {
    const b = button('', () => show(index));
    b.append(element('span', '', label), element('small', '', shortRef));
    choices.append(b);
  });

  panel.append(choices, study, element('small', '', 'Berean Standard Bible (public domain) · Click “Show connections” to highlight parallel phrases.'));
  show(0);

  const anchor = main.querySelector('#exodus-at-a-glance') || main.querySelector('.bpl-learning-flow');
  if (anchor) anchor.after(panel);
}

export function renderExodusStructure(host, { element, button, loadBook }) {
  const wrap = element('div', 'ei-struct');
  const legend = element('div', 'ei-struct-legend');
  [
    ['Egypt · 1–4', 'var(--ei-egypt)'],
    ['Signs · 5–11', '#b45a2a'],
    ['Passover & Sea · 12–15', 'var(--ei-sea)'],
    ['Wilderness · 15–18', 'var(--ei-wild)'],
    ['Covenant · 19–24', 'var(--ei-sinai)'],
    ['Plans · 25–31', 'var(--ei-plans)'],
    ['Calf & Glory · 32–40', 'var(--ei-glory)']
  ].forEach(([name, color]) => {
    const item = element('span');
    const sw = element('i', 'ei-swatch');
    sw.style.background = color;
    item.append(sw, name);
    legend.append(item);
  });

  const bands = element('div', 'ei-act-bands');
  bands.innerHTML = `<span class="ei-act-band ei-act-band--egypt">Act I · Egypt (409 v.)</span>
    <span class="ei-act-band ei-act-band--wild">Act II (85 v.)</span>
    <span class="ei-act-band ei-act-band--sinai">Act III · Sinai &amp; Dwelling (719 v.)</span>`;

  const bar = element('div', 'ei-bookbar');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Exodus 40 chapters scaled by verse count');

  const detailCard = element('div', 'ei-struct-detail');
  detailCard.setAttribute('aria-live', 'polite');

  let bookData = null;
  let active = 0;

  function renderDetail() {
    Array.from(bar.children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)));
    const m = EXODUS_MOVEMENTS[active];
    const pct = ((m.verses / EXODUS_TOTAL_VERSES) * 100).toFixed(1);

    const left = element('div');
    const meta = element('div', 'ei-struct-meta');
    meta.append(
      element('span', 'ei-pill', m.act),
      element('span', 'ei-pill', `${m.verses} verses · ${pct}% of Exodus`)
    );
    left.append(
      element('p', 'bible-lab-context', m.ref),
      element('h3', '', m.title),
      element('p', '', m.summary),
      element('p', 'bible-lab-caption', 'What to notice: ' + m.notice),
      meta
    );

    const right = element('div', 'ei-struct-quote');
    const [c1, v1, c2, v2] = m.preview;
    right.append(element('span', 'ei-struct-quote__label', `Key passage · Exodus ${c1}:${v1}${c2 === c1 && v2 !== v1 ? '–' + v2 : ''}`));
    const bq = element('blockquote');
    if (bookData) {
      const parts = [];
      for (let v = v1; v <= v2; v++) parts.push(`${v} ${bookData[c1 - 1][v - 1]}`);
      bq.textContent = parts.join(' ');
    } else {
      bq.textContent = 'Loading BSB text…';
    }
    right.append(bq, element('span', 'bible-lab-caption', 'Berean Standard Bible (public domain)'));
    detailCard.replaceChildren(left, right);
  }

  EXODUS_MOVEMENTS.forEach((m, i) => {
    const b = button('', () => { active = i; renderDetail(); });
    b.style.flex = `${m.verses} 0 0`;
    b.style.background = m.color;
    b.setAttribute('aria-label', `${m.title}, ${m.ref}, ${m.verses} verses`);
    b.append(element('span', '', m.short), element('small', '', `${m.verses}v`));
    bar.append(b);
  });

  wrap.append(legend, bands, bar, detailCard);
  host.append(wrap);
  renderDetail();

  loadBook('bsb/exodus').then((data) => {
    bookData = data;
    renderDetail();
  }).catch(() => {});
}

export function renderPlaguesExplorer({ element, button }) {
  const box = element('section', 'ei-plagues');
  box.setAttribute('aria-labelledby', 'ei-plagues-title');

  const head = element('div', 'ei-plagues-head');
  const titleWrap = element('div');
  const h3 = element('h3', '', 'The ten signs: contest, scope & hardened hearts');
  h3.id = 'ei-plagues-title';
  titleWrap.append(element('p', 'bpl-label', 'Exodus 7–12 pattern lab'), h3);
  const filters = element('div', 'ei-filter-row');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Filter ten signs');
  head.append(titleWrap, filters);

  const grid = element('div', 'ei-plague-grid');
  const track = element('div', 'ei-heart-track');
  const trackTop = element('div', 'ei-heart-track__top');
  trackTop.innerHTML = '<span>Heart-hardening subject across signs 1–10</span><span><b style="color:var(--ei-passive)">■</b> Passive · <b style="color:var(--ei-pharaoh)">■</b> Pharaoh · <b style="color:var(--ei-lord)">■</b> LORD</span>';
  const strip = element('div', 'ei-heart-strip');
  track.append(trackTop, strip);

  const detail = element('div', 'ei-plague-detail');
  detail.setAttribute('aria-live', 'polite');

  let mode = 'all';
  let active = 0;

  function matchesFilter(p) {
    if (mode === 'all') return true;
    if (mode === 'pharaoh') return p.heart === 'pharaoh';
    if (mode === 'lord') return p.heart === 'lord';
    if (mode === 'goshen') return p.goshen;
    return true;
  }

  function colorForHeart(h) {
    if (h === 'pharaoh') return 'var(--ei-pharaoh)';
    if (h === 'lord') return 'var(--ei-lord)';
    return 'var(--ei-passive)';
  }

  function render() {
    Array.from(filters.children).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));

    grid.replaceChildren(...PLAGUES.map((p, i) => {
      const tile = button('', () => { active = i; render(); });
      tile.className = 'ei-plague-tile' + (matchesFilter(p) ? '' : ' is-dimmed');
      tile.setAttribute('aria-pressed', String(i === active));
      const icon = element('span', 'ei-plague-icon');
      icon.innerHTML = PLAGUE_ICONS[p.icon];
      const chipText = mode === 'goshen'
        ? (p.goshen ? 'Goshen spared' : 'All Egypt')
        : (p.heart === 'pharaoh' ? 'Pharaoh' : p.heart === 'lord' ? 'LORD' : 'Passive');
      const chipCls = mode === 'goshen' && p.goshen
        ? 'ei-heart-chip ei-heart-chip--goshen'
        : `ei-heart-chip ei-heart-chip--${p.heart}`;
      tile.append(
        element('span', 'ei-plague-num', `#${p.n}`),
        icon,
        element('span', 'ei-plague-name', p.name),
        element('span', chipCls, chipText)
      );
      return tile;
    }));

    strip.replaceChildren(...PLAGUES.map((p, i) => {
      const seg = element('span', 'ei-heart-seg' + (i === active ? ' is-active' : ''));
      seg.style.background = colorForHeart(p.heart);
      seg.title = `Sign ${p.n} (${p.name}): ${p.heartLabel}`;
      return seg;
    }));

    const p = PLAGUES[active];
    const left = element('div');
    left.append(
      element('p', 'bible-lab-context', `${p.ref} · ${p.cycle}`),
      element('h4', '', `Sign ${p.n}: ${p.name}`),
      element('p', '', p.summary),
      element('p', 'bible-lab-caption', p.contest)
    );

    const right = element('div', 'ei-plague-facts');
    right.innerHTML = `<div><strong>Heart hardening:</strong> ${p.heartLabel} (Exod ${p.heartRef})</div>
      <div><strong>Goshen distinction:</strong> ${p.goshen ? 'Explicitly spared in the text' : 'Not explicitly separated here'}</div>
      <div><strong>Egyptian magicians:</strong> ${p.magicians}</div>`;
    detail.replaceChildren(left, right);
  }

  [
    ['all', 'All 10'],
    ['pharaoh', 'Pharaoh hardens'],
    ['lord', 'LORD hardens'],
    ['goshen', 'Goshen spared']
  ].forEach(([key, label]) => {
    const b = button(label, () => { mode = key; render(); });
    b.className = 'ei-filter-btn';
    b.dataset.mode = key;
    filters.append(b);
  });

  const note = element('p', 'bible-lab-caption', 'Pattern check: Notice how signs 1–5 never name the Lord as the subject of hardening — that begins explicitly at sign 6 (Exodus 9:12), even though 7:3 announced it in advance.');
  box.append(head, grid, track, detail, note);
  render();
  return box;
}

export function renderExodusArc({ main, element }) {
  const card = element('section', 'bpl-card ei-arc-card');
  card.id = 'exo-arc';
  card.setAttribute('aria-labelledby', 'exo-arc-title');

  const head = element('div', 'ei-arc-head');
  const titleBox = element('div');
  const h2 = element('h2', '', 'The arc of Exodus: from brick kilns to glory');
  h2.id = 'exo-arc-title';
  titleBox.append(element('p', 'bpl-label', 'Visual story arc'), h2);
  head.append(titleBox, element('p', '', 'Select any turning point to compare the crisis with how God responds.'));

  const graphicWrap = element('div', 'ei-arc-graphic');
  graphicWrap.setAttribute('data-contrast-guard-skip', '');
  const panel = element('div', 'ei-arc-panel');
  panel.setAttribute('aria-live', 'polite');
  const metaRow = element('div', 'ei-arc-meta');

  let active = 0;

  function draw() {
    const xs = [68, 198, 328, 458, 588, 718];
    const smooth = `M${xs[0]} ${ARC_STOPS[0].y} ` +
      ARC_STOPS.slice(1).map((s, i) => {
        const px = xs[i];
        const py = ARC_STOPS[i].y;
        const mx = (px + xs[i + 1]) / 2;
        return `C${mx} ${py}, ${mx} ${s.y}, ${xs[i + 1]} ${s.y}`;
      }).join(' ');

    const nodes = ARC_STOPS.map((s, i) => {
      const cx = xs[i];
      const cy = s.y;
      const isOn = i === active;
      const fill = i === 0 || i === 4 ? 'var(--ei-wrong)' : i === 5 ? 'var(--ei-glory)' : 'var(--ei-sinai)';
      return `<g class="ei-arc-stop" role="button" tabindex="0" data-stop="${i}" aria-label="${s.short} (${s.range})">
        <rect x="${cx - 52}" y="8" width="104" height="158" rx="8" fill="transparent"/>
        <circle class="ei-arc-ring" cx="${cx}" cy="${cy}" r="${isOn ? 14 : 10}" fill="var(--ei-surface)" stroke="${isOn ? 'var(--ei-navy)' : fill}" stroke-width="${isOn ? 3.5 : 2.5}"/>
        <circle cx="${cx}" cy="${cy}" r="${isOn ? 6 : 4.5}" fill="${fill}"/>
        <text x="${cx}" y="142" text-anchor="middle" font-size="12" font-weight="${isOn ? 800 : 700}" fill="${isOn ? 'var(--ei-navy)' : 'var(--ei-ink)'}">${s.short}</text>
        <text x="${cx}" y="158" text-anchor="middle" font-size="10.5" fill="var(--ei-muted)">${s.range}</text>
      </g>`;
    }).join('');

    graphicWrap.innerHTML = `<svg viewBox="0 0 786 184" role="img" aria-label="Six-stop Exodus story arc from Slavery to Glory">
      <line x1="28" y1="36" x2="758" y2="36" stroke="var(--ei-right)" stroke-width="1" stroke-dasharray="4 4" opacity=".45"/>
      <text x="758" y="20" text-anchor="end" font-size="10" font-weight="800" fill="var(--ei-right)">COVENANT &amp; PRESENCE</text>
      <line x1="28" y1="124" x2="758" y2="124" stroke="var(--ei-wrong)" stroke-width="1" stroke-dasharray="4 4" opacity=".45"/>
      <text x="758" y="116" text-anchor="end" font-size="10" font-weight="800" fill="var(--ei-wrong)">OPPRESSION / RUPTURE</text>
      <g transform="translate(0,12)">
        <path d="${smooth}" fill="none" stroke="var(--ei-gold)" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>
        ${nodes}
      </g>
    </svg>`;

    graphicWrap.querySelectorAll('.ei-arc-stop').forEach((node) => {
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

    const stop = ARC_STOPS[active];
    const tens = element('article', 'ei-arc-box ei-arc-box--tension');
    tens.append(
      element('p', 'ei-arc-box__kicker', 'Crisis / tension'),
      element('h3', '', stop.tensionTitle),
      element('p', '', stop.tension)
    );
    const merc = element('article', 'ei-arc-box ei-arc-box--mercy');
    merc.append(
      element('p', 'ei-arc-box__kicker', 'Rescue & presence'),
      element('h3', '', stop.mercyTitle),
      element('p', '', stop.mercy)
    );
    panel.replaceChildren(tens, merc);

    const readLink = element('a', '', `Read ${stop.linkRef} in context ↗`);
    readLink.href = '#bpl-read';
    readLink.onclick = () => linkReaderPassage(main, stop.linkRef);
    metaRow.replaceChildren(element('span', '', `Stop ${active + 1} of 6 · ${stop.short} (${stop.range})`), readLink);
  }

  card.append(head, graphicWrap, panel, metaRow);
  draw();

  const lab = main.querySelector('#bible-signature-lab');
  if (lab) lab.after(card);
}

export function renderExodusMap({ main, element, button }) {
  const engine = window.EarthEngine;
  if (!engine || !window.d3) return;

  const card = element('section', 'bpl-card ei-journey-card');
  card.id = 'exo-journey';
  card.setAttribute('aria-labelledby', 'exo-journey-title');

  const h2 = element('h2', '', 'From the Nile Delta toward Sinai');
  h2.id = 'exo-journey-title';
  card.append(
    element('p', 'bpl-label', 'Real-geography orientation map'),
    h2,
    element('p', '', 'Exodus names real regions — Egypt, the Sea of Reeds, wilderness stops, and Mount Sinai — while scholars debate exact modern sites. Step through the story below and toggle the alternative proposal to compare.')
  );

  const stepsRow = element('div', 'ei-journey-steps');
  stepsRow.setAttribute('role', 'group');
  stepsRow.setAttribute('aria-label', 'Stops in the Exodus route');

  const layout = element('div', 'ei-journey-layout');
  const mapBox = element('div', 'ei-journey-map');
  mapBox.setAttribute('data-contrast-guard-skip', '');
  const detailBox = element('aside', 'ei-map-detail');
  detailBox.setAttribute('aria-live', 'polite');
  layout.append(mapBox, detailBox);

  const credit = element('p', 'ei-map-credit', 'Coastlines: Natural Earth 1:50m (public domain) via EarthEngine. Dashed halos mark approximate regions rather than confirmed archaeological pins. Route lines show narrative order, not measured ancient roads.');
  card.append(stepsRow, layout, credit);

  const width = 760;
  const height = 400;
  const projection = engine.projection('equirectangular', {
    geometry: { type: 'MultiPoint', coordinates: [[30.0, 27.6], [36.4, 31.4]] },
    extent: [[24, 24], [width - 24, height - 24]]
  });

  let landPath = '';
  let active = 0;
  let showAlt = false;

  const altBtn = button('Show alternative Sinai region', () => {
    showAlt = !showAlt;
    altBtn.setAttribute('aria-pressed', String(showAlt));
    altBtn.textContent = showAlt ? 'Hide alternative Sinai region' : 'Show alternative Sinai region';
    render();
  });
  altBtn.className = 'ei-toggle-alt';
  altBtn.setAttribute('aria-pressed', 'false');

  function render() {
    Array.from(stepsRow.querySelectorAll('.ei-journey-step')).forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)));
    const stop = JOURNEY_STOPS[active];
    const order = JOURNEY_STOPS.map((s) => JOURNEY_PLACES[s.place].slice(0, 2));

    const routePts = order.slice(0, active + 1).map((c) => projection(c).join(',')).join(' ');
    const fullPts = order.map((c) => projection(c).join(',')).join(' ');

    const altCoords = [JOURNEY_PLACES['Sea Crossing?'].slice(0, 2), ALT_SINAI.coords];
    const altLine = showAlt
      ? `<polyline class="ei-map-route--alt" points="${altCoords.map((c) => projection(c).join(',')).join(' ')}"/>
         <circle class="ei-map-uncertainty" cx="${projection(ALT_SINAI.coords)[0]}" cy="${projection(ALT_SINAI.coords)[1]}" r="22"/>
         <circle cx="${projection(ALT_SINAI.coords)[0]}" cy="${projection(ALT_SINAI.coords)[1]}" r="5" fill="var(--ei-plans)" stroke="var(--ei-surface)" stroke-width="1.5"/>
         <text class="ei-map-label" x="${projection(ALT_SINAI.coords)[0]}" y="${projection(ALT_SINAI.coords)[1] - 28}" text-anchor="middle">${ALT_SINAI.label}</text>`
      : '';

    const seaLabels = `
      <text x="${projection([32.6, 31.15])[0]}" y="${projection([32.6, 31.15])[1]}" font-size="11" font-style="italic" font-weight="600" fill="var(--ei-muted)" text-anchor="middle">Mediterranean Sea</text>
      <text x="${projection([32.95, 28.0])[0]}" y="${projection([32.95, 28.0])[1]}" font-size="10.5" font-style="italic" font-weight="600" fill="var(--ei-muted)" text-anchor="middle">Gulf of Suez</text>
      <text x="${projection([34.86, 27.95])[0]}" y="${projection([34.86, 27.95])[1]}" font-size="10.5" font-style="italic" font-weight="600" fill="var(--ei-muted)" text-anchor="middle">Gulf of Aqaba</text>`;

    const pinsSvg = Object.entries(JOURNEY_PLACES).map(([name, [lon, lat, [dx, dy], anchor]]) => {
      const [px, py] = projection([lon, lat]);
      const isCurrent = name === stop.place;
      return `<g>
        ${isCurrent ? `<circle class="ei-map-uncertainty" cx="${px}" cy="${py}" r="18"/>` : ''}
        <circle cx="${px}" cy="${py}" r="${isCurrent ? 6.5 : 4.2}" fill="${isCurrent ? 'var(--ei-gold)' : 'var(--ei-navy)'}" stroke="var(--ei-surface)" stroke-width="1.6"/>
        <text class="ei-map-label" x="${px + dx}" y="${py + dy}" text-anchor="${anchor}">${name}</text>
      </g>`;
    }).join('');

    mapBox.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Map of Egypt and the Sinai Peninsula highlighting ${stop.place}">
      <path class="ei-map-land" d="${landPath}"/>
      ${seaLabels}
      <polyline class="ei-map-route" points="${fullPts}"/>
      ${active > 0 ? `<polyline class="ei-map-route ei-map-route--active" points="${routePts}"/>` : ''}
      ${altLine}
      ${pinsSvg}
      <text x="${width - 18}" y="26" text-anchor="end" font-size="11" font-weight="800" fill="var(--ei-ink)" opacity=".75">N ↑</text>
    </svg>`;

    detailBox.replaceChildren(
      element('p', 'bpl-label', stop.ref),
      element('h3', '', stop.title),
      element('p', '', stop.note),
      element('p', 'ei-kpi__sub', stop.context)
    );
    if (showAlt) {
      detailBox.append(element('p', 'ei-kpi__sub', 'Purple dashed line: Some scholars instead propose a crossing farther east toward the Gulf of Aqaba and northwestern Arabia. Both views remain debated.'));
    }
  }

  JOURNEY_STOPS.forEach((s, i) => {
    const b = button(s.label, () => { active = i; render(); });
    b.className = 'ei-journey-step';
    stepsRow.append(b);
  });
  stepsRow.append(altBtn);

  render();
  engine.load().then((data) => {
    landPath = engine.path(projection, data.land);
    render();
  }).catch(() => {});

  const arcCard = main.querySelector('#exo-arc') || main.querySelector('#bible-signature-lab');
  if (arcCard) arcCard.after(card);
}
