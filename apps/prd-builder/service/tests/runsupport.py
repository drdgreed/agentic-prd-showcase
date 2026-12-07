"""Helpers for the run, files and export tests (not a test module itself)."""
import runsettings
import settings


def with_run_keys(testcase):
    """Register the run settings keys for one test, and put settings.KEYS back as it was afterwards."""
    saved = dict(settings.KEYS)
    runsettings.ensure_keys()

    def restore():
        settings.KEYS.clear()
        settings.KEYS.update(saved)
    testcase.addCleanup(restore)


import json  # noqa: E402
import os  # noqa: E402
import shutil  # noqa: E402
import tempfile  # noqa: E402
import threading  # noqa: E402
import time  # noqa: E402
from unittest import mock  # noqa: E402

import support  # noqa: E402
import oscompat  # noqa: E402
import protocol  # noqa: E402
import runwatch  # noqa: E402
import sessions  # noqa: E402
import stops  # noqa: E402


class Events:
    """Collects what protocol.emit writes."""

    def __init__(self):
        self.lock, self.items = threading.Lock(), []

    def write(self, data):
        with self.lock:
            self.items += [json.loads(l) for l in data.decode('utf-8').splitlines() if l.strip()]

    def flush(self):
        pass

    def named(self, name, session_id=None):
        with self.lock:
            return [e['data'] for e in self.items if e.get('event') == name and session_id in (None, e['data'].get('session_id'))]


def run_harness(testcase, scenario='pass', **env):
    """A temp data root, a context, the run keys, fast polling, the scenario, an event collector — and, afterwards,
    every orchestrator process group this test started is killed before the context closes. Claude Code's folder is a
    temporary one too (CLAUDE_CONFIG_DIR), so the real ~/.claude is never read: neither its settings (effort.py) nor
    its transcripts (the watchdog's heartbeat)."""
    home = support.TempHome()
    ctx = support.make_context(home.__enter__())
    with_run_keys(testcase)
    events = Events()
    protocol.set_output(events)
    config = tempfile.mkdtemp(prefix='prd-builder-claude-config-')
    patches = [mock.patch.object(runwatch, 'POLL_S', 0.1), mock.patch.object(runwatch, 'ACTIVITY_SCAN_S', 0.1),
               mock.patch.dict(os.environ, dict({'PRD_REHEARSAL_SCENARIO': scenario, 'CLAUDE_CONFIG_DIR': config}, **env))]
    for p in patches:
        p.start()
    os.environ.pop('CLAUDE_CODE_EFFORT_LEVEL', None)  # nor Claude Code's effort from the environment; put back by the patch

    def cleanup():
        for r in ctx.store.query('SELECT pgid FROM runs WHERE pgid IS NOT NULL'):
            oscompat.kill_group_now(r['pgid'])  # SIGKILL to the group; taskkill /T /F on Windows
        ctx.close()
        for p in reversed(patches):
            p.stop()
        protocol.set_output(None)
        home.__exit__()
        shutil.rmtree(config, ignore_errors=True)
    testcase.addCleanup(cleanup)
    return ctx, events


def ready_session(ctx, door='interview', rehearsal=True, product=None):
    """A session at the Decision stop, or (rehearsal) at Draft with the decision skipped: the complete requester's
    answers, or on a document door the trap document with the answers it leaves the threshold short of; then the check
    for missing information, each follow-up answered (support.to_decision)."""
    f = support.requester_fixture('complete')
    create = lambda c, **kw: sessions.create(c, **dict(dict(product=product or f['product'], requester=f['requester'],
                                                           business_line='Finance', operator='O. Operator',
                                                           rehearsal=rehearsal), **kw))
    if door in ('document', 'combined'):
        sid = support.document_session(ctx, create)
    else:
        sid = create(ctx, door=door)['session_id']
        for q, text in f['answers'].items():
            sessions.save_answer(ctx, sid, q, text)
    support.to_decision(ctx, sid)
    if rehearsal:
        stops.advance(ctx, sid, 'draft', skip=True)
    return sid


def wait_for(fn, timeout=60, what='condition'):
    t0 = time.time()
    while time.time() - t0 < timeout:
        v = fn()
        if v:
            return v
        time.sleep(0.05)
    raise AssertionError('timed out waiting for ' + what)


def wait_end(ctx, sid, timeout=60):
    import runs
    return wait_for(lambda: (lambda s: s if s and s['status'] != 'running' else None)(runs.status(ctx, sid)), timeout, 'the run to end')


def with_purge_hooks(testcase):
    """Install purge.py's guard and hook for one test, and put the lists back afterwards."""
    import purge
    guards, hooks = list(sessions.PURGE_GUARDS), list(sessions.PURGE_HOOKS)
    purge.register(None, None)

    def restore():
        sessions.PURGE_GUARDS[:] = guards
        sessions.PURGE_HOOKS[:] = hooks
    testcase.addCleanup(restore)
