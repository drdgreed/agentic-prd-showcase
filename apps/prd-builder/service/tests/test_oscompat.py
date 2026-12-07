"""The platform layer: the lock, a process group and how it is stopped, a process's command line, keeping awake, the data
root, the Claude Code transcript folder name, and the one-executable stand-in for claude. Each runs on the platform it
is on (macOS and Linux in CI and on the Mac, Windows on the Windows runner); the pure parts are checked for all three."""
import json
import os
import subprocess
import sys
import threading
import time
import unittest
import zipfile
from pathlib import Path

import support
import oscompat
import paths
from runsupport import wait_for

SLEEPER = 'import subprocess, sys, time\nif sys.argv[1] == "parent":\n    subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"])\ntime.sleep(60)\n'


def start(testcase, *args):
    """A sleeping child in its own group (with a sleeping grandchild if args[0] is 'parent'), ended after the test."""
    p = subprocess.Popen([sys.executable, '-c', SLEEPER] + list(args), stdin=subprocess.DEVNULL, close_fds=True,
                         **oscompat.NEW_GROUP)
    g = oscompat.group_of(p)
    testcase.addCleanup(lambda: (oscompat.kill_group_now(g), p.wait(10)))
    return p


class PureTest(unittest.TestCase):
    def test_default_data_root_on_each_platform(self):
        self.assertEqual(oscompat.default_data_root('darwin', {}, '/Users/x'), Path('/Users/x/Library/Application Support/PRD Builder'))
        self.assertEqual(oscompat.default_data_root('win32', {'APPDATA': r'C:\Users\x\AppData\Roaming'}, r'C:\Users\x'),
                         Path(r'C:\Users\x\AppData\Roaming') / 'PRD Builder')
        self.assertEqual(oscompat.default_data_root('win32', {}, 'H'), Path('H') / 'AppData' / 'Roaming' / 'PRD Builder')
        self.assertEqual(oscompat.default_data_root('linux', {}, '/home/x'), Path('/home/x/.local/share/PRD Builder'))
        self.assertEqual(oscompat.default_data_root('linux', {'XDG_DATA_HOME': '/d'}, '/home/x'), Path('/d/PRD Builder'))
        self.assertEqual(oscompat.default_data_root('linux', {'XDG_DATA_HOME': 'rel'}, '/home/x'), Path('/home/x/.local/share/PRD Builder'))
        self.assertEqual(paths.DEFAULT_HOME, oscompat.default_data_root())

    def test_claude_project_names_for_a_mac_and_a_windows_path(self):
        self.assertEqual(oscompat.claude_project_name('/Users/someone/my_work/Demo_2026-10-09/runs/20260925-115316-03b560'),
                         '-Users-someone-my-work-Demo-2026-10-09-runs-20260925-115316-03b560')
        self.assertEqual(oscompat.claude_project_name(r'C:\Users\some one\AppData\Roaming\PRD Builder\sessions\ab12\runs\attempt-1\x.y'),
                         'C--Users-some-one-AppData-Roaming-PRD-Builder-sessions-ab12-runs-attempt-1-x-y')
        self.assertEqual(oscompat.claude_project_name('D:\\café\\😀'), 'D--caf----')

    def test_new_group_keywords_and_fold(self):
        if oscompat.WINDOWS:
            self.assertEqual(oscompat.NEW_GROUP, {'creationflags': 0x08000200})
            self.assertEqual(oscompat.fold('C--Users-X'), 'c--users-x')
            self.assertTrue(os.path.isabs(oscompat.TASKKILL) and oscompat.TASKKILL.lower().endswith(r'system32\taskkill.exe'))
        else:
            self.assertEqual(oscompat.NEW_GROUP, {'start_new_session': True})
            self.assertEqual(oscompat.fold('C--Users-X'), 'C--Users-X')
        self.assertEqual(oscompat.is_cmd_wrapper(r'C:\Users\x\AppData\Roaming\npm\claude.cmd'), oscompat.WINDOWS)
        self.assertFalse(oscompat.is_cmd_wrapper(r'C:\Users\x\.local\bin\claude.exe'))


class LockTest(unittest.TestCase):
    def test_a_second_holder_is_refused_until_the_first_lets_go(self):
        with support.TempHome() as home:
            a, b = (os.open(str(home / 'run.lock'), os.O_RDWR | os.O_CREAT, 0o600) for _ in range(2))
            try:
                oscompat.try_lock(a)
                with self.assertRaises(OSError):
                    oscompat.try_lock(b)
                oscompat.unlock(a)
                oscompat.try_lock(b)
                oscompat.unlock(b)
            finally:
                os.close(a)
                os.close(b)


class ProcessTest(unittest.TestCase):
    def test_a_group_with_a_grandchild_is_stopped_whole(self):
        p = start(self, 'parent', 'marker-' + str(os.getpid()))
        g = oscompat.group_of(p)
        self.assertTrue(oscompat.pid_alive(p.pid) and oscompat.group_alive(g))
        wait_for(lambda: len(oscompat._win_tree(g)) >= 2 if oscompat.WINDOWS else
                 len(subprocess.run([oscompat.PS, '-o', 'pid=', '-g', str(g)], capture_output=True, text=True).stdout.split()) >= 2,
                 10, 'the grandchild')
        self.assertIn('marker-%d' % os.getpid(), oscompat.command_line(p.pid))
        t0 = time.time()
        self.assertTrue(oscompat.stop_group(g, p, grace=5))
        self.assertLess(time.time() - t0, 10)
        self.assertFalse(oscompat.group_alive(g))
        self.assertFalse(oscompat.pid_alive(p.pid))
        self.assertEqual(oscompat.command_line(p.pid), '')

    def test_a_dead_pid_is_not_alive_and_checking_does_not_end_a_live_one(self):
        p = start(self, 'alone')
        for _ in range(3):
            self.assertTrue(oscompat.pid_alive(p.pid))  # on Windows os.kill(pid, 0) would have ended it
        self.assertIsNone(p.poll())
        oscompat.kill_group_now(oscompat.group_of(p))
        p.wait(10)
        self.assertFalse(oscompat.pid_alive(p.pid))

    def test_keep_awake_lasts_as_long_as_the_run(self):
        p = start(self, 'alone')
        helper = oscompat.keep_awake(p.pid)
        if not (oscompat.WINDOWS or oscompat.MACOS):
            self.assertIsNone(helper)  # Linux: nothing to hold
            return
        self.addCleanup(lambda: helper.poll() is None and helper.kill())
        time.sleep(1)
        self.assertIsNone(helper.poll())
        oscompat.kill_group_now(oscompat.group_of(p))
        self.assertEqual(helper.wait(15), 0)


class ConsoleScriptTest(unittest.TestCase):
    def make(self, home):
        script = home / 'echo.py'
        script.write_text('import json, sys\nprint(json.dumps({"argv": sys.argv[1:], "stdin": sys.stdin.read()}))\n',
                          encoding='utf-8')
        return oscompat.console_script(home / 'echo.exe', script), script

    def test_the_exe_is_the_launcher_a_shebang_and_a_zip(self):
        with support.TempHome() as home:
            exe, script = self.make(home)
            data = Path(exe).read_bytes()
            launcher = oscompat.launcher()
            self.assertTrue(data.startswith(launcher) and data[:2] == b'MZ')
            rest = data[len(launcher):]
            line, _, archive = rest.partition(b'\r\n')
            self.assertEqual(line.decode('utf-8').strip('#!"'), sys.executable)
            with zipfile.ZipFile(exe) as z:
                main = z.read('__main__.py').decode('utf-8')
            self.assertIn(repr(str(script)), main)
            self.assertTrue(archive.startswith(b'PK\x03\x04'))
            mtime = os.stat(exe).st_mtime_ns
            time.sleep(0.05)
            self.assertEqual(oscompat.console_script(home / 'echo.exe', script), exe)
            self.assertEqual(os.stat(exe).st_mtime_ns, mtime)  # unchanged bytes are not rewritten

    def test_one_executable_passes_a_multi_line_argument_and_stdin_through_whole(self):
        """What stage_runner needs of ASM_CLAUDE_BIN: on Windows the .exe; on POSIX the script itself, by its #! line."""
        with support.TempHome() as home:
            exe, script = self.make(home)
            if not oscompat.WINDOWS:
                script.write_text('#!%s\n%s' % (sys.executable, script.read_text(encoding='utf-8')), encoding='utf-8')
                os.chmod(str(script), 0o700)
                exe = str(script)
            prompt = 'Read C:\\x\\W1_prompt.md and follow it exactly. Write these files, in full:\n- C:\\x\\set\\P_H_Hub.md\n- "q" & | < >\nend'
            r = subprocess.run([exe, '-p', prompt, '--model', 'm'], input='stdin — é', capture_output=True, text=True,
                               encoding='utf-8', timeout=60, env=dict(os.environ, PYTHONUTF8='1'))
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(json.loads(r.stdout), {'argv': ['-p', prompt, '--model', 'm'], 'stdin': 'stdin — é'})


class RmtreeTest(unittest.TestCase):
    def test_a_folder_whose_file_is_open_for_a_moment_is_still_removed(self):
        """On Windows an open file cannot be deleted (a scanner opening what a run just wrote, say): rmtree waits it out."""
        with support.TempHome() as home:
            d = home / 'run' / 'set'
            d.mkdir(parents=True)
            f = open(str(d / 'P_W0_Packet.md'), 'w')
            closer = threading.Timer(1.0, f.close)
            closer.start()
            self.addCleanup(closer.cancel)
            self.addCleanup(f.close)
            oscompat.rmtree(str(home / 'run'))
            self.assertFalse((home / 'run').exists())
            with self.assertRaises(FileNotFoundError):
                oscompat.rmtree(str(home / 'run'))  # as shutil.rmtree: a missing folder is an error
            oscompat.rmtree(str(home / 'run'), ignore_errors=True)


class PrivateTest(unittest.TestCase):
    def test_private_means_only_this_user(self):
        with support.TempHome() as home:
            d = paths.make_private_dir(home / 'p')
            self.assertTrue(oscompat.is_private(d))
            if oscompat.WINDOWS:
                self.assertFalse(oscompat.is_private(os.environ.get('SystemRoot', r'C:\Windows')))
            else:
                os.chmod(str(d), 0o755)
                self.assertFalse(oscompat.is_private(d))


if __name__ == '__main__':
    unittest.main()
