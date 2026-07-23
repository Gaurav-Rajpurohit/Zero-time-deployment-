-- Phase 1 (EXPAND): Add backward-compatible new column with non-breaking default value
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority_level VARCHAR(20) DEFAULT 'medium';

-- Phase 2 (BACKFILL/DUAL-WRITE): Ensure existing rows populate default priority
UPDATE tasks SET priority_level = 'medium' WHERE priority_level IS NULL;

-- Phase 3 (CONTRACT): Executed after all v1 app instances are fully decommissioned
-- ALTER TABLE tasks ALTER COLUMN priority_level SET NOT NULL;
