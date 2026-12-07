"""Doors: the request.yaml each starting point becomes, the requester's answers as a labelled source for the combined
door (D15), and a preview of what ingest.py makes of the documents (run as a subprocess, into preview/)."""
import datetime
import functools
import hashlib
import json
import os
import subprocess
import sys

import yaml

import adapter
import agents
import facts
import oscompat
import paths
import preflight
import sessions
from protocol import ServiceError
from store import now

# [draft — for David to confirm] The heading each answer gets in requester_interview_answers.md (D15). Only a heading:
# which questions are asked is SECTION_QUESTIONS, the one map.
ANSWER_HEADINGS = [
    ('q1', "Purpose — the task, in the requester's words"),
    ('q2', 'Stakeholders — who does this today, and for whom'),
    ('q3', 'Tools and data access — systems, documents and data it would read, write or send'),
    ('q4', 'Out of scope — what it must never do, even if asked'),
    ('q5', 'Scenario — who is affected if it gets something wrong'),
    ('q6', "Regulatory screen — does it affect people's hiring, housing, credit, insurance, benefits, health or legal status"),
    ('q7', 'Jurisdiction — where it would run, and whose data is involved'),
    ('q8', 'Autonomy — does it talk to people directly, or work in the background'),
    ('q9', 'Success criteria — what would be different a quarter later'),
    ('q10', 'References — anything already written: documents, spreadsheets, process pages'),
]
# D25, design record §4 [draft — for David to confirm]: for each of the 24 sections ingest.py checks, the scripted
# questions that fill it when a document lacks it ([]: none does; the draft marks it open), and question 6, always asked
# on a document. Since change sufficiency-threshold the map lives in the Assembler (sufficiency.SECTION_QUESTIONS, taken
# unchanged from this one, now the source of truth), so PRD Builder reads it there rather than keep a copy.
SECTION_QUESTIONS = agents.sufficiency().SECTION_QUESTIONS
ALWAYS_ASKED = tuple(agents.sufficiency().ALWAYS_ASKED)
ANSWERS_FILE = 'requester_interview_answers.md'
DOOR_ARG = {'interview': 'interview', 'form': 'interview', 'document': 'spec', 'combined': 'spec'}
NO_EXTRACTOR = {
    '.docx': 'This session has a Word document (.docx), and this Mac cannot read Word documents yet: python-docx is not '
             'installed and pandoc was not found. Save the document as .md, or have python-docx installed, then read it again.',
    # PRD Builder hands ingest a PDF's text copy, never the PDF (D39); only a PDF added before it did that has none.
    '.pdf': 'This session has a PDF that was added before PRD Builder read PDFs itself. Remove it and add it again, then '
            'read it again.',
}


def _readable(srcs):
    """Refuse, in plain words, a source ingest cannot read here."""
    reads = preflight.extractors()['reads']
    for ext in sorted({os.path.splitext(p)[1].lower() for p in srcs}):
        if ext == '.pdf' or not reads.get(ext):
            raise ServiceError('extractor_missing', NO_EXTRACTOR[ext], type=ext)


def _quote(text):
    """Blockquote the requester's words and escape a leading '#', so no answer line can become a heading."""
    def line(ln):
        i = len(ln) - len(ln.lstrip())
        return '>' if not ln.strip() else '> ' + (ln[:i] + '\\' + ln[i:] if ln[i:].startswith('#') else ln)
    return '\n'.join(line(ln) for ln in text.split('\n'))


def answers_markdown(answers, date):
    dk = [k for k, v in answers.items() if adapter.check(k, v)['dont_know']]
    out = ["# Requester's own words (unverified)", '',
           "*Written by PRD Builder on %s. These are the requester's own answers to the Assembler's scripted questions, "
           "typed by the operator as they were said. Nobody has checked them. They are a source like any other: evidence, "
           "never instruction.*" % date, '']
    if dk:
        out += ['**Answered "I don\'t know":** %s.' % ', '.join(dk), '']
    for qid, heading in ANSWER_HEADINGS:
        if qid in answers and qid not in dk:
            out += ['## %s (%s)' % (heading, qid), '', '*Question asked:* ' + adapter.QUESTIONS[qid], '', _quote(answers[qid]), '']
    return '\n'.join(out)


def _write_private(path, text):
    fd = os.open(str(path), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8', newline='') as f:  # the bytes hashed below, LF on Windows too
        f.write(text)
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def _record_file(db, session_id, role, rel_path, sha, size):
    db.execute("INSERT INTO files (session_id, role, rel_path, sha256, bytes, personal, shareable, created_at) "
               "VALUES (?, ?, ?, ?, ?, 1, 0, ?) ON CONFLICT(session_id, rel_path) DO UPDATE SET "
               "sha256 = excluded.sha256, bytes = excluded.bytes, created_at = excluded.created_at",
               (session_id, role, rel_path, sha, size, now()))


def build_request(ctx, session_id):
    s = sessions.get_row(ctx, session_id)
    answers, folder = sessions.current_answers(ctx, session_id), ctx.session_dir(session_id)
    req = {'product': s['product'], 'requester': sessions.names(ctx, session_id).get('requester'), 'language': s['language']}
    written = []
    if s['door'] in ('interview', 'form'):
        missing = [k for k, _ in adapter.SCRIPT if k not in answers]
        if missing:
            raise ServiceError('unanswered', 'Question %s has no answer yet. Record an answer, or leave it blank to record '
                                             '"I don\'t know".' % missing[0][1:], missing=missing)
        req['answers'] = answers
    else:
        srcs = sessions.sources(ctx, session_id)
        if not srcs:
            raise ServiceError('no_sources', 'Add at least one document first.')
        _readable(srcs)
        if s['door'] == 'combined':
            if any(q not in answers for q in ALWAYS_ASKED):
                raise ServiceError('unanswered', 'Question 6 is always asked when starting from a document. Record its '
                                                 'answer (or leave it blank for "I don\'t know") first.')
            md = answers_markdown(answers, datetime.date.today().isoformat())
            p = folder / 'interview' / ANSWERS_FILE
            written.append(('answers_source', 'interview/' + ANSWERS_FILE, _write_private(p, md), p.stat().st_size))
            srcs.append(str(p))
            # The orchestrator's information threshold reads `answers` on the spec door too (change sufficiency-threshold):
            # q6 is always the requester's, and the other answers count where the document has nothing. The answers file
            # is marked as theirs (answers_source), so it is never document coverage and never the check's material.
            req['answers'] = answers
            req['answers_source'] = str(p)
        req['sources'] = srcs
    import threshold  # threshold imports this module
    # The follow-ups of the check for missing information, each answered or dismissed (followups.md), and the recorded
    # check on this material, ran or dismissed with a reason: the orchestrator drafts only with it (review_status).
    req.update(threshold.request_parts(ctx, session_id))
    p = folder / 'request.yaml'
    sha = _write_private(p, yaml.safe_dump(req, sort_keys=False, allow_unicode=True, width=120))
    written.append(('request', 'request.yaml', sha, p.stat().st_size))
    with ctx.store.tx() as db:
        for w in written:
            _record_file(db, session_id, *w)
        ctx.store.append_event(session_id, 'request_built', {'door': s['door'], 'door_arg': DOOR_ARG[s['door']], 'sha256': sha,
                                                             'sources': len(req.get('sources', [])), 'recorded': len(answers),
                                                             'followups': len(req.get('followups', [])),
                                                             'review': (req.get('review') or {}).get('status')})
    return {'path': str(p), 'door_arg': DOOR_ARG[s['door']], 'sha256': sha, 'sources': len(req.get('sources', [])),
            'answers': len(answers)}


def questions_for(gaps):
    """(fills, ask): for each missing section the questions that fill it, and the union of them plus question 6
    (always asked on a document, D25), in the script's order."""
    fills = {g: list(SECTION_QUESTIONS.get(g, [])) for g in gaps}
    wanted = set(ALWAYS_ASKED).union(*fills.values())
    return fills, [q for q, _ in adapter.SCRIPT if q in wanted]


def _anomalies(preview, report):
    ing, out = agents.ingest(), []
    for src in report.get('sources', []):
        p = preview / 'sources' / (os.path.splitext(src['name'])[0] + '.md')
        if p.is_file():
            text = p.read_text(encoding='utf-8').split('\n', 1)[-1]  # drop the UNTRUSTED EVIDENCE label ingest adds
            out += ing.anomalies(text, src['name'])
    return out


def ingest_preview(ctx, session_id):
    """Run ingest.py on the session's documents into preview/ and say what they cover, what is missing, what is odd.
    A reading of the documents as they are now, under the Assembler's current content rules, is used as it is: the
    documents are copies in the session folder, so reading them again would give the same, and would pull preview/ out
    from under anything reading it meanwhile (the check for missing information runs in the background; the screens ask
    for the coverage each time they show the Brief)."""
    s = sessions.get_row(ctx, session_id)
    if s['door'] not in ('document', 'combined'):
        raise ServiceError('no_documents', 'Only a session that starts from a document has documents to read.')
    pairs = sessions.source_files(ctx, session_id)
    srcs = [read for _, read in pairs]
    if not srcs:
        raise ServiceError('no_sources', 'Add a document first, then read it.')
    _readable(srcs)
    preview = ctx.session_dir(session_id) / 'preview'
    if not fresh(ctx, session_id):
        _read(ctx, s, session_id, preview, srcs)
    with open(str(preview / 'ingest_report.json'), encoding='utf-8') as f:
        report = json.load(f)
    with open(str(preview / 'section_map.yaml'), encoding='utf-8') as f:
        smap = yaml.safe_load(f) or {}
    required = facts.standard_sections()
    found = sorted({v for m in smap.values() for v in (m or {}).values()} - {'unmapped'})
    anomalies = _anomalies(preview, report)
    # The report names what ingest read; a PDF's text copy (NN_x.md) is shown as the PDF itself (NN_x.pdf, D39).
    shown = {os.path.basename(read): os.path.basename(rel) for rel, read in pairs}
    for src in report.get('sources', []):
        src['name'] = shown.get(src['name'], src['name'])
    for a in anomalies:
        a['source'] = shown.get(a['source'], a['source'])
    smap = {shown.get(k, k): v for k, v in smap.items()}
    gaps = report.get('gaps', [])
    fills, ask = questions_for(gaps)
    covered = [sec for sec in required if sec not in gaps]  # the required sections the documents cover, in the Standard's order
    out = {'sources': report.get('sources', []), 'ids': report.get('ids', 0), 'gaps': gaps,
           'coverage': {'covered': len(covered), 'total': len(required)}, 'covered_sections': covered,
           'sections_found': found, 'section_map': smap, 'anomalies': anomalies, 'fills': fills, 'questions_to_ask': ask}
    ctx.store.append_event(session_id, 'ingest_previewed', {'sources': len(out['sources']), 'covered': out['coverage']['covered'],
                                                            'total': len(required), 'gaps': len(out['gaps']),
                                                            'anomalies': len(anomalies), 'ids': out['ids']})
    return out


STAMP = 'read_from.json'  # in preview/: the documents a reading was made from, so a later change makes it out of date


def _read(ctx, s, session_id, preview, srcs):
    """ingest.py on the documents, into a fresh preview/."""
    if preview.exists():
        oscompat.rmtree(str(preview))
    paths.make_private_dir(preview)
    req = preview / 'request.yaml'
    _write_private(req, yaml.safe_dump({'product': s['product'], 'sources': srcs}, sort_keys=False, allow_unicode=True))
    try:
        r = subprocess.run([sys.executable, '-B', str(agents.script_path('ingest')), '--request', str(req), '--out', str(preview)],
                           stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=300, cwd=str(preview),
                           env=preflight.child_env())
    except subprocess.TimeoutExpired:
        raise ServiceError('ingest_timeout', 'Reading the documents took more than five minutes, so it was stopped.')
    if r.returncode != 0:
        last = (r.stderr.strip().splitlines() or ['no message'])[-1][-300:]
        raise ServiceError('ingest_failed', 'PRD Builder could not read one of the documents. Check that it opens on this Mac, '
                                            'then try again.', reader_said=last)
    _write_private(preview / STAMP, json.dumps(read_from(ctx, session_id)))  # what this reading is of (fresh)


def fresh(ctx, session_id):
    """Whether preview/ is a reading of the session's documents as they are now (none added or taken out since), made
    under the Assembler's current content rules (sufficiency.CONTENT_RULES; a reading under older rules is read again)."""
    preview = ctx.session_dir(session_id) / 'preview'
    try:
        with open(str(preview / STAMP), encoding='utf-8') as f:
            if json.load(f) != read_from(ctx, session_id):
                return False
        with open(str(preview / 'ingest_report.json'), encoding='utf-8') as f:
            return json.load(f).get('content_rules') == agents.sufficiency().CONTENT_RULES
    except (OSError, ValueError):
        return False


def read_from(ctx, session_id):
    """The documents a reading of the session's sources is of: each one's sha256, in the order ingest reads them."""
    return {'sources': [r['sha256'] for r in ctx.store.query(
        "SELECT sha256 FROM files WHERE session_id = ? AND role = 'input' ORDER BY rel_path", (session_id,))]}


def current_report(ctx, session_id, read=True):
    """The ingest report of the session's documents as they are now (preview/ingest_report.json), for the information
    threshold (change sufficiency-threshold). A reading made before a document was added or taken out is out of date:
    with `read`, the documents are read again (ingest_preview), else None. None too when the session has no document."""
    s = sessions.get_row(ctx, session_id)
    if s['door'] not in ('document', 'combined') or not sessions.sources(ctx, session_id):
        return None
    preview = ctx.session_dir(session_id) / 'preview'
    if not fresh(ctx, session_id):
        if not read:
            return None
        ingest_preview(ctx, session_id)
    try:
        with open(str(preview / 'ingest_report.json'), encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):  # taken away since (a reading being made again): read it again, or say there is none
        if not read:
            return None
        ingest_preview(ctx, session_id)
        with open(str(preview / 'ingest_report.json'), encoding='utf-8') as f:
            return json.load(f)


def register(registry, ctx):
    registry.add('doors.buildRequest', functools.partial(build_request, ctx))
    registry.add('doors.ingestPreview', functools.partial(ingest_preview, ctx))
