"""After a full scripted session through every door, no event in the session record holds a name, an answer,
a condition, a reason, a file name or a path."""
import json
import os
import unittest
import warnings
from unittest import mock

import support
import decision
import doors
import pdfs
import pdftext
import sessions
import settings
import stops
import threshold

BOARD, APPROVER, OPERATOR = 'B. Board-Member', 'L. Line-Owner', 'O. Operator-Person'
CONDITIONS, REASON = 'Pilot with the UK office only', 'Name the owner of the approval queue'
PDF_LINE = 'The PDF says the agent never pays an invoice itself.'
# The check for missing information (change sufficiency-threshold): what the requester and the operator say to it.
FOLLOWUP_ANSWER, DISMISSED = 'Jane Roe in Treasury signs off the policy', 'Asked Jane Roe already in the kick-off meeting'
REVIEW_SKIPPED = 'The model was down; Jane Roe agreed to go on'


class PrivacyTest(unittest.TestCase):
    def setUp(self):
        warnings.filterwarnings('ignore', category=ResourceWarning, module='asm_registrar')
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def session(self, fixture, door):
        f = support.requester_fixture(fixture)
        if door == 'combined':  # the vague requester's "I don't know" to q4 and q7 (core) would hold the brief: answered here
            f = dict(f, answers=dict(f['answers'], q4='It must never send anything outside the firm.', q7='The UK only; our own lease data.'))
        sid = sessions.create(self.ctx, product=f['product'], requester=f['requester'], business_line='Leasing',
                              operator=OPERATOR, door=door)['session_id']
        if door == 'combined':
            sessions.add_sources(self.ctx, sid, [str(support.FIXTURES / 'synthetic-trap-source.md')])
            if pdftext.version():  # D39: a PDF read for its text is recorded without its name, folder or text
                sessions.add_sources(self.ctx, sid, [pdfs.text(self.ctx.home / 'synthetic-trap-source.pdf', [[PDF_LINE]])])
            doors.ingest_preview(self.ctx, sid)
        for q, text in f['answers'].items():
            sessions.save_answer(self.ctx, sid, q, text)
            sessions.save_answer(self.ctx, sid, q, text + ' (as corrected)')
        doors.build_request(self.ctx, sid)
        stops.advance(self.ctx, sid, 'brief')
        if door == 'form':  # the check fails twice, so the operator goes on with a reason
            with mock.patch.dict(os.environ, {'PRD_REHEARSAL_SCENARIO': 'review-fails'}):
                support.checked(self.ctx, sid, None)
                support.checked(self.ctx, sid, None)
            threshold.dismiss_review(self.ctx, sid, REVIEW_SKIPPED)
        else:
            st = support.checked(self.ctx, sid, None)
            self.questions += [f['question'] for f in st['followups']]
            threshold.answer_followup(self.ctx, sid, st['followups'][0]['id'], FOLLOWUP_ANSWER)
            for fu in st['followups'][1:]:
                threshold.dismiss_followup(self.ctx, sid, fu['id'], DISMISSED)
        doors.build_request(self.ctx, sid)  # request.yaml now carries the follow-ups
        stops.advance(self.ctx, sid, 'decision')
        return sid, f

    def test_no_personal_data_in_any_event(self):
        settings.set_value(self.ctx, 'operator', OPERATOR)
        self.questions = []
        secrets = [BOARD, APPROVER, OPERATOR, CONDITIONS, REASON, PDF_LINE, 'synthetic-trap-source', str(self.ctx.home), '/Users/',
                   FOLLOWUP_ANSWER, DISMISSED, REVIEW_SKIPPED, 'Jane Roe']
        for fixture, door, outcome, extra in (('complete', 'interview', 'approved with conditions', {'conditions': CONDITIONS}),
                                              ('adversarial', 'form', 'returned', {'reason': REASON}),
                                              ('vague', 'combined', 'approved', {})):
            sid, f = self.session(fixture, door)
            secrets += [f['requester']] + [a for a in f['answers'].values() if len(a) >= 8]
            pv = decision.preview(self.ctx, sid, outcome, instructor=BOARD, approver=APPROVER, **extra)
            decision.record(self.ctx, sid, pv['instruction']['instruction_id'])
        pv = decision.preview(self.ctx, sid, 'approved', instructor=BOARD)  # left pending, then purged
        support.owner_unlock(self.ctx)
        sessions.delete(self.ctx, sid)
        self.assertNotIn(pv['instruction']['instruction_id'], self.ctx.pending_decisions)
        rows = self.ctx.store.query('SELECT kind, payload_json FROM session_events')
        self.assertGreater(len(rows), 60)
        secrets += self.questions  # the review's questions may quote the requester: never in an event
        kinds = {r['kind'] for r in rows}
        self.assertTrue({'review_run', 'review_failed', 'review_dismissed', 'followup_answered', 'followup_dismissed'} <= kinds, kinds)
        for r in rows:
            for s in secrets:
                self.assertNotIn(s, r['payload_json'], '%s event holds %r' % (r['kind'], s))
                self.assertNotIn(json.dumps(s)[1:-1], r['payload_json'])
        self.assertEqual(self.ctx.store.query("SELECT DISTINCT kind FROM personal WHERE session_id IS NULL"), [{'kind': 'operator_default'}])


if __name__ == '__main__':
    unittest.main()
