// Baloney Detection Kit: the claims, the checks and the verdict.
// Loaded by lessons/language-literature/baloney-detection-kit.html
/* ═══════════════════════════════════════
   CLAIM DATA
═══════════════════════════════════════ */
function patternClaim(config) {
  const {
    label,
    category,
    text,
    warning = null,
    simpler,
    specific,
    stakes,
    correction,
    occam,
    verdictNote,
    foundationScore = 4
  } = config;

  return {
    label,
    category,
    type: 'baloney',
    text,
    warning,
    tools: [
      { name:'Independent Confirmation', q:'Have independent investigators reproduced or confirmed the claim?', pass:false, note:`No reliable independent confirmation supports this claim. ${specific}` },
      { name:'Open Debate', q:'Are ordinary competing explanations seriously considered?', pass:false, note:`The claim tends to protect itself from ordinary explanations. ${simpler}` },
      { name:'Authority Scrutiny', q:'Is professional language being used to invite testing or to end the conversation?', pass:false, note:`Scientific or professional language is doing too much work here. Credentials, jargon, or institutions are used as shields instead of openings for scrutiny.` },
      { name:'Occam\'s Razor', q:'What explanation requires the fewest extra assumptions?', pass:false, note:occam },
      { name:'Falsifiability', q:'What evidence would make supporters revise or abandon the claim?', pass:false, note:`The claim resists correction: ${correction}` },
      { name:'Quantification', q:'Are the core effects measured clearly enough to test?', pass:false, note:'The key terms are vague, the measurements are missing or selective, or the claimed effect disappears when tested under controlled conditions.' },
      { name:'Cherry-Picking Check', q:'Are failures, counterexamples, and failed replications included?', pass:false, note:`Failures are minimized while memorable anecdotes are elevated. ${stakes}` }
    ],
    occam,
    verdict: 'BALONEY',
    verdictNote,
    foundationScore
  };
}

const CLAIMS = [
  {
    label: 'Astrology', category: 'Astrology', type: 'baloney',
    text: '"Mercury is in retrograde, so communication problems are inevitable this week."',
    warning: null,
    tools: [
      { name:'Independent Confirmation', q:'Has anyone outside the original source — with no financial stake — verified this claim?', pass:false, note:'Controlled research has not shown a dependable link between Mercury\'s apparent motion and human communication problems.' },
      { name:'Open Debate', q:'Are competing explanations for communication problems taken seriously?', pass:false, note:'Astrologers never consider that miscommunication has countless mundane causes: stress, distraction, fatigue, or poor wording. No alternative is entertained.' },
      { name:'Authority Scrutiny', q:'Does the source invite outside examination, or discourage questions?', pass:false, note:'Astrologers present themselves as specialists whose interpretive system is closed to outside review. Questioning the framework is framed as missing the point.' },
      { name:'Occam\'s Razor', q:'What is the simplest explanation for communication problems this week?', pass:false, note:'Stress, distraction, fatigue, and unclear wording offer ordinary explanations we can investigate first.' },
      { name:'Falsifiability', q:'Is there any outcome that would prove astrology wrong?', pass:false, note:'When predictions fail, astrologers adjust interpretations rather than revise the system. A framework that cannot be disproven is not science — it is unfalsifiable belief.' },
      { name:'Quantification', q:'Are error rates measured before and after Mercury retrograde with real data?', pass:false, note:'This version of the claim gives no before-and-after rate or other measurement we could compare.' },
      { name:'Cherry-Picking Check', q:'Are periods of smooth communication during Mercury retrograde documented and studied?', pass:false, note:'People naturally remember striking matches more easily than ordinary non-matches. A fair check would count both.' }
    ],
    occam: 'Mercury\'s retrograde is an optical illusion — Earth passing it in orbit makes it appear to move backward. Mercury exerts less gravitational pull on your body than a nearby building does. Communication problems have abundant, entirely ordinary explanations.',
    verdict: 'BALONEY',
    verdictNote: 'This claim needs stronger evidence before we rely on it. That conclusion evaluates the claim, not the intelligence or character of a person who enjoys astrology.',
    foundationScore: 4
  },
  {
    label: 'Crystal Cure?', category: 'Health Claim', type: 'baloney',
    text: '"This quartz crystal channels healing energy and can cure serious illness — hold it and believe."',
    warning: null,
    tools: [
      { name:'Independent Confirmation', q:'Have researchers with no stake in crystals confirmed healing effects?', pass:false, note:'Reliable clinical evidence has not shown that crystals cure serious illness. A calming ritual may still feel comforting, but comfort and medical treatment are different claims.' },
      { name:'Open Debate', q:'Are conventional medical options seriously considered alongside crystals?', pass:false, note:'Crystal healing is typically presented as a replacement for medicine. This is dangerous when serious illness is involved.' },
      { name:'Authority Scrutiny', q:'Do crystal healers invite independent medical examination of their results?', pass:false, note:'"The energy doesn\'t show up in lab tests" is a way of making the claim immune to examination. This is not humility — it is the design of an unfalsifiable claim.' },
      { name:'Occam\'s Razor', q:'What is the simplest explanation for any improvement people report?', pass:false, note:'Expectation, supportive attention, natural recovery, and medical care are explanations to compare before attributing a change to a crystal.' },
      { name:'Falsifiability', q:'What evidence would prove crystal healing doesn\'t work?', pass:false, note:'"If you don\'t believe hard enough, it won\'t work" shifts the burden to the sick person and makes the claim completely immune to testing or failure.' },
      { name:'Quantification', q:'Is there a proposed physical mechanism for healing that can be measured?', pass:false, note:'The phrase “healing energy” is not defined in a way that lets researchers measure a dose or health effect.' },
      { name:'Cherry-Picking Check', q:'Are failures in crystal healing documented?', pass:false, note:'A fair evaluation must include times the approach did not help as well as positive stories. Serious symptoms should be discussed with a qualified health professional.' }
    ],
    occam: 'Quartz is silicon dioxide. It has no known biological mechanism for interacting with human tissue. Any improvement is almost certainly the placebo effect, natural recovery, or regression to the mean — all well-documented phenomena that require no crystals.',
    verdict: 'BALONEY',
    verdictNote: 'Crystals may be personally meaningful or calming, but this claim does not provide enough evidence for treating serious illness. Personal practices should not replace appropriate medical care.',
    foundationScore: 4
  },
  {
    label: 'Hidden Cancer Cure?', category: 'Health Conspiracy Claim', type: 'baloney',
    text: '"Pharmaceutical companies have a cure for cancer but suppress it to protect their profits."',
    warning: null,
    tools: [
      { name:'Independent Confirmation', q:'Has any independent journalist, foreign government, or scientist confirmed a suppressed cure?', pass:false, note:'This broad claim does not identify independently authenticated documents or a specific hidden treatment that researchers can examine.' },
      { name:'Open Debate', q:'Is the simpler explanation — that cancer is genuinely hard to cure — considered?', pass:false, note:'Cancer is not one disease. It is hundreds of distinct genetic mutations. This biological complexity is never engaged. The conspiracy replaces hard reality with a simple villain.' },
      { name:'Authority Scrutiny', q:'What credentials or evidence do those claiming the conspiracy offer?', pass:false, note:'The claim relies on wholesale distrust of tens of thousands of scientists across rival nations, without naming specific actors, documents, compounds, or dates.' },
      { name:'Occam\'s Razor', q:'Which needs fewer assumptions: cancer is hard, or millions of scientists in competing countries maintain a perfect secret for decades?', pass:false, note:'Cancer describes many diseases with different causes and treatments. That known complexity requires fewer unsupported assumptions than worldwide, long-term coordination around one cure.' },
      { name:'Falsifiability', q:'What evidence would convince you the conspiracy does not exist?', pass:false, note:'When cancer survival rates improve — and they have improved dramatically — this is reinterpreted as a small concession. Any counter-evidence is absorbed into the conspiracy. It cannot be falsified.' },
      { name:'Quantification', q:'Which specific companies, compounds, and suppressed studies are named?', pass:false, note:'This version gives no specific treatment, study, document, date, or responsible party that an independent investigator could check.' },
      { name:'Cherry-Picking Check', q:'Is the dramatic improvement in cancer survival rates over the past 50 years acknowledged?', pass:false, note:'A fair review would include both serious problems in health systems and documented progress in prevention, diagnosis, and treatment.' }
    ],
    occam: 'Cancer is hundreds of different genetic diseases. Curing each requires understanding unique mutations. Progress is real but slow — because biology is genuinely difficult, not because of coordinated global suppression. A researcher who found a universal cure would win a Nobel Prize and be celebrated as one of history\'s greatest heroes.',
    verdict: 'BALONEY',
    verdictNote: 'This sweeping claim needs specific, independently checkable evidence. We can still examine real concerns about medical costs, research priorities, access, and institutional trust without assuming a single hidden cure.',
    foundationScore: 7
  },
  {
    label: 'Healing Show?', category: 'Public Healing Claim', type: 'baloney',
    text: '"This televangelist healer cures diseases on stage — believers are instantly healed by divine power."',
    warning: 'This example examines a public medical claim presented during a show. It does not make a judgment about a participant’s beliefs or character.',
    tools: [
      { name:'Independent Confirmation', q:'Do independent physicians examine patients before and after with medical records?', pass:false, note:'The example provides no independent diagnosis, medical record, or later follow-up. Those checks would be needed to support a public medical claim.' },
      { name:'Open Debate', q:'Are psychological and theatrical explanations for observed responses considered?', pass:false, note:'The emotional environment, adrenaline, pre-selected participants, and well-documented crowd psychology are never discussed as alternative explanations for what is observed.' },
      { name:'Authority Scrutiny', q:'Can the healer\'s claims be examined without questions being dismissed as disrespectful?', pass:false, note:'A medical claim should remain open to respectful questions and independent review, regardless of who presents it.' },
      { name:'Occam\'s Razor', q:'What is the simpler explanation: miraculous healing, or stage techniques and crowd psychology?', pass:false, note:'Before reaching a conclusion, compare medical change with other possibilities such as temporary pain relief, heightened emotion, participant selection, or performance techniques.' },
      { name:'Falsifiability', q:'If a healing does not last, is the original claim reconsidered?', pass:false, note:'Blaming a participant when an outcome does not last protects the claim from correction and can harm people who remain ill or disabled.' },
      { name:'Quantification', q:'How many healings have been independently documented and medically followed up?', pass:false, note:'This example gives no total number of participants, confirmed diagnoses, lasting outcomes, or independent medical follow-up.' },
      { name:'Cherry-Picking Check', q:'What happens to those not healed? Are their outcomes tracked and published?', pass:false, note:'A responsible evaluation must include everyone who participated, protect ill and disabled people from blame, and report both positive and negative outcomes.' }
    ],
    occam: 'Before concluding that a lasting medical change occurred, compare the claim with temporary pain relief, heightened emotion, participant selection, performance techniques, and the person’s later medical records.',
    verdict: 'BALONEY',
    verdictNote: 'A public claim of medical healing needs independent follow-up, transparent records, and care for people who remain ill. Questioning the claim is not the same as judging the people involved.',
    foundationScore: 4
  },
  patternClaim({
    label: 'Disney Rumor?', category: 'Celebrity Rumor',
    text: '"Walt Disney was secretly cryonically frozen so future scientists could bring him back."',
    specific: 'Disney died in 1966 and was cremated. The frozen-body story survives as a celebrity rumor, not as documented evidence.',
    simpler: 'A famous person died, was cremated, and later became the subject of a futuristic urban legend.',
    correction: 'contradictory records are treated as part of the cover-up or ignored because the story is more interesting than the paperwork.',
    stakes: 'The claim attaches to celebrity mystery and our fear of death, which makes it emotionally sticky.',
    occam: 'The simplest explanation is that Walt Disney died and was cremated, while cryonics rumors grew because Disney was associated with futurism, animation, and technological imagination.',
    verdictNote: 'This is a classic rumor pattern: futuristic language, celebrity aura, no independent documentation, and a story too satisfying to die easily.'
  }),
  patternClaim({
    label: 'Scientific Racism', category: 'Dark Modernity',
    text: '"Human racial groups can be ranked scientifically by intelligence, moral worth, or fitness to rule."',
    warning: 'This case examines a historically destructive pseudoscience. Its claims were used to justify oppression, eugenics, and genocide.',
    specific: 'The measurements and categories were shaped by social prejudice, bad sampling, and political goals rather than neutral inquiry.',
    simpler: 'Differences among people are better explained by genetics, environment, history, nutrition, education, and culture without inventing racial hierarchies of worth.',
    correction: 'contrary evidence was dismissed because the claim was attached to empire, slavery, segregation, eugenics, and nationalist identity.',
    stakes: 'This is pseudoscience fused with power. It borrowed charts and credentials to make cruelty look rational.',
    occam: 'The simplest explanation is not that humanity is arranged in a hierarchy of worth. It is that biased societies created biased measurements to defend arrangements they already wanted.',
    verdictNote: 'Scientific racism shows the darkest version of baloney: professional language used to bless power, identity, and violence while resisting moral and empirical correction.',
    foundationScore: 1
  }),
  patternClaim({
    label: 'Homeopathy', category: 'Medical Pseudoscience',
    text: '"A remedy becomes more powerful the more it is diluted, even when no molecules of the original substance remain."',
    specific: 'Controlled studies do not show effects beyond placebo, and extreme dilutions often contain no active ingredient.',
    simpler: 'Placebo effects, regression to the mean, and natural recovery explain many positive stories without requiring water to remember vanished ingredients.',
    correction: 'failed trials are explained away by saying the remedy was chosen incorrectly or the patient was not treated holistically enough.',
    stakes: 'It uses medical language and can become profitable, especially when people distrust ordinary medicine.',
    occam: 'The simplest explanation is that homeopathic benefits come from placebo, attention, time, and natural recovery, not from physically absent ingredients gaining power through dilution.',
    verdictNote: 'Homeopathy borrows the tone of medicine while avoiding the central discipline of medicine: measurable effects that survive controlled testing.'
  }),
  patternClaim({
    label: 'Anti-Vax', category: 'Health Misinformation',
    text: '"Vaccines are more dangerous than the diseases they prevent, and public health agencies are hiding the truth."',
    warning: 'This claim can cause real-world harm by reducing protection for children, elders, and medically vulnerable people.',
    specific: 'Vaccine safety is tracked across huge populations by many independent systems. Rare risks exist, but they are measured against much larger disease risks.',
    simpler: 'Anecdotes after vaccination can feel causal even when timing is coincidental. Population-level data is needed because individual stories cannot measure risk by themselves.',
    correction: 'large safety datasets are dismissed as corrupt, while emotionally powerful anecdotes are treated as decisive proof.',
    stakes: 'Fear for children, distrust of institutions, online identity, and profit from alternative products all reinforce the movement.',
    occam: 'The simplest explanation is that vaccines, like all medical interventions, have measurable risks and much larger measurable benefits; conspiracy claims require a vast hidden coordination across countries, hospitals, researchers, and regulators.',
    verdictNote: 'Anti-vaccination movements are a live example of anecdote defeating statistics when fear, identity, and mistrust become stronger than correction.',
    foundationScore: 5
  }),
  patternClaim({
    label: 'Perpetual Motion', category: 'Fraudulent Machines',
    text: '"This machine produces endless energy without fuel, violating no laws because experts just do not understand it yet."',
    specific: 'Independent tests do not show net energy production once hidden batteries, measurement errors, friction, and external inputs are controlled.',
    simpler: 'Mis-measurement, concealed power, or misunderstanding energy accounting explains the demonstrations without overturning thermodynamics.',
    correction: 'builders often refuse sealed, independent testing or claim that skeptical measurement interferes with the device.',
    stakes: 'Unlimited energy promises attention, investment, fame, and sometimes fraud.',
    occam: 'The simplest explanation is that conservation of energy still holds and the machine is powered by hidden input, error, or deception.',
    verdictNote: 'Perpetual motion is baloney in machine form: dramatic demonstration, weak measurement, and refusal to submit to independent accounting.',
    foundationScore: 2
  }),
  patternClaim({
    label: 'Cold Fusion', category: 'Failed Replication',
    text: '"Room-temperature nuclear fusion has been achieved on a tabletop, but mainstream science refuses to accept it."',
    specific: 'The famous 1989 cold-fusion announcement failed when other laboratories could not reliably reproduce the claimed excess heat and nuclear signatures.',
    simpler: 'Experimental error, measurement artifacts, and premature announcement explain the case better than a world-changing discovery that only appears inconsistently.',
    correction: 'failed replications are recast as establishment resistance instead of evidence that the original claim was not reliable.',
    stakes: 'The promise of clean, cheap energy gives the claim enormous emotional, financial, and political appeal.',
    occam: 'The simplest explanation is that the original room-temperature fusion evidence was not strong enough: if tabletop fusion worked reliably, independent labs would reproduce it and the world would reorganize around it.',
    verdictNote: 'Cold fusion is a useful caution: science is allowed to be surprising, but surprise must survive replication.',
    foundationScore: 8
  })
];

/* Keep the student experience short. The full source material contains seven
   checks; this view combines them into four memorable questions. */
const SIMPLE_CHECKS = [
  { sourceIndex: 0, name: 'Who says so?', q: 'Can we find the original source and a second trustworthy source?' },
  { sourceIndex: 5, name: 'What is the evidence?', q: 'What details can be observed, measured, or confirmed?' },
  { sourceIndex: 3, name: 'What else could explain it?', q: 'Which explanation fits the evidence with the fewest extra assumptions?' },
  { sourceIndex: 6, name: 'What should I do next?', q: 'Should I share, pause, ask for help, or look for more information?' }
];

const CHECK_COUNT = SIMPLE_CHECKS.length;

function checksFor(claim) {
  return SIMPLE_CHECKS.map(check => ({
    ...claim.tools[check.sourceIndex],
    name: check.name,
    q: check.q
  }));
}

/* ═══════════════════════════════════════
   STATE
═══════════════════════════════════════ */
let activeClaim = 0;
let activeTool  = 0;
let revealed    = [];

/* ═══════════════════════════════════════
   ELEMENTS
═══════════════════════════════════════ */
const viewport    = document.getElementById('bdk-viewport');
const headerBadge = document.getElementById('bdk-header-badge');
const claimCard   = document.getElementById('bdk-claim-card');
const claimKicker = document.getElementById('bdk-claim-kicker');
const claimText   = document.getElementById('bdk-claim-text');
const claimWarn   = document.getElementById('bdk-claim-warning');
const pipsWrap    = document.getElementById('bdk-pips');
const toolNum     = document.getElementById('bdk-tool-num');
const toolName    = document.getElementById('bdk-tool-name');
const toolQ       = document.getElementById('bdk-tool-question');
const revealBtn   = document.getElementById('bdk-reveal-btn');
const toolResult  = document.getElementById('bdk-tool-result');
const resultLabel = document.getElementById('bdk-result-label');
const resultNote  = document.getElementById('bdk-result-note');
const prevBtn     = document.getElementById('bdk-prev');
const nextBtn     = document.getElementById('bdk-next');
const counter     = document.getElementById('bdk-counter');
const verdictEl   = document.getElementById('bdk-verdict');
const verdictWord = document.getElementById('bdk-verdict-word');
const verdictNote = document.getElementById('bdk-verdict-note');
const occamBox    = document.getElementById('bdk-occam-box');
const occamText   = document.getElementById('bdk-occam-text');
const restartBtn  = document.getElementById('bdk-restart');
const meterFill   = document.getElementById('bdk-meter-fill');
const meterPct    = document.getElementById('bdk-meter-pct');
const foundFill   = document.getElementById('bdk-found-fill');
const foundWord   = document.getElementById('bdk-found-word');
const readoutType = document.getElementById('bdk-readout-type');
const readoutDone = document.getElementById('bdk-readout-done');
const readoutHabit = document.getElementById('bdk-readout-habit');
const logList     = document.getElementById('bdk-log-list');
const logEmpty    = document.getElementById('bdk-log-empty');
const logCount    = document.getElementById('bdk-log-count');

/* ═══════════════════════════════════════
   LOAD CLAIM
═══════════════════════════════════════ */
function loadClaim(idx) {
  activeClaim = idx;
  activeTool  = 0;
  revealed    = new Array(CHECK_COUNT).fill(false);

  const c = CLAIMS[idx];

  claimCard.className = 'bdk-claim-card is-' + c.type;
  claimKicker.textContent = c.category;
  claimText.textContent   = c.text;
  headerBadge.textContent = 'Curiosity Mode';
  readoutType.textContent = 'Needs checking';
  readoutHabit.textContent = 'Stay curious';
  if (c.warning) {
    claimWarn.textContent    = c.warning;
    claimWarn.style.display  = 'block';
  } else {
    claimWarn.style.display = 'none';
  }

  document.querySelectorAll('.bdk-claim-btn').forEach(b =>
    b.classList.toggle('active', Number(b.dataset.claim) === idx)
  );

  verdictEl.className  = 'bdk-verdict';
  occamBox.className   = 'bdk-occam-box';

  buildPips();
  renderTool();
  updateMeters();
  updateEvidenceLog();
}

/* ═══════════════════════════════════════
   PIPS
═══════════════════════════════════════ */
function buildPips() {
  pipsWrap.innerHTML = '';
  const tools = checksFor(CLAIMS[activeClaim]);
  for (let i = 0; i < CHECK_COUNT; i++) {
    const pip = document.createElement('button');
    pip.type = 'button';
    pip.setAttribute('aria-label', `Go to question ${i + 1}: ${tools[i].name}`);
    pip.className = 'bdk-pip' + (i === 0 ? ' pip-active' : '');
    pip.title = tools[i].name;
    pip.addEventListener('click', () => { activeTool = i; renderTool(); });
    pipsWrap.appendChild(pip);
  }
}

function refreshPips() {
  pipsWrap.querySelectorAll('.bdk-pip').forEach((pip, i) => {
    pip.className = 'bdk-pip';
    if (i === activeTool) {
      pip.classList.add('pip-active');
    } else if (revealed[i]) {
      pip.classList.add(checksFor(CLAIMS[activeClaim])[i].pass ? 'pip-pass' : 'pip-fail');
    }
  });
}

/* ═══════════════════════════════════════
   RENDER TOOL
═══════════════════════════════════════ */
function renderTool() {
  const t = checksFor(CLAIMS[activeClaim])[activeTool];

  toolNum.textContent  = activeTool + 1;
  toolName.textContent = t.name;
  toolQ.textContent    = t.q;
  counter.textContent  = `Question ${activeTool + 1} of ${CHECK_COUNT}`;

  prevBtn.disabled = activeTool === 0;

  if (revealed[activeTool]) {
    revealBtn.style.display = 'none';
    toolResult.className = 'bdk-tool-result show-result ' + (t.pass ? 'res-pass' : 'res-fail');
    resultLabel.textContent = t.pass ? 'SUPPORTED ✓' : 'CHECK MORE';
    resultNote.textContent  = t.note;
    // Next available if not on last tool
    nextBtn.disabled    = false;
    nextBtn.textContent = activeTool < CHECK_COUNT - 1 ? 'Next →' : 'Done';
    nextBtn.classList.add('btn-primary');
  } else {
    revealBtn.style.display = 'block';
    toolResult.className = 'bdk-tool-result';
    nextBtn.disabled = true;
    nextBtn.textContent = 'Next →';
  }

  refreshPips();
}

/* ═══════════════════════════════════════
   METERS
═══════════════════════════════════════ */
function updateMeters() {
  const c = CLAIMS[activeClaim];
  const done  = revealed.filter(Boolean).length;
  readoutDone.textContent = `${done} / ${CHECK_COUNT}`;
  if (done === 0) {
    meterFill.style.width = '0%';
    meterPct.textContent  = '–';
    foundFill.style.width = '0%';
    foundWord.textContent = '–';
    return;
  }
  const tools  = checksFor(c);
  const fails  = revealed.reduce((n, r, i) => r && !tools[i].pass ? n + 1 : n, 0);
  const passes = revealed.reduce((n, r, i) => r &&  tools[i].pass ? n + 1 : n, 0);
  const pct    = Math.round(fails / done * 100);
  const fPct   = Math.min(Math.round(c.foundationScore * passes / CHECK_COUNT * 1.08), 100);

  meterFill.style.width = pct + '%';
  meterFill.className   = 'bdk-meter-fill ' + (pct > 60 ? 'fill-high' : 'fill-low');
  meterPct.textContent  = pct + '% need more checking';

  foundFill.style.width = fPct + '%';
  foundWord.textContent =
    fPct < 15 ? 'Limited' :
    fPct < 40 ? 'Developing' :
    fPct < 70 ? 'Mixed' : 'Strong';
}

/* ═══════════════════════════════════════
   EVIDENCE LOG
═══════════════════════════════════════ */
function updateEvidenceLog() {
  const c = CLAIMS[activeClaim];
  const entries = checksFor(c)
    .map((tool, i) => ({ tool, i }))
    .filter(entry => revealed[entry.i]);

  logList.innerHTML = '';
  logEmpty.style.display = entries.length ? 'none' : 'block';
  logCount.textContent = `${entries.length} ${entries.length === 1 ? 'note' : 'notes'}`;

  entries.forEach(({ tool, i }) => {
    const li = document.createElement('li');
    const mark = document.createElement('span');
    const text = document.createElement('span');
    mark.className = 'bdk-log-mark ' + (tool.pass ? 'pass' : 'fail');
    mark.textContent = tool.pass ? '✓' : '!';
    text.textContent = `${i + 1}. ${tool.name}: ${tool.pass ? 'supported' : 'check more'}`;
    li.append(mark, text);
    logList.appendChild(li);
  });
}

/* ═══════════════════════════════════════
   VERDICT
═══════════════════════════════════════ */
function showVerdict() {
  const c = CLAIMS[activeClaim];
  verdictEl.className   = 'bdk-verdict show-verdict v-' + c.type;
  verdictWord.textContent = 'PAUSE & CHECK';
  verdictNote.textContent = c.verdictNote;
  occamBox.className    = 'bdk-occam-box show-occam';
  occamText.textContent = c.occam;
  // scroll verdict into view
  verdictEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ═══════════════════════════════════════
   EVENTS
═══════════════════════════════════════ */
revealBtn.addEventListener('click', () => {
  revealed[activeTool] = true;
  renderTool();
  updateMeters();
  updateEvidenceLog();
  if (revealed.every(Boolean)) showVerdict();
});

nextBtn.addEventListener('click', () => {
  if (activeTool < CHECK_COUNT - 1) {
    activeTool++;
    renderTool();
  }
});

prevBtn.addEventListener('click', () => {
  if (activeTool > 0) { activeTool--; renderTool(); }
});

restartBtn.addEventListener('click', () => loadClaim(activeClaim));

document.querySelectorAll('.bdk-claim-btn').forEach(btn =>
  btn.addEventListener('click', () => loadClaim(Number(btn.dataset.claim)))
);

/* ═══════════════════════════════════════
   GRADE BUTTONS (sync all instances)
═══════════════════════════════════════ */
document.querySelectorAll('.bdk-grade-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const band = btn.dataset.band;
    // Update all grade buttons
    document.querySelectorAll('.bdk-grade-btn').forEach(b =>
      b.classList.toggle('active', b.dataset.band === band)
    );
    // Update viewport grade class
    viewport.className = viewport.className.replace(/\bgrade-\S+/g, '').trim() + ' grade-' + band;
  });
});

/* ═══════════════════════════════════════
   PANEL TABS
═══════════════════════════════════════ */
document.querySelectorAll('.ll-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.ll-tab').forEach(t => t.setAttribute('aria-selected', 'false'));
    document.querySelectorAll('.ll-pane').forEach(p => p.classList.remove('ll-active'));
    tab.setAttribute('aria-selected', 'true');
    document.getElementById(tab.dataset.pane).classList.add('ll-active');
  });
});

/* ═══════════════════════════════════════
   INIT
═══════════════════════════════════════ */
loadClaim(0);
