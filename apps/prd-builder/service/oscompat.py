"""What differs between macOS, Linux and Windows, in one place. Every other module calls these and never asks the platform.

POSIX does exactly what the sidecar always did: fcntl.flock, a new session per run, killpg SIGTERM then SIGKILL, /bin/ps,
/usr/bin/caffeinate. Windows uses the standard library only (msvcrt, ctypes) and taskkill.exe by full path:
  lock         msvcrt.locking on the first byte of run.lock
  a new group  CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW; the group is found by the leader's pid and its descendants
  stop         taskkill /T, then taskkill /T /F at once if it could not end them politely (a console process never can)
  is it ours   the process's command line, from NtQueryInformationProcess (never os.kill(pid, 0): on Windows that ends it)
  keep awake   a small Python helper holds SetThreadExecutionState until the run's process ends, like caffeinate -w
  data root    %APPDATA%\\PRD Builder; Linux: $XDG_DATA_HOME or ~/.local/share, then PRD Builder
  private      inside the user's profile folder, whose ACL keeps other users out (chmod means nothing there)
  rehearsal    console_script(): one .exe that runs the stub, made the way pip makes its own (distlib's launcher)
"""
import importlib.util
import io
import os
import platform
import shutil
import signal
import subprocess
import sys
import time
import zipfile
from pathlib import Path

WINDOWS = os.name == 'nt'
MACOS = sys.platform == 'darwin'
if WINDOWS:
    import ctypes
    import msvcrt
    from ctypes import wintypes
else:
    import fcntl

PS, CAFFEINATE = '/bin/ps', '/usr/bin/caffeinate'  # by full path: never whatever a changed PATH finds first
TASKKILL = os.path.join(os.environ.get('SystemRoot') or r'C:\Windows', 'System32', 'taskkill.exe')
CREATE_NEW_PROCESS_GROUP, CREATE_NO_WINDOW = 0x00000200, 0x08000000
# Popen keywords that start a child in its own process group, with no console window on Windows.
NEW_GROUP = {'creationflags': CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW} if WINDOWS else {'start_new_session': True}
EXTRA_PATH = (str(Path.home() / '.local' / 'bin'),) if WINDOWS else (
    str(Path.home() / '.local' / 'bin'), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin')


# --- the one-run lock ------------------------------------------------------------------------------------------------

def try_lock(fd):
    """An exclusive lock on the open file `fd`, without waiting. OSError if another process holds it."""
    if WINDOWS:
        os.lseek(fd, 0, os.SEEK_SET)
        msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
    else:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)


def unlock(fd):
    if WINDOWS:
        os.lseek(fd, 0, os.SEEK_SET)
        msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
    else:
        fcntl.flock(fd, fcntl.LOCK_UN)


# --- processes -------------------------------------------------------------------------------------------------------

def group_of(proc):
    """The id stop_group() takes: the process group on POSIX; on Windows the leader's pid (its tree is found from it)."""
    if WINDOWS:
        return proc.pid
    try:
        return os.getpgid(proc.pid)
    except OSError:
        return proc.pid


def pid_alive(pid):
    if WINDOWS:
        return _win_alive(pid)
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


def group_alive(pgid):
    """True while any process of the group is running (Windows: the leader or anything descended from it)."""
    if WINDOWS:
        return any(_win_alive(p) for p in _win_tree(pgid))
    try:
        os.killpg(pgid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


def stop_group(pgid, proc=None, grace=10):
    """End the whole group: politely, then by force whatever is left after `grace` seconds. True once it is gone."""
    def gone(wait):
        deadline = time.time() + wait
        while time.time() < deadline:
            if proc is not None:
                proc.poll()  # reap the leader, so a zombie does not count as alive
            if not group_alive(pgid):
                return True
            time.sleep(0.05)
        return not group_alive(pgid)
    if WINDOWS:
        tree = _win_tree(pgid)
        if _taskkill(tree, force=False) == 0 and gone(grace):
            return True
        _taskkill(sorted(set(tree) | set(_win_tree(pgid))), force=True)
        return gone(5)
    for sig, wait in ((signal.SIGTERM, grace), (signal.SIGKILL, 5)):
        try:
            os.killpg(pgid, sig)
        except ProcessLookupError:
            return True
        if gone(wait):
            return True
    return not group_alive(pgid)


def kill_group_now(pgid):
    """End the group at once, without waiting (a test's clean-up). Errors are ignored."""
    try:
        if WINDOWS:
            _taskkill(_win_tree(pgid), force=True)
        else:
            os.killpg(pgid, signal.SIGKILL)
    except OSError:
        pass


def command_line(pid):
    """The command line of a running process, or '' when it cannot be read."""
    if WINDOWS:
        return _win_command_line(pid)
    try:
        return subprocess.run([PS, '-o', 'command=', '-p', str(int(pid))], stdin=subprocess.DEVNULL, capture_output=True,
                              text=True, timeout=5).stdout
    except (OSError, subprocess.SubprocessError):
        return ''


# Windows only: holds the computer awake until the process given on the command line ends (caffeinate -i -w).
AWAKE = ('import ctypes, sys\n'
         'k = ctypes.WinDLL("kernel32")\n'
         'k.OpenProcess.restype, k.OpenProcess.argtypes = ctypes.c_void_p, [ctypes.c_uint32, ctypes.c_int, ctypes.c_uint32]\n'
         'k.WaitForSingleObject.argtypes = [ctypes.c_void_p, ctypes.c_uint32]\n'
         'k.SetThreadExecutionState.restype, k.SetThreadExecutionState.argtypes = ctypes.c_uint32, [ctypes.c_uint32]\n'
         'h = k.OpenProcess(0x00100000, False, int(sys.argv[1]))\n'
         'if not h:\n    sys.exit(2)\n'
         'k.SetThreadExecutionState(0x80000001)\n'  # ES_CONTINUOUS | ES_SYSTEM_REQUIRED
         'k.WaitForSingleObject(h, 0xFFFFFFFF)\n')


def keep_awake(pid):
    """Keep the computer from sleeping until `pid` ends, even if the app quits: caffeinate on macOS, a helper process on
    Windows, nothing elsewhere. Returns the helper's Popen, or None."""
    if WINDOWS:
        argv, kw = [sys.executable, '-B', '-c', AWAKE, str(pid)], dict(NEW_GROUP, env=dict(os.environ, PYTHONUTF8='1'))
    elif os.path.isfile(CAFFEINATE):
        argv, kw = [CAFFEINATE, '-i', '-w', str(pid)], {'start_new_session': True}
    else:
        return None
    try:
        return subprocess.Popen(argv, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                close_fds=True, **kw)
    except OSError:
        return None


# --- folders ---------------------------------------------------------------------------------------------------------

def user_name():
    """The user's login name, or '' when the system cannot say: getpass.getuser() reads LOGNAME, USER, LNAME and
    USERNAME, then falls back to the pwd module, which Windows has not (an error there, never a name)."""
    import getpass
    try:
        return getpass.getuser() or ''
    except Exception:  # ImportError (no pwd), KeyError, OSError (Python 3.13)
        return ''


def default_data_root(plat=sys.platform, env=os.environ, home=None):
    """Where the app keeps its data unless PRD_BUILDER_HOME says otherwise (electron/main/locate.ts dataRoot agrees)."""
    home = Path(home) if home else Path.home()
    if plat == 'win32':
        return Path(env.get('APPDATA') or str(home / 'AppData' / 'Roaming')) / 'PRD Builder'
    if plat == 'darwin':
        return home / 'Library' / 'Application Support' / 'PRD Builder'
    xdg = env.get('XDG_DATA_HOME')
    return Path(xdg if xdg and os.path.isabs(xdg) else str(home / '.local' / 'share')) / 'PRD Builder'


def is_private(path):
    """True if only this user can read `path`: no group or other bits on POSIX; on Windows, inside the user's profile
    folder (the profile's ACL admits only the user, SYSTEM and administrators; PRD Builder sets no ACL of its own)."""
    mode = Path(path).stat().st_mode
    if not WINDOWS:
        return (mode & 0o077) == 0
    profile = os.path.realpath(os.environ.get('USERPROFILE') or str(Path.home()))
    real = os.path.realpath(str(path))
    return os.path.normcase(real).startswith(os.path.normcase(profile) + os.sep)


def fold(name):
    """A file name as the file system compares it: as it is on POSIX, case-folded on Windows."""
    return name.casefold() if WINDOWS else name


def claude_project_name(real_path):
    """The folder Claude Code keeps a working directory's transcripts in: every character that is not an ASCII letter
    or digit becomes '-' (two for a character outside the BMP: JavaScript counts UTF-16 units). The same rule names
    /Users/x/run and C:\\Users\\x\\run: -Users-x-run and C--Users-x-run."""
    return ''.join(c if c.isascii() and c.isalnum() else ('--' if ord(c) > 0xFFFF else '-') for c in real_path)


def rmtree(path, ignore_errors=False):
    """shutil.rmtree. On Windows a file another process has open cannot be deleted (WinError 32), and an antivirus or
    indexer often has a file open for a moment just after a run wrote it, so there it tries again for up to 10 s."""
    if not WINDOWS:
        shutil.rmtree(path, ignore_errors=ignore_errors)
        return
    deadline, tried = time.time() + 10, False
    while True:
        try:
            shutil.rmtree(path)
            return
        except FileNotFoundError:
            if tried or ignore_errors:  # gone since the first try; a folder missing from the start is an error, as on POSIX
                return
            raise
        except OSError:
            tried = True
            if time.time() >= deadline:
                if ignore_errors:
                    return
                raise
            time.sleep(0.25)


# --- the claude command, and one-executable stand-ins for it ------------------------------------------------------------

def default_claude(search_path):
    """Where the claude command is when ASM_CLAUDE_BIN does not say: ~/.local/bin/claude; on Windows claude.exe there
    (the native installer's place), else the first claude on the search path."""
    home_bin = Path.home() / '.local' / 'bin'
    if not WINDOWS:
        return str(home_bin / 'claude')
    exe = home_bin / 'claude.exe'
    return str(exe) if exe.is_file() else (shutil.which('claude', path=search_path) or str(exe))


def is_cmd_wrapper(path):
    """A .cmd or .bat runs through cmd.exe, which cuts a stage's multi-line instruction at its first line break."""
    return WINDOWS and os.path.splitext(path)[1].lower() in ('.cmd', '.bat')


class NoLauncher(RuntimeError):
    pass


def launcher():
    """The console launcher pip writes its own .exe scripts with (distlib's t64.exe, inside pip). Read, never imported."""
    spec = importlib.util.find_spec('pip')
    dirs = list(spec.submodule_search_locations or []) if spec else []
    arm = platform.machine().upper() == 'ARM64'
    for d in dirs:
        for name in (['t64-arm.exe'] if arm else []) + ['t64.exe' if sys.maxsize > 2 ** 32 else 't32.exe']:
            p = os.path.join(d, '_vendor', 'distlib', name)
            if os.path.isfile(p):
                with open(p, 'rb') as f:
                    return f.read()
    raise NoLauncher('pip is not installed for %s, so PRD Builder cannot make the rehearsal stand-in for claude. Run '
                     '"%s -m ensurepip", then try again.' % (sys.executable, sys.executable))


def console_script(exe, script, python=None):
    """Make `exe` a Windows program that runs `script` with `python` and passes its arguments through untouched, as
    pip's console scripts do: the launcher, a #! line naming the interpreter, then a zip holding __main__.py. The launcher
    starts `python exe <its own arguments>` directly (no cmd.exe), so a multi-line argument arrives whole. The file is
    rewritten only when its bytes would change. Returns its path as a string."""
    python = python or sys.executable
    main = 'import runpy, sys\nsys.argv[0] = %r\nrunpy.run_path(sys.argv[0], run_name="__main__")\n' % str(script)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as z:
        z.writestr(zipfile.ZipInfo('__main__.py', date_time=(1980, 1, 1, 0, 0, 0)), main.encode('utf-8'))
    shebang = '#!%s\r\n' % ('"%s"' % python if ' ' in python else python)
    data = launcher() + shebang.encode('utf-8') + buf.getvalue()
    exe = str(exe)
    try:
        with open(exe, 'rb') as f:
            if f.read() == data:
                return exe
    except OSError:
        pass
    tmp = exe + '.partial'
    with open(tmp, 'wb') as f:
        f.write(data)
    os.replace(tmp, exe)
    return exe


# --- Windows, through ctypes -------------------------------------------------------------------------------------------

if WINDOWS:
    _k32 = ctypes.WinDLL('kernel32', use_last_error=True)
    _ntdll = ctypes.WinDLL('ntdll')
    _k32.OpenProcess.restype = wintypes.HANDLE
    _k32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    _k32.WaitForSingleObject.restype = wintypes.DWORD
    _k32.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
    _k32.CloseHandle.argtypes = [wintypes.HANDLE]
    _k32.CreateToolhelp32Snapshot.restype = wintypes.HANDLE
    _k32.CreateToolhelp32Snapshot.argtypes = [wintypes.DWORD, wintypes.DWORD]
    _ntdll.NtQueryInformationProcess.restype = ctypes.c_long
    _ntdll.NtQueryInformationProcess.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.ULONG,
                                                 ctypes.POINTER(wintypes.ULONG)]

    class _ProcessEntry(ctypes.Structure):
        _fields_ = [('dwSize', wintypes.DWORD), ('cntUsage', wintypes.DWORD), ('th32ProcessID', wintypes.DWORD),
                    ('th32DefaultHeapID', ctypes.c_size_t), ('th32ModuleID', wintypes.DWORD), ('cntThreads', wintypes.DWORD),
                    ('th32ParentProcessID', wintypes.DWORD), ('pcPriClassBase', wintypes.LONG), ('dwFlags', wintypes.DWORD),
                    ('szExeFile', wintypes.WCHAR * 260)]

    class _UnicodeString(ctypes.Structure):
        _fields_ = [('Length', wintypes.USHORT), ('MaximumLength', wintypes.USHORT), ('Buffer', ctypes.c_void_p)]

    _k32.Process32FirstW.argtypes = _k32.Process32NextW.argtypes = [wintypes.HANDLE, ctypes.POINTER(_ProcessEntry)]


SYNCHRONIZE, QUERY_LIMITED, WAIT_TIMEOUT, ACCESS_DENIED, COMMAND_LINE_INFO = 0x00100000, 0x1000, 0x102, 5, 60


def _win_alive(pid):
    h = _k32.OpenProcess(SYNCHRONIZE | QUERY_LIMITED, False, int(pid))
    if not h:
        return ctypes.get_last_error() == ACCESS_DENIED  # it exists, and is someone else's
    try:
        return _k32.WaitForSingleObject(h, 0) == WAIT_TIMEOUT
    finally:
        _k32.CloseHandle(h)


def _win_tree(pid):
    """`pid` and every process descended from it (parent links from a Toolhelp snapshot), leader first."""
    snap = _k32.CreateToolhelp32Snapshot(2, 0)  # TH32CS_SNAPPROCESS
    children = {}
    if snap and snap != wintypes.HANDLE(-1).value:
        try:
            e = _ProcessEntry()
            e.dwSize = ctypes.sizeof(_ProcessEntry)
            ok = _k32.Process32FirstW(snap, ctypes.byref(e))
            while ok:
                children.setdefault(e.th32ParentProcessID, []).append(e.th32ProcessID)
                ok = _k32.Process32NextW(snap, ctypes.byref(e))
        finally:
            _k32.CloseHandle(snap)
    out, todo = [int(pid)], [int(pid)]
    while todo:
        for c in children.get(todo.pop(), []):
            if c not in out:
                out.append(c)
                todo.append(c)
    return out


def _taskkill(pids, force):
    pids = [p for p in pids if _win_alive(p)]
    if not pids:
        return 0
    argv = [TASKKILL] + [a for p in pids for a in ('/PID', str(p))] + ['/T'] + (['/F'] if force else [])
    try:
        return subprocess.run(argv, stdin=subprocess.DEVNULL, capture_output=True, timeout=30, **NEW_GROUP).returncode
    except (OSError, subprocess.SubprocessError):
        return -1


def _win_command_line(pid):
    h = _k32.OpenProcess(QUERY_LIMITED, False, int(pid))
    if not h:
        return ''
    try:
        size = wintypes.ULONG(0)
        _ntdll.NtQueryInformationProcess(h, COMMAND_LINE_INFO, None, 0, ctypes.byref(size))
        if not size.value:
            return ''
        buf = ctypes.create_string_buffer(size.value)
        if _ntdll.NtQueryInformationProcess(h, COMMAND_LINE_INFO, buf, size, ctypes.byref(size)) != 0:
            return ''
        s = _UnicodeString.from_buffer(buf)
        return ctypes.wstring_at(s.Buffer, s.Length // 2) if s.Buffer else ''
    finally:
        _k32.CloseHandle(h)
