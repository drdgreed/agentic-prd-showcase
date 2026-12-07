"""Where things are: the repository (agent code, read only) and the app's own data root (0700)."""
import os
import re
from pathlib import Path

import oscompat

SERVICE_DIR = Path(__file__).resolve().parent
REPO_ROOT = Path(__file__).resolve().parents[3]  # service -> prd-builder -> apps -> repository root
DEFAULT_HOME = oscompat.default_data_root()  # ~/Library/Application Support/PRD Builder on a Mac; %APPDATA%\PRD Builder
SESSION_ID_RX = re.compile(r'[0-9a-f]{32}')
SESSION_SUBDIRS = ('inputs', 'preview', 'interview', 'runs', 'exports')
# The app never writes here (D5, D11); registry/ is the repository's own Registrar store, never the app's (D23).
PROTECTED = ('skills', 'registrar', 'specs', 'sets', 'workflow', 'standards', 'registry')


def make_private_dir(path):
    """Create a directory readable only by this user. An existing directory is left as it is."""
    path = Path(path)
    if not path.exists():
        path.mkdir(parents=True, mode=0o700)
        os.chmod(str(path), 0o700)
    elif not path.is_dir():
        raise NotADirectoryError(str(path))
    return path


def is_private(path):
    return oscompat.is_private(path)


def rel(path, root):
    """`path` relative to `root`, with '/' between the parts on every platform (how the app records and lists files)."""
    return os.path.relpath(str(path), str(root)).replace(os.sep, '/')


def data_root(override=None):
    """The data root: `override`, else $PRD_BUILDER_HOME, else DEFAULT_HOME (oscompat.default_data_root)."""
    raw = override or os.environ.get('PRD_BUILDER_HOME') or str(DEFAULT_HOME)
    root = Path(raw).expanduser().resolve()
    make_private_dir(root)
    make_private_dir(root / 'sessions')
    return root


def within(root, path):
    """True if `path` resolves inside `root` (symlinks followed)."""
    r, p = os.path.realpath(str(root)), os.path.realpath(str(path))
    return p == r or p.startswith(r + os.sep)


def in_protected_repo_area(path):
    return any(within(REPO_ROOT / d, path) for d in PROTECTED)
