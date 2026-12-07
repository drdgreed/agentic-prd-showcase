"""End to end through the real sidecar, in rehearsal, for the interview door and the document door: session, answers or a
document with the answers it leaves the information threshold short of, the check for missing information and its
follow-ups, decision recorded, Draft, runs.start, run.progress, run.ended, Files, files.read, exports.bundle, and the
shared copy refused for a rehearsal."""
import json
import unittest
import warnings
import zipfile

import support
import pdfs
import pdftext
from test_e2e import Sidecar, checked

NEW_METHODS = ['sessions.advance', 'sessions.removeSource', 'runs.start', 'runs.stop', 'runs.status', 'files.list', 'files.read',
               'files.path', 'exports.bundle', 'exports.sharePreview', 'exports.share']


class RunEndToEndTest(unittest.TestCase):
    def setUp(self):
        warnings.filterwarnings('ignore', category=ResourceWarning)
        self.home = support.TempHome()
        self.sc = Sidecar(self.home.__enter__())
        ready = self.sc.line()
        self.assertEqual(ready['event'], 'sidecar.ready')
        for m in NEW_METHODS:
            self.assertIn(m, ready['data']['methods'])

    def tearDown(self):
        if self.sc.p.poll() is None:
            code, err = self.sc.close()
            self.assertEqual(code, 0)
            self.assertNotIn('Traceback', err)
        self.home.__exit__()

    def wait_event(self, name):
        for e in self.sc.events:
            if e['event'] == name:
                return e
        while True:
            e = self.sc.line()
            if 'event' not in e:
                raise AssertionError('unexpected reply ' + json.dumps(e))
            self.sc.events.append(e)
            if e['event'] == name:
                return e

    def walk(self, door, source=str(support.FIXTURES / 'synthetic-trap-source.md')):
        sc, f = self.sc, support.requester_fixture('complete')
        s = sc.call('sessions.create', product=f['product'], requester=f['requester'], business_line='Finance',
                    operator='O. Operator', door=door)
        sid = self.sid = s['session_id']
        self.assertEqual((s['stop'], s['rehearsal']), ('tell', True))
        if door == 'combined':  # PRD Builder's "From a document": the document, then the questions it leaves open
            sc.call('sessions.addSources', session_id=sid, paths=[source])
            for q in support.TRAP_GAPS:
                sc.call('sessions.saveAnswer', session_id=sid, qid=q, text=f['answers'][q])
        else:
            for q, text in f['answers'].items():
                sc.call('sessions.saveAnswer', session_id=sid, qid=q, text=text)
        self.assertEqual(sc.call('sessions.advance', session_id=sid, to='brief')['stop'], 'brief')
        st = checked(sc, sid)  # the rehearsal stub answers it, free
        self.assertEqual((st['review']['state'], st['review']['cost_usd']), ('current', 0))
        for i, fu in enumerate(st['followups']):
            if i == 0:
                sc.call('sufficiency.dismissFollowup', session_id=sid, followup_id=fu['id'], reason='Covered at the kick-off.')
            else:
                sc.call('sufficiency.answerFollowup', session_id=sid, followup_id=fu['id'], text='The requester says no.')
        self.assertEqual(sc.call('sessions.advance', session_id=sid, to='decision')['stop'], 'decision')
        dp = sc.call('decision.preview', session_id=sid, outcome='approved', instructor='B. Board-Member')
        self.assertEqual(sc.call('decision.record', session_id=sid, instruction_id=dp['instruction']['instruction_id'])['status'], 'WRITTEN')
        sc.call('sessions.advance', session_id=sid, to='draft')
        self.assertIsNone(sc.call('runs.status', session_id=sid))
        started = sc.call('runs.start', session_id=sid, mode='rehearsal')
        self.assertEqual((started['status'], started['attempt']), ('running', 1))
        ended = self.wait_event('run.ended')['data']
        progress = [e['data'] for e in sc.events if e['event'] == 'run.progress' and e['data']['session_id'] == sid]
        self.assertTrue(progress)
        self.assertEqual((ended['session_id'], ended['status'], ended['note']), (sid, 'complete', 'Complete — nothing submitted'))
        self.assertEqual({r['state'] for r in ended['rows']}, {'done'})
        self.assertEqual(sc.call('runs.status', session_id=sid)['status'], 'complete')
        self.assertEqual(sc.call('sessions.advance', session_id=sid, to='files')['stop'], 'files')
        fl = sc.call('files.list', session_id=sid)
        self.assertEqual((fl['run_id'], fl['summary']['checks_passed'], fl['summary']['reader_answered']), (ended['run_id'], 9, 15))
        roles = {x['name']: x['role'] for x in fl['files']}
        self.assertEqual((roles['Brief for the requester'], roles['Decision memo'], roles['Catalog page']), ('requester', 'line_owner', 'everyone'))
        brief = next(x for x in fl['files'] if x['role'] == 'requester')
        self.assertTrue(sc.call('files.read', session_id=sid, file_id=brief['id'])['text'].startswith('# What you asked for'))
        with zipfile.ZipFile(sc.call('exports.bundle', session_id=sid, bundle='set')['path']) as z:
            names = z.namelist()
        self.assertIn('PRACTICE_RUN.txt', names)
        self.assertIn('set/Vendor_Invoice_Triage_H_Hub.md', names)
        self.assertFalse([n for n in names if 'W0_Packet' in n])
        self.assertIn('This draft is a rehearsal', ' '.join(sc.call('exports.sharePreview', session_id=sid)['warnings']))
        self.assertEqual((fl['mode'], fl['status'], fl['partial'], fl['decision']['outcome']), ('rehearsal', 'complete', False, 'approved'))
        sc.n += 1
        sc.send((json.dumps({'id': sc.n, 'method': 'exports.share', 'params': {'session_id': sid}}) + '\n').encode('utf-8'))
        self.assertEqual(sc.reply()['error']['code'], 'rehearsal_not_shared')
        kinds = [e['kind'] for e in sc.call('sessions.events', session_id=sid)['events']]
        for k in ('stop_changed', 'review_run', 'followup_dismissed', 'decision_recorded', 'run_started', 'run_ended', 'export_bundled'):
            self.assertIn(k, kinds)
        # The orchestrator met the threshold too, found the check PRD Builder recorded on the same material (the request's
        # review block: the app and the orchestrator agree on what was checked), and gave every drafting stage the settled
        # follow-ups (followups.md): the requester's answers, and a dismissal as dismissed only (the reason is personal
        # data; the W0 packet keeps it).
        rd = next(self.home.path.glob('sessions/%s/runs/attempt-1/*/state.json' % sid)).parent
        sj = json.loads((rd / 'sufficiency.json').read_text(encoding='utf-8'))
        self.assertEqual((sj['threshold_met'], sj['review']), (True, 'ran'))
        md = (rd / 'followups.md').read_text(encoding='utf-8')
        self.assertIn('The requester says no.', md)
        self.assertIn('Dismissed by the operator.', md)
        self.assertNotIn('Covered at the kick-off.', md)
        return fl

    def test_interview_door(self):
        self.walk('interview')
        keys = self.sc.call('settings.get')
        self.assertEqual((keys['cost_ceiling_tokens'], keys['shared_folder'], keys['details']), (1500000, '', False))

    def test_document_door(self):
        fl = self.walk('combined')
        self.assertIn('Intake record (W0 packet)', [x['name'] for x in fl['files'] if x['personal']])

    @unittest.skipUnless(pdftext.version(), 'pypdf is not installed for this Python: pip install pypdf==6.19.0')
    def test_document_door_from_a_text_pdf(self):
        lines = (support.FIXTURES / 'synthetic-trap-source.md').read_text(encoding='utf-8').split('\n')
        fl = self.walk('combined', source=pdfs.text(self.home.path / 'Trap spec.pdf', [lines[:17], lines[17:]]))
        self.assertIn('Intake record (W0 packet)', [x['name'] for x in fl['files'] if x['personal']])
        sid = self.sid
        self.assertEqual([x['name'] for x in self.sc.call('sessions.get', session_id=sid)['sources']], ['Trap_spec.pdf'])
        # What the orchestrator's own ingest read: the text copy, labelled as evidence, never the PDF (and the requester's
        # answers to the questions it left open, as the combined door gives them, D15).
        read = sorted(self.home.path.glob('sessions/%s/runs/attempt-1/*/ingest/sources/*' % sid))
        self.assertEqual([p.name for p in read], ['01_Trap_spec.md', 'requester_interview_answers.md'])
        self.assertTrue(read[0].read_text(encoding='utf-8').split('\n')[1].startswith('*This is the text of "Trap spec.pdf"'))
        kinds = [e['kind'] for e in self.sc.call('sessions.events', session_id=sid)['events']]
        self.assertLess(kinds.index('pdf_converted'), kinds.index('run_started'))


if __name__ == '__main__':
    unittest.main()
