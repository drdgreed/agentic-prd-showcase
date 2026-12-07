"""The SQLite store (D13): sessions, the append-only hash-chained session record, personal data, runs, files, settings.

The chain is per session (see schema.sql for why). verify_chain() re-walks one session's chain; the triggers stop
UPDATE, DELETE and out-of-order inserts through SQL. Honest limit: someone who can rewrite the database file can
rebuild a whole chain; the chain makes an edit or a gap detectable, it does not make the file immutable.
"""
import contextlib
import datetime
import hashlib
import json
import os
import re
import sqlite3
import threading
from pathlib import Path

SCHEMA_VERSION = 3
SCHEMA_FILE = Path(__file__).resolve().parent / 'schema.sql'  # version 1; MIGRATIONS take it forward
# Forward migrations, applied in order to any database older than SCHEMA_VERSION (a new one starts at schema.sql).
MIGRATIONS = {
    2: """
ALTER TABLE sessions ADD COLUMN stop TEXT NOT NULL DEFAULT 'tell'
  CHECK (stop IN ('start', 'tell', 'brief', 'decision', 'draft', 'files'));
ALTER TABLE sessions ADD COLUMN rehearsal INTEGER NOT NULL DEFAULT 1 CHECK (rehearsal IN (0, 1));
ALTER TABLE runs ADD COLUMN run_id TEXT;        -- the orchestrator's run id (the folder under runs/attempt-N/)
ALTER TABLE runs ADD COLUMN stopped_by TEXT;    -- orchestrator | operator | watchdog | recovery
""",
    # Change sufficiency-threshold: the follow-up questions of the review before a decision. A follow-up's answer, or the
    # operator's reason for dismissing it (or a failed review), is personal data: kept here, keyed by `ref`
    # ('R<review>:<follow-up id>', or 'R<review>' for a dismissed review), a change superseding the row before it.
    3: """
ALTER TABLE personal ADD COLUMN ref TEXT;
CREATE UNIQUE INDEX personal_one_current_followup ON personal (session_id, ref)
  WHERE kind IN ('followup', 'review_dismissal') AND superseded = 0;
""",
}
GENESIS = '0' * 64
ACTOR_ROLES = ('operator', 'app', 'registrar')
KIND_RX = re.compile(r'[a-z][a-z0-9_]{0,47}')
# An event key containing any of these is refused: events carry counts, ids, hashes and flags, never personal data.
FORBIDDEN_KEY_PARTS = ('name', 'answer', 'text', 'requester', 'operator', 'approver', 'instructor', 'question',
                       'transcript', 'condition', 'reason', 'email', 'phone', 'address', 'path')
MAX_EVENT_STRING = 128


class PersonalDataInEvent(ValueError):
    pass


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')


def canonical(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':'))


def event_hash(prev_hash, seq, session_id, ts, kind, actor_role, payload):
    body = canonical({'seq': seq, 'session_id': session_id, 'ts': ts, 'kind': kind, 'actor_role': actor_role, 'payload': payload})
    return hashlib.sha256((prev_hash + body).encode('utf-8')).hexdigest()


def guard_payload(value, where='payload'):
    """Refuse an event payload that could carry personal data: a telling key, prose, or a non-JSON value."""
    if isinstance(value, dict):
        for k, v in value.items():
            kl = str(k).lower()
            hit = next((p for p in FORBIDDEN_KEY_PARTS if p in kl), None)
            if hit:
                raise PersonalDataInEvent('%s.%s: event keys may not carry personal data (%s)' % (where, k, hit))
            guard_payload(v, '%s.%s' % (where, k))
    elif isinstance(value, list):
        for i, v in enumerate(value):
            guard_payload(v, '%s[%d]' % (where, i))
    elif isinstance(value, str):
        if len(value) > MAX_EVENT_STRING or '\n' in value:
            raise PersonalDataInEvent('%s: event values are short tokens, not prose' % where)
    elif not (value is None or isinstance(value, (bool, int, float))):
        raise PersonalDataInEvent('%s: %s is not allowed in an event' % (where, type(value).__name__))


class Store:
    def __init__(self, path):
        self.path = str(path)
        new = not os.path.exists(self.path)
        self.lock = threading.RLock()
        self._depth = 0
        self.db = sqlite3.connect(self.path, isolation_level=None, check_same_thread=False, timeout=10)
        self.db.row_factory = sqlite3.Row
        if new:
            os.chmod(self.path, 0o600)
        for pragma in ('journal_mode=WAL', 'foreign_keys=ON', 'secure_delete=ON', 'synchronous=FULL'):
            self.db.execute('PRAGMA ' + pragma)
        self._migrate()

    def _migrate(self):
        with self.lock:
            has = self.db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='schema_version'").fetchone()
            if not has:
                self._script(SCHEMA_FILE.read_text(encoding='utf-8'), 1)
            v = self.db.execute('SELECT MAX(version) FROM schema_version').fetchone()[0]
            if v > SCHEMA_VERSION:
                raise RuntimeError('This data was written by a newer PRD Builder (schema %d); update the app.' % v)
            for n in range(v + 1, SCHEMA_VERSION + 1):
                self._script(MIGRATIONS[n], n)

    def _script(self, sql, version):
        """Run one schema script and record its version, all in one transaction."""
        try:
            self.db.executescript('BEGIN;\n%s\nINSERT INTO schema_version VALUES (%d, %s);\nCOMMIT;'
                                  % (sql, version, "'" + now() + "'"))
        except BaseException:
            if self.db.in_transaction:
                self.db.execute('ROLLBACK')
            raise

    def close(self):
        with self.lock:
            self.db.close()

    @contextlib.contextmanager
    def tx(self):
        """A write transaction; nested calls join the outer one."""
        with self.lock:
            if self._depth:
                self._depth += 1
                try:
                    yield self.db
                finally:
                    self._depth -= 1
                return
            self.db.execute('BEGIN IMMEDIATE')
            self._depth = 1
            try:
                yield self.db
                self.db.execute('COMMIT')
            except BaseException:
                if self.db.in_transaction:
                    self.db.execute('ROLLBACK')
                raise
            finally:
                self._depth = 0

    def query(self, sql, args=()):
        with self.lock:
            return [dict(r) for r in self.db.execute(sql, args).fetchall()]

    def one(self, sql, args=()):
        rows = self.query(sql, args)
        return rows[0] if rows else None

    def execute(self, sql, args=()):
        with self.lock:
            return self.db.execute(sql, args)

    def checkpoint(self):
        with self.lock:
            self.db.execute('PRAGMA wal_checkpoint(TRUNCATE)')

    # --- the session record -------------------------------------------------------------------------------
    def append_event(self, session_id, kind, payload=None, actor_role='app'):
        payload = {} if payload is None else payload
        if not KIND_RX.fullmatch(kind):
            raise ValueError('bad event kind: %r' % kind)
        if actor_role not in ACTOR_ROLES:
            raise ValueError('bad actor role: %r' % actor_role)
        guard_payload(payload)
        with self.tx() as db:
            last = db.execute('SELECT seq, hash FROM session_events WHERE session_id = ? ORDER BY seq DESC LIMIT 1',
                              (session_id,)).fetchone()
            seq, prev, ts = (last['seq'] + 1 if last else 1), (last['hash'] if last else GENESIS), now()
            h = event_hash(prev, seq, session_id, ts, kind, actor_role, payload)
            db.execute('INSERT INTO session_events (session_id, seq, ts, kind, actor_role, payload_json, prev_hash, hash) '
                       'VALUES (?, ?, ?, ?, ?, ?, ?, ?)', (session_id, seq, ts, kind, actor_role, canonical(payload), prev, h))
        return {'seq': seq, 'ts': ts, 'kind': kind, 'actor_role': actor_role, 'payload': payload, 'prev_hash': prev, 'hash': h}

    def events(self, session_id):
        rows = self.query('SELECT * FROM session_events WHERE session_id = ? ORDER BY seq', (session_id,))
        return [{'seq': r['seq'], 'ts': r['ts'], 'kind': r['kind'], 'actor_role': r['actor_role'],
                 'payload': json.loads(r['payload_json']), 'prev_hash': r['prev_hash'], 'hash': r['hash']} for r in rows]

    def verify_chain(self, session_id):
        rows = self.query('SELECT * FROM session_events WHERE session_id = ? ORDER BY seq', (session_id,))
        problems, prev, expected = [], GENESIS, 1
        for r in rows:
            s = r['seq']
            if s != expected:
                problems.append('event %d: expected event %d here; an event is missing' % (s, expected))
            if r['prev_hash'] != prev:
                problems.append('event %d: its link does not match the event before it' % s)
            try:
                payload = json.loads(r['payload_json'])
            except ValueError:
                payload = None
                problems.append('event %d: its details are unreadable' % s)
            if payload is not None and (canonical(payload) != r['payload_json'] or
                                        event_hash(r['prev_hash'], s, r['session_id'], r['ts'], r['kind'],
                                                   r['actor_role'], payload) != r['hash']):
                problems.append('event %d: its content does not match its hash; it was edited' % s)
            prev, expected = r['hash'], s + 1
        return {'ok': not problems, 'events': len(rows), 'head': prev, 'problems': problems}

    # --- settings -------------------------------------------------------------------------------------------
    def get_setting(self, key, default=None):
        r = self.one('SELECT value_json FROM settings WHERE key = ?', (key,))
        return json.loads(r['value_json']) if r else default

    def set_setting(self, key, value):
        with self.tx() as db:
            db.execute('INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?) '
                       'ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at',
                       (key, json.dumps(value, ensure_ascii=False), now()))
