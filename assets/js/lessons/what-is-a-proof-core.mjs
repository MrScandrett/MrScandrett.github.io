// The thinking behind "What Is a Proof?" (no DOM).
// Tests: node --test tests/what-is-a-proof.test.mjs

/** The pattern in Lab 1. */
export const pattern = (n) => n * n + n + 41;

/** Smallest divisor above 1; the number itself when it is prime. */
export function smallestFactor(value) {
  for (let d = 2; d * d <= value; d++) if (value % d === 0) return d;
  return value;
}
export const isPrime = (value) => value > 1 && smallestFactor(value) === value;

/** The order the choices appear in: mixed up, but the same on every visit so a class sees one page. */
export function choiceOrder(proofId, step, count) {
  let seed = 2166136261;
  for (const ch of `${proofId}/${step}`) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519);
    const j = ((seed ^ (seed >>> 13)) >>> 0) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Walks through one recorded proof. Choice 0 of each step moves it forward. Any other choice was either
 * rejected by Lean (`error`) or accepted without helping (`goals`), which leaves us on a detour to take back.
 */
export function createSession(proof) {
  let step = 0, detour = null;
  const settled = () => (step ? proof.steps[step - 1][0].goals : proof.start);
  return {
    proof,
    get step() { return step; },
    get detour() { return detour; },
    get done() { return step === proof.steps.length; },
    get goals() { return detour ? detour.goals : settled(); },
    get moves() { return proof.steps.slice(0, step).map((choices) => choices[0]); },
    /** What the latest move added to the list of things we know. */
    get fresh() {
      const old = detour ? settled() : step > 1 ? proof.steps[step - 2][0].goals : proof.start;
      const before = new Set(old.flatMap((g) => g.know));
      return step || detour ? this.goals.flatMap((g) => g.know).filter((k) => !before.has(k)) : [];
    },
    choose(index) {
      if (this.done || detour) return null;
      const move = proof.steps[step][index];
      if (index === 0) { step += 1; return { kind: 'forward', move }; }
      if (move.error) return { kind: 'rejected', move };
      detour = move;
      return { kind: 'detour', move };
    },
    undo() { if (detour) detour = null; else if (step) step -= 1; },
    restart() { step = 0; detour = null; },
  };
}

/** A link that opens this code in Lean's own web editor. */
export const editorLink = (source) => `https://live.lean-lang.org/#code=${encodeURIComponent(source)}`;
