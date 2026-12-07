"""Runs (D11, D12): runs.start, runs.stop, runs.status, and recovery when the sidecar starts.

A run is the Assembler's own orchestrator, a child process working in <session>/runs/attempt-N/: always --dry-run, never
--repo, stdin closed, in its own process group, with the session's trace id and HARNESS_UNATTENDED=1, and TMPDIR inside
the session (the reader test's temp folder lands there). Rehearsal points ASM_CLAUDE_BIN at the replay stub (on Windows at
an .exe that runs it, preflight.stub_bin) and uses models.rehearsal.yaml; live uses the real claude and the pinned models
file from Settings, else PRD Builder's own models.live.yaml (D37). One run at a time across the app: a check for any run without an end, and a lock on
<data root>/run.lock held while a run is watched (oscompat.try_lock: flock, or msvcrt.locking on Windows).
An interrupted run is never resumed; starting again makes a new attempt.
"""
import functools
import hashlib
import os
import subprocess
import sys
import threading

import agents
import doors
import effort
import oscompat
import paths
import preflight
import progress
import runsettings
import runwatch
import sessions
import settings
import stops
import threshold
import validate
from protocol import ServiceError
from store import now

Popen = subprocess.Popen  # starts the orchestrator; tests wrap it to see the argv
STUB = preflight.STUB
REHEARSAL_MODELS = paths.SERVICE_DIR / 'rehearsal' / 'models.rehearsal.yaml'
CAFFEINATE, PS = oscompat.CAFFEINATE, oscompat.PS  # by full path: never whatever a changed PATH finds first


class Manager:
    """The runs this sidecar is watching, and the run.lock it holds while it watches one."""

    def __init__(self, ctx):
        self.ctx, self.lock, self.watchers, self.lock_fd = ctx, threading.RLock(), {}, None

    def take_lock(self):
        with self.lock:
            if self.lock_fd is not None:
                return
            fd = os.open(str(self.ctx.home / 'run.lock'), os.O_RDWR | os.O_CREAT, 0o600)
            try:
                oscompat.try_lock(fd)
            except OSError:
                os.close(fd)
                raise ServiceError('run_locked', 'Another PRD Builder window is running a draft. One draft runs at a time; '
                                                 'wait for it to finish.')
            self.lock_fd = fd

    def drop_lock(self):
        with self.lock:
            if self.lock_fd is not None and not self.watchers:
                oscompat.unlock(self.lock_fd)
                os.close(self.lock_fd)
                self.lock_fd = None

    def watch(self, watcher):
        progress.counts()  # load the agents' code here, never from the watcher thread
        with self.lock:
            self.watchers[watcher.row_id] = watcher
        watcher.start()

    def ended(self, watcher):
        with self.lock:
            self.watchers.pop(watcher.row_id, None)
        self.drop_lock()

    def detach_all(self):
        with self.lock:
            ws = list(self.watchers.values())
            self.watchers.clear()
        for w in ws:
            w.detach()
        for w in ws:
            w.join(5)
        self.drop_lock()


def manager(ctx):
    m = getattr(ctx, 'run_manager', None)
    if m is None:
        m = ctx.run_manager = Manager(ctx)
        ctx.on_close.append(m.detach_all)
    return m


def live_setup(ctx, s):
    """(claude, models file) for a live run, or a plain refusal (the first of preflight.live_checks)."""
    if s['rehearsal']:
        raise ServiceError('rehearsal_session', 'This session is a rehearsal, so it makes rehearsal drafts only. Start a new '
                                                'live session for a live draft.')
    checks = preflight.live_checks(ctx)
    if checks:
        code, message, detail = checks[0]
        raise ServiceError(code, message, **detail)
    return preflight.claude_bin(), runsettings.models_file(ctx)[0]


def caffeinate(pid):
    """Keep the computer awake until the run ends, even if the app quits (caffeinate on macOS, a helper on Windows)."""
    return oscompat.keep_awake(pid)


def start(ctx, session_id, mode=None):
    s = sessions.get_row(ctx, session_id)
    if mode is None:  # the session's own mode
        mode = 'rehearsal' if s['rehearsal'] else 'live'
    mode = validate.choice(mode, 'run mode', ('rehearsal', 'live'))
    if s['stop'] != 'draft':
        raise ServiceError('not_at_draft', 'The full draft starts at the Draft stop. Record the decision and go to Draft first.')
    block = stops.draft_block(ctx, s)
    if block:
        raise ServiceError('decision_locked', block)
    threshold.require_draft(ctx, session_id)  # as the orchestrator checks after INGEST, said before anything starts
    claude, models = (preflight.stub_bin(ctx), str(REHEARSAL_MODELS)) if mode == 'rehearsal' else live_setup(ctx, s)
    for code, message, detail in preflight.draft_checks(ctx)[:1]:  # the Assembler's boundaries, live or rehearsal
        raise ServiceError(code, message, **detail)
    eff = run_effort(models, mode)
    m = manager(ctx)
    with m.lock:
        busy = ctx.store.one('SELECT session_id FROM runs WHERE ended_at IS NULL LIMIT 1')
        if busy:
            raise ServiceError('run_active', 'A draft is already running%s. One draft runs at a time: stop it, or wait for '
                                             'it to finish.' % (' for this session' if busy['session_id'] == session_id
                                                                else ' for another session'))
        m.take_lock()
        try:
            w = launch(ctx, m, s, mode, claude, models, eff)
        except BaseException:
            m.drop_lock()
            raise
    return w.status()


def run_effort(models, mode):
    """The run's effort (D41: effort.for_models); a level Claude Code does not know is refused before anything starts.
    For a live draft preflight.live_checks has refused it already."""
    m = runsettings.read_models(models)
    try:
        return effort.for_models(m, preflight.model_ids(m))
    except effort.BadEffort as e:
        raise ServiceError('bad_effort', '%s %s' % (e, 'Choose the file again in Set up, under Models file.' if mode == 'live'
                                                    else 'This is PRD Builder’s own rehearsal file: install PRD Builder again.'))


def launch(ctx, m, s, mode, claude, models, eff):
    sid, folder = s['id'], ctx.session_dir(s['id'])
    req = doors.build_request(ctx, sid)
    attempt = (ctx.store.one('SELECT MAX(attempt) AS n FROM runs WHERE session_id = ?', (sid,))['n'] or 0) + 1
    rel = 'runs/attempt-%d' % attempt
    adir = paths.make_private_dir(folder / rel)
    tmp = paths.make_private_dir(folder / 'tmp')
    ceiling = settings.get_value(ctx, 'cost_ceiling_tokens')
    argv = [sys.executable, str(agents.script_path('orchestrator')), 'run', '--request', req['path'],
            '--workflow', str(agents.script_path('workflow')), '--runs-dir', str(adir), '--runner', 'claude-code',
            '--models', models, '--door', req['door_arg'], '--cost-ceiling', str(ceiling), '--dry-run']
    if '--repo' in argv:  # D11: never
        raise AssertionError('--repo')
    env = preflight.child_env(HARNESS_TRACE_ID=s['trace_id'], HARNESS_UNATTENDED='1', ASM_CLAUDE_BIN=claude, TMPDIR=str(tmp))
    fd = os.open(str(adir / 'orchestrator.log'), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'wb') as log:
        try:
            proc = Popen(argv, stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT, cwd=str(folder), env=env,
                         close_fds=True, **oscompat.NEW_GROUP)
        except OSError as e:
            raise ServiceError('run_not_started', 'The draft could not start (%s).' % type(e).__name__)
    pgid = oscompat.group_of(proc)
    with open(models, 'rb') as f:
        msha = hashlib.sha256(f.read()).hexdigest()
    try:
        with ctx.store.tx() as db:
            rid = db.execute("INSERT INTO runs (session_id, attempt, mode, run_dir, pid, pgid, status, started_at, ceiling, "
                             "models_sha256) VALUES (?, ?, ?, ?, ?, ?, 'running', ?, ?, ?)",
                             (sid, attempt, mode, rel, proc.pid, pgid, now(), ceiling, msha)).lastrowid
            ctx.store.append_event(sid, 'run_started', {'attempt': attempt, 'mode': mode, 'door_arg': req['door_arg'],
                                                        'ceiling': ceiling, 'models_sha256': msha,
                                                        'request_sha256': req['sha256'], 'effort': eff['level'],
                                                        'effort_from': eff['from']}, 'operator')
    except BaseException:
        runwatch.kill_group(pgid, proc)
        raise
    row = ctx.store.one('SELECT * FROM runs WHERE id = ?', (rid,))
    w = runwatch.Watcher(ctx, sid, req['door_arg'], row, proc=proc, caffeinate=caffeinate(proc.pid), on_end=m.ended, effort=eff)
    m.watch(w)
    return w


def stop(ctx, session_id):
    sessions.get_row(ctx, session_id)
    row = ctx.store.one('SELECT * FROM runs WHERE session_id = ? AND ended_at IS NULL ORDER BY attempt DESC LIMIT 1', (session_id,))
    if row is None:
        raise ServiceError('not_running', 'No draft is running for this session.')
    w = manager(ctx).watchers.get(row['id'])
    if w is None:
        raise ServiceError('not_watched', 'This draft is being run by another PRD Builder window. Stop it there.')
    w.halt('operator', 'stopped by the operator')
    return status(ctx, session_id)


def status(ctx, session_id):
    s = sessions.get_row(ctx, session_id)
    row = ctx.store.one('SELECT * FROM runs WHERE session_id = ? ORDER BY attempt DESC LIMIT 1', (session_id,))
    if row is None:
        return None
    w = manager(ctx).watchers.get(row['id'])
    return w.status() if w else runwatch.status_object(ctx, doors.DOOR_ARG[s['door']], session_id, row)


def ours(pid, adir):
    """True if `pid` is alive and is our orchestrator working in `adir` (not a reused pid)."""
    if not pid or not oscompat.pid_alive(pid):
        return False
    out = oscompat.command_line(pid)  # /bin/ps, or the Windows process's own command line
    return str(agents.script_path('orchestrator')) in out and str(adir) in out


def recover(ctx):
    """On start: reattach to a run that is still going, else record how it ended (from its state.json)."""
    m = manager(ctx)
    for row in ctx.store.query('SELECT r.*, s.door FROM runs r JOIN sessions s ON s.id = r.session_id '
                               'WHERE r.ended_at IS NULL ORDER BY r.id'):
        sid = row['session_id']
        if row['id'] in m.watchers or not row['run_dir']:
            continue
        adir = ctx.session_dir(sid) / row['run_dir']
        if ours(row['pid'], adir):
            try:
                m.take_lock()
            except ServiceError:
                continue  # another PRD Builder is watching it
            ctx.store.append_event(sid, 'run_reattached', {'attempt': row['attempt']})
            m.watch(runwatch.Watcher(ctx, sid, doors.DOOR_ARG[row['door']], row, on_end=m.ended))
            continue
        run_id = row['run_id']
        if run_id is None and adir.is_dir():
            run_id = next(iter(sorted(d for d in os.listdir(str(adir)) if (adir / d).is_dir())), None)
        st = (progress.read_state(str(adir / run_id / 'state.json')) if run_id else None) or {}
        if run_id and not row['run_id']:
            ctx.store.execute('UPDATE runs SET run_id = ? WHERE id = ?', (run_id, row['id']))
        if st.get('status') == 'PUSHED':
            end, raw = 'complete', None
        elif st.get('status') == 'STOPPED':
            end, raw = 'stopped', st.get('stop_reason') or 'stopped'
        else:
            end, raw = 'interrupted', 'interrupted: the orchestrator was not running when PRD Builder started (at %s)' % (
                st.get('status') or 'the start')
        runwatch.end_row(ctx, sid, row['id'], row['attempt'], end, 'recovery', raw, st)


def register(registry, ctx):
    runsettings.ensure_keys()
    for name, fn in (('runs.start', start), ('runs.stop', stop), ('runs.status', status)):
        registry.add(name, functools.partial(fn, ctx))
    recover(ctx)
