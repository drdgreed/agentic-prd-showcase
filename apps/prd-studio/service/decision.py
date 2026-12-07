"""Decision stop (D16). The operator records, on a named approver's instruction, one of the Registrar's three outcomes.

preview() builds the exact GATE instruction and keeps it; record() hands that same instruction to registrar.instruct()
(in process: the Registrar reads HARNESS_TRACE_ID when instruct() runs, registrar.py:221, so it is set around the
call), runs registrar.verify(), and keeps only ids, the outcome and the verify result in the session record.
The app decides nothing: the Registrar's own checks (role, outcome, replay, control characters) are surfaced as is.
"""
import datetime
import functools
import json
import os
import re
import uuid

import adapter
import agents
import paths
import sessions
import settings
import threshold
import validate
from protocol import ServiceError
from store import now

OUTCOMES = ('approved', 'approved with conditions', 'returned')
UNLOCKING = ('approved', 'approved with conditions')
BOARD = 'AI Governance Board'
PACKET_DOORS = ('interview', 'form')  # these decide on the exact W0 packet; document doors record a go-ahead to draft
NOTHING = ' Nothing was written.'
REFUSALS = [  # (text in the Registrar's refusal, code, plain English)
    ('already used', 'decision_replayed', 'This decision has already been recorded; the Registrar will not write the same instruction twice.'),
    ('may not instruct', 'decision_role_refused', 'The Registrar refused: only the AI Governance Board may record a gate decision.'),
    ('outcome must be', 'decision_outcome_refused', 'The Registrar accepts only "approved", "approved with conditions" or "returned".'),
    ('control character', 'decision_line_break', 'The Registrar refused a line break or control character; put each entry on one line.'),
    ('not a safe identifier', 'decision_bad_id', 'The Registrar refused the product id or the instruction id.'),
    ('payload carries', 'decision_personal_data', 'The Registrar refused a field that could carry personal data or a recommendation.'),
    ('unreadable', 'registrar_store_unreadable', 'The Registrar could not read its own store, so it refused to write. Check the store in Settings.'),
]


def store_path(ctx):
    store = settings.get_value(ctx, 'registrar_store')
    if paths.within(ctx.repo, store):  # a store chosen before D23; nothing is written there
        raise ServiceError('bad_setting', settings.IN_REPO + ' Choose another folder in Settings.')
    return store


def plain_refusal(text):
    for needle, code, message in REFUSALS:
        if needle in text:
            return code, message + NOTHING
    return 'registrar_refused', 'The Registrar refused the decision: %s.%s' % (re.sub(r'^refused:\s*', '', text).rstrip('.'), NOTHING)


def registrar_product_id(s):
    """D30: the product's slug plus the first six characters of the session id, so "Project Meridian" and "Project-Meridian"
    (or two names in another script) never share a gates file. The set's own file prefix stays the slug."""
    return '%s_%s' % (s['product_id'], s['id'][:6])


def one_line_entry(value, what):
    """Conditions or a reason: one line, because the Registrar refuses a line break (A17)."""
    if isinstance(value, str) and validate.CONTROL.search(value.strip()):
        raise ServiceError('bad_value', 'Put the %s on one line: the Registrar refuses line breaks. Use ";" between '
                                        'separate points.' % what)
    return validate.one_line(value, what, max_len=2000)


def _date(value):
    d = value or datetime.date.today().isoformat()
    try:
        ok = bool(re.fullmatch(r'\d{4}-\d{2}-\d{2}', d)) and datetime.date.fromisoformat(d)
    except (TypeError, ValueError):
        ok = False
    if not ok:
        raise ServiceError('bad_value', 'The date must be a real date written as YYYY-MM-DD.')
    return d


def at_decision(s):
    if s['stop'] != 'decision':
        raise ServiceError('not_at_decision', 'A decision is recorded at the Decision stop, and this session is at %s. Go to '
                                              'the Decision stop first.' % s['stop'].capitalize())


def preview(ctx, session_id, outcome, instructor, approver=None, conditions=None, reason=None, date=None, gate='Gate 0',
            instructor_role=BOARD):
    s = sessions.get_row(ctx, session_id)
    at_decision(s)
    threshold.require_gate(ctx, session_id)  # the threshold, the check for missing information, its follow-ups settled
    payload = {'gate': validate.one_line(gate, 'gate', max_len=40), 'outcome': validate.choice(outcome, 'outcome', OUTCOMES),
               'date': _date(date)}
    for key, value, goes_with, what, stray in (
            ('conditions', conditions, 'approved with conditions', 'conditions the approver set', 'Conditions go'),
            ('reason', reason, 'returned', 'reason it was returned', 'A reason goes')):
        if outcome == goes_with:
            payload[key] = one_line_entry(value, what)
        elif value:
            raise ServiceError('bad_value', '%s with "%s" only.' % (stray, goes_with))
    if s['door'] in PACKET_DOORS:
        pk = adapter.packet(ctx, session_id)
        if pk['missing']:
            raise ServiceError('unanswered', 'The brief is not finished: question %s has no answer yet. The decision is '
                                             'taken on the finished W0 packet.' % pk['missing'][0][1:])
        payload['packet_sha256'] = pk['sha256']
    else:  # A4: the go-ahead is recorded against these documents and answers
        payload['request_sha256'] = sessions.request_sha256(ctx, session_id)
    instructor = validate.one_line(instructor, 'name of the Board member giving the instruction')
    approver = validate.one_line(approver, "approver's name and role", max_len=200, required=False)
    if approver:  # who decided, in the record itself (the Registrar allows a name and role); never in an event payload
        payload['approver'] = approver
    inst = {'instruction_id': 'PRDS-%s-%s' % (session_id[:8], uuid.uuid4().hex[:12]), 'instructor_id': instructor,
            'instructor_role': validate.one_line(instructor_role, 'instructing role'), 'record_type': 'GATE',
            'product_id': registrar_product_id(s), 'payload': payload}
    ctx.pending_decisions[inst['instruction_id']] = (session_id, inst, approver or instructor)
    ctx.store.append_event(session_id, 'decision_previewed', {'instruction_id': inst['instruction_id'], 'outcome': outcome,
                                                              'gate': payload['gate']}, 'operator')
    return {'instruction': inst, 'json': json.dumps(inst, indent=2, ensure_ascii=False, sort_keys=True), 'store': store_path(ctx),
            'decides_on': 'the W0 packet' if 'packet_sha256' in payload else 'a go-ahead to draft'}


def _lines(store, product_id):
    p = os.path.join(store, 'gates', product_id + '.jsonl')
    if not os.path.exists(p):
        return []
    with open(p, encoding='utf-8') as f:
        return [json.loads(l) for l in f if l.strip()]


def _find(store, product_id, record_id):
    return next((r for r in _lines(store, product_id) if r.get('record_id') == record_id), None)


def _notify(store, product_id, rec):
    """Who the Registrar says should be told, as its receipt lists them (registrar.py:228): on a CONFLICT, the
    instructor, the instructors it conflicts with and the AI Risk Officer; otherwise no one. PRD Studio tells no one."""
    if not rec or rec.get('status') != 'CONFLICT':
        return []
    marks = [r for r in _lines(store, product_id) if r.get('conflict_with') == rec['record_id']]
    return [rec['instructor_id']] + [r['instructor_id'] for r in marks] + ['AI Risk Officer']


def identities(inst_or_record):
    """decided_by, instructed_by, instructor_role — as typed; PRD Studio cannot check them (Registrar sign-in is T10)."""
    r = inst_or_record or {}
    return {'decided_by': (r.get('payload') or {}).get('approver') or r.get('instructor_id'),
            'instructed_by': r.get('instructor_id'), 'instructor_role': r.get('instructor_role')}


def record(ctx, session_id, instruction_id):
    s = sessions.get_row(ctx, session_id)
    pending = ctx.pending_decisions.get(instruction_id)
    if not pending or pending[0] != session_id:
        raise ServiceError('not_previewed', 'Preview the decision first, so the exact record is seen before it is written.')
    at_decision(s)
    _, inst, approver = pending
    sha, rsha = inst['payload'].get('packet_sha256'), inst['payload'].get('request_sha256')
    if sha and adapter.packet(ctx, session_id)['sha256'] != sha:
        raise ServiceError('packet_changed', 'An answer changed after this decision was previewed. Preview it again.')
    if rsha and sessions.request_sha256(ctx, session_id) != rsha:
        raise ServiceError('request_changed', 'An answer or a document changed after this decision was previewed. Preview it again.')
    suf = threshold.state(ctx, session_id)
    if not suf['gate']['ok']:
        raise ServiceError(suf['gate']['code'], suf['gate']['message'])
    reg, store = agents.registrar(), store_path(ctx)
    paths.make_private_dir(store)
    with ctx.env_lock:
        saved = os.environ.get('HARNESS_TRACE_ID')
        os.environ['HARNESS_TRACE_ID'] = s['trace_id']
        try:
            receipt = reg.instruct(store, inst)
        except reg.Refusal as e:
            code, message = plain_refusal(str(e))
            ctx.store.append_event(session_id, 'decision_refused', {'instruction_id': instruction_id, 'code': code}, 'registrar')
            raise ServiceError(code, message, registrar_said=str(e))
        except OSError as e:
            raise ServiceError('registrar_store_error', 'PRD Studio could not write to the Registrar store (%s). Check the '
                                                        'folder in Settings. Nothing was recorded.' % type(e).__name__)
        finally:
            if saved is None:
                os.environ.pop('HARNESS_TRACE_ID', None)
            else:
                os.environ['HARNESS_TRACE_ID'] = saved
    problems = reg.verify(store)
    outcome = inst['payload']['outcome']
    with ctx.store.tx() as db:
        for kind, name in (('approver', approver), ('instructor', inst['instructor_id'])):
            db.execute('INSERT INTO personal (session_id, kind, name, created_at) VALUES (?, ?, ?, ?)',
                       (session_id, kind, name, now()))
        db.execute('UPDATE sessions SET status = ?, updated_at = ? WHERE id = ?',
                   ('returned' if outcome == 'returned' else 'approved', now(), session_id))
        payload = {'record_id': receipt['record_id'], 'instruction_id': instruction_id, 'outcome': outcome,
                   'gate': inst['payload']['gate'], 'status': receipt['status'], 'verify_ok': not problems,
                   'registrar_product_id': inst['product_id']}
        for key, value in (('packet_sha256', sha), ('request_sha256', rsha)):
            if value:
                payload[key] = value
        # What it was decided on, beside the fingerprint: the threshold's rules, and the check for missing information
        # (its number, or that it failed and the operator went on with a reason) with its follow-ups.
        rv = suf['review']
        payload.update(rules_version=suf['threshold']['rules_version'], review=rv.get('review') if rv['state'] == 'current' else None,
                       review_state=rv['state'], followups=len([f for f in suf['followups'] if f['current']]))
        ctx.store.append_event(session_id, 'decision_recorded', payload, 'operator')
    return dict(identities(inst), record_id=receipt['record_id'], status=receipt['status'], diff=receipt['diff'],
                notify=receipt['notify'], verify={'ok': not problems, 'problems': problems},
                record=_find(store, inst['product_id'], receipt['record_id']), store=store)


# The session's own event that says what a decision is on changed: decision_stale, which note_change writes when an
# answer's words or the documents really change after an unlocking decision (sessions.save_answer, add_sources,
# remove_source), or a follow-up's answer or dismissal does (threshold.py). An answer saved again with the same words
# writes answer_recorded but changes nothing, so it is not one.
CHANGES = ('decision_stale',)
# What changed, as the screens name it (stale_change): a follow-up's answer, or the reason it was dismissed, is said as
# an answer that changed; the session record keeps the cause itself.
CHANGE_AS = {'answer': 'answer', 'followup': 'answer', 'source': 'source'}


def latest(ctx, session_id, check_packet=True, events=None):
    """The last recorded decision, for the Draft stop: only approved / approved with conditions, WRITTEN, and not
    stale unlock a full draft. Stale: its fingerprint (packet_sha256 on the interview doors, request_sha256 on the
    document doors) no longer matches, or a decision_stale event followed it. stale_cause (D45), when stale: 'changed'
    if an answer or a document changed after it (the session's own events say so); 'intake_wording' if none did and
    the intake record rebuilt from the same answers no longer matches, because the Assembler now words it differently.
    stale_change, when an answer or a document changed: what changed, from the decision_stale events' causes ('answer',
    'source', or 'both'), so the refusal and the screens name it (an interview session with a document added is not "an
    answer changed"). note_change writes one decision_stale for each cause after a decision."""
    ev = ctx.store.events(session_id) if events is None else events
    rec = [e for e in ev if e['kind'] == 'decision_recorded']
    if not rec:
        return None
    p = dict(rec[-1]['payload'], recorded_at=rec[-1]['ts'], seq=rec[-1]['seq'])
    if check_packet and p.get('packet_sha256'):
        p['packet_matches'] = adapter.packet(ctx, session_id)['sha256'] == p['packet_sha256']
    if check_packet and p.get('request_sha256'):
        p['request_matches'] = sessions.request_sha256(ctx, session_id) == p['request_sha256']
    # A go-ahead recorded before the check for missing information existed (change sufficiency-threshold: its event has
    # no review_state) is not on what a decision now needs, so it is decided again, after the check (cause check_added).
    before_check = 'review_state' not in rec[-1]['payload'] and p['outcome'] in UNLOCKING and p['status'] == 'WRITTEN'
    p['stale'] = before_check or p.get('packet_matches') is False or p.get('request_matches') is False or any(
        e['kind'] == 'decision_stale' and e['seq'] > p['seq'] for e in ev)
    if p['stale']:
        changes = [e for e in ev if e['kind'] in CHANGES and e['seq'] > p['seq']]
        p['stale_cause'] = 'check_added' if before_check else 'intake_wording' if p.get('packet_matches') is False and not changes else 'changed'
        causes = {CHANGE_AS[c] for c in (e['payload'].get('cause') for e in changes) if c in CHANGE_AS}
        if causes:
            p['stale_change'] = 'both' if len(causes) == 2 else causes.pop()
    p['unlocks_draft'] = p['outcome'] in UNLOCKING and p['status'] == 'WRITTEN' and not p['stale']
    return p


def run_decision(ctx, s, attempt):
    """The decision a draft ran under (the last one recorded before its run_started), as a receipt summary with its
    conditions or reason from the Registrar record; None when a rehearsal skip let it run."""
    ev = ctx.store.events(s['id'])
    start = next((e['seq'] for e in ev if e['kind'] == 'run_started' and e['payload'].get('attempt') == attempt), None)
    marks = [e for e in ev if e['kind'] in ('decision_recorded', 'decision_skipped_rehearsal') and (start is None or e['seq'] < start)]
    if not marks or marks[-1]['kind'] != 'decision_recorded':
        return None
    p, rec, problems = marks[-1]['payload'], None, None
    pid = p.get('registrar_product_id') or s['product_id']
    try:
        store = store_path(ctx)
        rec, problems = _find(store, pid, p['record_id']), agents.registrar().verify(store)
    except (ServiceError, OSError):
        store = None
    out = dict(identities(rec), record_id=p['record_id'], outcome=p['outcome'], status=p['status'], gate=p['gate'],
               recorded_at=marks[-1]['ts'], chain_ok=problems == [], notify=_notify(store, pid, rec) if store else [])
    for key in ('conditions', 'reason'):
        if rec and rec['payload'].get(key):
            out[key] = rec['payload'][key]
    return out


def state(ctx, session_id, check_packet=True):
    """decision_state: none | unlocks | returned | conflict | stale | skipped. A rehearsal skip counts only while no
    decision was recorded after it; a decision recorded later always wins."""
    ev = ctx.store.events(session_id)
    marks = [e['kind'] for e in ev if e['kind'] in ('decision_recorded', 'decision_skipped_rehearsal')]
    if not marks:
        return 'none'
    if marks[-1] == 'decision_skipped_rehearsal':
        return 'skipped'
    d = latest(ctx, session_id, check_packet, ev)
    if d['outcome'] == 'returned':
        return 'returned'
    if d['status'] == 'CONFLICT':
        return 'conflict'
    return 'stale' if d['stale'] else 'unlocks'


def note_change(ctx, session_id, cause):
    """An answer or a document changed. The change is recorded as it is; if the last decision unlocked the draft, it is
    marked stale (decision_stale), so a new decision can be recorded: once for each cause, answer or source, so what
    changed can be named when both did."""
    st = state(ctx, session_id, check_packet=False)
    if st not in ('unlocks', 'stale'):
        return None
    last = latest(ctx, session_id, check_packet=False)
    if st == 'stale' and last.get('stale_change') in (CHANGE_AS.get(cause, cause), 'both'):
        return None
    return ctx.store.append_event(session_id, 'decision_stale', {'record_id': last['record_id'], 'cause': cause})


def receipt(ctx, session_id):
    s = sessions.get_row(ctx, session_id, live=False)
    last = latest(ctx, session_id, check_packet=not s['purged_at'])
    if not last:
        raise ServiceError('no_decision', 'No decision has been recorded for this session yet.')
    store = store_path(ctx)
    problems = agents.registrar().verify(store)
    pid = last.get('registrar_product_id') or s['product_id']  # decisions recorded before D30 used the slug alone
    rec = _find(store, pid, last['record_id'])
    return dict(identities(rec), decision=last, record=rec, store=store, verify={'ok': not problems, 'problems': problems},
                notify=_notify(store, pid, rec),
                message=None if rec else 'The Registrar store chosen in Settings does not hold this record; it was written to another store.')


def register(registry, ctx):
    registry.add('decision.preview', functools.partial(preview, ctx))
    registry.add('decision.record', functools.partial(record, ctx))
    registry.add('decision.receipt', functools.partial(receipt, ctx))
