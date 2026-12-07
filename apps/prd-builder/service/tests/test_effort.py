"""Effort (D41): the level a models file sets, Claude Code's own setting when it sets none, the one table of expected time
and cost, and the refusals of a level Claude Code does not know. Claude Code's folder is always a temporary one here."""
import importlib.util
import json
import os
import shutil
import tempfile
import unittest
from unittest import mock

import support
import agents
import effort
import runsettings
import settings
from protocol import ServiceError

MOCK_TABLE = support.SERVICE.parent / 'src' / 'bridge' / 'fixtures' / 'effort.json'


class ClaudeConfig:
    """A temporary CLAUDE_CONFIG_DIR, with a settings.json when one is given."""

    def __init__(self, testcase, data=None, raw=None):
        self.path = tempfile.mkdtemp(prefix='prd-builder-claude-')
        testcase.addCleanup(shutil.rmtree, self.path, True)
        if data is not None or raw is not None:
            with open(os.path.join(self.path, 'settings.json'), 'w', encoding='utf-8') as f:
                f.write(raw if raw is not None else json.dumps(data))
        p = mock.patch.dict(os.environ, {'CLAUDE_CONFIG_DIR': self.path})
        p.start()
        testcase.addCleanup(p.stop)
        os.environ.pop(effort.ENV, None)  # put back with the rest of the environment by p.stop


class EffortTest(unittest.TestCase):
    def test_the_level_a_models_file_sets(self):
        for level in effort.LEVELS:
            self.assertEqual(effort.of_models({'effort': level, 'W1': 'm'}), level)
        self.assertIsNone(effort.of_models({'W1': 'm'}))  # no effort line: not set
        for empty in (None, '', '   '):  # `effort:`, `effort: ~`, `effort: ''`: refused, as the Assembler refuses them
            with self.assertRaises(effort.BadEffort) as e:
                effort.of_models({'effort': empty})
            self.assertEqual(str(e.exception), 'The models file has an effort line with no level. Set it to low, medium, '
                                               'high, xhigh or max, or remove the line.')
        for bad, shown in (('extreme', '“extreme”'), ('Medium', '“Medium”'), (3, 'a value'), (['high'], 'a value'),
                           ('x' * 40, 'a value')):
            with self.assertRaises(effort.BadEffort) as e:
                effort.of_models({'effort': bad})
            self.assertEqual(str(e.exception), 'The models file sets effort to %s, which Claude Code does not know. Set it to '
                                               'low, medium, high, xhigh or max, or leave it out.' % shown)

    def test_claude_codes_own_setting_is_read_only_from_its_settings_file(self):
        ClaudeConfig(self, {'model': 'opus', 'modelSettings': {'claude-opus-5-5': {'effortLevel': 'xhigh'}}, 'effortLevel': 'low'})
        self.assertEqual(effort.claude_code_level(['claude-opus-5-5']), 'xhigh')  # the model's own setting first
        self.assertEqual(effort.claude_code_level(['another-model']), 'low')  # else the top-level one
        self.assertEqual(effort.claude_code_level(['another-model', 'claude-opus-5-5']), 'xhigh')  # the highest
        self.assertIsNone(effort.claude_code_level([]))
        ClaudeConfig(self, {'modelSettings': {'claude-opus-5-5': {'effortLevel': 'xhigh'}}})
        self.assertIsNone(effort.claude_code_level(['claude-opus-5-5', 'another-model']))  # one model's level is not known
        for raw in ('{not json', '[]', json.dumps({'effortLevel': 'turbo'})):
            ClaudeConfig(self, raw=raw)
            self.assertIsNone(effort.claude_code_level(['claude-opus-5-5']))
        ClaudeConfig(self)  # no settings file at all
        self.assertIsNone(effort.claude_code_level(['claude-opus-5-5']))

    def test_claude_code_effort_level_in_the_environment_outranks_the_settings_file(self):
        ClaudeConfig(self, {'modelSettings': {'claude-opus-5-5': {'effortLevel': 'xhigh'}}})
        for env, level in (('high', 'high'), ('turbo', None), ('', 'xhigh'), ('  ', 'xhigh')):
            with mock.patch.dict(os.environ, {effort.ENV: env}):
                self.assertEqual(effort.claude_code_level(['claude-opus-5-5']), level, env)
        with mock.patch.dict(os.environ, {effort.ENV: 'low'}):
            self.assertEqual(effort.for_models({}, ['claude-opus-5-5'])['level'], 'low')
            self.assertEqual(effort.for_models({'effort': 'medium'}, ['claude-opus-5-5'])['level'], 'medium')  # the file's own

    def test_for_models_says_where_the_level_came_from_and_what_to_expect(self):
        ClaudeConfig(self, {'modelSettings': {'m': {'effortLevel': 'xhigh'}}})
        self.assertEqual(effort.for_models({'effort': 'medium'}, ['m']),
                         {'level': 'medium', 'from': 'models', 'expected': {'minutes': 20, 'minutes_to': 22, 'cost': 'about $6–7', 'cost_usd': 7, 'estimated': False,
                                                                            'basis': 'measured twice on the interview door, 27 September and 3 October'},
                          'check': {'seconds': 15, 'cost': 'about 4 cents', 'basis': 'measured once on the interview door, 3 October', 'estimated': False},
                          'documents': {'level': 'medium', 'minutes': 45.5, 'cost_usd': 17.31, 'quote': 'can take about twice as long and cost $20 or more',
                                       'quote_usd': 20, 'finished': False,
                                       'basis': 'one measured run: 45.5 minutes and $17.31 at medium effort, which stopped before it finished; not measured at high effort'}})
        self.assertEqual(effort.for_models({}, ['m']),
                         {'level': 'xhigh', 'from': 'claude_code', 'expected': {'minutes': 70, 'cost': 'about $19', 'cost_usd': 19, 'estimated': True,
                                                                                'basis': 'estimated from one run on the interview door, 1 October'},
                          'check': None, 'documents': {'level': 'medium', 'minutes': 45.5, 'cost_usd': 17.31, 'quote': 'can take about twice as long and cost $20 or more',
                                       'quote_usd': 20, 'finished': False,
                                       'basis': 'one measured run: 45.5 minutes and $17.31 at medium effort, which stopped before it finished; not measured at high effort'}})
        # B78: high has no row (nothing measured at it); the documents figure is one run, at medium, whatever the level.
        high = effort.for_models({'effort': 'high'}, ['m'])
        self.assertEqual((high['level'], high['from'], high['expected'], high['check']), ('high', 'models', None, None))
        self.assertEqual(high['documents']['quote_usd'], 20)
        self.assertEqual(effort.for_models({}, ['other']), {'level': None, 'from': 'unknown', 'expected': None, 'check': None})
        with self.assertRaises(effort.BadEffort):
            effort.for_models({'effort': 'turbo'}, ['m'])

    def test_the_levels_are_the_assemblers(self):
        # stage_runner.EFFORTS, the levels the orchestrator accepts and passes as --effort, loaded by path as agents.py does.
        spec = importlib.util.spec_from_file_location('asm_stage_runner_effort', str(agents.script_path('stage_runner')))
        runner = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(runner)
        self.assertEqual(effort.LEVELS, tuple(runner.EFFORTS))

    def test_the_limits_follow_the_effort_and_an_unpinned_one_gets_at_least_the_unknown_limits(self):
        self.assertEqual([effort.total_limit_s(level) // 60 for level in effort.LEVELS], [45, 60, 90, 150, 180])
        self.assertEqual([effort.idle_limit_s(level) // 60 for level in effort.LEVELS], [20, 20, 25, 30, 40])
        self.assertEqual((effort.total_limit_s(None, 'unknown') // 60, effort.idle_limit_s(None, 'unknown') // 60), (150, 30))
        # Claude Code's own setting is not a pin: at least the limits for an effort not known
        self.assertEqual((effort.total_limit_s('medium', 'claude_code') // 60, effort.idle_limit_s('medium', 'claude_code') // 60), (150, 30))
        self.assertEqual((effort.total_limit_s('max', 'claude_code') // 60, effort.idle_limit_s('max', 'claude_code') // 60), (180, 40))

    def test_a_saved_max_is_not_claude_codes_own_level(self):
        # Claude Code 2.1.286 saves only low to xhigh, and reads a saved max as no setting; the variable may say max.
        ClaudeConfig(self, {'modelSettings': {'m': {'effortLevel': 'max'}}})
        self.assertIsNone(effort.claude_code_level(['m']))
        with mock.patch.dict(os.environ, {effort.ENV: 'max'}):
            self.assertEqual(effort.claude_code_level(['m']), 'max')

    def test_an_assembler_without_the_pin_passes_no_effort(self):
        self.assertTrue(effort.assembler_passes_effort())  # this checkout's
        ClaudeConfig(self, {'modelSettings': {'m': {'effortLevel': 'xhigh'}}})
        with mock.patch.object(effort, 'assembler_passes_effort', return_value=False):
            self.assertEqual(effort.for_models({'effort': 'medium'}, ['m']), dict(effort.describe('xhigh', 'claude_code'), ignored='medium'))
            self.assertEqual(effort.for_models({}, ['m']), effort.describe('xhigh', 'claude_code'))  # nothing to ignore

    def test_the_mock_carries_this_table(self):
        with open(str(MOCK_TABLE), encoding='utf-8') as f:
            self.assertEqual(json.load(f), effort.table(), 'run scripts/make_mock_fixtures.py')

    def test_documents_quote_is_one_measured_run_never_a_row_for_each_level(self):
        d = effort.DOCUMENTS
        self.assertEqual((d['minutes'], d['cost_usd'], d['level'], d['finished']), (45.5, 17.31, 'medium', False))
        self.assertIn('$20 or more', d['quote'])  # a floor: the run stopped before it finished
        self.assertIn('not measured at high effort', d['basis'])
        self.assertIn('stopped', d['basis'])
        self.assertTrue(all('documents' in effort.describe(l, 'models') for l in effort.LEVELS))
        self.assertNotIn('documents', effort.describe(None, 'unknown'))  # no level, nothing to say it of

    def test_every_measured_row_names_the_most_it_costs_in_dollars(self):
        # The confirm screen compares it with the spending cap; a row without it would never warn.
        self.assertEqual({k: v['cost_usd'] for k, v in effort.EXPECTED.items()}, {'medium': 7, 'xhigh': 19})
        self.assertNotIn('high', effort.EXPECTED)  # B78: not measured at high

    def test_the_default_models_file_pins_high_and_the_rehearsal_file_medium(self):
        self.assertEqual(effort.of_models(runsettings.read_models(str(runsettings.DEFAULT_MODELS))), 'high')
        self.assertEqual(effort.of_models(runsettings.read_models(str(support.SERVICE / 'rehearsal' / 'models.rehearsal.yaml'))), 'medium')


class ChooseModelsFileTest(unittest.TestCase):
    def test_a_file_with_an_effort_claude_code_does_not_know_is_refused_when_chosen(self):
        import runsupport
        home = support.TempHome()
        ctx = support.make_context(home.__enter__())
        self.addCleanup(home.__exit__)
        self.addCleanup(ctx.close)
        runsupport.with_run_keys(self)
        p = ctx.home / 'models.yaml'
        p.write_text('effort: turbo\nW0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\n')
        with self.assertRaises(ServiceError) as e:
            settings.set_value(ctx, 'models_file', str(p))
        self.assertEqual((e.exception.code, e.exception.message),
                         ('bad_setting', 'The models file sets effort to “turbo”, which Claude Code does not know. Set it to '
                                         'low, medium, high, xhigh or max, or leave it out. Nothing was saved.'))
        self.assertEqual(ctx.store.get_setting('models_file', ''), '')
        for empty in ('effort:\n', 'effort: ~\n', "effort: ''\n"):
            p.write_text(empty + 'W0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\n')
            with self.assertRaises(ServiceError) as e:
                settings.set_value(ctx, 'models_file', str(p))
            self.assertEqual(e.exception.message, 'The models file has an effort line with no level. Set it to low, medium, '
                                                  'high, xhigh or max, or remove the line. Nothing was saved.')
        p.write_text('effort: xhigh\nW0: m\nW1: m\nW2: m\nW3: m\nW4: m\nreader: m\n')
        self.assertEqual(settings.set_value(ctx, 'models_file', str(p))['models_file'], os.path.realpath(str(p)))


if __name__ == '__main__':
    unittest.main()
