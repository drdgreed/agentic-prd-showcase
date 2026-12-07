"""The packaged app's mirror of the repository (electron-builder.yml, extraResources to repo/) holds every repository file
the sidecar and the agents read at run time, at its repository path: the files preflight requires (agents.SCRIPTS), and the
Assembler's boundaries, which every stage and repair bundle opens with (change boundaries-path: without them the
Assembler calls no model, so a packaged app's drafts would stop before their first stage)."""
import fnmatch
import os
import unittest

import yaml

import support
import agents
import paths
import preflight

APP = support.SERVICE.parent
BUILDER = APP / 'electron-builder.yml'


def mirrored(rel):
    """Whether an extraResources entry puts the repository file `rel` at repo/<rel>: the file itself, or a folder
    holding it whose filter, if any, names it."""
    target = os.path.normpath(os.path.join(str(paths.REPO_ROOT), rel))
    for e in yaml.safe_load(BUILDER.read_text(encoding='utf-8'))['extraResources']:
        src = os.path.normpath(os.path.join(str(APP), e['from']))
        if e['to'] != 'repo/' + os.path.relpath(src, str(paths.REPO_ROOT)).replace(os.sep, '/'):
            continue  # not at its repository path (or not in the mirror at all)
        if src == target:
            return True
        if target.startswith(src + os.sep):
            inner = os.path.relpath(target, src).replace(os.sep, '/')
            names = [f for f in e.get('filter', []) if not f.startswith('!')]
            if (not names or any(fnmatch.fnmatch(inner, f) for f in names)) and \
                    not any(fnmatch.fnmatch(inner, f[1:]) for f in e.get('filter', []) if f.startswith('!')):
                return True
    return False


class MirrorTest(unittest.TestCase):
    def test_the_mirror_holds_the_boundaries_and_every_file_preflight_requires(self):
        rel = preflight.runner_value('BOUNDARIES_FILE')
        self.assertEqual(rel, 'sets/Assembler/ASM_M/AGENTS.md')
        self.assertTrue((paths.REPO_ROOT / rel).is_file())
        self.assertTrue(mirrored(rel), '%s is not in the packaged mirror (electron-builder.yml)' % rel)
        for key, path in agents.SCRIPTS.items():
            self.assertTrue(mirrored(path), '%s (%s) is not in the packaged mirror' % (path, key))

    def test_the_check_can_tell(self):
        self.assertFalse(mirrored('skills/assembler/scripts/push_branch.py'))  # left out on purpose (D11)
        self.assertFalse(mirrored('sets/Assembler/ASM_M/README.md'))
        self.assertFalse(mirrored('sets/Assembler/skills/assembler/scripts/stage_runner.py'))  # the stale copy (T11)


if __name__ == '__main__':
    unittest.main()
