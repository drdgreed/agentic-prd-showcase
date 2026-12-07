"""Shared test setup: puts the service on sys.path, keeps bytecode out of the repo, gives each test a temp data root, and
points the claude command at a stand-in that refuses every call (claude_deny.py), so no test can reach a model."""
import atexit
import json
import os
import stat
import sys
import tempfile
import shutil
from pathlib import Path

sys.dont_write_bytecode = True

# In CI, a suite that hangs dumps every thread's stack and exits instead of waiting out the job's time limit
# (a timed-out job keeps no log). PRD_TEST_HANG_DUMP is the number of seconds to allow.
if os.environ.get('PRD_TEST_HANG_DUMP', '').isdigit():
    import faulthandler
    faulthandler.dump_traceback_later(int(os.environ['PRD_TEST_HANG_DUMP']), exit=True)
SERVICE = Path(__file__).resolve().parents[1]
if str(SERVICE) not in sys.path:
    sys.path.insert(0, str(SERVICE))
REPO = SERVICE.parents[2]
FIXTURES = REPO / 'skills' / 'assembler' / 'fixtures'

# No test ever reaches the real claude (change sufficiency-threshold): the claude command is a stand-in that answers
# --version and refuses every other call, logged; Claude Code's own folder is an empty temporary one. A test that changes
# ASM_CLAUDE_BIN puts it back. When the suite ends, a call in the log that no test cleared fails the run.
DENY = SERVICE / 'tests' / 'claude_deny.py'
_GUARD = tempfile.mkdtemp(prefix='prd-builder-claude-guard-')
DENY_LOG = os.path.join(_GUARD, 'claude-deny.log')


def _deny_bin():
    import oscompat
    if oscompat.WINDOWS:  # one program, as stage_runner needs (the rehearsal stub's way: oscompat.console_script)
        return oscompat.console_script(os.path.join(_GUARD, 'claude_deny.exe'), str(DENY))
    return str(DENY)


os.environ['ASM_CLAUDE_BIN'] = _deny_bin()
os.environ['PRD_DENY_LOG'] = DENY_LOG
os.environ['CLAUDE_CONFIG_DIR'] = os.path.join(_GUARD, 'claude-config')
os.makedirs(os.environ['CLAUDE_CONFIG_DIR'], exist_ok=True)


def claude_calls():
    """The calls the claude stand-in refused so far (each {argv, stdin_len, cwd, ts})."""
    try:
        with open(DENY_LOG, encoding='utf-8') as f:
            return [json.loads(l) for l in f if l.strip()]
    except OSError:
        return []


def clear_claude_calls():
    """For a test that means to reach the stand-in: after it has looked at the calls it made."""
    if os.path.exists(DENY_LOG):
        os.remove(DENY_LOG)


@atexit.register
def _no_call_reached_claude():
    calls = claude_calls()
    shutil.rmtree(_GUARD, ignore_errors=True)
    if calls:
        sys.stderr.write('\nFAILED: %d call(s) reached the claude command (its stand-in refused them): %s\n'
                         % (len(calls), '; '.join(' '.join(c['argv'])[:200] for c in calls)))
        sys.stderr.flush()
        os._exit(70)


def requester_fixture(name):
    """A requester fixture's answers as typed text. BaseLoader keeps `No` as the word No, not the boolean False."""
    import yaml
    with open(str(FIXTURES / 'requesters' / (name + '.yaml')), encoding='utf-8') as f:
        return yaml.load(f, Loader=yaml.BaseLoader)


class TempHome:
    """A throwaway PRD_BUILDER_HOME, removed afterwards."""

    def __enter__(self):
        self.path = Path(tempfile.mkdtemp(prefix='prd-builder-test-'))
        return self.path

    def __exit__(self, *exc):
        shutil.rmtree(str(self.path), ignore_errors=True)


def assert_mode(testcase, path, mode, msg=None):
    """A private file or folder: exactly these permission bits on POSIX. Windows has none to set, so there it is private
    as oscompat.is_private means it (inside the user's profile folder)."""
    import oscompat
    if oscompat.WINDOWS:
        testcase.assertTrue(oscompat.is_private(str(path)), msg)
    else:
        testcase.assertEqual(stat.S_IMODE(os.stat(str(path)).st_mode), mode, msg)


def make_context(home):
    import context
    return context.Context(home=str(home))


OWNER_PASSPHRASE = 'owner test passphrase'


def owner_unlock(ctx, passphrase=OWNER_PASSPHRASE):
    """Sets the owner passphrase if none is set, and unlocks: a test that deletes a session does this first (B70)."""
    import owner
    if owner.status(ctx)['has_passphrase']:
        return owner.unlock(ctx, passphrase)
    return owner.set_passphrase(ctx, passphrase)


# The synthetic trap document covers too little for the information threshold (change sufficiency-threshold): nothing
# for q4, q7 and q8, and q6 is always the requester's. A document session that answers these, with the complete
# requester's words, meets it — the happy path on the document doors.
TRAP = FIXTURES / 'synthetic-trap-source.md'
TRAP_GAPS = ('q4', 'q6', 'q7', 'q8')


def document_session(ctx, new_session, source=None, **kw):
    """A combined session (PRD Builder's "From a document") with the trap document, or `source`, and the complete
    requester's answers to the questions the document leaves the threshold short of."""
    import sessions
    f = requester_fixture('complete')
    sid = new_session(ctx, door='combined', **kw)['session_id']
    sessions.add_sources(ctx, sid, [str(source or TRAP)])
    for q in TRAP_GAPS:
        sessions.save_answer(ctx, sid, q, f['answers'][q])
    return sid


def checked(ctx, sid, settle='answer'):
    """Check for missing information (threshold.review) on the session — always on the rehearsal stub, a live session's
    too, so no model is ever called — and settle each follow-up: 'answer' (a short answer), 'dont_know', 'dismiss' (with
    a reason) or None (left open). Returns the state."""
    from unittest import mock
    import preflight
    import threshold
    with mock.patch.object(threshold, '_setup', lambda c, s: (preflight.stub_bin(c), str(threshold.REHEARSAL_MODELS))):
        threshold.review(ctx, sid)
        assert threshold.wait(ctx, sid), 'the check did not end'
    st = threshold.public(threshold.state(ctx, sid))
    for f in st['followups']:
        if settle == 'answer':
            st = threshold.answer_followup(ctx, sid, f['id'], 'A short answer from the requester.')
        elif settle == 'dont_know':
            st = threshold.answer_followup(ctx, sid, f['id'], None)
        elif settle == 'dismiss':
            st = threshold.dismiss_followup(ctx, sid, f['id'], 'Not needed for this rehearsal.')
    return st


def to_decision(ctx, sid, settle='answer'):
    """Tell us -> Brief, the check for missing information with its follow-ups settled, Brief -> Decision."""
    import stops
    stops.advance(ctx, sid, 'brief')
    checked(ctx, sid, settle)
    return stops.advance(ctx, sid, 'decision')
