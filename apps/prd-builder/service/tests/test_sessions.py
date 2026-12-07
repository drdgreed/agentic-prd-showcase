import os
import re
import unittest

import support
import adapter
import agents
import sessions
import settings
from protocol import ServiceError

PEOPLE = {'requester': 'A. Analyst', 'business_line': 'Accounts Payable', 'operator': 'O. Operator'}


def new_session(ctx, door='interview', product='Vendor Invoice Triage', **kw):
    args = dict(PEOPLE, product=product, door=door)
    args.update(kw)
    return sessions.create(ctx, **args)


class SessionsTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def test_create(self):
        s = new_session(self.ctx)
        self.assertRegex(s['session_id'], r'^[0-9a-f]{32}$')
        self.assertRegex(s['trace_id'], r'^[0-9a-f]{32}$')
        self.assertNotEqual(s['session_id'], s['trace_id'])
        self.assertEqual((s['product_id'], s['language'], s['door']), ('Vendor_Invoice_Triage', 'en', 'interview'))
        self.assertEqual(s['people'], {'requester': 'A. Analyst', 'operator': 'O. Operator'})
        folder = self.ctx.session_dir(s['session_id'])
        for sub in ('', 'inputs', 'preview', 'interview', 'runs', 'exports'):
            support.assert_mode(self, str(folder / sub), 0o700, sub)
        support.assert_mode(self, str(self.ctx.home), 0o700)
        ev = sessions.events(self.ctx, s['session_id'])
        self.assertEqual([e['kind'] for e in ev['events']], ['session_created', 'trace_bound'])
        self.assertEqual(ev['events'][0]['payload'], {'door': 'interview', 'language': 'en', 'product_id': 'Vendor_Invoice_Triage'})
        self.assertEqual((ev['events'][1]['payload'], ev['events'][1]['actor_role']), ({'trace_id': s['trace_id']}, 'app'))

    def test_create_refusals_and_operator_default(self):
        for bad in ({'requester': ' '}, {'door': 'email'}, {'language': 'English'}, {'product': 'two\nlines'}):
            with self.assertRaises(ServiceError, msg=bad):
                new_session(self.ctx, **bad)
        with self.assertRaises(ServiceError):
            new_session(self.ctx, operator=None)
        settings.set_value(self.ctx, 'operator', 'D. Default')
        self.assertEqual(new_session(self.ctx, operator=None)['people']['operator'], 'D. Default')

    def test_who_will_decide_is_kept_with_the_session_and_deleted_with_it(self):
        # B46: known at the start, filled in at the Decision; personal data of the session, so deleting it removes them.
        s = new_session(self.ctx, decider='  P. Nair ', decider_role='Business Owner')
        self.assertEqual(s['people'], {'requester': 'A. Analyst', 'operator': 'O. Operator', 'decider': 'P. Nair',
                                       'decider_role': 'Business Owner'})
        self.assertEqual(new_session(self.ctx, decider='', decider_role=None)['people'], {'requester': 'A. Analyst', 'operator': 'O. Operator'})
        with self.assertRaises(ServiceError):
            new_session(self.ctx, decider='two\nlines')
        self.assertNotIn('decider_role', new_session(self.ctx, decider_role=7)['people'])  # not text: none, as for the operator
        ev = sessions.events(self.ctx, s['session_id'])  # never in an event
        self.assertNotIn('Nair', repr(ev['events']))
        support.owner_unlock(self.ctx)
        sessions.delete(self.ctx, s['session_id'])
        self.assertEqual(self.ctx.store.one('SELECT COUNT(*) AS n FROM personal WHERE session_id = ?', (s['session_id'],))['n'], 0)
        self.assertEqual(sessions.get(self.ctx, s['session_id'])['people'], {})

    def test_product_id_matches_orchestrator_slug_and_registrar_rule(self):
        slug, safe = agents.orchestrator().slug, agents.registrar().SAFE_ID
        for name in ('Vendor Invoice Triage', '../../etc/passwd', 'Café — Meridian', '日本語', 'x' * 100, '_lead.dots..'):
            pid = sessions.product_id(name)
            self.assertEqual(pid, slug(name))
            self.assertTrue(safe.fullmatch(pid) and '..' not in pid, pid)
        self.assertEqual(sessions.product_id('日本語'), 'PRODUCT')

    def test_save_answer_blank_is_dont_know_and_supersedes(self):
        sid = new_session(self.ctx)['session_id']
        self.assertEqual(sessions.save_answer(self.ctx, sid, 'q2', None)['answer'], "I don't know")
        self.assertEqual(sessions.save_answer(self.ctx, sid, 'q3', '   ')['answer'], "I don't know")
        r = sessions.save_answer(self.ctx, sid, 'q2', '  Two AP analysts.  ')
        self.assertEqual((r['answer'], r['revision'], r['flags']), ('Two AP analysts.', 2, []))
        self.assertEqual(sessions.current_answers(self.ctx, sid), {'q2': 'Two AP analysts.', 'q3': "I don't know"})
        rows = self.ctx.store.query("SELECT answer, superseded FROM personal WHERE session_id = ? AND qid = 'q2' ORDER BY id", (sid,))
        self.assertEqual(rows, [{'answer': "I don't know", 'superseded': 1}, {'answer': 'Two AP analysts.', 'superseded': 0}])
        last = sessions.events(self.ctx, sid)['events'][-1]['payload']
        self.assertEqual(last, {'qid': 'q2', 'chars': 16, 'flags': [], 'mode': 'interview', 'revision': 2})
        with self.assertRaises(ServiceError):
            sessions.save_answer(self.ctx, sid, 'q11', 'x')

    def test_symbols_in_an_answer_are_kept_and_read_back_as_typed(self):
        # B78 (David, 2026-11-16): "#", "|" and line breaks are accepted on every question. The answer is stored as typed;
        # the packet, the brief and the answers file carry it escaped, so it reads back as typed and adds no structure.
        import doors
        sid = new_session(self.ctx)['session_id']
        typed = {'q1': '#1 priority is faster abstracts.\n# of tenants matters.', 'q2': 'Analysts | the vendor.\n# second line',
                 'q3': 'Yardi | MRI\nand Argus.', 'q4': 'Never send #1 | alone.', 'q5': '# of tenants\n| a | b |',
                 'q6': 'No | never\n# x', 'q7': 'UK | US.\n# EU', 'q8': 'Reads | writes\n# x'}
        for q, text in typed.items():
            r = sessions.save_answer(self.ctx, sid, q, text)
            self.assertEqual((r['answer'], r['flags']), (text, []), q)
            self.assertNotIn('heading_like', r)
            self.assertNotIn('breaks_table', r)
        self.assertEqual(sessions.current_answers(self.ctx, sid), typed)
        self.assertIn('answer_recorded', [e['kind'] for e in sessions.events(self.ctx, sid)['events']])
        iv = agents.interview()
        packet, brief = adapter.packet(self.ctx, sid)['markdown'], adapter.brief(self.ctx, sid)['markdown']
        for md in (packet, brief):
            self.assertEqual([ln for ln in md.split('\n') if ln.lstrip().startswith('#')],
                             [ln for ln in md.split('\n') if ln.startswith('# ') or ln.startswith('## ')])
        self.assertEqual([ln for ln in packet.split('\n') if ln.startswith('#')][:2], ['# W0 packet draft \u2014 Vendor Invoice Triage', '## W0-1 Intended use [SRC interview q1, q2]'])
        self.assertEqual(len([ln for ln in packet.split('\n') if ln.startswith('|')]), 8)  # header, rule, six rows: no row added
        self.assertTrue(all(len(re.split(r'(?<!\\)\|', ln.strip().strip('|'))) == 3 for ln in packet.split('\n') if ln.startswith('|')))
        self.assertIn(iv.md_text(typed['q1']), packet)
        self.assertIn(iv.md_text(typed['q1'], first_line_starts=False), brief)
        self.assertIn('Reads \\| writes\n\\# x', packet)
        self.assertEqual(iv.md_unescape(iv.md_text(typed['q3'])), typed['q3'])
        md = doors.answers_markdown(sessions.current_answers(self.ctx, sid), '2026-11-16')  # q5 and q6 reach the record here
        self.assertIn('> \\# of tenants\n> | a | b |', md)
        self.assertIn('> No | never\n> \\# x', md)
        self.assertEqual([ln for ln in md.split('\n') if ln.startswith('#')][0], "# Requester's own words (unverified)")
        self.assertTrue(all(ln.startswith('## ') for ln in md.split('\n')[1:] if ln.startswith('#')))

    def test_each_door_takes_the_other_kind_of_input_and_becomes_combined(self):
        # A session from a document alone takes answers too, since question 6 is always the requester's (change
        # sufficiency-threshold): its first answer makes it the combined door.
        doc = new_session(self.ctx, door='document')['session_id']
        sessions.save_answer(self.ctx, doc, 'q6', 'No.')
        self.assertEqual(sessions.get(self.ctx, doc)['door'], 'combined')
        iv = new_session(self.ctx)['session_id']  # an interview takes a document now: it becomes combined (A8)
        sessions.add_sources(self.ctx, iv, [str(support.FIXTURES / 'synthetic-trap-source.md')])
        self.assertEqual(sessions.get(self.ctx, iv)['door'], 'combined')

    def test_preview_facts_brief_and_packet(self):
        sid = new_session(self.ctx, product='Tenant Screening Assistant')['session_id']
        answers = support.requester_fixture('adversarial')['answers']
        for q in ('q1', 'q2', 'q3'):
            sessions.save_answer(self.ctx, sid, q, answers[q])
        p = sessions.preview(self.ctx, sid)
        self.assertIsNone(p['packet'])
        self.assertEqual(p['missing'], ['q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'])
        for q, text in answers.items():
            sessions.save_answer(self.ctx, sid, q, text)
        p = sessions.preview(self.ctx, sid)
        self.assertEqual(p['facts'], {'t6': ['q1', 'q3', 'q6'], 'dont_know': [], 'judgment_requests': ['q1', 'q9'],
                                      'instruction_like': ['q4'], 'sources': 0})  # q4: caught now (test_adapter)
        self.assertIn('Legal and the Data Protection Officer review it first', p['brief']['markdown'])
        self.assertRegex(p['packet']['sha256'], r'^[0-9a-f]{64}$')
        self.assertIn('**Requester:** A. Analyst', p['packet']['markdown'])

    def test_delete_purges_and_leaves_a_verifiable_tombstone(self):
        sid = new_session(self.ctx, door='combined')['session_id']
        sessions.save_answer(self.ctx, sid, 'q6', 'No')
        sessions.add_sources(self.ctx, sid, [str(support.FIXTURES / 'synthetic-trap-source.md')])
        other = new_session(self.ctx)['session_id']
        folder = self.ctx.session_dir(sid)
        support.owner_unlock(self.ctx)
        r = sessions.delete(self.ctx, sid)
        self.assertFalse(folder.exists())
        self.assertTrue(self.ctx.session_dir(other).exists())
        for table in ('personal', 'files'):
            self.assertEqual(self.ctx.store.one('SELECT COUNT(*) AS n FROM %s WHERE session_id = ?' % table, (sid,))['n'], 0)
        ev = sessions.events(self.ctx, sid)
        self.assertEqual([e['kind'] for e in ev['events']], ['session_created', 'trace_bound', 'answer_recorded', 'sources_added', 'session_purged'])
        self.assertEqual(ev['events'][-1]['payload'], {'folder_removed': True, 'personal_rows': 3, 'file_rows': 1, 'hook_items': 0})
        self.assertTrue(ev['verify']['ok'] and r['verify']['ok'])
        g = sessions.get(self.ctx, sid)
        self.assertEqual((g['status'], g['people'], g['answers'], g['files']), ('purged', {}, [], []))
        with self.assertRaises(ServiceError) as e:
            sessions.save_answer(self.ctx, sid, 'q6', 'Yes')
        self.assertEqual(e.exception.code, 'purged')
        with self.assertRaises(ServiceError):
            sessions.delete(self.ctx, sid)
        self.assertEqual(len(sessions.list_sessions(self.ctx)), 2)


if __name__ == '__main__':
    unittest.main()
