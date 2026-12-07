"""Sessions: create, list, read, record answers, add source documents, preview the brief, delete (purge).

Names and answers go to `personal` only; the session record gets counts, ids and flags.
"""
import functools
import hashlib
import os
import re
import uuid

import adapter
import agents
import oscompat
import owner
from paths import SESSION_SUBDIRS, make_private_dir, within
import pdftext
import preflight
import settings
import validate
from protocol import ServiceError
from store import canonical, now

DOORS = ('interview', 'form', 'document', 'combined')
ANSWER_MODES = ('interview', 'form', 'combined')
MAX_ANSWER = 20000
MAX_SOURCE_BYTES = 50 * 1024 * 1024
PURGE_HOOKS = []  # fn(ctx, session_id) -> int items removed; runs adds Claude Code transcripts and reader temp folders
PURGE_GUARDS = []  # fn(ctx, session_id): raise ServiceError to refuse a delete (e.g. while a run is active)


def product_id(product):
    """orchestrator.slug() of the working name: the set's file prefix and the Registrar product_id (SEC-02 safe)."""
    pid = agents.orchestrator().slug(product)
    if '..' in pid or not agents.registrar().SAFE_ID.fullmatch(pid):
        raise ServiceError('bad_value', 'The working name cannot be made into a product id; use letters and numbers.')
    return pid


def get_row(ctx, session_id, live=True):
    ctx.session_dir(session_id)  # validates the id
    s = ctx.store.one('SELECT * FROM sessions WHERE id = ?', (session_id,))
    if s is None:
        raise ServiceError('not_found', 'PRD Builder has no session with that id.')
    if live and s['purged_at']:
        raise ServiceError('purged', 'This session was deleted on %s. Its record is kept; its contents are gone.' % s['purged_at'][:10])
    return s


def names(ctx, session_id):
    rows = ctx.store.query("SELECT kind, name FROM personal WHERE session_id = ? AND name IS NOT NULL ORDER BY id", (session_id,))
    return {r['kind']: r['name'] for r in rows}  # the latest of each kind wins


def transcript(ctx, session_id):
    """The current answers, each as an answer is kept now (validate.normalise_text): an answer saved before that, with a
    NEL or a line separator in it, reads as it would be saved today, so the check's material, request.yaml (which YAML
    writes with such a character as a space) and the orchestrator's reading of it agree (review of PR #30)."""
    rows = ctx.store.query("SELECT qid, question, answer, mode, flags_json, created_at FROM personal "
                           "WHERE session_id = ? AND kind = 'transcript' AND superseded = 0", (session_id,))
    order = {k: i for i, (k, _) in enumerate(adapter.SCRIPT)}
    return sorted((dict(r, answer=validate.normalise_text(r['answer'])) for r in rows), key=lambda r: order[r['qid']])


def current_answers(ctx, session_id):
    """{qid: answer} in script order — the order interview.packet() lists gaps in."""
    return {r['qid']: r['answer'] for r in transcript(ctx, session_id)}


def request_sha256(ctx, session_id):
    """A4: what a go-ahead on a document door is recorded against — sha256 of the canonical JSON (sorted keys, no
    spaces) of {"answers": {qid: answer}, "sources": [the documents' sha256, sorted]}, and, once the check for missing
    information has follow-ups, "followups": [as request.yaml carries them] (change sufficiency-threshold; a session
    without any keeps the fingerprint it had)."""
    import threshold  # threshold imports this module
    shas = sorted(r['sha256'] for r in ctx.store.query("SELECT sha256 FROM files WHERE session_id = ? AND role = 'input'", (session_id,)))
    body = {'answers': current_answers(ctx, session_id), 'sources': shas}
    followups = threshold.request_followups(ctx, session_id)
    if followups:
        body['followups'] = followups
    return hashlib.sha256(canonical(body).encode('utf-8')).hexdigest()


def _add_person(db, session_id, kind, name):
    db.execute('INSERT INTO personal (session_id, kind, name, created_at) VALUES (?, ?, ?, ?)', (session_id, kind, name, now()))


def create(ctx, product, requester, business_line, door, operator=None, language='en', rehearsal=True, decider=None,
           decider_role=None):
    product = validate.one_line(product, 'working name for the product')
    requester = validate.one_line(requester, "requester's name")
    business_line = validate.one_line(business_line, "requester's business line")
    # B46: who is expected to decide, if known at the start, filled in at the Decision. Personal data, kept with the
    # session (and gone when it is deleted); the decision still records only what is confirmed there.
    decider = validate.one_line(decider, "name of the person who will decide", required=False)
    decider_role = validate.one_line(decider_role, "role of the person who will decide", required=False)
    operator = validate.one_line(operator, "operator's name", required=False) or settings.operator_default(ctx)
    if not operator:
        raise ServiceError('missing', "Please give the operator's name (the person typing), or set it in Set up.")
    door, language, pid = validate.choice(door, 'starting point', DOORS), validate.language(language), product_id(product)
    if not isinstance(rehearsal, bool):
        raise ServiceError('bad_value', 'Rehearsal must be true or false.')
    sid, trace_id, ts = uuid.uuid4().hex, uuid.uuid4().hex, now()
    folder = ctx.session_dir(sid)
    for sub in ('',) + SESSION_SUBDIRS:
        make_private_dir(folder / sub)
    try:
        with ctx.store.tx() as db:
            db.execute('INSERT INTO sessions (id, trace_id, product, product_id, business_line, language, door, rehearsal, '
                       'created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                       (sid, trace_id, product, pid, business_line, language, door, int(rehearsal), ts, ts))
            _add_person(db, sid, 'requester', requester)
            _add_person(db, sid, 'operator', operator)
            for kind, name in (('decider', decider), ('decider_role', decider_role)):
                if name:
                    _add_person(db, sid, kind, name)
            ctx.store.append_event(sid, 'session_created', {'door': door, 'language': language, 'product_id': pid}, 'operator')
            ctx.store.append_event(sid, 'trace_bound', {'trace_id': trace_id})  # HRN-10: every child of this session gets it
    except BaseException:
        oscompat.rmtree(str(folder), ignore_errors=True)
        raise
    return get(ctx, sid)


def list_sessions(ctx):
    rows = ctx.store.query(
        "SELECT s.id AS session_id, s.product, s.product_id, s.business_line, s.door, s.status, s.stop, s.rehearsal, s.language, s.created_at, "
        "s.updated_at, s.purged_at, (SELECT name FROM personal p WHERE p.session_id = s.id AND p.kind = 'requester' "
        "ORDER BY p.id DESC LIMIT 1) AS requester, (SELECT COUNT(*) FROM personal p WHERE p.session_id = s.id AND "
        "p.kind = 'transcript' AND p.superseded = 0) AS answered, (SELECT COUNT(*) FROM files f WHERE f.session_id = s.id "
        "AND f.role = 'input') AS sources FROM sessions s ORDER BY s.created_at DESC, s.id")
    return [dict(r, rehearsal=bool(r['rehearsal'])) for r in rows]


def get(ctx, session_id):
    s = get_row(ctx, session_id, live=False)
    out = {'session_id': s['id'], 'trace_id': s['trace_id'], 'product': s['product'], 'product_id': s['product_id'],
           'business_line': s['business_line'], 'language': s['language'], 'door': s['door'], 'status': s['status'],
           'stop': s['stop'], 'rehearsal': bool(s['rehearsal']),
           'created_at': s['created_at'], 'updated_at': s['updated_at'], 'purged_at': s['purged_at'],
           'questions': len(adapter.SCRIPT)}
    out['people'] = names(ctx, session_id)
    out['answers'] = [{'qid': r['qid'], 'question': r['question'], 'answer': r['answer'], 'mode': r['mode'],
                       'flags': validate.json_list(r['flags_json']), 'saved_at': r['created_at']} for r in transcript(ctx, session_id)]
    out['files'] = ctx.store.query('SELECT role, rel_path, sha256, bytes, personal, shareable, created_at FROM files '
                                   'WHERE session_id = ? ORDER BY id', (session_id,))
    for f in out['files']:
        if f['role'] == 'input':
            f['id'] = f['rel_path']  # the source id sessions.removeSource takes
    out['sources'] = [dict(f, name=re.sub(r'^\d+_', '', os.path.basename(f['rel_path'])), ext=os.path.splitext(f['rel_path'])[1])
                      for f in out['files'] if f['role'] == 'input']
    import decision  # decision imports this module
    out['decision_state'] = decision.state(ctx, session_id, check_packet=not s['purged_at'])
    if out['decision_state'] == 'stale':  # why (D45): changed | intake_wording; and what changed: answer | source | both
        d = decision.latest(ctx, session_id, check_packet=not s['purged_at'])
        out['decision_stale_cause'] = d['stale_cause']
        if d.get('stale_change'):
            out['decision_stale_change'] = d['stale_change']
    return out


def events(ctx, session_id):
    get_row(ctx, session_id, live=False)
    return {'events': ctx.store.events(session_id), 'verify': ctx.store.verify_chain(session_id)}


def save_answer(ctx, session_id, qid, text=None, mode=None):
    s = get_row(ctx, session_id)
    adapter.require_qid(qid)
    # A session started from a document alone (an older one; PRD Builder now starts "From a document" as combined) takes
    # answers too: question 6 is always the requester's (change sufficiency-threshold). Its first answer makes it the
    # combined door, so the request carries the answers as the orchestrator's threshold needs.
    switch = s['door'] == 'document'
    mode = validate.choice(mode or ('combined' if switch else s['door']), 'answer mode', ANSWER_MODES)
    if text is not None and not isinstance(text, str):
        raise ServiceError('bad_value', 'An answer must be text.')
    text = validate.normalise_text(text) if text else text  # every line end as "\n", no stray controls (D55)
    answer = text.strip() if text and text.strip() else adapter.DONT_KNOW  # as interview_live.py: blank -> "I don't know"
    if len(answer) > MAX_ANSWER:
        raise ServiceError('bad_value', 'That answer is too long; keep it under %d characters.' % MAX_ANSWER)
    chk = adapter.check(qid, answer)
    changed = current_answers(ctx, session_id).get(qid) != answer
    with ctx.store.tx() as db:
        rev = db.execute("SELECT COUNT(*) FROM personal WHERE session_id = ? AND kind = 'transcript' AND qid = ?",
                         (session_id, qid)).fetchone()[0] + 1
        db.execute("UPDATE personal SET superseded = 1 WHERE session_id = ? AND kind = 'transcript' AND qid = ? AND superseded = 0",
                   (session_id, qid))
        db.execute("INSERT INTO personal (session_id, kind, qid, question, answer, mode, flags_json, created_at) "
                   "VALUES (?, 'transcript', ?, ?, ?, ?, ?, ?)",
                   (session_id, qid, adapter.QUESTIONS[qid], answer, mode, validate.dump_list(chk['flags']), now()))
        db.execute('UPDATE sessions SET updated_at = ? WHERE id = ?', (now(), session_id))
        if switch:
            db.execute("UPDATE sessions SET door = 'combined' WHERE id = ?", (session_id,))
            ctx.store.append_event(session_id, 'door_changed', {'from': 'document', 'to': 'combined'}, 'operator')
        ctx.store.append_event(session_id, 'answer_recorded', {'qid': qid, 'chars': len(answer), 'flags': chk['flags'],
                                                               'mode': mode, 'revision': rev}, 'operator')
        if changed:
            import decision
            decision.note_change(ctx, session_id, 'answer')
    return dict(chk, answer=answer, revision=rev)


def _safe_stem(stem):
    s = re.sub(r'\.{2,}', '.', re.sub(r'[^A-Za-z0-9._-]+', '_', stem)).strip('._-')[:60]
    return s or 'source'


def _next_number(folder):
    nums = [int(m.group(1)) for m in (re.match(r'(\d+)_', n) for n in os.listdir(str(folder))) if m]
    return max(nums, default=0) + 1


def _write_new(dest, data):
    with open(str(dest), 'xb') as fo:
        fo.write(data)
    os.chmod(str(dest), 0o600)
    return hashlib.sha256(data).hexdigest(), len(data)


def _copy(src, dest):
    h = hashlib.sha256()
    with open(src, 'rb') as fi, open(str(dest), 'xb') as fo:
        for block in iter(lambda: fi.read(1 << 20), b''):
            h.update(block)
            fo.write(block)
    os.chmod(str(dest), 0o600)
    return h.hexdigest(), os.path.getsize(str(dest))


FORMATS = (('.docx', 'Word (.docx)', 'a Word document'), ('.md', 'Markdown (.md)', 'Markdown (.md)'),
           ('.pdf', 'PDF (.pdf)', 'a PDF'), ('.png', 'PNG picture (.png)', 'a PNG picture'))
MAX_PICTURE_BYTES = 5 * 1024 * 1024  # a picture the drafting stages open as an image; larger ones are refused
CANNOT_READ = {'.docx': 'a Word document, and this Mac cannot read Word documents: python-docx is not installed and '
                        'pandoc was not found',
               '.pdf': 'a PDF, and this Mac cannot read PDFs: pypdf is not installed for PRD Builder’s Python'}
# A PDF that pypdf cannot give text for (pdftext.read's errors, and no_text): its code, and the plain words, with the
# file's name (in the screens' curly quotes, D60) and what to save it as instead.
PDF_REFUSED = {
    'no_text': ('pdf_no_text', '“%s” has no text PRD Builder can read — it may be a scan. Save it as %s, or run it '
                               'through OCR, then add it again.'),
    'protected': ('pdf_protected', '“%s” is a protected (encrypted) PDF, so PRD Builder does not read it, even if it '
                                   'opens without a password. Save it as %s, or as a PDF without the protection, then add '
                                   'it again.'),
    'damaged': ('pdf_unreadable', 'PRD Builder could not read “%s” as a PDF: it may be damaged. Save it as %s, then add it '
                                  'again.'),
    'timeout': ('pdf_unreadable', 'Reading “%s” took more than two minutes, so PRD Builder stopped. Save it as %s, then '
                                  'add it again.'),
    'no_reader': ('pdf_unreadable', 'PRD Builder could not start its PDF reader (pypdf) for “%s”. Save it as %s, then add '
                                    'it again.'),
}


def readable_here(accepted):
    """The accepted types this Mac can read (preflight.extractors), Word first, as (ext, name, save-as words)."""
    reads = preflight.extractors()['reads']
    return [f for f in FORMATS if f[0] in accepted and reads.get(f[0])]


def _refuse_type(code, base, what, here):
    names = [n for _, n, _ in here]
    listed = names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' and ' + names[-1]
    raise ServiceError(code, '“%s” is %s. On this Mac PRD Builder reads %s files. Save it as %s, then add it again.'
                       % (base, what, listed, here[0][2]), type=os.path.splitext(base)[1].lower(), accepted=[e for e, _, _ in here])


def _check_source(p, accepted, here):
    if not isinstance(p, str) or not os.path.isabs(p):
        raise ServiceError('bad_path', 'PRD Builder needs the full location of each document.')
    real = os.path.realpath(p)
    base = os.path.basename(real)
    ext = os.path.splitext(base)[1].lower()
    if ext not in accepted:
        _refuse_type('unsupported_type', base, 'a %s file' % ext if ext else 'a file with no type ending', here)
    if ext not in [e for e, _, _ in here]:
        _refuse_type('cannot_read_here', base, CANNOT_READ[ext], here)
    if not os.path.isfile(real):
        raise ServiceError('not_found', '“%s” could not be found, or it is a folder.' % base)
    size = os.path.getsize(real)
    if size == 0 or size > MAX_SOURCE_BYTES:
        raise ServiceError('bad_size', '“%s” is %s. PRD Builder reads documents up to 50 MB.' % (base, 'empty' if not size else 'too large'))
    if ext == '.png':  # a picture is read as an image, not as text: check it is one, and small enough to open
        if size > MAX_PICTURE_BYTES:
            raise ServiceError('bad_size', '“%s” is a picture over 5 MB. Save it smaller (for example, export the diagram at a lower size), then add it again.' % base)
        with open(real, 'rb') as f:
            if f.read(8) != b'\x89PNG\r\n\x1a\n':
                raise ServiceError('not_a_picture', '“%s” has a .png ending but is not a PNG picture. Save the diagram as a PNG, then add it again.' % base)
    return real, base, ext


def text_copy_of(rel_path):
    """Where a PDF's text copy is kept (D39): inputs/NN_<stem>.pdf -> inputs/NN_<stem>.md; None for other types."""
    return os.path.splitext(rel_path)[0] + '.md' if rel_path.lower().endswith('.pdf') else None


def _pdf_text(pdf, base, sha, here):
    """D39: the PDF's text, read with pypdf, as the Markdown ingest reads, and what the session record notes of it.
    Refused in plain words when it has no text (a scan), is protected, or cannot be read."""
    r = pdftext.read(pdf, env=preflight.child_env())
    err = r.get('error') or (None if pdftext.letters(r['pages']) >= pdftext.MIN_CHARS else 'no_text')
    if err:
        code, words = PDF_REFUSED.get(err, PDF_REFUSED['damaged'])
        raise ServiceError(code, words % (base, 'Word or Markdown' if '.docx' in [e for e, _, _ in here] else 'Markdown'),
                           type='.pdf')
    pages = r['pages']
    return pdftext.markdown(pages, base, sha, r['version']).encode('utf-8'), {
        'pages': len(pages), 'blank_pages': sum(1 for p in pages if not (p or '').strip()), 'version': r['version']}


def add_sources(ctx, session_id, paths):
    """Copy documents into inputs/NN_<stem>.<ext>, and beside a PDF the Markdown copy of its text (D39). All are
    checked before any is copied; if one is then refused (a PDF it cannot read), every copy made is removed."""
    s = get_row(ctx, session_id)
    if not isinstance(paths, list) or not paths:
        raise ServiceError('missing', 'Choose at least one document to add.')
    accepted = tuple(agents.ingest().ACCEPTED)
    here = readable_here(accepted)
    checked = [_check_source(p, accepted, here) for p in paths]
    inputs = ctx.session_dir(session_id) / 'inputs'
    n, added, made = _next_number(inputs), [], []
    try:
        for real, base, ext in checked:
            name = '%02d_%s%s' % (n, _safe_stem(os.path.splitext(base)[0]), ext)
            sha, size = _copy(real, inputs / name)
            made.append(inputs / name)
            a = {'rel_path': 'inputs/' + name, 'sha256': sha, 'bytes': size, 'ext': ext}
            if ext == '.pdf':
                data, info = _pdf_text(str(inputs / name), base, sha, here)
                copy = text_copy_of(a['rel_path'])
                csha, csize = _write_new(inputs / os.path.basename(copy), data)
                made.append(inputs / os.path.basename(copy))
                a['text_copy'] = dict(info, rel_path=copy, sha256=csha, bytes=csize)
            added.append(a)
            n += 1
        with ctx.store.tx() as db:
            for a in added:
                for role, f in (('input', a), ('input_text', a.get('text_copy'))):
                    if f:
                        db.execute("INSERT INTO files (session_id, role, rel_path, sha256, bytes, personal, shareable, "
                                   "created_at) VALUES (?, ?, ?, ?, ?, 1, 0, ?)",
                                   (session_id, role, f['rel_path'], f['sha256'], f['bytes'], now()))
            db.execute('UPDATE sessions SET updated_at = ? WHERE id = ?', (now(), session_id))
            if s['door'] in ('interview', 'form'):  # "Add the document" (q10): the answers and the document go in together (D15)
                db.execute("UPDATE sessions SET door = 'combined' WHERE id = ?", (session_id,))
                ctx.store.append_event(session_id, 'door_changed', {'from': s['door'], 'to': 'combined'}, 'operator')
            ctx.store.append_event(session_id, 'sources_added', {'count': len(added), 'exts': sorted({a['ext'] for a in added}),
                                                                 'bytes': sum(a['bytes'] for a in added)}, 'operator')
            for a in added:  # D39: which PDF, read how, into which copy; never its name or text
                if 'text_copy' in a:
                    t = a['text_copy']
                    ctx.store.append_event(session_id, 'pdf_converted', {
                        'sha256': a['sha256'], 'copy_sha256': t['sha256'], 'copy_bytes': t['bytes'], 'pages': t['pages'],
                        'blank_pages': t['blank_pages'], 'reader': 'pypdf', 'version': t['version']}, 'app')
            import decision
            decision.note_change(ctx, session_id, 'source')
    except BaseException:
        for p in made:
            try:
                os.remove(str(p))
            except OSError:
                pass
        raise
    return {'added': added}


def remove_source(ctx, session_id, source_id):
    """Take a document out of the session, before any draft has been made from it. source_id is its stored rel_path."""
    s = get_row(ctx, session_id)
    row = ctx.store.one("SELECT * FROM files WHERE session_id = ? AND role = 'input' AND rel_path = ?",
                        (session_id, source_id)) if isinstance(source_id, str) else None
    if row is None:
        raise ServiceError('not_found', 'That document is not in this session.')
    if ctx.store.one('SELECT 1 AS x FROM runs WHERE session_id = ?', (session_id,)):
        raise ServiceError('draft_started', "A full draft has been made from this session's documents, so they stay with "
                                            'it. Start a new session to use different documents.')
    folder = ctx.session_dir(session_id)
    p, copy = folder / row['rel_path'], text_copy_of(row['rel_path'])
    if not within(folder / 'inputs', p):
        raise ServiceError('bad_path', "That document is outside this session's folder.")
    with ctx.store.tx() as db:
        db.execute('DELETE FROM files WHERE id = ?', (row['id'],))
        if copy:  # a PDF's text copy goes with it
            db.execute("DELETE FROM files WHERE session_id = ? AND role = 'input_text' AND rel_path = ?", (session_id, copy))
        db.execute('UPDATE sessions SET updated_at = ? WHERE id = ?', (now(), session_id))
        ctx.store.append_event(session_id, 'source_removed', {'ext': os.path.splitext(row['rel_path'])[1], 'bytes': row['bytes'],
                                                              'sha256': row['sha256']}, 'operator')
        changed = [e['payload'] for e in ctx.store.events(session_id) if e['kind'] == 'door_changed']
        if changed and not sources(ctx, session_id):  # its last document: back to the interview it started as
            db.execute('UPDATE sessions SET door = ? WHERE id = ?', (changed[0]['from'], session_id))
            ctx.store.append_event(session_id, 'door_changed', {'from': s['door'], 'to': changed[0]['from']}, 'operator')
        import decision
        decision.note_change(ctx, session_id, 'source')
    for q in (p, folder / copy) if copy else (p,):
        if q.is_file():
            os.remove(str(q))
    oscompat.rmtree(str(folder / 'preview'), ignore_errors=True)  # the reading of it, now out of date
    make_private_dir(folder / 'preview')
    return get(ctx, session_id)


def source_files(ctx, session_id):
    """[(a document's rel_path, the absolute path the Assembler reads for it)], in order: the copy in inputs/, or for a
    PDF the Markdown copy of its text (D39)."""
    d = ctx.session_dir(session_id)
    rows = ctx.store.query("SELECT role, rel_path FROM files WHERE session_id = ? AND role IN ('input', 'input_text') "
                           "ORDER BY rel_path", (session_id,))
    copies = {r['rel_path'] for r in rows if r['role'] == 'input_text'}
    return [(r['rel_path'], str(d / (text_copy_of(r['rel_path']) if text_copy_of(r['rel_path']) in copies else r['rel_path'])))
            for r in rows if r['role'] == 'input']


def sources(ctx, session_id):
    """Absolute paths of what the Assembler reads, in order (source_files)."""
    return [read for _, read in source_files(ctx, session_id)]


def preview(ctx, session_id):
    """What the Brief stop shows: facts from the answers (D21), the brief, and the exact W0 packet when complete."""
    s = get_row(ctx, session_id)
    answers = current_answers(ctx, session_id)
    checks = {k: adapter.check(k, v) for k, v in answers.items()}
    # T6 as the packet routes it: the answers, and the follow-ups the requester answered (adapter.t6).
    facts = {'t6': adapter.t6(ctx, session_id), 'dont_know': [k for k, c in checks.items() if c['dont_know']],
             'judgment_requests': [k for k, c in checks.items() if c['judgment']],
             'instruction_like': [k for k, c in checks.items() if c['instruction_like']], 'sources': len(sources(ctx, session_id))}
    out = {'session_id': session_id, 'door': s['door'], 'answered': len(answers), 'questions': len(adapter.SCRIPT),
           'facts': facts, 'brief': None, 'packet': None}
    if s['door'] in ('interview', 'form') or all(q in answers for q in ('q1', 'q2', 'q4')):
        out['brief'] = adapter.brief(ctx, session_id)
    if s['door'] in ('interview', 'form'):
        pk = adapter.packet(ctx, session_id)
        out['missing'] = pk['missing']
        out['packet'] = pk if not pk['missing'] else None
    else:
        out['request_sha256'] = request_sha256(ctx, session_id)
    return out


def delete(ctx, session_id):
    """Purge: the session folder, its personal rows and file rows, then a session_purged tombstone. The chain stays.
    Only the owner may (B70): the owner must have unlocked in this run. A guard may refuse next; the hooks run before
    the folder is removed."""
    owner.require_unlocked(ctx)
    get_row(ctx, session_id)
    for guard in PURGE_GUARDS:
        guard(ctx, session_id)
    folder = ctx.session_dir(session_id)
    extra = sum(int(hook(ctx, session_id) or 0) for hook in PURGE_HOOKS)  # first: a hook may look inside the folder
    removed = folder.exists()
    if removed:
        oscompat.rmtree(str(folder))  # Windows: tried again while a scanner holds a file the run just wrote
    ts = now()
    with ctx.store.tx() as db:
        n_personal = db.execute('DELETE FROM personal WHERE session_id = ?', (session_id,)).rowcount
        n_files = db.execute('DELETE FROM files WHERE session_id = ?', (session_id,)).rowcount
        db.execute("UPDATE sessions SET status = 'purged', purged_at = ?, updated_at = ? WHERE id = ?", (ts, ts, session_id))
        ctx.store.append_event(session_id, 'session_purged', {'folder_removed': removed, 'personal_rows': n_personal,
                                                              'file_rows': n_files, 'hook_items': extra}, 'operator')
    for iid in [i for i, pending in ctx.pending_decisions.items() if pending[0] == session_id]:
        del ctx.pending_decisions[iid]
    ctx.store.checkpoint()
    return {'session_id': session_id, 'purged_at': ts, 'verify': ctx.store.verify_chain(session_id)}


def register(registry, ctx):
    for name, fn in (('sessions.create', create), ('sessions.list', list_sessions), ('sessions.get', get),
                     ('sessions.events', events), ('sessions.saveAnswer', save_answer), ('sessions.addSources', add_sources),
                     ('sessions.preview', preview), ('sessions.delete', delete), ('sessions.removeSource', remove_source)):
        registry.add(name, functools.partial(fn, ctx))
