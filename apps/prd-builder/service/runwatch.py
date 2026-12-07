"""Watching one run: the status object the app shows, the watcher thread (progress, end, watchdog), and stopping a
process group. runs.py starts runs and holds the one-run lock; this module starts nothing.

Status object: {run_id, attempt, mode, status, rows, elapsed_s, cost_usd, tokens, ceiling, started_at, ended_at,
effort: {level, from, expected}, stop_reason?: {raw, plain}, ended_by?, note?}. status is running | complete | stopped |
interrupted; ended_by, for a draft that stopped or was interrupted: operator | watchdog | interruption | assembler (D46).
A row's state is waiting | running | done | failed | stopped | skipped (stop_notes says which ended stage is which).

The watchdog (D42) stops a run after the idle limit for its effort with no activity of any kind, or after the total limit
for its effort (effort.IDLE_LIMIT_S, effort.TOTAL_LIMIT_S; at least the "not known" limits when the effort is not pinned).
A gap between two looks much longer than a look takes (the Mac slept, or its clock jumped) moves both clocks on by the
gap, so a run is not stopped the moment the Mac wakes and sleep does not count toward its total. Activity is the latest of: a new ledger line; the newest file written under the attempt folder;
the newest file Claude Code wrote in its transcript folders for the run folder and the reader test's reader-* folders
(purge.transcript_folders). The orchestrator writes ledger lines only when a stage starts and ends, so ledger lines alone
would make the idle limit a limit on each stage.
"""
import datetime
import json
import os
import re
import sqlite3
import threading
import time

import effort
import oscompat
import progress
import protocol
import runsettings
import settings
from store import now

POLL_S = 1.5
KILL_GRACE_S = 10
ACTIVITY_SCAN_S = 20  # how often the files and transcripts are looked at (the ledger and state.json: every POLL_S)
SLEEP_GAP_S = 120  # a gap between two looks longer than this is the Mac asleep (or a clock jump), not the run
FUTURE_SLACK_S = 60  # a file dated up to this far ahead of the clock still counts (file systems round their times)
COMPLETE_NOTE = 'Complete — nothing submitted'  # "PUSHED" without --repo: the orchestrator pushed nothing
# The stage that was working when a person or the watchdog stopped the draft, or when PRD Builder or the Mac stopped while
# it ran: drawn with the neutral Stopped mark, not as failed (D46). Failed is kept for a stage the Assembler stopped.
STOPPED_NOTE = 'Stopped before it finished'
INTERRUPTED_NOTE = 'Interrupted before it finished'
STOPPED_BY = ('operator', 'watchdog')
# What a stop keeps, said in every stop message (D43): what it wrote, if anything, and whether the checks had run on it.
KEPT = 'The files it wrote so far are kept below; none has been checked.'
KEPT_CHECKED = 'The files it wrote so far are kept below, with what the quality checks found.'
KEPT_NOTHING = 'It had not written any files yet.'
OPERATOR_STOP = 'You stopped the draft. ' + KEPT
IDLE_RAW = 'watchdog idle: nothing new for %d s (no ledger line, no file in the attempt folder, no Claude Code transcript)'
TOTAL_RAW = 'watchdog total: ran for %d s, the limit at effort %s'
COST_RAW = 'watchdog cost: spent $%.2f, the spending cap is $%.2f'
# The reasons a watchdog wrote before D42: it watched only the ledger, and every draft had the same total limit.
OLD_IDLE_RAW, OLD_TOTAL_RAW = 'watchdog idle: no new ledger line for', 'watchdog total: ran for'
INTERRUPTED = ('The draft was interrupted: PRD Builder or the computer stopped while it ran, and an interrupted draft is never picked '
               'up again. %s Start it again; it runs as a new attempt.')
EXITED = 'the orchestrator exited before it finished'
EXITED_PLAIN = "The draft stopped unexpectedly, before it finished. %s The details are in the run's log."
ENDED_BY_ORCHESTRATOR = ('orchestrator', 'recovery')


def epoch(iso):
    if not iso:
        return None
    return datetime.datetime.strptime(iso, '%Y-%m-%dT%H:%M:%S.%fZ').replace(tzinfo=datetime.timezone.utc).timestamp()


def duration(seconds):
    s = int(round(seconds))
    n, unit = (s // 3600, 'hour') if s >= 3600 and s % 3600 == 0 else ((round(s / 60), 'minute') if s >= 60 else (s, 'second'))
    return '%d %s%s' % (n, unit, '' if n == 1 else 's')


def kept_words(checked, wrote):
    return (KEPT_CHECKED if checked else KEPT) if wrote else KEPT_NOTHING


def plain_for(row, checked=False, wrote=True):
    """The stop in plain words, and what it kept. `checked`: the quality checks had run (the ledger has a gates_run line);
    `wrote`: the draft had written a file of the set. A watchdog reason from before D42 is said as it was measured then."""
    by, raw = row['stopped_by'], row['stop_reason'] or ''
    kept = kept_words(checked, wrote)
    if by == 'operator':
        return 'You stopped the draft. ' + kept
    if by == 'watchdog' and raw.startswith('watchdog cost'):
        spent = re.findall(r'\$([\d.]+)', raw)
        return ('PRD Builder stopped the draft: it had spent $%s, which reached the spending cap of $%s set in Set up. %s'
                % (spent[0], spent[1], kept) if len(spent) == 2 else 'PRD Builder stopped the draft at its spending cap. ' + kept)
    if by == 'watchdog':
        m = re.search(r'(\d+) s\b', raw)
        limit = duration(int(m.group(1))) if m else 'too long'
        if raw.startswith(IDLE_RAW.split('%')[0]):
            return ('PRD Builder stopped the draft because nothing new happened for %s: no stage wrote a file or a line, so '
                    'it looked stuck. %s' % (limit, kept))
        if raw.startswith(OLD_IDLE_RAW):
            return 'PRD Builder stopped the draft: no new ledger line for %s, so it looked stuck. %s' % (limit, kept)
        at = re.search(r'the limit at effort (\w+)(, not pinned)?', raw)
        if at:
            pinned = at.group(1) in effort.LEVELS and not at.group(2)
            return ('PRD Builder stopped the draft: it had run for %s, the longest a draft %s. %s'
                    % (limit, 'at %s effort may run' % at.group(1) if pinned else 'may run when its effort is not pinned', kept))
        if raw.startswith(OLD_TOTAL_RAW):
            return 'PRD Builder stopped the draft: it had run for %s, the limit then for every draft. %s' % (limit, kept)
        return 'PRD Builder stopped the draft. ' + kept
    if row['status'] == 'interrupted':
        return INTERRUPTED % kept
    if raw.startswith(EXITED):
        return EXITED_PLAIN % kept
    return '%s %s' % (progress.plain(raw), kept)


def wrote_any(rdir):
    """Whether the draft had written a file of its set (a stop during the intake, or a document door's W0, had not)."""
    for _, _, names in os.walk(str(rdir / 'set')):
        if names:
            return True
    return False


def run_folder(ctx, session_id, row):
    return ctx.session_dir(session_id) / row['run_dir'] / row['run_id'] if row['run_dir'] and row['run_id'] else None


def started_effort(ctx, session_id, attempt):
    """The effort a run was started with, from its run_started event (D41); unknown for a run started before D41."""
    ev = next((e for e in reversed(ctx.store.events(session_id)) if e['kind'] == 'run_started'
               and e['payload'].get('attempt') == attempt), None)
    p = ev['payload'] if ev else {}
    level = p.get('effort') if p.get('effort') in effort.LEVELS else None
    return effort.describe(level, p.get('effort_from') if level and p.get('effort_from') in ('models', 'claude_code') else 'unknown')


def ended_by(stopped_by, status):
    """Who ended a draft that did not finish (D46): the operator, the watchdog, an interruption (PRD Builder or the Mac
    closed), or the Assembler itself (its own stop, found while watching or at start-up, or its unexpected exit)."""
    if stopped_by in STOPPED_BY:
        return stopped_by
    return 'interruption' if status == 'interrupted' else 'assembler'


def stop_notes(rows, stopped_by, status=None):
    """progress.board marks the stage that was working when a draft ended `failed`. It stays failed (Dark Red) only when
    the Assembler stopped it (stopped_by orchestrator or recovery, status stopped: the checks still failing after two
    self-repairs, a stage without its files, the cost ceiling, an error or an unexpected exit). Stopped by a person or the
    watchdog, or interrupted (PRD Builder or the Mac stopped while it ran), it is `stopped`, the neutral mark, and says so
    (D46). The browser mock's rows are made from this and progress.board (scripts/make_mock_fixtures.py)."""
    by_hand, interrupted = stopped_by in STOPPED_BY, status == 'interrupted'
    for r in rows:
        if r['state'] == 'failed' and (by_hand or interrupted):
            r.update(state='stopped', note=STOPPED_NOTE if by_hand else INTERRUPTED_NOTE)
    return rows


def status_object(ctx, door_arg, session_id, row, state=None, ledger=None, now_ts=None, eff=None):
    rdir = run_folder(ctx, session_id, row)
    if rdir is not None and state is None:
        state = progress.read_state(str(rdir / 'state.json'))
    if rdir is not None and ledger is None:
        tail = progress.LedgerTail(str(rdir / 'harness-actions.jsonl'))
        tail.poll()
        ledger = tail.records
    ledger = ledger or []
    ended = row['status'] if row['ended_at'] else None
    end_ts = None
    if ended:
        end_ts = ledger[-1]['ts'] if ledger and row['stopped_by'] in ENDED_BY_ORCHESTRATOR else epoch(row['ended_at'])
    b = progress.board(ledger, state, door_arg, ended, end_ts, now_ts or time.time(), epoch(row['started_at']))
    stop_notes(b['rows'], row['stopped_by'], row['status'])
    out = {'run_id': row['run_id'], 'attempt': row['attempt'], 'mode': row['mode'], 'status': row['status'], 'rows': b['rows'],
           'elapsed_s': b['elapsed_s'], 'cost_usd': b['cost_usd'], 'tokens': b['tokens'], 'ceiling': row['ceiling'],
           'started_at': row['started_at'], 'ended_at': row['ended_at'],
           'effort': eff or started_effort(ctx, session_id, row['attempt'])}
    if row['status'] in ('stopped', 'interrupted'):
        checked = any(e.get('action') == 'gates_run' for e in ledger)
        wrote = rdir is not None and wrote_any(rdir)
        out['stop_reason'] = {'raw': row['stop_reason'] or '', 'plain': plain_for(row, checked, wrote)}
        out['ended_by'] = ended_by(row['stopped_by'], row['status'])
    elif row['status'] == 'complete':
        out['note'] = COMPLETE_NOTE
    return out


def end_row(ctx, session_id, row_id, attempt, status, by, raw=None, state=None, limit=None):
    """Record how a run ended, once. Returns the updated row, or None if it was already recorded."""
    c = (state or {}).get('cost') or {}
    tokens = (c.get('tokens_in', 0) + c.get('tokens_out', 0)) if c else None
    # A complete run's outputs are read from disk first, then written in the same transaction that marks the run
    # ended: no delete (allowed once a run has ended) can come between the two (Windows CI, 2026-10-01).
    before = ctx.store.one('SELECT * FROM runs WHERE id = ?', (row_id,))
    collected = None
    if status == 'complete' and before is not None and before['run_id']:
        try:
            import files  # files -> sessions; imported here so this module starts nothing at import
            collected = files.collect_outputs(ctx, session_id, before)
        except Exception:
            protocol.log.exception('reading the outputs of run %d', row_id)
    with ctx.store.tx() as db:
        n = db.execute('UPDATE runs SET status = ?, stopped_by = ?, stop_reason = ?, ended_at = ?, tokens = ?, cost_usd = ? '
                       'WHERE id = ? AND ended_at IS NULL', (status, by, raw, now(), tokens, c.get('cost_usd'), row_id)).rowcount
        if not n:
            return None
        if by in ('operator', 'watchdog'):
            payload = dict({'by': by, 'attempt': attempt}, **({'limit': limit} if limit else {}))
            ctx.store.append_event(session_id, 'run_stopped', payload, 'operator' if by == 'operator' else 'app')
        else:
            ctx.store.append_event(session_id, 'run_ended', {'attempt': attempt, 'status': status, 'by': by, 'tokens': tokens,
                                                             'cost_usd': c.get('cost_usd')})
        if collected is not None:
            import files
            files.record_outputs(ctx, session_id, before, collected)  # joins this transaction
    return ctx.store.one('SELECT * FROM runs WHERE id = ?', (row_id,))


pid_alive, group_alive = oscompat.pid_alive, oscompat.group_alive


def kill_group(pgid, proc=None, grace=None):
    """Stop the process group: SIGTERM, then SIGKILL whatever is left after `grace` seconds (on Windows taskkill /T,
    then /T /F). True once the group is gone."""
    return oscompat.stop_group(pgid, proc, KILL_GRACE_S if grace is None else grace)


def signature(obj):
    """What counts as a change: everything but the clocks that move by themselves."""
    rows = [{k: v for k, v in r.items() if not (k == 'seconds' and r['state'] == 'running')} for r in obj['rows']]
    return json.dumps(dict({k: v for k, v in obj.items() if k != 'elapsed_s'}, rows=rows), sort_keys=True, default=str)


def newest_mtime(folders, until):
    """The newest modification time, up to `until`, of any file in these folders, at any depth; 0 when there is none.
    A file dated later (a clock that moved, a copy that kept its date) is no sign of work now, so it is passed over, as
    is a file that goes while it is looked at."""
    newest, stack = 0.0, [str(f) for f in folders]
    while stack:
        try:
            with os.scandir(stack.pop()) as it:
                for e in it:
                    try:
                        if e.is_dir(follow_symlinks=False):
                            stack.append(e.path)
                        elif e.is_file(follow_symlinks=False):
                            m = e.stat(follow_symlinks=False).st_mtime
                            newest = m if newest < m <= until else newest
                    except OSError:
                        continue
        except OSError:
            continue
    return newest


class Watcher(threading.Thread):
    """Follows one run: polls state.json and the ledger every POLL_S, emits run.progress on change and run.ended once,
    and stops the run after IDLE_LIMIT_S with no activity (a ledger line, a file, a transcript: see the module's
    docstring) or after the total limit for its effort. `proc` is the Popen of a run this sidecar started; a run
    reattached after a restart has none and is followed by its pid, its effort read from its run_started event.
    `clock` is time.time; the tests give another."""

    def __init__(self, ctx, session_id, door_arg, row, proc=None, caffeinate=None, on_end=None, effort=None, clock=None):
        threading.Thread.__init__(self, name='run-watch-%d' % row['id'], daemon=True)
        self.ctx, self.sid, self.door_arg, self.row_id, self.attempt = ctx, session_id, door_arg, row['id'], row['attempt']
        self.pid, self.pgid, self.proc, self.caffeinate, self.on_end = row['pid'], row['pgid'], proc, caffeinate, on_end
        self.adir, self.run_id = ctx.session_dir(session_id) / row['run_dir'], row['run_id']
        self.effort = effort or started_effort(ctx, session_id, row['attempt'])
        self.clock = clock or time.time
        # C-0088: read once, so a change in Set up applies to the next draft. B71: a cap saved above the most (25) is held to it
        self.cap_usd = min(settings.get_value(ctx, 'cost_cap_usd'), runsettings.MAX_CAP_USD)
        self.tail = self.state = self.last_sig = None
        self.started = epoch(row['started_at']) or self.clock()
        self.last_activity, self.last_scan, self.last_tick, self.scan_failed = self.clock(), None, None, False
        self.lock, self.wake = threading.Lock(), threading.Event()
        self.ended = self.stopping = self.detached = False

    def run(self):
        while not (self.ended or self.detached):
            try:
                self.tick()
            except sqlite3.ProgrammingError:  # the store was closed: the sidecar is shutting down
                return
            except Exception:
                protocol.log.exception('run watcher %d', self.row_id)
            self.wake.wait(POLL_S)
            self.wake.clear()

    def detach(self):
        """Stop following the run without touching it (the sidecar is closing; the next start reattaches)."""
        self.detached = True
        self.wake.set()

    def refresh(self):
        if self.run_id is None and self.adir.is_dir():
            subs = sorted(d for d in os.listdir(str(self.adir)) if (self.adir / d).is_dir())
            if subs:
                self.run_id = subs[0]
                self.ctx.store.execute('UPDATE runs SET run_id = ? WHERE id = ?', (self.run_id, self.row_id))
        if self.run_id is not None:
            rdir = self.adir / self.run_id
            self.tail = self.tail or progress.LedgerTail(str(rdir / 'harness-actions.jsonl'))
            self.state = progress.read_state(str(rdir / 'state.json'), self.state)
            if self.tail.poll():
                ts = self.tail.records[-1].get('ts')
                self.last_activity = max(self.last_activity, ts if isinstance(ts, (int, float)) else self.clock())

    def work_folders(self):
        """Where this run writes: its attempt folder; and where Claude Code keeps transcripts for it: the folders named
        for the run folder and for the reader test's reader-* folders (under <session>/tmp)."""
        import purge  # purge -> sessions: imported here so this module starts nothing at import
        tmp = self.ctx.session_dir(self.sid) / 'tmp'
        readers = [str(p) for p in tmp.iterdir() if p.is_dir() and p.name.startswith('reader-')] if tmp.is_dir() else []
        work = ([str(self.adir / self.run_id)] if self.run_id else []) + readers
        return [str(self.adir)] + readers + purge.transcript_folders(work)

    def scan(self, t):
        """Look for activity in the files and transcripts (every ACTIVITY_SCAN_S, and always before stopping a run as idle).
        A file-system error leaves the ledger as the heartbeat, so both limits still hold; it is logged once."""
        self.last_scan = t
        try:
            self.last_activity = max(self.last_activity, newest_mtime(self.work_folders(), t + FUTURE_SLACK_S))
        except Exception:  # OSError, PermissionError, a folder gone between looks
            if not self.scan_failed:
                protocol.log.exception('run watcher %d: the files could not be looked at; the ledger alone counts', self.row_id)
            self.scan_failed = True

    def slept(self, t):
        """A gap since the last look much longer than a look takes: the Mac slept or its clock jumped. Move both clocks on
        by the gap, so the run is not stopped the moment it wakes and the sleep does not count toward its total."""
        gap = t - self.last_tick if self.last_tick is not None else 0
        self.last_tick = t
        if gap > SLEEP_GAP_S:
            self.last_activity += gap
            self.started += gap
            protocol.log.info('run watcher %d: %d s passed between two looks (asleep?); the limits wait that long', self.row_id, gap)

    def limits(self):
        """(idle, total) in seconds for this run's effort."""
        level, source = self.effort.get('level'), self.effort.get('from')
        return effort.idle_limit_s(level, source), effort.total_limit_s(level, source)

    def total_limit_s(self):
        return self.limits()[1]

    def alive(self):
        return self.proc.poll() is None if self.proc is not None else pid_alive(self.pid)

    def tick(self):
        self.refresh()
        if self.stopping:
            return
        if not self.alive():
            self.refresh()
            st = self.state or {}
            if st.get('status') == 'PUSHED':
                self.finish('complete', 'orchestrator')
            elif st.get('status') == 'STOPPED':
                self.finish('stopped', 'orchestrator', st.get('stop_reason') or 'stopped')
            else:
                code = self.proc.returncode if self.proc is not None else None
                self.finish('stopped', 'orchestrator', '%s (%sat %s)' % (EXITED, '' if code is None else 'exit code %s, ' % code,
                                                                        st.get('status') or 'the start'))
            return
        t = self.clock()
        self.slept(t)
        idle, total = self.limits()
        if self.last_scan is None or t - self.last_scan >= ACTIVITY_SCAN_S:
            self.scan(t)
        if t - self.last_activity > idle and self.last_scan != t:
            self.scan(t)  # never stop a run as idle on a look at the files that is out of date
        if t - self.last_activity > idle:
            self.halt('watchdog', IDLE_RAW % idle, 'idle')
        elif t - self.started > total:
            level = self.effort.get('level')
            at = level if level and self.effort.get('from') == 'models' else ('%s, not pinned' % level if level else 'not known')
            self.halt('watchdog', TOTAL_RAW % (total, at), 'total')
        else:
            obj = self.status()
            if self.cap_usd and obj['cost_usd'] >= self.cap_usd:
                self.halt('watchdog', COST_RAW % (obj['cost_usd'], self.cap_usd), 'cost')
            else:
                self.publish(obj)

    def status(self, row=None):
        row = row or self.ctx.store.one('SELECT * FROM runs WHERE id = ?', (self.row_id,))
        return status_object(self.ctx, self.door_arg, self.sid, row, self.state,
                             list(self.tail.records) if self.tail else None, self.clock(), self.effort)

    def publish(self, obj=None):
        obj = obj or self.status()
        sig = signature(obj)
        if sig != self.last_sig:
            self.last_sig = sig
            protocol.emit('run.progress', dict(obj, session_id=self.sid))

    def halt(self, by, raw, limit=None):
        """Stop the process group (the operator, or the watchdog) and record it. The orchestrator writes nothing after
        a kill, so this record is the only one."""
        with self.lock:
            if self.ended:
                return None
            self.stopping = True
        kill_group(self.pgid, self.proc)
        return self.finish('stopped', by, raw, limit)

    def finish(self, status, by, raw=None, limit=None):
        with self.lock:
            if self.ended or (self.stopping and by == 'orchestrator'):
                return None
            self.ended = True
        try:
            self.refresh()
            row = end_row(self.ctx, self.sid, self.row_id, self.attempt, status, by, raw, self.state, limit)
        finally:
            if self.on_end:
                self.on_end(self)
            if self.caffeinate is not None:
                try:
                    self.caffeinate.wait(2)
                except Exception:
                    self.caffeinate.kill()
        if row is None:
            return None
        obj = self.status(row)
        protocol.emit('run.ended', dict(obj, session_id=self.sid))
        return obj
