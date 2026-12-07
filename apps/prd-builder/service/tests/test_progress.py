"""Progress rows from a ledger, the plain stop reasons, and the careful readers for state.json and the ledger; and the
browser mock's copy of the rows (src/bridge/fixtures/stages.json, D44)."""
import importlib.util
import json
import os
import unittest

import yaml

import support
import pricing
import progress
import runwatch

MOCK_STAGES = support.SERVICE.parent / 'src' / 'bridge' / 'fixtures' / 'stages.json'
GENERATOR = support.SERVICE.parent / 'scripts' / 'make_mock_fixtures.py'


def led(*events, t=1000.0):
    out = []
    for i, (action, extra) in enumerate(events):
        out.append(dict({'ts': t + i, 'action': action}, **extra))
    return out


INTERVIEW = [('run_started', {}), ('stage_started', {'stage': 'INGEST'}), ('stage_completed', {'stage': 'INGEST'}),
             ('stage_completed', {'stage': 'W0', 'note': 'W0 packet assembled from the interview'}),
             ('stage_started', {'stage': 'W1'}), ('stage_result', {'stage': 'W1', 'cost_usd': 0.5, 'tokens_in': 10, 'tokens_out': 5}),
             ('stage_completed', {'stage': 'W1'})]


class ProgressTest(unittest.TestCase):
    def test_interview_rows_while_running(self):
        b = progress.board(led(*INTERVIEW), {}, 'interview', now=1010.0)
        states = [(r['key'], r['state']) for r in b['rows']]
        self.assertEqual(states, [('W0', 'done'), ('W1', 'done'), ('W2', 'waiting'), ('W3', 'waiting'), ('W4', 'waiting'),
                                  ('GATES', 'waiting'), ('READER', 'waiting'), ('VIEWS', 'waiting')])
        self.assertEqual(b['rows'][0]['label'], 'Intake record from the interview')
        self.assertEqual(b['rows'][0]['note'], 'Copied from the interview, not drafted')
        self.assertEqual(b['rows'][5]['label'], 'Quality gates (nine checks)')
        self.assertEqual(b['rows'][6]['label'], 'Reader test (fifteen questions)')
        self.assertEqual((b['elapsed_s'], b['cost_usd'], b['tokens']), (10.0, 0.5, 15))
        b = progress.board(led(*INTERVIEW + [('stage_started', {'stage': 'W2'})]), {}, 'interview', now=1012.5)
        self.assertEqual((b['rows'][2]['state'], b['rows'][2]['seconds']), ('running', 5.5))

    def test_document_door_has_a_reading_row_and_a_drafted_intake(self):
        ev = led(('stage_started', {'stage': 'INGEST'}), ('stage_completed', {'stage': 'INGEST'}), ('stage_started', {'stage': 'W0'}))
        rows = progress.board(ev, {}, 'spec', now=1005.0)['rows']
        self.assertEqual([(r['key'], r['state']) for r in rows[:3]], [('INGEST', 'done'), ('W0', 'running'), ('W1', 'waiting')])
        self.assertEqual(rows[1]['label'], 'Intake record, drafted from the documents')
        self.assertNotIn('note', rows[1])

    def test_stopped_at_the_gates(self):
        ev = led(*INTERVIEW + [(a, {'stage': s}) for s in ('W2', 'W3', 'W4') for a in ('stage_started', 'stage_completed')]
                 + [('gates_run', {'result': 'FAIL', 'pass_no': 0}), ('repair_result', {'stage': 'REPAIR1'}),
                    ('gates_run', {'result': 'FAIL', 'pass_no': 2}), ('run_stopped', {'reason': 'gates failed after two repair passes (R-04)'})])
        b = progress.board(ev, {'cost': {'tokens_in': 7, 'tokens_out': 3, 'cost_usd': 1.25}}, 'interview', 'stopped', end_ts=ev[-1]['ts'])
        g = b['rows'][5]
        self.assertEqual((g['state'], g['note']), ('failed', 'Still found problems after two self-repairs'))
        self.assertEqual([r['state'] for r in b['rows'][6:]], ['skipped', 'skipped'])
        self.assertEqual((b['cost_usd'], b['tokens']), (1.25, 10))

    def test_a_stop_between_two_steps_marks_the_step_it_belongs_to(self):
        """Review of D46: the reader test that records no result (or whose cost passes the ceiling) stops the run after its
        reader_test line, with no step unfinished; the reader test failed. A person or the watchdog stopping the run
        there stopped the summaries, which have no line of their own until they end."""
        passed = INTERVIEW + [(a, {'stage': s}) for s in ('W2', 'W3', 'W4') for a in ('stage_started', 'stage_completed')] \
            + [('gates_run', {'result': 'PASS', 'pass_no': 0}), ('reader_test', {'mode': 'claude-code', 'out': ''})]
        ev = led(*passed + [('run_stopped', {'reason': 'reader test did not record a result: …'})])
        rows = runwatch.stop_notes(progress.board(ev, {}, 'interview', 'stopped', end_ts=ev[-1]['ts'])['rows'], 'orchestrator', 'stopped')
        self.assertEqual([(r['key'], r['state']) for r in rows[5:]], [('GATES', 'done'), ('READER', 'failed'), ('VIEWS', 'skipped')])
        ev = led(*passed)
        for by, status, note in (('operator', 'stopped', runwatch.STOPPED_NOTE), ('watchdog', 'stopped', runwatch.STOPPED_NOTE),
                                 ('recovery', 'interrupted', runwatch.INTERRUPTED_NOTE)):
            rows = runwatch.stop_notes(progress.board(ev, {}, 'interview', status, end_ts=ev[-1]['ts'] + 5)['rows'], by, status)
            self.assertEqual([(r['key'], r['state']) for r in rows[5:]], [('GATES', 'done'), ('READER', 'done'), ('VIEWS', 'stopped')], by)
            self.assertEqual((rows[7]['note'], rows[7]['seconds']), (note, 5.0))
        # A step left unfinished is the one marked, as before; a finished run marks nothing.
        ev = led(*INTERVIEW + [('stage_started', {'stage': 'W2'}), ('run_stopped', {'reason': 'cost ceiling reached (R-12)'})])
        self.assertEqual([r['state'] for r in progress.board(ev, {}, 'interview', 'stopped', end_ts=ev[-1]['ts'])['rows'][1:4]],
                         ['done', 'failed', 'skipped'])
        done = led(*passed + [('views_generated', {'ok': True})])
        self.assertEqual({r['state'] for r in progress.board(done, {}, 'interview', 'complete', end_ts=done[-1]['ts'])['rows']}, {'done'})

    def test_the_status_object_says_who_ended_the_run(self):
        for by, status, who in (('operator', 'stopped', 'operator'), ('watchdog', 'stopped', 'watchdog'),
                                ('recovery', 'interrupted', 'interruption'), ('orchestrator', 'stopped', 'assembler'),
                                ('recovery', 'stopped', 'assembler')):
            self.assertEqual(runwatch.ended_by(by, status), who)

    def test_plain_reasons_carry_no_path_or_user_name(self):
        home = os.path.expanduser('~')
        raw = "stage W2 did not produce ['%s/Library/x/set/P_S1.md'] after retry (TERM-01)" % home
        self.assertEqual(progress.plain(raw), 'The draft stopped: a stage did not produce its document (stage W2; TERM-01).')
        self.assertEqual(progress.plain('gates failed after two repair passes (R-04)'),
                         'The draft stopped: the quality gates still found problems after two self-repairs (R-04).')
        odd = progress.plain('request lacks product in %s/request.yaml for %s' % (home, os.path.basename(home)))
        self.assertNotIn(home, odd)
        self.assertNotIn(os.path.basename(home), odd)
        self.assertTrue(odd.startswith('The draft stopped: request lacks product in …'))

    def test_half_written_state_keeps_the_last_good_copy(self):
        with support.TempHome() as d:
            p = str(d / 'state.json')
            with open(p, 'w') as f:
                json.dump({'status': 'ASSEMBLE'}, f)
            good = progress.read_state(p)
            with open(p, 'w') as f:
                f.write('{"status": "GAT')
            self.assertEqual(progress.read_state(p, good), {'status': 'ASSEMBLE'})
            os.remove(p)
            self.assertIsNone(progress.read_state(p))

    def test_ledger_tail_reads_only_whole_lines(self):
        with support.TempHome() as d:
            p = str(d / 'harness-actions.jsonl')
            t = progress.LedgerTail(p)
            self.assertEqual(t.poll(), 0)
            with open(p, 'wb') as f:
                f.write(b'{"ts": 1, "action": "run_started"}\nnot json\n{"ts": 2, "act')
            self.assertEqual(t.poll(), 1)
            with open(p, 'ab') as f:
                f.write(b'ion": "stage_started"}\n')
            self.assertEqual((t.poll(), [r['action'] for r in t.records]), (1, ['run_started', 'stage_started']))
            self.assertEqual(t.poll(), 0)



def spec_module():
    spec = importlib.util.spec_from_file_location('make_mock_fixtures', str(GENERATOR))
    gen = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gen)
    return gen


class MockStagesTest(unittest.TestCase):
    """The browser mock shows the sidecar's stages: stages.json is what progress.board and runwatch.stop_notes make now."""

    def test_the_mock_carries_these_stages(self):
        gen = spec_module()
        with open(str(MOCK_STAGES), encoding='utf-8') as f:
            self.assertEqual(json.load(f), gen.stages(), 'run scripts/make_mock_fixtures.py')

    def test_a_stage_a_person_or_the_watchdog_stopped_says_so(self):
        """D46: stopped by a person, the watchdog or an interruption is the neutral Stopped mark; failed is kept for a
        stage the Assembler stopped (the checks, a stage without its files, the cost ceiling, an error)."""
        rows = [{'key': 'W1', 'state': 'done'}, {'key': 'W2', 'state': 'failed'}, {'key': 'W3', 'state': 'skipped'}]
        marks = lambda by, status='stopped': runwatch.stop_notes([dict(r) for r in rows], by, status)
        self.assertEqual(marks('operator')[1], {'key': 'W2', 'state': 'stopped', 'note': runwatch.STOPPED_NOTE})
        self.assertEqual(marks('watchdog')[1], {'key': 'W2', 'state': 'stopped', 'note': 'Stopped before it finished'})
        self.assertEqual(marks('recovery', 'interrupted')[1], {'key': 'W2', 'state': 'stopped', 'note': 'Interrupted before it finished'})
        for by in ('orchestrator', 'recovery'):  # the Assembler stopped it: failed, the mark for a real failure
            self.assertEqual(marks(by)[1], {'key': 'W2', 'state': 'failed'})
        self.assertEqual([r['state'] for r in marks('operator')], ['done', 'stopped', 'skipped'])
        self.assertNotIn('note', marks('operator')[0])
        self.assertEqual(marks('operator', 'complete'), marks('operator'))  # a person's stop is never failed

    def test_the_mock_draws_a_stop_by_hand_neutral_and_failed_checks_failed(self):
        gen = spec_module()
        for door, rows in gen.stages().items():
            self.assertEqual([r['state'] for r in rows['stopped'] if r['state'] not in ('done', 'skipped')], ['stopped'], door)
            self.assertEqual([r['key'] for r in rows['gates_failed'] if r['state'] == 'failed'], ['GATES'], door)
            self.assertNotIn('stopped', [r['state'] for r in rows['gates_failed']], door)


class CostInDollarsTest(unittest.TestCase):
    """C-0088: dollars by stage and in total; tokens priced from the table only when the ledger has no figure."""

    TABLE = {'model-a': (2.0, 10.0)}

    def board(self, **result):
        ev = led(('stage_started', {'stage': 'W1'}), ('stage_result', dict({'stage': 'W1'}, **result)), ('stage_completed', {'stage': 'W1'}))
        return progress.board(ev, {}, 'interview', now=1010.0)

    def test_the_ledgers_own_dollars_come_first(self):
        b = self.board(cost_usd=0.5, tokens_in=1000000, tokens_out=0, model_id='model-a')
        self.assertEqual((b['cost_usd'], b['cost_known'], b['rows'][1]['cost_usd']), (0.5, True, 0.5))

    def test_tokens_are_priced_from_the_table_when_the_ledger_has_no_dollars(self):
        self.assertEqual(pricing.cost('model-a', 500000, 100000, self.TABLE), 2.0)

    def test_a_model_without_a_price_is_unavailable_and_warns_once(self):
        with self.assertLogs('prd-builder', 'WARNING') as logged:
            self.assertIsNone(pricing.cost('model-unpriced', 10, 10, self.TABLE))
            self.assertIsNone(pricing.cost('model-unpriced', 10, 10, self.TABLE))
        self.assertEqual(len(logged.records), 1)
        b = self.board(tokens_in=10, tokens_out=10, model_id='model-unpriced')
        self.assertFalse(b['cost_known'])

    def test_the_shipped_table_holds_the_confirmed_list_prices(self):
        # Anthropic's base list prices, read 2026-11-03 (B69). A change here is a decision, so it is pinned.
        self.assertEqual(pricing.load(), {'claude-opus-5-5': (4, 20), 'claude-sonnet-5-5': (2, 10)})
        with open(str(pricing.PRICES_FILE), encoding='utf-8') as f:
            self.assertEqual(yaml.safe_load(f)['as_of'], '2026-11-03')

    def test_the_shipped_prices_turn_tokens_into_dollars(self):
        table = pricing.load()
        self.assertEqual(pricing.cost('claude-opus-5-5', 1000000, 1000000, table), 24.0)
        self.assertEqual(pricing.cost('claude-sonnet-5-5', 500000, 100000, table), 2.0)


if __name__ == '__main__':
    unittest.main()
