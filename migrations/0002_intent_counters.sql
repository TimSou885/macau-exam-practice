-- Privacy-friendly aggregate counters for the optional sprint-pack intent test.
-- No personal data, identifiers, IP addresses, or contact fields are stored.

CREATE TABLE IF NOT EXISTS intent_counters (
  name TEXT PRIMARY KEY NOT NULL,
  value INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO intent_counters (name, value) VALUES
  ('impression', 0),
  ('interested', 0),
  ('dismiss', 0),
  ('exam_pick:430', 0),
  ('exam_pick:260', 0),
  ('exam_pick:other', 0),
  ('wanted_pick:explanations', 0),
  ('wanted_pick:weak_report', 0),
  ('wanted_pick:checklist', 0);
