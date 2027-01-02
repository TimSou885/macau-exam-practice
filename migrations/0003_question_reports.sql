-- Aggregate count of "this question looks wrong" reports. No personal data.
CREATE TABLE IF NOT EXISTS question_reports (
  question_id TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);
