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
        self.assertEqual(settings.get(self.ctx), {'operator': None, 'board_member': None, 'operator_role': '', 'approvers': [],
                                                  'registrar_store': str(self.ctx.home / 'registrar'), 'view_mode': 'sharing'})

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

    def test_board_member_default_lives_in_personal_not_settings(self):
        # B46: the AI Governance Board member who usually instructs this operator's decisions, filled in at the Decision.
        self.assertEqual(settings.set_value(self.ctx, 'board_member', '  aigb-dreed '), {'board_member': 'aigb-dreed'})
        self.assertEqual(settings.get(self.ctx, 'board_member'), {'board_member': 'aigb-dreed'})
        self.assertEqual(self.ctx.store.query('SELECT key FROM settings'), [])
        self.assertEqual(self.ctx.store.query("SELECT kind, name FROM personal WHERE session_id IS NULL"),
                         [{'kind': 'instructor_default', 'name': 'aigb-dreed'}])
        settings.set_value(self.ctx, 'board_member', 'aigb-mchen')  # a new one replaces the old, never two
        self.assertEqual(self.ctx.store.query("SELECT name FROM personal WHERE kind = 'instructor_default'"), [{'name': 'aigb-mchen'}])
        with self.assertRaises(ServiceError):
            settings.set_value(self.ctx, 'board_member', 'two\nlines')
        self.assertEqual(settings.set_value(self.ctx, 'board_member', 7), {'board_member': None})  # not text: none, as for the operator
        settings.set_value(self.ctx, 'board_member', '')
        self.assertIsNone(settings.get_value(self.ctx, 'board_member'))
        self.assertIsNone(settings.operator_default(self.ctx))  # the operator's own default is a separate row

    # B81 (David Reed, 2026-11-17): the approver list. Each entry is a name, a role and the identifier the AI Governance
    # Board uses for that person. Names are personal data, so the list is kept in `personal`, never in `settings`.
    def test_approvers_round_trip_and_live_in_personal(self):
        self.assertEqual(settings.get_value(self.ctx, 'approvers'), [])
        got = settings.set_value(self.ctx, 'approvers', [
            {'name': '  Priya Nair ', 'role': ' Business Owner', 'board_id': ' aigb-dreed '},
            {'name': 'Jordan Ellis', 'role': 'AI Risk Officer', 'board_id': 'aigb-mchen', 'set_up': '1999-01-01'}])  # a date sent is ignored
        today = settings.datetime.date.today().isoformat()
        want = [{'name': 'Priya Nair', 'role': 'Business Owner', 'board_id': 'aigb-dreed', 'set_up': today},
                {'name': 'Jordan Ellis', 'role': 'AI Risk Officer', 'board_id': 'aigb-mchen', 'set_up': today}]
        self.assertEqual(got, {'approvers': want})
        self.assertEqual(settings.get(self.ctx, 'approvers'), {'approvers': want})
        self.assertEqual(settings.get(self.ctx)['approvers'], want)
        self.assertEqual(self.ctx.store.query('SELECT key FROM settings'), [])
        self.assertEqual(self.ctx.store.query("SELECT DISTINCT kind FROM personal WHERE session_id IS NULL"), [{'kind': 'approver_listed'}])
        settings.set_value(self.ctx, 'approvers', want[:1])  # saving the list replaces it, never adds to it
        self.assertEqual(settings.get_value(self.ctx, 'approvers'), want[:1])
        self.assertEqual(self.ctx.store.query("SELECT COUNT(*) AS n FROM personal WHERE kind = 'approver_listed'"), [{'n': 1}])
        settings.set_value(self.ctx, 'approvers', [])
        self.assertEqual(settings.get_value(self.ctx, 'approvers'), [])

    def test_an_entry_keeps_its_date_while_it_is_unchanged(self):
        e = {'name': 'Priya Nair', 'role': 'Business Owner', 'board_id': 'aigb-dreed'}
        settings.set_value(self.ctx, 'approvers', [e])
        with self.ctx.store.tx() as db:
            db.execute("UPDATE personal SET answer = REPLACE(answer, ?, '2026-01-02') WHERE kind = 'approver_listed'",
                       (settings.datetime.date.today().isoformat(),))
        again = settings.set_value(self.ctx, 'approvers', [dict(e, name='priya nair '), dict(e, name='Jordan Ellis')])['approvers']
        self.assertEqual([(a['name'], a['set_up']) for a in again][1:], [('Jordan Ellis', settings.datetime.date.today().isoformat())])
        self.assertEqual(again[0]['set_up'], '2026-01-02')  # the same person, written the same way (name case aside): not "new"
        changed = settings.set_value(self.ctx, 'approvers', [dict(e, role='Chief Risk Officer')])['approvers']
        self.assertEqual(changed[0]['set_up'], settings.datetime.date.today().isoformat())  # a changed entry is dated again

    def test_approvers_refusals_say_what_to_fix_and_save_nothing(self):
        ok = {'name': 'Priya Nair', 'role': 'Business Owner', 'board_id': 'aigb-dreed'}
        settings.set_value(self.ctx, 'approvers', [ok])
        bad = [('not a list', 'x'), ('entry not a mapping', ['x']), ('no name', [dict(ok, name='')]), ('no role', [dict(ok, role='  ')]),
               ('no identifier', [{'name': 'A', 'role': 'B'}]), ('name not text', [dict(ok, name=7)]),
               ('line break', [dict(ok, role='two\nlines')]), ('long name', [dict(ok, name='x' * 121)]),
               ('long role', [dict(ok, role='x' * 121)]), ('long identifier', [dict(ok, board_id='x' * 121)]),
               ('duplicate', [ok, dict(ok, name='PRIYA NAIR ')]), ('too many', [dict(ok, name='N%d' % i) for i in range(26)])]
        for what, value in bad:
            with self.assertRaises(ServiceError, msg=what) as e:
                settings.set_value(self.ctx, 'approvers', value)
            self.assertEqual(e.exception.code, 'bad_setting', what)
        self.assertEqual(settings.set_value(self.ctx, 'approvers', [dict(ok, name='N%d' % i) for i in range(25)])['approvers'][24]['name'], 'N24')
        settings.set_value(self.ctx, 'approvers', [ok])
        with self.assertRaises(ServiceError):
            settings.set_value(self.ctx, 'approvers', [dict(ok, name='')])
        self.assertEqual([a['name'] for a in settings.get_value(self.ctx, 'approvers')], ['Priya Nair'])  # a refusal changes nothing

    def test_on_the_list_is_an_exact_match_apart_from_the_name_case_and_spaces(self):
        e = {'name': 'Priya Nair', 'role': 'Business Owner', 'board_id': 'aigb-dreed'}
        self.assertEqual(settings.approver_status(self.ctx, 'Priya Nair, Business Owner', 'aigb-dreed'), {'on_list': 'no_list'})
        settings.set_value(self.ctx, 'approvers', [e, {'name': 'Nair, Priya', 'role': 'Chair', 'board_id': 'aigb-x'}])
        day = settings.datetime.date.today().isoformat()
        listed = {'on_list': 'listed', 'list_set_up': day}
        status = lambda approver, instructor: settings.approver_status(self.ctx, approver, instructor)
        self.assertEqual(status('Priya Nair, Business Owner', 'aigb-dreed'), listed)
        self.assertEqual(status('  priya NAIR , Business Owner', ' aigb-dreed '), listed)  # name case and spaces: not checked
        self.assertEqual(status('Nair, Priya, Chair', 'aigb-x'), listed)  # a comma in the name
        for approver, instructor in (('Priya Nair, business owner', 'aigb-dreed'),  # the role is exact
                                     ('Priya Nair, Business Owner', 'AIGB-DREED'),  # so is the identifier
                                     ('Priya Nair, Business Owner', 'aigb-mchen'),  # one entry's name with another's identifier
                                     ('Priya Nair, Chair', 'aigb-x'), ('Priya Nair', 'aigb-dreed'), (None, 'aigb-dreed'), ('', '')):
            self.assertEqual(status(approver, instructor), {'on_list': 'unlisted'}, (approver, instructor))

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
