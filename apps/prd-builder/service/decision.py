"""Decision stop (D16). The operator records, on a named approver's instruction, one of the Registrar's three outcomes.

preview() builds the exact GATE instruction and keeps it; record() hands that same instruction to registrar.instruct()
(in process: the Registrar reads HARNESS_TRACE_ID when instruct() runs, registrar.py:221, so it is set around the
call), runs registrar.verify(), and keeps only ids, the outcome and the verify result in the session record.
The app decides nothing: the Registrar's own checks (role, outcome, replay, control characters) are surfaced as is.
"""
import datetime
import functools
import hashlib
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
    ('unreadable', 'registrar_store_unreadable', 'The Registrar could not read its own store, so it refused to write. Check the store in Set up.'),
]


def store_path(ctx):
    store = settings.get_value(ctx, 'registrar_store')
    if paths.within(ctx.repo, store):  # a store chosen before D23; nothing is written there
        raise ServiceError('bad_setting', settings.IN_REPO + ' Choose another folder in Set up.')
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
    return {'instruction': inst, 'json': instruction_json(inst), 'store': store_path(ctx),
            'decides_on': 'the W0 packet' if 'packet_sha256' in payload else 'a go-ahead to draft'}


def instruction_json(inst):
    """The instruction exactly as the Decision shows it (decision.preview's `json`), and as the Board member is sent it."""
    return json.dumps(inst, indent=2, ensure_ascii=False, sort_keys=True)


# B82 (David Reed, 2026-11-18): the Board member's approval is given outside PRD Builder. The app builds the request to
# send them, fingerprints it, and keeps where the approval is and the day it was given, in the session's own event (the
# Registrar's instruction and record are unchanged). It cannot check who approved. A practice run has no real Board.
# 128, because the reference is kept in the session's event, whose strings are short tokens (store.MAX_EVENT_STRING). A longer
# one passed the form and was written to the Registrar before the event store refused it (B84); it is refused first now.
BOARD_REF_MAX = 128
BOARD_KEYS = ('board_confirmed', 'board_ref', 'board_date', 'board_request_sha256', 'board_problem')


def request_fingerprint(inst):
    return hashlib.sha256(instruction_json(inst).encode('utf-8')).hexdigest()


def _outcome_words(outcome):
    return outcome[:1].upper() + outcome[1:]


def request_text(ctx, s, inst, fingerprint):
    p = inst['payload']
    suf = threshold.state(ctx, s['id'])['review']
    check = {'current': 'The check for missing information was run and its follow-ups are settled.',
             'dismissed': 'The check for missing information failed twice; the operator went on with a reason.'}.get(
        suf['state'], 'The check for missing information was not run.')
    lines = ['PRD Builder: decision request', '',
             'Please confirm that you approve exactly the decision below. PRD Builder cannot check who approves, so reply to the',
             'person who sent you this; they will record where your approval is kept.', '',
             'Product:  %s' % s['product'], 'Outcome:  %s' % _outcome_words(p['outcome'])]
    if p.get('conditions'):
        lines.append('Conditions:  %s' % p['conditions'])
    if p.get('reason'):
        lines.append('Reason:  %s' % p['reason'])
    lines += ['Decided by:  %s' % p['approver'] if p.get('approver') else 'Decided by:  (not named)',
              'On the instruction of:  %s, %s' % (inst['instructor_id'], inst['instructor_role']),
              'Date:  %s' % p['date'],
              'Decided on:  %s' % ('the finished W0 packet' if 'packet_sha256' in p else 'a go-ahead to draft, on the documents and answers'),
              'Check:  %s' % check, '',
              '--- The exact instruction the Registrar will be given ---', instruction_json(inst), '',
              'Fingerprint of the instruction above (SHA-256):', fingerprint, '']
    return '\n'.join(lines)


def request(ctx, session_id, instruction_id):
    """The request to send the Board member for a previewed decision: its text, its fingerprint (SHA-256 of the exact
    instruction), and a file name. A practice run has none."""
    s = sessions.get_row(ctx, session_id)
    pending = ctx.pending_decisions.get(instruction_id)
    if not pending or pending[0] != session_id:
        raise ServiceError('not_previewed', 'Preview the decision first, so the request names exactly what will be recorded.')
    if s['rehearsal']:
        return {'practice': True}
    inst = pending[1]
    fp = request_fingerprint(inst)
    stem = re.sub(r'[^A-Za-z0-9_.-]', '', s['product_id']) or 'PRD'
    return {'practice': False, 'fingerprint': fp, 'text': request_text(ctx, s, inst, fp), 'name': '%s_Board_approval_request.txt' % stem}


def _local_day(stamp):
    """The day a stored time (UTC, ending in Z) falls on in the operator's own time zone: the day they type is theirs, so the
    day the session began is read the same way."""
    when = datetime.datetime.fromisoformat(str(stamp).replace('Z', '+00:00'))
    return when.astimezone().date().isoformat()


# B84: how a typed day is read, one rule held in three places that must agree (here, shared/board.ts readBoardDay, and the
# browser mock through that file), and tested against one table (tests/fixtures/board_dates.json). A harmless slip is read
# as it was meant: spaces around it, one trailing . , ; or : (copied from a sentence), a typographic dash for the hyphen,
# and slashes or dots between a year-first day. A day written day first or month first is never guessed at: 03-04-2026 is
# two different days, so it is refused and the year-first words are said.
_BOARD_SPACES = ' \t\u00a0\u2002\u2003\u2007\u2009\u202f\u3000\ufeff'
_BOARD_DASHES = re.compile('[\u2010-\u2015\u2212\ufe58\ufe63\uff0d]')
_BOARD_SHOWN_MAX = 40


def read_board_day(typed, today):
    """The day a typed text means, as {'day': 'YYYY-MM-DD'}, or {'problem': what to say}; `today` (a date) is the example."""
    t = typed.strip(_BOARD_SPACES)
    if t and t[-1] in '.,;:':
        t = t[:-1].strip(_BOARD_SPACES)
    t = _BOARD_DASHES.sub('-', t)
    year = re.fullmatch(r'([0-9]{4})([-/.])([0-9]{2})\2([0-9]{2})', t)
    if year:
        try:
            datetime.date(int(year.group(1)), int(year.group(3)), int(year.group(4)))
            return {'day': '%s-%s-%s' % (year.group(1), year.group(3), year.group(4))}
        except ValueError:
            pass
    first = re.fullmatch(r'[0-9]{1,2}[-/.][0-9]{1,2}[-/.][0-9]{4}', t) is not None
    chars = typed.strip(_BOARD_SPACES)
    seen = chars[:_BOARD_SHOWN_MAX] + '\u2026' if len(chars) > _BOARD_SHOWN_MAX else chars
    say = 'I read \u201c%s\u201d as the date' % seen
    how = 'write it as YYYY-MM-DD, for example %s, so the approval is not confirmed.' % today.isoformat()
    if first:
        return {'problem': '%s. Dates are written year first: %s' % (say, how)}
    return {'problem': '%s, which is not a real date. Write it as YYYY-MM-DD, for example %s, so the approval is not confirmed.'
                       % (say, today.isoformat())}


def board_status(s, inst, ref, date, today=None):
    """What the record keeps about the Board approval, from the reference and the day the operator gave. Confirmed only with
    both, the day real, not in the future and not before the session began; otherwise it is recorded as not confirmed, with
    what is missing when something was given. A reference too long or over two lines is refused, so nothing is written.
    A practice run keeps nothing."""
    if s['rehearsal']:
        return {}
    ref = validate.one_line(ref, 'reference to where the approval is', max_len=BOARD_REF_MAX, required=False)
    typed = date if isinstance(date, str) else ''
    out = {'board_request_sha256': request_fingerprint(inst)}
    today = today or datetime.date.today()
    problem = day = None
    if typed.strip(_BOARD_SPACES):
        read = read_board_day(typed, today)
        if 'problem' in read:
            problem = read['problem']
        else:
            day = read['day']
            if day > today.isoformat():
                problem = 'The date they approved is in the future, so the approval is not confirmed.'
            elif day < _local_day(s['created_at']):
                problem = 'The date they approved is before this session began, so the approval is not confirmed.'
    if problem is None and ref and not typed.strip(_BOARD_SPACES):
        problem = 'Add the date they approved.'
    elif problem is None and day and not ref:
        problem = 'Say where the approval is.'
    if problem is None and ref and day:
        return dict(out, board_confirmed=True, board_ref=ref, board_date=day)
    return dict(out, board_confirmed=False, **({'board_problem': problem} if problem else {}))


def stored_board(board):
    """The Board approval's mark as the session's event keeps it. An event holds short tokens (store.MAX_EVENT_STRING), so a
    problem that quotes what the operator typed (B84) is kept as the fixed sentence for its kind; the Receipt shows the
    full words at the time. Everything else is kept as it is."""
    problem = board.get('board_problem')
    if not problem or not problem.startswith('I read \u201c'):
        return board
    kept = ('The date they approved was not written year first, so the approval is not confirmed.' if 'Dates are written year first' in problem
            else 'The date they approved is not a real date (write it as YYYY-MM-DD), so the approval is not confirmed.')
    return dict(board, board_problem=kept)


def board_listing(payload):
    """B82: the Board-approval mark a decision_recorded event carries, as the replies say it. A practice run keeps none,
    and a decision recorded before B82 carries none, and none is claimed for it."""
    return {k: payload[k] for k in BOARD_KEYS if k in payload}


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
    instructor, the instructors it conflicts with and the AI Risk Officer; otherwise no one. PRD Builder tells no one."""
    if not rec or rec.get('status') != 'CONFLICT':
        return []
    marks = [r for r in _lines(store, product_id) if r.get('conflict_with') == rec['record_id']]
    return [rec['instructor_id']] + [r['instructor_id'] for r in marks] + ['AI Risk Officer']


def identities(inst_or_record):
    """decided_by, instructed_by, instructor_role — as typed; PRD Builder cannot check them (Registrar sign-in is T10)."""
    r = inst_or_record or {}
    return {'decided_by': (r.get('payload') or {}).get('approver') or r.get('instructor_id'),
            'instructed_by': r.get('instructor_id'), 'instructor_role': r.get('instructor_role')}


def listing(payload):
    """B81: the approver-list mark a decision_recorded event carries (on_list, and list_set_up when listed), as the replies
    say it. A decision recorded before B81 carries none, and none is claimed for it."""
    return {k: payload[k] for k in ('on_list', 'list_set_up') if payload.get(k)}


def record(ctx, session_id, instruction_id, board_ref=None, board_date=None):
    s = sessions.get_row(ctx, session_id)
    pending = ctx.pending_decisions.get(instruction_id)
    if not pending or pending[0] != session_id:
        raise ServiceError('not_previewed', 'Preview the decision first, so the exact record is seen before it is written.')
    at_decision(s)
    _, inst, approver = pending
    board = board_status(s, inst, board_ref, board_date)  # before anything is written: a reference too long is refused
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
            raise ServiceError('registrar_store_error', 'PRD Builder could not write to the Registrar store (%s). Check the '
                                                        'folder in Set up. Nothing was recorded.' % type(e).__name__)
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
        # B81: was who decided on the approver list as it stood now? The app's own mark, in the session's event (a flag
        # and a date); the sealed Registrar record is not changed to carry it.
        marked = settings.approver_status(ctx, approver, inst['instructor_id'])
        payload.update(marked)
        payload.update(stored_board(board))  # B82: the Board approval's mark, in the session's event; none in a practice run
        for key, value in (('packet_sha256', sha), ('request_sha256', rsha)):
            if value:
                payload[key] = value
        # What it was decided on, beside the fingerprint: the threshold's rules, and the check for missing information
        # (its number, or that it failed and the operator went on with a reason) with its follow-ups.
        rv = suf['review']
        payload.update(rules_version=suf['threshold']['rules_version'], review=rv.get('review') if rv['state'] == 'current' else None,
                       review_state=rv['state'], followups=len([f for f in suf['followups'] if f['current']]))
        ctx.store.append_event(session_id, 'decision_recorded', payload, 'operator')
    return dict(identities(inst), **marked, **board, record_id=receipt['record_id'], status=receipt['status'], diff=receipt['diff'],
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
    out = dict(identities(rec), **listing(p), **board_listing(p), record_id=p['record_id'], outcome=p['outcome'], status=p['status'], gate=p['gate'],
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
    return dict(identities(rec), **listing(last), **board_listing(last), decision=last, record=rec, store=store, verify={'ok': not problems, 'problems': problems},
                notify=_notify(store, pid, rec),
                message=None if rec else 'The Registrar store chosen in Set up does not hold this record; it was written to another store.')


def register(registry, ctx):
    registry.add('decision.preview', functools.partial(preview, ctx))
    registry.add('decision.request', functools.partial(request, ctx))
    registry.add('decision.record', functools.partial(record, ctx))
    registry.add('decision.receipt', functools.partial(receipt, ctx))
