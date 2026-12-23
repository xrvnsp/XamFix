CREATE TABLE IF NOT EXISTS feedback (
  visitor TEXT NOT NULL,
  grant_id TEXT NOT NULL,
  vote TEXT NOT NULL CHECK(vote IN ('helpful','more_grants','incorrect')),
  region TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '' CHECK(length(comment)<=800),
  created INTEGER NOT NULL,
  PRIMARY KEY(visitor,grant_id)
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback(created DESC);
