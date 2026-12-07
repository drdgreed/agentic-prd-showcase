"""Files: what the latest draft produced, for the Files and Draft stops (files.list, files.read, files.path). A draft
that stopped lists what it wrote, marked partial, and each file of the set says what happened to it (draft_state, D43).

Each file has a role (who it is for) and personal / shareable flags (D14, D22): the intake record set/*_W0_Packet.md
quotes the requester, so it is personal and left out of shared copies by default. File ids are opaque tokens: the app
never sends a path back, and every path is checked to stay inside the run folder (symlinks followed).
"""
import ast
import functools
import glob
import hashlib
import json
import os
import re

import agents
import paths
import progress
import sessions
import threshold
from protocol import ServiceError
from store import now

READ_CAP = 512 * 1024  # bytes of a file files.read gives; beyond that the text is cut and truncated is true
TEXT_MAX = 960 * 1024  # bytes the text may take once JSON-encoded, so the reply fits the protocol's 1 MB line
CHECKS = {'provenance': 'Every line says where it came from', 'id_audit': "Every ID is on the product's own list",
          'number_audit': 'Every number is tagged with its source', 'link_audit': 'Every link opens',
          'claims_audit': '"Defensible" is claimed only where the evidence is', 'boundary_audit': 'Every "never" has a test',
          'invariant_audit': 'Every rule it must never break is tested', 'restatement': 'Each point is made in one place',
          'sections': 'Every section the Standard requires is there'}
SPOKES = {'1': 'Design record (S1)', '2': 'Evaluation specification (S2)', '3': 'Identity, access and security (S3)',
          '4': 'Risk, jurisdiction and compliance (S4)', '5': 'Operations (S5)', '6': 'Iteration and change record (S6)'}
KINDS = {'.md': 'md', '.json': 'json', '.csv': 'csv', '.zip': 'zip'}
FORMATS = {'md': ['md', 'pdf', 'docx'], 'json': ['json'], 'csv': ['csv'], 'dir': ['zip'], 'zip': ['zip'], 'text': []}
TO_BE_NAMED = 'To be named'
_notice = []


def notice():
    """views.py's ART50, the line every document view opens with (read from its source, not imported)."""
    if not _notice:
        tree = ast.parse(agents.script_path('views').read_text(encoding='utf-8'))
        _notice.append(next(ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign)
                            and any(getattr(t, 'id', None) == 'ART50' for t in n.targets)))
    return _notice[0]


def _run(ctx, session_id, statuses, none):
    sessions.get_row(ctx, session_id)
    row = ctx.store.one('SELECT * FROM runs WHERE session_id = ? AND ended_at IS NOT NULL AND status IN (%s) '
                        'ORDER BY attempt DESC LIMIT 1' % ','.join('?' * len(statuses)), (session_id,) + statuses)
    if row is None or not row['run_id']:
        raise ServiceError('no_files', none)
    rdir = ctx.session_dir(session_id) / row['run_dir'] / row['run_id']
    if not rdir.is_dir():
        raise ServiceError('files_gone', 'The files of this draft are no longer on this Mac.')
    return row, rdir


def latest_complete(ctx, session_id):
    """(runs row, run folder) of the latest attempt that finished (exports, the shared copy)."""
    return _run(ctx, session_id, ('complete',), 'There are no files yet. They appear here when a full draft has finished.')


def latest_ended(ctx, session_id):
    """(runs row, run folder) of the latest attempt that ended: complete, or stopped / interrupted with what it wrote."""
    return _run(ctx, session_id, ('complete', 'stopped', 'interrupted'),
                'There are no files yet. They appear here when a full draft has ended.')


def safe_files(folder, root):
    """(relative path, absolute path) of every regular file under `folder` that really is inside `root`."""
    for d, dirs, names in os.walk(str(folder)):
        dirs.sort()
        for n in sorted(names):
            p = os.path.join(d, n)
            if os.path.isfile(p) and paths.within(root, p):
                yield paths.rel(p, folder), p


def digest(p, root):
    """(bytes, sha256) of a file, or of a folder's files (sha256 over 'relative path, sha256' lines)."""
    if os.path.isdir(p):
        lines, total = [], 0
        for rel, fp in safe_files(p, root):
            size, sha = digest(fp, root)
            total += size
            lines.append('%s\0%s\n' % (rel, sha))
        return total, hashlib.sha256(''.join(lines).encode('utf-8')).hexdigest()
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return os.path.getsize(p), h.hexdigest()


def first(rdir, pattern):
    hits = sorted(glob.glob(os.path.join(str(rdir), pattern)))
    return paths.rel(hits[0], rdir) if hits else None


def catalogue(rdir, run_id):
    """Every file the Files stop lists, in the order it lists them."""
    wanted = [('requester', 'Brief for the requester', 'views/brief.md'), ('line_owner', 'Decision memo', 'views/decision_memo.md'),
              ('risk', 'Gates view', 'views/gates_view.md'), ('risk', 'Gate report (every check in full)', 'gate_report.json'),
              ('everyone', 'Catalog page', 'views/catalog_page.md'), ('technical', 'Index of the set', first(rdir, 'set/*_00_Index.md')),
              ('technical', 'PRD hub (H0–H14)', first(rdir, 'set/*_H_Hub.md'))]
    wanted += [('technical', SPOKES[n], first(rdir, 'set/*_S%s_*.md' % n)) for n in sorted(SPOKES)]
    wanted += [('technical', 'Machine spec folder (M)', first(rdir, 'set/*_M')),
               ('technical', 'Harness binding', first(rdir, 'set/*_Harness_Binding/binding.md')),
               ('technical', 'Reader test results', 'reader_test.json'), ('technical', "Reader's answers", 'reader_answers.md'),
               ('technical', 'Run summary', 'run_summary.md')]
    out = []
    for role, name, rel in wanted + [('technical', 'Intake record (W0 packet)', first(rdir, 'set/*_W0_Packet.md'))]:
        p = str(rdir / rel) if rel else None
        if not p or not os.path.exists(p) or not paths.within(rdir, p):
            continue
        personal = rel.endswith('_W0_Packet.md')
        try:
            size, sha = digest(p, rdir)
        except FileNotFoundError:  # gone since it was listed (the session was deleted, or a test cleaned up): leave it out
            continue
        kind = 'dir' if os.path.isdir(p) else KINDS.get(os.path.splitext(rel)[1].lower(), 'text')
        out.append({'id': hashlib.sha256(('%s/%s' % (run_id, rel)).encode('utf-8')).hexdigest()[:16], 'role': role, 'name': name,
                    'rel_path': rel, 'bytes': size, 'sha256': sha, 'personal': personal, 'shareable': not personal,
                    'kind': kind, 'formats': list(FORMATS[kind])})
    return out


def outputs(rdir, run_id):
    """(path in the run folder, sha256, bytes, personal) of every file the Files stop lists, folders expanded."""
    out = []
    for e in catalogue(rdir, run_id):
        p = str(rdir / e['rel_path'])
        items = [(e['rel_path'] + '/' + rel, fp) for rel, fp in safe_files(p, rdir)] if e['kind'] == 'dir' else [(e['rel_path'], p)]
        for rel, fp in items:
            try:
                out.append((rel,) + tuple(reversed(digest(fp, rdir))) + (e['personal'],))
            except FileNotFoundError:  # gone since it was listed: leave it out rather than fail the whole record
                continue
    return out


def collect_outputs(ctx, session_id, row):
    """(files, manifest_sha256, base) for a finished run, read from disk — no database write."""
    rdir = ctx.session_dir(session_id) / row['run_dir'] / row['run_id']
    got = outputs(rdir, row['run_id']) if rdir.is_dir() else []
    manifest = hashlib.sha256(''.join('%s\0%s\n' % (rel, sha) for rel, sha, _, _ in sorted(got)).encode('utf-8')).hexdigest()
    return got, manifest, '%s/%s/' % (row['run_dir'], row['run_id'])


def record_outputs(ctx, session_id, row, collected=None):
    """After a complete run: one files row (role output) per file it produced, and run_outputs {attempt, run_id,
    files, manifest_sha256} in the session record, so the record holds what the PRD was. No path in the event.
    `collected` is collect_outputs()'s result when the caller read the files before opening its transaction."""
    got, manifest, base = collected or collect_outputs(ctx, session_id, row)
    with ctx.store.tx() as db:
        for rel, sha, size, personal in got:
            db.execute("INSERT INTO files (session_id, role, rel_path, sha256, bytes, personal, shareable, created_at) "
                       "VALUES (?, 'output', ?, ?, ?, ?, ?, ?)", (session_id, base + rel, sha, size, int(personal), int(not personal), now()))
        ctx.store.append_event(session_id, 'run_outputs', {'attempt': row['attempt'], 'run_id': row['run_id'], 'files': len(got),
                                                           'manifest_sha256': manifest})
    return manifest


def _json(p):
    try:
        with open(str(p), encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def _owner_in(path, index=None):
    try:
        with open(path, encoding='utf-8') as f:
            text = f.read(20000)
    except OSError:
        return None
    if index:  # the index's table: | Hub | <file> | <owner> | <version> |
        m = re.search(r'^\|\s*Hub\s*\|[^|\n]*\|\s*([^|\n]+?)\s*\|', text, re.M)
    else:  # a spoke's header line: **Owner:** <role> ·
        m = re.search(r'\*\*Owner:\*\*\s*([^·\n]+)', text)
    if not m:
        return None
    return re.sub(r'\s*\[[^\]]*\]', '', m.group(1)).strip()[:80] or None


def owner_for(section, rdir):
    """The owner the set names for the first section a reader question maps to that has one; else "To be named"."""
    for tok in section.split('/'):
        m = re.match(r'(S\d|H\d)', tok.strip())
        if not m:
            continue
        if m.group(1)[0] == 'S':
            rel = first(rdir, 'set/*_%s_*.md' % m.group(1))
            who = _owner_in(str(rdir / rel)) if rel else None
        else:
            rel = first(rdir, 'set/*_00_Index.md')
            who = _owner_in(str(rdir / rel), index=True) if rel else None
        if who:
            return who
    return TO_BE_NAMED


# Ledger lines that mark the end of a step: a stage completed (not merely returned: in the TERM-01 retry a stage returns
# without all its files, and the route shows it failed), a gates pass or a repair ran, the reader test or the views were
# written. A file last written after the last of these was being written by the step still running when the draft stopped.
STEP_ENDS = ('stage_completed', 'gates_run', 'repair_result', 'reader_test', 'views_generated')


def newest(p, root):
    """A file's modification time; for a folder, its newest file's."""
    if os.path.isdir(p):
        return max([os.path.getmtime(fp) for _, fp in safe_files(p, root)] or [os.path.getmtime(p)])
    return os.path.getmtime(p)


def draft_states(rdir, entries, ledger, interview=False):
    """For a draft that stopped or was interrupted: {file id: state} for the files of the set (D43), from the ledger and
    the files' times. `interview`: the run came in by the interview door, so its intake record is the requester's own
    words, copied from the interview, not drafted.
      cut_off        last written after the last step that ended: by the stage that was still running
      drafted        written by a step that ended, and not checked since: no gates pass after it
      from_interview the interview door's intake record, not checked since
      checks_failed  checked as it is by the last gates pass, and that pass found problems
      checks_passed  the same, and the pass passed (the draft stopped later, at the reader test or the views)
    The other files (the gate report, the reader test's results, the run summary the orchestrator writes when it stops)
    have no state: each is the whole record of a step, written at its end."""
    ends = [r['ts'] for r in ledger if r.get('action') in STEP_ENDS and isinstance(r.get('ts'), (int, float))]
    boundary = max(ends) if ends else None
    gates = [r for r in ledger if r.get('action') == 'gates_run' and isinstance(r.get('ts'), (int, float))]
    last_gates = gates[-1] if gates else None
    out = {}
    for e in entries:
        if not e['rel_path'].startswith('set/'):
            continue
        try:
            m = newest(str(rdir / e['rel_path']), rdir)
        except OSError:
            continue
        if boundary is None or m > boundary:
            out[e['id']] = 'cut_off'
        else:
            if last_gates and m <= last_gates['ts']:
                out[e['id']] = 'checks_passed' if last_gates.get('result') == 'PASS' else 'checks_failed'
            else:
                out[e['id']] = 'from_interview' if interview and e['rel_path'].endswith('_W0_Packet.md') else 'drafted'
    return out


def checked_after_repairs(ledger):
    """How many self-repairs had been made before the last quality-gates pass (its pass_no); None if none ran."""
    gates = [r for r in ledger if r.get('action') == 'gates_run']
    return (gates[-1].get('pass_no') or 0) if gates else None


def list_files(ctx, session_id):
    """The latest attempt that ended. A stopped or interrupted one lists what it wrote, partial, with its checks."""
    import decision  # decision imports sessions; keep this module's import light
    row, rdir = latest_ended(ctx, session_id)
    partial = row['status'] != 'complete'
    state, gates, reader = progress.read_state(str(rdir / 'state.json')) or {}, _json(rdir / 'gate_report.json'), _json(rdir / 'reader_test.json')
    tail = progress.LedgerTail(str(rdir / 'harness-actions.jsonl'))
    tail.poll()
    ts = [r['ts'] for r in tail.records if isinstance(r.get('ts'), (int, float))]
    qs = reader.get('questions') or []
    checks = [{'name': g.get('name'), 'plain': CHECKS.get(g.get('name'), g.get('name')), 'blocking': bool(g.get('blocking')),
               'pass': bool(g.get('pass')), 'checked': g.get('checked'), 'findings': len(g.get('findings') or [])}
              for g in gates.get('gates') or []]
    summary = {'minutes': round((max(ts) - min(ts)) / 60, 1) if ts else None, 'cost_usd': (state.get('cost') or {}).get('cost_usd'),
               'checks_passed': sum(c['pass'] for c in checks), 'checks_total': len(checks),
               'repairs': (state.get('repairs_gates') or 0) + (state.get('repairs_reader') or 0),
               'reader_answered': sum(q.get('verdict') == 'answered' for q in qs), 'reader_total': len(qs),
               'checked_after_repairs': checked_after_repairs(tail.records),
               # What the session's checks for missing information cost, at list price (D50): the draft's cost is not all.
               'checks_cost_usd': threshold.session_checks_cost(ctx, session_id)}
    owed = [{'question': q.get('question'), 'owner': owner_for(q.get('section') or '', rdir)} for q in qs if q.get('verdict') != 'answered']
    # What the fresh reader did not answer, by question, so a stopped draft can name it (B73): the verdict says whether it
    # stopped the run (missing, or unreadable: an unknown verdict blocks) or travels as an owed item (uncertain). A repair
    # moves the reader's record aside while it works, so a draft stopped then is read from the record before it.
    rq = qs or [q for q in (_json(rdir / 'reader_test_before.json').get('questions') or [])]
    reader_found = [{'n': q.get('id'), 'question': q.get('question'), 'section': q.get('section') or '',
                     'verdict': q.get('verdict') if q.get('verdict') in ('missing', 'uncertain') else 'unreadable'}
                    for q in rq if isinstance(q, dict) and q.get('verdict') != 'answered']
    entries = [dict(e, partial=partial) for e in catalogue(rdir, row['run_id'])]
    if partial:
        states = draft_states(rdir, entries, tail.records, interview=state.get('door') == 'interview')
        entries = [dict(e, draft_state=states[e['id']]) if e['id'] in states else e for e in entries]
    return {'run_id': row['run_id'], 'mode': row['mode'], 'status': row['status'], 'partial': partial,
            'decision': decision.run_decision(ctx, sessions.get_row(ctx, session_id), row['attempt']),
            'summary': summary, 'checks': checks, 'files': entries, 'owed': owed, 'reader_found': reader_found}


def _find(ctx, session_id, file_id):
    row, rdir = latest_ended(ctx, session_id)
    entry = next((e for e in catalogue(rdir, row['run_id']) if e['id'] == file_id), None) if isinstance(file_id, str) else None
    if entry is None:
        raise ServiceError('not_found', 'That file is not in this draft.')
    p = os.path.realpath(str(rdir / entry['rel_path']))
    if not (paths.within(rdir, p) and paths.within(ctx.session_dir(session_id), p)):
        raise ServiceError('bad_path', "That file is outside this session's folder.")
    return entry, p, rdir


def read(ctx, session_id, file_id):
    entry, p, rdir = _find(ctx, session_id, file_id)
    if entry['kind'] == 'dir':
        listing = ['%s  (%d bytes)' % (rel, os.path.getsize(fp)) for rel, fp in safe_files(p, rdir)]
        return {'text': '\n'.join(listing), 'kind': 'dir', 'truncated': False}
    with open(p, 'rb') as f:
        data = f.read(READ_CAP + 1)
    text, cut = fit_text(data)
    out = {'text': text, 'kind': entry['kind'], 'truncated': cut}
    if entry['kind'] == 'md' and entry['rel_path'].startswith(('set/', 'views/')):
        out['notice'] = notice()  # the documents of the set and the views open with it (design record §7)
    return out


def fit_text(data):
    """(text, truncated): at most READ_CAP bytes, shortened further while its JSON form is over TEXT_MAX. Escapes
    (a control character is six bytes as JSON) and replacement characters can make text longer than the bytes read."""
    text, cut = data[:READ_CAP].decode('utf-8', 'replace'), len(data) > READ_CAP
    size = len(json.dumps(text, ensure_ascii=False).encode('utf-8'))
    while size > TEXT_MAX:
        text, cut = text[:len(text) * TEXT_MAX // size - 1], True
        size = len(json.dumps(text, ensure_ascii=False).encode('utf-8'))
    return text, cut


def path(ctx, session_id, file_id):
    return {'path': _find(ctx, session_id, file_id)[1]}


def register(registry, ctx):
    for name, fn in (('files.list', list_files), ('files.read', read), ('files.path', path)):
        registry.add(name, functools.partial(fn, ctx))
