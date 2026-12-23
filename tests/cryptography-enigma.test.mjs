import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BOMBE_INTERCEPTS,
  CAESAR_INTERCEPTS,
  QUIZ_QUESTIONS,
  bombeSolveAll,
  bruteForceCaesar,
  caesarTransform,
  checkCribAlignment,
  createEnigmaConfig,
  encryptEnigmaChar,
  encryptEnigmaText,
  enigmaKeyspace,
  eveFactorAttack,
  findAllValidCribOffsets,
  generateRsaKeys,
  gradeQuiz,
  letterFrequencies,
  normalizePlugPairs,
  positionsToString,
  rsaDecryptBlocks,
  rsaDecryptNumber,
  rsaEncryptNumber,
  rsaEncryptText,
  togglePlugPair,
} from '../assets/js/lessons/cryptography-enigma-engine.mjs';

test('Caesar transform preserves case/punctuation and bruteForceCaesar cracks intercepts', () => {
  assert.equal(caesarTransform('Meet at Noon!', 3), 'Phhw dw Qrrq!');
  assert.equal(caesarTransform('Phhw dw Qrrq!', 23), 'Meet at Noon!');

  const freq = letterFrequencies('AAAB');
  assert.equal(freq.total, 4);
  assert.equal(freq.counts[0], 3);
  assert.equal(freq.percents[0], 75);

  for (const intercept of CAESAR_INTERCEPTS) {
    const ranked = bruteForceCaesar(intercept.ciphertext);
    assert.equal(ranked.length, 25);
    assert.equal(ranked[0].encryptShift, intercept.shift, `Expected top shift ${intercept.shift} for ${intercept.id}`);
  }
});

test('Enigma historical vector AAAAA at I-II-III AAA UKW-B produces BDZGO and is reciprocal', () => {
  const cfg = createEnigmaConfig({
    rotors: ['I', 'II', 'III'],
    reflector: 'B',
    positions: [0, 0, 0],
    rings: [0, 0, 0],
    plugs: [],
  });
  const enc = encryptEnigmaText(cfg, 'AAAAA');
  assert.equal(enc.output, 'BDZGO');
  assert.equal(positionsToString(enc.endPositions), 'AAF');

  const dec = encryptEnigmaText(cfg, 'BDZGO');
  assert.equal(dec.output, 'AAAAA');
});

test('Enigma reciprocity holds across rotor orders, reflectors, rings, and 10-plug Steckerbrett', () => {
  const cfg = createEnigmaConfig({
    rotors: ['II', 'IV', 'V'],
    reflector: 'C',
    positions: [12, 4, 21],
    rings: [3, 11, 19],
    plugs: ['AT', 'BL', 'DF', 'GJ', 'HM', 'NW', 'OP', 'QY', 'RZ', 'VX'],
  });
  const message = 'THEQUICKBROWNFOXJUMPSOVERTHELAZYDOG';
  const enc = encryptEnigmaText(cfg, message);
  assert.notEqual(enc.output, message);

  // Reflector guarantees no letter ever encrypts to itself.
  for (let i = 0; i < message.length; i += 1) {
    assert.notEqual(enc.output[i], message[i]);
  }

  const dec = encryptEnigmaText(cfg, enc.output);
  assert.equal(dec.output, message);
});

test('Enigma middle rotor double-stepping advances ADU -> ADV -> AEW -> BFX', () => {
  const cfg = createEnigmaConfig({
    rotors: ['I', 'II', 'III'],
    reflector: 'B',
    positions: [0, 3, 20], // ADU
  });

  const s1 = encryptEnigmaChar(cfg, 'A');
  assert.equal(positionsToString(s1.positionsAfter), 'ADV');
  assert.equal(s1.doubleStepped, false);

  const s2 = encryptEnigmaChar(cfg, 'A');
  assert.equal(positionsToString(s2.positionsAfter), 'AEW');
  assert.equal(s2.doubleStepped, false);

  const s3 = encryptEnigmaChar(cfg, 'A');
  assert.equal(positionsToString(s3.positionsAfter), 'BFX');
  assert.equal(s3.doubleStepped, true);
});

test('Plugboard normalization and keyspace calculation behave accurately', () => {
  const norm = normalizePlugPairs(['ba', 'aa', 'BC', 'DE']);
  assert.deepEqual(norm.pairs, ['AB', 'DE']);

  let pairs = [];
  pairs = togglePlugPair(pairs, 'A', 'T');
  assert.deepEqual(pairs, ['AT']);
  pairs = togglePlugPair(pairs, 'T', 'A');
  assert.deepEqual(pairs, []);

  const ks0 = enigmaKeyspace(0);
  const ks10 = enigmaKeyspace(10);
  assert.equal(ks0.plugCombinations, 1n);
  assert.equal(ks10.plugCombinations, 150738274937250n);
  assert.ok(ks10.totalEffective > 10n ** 20n);
});

test('Bombe crib alignment rejects self-encryption crashes and bombeSolveAll cracks all intercepts', () => {
  for (const intercept of BOMBE_INTERCEPTS) {
    const check = checkCribAlignment(intercept.ciphertext, intercept.crib, intercept.expectedOffset);
    assert.equal(check.valid, true, `Expected valid alignment at offset ${intercept.expectedOffset} for ${intercept.id}`);

    const validOffsets = findAllValidCribOffsets(intercept.ciphertext, intercept.crib);
    assert.ok(validOffsets.includes(intercept.expectedOffset));

    const solved = bombeSolveAll({
      rotors: intercept.rotors,
      reflector: intercept.reflector,
      ciphertext: intercept.ciphertext,
      crib: intercept.crib,
      offset: intercept.expectedOffset,
    });
    assert.ok(solved.stops.length >= 1, `Expected at least one Bombe stop for ${intercept.id}`);
    const match = solved.stops.find((s) => s.positionsStr === intercept.secretPositionsStr);
    assert.ok(match, `Expected stop ${intercept.secretPositionsStr} for ${intercept.id}`);
    assert.equal(match.plaintext, intercept.plaintext);
  }
});

test('RSA keygen, number/ASCII encryption, and Eve factoring attack work cleanly', () => {
  assert.equal(generateRsaKeys(11, 11).ok, false);
  assert.equal(generateRsaKeys(12, 13).ok, false);
  assert.equal(generateRsaKeys(2, 13).ok, false);

  const keys = generateRsaKeys(17, 23);
  assert.equal(keys.ok, true);
  assert.equal(keys.n, 391n);
  assert.equal(keys.phi, 352n);
  assert.equal((keys.e * keys.d) % keys.phi, 1n);

  const encNum = rsaEncryptNumber(42, keys.e, keys.n);
  assert.equal(encNum.ok, true);
  const decNum = rsaDecryptNumber(encNum.c, keys.d, keys.n);
  assert.equal(decNum.m, 42n);

  const eveNum = eveFactorAttack(keys.n, keys.e, encNum.c);
  assert.equal(eveNum.ok, true);
  assert.equal(eveNum.recovered, '42');
  assert.equal(eveNum.d, keys.d);

  const encTxt = rsaEncryptText('HI!', keys.e, keys.n);
  assert.equal(encTxt.ok, true);
  const blocks = encTxt.blocks.map((b) => b.cipher);
  const decTxt = rsaDecryptBlocks(blocks, keys.d, keys.n);
  assert.equal(decTxt.text, 'HI!');

  const eveTxt = eveFactorAttack(keys.n, keys.e, blocks);
  assert.equal(eveTxt.recovered, 'HI!');
});

test('Quiz grading evaluates all questions accurately', () => {
  const allCorrect = {};
  for (const q of QUIZ_QUESTIONS) allCorrect[q.id] = q.answer;
  const graded = gradeQuiz(allCorrect);
  assert.equal(graded.score, QUIZ_QUESTIONS.length);
  assert.equal(graded.total, QUIZ_QUESTIONS.length);
});
