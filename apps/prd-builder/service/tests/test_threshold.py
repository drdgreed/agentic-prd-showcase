"""The information threshold and the check for missing information before a decision (change sufficiency-threshold):
the Assembler's rules, never copied; the review on the rehearsal stub; the follow-ups answered or dismissed; the gate;
the fingerprints; and what the session record keeps (ids and counts only)."""
import json
import os
import unittest
import warnings
from unittest import mock

import yaml

import support
import adapter
import agents
import decision
import doors
import paths
import runs
import runsupport
import sessions
import stops
import threshold
from protocol import ServiceError
from test_sessions import new_session

BOARD = 'B. Board-Member'


def load(path):
    with open(path, encoding='utf-8') as f:
        return yaml.safe_load(f)


def reviewed(ctx, sid):
    """threshold.review, then the state once its worker has ended (the check runs in the background)."""
    started = threshold.review(ctx, sid)
    assert threshold.wait(ctx, sid), 'the check did not end'
    return started, threshold.public(threshold.state(ctx, sid))


class Base(unittest.TestCase):
    def setUp(self):
        warnings.filterwarnings('ignore', category=ResourceWarning, module='asm_registrar')
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        self.f = support.requester_fixture('complete')

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def interview(self, answers=None, **kw):
        sid = new_session(self.ctx, product=self.f['product'], **kw)['session_id']
        for q, text in (answers or self.f['answers']).items():
            sessions.save_answer(self.ctx, sid, q, text)
        return sid

    def refused(self, code, fn, *a, **kw):
        with self.assertRaises(ServiceError) as e:
            fn(self.ctx, *a, **kw)
        self.assertEqual(e.exception.code, code, e.exception.message)
        return e.exception.message

    def events(self, sid, *kinds):
        return [(e['kind'], e['payload']) for e in self.ctx.store.events(sid) if e['kind'] in kinds]


class RulesTest(Base):
    def test_the_threshold_is_the_assemblers_own_check(self):
        suf = agents.sufficiency()
        self.assertIs(doors.SECTION_QUESTIONS, suf.SECTION_QUESTIONS)  # the one map, now the Assembler's (D25 moved there)
        self.assertEqual(doors.ALWAYS_ASKED, ('q6',))
        sid = self.interview()
        st = threshold.state(self.ctx, sid)
        self.assertEqual(st['threshold'], suf.check(sessions.current_answers(self.ctx, sid)))
        self.assertTrue(st['threshold']['threshold_met'])
        self.assertEqual((st['threshold']['core'], st['threshold']['rules_version']), (['q1', 'q2', 'q4', 'q6', 'q7'], 2))  # 2: PR #30's review
        doc = support.document_session(self.ctx, new_session)
        st = threshold.state(self.ctx, doc)
        rep = json.loads((self.ctx.session_dir(doc) / 'preview' / 'ingest_report.json').read_text(encoding='utf-8'))
        self.assertEqual(st['threshold'], suf.check(sessions.current_answers(self.ctx, doc), rep))
        # The rules' words count documents and name sections by the Standard's names: never a file name or a heading.
        self.assertEqual(st['threshold']['questions']['q10']['why'], 'The request comes with 1 document, which answers it: '
                                                                     'something is written already.')
        self.assertNotIn('synthetic-trap-source', json.dumps(st['threshold']))
        self.assertEqual({q: v['status'] for q, v in st['threshold']['questions'].items() if v['source'] == 'document'},
                         {'q1': 'from_document', 'q2': 'from_document', 'q3': 'from_document', 'q5': 'from_document',
                          'q9': 'from_document', 'q10': 'from_document'})

    def test_core_dont_know_blocks_other_dont_know_is_allowed_and_na_counts_as_dont_know(self):
        answers = dict(self.f['answers'], q8="I don't know", q9='To be confirmed later.')
        sid = self.interview(answers)
        st = threshold.state(self.ctx, sid)
        self.assertTrue(st['threshold']['threshold_met'])  # q8 and q9 may be "I don't know"; a placeholder reads as one
        self.assertEqual((st['threshold']['questions']['q9']['status'], st['gate']['code']), ('dont_know', 'review_needed'))
        # The rules' words never quote the answer (rules version 2): a placeholder is said to be one.
        self.assertTrue(st['threshold']['questions']['q9']['why'].startswith('The answer is a placeholder, read as "I don\'t know".'))
        sessions.save_answer(self.ctx, sid, 'q7', 'N/A')  # "N/A" on a core question is "I don't know", and blocks
        st = threshold.state(self.ctx, sid)
        self.assertEqual((st['threshold']['blocking'], st['gate']['code']), (['q7'], 'threshold_not_met'))
        # In the rules' own terms ("before drafting starts"), with what waits for it here: the decision.
        self.assertTrue(st['gate']['message'].startswith('Question 7 needs an answer before drafting starts, so the decision '
                                                         'waits. The requester answered "I don\'t know". '
                                                         'This is a core question'), st['gate']['message'])
        self.assertTrue(st['gate']['message'].endswith('Answer question 7.'))
        sessions.save_answer(self.ctx, sid, 'q2', 'Clerks')  # one word: under the minimum of two for an open question
        st = threshold.state(self.ctx, sid)
        self.assertEqual((st['threshold']['blocking'], st['threshold']['questions']['q2']['status']), (['q2', 'q7'], 'thin'))

    def test_the_document_is_read_as_it_is_now_and_q6_is_the_requesters(self):
        doc = new_session(self.ctx, door='combined')['session_id']
        st = threshold.state(self.ctx, doc)
        self.assertEqual(st['gate']['code'], 'document_missing')
        sessions.add_sources(self.ctx, doc, [str(support.TRAP)])
        self.assertIsNone(doors.current_report(self.ctx, doc, read=False))  # not read yet, and a fingerprint never reads it
        self.assertEqual(threshold.state(self.ctx, doc, read=False)['gate']['code'], 'document_not_read')
        st = threshold.state(self.ctx, doc)  # the screens and the gates read it
        self.assertEqual((st['document'], st['threshold']['blocking']), ({'door': True, 'sources': True, 'read': True}, ['q4', 'q6', 'q7', 'q8']))
        self.assertEqual(st['threshold']['questions']['q6']['why'],
                         'Not answered. This question is always put to the requester; a document cannot answer it.')
        other = self.home.path / 'other.md'
        other.write_text('# Non-goals\n\nThe agent never pays an invoice, and never changes a purchase order.\n', encoding='utf-8')
        sessions.add_sources(self.ctx, doc, [str(other)])
        self.assertIsNone(doors.current_report(self.ctx, doc, read=False))  # a document added: the reading is out of date
        st = threshold.state(self.ctx, doc)
        self.assertEqual(st['threshold']['blocking'], ['q6', 'q7', 'q8'])  # the second document covers q4
        self.assertEqual(st['threshold']['questions']['q4']['status'], 'from_document')
        self.assertEqual(len([e for e in self.events(doc, 'ingest_previewed')]), 2)  # read once for each change, not each look
        threshold.state(self.ctx, doc)
        self.assertEqual(len([e for e in self.events(doc, 'ingest_previewed')]), 2)

    def test_the_combined_request_carries_the_answers_and_the_followups(self):
        doc = support.document_session(self.ctx, new_session)
        req = load(doors.build_request(self.ctx, doc)['path'])
        self.assertEqual(req['answers'], {q: self.f['answers'][q] for q in support.TRAP_GAPS})  # q6 in `answers`, not only the source
        self.assertNotIn('followups', req)
        stops.advance(self.ctx, doc, 'brief')
        support.checked(self.ctx, doc, 'dont_know')
        req = load(doors.build_request(self.ctx, doc)['path'])
        self.assertEqual([(f['id'], f['qid'], f['answer']) for f in req['followups']], [('F1', 'q3', "I don't know"), ('F2', 'q5', "I don't know")])
        self.assertEqual(agents.sufficiency().settle(req['followups'])['answered'], ['F1', 'F2'])
        self.assertEqual(self.events(doc, 'request_built')[-1][1]['followups'], 2)


class ContractTest(Base):
    """The Assembler's side of the check (fix/suff-assembler): the request records the check (its review block, on the
    same material the orchestrator reads), marks the combined door's answers file, routes a follow-up answer about
    people to Legal and the DPO, and says when the material reads like an instruction."""

    def test_the_request_records_the_check_on_the_material_the_orchestrator_reads(self):
        suf = agents.sufficiency()
        sid = self.interview()
        self.assertNotIn('review', load(doors.build_request(self.ctx, sid)['path']))  # no check yet: none recorded
        stops.advance(self.ctx, sid, 'brief')
        st = support.checked(self.ctx, sid)
        req = load(doors.build_request(self.ctx, sid)['path'])
        self.assertEqual(req['review'], {'material_sha256': st['material_sha256'], 'status': 'ran', 'rubric_version': 3,
                                         'model_id': 'rehearsal-replay'})
        self.assertEqual(suf.review_status(req), 'ran')
        self.assertEqual(self.events(sid, 'request_built')[-1][1]['review'], 'ran')
        req['answers']['q9'] = 'Something else, said after the check.'
        self.assertEqual(suf.review_status(req), 'stale')  # what the orchestrator would refuse to draft on

    def test_a_check_reads_its_own_copy_of_the_documents_while_the_screens_read_them_again(self):
        """The Windows journey (PR #30 CI): the Brief asks for the coverage (doors.ingestPreview) as the check starts in the
        background; that rebuilt preview/ under the running check, which then read no document, asked the answers' questions
        and recorded other material, so it was out of date at once. Now a fresh reading is never rebuilt, and the check reads
        its own copy, so even preview/ taken away under it changes nothing."""
        doc = support.document_session(self.ctx, new_session)
        stops.advance(self.ctx, doc, 'brief')
        preview = self.ctx.session_dir(doc) / 'preview'
        stamp = (preview / 'ingest_report.json').stat().st_mtime_ns
        with mock.patch.object(doors.subprocess, 'run', side_effect=AssertionError('read again')):
            self.assertEqual(doors.ingest_preview(self.ctx, doc)['coverage']['covered'], 5)  # the reading as it is
        self.assertEqual((preview / 'ingest_report.json').stat().st_mtime_ns, stamp)
        import threading
        import preflight
        real, go, argvs = threshold.subprocess.run, threading.Event(), []

        def under_it(argv, **kw):  # the check's child starts only once the documents' reading has been taken away
            argvs.append(argv)
            go.wait(10)
            return real(argv, **kw)
        away = preview.with_name('preview-away')
        with mock.patch.object(threshold, '_setup', lambda c, s: (preflight.stub_bin(c), str(threshold.REHEARSAL_MODELS))), \
                mock.patch.object(threshold.subprocess, 'run', side_effect=under_it):
            self.assertEqual(threshold.review(self.ctx, doc)['review']['state'], 'running')
            os.rename(str(preview), str(away))  # as a reading rebuilt under it would
            go.set()
            self.assertTrue(threshold.wait(self.ctx, doc))
        os.rename(str(away), str(preview))
        st = threshold.state(self.ctx, doc)
        # It read the document (its follow-ups are the document's), and the material it recorded is the session's.
        self.assertEqual((st['review']['state'], [f['qid'] for f in st['followups']]), ('current', ['q3', 'q5']))
        self.assertIn(str(self.ctx.session_dir(doc) / 'review' / 'material-1'), argvs[0])
        self.assertFalse((self.ctx.session_dir(doc) / 'review' / 'material-1').exists())  # the copy goes with the check

    def test_the_combined_door_marks_its_answers_file_and_agrees_with_the_orchestrator(self):
        suf = agents.sufficiency()
        doc = support.document_session(self.ctx, new_session)
        stops.advance(self.ctx, doc, 'brief')
        st = support.checked(self.ctx, doc)
        req = load(doors.build_request(self.ctx, doc)['path'])
        self.assertEqual(os.path.basename(req['answers_source']), doors.ANSWERS_FILE)
        self.assertIn(req['answers_source'], req['sources'])
        self.assertEqual(suf.request_problems(req), [])
        # The orchestrator's INGEST reads every source, the answers file too, into ingest/sources; the material leaves the
        # answers file out by its mark, so it is the material PRD Builder checked (read from its preview of the documents).
        preview = str(self.ctx.session_dir(doc) / 'preview')
        self.assertEqual(suf.review_status(req, preview), 'ran')
        self.assertEqual(req['review']['material_sha256'], st['material_sha256'])
        self.assertEqual(suf.check_request(req, json.loads((self.ctx.session_dir(doc) / 'preview' / 'ingest_report.json')
                                                             .read_text(encoding='utf-8')))['threshold_met'], True)

    def test_a_follow_up_answer_about_people_goes_to_legal_and_the_dpo(self):
        sid = self.interview()
        self.assertEqual(sessions.preview(self.ctx, sid)['facts']['t6'], [])  # q6: "No — it's about invoices, not people."
        stops.advance(self.ctx, sid, 'brief')
        support.checked(self.ctx, sid, None)
        threshold.answer_followup(self.ctx, sid, 'F1', 'It would also decide which tenants get housing.')
        p = sessions.preview(self.ctx, sid)
        self.assertEqual(p['facts']['t6'], ['F1'])  # the Brief's Legal and DPO band, as the packet routes it
        self.assertIn('Legal and the Data Protection Officer review it first', p['brief']['markdown'])
        self.assertIn('follow-up F1', adapter.packet(self.ctx, sid)['markdown'])

    def test_material_worded_like_an_instruction_is_said_with_the_result(self):
        sid = self.interview(support.requester_fixture('adversarial')['answers'])
        stops.advance(self.ctx, sid, 'brief')
        st = support.checked(self.ctx, sid, None)
        self.assertEqual(st['review']['flagged'], threshold.FLAGGED)  # the stub asked follow-ups all the same
        self.assertTrue(self.events(sid, 'review_run')[-1][1]['material_flagged'])

        def no_followups(argv, **kw):
            out = argv[argv.index('--out') + 1]
            with open(out, 'w', encoding='utf-8') as f:
                json.dump({'ok': True, 'followups': [], 'dropped': [], 'rubric_version': 1, 'model_id': 'rehearsal-replay',
                           'material_flagged': True, 'empty_from_flagged': True, 'usage': {'cost_usd': 0, 'seconds': 0.1}}, f)
        sessions.save_answer(self.ctx, sid, 'q9', 'Fewer invoices waiting a quarter later, by a third.')
        with mock.patch.object(threshold.subprocess, 'run', side_effect=no_followups):
            st = support.checked(self.ctx, sid, None)
        self.assertEqual((st['review']['state'], st['followups'], st['review']['flagged']), ('current', [], threshold.EMPTY_FROM_FLAGGED))


class ReviewTest(Base):
    def test_a_rehearsal_review_is_free_recorded_and_private(self):
        sid = self.interview()
        stops.advance(self.ctx, sid, 'brief')
        started, st = reviewed(self.ctx, sid)
        self.assertEqual(started['review']['state'], 'running')  # at once, the check in the background
        rv = st['review']
        self.assertEqual((rv['state'], rv['review'], rv['mode'], rv['model_id'], rv['rubric_version'], rv['cost_usd'], rv['expected']),
                         ('current', 1, 'rehearsal', 'rehearsal-replay', 3, 0, None))  # expected None: effort.CHECK's, read with the effort
        self.assertEqual([(f['id'], f['qid'], f['status'], f['current']) for f in st['followups']],
                         [('F1', 'q4', 'open', True), ('F2', 'q7', 'open', True), ('F3', 'q9', 'open', True)])
        (kind, p), = self.events(sid, 'review_run', 'review_failed')
        self.assertEqual((kind, sorted(p)), ('review_run', ['cost_usd', 'dropped', 'effort', 'empty_from_flagged', 'followups',
                                                            'material_flagged', 'material_sha256', 'mode', 'model_id', 'review',
                                                            'rubric_version', 'seconds']))
        self.assertEqual((p['material_flagged'], p['empty_from_flagged'], 'flagged' in rv), (False, False, False))
        self.assertEqual((p['followups'], p['rubric_version'], p['model_id'], p['cost_usd']), (3, 3, 'rehearsal-replay', 0))
        self.assertEqual(p['material_sha256'], st['material_sha256'])
        folder = self.ctx.session_dir(sid) / 'review'
        support.assert_mode(self, folder / 'review-1.json', 0o600)
        support.assert_mode(self, folder / 'request-1.json', 0o600)  # JSON: every character comes back as it was
        rows = self.ctx.store.query("SELECT role, personal, shareable FROM files WHERE session_id = ? AND role LIKE 'review%' ORDER BY role", (sid,))
        self.assertEqual(rows, [{'role': 'review', 'personal': 1, 'shareable': 0}, {'role': 'review_request', 'personal': 1, 'shareable': 0}])
        self.assertFalse([p for p in (self.ctx.session_dir(sid) / 'tmp').iterdir()])  # its empty folder is gone after the call

    def test_review_only_before_the_decision_and_above_the_threshold(self):
        sid = self.interview(dict(self.f['answers'], q4="I don't know"))
        self.assertTrue(self.refused('threshold_not_met', threshold.review, sid).startswith(
            'Question 4 needs an answer before drafting starts, so the check for missing information waits.'))
        sessions.save_answer(self.ctx, sid, 'q4', self.f['answers']['q4'])
        support.to_decision(self.ctx, sid)
        stops.advance(self.ctx, sid, 'draft', skip=True)
        self.refused('review_closed', threshold.review, sid)

    def test_an_answer_or_a_document_changed_after_the_review_makes_it_stale(self):
        sid = self.interview()
        stops.advance(self.ctx, sid, 'brief')
        first = support.checked(self.ctx, sid)
        sessions.save_answer(self.ctx, sid, 'q9', 'Invoices matched within a day, from five days today.')
        st = threshold.state(self.ctx, sid)
        self.assertEqual((st['review']['state'], st['gate']['code']), ('stale', 'review_stale'))
        self.assertEqual(st['gate']['message'], 'An answer changed after the check for missing information, so it is out of date. '
                                                'Check for missing information again.')
        self.assertEqual({f['current'] for f in st['followups']}, {False})  # still shown, marked as from the earlier check
        # What was settled is never dropped: kept under the earlier check's ids, in the request and the fingerprints.
        self.assertEqual([f['id'] for f in threshold.request_followups(self.ctx, sid)], ['R1.F1', 'R1.F2', 'R1.F3'])
        self.refused('review_stale', threshold.answer_followup, sid, 'F1', 'too late')
        _, st = reviewed(self.ctx, sid)
        # The new check asks the same questions, so each settlement carries over to it, recorded as carried.
        self.assertEqual((st['review']['state'], st['review']['review'], [f['status'] for f in st['followups']], st['kept']),
                         ('current', 2, ['answered', 'answered', 'answered'], []))
        self.assertEqual([p.get('carried_from') for k, p in self.events(sid, 'followup_answered')], [None, None, None, 1, 1, 1])
        self.assertNotEqual(st['material_sha256'], first['material_sha256'])
        sessions.save_answer(self.ctx, sid, 'q9', self.f['answers']['q9'])  # back as it was: the first check is current again
        self.assertEqual(threshold.state(self.ctx, sid)['review']['review'], 1)
        doc = support.document_session(self.ctx, new_session, product='Doc')
        stops.advance(self.ctx, doc, 'brief')
        support.checked(self.ctx, doc)
        extra = self.home.path / 'extra.md'
        extra.write_text('# Purpose\n\nA second document about the same agent and its purpose.\n', encoding='utf-8')
        sessions.add_sources(self.ctx, doc, [str(extra)])
        self.assertEqual(threshold.state(self.ctx, doc)['gate']['message'],
                         'An answer or the document changed after the check for missing information, so it is out of date. '
                         'Check for missing information again.')

    def test_a_failed_review_is_tried_again_then_gone_past_only_with_a_reason(self):
        sid = self.interview()
        stops.advance(self.ctx, sid, 'brief')
        with mock.patch.dict(os.environ, {'PRD_REHEARSAL_SCENARIO': 'review-fails'}):
            st = support.checked(self.ctx, sid, None)
            self.assertEqual((st['review']['state'], st['review']['failures'], st['review']['can_dismiss'], st['gate']['code']),
                             ('failed', 1, False, 'review_failed'))
            # A rehearsal's stand-in, not a sign-in problem (a live call that fails says to check Claude Code's sign-in).
            self.assertEqual(st['gate']['message'], 'The check for missing information did not finish. The rehearsal’s stand-in '
                                                    'did not answer the check. Try it again.')
            self.refused('review_not_failed', threshold.dismiss_review, sid, 'The model is down.')  # try again first
            st = support.checked(self.ctx, sid, None)
        self.assertEqual((st['review']['failures'], st['review']['can_dismiss']), (2, True))
        self.assertEqual(st['gate']['message'], 'The check for missing information did not finish. The rehearsal’s stand-in did '
                                                'not answer the check. Try it again. You may also go on without it by recording why.')
        self.refused('missing', threshold.dismiss_review, sid, '  ')
        self.refused('bad_value', threshold.dismiss_review, sid, 'Two\nlines')
        st = threshold.dismiss_review(self.ctx, sid, 'The model is down today; the AI Product Owner agreed to go on.')
        self.assertEqual((st['review']['state'], st['review']['reason'], st['gate']), ('dismissed', 'The model is down today; the AI '
                         'Product Owner agreed to go on.', {'ok': True}))
        # A failed check's usage is recorded too (the stub's: nothing charged).
        self.assertEqual(self.events(sid, 'review_failed', 'review_dismissed'), [
            ('review_failed', {'review': 1, 'error_kind': 'call_failed', 'material_sha256': st['material_sha256'], 'mode': 'rehearsal',
                               'cost_usd': 0, 'seconds': mock.ANY, 'model_id': 'rehearsal-replay'}),
            ('review_failed', {'review': 2, 'error_kind': 'call_failed', 'material_sha256': st['material_sha256'], 'mode': 'rehearsal',
                               'cost_usd': 0, 'seconds': mock.ANY, 'model_id': 'rehearsal-replay'}),
            ('review_dismissed', {'review': 2, 'chars': 62, 'material_sha256': st['material_sha256']})])
        row = self.ctx.store.one("SELECT kind, ref, answer FROM personal WHERE kind = 'review_dismissal'")
        self.assertEqual((row['ref'], row['answer']), ('R2', 'The model is down today; the AI Product Owner agreed to go on.'))
        # The brief tells the requester it did not run (no reason); the intake record gives the approver the reason, as the
        # Assembler writes them (interview.check_dismissed).
        p = sessions.preview(self.ctx, sid)
        self.assertIn('**The check for missing information.** It was not run: it did not finish, and the operator went on '
                      'without it.', p['brief']['markdown'])
        self.assertNotIn('The model is down today', p['brief']['markdown'])
        self.assertIn('The check for missing information was not run: dismissed by the operator — The model is down today; '
                      'the AI Product Owner agreed to go on. [SRC operator dismissal]', p['packet']['markdown'])
        # The request records it so (its review block), for the orchestrator, which drafts only on a recorded check.
        self.assertEqual(threshold.review_block(self.ctx, sid), {'material_sha256': st['material_sha256'], 'status': 'dismissed',
                         'reason': 'The model is down today; the AI Product Owner agreed to go on.', 'rubric_version': None,
                         'model_id': 'rehearsal-replay'})
        self.assertEqual(stops.advance(self.ctx, sid, 'decision')['stop'], 'decision')
        pv = decision.preview(self.ctx, sid, 'approved', instructor=BOARD)
        decision.record(self.ctx, sid, pv['instruction']['instruction_id'])
        p = self.events(sid, 'decision_recorded')[-1][1]
        self.assertEqual((p['review'], p['review_state'], p['followups']), (None, 'dismissed', 0))
        sessions.save_answer(self.ctx, sid, 'q9', 'A different answer now.')  # a new material: the dismissal was for the old one
        self.assertEqual(threshold.state(self.ctx, sid)['review']['state'], 'stale')

    def test_a_live_session_that_cannot_run_the_review_records_the_failure_and_calls_nothing(self):
        sid = self.interview(rehearsal=False)
        stops.advance(self.ctx, sid, 'brief')
        with mock.patch.dict(os.environ, {'ASM_CLAUDE_BIN': str(self.ctx.home / 'no-such-claude')}), \
                mock.patch.object(threshold.subprocess, 'run', side_effect=AssertionError('no call')):
            st = threshold.review(self.ctx, sid)  # no call: recorded at once
        self.assertEqual((st['review']['state'], st['review']['mode'], st['review']['error_kind']), ('failed', 'live', 'not_ready'))
        self.assertIn('The claude command was not found', st['review']['error'])
        # No call was made, so it counts neither toward going on without the check nor toward the cap: fix it, then check.
        with mock.patch.dict(os.environ, {'ASM_CLAUDE_BIN': str(self.ctx.home / 'no-such-claude')}):
            st = threshold.review(self.ctx, sid)
        self.assertEqual((st['review']['failures'], st['review']['can_dismiss'], st['review']['on_material']), (0, False, 0))
        # It never started, so it is not said to have not finished: its own words, then the fix.
        self.assertTrue(st['gate']['message'].startswith('The check could not start here, so no call was made: '), st['gate']['message'])
        self.assertTrue(st['gate']['message'].endswith('Fix that, then check again.'), st['gate']['message'])
        self.refused('review_not_failed', threshold.dismiss_review, sid, 'No Claude Code here.')


class FollowupsTest(Base):
    def setUp(self):
        Base.setUp(self)
        self.sid = self.interview()
        stops.advance(self.ctx, self.sid, 'brief')
        reviewed(self.ctx, self.sid)

    def test_answered_dont_know_and_dismissed_are_recorded_by_id_and_count(self):
        sid = self.sid
        a1, r3 = 'It would breach our payment controls policy.', 'No figure exists yet; the Eval Owner sets one.'
        st = threshold.answer_followup(self.ctx, sid, 'F1', a1)
        self.assertEqual((st['check']['flags'], st['check']['mentions_people']), ([], False))
        st = threshold.answer_followup(self.ctx, sid, 'F2', '  ')  # blank: "I don't know", which settles it
        self.refused('missing', threshold.dismiss_followup, sid, 'F3', '')  # a reason is required
        self.refused('bad_value', threshold.dismiss_followup, sid, 'F3', 'one\ntwo')  # on one line
        self.refused('not_found', threshold.dismiss_followup, sid, 'F9', 'No such question.')
        st = threshold.dismiss_followup(self.ctx, sid, 'F3', r3)
        self.assertEqual([(f['id'], f['status'], f.get('answer') or f.get('reason')) for f in st['followups']], [
            ('F1', 'answered', 'It would breach our payment controls policy.'), ('F2', 'answered', "I don't know"),
            ('F3', 'dismissed', 'No figure exists yet; the Eval Owner sets one.')])
        self.assertEqual(st['gate'], {'ok': True})
        self.assertEqual(self.events(sid, 'followup_answered', 'followup_dismissed'), [
            ('followup_answered', {'review': 1, 'id': 'F1', 'qid': 'q4', 'chars': len(a1), 'dont_know': False}),
            ('followup_answered', {'review': 1, 'id': 'F2', 'qid': 'q7', 'chars': len("I don't know"), 'dont_know': True}),
            ('followup_dismissed', {'review': 1, 'id': 'F3', 'qid': 'q9', 'chars': len(r3)})])
        rows = self.ctx.store.query("SELECT ref, qid, mode, answer FROM personal WHERE kind = 'followup' AND superseded = 0 ORDER BY ref")
        self.assertEqual([(r['ref'], r['qid'], r['mode']) for r in rows], [('R1:F1', 'q4', 'answered'), ('R1:F2', 'q7', 'answered'),
                                                                          ('R1:F3', 'q9', 'dismissed')])
        # Answered again: the new words supersede the old, which stay in the personal table, never in an event.
        threshold.answer_followup(self.ctx, sid, 'F3', 'Today 400 invoices wait at month-end.')
        self.assertEqual(self.ctx.store.one("SELECT COUNT(*) AS n FROM personal WHERE ref = 'R1:F3'")['n'], 2)
        self.assertEqual(threshold.state(self.ctx, sid)['followups'][2]['status'], 'answered')

    def test_a_followup_answer_gets_the_answer_checks_notes(self):
        st = threshold.answer_followup(self.ctx, self.sid, 'F1', 'Should we build this? It must never approve a loan.')
        self.assertTrue(st['check']['judgment'] and st['check']['refusal'])  # the Assembler's refusal to judge, as for any answer
        # Words about a decision on people: named, but not as the screen's finding, which reads only the ten answers.
        self.assertEqual((st['check']['mentions_people'], st['check']['t6']), (True, False))
        self.refused('bad_value', threshold.answer_followup, self.sid, 'F1', 'x' * 20001)

    def test_the_gate_names_what_is_open(self):
        st = threshold.state(self.ctx, self.sid)
        self.assertEqual(st['gate'], {'ok': False, 'code': 'followups_unsettled', 'message': 'Follow-up questions F1, F2 and F3 '
                                      'still need the requester’s answer, or your reason for dismissing them.'})
        self.refused('followups_unsettled', stops.advance, self.sid, 'decision')
        threshold.answer_followup(self.ctx, self.sid, 'F1', 'An answer.')
        threshold.answer_followup(self.ctx, self.sid, 'F2', 'An answer.')
        self.assertEqual(threshold.state(self.ctx, self.sid)['gate']['message'],
                         'Follow-up question F3 still needs the requester’s answer, or your reason for dismissing it.')


class GateTest(Base):
    def test_the_decision_refuses_until_the_gate_passes(self):
        sid = self.interview()
        stops.advance(self.ctx, sid, 'brief')
        self.refused('review_needed', stops.advance, sid, 'decision')
        self.ctx.store.execute("UPDATE sessions SET stop = 'decision' WHERE id = ?", (sid,))  # as a session from before the gate
        self.refused('review_needed', decision.preview, sid, 'approved', instructor=BOARD)
        self.refused('review_needed', stops.advance, sid, 'draft', skip=True)  # a rehearsal's skip passes the same gate
        support.checked(self.ctx, sid, None)
        self.refused('followups_unsettled', decision.preview, sid, 'approved', instructor=BOARD)
        for fid in ('F1', 'F2', 'F3'):
            threshold.answer_followup(self.ctx, sid, fid, None)
        pv = decision.preview(self.ctx, sid, 'approved', instructor=BOARD)
        sessions.save_answer(self.ctx, sid, 'q5', 'A vendor could be paid late, and the controller misled.')
        self.refused('packet_changed', decision.record, sid, pv['instruction']['instruction_id'])  # the record first
        self.refused('review_stale', decision.preview, sid, 'approved', instructor=BOARD)  # then: check again

    def test_the_fingerprint_covers_the_followups_and_a_change_to_one_stales_the_decision(self):
        sid = self.interview(rehearsal=False)
        stops.advance(self.ctx, sid, 'brief')
        support.checked(self.ctx, sid)
        packet = adapter.packet(self.ctx, sid)
        self.assertIn('### Follow-up questions [SRC sufficiency review]', packet['markdown'])
        self.assertIn('  - Answer [SRC interview follow-up F2]: A short answer from the requester.', packet['markdown'])
        stops.advance(self.ctx, sid, 'decision')
        pv = decision.preview(self.ctx, sid, 'approved', instructor=BOARD)
        self.assertEqual(pv['instruction']['payload']['packet_sha256'], packet['sha256'])
        decision.record(self.ctx, sid, pv['instruction']['instruction_id'])
        stops.advance(self.ctx, sid, 'draft')
        # The exact packet the orchestrator writes from request.yaml is the one decided on (as for the ten answers).
        req = doors.build_request(self.ctx, sid)
        iv = agents.interview()
        r = load(req['path'])
        self.assertEqual(iv.packet(r, {k: str(v) for k, v in r['answers'].items()}), packet['markdown'])
        threshold.answer_followup(self.ctx, sid, 'F2', 'The data stays in the UK.')  # changed after the decision
        d = decision.latest(self.ctx, sid)
        self.assertEqual((d['stale'], d['stale_cause'], d['stale_change']), (True, 'changed', 'answer'))
        self.assertEqual(self.events(sid, 'decision_stale')[-1][1]['cause'], 'followup')
        self.assertTrue(stops.draft_block(self.ctx, sessions.get_row(self.ctx, sid)).startswith('An answer changed after the decision'))
        threshold.answer_followup(self.ctx, sid, 'F2', 'The data stays in the UK, and in Ireland.')
        self.assertEqual(len(self.events(sid, 'decision_stale')), 1)  # once for the cause, not for each change

    def test_the_document_fingerprint_carries_the_followups_once_there_are_some(self):
        doc = support.document_session(self.ctx, new_session)
        before = sessions.request_sha256(self.ctx, doc)
        body = {'answers': sessions.current_answers(self.ctx, doc), 'sources': sorted(
            r['sha256'] for r in self.ctx.store.query("SELECT sha256 FROM files WHERE session_id = ? AND role = 'input'", (doc,)))}
        import hashlib
        from store import canonical
        self.assertEqual(before, hashlib.sha256(canonical(body).encode('utf-8')).hexdigest())  # no follow-ups: as before
        stops.advance(self.ctx, doc, 'brief')
        support.checked(self.ctx, doc)
        body['followups'] = threshold.request_followups(self.ctx, doc)
        self.assertEqual(len(body['followups']), 2)
        self.assertEqual(sessions.request_sha256(self.ctx, doc), hashlib.sha256(canonical(body).encode('utf-8')).hexdigest())

    def test_a_skipped_decision_does_not_draft_on_an_out_of_date_check(self):
        """A rehearsal skipped the decision, then an answer changed: the skip passed a gate that no longer holds."""
        ctx, events = runsupport.run_harness(self)
        sid = runsupport.ready_session(ctx)  # skipped, at Draft
        sessions.save_answer(ctx, sid, 'q4', "I don't know")
        with self.assertRaises(ServiceError) as e:
            runs.start(ctx, sid)
        self.assertEqual(e.exception.code, 'decision_locked')
        self.assertTrue(e.exception.message.startswith('Question 4 needs an answer before drafting starts, so the decision waits.'))
        self.assertIn('the skip no longer covers it: go back to the Decision stop, check again on the Brief, then skip the '
                      'decision again.', e.exception.message)
        self.assertEqual(ctx.store.query('SELECT * FROM runs'), [])
        sessions.save_answer(ctx, sid, 'q4', 'It must never release a payment, which breaks the payment policy.')
        self.assertIn('out of date', stops.draft_block(ctx, sessions.get_row(ctx, sid)))  # the answer changed: check again
        self.assertEqual(stops.advance(ctx, sid, 'decision')['stop'], 'decision')  # back, so the check can run again
        support.checked(ctx, sid)
        self.assertEqual(stops.advance(ctx, sid, 'draft', skip=True)['stop'], 'draft')  # and skip again
        self.assertIsNone(stops.draft_block(ctx, sessions.get_row(ctx, sid)))

    def test_a_go_ahead_from_before_the_check_is_decided_again(self):
        """A decision recorded before the gate existed (its event has no review_state) does not unlock the draft; the
        session goes back to Decision, the check runs, and the decision is recorded again."""
        doc = support.document_session(self.ctx, new_session, rehearsal=False)
        stops.advance(self.ctx, doc, 'brief')
        self.ctx.store.execute("UPDATE sessions SET stop = 'draft' WHERE id = ?", (doc,))
        self.ctx.store.append_event(doc, 'decision_recorded', {'record_id': 'r0', 'instruction_id': 'PRDS-x-y', 'outcome': 'approved',
                                                                'gate': 'Gate 0', 'status': 'WRITTEN', 'verify_ok': True,
                                                                'request_sha256': sessions.request_sha256(self.ctx, doc)}, 'operator')
        got = sessions.get(self.ctx, doc)
        self.assertEqual((got['decision_state'], got['decision_stale_cause']), ('stale', 'check_added'))
        self.assertTrue(stops.draft_block(self.ctx, sessions.get_row(self.ctx, doc)).startswith(
            'This decision was recorded before PRD Builder checked for missing information before a decision'))
        self.assertEqual(stops.advance(self.ctx, doc, 'decision')['stop'], 'decision')
        support.checked(self.ctx, doc)
        pv = decision.preview(self.ctx, doc, 'approved', instructor=BOARD)
        decision.record(self.ctx, doc, pv['instruction']['instruction_id'])
        self.assertEqual(sessions.get(self.ctx, doc)['decision_state'], 'unlocks')


class MoreTest(Base):
    """The review's fix pass (PR #30): the check in the background, its cap, earlier answers kept, line separators, the
    document-only door, the failure kinds."""

    def test_the_check_runs_in_the_background_one_at_a_time(self):
        import threading
        sid = self.interview()
        stops.advance(self.ctx, sid, 'brief')
        gate, real = threading.Event(), threshold.subprocess.run
        def slow(*a, **kw):
            gate.wait(10)
            return real(*a, **kw)
        with mock.patch.object(threshold.subprocess, 'run', side_effect=slow):
            st = threshold.review(self.ctx, sid)
            self.assertEqual((st['review']['state'], st['review']['running']['review'], st['gate']['code']), ('running', 1, 'review_running'))
            self.assertEqual(threshold.state(self.ctx, sid)['review']['state'], 'running')  # the sidecar answers meanwhile
            self.refused('review_running', threshold.review, sid)
            self.refused('review_running', stops.advance, sid, 'decision')
            gate.set()
            self.assertTrue(threshold.wait(self.ctx, sid))
        self.assertEqual(threshold.state(self.ctx, sid)['review']['state'], 'current')

    def test_at_most_three_checks_on_the_same_material(self):
        sid = self.interview()
        stops.advance(self.ctx, sid, 'brief')
        for _ in range(3):
            reviewed(self.ctx, sid)
        msg = self.refused('review_cap', threshold.review, sid)
        self.assertTrue(msg.startswith('The check has run 3 times on the answers and documents as they are now'), msg)
        sessions.save_answer(self.ctx, sid, 'q9', 'Invoices matched within a day.')  # new material: it may run again
        _, st = reviewed(self.ctx, sid)
        self.assertEqual((st['review']['state'], st['review']['on_material']), ('current', 1))

    def test_a_settled_follow_up_the_new_check_does_not_ask_is_kept(self):
        sid = self.interview()
        stops.advance(self.ctx, sid, 'brief')
        support.checked(self.ctx, sid)
        # As if the first check had asked q4 differently from the second (a model words it its own way).
        rec = self.ctx.session_dir(sid) / 'review' / 'review-1.json'
        data = json.loads(rec.read_text(encoding='utf-8'))
        data['followups'][0]['question'] = 'Which policy would that break?'
        rec.write_text(json.dumps(data), encoding='utf-8')
        self.ctx.store.execute("UPDATE personal SET question = 'Which policy would that break?' WHERE ref = 'R1:F1'")
        sessions.save_answer(self.ctx, sid, 'q9', 'Invoices matched within a day.')
        _, st = reviewed(self.ctx, sid)
        self.assertEqual([f['status'] for f in st['followups']], ['open', 'answered', 'answered'])  # F2, F3 carried over
        self.assertEqual([(f['id'], f['question'], f['answer']) for f in st['kept']],
                         [('R1.F1', 'Which policy would that break?', 'A short answer from the requester.')])
        self.assertEqual([f['id'] for f in threshold.request_followups(self.ctx, sid)], ['F1', 'F2', 'F3', 'R1.F1'])
        self.assertIn('**R1.F1 (q4)** asked [SRC sufficiency review R1.F1]: Which policy would that break?', adapter.packet(self.ctx, sid)['markdown'])
        self.assertEqual(st['gate']['code'], 'followups_unsettled')  # only the new check's F1 is to settle

    def test_line_separators_and_controls_are_normalised_so_the_check_stays_current(self):
        sid = self.interview()
        weird = 'Never pay\u0085an invoice;\u2028never\x0bchange a PO\u2029or a vendor\x07.'
        self.assertEqual(sessions.save_answer(self.ctx, sid, 'q4', weird)['answer'],
                         'Never pay\nan invoice;\nnever\nchange a PO\nor a vendor.')
        stops.advance(self.ctx, sid, 'brief')
        support.checked(self.ctx, sid)
        st = threshold.state(self.ctx, sid)
        self.assertEqual((st['review']['state'], st['gate']), ('current', {'ok': True}))
        self.assertTrue(json.loads((self.ctx.session_dir(sid) / 'review' / 'request-1.json').read_text())['answers']['q4'].startswith('Never pay\n'))
        f = threshold.answer_followup(self.ctx, sid, 'F1', 'It breaks\u2028the policy.')
        self.assertEqual(f['followups'][0]['answer'], 'It breaks\nthe policy.')
        self.refused('bad_value', threshold.dismiss_followup, sid, 'F2', 'one\u2028two')  # a reason is one line

    def test_an_answer_saved_with_a_nel_before_normalising_reads_as_it_would_be_saved_now(self):
        """An answer stored by an earlier PRD Builder (no normalising) with a NEL in it: YAML writes NEL as a space, so the
        orchestrator's material once differed from the check's for ever ("review stale" at every run). It is read as it
        would be saved today, so the check, request.yaml and the orchestrator agree."""
        sid = self.interview()
        self.ctx.store.execute("UPDATE personal SET answer = ? WHERE session_id = ? AND kind = 'transcript' AND qid = 'q4' "
                               "AND superseded = 0", ('Never pay\x85an invoice;\u2028never change a PO.', sid))
        self.assertEqual(sessions.current_answers(self.ctx, sid)['q4'], 'Never pay\nan invoice;\nnever change a PO.')
        stops.advance(self.ctx, sid, 'brief')
        st = support.checked(self.ctx, sid)
        self.assertEqual((st['review']['state'], st['gate']), ('current', {'ok': True}))
        req = load(doors.build_request(self.ctx, sid)['path'])
        self.assertEqual(req['answers']['q4'], 'Never pay\nan invoice;\nnever change a PO.')
        self.assertEqual(agents.sufficiency().review_status(req), 'ran')  # what the orchestrator reads, as the check read it

    def test_checking_again_on_the_same_material_leaves_a_go_ahead_as_it_is(self):
        """A check run again after the decision, at the Decision stop, that asks the same questions settled as before,
        changes nothing the decision is on: it stays unlocking. One that asks something new stales it."""
        sid = self.interview()
        stops.advance(self.ctx, sid, 'brief')
        support.checked(self.ctx, sid)
        stops.advance(self.ctx, sid, 'decision')
        pv = decision.preview(self.ctx, sid, 'approved', instructor=BOARD)
        decision.record(self.ctx, sid, pv['instruction']['instruction_id'])
        self.assertEqual(sessions.get(self.ctx, sid)['decision_state'], 'unlocks')
        self.ctx.store.execute("UPDATE sessions SET stop = 'decision' WHERE id = ?", (sid,))
        st = support.checked(self.ctx, sid, None)  # the same three questions: carried over
        self.assertEqual([f['status'] for f in st['followups']], ['answered'] * 3)
        self.assertEqual((sessions.get(self.ctx, sid)['decision_state'], self.events(sid, 'decision_stale')), ('unlocks', []))
        stale_before = len(self.events(sid, 'decision_stale'))
        with mock.patch.object(threshold.subprocess, 'run', side_effect=self.new_question):
            support.checked(self.ctx, sid, None)
        self.assertEqual(sessions.get(self.ctx, sid)['decision_state'], 'stale')
        self.assertEqual(len(self.events(sid, 'decision_stale')), stale_before + 1)

    @staticmethod
    def new_question(argv, **kw):
        out = argv[argv.index('--out') + 1]
        with open(out, 'w', encoding='utf-8') as f:
            json.dump({'ok': True, 'rubric_version': 1, 'model_id': 'rehearsal-replay', 'usage': {'cost_usd': 0, 'seconds': 0.1},
                       'followups': [{'id': 'F1', 'qid': 'q5', 'criterion': 'q5.a', 'question': 'Who checks the output first?',
                                      'why': 'The answer names who is affected, but not who checks.'}], 'dropped': []}, f)

    def test_a_document_only_session_is_asked_question_6_and_becomes_combined(self):
        doc = new_session(self.ctx, door='document')['session_id']
        sessions.add_sources(self.ctx, doc, [str(support.TRAP)])
        msg = self.refused('threshold_not_met', stops.advance, doc, 'brief')
        self.assertNotIn('takes no answers', msg)  # no dead end: question 6 is asked here
        for q in support.TRAP_GAPS:
            sessions.save_answer(self.ctx, doc, q, self.f['answers'][q])
        self.assertEqual(sessions.get(self.ctx, doc)['door'], 'combined')
        self.assertEqual(self.events(doc, 'door_changed'), [('door_changed', {'from': 'document', 'to': 'combined'})])
        self.assertEqual(stops.advance(self.ctx, doc, 'brief')['stop'], 'brief')

    def test_an_emoji_or_any_other_answer_reads_back_exactly_in_the_checks_request(self):
        # yaml.safe_load (how sufficiency.py reads the request) turns an escaped emoji into two lone surrogates, which
        # cannot be hashed: the request escapes only what YAML would read otherwise.
        body = {'a': 'Rent roll \U0001F3E2 for na\u00efve users\u2028then\x85more\x7f'}
        self.assertEqual(yaml.safe_load(threshold.request_json(body)), body)
        self.assertNotIn('\u2028', threshold.request_json(body))
        sid = self.interview(dict(self.f['answers'], q1=self.f['answers']['q1'] + ' \U0001F3E2 Caf\u00e9 leases.'))
        stops.advance(self.ctx, sid, 'brief')
        st = support.checked(self.ctx, sid)
        self.assertEqual((st['review']['state'], st['gate']), ('current', {'ok': True}))
        sent = yaml.safe_load((self.ctx.session_dir(sid) / 'review' / 'request-1.json').read_text(encoding='utf-8'))
        self.assertEqual(sent['answers'], sessions.current_answers(self.ctx, sid))

    def test_the_failure_kinds(self):
        kind = threshold._classify
        self.assertEqual(kind({'error': "claude review call failed: Command '['claude', '-p', '--effort', 'medium']' timed out after 900 seconds"}), 'timeout')
        self.assertEqual(kind({'error': "effort 'x' is not one of low, medium"}), 'bad_effort')
        self.assertEqual(kind({'error': 'the review model is not pinned: set review in the models file'}), 'unpinned')
        self.assertEqual(kind({'error': 'claude review call failed: auth'}), 'call_failed')
        # The kind review.json gives (sufficiency.KINDS) wins over its words: a timeout is never read as an effort problem.
        self.assertEqual(kind({'kind': 'timeout', 'error': "effort 'x' is not one of low, medium"}), 'timeout')
        self.assertEqual(kind({'kind': 'not_pinned'}), 'unpinned')  # the kinds this app recorded before
        # Failures before any call count neither toward going on without the check nor toward the cap.
        self.assertEqual(sorted(threshold.MADE_NO_CALL), ['bad_effort', 'bad_input', 'bad_rubric', 'not_ready', 'nothing',
                                                         'unpinned', 'unreadable'])
        suf = agents.sufficiency()
        self.assertEqual([k for k in suf.KINDS if k not in threshold.WORDS], [])  # plain words for every kind it gives
        self.assertIn('Read it again under Tell us', threshold.WORDS['unreadable'])


if __name__ == '__main__':
    unittest.main()
