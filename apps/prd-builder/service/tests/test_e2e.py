"""End to end through the real sidecar process: create a session, answer ten questions, see the brief, record the
decision, check the session record."""
import json
import os
import subprocess
import sys
import threading
import unittest

import support

METHODS = ['app.facts', 'app.preflight', 'settings.get', 'settings.set', 'interview.script', 'interview.check',
           'sessions.create', 'sessions.list', 'sessions.get', 'sessions.events', 'sessions.saveAnswer', 'sessions.addSources',
           'sessions.preview', 'sessions.delete', 'doors.buildRequest', 'doors.ingestPreview',
           'decision.preview', 'decision.record', 'decision.receipt', 'sufficiency.state', 'sufficiency.review',
           'sufficiency.answerFollowup', 'sufficiency.dismissFollowup', 'sufficiency.dismissReview']


class Sidecar:
    def __init__(self, home):
        env = dict(os.environ, PRD_BUILDER_HOME=str(home), PYTHONDONTWRITEBYTECODE='1')
        self.p = subprocess.Popen([sys.executable, '-B', str(support.SERVICE / 'main.py')], stdin=subprocess.PIPE,
                                  stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env)
        self.watchdog = threading.Timer(120, self.p.kill)
        self.watchdog.start()
        self.n, self.events = 0, []

    def line(self):
        raw = self.p.stdout.readline()
        if not raw:
            raise AssertionError('sidecar closed stdout: ' + self.p.stderr.read().decode('utf-8', 'replace')[-2000:])
        return json.loads(raw)

    def send(self, raw):
        self.p.stdin.write(raw)
        self.p.stdin.flush()

    def reply(self):
        while True:
            msg = self.line()
            if 'event' in msg:
                self.events.append(msg)
            else:
                return msg

    def call(self, method, **params):
        self.n += 1
        self.send((json.dumps({'id': self.n, 'method': method, 'params': params}) + '\n').encode('utf-8'))
        msg = self.reply()
        assert msg['id'] == self.n, msg
        if 'error' in msg:
            raise AssertionError('%s -> %s' % (method, msg['error']))
        return msg['result']

    def close(self):
        self.p.stdin.close()
        code = self.p.wait()
        self.watchdog.cancel()
        err = self.p.stderr.read().decode('utf-8', 'replace')
        self.p.stdout.close()
        self.p.stderr.close()
        return code, err


def checked(sc, sid):
    """sufficiency.review over the protocol: it answers at once, the check running; then the state until it has ended."""
    import time
    st = sc.call('sufficiency.review', session_id=sid)
    assert st['review']['state'] == 'running', st['review']
    for _ in range(400):
        st = sc.call('sufficiency.state', session_id=sid)
        if st['review']['state'] != 'running':
            return st
        time.sleep(0.05)
    raise AssertionError('the check did not end')


class EndToEndTest(unittest.TestCase):
    def test_interview_to_decision_over_the_protocol(self):
        with support.TempHome() as home:
            sc = Sidecar(home)
            ready = sc.line()
            self.assertEqual(ready['event'], 'sidecar.ready')
            for m in METHODS + ['app.methods']:
                self.assertIn(m, ready['data']['methods'])
            self.assertEqual(sc.call('app.facts')['questions'], 10)
            script = sc.call('interview.script')
            f = support.requester_fixture('complete')
            s = sc.call('sessions.create', product=f['product'], requester=f['requester'], business_line='Finance',
                        operator='O. Operator', door='interview')
            sid = s['session_id']
            sc.send(b'this is not json\n')
            self.assertEqual(sc.reply()['error']['code'], 'bad_request')
            for q in script['questions']:
                sc.call('sessions.saveAnswer', session_id=sid, qid=q['id'], text=f['answers'][q['id']], mode='interview')
            pv = sc.call('sessions.preview', session_id=sid)
            self.assertTrue(pv['brief']['markdown'].startswith('# What you asked for — Vendor Invoice Triage'))
            self.assertEqual(pv['facts']['dont_know'], [])
            sc.call('sessions.advance', session_id=sid, to='brief')
            # The check for missing information (change sufficiency-threshold), on the rehearsal stub; each follow-up is
            # answered, answered "I don't know" (a blank), or dismissed with a reason.
            st = sc.call('sufficiency.state', session_id=sid)
            self.assertEqual((st['threshold']['threshold_met'], st['review']['state'], st['gate']['code']), (True, 'none', 'review_needed'))
            st = checked(sc, sid)
            self.assertEqual((st['review']['state'], [f['id'] for f in st['followups']]), ('current', ['F1', 'F2', 'F3']))
            sc.call('sufficiency.answerFollowup', session_id=sid, followup_id='F1', text='Our payment controls policy.')
            sc.call('sufficiency.answerFollowup', session_id=sid, followup_id='F2', text=None)
            st = sc.call('sufficiency.dismissFollowup', session_id=sid, followup_id='F3', reason='No figures exist yet.')
            self.assertEqual(([f['status'] for f in st['followups']], st['gate']), (['answered', 'answered', 'dismissed'], {'ok': True}))
            sc.call('sessions.advance', session_id=sid, to='decision')
            dp = sc.call('decision.preview', session_id=sid, outcome='approved', instructor='B. Board-Member')
            # The fingerprint is the intake record's, which now lists the follow-ups and how each was settled.
            pv = sc.call('sessions.preview', session_id=sid)
            self.assertIn('[SRC operator dismissal F3]: No figures exist yet.', pv['packet']['markdown'])
            self.assertEqual(dp['instruction']['payload']['packet_sha256'], pv['packet']['sha256'])
            rec = sc.call('decision.record', session_id=sid, instruction_id=dp['instruction']['instruction_id'])
            self.assertEqual((rec['status'], rec['verify']['ok'], rec['record']['trace_id']), ('WRITTEN', True, s['trace_id']))
            self.assertEqual(sc.call('decision.receipt', session_id=sid)['record']['record_id'], rec['record_id'])
            ev = sc.call('sessions.events', session_id=sid)
            self.assertEqual(ev['verify'], {'ok': True, 'events': 20, 'head': ev['events'][-1]['hash'], 'problems': []})
            self.assertEqual([e['kind'] for e in ev['events']],
                             ['session_created', 'trace_bound'] + ['answer_recorded'] * 10 + ['stop_changed', 'review_run'] +
                             ['followup_answered'] * 2 + ['followup_dismissed', 'stop_changed', 'decision_previewed', 'decision_recorded'])
            self.assertEqual(sc.call('sessions.get', session_id=sid)['decision_state'], 'unlocks')
            doc = sc.call('sessions.create', product='Trap', requester='C. Requester', business_line='OCS', operator='O. Operator',
                          door='document')['session_id']
            sc.call('sessions.addSources', session_id=doc, paths=[str(support.FIXTURES / 'synthetic-trap-source.md')])
            self.assertEqual(sc.call('doors.ingestPreview', session_id=doc)['coverage']['total'], 24)
            self.assertEqual(sc.call('doors.buildRequest', session_id=doc)['door_arg'], 'spec')
            code, err = sc.close()
            self.assertEqual(code, 0)
            self.assertNotIn('Traceback', err)


if __name__ == '__main__':
    unittest.main()
