"""Stops: the route through a session — start, tell, brief, decision, draft, files (sessions.stop, schema 2).

sessions.advance moves a session to the next stop, or back where the route allows it (brief → tell; decision → tell after
a returned decision; draft → decision when the decision is stale or a conflict, so a new one can be recorded). Tell →
Brief needs the information threshold met; Brief → Decision, and a rehearsal's skip of the decision, the whole gate before
a decision (threshold.py: the threshold, the check for missing information on the current material, its follow-ups settled). Going to an earlier stop already passed is not a move: the app shows that stop and the session
stays where it is. Every move is written to the session record as stop_changed {from, to}.
"""
import functools

import decision
import sessions
import threshold
from protocol import ServiceError
from store import now

STOPS = ('start', 'tell', 'brief', 'decision', 'draft', 'files')
NAMES = {k: k.capitalize() for k in STOPS}
NEXT = {'tell': 'brief', 'brief': 'decision', 'decision': 'draft', 'draft': 'files'}
# What made a decision stale, by its decision_stale event's cause (decision.latest's stale_change).
CHANGED = {'answer': 'An answer changed', 'source': 'A document was added or taken out',
           'both': 'An answer changed and a document was added or taken out'}


def latest_run(ctx, session_id):
    return ctx.store.one('SELECT * FROM runs WHERE session_id = ? ORDER BY attempt DESC LIMIT 1', (session_id,))


def decision_block(ctx, session_id):
    """Why the recorded decision does not unlock the full draft (plain English), or None when it does."""
    d = decision.latest(ctx, session_id)
    if d is None:
        return "No decision has been recorded yet. Record the approver's decision first."
    if d['outcome'] == 'returned':
        return ('The decision was "returned", so the full draft stays locked. Go back to Tell to change the answers, '
                'then ask for a new decision.')
    if d['status'] == 'CONFLICT':
        return ("The Registrar recorded this decision as a conflict with another Board member's decision, so it does "
                'not unlock the full draft. Ask the Board to settle it, then record the decision again.')
    if d['stale'] and d.get('stale_cause') == 'check_added':  # D50: recorded before the check existed
        return ('This decision was recorded before PRD Builder checked for missing information before a decision, so it '
                'does not unlock the full draft now. Go back to the Decision stop, check for missing information on the '
                'Brief, settle its follow-up questions, then record the decision again.')
    if d['stale'] and d.get('stale_cause') == 'intake_wording':  # D45: the Assembler's template, not the session, changed
        return ("The Assembler's intake record has been worded differently since the decision was recorded, though no answer "
                'changed, so the decision is not on the intake record as it is now. Go back to the Decision stop and '
                'record the decision again on the new intake record.')
    if d['stale']:  # what changed, from the session's own decision_stale (its cause), not from the kind of decision
        what = CHANGED.get(d.get('stale_change'), 'An answer or a document changed')
        return ('%s after the decision was recorded, so the decision is not on what the session holds now. '
                'Go back to the Decision stop and record a new decision.' % what)
    if not d['unlocks_draft']:
        return 'The Registrar did not write this decision, so it does not unlock the full draft.'
    return None


def skip_block(ctx, s):
    """Why a rehearsal's skip no longer stands in for the decision, or None: the skip passed the gate before a decision
    (D50), and an answer or a document changed since, so the check for missing information it passed is out of date."""
    g = threshold.state(ctx, s['id'])['gate']
    if g['ok']:
        return None
    return ('%s The decision was skipped before this changed, so the skip no longer covers it: go back to the Decision '
            'stop, check again on the Brief, then skip the decision again.' % g['message'])


def draft_block(ctx, s):
    """None if a full draft may start for session row `s`: the decision unlocks it, or a rehearsal skipped it (and no
    decision was recorded after the skip: a later decision, a returned one included, always wins) and the gate it
    passed still holds."""
    if s['rehearsal'] and decision.state(ctx, s['id']) == 'skipped':
        return skip_block(ctx, s)
    return decision_block(ctx, s['id'])


def _to_brief(ctx, s, skip):
    if not sessions.current_answers(ctx, s['id']) and not sessions.sources(ctx, s['id']):
        raise ServiceError('nothing_yet', 'Record at least one answer, or add a document, before going to the Brief.')
    # The information threshold (change sufficiency-threshold): "Block until met".
    threshold.require_threshold(ctx, s['id'], 'brief')
    return []


def _to_decision(ctx, s, skip):
    """Brief -> Decision: the gate before a decision (threshold.py), so a decision is never asked for before it passes."""
    threshold.require_gate(ctx, s['id'])
    return []


def _back_to_tell(ctx, s, skip):
    d = decision.latest(ctx, s['id'], check_packet=False)
    if not d or d['outcome'] != 'returned':
        raise ServiceError('not_returned', 'A session goes back to Tell from the Decision stop only after a decision that '
                                           'was returned. You can still look at Tell.')
    return []


def _to_draft(ctx, s, skip):
    block = decision_block(ctx, s['id'])
    if block is None:
        return []
    if skip and not s['rehearsal']:
        raise ServiceError('no_skip', 'Only a rehearsal can skip the decision. This session makes a live draft, so it '
                                      'needs a recorded decision.')
    # A rehearsal may skip only while no decision has been recorded: a skip never overrides a named person's decision.
    # Skipped before, and back at Decision after a change, it skips again (on the check made since).
    undecided = decision.state(ctx, s['id']) in ('none', 'skipped')
    if skip and not undecided:
        raise ServiceError('decided_already', 'A decision has been recorded for this session, so it can\'t be skipped. '
                                              'Record a new decision instead.')
    if skip:
        threshold.require_gate(ctx, s['id'])  # a skip stands in for the decision, so it passes the same gate first
        return [('decision_skipped_rehearsal', {})]
    raise ServiceError('decision_locked', block + (' Because this is a rehearsal, you can also skip the decision.'
                                                   if s['rehearsal'] and undecided else ''))


def _back_to_decision(ctx, s, skip):
    """draft → decision, only so a new decision can be recorded: the last one is stale or a conflict, or a rehearsal's
    skip no longer covers what changed since (skip_block)."""
    st = decision.state(ctx, s['id'])
    if st not in ('stale', 'conflict') and not (st == 'skipped' and skip_block(ctx, s)):
        raise ServiceError('stop_passed', 'Decision is a stop this session has already passed. You can look at it; the '
                                          'session stays at Draft.')
    if ctx.store.one('SELECT 1 AS x FROM runs WHERE session_id = ? AND ended_at IS NULL', (s['id'],)):
        raise ServiceError('draft_running', 'The draft is still running. Stop it, or let it finish, before recording a new decision.')
    return []


def _to_files(ctx, s, skip):
    run = latest_run(ctx, s['id'])
    if run is None:
        raise ServiceError('no_draft', 'Start the full draft first. Files opens when a draft has finished.')
    if run['status'] == 'running':
        raise ServiceError('draft_running', 'The draft is still running. Files opens when it has finished.')
    if run['status'] != 'complete':
        raise ServiceError('draft_unfinished', 'The last draft did not finish (it was %s). Start it again; Files opens '
                                               'when a draft has finished.' % run['status'])
    return []


MOVES = {('tell', 'brief'): _to_brief, ('brief', 'tell'): lambda ctx, s, skip: [],
         ('brief', 'decision'): _to_decision, ('decision', 'tell'): _back_to_tell,
         ('decision', 'draft'): _to_draft, ('draft', 'decision'): _back_to_decision, ('draft', 'files'): _to_files}


def advance(ctx, session_id, to, skip=False):
    s = sessions.get_row(ctx, session_id)
    if to not in STOPS:
        raise ServiceError('bad_value', 'The stop must be one of: %s.' % ', '.join(STOPS))
    if not isinstance(skip, bool):
        raise ServiceError('bad_value', 'Skip must be true or false.')
    cur = s['stop']
    if to == cur:
        raise ServiceError('same_stop', 'This session is already at %s.' % NAMES[to])
    check = MOVES.get((cur, to))
    if check is None:
        if STOPS.index(to) < STOPS.index(cur):
            raise ServiceError('stop_passed', '%s is a stop this session has already passed. You can look at it; the '
                                              'session stays at %s.' % (NAMES[to], NAMES[cur]))
        nxt = NEXT.get(cur)
        raise ServiceError('stop_out_of_order', ('From %s the next stop is %s.' % (NAMES[cur], NAMES[nxt])) if nxt
                           else 'There is no stop after %s.' % NAMES[cur])
    extra = check(ctx, s, skip)
    with ctx.store.tx() as db:
        db.execute('UPDATE sessions SET stop = ?, updated_at = ? WHERE id = ?', (to, now(), session_id))
        for kind, payload in extra:
            ctx.store.append_event(session_id, kind, payload, 'operator')
        ctx.store.append_event(session_id, 'stop_changed', {'from': cur, 'to': to}, 'operator')
    return sessions.get(ctx, session_id)


def register(registry, ctx):
    registry.add('sessions.advance', functools.partial(advance, ctx))
