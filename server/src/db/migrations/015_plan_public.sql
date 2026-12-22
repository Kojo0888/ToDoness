-- A public plan is readable by every logged-in user (read-only, docs/planner-improvements).
ALTER TABLE plans ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1));
CREATE INDEX plans_public_idx ON plans (is_public) WHERE is_public = 1 AND deleted_at IS NULL;
