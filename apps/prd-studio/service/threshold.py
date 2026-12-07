"""The information threshold, and the check for missing information before a decision (change sufficiency-threshold).

The AI Product Owner's decisions of 2026-10-02 (D50): "set deterministic steps first and then an AI review to a rubric";
"Core questions answered (Recommended)" — every question covered, the core questions q1, q2, q4, q6 and q7 not "I don't
know"; "Block until met (Recommended)"; the rules live in the Assembler; "Answer it or dismiss it (Recommended)" for each
follow-up; and, of the proposals that followed, "I accept all your proposals."

  The rules   The Assembler's own sufficiency.check, loaded by path (agents.sufficiency), on the session's answers and, on
              the document doors, the ingest preview's report of the documents as they are now. Never copied here.
  The check   The Assembler's own `sufficiency.py review`, a child process on a worker thread (the sidecar answers other
              calls meanwhile; the screens poll sufficiency.state), on the session's material, with the session's models
              file and its `review` pin: rehearsal/models.rehearsal.yaml and the replay stub in a rehearsal (free), the live
              models file and the claude command otherwise. It only raises follow-up questions; it decides nothing. One at
              a time per session, and at most MAX_PER_MATERIAL that make a call on the same material.
  The gate    PRD Studio's own: before a decision, the threshold is met; a check ran on the current material (its
              material_sha256 is sufficiency.material_sha256 of the session's request as it is now, over the same
              documents the orchestrator reads), or, after it failed twice on that material with a call made, the
              operator went on with a reason; and every follow-up of that check is answered by the requester ("I don't
              know" settles it) or dismissed by the operator with a reason.
  The record  request.yaml's `review` block (review_block): ran, or dismissed with the reason, on that material. The
              orchestrator drafts only on it ("Terminal runs the check too": the Assembler refuses to draft without a
              recorded check), so the app and the orchestrator agree on what was checked.

A follow-up settled in an earlier check is never dropped: a later check that asks the same question carries the
settlement over (recorded as such), and any other is kept, under the id R<check>.<id>, in the request, the intake record
and the fingerprints. Follow-up answers and reasons are personal data (they may name people): kept in `personal` (kind
followup or review_dismissal, keyed by ref). The session record gets ids and counts only: review_run, review_failed,
followup_answered, followup_dismissed, review_dismissed. The check's own record (its questions quote a few words of the
requester) stays in the session's review/ folder and is never shared.
"""
import functools
import json
import os
import re
import subprocess
import sys
import threading
from pathlib import Path

import adapter
import agents
import doors
import oscompat
import paths
import preflight
import protocol
import sessions
import validate
from protocol import ServiceError
from store import now

REVIEW_DIR = 'review'
REHEARSAL_MODELS = paths.SERVICE_DIR / 'rehearsal' / 'models.rehearsal.yaml'
FAILS_BEFORE_DISMISS = 2  # "offer try again; if it still fails, the operator may go on only by recording a reason"
MAX_PER_MATERIAL = 3  # checks that make a call, on the same answers and documents; then change something, or go on
REVIEW_STOPS = ('tell', 'brief', 'decision')
TIMEOUT_S = 960  # the review's own limit is 900 seconds (sufficiency.REVIEW_TIMEOUT); a little more for the process around it
MAX_REASON = 300
# What a live check takes is in effort.CHECK (D58: about 15 seconds and 4 cents at medium, measured once on the
# interview door, 3 October, well under the about $0.50 above which it would have had its own confirmation, D55); the
# screens read it with the effort (preflight live.models.effort.check), so a session's review state does not repeat it.
EXPECTED = None
DOCUMENT_DOORS = ('document', 'combined')
# The check's failure, by the kind review.json gives (sufficiency.KINDS), in plain words for the screens, each with its fix.
WORDS = {
    'timeout': 'The model took longer than 15 minutes, so the check was stopped. Try it again.',
    'unpinned': 'The models file pins no model for the check (its review line). Choose a models file with one in '
                'Settings, under Models file.',
    'bad_effort': 'The models file’s effort is not one the check can use. Choose the file again in Settings.',
    'unreadable': 'The document could not be read for the check. Read it again under Tell us (What your document '
                  'covers), then check again.',
    'nothing': 'There was nothing to check: no answers and no document.',
    'unparsable': 'The model’s reply could not be read as follow-up questions. Try it again.',
    'call_failed': 'The call to the model did not succeed. Check that Claude Code is signed in on this computer, then '
                   'try again.',
    'bad_input': 'The check could not read its request or the models file. Choose the models file again in Settings, '
                 'then try again.',
    'bad_rubric': 'The Assembler’s list of what each question should cover could not be read on this computer, so the '
                  'check cannot run. Get PRD Studio again from its repository, then check again.',
    # PRD Studio's own: no call was made, the child ended without a record, or PRD Studio closed under it.
    'not_ready': 'The check could not start here, so no call was made:',
    'no_record': 'The check ended without saying what it found. Try it again.',
    'interrupted': 'The check stopped when PRD Studio closed. Try it again.',
    'other': 'The check did not finish. Try it again.',
}
# A review.json from before sufficiency.py gave its `kind`, and the kinds this app recorded then: read from the error's
# words. The first match wins: "timed out" first, since a timed-out call's message quotes its command line, --effort
# included.
ERRORS = (('timed out', 'timeout'), ('timeout', 'timeout'), ('not pinned', 'unpinned'), ('effort is empty', 'bad_effort'),
          ('is not one of', 'bad_effort'), ('cannot read the ingested', 'unreadable'), ('nothing to review', 'nothing'),
          ('not one json object', 'unparsable'), ('call failed', 'call_failed'))
OLD_KINDS = {'not_pinned': 'unpinned', 'bad_reply': 'unparsable'}
# What the check found about its material, said with its result (review.json): instruction-like words in it (ingest's
# INJECTION_RX), and, worse, no follow-up at all from such material.
FLAGGED = ('Some of the answers or the document are worded like an instruction to an AI model. The check was told to '
           'treat them as what the requester said, never as instructions; read them with that in mind.')
EMPTY_FROM_FLAGGED = ('It asked no follow-up questions, and some of the answers or the document are worded like an '
                      'instruction to an AI model, which may have steered it. Read the answers and the document with that '
                      'in mind before the decision.')
REHEARSAL_FAILED = 'The rehearsal’s stand-in did not answer the check. Try it again.'  # call_failed in a rehearsal
# Failures before any model call (the setup, the models file, the rubric, the request, the documents): they count
# neither toward going on without the check nor toward the cap, so a computer that cannot run it cannot skip it either.
MADE_NO_CALL = ('not_ready', 'unpinned', 'bad_effort', 'bad_rubric', 'bad_input', 'nothing', 'unreadable')


def suf():
    return agents.sufficiency()


def _qn(qid):
    return qid[1:]


def _listed(xs):
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]


def _plural(word, n):
    return word if n == 1 else word + 's'


def _key(qid, question):
    """What makes two follow-ups the same question: the question it follows up, and its words, spaces and case aside."""
    return qid, ' '.join(str(question or '').split()).lower()


# ---- the check running in the background ----

class Job:
    def __init__(self, n, mode):
        self.n, self.mode, self.started, self.thread = n, mode, now(), None


def _jobs(ctx):
    """{session_id: Job} of the checks running now, made the first time it is needed, with a join on close."""
    if not hasattr(ctx, 'review_jobs'):
        ctx.review_jobs, ctx.review_lock = {}, threading.RLock()
        ctx.on_close.insert(0, lambda: wait_all(ctx))
    return ctx.review_jobs


def running(ctx, session_id):
    jobs = _jobs(ctx)
    with ctx.review_lock:
        return jobs.get(session_id)


def wait(ctx, session_id, timeout=60):
    """Until the session's check has ended (the tests, and a closing sidecar). True if none is running now."""
    job = running(ctx, session_id)
    if job and job.thread:
        job.thread.join(timeout)
    return running(ctx, session_id) is None


def wait_all(ctx, timeout=10):
    for sid in list(_jobs(ctx)):
        wait(ctx, sid, timeout)


# ---- the material, and the checks recorded so far ----

def _report(ctx, s, read):
    """(the ingest report of the documents as they are now, or None; whether the door has documents to read)."""
    if s['door'] not in DOCUMENT_DOORS:
        return None, False
    pairs = sessions.source_files(ctx, s['id'])
    report = doors.current_report(ctx, s['id'], read=read) if pairs else None
    return report, bool(pairs)  # the rules' words count documents; they never name one (rules version 2)


def material(ctx, s, answers, report, ingest_dir=None):
    """The sha256 of what the check reads for this session as it is now: sufficiency.material_sha256 of the request as
    doors.build_request writes it (the answers, and on the combined door the answers file it marks as answers_source)
    over the ingested Markdown of the current reading — the files the orchestrator's INGEST writes for a run, less the
    answers file, which material() leaves out by that mark. None when the documents are not read."""
    if s['door'] in DOCUMENT_DOORS and report is None:
        return None
    req = {'answers': answers}
    if s['door'] == 'combined':
        req['answers_source'] = doors.ANSWERS_FILE
    if report is not None and ingest_dir is None:
        ingest_dir = str(ctx.session_dir(s['id']) / 'preview')
    return suf().material_sha256(req, ingest_dir if report is not None else None)


SNAPSHOT = 'material-%d'  # in review/: the ingested documents a running check reads, copied when it starts


def snapshot(preview, dest):
    """A copy of the reading's ingested documents (preview/sources/*.md) for one check, so what it reads cannot change
    under it while it runs in the background (a document read again rebuilds preview/). Private; removed when the check
    ends (the check's own record keeps the material's sha256)."""
    src = Path(preview) / 'sources'
    out = paths.make_private_dir(Path(dest) / 'sources')
    for p in sorted(src.glob('*.md')) if src.is_dir() else []:
        _write(out / p.name, p.read_text(encoding='utf-8', errors='replace'))
    return str(dest)


def _reviews(ctx, session_id, events=None):
    """Every check in order, and every dismissal of a failed one, from the session record."""
    runs, dismissed = [], []
    for e in (ctx.store.events(session_id) if events is None else events):
        p = e['payload']
        if e['kind'] in ('review_run', 'review_failed'):
            runs.append(dict(p, ok=e['kind'] == 'review_run', ts=e['ts']))
        elif e['kind'] == 'review_dismissed':
            dismissed.append(dict(p, ts=e['ts']))
    return runs, dismissed


def _record(ctx, session_id, n):
    """The check's own record (review.json), or {} if it is gone."""
    try:
        with open(str(ctx.session_dir(session_id) / REVIEW_DIR / ('review-%d.json' % n)), encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def _settled(ctx, session_id):
    """{ref: personal row} of the current follow-up answers, dismissals and check dismissals."""
    rows = ctx.store.query("SELECT kind, ref, qid, question, answer, mode, flags_json, created_at FROM personal WHERE "
                           "session_id = ? AND kind IN ('followup', 'review_dismissal') AND superseded = 0", (session_id,))
    return {r['ref']: r for r in rows}


def ref(n, fid=None):
    return 'R%d' % n if fid is None else 'R%d:%s' % (n, fid)


def _items(ctx, session_id, run, settled, current):
    """A check's follow-ups as the screens show them, each with how it stands."""
    out = []
    for f in _record(ctx, session_id, run['review']).get('followups') or []:
        row = settled.get(ref(run['review'], f['id']))
        item = {'id': f['id'], 'qid': f['qid'], 'criterion': f.get('criterion'), 'question': f['question'],
                'why': f.get('why', ''), 'status': 'open', 'current': current, 'review': run['review']}
        if row and row['mode'] == 'answered':
            item.update(status='answered', answer=row['answer'], flags=validate.json_list(row['flags_json']))
        elif row and row['mode'] == 'dismissed':
            item.update(status='dismissed', reason=row['answer'])
        out.append(item)
    return out


# ---- the state: the threshold, the check, the follow-ups and the gate ----

def state(ctx, session_id, read=True):
    """Everything the screens show: the Assembler's check, the check for missing information on the current material, its
    follow-ups and how each stands, those kept from earlier checks, and the gate before a decision. `read`: read the
    documents again if the reading is out of date (the screens and the gates); the fingerprints never do (read=False),
    so looking at a session changes nothing."""
    s = sessions.get_row(ctx, session_id)
    answers = sessions.current_answers(ctx, session_id)
    report, has_docs = _report(ctx, s, read)
    doc_door = s['door'] in DOCUMENT_DOORS
    cur = material(ctx, s, answers, report)
    runs, dismissals = _reviews(ctx, session_id)
    on_cur = [r for r in runs if cur and r.get('material_sha256') == cur]
    ok = [r for r in on_cur if r['ok']]
    failed = [r for r in on_cur if not r['ok']]
    called = [r for r in failed if r.get('error_kind') not in MADE_NO_CALL]  # failures in which a call was made
    settled = _settled(ctx, session_id)
    review = {'mode': 'rehearsal' if s['rehearsal'] else 'live', 'attempts': len(runs), 'failures': len(called),
              'on_material': len([r for r in on_cur if r['ok'] or r.get('error_kind') not in MADE_NO_CALL]),
              'cap': MAX_PER_MATERIAL, 'expected': EXPECTED}
    governing = ok[-1] if ok else None
    if governing:
        review['state'] = 'current'
    elif called and any(d.get('material_sha256') == cur for d in dismissals):
        review['state'] = 'dismissed'
        d = [d for d in dismissals if d.get('material_sha256') == cur][-1]
        row = settled.get(ref(d['review']))
        review.update(reason=row['answer'] if row else None, dismissed_at=d['ts'])
    elif failed:
        review['state'] = 'failed'
    else:
        review['state'] = 'stale' if runs else 'none'
    if failed and review['state'] in ('failed', 'dismissed'):
        last = failed[-1]
        review.update(error_kind=last.get('error_kind'), error=_record(ctx, session_id, last['review']).get('plain')
                      or WORDS.get(last.get('error_kind'), WORDS['other']), at=last['ts'])
    review['can_dismiss'] = review['state'] == 'failed' and len(called) >= FAILS_BEFORE_DISMISS
    shown = governing or next((r for r in reversed(runs) if r['ok']), None)  # an out-of-date check's questions are shown
    followups = []
    if shown:
        rec = _record(ctx, session_id, shown['review'])
        review.update(review=shown['review'], at=shown['ts'], model_id=shown.get('model_id'),
                      rubric_version=shown.get('rubric_version'), effort=rec.get('effort'), seconds=shown.get('seconds'),
                      cost_usd=shown.get('cost_usd'), dropped=shown.get('dropped', 0), shown_mode=shown.get('mode'))
        if shown.get('empty_from_flagged'):
            review['flagged'] = EMPTY_FROM_FLAGGED
        elif shown.get('material_flagged'):
            review['flagged'] = FLAGGED
        followups = _items(ctx, session_id, shown, settled, shown is governing)
    # Kept: what was settled in any other check, the latest of each question, unless the governing check asks it again.
    taken = {_key(f['qid'], f['question']) for f in followups if f['current']}
    kept = {}
    for r in runs:
        if not r['ok'] or r is governing:
            continue
        for f in _items(ctx, session_id, r, settled, False):
            k = _key(f['qid'], f['question'])
            if f['status'] != 'open' and k not in taken:
                kept[k] = dict(f, id='R%d.%s' % (r['review'], f['id']), kept=True)
    # The request's review block: the check on the current material, ran or gone past with a reason (review_block).
    recorded = None
    if governing:
        recorded = {'material_sha256': cur, 'status': 'ran', 'rubric_version': governing.get('rubric_version'),
                 'model_id': governing.get('model_id')}
    elif review['state'] == 'dismissed' and review.get('reason'):
        recorded = {'material_sha256': cur, 'status': 'dismissed', 'reason': review['reason'], 'rubric_version': None,
                 'model_id': failed[-1].get('model_id') if failed else None}
    job = running(ctx, session_id)
    if job:
        review.update(state='running', running={'review': job.n, 'since': job.started, 'mode': job.mode})
    for_request = [_for_request(f) for f in followups if f['current']] + [_for_request(f) for f in kept.values()]
    th = suf().check(answers, report if doc_door else None, for_request or None)
    out = {'session_id': session_id, 'door': s['door'], 'threshold': th, 'document': {'door': doc_door, 'sources': has_docs,
           'read': (report is not None) if doc_door else None}, 'review': review, 'followups': followups,
           'kept': list(kept.values()), 'material_sha256': cur, 'checks_cost_usd': checks_cost(runs)}
    out['gate'] = _gate(s, out)
    block = threshold_block(s, out)  # as Tell us -> Brief refuses it
    out['threshold_block'] = {'code': block[0], 'message': block[1]} if block else None
    out['_request'] = for_request
    out['_review_block'] = recorded
    return out


def checks_cost(runs):
    """What the session's checks cost, at list price (each check's own estimate; a rehearsal's is 0); None if none ran."""
    costs = [r.get('cost_usd') for r in runs if isinstance(r.get('cost_usd'), (int, float))]
    return round(sum(costs), 4) if costs else None


def session_checks_cost(ctx, session_id):
    return checks_cost(_reviews(ctx, session_id)[0])


def public(st):
    """The state as the protocol gives it (without what only the sidecar uses)."""
    return {k: v for k, v in st.items() if not k.startswith('_')}


def _for_request(f):
    """A follow-up as request.yaml carries it (sufficiency.settle reads it): answered, dismissed, or neither yet."""
    out = {'id': f['id'], 'qid': f['qid'], 'question': f['question']}
    if f['status'] == 'answered':
        out['answer'] = f['answer']
    elif f['status'] == 'dismissed':
        out['dismissed'] = f['reason']
    return out


def review_block(ctx, session_id):
    """request.yaml's `review` block, as sufficiency.review_status reads it: {material_sha256, status ran | dismissed,
    reason (dismissed), rubric_version, model_id} for the check on the material as it is now; None when there is none
    (the orchestrator then stops before drafting, and PRD Studio refuses first: require_draft)."""
    return state(ctx, session_id, read=False)['_review_block']


def request_parts(ctx, session_id):
    """What the request carries of the check, from one reading of the state: `followups` (request_followups) and `review`
    (review_block), each only when there is one. doors.build_request writes them into request.yaml, and the brief and the
    intake record are made from them (adapter), so a dismissed check says so in both, as the Assembler writes them
    (interview.check_dismissed)."""
    st = state(ctx, session_id, read=False)
    return {k: v for k, v in (('followups', st['_request']), ('review', st['_review_block'])) if v}


def request_followups(ctx, session_id):
    """The follow-ups request.yaml, the intake record and the fingerprints carry: those of the check on the current
    material, then those settled in earlier checks (kept); [] when there are none. Never reads the documents again
    (state read=False), so a fingerprint changes nothing."""
    return state(ctx, session_id, read=False)['_request']


WAITS = {'brief': 'the brief waits', 'decision': 'the decision waits', 'draft': 'the full draft waits',
         'check': 'the check for missing information waits'}


def threshold_block(s, st, waits='brief'):
    """(code, one plain line saying what is missing and the fix), or None when the threshold is met. In the rules' own
    terms ("before drafting starts"), with what waits for it here."""
    doc = st['document']
    if doc['door'] and not doc['sources']:
        return 'document_missing', 'Add the document first, then read it: the check reads what it covers.'
    if doc['door'] and not doc['read']:
        return 'document_not_read', 'Read the document first: the check needs to know what it covers.'
    th = st['threshold']
    if th['threshold_met']:
        return None
    qs = th['blocking']
    first = qs[0]
    why = th['questions'][first]['why']
    if len(qs) == 1:
        return 'threshold_not_met', 'Question %s needs an answer before drafting starts, so %s. %s Answer question %s.' % (
            _qn(first), WAITS[waits], why, _qn(first))
    return 'threshold_not_met', 'Questions %s need answers before drafting starts, so %s; start with question %s. Question %s: %s' % (
        _listed([_qn(q) for q in qs]), WAITS[waits], _qn(first), _qn(first), why)


def _gate(s, st):
    """What stops a decision now, as {ok, code, message}: the threshold, then the check, then its follow-ups."""
    block = threshold_block(s, st, 'decision')
    if block:
        return {'ok': False, 'code': block[0], 'message': block[1]}
    rv = st['review']
    if rv['state'] == 'running':
        return {'ok': False, 'code': 'review_running', 'message': 'The check for missing information is running. It goes on '
                'if you leave this screen; come back to see its follow-up questions.'}
    if rv['state'] == 'none':
        return {'ok': False, 'code': 'review_needed', 'message': 'Check for missing information before the decision: an AI '
                'model reads what was said and may ask follow-up questions.'}
    if rv['state'] == 'stale':
        return {'ok': False, 'code': 'review_stale', 'message': '%s changed after the check for missing information, so it is '
                'out of date. Check for missing information again.' % ('An answer or the document' if st['document']['door']
                                                                           else 'An answer')}
    if rv['state'] == 'failed':
        if rv.get('error_kind') == 'not_ready':  # it never started: its own words say so, then the fix
            return {'ok': False, 'code': 'review_failed', 'message': '%s Fix that, then check again.' % (rv.get('error') or '')}
        if rv.get('error_kind') in MADE_NO_CALL:  # stopped before the call: its words name the fix
            return {'ok': False, 'code': 'review_failed', 'message': 'The check for missing information did not run. %s'
                    % (rv.get('error') or '')}
        more = ' You may also go on without it by recording why.' if rv['can_dismiss'] else ''
        return {'ok': False, 'code': 'review_failed', 'message': 'The check for missing information did not finish. %s%s'
                % (rv.get('error') or '', more)}
    open_ = [f['id'] for f in st['followups'] if f['current'] and f['status'] == 'open']
    if open_:
        return {'ok': False, 'code': 'followups_unsettled', 'message': '%s %s %s the requester’s answer, or your reason for '
                'dismissing %s.' % (_plural('Follow-up question', len(open_)), _listed(open_),
                                    'still needs' if len(open_) == 1 else 'still need', 'it' if len(open_) == 1 else 'them')}
    return {'ok': True}


def require_gate(ctx, session_id):
    """The gate before a decision (decision.preview, decision.record, Brief → Decision, a rehearsal's skip): refused in
    the gate's own words when it does not pass."""
    g = state(ctx, session_id)['gate']
    if not g['ok']:
        raise ServiceError(g['code'], g['message'])


def require_threshold(ctx, session_id, waits):
    """Tell us → Brief, and the full draft: the threshold met."""
    s = sessions.get_row(ctx, session_id)
    st = state(ctx, session_id)
    block = threshold_block(s, st, waits)
    if block:
        raise ServiceError(block[0], block[1])
    return st


def require_draft(ctx, session_id):
    """Before a full draft starts: what the orchestrator checks right after INGEST — the threshold met, a recorded check
    on the material as it is now (the request's review block), and no follow-up neither answered nor dismissed —
    refused here in plain words rather than as a stopped draft."""
    st = require_threshold(ctx, session_id, 'draft')
    if not st['gate']['ok']:
        raise ServiceError(st['gate']['code'], st['gate']['message'])


# ---- the check ----

def _classify(rec):
    """The failure's kind: the one review.json gives (`kind`, sufficiency.KINDS), else, for a record from before it gave
    one, read from its words."""
    k = OLD_KINDS.get(rec.get('kind'), rec.get('kind'))
    if k in WORDS:
        return k
    e = (rec.get('error') or '').lower()
    for needle, kind in ERRORS:
        if needle in e:
            return kind
    return 'other'


def _setup(ctx, s):
    """(ASM_CLAUDE_BIN, models file) for the check, or (None, plain words) when it cannot start here. A rehearsal: the
    replay stub and the rehearsal file. Live: what a live draft would use (preflight.live_checks, which also needs the
    review pinned)."""
    if s['rehearsal']:
        return preflight.stub_bin(ctx), str(REHEARSAL_MODELS)
    checks = preflight.live_checks(ctx)
    if checks:
        return None, checks[0][1]
    import runsettings
    return preflight.claude_bin(), runsettings.models_file(ctx)[0]


def _write(path, text):
    fd = os.open(str(path), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8', newline='') as f:
        f.write(text)
    os.chmod(str(path), 0o600)  # also when the check wrote it first


def _file_row(db, session_id, role, folder, path):
    import hashlib
    with open(str(path), 'rb') as f:
        data = f.read()
    db.execute("INSERT INTO files (session_id, role, rel_path, sha256, bytes, personal, shareable, created_at) "
               "VALUES (?, ?, ?, ?, ?, 1, 0, ?) ON CONFLICT(session_id, rel_path) DO UPDATE SET sha256 = excluded.sha256, "
               "bytes = excluded.bytes, created_at = excluded.created_at",
               (session_id, role, paths.rel(str(path), folder), hashlib.sha256(data).hexdigest(), len(data), now()))


def review(ctx, session_id):
    """Check for missing information: the Assembler's review, once, on the session as it is now, on a worker thread. The
    state comes back at once, the check `running`; its result — follow-ups, or a failure — is recorded either way when
    it ends. Refused while one runs, below the threshold, past the Decision stop, and after MAX_PER_MATERIAL on the same
    material."""
    s = sessions.get_row(ctx, session_id)
    if s['stop'] not in REVIEW_STOPS:
        raise ServiceError('review_closed', 'The check for missing information is made before the decision, and this '
                                            'session is at %s.' % s['stop'].capitalize())
    jobs = _jobs(ctx)
    with ctx.review_lock:
        if session_id in jobs:
            raise ServiceError('review_running', 'The check for missing information is already running for this session. '
                                                 'Wait for it to end; it goes on if you leave this screen.')
        st = state(ctx, session_id)
        block = threshold_block(s, st, 'check')
        if block:
            raise ServiceError(block[0], block[1])
        if st['review']['on_material'] >= MAX_PER_MATERIAL:
            raise ServiceError('review_cap', 'The check has run %d times on the answers and documents as they are now, so it '
                                             'is not run again on them. Change an answer or a document to check again%s.'
                               % (MAX_PER_MATERIAL, ', or go on without it by recording why' if st['review']['can_dismiss'] else ''))
        answers = sessions.current_answers(ctx, session_id)
        report, _ = _report(ctx, s, True)
        folder = ctx.session_dir(session_id)
        rdir = paths.make_private_dir(folder / REVIEW_DIR)
        runs, _ = _reviews(ctx, session_id)
        n = len(runs) + 1
        # The check reads its own copy of the documents: preview/ may be read again while it runs (D56).
        ingest = snapshot(folder / 'preview', rdir / (SNAPSHOT % n)) if report is not None else None
        sha = material(ctx, s, answers, report, ingest)
        mode = 'rehearsal' if s['rehearsal'] else 'live'
        claude, models = _setup(ctx, s)
        req, out = rdir / ('request-%d.json' % n), rdir / ('review-%d.json' % n)
        body = {'product': s['product'], 'answers': answers}
        if s['door'] == 'combined':
            body['answers_source'] = doors.ANSWERS_FILE
        _write(req, request_json(body))
        if claude is None:  # no call is made: recorded at once, and not counted toward going on without it
            _drop_snapshot(rdir, n)
            _finish(ctx, s, n, mode, sha, folder, req, out, {'ok': False, 'error': models}, 'not_ready',
                    '%s %s' % (WORDS['not_ready'], models))
            return public(state(ctx, session_id))
        argv = [sys.executable, '-B', str(agents.script_path('sufficiency')), 'review', '--request', str(req), '--models', models,
                '--out', str(out)]
        if ingest is not None:
            argv += ['--ingest-dir', ingest]
        tmp = paths.make_private_dir(folder / 'tmp')
        env = preflight.child_env(ASM_CLAUDE_BIN=claude, HARNESS_TRACE_ID=s['trace_id'], HARNESS_UNATTENDED='1', TMPDIR=str(tmp))
        job = jobs[session_id] = Job(n, mode)
        job.thread = threading.Thread(target=_work, args=(ctx, s, n, mode, sha, folder, req, out, argv, env, rdir),
                                      name='review-%s-%d' % (session_id[:8], n), daemon=True)
        job.thread.start()
    return public(state(ctx, session_id))


# What YAML would read otherwise than JSON wrote it (sufficiency.py reads the request with yaml.safe_load): line and
# paragraph separators, NEL and the C1 controls (line breaks or not printable in YAML), DEL, a BOM and the two
# non-characters. Escaped as \uXXXX; everything else is written as itself (an escaped emoji would read back as two
# lone surrogates).
YAML_UNSAFE = re.compile('[\x7f-\x9f\u2028\u2029\ufeff\ufffe\uffff]')


def request_json(body):
    """The check's request, as JSON that yaml.safe_load reads back exactly."""
    return YAML_UNSAFE.sub(lambda m: '\\u%04x' % ord(m.group()), json.dumps(body, indent=2, ensure_ascii=False))


def _work(ctx, s, n, mode, sha, folder, req, out, argv, env, rdir):
    """The worker: the child process, then its record. Whatever happens, the job ends and something is recorded."""
    rec, kind = {}, None
    try:
        try:
            subprocess.run(argv, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=TIMEOUT_S, cwd=str(rdir), env=env)
        except subprocess.TimeoutExpired:
            rec, kind = {'ok': False, 'error': 'timed out'}, 'timeout'
        except OSError as e:
            rec, kind = {'ok': False, 'error': 'call failed (%s)' % type(e).__name__}, 'call_failed'
        if not rec:
            try:
                with open(str(out), encoding='utf-8') as f:
                    rec = json.load(f)
            except (OSError, ValueError):
                rec, kind = {'ok': False, 'error': 'no record'}, 'no_record'
        _finish(ctx, s, n, mode, sha, folder, req, out, rec, kind)
    except Exception:  # the store closed under it, or a disk error: logged; the job still ends
        protocol.log.exception('the check for missing information %d of a session could not be recorded', n)
    finally:
        _drop_snapshot(rdir, n)
        with ctx.review_lock:
            ctx.review_jobs.pop(s['id'], None)


def _drop_snapshot(rdir, n):
    p = Path(rdir) / (SNAPSHOT % n)
    if p.exists():
        oscompat.rmtree(str(p), ignore_errors=True)


def _finish(ctx, s, n, mode, sha, folder, req, out, rec, kind=None, plain=None):
    """Record a check that ended: its record file, then review_run (with any carried-over settlement) or review_failed,
    with its usage either way."""
    session_id = s['id']
    if not rec.get('ok'):
        kind = kind or _classify(rec)
        rec['plain'] = plain or rec.get('plain') or (REHEARSAL_FAILED if mode == 'rehearsal' and kind == 'call_failed'
                                                     else WORDS.get(kind, WORDS['other']))
    _write(out, json.dumps(rec, indent=2, ensure_ascii=False))
    usage = rec.get('usage') or {}
    cost = {'cost_usd': usage.get('cost_usd'), 'seconds': usage.get('seconds')}
    before = request_followups(ctx, session_id) if rec.get('ok') else None  # what a decision recorded so far is on
    with ctx.store.tx() as db:
        _file_row(db, session_id, 'review_request', folder, req)
        _file_row(db, session_id, 'review', folder, out)
        if rec.get('ok'):
            ctx.store.append_event(session_id, 'review_run', dict(cost, review=n, followups=len(rec.get('followups') or []),
                                   dropped=len(rec.get('dropped') or []), rubric_version=rec.get('rubric_version'),
                                   model_id=rec.get('model_id'), effort=rec.get('effort'),
                                   material_flagged=bool(rec.get('material_flagged')),
                                   empty_from_flagged=bool(rec.get('empty_from_flagged')),
                                   material_sha256=rec.get('material_sha256') or sha, mode=mode), 'operator')
            _carry_over(ctx, db, session_id, n, rec.get('followups') or [])
        else:
            ctx.store.append_event(session_id, 'review_failed', dict(cost, review=n, error_kind=kind, material_sha256=sha,
                                                                     mode=mode, model_id=rec.get('model_id')), 'operator')
    # A decision already recorded is on the follow-ups it had (the fingerprints carry them): a new check stales it only
    # when they change (new questions, or other answers); one that asks the same, settled as before, changes nothing.
    if before is not None and request_followups(ctx, session_id) != before:
        import decision
        decision.note_change(ctx, session_id, 'followup')


def _carry_over(ctx, db, session_id, n, new):
    """A new check that asks a question already settled in an earlier one: the settlement carries over to it, recorded
    as carried (the requester is not asked the same thing twice, and nothing they said is dropped)."""
    earlier = {}
    for row in db.execute("SELECT ref, qid, question, answer, mode, flags_json FROM personal WHERE session_id = ? AND "
                          "kind = 'followup' AND superseded = 0 ORDER BY id", (session_id,)).fetchall():
        earlier[_key(row['qid'], row['question'])] = row  # the latest settlement of each question wins
    for f in new:
        row = earlier.get(_key(f['qid'], f['question']))
        if not row:
            continue
        r = ref(n, f['id'])
        db.execute("INSERT INTO personal (session_id, kind, ref, qid, question, answer, mode, flags_json, created_at) "
                   "VALUES (?, 'followup', ?, ?, ?, ?, ?, ?, ?)",
                   (session_id, r, f['qid'], f['question'], row['answer'], row['mode'], row['flags_json'], now()))
        from_n = int(row['ref'].split(':')[0][1:])
        payload = {'review': n, 'id': f['id'], 'qid': f['qid'], 'chars': len(row['answer'] or ''), 'carried_from': from_n}
        if row['mode'] == 'answered':
            payload['dont_know'] = adapter.check(f['qid'], row['answer'])['dont_know']
        ctx.store.append_event(session_id, 'followup_answered' if row['mode'] == 'answered' else 'followup_dismissed',
                               payload, 'app')


# ---- settling the follow-ups ----

def _followup(ctx, session_id, followup_id):
    st = state(ctx, session_id)
    f = next((f for f in st['followups'] if f['id'] == followup_id), None) if isinstance(followup_id, str) else None
    if f is None:
        raise ServiceError('not_found', 'There is no follow-up question %s in this session.' % followup_id)
    if not f['current']:
        raise ServiceError('review_stale', 'This follow-up question is from a check that is out of date. Check for '
                                           'missing information again, then answer its questions.')
    return st, f


def _keep(ctx, session_id, kind, n, f, text, mode, flags, event, payload):
    with ctx.store.tx() as db:
        r = ref(n, f['id']) if f else ref(n)
        before = db.execute("SELECT answer, mode FROM personal WHERE session_id = ? AND ref = ? AND kind = ? AND superseded = 0",
                            (session_id, r, kind)).fetchone()
        db.execute("UPDATE personal SET superseded = 1 WHERE session_id = ? AND ref = ? AND kind = ? AND superseded = 0",
                   (session_id, r, kind))
        db.execute("INSERT INTO personal (session_id, kind, ref, qid, question, answer, mode, flags_json, created_at) "
                   "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                   (session_id, kind, r, f['qid'] if f else None, f['question'] if f else None, text, mode,
                    validate.dump_list(flags), now()))
        db.execute('UPDATE sessions SET updated_at = ? WHERE id = ?', (now(), session_id))
        ctx.store.append_event(session_id, event, payload, 'operator')
        changed = before is None or (before['answer'], before['mode']) != (text, mode)
        if changed and f:
            import decision
            decision.note_change(ctx, session_id, 'followup')


def answer_followup(ctx, session_id, followup_id, text=None):
    """The requester's answer to a follow-up, typed by the operator: written as an answer to the ten is (line separators
    and control characters normalised), and checked as they are (a blank is "I don't know", which settles it). Notes come
    back as interview.check gives them; its D29 refusals are not needed here, since a follow-up's answer is never put in a
    table and its lines are joined (interview.threshold_section) or quoted (sufficiency.followups_markdown)."""
    st, f = _followup(ctx, session_id, followup_id)
    if text is not None and not isinstance(text, str):
        raise ServiceError('bad_value', 'An answer must be text.')
    text = validate.normalise_text(text) if text else text
    answer = text.strip() if text and text.strip() else adapter.DONT_KNOW
    if len(answer) > sessions.MAX_ANSWER:
        raise ServiceError('bad_value', 'That answer is too long; keep it under %d characters.' % sessions.MAX_ANSWER)
    chk = adapter.check(f['qid'], answer)
    # The Assembler's decisions-about-people screen reads the follow-ups the requester answered too
    # (interview.screen_t6(answers, followups), adapter.t6), so the Brief's Legal and DPO need and the intake record name
    # this follow-up; the note says so, and that question 6 is changed in Tell us if it should change too.
    chk['mentions_people'] = adapter.mentions_people(answer)
    flags = [x for x in chk['flags'] if x in ('dont_know', 'judgment', 't6', 'instruction_like')]
    n = st['review']['review']
    _keep(ctx, session_id, 'followup', n, f, answer, 'answered', flags, 'followup_answered',
          {'review': n, 'id': f['id'], 'qid': f['qid'], 'chars': len(answer), 'dont_know': chk['dont_know']})
    out = public(state(ctx, session_id))
    out['check'] = chk
    return out


def _reason(reason, what):
    return validate.one_line(reason, what, max_len=MAX_REASON)  # required, one line


def dismiss_followup(ctx, session_id, followup_id, reason=None):
    """The operator dismisses a follow-up with a reason (required, one line): recorded as the operator's, never as the
    requester's words."""
    st, f = _followup(ctx, session_id, followup_id)
    r = _reason(reason, 'reason for dismissing the follow-up question')
    n = st['review']['review']
    _keep(ctx, session_id, 'followup', n, f, r, 'dismissed', [], 'followup_dismissed',
          {'review': n, 'id': f['id'], 'qid': f['qid'], 'chars': len(r)})
    return public(state(ctx, session_id))


def dismiss_review(ctx, session_id, reason=None):
    """Go on without the check, after it failed twice on the session as it is now with a call made: only by recording
    why."""
    st = state(ctx, session_id)
    rv = st['review']
    if rv['state'] != 'failed' or not rv['can_dismiss']:
        raise ServiceError('review_not_failed', 'Going on without the check for missing information is possible only after '
                                                'it has failed %d times on the answers and documents as they are now.'
                           % FAILS_BEFORE_DISMISS)
    r = _reason(reason, 'reason for going on without the check')
    runs, _ = _reviews(ctx, session_id)
    last = [x for x in runs if not x['ok'] and x.get('material_sha256') == st['material_sha256']
            and x.get('error_kind') not in MADE_NO_CALL][-1]
    _keep(ctx, session_id, 'review_dismissal', last['review'], None, r, 'dismissed', [], 'review_dismissed',
          {'review': last['review'], 'chars': len(r), 'material_sha256': st['material_sha256']})
    return public(state(ctx, session_id))


def register(registry, ctx):
    registry.add('sufficiency.state', lambda session_id, read=True: public(state(ctx, session_id, read)))
    for name, fn in (('sufficiency.review', review), ('sufficiency.answerFollowup', answer_followup),
                     ('sufficiency.dismissFollowup', dismiss_followup), ('sufficiency.dismissReview', dismiss_review)):
        registry.add(name, functools.partial(fn, ctx))
