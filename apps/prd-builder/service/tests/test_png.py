"""A PNG diagram as a source: kept as added, with no text copy; the Assembler's ingest keeps the image and a note for it.
A file that only ends in .png, or one over 5 MB, is refused in plain words and nothing is kept."""
import os
import shutil
import struct
import tempfile
import unittest
import zlib
from pathlib import Path

import yaml

import doors
import sessions
import support
from protocol import ServiceError
from test_sessions import new_session


def write_png(path, pad=0):
    ch = lambda k, b: struct.pack('>I', len(b)) + k + b + struct.pack('>I', zlib.crc32(k + b) & 0xffffffff)
    body = (b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', 1, 1, 8, 2, 0, 0, 0))
            + ch(b'IDAT', zlib.compress(b'\x00\xff\xff\xff')) + ch(b'IEND', b''))
    Path(path).write_bytes(body + b'\0' * pad)
    return str(path)


class PngSourcesTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        self.outside = Path(tempfile.mkdtemp(prefix='prd-builder-png-'))
        self.sid = new_session(self.ctx, door='interview')['session_id']
        self.inputs = self.ctx.session_dir(self.sid) / 'inputs'

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()
        shutil.rmtree(str(self.outside), ignore_errors=True)

    def test_a_picture_is_kept_as_added_with_no_text_copy(self):
        png = write_png(self.outside / 'Flow chart.png')
        added = sessions.add_sources(self.ctx, self.sid, [png])['added'][0]
        self.assertEqual((added['ext'], 'text_copy' in added), ('.png', False))
        self.assertEqual((self.inputs / os.path.basename(added['rel_path'])).read_bytes(), Path(png).read_bytes())
        self.assertEqual(sessions.sources(self.ctx, self.sid), [str(self.inputs / os.path.basename(added['rel_path']))])
        self.assertEqual(sessions.get(self.ctx, self.sid)['door'], 'combined')  # answers and the picture go in together
        sessions.remove_source(self.ctx, self.sid, added['rel_path'])
        self.assertEqual(os.listdir(str(self.inputs)), [])

    def test_a_picture_goes_through_the_real_ingest_as_an_image_and_a_note(self):
        sessions.add_sources(self.ctx, self.sid, [write_png(self.outside / 'flow.png')])
        sessions.save_answer(self.ctx, self.sid, 'q6', 'No')
        with open(doors.build_request(self.ctx, self.sid)['path'], encoding='utf-8') as fh:
            req = yaml.safe_load(fh)
        self.assertIn('.png', [os.path.splitext(p)[1] for p in req['sources']])

    def test_a_file_that_is_not_a_picture_or_is_too_large_is_refused(self):
        fake = self.outside / 'fake.png'
        fake.write_text('# not a picture\n')
        big = write_png(self.outside / 'big.png', pad=sessions.MAX_PICTURE_BYTES)
        for p, code in ((str(fake), 'not_a_picture'), (big, 'bad_size')):
            with self.assertRaises(ServiceError) as e:
                sessions.add_sources(self.ctx, self.sid, [p])
            self.assertEqual(e.exception.code, code)
            self.assertEqual(os.listdir(str(self.inputs)), [])

    def test_several_documents_at_once_and_one_after_another(self):
        md = self.outside / 'notes.md'
        md.write_text('# Problem\nLate invoices.\n')
        a, b = write_png(self.outside / 'a.png'), write_png(self.outside / 'b.png')
        sessions.add_sources(self.ctx, self.sid, [str(md), a, b])  # three in one call
        sessions.add_sources(self.ctx, self.sid, [write_png(self.outside / 'c.png')])  # a fourth later
        s = sessions.get(self.ctx, self.sid)
        self.assertEqual([(x['name'], x['ext']) for x in s['sources']],
                         [('notes.md', '.md'), ('a.png', '.png'), ('b.png', '.png'), ('c.png', '.png')])
        self.assertEqual(sorted(os.listdir(str(self.inputs))), ['01_notes.md', '02_a.png', '03_b.png', '04_c.png'])
        self.assertEqual(len(sessions.sources(self.ctx, self.sid)), 4)
        with self.assertRaises(ServiceError):  # one bad file in a batch: none of the batch is kept
            sessions.add_sources(self.ctx, self.sid, [write_png(self.outside / 'd.png'), str(self.outside / 'missing.png')])
        self.assertEqual(len(os.listdir(str(self.inputs))), 4)


if __name__ == '__main__':
    unittest.main()
