"""Delete after a run: the run's own Claude Code transcript folders and reader folders go; nothing else does.
Every delete here runs under a temporary HOME, so the real ~/.claude is never read or touched. (The runs themselves use
the real HOME: PyYAML is in the user site-packages, under HOME.)"""
import os
import unittest
from unittest import mock

import support
import runsupport
from runsupport import ready_session, wait_end, wait_for
import purge
import runs
import sessions
from protocol import ServiceError


class ProjectNameTest(unittest.TestCase):
    def test_names_as_claude_code_makes_them(self):
        # On Windows the real path starts with the drive, C:\\... -> 'C-' then the same name; on POSIX nothing is added.
        drive = os.path.splitdrive(os.path.realpath(os.sep))[0].replace(':', '-')
        # the folder claude 2.1.285 made for a demo run folder, and one for a path with a space (as in Application Support)
        self.assertEqual(purge.project_name('/Users/someone/my_work/Demo_2026-10-09/runs/20260925-115316-03b560'),
                         drive + '-Users-someone-my-work-Demo-2026-10-09-runs-20260925-115316-03b560')
        self.assertEqual(purge.project_name('/nonexistent/Application Support/PRD Builder/x.y'), drive + '-nonexistent-Application-Support-PRD-Builder-x-y')
        self.assertEqual(purge.project_name('/nonexistent/café/😀'), drive + '-nonexistent-caf----')
        long = '-' + 'a' * 250
        self.assertEqual(purge.matches(long, {long[:200] + '-1x9z', long[:200] + '-X!', long[:200]}), [long[:200] + '-1x9z'])
        self.assertEqual(purge.matches('-short', {'-short', '-short-1x9z'}), ['-short'])


class PurgeTest(unittest.TestCase):
    def setUp(self):
        self.fake_home = support.TempHome().__enter__()
        self.addCleanup(__import__('shutil').rmtree, str(self.fake_home), True)

    def delete(self, ctx, sid):
        with mock.patch.dict(os.environ, {'HOME': str(self.fake_home), 'USERPROFILE': str(self.fake_home)}):  # Windows: ~ is USERPROFILE
            os.environ.pop('CLAUDE_CONFIG_DIR', None)
            self.assertEqual(purge.projects_dir(), str(self.fake_home / '.claude' / 'projects'))
            support.owner_unlock(ctx)
            return sessions.delete(ctx, sid)

    def test_delete_removes_the_run_transcripts_and_reader_folders_only(self):
        ctx, events = runsupport.run_harness(self)
        runsupport.with_purge_hooks(self)
        sid, other = ready_session(ctx), ready_session(ctx, product='Other Product')
        runs.start(ctx, sid)
        wait_end(ctx, sid)
        row = ctx.store.one('SELECT * FROM runs')
        folder = ctx.session_dir(sid)
        run_folder = folder / row['run_dir'] / row['run_id']
        (reader,) = [p for p in (folder / 'tmp').iterdir() if p.name.startswith('reader-')]
        projects = self.fake_home / '.claude' / 'projects'
        # The check for missing information called claude from <session>/tmp/review-<random>, a folder removed after the
        # call (change sufficiency-threshold): its transcript folder goes too, found by its name's start.
        tmp = purge.project_name(str(folder / 'tmp'))
        mine = [purge.project_name(str(run_folder)), purge.project_name(str(reader)), tmp + '-review-k2j-9x0a']
        keep = [purge.project_name(str(ctx.session_dir(other) / 'runs' / 'attempt-1' / row['run_id'])), mine[0] + '-other',
                '-Users-someone-else', purge.project_name(str(ctx.session_dir(other) / 'tmp')) + '-review-abcd1234',
                tmp + '-reviewer', tmp + '-review-x.y']
        for n in mine + keep:
            os.makedirs(str(projects / n))
            (projects / n / 'session.jsonl').write_text('{}\n')
        out = self.delete(ctx, sid)
        self.assertFalse(folder.exists())
        self.assertEqual(sorted(os.listdir(str(projects))), sorted(keep))
        self.assertEqual(ctx.store.events(sid)[-1]['payload']['hook_items'], 4)  # three transcript folders, one reader folder
        self.assertTrue(out['verify']['ok'])

    def test_delete_is_refused_while_a_run_is_active(self):
        ctx, events = runsupport.run_harness(self, 'slow', PRD_REHEARSAL_SLEEP='20')
        runsupport.with_purge_hooks(self)
        sid = ready_session(ctx)
        runs.start(ctx, sid)
        with self.assertRaises(ServiceError) as e:
            self.delete(ctx, sid)
        self.assertEqual(e.exception.code, 'run_active')
        self.assertTrue(ctx.session_dir(sid).exists())
        wait_for(lambda: ctx.store.one('SELECT run_id FROM runs')['run_id'], 30, 'the run folder')
        runs.stop(ctx, sid)
        self.delete(ctx, sid)
        self.assertFalse(ctx.session_dir(sid).exists())


if __name__ == '__main__':
    unittest.main()
