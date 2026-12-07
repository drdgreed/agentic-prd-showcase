"""Interview adapter: the script, live checks on an answer, and the brief and W0 packet — all from interview.py.

Nothing here adds a question, rephrases one, or judges an answer: SCRIPT is interview.SCRIPT itself, the checks are
interview.py's own DK, JUDGMENT_RX and screen_t6 plus ingest.py's INJECTION_RX, and the brief and packet are
interview.brief_from() and interview.packet() (pure functions).
"""
import hashlib
import re

import agents
from protocol import ServiceError

_iv = agents.interview()
_ing = agents.ingest()
SCRIPT = _iv.SCRIPT
QUESTIONS = dict(SCRIPT)
DONT_KNOW = "I don't know"  # what interview_live.py records for an empty answer

MESSAGES = {
    'dont_know': 'Recorded as "I don\'t know". The draft will mark this question open; nobody will press for an answer.',
    't6': 'Because this describes a decision about people, Legal and the Data Protection Officer review it first. '
          'That step is mandatory.',
    'instruction_like': 'Worded like an instruction; kept as written for a person to review.',
    # D29: until subtask T3 escapes answers in the intake record (interview.py:48 inlines them as typed; gates.py:56
    # reads a line starting '#' as a heading with no source tag), these would make every full draft fail its checks.
    'heading_like': 'A line of this answer starts with "#", which the intake record would read as a heading. Reword it: '
                    'for example "Number 1 priority is…" instead of "#1 priority is…", or "Number of tenants" instead of '
                    '"# of tenants".',
    'breaks_table': 'The intake record puts this answer in a table, so it must be one line with no "|". Join the lines, '
                    'and write "or" or "/" instead of "|".',
}
HEADING_RX = re.compile(r'^[ \t]*#', re.M)
TABLE_QUESTIONS = ('q3', 'q5', 'q6', 'q7')  # the answers the intake record puts in a table (D29)
BREAKS_RECORD = ('heading_like', 'breaks_table')


def t6_questions():
    """The questions screen_t6() reads, found by asking it rather than by copying its list."""
    return [k for k, _ in SCRIPT if _iv.screen_t6({k: 'hiring'})]


def script():
    return {'notice': _iv.ART50, 'refusal': _iv.REFUSAL, 'dont_know': DONT_KNOW, 't6_questions': t6_questions(),
            'questions': [{'id': k, 'text': q} for k, q in SCRIPT]}


def mentions_people(text):
    """Whether words read like a decision about people, by screen_t6's own words (asked of a question it reads)."""
    return bool(text and _iv.screen_t6({t6_questions()[0]: text}))


def require_qid(qid):
    if qid not in QUESTIONS:
        raise ServiceError('bad_value', 'There is no question "%s". The questions are q1 to q%d.' % (qid, len(SCRIPT)))
    return qid


def check(qid, text=None):
    """What the app should show beside an answer as it is typed. Flags are facts about the words, not judgments."""
    require_qid(qid)
    v = text.strip() if isinstance(text, str) else ''
    dont_know = not v or bool(_iv.DK.match(v))
    judgment = bool(v and _iv.JUDGMENT_RX.search(v))
    t6 = bool(v and _iv.screen_t6({qid: v}))
    instruction_like = bool(v and _ing.INJECTION_RX.search(v))
    heading_like = bool(HEADING_RX.search(v))
    breaks_table = qid in TABLE_QUESTIONS and ('|' in v or '\n' in v or '\r' in v)
    flags = [f for f, on in (('dont_know', dont_know), ('judgment', judgment), ('t6', t6),
                             ('instruction_like', instruction_like), ('heading_like', heading_like),
                             ('breaks_table', breaks_table)) if on]
    messages = [{'flag': f, 'text': _iv.REFUSAL if f == 'judgment' else MESSAGES[f]} for f in flags]
    return {'qid': qid, 'dont_know': dont_know, 'judgment': judgment, 'refusal': _iv.REFUSAL if judgment else None,
            't6': t6, 'instruction_like': instruction_like, 'heading_like': heading_like, 'breaks_table': breaks_table,
            'flags': flags, 'messages': messages}


def _request(ctx, session_id):
    import sessions  # sessions imports this module; import here to avoid a cycle
    import threshold
    s = sessions.get_row(ctx, session_id)
    names = sessions.names(ctx, session_id)
    req = {'product': s['product'], 'requester': names.get('requester'), 'language': s['language']}
    # The follow-ups and the check's review block, as request.yaml carries them (doors.build_request), so the brief and
    # the packet are the ones the Assembler writes: a dismissed check says so in both (interview.check_dismissed).
    req.update(threshold.request_parts(ctx, session_id))
    answers = sessions.current_answers(ctx, session_id)
    return dict(req, answers=answers), answers


def t6(ctx, session_id):
    """What the T6 screen matches for this session, as the packet routes it: the Assembler's sufficiency.t6_screen over
    the answers and the follow-ups the requester answered (by id), so the Brief's Legal and DPO band and the packet agree."""
    req, _answers = _request(ctx, session_id)
    return agents.sufficiency().t6_screen(req)


def brief(ctx, session_id):
    req, answers = _request(ctx, session_id)
    t6 = agents.sufficiency().t6_screen(req)
    return {'markdown': _iv.brief_from(req, answers, t6), 't6': bool(t6), 't6_questions': t6}


def packet(ctx, session_id):
    """The exact W0 packet interview.py writes for this session's request.yaml, and its sha256. It lists the follow-ups of
    the check for missing information and how each was settled (interview.threshold_section), so the decision's
    fingerprint covers them."""
    req, answers = _request(ctx, session_id)
    md = _iv.packet(req, answers, req['language'])
    return {'markdown': md, 'sha256': hashlib.sha256(md.encode('utf-8')).hexdigest(),
            'missing': [k for k, _ in SCRIPT if k not in answers]}


def register(registry, ctx):
    registry.add('interview.script', script)
    registry.add('interview.check', check)
