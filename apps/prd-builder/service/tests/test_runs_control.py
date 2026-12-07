"""Run control: the operator's stop, one run at a time, the watchdog, recovery after a restart, live refusals."""
import json
import os
import subprocess
import sys
import threading
import unittest
import warnings
from unittest import mock

import support
import runsupport
from runsupport import ready_session, wait_end, wait_for
import decision
import oscompat
import runs
import runsettings
import runwatch
import sessions
import settings
import stops
from protocol import ServiceError
from store import now


def running_stage(ctx, sid):
    s = runs.status(ctx, sid)
    return s if s and any(r['state'] == 'running' and r['key'] == 'W1' for r in s['rows']) else None


def group_members(pgid):
    if oscompat.WINDOWS:
        return oscompat._win_tree(pgid)  # the leader and what it started (Windows has no process groups to list)
    return subprocess.run(['ps', '-o', 'pid=', '-g', str(pgid)], capture_output=True, text=True).stdout.split()


def assert_group_gone(testcase, pgid):
    if oscompat.WINDOWS:
        # runs.stop has already waited for the group to end. Windows hands a finished process's id to a new process
        # quickly, and group_alive counts the leader's id, so a check made a moment later can see a stranger there: give
        # it a few seconds to end before calling the group alive (the D-series Windows flake, 2026-11-03).
        try:
            wait_for(lambda: not oscompat.group_alive(pgid), 10, 'the group to be gone')
        except AssertionError:
            testcase.fail('the group is still alive ten seconds after the stop')
    else:
        with testcase.assertRaises(ProcessLookupError):
            os.killpg(pgid, 0)


def code_of(fn, *a, **kw):
    try:
        fn(*a, **kw)
    except ServiceError as e:
        return e.code
    return None


class StopAndLockTest(unittest.TestCase):
    def test_stop_kills_the_whole_process_group(self):
        ctx, events = runsupport.run_harness(self, 'slow', PRD_REHEARSAL_SLEEP='20')
        sid = ready_session(ctx)
        runs.start(ctx, sid)
        wait_for(lambda: running_stage(ctx, sid), 30, 'W1 to be running')
        pgid = ctx.store.one('SELECT pgid FROM runs')['pgid']
        self.assertGreaterEqual(len(group_members(pgid)), 2)  # the orchestrator and the stub it is waiting on
        end = runs.stop(ctx, sid)
        assert_group_gone(self, pgid)
        self.assertEqual((end['status'], end['stop_reason']['plain']), ('stopped', runwatch.OPERATOR_STOP))
        self.assertEqual(end['rows'][1], dict(end['rows'][1], state='stopped', note='Stopped before it finished'))  # D46: neutral
        self.assertEqual(end['ended_by'], 'operator')
        self.assertEqual(ctx.store.events(sid)[-1]['kind'], 'run_stopped')
        self.assertEqual(ctx.store.events(sid)[-1]['payload'], {'by': 'operator', 'attempt': 1})
        self.assertEqual(ctx.store.one('SELECT stopped_by FROM runs')['stopped_by'], 'operator')
        self.assertEqual(len(wait_for(lambda: events.named('run.ended', sid), what='run.ended')), 1)
        self.assertEqual(code_of(stops.advance, ctx, sid, 'files'), 'draft_unfinished')
        self.assertEqual(runwatch.OPERATOR_STOP, 'You stopped the draft. The files it wrote so far are kept below; none has '
                                                 'been checked.')

    def test_one_run_at_a_time(self):
        ctx, events = runsupport.run_harness(self, 'slow', PRD_REHEARSAL_SLEEP='20')
        a, b = ready_session(ctx), ready_session(ctx, product='Second Product')
        runs.start(ctx, a)
        self.assertEqual(code_of(runs.start, ctx, b), 'run_active')
        self.assertEqual(code_of(runs.start, ctx, a), 'run_active')
        runs.stop(ctx, a)
        fd = os.open(str(ctx.home / 'run.lock'), os.O_RDWR | os.O_CREAT, 0o600)  # as another PRD Builder would
        oscompat.try_lock(fd)  # fcntl.flock; msvcrt.locking on Windows
        try:
            self.assertEqual(code_of(runs.start, ctx, b), 'run_locked')
        finally:
            if oscompat.WINDOWS:
                oscompat.unlock(fd)  # Windows releases a closed file's lock only eventually
            os.close(fd)
        self.assertEqual(ctx.store.one('SELECT COUNT(*) AS n FROM runs')['n'], 1)
        runs.start(ctx, b)
        self.assertEqual(ctx.store.one('SELECT COUNT(*) AS n FROM runs WHERE ended_at IS NULL')['n'], 1)
        runs.stop(ctx, b)

    def watchdog(self, idle=None, total=None):
        ctx, events = runsupport.run_harness(self, 'slow', PRD_REHEARSAL_SLEEP='20')
        patches = []  # the limits at the rehearsal file's effort (medium), in seconds
        if idle is not None:
            patches.append(mock.patch.dict(runwatch.effort.IDLE_LIMIT_S, {'medium': idle}))
        if total is not None:
            patches.append(mock.patch.dict(runwatch.effort.TOTAL_LIMIT_S, {'medium': total}))
        for p in patches:
            p.start()
            self.addCleanup(p.stop)
        sid = ready_session(ctx)
        runs.start(ctx, sid)
        end = wait_end(ctx, sid, 30)
        assert_group_gone(self, ctx.store.one('SELECT pgid FROM runs')['pgid'])
        return ctx, sid, end

    def test_watchdog_stops_a_run_where_nothing_happens(self):
        # The stub sleeps 20 s inside W1: no ledger line, no file, no transcript (D42).
        ctx, sid, end = self.watchdog(idle=1)
        self.assertEqual(end['status'], 'stopped')
        self.assertEqual(end['stop_reason']['raw'], 'watchdog idle: nothing new for 1 s (no ledger line, no file in the '
                                                    'attempt folder, no Claude Code transcript)')
        self.assertEqual(end['stop_reason']['plain'], 'PRD Builder stopped the draft because nothing new happened for 1 '
                         'second: no stage wrote a file or a line, so it looked stuck. ' + runwatch.KEPT)
        self.assertEqual(ctx.store.events(sid)[-1]['payload'], {'by': 'watchdog', 'attempt': 1, 'limit': 'idle'})

    def test_watchdog_stops_a_run_that_takes_too_long(self):
        ctx, sid, end = self.watchdog(total=1)
        self.assertEqual(end['stop_reason']['raw'], 'watchdog total: ran for 1 s, the limit at effort medium')
        self.assertIn('it had run for 1 second, the longest a draft at medium effort may run.', end['stop_reason']['plain'])
        self.assertEqual(ctx.store.events(sid)[-1]['payload']['limit'], 'total')


class RecoveryTest(unittest.TestCase):
    def fabricate(self, ctx, sid, attempt, state_text, run_id='20260930-120000-abc%03d'):
        p = subprocess.Popen(['/usr/bin/true'] if not oscompat.WINDOWS else [sys.executable, '-c', ''])
        p.wait()  # a pid that is no longer running
        rd = ctx.session_dir(sid) / 'runs' / ('attempt-%d' % attempt) / (run_id % attempt)
        os.makedirs(str(rd))
        (rd / 'state.json').write_text(state_text)
        ctx.store.execute("INSERT INTO runs (session_id, attempt, mode, run_dir, pid, pgid, status, started_at, ceiling) "
                          "VALUES (?, ?, 'rehearsal', ?, ?, ?, 'running', ?, 1500000)",
                          (sid, attempt, 'runs/attempt-%d' % attempt, p.pid, p.pid, now()))

    def test_finished_stopped_interrupted_and_half_written(self):
        ctx, events = runsupport.run_harness(self)
        sid = ready_session(ctx)
        self.fabricate(ctx, sid, 1, json.dumps({'status': 'PUSHED', 'cost': {'tokens_in': 3, 'tokens_out': 4, 'cost_usd': 0.5}}))
        self.fabricate(ctx, sid, 2, json.dumps({'status': 'STOPPED', 'stop_reason': 'cost ceiling reached (R-12)'}))
        self.fabricate(ctx, sid, 3, json.dumps({'status': 'ASSEMBLE'}))
        self.fabricate(ctx, sid, 4, '{"status": "PUSH')  # half-written when the Mac stopped
        runs.recover(ctx)
        got = [(r['status'], r['stopped_by'], r['tokens']) for r in ctx.store.query('SELECT * FROM runs ORDER BY attempt')]
        self.assertEqual(got, [('complete', 'recovery', 7), ('stopped', 'recovery', None), ('interrupted', 'recovery', None),
                               ('interrupted', 'recovery', None)])
        st = runs.status(ctx, sid)
        # nothing in set/: the fabricated runs wrote no files, and the message says so (D43)
        self.assertEqual((st['attempt'], st['stop_reason']['plain']), (4, runwatch.INTERRUPTED % runwatch.KEPT_NOTHING))
        self.assertEqual(st['ended_by'], 'interruption')
        self.assertEqual([e['payload']['status'] for e in ctx.store.events(sid) if e['kind'] == 'run_ended'],
                         ['complete', 'stopped', 'interrupted', 'interrupted'])
        row2 = ctx.store.one('SELECT * FROM runs WHERE attempt = 2')
        self.assertEqual(runwatch.plain_for(row2), 'The draft stopped: the run reached its spending limit (R-12). ' + runwatch.KEPT)
        self.assertEqual(runwatch.plain_for(row2, wrote=False), 'The draft stopped: the run reached its spending limit (R-12). '
                                                                'It had not written any files yet.')
        runs.recover(ctx)  # nothing is recorded twice
        self.assertEqual(len([e for e in ctx.store.events(sid) if e['kind'] == 'run_ended']), 4)

    def test_reattach_to_a_run_that_is_still_going(self):
        ctx, events = runsupport.run_harness(self, 'slow', PRD_REHEARSAL_SLEEP='0.4')
        sid = ready_session(ctx)
        runs.start(ctx, sid)
        wait_for(lambda: running_stage(ctx, sid), 30, 'W1 to be running')
        proc = next(iter(ctx.run_manager.watchers.values())).proc
        ctx.run_manager.detach_all()  # as if the sidecar had quit; the run goes on
        threading.Thread(target=proc.wait, daemon=True).start()  # the old sidecar's child is reaped, as launchd would
        ctx2 = support.make_context(ctx.home)
        self.addCleanup(ctx2.close)
        runs.recover(ctx2)
        self.assertEqual([e['kind'] for e in ctx2.store.events(sid)][-1], 'run_reattached')
        end = wait_end(ctx2, sid, 60)
        self.assertEqual((end['status'], ctx2.store.one('SELECT stopped_by FROM runs')['stopped_by']), ('complete', 'orchestrator'))


class FullPathsTest(unittest.TestCase):
    def test_ps_and_caffeinate_are_called_by_full_path(self):
        self.assertEqual((runs.CAFFEINATE, runs.PS), ('/usr/bin/caffeinate', '/bin/ps'))
        if oscompat.WINDOWS:  # neither is used there: taskkill by full path, and the process's command line via ctypes
            self.assertTrue(os.path.isabs(oscompat.TASKKILL) and os.path.isfile(oscompat.TASKKILL))
            return
        real_isfile = os.path.isfile  # caffeinate exists only on macOS; pretend it is there so CI on Linux checks the call too
        with mock.patch.object(runs.subprocess, 'run', return_value=mock.Mock(stdout='')) as run, \
                mock.patch.object(runs.subprocess, 'Popen') as popen, \
                mock.patch.object(runs.os.path, 'isfile', side_effect=lambda p: p == runs.CAFFEINATE or real_isfile(p)):
            self.assertFalse(runs.ours(os.getpid(), '/nowhere'))
            runs.caffeinate(os.getpid())
        self.assertEqual(run.call_args[0][0][:2], ['/bin/ps', '-o'])
        self.assertEqual(popen.call_args[0][0][:2], ['/usr/bin/caffeinate', '-i'])


class LiveRefusalTest(unittest.TestCase):
    def test_live_needs_a_live_session_pinned_models_and_the_real_claude(self):
        warnings.filterwarnings('ignore', category=ResourceWarning, module='asm_registrar')
        ctx, events = runsupport.run_harness(self)
        sid = ready_session(ctx, rehearsal=False)
        pv = decision.preview(ctx, sid, 'approved', instructor='B. Board-Member')
        decision.record(ctx, sid, pv['instruction']['instruction_id'])
        stops.advance(ctx, sid, 'draft')
        # No models file in Settings: PRD Builder's own (D37), so the first refusal is the missing claude; never a real one.
        with mock.patch.dict(os.environ, {'ASM_CLAUDE_BIN': str(ctx.home / 'no-such-claude')}):
            self.assertEqual(code_of(runs.start, ctx, sid, 'live'), 'no_claude')
            self.assertEqual(code_of(runs.start, ctx, sid), 'no_claude')  # a live session drafts live unless told otherwise
            with mock.patch.object(runsettings, 'DEFAULT_MODELS', ctx.home / 'missing.yaml'):
                self.assertEqual(code_of(runs.start, ctx, sid, 'live'), 'no_models')
        models = ctx.home / 'models.yaml'
        for text, code in (('W0: m\nW1: m\nW2: m\nW3: model-pinned-at-gate-2\nW4: m\nreader: m\nreview: m\n', 'models_unpinned'),
                           (runs.REHEARSAL_MODELS.read_text(), 'models_unpinned'),
                           ('W0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\n', 'review_unpinned'),
                           ('W0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\nreview: m\n', 'stub_for_live')):
            models.write_text(text)
            settings.set_value(ctx, 'models_file', str(models))
            with mock.patch.dict(os.environ, {'ASM_CLAUDE_BIN': str(runs.STUB)}):
                self.assertEqual(code_of(runs.start, ctx, sid, 'live'), code)
        # D41: an effort Claude Code does not know, written into the file after it was chosen, is refused before the start.
        models.write_text('effort: turbo\nW0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\nreview: m\n')
        with mock.patch.dict(os.environ, {'ASM_CLAUDE_BIN': str(runs.STUB)}):
            try:
                runs.start(ctx, sid, 'live')
            except ServiceError as e:
                refused = (e.code, e.message)
        self.assertEqual(refused, ('bad_effort', 'The models file sets effort to “turbo”, which Claude Code does not know. '
                                                 'Set it to low, medium, high, xhigh or max, or leave it out. Choose the file '
                                                 'again in Set up, under Models file.'))
        # Change boundaries-path: with everything else in place, no Assembler boundaries file means no live draft either.
        with mock.patch.object(runs.preflight, 'live_checks', return_value=[]), mock.patch.object(ctx, 'repo', ctx.home / 'no-repo'):
            self.assertEqual(code_of(runs.start, ctx, sid, 'live'), 'no_boundaries')
        sessions.save_answer(ctx, sid, 'q2', 'Changed after the approval')
        self.assertEqual(code_of(runs.start, ctx, sid, 'rehearsal'), 'decision_locked')
        self.assertEqual(ctx.store.query('SELECT * FROM runs'), [])


class BoundariesRefusalTest(unittest.TestCase):
    def test_a_rehearsal_draft_needs_the_assemblers_boundaries(self):
        """Change boundaries-path: the Assembler drafts nothing without its boundaries file, the rehearsal stub included, so
        a rehearsal draft is refused before it starts, in plain words, rather than stopping at its first drafting stage."""
        ctx, events = runsupport.run_harness(self)
        sid = ready_session(ctx)
        refused = None
        with mock.patch.object(ctx, 'repo', ctx.home / 'no-repo'):
            try:
                runs.start(ctx, sid, 'rehearsal')
            except ServiceError as e:
                refused = (e.code, e.message)
        self.assertEqual(refused, ('no_boundaries', "The Assembler's boundaries, the rules for what it must never do "
                                   '(sets/Assembler/ASM_M/AGENTS.md), are missing or empty here, so no draft can start, live '
                                   'or rehearsal: the Assembler drafts nothing without them. Install PRD Builder again, or '
                                   'restore that file.'))
        self.assertEqual(ctx.store.query('SELECT * FROM runs'), [])


if __name__ == '__main__':
    unittest.main()
