"""Schema migrations: a version-1 database is taken forward in place; a new one ends at the same shape."""
import sqlite3
import unittest

import support
import store


def columns(st, table):
    return {r['name']: r for r in st.query('PRAGMA table_info(%s)' % table)}


class MigrationTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.dir = self.home.__enter__()

    def tearDown(self):
        self.home.__exit__()

    def test_version_1_database_is_migrated_forward(self):
        path = str(self.dir / 'old.db')
        db = sqlite3.connect(path, isolation_level=None)
        db.executescript('BEGIN;\n%s\nINSERT INTO schema_version VALUES (1, \'then\');\nCOMMIT;' % store.SCHEMA_FILE.read_text())
        db.execute("INSERT INTO sessions (id, trace_id, product, product_id, business_line, door, created_at, updated_at) "
                   "VALUES ('%s', 't', 'P', 'P', 'BL', 'interview', 'now', 'now')" % ('a' * 32))
        db.close()
        st = store.Store(path)
        try:
            self.assertEqual([r['version'] for r in st.query('SELECT version FROM schema_version ORDER BY version')], [1, 2, 3])
            self.assertIn('ref', columns(st, 'personal'))  # 3: the review's follow-ups (change sufficiency-threshold)
            row = st.one('SELECT stop, rehearsal FROM sessions')
            self.assertEqual((row['stop'], row['rehearsal']), ('tell', 1))
            self.assertIn('run_id', columns(st, 'runs'))
            self.assertIn('stopped_by', columns(st, 'runs'))
            with self.assertRaises(sqlite3.IntegrityError):
                st.execute("UPDATE sessions SET stop = 'nowhere'")
            st.close()
            st = store.Store(path)  # reopening applies nothing twice
            self.assertEqual(st.one('SELECT COUNT(*) AS n FROM schema_version')['n'], 3)
        finally:
            st.close()

    def test_new_database_has_the_same_shape(self):
        st = store.Store(self.dir / 'new.db')
        try:
            self.assertEqual(st.one('SELECT MAX(version) AS v FROM schema_version')['v'], store.SCHEMA_VERSION)
            s = columns(st, 'sessions')
            self.assertEqual((s['stop']['dflt_value'], s['rehearsal']['dflt_value']), ("'tell'", '1'))
        finally:
            st.close()

    def test_a_failed_migration_changes_nothing(self):
        path = str(self.dir / 'bad.db')
        store.Store(path).close()
        saved = dict(store.MIGRATIONS)
        store.MIGRATIONS[store.SCHEMA_VERSION + 1] = 'ALTER TABLE runs ADD COLUMN extra TEXT;\nTHIS IS NOT SQL;'
        store.SCHEMA_VERSION += 1
        try:
            with self.assertRaises(sqlite3.OperationalError):
                store.Store(path)
        finally:
            store.SCHEMA_VERSION -= 1
            store.MIGRATIONS.clear()
            store.MIGRATIONS.update(saved)
        st = store.Store(path)
        try:
            self.assertNotIn('extra', columns(st, 'runs'))
            self.assertEqual(st.one('SELECT MAX(version) AS v FROM schema_version')['v'], store.SCHEMA_VERSION)
        finally:
            st.close()


if __name__ == '__main__':
    unittest.main()
