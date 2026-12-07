"""The watchdog's heartbeat (D42): a run is idle only when nothing at all has happened for IDLE_LIMIT_S — no ledger line,
no file written under the attempt folder, no Claude Code transcript for the run folder — and its total limit follows
its effort. The watcher is driven tick by tick on a test clock; the files' times are set to match it."""
import datetime
import json
import os
import threading
import time
import unittest
from unittest import mock

import support  # noqa: F401  (puts the service on sys.path)
import runsupport
from runsupport import ready_session, wait_end
import effort
import purge
import runs
import runwatch

RUN_ID = '20261001-163914-4ef7bd'


class FakeProc:
    """A Popen that is still running."""
    pid, returncode = 4242, None

    def poll(self):
        return None


class Clock:
    def __init__(self, t):
        self.t = t

    def __call__(self):
        return self.t


def iso(t):
    return datetime.datetime.utcfromtimestamp(t).strftime('%Y-%m-%dT%H:%M:%S.%fZ')


class HeartbeatTest(unittest.TestCase):
    def setUp(self):
        self.ctx, self.events = runsupport.run_harness(self)
        self.sid = ready_session(self.ctx)
        self.t0 = time.time() - 4 * 3600  # four hours ago, so every time the test sets is in the past
        kill = mock.patch.object(runwatch, 'kill_group', return_value=True)
        self.kill = kill.start()
        self.addCleanup(kill.stop)
        awake = mock.patch.object(runwatch, 'SLEEP_GAP_S', 10 ** 9)  # the test clock moves in minutes: no sleep, but in its test
        awake.start()
        self.addCleanup(awake.stop)

    def run_row(self, attempt, level=None, source='models'):
        """A run that started at t0, in W1 since then (its ledger's last line), started at this effort."""
        rdir = self.ctx.session_dir(self.sid) / 'runs' / ('attempt-%d' % attempt) / RUN_ID
        os.makedirs(str(rdir / 'set'))
        with open(str(rdir / 'harness-actions.jsonl'), 'w', encoding='utf-8') as f:
            for action in ('run_started', 'stage_started'):
                f.write(json.dumps({'ts': self.t0, 'action': action, 'stage': 'W1'}) + '\n')
        os.utime(str(rdir / 'harness-actions.jsonl'), (self.t0, self.t0))  # written when its last line was
        self.ctx.store.append_event(self.sid, 'run_started', {'attempt': attempt, 'mode': 'rehearsal', 'effort': level,
                                                              'effort_from': source if level else 'unknown'})
        rid = self.ctx.store.execute("INSERT INTO runs (session_id, attempt, mode, run_dir, run_id, pid, pgid, status, "
                                     "started_at, ceiling) VALUES (?, ?, 'rehearsal', ?, ?, ?, NULL, 'running', ?, 1500000)",
                                     (self.sid, attempt, 'runs/attempt-%d' % attempt, RUN_ID, os.getpid(), iso(self.t0))).lastrowid
        return self.ctx.store.one('SELECT * FROM runs WHERE id = ?', (rid,)), rdir

    def touch(self, path, minutes):
        os.makedirs(os.path.dirname(str(path)), exist_ok=True)
        with open(str(path), 'a', encoding='utf-8') as f:
            f.write('x')
        t = self.t0 + minutes * 60
        os.utime(str(path), (t, t))

    def at(self, w, minutes):
        w.clock.t = self.t0 + minutes * 60
        w.tick()
        return self.ctx.store.one('SELECT * FROM runs WHERE id = ?', (w.row_id,))

    def watcher(self, row, proc=FakeProc(), eff=None):
        return runwatch.Watcher(self.ctx, self.sid, 'interview', row, proc=proc, effort=eff, clock=Clock(self.t0))

    def test_files_and_transcripts_keep_a_run_alive_and_true_idleness_stops_it(self):
        row, rdir = self.run_row(1, 'high')  # idle limit 25 minutes, total 90
        w = self.watcher(row)
        self.touch(rdir / 'set' / 'P_H_Hub.md', 24)
        self.assertIsNone(self.at(w, 25)['ended_at'])  # 25 minutes without a ledger line: the old rule stopped it at 20
        transcripts = os.path.join(purge.projects_dir(), purge.project_name(str(rdir)))
        self.touch(os.path.join(transcripts, 'a1b2.jsonl'), 45)  # Claude Code still writing its transcript, no file yet
        self.assertIsNone(self.at(w, 50)['ended_at'])
        end = self.at(w, 71)  # nothing new for 26 minutes
        self.assertEqual((end['status'], end['stopped_by']), ('stopped', 'watchdog'))
        self.assertEqual(end['stop_reason'], 'watchdog idle: nothing new for 1500 s (no ledger line, no file in the attempt '
                                             'folder, no Claude Code transcript)')
        (ended,) = self.events.named('run.ended', self.sid)
        self.assertEqual(ended['stop_reason']['plain'], 'PRD Builder stopped the draft because nothing new happened for 25 '
                         'minutes: no stage wrote a file or a line, so it looked stuck. The files it wrote so far are kept '
                         'below; none has been checked.')
        self.assertEqual(ended['effort'], effort.describe('high', 'models'))
        # D46: the stage it stopped is drawn with the neutral Stopped mark, not as failed
        w1 = next(r for r in ended['rows'] if r['key'] == 'W1')
        self.assertEqual((w1['state'], w1['note']), ('stopped', runwatch.STOPPED_NOTE))
        self.assertNotIn('failed', [r['state'] for r in ended['rows']])
        self.assertEqual(ended['ended_by'], 'watchdog')
        self.assertEqual(self.ctx.store.events(self.sid)[-1]['payload'], {'by': 'watchdog', 'attempt': 1, 'limit': 'idle'})
        self.kill.assert_called_once()

    def test_the_spending_cap_stops_a_draft_once_its_cost_reaches_it(self):
        """C-0088: the cap is in dollars, $10 by default, and counts what the ledger says the stages cost."""
        row, rdir = self.run_row(1, 'medium')
        w = self.watcher(row)
        self.assertEqual(w.cap_usd, 10.0)
        with open(str(rdir / 'harness-actions.jsonl'), 'a', encoding='utf-8') as f:
            f.write(json.dumps({'ts': self.t0 + 60, 'action': 'stage_result', 'stage': 'W1', 'cost_usd': 9.99}) + '\n')
        self.assertIsNone(self.at(w, 2)['ended_at'])  # $9.99 is under the cap
        with open(str(rdir / 'harness-actions.jsonl'), 'a', encoding='utf-8') as f:
            f.write(json.dumps({'ts': self.t0 + 120, 'action': 'stage_result', 'stage': 'W2', 'cost_usd': 0.02}) + '\n')
        end = self.at(w, 3)
        self.assertEqual((end['status'], end['stopped_by'], end['stop_reason']),
                         ('stopped', 'watchdog', 'watchdog cost: spent $10.01, the spending cap is $10.00'))
        (ended,) = self.events.named('run.ended', self.sid)
        self.assertEqual(ended['stop_reason']['plain'], 'PRD Builder stopped the draft: it had spent $10.01, which reached the '
                         'spending cap of $10.00 set in Set up. It had not written any files yet.')
        self.kill.assert_called_once()

    def test_a_cap_saved_above_the_most_is_held_to_it(self):
        """B71: the most is $25. A cap saved when it was $1,000 is held to $25 when a draft starts."""
        self.ctx.store.set_setting('cost_cap_usd', 100.0)
        row, _ = self.run_row(1, 'medium')
        self.assertEqual(self.watcher(row).cap_usd, 25)
        self.ctx.store.set_setting('cost_cap_usd', 15.5)
        row2, _ = self.run_row(2, 'medium')
        self.assertEqual(self.watcher(row2).cap_usd, 15.5)  # a cap under the most is left alone

    def test_a_reader_folder_and_a_ledger_line_count_too(self):
        row, rdir = self.run_row(1, 'medium')  # idle limit 20 minutes, total 60
        w = self.watcher(row)
        reader = self.ctx.session_dir(self.sid) / 'tmp' / 'reader-abc123'
        self.touch(os.path.join(purge.projects_dir(), purge.project_name(str(reader)), 'r.jsonl'), 19)
        os.makedirs(str(reader), exist_ok=True)
        self.assertIsNone(self.at(w, 30)['ended_at'])
        with open(str(rdir / 'harness-actions.jsonl'), 'a', encoding='utf-8') as f:
            f.write(json.dumps({'ts': self.t0 + 35 * 60, 'action': 'stage_completed', 'stage': 'W1'}) + '\n')
        os.utime(str(rdir / 'harness-actions.jsonl'), (self.t0 + 35 * 60,) * 2)
        self.assertIsNone(self.at(w, 50)['ended_at'])
        self.assertEqual(self.at(w, 56)['stopped_by'], 'watchdog')

    def test_a_file_dated_in_the_future_does_not_keep_a_run_alive_for_ever(self):
        row, rdir = self.run_row(1, 'medium')
        w = self.watcher(row)
        self.touch(rdir / 'set' / 'P_H_Hub.md', 10 * 60)  # dated ten hours after the start: no sign of work now
        self.assertIsNone(self.at(w, 5)['ended_at'])
        self.assertEqual(self.at(w, 21)['stopped_by'], 'watchdog')  # 21 minutes with nothing new

    def test_a_sleep_does_not_stop_the_run_when_the_mac_wakes_nor_count_toward_its_total(self):
        row, rdir = self.run_row(1, 'medium')  # idle 20 minutes, total 60
        w = self.watcher(row)
        with mock.patch.object(runwatch, 'SLEEP_GAP_S', 120):
            self.touch(rdir / 'set' / 'P_H_Hub.md', 1)
            self.assertIsNone(self.at(w, 1)['ended_at'])
            self.assertIsNone(self.at(w, 91)['ended_at'])  # the Mac slept 90 minutes: neither limit has passed for the run
            for k in range(1, 14):  # awake again, looking every 90 s: the clocks moved on by the sleep
                self.assertIsNone(self.at(w, 91 + 1.5 * k)['ended_at'], k)
            end = self.at(w, 112)  # 21 minutes awake with nothing new
            self.assertEqual(end['stopped_by'], 'watchdog')
            self.assertTrue(end['stop_reason'].startswith('watchdog idle'))

    def test_a_file_system_error_leaves_the_ledger_as_the_heartbeat_and_is_logged_once(self):
        row, rdir = self.run_row(1, 'medium')
        w = self.watcher(row)
        with mock.patch.object(runwatch.Watcher, 'work_folders', side_effect=PermissionError('denied')), \
                mock.patch.object(runwatch.protocol.log, 'exception') as logged:
            for minutes in (5, 10, 15):
                self.assertIsNone(self.at(w, minutes)['ended_at'])
            end = self.at(w, 21)  # no ledger line for 21 minutes: the idle limit still holds
        self.assertEqual(end['stopped_by'], 'watchdog')
        self.assertEqual(logged.call_count, 1)

    def test_the_files_are_looked_at_every_activity_scan_not_every_poll(self):
        row, _ = self.run_row(1, 'medium')
        w = self.watcher(row)
        with mock.patch.object(runwatch, 'ACTIVITY_SCAN_S', 20), \
                mock.patch.object(runwatch, 'newest_mtime', wraps=runwatch.newest_mtime) as scans:
            for seconds in (0, 1.5, 3, 19.5, 21, 22.5):
                w.clock.t = self.t0 + seconds
                w.tick()
        self.assertEqual(scans.call_count, 2)  # at 0 and at 21

    def test_the_total_limit_follows_the_effort(self):
        for attempt, (level, source, alive_at, stop_at, at, words) in enumerate((
                ('low', 'models', 44, 46, 'low', '45 minutes, the longest a draft at low effort may run'),
                ('medium', 'models', 59, 61, 'medium', '1 hour, the longest a draft at medium effort may run'),
                ('high', 'models', 89, 91, 'high', '90 minutes, the longest a draft at high effort may run'),
                ('xhigh', 'models', 149, 151, 'xhigh', '150 minutes, the longest a draft at xhigh effort may run'),
                ('max', 'models', 179, 181, 'max', '3 hours, the longest a draft at max effort may run'),
                # Claude Code's own medium is not a pin: the "not known" limit, 150 minutes
                ('medium', 'claude_code', 149, 151, 'medium, not pinned', '150 minutes, the longest a draft may run when its effort is not pinned'),
                (None, 'unknown', 149, 151, 'not known', '150 minutes, the longest a draft may run when its effort is not pinned')), 1):
            row, rdir = self.run_row(attempt, level, source)
            w = self.watcher(row)
            for minutes in (alive_at, stop_at):
                self.touch(rdir / 'set' / 'P_H_Hub.md', minutes - 1)  # busy all along
                end = self.at(w, minutes)
            self.assertEqual((end['stopped_by'], end['stop_reason']),
                             ('watchdog', 'watchdog total: ran for %d s, the limit at effort %s'
                              % (effort.total_limit_s(level, source), at)), level)
            plain = self.events.named('run.ended', self.sid)[-1]['stop_reason']['plain']
            self.assertEqual(plain, 'PRD Builder stopped the draft: it had run for %s. The files it wrote so far are kept '
                                    'below; none has been checked.' % words)
            self.assertEqual(self.ctx.store.events(self.sid)[-1]['payload']['limit'], 'total')

    def test_a_reattached_run_has_no_popen_and_reads_its_effort_from_the_record(self):
        row, rdir = self.run_row(1, 'medium')
        w = self.watcher(row, proc=None)  # as runs.recover makes it: followed by its pid, no effort given
        self.assertEqual(w.effort, effort.describe('medium', 'models'))
        self.touch(rdir / 'set' / 'P_H_Hub.md', 30)
        self.assertIsNone(self.at(w, 40)['ended_at'])
        self.touch(rdir / 'set' / 'P_H_Hub.md', 60)
        self.assertEqual(self.at(w, 61)['stop_reason'], 'watchdog total: ran for 3600 s, the limit at effort medium')


class OldReasonsTest(unittest.TestCase):
    def test_a_reason_from_before_d42_is_said_as_it_was_measured_then(self):
        row = lambda raw: {'stopped_by': 'watchdog', 'stop_reason': raw, 'status': 'stopped'}
        # the stopped 1 October draft: its watchdog watched only the ledger, and W3 had written a file a minute before
        self.assertEqual(runwatch.plain_for(row('watchdog idle: no new ledger line for 1200 s')),
                         'PRD Builder stopped the draft: no new ledger line for 20 minutes, so it looked stuck. ' + runwatch.KEPT)
        self.assertEqual(runwatch.plain_for(row('watchdog total: ran for 3600 s')),
                         'PRD Builder stopped the draft: it had run for 1 hour, the limit then for every draft. ' + runwatch.KEPT)
        self.assertTrue(runwatch.plain_for(row(runwatch.IDLE_RAW % 1800)).startswith(
            'PRD Builder stopped the draft because nothing new happened for 30 minutes: no stage wrote a file or a line'))


class LiveHeartbeatTest(unittest.TestCase):
    def test_a_real_run_writing_files_outlives_the_idle_limit(self):
        ctx, events = runsupport.run_harness(self, 'slow', PRD_REHEARSAL_SLEEP='1.5')
        p = mock.patch.dict(effort.IDLE_LIMIT_S, {'medium': 1})
        p.start()
        self.addCleanup(p.stop)
        sid = ready_session(ctx)
        st = runs.start(ctx, sid)
        self.assertEqual(st['effort'], effort.describe('medium', 'models'))  # the rehearsal file pins medium
        started = [e for e in ctx.store.events(sid) if e['kind'] == 'run_started'][-1]['payload']
        self.assertEqual((started['effort'], started['effort_from']), ('medium', 'models'))
        attempt, done = ctx.session_dir(sid) / 'runs' / 'attempt-1', threading.Event()

        def keep_writing():  # a stage still writing its files: each stage call of the stub is silent for 1.5 s
            while not done.wait(0.2):
                (attempt / 'still-writing.txt').write_text(str(time.time()))
        t = threading.Thread(target=keep_writing, daemon=True)
        t.start()
        self.addCleanup(lambda: (done.set(), t.join(5)))
        end = wait_end(ctx, sid, 90)
        self.assertEqual((end['status'], ctx.store.one('SELECT stopped_by FROM runs')['stopped_by']), ('complete', 'orchestrator'))


if __name__ == '__main__':
    unittest.main()
