#!/usr/bin/env node
/**
 * Audits the 20Q knowledge base for separation quality, collisions, and self-play accuracy.
 * Optional: `--emit-sql [outPath]` writes a D1-ready seed SQL file for tq_entities & tq_questions.
 */
import { writeFileSync } from "node:fs";
import {
  CATEGORIES,
  CORE_ENTITIES,
  InformationTheoryEngine,
  QUESTIONS,
} from "../../assets/js/lessons/twenty-questions-engine.js";

function memoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
  };
}

function sqlString(val) {
  return `'${String(val ?? "").replace(/'/g, "''")}'`;
}

function auditCorpus() {
  const validCategories = new Set(CATEGORIES.map(c => c.id));
  const ids = new Set();
  const issues = [];

  for (const e of CORE_ENTITIES) {
    if (ids.has(e.id)) issues.push(`Duplicate entity ID: ${e.id}`);
    ids.add(e.id);
    if (!validCategories.has(e.category)) issues.push(`Invalid category "${e.category}" on ${e.id}`);
    if (!e.desc || e.desc.trim().length < 8) issues.push(`Short/missing description on ${e.id}`);
  }

  const qIds = new Set();
  for (const q of QUESTIONS) {
    if (qIds.has(q.id)) issues.push(`Duplicate question ID: ${q.id}`);
    qIds.add(q.id);
  }

  // Exact vector collisions across ALL questions
  const fullVecs = new Map();
  const broadVecs = new Map();
  for (const e of CORE_ENTITIES) {
    const f = QUESTIONS.map(q => e.traits[q.id] ?? "?").join(",");
    const b = QUESTIONS.filter(q => !q.isTiebreaker).map(q => e.traits[q.id] ?? "?").join(",");
    if (!fullVecs.has(f)) fullVecs.set(f, []);
    fullVecs.get(f).push(e.id);
    if (!broadVecs.has(b)) broadVecs.set(b, []);
    broadVecs.get(b).push(e.id);
  }
  const fullCollisions = [...fullVecs.values()].filter(g => g.length > 1);
  const broadCollisions = [...broadVecs.values()].filter(g => g.length > 1);

  // Self-play across all curated entities
  let totalQ = 0;
  let maxQ = 0;
  let maxEntity = "";
  const misses = [];
  for (const target of CORE_ENTITIES) {
    const engine = new InformationTheoryEngine({ storage: memoryStorage() });
    while (!engine.isGuessing && !engine.isOutOfKB && engine.questionCount < 20) {
      const top = engine.rankQuestions(1)[0];
      if (!top) break;
      const p = engine.getEntityTraitProb(target, top.question.id);
      engine.recordAnswer(top.question.id, p === 0.5 ? "unsure" : p > 0.5 ? "yes" : "no");
    }
    totalQ += engine.questionCount;
    if (engine.questionCount > maxQ) {
      maxQ = engine.questionCount;
      maxEntity = target.id;
    }
    if (engine.currentGuess?.id !== target.id) {
      misses.push(`${target.id} -> ${engine.isOutOfKB ? "OOD" : engine.currentGuess?.id || "none"}`);
    }
  }

  return {
    entityCount: CORE_ENTITIES.length,
    questionCount: QUESTIONS.length,
    tiebreakerCount: QUESTIONS.filter(q => q.isTiebreaker).length,
    meanQuestions: totalQ / CORE_ENTITIES.length,
    maxQuestions: maxQ,
    maxEntity,
    fullCollisions,
    broadCollisions,
    misses,
    issues,
  };
}

function buildSeedSql() {
  const now = Date.now();
  const lines = [
    "-- Auto-generated 20Q Classroom Brain seed SQL (core entities & unified questions).",
    "-- Run with: npx wrangler d1 execute <db-name> --file=output/tq-seed.sql",
    "",
  ];
  for (const e of CORE_ENTITIES) {
    lines.push(
      `INSERT INTO tq_entities (id, name, category, description, status, source, created_at, reviewed_at) ` +
      `VALUES (${sqlString(e.id)}, ${sqlString(e.name)}, ${sqlString(e.category)}, ${sqlString(e.desc)}, 'approved', 'core', ${now}, ${now}) ` +
      `ON CONFLICT(id) DO UPDATE SET name=excluded.name, category=excluded.category, description=excluded.description, status='approved';`
    );
  }
  lines.push("");
  for (const q of QUESTIONS) {
    lines.push(
      `INSERT INTO tq_questions (id, text, category, status, is_tiebreaker, created_at, reviewed_at) ` +
      `VALUES (${sqlString(q.id)}, ${sqlString(q.text)}, ${sqlString(q.category)}, 'approved', ${q.isTiebreaker ? 1 : 0}, ${now}, ${now}) ` +
      `ON CONFLICT(id) DO UPDATE SET text=excluded.text, category=excluded.category, is_tiebreaker=excluded.is_tiebreaker, status='approved';`
    );
  }
  return lines.join("\n") + "\n";
}

const report = auditCorpus();
console.log(JSON.stringify({
  entities: report.entityCount,
  questions: report.questionCount,
  tiebreakers: report.tiebreakerCount,
  meanQuestions: Number(report.meanQuestions.toFixed(2)),
  maxQuestions: `${report.maxQuestions} (${report.maxEntity})`,
  fullCollisions: report.fullCollisions.length,
  broadCollisions: report.broadCollisions.length,
  misses: report.misses,
  issues: report.issues,
}, null, 2));

const emitIdx = process.argv.indexOf("--emit-sql");
if (emitIdx >= 0) {
  const outPath = process.argv[emitIdx + 1] || "output/tq-seed.sql";
  writeFileSync(outPath, buildSeedSql(), "utf8");
  console.log(`Seed SQL written to ${outPath}`);
}

if (report.issues.length || report.fullCollisions.length || report.misses.length) {
  process.exitCode = 1;
}
