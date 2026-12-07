"""B84: how the sidecar reads the day the Board member approved. The same table as the form and the mock
(tests/fixtures/board_dates.json, read by tests/board-date.test.ts too), so a slip the form accepts is accepted here, and
a day it refuses is refused with the same words: the Receipt says what the screen said."""
import datetime
import json
import pathlib
import unittest
from unittest import mock

import support  # noqa: F401  (puts the service on the path)
import decision

TABLE = json.loads((pathlib.Path(__file__).resolve().parents[2] / 'tests' / 'fixtures' / 'board_dates.json').read_text(encoding='utf-8'))
TODAY = datetime.date.fromisoformat(TABLE['today'])
INST = {'instruction_id': 'x', 'payload': {}}
SESSION = {'rehearsal': 0, 'created_at': '2026-11-20T12:00:00.000Z'}


class ReadBoardDayTest(unittest.TestCase):
    def test_every_typed_day_in_the_shared_table_is_read_as_the_table_says(self):
        for case in TABLE['read']:
            with self.subTest(case['name']):
                got = decision.read_board_day(case['typed'], TODAY)
                if 'day' in case:
                    self.assertEqual(got, {'day': case['day']})
                else:
                    self.assertEqual(got, {'problem': case['problem']})

    def test_the_example_in_the_words_is_the_day_it_is_read_on(self):
        got = decision.read_board_day('soon', datetime.date(2027, 1, 5))
        self.assertIn('for example 2027-01-05,', got['problem'])


class BoardStatusDayTest(unittest.TestCase):
    def test_the_shared_table_of_checks_gives_what_the_receipt_keeps(self):
        for case in TABLE['check']:
            with self.subTest(case['name']), mock.patch.object(decision, '_local_day', return_value=TABLE['started_on']):
                got = decision.board_status(SESSION, INST, case['ref'], case['typed'], today=TODAY)
                self.assertEqual(got['board_confirmed'], case['confirmed'])
                if case['confirmed']:
                    self.assertEqual(got['board_date'], case['day'])  # the canonical day, never the typed text
                    self.assertNotIn('board_problem', got)
                else:
                    self.assertEqual(got.get('board_problem'), case.get('problem'))
                    self.assertNotIn('board_date', got)


class StoredBoardTest(unittest.TestCase):
    def test_a_problem_that_quotes_the_typed_day_is_kept_in_the_event_as_a_short_fixed_sentence(self):
        import store
        for typed in ('22-11-2026', 'soon', '2026-11-22 and then a good many more words'):
            full = decision.board_status(SESSION, INST, 'Email', typed, today=TODAY)
            self.assertTrue(full['board_problem'].startswith('I read \u201c'))
            kept = decision.stored_board(full)
            self.assertLessEqual(len(kept['board_problem']), store.MAX_EVENT_STRING)
            store.guard_payload(kept)  # the event store takes it
            self.assertNotIn(typed, kept['board_problem'])  # nothing typed is kept in the problem
        year_first = decision.stored_board(decision.board_status(SESSION, INST, 'Email', '22-11-2026', today=TODAY))
        self.assertIn('year first', year_first['board_problem'])

    def test_other_marks_are_kept_as_they_are(self):
        for board in ({'board_confirmed': True, 'board_ref': 'Email', 'board_date': '2026-11-22'},
                      {'board_confirmed': False, 'board_problem': 'Add the date they approved.'}):
            self.assertEqual(decision.stored_board(board), board)


if __name__ == '__main__':
    unittest.main()
