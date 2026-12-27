ALTER TABLE class_links ADD COLUMN starts_at INTEGER CHECK(starts_at IS NULL OR (starts_at > 0 AND (expires_at IS NULL OR starts_at < expires_at)));
