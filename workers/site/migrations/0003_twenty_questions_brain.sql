-- 20Q Classroom Brain: shared probabilistic memory with teacher moderation.
-- Stores zero student PII; only aggregate soft counts (yes_weight, no_weight) per (entity, question).

CREATE TABLE IF NOT EXISTS tq_entities (
  id TEXT PRIMARY KEY NOT NULL CHECK(length(id) BETWEEN 1 AND 80 AND id NOT GLOB '*[^a-z0-9_-]*'),
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 64),
  category TEXT NOT NULL CHECK(length(trim(category)) BETWEEN 1 AND 40),
  description TEXT NOT NULL DEFAULT '' CHECK(length(description) <= 280),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'rejected')),
  source TEXT NOT NULL DEFAULT 'student' CHECK(source IN ('core', 'student', 'teacher')),
  plays INTEGER NOT NULL DEFAULT 0 CHECK(plays >= 0),
  wins INTEGER NOT NULL DEFAULT 0 CHECK(wins >= 0),
  created_at INTEGER NOT NULL CHECK(created_at > 0),
  reviewed_at INTEGER CHECK(reviewed_at IS NULL OR reviewed_at > 0)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_tq_entities_status ON tq_entities(status);

CREATE TABLE IF NOT EXISTS tq_questions (
  id TEXT PRIMARY KEY NOT NULL CHECK(length(id) BETWEEN 1 AND 80 AND id NOT GLOB '*[^a-z0-9_-]*'),
  text TEXT NOT NULL CHECK(length(trim(text)) BETWEEN 4 AND 180),
  category TEXT NOT NULL DEFAULT 'custom' CHECK(length(trim(category)) BETWEEN 1 AND 32),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'rejected')),
  is_tiebreaker INTEGER NOT NULL DEFAULT 0 CHECK(is_tiebreaker IN (0, 1)),
  created_at INTEGER NOT NULL CHECK(created_at > 0),
  reviewed_at INTEGER CHECK(reviewed_at IS NULL OR reviewed_at > 0)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_tq_questions_status ON tq_questions(status);

CREATE TABLE IF NOT EXISTS tq_trait_stats (
  entity_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  yes_weight REAL NOT NULL DEFAULT 0 CHECK(yes_weight >= 0),
  no_weight REAL NOT NULL DEFAULT 0 CHECK(no_weight >= 0),
  observations INTEGER NOT NULL DEFAULT 0 CHECK(observations >= 0),
  updated_at INTEGER NOT NULL CHECK(updated_at > 0),
  PRIMARY KEY (entity_id, question_id)
) STRICT;

CREATE TABLE IF NOT EXISTS tq_game_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_id TEXT,
  outcome TEXT NOT NULL CHECK(outcome IN ('win', 'loss', 'ood')),
  questions_asked INTEGER NOT NULL CHECK(questions_asked BETWEEN 0 AND 40),
  created_at INTEGER NOT NULL CHECK(created_at > 0)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_tq_game_events_outcome ON tq_game_events(outcome);
