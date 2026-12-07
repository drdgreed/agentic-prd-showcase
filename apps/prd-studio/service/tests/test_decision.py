import datetime
import os
import subprocess
import sys
import unittest
import warnings

import support
import adapter
import agents
import decision
import preflight
import sessions
import stops
from protocol import ServiceError
from test_sessions import new_session

BOARD_MEMBER, APPROVER = 'B. Board-Member', 'L. Line-Owner'


to_decision = support.to_decision  # Brief, the check for missing information, its follow-ups answered, Decision


class DecisionTest(unittest.TestCase):
    def setUp(self):
        # registrar.py reads with open(...).read() and never closes (lines 44, 105, 181, 186, 273); not ours to change.
        warnings.filterwarnings('ignore', category=ResourceWarning, module='asm_registrar')
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        f = support.requester_fixture('complete')
        self.s = new_session(self.ctx, product=f['product'], requester=f['requester'])
        self.sid = self.s['session_id']
        for q, text in f['answers'].items():
            sessions.save_answer(self.ctx, self.sid, q, text)
        to_decision(self.ctx, self.sid)

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def decide(self, outcome, **kw):
        kw.setdefault('instructor', BOARD_MEMBER)
        pv = decision.preview(self.ctx, self.sid, outcome, **kw)
        return pv, decision.record(self.ctx, self.sid, pv['instruction']['instruction_id'])

    def kinds(self):
        return [e['kind'] for e in sessions.events(self.ctx, self.sid)['events']]

    def test_approved_exact_instruction_receipt_and_record(self):
        self.assertIsNone(os.environ.get('HARNESS_TRACE_ID'))
        pv, r = self.decide('approved', approver=APPROVER)
        inst = pv['instruction']
        self.assertRegex(inst['instruction_id'], r'^PRDS-%s-[0-9a-f]{12}$' % self.sid[:8])
        self.assertEqual({k: v for k, v in inst.items() if k != 'instruction_id'}, {
            'instructor_id': BOARD_MEMBER, 'instructor_role': 'AI Governance Board', 'record_type': 'GATE',
            'product_id': 'Vendor_Invoice_Triage_' + self.sid[:6], 'payload': {'gate': 'Gate 0', 'outcome': 'approved',
            'date': datetime.date.today().isoformat(), 'packet_sha256': adapter.packet(self.ctx, self.sid)['sha256'],
            'approver': APPROVER}})
        self.assertEqual(pv['decides_on'], 'the W0 packet')
        self.assertEqual((r['status'], r['diff'], r['verify']), ('WRITTEN', {}, {'ok': True, 'problems': []}))
        self.assertEqual((r['record']['payload'], r['record']['trace_id']), (inst['payload'], self.s['trace_id']))
        self.assertIsNone(os.environ.get('HARNESS_TRACE_ID'))  # restored after the call
        self.assertEqual(r['store'], str(self.ctx.home / 'registrar'))
        support.assert_mode(self, r['store'], 0o700)
        self.assertEqual((r['decided_by'], r['instructed_by'], r['instructor_role'], r['notify']),
                         (APPROVER, BOARD_MEMBER, 'AI Governance Board', []))
        ev = sessions.events(self.ctx, self.sid)['events'][-1]
        self.assertEqual(ev['payload'], {'record_id': r['record_id'], 'instruction_id': inst['instruction_id'], 'outcome': 'approved',
                                         'gate': 'Gate 0', 'status': 'WRITTEN', 'verify_ok': True, 'packet_sha256': inst['payload']['packet_sha256'],
                                         'registrar_product_id': inst['product_id'],
                                         # What it was decided on: the threshold's rules, the check and its follow-ups.
                                         'rules_version': 2, 'review': 1, 'review_state': 'current', 'followups': 3})
        self.assertEqual(sessions.names(self.ctx, self.sid)['approver'], APPROVER)
        last = decision.latest(self.ctx, self.sid)
        self.assertTrue(last['unlocks_draft'] and last['packet_matches'])
        rc = decision.receipt(self.ctx, self.sid)
        self.assertEqual((rc['record']['record_id'], rc['verify']['ok']), (r['record_id'], True))
        self.assertEqual((rc['decided_by'], rc['instructed_by'], rc['instructor_role'], rc['notify']),
                         (APPROVER, BOARD_MEMBER, 'AI Governance Board', []))
        cli = subprocess.run([sys.executable, '-B', str(agents.script_path('registrar')), 'verify', '--store', r['store']],
                             stdin=subprocess.DEVNULL, capture_output=True, text=True, env=preflight.child_env())
        self.assertEqual((cli.returncode, cli.stdout.strip()), (0, 'CHAIN VERIFY: OK'))

    def test_approved_with_conditions(self):
        with self.assertRaises(ServiceError):
            decision.preview(self.ctx, self.sid, 'approved with conditions', instructor=BOARD_MEMBER)
        with self.assertRaises(ServiceError) as e:
            decision.preview(self.ctx, self.sid, 'approved with conditions', instructor=BOARD_MEMBER, conditions='one\ntwo')
        self.assertEqual(e.exception.message, 'Put the conditions the approver set on one line: the Registrar refuses line '
                                              'breaks. Use ";" between separate points.')
        with self.assertRaises(ServiceError):
            decision.preview(self.ctx, self.sid, 'approved', instructor=BOARD_MEMBER, conditions='stray')
        pv, r = self.decide('approved with conditions', conditions='Legal reviews the vendor list; pilot in the UK only')
        self.assertEqual(r['record']['payload']['conditions'], 'Legal reviews the vendor list; pilot in the UK only')
        self.assertTrue(decision.latest(self.ctx, self.sid)['unlocks_draft'])

    def test_returned_needs_a_reason_and_does_not_unlock(self):
        with self.assertRaises(ServiceError):
            decision.preview(self.ctx, self.sid, 'returned', instructor=BOARD_MEMBER)
        pv, r = self.decide('returned', reason='Name the controller who owns the queue')
        self.assertEqual(r['record']['payload']['outcome'], 'returned')
        self.assertFalse(decision.latest(self.ctx, self.sid)['unlocks_draft'])
        self.assertEqual(sessions.get(self.ctx, self.sid)['status'], 'returned')

    def test_similar_names_never_share_a_registrar_product(self):
        # D30: "Project Meridian" and "Project-Meridian" slug the same; before, the second decision was recorded as a CONFLICT.
        a = new_session(self.ctx, product='Project Meridian')['session_id']
        b = new_session(self.ctx, product='Project-Meridian')['session_id']
        got = []
        for sid, outcome, who, extra in ((a, 'approved', BOARD_MEMBER, {}), (b, 'returned', 'C. Other-Member', {'reason': 'Name the owner'})):
            for q, text in support.requester_fixture('complete')['answers'].items():
                sessions.save_answer(self.ctx, sid, q, text)
            to_decision(self.ctx, sid)
            pv = decision.preview(self.ctx, sid, outcome, instructor=who, **extra)
            got.append((pv['instruction']['product_id'], decision.record(self.ctx, sid, pv['instruction']['instruction_id'])['status']))
        self.assertEqual(got, [('Project_Meridian_' + a[:6], 'WRITTEN'), ('Project_Meridian_' + b[:6], 'WRITTEN')])
        self.assertEqual(sessions.get(self.ctx, a)['product_id'], 'Project_Meridian')  # the set's own prefix is unchanged

    def test_a_conflict_lists_who_the_registrar_says_to_tell(self):
        self.decide('returned', reason='Name the owner')
        pv, r = self.decide('approved', instructor='C. Other-Member', approver=APPROVER)
        self.assertEqual((r['status'], r['notify']), ('CONFLICT', ['C. Other-Member', BOARD_MEMBER, 'AI Risk Officer']))
        rc = decision.receipt(self.ctx, self.sid)
        self.assertEqual((rc['notify'], rc['decided_by'], rc['instructed_by']), (r['notify'], APPROVER, 'C. Other-Member'))

    def test_refused_role_is_plain_and_writes_nothing(self):
        with self.assertRaises(ServiceError) as e:
            self.decide('approved', instructor_role='AI Risk Officer')
        self.assertEqual(e.exception.code, 'decision_role_refused')
        self.assertEqual(e.exception.message, 'The Registrar refused: only the AI Governance Board may record a gate decision. Nothing was written.')
        self.assertFalse(os.path.exists(str(self.ctx.home / 'registrar' / 'gates')))
        self.assertEqual(self.kinds()[-2:], ['decision_previewed', 'decision_refused'])
        with self.assertRaises(ServiceError):
            decision.receipt(self.ctx, self.sid)

    def test_replayed_instruction_id_refused(self):
        pv, r = self.decide('approved')
        with self.assertRaises(ServiceError) as e:
            decision.record(self.ctx, self.sid, pv['instruction']['instruction_id'])
        self.assertEqual(e.exception.code, 'decision_replayed')
        self.assertTrue(e.exception.message.endswith('Nothing was written.'))
        self.assertEqual(self.kinds().count('decision_recorded'), 1)

    def test_must_preview_first_and_packet_must_not_change(self):
        with self.assertRaises(ServiceError) as e:
            decision.record(self.ctx, self.sid, 'PRDS-unknown')
        self.assertEqual(e.exception.code, 'not_previewed')
        pv = decision.preview(self.ctx, self.sid, 'approved', instructor=BOARD_MEMBER)
        sessions.save_answer(self.ctx, self.sid, 'q4', 'It must never pay anything.')
        with self.assertRaises(ServiceError) as e:
            decision.record(self.ctx, self.sid, pv['instruction']['instruction_id'])
        self.assertEqual(e.exception.code, 'packet_changed')

    def test_document_door_records_a_go_ahead(self):
        doc = support.document_session(self.ctx, new_session)
        to_decision(self.ctx, doc)
        pv = decision.preview(self.ctx, doc, 'approved', instructor=BOARD_MEMBER, date='2026-10-01')
        self.assertEqual((pv['decides_on'], pv['instruction']['payload']),
                         ('a go-ahead to draft', {'gate': 'Gate 0', 'outcome': 'approved', 'date': '2026-10-01',
                                                  'request_sha256': sessions.request_sha256(self.ctx, doc)}))
        with self.assertRaises(ServiceError):
            decision.preview(self.ctx, doc, 'approved', instructor=BOARD_MEMBER, date='2026-02-30')


if __name__ == '__main__':
    unittest.main()
