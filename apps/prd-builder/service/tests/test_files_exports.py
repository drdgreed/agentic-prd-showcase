"""Files and exports on a finished rehearsal run; the shared copy on the same run marked live in the database."""
import datetime
import hashlib
import json
import os
import unittest
import warnings
import zipfile
from pathlib import Path
from unittest import mock

import support
import runsupport
from runsupport import ready_session, wait_end
import decision
import exports
import facts
import files
import oscompat
import paths
import protocol
import runs
import settings
import stops
from protocol import ServiceError

ROLES = {'Brief for the requester': 'requester', 'Decision memo': 'line_owner', 'Gates view': 'risk',
         'Gate report (every check in full)': 'risk', 'Catalog page': 'everyone'}


def sha(p):
    with open(p, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


class FinishedRun(unittest.TestCase):
    def setUp(self):
        self.ctx, self.events = runsupport.run_harness(self)
        self.sid = ready_session(self.ctx)
        runs.start(self.ctx, self.sid)
        self.assertEqual(wait_end(self.ctx, self.sid)['status'], 'complete')
        self.row = self.ctx.store.one('SELECT * FROM runs')
        self.rdir = self.ctx.session_dir(self.sid) / self.row['run_dir'] / self.row['run_id']

    def code(self, fn, *a, **kw):
        with self.assertRaises(ServiceError) as e:
            fn(self.ctx, self.sid, *a, **kw)
        return e.exception.code


class FilesTest(FinishedRun):
    def test_list_shape_roles_and_checks(self):
        fl = files.list_files(self.ctx, self.sid)
        self.assertEqual(sorted(fl), ['checks', 'decision', 'files', 'mode', 'owed', 'partial', 'reader_found', 'run_id', 'status', 'summary'])
        self.assertEqual((fl['mode'], fl['status'], fl['partial'], fl['decision']), ('rehearsal', 'complete', False, None))
        s = fl['summary']
        self.assertEqual((s['checks_passed'], s['checks_total'], s['reader_answered'], s['reader_total'], s['repairs'], s['cost_usd']),
                         (9, 9, 15, 15, 0, 0.0))
        self.assertIsInstance(s['minutes'], float)
        self.assertEqual([c['name'] for c in fl['checks']], facts.gates()['names'])
        self.assertEqual(fl['checks'][0], {'name': 'provenance', 'plain': 'Every line says where it came from', 'blocking': True,
                                           'pass': True, 'checked': fl['checks'][0]['checked'], 'findings': 0})
        self.assertTrue(all(c['plain'] != c['name'] for c in fl['checks']))
        by_name = {f['name']: f for f in fl['files']}
        for name, role in ROLES.items():
            self.assertEqual(by_name[name]['role'], role, name)
        tech = [f for f in fl['files'] if f['role'] == 'technical']
        self.assertEqual(len([f for f in tech if f['rel_path'].startswith('set/') and '_S' in f['rel_path']]), 6)
        self.assertEqual(by_name['Machine spec folder (M)']['kind'], 'dir')
        self.assertEqual({f['kind']: f['formats'] for f in fl['files']},
                         {'md': ['md', 'pdf', 'docx'], 'json': ['json'], 'dir': ['zip']})
        self.assertFalse(any(f['partial'] for f in fl['files']))
        intake = by_name['Intake record (W0 packet)']
        self.assertEqual((intake['role'], intake['personal'], intake['shareable'], intake['kind']), ('technical', True, False, 'md'))
        self.assertEqual([f['name'] for f in fl['files'] if f['personal']], ['Intake record (W0 packet)'])
        for f in fl['files']:
            self.assertRegex(f['id'], r'^[0-9a-f]{16}$')
            if f['kind'] != 'dir':
                self.assertEqual((f['sha256'], f['bytes']), (sha(str(self.rdir / f['rel_path'])), os.path.getsize(str(self.rdir / f['rel_path']))))
        self.assertEqual(fl['owed'], [])

    def test_read_and_path(self):
        by_name = {f['name']: f for f in files.list_files(self.ctx, self.sid)['files']}
        r = files.read(self.ctx, self.sid, by_name['Brief for the requester']['id'])
        self.assertEqual((r['kind'], r['truncated']), ('md', False))
        self.assertTrue(r['text'].startswith('# What you asked for'))
        views_art50 = 'You are reading material assembled by an AI system (the Assembler). Every decision it describes belongs to a named person.'
        self.assertEqual(r['notice'], views_art50)
        self.assertEqual(files.read(self.ctx, self.sid, by_name['PRD hub (H0–H14)']['id'])['notice'], views_art50)
        for other in ('Run summary', 'Gate report (every check in full)', 'Machine spec folder (M)'):
            self.assertNotIn('notice', files.read(self.ctx, self.sid, by_name[other]['id']), other)
        m = files.read(self.ctx, self.sid, by_name['Machine spec folder (M)']['id'])
        self.assertEqual(m['kind'], 'dir')
        self.assertIn('traceability.csv', m['text'])
        with mock.patch.object(files, 'READ_CAP', 100):
            self.assertTrue(files.read(self.ctx, self.sid, by_name['PRD hub (H0–H14)']['id'])['truncated'])
        # Whatever the file holds, the reply fits one protocol line: plain text is cut at READ_CAP bytes, and text
        # that grows as JSON (control characters, bytes that are not UTF-8) is cut further.
        hub = self.rdir / by_name['PRD hub (H0–H14)']['rel_path']
        for body in (b'# Hub\n' + b'x' * (700 * 1024), b'\x01' * (600 * 1024), b'\xff' * (600 * 1024), 'é'.encode() * 300000):
            hub.write_bytes(body)
            r = files.read(self.ctx, self.sid, by_name['PRD hub (H0–H14)']['id'])
            line = protocol._dump({'id': 99, 'result': r}).encode('utf-8')
            self.assertTrue(r['truncated'])
            self.assertLessEqual(len(line), protocol.MAX_LINE)
            self.assertLessEqual(len(r['text'].encode('utf-8')), files.READ_CAP * 3)
        hub.write_bytes(b'# Hub\n' + b'x' * 1000)
        self.assertEqual(files.read(self.ctx, self.sid, by_name['PRD hub (H0–H14)']['id'])['truncated'], False)
        self.assertEqual(files.fit_text(b'x' * files.READ_CAP), ('x' * files.READ_CAP, False))
        p = files.path(self.ctx, self.sid, by_name['Gate report (every check in full)']['id'])['path']
        self.assertTrue(os.path.isabs(p) and os.path.isfile(p) and p.startswith(str(self.ctx.session_dir(self.sid)) + os.sep))
        for bad in ('0' * 16, str(self.rdir / 'request.yaml'), '../request.yaml', None):
            self.assertEqual(self.code(files.read, bad), 'not_found')

    def test_owed_names_the_owner_the_set_gives(self):
        p = str(self.rdir / 'reader_test.json')
        with open(p, encoding='utf-8') as f:
            rt = json.load(f)
        for q in rt['questions']:
            if q['id'] in (1, 5, 12):
                q['verdict'] = 'uncertain'
            if q['id'] == 12:
                q['section'] = 'T9'
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(rt, f)
        owed = files.list_files(self.ctx, self.sid)['owed']
        self.assertEqual([o['owner'] for o in owed], ['AI Product Owner', 'Platform Engineering', 'To be named'])
        self.assertEqual(owed[1]['question'], 'What is it costing us per unit of work?')

    def test_reader_found_names_the_question_section_and_verdict_of_each_unanswered_one(self):
        p = str(self.rdir / 'reader_test.json')
        with open(p, encoding='utf-8') as f:
            rt = json.load(f)
        self.assertEqual(files.list_files(self.ctx, self.sid)['reader_found'], [])  # all answered: nothing to name
        for q in rt['questions']:
            if q['id'] == 9:
                q['verdict'], q['section'] = 'missing', 'S1.7/S1.5'
            if q['id'] == 4:
                q['verdict'] = 'uncertain'
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(rt, f)
        found = files.list_files(self.ctx, self.sid)['reader_found']
        self.assertEqual([(q['n'], q['verdict']) for q in found], [(4, 'uncertain'), (9, 'missing')])
        self.assertEqual(found[1]['section'], 'S1.7/S1.5')
        self.assertTrue(all(q['question'] for q in found))

    def test_reader_found_reads_the_record_before_a_repair_and_names_an_unknown_verdict(self):
        p = str(self.rdir / 'reader_test.json')
        with open(p, encoding='utf-8') as f:
            rt = json.load(f)
        for q in rt['questions']:
            if q['id'] == 3:
                q['verdict'] = 'perhaps'  # not a known verdict: it blocks, so it is named as unreadable
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(rt, f)
        self.assertEqual([(q['n'], q['verdict']) for q in files.list_files(self.ctx, self.sid)['reader_found']], [(3, 'unreadable')])
        # A repair moves the record aside while it works: a draft stopped then is read from the record before it.
        os.rename(p, str(self.rdir / 'reader_test_before.json'))
        self.assertEqual([(q['n'], q['verdict']) for q in files.list_files(self.ctx, self.sid)['reader_found']], [(3, 'unreadable')])

    def test_a_stopped_draft_lists_its_files_as_partial_and_a_running_one_none(self):
        self.ctx.store.execute("UPDATE runs SET status = 'stopped'")
        fl = files.list_files(self.ctx, self.sid)
        self.assertEqual((fl['status'], fl['partial']), ('stopped', True))
        self.assertTrue(fl['files'] and all(f['partial'] for f in fl['files']))
        self.assertEqual(self.code(exports.bundle), 'no_files')  # a partial set is never bundled or shared
        self.ctx.store.execute("UPDATE runs SET status = 'running', ended_at = NULL")
        self.assertEqual(self.code(files.list_files), 'no_files')


class RelativeLedgerTest(unittest.TestCase):
    def test_paths_relative_home_as_tilde_user_name_removed(self):
        with support.TempHome() as t:
            rdir, home, user = t / 'runs' / 'attempt-1' / 'r1', os.path.expanduser('~'), os.path.basename(os.path.expanduser('~'))
            os.makedirs(str(rdir))
            lines = [{'action': 'stage_result', 'output': str(rdir / 'set' / 'A_H_Hub.md'), 'prompt_bundle': str(rdir / 'W1_prompt.md'),
                      'nested': [{'cwd': str(rdir)}], 'n': 3},
                     {'action': 'run_stopped', 'reason': 'ingest failed: %s/Documents/brief.md not readable by %s' % (home, user)}]
            (rdir / exports.LEDGER).write_text('\n'.join(json.dumps(l) for l in lines) + '\nnot json: %s/x\n' % rdir)
            out = exports.relative_ledger(str(rdir / exports.LEDGER), rdir).decode('utf-8').splitlines()
        a, b = json.loads(out[0]), json.loads(out[1])
        self.assertEqual((a['output'], a['prompt_bundle'], a['nested'], a['n']), ('set/A_H_Hub.md', 'W1_prompt.md', [{'cwd': '.'}], 3))
        self.assertEqual(b['reason'], 'ingest failed: ~/Documents/brief.md not readable by …')
        self.assertEqual(out[2], 'not json: x')


class FailedDraftTest(unittest.TestCase):
    def test_gates_fail_lists_what_exists_with_the_failed_check(self):
        ctx, events = runsupport.run_harness(self, 'gates-fail')
        sid = ready_session(ctx)
        runs.start(ctx, sid)
        self.assertEqual(wait_end(ctx, sid)['status'], 'stopped')
        fl = files.list_files(ctx, sid)
        self.assertEqual((fl['status'], fl['partial'], fl['mode']), ('stopped', True, 'rehearsal'))
        failed = [c['plain'] for c in fl['checks'] if not c['pass']]
        self.assertEqual(failed, ['Every link opens'])
        by_name = {f['name']: f for f in fl['files']}
        self.assertNotIn('Decision memo', by_name)  # the views are never made after a stop
        report = files.read(ctx, sid, by_name['Gate report (every check in full)']['id'])
        self.assertIn('link_audit', report['text'])
        # D43: the run reached the quality gates and stopped there, so every file of the set was checked and the checks
        # found problems; the gate report and the run summary are each the whole record of a step: no state of their own.
        states = {f['name']: f.get('draft_state') for f in fl['files']}
        self.assertEqual((states.pop('Gate report (every check in full)'), states.pop('Run summary')), (None, None))
        self.assertTrue(states and set(states.values()) == {'checks_failed'}, states)
        plain = runs.status(ctx, sid)['stop_reason']['plain']
        self.assertEqual(plain, 'The draft stopped: the quality gates still found problems after two self-repairs (R-04). The '
                                'files it wrote so far are kept below, with what the quality checks found.')
        self.assertEqual(fl['summary']['checked_after_repairs'], 2)  # the last check came after both self-repairs


class DraftStatesTest(unittest.TestCase):
    """A stopped draft's files say what happened to each (D43), from the ledger's step ends and the files' times. The
    first case has the shape of the live run the watchdog stopped in W3 on 1 October: W1 and W2 finished; W3 had
    written three spokes and part of the machine spec folder (times in seconds from the start, as that run's)."""

    def setUp(self):
        self.ctx, self.events = runsupport.run_harness(self)
        self.sid = ready_session(self.ctx)
        self.t0 = 1790897954.0
        self.rdir = self.ctx.session_dir(self.sid) / 'runs' / 'attempt-1' / '20261001-163914-4ef7bd'
        os.makedirs(str(self.rdir / 'set'))
        self.ledger = []

    def line(self, at, action, **kw):
        self.ledger.append(dict({'ts': self.t0 + at, 'action': action}, **kw))

    def write(self, rel, at):
        p = self.rdir / rel
        os.makedirs(str(p.parent), exist_ok=True)
        p.write_text('# %s\n' % rel, encoding='utf-8')
        os.utime(str(p), (self.t0 + at, self.t0 + at))

    def stopped(self, by='watchdog', raw='watchdog idle: nothing new for 1200 s'):
        with open(str(self.rdir / 'harness-actions.jsonl'), 'w', encoding='utf-8') as f:
            f.write(''.join(json.dumps(r) + '\n' for r in self.ledger))
        self.ctx.store.execute("INSERT INTO runs (session_id, attempt, mode, run_dir, run_id, status, stopped_by, stop_reason, "
                               "started_at, ended_at, ceiling) VALUES (?, 1, 'rehearsal', 'runs/attempt-1', ?, 'stopped', ?, "
                               "?, '2026-10-01T16:39:14.000000Z', '2026-10-01T17:24:48.000000Z', 1500000)",
                               (self.sid, self.rdir.name, by, raw))
        return {f['name']: f.get('draft_state') for f in files.list_files(self.ctx, self.sid)['files']}

    def to_w3(self):
        for at, action, stage in ((0, 'stage_started', 'INGEST'), (0.05, 'stage_completed', 'INGEST'), (0.1, 'stage_completed', 'W0'),
                                  (0.1, 'stage_started', 'W1'), (698.1, 'stage_result', 'W1'), (698.2, 'stage_completed', 'W1'),
                                  (698.2, 'stage_started', 'W2'), (1534.2, 'stage_result', 'W2'), (1534.3, 'stage_completed', 'W2'),
                                  (1534.3, 'stage_started', 'W3')):
            self.line(at, action, stage=stage)
        for rel, at in (('set/P_W0_Packet.md', 0.08), ('set/P_H_Hub.md', 674), ('set/P_S3_Identity_Access_Security.md', 1383),
                        ('set/P_S4_Risk_Jurisdiction_Compliance.md', 1430), ('set/P_S1_Design_Record.md', 1513)):
            self.write(rel, at)

    def test_a_draft_stopped_mid_stage(self):
        self.to_w3()
        for rel, at in (('set/P_S2_Evaluation_Specification.md', 2517), ('set/P_S5_Operations.md', 2566),
                        ('set/P_S6_Iteration_Change_Record.md', 2595), ('set/P_M/specs/intake/spec.md', 2611),
                        ('set/P_M/specs/intake/das.yaml', 2793)):
            self.write(rel, at)
        self.assertEqual(self.stopped(), {
            'PRD hub (H0–H14)': 'drafted', 'Design record (S1)': 'drafted', 'Evaluation specification (S2)': 'cut_off',
            'Identity, access and security (S3)': 'drafted', 'Risk, jurisdiction and compliance (S4)': 'drafted',
            'Operations (S5)': 'cut_off', 'Iteration and change record (S6)': 'cut_off', 'Machine spec folder (M)': 'cut_off',
            'Intake record (W0 packet)': 'drafted'})
        self.assertTrue(runs.status(self.ctx, self.sid)['stop_reason']['plain'].endswith('kept below; none has been checked.'))

    def test_stopped_while_repairing_after_the_checks_found_problems(self):
        self.to_w3()
        for at, action, stage in ((1600, 'stage_result', 'W3'), (1600.1, 'stage_completed', 'W3'), (1700, 'stage_result', 'W4'),
                                  (1700.1, 'stage_completed', 'W4')):
            self.line(at, action, stage=stage)
        self.write('set/P_S2_Evaluation_Specification.md', 1590)
        self.write('set/P_Harness_Binding/binding.md', 1690)
        self.write('gate_report.json', 1700.5)
        self.line(1700.6, 'gates_run', result='FAIL', pass_no=0)
        self.write('set/P_H_Hub.md', 1750)  # the first repair rewrote the hub, and the checks ran again
        self.line(1760, 'repair_result', stage='REPAIR1')
        self.write('gate_report.json', 1761)
        self.line(1761.1, 'gates_run', result='FAIL', pass_no=1)
        self.write('set/P_S1_Design_Record.md', 1800)  # the second repair was rewriting S1 when the operator stopped it
        states = self.stopped('operator', 'stopped by the operator')
        self.assertEqual(files.list_files(self.ctx, self.sid)['summary']['checked_after_repairs'], 1)
        self.assertEqual({k: states[k] for k in ('PRD hub (H0–H14)', 'Evaluation specification (S2)', 'Harness binding',
                                                 'Design record (S1)', 'Gate report (every check in full)')},
                         {'PRD hub (H0–H14)': 'checks_failed', 'Evaluation specification (S2)': 'checks_failed',
                          'Harness binding': 'checks_failed', 'Design record (S1)': 'cut_off',
                          'Gate report (every check in full)': None})
        self.assertEqual(runs.status(self.ctx, self.sid)['stop_reason']['plain'],
                         'You stopped the draft. The files it wrote so far are kept below, with what the quality checks found.')

    def test_stopped_after_the_checks_passed_and_a_file_changed_after_the_last_check(self):
        self.to_w3()
        self.line(1600, 'stage_completed', stage='W3')
        self.line(1700, 'stage_completed', stage='W4')
        self.line(1701, 'gates_run', result='PASS', pass_no=0)
        self.write('set/P_S2_Evaluation_Specification.md', 1599)
        states = self.stopped()
        self.assertEqual((states['PRD hub (H0–H14)'], states['Evaluation specification (S2)']), ('checks_passed', 'checks_passed'))
        self.line(1720, 'repair_result', stage='REPAIR1')  # not a real order of steps: a file written after a check, by a step that ended
        self.write('set/P_S5_Operations.md', 1710)
        with open(str(self.rdir / 'harness-actions.jsonl'), 'w', encoding='utf-8') as f:
            f.write(''.join(json.dumps(r) + '\n' for r in self.ledger))
        self.assertEqual({f['name']: f.get('draft_state') for f in files.list_files(self.ctx, self.sid)['files']}['Operations (S5)'],
                         'drafted')

    def test_a_stage_that_returned_without_completing_is_cut_off_and_the_interview_record_is_the_requesters(self):
        # TERM-01: W2 returned (stage_result) without all its files, so it never completed; the route shows it failed.
        (self.rdir / 'state.json').write_text(json.dumps({'door': 'interview', 'status': 'ASSEMBLE'}))
        for at, action, stage in ((0.1, 'stage_completed', 'W0'), (0.1, 'stage_started', 'W1'), (698.1, 'stage_result', 'W1'),
                                  (698.2, 'stage_completed', 'W1'), (698.2, 'stage_started', 'W2'), (1534.2, 'stage_result', 'W2')):
            self.line(at, action, stage=stage)
        for rel, at in (('set/P_W0_Packet.md', 0.08), ('set/P_H_Hub.md', 674), ('set/P_S1_Design_Record.md', 1513)):
            self.write(rel, at)
        states = self.stopped('operator', 'stopped by the operator')
        self.assertEqual(states, {'PRD hub (H0–H14)': 'drafted', 'Design record (S1)': 'cut_off', 'Intake record (W0 packet)': 'from_interview'})
        self.assertIsNone(files.list_files(self.ctx, self.sid)['summary']['checked_after_repairs'])  # no check ran

    def test_a_stop_before_any_file_says_so(self):
        self.line(0, 'stage_started', stage='INGEST')
        self.stopped('operator', 'stopped by the operator')
        self.assertEqual(runs.status(self.ctx, self.sid)['stop_reason']['plain'], 'You stopped the draft. It had not written any '
                                                                                   'files yet.')

    def test_a_finished_draft_has_no_states(self):
        ctx, sid = self.ctx, ready_session(self.ctx, product='Finished Product')
        runs.start(ctx, sid)
        self.assertEqual(wait_end(ctx, sid)['status'], 'complete')
        self.assertFalse(any('draft_state' in f for f in files.list_files(ctx, sid)['files']))


class DecisionUnderTest(unittest.TestCase):
    def test_files_list_carries_the_decision_the_draft_ran_under(self):
        warnings.filterwarnings('ignore', category=ResourceWarning, module='asm_registrar')
        ctx, events = runsupport.run_harness(self)
        sid = ready_session(ctx, rehearsal=False)
        pv = decision.preview(ctx, sid, 'approved with conditions', instructor='B. Board-Member', approver='L. Line-Owner',
                              conditions='Pilot in the UK only')
        today = datetime.date.today().isoformat()
        rec = decision.record(ctx, sid, pv['instruction']['instruction_id'], board_ref='Email from the Board member', board_date=today)
        stops.advance(ctx, sid, 'draft')
        runs.start(ctx, sid, 'rehearsal')
        self.assertEqual(wait_end(ctx, sid)['status'], 'complete')
        d = files.list_files(ctx, sid)['decision']
        self.assertEqual(d, {'record_id': rec['record_id'], 'outcome': 'approved with conditions', 'status': 'WRITTEN',
                             'gate': 'Gate 0', 'recorded_at': d['recorded_at'], 'chain_ok': True, 'notify': [],
                             'conditions': 'Pilot in the UK only', 'decided_by': 'L. Line-Owner',
                             'instructed_by': 'B. Board-Member', 'instructor_role': 'AI Governance Board',
                             'on_list': 'no_list',  # B81: no approver list was set up when it was recorded
                             # B82: a real run keeps where the Board member's approval is, the day, and the request's fingerprint
                             'board_confirmed': True, 'board_ref': 'Email from the Board member', 'board_date': today,
                             'board_request_sha256': rec['board_request_sha256']})


class ExportsTest(FinishedRun):
    def names(self, path):
        with zipfile.ZipFile(path) as z:
            return z.namelist()

    def test_set_files_in_the_lists_order(self):
        r = exports.set_files(self.ctx, self.sid)
        names = [f['name'] for f in r['files']]
        self.assertTrue(r['rehearsal'])
        self.assertEqual(names[:2], ['Index of the set', 'PRD hub (H0–H14)'])
        spokes = [n for n in names if n.endswith(')') and n[-3:-1] in ('S1', 'S2', 'S3', 'S4', 'S5', 'S6')]
        self.assertEqual([n[-3:-1] for n in spokes], ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'])
        listed = [f['name'] for f in files.list_files(self.ctx, self.sid)['files']]
        self.assertEqual(names, [n for n in listed if n in names])  # the same order as the Files stop
        self.assertTrue(all(f['path'].endswith('.md') and os.path.isfile(f['path']) for f in r['files']))
        self.assertFalse([f for f in r['files'] if 'W0_Packet' in f['path'] or f['name'] == 'Machine spec folder (M)'])

    def test_set_files_empty_set(self):
        for p in (self.rdir / 'set').glob('*.md'):
            p.unlink()
        for p in (self.rdir / 'set').glob('*_Harness_Binding'):
            oscompat.rmtree(str(p))
        self.assertEqual(self.code(exports.set_files), 'no_set_files')

    def test_bundles(self):
        p = exports.bundle(self.ctx, self.sid, 'set')['path']
        self.assertTrue(os.path.basename(p).startswith('PRACTICE_RUN_Vendor_Invoice_Triage_set_'))
        self.assertEqual(os.path.dirname(p), str(self.ctx.session_dir(self.sid) / 'exports'))
        support.assert_mode(self, p, 0o600)
        n = self.names(p)
        self.assertEqual(n[0], 'PRACTICE_RUN.txt')
        self.assertTrue(all(x.startswith('set/') for x in n[1:]))
        self.assertIn('set/Vendor_Invoice_Triage_M/traceability.csv', n)
        self.assertNotIn('set/Vendor_Invoice_Triage_W0_Packet.md', n)
        self.assertIn('set/Vendor_Invoice_Triage_W0_Packet.md', self.names(exports.bundle(self.ctx, self.sid, 'set', include_intake=True)['path']))
        a = self.names(exports.bundle(self.ctx, self.sid, 'all')['path'])
        for want in ('views/brief.md', 'gate_report.json', 'reader_test.json', 'run_summary.md', 'set/Vendor_Invoice_Triage_H_Hub.md',
                     'set/Vendor_Invoice_Triage_M/specs/das.yaml'):
            self.assertIn(want, a)
        self.assertFalse([x for x in a if 'W0_Packet' in x or x.startswith(('w0/', 'ingest/')) or x.endswith(('request.yaml', '_prompt.md'))])
        self.assertEqual(self.ctx.store.events(self.sid)[-1]['kind'], 'export_bundled')
        self.assertEqual(self.code(exports.bundle, 'everything'), 'bad_value')
        # one row per export, never overwritten (A10): the set was bundled twice, all once
        rows = self.ctx.store.query("SELECT rel_path FROM files WHERE session_id = ? AND role = 'export' ORDER BY id", (self.sid,))
        stem = 'exports/PRACTICE_RUN_Vendor_Invoice_Triage_set_' + self.row['run_id']
        self.assertEqual([r['rel_path'] for r in rows][:2], [stem + '.zip', stem + '-2.zip'])
        self.assertEqual(len(rows), 3)
        self.assertEqual(len([e for e in self.ctx.store.events(self.sid) if e['kind'] == 'export_bundled']), 3)

    def test_share_is_refused_for_a_rehearsal(self):
        self.assertEqual(self.code(exports.share), 'rehearsal_not_shared')
        w = exports.share_preview(self.ctx, self.sid)['warnings']
        self.assertIn('This draft is a rehearsal: its content is canned, so it is never copied to the shared folder.', w)


class ShareTest(FinishedRun):
    def setUp(self):
        FinishedRun.setUp(self)
        self.ctx.store.execute("UPDATE runs SET mode = 'live'")  # a finished live run, built from a rehearsal
        self.ctx.store.execute('UPDATE sessions SET rehearsal = 0')
        self.shared = support.TempHome().__enter__()
        self.addCleanup(__import__('shutil').rmtree, str(self.shared), True)

    def test_allowlist_manifest_no_overwrite(self):
        # The Assembler writes requester_answers.md on the spec door when no source holds the requester's answers (PRD
        # Builder's combined door marks its answers file instead): it quotes the requester, so it is never shared.
        (self.rdir / 'requester_answers.md').write_text("# The requester's own answers (unverified)\n", encoding='utf-8')
        self.assertEqual(self.code(exports.share), 'no_shared_folder')
        settings.set_value(self.ctx, 'shared_folder', str(self.shared))
        out = exports.share(self.ctx, self.sid)
        dest = self.shared / 'PRD Builder' / 'Vendor_Invoice_Triage' / self.row['run_id']
        self.assertEqual(out['dest'], str(dest.resolve()))
        got = sorted(paths.rel(os.path.join(d, f), dest) for d, _, fs in os.walk(str(dest)) for f in fs)  # '/' on Windows too
        self.assertIn('MANIFEST.json', got)
        for want in ('views/brief.md', 'views/gates_view.md', 'gate_report.json', 'reader_test.json', 'reader_answers.md',
                     'run_summary.md', 'harness-actions.jsonl', 'cost-ledger.jsonl', 'set/Vendor_Invoice_Triage_H_Hub.md',
                     'set/Vendor_Invoice_Triage_M/traceability.csv', 'sufficiency.json'):
            self.assertIn(want, got)
        # Never: the intake record, the working files, and followups.md, which quotes the requester's answers to the
        # follow-up questions (change sufficiency-threshold; the session's review/ folder is not in the run at all).
        self.assertFalse([g for g in got if 'W0_Packet' in g or g.startswith(('w0/', 'ingest/', 'inputs/', 'review')) or
                          g.endswith(('request.yaml', '_prompt.md', 'state.json', '.log', 'followups.md', 'requester_answers.md'))])
        self.assertTrue((self.rdir / 'followups.md').is_file())  # the run had follow-ups, so this is a real exclusion
        self.assertEqual(out['count'], len(got) - 1)
        self.assertEqual(out['excluded'], ['The intake record (it quotes the requester)', 'The request given to the Assembler',
                                           "The interview's working files",
                                           'The follow-up questions and their answers (they quote the requester)',
                                           "The requester's own answers (they quote the requester)",
                                           'The prompt bundles (they hold whole sources)', "The run's state file", "The run's log"])
        man = json.loads((dest / 'MANIFEST.json').read_text())
        self.assertEqual((man['mode'], man['intake_included'], len(man['files'])), ('live', False, out['count']))
        for e in man['files']:
            self.assertEqual(e['sha256'], sha(str(dest / e['path'])))
        self.assertFalse(os.path.exists(str(dest) + '.partial'))
        before = (dest / 'MANIFEST.json').read_bytes()
        self.assertEqual(self.code(exports.share, include_intake=True), 'already_shared')
        self.assertEqual((dest / 'MANIFEST.json').read_bytes(), before)
        ev = [e for e in self.ctx.store.events(self.sid) if e['kind'] == 'shared_copy_made']
        self.assertEqual(len(ev), 1)
        self.assertNotIn(str(self.shared), json.dumps(ev[0]['payload']))
        self.assertEqual(self.ctx.store.one('SELECT files FROM shared_copies')['files'], out['count'])

    def test_share_preview_lists_what_the_copy_holds(self):
        pv = exports.share_preview(self.ctx, self.sid)
        for name in ('Brief for the requester', 'Gates view', 'PRD hub (H0–H14)', 'Machine spec folder (M)',
                     "The run's action log (paths relative to the run folder)", "The run's cost log",
                     'The information threshold check (which questions were covered; no answers)'):
            self.assertIn(name, pv['include'])
        self.assertNotIn('Intake record (W0 packet)', pv['include'])
        self.assertEqual(pv['warnings'], ["The set is drafted from the requester's words, so it may quote them.",
                                          'No shared folder is chosen yet. Choose it in Set up first.'])
        settings.set_value(self.ctx, 'shared_folder', str(self.shared))
        with_intake = exports.share_preview(self.ctx, self.sid, include_intake=True)
        self.assertIn('Intake record (W0 packet)', with_intake['include'])
        self.assertIn('names the requester', with_intake['warnings'][1])
        self.assertNotIn('The intake record (it quotes the requester)', with_intake['exclude'])
        out = exports.share(self.ctx, self.sid)
        self.assertEqual(pv['exclude'], out['excluded'])  # the preview says what the copy does
        self.assertEqual(self.ctx.store.one("SELECT COUNT(*) AS n FROM shared_copies")['n'], 1)
        self.assertEqual(self.code(exports.share_preview, include_intake='yes'), 'bad_value')

    def test_the_shared_action_log_has_no_absolute_path_and_no_user_name(self):
        settings.set_value(self.ctx, 'shared_folder', str(self.shared))
        dest = Path(exports.share(self.ctx, self.sid)['dest'])
        original = (self.rdir / 'harness-actions.jsonl').read_text(encoding='utf-8')
        self.assertIn(json.dumps(str(self.rdir))[1:-1], original)  # the orchestrator writes absolute paths (stage_result output, prompt_bundle)
        copy = (dest / 'harness-actions.jsonl').read_text(encoding='utf-8')
        home, user = os.path.expanduser('~'), os.path.basename(os.path.expanduser('~'))
        for bad in (str(self.rdir), home, os.sep + user + os.sep):
            for form in {bad, json.dumps(bad)[1:-1]}:  # as written, and as JSON writes it (Windows doubles '\\')
                self.assertNotIn(form, copy)
        records = [json.loads(l) for l in copy.splitlines()]
        self.assertEqual(len(records), len(original.splitlines()))
        bundles = [r['prompt_bundle'] for r in records if 'prompt_bundle' in r]
        self.assertTrue(bundles and all(not b.startswith('/') and not os.path.isabs(b) for b in bundles), bundles)
        man = json.loads((dest / 'MANIFEST.json').read_text())
        self.assertEqual(man['notes'], [exports.LEDGER_NOTE, exports.CLEANED_NOTE % exports.home_as()])
        entry = next(e for e in man['files'] if e['path'] == 'harness-actions.jsonl')
        self.assertEqual(entry['sha256'], sha(str(dest / 'harness-actions.jsonl')))

    def test_the_run_summary_and_gate_report_are_shared_without_the_home_folder(self):
        """A TERM-01 stop lists absolute paths in run_summary.md's Reason, and gates.py writes the set's absolute path into
        gate_report.json: their shared copies say them relative to the run folder, or from ~ (%USERPROFILE% on Windows),
        with no user name; the originals in the run folder are as the Assembler wrote them."""
        home, user = os.path.expanduser('~'), os.path.basename(os.path.expanduser('~'))
        outside = os.path.join(home, 'Documents', 'notes.md')
        summary = self.rdir / 'run_summary.md'
        summary.write_text(summary.read_text(encoding='utf-8') + '\nReason: stage W2 did not produce [%r, %r] after retry (TERM-01)\n'
                           % (str(self.rdir / 'set' / 'X_S2_Evaluation.md'), outside), encoding='utf-8')
        report = json.loads((self.rdir / 'gate_report.json').read_text(encoding='utf-8'))
        self.assertEqual(os.path.realpath(report['set']), os.path.realpath(str(self.rdir / 'set')))  # as gates.py writes it
        report['note'] = 'see ' + outside
        (self.rdir / 'gate_report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
        before = {n: (self.rdir / n).read_bytes() for n in exports.CLEANED}
        settings.set_value(self.ctx, 'shared_folder', str(self.shared))
        dest = Path(exports.share(self.ctx, self.sid)['dest'])
        for n in exports.CLEANED:
            copy = (dest / n).read_text(encoding='utf-8')
            for bad in (str(self.rdir), os.path.realpath(str(self.rdir)), home, os.sep + user + os.sep):
                for form in {bad, json.dumps(bad)[1:-1], repr(bad)[1:-1]}:  # as written, as JSON and as Python write it
                    self.assertNotIn(form, copy, n)
            self.assertEqual((self.rdir / n).read_bytes(), before[n], n)  # the original is kept as it was
        shown = exports.home_as()
        copy = json.loads((dest / 'gate_report.json').read_text(encoding='utf-8'))
        self.assertEqual((copy['set'], copy['note']), ('set', 'see ' + os.path.join(shown, 'Documents', 'notes.md')))
        self.assertIn("'set%sX_S2_Evaluation.md'" % ('\\\\' if os.sep == '\\' else '/'), (dest / 'run_summary.md').read_text(encoding='utf-8'))
        man = json.loads((dest / 'MANIFEST.json').read_text())
        for n in exports.CLEANED:
            self.assertEqual(next(e for e in man['files'] if e['path'] == n)['sha256'], sha(str(dest / n)))

    def test_a_windows_path_as_pythons_repr_writes_it_is_cleaned_too(self):
        """On Windows a TERM-01 reason quotes its list of paths as Python's repr writes them, every backslash doubled; the
        cleaning matches that form as well (exports.forms), on any computer."""
        self.assertEqual(exports.forms('C:\\Users\\dana'), ['C:\\\\Users\\\\dana', 'C:\\Users\\dana'])
        clean = exports.cleaner(Path('C:\\Users\\dana\\run'))
        self.assertEqual(clean("Reason: did not produce ['C:\\\\Users\\\\dana\\\\run\\\\set\\\\X.md'] (TERM-01)"),
                         "Reason: did not produce ['set\\\\X.md'] (TERM-01)")
        self.assertEqual(clean('C:\\Users\\dana\\run\\set\\X.md'), 'set/X.md' if os.sep == '\\' else 'set\\X.md')
        # Real Windows paths, as the run's records may write them: slashes, mixed separators, another case, the drive
        # letter in lower case; JSON's escaped form; a folder that only starts like the run folder is left alone.
        for text, want in (('see C:/Users/dana/run/set/X.md', 'see set/X.md'), ('see c:\\users\\DANA\\Run/set\\X.md', 'see set\\X.md'),
                           ('"C:\\\\Users\\\\dana\\\\run\\\\set\\\\X.md"', '"set\\\\X.md"'),
                           ('C:\\Users\\dana\\run2\\x', 'C:\\Users\\dana\\run2\\x'), ('in C:\\Users\\dana\\run.', 'in ..')):
            self.assertEqual(clean(text), want, text)
        # As on Windows: a value that is a path in the run folder is given with slashes, whatever separators it had.
        with mock.patch.object(exports.oscompat, 'WINDOWS', True):
            win = exports.cleaner(Path('C:\\Users\\dana\\run'))
            self.assertEqual([win(v) for v in ('C:\\Users\\dana\\run\\set\\X.md', 'c:/users/dana/RUN/set/X.md', 'C:\\Users\\dana\\run\\set')],
                             ['set/X.md', 'set/X.md', 'set'])

    def test_intake_on_request_and_the_partial_folder(self):
        settings.set_value(self.ctx, 'shared_folder', str(self.shared))
        dest = self.shared / 'PRD Builder' / 'Vendor_Invoice_Triage' / self.row['run_id']
        with mock.patch.object(exports, '_copy', side_effect=OSError('disk full')):
            with self.assertRaises(OSError):
                exports.share(self.ctx, self.sid)
        self.assertFalse(dest.exists() or os.path.exists(str(dest) + '.partial'))
        stale = dest.with_name(self.row['run_id'] + '.partial')
        os.makedirs(str(stale / 'junk'))
        out = exports.share(self.ctx, self.sid, include_intake=True)
        self.assertTrue((dest / 'set' / 'Vendor_Invoice_Triage_W0_Packet.md').is_file())
        self.assertFalse((dest / 'junk').exists() or stale.exists())
        self.assertTrue(json.loads((dest / 'MANIFEST.json').read_text())['intake_included'])
        self.assertNotIn('The intake record (it quotes the requester)', out['excluded'])


if __name__ == '__main__':
    unittest.main()


class VanishedFileTest(unittest.TestCase):
    """A file can disappear between being listed and being read (a session deleted as its draft ends, a test's
    clean-up): the listing leaves it out instead of failing the whole record of the run's outputs."""

    def test_a_file_gone_since_it_was_listed_is_left_out(self):
        import tempfile, pathlib
        import files
        with tempfile.TemporaryDirectory() as d:
            rdir = pathlib.Path(d)
            (rdir / 'views').mkdir()
            (rdir / 'views' / 'brief.md').write_text('# Brief\n', encoding='utf-8')
            (rdir / 'gate_report.json').write_text('{}', encoding='utf-8')
            real = files.digest

            def gone(p, root):
                if str(p).endswith('gate_report.json'):
                    raise FileNotFoundError(p)
                return real(p, root)
            with mock.patch.object(files, 'digest', side_effect=gone):
                listed = [e['rel_path'] for e in files.catalogue(rdir, 'run')]
                out = [rel for rel, _, _, _ in files.outputs(rdir, 'run')]
            self.assertEqual(listed, ['views/brief.md'])
            self.assertEqual(out, ['views/brief.md'])
