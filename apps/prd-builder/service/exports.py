"""Exports: a zip of the set or of every listed file (exports.bundle), and the shared-folder copy of a finished live
draft (exports.share; D8, D14, D22).

The shared copy is an allowlist: set/** (without the intake record unless the operator includes it), views/*.md,
gate_report.json, reader_test.json, reader_answers.md, run_summary.md, sufficiency.json (the information threshold's
result: question ids, statuses and the rules' own words, no answer) and both ledgers. Never copied: request.yaml,
inputs/, ingest/, w0/, followups.md (the follow-up questions with the requester's answers), requester_answers.md (the
requester's own answers, which the Assembler writes on the spec door when no source holds them), the prompt bundles, the
transcript, logs. Both quote the requester: personal, never shared. The review's own record stays in the session's review/ folder and is never in a run folder. It is written to <run-id>.partial, then renamed, and never
overwrites a copy that is already there. A rehearsal is never shared; its zips are named PRACTICE_RUN_ (B27).
"""
import functools
import hashlib
import json
import os
import re
import zipfile
from pathlib import Path

import files
import oscompat
import paths
import sessions
import settings
from protocol import ServiceError
from store import now

PERSONAL_ANSWERS = 'requester_answers.md'  # orchestrator.REQUESTER_ANSWERS: quotes the requester, never shared
TOP = ('gate_report.json', 'reader_test.json', 'reader_answers.md', 'run_summary.md', 'sufficiency.json', 'harness-actions.jsonl',
       'cost-ledger.jsonl')
REHEARSAL_NOTE = ('This is a PRD Builder practice run. No model was called: the drafted set is canned (the Registrar worked '
                  'example under this run\'s file names). Do not use it as a real draft.\n')
LEFT_OUT = [('intake', 'The intake record (it quotes the requester)'), ('request.yaml', 'The request given to the Assembler'),
            ('ingest', 'The copies of the source documents'), ('w0', "The interview's working files"),
            ('followups', 'The follow-up questions and their answers (they quote the requester)'),
            ('answers', "The requester's own answers (they quote the requester)"),
            ('prompts', 'The prompt bundles (they hold whole sources)'), ('state.json', "The run's state file"),
            ('other', 'Other working files'), ('log', "The run's log")]


LEDGER = 'harness-actions.jsonl'
SEPS = tuple(sorted({os.sep, '/'}))  # what follows a folder in a path: '/', and on Windows '\\' as well
LEDGER_NOTE = ('harness-actions.jsonl: every path is relative to the run folder; any other home-folder path is written '
               'with ~, and the user name is removed.')
# The run's own words carry absolute paths: run_summary.md's "Reason:" (a TERM-01 stop lists the files it missed) and
# gate_report.json's "set" (gates.py). Their shared copies are cleaned as the action log is; the originals stay as they
# are in the run folder.
CLEANED = ('run_summary.md', 'gate_report.json')
CLEANED_NOTE = ('run_summary.md and gate_report.json: every path is relative to the run folder; any other home-folder path '
                'is written with %s, and the user name is removed. The originals stay in the run folder.')
TOP_NAMES = {'sufficiency.json': 'The information threshold check (which questions were covered; no answers)',
             LEDGER: "The run's action log (paths relative to the run folder)", 'cost-ledger.jsonl': "The run's cost log"}
DRAFTED_FROM = "The set is drafted from the requester's words, so it may quote them."


def home_as():
    """How a shared copy writes the home folder: ~, or on Windows %USERPROFILE%, as the screens do (D44, D48)."""
    return '%USERPROFILE%' if oscompat.WINDOWS else '~'


def forms(path):
    """A path as text can hold it: as it is, and as Python's repr writes it, every backslash doubled (a TERM-01 reason in
    run_summary.md quotes a list of paths that way on Windows). Longest first."""
    return sorted({path, path.replace('\\', '\\\\')}, key=len, reverse=True)


# Between two parts of a path, as the run's records write it: a doubled backslash (Python's repr of a Windows path), a
# backslash or a slash. The doubled one is tried first, so no stray backslash is left behind.
SEP_RX = r'(?:\\\\|\\|/)'
END = r'(?![\w-])'  # a path ends there: not part of a longer name (\run is not \run2)


def path_rx(path):
    """A pattern that finds `path` in text however its separators are written (as given, as repr doubles them, or with
    slashes, mixed too), and, for a Windows path (a drive letter, a UNC share, or on Windows), whatever its case."""
    lead = re.match(r'^[\\/]+', path)
    parts = [p for p in re.split(r'[\\/]+', path) if p]
    windows = oscompat.WINDOWS or bool(re.match(r'^(?:[A-Za-z]:|[\\/]{2})', path))
    rx = (SEP_RX + '{%d}' % len(lead.group()) if lead else '') + SEP_RX.join(re.escape(p) for p in parts)
    return re.compile(rx, re.I if windows else 0)


def cleaner(rdir, home_word='~'):
    """A function that cleans a value from the run's records for the shared copy: a path into the run folder made
    relative to it, the home folder (as given, and by its real path) as `home_word`, the user name removed (A12). Each
    path is matched however its separators are written: as given, doubled as Python's repr writes a Windows path, or
    with slashes; a Windows path in any case (path_rx). What follows a path keeps its own separators."""
    roots = [path_rx(r) for r in sorted({str(rdir), os.path.realpath(str(rdir))}, key=len, reverse=True)]
    home = os.path.expanduser('~')
    homes = [path_rx(h) for h in sorted({home, os.path.realpath(home)} - {'', os.sep}, key=len, reverse=True)] \
        if len(home) > 1 else []
    names = {oscompat.user_name(), os.path.basename(home)} - {'', 'root'}

    def clean(v):
        if isinstance(v, dict):
            return {k: clean(x) for k, x in v.items()}
        if isinstance(v, list):
            return [clean(x) for x in v]
        if not isinstance(v, str):
            return v
        for r in roots:
            whole = re.fullmatch(r.pattern + SEP_RX + r'(.+)', v, r.flags)
            if whole:  # the value is a path in the run folder: relative, with '/' between its parts on Windows too
                v = re.sub(SEP_RX, '/', whole.group(1)) if re.search(r'[\\/]', whole.group(1)) and oscompat.WINDOWS \
                    else whole.group(1)
                continue
            v = re.sub(r.pattern + SEP_RX, '', v, flags=r.flags)  # inside text: what follows keeps its own separators
            v = re.sub(r.pattern + END, '.', v, flags=r.flags)
        for h in homes:
            v = re.sub(h.pattern + END, lambda m: home_word, v, flags=h.flags)
        for n in names:
            v = re.sub(r'\b%s\b' % re.escape(n), '…', v)
        return v
    return clean


def relative_ledger(src, rdir):
    """The action log as the shared copy holds it: absolute paths into the run folder made relative to it, the home
    folder as ~, the user name removed (A12). Lines that are not JSON get the same text changes."""
    clean = cleaner(rdir)
    out = []
    with open(src, encoding='utf-8', errors='replace') as f:
        for line in f:
            line = line.rstrip('\n')
            try:
                out.append(json.dumps(clean(json.loads(line)), ensure_ascii=False))
            except ValueError:
                out.append(clean(line))
    return ('\n'.join(out) + '\n').encode('utf-8') if out else b''


def cleaned_copy(src, rdir):
    """run_summary.md or gate_report.json as the shared copy holds it (CLEANED): the JSON's values cleaned, the
    Markdown's text, by cleaner()."""
    clean = cleaner(rdir, home_as())
    with open(src, encoding='utf-8', errors='replace') as f:
        text = f.read()
    if src.endswith('.json'):
        try:
            return (json.dumps(clean(json.loads(text)), indent=2, ensure_ascii=False) + '\n').encode('utf-8')
        except ValueError:
            pass
    return clean(text).encode('utf-8')


def is_intake(rel):
    return rel.startswith('set/') and rel.count('/') == 1 and rel.endswith('_W0_Packet.md')


def share_list(rdir, include_intake):
    """(arcname, absolute path) of the allowlist."""
    out = [('set/' + rel, p) for rel, p in files.safe_files(rdir / 'set', rdir)]
    out = [(a, p) for a, p in out if include_intake or not is_intake(a)]
    out += [('views/' + rel, p) for rel, p in files.safe_files(rdir / 'views', rdir) if rel.endswith('.md') and '/' not in rel]
    return out + [(n, str(rdir / n)) for n in TOP if (rdir / n).is_file() and paths.within(rdir, str(rdir / n))]


def left_out(rdir, copied):
    """Plain names of what is in the run folder (and its attempt folder) but was not copied."""
    seen = set()
    for rel, _ in files.safe_files(rdir, rdir):
        if rel in copied:
            continue
        top = rel.split('/')[0]
        seen.add('intake' if is_intake(rel) else top if top in ('request.yaml', 'ingest', 'w0', 'state.json')
                 else 'followups' if rel == 'followups.md' else 'answers' if rel == PERSONAL_ANSWERS
                 else 'prompts' if rel.endswith('_prompt.md') else 'other')
    if (rdir.parent / 'orchestrator.log').exists():
        seen.add('log')
    return [name for key, name in LEFT_OUT if key in seen]


def bundle(ctx, session_id, bundle='set', include_intake=False):
    s = sessions.get_row(ctx, session_id)
    if bundle not in ('set', 'all') or not isinstance(include_intake, bool):
        raise ServiceError('bad_value', 'Choose "set" or "all", and say whether to include the intake record (true or false).')
    row, rdir = files.latest_complete(ctx, session_id)
    if bundle == 'set':
        entries = [(a, p) for a, p in share_list(rdir, include_intake) if a.startswith('set/')]
    else:
        listed = [e for e in files.catalogue(rdir, row['run_id']) if include_intake or not e['personal']]
        entries = []
        for e in listed:
            p = str(rdir / e['rel_path'])
            entries += [(e['rel_path'] + '/' + rel, fp) for rel, fp in files.safe_files(p, rdir)] if e['kind'] == 'dir' else [(e['rel_path'], p)]
    rehearsal = row['mode'] == 'rehearsal' or bool(s['rehearsal'])
    stem = '%s%s_%s_%s' % ('PRACTICE_RUN_' if rehearsal else '', s['product_id'], bundle, row['run_id'])
    earlier = [r for r in ctx.store.query("SELECT rel_path FROM files WHERE session_id = ? AND role = 'export'", (session_id,))
               if r['rel_path'] == 'exports/%s.zip' % stem or r['rel_path'].startswith('exports/%s-' % stem)]
    name = stem + ('-%d' % (len(earlier) + 1) if earlier else '') + '.zip'  # each export its own zip and its own row (A10)
    dest = ctx.session_dir(session_id) / 'exports' / name
    tmp = dest.with_name(name + '.partial')
    with zipfile.ZipFile(str(tmp), 'w', zipfile.ZIP_DEFLATED) as z:
        if rehearsal:
            z.writestr('PRACTICE_RUN.txt', REHEARSAL_NOTE)
        for arc, p in entries:
            z.write(p, arc)
    os.chmod(str(tmp), 0o600)
    os.replace(str(tmp), str(dest))
    size, sha = files.digest(str(dest), dest.parent)
    intake = any(is_intake(a) for a, _ in entries)
    with ctx.store.tx() as db:
        db.execute("INSERT INTO files (session_id, role, rel_path, sha256, bytes, personal, shareable, created_at) VALUES "
                   "(?, 'export', ?, ?, ?, ?, 0, ?)", (session_id, 'exports/' + name, sha, size, int(intake), now()))
        ctx.store.append_event(session_id, 'export_bundled', {'bundle': bundle, 'files': len(entries), 'bytes': size,
                                                              'rehearsal': rehearsal, 'intake_included': intake,
                                                              'attempt': row['attempt']}, 'operator')
    return {'path': str(dest)}


def set_files(ctx, session_id):
    """The PRD set's Markdown files in the order the Files stop lists them (files.catalogue), for saving the whole set as one
    Word or PDF document: the index, the hub, the spokes S1 to S6 and the harness binding. The intake record (it quotes the
    requester) and the machine spec folder (it is not a document) are never in it. Nothing is read or written here."""
    s = sessions.get_row(ctx, session_id)
    row, rdir = files.latest_complete(ctx, session_id)
    listed = [e for e in files.catalogue(rdir, row['run_id'])
              if e['rel_path'].startswith('set/') and e['kind'] == 'md' and not e['personal']]
    if not listed:
        raise ServiceError('no_set_files', 'This draft has no PRD set files to put in one document.')
    return {'rehearsal': row['mode'] == 'rehearsal' or bool(s['rehearsal']),
            'files': [{'id': e['id'], 'name': e['name'], 'path': str(rdir / e['rel_path'])} for e in listed]}


def _copy(src, dst):
    h = hashlib.sha256()
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(src, 'rb') as fi, open(dst, 'xb') as fo:
        for block in iter(lambda: fi.read(1 << 20), b''):
            h.update(block)
            fo.write(block)
    return os.path.getsize(dst), h.hexdigest()


def share(ctx, session_id, include_intake=False):
    s = sessions.get_row(ctx, session_id)
    if not isinstance(include_intake, bool):
        raise ServiceError('bad_value', 'Say whether to include the intake record: true or false.')
    row, rdir = files.latest_complete(ctx, session_id)
    if s['rehearsal'] or row['mode'] != 'live':
        raise ServiceError('rehearsal_not_shared', 'This draft is a rehearsal: its content is canned, so it is never copied to '
                                                   'the shared folder. Make a live draft to share it.')
    shared = settings.get_value(ctx, 'shared_folder')
    if not shared:
        raise ServiceError('no_shared_folder', 'Choose the shared folder in Set up first.')
    if not os.path.isdir(shared):
        raise ServiceError('shared_folder_missing', 'The shared folder chosen in Set up cannot be found. Check that it is '
                                                    'connected, or choose it again.')
    dest = Path(shared) / 'PRD Builder' / s['product_id'] / row['run_id']
    if dest.exists():
        raise ServiceError('already_shared', 'This draft is already in the shared folder. PRD Builder never overwrites a '
                                             'shared copy.')
    partial = dest.with_name(row['run_id'] + '.partial')
    if partial.exists():
        oscompat.rmtree(str(partial))  # left by a copy of this same draft that did not finish
    os.makedirs(str(partial))
    try:
        entries = share_list(rdir, include_intake)
        listed = []
        for arc, p in entries:
            if arc == LEDGER or arc in CLEANED:
                body = relative_ledger(p, rdir) if arc == LEDGER else cleaned_copy(p, rdir)
                with open(str(partial / arc), 'xb') as f:
                    f.write(body)
                size, sha = len(body), hashlib.sha256(body).hexdigest()
            else:
                size, sha = _copy(p, str(partial / arc))
            listed.append({'path': arc, 'sha256': sha, 'bytes': size})
        excluded = left_out(rdir, {a for a, _ in entries})
        manifest = {'product_id': s['product_id'], 'run_id': row['run_id'], 'trace_id': s['trace_id'], 'mode': 'live',
                    'shared_at': now(), 'intake_included': any(is_intake(e['path']) for e in listed),
                    'files': listed, 'excluded': excluded, 'notes': [LEDGER_NOTE, CLEANED_NOTE % home_as()]}
        body = json.dumps(manifest, indent=2, ensure_ascii=False, sort_keys=True).encode('utf-8')
        with open(str(partial / 'MANIFEST.json'), 'xb') as f:
            f.write(body)
        if dest.exists():
            raise ServiceError('already_shared', 'This draft was copied to the shared folder meanwhile. Nothing was overwritten.')
        os.rename(str(partial), str(dest))
    except BaseException:
        oscompat.rmtree(str(partial), ignore_errors=True)
        raise
    msha, total = hashlib.sha256(body).hexdigest(), sum(e['bytes'] for e in listed)
    with ctx.store.tx() as db:
        db.execute('INSERT INTO shared_copies (session_id, run_id, dest, manifest_sha256, files, bytes, created_at) '
                   'VALUES (?, ?, ?, ?, ?, ?, ?)', (session_id, row['id'], str(dest), msha, len(listed), total, now()))
        ctx.store.append_event(session_id, 'shared_copy_made', {'attempt': row['attempt'], 'files': len(listed), 'bytes': total,
                                                                'manifest_sha256': msha,
                                                                'intake_included': manifest['intake_included']}, 'operator')
    return {'dest': str(dest), 'count': len(listed), 'excluded': excluded}


def share_preview(ctx, session_id, include_intake=False):
    """What exports.share would copy and leave out, in plain names, and what to know first. Nothing is copied."""
    s = sessions.get_row(ctx, session_id)
    if not isinstance(include_intake, bool):
        raise ServiceError('bad_value', 'Say whether to include the intake record: true or false.')
    row, rdir = files.latest_complete(ctx, session_id)
    arcs = {a for a, _ in share_list(rdir, include_intake)}
    include, covered = [], set()
    for e in files.catalogue(rdir, row['run_id']):
        members = {a for a in arcs if a == e['rel_path'] or a.startswith(e['rel_path'] + '/')}
        if members:
            include.append(e['name'])
            covered |= members
    include += [name for arc, name in TOP_NAMES.items() if arc in arcs]
    rest = arcs - covered - set(TOP_NAMES)
    if rest:
        include.append('Other files of the set (%d)' % len(rest))
    include.append('A list of every file copied, with its fingerprint (MANIFEST.json)')
    warnings = [DRAFTED_FROM]
    if include_intake:
        warnings.append('The intake record is included: it names the requester, quotes their answers word for word, and '
                        'lists the follow-up questions with their answers and your reasons for dismissing any.')
    if s['rehearsal'] or row['mode'] != 'live':
        warnings.append('This draft is a rehearsal: its content is canned, so it is never copied to the shared folder.')
    if not settings.get_value(ctx, 'shared_folder'):
        warnings.append('No shared folder is chosen yet. Choose it in Set up first.')
    return {'include': include, 'exclude': left_out(rdir, arcs), 'warnings': warnings}


def register(registry, ctx):
    registry.add('exports.bundle', functools.partial(bundle, ctx))
    registry.add('exports.setFiles', functools.partial(set_files, ctx))
    registry.add('exports.share', functools.partial(share, ctx))
    registry.add('exports.sharePreview', functools.partial(share_preview, ctx))
