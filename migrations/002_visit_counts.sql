CREATE TABLE IF NOT EXISTS visit_counts (
  minute INTEGER NOT NULL,
  mode TEXT NOT NULL,
  region TEXT NOT NULL,
  visits INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (minute, mode, region)
) WITHOUT ROWID;
