CREATE TABLE IF NOT EXISTS class_links (
  slug TEXT PRIMARY KEY NOT NULL CHECK(length(slug) BETWEEN 1 AND 48 AND slug NOT GLOB '*[^a-z0-9-]*'),
  title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 60),
  lessons TEXT NOT NULL CHECK(json_valid(lessons) AND json_type(lessons)='array' AND json_array_length(lessons) BETWEEN 1 AND 12),
  published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
  expires_at INTEGER CHECK(expires_at IS NULL OR expires_at > 0),
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision > 0)
) STRICT;
