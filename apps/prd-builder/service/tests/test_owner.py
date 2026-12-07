"""The owner passphrase (B70): only the owner can delete a session, and the guard is in the sidecar."""
import json
import os
import subprocess
import sys
import unittest
from unittest import mock

import support
import owner
import sessions
import settings
from protocol import ServiceError

PASS = 'correct horse battery'
OTHER = 'a different passphrase'


def code_of(fn, *a, **kw):
    try:
        fn(*a, **kw)
    except ServiceError as e:
        return e.code
    return None


class OwnerTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        p = mock.patch.object(owner, 'ITERATIONS', 1000)  # the real cost is for the owner's machine, not the suite
        p.start()
        self.addCleanup(p.stop)
        self.now = [1000.0]
        c = mock.patch.object(owner, '_clock', lambda: self.now[0])
        c.start()
        self.addCleanup(c.stop)

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def session(self):
        return sessions.create(self.ctx, product='Vendor Invoice Triage', door='interview', **support_people())['session_id']

    def test_delete_is_refused_when_no_passphrase_is_set(self):
        sid = self.session()
        with self.assertRaises(ServiceError) as e:
            sessions.delete(self.ctx, sid)
        self.assertEqual(e.exception.code, 'owner_only')
        self.assertIn('Set one in Set up', e.exception.message)
        self.assertTrue(self.ctx.session_dir(sid).exists())

    def test_delete_is_refused_while_locked_and_after_lock_and_works_while_unlocked(self):
        sid = self.session()
        owner.set_passphrase(self.ctx, PASS)
        owner.lock(self.ctx)
        self.assertEqual(code_of(sessions.delete, self.ctx, sid), 'owner_only')
        owner.unlock(self.ctx, PASS)
        owner.lock(self.ctx)
        self.assertEqual(code_of(sessions.delete, self.ctx, sid), 'owner_only')
        self.assertEqual(owner.status(self.ctx), {'has_passphrase': True, 'unlocked': False, 'retry_after': 0})
        owner.unlock(self.ctx, PASS)
        self.assertIn('purged_at', sessions.delete(self.ctx, sid))

    def test_the_refusal_is_the_same_through_the_registry(self):
        import protocol
        reg = protocol.Registry()  # not main.build_registry: importing every module changes the settings and purge guards other tests see
        owner.register(reg, self.ctx)
        sessions.register(reg, self.ctx)
        sid = self.session()
        for name in ('owner.status', 'owner.setPassphrase', 'owner.removePassphrase', 'owner.unlock', 'owner.lock'):
            self.assertIn(name, reg.names())
        with self.assertRaises(ServiceError) as e:
            reg.call('sessions.delete', {'session_id': sid})
        self.assertEqual(e.exception.code, 'owner_only')

    def test_wrong_passphrase_is_refused_and_the_right_one_unlocks(self):
        owner.set_passphrase(self.ctx, PASS)
        owner.lock(self.ctx)
        self.assertEqual(code_of(owner.unlock, self.ctx, OTHER), 'wrong_passphrase')
        self.assertEqual(code_of(owner.unlock, self.ctx, None), 'wrong_passphrase')
        self.assertFalse(owner.status(self.ctx)['unlocked'])
        self.assertTrue(owner.unlock(self.ctx, PASS)['unlocked'])

    def test_unlock_without_a_passphrase_says_so(self):
        self.assertEqual(code_of(owner.unlock, self.ctx, PASS), 'no_passphrase')
        self.assertEqual(owner.status(self.ctx), {'has_passphrase': False, 'unlocked': False, 'retry_after': 0})

    def test_unlock_does_not_survive_a_new_sidecar_process(self):
        owner.set_passphrase(self.ctx, PASS)
        self.assertTrue(owner.status(self.ctx)['unlocked'])
        home = self.ctx.home
        self.ctx.close()
        self.ctx = support.make_context(home)  # the same data folder, a new process's state
        self.assertEqual(owner.status(self.ctx), {'has_passphrase': True, 'unlocked': False, 'retry_after': 0})
        self.assertEqual(code_of(sessions.delete, self.ctx, 'x' * 32), 'owner_only')

    def test_unlock_does_not_survive_a_real_sidecar_process(self):
        env = dict(os.environ, PRD_BUILDER_HOME=str(self.ctx.home))
        main = os.path.join(str(support.SERVICE), 'main.py')

        def run(requests):
            p = subprocess.run([sys.executable, main], input=''.join(json.dumps(r) + '\n' for r in requests), env=env,
                               capture_output=True, text=True, timeout=60)
            return {m['id']: m for m in (json.loads(l) for l in p.stdout.splitlines()) if 'id' in m}
        a = run([{'id': 1, 'method': 'owner.setPassphrase', 'params': {'passphrase': PASS}}, {'id': 2, 'method': 'owner.status', 'params': {}}])
        self.assertTrue(a[2]['result']['unlocked'])
        b = run([{'id': 1, 'method': 'owner.status', 'params': {}},
                 {'id': 2, 'method': 'sessions.delete', 'params': {'session_id': '0' * 32}}])
        self.assertEqual(b[1]['result'], {'has_passphrase': True, 'unlocked': False, 'retry_after': 0})
        self.assertEqual(b[2]['error']['code'], 'owner_only')

    def test_changing_and_removing_need_the_current_passphrase(self):
        owner.set_passphrase(self.ctx, PASS)
        self.assertEqual(code_of(owner.set_passphrase, self.ctx, OTHER), 'wrong_passphrase')
        self.assertEqual(code_of(owner.set_passphrase, self.ctx, OTHER, 'not it at all'), 'wrong_passphrase')
        self.assertEqual(code_of(owner.remove_passphrase, self.ctx), 'wrong_passphrase')
        owner.lock(self.ctx)
        self.assertEqual(code_of(owner.unlock, self.ctx, OTHER), 'wrong_passphrase')  # still the old one
        owner.set_passphrase(self.ctx, OTHER, PASS)
        owner.lock(self.ctx)
        self.assertEqual(code_of(owner.unlock, self.ctx, PASS), 'wrong_passphrase')
        owner.unlock(self.ctx, OTHER)
        owner.remove_passphrase(self.ctx, OTHER)
        self.assertEqual(owner.status(self.ctx), {'has_passphrase': False, 'unlocked': False, 'retry_after': 0})
        self.assertEqual(code_of(sessions.delete, self.ctx, self.session()), 'owner_only')
        self.assertEqual(code_of(owner.remove_passphrase, self.ctx, OTHER), 'no_passphrase')

    def test_five_wrong_tries_start_a_growing_wait(self):
        owner.set_passphrase(self.ctx, PASS)
        owner.lock(self.ctx)
        for _ in range(4):
            self.assertEqual(code_of(owner.unlock, self.ctx, OTHER), 'wrong_passphrase')
        self.assertEqual(code_of(owner.unlock, self.ctx, OTHER), 'owner_wait')  # the 5th
        self.assertEqual(owner.status(self.ctx)['retry_after'], 31)
        self.assertEqual(code_of(owner.unlock, self.ctx, PASS), 'owner_wait')  # even the right one waits
        self.assertEqual(code_of(owner.set_passphrase, self.ctx, OTHER, PASS), 'owner_wait')  # and so does a change
        self.assertFalse(owner.status(self.ctx)['unlocked'])
        self.now[0] += 31
        for _ in range(4):
            self.assertEqual(code_of(owner.unlock, self.ctx, OTHER), 'wrong_passphrase')
        self.assertEqual(code_of(owner.unlock, self.ctx, OTHER), 'owner_wait')  # the 10th: a longer wait
        self.assertEqual(owner.status(self.ctx)['retry_after'], 121)
        self.now[0] += 121
        self.assertTrue(owner.unlock(self.ctx, PASS)['unlocked'])
        self.assertEqual(self.ctx.owner.failures, 0)  # the right one clears the count
        owner.lock(self.ctx)
        for _ in range(4):
            code_of(owner.unlock, self.ctx, OTHER)
        self.assertTrue(owner.unlock(self.ctx, PASS)['unlocked'])  # four more wrong ones are not five in a row

    def test_the_hash_is_salted_and_the_passphrase_is_stored_nowhere(self):
        owner.set_passphrase(self.ctx, PASS)
        first = self.ctx.store.get_setting(owner.OWNER_KEY)
        other = support.make_context(support.TempHome().__enter__())
        self.addCleanup(other.close)
        owner.set_passphrase(other, PASS)
        second = other.store.get_setting(owner.OWNER_KEY)
        self.assertNotEqual(first['salt'], second['salt'])
        self.assertNotEqual(first['hash'], second['hash'])
        self.assertEqual(len(bytes.fromhex(first['salt'])), 16)
        self.ctx.store.checkpoint()
        raw = b''.join(p.read_bytes() for p in self.ctx.home.glob('prd-builder.db*'))
        self.assertNotIn(PASS.encode(), raw)
        for blob in (json.dumps(settings.get(self.ctx)),):
            self.assertNotIn(PASS, blob)
            self.assertNotIn(first['hash'], blob)
            self.assertNotIn(first['salt'], blob)
        for r in (owner.status(self.ctx), owner.lock(self.ctx), owner.unlock(self.ctx, PASS)):
            self.assertEqual(set(r), {'has_passphrase', 'unlocked', 'retry_after'})
        self.assertEqual(code_of(settings.set_value, self.ctx, owner.OWNER_KEY, 'x'), 'bad_setting')  # not a setting to write
        self.assertEqual(code_of(settings.get, self.ctx, owner.OWNER_KEY), 'bad_setting')  # nor one to read

    def test_a_damaged_record_fails_closed_without_a_crash(self):
        owner.set_passphrase(self.ctx, PASS)
        good = self.ctx.store.get_setting(owner.OWNER_KEY)
        shapes = {'a string': 'garbage', 'empty': {}, 'a list': [], 'bad salt': dict(good, salt='zz'),
                  'empty salt': dict(good, salt=''), 'bad hash': dict(good, hash='abc'), 'iterations 0': dict(good, iterations=0),
                  'iterations text': dict(good, iterations='1000'), 'iterations a float': dict(good, iterations=1000.0),
                  'iterations huge': dict(good, iterations=10 ** 12), 'wrong alg': dict(good, alg='md5')}
        for name, rec in shapes.items():
            with self.subTest(name):
                owner.lock(self.ctx)
                self.ctx.owner.failures, self.ctx.owner.blocked_until = 0, 0.0
                self.ctx.store.set_setting(owner.OWNER_KEY, rec)
                self.assertEqual(owner.status(self.ctx), {'has_passphrase': True, 'unlocked': False, 'retry_after': 0, 'damaged': True})
                self.assertEqual(code_of(owner.unlock, self.ctx, PASS), 'owner_corrupt')
                self.assertEqual(code_of(owner.set_passphrase, self.ctx, OTHER, PASS), 'owner_corrupt')
                self.assertEqual(code_of(owner.remove_passphrase, self.ctx, PASS), 'owner_corrupt')
                self.assertEqual(code_of(sessions.delete, self.ctx, 'x' * 32), 'owner_only')
                self.assertFalse(owner.status(self.ctx)['unlocked'])
                self.assertEqual(self.ctx.owner.failures, 3)  # each counted like a wrong try
        self.assertIn('prd-builder.db', owner.DAMAGED)

    def test_a_record_damaged_after_unlocking_closes_delete_again(self):
        sid = self.session()
        owner.set_passphrase(self.ctx, PASS)  # unlocked
        self.ctx.store.set_setting(owner.OWNER_KEY, {})
        self.assertEqual(code_of(sessions.delete, self.ctx, sid), 'owner_only')
        self.assertFalse(owner.status(self.ctx)['unlocked'])
        self.assertTrue(self.ctx.session_dir(sid).exists())

    def test_a_stored_null_reads_as_no_passphrase_and_delete_stays_closed(self):
        owner.set_passphrase(self.ctx, PASS)
        self.ctx.store.set_setting(owner.OWNER_KEY, None)
        owner.lock(self.ctx)
        self.assertEqual(code_of(owner.unlock, self.ctx, PASS), 'no_passphrase')
        self.assertEqual(code_of(sessions.delete, self.ctx, 'x' * 32), 'owner_only')

    def test_a_damaged_record_counts_toward_the_wait(self):
        owner.set_passphrase(self.ctx, PASS)
        self.ctx.store.set_setting(owner.OWNER_KEY, {})
        for _ in range(5):
            self.assertEqual(code_of(owner.unlock, self.ctx, PASS), 'owner_corrupt')
        self.assertEqual(code_of(owner.unlock, self.ctx, PASS), 'owner_wait')  # the 5th started the wait
        self.assertGreater(owner.status(self.ctx)['retry_after'], 0)

    def test_a_row_that_is_not_json_is_a_damaged_record_too(self):
        owner.set_passphrase(self.ctx, PASS)
        with self.ctx.store.tx() as db:
            db.execute("UPDATE settings SET value_json = '{not json' WHERE key = ?", (owner.OWNER_KEY,))
        self.assertTrue(owner.status(self.ctx)['damaged'])
        self.assertEqual(code_of(owner.unlock, self.ctx, PASS), 'owner_corrupt')

    def test_a_damaged_record_can_be_reset_by_removing_the_row(self):
        owner.set_passphrase(self.ctx, PASS)
        self.ctx.store.set_setting(owner.OWNER_KEY, {})
        with self.ctx.store.tx() as db:
            db.execute('DELETE FROM settings WHERE key = ?', (owner.OWNER_KEY,))
        self.assertEqual(owner.status(self.ctx), {'has_passphrase': False, 'unlocked': False, 'retry_after': 0})
        self.assertTrue(owner.set_passphrase(self.ctx, PASS)['has_passphrase'])

    def test_a_null_character_is_refused_and_cannot_stand_in_for_the_passphrase(self):
        self.assertEqual(code_of(owner.set_passphrase, self.ctx, 'passphrase\x00'), 'bad_passphrase')
        self.assertFalse(owner.status(self.ctx)['has_passphrase'])
        owner.set_passphrase(self.ctx, 'passphrase')
        owner.lock(self.ctx)
        self.assertEqual(code_of(owner.unlock, self.ctx, 'passphrase\x00'), 'wrong_passphrase')
        self.assertTrue(owner.unlock(self.ctx, 'passphrase')['unlocked'])

    def test_length_limits_and_type(self):
        self.assertEqual(code_of(owner.set_passphrase, self.ctx, 'x' * 7), 'bad_passphrase')
        self.assertEqual(code_of(owner.set_passphrase, self.ctx, 'x' * 201), 'bad_passphrase')
        self.assertEqual(code_of(owner.set_passphrase, self.ctx, 12345678), 'bad_passphrase')
        self.assertEqual(code_of(owner.set_passphrase, self.ctx, None), 'bad_passphrase')
        self.assertFalse(owner.status(self.ctx)['has_passphrase'])
        self.assertTrue(owner.set_passphrase(self.ctx, 'x' * 8)['has_passphrase'])
        owner.set_passphrase(self.ctx, 'y' * 200, 'x' * 8)
        self.assertTrue(owner.unlock(self.ctx, 'y' * 200)['unlocked'])

    def test_nothing_is_logged(self):
        with self.assertLogs('prd-builder', level='DEBUG') as logs:
            import logging
            logging.getLogger('prd-builder').debug('start')
            owner.set_passphrase(self.ctx, PASS)
            code_of(owner.unlock, self.ctx, OTHER)
            owner.unlock(self.ctx, PASS)
        text = '\n'.join(logs.output)
        self.assertNotIn(PASS, text)
        self.assertNotIn(OTHER, text)
        self.assertNotIn(self.ctx.store.get_setting(owner.OWNER_KEY)['hash'], text)


def support_people():
    return {'requester': 'A. Analyst', 'business_line': 'Accounts Payable', 'operator': 'O. Operator'}


if __name__ == '__main__':
    unittest.main()
