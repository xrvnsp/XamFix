CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY,
  ts INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  session_tag TEXT NOT NULL,
  mode TEXT NOT NULL,
  region TEXT NOT NULL,
  exam_name TEXT NOT NULL,
  source TEXT NOT NULL,
  device TEXT NOT NULL,
  browser TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS analytics_time ON analytics_events(ts);
CREATE TABLE IF NOT EXISTS active_visitors (
  tag TEXT PRIMARY KEY,
  seen INTEGER NOT NULL
) WITHOUT ROWID;
