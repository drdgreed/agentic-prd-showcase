import datetime
import json
import os
import subprocess
import sys
import time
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
                                         'rules_version': 2, 'review': 1, 'review_state': 'current', 'followups': 3,
                                         'on_list': 'no_list'})  # B81: no approver list was set up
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

    # B81 (David Reed, 2026-11-17): who decided is checked against the approver list in Set up. The mark is the app's own,
    # kept in the session's event (flags and a date, never a name); the sealed Registrar record is unchanged.
    def listed(self, *entries):
        import settings
        settings.set_value(self.ctx, 'approvers', [dict(zip(('name', 'role', 'board_id'), e)) for e in entries])
        return datetime.date.today().isoformat()

    def test_a_decider_on_the_list_is_marked_listed_with_the_date_set_up(self):
        day = self.listed((APPROVER, 'Line Owner', BOARD_MEMBER))
        pv, r = self.decide('approved', approver=APPROVER + ', Line Owner')
        self.assertEqual((r['on_list'], r['list_set_up']), ('listed', day))
        ev = sessions.events(self.ctx, self.sid)['events'][-1]['payload']
        self.assertEqual((ev['on_list'], ev['list_set_up']), ('listed', day))
        rc = decision.receipt(self.ctx, self.sid)
        self.assertEqual((rc['on_list'], rc['list_set_up']), ('listed', day))
        self.assertEqual(rc['record']['payload'], pv['instruction']['payload'])  # the sealed record carries no mark
        self.assertNotIn('on_list', str(rc['record']))

    def test_a_decider_not_on_the_list_is_marked_unlisted_and_still_recorded(self):
        self.listed(('Someone Else', 'Line Owner', BOARD_MEMBER))
        pv, r = self.decide('approved', approver=APPROVER + ', Line Owner')
        self.assertEqual((r['status'], r['on_list']), ('WRITTEN', 'unlisted'))
        self.assertNotIn('list_set_up', r)
        self.assertEqual(sessions.events(self.ctx, self.sid)['events'][-1]['payload']['on_list'], 'unlisted')
        self.assertEqual(decision.receipt(self.ctx, self.sid)['on_list'], 'unlisted')
        self.assertTrue(decision.latest(self.ctx, self.sid)['unlocks_draft'])  # the mark blocks nothing

    def test_the_mark_is_what_was_true_when_it_was_recorded_and_older_decisions_carry_none(self):
        self.listed((APPROVER, 'Line Owner', BOARD_MEMBER))
        self.decide('approved', approver=APPROVER + ', Line Owner')
        self.listed(('Someone Else', 'Line Owner', BOARD_MEMBER))  # the list changes afterwards
        self.assertEqual(decision.receipt(self.ctx, self.sid)['on_list'], 'listed')
        self.assertEqual(decision.listing({'record_id': 'x', 'outcome': 'approved'}), {})  # recorded before B81: no mark, none claimed

    def test_the_run_a_draft_ran_under_carries_the_mark(self):
        self.listed((APPROVER, 'Line Owner', BOARD_MEMBER))
        self.decide('approved', approver=APPROVER + ', Line Owner')
        s = sessions.get_row(self.ctx, self.sid)
        self.ctx.store.append_event(self.sid, 'run_started', {'attempt': 1})
        self.assertEqual(decision.run_decision(self.ctx, s, 1)['on_list'], 'listed')

    # B82 (David Reed, 2026-11-18): the Board member's approval is given outside PRD Builder. The app builds the request to
    # send, fingerprints it, and keeps where the approval is and when it was given. It cannot check who approved. The mark
    # is the app's own, in the session's event; the Registrar's instruction and record are unchanged. A practice run has
    # no real Board: nothing is asked and nothing is kept.
    def real(self):
        """This session is a real run, not a practice run (the sessions table says which)."""
        with self.ctx.store.tx() as db:
            db.execute('UPDATE sessions SET rehearsal = 0 WHERE id = ?', (self.sid,))

    def decide_board(self, outcome='approved', ref=None, date=None, **kw):
        kw.setdefault('instructor', BOARD_MEMBER)
        kw.setdefault('approver', APPROVER + ', Line Owner')
        pv = decision.preview(self.ctx, self.sid, outcome, **kw)
        return pv, decision.record(self.ctx, self.sid, pv['instruction']['instruction_id'], board_ref=ref, board_date=date)

    def test_the_request_names_the_decision_and_is_fingerprinted_by_the_exact_instruction(self):
        import hashlib
        self.real()
        pv = decision.preview(self.ctx, self.sid, 'approved', instructor=BOARD_MEMBER, approver=APPROVER + ', Line Owner')
        rq = decision.request(self.ctx, self.sid, pv['instruction']['instruction_id'])
        self.assertEqual(rq['practice'], False)
        self.assertEqual(rq['fingerprint'], hashlib.sha256(pv['json'].encode('utf-8')).hexdigest())
        for words in ('Vendor Invoice Triage', 'Approved', APPROVER + ', Line Owner', BOARD_MEMBER, 'AI Governance Board',
                      datetime.date.today().isoformat(), pv['json'], rq['fingerprint']):
            self.assertIn(words, rq['text'])
        self.assertEqual(decision.request(self.ctx, self.sid, pv['instruction']['instruction_id']), rq)  # the same twice
        self.assertRegex(rq['name'], r'^[A-Za-z0-9_.-]+\.txt$')

    def test_the_request_changes_with_the_outcome_and_carries_conditions_or_a_reason(self):
        self.real()
        a = decision.preview(self.ctx, self.sid, 'approved', instructor=BOARD_MEMBER)
        c = decision.preview(self.ctx, self.sid, 'approved with conditions', instructor=BOARD_MEMBER, conditions='Name an owner first')
        ra, rc = (decision.request(self.ctx, self.sid, p['instruction']['instruction_id']) for p in (a, c))
        self.assertNotEqual(ra['fingerprint'], rc['fingerprint'])
        self.assertIn('Name an owner first', rc['text'])
        self.assertNotIn('Name an owner first', ra['text'])

    def test_a_request_needs_a_previewed_decision_of_this_session(self):
        self.real()
        with self.assertRaises(ServiceError) as e:
            decision.request(self.ctx, self.sid, 'PRDS-nothing-previewed')
        self.assertEqual(e.exception.code, 'not_previewed')

    def test_a_practice_run_has_no_request_to_send(self):
        pv = decision.preview(self.ctx, self.sid, 'approved', instructor=BOARD_MEMBER)
        self.assertEqual(decision.request(self.ctx, self.sid, pv['instruction']['instruction_id']), {'practice': True})

    def test_a_confirmed_approval_keeps_the_reference_the_date_and_the_fingerprint(self):
        self.real()
        today = datetime.date.today().isoformat()
        pv, r = self.decide_board(ref='Email from B. Board-Member, “approved”', date=today)
        fp = decision.request(self.ctx, self.sid, pv['instruction']['instruction_id'])['fingerprint']
        want = {'board_confirmed': True, 'board_ref': 'Email from B. Board-Member, “approved”', 'board_date': today, 'board_request_sha256': fp}
        self.assertEqual({k: v for k, v in r.items() if k.startswith('board_')}, want)
        ev = sessions.events(self.ctx, self.sid)['events'][-1]
        self.assertEqual({k: v for k, v in ev['payload'].items() if k.startswith('board_')}, want)
        for got in (decision.receipt(self.ctx, self.sid), decision.run_decision(self.ctx, sessions.get_row(self.ctx, self.sid), 1)):
            self.assertEqual({k: v for k, v in got.items() if k.startswith('board_')}, want)
        self.assertNotIn('board', json.dumps(r['record']['payload']))  # the sealed Registrar record is not changed
        self.assertEqual(r['status'], 'WRITTEN')

    def test_no_reference_still_records_and_is_marked_not_confirmed(self):
        self.real()
        pv, r = self.decide_board()
        fp = decision.request(self.ctx, self.sid, pv['instruction']['instruction_id'])['fingerprint']
        self.assertEqual({k: v for k, v in r.items() if k.startswith('board_')}, {'board_confirmed': False, 'board_request_sha256': fp})
        self.assertEqual(r['status'], 'WRITTEN')
        self.assertEqual(decision.receipt(self.ctx, self.sid)['board_confirmed'], False)
        self.assertNotIn('board', json.dumps(r['record']['payload']))

    def test_half_an_approval_is_not_confirmed_and_says_what_is_missing(self):
        self.real()
        today = datetime.date.today().isoformat()
        for ref, date, said in (('Email', None, 'Add the date they approved'), (None, today, 'Say where the approval is')):
            pv, r = self.decide_board(ref=ref, date=date)
            self.assertEqual((r['board_confirmed'], r['board_problem']), (False, said + '.'))
            self.assertNotIn('board_ref', r)  # only a confirmed approval keeps its words

    def test_a_slip_in_the_day_is_read_as_meant_and_the_canonical_day_is_kept(self):
        # B84: a full stop copied from the hint, slashes, a typographic dash or stray spaces; the record keeps YYYY-MM-DD.
        self.real()
        today = datetime.date.today()
        y, m, d = today.strftime('%Y'), today.strftime('%m'), today.strftime('%d')
        for typed in (today.isoformat() + '.', '%s/%s/%s' % (y, m, d), '%s\u2013%s\u2013%s' % (y, m, d), '  %s  ' % today.isoformat()):
            pv, r = self.decide_board(ref='Email', date=typed)
            self.assertEqual((r['board_confirmed'], r['board_date']), (True, today.isoformat()), typed)
            ev = sessions.events(self.ctx, self.sid)['events'][-1]
            self.assertEqual(ev['payload']['board_date'], today.isoformat(), typed)  # never the typed text
            self.assertEqual(decision.receipt(self.ctx, self.sid)['board_date'], today.isoformat(), typed)

    def test_a_day_written_day_first_says_so_and_nothing_typed_is_kept_in_the_event(self):
        self.real()
        pv, r = self.decide_board(ref='Email', date='22-11-2026')
        self.assertEqual(r['board_confirmed'], False)
        self.assertIn('I read \u201c22-11-2026\u201d as the date. Dates are written year first', r['board_problem'])  # the Receipt's words
        self.assertNotIn('board_date', r)
        ev = sessions.events(self.ctx, self.sid)['events'][-1]
        self.assertNotIn('22-11-2026', ev['payload']['board_problem'])  # the event keeps a fixed sentence, not the typed text
        self.assertEqual(r['status'], 'WRITTEN')

    def test_a_date_that_is_not_real_future_or_before_the_session_is_not_confirmed(self):
        self.real()
        tomorrow = (datetime.date.today() + datetime.timedelta(days=1)).isoformat()
        for date, said in (('18 Nov', 'is not a real date'), ('2026-02-30', 'is not a real date'), (tomorrow, 'is in the future'),
                           ('2000-01-01', 'is before this session began')):
            pv, r = self.decide_board(ref='Email', date=date)
            self.assertEqual(r['board_confirmed'], False, date)
            self.assertIn(said, r['board_problem'], date)
            self.assertNotIn('board_date', r)

    @unittest.skipUnless(hasattr(time, 'tzset'), 'needs time.tzset (not on Windows)')
    def test_the_session_began_on_the_operators_own_day_not_the_utc_one(self):
        # 19:00 on 18 November in Los Angeles is 03:00 UTC on the 19th: the day typed is the operator's own, so the session's
        # first day is too, or a correct "today" would be refused as before the session began.
        saved = os.environ.get('TZ')
        os.environ['TZ'] = 'America/Los_Angeles'
        time.tzset()
        try:
            s = {'rehearsal': 0, 'created_at': '2026-11-19T03:00:00.000Z'}
            inst = {'instruction_id': 'x', 'payload': {}}
            got = decision.board_status(s, inst, 'Email', '2026-11-18', today=datetime.date(2026, 11, 18))
            self.assertEqual(got['board_confirmed'], True)
            before = decision.board_status(s, inst, 'Email', '2026-11-17', today=datetime.date(2026, 11, 18))
            self.assertIn('is before this session began', before['board_problem'])
        finally:
            if saved is None:
                os.environ.pop('TZ', None)
            else:
                os.environ['TZ'] = saved
            time.tzset()

    # B84 (David Reed, 2026-11-22): the reference is kept in the session's event, whose strings are short tokens
    # (store.MAX_EVENT_STRING, 128). The form allowed 200, so a reference of 129 to 200 characters was written to the
    # Registrar and then refused by the event store. The limit is 128, and it is refused before anything is written.
    def test_the_reference_limit_is_what_the_event_store_takes(self):
        import store
        self.assertEqual(decision.BOARD_REF_MAX, 128)
        self.assertLessEqual(decision.BOARD_REF_MAX, store.MAX_EVENT_STRING)

    def test_a_reference_over_128_characters_or_on_two_lines_is_refused_before_anything_is_written(self):
        self.real()
        today = datetime.date.today().isoformat()
        for ref in ('x' * 129, 'x' * 150, 'x' * 200, '\U0001F600' * 129, 'one\ntwo'):
            pv = decision.preview(self.ctx, self.sid, 'approved', instructor=BOARD_MEMBER)
            with self.assertRaises(ServiceError, msg=ref[:12]) as e:
                decision.record(self.ctx, self.sid, pv['instruction']['instruction_id'], board_ref=ref, board_date=today)
            self.assertEqual(e.exception.code, 'bad_value')
            self.assertEqual(decision._lines(decision.store_path(self.ctx), pv['instruction']['product_id']), [], ref[:12])  # the Registrar's store
        self.assertNotIn('decision_recorded', self.kinds())

    def test_a_reference_of_exactly_128_characters_records_and_shows_on_the_receipt(self):
        self.real()
        today = datetime.date.today().isoformat()
        for ref in ('x' * 128, '\U0001F600' * 128):  # 128 characters, however many bytes or UTF-16 units each is
            pv, r = self.decide_board(ref=ref, date=today)
            self.assertEqual((r['board_confirmed'], r['board_ref']), (True, ref))
            ev = sessions.events(self.ctx, self.sid)['events'][-1]
            self.assertEqual(ev['payload']['board_ref'], ref)
            self.assertEqual(decision.receipt(self.ctx, self.sid)['board_ref'], ref)
            self.assertEqual(r['status'], 'WRITTEN')

    def test_the_refusal_for_too_long_says_the_limit(self):
        self.real()
        pv = decision.preview(self.ctx, self.sid, 'approved', instructor=BOARD_MEMBER)
        with self.assertRaises(ServiceError) as e:
            decision.record(self.ctx, self.sid, pv['instruction']['instruction_id'], board_ref='x' * 129, board_date=datetime.date.today().isoformat())
        self.assertEqual(e.exception.message, 'The reference to where the approval is is too long; keep it under 128 characters.')

    def test_a_practice_run_keeps_nothing_about_the_board(self):
        pv, r = self.decide_board(ref='Email', date=datetime.date.today().isoformat())  # given, and ignored: nothing to confirm
        self.assertEqual([k for k in r if k.startswith('board_')], [])
        ev = sessions.events(self.ctx, self.sid)['events'][-1]
        self.assertEqual([k for k in ev['payload'] if k.startswith('board_')], [])
        self.assertEqual([k for k in decision.receipt(self.ctx, self.sid) if k.startswith('board_')], [])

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
