"""Every service module imports only the standard library, PyYAML and its own modules, and nothing that listens;
pypdf only where a PDF is read, in a child process (pdftext.py, D39), and where the checks make one to read."""
import ast
import importlib.util
import os
import sys
import sysconfig
import unittest

import support

NETWORK = {'socket', 'socketserver', 'http', 'urllib', 'xmlrpc', 'asyncio', 'ssl', 'ftplib', 'smtplib', 'telnetlib', 'select', 'selectors'}
STDLIB = os.path.realpath(sysconfig.get_paths()['stdlib'])
# On Windows the compiled standard-library modules (unicodedata, _ssl, ...) live in DLLs, beside Lib, not under it.
STDLIB_DLLS = os.path.join(os.path.dirname(os.path.realpath(sys.executable)), 'DLLs')
# Standard library on one platform only, imported by oscompat on that platform alone.
ONE_PLATFORM = {'fcntl', 'msvcrt'}
# The one package beyond PyYAML, and the only files that may import it.
PYPDF_ONLY_IN = {'pdftext.py', 'pdfs.py'}


def is_stdlib(name):
    if name in sys.builtin_module_names or name in ONE_PLATFORM:
        return True
    spec = importlib.util.find_spec(name)
    if spec is None or spec.origin is None:
        return False
    origin = os.path.realpath(spec.origin)
    return spec.origin in ('built-in', 'frozen') or origin.startswith(STDLIB_DLLS + os.sep) or \
        (origin.startswith(STDLIB + os.sep) and 'site-packages' not in origin)


def imported(path):
    for node in ast.walk(ast.parse(path.read_text(encoding='utf-8'))):
        if isinstance(node, ast.Import):
            for a in node.names:
                yield a.name.split('.')[0]
        elif isinstance(node, ast.ImportFrom) and node.level == 0:
            yield node.module.split('.')[0]


class ImportScanTest(unittest.TestCase):
    def test_only_stdlib_yaml_and_local(self):
        files = sorted(support.SERVICE.glob('*.py')) + sorted((support.SERVICE / 'tests').glob('*.py')) + \
            sorted((support.SERVICE / 'rehearsal').glob('*.py'))
        local = {p.stem for p in files}
        self.assertIn('protocol', local)
        self.assertIn('claude_replay', local)  # the rehearsal stub and the fixture generator are scanned too
        for p in files:
            for name in imported(p):
                self.assertNotIn(name, NETWORK, '%s imports %s' % (p.name, name))
                pypdf = name == 'pypdf' and p.name in PYPDF_ONLY_IN
                self.assertTrue(name in local or name == 'yaml' or pypdf or is_stdlib(name), '%s imports %s' % (p.name, name))

    def test_the_scan_can_tell(self):
        self.assertTrue(is_stdlib('sqlite3') and is_stdlib('json') and is_stdlib('sys'))
        self.assertFalse(is_stdlib('yaml'))


if __name__ == '__main__':
    unittest.main()
