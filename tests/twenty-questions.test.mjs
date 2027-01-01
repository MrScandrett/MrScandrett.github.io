import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANSWER_SOFT_WEIGHTS,
  BETA_PRIOR_STRENGTH,
  CATEGORIES,
  CORE_ENTITIES,
  FUZZY_CHANNEL_PROBS,
  GUESS_THRESHOLDS,
  InformationTheoryEngine,
  LLM_PROMPTS,
  QUESTION_DEPENDENCIES,
  QUESTIONS,
  REVERSE_TIERS,
  Reverse20QSession,
  STUDIO_CHALLENGES,
  betaPosterior,
  binaryEntropy,
  crossEntropy,
  distributionEntropy,
  evaluateChallenges,
  perplexity,
  softmaxWithTemperature
} from '../assets/js/lessons/twenty-questions-engine.js';
import worker from '../workers/site/worker.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key)
  };
}

test('curated knowledge base preserves legacy IDs, uses valid categories, and achieves >= 0.78 bit Q1 split', () => {
  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  const ids = new Set(engine.entities.map(e => e.id));
  const validCategories = new Set(CATEGORIES.map(c => c.id));

  for (const requiredId of [
    'lion', 'blue_whale', 'dolphin', 'albert_einstein', 'marie_curie',
    'alan_turing', 'nikola_tesla', 'charles_darwin', 'harry_potter',
    'eiffel_tower', 'great_pyramids', 'scissors', 'book', 'octopus', 'taj_mahal'
  ]) {
    assert.ok(ids.has(requiredId), `Missing expected entity ${requiredId}`);
  }

  for (const entity of engine.entities) {
    assert.ok(validCategories.has(entity.category), `Invalid category ${entity.category} on ${entity.id}`);
  }

  const topQ = engine.rankQuestions(1)[0];
  assert.ok(topQ, 'Top question exists');
  assert.ok(topQ.informationGain >= 0.78, `Expected Q1 IG >= 0.78 bits, got ${topQ.informationGain.toFixed(3)}`);
});

test('every curated candidate is identified accurately within <= 13 modeled answers (mean <= 8.5)', () => {
  const storage = createMemoryStorage();
  const base = new InformationTheoryEngine({ storage });
  const failures = [];
  const over13 = [];
  let totalQuestions = 0;

  for (const target of base.entities) {
    const engine = new InformationTheoryEngine({ storage });
    while (!engine.isGuessing && engine.questionCount < 20) {
      const q = engine.rankQuestions(1)[0];
      if (!q) break;
      const p = engine.getEntityTraitProb(target, q.question.id);
      engine.recordAnswer(q.question.id, p === 0.5 ? 'unsure' : p > 0.5 ? 'yes' : 'no');
    }
    totalQuestions += engine.questionCount;
    if (engine.currentGuess?.id !== target.id) {
      failures.push(`${target.id} (guessed ${engine.currentGuess?.id || 'none'} in ${engine.questionCount}Q)`);
    }
    if (engine.questionCount > 13) {
      over13.push(`${target.id}:${engine.questionCount}`);
    }
  }

  const meanQ = totalQuestions / base.entities.length;
  assert.deepEqual(failures, []);
  assert.deepEqual(over13, []);
  assert.ok(meanQ <= 8.5, `Expected mean questions <= 8.5, got ${meanQ.toFixed(2)}`);
});

test('Bayesian inference recovers from a noisy/mistaken early clue', () => {
  const storage = createMemoryStorage();
  const base = new InformationTheoryEngine({ storage });
  let recovered = 0;
  const sample = base.entities.slice(0, 40);

  for (const target of sample) {
    const engine = new InformationTheoryEngine({ storage });
    let flipped = false;
    while (!engine.isGuessing && engine.questionCount < 20) {
      const q = engine.rankQuestions(1)[0];
      if (!q) break;
      const p = engine.getEntityTraitProb(target, q.question.id);
      let ans = p === 0.5 ? 'unsure' : p > 0.5 ? 'yes' : 'no';
      if (!flipped && engine.questionCount === 2 && ans !== 'unsure') {
        ans = ans === 'yes' ? 'rarely' : 'probably';
        flipped = true;
      }
      engine.recordAnswer(q.question.id, ans);
    }
    if (engine.currentGuess?.id === target.id) recovered++;
  }

  assert.ok(recovered >= 36, `Expected >= 36/40 recoveries after a soft wrong clue, got ${recovered}/40`);
});

test('uncertain answers preserve beliefs; undo restores state across answers and guess rejections', () => {
  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  const prior = [...engine.beliefs];
  const q = engine.rankQuestions(1)[0].question.id;

  engine.recordAnswer(q, 'unsure');
  engine.beliefs.forEach((p, i) => assert.ok(Math.abs(p - prior[i]) < 1e-12));

  assert.ok(engine.undo());
  assert.deepEqual([...engine.beliefs], prior);

  const guessTarget = engine.entities[0];
  engine.currentGuess = guessTarget;
  engine.isGuessing = true;
  engine.rejectCurrentGuess();
  assert.ok(!engine.getTopCandidates(1000).some(c => c.entity.id === guessTarget.id));

  // Undo reverses an accidental guess rejection too
  assert.ok(engine.undo());
  assert.equal(engine.isGuessing, true);
  assert.equal(engine.currentGuess?.id, guessTarget.id);
  assert.ok(engine.getTopCandidates(1000).some(c => c.entity.id === guessTarget.id));
});

test('teaching persists custom item, answered traits, opposite clue for rejected guess, and cleans up on delete', () => {
  const storage = createMemoryStorage();
  const engine = new InformationTheoryEngine({ storage });
  const q = engine.rankQuestions(1)[0].question.id;
  engine.recordAnswer(q, 'yes');
  engine.currentGuess = engine.entities[0];
  const rejectedId = engine.currentGuess.id;
  engine.rejectCurrentGuess();

  const created = engine.teachEntity('Test Sea Otter', 'Animals', 'Does it crack shells on its belly?', true);
  assert.ok(created);
  engine.reset();

  const learned = engine.entities.find(x => x.name === 'Test Sea Otter');
  const question = engine.questions.find(x => x.text === 'Does it crack shells on its belly?');
  assert.ok(learned && question);
  assert.equal(learned.traits[q], 1);
  assert.equal(learned.traits[question.id], 1);
  assert.equal(engine.entities.find(x => x.id === rejectedId).traits[question.id], 0);
  assert.ok(Math.abs([...engine.beliefs].reduce((a, b) => a + b, 0) - 1) < 1e-12);
  assert.equal(engine.getCustomEntities().length, 1);

  engine.deleteCustomEntity(learned.id);
  assert.equal(engine.getCustomEntities().length, 0);
  assert.equal(engine.entities.find(x => x.name === 'Test Sea Otter'), undefined);
});

test('Reverse20QSession isolates every item in starter, classroom, and expert tiers deterministically', () => {
  for (const tierKey of Object.keys(REVERSE_TIERS)) {
    const tier = REVERSE_TIERS[tierKey];
    for (const secretId of tier.entityIds) {
      const session = new Reverse20QSession({ tier: tierKey, secretId });
      let safety = 0;
      while (session.getRemainingEntities().length > 1 && safety < 15) {
        const best = session.getAvailableQuestions()[0];
        assert.ok(best, `No available separating question left in ${tierKey} for ${secretId}`);
        session.askQuestion(best.question.id);
        safety++;
      }
      const rem = session.getRemainingEntities();
      assert.equal(rem.length, 1, `Expected 1 remaining in ${tierKey} for ${secretId}, got ${rem.length}`);
      assert.equal(rem[0].id, secretId);
      const outcome = session.guessEntity(rem[0].id);
      assert.equal(outcome.correct, true);
      assert.ok(
        session.askedHistory.length <= tier.optimalBits + 2,
        `Too many questions (${session.askedHistory.length}) in ${tierKey} for ${secretId}`
      );
    }
  }
});

test('Information Theory & LLM math helpers and studio challenges behave cleanly', () => {
  assert.equal(binaryEntropy(0), 0);
  assert.equal(binaryEntropy(1), 0);
  assert.equal(binaryEntropy(0.5), 1);

  const uniform4 = [0.25, 0.25, 0.25, 0.25];
  assert.ok(Math.abs(distributionEntropy(uniform4) - 2) < 1e-12);
  assert.ok(Math.abs(perplexity(2) - 4) < 1e-12);

  const logits = LLM_PROMPTS[0].models.trained.logits;
  const cold = softmaxWithTemperature(logits, 0.1);
  const warm = softmaxWithTemperature(logits, 1.5);
  assert.ok(Math.abs(cold.reduce((a, b) => a + b, 0) - 1) < 1e-12);
  assert.ok(Math.abs(warm.reduce((a, b) => a + b, 0) - 1) < 1e-12);
  assert.ok(cold[0] > warm[0], 'Lower temperature concentrates mass on top token');
  assert.ok(distributionEntropy(cold) < distributionEntropy(warm), 'Higher temperature increases entropy');
  assert.ok(crossEntropy(0, cold) < crossEntropy(0, warm), 'Lower probability on true token raises cross-entropy');

  const ch = evaluateChallenges({
    minWinQuestions: 9,
    usedFuzzyAndWon: true,
    taughtCount: 1,
    reverseWonNearOptimal: true,
    testedLlmLowTemp: true,
    testedLlmHighTemp: true
  });
  assert.equal(ch.total, STUDIO_CHALLENGES.length);
  assert.equal(ch.count, STUDIO_CHALLENGES.length);
  assert.ok(CORE_ENTITIES.length >= 115);
  assert.ok(QUESTIONS.length > 100);
});

test('Phase 1: unified trait matrix removes duplicate character traits and fixes mislabeled items', () => {
  const qIds = new Set(QUESTIONS.map(q => q.id));
  for (const deprecated of [
    'q_character_water',
    'q_character_flight',
    'q_character_electric',
    'q_character_female',
    'q_character_ice'
  ]) {
    assert.ok(!qIds.has(deprecated), `Deprecated duplicate question ${deprecated} should be removed`);
  }

  const byId = new Map(CORE_ENTITIES.map(e => [e.id, e]));
  assert.equal(byId.get('sponge_bob').traits.q_water, 1);
  assert.equal(byId.get('superman').traits.q_flight, 1);
  assert.equal(byId.get('pikachu').traits.q_electric, 1);
  assert.equal(byId.get('elsa').traits.q_ice_cold, 1);
  assert.equal(byId.get('elsa').traits.q_female, 1);
  assert.equal(byId.get('hermione').traits.q_female, 1);
  assert.equal(byId.get('wonder_woman').traits.q_female, 1);
  assert.equal(byId.get('tyrannosaurus_rex').traits.q_ancient_times, 0);
  assert.equal(byId.get('dog').traits.q_carnivore, 0.5);
  assert.equal(byId.get('bat').traits.q_carnivore, 0.5);
  assert.equal(byId.get('woody').traits.q_fits_hand, 1);
  assert.equal(byId.get('buzz').traits.q_fits_hand, 1);
  assert.equal(byId.get('sponge_bob').traits.q_fits_hand, undefined);

  const singleDetails = QUESTIONS.filter(q => q.isTiebreaker);
  assert.ok(singleDetails.length >= 70, `Expected single-item tiebreaker metadata, got ${singleDetails.length}`);
});

test('Phase 1: single-item tiebreakers are deferred while candidate space is broad', () => {
  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  assert.ok(engine.getActiveCandidateCount() > 6);
  assert.equal(engine.rankQuestions(1)[0].question.isTiebreaker, undefined);

  // Even after Q1/Q2 broad splits, top question remains non-tiebreaker while pool is large
  const q1 = engine.rankQuestions(1)[0].question.id;
  engine.recordAnswer(q1, 'no');
  const q2 = engine.rankQuestions(1)[0].question.id;
  engine.recordAnswer(q2, 'yes');
  if (engine.getActiveCandidateCount() > 6 && engine.currentEntropy > 2.4) {
    assert.ok(!engine.rankQuestions(1)[0].question.isTiebreaker);
  }
});

test('Phase 1: out-of-KB item triggers honest OOD state and supports revealClosestGuess + undo', () => {
  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  // Simulate an everyday ceramic Coffee Mug (not in the 118-item KB)
  const mugYes = new Set(['q_invention', 'q_fits_hand']);
  while (!engine.isGuessing && !engine.isOutOfKB && engine.questionCount < 20) {
    const q = engine.rankQuestions(1)[0];
    if (!q) break;
    engine.recordAnswer(q.question.id, mugYes.has(q.question.id) ? 'yes' : 'no');
  }

  assert.equal(engine.isOutOfKB, true, 'Expected Coffee Mug to be flagged as out of knowledge base');
  assert.equal(engine.isGuessing, false);
  const fit = engine.assessKnowledgeBaseFit();
  assert.equal(fit.isOutOfKB, true);

  // Undo restores the pre-OOD state cleanly
  assert.ok(engine.undo());
  assert.equal(engine.isOutOfKB, false);

  // Re-apply last answer to return to OOD, then allow closest guess override
  const lastQ = engine.rankQuestions(1)[0];
  if (lastQ) engine.recordAnswer(lastQ.question.id, mugYes.has(lastQ.question.id) ? 'yes' : 'no');
  if (engine.isOutOfKB) {
    const closest = engine.revealClosestGuess();
    assert.ok(closest);
    assert.equal(engine.isGuessing, true);
    assert.equal(engine.isOutOfKB, false);
  }
});

test('Phase 1: post-Q20 rejection allows follow-up guesses before ending game', () => {
  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  engine.questionCount = GUESS_THRESHOLDS.maxQuestions;
  // Set two plausible top candidates near the cap
  engine.beliefs.fill(0);
  engine.beliefs[0] = 0.52;
  engine.beliefs[1] = 0.48;
  engine.currentEntropy = engine.computeEntropy(engine.beliefs);
  engine.isGuessing = true;
  engine.currentGuess = engine.entities[0];

  engine.rejectCurrentGuess();
  assert.equal(engine.isGameOver, false, 'First rejection at Q20 should offer follow-up guess');
  assert.equal(engine.isGuessing, true);
  assert.equal(engine.currentGuess?.id, engine.entities[1].id);

  // Undoing brings back the first guess
  assert.ok(engine.undo());
  assert.equal(engine.currentGuess?.id, engine.entities[0].id);
  assert.equal(engine.guessesMade, 0);
});

test('Phase 1: teachEntity inherits category defaults and migrates legacy character trait keys', () => {
  const storage = createMemoryStorage();
  // Seed a legacy custom item using deprecated q_character_water key
  storage.setItem('twenty_questions_custom_knowledge_v1', JSON.stringify([
    {
      id: 'custom_legacy_1',
      name: 'Legacy Diver',
      category: 'Fictional Characters',
      desc: 'Legacy item',
      traits: { q_fictional: 1, q_character_water: 1, q_character_female: 1 }
    }
  ]));

  const engine = new InformationTheoryEngine({ storage });
  const legacy = engine.entities.find(e => e.id === 'custom_legacy_1');
  assert.ok(legacy);
  assert.equal(legacy.traits.q_water, 1);
  assert.equal(legacy.traits.q_female, 1);
  assert.equal(legacy.traits.q_character_water, undefined);

  // Explicit answer overrides category default; unasked taxonomy traits inherit category defaults
  const created = engine.teachEntity('Narwhal', 'Animals', 'Does it have a spiral tusk?', true);
  assert.ok(created);
  assert.equal(created.traits.q_animal, 1);
  assert.equal(created.traits.q_alive, 1);
  assert.equal(created.traits.q_invention, 0);
  assert.equal(created.traits.q_fictional, 0);
});

test('Phase 2: betaPosterior and recordGameOutcome calibrate trait probabilities across rounds', () => {
  assert.equal(betaPosterior(1, 0, 0), 1);
  assert.equal(betaPosterior(0, 0, 0), 0);
  assert.equal(betaPosterior(0.5, 0, 0), 0.5);

  // Unknown trait (0.5) uses weak prior so 2 YES observations move it well past 0.75
  const afterTwoYes = betaPosterior(0.5, 2, 0);
  assert.ok(afterTwoYes > 0.80, `Expected unknown trait after 2 YES to exceed 0.80, got ${afterTwoYes}`);

  // Crisp core trait (1.0) resists a single noisy NO while gradually adjusting on repeated NOs
  const oneFlip = betaPosterior(1.0, 0, 1);
  const fiveNo = betaPosterior(1.0, 0, 5);
  assert.ok(oneFlip > 0.8, `Expected single flip on crisp 1.0 to stay > 0.8, got ${oneFlip}`);
  assert.ok(fiveNo < 0.55, `Expected 5 NOs on crisp 1.0 to drift below 0.55, got ${fiveNo}`);
  assert.equal(ANSWER_SOFT_WEIGHTS.probably[0], 0.75);
  assert.equal(BETA_PRIOR_STRENGTH, 5);

  const storage = createMemoryStorage();
  const engine = new InformationTheoryEngine({ storage });
  const lion = engine.entities.find(e => e.id === 'lion');
  engine.recordAnswer('q_alive', 'yes');
  engine.recordAnswer('q_domestic_pet', 'probably');
  engine.recordGameOutcome(lion.id, 'win');

  engine.reset();
  const lionAfter = engine.entities.find(e => e.id === 'lion');
  assert.equal(engine.getBrainSummary().totalGames, 1);
  assert.equal(engine.getBrainSummary().totalWins, 1);
  assert.equal(engine.getEntityObservationCount('lion'), 2);
  assert.ok(engine.getEntityTraitProb(lionAfter, 'q_domestic_pet') > 0);

  engine.clearCustomKnowledge();
  assert.equal(engine.getBrainSummary().totalGames, 0);
  assert.equal(engine.getEntityObservationCount('lion'), 0);
});

test('Phase 2: applyRemoteBrainSnapshot merges approved classroom knowledge and soft stats', () => {
  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  const baseCount = engine.entities.length;

  assert.equal(engine.applyRemoteBrainSnapshot(null), false);
  const applied = engine.applyRemoteBrainSnapshot({
    ok: true,
    entities: [
      { id: 'sub_narwhal_1', name: 'Narwhal', category: 'Animals', desc: 'Arctic whale with a spiral tusk.' }
    ],
    questions: [
      { id: 'q_sub_tusk_1', text: 'Does it have a long spiral tusk?', category: 'custom', isTiebreaker: true }
    ],
    traitStats: {
      sub_narwhal_1: {
        q_sub_tusk_1: { y: 4, n: 0, obs: 4 }
      }
    },
    stats: { totalGames: 42, totalWins: 39, totalOod: 3, pendingCount: 2 }
  });

  assert.equal(applied, true);
  assert.equal(engine.entities.length, baseCount + 1);
  assert.equal(engine.getBrainSummary().mode, 'classroom');
  assert.equal(engine.getBrainSummary().totalGames, 42);
  assert.equal(engine.getBrainSummary().pendingCount, 2);
  assert.ok(Math.abs([...engine.beliefs].reduce((a, b) => a + b, 0) - 1) < 1e-12);
  const narwhal = engine.entities.find(e => e.id === 'sub_narwhal_1');
  assert.ok(engine.getEntityTraitProb(narwhal, 'q_sub_tusk_1') > 0.85);
});

function createMockTqD1() {
  const entities = new Map([
    ['lion', { id: 'lion', name: 'Lion', category: 'Animals', description: 'Big cat', status: 'approved', source: 'core', plays: 0, wins: 0, created_at: 1, reviewed_at: 1 }]
  ]);
  const questions = new Map([
    ['q_alive', { id: 'q_alive', text: 'Is it alive?', category: 'taxonomy', status: 'approved', is_tiebreaker: 0, created_at: 1, reviewed_at: 1 }]
  ]);
  const traitStats = new Map();
  const events = [];

  function runStmt(sql, args) {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (s.startsWith('INSERT INTO tq_game_events')) {
      events.push({ entity_id: args[0], outcome: args[1], questions_asked: args[2], created_at: args[3] });
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('UPDATE tq_entities SET plays = plays + 1')) {
      const e = entities.get(args[1]);
      if (!e) return { meta: { changes: 0 } };
      e.plays += 1; e.wins += args[0];
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('INSERT INTO tq_trait_stats')) {
      const key = `${args[0]}::${args[1]}`;
      const cur = traitStats.get(key) || { entity_id: args[0], question_id: args[1], yes_weight: 0, no_weight: 0, observations: 0 };
      cur.yes_weight += args[2]; cur.no_weight += args[3]; cur.observations += 1;
      traitStats.set(key, cur);
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('INSERT INTO tq_entities')) {
      entities.set(args[0], { id: args[0], name: args[1], category: args[2], description: args[3], status: 'pending', source: 'student', plays: 0, wins: 0, created_at: args[4], reviewed_at: null });
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('INSERT INTO tq_questions')) {
      questions.set(args[0], { id: args[0], text: args[1], category: 'custom', status: 'pending', is_tiebreaker: 1, created_at: args[2], reviewed_at: null });
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('UPDATE tq_entities SET status =')) {
      const e = entities.get(args[2]);
      if (!e) return { meta: { changes: 0 } };
      e.status = args[0]; e.reviewed_at = args[1];
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('UPDATE tq_questions SET status =')) {
      const q = questions.get(args[2]);
      if (!q) return { meta: { changes: 0 } };
      q.status = args[0]; q.reviewed_at = args[1];
      return { meta: { changes: 1 } };
    }
    throw new Error(`Unhandled mock SQL run: ${s}`);
  }

  function queryAll(sql) {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (s.includes("FROM tq_entities WHERE status = 'approved'")) return { results: [...entities.values()].filter(e => e.status === 'approved') };
    if (s.includes("FROM tq_questions WHERE status = 'approved'")) return { results: [...questions.values()].filter(q => q.status === 'approved') };
    if (s.includes("FROM tq_entities WHERE status = 'pending'")) return { results: [...entities.values()].filter(e => e.status === 'pending') };
    if (s.includes("FROM tq_questions WHERE status = 'pending'")) return { results: [...questions.values()].filter(q => q.status === 'pending') };
    if (s.includes('FROM tq_trait_stats ts')) {
      return {
        results: [...traitStats.values()].filter(ts =>
          entities.get(ts.entity_id)?.status === 'approved' &&
          questions.get(ts.question_id)?.status === 'approved' &&
          ts.observations > 0
        )
      };
    }
    throw new Error(`Unhandled mock SQL all: ${s}`);
  }

  function queryFirst(sql, args) {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (s.includes('FROM tq_game_events')) {
      return {
        total_games: events.length,
        total_wins: events.filter(e => e.outcome === 'win').length,
        total_ood: events.filter(e => e.outcome === 'ood').length
      };
    }
    if (s.includes('pending_count')) {
      return {
        pending_count: [...entities.values()].filter(e => e.status === 'pending').length +
          [...questions.values()].filter(q => q.status === 'pending').length
      };
    }
    if (s.startsWith("SELECT id FROM tq_entities WHERE id = ? AND status = 'approved'")) {
      const e = entities.get(args[0]);
      return e && e.status === 'approved' ? { id: e.id } : null;
    }
    throw new Error(`Unhandled mock SQL first: ${s}`);
  }

  return {
    prepare(sql) {
      let bound = [];
      const stmt = {
        bind(...args) { bound = args; return stmt; },
        async run() { return runStmt(sql, bound); },
        async all() { return queryAll(sql, bound); },
        async first() { return queryFirst(sql, bound); },
        _exec() { return runStmt(sql, bound); }
      };
      return stmt;
    },
    async batch(stmts) {
      return stmts.map(st => st._exec());
    }
  };
}

test('Phase 2: Worker Classroom Brain API enforces unbound 503, soft counts, and teacher moderation', async () => {
  const origin = 'https://mrscandrett.fun';
  const assets = { async fetch() { return new Response('not found', { status: 404 }); } };

  // Unbound D1 fails cleanly with 503
  const unbound = await worker.fetch(new Request(`${origin}/api/tq/brain`), { ASSETS: assets });
  assert.equal(unbound.status, 503);
  assert.equal((await unbound.json()).error, 'brain_unavailable');

  const env = {
    ASSETS: assets,
    TQ_BRAIN: createMockTqD1(),
    TQ_MODERATOR_TOKEN: 'teacher-secret-token-12345'
  };

  // Record a win and verify soft count accumulation
  const gameRes = await worker.fetch(new Request(`${origin}/api/tq/games`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      entityId: 'lion',
      outcome: 'win',
      questionsAsked: 6,
      answers: [{ qId: 'q_alive', answer: 'yes' }, { qId: 'q_alive', answer: 'probably' }]
    })
  }), env);
  assert.equal(gameRes.status, 201);

  const brain1 = await (await worker.fetch(new Request(`${origin}/api/tq/brain`), env)).json();
  assert.equal(brain1.stats.totalGames, 1);
  assert.equal(brain1.stats.totalWins, 1);
  assert.equal(brain1.traitStats.lion.q_alive.y, 1.75);
  assert.equal(brain1.traitStats.lion.q_alive.n, 0.25);

  // Student submission enters pending queue (hidden from public brain until approved)
  const subRes = await worker.fetch(new Request(`${origin}/api/tq/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Axolotl',
      category: 'Animals',
      question: 'Does it keep feathery external gills as an adult?',
      answerIsYes: true,
      rejectedGuessId: 'lion',
      answers: [{ qId: 'q_alive', answer: 'yes' }]
    })
  }), env);
  assert.equal(subRes.status, 202);
  const subBody = await subRes.json();
  assert.equal(subBody.status, 'pending');

  const brain2 = await (await worker.fetch(new Request(`${origin}/api/tq/brain`), env)).json();
  assert.equal(brain2.entities.some(e => e.id === subBody.entityId), false);
  assert.equal(brain2.stats.pendingCount, 2);

  // Moderation requires valid Bearer token
  assert.equal((await worker.fetch(new Request(`${origin}/api/tq/moderation/pending`), env)).status, 401);
  assert.equal((await worker.fetch(new Request(`${origin}/api/tq/moderation/pending`, {
    headers: { Authorization: 'Bearer wrong-token' }
  }), env)).status, 403);

  const pending = await (await worker.fetch(new Request(`${origin}/api/tq/moderation/pending`, {
    headers: { Authorization: 'Bearer teacher-secret-token-12345' }
  }), env)).json();
  assert.equal(pending.entities.length, 1);
  assert.equal(pending.questions.length, 1);

  // Approve entity + question and confirm they now appear in GET /api/tq/brain
  for (const [kind, id] of [['entity', subBody.entityId], ['question', subBody.questionId]]) {
    const rev = await worker.fetch(new Request(`${origin}/api/tq/moderation/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer teacher-secret-token-12345'
      },
      body: JSON.stringify({ kind, id, decision: 'approve' })
    }), env);
    assert.equal(rev.status, 200);
  }

  const brain3 = await (await worker.fetch(new Request(`${origin}/api/tq/brain`), env)).json();
  assert.equal(brain3.entities.some(e => e.id === subBody.entityId), true);
  assert.equal(brain3.questions.some(q => q.id === subBody.questionId), true);
  assert.equal(brain3.traitStats[subBody.entityId][subBody.questionId].y, 1);
  assert.equal(brain3.traitStats.lion[subBody.questionId].n, 1);
  assert.equal(brain3.stats.pendingCount, 0);
});

test('Phase 3: 5-option fuzzy channel scores lower than binary and empirical ambiguity raises noise', () => {
  const sum = Object.values(FUZZY_CHANNEL_PROBS).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 1) < 1e-12, `Fuzzy channel probs must sum to 1, got ${sum}`);
  assert.ok(Object.keys(QUESTION_DEPENDENCIES).length >= 25);

  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  const fuzzy = engine.evaluateQuestionInformationGain('q_alive', 'fuzzy5');
  const binary = engine.evaluateQuestionInformationGain('q_alive', 'binary');
  assert.equal(fuzzy.mode, 'fuzzy5');
  assert.equal(binary.mode, 'binary');
  assert.ok(fuzzy.informationGain >= 0.78, `Expected fuzzy Q1 IG >= 0.78, got ${fuzzy.informationGain}`);
  assert.ok(fuzzy.informationGain < binary.informationGain, 'Fuzzy hesitation channel should score strictly lower IG than binary');

  // Inject noisy/conflicting empirical observations for q_alive and confirm ambiguity lowers IG
  engine.traitStats.lion = { q_alive: { y: 5, n: 5, obs: 10 } };
  engine.questionCache = null;
  const noisy = engine.evaluateQuestionInformationGain('q_alive', 'fuzzy5');
  assert.ok(noisy.ambiguity > 0.9, `Expected high ambiguity, got ${noisy.ambiguity}`);
  assert.ok(noisy.channelNoise > fuzzy.channelNoise);
  assert.ok(noisy.informationGain < fuzzy.informationGain, 'Empirical noise must reduce expected IG');

  // Toggle mode cleanly
  assert.equal(engine.setScoringMode('binary'), true);
  assert.equal(engine.scoringMode, 'binary');
  assert.equal(engine.setScoringMode('binary'), false);
});

test('Phase 3: dependency pruning skips redundant clues and relaxes on repeated contradictions', () => {
  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  engine.recordAnswer('q_invention', 'yes');
  const pruned = engine.getPrunedQuestionIds();
  assert.ok(pruned.has('q_fictional'), 'q_fictional should be pruned after crisp q_invention=YES');
  assert.ok(pruned.has('q_mammal'), 'q_mammal should be pruned after crisp q_invention=YES');
  assert.ok(pruned.has('q_character_magic'), 'q_character_* should be pruned after crisp q_invention=YES');

  const topIds = new Set(engine.rankQuestions(20).map(x => x.question.id));
  assert.ok(!topIds.has('q_fictional'), 'Pruned question should not appear in ranked splits');

  // Once entropy rebounds >= 2 times, pruning relaxes to allow recovery
  engine.entropyRebounds = 2;
  assert.equal(engine.getPrunedQuestionIds().size, 0);
});

test('Phase 3: hybrid OOD LLM comparison summary and unconfigured Worker fallback endpoint', async () => {
  const engine = new InformationTheoryEngine({ storage: createMemoryStorage() });
  engine.recordAnswer('q_invention', 'yes');
  engine.recordAnswer('q_fits_hand', 'yes');
  const summary = engine.buildLlmComparisonSummary();
  assert.equal(summary.clues.length, 2);
  assert.equal(summary.bayesian.vocabularySize, engine.entities.length);
  assert.equal(summary.topCandidates.length, 3);
  assert.match(summary.prompt, /Q1:/);
  assert.match(summary.prompt, /YES/);

  // Optional Worker endpoint returns 503 llm_unconfigured when no API key secret is set
  const origin = 'https://mrscandrett.fun';
  const assets = { async fetch() { return new Response('not found', { status: 404 }); } };
  const res = await worker.fetch(new Request(`${origin}/api/tq/llm-fallback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: summary.prompt })
  }), { ASSETS: assets });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, 'llm_unconfigured');

  // Wrong HTTP method returns 405
  const methodRes = await worker.fetch(new Request(`${origin}/api/tq/llm-fallback`), { ASSETS: assets });
  assert.equal(methodRes.status, 405);
});
