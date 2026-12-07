"""A text PDF, read for the Assembler (D39). ingest.py reads a .pdf only through the pdftotext command (GPL; not
bundled), so PRD Builder reads the PDF's text itself, with pypdf (BSD-3), and gives ingest a Markdown copy: the PDF
stays in inputs/ as it was added, and the copy beside it is what request.yaml names. Always pypdf, even where
pdftotext is installed, so a PDF gives the same text on every computer. A scan has no text to read (OCR is not built).

The reading runs in a child process with a time limit (`python -B pdftext.py <pdf>` prints one JSON line): pypdf
works on a document from outside, and a damaged or hostile one must not hang or bloat the sidecar. Only that child
imports pypdf.
"""
import json
import os
import re
import subprocess
import sys

TIMEOUT_S = 120
MIN_CHARS = 20  # letters and digits in the whole PDF; with fewer it has no text worth reading (a scan, or blank)
NO_TEXT_PAGE = '(No text on this page: it may be a picture or a scan.)'
FAILED_PAGE = '(PRD Builder could not read the text on this page.)'


def version():
    """pypdf's version for this Python, or None when it is not installed (or older than 3.0, which has no PdfReader)."""
    import importlib.util
    if importlib.util.find_spec('pypdf') is None:
        return None
    try:
        from importlib.metadata import version as installed
        v = installed('pypdf')
    except Exception:  # no metadata for it
        return None
    m = re.match(r'(\d+)\.', v)
    return v if m and int(m.group(1)) >= 3 else None


def read(pdf, env=None):
    """{'version', 'pages': [each page's text, or None where it failed]}, or {'error': 'protected' | 'damaged' |
    'no_reader' | 'timeout'}. `pdf` is a path; env is the child's environment (preflight.child_env)."""
    try:
        r = subprocess.run([sys.executable, '-B', os.path.abspath(__file__), str(pdf)], stdin=subprocess.DEVNULL,
                           capture_output=True, timeout=TIMEOUT_S, env=env)
    except subprocess.TimeoutExpired:
        return {'error': 'timeout'}
    try:
        out = json.loads(r.stdout.decode('utf-8').strip().splitlines()[-1])
    except (ValueError, IndexError):  # it crashed, or was killed, before it could say
        return {'error': 'damaged'}
    return out if r.returncode == 0 and isinstance(out, dict) else {'error': 'damaged'}


def letters(pages):
    return sum(ch.isalnum() for p in pages if p for ch in p)


def clean(text):
    """One page's text as Markdown lines: LF line ends, no control characters, no trailing spaces, at most one blank
    line in a row."""
    text = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', text.replace('\r\n', '\n').replace('\r', '\n'))
    text = '\n'.join(ln.rstrip() for ln in text.split('\n'))
    return re.sub(r'\n{3,}', '\n\n', text).strip('\n')


def markdown(pages, original, sha256, reader_version):
    """The copy ingest reads: first, in plain words, what it is and where it came from; then each page after a
    [Page n of N] line. `original` is the PDF's file name as it was added (never a path)."""
    n, name = len(pages), re.sub(r'[\x00-\x1f\x7f]+', ' ', original)
    out = ['*This is the text of "%s", extracted by PRD Builder with pypdf %s so that the Assembler can read it. The PDF '
           'itself is kept unchanged beside this file (sha256 %s). Page breaks are marked with a line such as '
           '[Page 1 of %d]. Only the text is here: pictures, and pages that are only a picture, have none.*'
           % (name, reader_version, sha256, n), '']
    for i, page in enumerate(pages, 1):
        body = FAILED_PAGE if page is None else (clean(page) or NO_TEXT_PAGE)
        out += ['[Page %d of %d]' % (i, n), '', body, '']
    return '\n'.join(out)


def _child(path):
    try:
        import pypdf
    except ImportError:
        return {'error': 'no_reader'}
    try:
        reader = pypdf.PdfReader(path)
        if reader.is_encrypted:  # even one that opens without a password: its protection is not got round
            return {'error': 'protected'}
        pages = []
        for page in reader.pages:
            try:
                pages.append(page.extract_text() or '')
            except Exception:  # one unreadable page; the others still count
                pages.append(None)
    except Exception as e:
        return {'error': 'damaged', 'kind': type(e).__name__}
    return {'version': pypdf.__version__, 'pages': pages}


if __name__ == '__main__':
    sys.stdout.write(json.dumps(_child(sys.argv[1])) + '\n')
