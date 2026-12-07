import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import support
import agents
import effort
import facts
import oscompat
import preflight
import runsettings
import threshold


def fake_claude(home):
    """A claude that only says its version: a shell script, or on Windows an .exe (a .cmd is refused for a live draft)."""
    if oscompat.WINDOWS:
        script = home / 'fake_claude.py'
        script.write_text('print("9.9.9 (Claude Code)")\n', encoding='utf-8')
        return oscompat.console_script(home / 'claude.exe', script)
    fake = home / 'claude'
    fake.write_text('#!/bin/sh\necho "9.9.9 (Claude Code)"\n')
    os.chmod(str(fake), 0o700)
    return fake


class FactsTest(unittest.TestCase):
    def test_counts_come_from_the_code(self):
        f = facts.facts()
        self.assertEqual(f['questions'], len(agents.interview().SCRIPT))
        self.assertEqual(f['reader_questions'], len(agents.reader_test().QUESTIONS))
        self.assertEqual((f['questions'], f['reader_questions'], f['intake_checks'], f['standard_sections']), (10, 15, 15, 24))

    def test_gate_reading_agrees_with_running_gates_py(self):
        with tempfile.TemporaryDirectory() as t:
            os.mkdir(os.path.join(t, 'set'))
            report = os.path.join(t, 'r.json')
            subprocess.run([sys.executable, '-B', str(agents.script_path('gates')), os.path.join(t, 'set'), '--report', report],
                           stdin=subprocess.DEVNULL, capture_output=True, env=preflight.child_env())
            with open(report) as fh:
                ran = json.load(fh)['gates']
        f = facts.facts()
        self.assertEqual(f['gate_names'], [g['name'] for g in ran])
        self.assertEqual(f['blocking_gate_names'], [g['name'] for g in ran if g['blocking']])
        self.assertEqual((f['gates'], f['blocking_gates']), (9, 7))


class PreflightTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        self.saved = os.environ.get('ASM_CLAUDE_BIN')
        # Claude Code's own folder: an empty temporary one, so its real settings are never read (effort.py).
        self.config = tempfile.mkdtemp(prefix='prd-builder-claude-')
        self.addCleanup(__import__('shutil').rmtree, self.config, True)
        p = mock.patch.dict(os.environ, {'CLAUDE_CONFIG_DIR': self.config})
        p.start()
        self.addCleanup(p.stop)
        os.environ.pop(effort.ENV, None)

    def tearDown(self):
        if self.saved is None:
            os.environ.pop('ASM_CLAUDE_BIN', None)
        else:
            os.environ['ASM_CLAUDE_BIN'] = self.saved
        self.ctx.close()
        self.home.__exit__()

    def test_report_shape_and_claude_detection(self):
        os.environ['ASM_CLAUDE_BIN'] = str(self.ctx.home / 'no-such-claude')
        p = preflight.preflight(self.ctx)
        self.assertTrue(p['python']['ok'] and p['yaml']['ok'] and p['repo']['ok'] and p['data_root']['private'])
        self.assertEqual(p['repo']['missing'], [])
        self.assertFalse(p['claude']['ok'])
        self.assertEqual(p['ready'], {'interview': True, 'live_run': False})
        self.assertEqual(set(p['extractors']['reads']), {'.md', '.docx', '.pdf', '.png'})
        fake = fake_claude(self.ctx.home)
        os.environ['ASM_CLAUDE_BIN'] = str(fake)
        self.assertEqual(preflight.claude()['version'], '9.9.9 (Claude Code)')

    def test_missing_boundaries_stop_any_draft_but_not_the_check(self):
        """Change boundaries-path: the Assembler drafts nothing without its boundaries file, live or rehearsal, so preflight
        says so for drafts; the check for missing information does not use the file, so it is not stopped by it."""
        rel = preflight.runner_value('BOUNDARIES_FILE')
        self.assertEqual(rel, 'sets/Assembler/ASM_M/AGENTS.md')
        os.environ['ASM_CLAUDE_BIN'] = str(fake_claude(self.ctx.home))
        self.assertEqual((preflight.live_checks(self.ctx), preflight.draft_checks(self.ctx)), ([], []))  # the repository's own file
        said = ("The Assembler's boundaries, the rules for what it must never do (sets/Assembler/ASM_M/AGENTS.md), are "
                'missing or empty here, so no draft can start, live or rehearsal: the Assembler drafts nothing without them. '
                'Install PRD Builder again, or restore that file.')
        with tempfile.TemporaryDirectory() as t:
            repo, real = Path(t), self.ctx.repo
            self.ctx.repo = repo
            try:
                # missing, empty, whitespace only, not UTF-8, a byte order mark alone, marks and whitespace
                for content in (None, b'', b' \n\t\n', b'\xff\xfe', b'\xef\xbb\xbf', b'\xef\xbb\xbf \n\xef\xbb\xbf\n'):
                    f = repo / rel
                    if content is not None:
                        f.parent.mkdir(parents=True, exist_ok=True)
                        f.write_bytes(content)
                    self.assertEqual(preflight.draft_checks(self.ctx), [('no_boundaries', said, {})], content)
                    self.assertEqual(preflight.live_checks(self.ctx), [], content)  # what the check for missing information needs
                    self.assertEqual(threshold._setup(self.ctx, {'rehearsal': False})[0], preflight.claude_bin())
                    p = preflight.preflight(self.ctx)
                    self.assertEqual((p['draft'], p['live']['ready'], p['live']['problems'], p['ready']['live_run']),
                                     ({'ready': False, 'problems': [said]}, False, [said], False))
                f.write_bytes(b'\xef\xbb\xbf' + (real / rel).read_bytes())  # real text after a byte order mark counts
                self.assertEqual(preflight.draft_checks(self.ctx), [])
            finally:
                self.ctx.repo = real
        self.assertEqual(preflight.preflight(self.ctx)['draft'], {'ready': True, 'problems': []})

    def test_live_readiness(self):
        def live(models=None, claude=None):
            if models is not None:
                p = self.ctx.home / 'models.yaml'
                p.write_text(models)
                self.ctx.store.set_setting('models_file', str(p))
            os.environ['ASM_CLAUDE_BIN'] = claude or str(self.ctx.home / 'no-such-claude')
            return preflight.preflight(self.ctx)['live']
        # No models file in Settings: PRD Builder's own, every stage on claude-opus-5-5 (D37), so only claude is missing.
        lv = live()
        self.assertFalse(lv['ready'])
        self.assertEqual(len(lv['problems']), 1)
        self.assertIn('claude command was not found', lv['problems'][0])
        medium = effort.describe('high', 'models')  # PRD Builder's own file pins it (D41; high since B78)
        own = {'file': str(runsettings.DEFAULT_MODELS), 'default': True, 'ids': ['claude-opus-5-5'], 'effort': medium,
               'review': 'claude-sonnet-5-5'}  # the check for missing information, on its own pin (Sonnet 5.5)
        self.assertEqual(lv['models'], own)
        self.assertEqual(runsettings.read_models(str(runsettings.DEFAULT_MODELS)),
                         dict(dict.fromkeys(preflight.MODEL_KEYS, 'claude-opus-5-5'), effort='high', review='claude-sonnet-5-5'))
        with mock.patch.object(runsettings, 'DEFAULT_MODELS', self.ctx.home / 'missing.yaml'):
            lv = live()
        self.assertEqual(lv['problems'][0], 'A live draft needs the file of approved models. Choose it in Set up, under Models file.')
        self.assertIn('claude command was not found', lv['problems'][1])
        self.assertEqual(lv['models'], {'file': str(self.ctx.home / 'missing.yaml'), 'default': True, 'ids': [], 'effort': effort.describe(None, 'unknown'),
                                        'review': None})
        fake = fake_claude(self.ctx.home)
        self.assertEqual(live(None, str(fake)), {'ready': True, 'problems': [], 'models': own})
        # Every session runs the check for missing information, so a live one needs its model pinned too.
        self.assertEqual(live('W0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\n', str(fake))['problems'],
                         ['The models file has no model for the check for missing information (a "review:" line; PRD Builder’s '
                          'own file pins claude-sonnet-5-5). A live session runs that check before every decision. Choose '
                          'another file in Set up, under Models file.'])
        self.assertEqual(len(live('W0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\nreview: rehearsal-replay\n', str(fake))['problems']), 1)
        pinned = 'W0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\nreview: m\n'
        self.assertIn('no approved model for W3, reader.', live(pinned.replace('W3: m', 'W3: model-pinned-at-gate-2')
                                                              .replace('reader: m', 'reader: reviewer-model'))['problems'][0])
        rehearsal = (support.SERVICE / 'rehearsal' / 'models.rehearsal.yaml').read_text()
        self.assertIn('W0, W1, W2, W3, W4, reader', live(rehearsal)['problems'][0])
        self.assertIn('Choose it again in Set up', live('- a list\n')['problems'][0])
        self.assertEqual(live(pinned, str(preflight.STUB))['problems'],
                         ['The claude command is set to the rehearsal stub, so a live draft cannot start.'])
        # A models file chosen in Settings overrides the default. It sets no effort, and Claude Code's setting is unknown here.
        self.assertEqual(live(pinned, str(fake)), {'ready': True, 'problems': [], 'models': {'file': str(self.ctx.home / 'models.yaml'), 'default': False, 'ids': ['m'], 'effort': effort.describe(None, 'unknown'), 'review': 'm'}})
        self.assertTrue(preflight.preflight(self.ctx)['ready']['live_run'])
        # Claude Code's own setting, when the file sets none, is named; an effort Claude Code does not know is refused (D41).
        with open(os.path.join(self.config, 'settings.json'), 'w') as f:
            json.dump({'modelSettings': {'m': {'effortLevel': 'xhigh'}}}, f)
        self.assertEqual(live(pinned, str(fake))['models']['effort'], effort.describe('xhigh', 'claude_code'))
        self.assertEqual(live('effort: high\n' + pinned, str(fake))['models']['effort'], effort.describe('high', 'models'))
        self.assertEqual(live('effort:\n' + pinned, str(fake))['problems'],
                         ['The models file has an effort line with no level. Set it to low, medium, high, xhigh or max, or '
                          'remove the line. Choose the file again in Set up, under Models file.'])
        bad = live('effort: turbo\n' + pinned, str(fake))
        self.assertEqual((bad['ready'], bad['models']['effort']), (False, effort.describe(None, 'unknown')))
        self.assertEqual(bad['problems'], ['The models file sets effort to “turbo”, which Claude Code does not know. Set it to '
                                           'low, medium, high, xhigh or max, or leave it out. Choose the file again in '
                                           'Set up, under Models file.'])
        if oscompat.WINDOWS:  # an npm install's claude.cmd would cut a stage's instructions at the first line break
            wrapper = self.ctx.home / 'claude.cmd'
            wrapper.write_text('@echo off\r\n', encoding='utf-8')
            self.assertIn('.cmd wrapper', live(pinned, str(wrapper))['problems'][0])

    def test_child_env_passes_the_proxy_and_certificate_settings(self):
        values = {k: 'value-of-' + k for k in preflight.PASS_THROUGH}
        with mock.patch.dict(os.environ, values):
            env = preflight.child_env(EXTRA='1')
            if oscompat.WINDOWS:  # one variable whatever its case: https_proxy is HTTPS_PROXY, as os.environ says
                values = {k: os.environ[k] for k in preflight.PASS_THROUGH}
        self.assertEqual({k: env[k.upper() if oscompat.WINDOWS else k] for k in preflight.PASS_THROUGH}, values)
        self.assertEqual(len(preflight.PASS_THROUGH), 11)
        self.assertEqual((env['EXTRA'], env['PYTHONDONTWRITEBYTECODE'], env['PYTHONUTF8']), ('1', '1', '1'))


if __name__ == '__main__':
    unittest.main()
