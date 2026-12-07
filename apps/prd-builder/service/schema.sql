-- PRD Builder store, schema version 1 (D13). SQLite, WAL, foreign keys on (set per connection in store.py).
-- Later versions are forward migrations in store.MIGRATIONS (2: sessions.stop and .rehearsal, runs.run_id and .stopped_by;
-- 3: personal.ref, for the review's follow-up questions).
--
-- session_events is the session record: append-only and hash-chained PER SESSION. Each session's chain starts
-- at seq 1 with prev_hash = 64 zeros; hash = sha256(prev_hash + canonical JSON of
-- {seq, session_id, ts, kind, actor_role, payload}). Per session, not global, so that deleting one session
-- (its folder and personal rows) leaves every chain whole: the session keeps its own chain and ends it with a
-- session_purged tombstone, and each session can be checked or handed over on its own.
-- Events never carry personal data: no names, no answer text, no file names, no paths (store.guard_payload).
-- Personal data lives ONLY in `personal`.

CREATE TABLE schema_version (
  version    INTEGER NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE sessions (
  id              TEXT PRIMARY KEY,               -- uuid4 hex
  trace_id        TEXT NOT NULL UNIQUE,           -- HARNESS_TRACE_ID for every child of this session (HRN-10)
  product         TEXT NOT NULL,                  -- working name, as typed
  product_id      TEXT NOT NULL,                  -- orchestrator slug(); also the Registrar product_id
  business_line   TEXT NOT NULL,
  language        TEXT NOT NULL DEFAULT 'en',
  door            TEXT NOT NULL CHECK (door IN ('interview', 'form', 'document', 'combined')),
  status          TEXT NOT NULL DEFAULT 'open',
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  retention_until TEXT,                           -- NULL = until deleted (OQ-10 open)
  purged_at       TEXT
);

CREATE TRIGGER sessions_never_deleted BEFORE DELETE ON sessions
BEGIN SELECT RAISE(ABORT, 'sessions rows are kept; delete purges the session instead'); END;

CREATE TABLE session_events (
  session_id   TEXT NOT NULL REFERENCES sessions(id),
  seq          INTEGER NOT NULL,
  ts           TEXT NOT NULL,
  kind         TEXT NOT NULL,
  actor_role   TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  prev_hash    TEXT NOT NULL,
  hash         TEXT NOT NULL UNIQUE,
  PRIMARY KEY (session_id, seq)
);

CREATE TRIGGER session_events_no_update BEFORE UPDATE ON session_events
BEGIN SELECT RAISE(ABORT, 'session_events is append-only'); END;

CREATE TRIGGER session_events_no_delete BEFORE DELETE ON session_events
BEGIN SELECT RAISE(ABORT, 'session_events is append-only'); END;

-- An insert must extend its session's chain: next seq, and prev_hash = the last event's hash. This also
-- stops INSERT OR REPLACE from overwriting a row (REPLACE deletes without firing delete triggers).
CREATE TRIGGER session_events_extend_chain BEFORE INSERT ON session_events
BEGIN
  SELECT RAISE(ABORT, 'session_events: seq must follow the last event')
   WHERE NEW.seq != COALESCE((SELECT MAX(seq) FROM session_events WHERE session_id = NEW.session_id), 0) + 1;
  SELECT RAISE(ABORT, 'session_events: prev_hash must be the last event''s hash')
   WHERE NEW.prev_hash != COALESCE((SELECT hash FROM session_events WHERE session_id = NEW.session_id
                                    ORDER BY seq DESC LIMIT 1),
                                   '0000000000000000000000000000000000000000000000000000000000000000');
END;

-- Personal data, and only here. kind: requester | operator | approver | instructor | transcript | operator_default
-- (schema 3: followup | review_dismissal, keyed by ref; B46: decider | decider_role | instructor_default).
-- Transcript rows keep the answer verbatim; a changed answer supersedes the old row (never edited in place).
CREATE TABLE personal (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT REFERENCES sessions(id),        -- NULL only for operator_default, instructor_default (Settings)
  kind       TEXT NOT NULL,
  name       TEXT,
  qid        TEXT,
  question   TEXT,
  answer     TEXT,
  mode       TEXT,
  flags_json TEXT,
  superseded INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX personal_one_current_answer ON personal (session_id, qid)
  WHERE kind = 'transcript' AND superseded = 0;
CREATE INDEX personal_by_session ON personal (session_id, kind);

CREATE TABLE runs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id    TEXT NOT NULL REFERENCES sessions(id),
  attempt       INTEGER NOT NULL,
  mode          TEXT NOT NULL,                    -- rehearsal | live
  run_dir       TEXT,
  pid           INTEGER,
  pgid          INTEGER,
  status        TEXT NOT NULL,
  stop_reason   TEXT,
  started_at    TEXT,
  ended_at      TEXT,
  tokens        INTEGER,
  cost_usd      REAL,
  ceiling       INTEGER,
  models_sha256 TEXT,
  UNIQUE (session_id, attempt)
);

CREATE TABLE files (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  role       TEXT NOT NULL,                       -- input | request | answers_source | preview | export ...
  rel_path   TEXT NOT NULL,                       -- relative to the session folder
  sha256     TEXT NOT NULL,
  bytes      INTEGER NOT NULL,
  personal   INTEGER NOT NULL DEFAULT 0,          -- 1 = may hold personal data
  shareable  INTEGER NOT NULL DEFAULT 0,          -- 1 = on the shared-copy allowlist (D14)
  created_at TEXT NOT NULL,
  UNIQUE (session_id, rel_path)
);

CREATE TABLE shared_copies (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id      TEXT NOT NULL REFERENCES sessions(id),
  run_id          INTEGER REFERENCES runs(id),
  dest            TEXT NOT NULL,
  manifest_sha256 TEXT,
  files           INTEGER,
  bytes           INTEGER,
  created_at      TEXT NOT NULL
);

CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
