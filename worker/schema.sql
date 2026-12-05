-- Code 75 accounts: GitHub sign-in, sessions, per-problem progress.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,          -- GitHub user id
  login TEXT NOT NULL,
  avatar TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,     -- sha256 of the bearer token; the token itself is never stored
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS progress (
  user_id INTEGER NOT NULL REFERENCES users(id),
  slug TEXT NOT NULL,
  solved_at INTEGER,               -- first accepted submit, ms
  code TEXT,
  code_updated_at INTEGER,         -- ms; newer write wins
  PRIMARY KEY (user_id, slug)
);
