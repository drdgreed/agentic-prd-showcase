import hashlib
import json
import os
import sqlite3
import unittest

import support
import store


def add_session(st, sid):
    st.execute("INSERT INTO sessions (id, trace_id, product, product_id, business_line, door, created_at, updated_at) "
               "VALUES (?, ?, 'P', 'P', 'BL', 'interview', 'now', 'now')", (sid, 't' + sid))


class StoreTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.dir = self.home.__enter__()
        self.st = store.Store(self.dir / 'prd-builder.db')
        add_session(self.st, 'a' * 32)
        add_session(self.st, 'b' * 32)

    def tearDown(self):
        self.st.close()
        self.home.__exit__()

    def test_schema_and_pragmas(self):
        self.assertEqual(self.st.one('SELECT MAX(version) AS v FROM schema_version')['v'], store.SCHEMA_VERSION)
        self.assertEqual(self.st.execute('PRAGMA journal_mode').fetchone()[0], 'wal')
        self.assertEqual(self.st.execute('PRAGMA foreign_keys').fetchone()[0], 1)
        support.assert_mode(self, self.st.path, 0o600)
        store.Store(self.st.path).close()  # reopening does not re-create the schema

    def test_chain_hash_formula_and_verify(self):
        e1 = self.st.append_event('a' * 32, 'session_created', {'door': 'interview'}, 'operator')
        e2 = self.st.append_event('a' * 32, 'answer_recorded', {'qid': 'q1', 'chars': 12, 'flags': []}, 'operator')
        self.assertEqual((e1['seq'], e1['prev_hash']), (1, store.GENESIS))
        body = json.dumps({'seq': 2, 'session_id': 'a' * 32, 'ts': e2['ts'], 'kind': 'answer_recorded', 'actor_role': 'operator',
                           'payload': {'qid': 'q1', 'chars': 12, 'flags': []}}, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
        self.assertEqual(e2['hash'], hashlib.sha256((e1['hash'] + body).encode('utf-8')).hexdigest())
        self.assertEqual(self.st.verify_chain('a' * 32), {'ok': True, 'events': 2, 'head': e2['hash'], 'problems': []})

    def test_chains_are_per_session(self):
        self.st.append_event('a' * 32, 'x', {})
        b1 = self.st.append_event('b' * 32, 'x', {})
        self.assertEqual((b1['seq'], b1['prev_hash']), (1, store.GENESIS))
        self.assertTrue(self.st.verify_chain('b' * 32)['ok'])

    def test_triggers_refuse_update_delete_replace_and_gaps(self):
        e = self.st.append_event('a' * 32, 'x', {'n': 1})
        bad = [("UPDATE session_events SET payload_json = '{\"n\":2}'", ()),
               ('DELETE FROM session_events', ()),
               ('INSERT OR REPLACE INTO session_events VALUES (?, 1, ?, ?, ?, ?, ?, ?)', ('a' * 32, e['ts'], 'x', 'app', '{}', store.GENESIS, 'f' * 64)),
               ('INSERT INTO session_events VALUES (?, 3, ?, ?, ?, ?, ?, ?)', ('a' * 32, e['ts'], 'x', 'app', '{}', e['hash'], 'e' * 64)),
               ('INSERT INTO session_events VALUES (?, 2, ?, ?, ?, ?, ?, ?)', ('a' * 32, e['ts'], 'x', 'app', '{}', store.GENESIS, 'd' * 64)),
               ('DELETE FROM sessions', ())]
        for sql, args in bad:
            with self.assertRaises(sqlite3.DatabaseError, msg=sql):
                self.st.execute(sql, args)
        self.assertEqual(len(self.st.events('a' * 32)), 1)
        self.assertTrue(self.st.verify_chain('a' * 32)['ok'])

    def test_verify_detects_an_edit_made_behind_the_triggers(self):
        for i in range(3):
            self.st.append_event('a' * 32, 'x', {'n': i})
        self.st.execute('DROP TRIGGER session_events_no_update')
        self.st.execute("UPDATE session_events SET payload_json = '{\"n\":9}' WHERE seq = 2")
        v = self.st.verify_chain('a' * 32)
        self.assertFalse(v['ok'])
        self.assertEqual(v['problems'], ['event 2: its content does not match its hash; it was edited'])

    def test_guard_refuses_personal_data(self):
        for payload in ({'name': 'A. Analyst'}, {'answer': 'x'}, {'requester_id': 1}, {'free_text': 'x'},
                        {'nested': {'approver': 'x'}}, {'list': [{'conditions': 'x'}]}, {'qid': 'q1', 'value': 'x' * 200},
                        {'value': 'two\nlines'}, {'value': b'bytes'}, {'source_path': '/Users/x'}):
            with self.assertRaises(store.PersonalDataInEvent, msg=repr(payload)):
                self.st.append_event('a' * 32, 'x', payload)
        self.assertEqual(self.st.events('a' * 32), [])
        self.st.append_event('a' * 32, 'answer_recorded', {'qid': 'q1', 'chars': 3, 'flags': ['t6'], 'revision': 1})

    def test_settings_round_trip(self):
        self.assertIsNone(self.st.get_setting('k'))
        self.st.set_setting('k', {'a': 1})
        self.st.set_setting('k', [1, 2])
        self.assertEqual(self.st.get_setting('k'), [1, 2])


if __name__ == '__main__':
    unittest.main()
