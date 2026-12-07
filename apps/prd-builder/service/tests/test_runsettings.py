"""The settings keys the run, files and export modules add."""
import os
import unittest

import support
import runsupport
import settings
from protocol import ServiceError

REHEARSAL_MODELS = str(support.SERVICE / 'rehearsal' / 'models.rehearsal.yaml')


class RunSettingsTest(unittest.TestCase):
    def setUp(self):
        self.home = support.TempHome()
        self.ctx = support.make_context(self.home.__enter__())
        runsupport.with_run_keys(self)

    def tearDown(self):
        self.ctx.close()
        self.home.__exit__()

    def test_defaults(self):
        got = settings.get(self.ctx)
        self.assertEqual({k: got[k] for k in ('shared_folder', 'models_file', 'cost_cap_usd', 'cost_ceiling_tokens', 'density', 'details')},
                         {'shared_folder': '', 'models_file': '', 'cost_cap_usd': 10.0, 'cost_ceiling_tokens': 1500000, 'density': 'sharing', 'details': False})

    def test_the_spending_cap_most_is_25(self):
        """B71: up to $25 is accepted, kept to the cent; anything over, zero, negative or not a number is refused."""
        self.assertEqual(settings.set_value(self.ctx, 'cost_cap_usd', 25)['cost_cap_usd'], 25.0)
        self.assertEqual(settings.set_value(self.ctx, 'cost_cap_usd', 0.01)['cost_cap_usd'], 0.01)
        for bad in (25.01, 26, 1000, 0, -1, True, '10'):
            with self.assertRaises(ServiceError, msg=repr(bad)) as cm:
                settings.set_value(self.ctx, 'cost_cap_usd', bad)
            self.assertIn('more than 0 and up to 25.', cm.exception.message)
        self.assertEqual(settings.get(self.ctx, 'cost_cap_usd')['cost_cap_usd'], 0.01)  # a refusal saved nothing

    def test_values_and_refusals(self):
        shared = self.home.path.parent / ('shared-' + self.home.path.name)
        os.mkdir(str(shared))
        self.addCleanup(os.rmdir, str(shared))
        self.assertEqual(settings.set_value(self.ctx, 'shared_folder', str(shared))['shared_folder'], os.path.realpath(str(shared)))
        self.assertEqual(settings.set_value(self.ctx, 'shared_folder', '')['shared_folder'], '')
        self.assertEqual(settings.set_value(self.ctx, 'models_file', REHEARSAL_MODELS)['models_file'], os.path.realpath(REHEARSAL_MODELS))
        self.assertEqual(settings.set_value(self.ctx, 'cost_ceiling_tokens', 2000000)['cost_ceiling_tokens'], 2000000)
        self.assertEqual(settings.set_value(self.ctx, 'details', True)['details'], True)
        self.assertEqual(settings.set_value(self.ctx, 'density', 'working')['density'], 'working')
        bad_yaml = self.home.path / 'models.yaml'
        bad_yaml.write_text('- just\n- a list\n')
        for key, value in (('shared_folder', 'relative'), ('shared_folder', str(self.ctx.home)), ('shared_folder', str(support.REPO)),
                           ('shared_folder', str(shared / 'missing')), ('models_file', str(bad_yaml)), ('models_file', 'x.yaml'),
                           ('cost_ceiling_tokens', 0), ('cost_ceiling_tokens', True), ('cost_ceiling_tokens', '100'),
                           ('density', 'dense'), ('details', 'yes')):
            with self.assertRaises(ServiceError, msg=(key, value)):
                settings.set_value(self.ctx, key, value)


if __name__ == '__main__':
    unittest.main()
