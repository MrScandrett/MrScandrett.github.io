/**
 * Pure, DOM-free cryptography engine for the Cryptography & The Enigma lesson.
 * Implements Caesar cipher & chi-squared frequency cracking, historical Wehrmacht
 * Enigma I/M3 rotor + reflector + Steckerbrett simulation, Bletchley Bombe crib
 * searching, RSA public-key encryption & Eve's factoring attack, mastery challenges,
 * and knowledge-check grading.
 */

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Standard English letter frequencies (percent) for chi-squared cryptanalysis.
export const ENGLISH_FREQ = [
  8.17, 1.49, 2.78, 4.25, 12.70, 2.23, 2.02, 6.09, 6.97, 0.15,
  0.77, 4.03, 2.41, 6.75, 7.51, 1.93, 0.10, 5.99, 6.33, 9.06,
  2.76, 0.98, 2.36, 0.15, 1.97, 0.07,
];

/* --------------------------------------------------------------------------
 * 1. Caesar Cipher & Frequency Analysis
 * -------------------------------------------------------------------------- */

export function caesarTransform(text, shift) {
  const s = ((Math.trunc(Number(shift) || 0) % 26) + 26) % 26;
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(((code - 65 + s) % 26) + 65);
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(((code - 97 + s) % 26) + 97);
    } else {
      out += text.charAt(i);
    }
  }
  return out;
}

export function letterFrequencies(text) {
  const counts = new Array(26).fill(0);
  let total = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    let idx = -1;
    if (code >= 65 && code <= 90) idx = code - 65;
    else if (code >= 97 && code <= 122) idx = code - 97;
    if (idx >= 0) {
      counts[idx] += 1;
      total += 1;
    }
  }
  const percents = counts.map((c) => (total > 0 ? (c / total) * 100 : 0));
  return { total, counts, percents };
}

export function chiSquaredScore(text) {
  const { total, counts } = letterFrequencies(text);
  if (total === 0) return Infinity;
  let score = 0;
  for (let i = 0; i < 26; i += 1) {
    const expected = (ENGLISH_FREQ[i] / 100) * total;
    const diff = counts[i] - expected;
    score += (diff * diff) / expected;
  }
  return score;
}

export function bruteForceCaesar(ciphertext) {
  const results = [];
  for (let encryptShift = 1; encryptShift <= 25; encryptShift += 1) {
    const decryptShift = 26 - encryptShift;
    const plaintext = caesarTransform(ciphertext, decryptShift);
    results.push({
      encryptShift,
      decryptShift,
      plaintext,
      score: chiSquaredScore(plaintext),
    });
  }
  results.sort((a, b) => a.score - b.score || a.encryptShift - b.encryptShift);
  return results;
}

export const CAESAR_INTERCEPTS = [
  {
    id: 'noon',
    title: 'Warm-up · Classic Shift 3',
    ciphertext: 'PHHW DW QRRQ',
    shift: 3,
    note: 'Watch repeated letters EE -> HH and OO -> RR.',
  },
  {
    id: 'gaul',
    title: 'Intercept #1 · Roman Dispatch',
    ciphertext: caesarTransform('SEND REINFORCEMENTS TO THE NORTHERN BRIDGE AT DAWN', 7),
    shift: 7,
    note: 'Notice the most frequent ciphertext letter.',
  },
  {
    id: 'bletchley',
    title: 'Intercept #2 · Radio Signal',
    ciphertext: caesarTransform('THE WEATHER OVER THE CHANNEL IS CLEAR AND CALM', 19),
    shift: 19,
    note: 'Use the frequency chart or Auto-Crack to rank all 25 shifts.',
  },
];

/* --------------------------------------------------------------------------
 * 2. Historical Wehrmacht Enigma I / M3 Engine
 * -------------------------------------------------------------------------- */

export const ENIGMA_ROTORS = {
  I: { id: 'I', wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q', notchIdx: 16 },
  II: { id: 'II', wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E', notchIdx: 4 },
  III: { id: 'III', wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 'V', notchIdx: 21 },
  IV: { id: 'IV', wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch: 'J', notchIdx: 9 },
  V: { id: 'V', wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notch: 'Z', notchIdx: 25 },
};

export const ENIGMA_REFLECTORS = {
  B: { id: 'B', name: 'UKW-B', wiring: 'YRUHQSLDPXNGOKMIEBFZCWVJAT' },
  C: { id: 'C', name: 'UKW-C', wiring: 'FVPJIAOYEDRZXWGCTKUQSBNMHL' },
};

export function normalizePlugPairs(pairs = []) {
  const map = Array.from({ length: 26 }, (_, i) => i);
  const used = new Set();
  const normalized = [];

  for (const raw of pairs) {
    if (normalized.length >= 10) break;
    const clean = String(raw || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (clean.length !== 2) continue;
    const a = clean[0];
    const b = clean[1];
    if (a === b) continue;
    if (used.has(a) || used.has(b)) continue;
    used.add(a);
    used.add(b);
    const pair = a < b ? `${a}${b}` : `${b}${a}`;
    normalized.push(pair);
    const ia = a.charCodeAt(0) - 65;
    const ib = b.charCodeAt(0) - 65;
    map[ia] = ib;
    map[ib] = ia;
  }
  return { pairs: normalized, map };
}

export function togglePlugPair(pairs, letterA, letterB) {
  const a = String(letterA || '').toUpperCase().replace(/[^A-Z]/g, '');
  const b = String(letterB || '').toUpperCase().replace(/[^A-Z]/g, '');
  const current = normalizePlugPairs(pairs).pairs;

  if (!a || !b || a === b) return current;
  const canonical = a < b ? `${a}${b}` : `${b}${a}`;
  if (current.includes(canonical)) {
    return current.filter((p) => p !== canonical);
  }
  const filtered = current.filter((p) => !p.includes(a) && !p.includes(b));
  if (filtered.length >= 10) return current;
  return normalizePlugPairs([...filtered, canonical]).pairs;
}

export function createEnigmaConfig({
  rotors = ['I', 'II', 'III'],
  reflector = 'B',
  positions = [0, 0, 0],
  rings = [0, 0, 0],
  plugs = [],
} = {}) {
  const cleanRotors = rotors.map((id, idx) => (ENIGMA_ROTORS[id] ? id : ['I', 'II', 'III'][idx]));
  const cleanReflector = ENIGMA_REFLECTORS[reflector] ? reflector : 'B';
  const cleanPositions = [0, 1, 2].map((i) => ((Math.trunc(Number(positions[i]) || 0) % 26) + 26) % 26);
  const cleanRings = [0, 1, 2].map((i) => ((Math.trunc(Number(rings[i]) || 0) % 26) + 26) % 26);
  const cleanPlugs = normalizePlugPairs(plugs).pairs;
  return {
    rotors: cleanRotors,
    reflector: cleanReflector,
    positions: cleanPositions,
    rings: cleanRings,
    plugs: cleanPlugs,
  };
}

export function stepEnigmaRotors(config) {
  const midNotch = ENIGMA_ROTORS[config.rotors[1]].notchIdx;
  const rightNotch = ENIGMA_ROTORS[config.rotors[2]].notchIdx;

  const midAtNotch = config.positions[1] === midNotch;
  const rightAtNotch = config.positions[2] === rightNotch;

  const stepL = midAtNotch;
  const stepM = rightAtNotch || midAtNotch;
  const stepR = true;

  config.positions[2] = (config.positions[2] + 1) % 26;
  if (stepM) config.positions[1] = (config.positions[1] + 1) % 26;
  if (stepL) config.positions[0] = (config.positions[0] + 1) % 26;

  return {
    stepped: [stepL, stepM, stepR],
    doubleStepped: midAtNotch,
  };
}

export function rotorForward(c, wiring, pos, ring = 0) {
  const offset = (pos - ring + 26) % 26;
  const idx = (c + offset) % 26;
  const mapped = wiring.charCodeAt(idx) - 65;
  return (mapped - offset + 26) % 26;
}

export function rotorBackward(c, wiring, pos, ring = 0) {
  const offset = (pos - ring + 26) % 26;
  const idx = (c + offset) % 26;
  const mapped = wiring.indexOf(ALPHABET[idx]);
  return (mapped - offset + 26) % 26;
}

export function positionsToString(positions) {
  return positions.map((p) => ALPHABET[((p % 26) + 26) % 26]).join('');
}

export function encryptEnigmaChar(config, rawChar) {
  const char = String(rawChar || '').toUpperCase();
  if (!/^[A-Z]$/.test(char)) {
    throw new Error(`Enigma only encodes A-Z letters, got: ${rawChar}`);
  }
  const positionsBefore = [...config.positions];
  const { stepped, doubleStepped } = stepEnigmaRotors(config);

  const plugMap = normalizePlugPairs(config.plugs).map;
  const rL = ENIGMA_ROTORS[config.rotors[0]];
  const rM = ENIGMA_ROTORS[config.rotors[1]];
  const rR = ENIGMA_ROTORS[config.rotors[2]];
  const ref = ENIGMA_REFLECTORS[config.reflector];

  const [posL, posM, posR] = config.positions;
  const [ringL, ringM, ringR] = config.rings;

  const stages = [];
  let c = char.charCodeAt(0) - 65;
  stages.push(ALPHABET[c]); // 0: key

  c = plugMap[c];
  stages.push(ALPHABET[c]); // 1: plugIn

  c = rotorForward(c, rR.wiring, posR, ringR);
  stages.push(ALPHABET[c]); // 2: rFwd

  c = rotorForward(c, rM.wiring, posM, ringM);
  stages.push(ALPHABET[c]); // 3: mFwd

  c = rotorForward(c, rL.wiring, posL, ringL);
  stages.push(ALPHABET[c]); // 4: lFwd

  c = ref.wiring.charCodeAt(c) - 65;
  stages.push(ALPHABET[c]); // 5: ukw

  c = rotorBackward(c, rL.wiring, posL, ringL);
  stages.push(ALPHABET[c]); // 6: lBwd

  c = rotorBackward(c, rM.wiring, posM, ringM);
  stages.push(ALPHABET[c]); // 7: mBwd

  c = rotorBackward(c, rR.wiring, posR, ringR);
  stages.push(ALPHABET[c]); // 8: rBwd

  c = plugMap[c];
  stages.push(ALPHABET[c]); // 9: plugOut (lamp)

  return {
    input: char,
    output: ALPHABET[c],
    stages,
    positionsBefore,
    positionsAfter: [...config.positions],
    stepped,
    doubleStepped,
  };
}

export function groupFiveLetters(str) {
  const clean = String(str || '').replace(/[^A-Z]/g, '');
  const chunks = [];
  for (let i = 0; i < clean.length; i += 5) {
    chunks.push(clean.slice(i, i + 5));
  }
  return chunks.join(' ');
}

export function encryptEnigmaText(config, text) {
  const clone = createEnigmaConfig(config);
  const startPositions = [...clone.positions];
  const clean = String(text || '').toUpperCase().replace(/[^A-Z]/g, '');
  let output = '';
  let lastTrace = null;
  let doubleStepCount = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const res = encryptEnigmaChar(clone, clean[i]);
    output += res.output;
    lastTrace = res;
    if (res.doubleStepped) doubleStepCount += 1;
  }
  return {
    input: clean,
    output,
    grouped: groupFiveLetters(output),
    startPositions,
    endPositions: [...clone.positions],
    lastTrace,
    doubleStepCount,
  };
}

export function enigmaKeyspace(plugCount = 0) {
  const k = Math.max(0, Math.min(10, Math.trunc(Number(plugCount) || 0)));
  const rotorOrders = 60; // 5 * 4 * 3
  const positions = 17576; // 26^3
  const ringSettings = 676; // 26^2 (middle & right ring positions affect turnover)

  let fact26 = 1n;
  for (let i = 2n; i <= 26n; i += 1n) fact26 *= i;
  let factRem = 1n;
  for (let i = 2n; i <= BigInt(26 - 2 * k); i += 1n) factRem *= i;
  let factK = 1n;
  for (let i = 2n; i <= BigInt(k); i += 1n) factK *= i;
  const pow2k = 1n << BigInt(k);
  const plugCombinations = fact26 / (factRem * factK * pow2k);
  const totalEffective = BigInt(rotorOrders) * BigInt(positions) * BigInt(ringSettings) * plugCombinations;

  return {
    rotorOrders,
    positions,
    ringSettings,
    plugCombinations,
    totalEffective,
  };
}

export const ENIGMA_PRESETS = [
  {
    id: 'classic',
    label: 'Classic Textbook (I-II-III · AAA)',
    rotors: ['I', 'II', 'III'],
    reflector: 'B',
    positions: [0, 0, 0],
    rings: [0, 0, 0],
    plugs: [],
  },
  {
    id: 'doubleStep',
    label: 'Double-Step Demo (I-II-III · ADU)',
    rotors: ['I', 'II', 'III'],
    reflector: 'B',
    positions: [0, 3, 20],
    rings: [0, 0, 0],
    plugs: [],
  },
  {
    id: 'wehrmacht',
    label: 'Wehrmacht 10-Plug Key (II-IV-V · MCK)',
    rotors: ['II', 'IV', 'V'],
    reflector: 'B',
    positions: [12, 2, 10],
    rings: [0, 0, 0],
    plugs: ['AT', 'BL', 'DF', 'GJ', 'HM', 'NW', 'OP', 'QY', 'RZ', 'VX'],
  },
  {
    id: 'weather',
    label: 'Weather Station Key (I-II-III · WET)',
    rotors: ['I', 'II', 'III'],
    reflector: 'B',
    positions: [22, 4, 19],
    rings: [0, 0, 0],
    plugs: ['AB', 'CD'],
  },
];

/* --------------------------------------------------------------------------
 * 3. Bletchley Bombe & Crib-Attack Engine
 * -------------------------------------------------------------------------- */

function makeBombeIntercept({ id, title, subtitle, rotors, reflector, secretPositions, plaintext, crib, expectedOffset, note }) {
  const cfg = createEnigmaConfig({ rotors, reflector, positions: secretPositions, rings: [0, 0, 0], plugs: [] });
  const { output } = encryptEnigmaText(cfg, plaintext);
  return {
    id,
    title,
    subtitle,
    rotors,
    reflector,
    secretPositions,
    secretPositionsStr: positionsToString(secretPositions),
    plaintext,
    ciphertext: output,
    crib,
    expectedOffset,
    note,
  };
}

export const BOMBE_INTERCEPTS = [
  makeBombeIntercept({
    id: 'weather',
    title: 'Channel Weather Report',
    subtitle: 'Rotors I-II-III · UKW-B · Crib: WETTERBERICHT',
    rotors: ['I', 'II', 'III'],
    reflector: 'B',
    secretPositions: [1, 4, 10], // BEK
    plaintext: 'XNORDFRONTXWETTERBERICHTXKLARXWIND',
    crib: 'WETTERBERICHT',
    expectedOffset: 11,
    note: 'Routine weather reports gave Bletchley Park long, predictable cribs.',
  }),
  makeBombeIntercept({
    id: 'belltower',
    title: 'Midnight Dispatch',
    subtitle: 'Rotors I-II-III · UKW-B · Crib: MEETATNOON',
    rotors: ['I', 'II', 'III'],
    reflector: 'B',
    secretPositions: [2, 0, 19], // CAT
    plaintext: 'URGENTXMEETATNOONXBELLTOWER',
    crib: 'MEETATNOON',
    expectedOffset: 7,
    note: 'Slide the crib until zero letters collide with themselves.',
  }),
  makeBombeIntercept({
    id: 'rosenow',
    title: 'MVUEH / Rosenow Recreation (Simplified)',
    subtitle: 'Rotors II-I-III · UKW-B · Crib: ROSENOW',
    rotors: ['II', 'I', 'III'],
    reflector: 'B',
    secretPositions: [5, 17, 14], // FRO
    plaintext: 'BITTEUMANGABEDESMARSCHWEGESXROSENOWXSOFORT',
    crib: 'ROSENOW',
    expectedOffset: 28,
    note: 'Simplified 3-rotor classroom model inspired by the 1941 MVUEH / 2026 Rosenow break (real military traffic also used ring settings and plugboards).',
  }),
];

export function checkCribAlignment(ciphertext, crib, offset) {
  const cClean = String(ciphertext || '').toUpperCase().replace(/[^A-Z]/g, '');
  const cribClean = String(crib || '').toUpperCase().replace(/[^A-Z]/g, '');
  const off = Math.trunc(Number(offset) || 0);
  if (off < 0 || off + cribClean.length > cClean.length || cribClean.length === 0) {
    return { offset: off, valid: false, collisions: [], pairs: [] };
  }
  const collisions = [];
  const pairs = [];
  for (let i = 0; i < cribClean.length; i += 1) {
    const cipherChar = cClean[off + i];
    const cribChar = cribClean[i];
    const crash = cipherChar === cribChar;
    if (crash) collisions.push(i);
    pairs.push({ idx: i, cipherChar, cribChar, crash });
  }
  return {
    offset: off,
    valid: collisions.length === 0,
    collisions,
    pairs,
  };
}

export function findAllValidCribOffsets(ciphertext, crib) {
  const cClean = String(ciphertext || '').toUpperCase().replace(/[^A-Z]/g, '');
  const cribClean = String(crib || '').toUpperCase().replace(/[^A-Z]/g, '');
  const maxOffset = cClean.length - cribClean.length;
  const validOffsets = [];
  for (let off = 0; off <= maxOffset; off += 1) {
    if (checkCribAlignment(cClean, cribClean, off).valid) {
      validOffsets.push(off);
    }
  }
  return validOffsets;
}

// Fast lookup encoder for Bombe inner loop (zero allocations per candidate).
function makeFastEnigmaTables(rotors, reflector, rings, plugs) {
  const plugMap = normalizePlugPairs(plugs).map;
  const rL = ENIGMA_ROTORS[rotors[0]];
  const rM = ENIGMA_ROTORS[rotors[1]];
  const rR = ENIGMA_ROTORS[rotors[2]];
  const ref = ENIGMA_REFLECTORS[reflector];

  const buildRotorFwd = (wiring) => Array.from({ length: 26 }, (_, i) => wiring.charCodeAt(i) - 65);
  const buildRotorBwd = (wiring) => Array.from({ length: 26 }, (_, i) => wiring.indexOf(ALPHABET[i]));

  return {
    plugMap,
    lFwd: buildRotorFwd(rL.wiring),
    lBwd: buildRotorBwd(rL.wiring),
    mFwd: buildRotorFwd(rM.wiring),
    mBwd: buildRotorBwd(rM.wiring),
    rFwd: buildRotorFwd(rR.wiring),
    rBwd: buildRotorBwd(rR.wiring),
    refMap: buildRotorFwd(ref.wiring),
    midNotch: rM.notchIdx,
    rightNotch: rR.notchIdx,
    rings,
  };
}

function fastTransformChar(t, cIdx, pL, pM, pR) {
  let c = t.plugMap[cIdx];

  const offR = (pR - t.rings[2] + 26) % 26;
  c = (t.rFwd[(c + offR) % 26] - offR + 26) % 26;

  const offM = (pM - t.rings[1] + 26) % 26;
  c = (t.mFwd[(c + offM) % 26] - offM + 26) % 26;

  const offL = (pL - t.rings[0] + 26) % 26;
  c = (t.lFwd[(c + offL) % 26] - offL + 26) % 26;

  c = t.refMap[c];

  c = (t.lBwd[(c + offL) % 26] - offL + 26) % 26;
  c = (t.mBwd[(c + offM) % 26] - offM + 26) % 26;
  c = (t.rBwd[(c + offR) % 26] - offR + 26) % 26;

  return t.plugMap[c];
}

export function bombeSearchChunk({
  rotors = ['I', 'II', 'III'],
  reflector = 'B',
  rings = [0, 0, 0],
  plugs = [],
  ciphertext,
  crib,
  offset = 0,
  startIndex = 0,
  chunkSize = 250,
}) {
  const cClean = String(ciphertext || '').toUpperCase().replace(/[^A-Z]/g, '');
  const cribClean = String(crib || '').toUpperCase().replace(/[^A-Z]/g, '');
  const tables = makeFastEnigmaTables(rotors, reflector, rings, plugs);
  const cipherIndices = Array.from(cClean, (ch) => ch.charCodeAt(0) - 65);
  const cribIndices = Array.from(cribClean, (ch) => ch.charCodeAt(0) - 65);

  const totalKeys = 17576;
  const end = Math.min(totalKeys, startIndex + chunkSize);
  const stops = [];
  let lastPosStr = 'AAA';

  for (let idx = startIndex; idx < end; idx += 1) {
    let pL = Math.floor(idx / 676);
    let pM = Math.floor((idx % 676) / 26);
    let pR = idx % 26;
    lastPosStr = ALPHABET[pL] + ALPHABET[pM] + ALPHABET[pR];

    // Advance rotors to the crib offset position.
    for (let s = 0; s < offset; s += 1) {
      const midAt = pM === tables.midNotch;
      const rightAt = pR === tables.rightNotch;
      pR = (pR + 1) % 26;
      if (rightAt || midAt) pM = (pM + 1) % 26;
      if (midAt) pL = (pL + 1) % 26;
    }

    let match = true;
    for (let k = 0; k < cribIndices.length; k += 1) {
      const midAt = pM === tables.midNotch;
      const rightAt = pR === tables.rightNotch;
      pR = (pR + 1) % 26;
      if (rightAt || midAt) pM = (pM + 1) % 26;
      if (midAt) pL = (pL + 1) % 26;

      if (fastTransformChar(tables, cipherIndices[offset + k], pL, pM, pR) !== cribIndices[k]) {
        match = false;
        break;
      }
    }

    if (match) {
      const startPos = [Math.floor(idx / 676), Math.floor((idx % 676) / 26), idx % 26];
      const cfg = createEnigmaConfig({ rotors, reflector, positions: startPos, rings, plugs });
      const decrypted = encryptEnigmaText(cfg, cClean);
      stops.push({
        index: idx,
        positions: startPos,
        positionsStr: positionsToString(startPos),
        plaintext: decrypted.output,
      });
    }
  }

  return {
    nextIndex: end,
    done: end >= totalKeys,
    tested: end,
    totalKeys,
    currentPositionsStr: lastPosStr,
    stops,
  };
}

export function bombeSolveAll(options) {
  return bombeSearchChunk({ ...options, startIndex: 0, chunkSize: 17576 });
}

/* --------------------------------------------------------------------------
 * 4. RSA Public-Key & Eve's Factoring Attack Engine (BigInt)
 * -------------------------------------------------------------------------- */

export function gcd(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function modInverse(e, phi) {
  let m0 = phi;
  let y = 0n;
  let x = 1n;
  if (phi === 1n) return 0n;
  let a = e;
  let b = phi;
  while (a > 1n) {
    const q = a / b;
    let t = b;
    b = a % b;
    a = t;
    t = y;
    y = x - q * y;
    x = t;
  }
  if (x < 0n) x += m0;
  return x;
}

export function modPow(base, exp, mod) {
  if (mod === 1n) return 0n;
  let res = 1n;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0n) {
    if (e % 2n === 1n) res = (res * b) % mod;
    e /= 2n;
    b = (b * b) % mod;
  }
  return res;
}

export function isPrime(num) {
  const n = BigInt(num);
  if (n <= 1n) return false;
  if (n <= 3n) return true;
  if (n % 2n === 0n || n % 3n === 0n) return false;
  for (let i = 5n; i * i <= n; i += 6n) {
    if (n % i === 0n || n % (i + 2n) === 0n) return false;
  }
  return true;
}

export const RSA_PRESETS = [
  { id: 'classic', label: '11 x 13 (N=143)', p: 11, q: 13 },
  { id: 'ascii', label: '17 x 23 (N=391 · ASCII)', p: 17, q: 23 },
  { id: 'medium', label: '61 x 53 (N=3,233)', p: 61, q: 53 },
  { id: 'larger', label: '257 x 313 (N=80,441)', p: 257, q: 313 },
];

export function generateRsaKeys(pInput, qInput) {
  const pStr = String(pInput ?? '').trim();
  const qStr = String(qInput ?? '').trim();
  if (!/^\d+$/.test(pStr) || !/^\d+$/.test(qStr)) {
    return { ok: false, error: 'Enter whole-number primes from 3 to 997.' };
  }
  const p = BigInt(pStr);
  const q = BigInt(qStr);
  if (p < 3n || q < 3n || p > 997n || q > 997n) {
    return { ok: false, error: 'Choose whole-number primes from 3 to 997.' };
  }
  if (!isPrime(p) || !isPrime(q)) {
    return { ok: false, error: 'Both p and q must be prime numbers.' };
  }
  if (p === q) {
    return { ok: false, error: 'p and q must be different primes.' };
  }
  const n = p * q;
  const phi = (p - 1n) * (q - 1n);
  let e = 3n;
  while (gcd(e, phi) !== 1n) {
    e += 2n;
  }
  const d = modInverse(e, phi);
  return {
    ok: true,
    p,
    q,
    n,
    phi,
    e,
    d,
    canEncodeAscii: n > 126n,
  };
}

export function rsaEncryptNumber(mInput, e, n) {
  const mStr = String(mInput ?? '').trim();
  if (!/^\d+$/.test(mStr)) {
    return { ok: false, error: 'Enter a nonnegative whole-number message.' };
  }
  const m = BigInt(mStr);
  if (m >= n) {
    return { ok: false, error: `Message must be from 0 to ${(n - 1n).toString()}.` };
  }
  const c = modPow(m, e, n);
  return { ok: true, m, c };
}

export function rsaDecryptNumber(cInput, d, n) {
  const cStr = String(cInput ?? '').trim();
  if (!/^\d+$/.test(cStr)) {
    return { ok: false, error: 'Ciphertext must be a whole number.' };
  }
  const c = BigInt(cStr);
  const m = modPow(c, d, n);
  return { ok: true, c, m };
}

export function rsaEncryptText(text, e, n) {
  if (n <= 126n) {
    return { ok: false, error: 'ASCII text mode requires modulus N > 126 (try 17 x 23).' };
  }
  const clean = String(text || '').slice(0, 16);
  if (!clean.length) {
    return { ok: false, error: 'Enter 1 to 16 ASCII characters to encrypt.' };
  }
  const blocks = [];
  for (let i = 0; i < clean.length; i += 1) {
    const code = clean.charCodeAt(i);
    if (code < 32 || code > 126) {
      return { ok: false, error: 'Use standard printable ASCII characters (codes 32-126).' };
    }
    const cipher = modPow(BigInt(code), e, n);
    blocks.push({ char: clean[i], code, cipher });
  }
  return { ok: true, text: clean, blocks };
}

export function rsaDecryptBlocks(cipherValues, d, n) {
  const codes = [];
  let text = '';
  for (const cVal of cipherValues) {
    const m = Number(modPow(BigInt(cVal), d, n));
    codes.push(m);
    text += String.fromCharCode(m);
  }
  return { ok: true, codes, text };
}

export function eveFactorAttack(nInput, eInput, intercepted) {
  const n = BigInt(nInput);
  const e = BigInt(eInput);
  if (n < 6n) {
    return { ok: false, error: 'Modulus N is too small to factor.' };
  }
  let p = 0n;
  let steps = 0;
  if (n % 2n === 0n) {
    steps = 1;
    p = 2n;
  } else {
    for (let cand = 3n; cand * cand <= n; cand += 2n) {
      steps += 1;
      if (n % cand === 0n) {
        p = cand;
        break;
      }
    }
  }
  if (p === 0n) {
    return { ok: false, error: 'Could not factor N into non-trivial primes.' };
  }
  const q = n / p;
  const phi = (p - 1n) * (q - 1n);
  const d = modInverse(e, phi);

  let recovered = null;
  if (Array.isArray(intercepted)) {
    recovered = rsaDecryptBlocks(intercepted, d, n).text;
  } else if (intercepted !== undefined && intercepted !== null && intercepted !== '') {
    recovered = modPow(BigInt(intercepted), d, n).toString();
  }

  return { ok: true, p, q, phi, d, steps, recovered };
}

/* --------------------------------------------------------------------------
 * 5. Mastery Challenges & Knowledge Check Quiz
 * -------------------------------------------------------------------------- */

export const CHALLENGES = [
  {
    id: 'caesar-crack',
    tab: 'caesar',
    title: 'Crack a Caesar Intercept',
    hint: 'In Caesar Breaker, run Auto-Crack on an intercept and apply the top shift.',
  },
  {
    id: 'enigma-reciprocal',
    tab: 'enigma',
    title: 'Prove Enigma Reciprocity',
    hint: 'Encrypt 4+ letters on Enigma, reset to your starting key, and run the ciphertext back through.',
  },
  {
    id: 'enigma-plugboard',
    tab: 'enigma',
    title: 'Wire the Steckerbrett',
    hint: 'Connect at least 2 plugboard cable pairs and encrypt a letter.',
  },
  {
    id: 'enigma-double-step',
    tab: 'enigma',
    title: 'Catch the Double-Step Anomaly',
    hint: 'Load the Double-Step Demo (ADU) or step Middle rotor past its notch (E on Rotor II) during a keypress.',
  },
  {
    id: 'bombe-stop',
    tab: 'bombe',
    title: 'Find a Bombe Stop',
    hint: 'Align a crib with zero letter crashes and run the Bombe to crack the rotor key.',
  },
  {
    id: 'rsa-eve-attack',
    tab: 'rsa',
    title: 'Break Small RSA as Eve',
    hint: 'Encrypt a message with Alice\'s public key, then click Factor N & Crack to recover the secret.',
  },
];

export function evaluateChallenges(flags = {}) {
  const items = CHALLENGES.map((c) => ({
    ...c,
    done: Boolean(flags[c.id]),
  }));
  const completed = items.filter((i) => i.done).length;
  return { completed, total: items.length, items };
}

export const QUIZ_QUESTIONS = [
  {
    id: 'q0',
    prompt: '1. Why can an attacker break a Caesar shift cipher almost instantly even without knowing the key?',
    options: [
      'Because there are only 25 nonzero shifts and repeated plaintext letters stay identical in ciphertext',
      'Because Caesar ciphers use prime numbers smaller than 1,000',
      'Because the reflector bounces every letter back to itself',
      'Because Caesar rotors double-step on every third keypress',
    ],
    answer: 0,
    explanation: 'Only 25 shifts exist to test, and a fixed substitution preserves letter frequencies and double-letter patterns.',
  },
  {
    id: 'q1',
    prompt: '2. What did Enigma\'s reflector (UKW) guarantee—and how did that help Bletchley Park codebreakers?',
    options: [
      'A letter always encrypted to itself, which made passwords faster to type',
      'A letter could never encrypt to itself, so any crib alignment with a matching letter was impossible',
      'Every rotor stepped backward when decrypting a message',
      'The plugboard automatically scrambled the shift every 5 minutes',
    ],
    answer: 1,
    explanation: 'The reflector bounced signals along a different wire, making self-encryption impossible. Any crib position where cipher[i] === crib[i] was immediately ruled out.',
  },
  {
    id: 'q2',
    prompt: '3. Why do you have to reset the Enigma rotors back to the exact starting key before typing ciphertext to decrypt it?',
    options: [
      'Because the machine only stores one message in RAM',
      'Because Enigma\'s substitution depends on the rotor positions, which advance on every keypress',
      'Because the plugboard cables unplug automatically after each message',
      'Because decryption uses a different private exponent d',
    ],
    answer: 1,
    explanation: 'Enigma is symmetric and reciprocal only at matching rotor positions. Typing ciphertext from the end position scrambles it with a completely different sequence of shifts.',
  },
  {
    id: 'q3',
    prompt: '4. What is a "crib" in cryptanalysis?',
    options: [
      'A small prime factor used to compute the totient',
      'A guessed or likely piece of plaintext (like a weather phrase or place name) inside an encrypted message',
      'A metal pin that locks an Enigma rotor ring in place',
      'A network cable connecting Alice and Bob',
    ],
    answer: 1,
    explanation: 'From Polish and British teams at Bletchley Park to the 2026 AI break of MVUEH using "ROSENOW", cribs anchor the search for candidate rotor keys.',
  },
  {
    id: 'q4',
    prompt: '5. In RSA encryption, what should Bob use to send a secret message to Alice, and what must Alice keep private?',
    options: [
      'Bob uses Alice\'s private key d; Alice keeps N secret',
      'Bob uses Alice\'s public key (e, N); Alice keeps her private key d (and primes p, q) secret',
      'Bob and Alice both keep e secret and publish p and q',
      'Bob uses a shared Caesar shift agreed upon before the call',
    ],
    answer: 1,
    explanation: 'Anyone can lock a message using the published public key (e, N), but only the owner of the private exponent d can unlock it efficiently.',
  },
  {
    id: 'q5',
    prompt: '6. Why is the classroom RSA lab (primes under 1,000) NOT secure in the real world?',
    options: [
      'Because modular exponentiation only works on single-digit numbers',
      'Because small moduli N can be factored in milliseconds by trial division, letting Eve compute d',
      'Because RSA cannot encrypt letters or ASCII codes',
      'Because Enigma machines can brute-force RSA keys',
    ],
    answer: 1,
    explanation: 'Real RSA uses primes hundreds of digits long (2048-bit+ N) plus secure padding so factoring N is infeasible.',
  },
];

export function gradeQuiz(answers = {}) {
  let score = 0;
  const details = QUIZ_QUESTIONS.map((q) => {
    const picked = answers[q.id];
    const correct = Number(picked) === q.answer;
    if (correct) score += 1;
    return {
      id: q.id,
      correct,
      expected: q.answer,
      explanation: q.explanation,
    };
  });
  return { score, total: QUIZ_QUESTIONS.length, details };
}
