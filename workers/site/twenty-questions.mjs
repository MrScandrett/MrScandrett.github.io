// 20Q Classroom Brain API (Cloudflare D1 backend).
// Provides soft Beta-Binomial updates across completed games and a teacher-moderated submission queue.
// When env.TQ_BRAIN is not bound, responds cleanly with 503 so static/local mode keeps working.

const ID_RE = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const VALID_ANSWERS = Object.freeze({
  yes: [1.0, 0.0],
  probably: [0.75, 0.25],
  unsure: [0.0, 0.0],
  rarely: [0.25, 0.75],
  no: [0.0, 1.0],
});
const VALID_OUTCOMES = new Set(["win", "loss", "ood"]);
const VALID_CATEGORIES = new Set([
  "Animals",
  "Thinkers & Figures",
  "Fictional Characters",
  "Tech & Inventions",
  "Cosmos & Earth",
  "Monuments & Places",
  "Everyday Objects",
  "Plants & Food",
]);
const MAX_CLUES_PER_GAME = 25;
const MAX_BODY_BYTES = 16_384;

export const isTqApiPath = path => path === "/api/tq" || path.startsWith("/api/tq/");

function jsonResponse(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      ...extraHeaders,
    },
  });
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

function isAuthorizedModerator(request, env) {
  const expected = env?.TQ_MODERATOR_TOKEN;
  if (!expected || typeof expected !== "string" || expected.length < 12) return { ok: false, status: 503, code: "moderation_unconfigured" };
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return { ok: false, status: 401, code: "unauthorized" };
  const token = auth.slice(7).trim();
  return constantTimeEqual(token, expected)
    ? { ok: true }
    : { ok: false, status: 403, code: "forbidden" };
}

async function readJsonBody(request) {
  const len = Number(request.headers.get("Content-Length") || "0");
  if (Number.isFinite(len) && len > MAX_BODY_BYTES) {
    throw new Error("payload_too_large");
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error("payload_too_large");
  return JSON.parse(text);
}

function slugId(prefix, raw) {
  const cleaned = String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32) || "item";
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${cleaned}_${Date.now().toString(36)}_${suffix}`.slice(0, 80);
}

function cleanText(value, maxLen) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, maxLen);
}

async function handleGetBrain(db) {
  const [entitiesRes, questionsRes, traitsRes, summaryRes, pendingRes] = await Promise.all([
    db.prepare("SELECT id, name, category, description, source, plays, wins FROM tq_entities WHERE status = 'approved' ORDER BY name ASC").all(),
    db.prepare("SELECT id, text, category, is_tiebreaker FROM tq_questions WHERE status = 'approved' ORDER BY id ASC").all(),
    db.prepare(`
      SELECT ts.entity_id, ts.question_id, ts.yes_weight, ts.no_weight, ts.observations
      FROM tq_trait_stats ts
      JOIN tq_entities e ON e.id = ts.entity_id AND e.status = 'approved'
      JOIN tq_questions q ON q.id = ts.question_id AND q.status = 'approved'
      WHERE ts.observations > 0
    `).all(),
    db.prepare(`
      SELECT
        COUNT(*) AS total_games,
        SUM(CASE WHEN outcome = 'win' THEN 1 ELSE 0 END) AS total_wins,
        SUM(CASE WHEN outcome = 'ood' THEN 1 ELSE 0 END) AS total_ood
      FROM tq_game_events
    `).first(),
    db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM tq_entities WHERE status = 'pending') +
        (SELECT COUNT(*) FROM tq_questions WHERE status = 'pending') AS pending_count
    `).first(),
  ]);

  const traitStats = {};
  for (const row of traitsRes.results || []) {
    if (!traitStats[row.entity_id]) traitStats[row.entity_id] = {};
    traitStats[row.entity_id][row.question_id] = {
      y: Number(row.yes_weight) || 0,
      n: Number(row.no_weight) || 0,
      obs: Number(row.observations) || 0,
    };
  }

  return jsonResponse(200, {
    ok: true,
    mode: "classroom",
    entities: (entitiesRes.results || []).map(r => ({
      id: r.id,
      name: r.name,
      category: r.category,
      desc: r.description || "",
      source: r.source,
      plays: Number(r.plays) || 0,
      wins: Number(r.wins) || 0,
    })),
    questions: (questionsRes.results || []).map(r => ({
      id: r.id,
      text: r.text,
      category: r.category,
      isTiebreaker: Boolean(r.is_tiebreaker),
    })),
    traitStats,
    stats: {
      totalGames: Number(summaryRes?.total_games) || 0,
      totalWins: Number(summaryRes?.total_wins) || 0,
      totalOod: Number(summaryRes?.total_ood) || 0,
      pendingCount: Number(pendingRes?.pending_count) || 0,
    },
  });
}

async function handleRecordGame(request, db) {
  let body;
  try {
    body = await readJsonBody(request);
  } catch (err) {
    return jsonResponse(err.message === "payload_too_large" ? 413 : 400, { ok: false, error: err.message });
  }

  const outcome = body?.outcome;
  if (!VALID_OUTCOMES.has(outcome)) {
    return jsonResponse(400, { ok: false, error: "invalid_outcome" });
  }
  const questionsAsked = Math.max(0, Math.min(40, Math.floor(Number(body?.questionsAsked) || 0)));
  const entityId = typeof body?.entityId === "string" && ID_RE.test(body.entityId) ? body.entityId : null;
  const now = Date.now();
  const stmts = [
    db.prepare("INSERT INTO tq_game_events (entity_id, outcome, questions_asked, created_at) VALUES (?, ?, ?, ?)")
      .bind(entityId, outcome, questionsAsked, now),
  ];

  // Only update trait statistics for approved entities on non-OOD games with a valid target entity
  if (entityId && outcome !== "ood") {
    const entity = await db.prepare("SELECT id FROM tq_entities WHERE id = ? AND status = 'approved'").bind(entityId).first();
    if (!entity) {
      return jsonResponse(404, { ok: false, error: "entity_not_found" });
    }
    stmts.push(
      db.prepare("UPDATE tq_entities SET plays = plays + 1, wins = wins + ? WHERE id = ?")
        .bind(outcome === "win" ? 1 : 0, entityId)
    );

    const answers = Array.isArray(body?.answers) ? body.answers.slice(0, MAX_CLUES_PER_GAME) : [];
    for (const item of answers) {
      const qId = item?.qId;
      const weights = VALID_ANSWERS[item?.answer];
      if (typeof qId !== "string" || !ID_RE.test(qId) || !weights) continue;
      const [yw, nw] = weights;
      if (yw === 0 && nw === 0) continue; // skip "unsure"
      stmts.push(
        db.prepare(`
          INSERT INTO tq_trait_stats (entity_id, question_id, yes_weight, no_weight, observations, updated_at)
          VALUES (?, ?, ?, ?, 1, ?)
          ON CONFLICT(entity_id, question_id) DO UPDATE SET
            yes_weight = yes_weight + excluded.yes_weight,
            no_weight = no_weight + excluded.no_weight,
            observations = observations + 1,
            updated_at = excluded.updated_at
        `).bind(entityId, qId, yw, nw, now)
      );
    }
  }

  await db.batch(stmts);
  return jsonResponse(201, { ok: true, recorded: true });
}

async function handleSubmission(request, db) {
  let body;
  try {
    body = await readJsonBody(request);
  } catch (err) {
    return jsonResponse(err.message === "payload_too_large" ? 413 : 400, { ok: false, error: err.message });
  }

  const name = cleanText(body?.name, 64);
  const category = cleanText(body?.category, 40);
  const questionText = cleanText(body?.question, 180);
  const answerIsYes = Boolean(body?.answerIsYes);
  if (name.length < 2 || questionText.length < 6 || !VALID_CATEGORIES.has(category)) {
    return jsonResponse(400, { ok: false, error: "invalid_submission" });
  }

  const entityId = slugId("sub", name);
  const questionId = slugId("q_sub", name);
  const desc = cleanText(body?.desc, 260) || `Community clue: "${questionText}"`;
  const now = Date.now();

  const stmts = [
    db.prepare(`
      INSERT INTO tq_entities (id, name, category, description, status, source, created_at)
      VALUES (?, ?, ?, ?, 'pending', 'student', ?)
    `).bind(entityId, name, category, desc, now),
    db.prepare(`
      INSERT INTO tq_questions (id, text, category, status, is_tiebreaker, created_at)
      VALUES (?, ?, 'custom', 'pending', 1, ?)
    `).bind(questionId, questionText, now),
    db.prepare(`
      INSERT INTO tq_trait_stats (entity_id, question_id, yes_weight, no_weight, observations, updated_at)
      VALUES (?, ?, ?, ?, 1, ?)
    `).bind(entityId, questionId, answerIsYes ? 1 : 0, answerIsYes ? 0 : 1, now),
  ];

  // Store any round clue observations as pending trait evidence on the new entity
  const answers = Array.isArray(body?.answers) ? body.answers.slice(0, MAX_CLUES_PER_GAME) : [];
  for (const item of answers) {
    const qId = item?.qId;
    const weights = VALID_ANSWERS[item?.answer];
    if (typeof qId !== "string" || !ID_RE.test(qId) || !weights) continue;
    const [yw, nw] = weights;
    if (yw === 0 && nw === 0) continue;
    stmts.push(
      db.prepare(`
        INSERT INTO tq_trait_stats (entity_id, question_id, yes_weight, no_weight, observations, updated_at)
        VALUES (?, ?, ?, ?, 1, ?)
        ON CONFLICT(entity_id, question_id) DO UPDATE SET
          yes_weight = yes_weight + excluded.yes_weight,
          no_weight = no_weight + excluded.no_weight,
          observations = observations + 1,
          updated_at = excluded.updated_at
      `).bind(entityId, qId, yw, nw, now)
    );
  }

  // Record opposite answer on the rejected guess if it is an approved entity
  const rejectedId = typeof body?.rejectedGuessId === "string" && ID_RE.test(body.rejectedGuessId)
    ? body.rejectedGuessId
    : null;
  if (rejectedId) {
    stmts.push(
      db.prepare(`
        INSERT INTO tq_trait_stats (entity_id, question_id, yes_weight, no_weight, observations, updated_at)
        VALUES (?, ?, ?, ?, 1, ?)
        ON CONFLICT(entity_id, question_id) DO UPDATE SET
          yes_weight = yes_weight + excluded.yes_weight,
          no_weight = no_weight + excluded.no_weight,
          observations = observations + 1,
          updated_at = excluded.updated_at
      `).bind(rejectedId, questionId, answerIsYes ? 0 : 1, answerIsYes ? 1 : 0, now)
    );
  }

  await db.batch(stmts);
  return jsonResponse(202, {
    ok: true,
    status: "pending",
    entityId,
    questionId,
  });
}

async function handleModerationPending(request, env, db) {
  const auth = isAuthorizedModerator(request, env);
  if (!auth.ok) return jsonResponse(auth.status, { ok: false, error: auth.code });

  const [entitiesRes, questionsRes] = await Promise.all([
    db.prepare("SELECT id, name, category, description, created_at FROM tq_entities WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100").all(),
    db.prepare("SELECT id, text, category, created_at FROM tq_questions WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100").all(),
  ]);

  return jsonResponse(200, {
    ok: true,
    entities: entitiesRes.results || [],
    questions: questionsRes.results || [],
  });
}

async function handleModerationReview(request, env, db) {
  const auth = isAuthorizedModerator(request, env);
  if (!auth.ok) return jsonResponse(auth.status, { ok: false, error: auth.code });

  let body;
  try {
    body = await readJsonBody(request);
  } catch (err) {
    return jsonResponse(err.message === "payload_too_large" ? 413 : 400, { ok: false, error: err.message });
  }

  const kind = body?.kind;
  const id = body?.id;
  const decision = body?.decision;
  if ((kind !== "entity" && kind !== "question") || typeof id !== "string" || !ID_RE.test(id) || (decision !== "approve" && decision !== "reject")) {
    return jsonResponse(400, { ok: false, error: "invalid_review_request" });
  }

  const table = kind === "entity" ? "tq_entities" : "tq_questions";
  const nextStatus = decision === "approve" ? "approved" : "rejected";
  const res = await db.prepare(`UPDATE ${table} SET status = ?, reviewed_at = ? WHERE id = ?`)
    .bind(nextStatus, Date.now(), id)
    .run();

  if (!res?.meta?.changes) {
    return jsonResponse(404, { ok: false, error: "not_found" });
  }
  return jsonResponse(200, { ok: true, kind, id, status: nextStatus });
}

async function handleLlmFallback(request, env) {
  let body;
  try {
    body = await readJsonBody(request);
  } catch (err) {
    return jsonResponse(err.message === "payload_too_large" ? 413 : 400, { ok: false, error: err.message });
  }

  const prompt = cleanText(body?.prompt, 3200);
  if (prompt.length < 12) {
    return jsonResponse(400, { ok: false, error: "invalid_prompt" });
  }

  const geminiKey = env?.GEMINI_API_KEY;
  if (!geminiKey || typeof geminiKey !== "string") {
    return jsonResponse(503, {
      ok: false,
      error: "llm_unconfigured",
      message: "No live LLM API key is configured on this deployment. Copy the clue prompt to test in any LLM."
    });
  }

  const model = cleanText(env?.TQ_LLM_MODEL, 64) || "gemini-2.5-flash";
  const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": geminiKey
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 200 }
    }),
    signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(8000) : undefined
  });

  if (!upstream.ok) {
    return jsonResponse(502, { ok: false, error: "llm_upstream_error" });
  }
  const data = await upstream.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return jsonResponse(200, { ok: true, model, guess: cleanText(reply, 600) });
}

export async function serveTqApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "");
  const method = request.method;

  // LLM fallback only needs an API key, not the D1 binding
  if (path === "/api/tq/llm-fallback") {
    if (method !== "POST") return jsonResponse(405, { ok: false, error: "method_not_allowed" }, { Allow: "POST" });
    try {
      return await handleLlmFallback(request, env);
    } catch (err) {
      console.warn(`20Q LLM fallback error: ${err?.message || err}`);
      return jsonResponse(502, { ok: false, error: "llm_upstream_error" });
    }
  }

  if (!env?.TQ_BRAIN) {
    return jsonResponse(503, {
      ok: false,
      error: "brain_unavailable",
      message: "Shared Classroom Brain database is not bound on this deployment.",
    });
  }

  try {
    if (path === "/api/tq/brain") {
      if (method !== "GET" && method !== "HEAD") return jsonResponse(405, { ok: false, error: "method_not_allowed" }, { Allow: "GET, HEAD" });
      const res = await handleGetBrain(env.TQ_BRAIN);
      return method === "HEAD" ? new Response(null, { status: res.status, headers: res.headers }) : res;
    }
    if (path === "/api/tq/games") {
      if (method !== "POST") return jsonResponse(405, { ok: false, error: "method_not_allowed" }, { Allow: "POST" });
      return await handleRecordGame(request, env.TQ_BRAIN);
    }
    if (path === "/api/tq/submissions") {
      if (method !== "POST") return jsonResponse(405, { ok: false, error: "method_not_allowed" }, { Allow: "POST" });
      return await handleSubmission(request, env.TQ_BRAIN);
    }
    if (path === "/api/tq/moderation/pending") {
      if (method !== "GET") return jsonResponse(405, { ok: false, error: "method_not_allowed" }, { Allow: "GET" });
      return await handleModerationPending(request, env, env.TQ_BRAIN);
    }
    if (path === "/api/tq/moderation/review") {
      if (method !== "POST") return jsonResponse(405, { ok: false, error: "method_not_allowed" }, { Allow: "POST" });
      return await handleModerationReview(request, env, env.TQ_BRAIN);
    }
    return jsonResponse(404, { ok: false, error: "not_found" });
  } catch (err) {
    console.warn(`20Q Brain API error: ${err?.message || err}`);
    return jsonResponse(500, { ok: false, error: "internal_error" });
  }
}
