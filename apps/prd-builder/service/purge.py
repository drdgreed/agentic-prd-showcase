"""Purge hooks for sessions.delete: refuse while a run is active, and remove what a run left outside the session record —
Claude Code's own transcripts for the folders its calls worked in, and the reader test's temp folders.

Claude Code keeps a transcript folder per working directory: <config>/projects/<name>, where <config> is
$CLAUDE_CONFIG_DIR or ~/.claude and <name> is the directory's real path with every character that is not an ASCII letter
or digit replaced by '-' (JavaScript /[^a-zA-Z0-9]/g, one '-' per UTF-16 unit). A name longer than 200 characters is cut
to 200, then '-' and a base-36 hash. Read from claude 2.1.285 on this Mac (its UR() function) and matched against the
folders its projects/ holds (e.g. a run folder and the reader-* temp folders of the 2026-09 demo runs). The rule is the
same on Windows, drive letter included (C:\\Users\\x\\run is C--Users-x-run); names are compared there as Windows
compares file names, ignoring case (oscompat.claude_project_name, oscompat.fold).
The stage calls work in the run folder, runs/attempt-N/<run-id>/ (stage_runner.py cwd=run_dir); the reader call works in
a reader-* folder that reader_test.py makes with tempfile.mkdtemp (reader_test.py:100), under TMPDIR, which runs.py sets
to <session>/tmp. Only folders named for those exact paths are removed. The check for missing information (change
sufficiency-threshold) calls claude from a review-* folder that sufficiency.py makes under the same TMPDIR
(threshold.py sets it) and removes after the call, so its transcript folder is found by that name's start:
<session tmp>-review- and a random suffix.
"""
import os
import re

import oscompat
import sessions
from protocol import ServiceError

MAX_NAME = 200
HASH_RX = re.compile(r'[0-9a-z]+')


def project_name(path):
    return oscompat.claude_project_name(os.path.realpath(path))


def config_dir():
    """Claude Code's own folder: $CLAUDE_CONFIG_DIR, else ~/.claude (effort.py reads its settings.json from here)."""
    return os.environ.get('CLAUDE_CONFIG_DIR') or os.path.join(os.path.expanduser('~'), '.claude')


def projects_dir():
    return os.path.join(config_dir(), 'projects')


def transcript_folders(folders):
    """The transcript folders Claude Code keeps for these working folders, those that exist (runwatch's heartbeat)."""
    pdir = projects_dir()
    try:
        entries = set(os.listdir(pdir))
    except OSError:
        return []
    return [os.path.join(pdir, e) for w in folders for e in matches(project_name(w), entries)]


def matches(name, entries):
    fold = oscompat.fold
    if len(name) <= MAX_NAME:
        return [e for e in entries if fold(e) == fold(name)]
    head = fold(name[:MAX_NAME] + '-')
    return [e for e in entries if fold(e).startswith(head) and HASH_RX.fullmatch(fold(e)[len(head):])]


def work_folders(ctx, session_id):
    """Every folder a claude call of this session's runs worked in: run folders and reader-* folders."""
    folder, out = ctx.session_dir(session_id), []
    for a in sorted((folder / 'runs').glob('attempt-*')):
        out += [r for r in sorted(a.iterdir()) if r.is_dir()]
    for row in ctx.store.query('SELECT run_dir, run_id FROM runs WHERE session_id = ? AND run_id IS NOT NULL', (session_id,)):
        out.append(folder / row['run_dir'] / row['run_id'])
    tmp = folder / 'tmp'
    readers = [p for p in sorted(tmp.iterdir()) if p.is_dir() and p.name.startswith('reader-')] if tmp.is_dir() else []
    return list(dict.fromkeys(str(p) for p in out + readers)), readers


REVIEW_RX = re.compile(r'[0-9a-z-]+')  # tempfile's random suffix (its '_' written as '-'), after 'review-', folded


def review_transcripts(ctx, session_id, entries):
    """The transcript folders of this session's reviews: named for <session>/tmp/review-<random>, a folder removed after
    each call, so matched by that name's start (a name cut to 200 characters is not matched)."""
    tmp = ctx.session_dir(session_id) / 'tmp'
    if not tmp.is_dir():
        return []
    head = oscompat.fold(project_name(str(tmp)) + '-review-')
    return [e for e in entries if oscompat.fold(e).startswith(head) and REVIEW_RX.fullmatch(oscompat.fold(e)[len(head):])]


def remove_run_leftovers(ctx, session_id):
    """PURGE_HOOKS entry. Runs before the session folder is removed. Returns the number of folders removed."""
    folders, readers = work_folders(ctx, session_id)
    n, pdir = 0, projects_dir()
    if os.path.isdir(pdir):
        real, entries = os.path.realpath(pdir), set(os.listdir(pdir))
        found = [e for w in folders for e in matches(project_name(w), entries)] + review_transcripts(ctx, session_id, entries)
        for e in dict.fromkeys(found):
            p = os.path.join(pdir, e)
            if os.path.isdir(p) and not os.path.islink(p) and os.path.dirname(os.path.realpath(p)) == real:
                oscompat.rmtree(p)
                entries.discard(e)
                n += 1
    for r in readers:
        oscompat.rmtree(str(r), ignore_errors=True)
        n += 1
    return n


def refuse_while_running(ctx, session_id):
    """PURGE_GUARDS entry."""
    if ctx.store.one('SELECT 1 AS x FROM runs WHERE session_id = ? AND ended_at IS NULL', (session_id,)):
        raise ServiceError('run_active', 'A draft is running for this session. Stop it before deleting the session.')


def register(registry, ctx):
    if refuse_while_running not in sessions.PURGE_GUARDS:
        sessions.PURGE_GUARDS.append(refuse_while_running)
    if remove_run_leftovers not in sessions.PURGE_HOOKS:
        sessions.PURGE_HOOKS.append(remove_run_leftovers)
