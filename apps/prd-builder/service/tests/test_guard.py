"""No check reaches a model: the test base points the claude command at a stand-in that refuses every call and logs it,
and the suite fails at exit if any call is logged that no test meant to make (support.py, claude_deny.py)."""
import os
import subprocess
import unittest

import support
import preflight
import stops
import threshold
from test_sessions import new_session


class GuardTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())

    def tearDown(self):
        threshold.wait_all(self.ctx)
        self.ctx.close()
        self.home.__exit__()

    def test_the_claude_command_is_the_stand_in_and_answers_only_its_version(self):
        self.assertEqual(os.environ['ASM_CLAUDE_BIN'], preflight.claude_bin())
        self.assertTrue(os.path.realpath(preflight.claude_bin()).startswith(os.path.realpath(os.path.dirname(support.DENY_LOG)))
                        or os.path.realpath(preflight.claude_bin()) == os.path.realpath(str(support.DENY)))
        self.assertTrue(os.environ['CLAUDE_CONFIG_DIR'] and not os.listdir(os.environ['CLAUDE_CONFIG_DIR']))
        c = preflight.claude()
        self.assertEqual((c['ok'], c['version']), (True, 'claude-deny (PRD Builder checks: a stand-in that refuses every call)'))
        self.assertEqual(support.claude_calls(), [])  # --version is not logged
        r = subprocess.run([preflight.claude_bin(), '-p', '--model', 'm'], input='a prompt', capture_output=True, text=True)
        self.assertEqual(r.returncode, 1)
        self.assertEqual([c['argv'] for c in support.claude_calls()], [['-p', '--model', 'm']])
        support.clear_claude_calls()

    def test_a_live_check_taken_by_mistake_reaches_only_the_stand_in(self):
        sid = new_session(self.ctx, rehearsal=False)['session_id']
        f = support.requester_fixture('complete')
        import sessions
        for q, text in f['answers'].items():
            sessions.save_answer(self.ctx, sid, q, text)
        stops.advance(self.ctx, sid, 'brief')
        threshold.review(self.ctx, sid)  # PRD Builder's own models file pins review; the claude command is the stand-in
        self.assertTrue(threshold.wait(self.ctx, sid))
        st = threshold.state(self.ctx, sid)
        self.assertEqual((st['review']['state'], st['review']['error_kind']), ('failed', 'call_failed'))
        calls = support.claude_calls()
        self.assertEqual(len(calls), 1)
        self.assertIn('-p', calls[0]['argv'])
        self.assertIn('claude-sonnet-5-5', calls[0]['argv'])  # what a real check would have asked for, refused
        support.clear_claude_calls()


if __name__ == '__main__':
    unittest.main()
