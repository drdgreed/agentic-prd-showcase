"""Runs in rehearsal: start, progress, end; the exact command line; how gates-fail and stage-missing end."""
import hashlib
import os
import subprocess
import unittest

import support
import runsupport
from runsupport import ready_session, wait_end, wait_for
import oscompat
import preflight
import runs
import runwatch
import sessions
from protocol import ServiceError

HOME = os.path.expanduser('~')


class RehearsalRunTest(unittest.TestCase):
    def test_interview_run_start_progress_end_and_command_line(self):
        ctx, events = runsupport.run_harness(self)
        sid = ready_session(ctx)
        self.assertIsNone(runs.status(ctx, sid))
        calls, real = [], runs.Popen

        def spy(argv, **kw):
            calls.append((argv, kw))
            return real(argv, **kw)
        runs.Popen = spy
        self.addCleanup(setattr, runs, 'Popen', real)
        first = runs.start(ctx, sid, 'rehearsal')
        self.assertEqual((first['attempt'], first['mode'], first['status'], first['ceiling']), (1, 'rehearsal', 'running', 1500000))
        end = wait_end(ctx, sid)
        (argv, kw), = calls
        s = sessions.get(ctx, sid)
        folder = str(ctx.session_dir(sid))
        self.assertNotIn('--repo', argv)
        self.assertEqual(argv[-1], '--dry-run')
        self.assertEqual(argv[1:3], [str(support.REPO / 'skills' / 'assembler' / 'scripts' / 'orchestrator.py'), 'run'])
        self.assertEqual(argv[argv.index('--runs-dir') + 1], os.path.join(folder, 'runs', 'attempt-1'))
        self.assertEqual(argv[argv.index('--models') + 1], str(runs.REHEARSAL_MODELS))
        self.assertEqual((argv[argv.index('--door') + 1], argv[argv.index('--runner') + 1]), ('interview', 'claude-code'))
        self.assertEqual((kw['stdin'], kw['cwd']), (subprocess.DEVNULL, folder))
        if oscompat.WINDOWS:  # its own process group, and no console window
            self.assertEqual(kw['creationflags'], oscompat.CREATE_NEW_PROCESS_GROUP | oscompat.CREATE_NO_WINDOW)
        else:
            self.assertIs(kw['start_new_session'], True)
        env = kw['env']
        self.assertEqual((env['HARNESS_TRACE_ID'], env['HARNESS_UNATTENDED'], env['PYTHONDONTWRITEBYTECODE'], env['ASM_CLAUDE_BIN']),
                         (s['trace_id'], '1', '1', str(runs.STUB) if not oscompat.WINDOWS else preflight.stub_bin(ctx)))
        self.assertEqual(env['PYTHONUTF8'], '1')  # the agents' code opens files without an encoding (Windows: UTF-8 too)
        self.assertEqual(env['TMPDIR'], os.path.join(folder, 'tmp'))
        self.assertTrue(any(n.startswith('reader-') for n in os.listdir(env['TMPDIR'])))  # the reader's temp folder is ours
        self.assertEqual((end['status'], end['note'], end['cost_usd'], end['tokens']), ('complete', 'Complete — nothing submitted', 0.0, 0))
        self.assertNotIn('stop_reason', end)
        self.assertEqual([r['state'] for r in end['rows']], ['done'] * 8)
        self.assertEqual(end['rows'][6]['note'], '15 of 15 answered')
        self.assertRegex(end['run_id'], r'^\d{8}-\d{6}-[0-9a-f]{6}$')
        ended = wait_for(lambda: events.named('run.ended', sid), what='run.ended')
        self.assertEqual(len(ended), 1)
        self.assertEqual(ended[0]['status'], 'complete')
        progress = events.named('run.progress', sid)
        self.assertGreaterEqual(len(progress), 1)
        self.assertTrue(all(p['session_id'] == sid and p['status'] == 'running' for p in progress))
        self.assertEqual(len({runwatch.signature(p) for p in progress}), len(progress))  # only on change
        kinds = [e['kind'] for e in ctx.store.events(sid)]
        self.assertEqual(kinds[-3:], ['run_started', 'run_ended', 'run_outputs'])
        self.assertEqual(ctx.store.events(sid)[-2]['payload'], {'attempt': 1, 'status': 'complete', 'by': 'orchestrator', 'tokens': 0, 'cost_usd': 0.0})
        out = ctx.store.events(sid)[-1]['payload']
        rows = ctx.store.query("SELECT rel_path, sha256, personal, shareable FROM files WHERE session_id = ? AND role = 'output' "
                               "ORDER BY rel_path", (sid,))
        self.assertEqual((sorted(out), out['attempt'], out['run_id'], out['files']), (['attempt', 'files', 'manifest_sha256', 'run_id'],
                                                                                      1, end['run_id'], len(rows)))
        base = 'runs/attempt-1/%s/' % end['run_id']
        self.assertTrue(len(rows) > 20 and all(r['rel_path'].startswith(base) for r in rows))
        self.assertIn(base + 'set/Vendor_Invoice_Triage_M/traceability.csv', [r['rel_path'] for r in rows])  # folders expanded
        packet = [r for r in rows if r['rel_path'].endswith('_W0_Packet.md')]
        self.assertEqual([(r['personal'], r['shareable']) for r in packet], [(1, 0)])
        with open(os.path.join(folder, packet[0]['rel_path']), 'rb') as f:
            self.assertEqual(packet[0]['sha256'], hashlib.sha256(f.read()).hexdigest())
        lines = ''.join('%s\0%s\n' % (r['rel_path'][len(base):], r['sha256']) for r in sorted(rows, key=lambda r: r['rel_path'][len(base):]))
        self.assertEqual(out['manifest_sha256'], hashlib.sha256(lines.encode('utf-8')).hexdigest())
        self.assertTrue(os.path.getsize(os.path.join(folder, 'runs', 'attempt-1', 'orchestrator.log')) > 0)
        self.assertEqual(runs.status(ctx, sid)['status'], 'complete')
        self.assertIsNone(ctx.run_manager.lock_fd)

    def ended_with(self, scenario, **env):
        ctx, events = runsupport.run_harness(self, scenario, **env)
        sid = ready_session(ctx)
        runs.start(ctx, sid)
        return ctx, sid, wait_end(ctx, sid)

    def assert_plain(self, text):
        self.assertNotIn(HOME, text)
        self.assertNotIn(os.path.basename(HOME), text)
        self.assertNotIn('/', text.replace('W0–W4', ''))
        self.assertNotIn('\\', text)  # nor a Windows path

    def test_gates_fail_ends_stopped_with_a_plain_reason(self):
        ctx, sid, end = self.ended_with('gates-fail')
        self.assertEqual(end['status'], 'stopped')
        self.assertEqual(end['stop_reason'], {'raw': 'gates failed after two repair passes (R-04)',
                                              'plain': 'The draft stopped: the quality gates still found problems after two '
                                                       'self-repairs (R-04). ' + runwatch.KEPT_CHECKED})
        self.assertEqual([(r['key'], r['state']) for r in end['rows'][5:]], [('GATES', 'failed'), ('READER', 'skipped'), ('VIEWS', 'skipped')])
        self.assertEqual(end['ended_by'], 'assembler')  # D46: the heading's mark follows who ended it
        self.assert_plain(end['stop_reason']['plain'])

    def test_stage_missing_ends_stopped_with_no_path_in_the_plain_reason(self):
        ctx, sid, end = self.ended_with('stage-missing')
        self.assertEqual(end['status'], 'stopped')
        # the raw reason keeps the orchestrator's own words: a list of paths, as Python writes it (Windows doubles '\\')
        self.assertIn(str(ctx.home).replace('\\', '\\\\'), end['stop_reason']['raw'])
        self.assertEqual(end['stop_reason']['plain'], 'The draft stopped: a stage did not produce its document (stage W2; '
                                                      'TERM-01). ' + runwatch.KEPT)
        self.assert_plain(end['stop_reason']['plain'])
        self.assertEqual([r['state'] for r in end['rows'][1:4]], ['done', 'failed', 'skipped'])

    def test_document_door_run(self):
        ctx, events = runsupport.run_harness(self)
        sid = ready_session(ctx, door='document')
        runs.start(ctx, sid)
        end = wait_end(ctx, sid)
        self.assertEqual(end['status'], 'complete')
        self.assertEqual([r['key'] for r in end['rows']][:3], ['INGEST', 'W0', 'W1'])
        self.assertEqual({r['state'] for r in end['rows']}, {'done'})

    def test_refusals_before_anything_starts(self):
        ctx, events = runsupport.run_harness(self)
        sid = ready_session(ctx)
        for kw, code in (({'mode': 'fast'}, 'bad_value'), ({'mode': 'live'}, 'rehearsal_session')):
            with self.assertRaises(ServiceError) as e:
                runs.start(ctx, sid, **kw)
            self.assertEqual(e.exception.code, code)
        with self.assertRaises(ServiceError) as e:
            runs.stop(ctx, sid)
        self.assertEqual(e.exception.code, 'not_running')
        early = sessions.create(ctx, product='P', requester='R', business_line='B', door='interview', operator='O')['session_id']
        with self.assertRaises(ServiceError) as e:
            runs.start(ctx, early)
        self.assertEqual(e.exception.code, 'not_at_draft')
        self.assertEqual(ctx.store.query('SELECT * FROM runs'), [])


if __name__ == '__main__':
    unittest.main()
