import unittest

import support
import paths
import settings
from protocol import ServiceError


class SettingsTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def test_defaults(self):
        self.assertEqual(settings.get(self.ctx), {'operator': None, 'operator_role': '', 'registrar_store': str(self.ctx.home / 'registrar'),
                                                  'view_mode': 'sharing'})

    def test_operator_role_round_trips(self):
        self.assertEqual(settings.set_value(self.ctx, 'operator_role', '  AI Product Owner '), {'operator_role': 'AI Product Owner'})
        self.assertEqual(settings.get(self.ctx, 'operator_role'), {'operator_role': 'AI Product Owner'})
        self.assertEqual(settings.set_value(self.ctx, 'operator_role', ''), {'operator_role': ''})
        for bad in ('two\nlines', 7, 'x' * 121):
            with self.assertRaises(ServiceError, msg=bad):
                settings.set_value(self.ctx, 'operator_role', bad)

    def test_operator_default_lives_in_personal_not_settings(self):
        settings.set_value(self.ctx, 'operator', '  O. Operator ')
        self.assertEqual(settings.get(self.ctx, 'operator'), {'operator': 'O. Operator'})
        self.assertEqual(self.ctx.store.query('SELECT key FROM settings'), [])
        settings.set_value(self.ctx, 'operator', '')
        self.assertIsNone(settings.get_value(self.ctx, 'operator'))

    def test_registrar_store_choices(self):
        repo = support.REPO  # D23: no folder of the repository, its registry/ included
        for bad in (str(repo / 'registry'), str(repo / 'apps' / 'x'), str(repo / 'skills'), str(repo / 'sets' / 'x'), str(repo),
                    'relative/dir', 7):
            with self.assertRaises(ServiceError, msg=bad) as e:
                settings.set_value(self.ctx, 'registrar_store', bad)
            self.assertEqual(e.exception.code, 'bad_setting')
        self.assertEqual(e.exception.message[:16], 'The Registrar st')
        self.assertTrue(paths.in_protected_repo_area(str(repo / 'registry' / 'gates')))
        other = str(self.ctx.home / 'elsewhere')
        self.assertEqual(settings.set_value(self.ctx, 'registrar_store', other)['registrar_store'], other)

    def test_a_store_in_the_repository_chosen_before_d23_is_not_used(self):
        import decision
        self.ctx.store.set_setting('registrar_store', str(support.REPO / 'registry'))
        with self.assertRaises(ServiceError) as e:
            decision.store_path(self.ctx)
        self.assertEqual(e.exception.code, 'bad_setting')

    def test_unknown_and_invalid(self):
        for key, value in (('no_such', 1), ('view_mode', 'dark')):
            with self.assertRaises(ServiceError):
                settings.set_value(self.ctx, key, value)
        with self.assertRaises(ServiceError):
            settings.get(self.ctx, 'no_such')


if __name__ == '__main__':
    unittest.main()
