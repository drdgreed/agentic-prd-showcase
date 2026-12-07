"""The browser mock's copies are what scripts/make_mock_fixtures.py makes from the agents' and the sidecar's code now:
the information threshold's rules and words (src/bridge/fixtures/sufficiency.json) and the interview script (script.json),
and Python's verdicts on the T6 screen's cases that the app's tests hold the mock to (tests/fixtures/t6_screen.json).
A change to the Assembler's minimums, core questions, their whys or the section map, or to the stub's follow-ups, fails
here until the fixtures are made again (change sufficiency-threshold; review of PR #30)."""
import json
import sys
import unittest

import support
from test_progress import spec_module

FIXTURES = support.SERVICE.parent / 'src' / 'bridge' / 'fixtures'


class MockFixturesTest(unittest.TestCase):
    def setUp(self):
        # The generator loads the Assembler's modules under the names the sidecar uses: put the sidecar's own back after.
        saved = {k: sys.modules.get(k) for k in ('assembler_interview', 'assembler_sufficiency')}

        def restore():
            for k, v in saved.items():
                if v is None:
                    sys.modules.pop(k, None)
                else:
                    sys.modules[k] = v
        self.addCleanup(restore)
        self.gen = spec_module()

    def test_the_threshold_rules_are_the_assemblers_now(self):
        interview = self.gen.load('asm_interview_fx', 'skills/assembler/scripts/interview.py')
        with open(str(FIXTURES / 'sufficiency.json'), encoding='utf-8') as f:
            self.assertEqual(json.load(f), self.gen.sufficiency(interview), 'run scripts/make_mock_fixtures.py')

    def test_the_script_and_notice_are_interview_pys_now(self):
        interview = self.gen.load('asm_interview_fx2', 'skills/assembler/scripts/interview.py')
        ingest = self.gen.load('asm_ingest_fx', 'skills/assembler/scripts/ingest.py')
        with open(str(FIXTURES / 'script.json'), encoding='utf-8') as f:
            got = json.load(f)
        self.assertEqual(got, self.gen.script_of(interview, ingest), 'run scripts/make_mock_fixtures.py')
        # The answer checks' patterns are the agents' own (the mock read none of its own copies since PR #30's review).
        self.assertEqual((got['patterns']['dont_know'], got['patterns']['injection'], got['notice']),
                         (interview.DK.pattern, ingest.INJECTION_RX.pattern, interview.ART50))

    def test_the_t6_verdicts_are_pythons_now(self):
        # The app's check that the mock's RegExp reads T6_RX as Python does (tests/t6-screen.test.ts) compares against
        # Python's verdicts on the Assembler's T6 cases (change t6-word-boundaries): they must be today's.
        interview = self.gen.load('asm_interview_fx3', 'skills/assembler/scripts/interview.py')
        with open(str(support.SERVICE.parent / 'tests' / 'fixtures' / 't6_screen.json'), encoding='utf-8') as f:
            self.assertEqual(json.load(f), self.gen.t6_screen(interview), 'run scripts/make_mock_fixtures.py')


if __name__ == '__main__':
    unittest.main()
