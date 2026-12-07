import io
import json
import os
import unittest

import support  # noqa: F401  (sets sys.path)
import protocol


def run_lines(registry, raw_lines):
    out = io.BytesIO()
    protocol.serve(registry, io.BytesIO(b''.join(raw_lines)), out)
    return [json.loads(l) for l in out.getvalue().decode('utf-8').splitlines()]


class ProtocolTest(unittest.TestCase):
    def setUp(self):
        self.reg = protocol.Registry()
        self.reg.add('echo.say', lambda words, loud=False: words.upper() if loud else words)

        def boom():
            raise RuntimeError('secret detail')
        self.reg.add('echo.boom', boom)

        def refuse():
            raise protocol.ServiceError('nope', 'Plain words.')
        self.reg.add('echo.refuse', refuse)

    def test_round_trip(self):
        r = run_lines(self.reg, [b'{"id":1,"method":"echo.say","params":{"words":"hi","loud":true}}\n'])
        self.assertEqual(r, [{'id': 1, 'result': 'HI'}])

    def test_malformed_line_answered_and_serving_continues(self):
        r = run_lines(self.reg, [b'{not json\n', b'\xff\xfe\n', b'[1,2]\n', b'\n',
                                 b'{"id":2,"method":"echo.say","params":{"words":"ok"}}\n'])
        self.assertEqual([x.get('error', {}).get('code') for x in r[:3]], ['bad_request'] * 3)
        self.assertEqual(r[3], {'id': 2, 'result': 'ok'})

    def test_unknown_method_and_bad_params(self):
        r = run_lines(self.reg, [b'{"id":3,"method":"no.such"}\n', b'{"id":4,"method":"echo.say","params":{"wrong":1}}\n',
                                 b'{"id":5,"method":"echo.say","params":[1]}\n', b'{"method":"echo.say"}\n'])
        self.assertEqual([(x['id'], x['error']['code']) for x in r],
                         [(3, 'unknown_method'), (4, 'bad_params'), (5, 'bad_params'), (None, 'bad_request')])

    def test_oversized_line_refused_then_next_line_served(self):
        big = b'{"id":6,"method":"echo.say","params":{"words":"' + b'x' * protocol.MAX_LINE + b'"}}\n'
        r = run_lines(self.reg, [big, b'{"id":7,"method":"echo.say","params":{"words":"after"}}\n'])
        self.assertEqual(r[0], {'id': None, 'error': {'code': 'line_too_long', 'message': 'The request was larger than 1 MB, so it was ignored.'}})
        self.assertEqual(r[1], {'id': 7, 'result': 'after'})

    def test_exactly_max_line_is_accepted(self):
        body = b'{"id":8,"method":"echo.say","params":{"words":"'
        tail = b'"}}'
        line = body + b'y' * (protocol.MAX_LINE - len(body) - len(tail)) + tail
        self.assertEqual(len(line), protocol.MAX_LINE)
        r = run_lines(self.reg, [line + b'\n'])
        self.assertEqual(r[0]['id'], 8)
        self.assertIn('result', r[0])

    def test_internal_error_is_plain_and_hides_detail(self):
        with self.assertLogs('prd-builder', level='ERROR'):  # the traceback goes to the log (stderr), not the reply
            r = run_lines(self.reg, [b'{"id":9,"method":"echo.boom"}\n', b'{"id":10,"method":"echo.refuse"}\n'])
        self.assertEqual(r[0]['error']['code'], 'internal')
        self.assertNotIn('secret detail', r[0]['error']['message'])
        self.assertEqual(r[1], {'id': 10, 'error': {'code': 'nope', 'message': 'Plain words.'}})

    def test_emit_writes_one_event_line(self):
        out = io.BytesIO()
        protocol.set_output(out)
        try:
            protocol.emit('run.progress', {'stage': 'W1'})
        finally:
            protocol.set_output(None)
        self.assertEqual(json.loads(out.getvalue()), {'event': 'run.progress', 'data': {'stage': 'W1'}})

    def test_duplicate_registration_refused(self):
        with self.assertRaises(ValueError):
            self.reg.add('echo.say', lambda: None)

    def test_log_lines_write_the_home_folder_as_a_tilde(self):
        buf = io.StringIO()
        h = protocol.setup_logging(stream=buf)
        self.addCleanup(protocol.log.removeHandler, h)
        protocol.log.info('data root %s', os.path.join(protocol.HOME, 'Library', 'PRD Builder'))
        stream = protocol.TildeStream(buf)
        stream.write('printed by an agent: %s/x\n' % protocol.HOME)
        stream.flush()
        self.assertIn('data root ' + os.path.join('~', 'Library', 'PRD Builder'), buf.getvalue())
        self.assertIn('printed by an agent: ~/x', buf.getvalue())
        self.assertNotIn(protocol.HOME, buf.getvalue())


if __name__ == '__main__':
    unittest.main()
