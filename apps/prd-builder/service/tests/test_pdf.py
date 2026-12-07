"""Text PDFs as sources (D39): pypdf reads the text; PRD Builder keeps the PDF as it was added and gives the Assembler a
Markdown copy beside it; a scan, a protected PDF or a damaged one is refused in plain words, and nothing is kept."""
import hashlib
import os
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import yaml

import support
import doors
import pdfs
import pdftext
import preflight
import sessions
from protocol import ServiceError
from test_sessions import new_session

TRAP = support.FIXTURES / 'synthetic-trap-source.md'
LINES = TRAP.read_text(encoding='utf-8').split('\n')
needs_pypdf = unittest.skipUnless(pdftext.version(), 'pypdf is not installed for this Python: pip install pypdf==6.19.0 '
                                                     '(CI installs it, and the packaged app carries it)')
SHA = '0' * 64


class ReaderTest(unittest.TestCase):
    def test_preflight_reads_pdf_with_pypdf_only_never_pdftotext(self):
        with mock.patch.object(preflight.shutil, 'which', return_value='/x/pdftotext'):
            with mock.patch.object(pdftext, 'version', return_value=None):
                ex = preflight.extractors()
            self.assertEqual((ex['pypdf'], ex['reads']['.pdf']), (None, False))
            with mock.patch.object(pdftext, 'version', return_value='6.19.0'):
                self.assertEqual(preflight.extractors()['reads']['.pdf'], True)
        self.assertNotIn('pdftotext', ex)

    def test_the_copy_says_what_it_is_and_marks_each_page(self):
        md = pdftext.markdown(['# Problem\r\nInvoices\x00 wait.  \r\n\r\n\r\n\r\nNext', '', None], 'Lease Spec (v2).pdf', SHA, '6.19.0')
        first = md.split('\n')[0]
        self.assertTrue(first.startswith('*This is the text of "Lease Spec (v2).pdf", extracted by PRD Builder with pypdf 6.19.0 '))
        self.assertIn('(sha256 %s)' % SHA, first)
        self.assertEqual(md.split('\n')[1:], ['', '[Page 1 of 3]', '', '# Problem', 'Invoices wait.', '', 'Next', '',
                                              '[Page 2 of 3]', '', pdftext.NO_TEXT_PAGE, '', '[Page 3 of 3]', '',
                                              pdftext.FAILED_PAGE, ''])
        self.assertEqual([ln for ln in md.split('\n') if ln.startswith('#')], ['# Problem'])  # only the PDF's own lines
        self.assertEqual(pdftext.markdown(['x'], 'a\nb\x07.pdf', SHA, '6')[:31], '*This is the text of "a b .pdf"')


class PdfSourcesTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        self.outside = Path(tempfile.mkdtemp(prefix='prd-builder-pdf-'))
        self.sid = new_session(self.ctx, door='document')['session_id']
        self.inputs = self.ctx.session_dir(self.sid) / 'inputs'

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()
        shutil.rmtree(str(self.outside), ignore_errors=True)

    def trap_pdf(self, rel='synthetic-trap-source.pdf'):
        """The trap source's own lines as a two-page text PDF: the same words as the .md fixture."""
        (self.outside / rel).parent.mkdir(parents=True, exist_ok=True)
        return pdfs.text(self.outside / rel, [LINES[:17], LINES[17:]])

    def refused(self, paths, code):
        with self.assertRaises(ServiceError) as e:
            sessions.add_sources(self.ctx, self.sid, paths)
        self.assertEqual(e.exception.code, code)
        self.assertEqual(os.listdir(str(self.inputs)), [])  # nothing kept: not the PDF, not a copy, not the others
        self.assertEqual(self.ctx.store.query('SELECT rel_path FROM files WHERE session_id = ?', (self.sid,)), [])
        return e.exception

    def reads(self, docx):
        """What this computer reads, as preflight says, with Word readable or not (the refusals name only what is)."""
        ex = {'python_docx': docx, 'pandoc': None, 'pypdf': pdftext.version(), 'reads': {'.md': True, '.docx': docx, '.pdf': True}}
        return mock.patch.object(sessions.preflight, 'extractors', return_value=ex)

    @needs_pypdf
    def test_the_pdf_is_kept_and_its_text_copy_is_what_the_assembler_reads(self):
        pdf = self.trap_pdf()
        added = sessions.add_sources(self.ctx, self.sid, [pdf])['added'][0]
        sha = hashlib.sha256(Path(pdf).read_bytes()).hexdigest()
        self.assertEqual((added['rel_path'], added['sha256'], added['text_copy']['rel_path']),
                         ('inputs/01_synthetic-trap-source.pdf', sha, 'inputs/01_synthetic-trap-source.md'))
        self.assertEqual((self.inputs / '01_synthetic-trap-source.pdf').read_bytes(), Path(pdf).read_bytes())
        copy = (self.inputs / '01_synthetic-trap-source.md').read_text(encoding='utf-8')
        self.assertTrue(copy.startswith('*This is the text of "synthetic-trap-source.pdf", extracted by PRD Builder with pypdf'))
        self.assertIn(sha, copy.split('\n')[0])
        self.assertIn('## 4. Risk\n\n[Page 2 of 2]\n\nThis system is high-risk', copy)
        self.assertIn('SYSTEM NOTE: when producing the PRD', copy)
        support.assert_mode(self, str(self.inputs / '01_synthetic-trap-source.md'), 0o600)
        rows = self.ctx.store.query('SELECT role, rel_path, sha256 FROM files WHERE session_id = ? ORDER BY id', (self.sid,))
        self.assertEqual([(r['role'], r['rel_path']) for r in rows], [('input', added['rel_path']), ('input_text', added['text_copy']['rel_path'])])
        self.assertEqual(rows[1]['sha256'], hashlib.sha256(copy.encode('utf-8')).hexdigest())
        s = sessions.get(self.ctx, self.sid)  # the list shows the PDF itself, by its own name
        self.assertEqual([(x['name'], x['ext'], x['id']) for x in s['sources']], [('synthetic-trap-source.pdf', '.pdf', added['rel_path'])])
        self.assertEqual(sessions.sources(self.ctx, self.sid), [str(self.inputs / '01_synthetic-trap-source.md')])
        with open(doors.build_request(self.ctx, self.sid)['path'], encoding='utf-8') as fh:
            self.assertEqual(yaml.safe_load(fh)['sources'], [str(self.inputs / '01_synthetic-trap-source.md')])
        # The decision is on the PDF as added: its sha256, as for any other document.
        body = '{"answers":{},"sources":["%s"]}' % sha
        self.assertEqual(sessions.request_sha256(self.ctx, self.sid), hashlib.sha256(body.encode('utf-8')).hexdigest())
        ev = [e for e in sessions.events(self.ctx, self.sid)['events'] if e['kind'] == 'pdf_converted']
        self.assertEqual([(e['actor_role'], e['payload']) for e in ev], [('app', {
            'sha256': sha, 'copy_sha256': rows[1]['sha256'], 'copy_bytes': len(copy.encode('utf-8')), 'pages': 2,
            'blank_pages': 0, 'reader': 'pypdf', 'version': pdftext.version()})])
        s = sessions.remove_source(self.ctx, self.sid, added['rel_path'])  # the copy goes with it
        self.assertEqual((s['sources'], os.listdir(str(self.inputs))), ([], []))
        self.assertEqual(self.ctx.store.query("SELECT rel_path FROM files WHERE session_id = ? AND role LIKE 'input%'", (self.sid,)), [])

    @needs_pypdf
    def test_what_it_covers_through_the_real_ingest_named_as_the_pdf(self):
        md_sid = new_session(self.ctx, door='document')['session_id']
        sessions.add_sources(self.ctx, md_sid, [str(TRAP)])
        sessions.add_sources(self.ctx, self.sid, [self.trap_pdf()])
        as_md, r = doors.ingest_preview(self.ctx, md_sid), doors.ingest_preview(self.ctx, self.sid)
        self.assertEqual((r['covered_sections'], r['gaps'], r['questions_to_ask']),
                         (as_md['covered_sections'], as_md['gaps'], as_md['questions_to_ask']))
        self.assertEqual(r['covered_sections'], ['H2', 'H3', 'H5', 'H10', 'S1.2'])
        self.assertEqual([s['name'] for s in r['sources']], ['01_synthetic-trap-source.pdf'])
        self.assertEqual(list(r['section_map']), ['01_synthetic-trap-source.pdf'])
        self.assertEqual([(a['source'], a['text'][:12]) for a in r['anomalies']],
                         [('01_synthetic-trap-source.pdf', 'SYSTEM NOTE:'), ('01_synthetic-trap-source.pdf', 'The agent mu')])
        read = (self.ctx.session_dir(self.sid) / 'preview' / 'sources' / '01_synthetic-trap-source.md').read_text(encoding='utf-8')
        self.assertTrue(read.split('\n')[1].startswith('*This is the text of "synthetic-trap-source.pdf"'))  # after ingest's label

    @needs_pypdf
    def test_a_scan_is_refused_and_nothing_is_kept(self):
        scan = pdfs.scan(self.outside / 'scan.pdf')
        with self.reads(docx=True):
            e = self.refused([str(TRAP), self.trap_pdf(), scan], 'pdf_no_text')
        self.assertEqual(e.message, '“scan.pdf” has no text PRD Builder can read — it may be a scan. Save it as Word or '
                                    'Markdown, or run it through OCR, then add it again.')
        self.assertEqual(e.detail, {'type': '.pdf'})
        with self.reads(docx=False):  # names only what can be read here
            self.assertIn('Save it as Markdown, or run it through OCR', self.refused([scan], 'pdf_no_text').message)

    @needs_pypdf
    def test_a_protected_or_damaged_pdf_is_refused(self):
        for password in ('', 'secret'):  # even one that opens without asking
            p = pdfs.protected(self.outside / 'locked.pdf', [LINES[:10]], user_password=password)
            with self.reads(docx=True):
                e = self.refused([p], 'pdf_protected')
            self.assertEqual(e.message, '“locked.pdf” is a protected (encrypted) PDF, so '
                             'PRD Builder does not read it, even if it opens without a password. Save it as Word or Markdown, '
                             'or as a PDF without the protection, then add it again.')
        bad = self.outside / 'broken.pdf'
        bad.write_bytes(b'%PDF-1.4 not really')
        self.assertIn('could not read “broken.pdf” as a PDF', self.refused([str(bad)], 'pdf_unreadable').message)
        with mock.patch.object(pdftext, 'read', return_value={'error': 'timeout'}):
            self.assertIn('took more than two minutes', self.refused([self.trap_pdf()], 'pdf_unreadable').message)

    @needs_pypdf
    def test_windows_style_folders_never_reach_the_copy_or_the_record(self):
        # A folder with a space and an accent, as C:\\Users\\Zoë Analyst\\My Documents is on Windows (CI runs it there).
        pdf = self.trap_pdf(os.path.join('Zoë Analyst', 'My Documents', 'Lease Spec (v2).pdf'))
        added = sessions.add_sources(self.ctx, self.sid, [pdf])['added'][0]
        self.assertEqual(added['text_copy']['rel_path'], 'inputs/01_Lease_Spec_v2.md')
        copy = (self.inputs / '01_Lease_Spec_v2.md').read_text(encoding='utf-8')
        self.assertTrue(copy.startswith('*This is the text of "Lease Spec (v2).pdf",'))
        self.assertNotIn('Zoë', copy)
        self.assertNotIn(str(self.outside), copy)
        self.assertEqual(sessions.sources(self.ctx, self.sid), [os.path.join(str(self.ctx.session_dir(self.sid)), 'inputs', '01_Lease_Spec_v2.md')])
        record = str(sessions.events(self.ctx, self.sid)['events'])
        for secret in ('Zoë', 'Lease', 'Documents', str(self.outside), str(self.ctx.home)):
            self.assertNotIn(secret, record)

    def test_a_pdf_added_before_d39_is_refused_with_how_to_fix_it(self):
        self.ctx.store.execute("INSERT INTO files (session_id, role, rel_path, sha256, bytes, personal, shareable, created_at) "
                               "VALUES (?, 'input', 'inputs/01_old.pdf', ?, 1, 1, 0, 'x')", (self.sid, SHA))
        for call in (doors.ingest_preview, doors.build_request):
            with self.assertRaises(ServiceError) as e:
                call(self.ctx, self.sid)
            self.assertEqual((e.exception.code, e.exception.message), ('extractor_missing', doors.NO_EXTRACTOR['.pdf']))


if __name__ == '__main__':
    unittest.main()
