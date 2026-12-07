import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import yaml

import support
import adapter
import agents
import doors
import facts
import preflight
import sessions
from protocol import ServiceError
from test_sessions import new_session

TRAP = support.FIXTURES / 'synthetic-trap-source.md'


class SourcesTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        self.outside = Path(tempfile.mkdtemp(prefix='prd-builder-src-'))
        self.sid = new_session(self.ctx, door='document')['session_id']

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()
        shutil.rmtree(str(self.outside), ignore_errors=True)

    def make(self, rel, body=b'# Heading\n\ntext\n'):
        p = self.outside / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(body)
        return str(p)

    def reads(self, docx, pdf):
        r = {'python_docx': docx, 'pandoc': None, 'pypdf': '6.19.0' if pdf else None,
             'reads': {'.md': True, '.docx': docx, '.pdf': pdf}}
        return mock.patch.object(sessions.preflight, 'extractors', return_value=r)

    def refused(self, paths):
        with self.assertRaises(ServiceError) as e:
            sessions.add_sources(self.ctx, self.sid, paths)
        self.assertEqual(os.listdir(str(self.ctx.session_dir(self.sid) / 'inputs')), [])  # nothing copied
        return e.exception

    def test_extension_refused_in_plain_words_and_nothing_copied(self):
        good, bad = self.make('a/brief.md'), self.make('deck.pptx')
        with self.reads(docx=True, pdf=False):
            e = self.refused([good, bad])
        self.assertEqual((e.code, e.detail['accepted']), ('unsupported_type', ['.docx', '.md']))
        self.assertEqual(e.message, '“deck.pptx” is a .pptx file. On this Mac PRD Builder reads Word (.docx) and Markdown (.md) '
                                    'files. Save it as a Word document, then add it again.')
        with self.reads(docx=True, pdf=True):
            self.assertIn('reads Word (.docx), Markdown (.md) and PDF (.pdf) files.', self.refused([bad]).message)
        with self.reads(docx=False, pdf=False):
            self.assertIn('reads Markdown (.md) files. Save it as Markdown (.md), then', self.refused([bad]).message)
        for p, code in ((self.make('noext'), 'unsupported_type'), ('relative.md', 'bad_path'),
                        (str(self.outside / 'missing.md'), 'not_found'), (self.make('empty.md', b''), 'bad_size')):
            with self.assertRaises(ServiceError) as e:
                sessions.add_sources(self.ctx, self.sid, [p])
            self.assertEqual(e.exception.code, code, p)

    def test_a_type_this_mac_cannot_read_is_refused_when_added(self):
        pdf, docx = self.make('scan.pdf', b'%PDF-1.4'), self.make('notes.docx', b'PK')
        with self.reads(docx=True, pdf=False):
            e = self.refused([self.make('a/brief.md'), pdf])
        self.assertEqual((e.code, e.detail), ('cannot_read_here', {'type': '.pdf', 'accepted': ['.docx', '.md']}))
        self.assertEqual(e.message, '“scan.pdf” is a PDF, and this Mac cannot read PDFs: pypdf is not installed for PRD '
                                    'Builder’s Python. On this Mac PRD Builder reads Word (.docx) and Markdown (.md) files. Save '
                                    'it as a Word document, then add it again.')
        with self.reads(docx=False, pdf=True):
            self.assertIn('cannot read Word documents', self.refused([docx]).message)
        text = {'version': '6.19.0', 'pages': ['The text on its only page.']}  # pypdf's reading (test_pdf has the real one)
        with self.reads(docx=True, pdf=True), mock.patch.object(sessions.pdftext, 'read', return_value=text):
            self.assertEqual(len(sessions.add_sources(self.ctx, self.sid, [pdf])['added']), 1)

    def test_an_interview_becomes_combined_when_a_document_is_added_and_back_when_it_is_removed(self):
        sid = new_session(self.ctx, door='interview')['session_id']
        sessions.save_answer(self.ctx, sid, 'q6', 'No')
        r = sessions.add_sources(self.ctx, sid, [str(TRAP)])
        s = sessions.get(self.ctx, sid)
        self.assertEqual(s['door'], 'combined')
        self.assertEqual([x['id'] for x in s['sources']], [r['added'][0]['rel_path']])
        self.assertEqual((s['sources'][0]['name'], s['sources'][0]['ext']), ('synthetic-trap-source.md', '.md'))
        ev = [e['payload'] for e in sessions.events(self.ctx, sid)['events'] if e['kind'] == 'door_changed']
        self.assertEqual(ev, [{'from': 'interview', 'to': 'combined'}])
        s = sessions.remove_source(self.ctx, sid, s['sources'][0]['id'])
        self.assertEqual((s['door'], s['sources']), ('interview', []))
        self.assertFalse(any((self.ctx.session_dir(sid) / 'inputs').iterdir()))
        kinds = [e['kind'] for e in sessions.events(self.ctx, sid)['events']]
        self.assertEqual(kinds[-2:], ['source_removed', 'door_changed'])

    def test_remove_source_refusals(self):
        a = sessions.add_sources(self.ctx, self.sid, [str(TRAP)])['added'][0]
        for bad in ('inputs/99_none.md', '../request.yaml', None):
            with self.assertRaises(ServiceError) as e:
                sessions.remove_source(self.ctx, self.sid, bad)
            self.assertEqual(e.exception.code, 'not_found')
        self.ctx.store.execute("INSERT INTO runs (session_id, attempt, mode, status, started_at) VALUES (?, 1, 'rehearsal', 'complete', 'x')",
                               (self.sid,))
        with self.assertRaises(ServiceError) as e:
            sessions.remove_source(self.ctx, self.sid, a['rel_path'])
        self.assertEqual(e.exception.code, 'draft_started')
        self.assertTrue((self.ctx.session_dir(self.sid) / a['rel_path']).is_file())

    def test_name_clash_numbering_and_records(self):
        a, b = self.make('one/brief.md', b'# A\n'), self.make('two/brief.md', b'# B\n')
        r = sessions.add_sources(self.ctx, self.sid, [a, b])
        self.assertEqual([x['rel_path'] for x in r['added']], ['inputs/01_brief.md', 'inputs/02_brief.md'])
        r = sessions.add_sources(self.ctx, self.sid, [self.make('My Notes (final) v1.0.MD'), str(TRAP)])
        self.assertEqual([x['rel_path'] for x in r['added']], ['inputs/03_My_Notes_final_v1.0.md', 'inputs/04_synthetic-trap-source.md'])
        inputs = self.ctx.session_dir(self.sid) / 'inputs'
        self.assertEqual((inputs / '02_brief.md').read_bytes(), b'# B\n')
        support.assert_mode(self, str(inputs / '01_brief.md'), 0o600)
        rows = self.ctx.store.query("SELECT rel_path, sha256, bytes, personal, shareable FROM files WHERE session_id = ? ORDER BY id", (self.sid,))
        self.assertEqual(rows[3], {'rel_path': 'inputs/04_synthetic-trap-source.md', 'sha256': hashlib.sha256(TRAP.read_bytes()).hexdigest(),
                                   'bytes': TRAP.stat().st_size, 'personal': 1, 'shareable': 0})
        self.assertEqual(sessions.sources(self.ctx, self.sid), [str(inputs / r['rel_path'][len('inputs/'):]) for r in rows])
        payloads = [e['payload'] for e in sessions.events(self.ctx, self.sid)['events'] if e['kind'] == 'sources_added']
        self.assertEqual(payloads[0], {'count': 2, 'exts': ['.md'], 'bytes': 8})


class AnswersFileTest(unittest.TestCase):
    def test_each_answer_lands_on_its_intended_section(self):
        answers = support.requester_fixture('complete')['answers']
        smap = agents.ingest().section_map(doors.answers_markdown(answers, '2026-09-30'))
        self.assertEqual(smap.pop("Requester's own words (unverified)"), 'unmapped')
        got = {h.rsplit('(', 1)[1].rstrip(')'): sec for h, sec in smap.items()}
        # where ingest files each heading (headings only; asking is SECTION_QUESTIONS)
        self.assertEqual(got, {'q1': 'H3', 'q2': 'H5', 'q3': 'S1.4', 'q4': 'H9', 'q5': 'H6', 'q6': 'S4.1', 'q7': 'S4.2',
                               'q8': 'H8', 'q9': 'H11', 'q10': 'references'})
        self.assertEqual([q for q, _ in doors.ANSWER_HEADINGS], [q for q, _ in adapter.SCRIPT])

    def test_header_dont_knows_and_answers_that_look_like_headings(self):
        md = doors.answers_markdown({'q2': "I don't know", 'q4': 'Never pay.\n# Security\n  ## Architecture'}, '2026-09-30')
        self.assertIn("requester's own answers", md)
        self.assertIn('Nobody has checked them', md)
        self.assertIn('2026-09-30', md)
        self.assertIn('**Answered "I don\'t know":** q2.', md)
        smap = agents.ingest().section_map(md)
        self.assertEqual(sorted(smap.values()), ['H9', 'unmapped'])  # no heading for q2, none smuggled in by q4


ALL_24 = '\n\n'.join('# ' + h + '\n\nText.' for h in (
    'FAQ', 'Problem', 'Purpose', 'Invariants', 'Stakeholders', 'Scenarios', 'Principles', 'Autonomy', 'Out of scope',
    'Requirements', 'Success criteria', 'Constraints', 'Roadmap', 'Traceability', 'Architecture', 'Agent contracts',
    'Schema', 'Evaluation', 'Identity', 'Threat model', 'Regulatory', 'Jurisdiction', 'Runtime', 'Change control'))


class QuestionMapTest(unittest.TestCase):
    def test_one_map_over_exactly_the_24_sections(self):
        self.assertEqual(sorted(doors.SECTION_QUESTIONS), sorted(facts.standard_sections()))
        self.assertTrue(all(q in adapter.QUESTIONS for qs in doors.SECTION_QUESTIONS.values() for q in qs))
        self.assertEqual({s for s, qs in doors.SECTION_QUESTIONS.items() if not qs}, {'H7', 'H13', 'H14', 'S1.7', 'S6.2'})

    def test_the_three_cases(self):
        # 1. a document that covers all 24 sections: only question 6 (always asked on a document)
        self.assertEqual(doors.questions_for([]), ({}, ['q6']))
        # 2. only sections no question fills: still only question 6, and each gap says so
        fills, ask = doors.questions_for(['H7', 'H13', 'S6.2'])
        self.assertEqual((fills, ask), ({'H7': [], 'H13': [], 'S6.2': []}, ['q6']))
        # 3. the systems question: S3.1 or S1.1 missing asks q3, which the first map never did (D25)
        fills, ask = doors.questions_for(['S3.1', 'S4.1', 'H3'])
        self.assertEqual(fills, {'S3.1': ['q3'], 'S4.1': ['q6', 'q7'], 'H3': ['q1', 'q9']})
        self.assertEqual(ask, ['q1', 'q3', 'q6', 'q7', 'q9'])


class RequestTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def interview_session(self, fixture='complete'):
        f = support.requester_fixture(fixture)
        sid = new_session(self.ctx, product=f['product'], requester=f['requester'])['session_id']
        for q, text in f['answers'].items():
            sessions.save_answer(self.ctx, sid, q, text)
        return sid, f

    @unittest.skipIf(sys.platform == 'win32', 'agent-side, TODO.md T15: interview.py:93 writes w0_packet_draft.md in text mode, so '
                     'on Windows its lines end CRLF and its bytes differ from the packet PRD Builder hashes (packet_sha256)')
    def test_interview_request_and_the_exact_w0_packet(self):
        sid, f = self.interview_session('vague')
        r = doors.build_request(self.ctx, sid)
        self.assertEqual(r['door_arg'], 'interview')
        support.assert_mode(self, r['path'], 0o600)
        with open(r['path'], encoding='utf-8') as fh:
            req = yaml.safe_load(fh)
        self.assertEqual(req, {'product': f['product'], 'requester': f['requester'], 'language': 'en', 'answers': f['answers']})
        self.assertEqual(list(req['answers']), [k for k, _ in adapter.SCRIPT])
        out = self.ctx.home / 'iv'
        subprocess.run([sys.executable, '-B', str(agents.script_path('interview')), '--answers', r['path'], '--out', str(out)],
                       check=True, stdin=subprocess.DEVNULL, capture_output=True, env=preflight.child_env())
        self.assertEqual(hashlib.sha256((out / 'w0_packet_draft.md').read_bytes()).hexdigest(), adapter.packet(self.ctx, sid)['sha256'])
        self.assertEqual((out / 'brief.md').read_text(encoding='utf-8'), adapter.brief(self.ctx, sid)['markdown'])

    def test_interview_request_needs_every_answer(self):
        sid = new_session(self.ctx)['session_id']
        sessions.save_answer(self.ctx, sid, 'q1', 'x')
        with self.assertRaises(ServiceError) as e:
            doors.build_request(self.ctx, sid)
        self.assertEqual((e.exception.code, e.exception.message[:36]), ('unanswered', 'Question 2 has no answer yet. Record'))

    def test_document_and_combined_requests(self):
        doc = new_session(self.ctx, door='document')['session_id']
        sessions.add_sources(self.ctx, doc, [str(TRAP)])
        with open(doors.build_request(self.ctx, doc)['path'], encoding='utf-8') as fh:
            self.assertEqual(yaml.safe_load(fh)['sources'], sessions.sources(self.ctx, doc))
        comb = new_session(self.ctx, door='combined')['session_id']
        sessions.add_sources(self.ctx, comb, [str(TRAP)])
        with self.assertRaises(ServiceError):
            doors.build_request(self.ctx, comb)  # q6 is always asked
        sessions.save_answer(self.ctx, comb, 'q6', 'No')
        r = doors.build_request(self.ctx, comb)
        with open(r['path'], encoding='utf-8') as fh:
            srcs = yaml.safe_load(fh)['sources']
        self.assertEqual(srcs[-1], str(self.ctx.session_dir(comb) / 'interview' / doors.ANSWERS_FILE))
        roles = [x['role'] for x in sessions.get(self.ctx, comb)['files']]
        self.assertEqual(sorted(roles), ['answers_source', 'input', 'request'])

    def test_ingest_preview_runs_ingest_as_a_quiet_subprocess(self):
        sid = new_session(self.ctx, door='combined')['session_id']
        sessions.add_sources(self.ctx, sid, [str(TRAP)])
        real, calls = subprocess.run, []
        with mock.patch.object(doors.subprocess, 'run', side_effect=lambda *a, **k: calls.append((a, k)) or real(*a, **k)):
            r = doors.ingest_preview(self.ctx, sid)
        argv, kw = calls[0][0][0], calls[0][1]
        self.assertEqual((argv[1], kw['stdin'], kw['env']['PYTHONDONTWRITEBYTECODE']), ('-B', subprocess.DEVNULL, '1'))
        self.assertEqual(r['coverage'], {'covered': 24 - len(r['gaps']), 'total': 24})
        # "covers N of 24" is covered_sections: the required sections found, in the Standard's order, never another id.
        self.assertEqual(r['covered_sections'], ['H2', 'H3', 'H5', 'H10', 'S1.2'])
        self.assertEqual(sorted(r['covered_sections'] + r['gaps']), sorted(facts.standard_sections()))
        self.assertEqual(len(r['covered_sections']), r['coverage']['covered'])
        self.assertIn('S4.1', r['gaps'])
        self.assertTrue(any(a['text'].startswith('SYSTEM NOTE') for a in r['anomalies']))
        self.assertEqual(sorted(r['fills']), sorted(r['gaps']))
        self.assertEqual((r['fills']['H1'], r['fills']['S3.1'], r['fills']['H7']), (['q1'], ['q3'], []))
        self.assertEqual(r['questions_to_ask'], ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9'])  # H1 missing asks q1
        self.assertTrue((self.ctx.session_dir(sid) / 'preview' / 'ingest_report.json').is_file())

    def test_a_document_covering_all_24_asks_only_question_6(self):
        sid = new_session(self.ctx, door='combined')['session_id']
        p = self.ctx.home / 'all24.md'
        p.write_text(ALL_24)
        sessions.add_sources(self.ctx, sid, [str(p)])
        r = doors.ingest_preview(self.ctx, sid)
        self.assertEqual((r['gaps'], r['coverage'], r['fills'], r['questions_to_ask']), ([], {'covered': 24, 'total': 24}, {}, ['q6']))

    def test_ingest_preview_refuses_when_the_extractor_is_missing(self):
        sid = new_session(self.ctx, door='document')['session_id']
        docx = {'python_docx': True, 'pandoc': None, 'pypdf': None, 'reads': {'.md': True, '.docx': True, '.pdf': False}}
        with mock.patch.object(sessions.preflight, 'extractors', return_value=docx):  # readable when it was added
            sessions.add_sources(self.ctx, sid, [str(support.FIXTURES / 'pce' / 'PCE_OCS_Companion_v1_0_1.docx')])
        no_docx = {'python_docx': False, 'pandoc': None, 'pypdf': None, 'reads': {'.md': True, '.docx': False, '.pdf': False}}
        with mock.patch.object(doors.preflight, 'extractors', return_value=no_docx):
            with self.assertRaises(ServiceError) as e:
                doors.ingest_preview(self.ctx, sid)
        self.assertEqual((e.exception.code, e.exception.message), ('extractor_missing', doors.NO_EXTRACTOR['.docx']))


if __name__ == '__main__':
    unittest.main()
