"""Stops: every allowed move, every refused one, and the rehearsal flag on a session."""
import unittest
import warnings
from unittest import mock

import support
import adapter
import decision
import sessions
import stops
import threshold
from protocol import ServiceError
from store import now
from test_sessions import new_session

BOARD = 'B. Board-Member'


class StopsTest(unittest.TestCase):
    def setUp(self):
        warnings.filterwarnings('ignore', category=ResourceWarning, module='asm_registrar')
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        self.f = support.requester_fixture('complete')

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def session(self, answers=True, **kw):
        sid = new_session(self.ctx, product=self.f['product'], **kw)['session_id']
        for q, text in (self.f['answers'].items() if answers else ()):
            sessions.save_answer(self.ctx, sid, q, text)
        return sid

    def checked(self, sid):
        """Before a decision: the check for missing information, on the session as it is now, its follow-ups answered
        (support.checked); the gate itself is held to its rules in test_threshold."""
        if threshold.state(self.ctx, sid)['gate'].get('code') in ('review_needed', 'review_stale'):
            support.checked(self.ctx, sid)

    def go(self, sid, *route, **kw):
        for to in route:
            if to == 'decision' and sessions.get_row(self.ctx, sid)['stop'] == 'brief':
                self.checked(sid)
            s = stops.advance(self.ctx, sid, to, **kw)
        return s

    def refused(self, code, sid, to, **kw):
        with self.assertRaises(ServiceError) as e:
            stops.advance(self.ctx, sid, to, **kw)
        self.assertEqual(e.exception.code, code, e.exception.message)
        return e.exception.message

    def decide(self, sid, outcome, **kw):
        self.checked(sid)
        pv = decision.preview(self.ctx, sid, outcome, instructor=BOARD, **kw)
        return decision.record(self.ctx, sid, pv['instruction']['instruction_id'])

    def kinds(self, sid):
        return [(e['kind'], e['payload']) for e in self.ctx.store.events(sid) if e['kind'] in ('stop_changed', 'decision_skipped_rehearsal')]

    def test_new_session_stop_and_rehearsal(self):
        s = new_session(self.ctx)
        self.assertEqual((s['stop'], s['rehearsal']), ('tell', True))
        live = new_session(self.ctx, rehearsal=False)
        self.assertFalse(live['rehearsal'])
        rows = {r['session_id']: r for r in sessions.list_sessions(self.ctx)}
        self.assertEqual((rows[s['session_id']]['stop'], rows[s['session_id']]['rehearsal'], rows[live['session_id']]['rehearsal']),
                         ('tell', True, False))
        with self.assertRaises(ServiceError):
            new_session(self.ctx, rehearsal='yes')

    def test_tell_to_brief_needs_an_answer_or_a_source_then_the_threshold(self):
        sid = self.session(answers=False)
        self.refused('nothing_yet', sid, 'brief')
        sessions.save_answer(self.ctx, sid, 'q1', 'Sort vendor invoices')
        # "Block until met" (change sufficiency-threshold): one plain line, what is missing and the fix.
        self.assertEqual(self.refused('threshold_not_met', sid, 'brief'),
                         'Questions 2, 3, 4, 5, 6, 7, 8, 9 and 10 need answers before drafting starts, so the brief waits; '
                         'start with question 2. Question 2: Not answered.')
        for q, text in self.f['answers'].items():
            sessions.save_answer(self.ctx, sid, q, text)
        self.assertEqual(self.go(sid, 'brief')['stop'], 'brief')
        doc = new_session(self.ctx, door='document')['session_id']
        self.refused('nothing_yet', doc, 'brief')
        sessions.add_sources(self.ctx, doc, [str(support.TRAP)])
        # The trap document has nothing for q4, q7 and q8, and q6 is always the requester's: a document alone cannot pass.
        msg = self.refused('threshold_not_met', doc, 'brief')
        self.assertTrue(msg.startswith('Questions 4, 6, 7 and 8 need answers before drafting starts, so the brief waits; start '
                                       'with question 4.'), msg)
        comb = support.document_session(self.ctx, new_session)
        self.assertEqual(self.go(comb, 'brief')['stop'], 'brief')
        self.assertEqual(self.kinds(sid), [('stop_changed', {'from': 'tell', 'to': 'brief'})])

    def test_route_moves_and_refusals(self):
        sid = self.session()
        self.refused('same_stop', sid, 'tell')
        self.refused('stop_out_of_order', sid, 'decision')
        self.refused('bad_value', sid, 'nowhere')
        self.go(sid, 'brief', 'tell', 'brief', 'decision')
        self.refused('stop_passed', sid, 'brief')
        self.refused('not_returned', sid, 'tell')
        self.refused('stop_out_of_order', sid, 'files')
        self.assertEqual([p['to'] for k, p in self.kinds(sid)], ['brief', 'tell', 'brief', 'decision'])

    def test_decision_to_draft_needs_an_unlocking_decision_or_a_rehearsal_skip(self):
        sid = self.session()
        self.go(sid, 'brief', 'decision')
        self.assertIn('you can also skip', self.refused('decision_locked', sid, 'draft'))
        self.assertEqual(stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid))[:11], 'No decision')
        self.assertEqual(self.go(sid, 'draft', skip=True)['stop'], 'draft')
        self.assertEqual(self.kinds(sid)[-2:], [('decision_skipped_rehearsal', {}), ('stop_changed', {'from': 'decision', 'to': 'draft'})])
        self.assertIsNone(stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid)))
        live = self.session(rehearsal=False)
        self.go(live, 'brief', 'decision')
        self.refused('no_skip', live, 'draft', skip=True)
        self.assertNotIn('skip', self.refused('decision_locked', live, 'draft'))
        self.decide(live, 'approved')
        self.assertEqual(self.go(live, 'draft')['stop'], 'draft')
        self.refused('stop_passed', live, 'decision')

    def test_a_rehearsal_cannot_skip_once_a_decision_is_recorded(self):
        sid = self.session()
        self.go(sid, 'brief', 'decision')
        self.decide(sid, 'returned', reason='Name the Eval Owner first.')
        msg = self.refused('decided_already', sid, 'draft', skip=True)
        self.assertIn("can't be skipped", msg)
        self.assertNotIn('you can also skip', self.refused('decision_locked', sid, 'draft'))
        self.assertNotIn(('decision_skipped_rehearsal', {}), self.kinds(sid))

    def test_returned_decision_goes_back_to_tell_and_a_changed_answer_relocks(self):
        sid = self.session(rehearsal=False)
        self.go(sid, 'brief', 'decision')
        self.decide(sid, 'returned', reason='Name the owner')
        self.assertIn('returned', self.refused('decision_locked', sid, 'draft'))
        self.go(sid, 'tell')
        sessions.save_answer(self.ctx, sid, 'q2', 'Accounts payable clerks, for the finance team')
        self.go(sid, 'brief', 'decision')
        self.decide(sid, 'approved')
        sessions.save_answer(self.ctx, sid, 'q2', 'Changed after the approval')
        self.assertIn('answer changed', self.refused('decision_locked', sid, 'draft'))

    def state(self, sid):
        return sessions.get(self.ctx, sid)['decision_state']

    def test_decision_state_stale_and_back_to_decision(self):
        sid = self.session(rehearsal=False)
        self.assertEqual(self.state(sid), 'none')
        self.go(sid, 'brief')
        with self.assertRaises(ServiceError) as e:
            decision.preview(self.ctx, sid, 'approved', instructor=BOARD)
        self.assertEqual(e.exception.code, 'not_at_decision')
        self.go(sid, 'decision')
        self.decide(sid, 'approved')
        self.assertEqual(self.state(sid), 'unlocks')
        self.go(sid, 'draft')
        self.refused('stop_passed', sid, 'decision')  # a decision that still unlocks is not re-recorded
        sessions.save_answer(self.ctx, sid, 'q9', self.f['answers']['q9'])  # the same words: nothing changed
        self.assertEqual(self.state(sid), 'unlocks')
        sessions.save_answer(self.ctx, sid, 'q9', 'Invoices paid within five days')  # not in the packet, still a change
        sessions.save_answer(self.ctx, sid, 'q2', 'Changed after the approval')
        self.assertEqual(self.state(sid), 'stale')
        stale = [e['payload'] for e in self.ctx.store.events(sid) if e['kind'] == 'decision_stale']
        self.assertEqual(len(stale), 1)
        self.assertEqual(stale[0]['cause'], 'answer')
        self.assertIn('Go back to the Decision stop', stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid)))
        with self.assertRaises(ServiceError) as e:
            decision.preview(self.ctx, sid, 'approved', instructor=BOARD)
        self.assertEqual(e.exception.code, 'not_at_decision')
        self.assertEqual(self.go(sid, 'decision')['stop'], 'decision')
        self.assertEqual(self.kinds(sid)[-1], ('stop_changed', {'from': 'draft', 'to': 'decision'}))
        self.decide(sid, 'approved')
        self.assertEqual(self.state(sid), 'unlocks')
        self.assertEqual(self.go(sid, 'draft')['stop'], 'draft')

    def test_a_stale_decision_says_why_from_the_sessions_own_events(self):
        """D45: an intake record the Assembler now words differently is not "an answer changed"."""
        sid = self.session(rehearsal=False)
        self.go(sid, 'brief', 'decision')
        self.decide(sid, 'approved')
        self.go(sid, 'draft')
        packet = adapter.packet

        def reworded(ctx, session_id):  # the same answers, the Assembler's new wording (as after w0-text-cuts)
            out = dict(packet(ctx, session_id))
            out['sha256'] = '0' * 64
            return out
        with mock.patch.object(decision.adapter, 'packet', reworded):
            got = sessions.get(self.ctx, sid)
            self.assertEqual((got['decision_state'], got['decision_stale_cause']), ('stale', 'intake_wording'))
            block = stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid))
            self.assertEqual(block, "The Assembler's intake record has been worded differently since the decision was recorded, though "
                                    'no answer changed, so the decision is not on the intake record as it is now. Go back to the '
                                    'Decision stop and record the decision again on the new intake record.')
            self.assertNotIn('An answer changed', block)
            # It is decided again as any stale decision is: back to Decision, a new record on the new intake record.
            self.assertEqual(self.go(sid, 'decision')['stop'], 'decision')
            self.decide(sid, 'approved')
            self.assertEqual(self.state(sid), 'unlocks')
            self.assertNotIn('decision_stale_cause', sessions.get(self.ctx, sid))
        # An answer changed after the decision: the session's own record says so, whatever else changed too.
        other = self.session(rehearsal=False)
        self.go(other, 'brief', 'decision')
        self.decide(other, 'approved')
        self.go(other, 'draft')
        sessions.save_answer(self.ctx, other, 'q2', 'Changed after the approval')
        self.assertEqual(sessions.get(self.ctx, other)['decision_stale_cause'], 'changed')
        with mock.patch.object(decision.adapter, 'packet', reworded):
            got = sessions.get(self.ctx, other)
            self.assertEqual((got['decision_state'], got['decision_stale_cause']), ('stale', 'changed'))
            self.assertIn('An answer changed after the decision was recorded', stops.draft_block(self.ctx, sessions.get_row(self.ctx, other)))

    def test_an_answer_saved_again_unchanged_is_not_named_as_the_cause(self):
        """An answer re-saved with the same words after the decision, then the intake record reworded: no answer changed,
        so the cause is the Assembler's wording."""
        sid = self.session(rehearsal=False)
        self.go(sid, 'brief', 'decision')
        self.decide(sid, 'approved')
        sessions.save_answer(self.ctx, sid, 'q9', self.f['answers']['q9'])  # the same words: an answer_recorded, no change
        self.assertEqual(self.state(sid), 'unlocks')
        with mock.patch.object(decision.adapter, 'packet', lambda ctx, session_id: {'sha256': '1' * 64, 'markdown': ''}):
            self.assertEqual(decision.latest(self.ctx, sid)['stale_cause'], 'intake_wording')

    def test_conflict_and_returned_states(self):
        sid = self.session(rehearsal=False)
        self.go(sid, 'brief', 'decision')
        self.decide(sid, 'returned', reason='Name the owner')
        self.assertEqual(self.state(sid), 'returned')
        pv = decision.preview(self.ctx, sid, 'approved', instructor='C. Other-Member')
        self.assertEqual(decision.record(self.ctx, sid, pv['instruction']['instruction_id'])['status'], 'CONFLICT')
        self.assertEqual(self.state(sid), 'conflict')
        self.assertIn('conflict', self.refused('decision_locked', sid, 'draft'))

    def test_a_decision_recorded_after_a_skip_wins(self):
        sid = self.session()
        self.go(sid, 'brief', 'decision')
        self.go(sid, 'draft', skip=True)
        self.assertEqual(self.state(sid), 'skipped')
        # a session record with a decision after the skip (as one recorded at Draft before not_at_decision)
        self.ctx.store.execute("UPDATE sessions SET stop = 'decision' WHERE id = ?", (sid,))
        self.decide(sid, 'returned', reason='Name the owner')
        self.ctx.store.execute("UPDATE sessions SET stop = 'draft' WHERE id = ?", (sid,))
        self.assertEqual(self.state(sid), 'returned')
        self.assertIn('returned', stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid)))

    def test_document_door_fingerprint(self):
        sid = support.document_session(self.ctx, new_session, rehearsal=False)
        self.go(sid, 'brief', 'decision')
        rsha = sessions.preview(self.ctx, sid)['request_sha256']
        self.assertEqual(rsha, sessions.request_sha256(self.ctx, sid))
        pv = decision.preview(self.ctx, sid, 'approved', instructor=BOARD)
        self.assertEqual(pv['instruction']['payload']['request_sha256'], rsha)
        sessions.save_answer(self.ctx, sid, 'q1', 'Sort vendor invoices')
        with self.assertRaises(ServiceError) as e:
            decision.record(self.ctx, sid, pv['instruction']['instruction_id'])
        self.assertEqual(e.exception.code, 'request_changed')
        self.decide(sid, 'approved')
        self.assertTrue(decision.latest(self.ctx, sid)['request_matches'])
        self.assertEqual(self.go(sid, 'draft')['stop'], 'draft')
        doc = self.home.path / 'second.md'
        doc.write_text('# Purpose\n\nA second document.\n')
        sessions.add_sources(self.ctx, sid, [str(doc)])  # a new document after the go-ahead
        self.assertFalse(decision.latest(self.ctx, sid)['request_matches'])
        self.assertEqual((self.state(sid), self.ctx.store.events(sid)[-1]['payload']['cause']), ('stale', 'source'))
        self.assertIn('A document was added or taken out after the decision was recorded',
                      stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid)))

    def test_a_document_added_after_an_interview_decision_is_not_named_an_answer(self):
        """The decision on an interview door has a packet_sha256; a document added after it (the door becomes combined) is
        said as a document, from the decision_stale's cause, not as "An answer changed"."""
        sid = self.session(rehearsal=False)
        self.go(sid, 'brief', 'decision')
        self.decide(sid, 'approved')
        self.assertTrue(decision.latest(self.ctx, sid).get('packet_sha256'))
        self.go(sid, 'draft')
        doc = self.home.path / 'later.md'
        doc.write_text('# Purpose\n\nA document added after the go-ahead.\n')
        sessions.add_sources(self.ctx, sid, [str(doc)])
        d = decision.latest(self.ctx, sid)
        self.assertEqual((d['stale'], d['stale_cause'], d['stale_change']), (True, 'changed', 'source'))
        block = stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid))
        self.assertTrue(block.startswith('A document was added or taken out after the decision was recorded'), block)
        self.assertNotIn('An answer changed', block)
        self.assertEqual(sessions.get(self.ctx, sid)['decision_stale_change'], 'source')  # the screens name it too
        sessions.save_answer(self.ctx, sid, 'q2', 'Changed later still')  # then an answer: both are named (review of D48)
        self.assertEqual(decision.latest(self.ctx, sid)['stale_change'], 'both')
        self.assertTrue(stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid)).startswith(
            'An answer changed and a document was added or taken out after the decision was recorded'))
        sessions.save_answer(self.ctx, sid, 'q2', 'Changed once more')  # one event for each cause, not for each change
        self.assertEqual([e['payload']['cause'] for e in self.ctx.store.events(sid) if e['kind'] == 'decision_stale'], ['source', 'answer'])

    def test_draft_to_files_needs_a_completed_run(self):
        sid = self.session()
        self.go(sid, 'brief', 'decision')
        self.go(sid, 'draft', skip=True)
        self.refused('no_draft', sid, 'files')
        for attempt, status, code in ((1, 'running', 'draft_running'), (2, 'stopped', 'draft_unfinished'),
                                      (3, 'interrupted', 'draft_unfinished'), (4, 'complete', None)):
            self.ctx.store.execute("INSERT INTO runs (session_id, attempt, mode, status, started_at) VALUES (?, ?, 'rehearsal', ?, ?)",
                                   (sid, attempt, status, now()))
            if code:
                self.refused(code, sid, 'files')
        self.assertEqual(self.go(sid, 'files')['stop'], 'files')
        self.refused('stop_passed', sid, 'draft')
        support.owner_unlock(self.ctx)
        sessions.delete(self.ctx, sid)
        self.refused('purged', sid, 'draft')


if __name__ == '__main__':
    unittest.main()
