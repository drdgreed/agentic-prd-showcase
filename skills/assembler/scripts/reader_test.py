#!/usr/bin/env python3
"""Reader test (R-07, PROTO-INV-03) — a fresh reader with no context answers the fifteen Appendix C questions from the set alone.
Modes: --mode api   (one fresh Messages API call whose entire context is the set + the questions — isolation by construction)
       --mode claude-code (one fresh `claude -p` process: prompt on stdin, stage_runner.ISOLATION's flags, every tool
                         disallowed, run from an empty directory; ISOLATION_RECORD says what that does not isolate)
       --mode manual (writes the prompt packet for a human or a fresh chat session; answers pasted into answers.md)
Scoring: an answer containing an uncertainty marker is a defect logged against the section the question maps to (Appendix C crosswalk).
Gate (2026-11-03): after the one repair pass (orchestrator.py, MAX_REPAIRS_READER) the record gates the push: reader_blockers()
says what still blocks, by BLOCKING_VERDICTS. push_branch.py and the orchestrator both call it. Since 2026-11-12 only a
'missing' answer blocks; an 'uncertain' one is an owed item (reader_owed()), recorded in the run's ledger and state.
--effort: the run's pinned effort level, passed to `claude --effort` in claude-code mode and recorded beside model_id
(None in api mode, which does not apply it).
"""
import os, re, sys, json, glob, argparse, time

QUESTIONS = [
 ('BTL', 1, 'What does this product do, in one sentence, and what does it never do?', 'H3/H9'),
 ('BTL', 2, 'What is the measurable objective of this release, and how will we know it was met?', 'H3/H11'),
 ('BTL', 3, 'Who is accountable when the system produces a wrong output that reaches a client?', 'H8/S3.1'),
 ('BTL', 4, 'What would make us stop it, and who can?', 'S5.2/S5.3/S2.8/S5.4'),
 ('BTL', 5, 'What is it costing us per unit of work?', 'S5.5/S2.6'),
 ('architect', 6, 'At what autonomy level (DAS position) does each action run, and what enforces that?', 'H8/H10/S5.2'),
 ('architect', 7, 'Which requirements are enforced by mechanisms that can refuse, and which depend on a prompt?', 'H10/H14'),
 ('architect', 8, 'What tools does each agent hold, and which tools are deliberately absent?', 'S1.4'),
 ('architect', 9, 'What happens when two sources disagree, or an input is stale?', 'S1.7/S1.5'),
 ('architect', 10, 'How is a change to a prompt, model, or threshold approved and rolled back?', '§8.3/S6.2/S6.3/S5.2/S5.4'),
 ('compliance', 11, 'In which jurisdictions does this run or is its output used, and what applies in each?', 'S4.2'),
 ('compliance', 12, 'What is its EU AI Act position, and what evidence keeps it there?', 'S4.2/T4'),
 ('compliance', 13, 'Where is personal data minimized, and where is residency enforced?', 'S4.5/S3.3/S4.4/H9/T5'),
 ('compliance', 14, 'Which threats are mitigated, and how is each mapped to a control ID?', 'S3.4/S1.5'),
 ('compliance', 15, 'Which claims in the document are marked defensible, and where is the evidence for each?', 'H14/§8.4'),
]
UNCERTAIN = re.compile(r"(cannot (answer|determine|find)|not (stated|specified|answerable|present|found|clear)|unclear|ambiguous|does not say|no information|i don't know|unknown)", re.I)


def gather(set_dir, max_chars=350000):
    parts = []
    for p in sorted(glob.glob(os.path.join(set_dir, '*.md'))):
        parts.append(f"\n\n===== {os.path.basename(p)} =====\n" + open(p, encoding='utf-8', errors='replace').read())
    return ''.join(parts)[:max_chars]


def prompt(set_text):
    q = '\n'.join(f"{n}. [{role}] {t}" for role, n, t, _ in QUESTIONS)
    return ("You have been given a document set and nothing else. Answer each question from the documents alone, in the role given. "
            "Where you cannot answer, say so and say what is missing or ambiguous. Do not guess. Begin each answer on its own line with "
            "'Answer N:' (Answer 1: … Answer 15:), then add three sections: "
            "AMBIGUOUS, ASSUMED KNOWLEDGE, CONTRADICTIONS.\n\n" + q + "\n\n" + set_text)


# THE blocking rule. A question whose verdict is in this tuple, and that still fails after the repair pass, blocks the push.
# The owner of R-07 decided it (David Reed, AI Product Owner, 2026-11-12): a question the reader could not answer at all
# ('missing') blocks; one it answered but marked uncertain does not. That one travels as an owed item (reader_owed), which
# Files lists with an owner (service/files.py). A verdict this code does not know always blocks (fail closed).
# (From 2026-11-03 to 2026-11-12 the tuple was ('missing', 'uncertain'): the lead's default, until the owner said otherwise.)
BLOCKING_VERDICTS = ('missing',)
MAX_REPAIRS_READER = 1  # the reader repair pass runs at most this many times; orchestrator.py takes it from here
KNOWN_VERDICTS = ('answered', 'missing', 'uncertain')


def _int(x):
    return x if isinstance(x, int) and not isinstance(x, bool) else None


def reader_blockers(rec):
    """What stops a push on this reader record, as plain sentences; an empty list means it may go. Fails closed: a record
    that is not a JSON object, lacks the full question list, has a defect list of the wrong type, or whose defect list
    disagrees with its questions blocks. A record with `repairs_used` or `defects_after` (written after the repair pass)
    is read by `defects_after`; an older one by `defects`. Question verdicts are read too, so a record that empties its
    defect list while a question still fails does not pass."""
    if not isinstance(rec, dict):
        return ['the reader record is not a JSON object, so it cannot be read']
    out, ids = [], [n for _, n, _, _ in QUESTIONS]
    qs, new = rec.get('questions'), ('repairs_used' in rec or 'defects_after' in rec)
    verdict = {}
    if not isinstance(qs, list) or sorted(_int(q.get('id')) or 0 for q in qs if isinstance(q, dict)) != ids:
        out.append(f'the record does not hold all {len(ids)} questions with their answers')
    else:
        verdict = {q['id']: q.get('verdict') for q in qs}
    used = rec.get('repairs_used')
    if new and (_int(used) is None or used < 0 or used > MAX_REPAIRS_READER):
        out.append(f'repairs_used is missing, not a whole number, or more than the {MAX_REPAIRS_READER} repair pass allowed')
    key = 'defects_after' if new else 'defects'
    ds = rec.get(key)
    if not isinstance(ds, list) or not all(isinstance(d, dict) and _int(d.get('question')) in ids for d in ds):
        out.append(f'{key} is missing or not a list of defects naming questions 1 to {len(ids)}')
        ds = []
    elif _int(rec.get('defect_count')) != len(ds):
        out.append(f"defect_count ({rec.get('defect_count')!r}) is missing or does not match the {len(ds)} defect(s) listed")
    for d in ds:
        q, dv = d['question'], (d.get('verdict') if d.get('verdict') in ('missing', 'uncertain') else 'unreadable')
        qv = verdict.get(q)
        if qv is not None and qv != dv:
            out.append(f'the defect for question {q} says {dv} but the question itself says {qv}')
        # a defect never downgrades a failing question: the question's own failing verdict stands
        verdict[q] = qv if (qv is not None and qv != 'answered') else dv
    # a question still failing: listed as a defect, or marked failing in the question list
    bad = sorted(n for n in ids if n in verdict and verdict[n] != 'answered' and (verdict[n] in BLOCKING_VERDICTS or verdict[n] not in KNOWN_VERDICTS))
    if bad:
        sec = {n: s for _, n, _, s in QUESTIONS}
        after = f' after {used} repair pass(es)' if new and _int(used) is not None else ''
        out.insert(0, 'the reader still fails question' + ('s ' if len(bad) > 1 else ' ')
                   + ', '.join(f"{n} ({verdict[n] if verdict[n] in KNOWN_VERDICTS else 'unreadable'}; section {sec[n]})" for n in bad) + after)
    return out


def reader_owed(rec):
    """The questions a reader record leaves as owed items: the ones whose verdict is known, is not 'answered', and does not
    block (an 'uncertain' answer). [{'question', 'section', 'verdict'}], by question number. Only a readable record has
    any; anything reader_blockers would refuse is not read here. The run carries these in its ledger and state, and
    Files lists them as owed, each with an owner."""
    qs = rec.get('questions') if isinstance(rec, dict) else None
    if not isinstance(qs, list):
        return []
    sec = {n: s for _, n, _, s in QUESTIONS}
    out = [{'question': q['id'], 'section': sec[q['id']], 'verdict': q['verdict']} for q in qs
           if isinstance(q, dict) and _int(q.get('id')) in sec and q.get('verdict') in KNOWN_VERDICTS
           and q['verdict'] != 'answered' and q['verdict'] not in BLOCKING_VERDICTS]
    return sorted(out, key=lambda o: o['question'])


ANSWER_MARK = re.compile(r'^\W*answer\s+(\d{1,2})\s*[:.)\-—]', re.I | re.M)


def split_marked(text):
    """Answers delimited by 'Answer N:' lines. Numbered lists inside an answer are not mistaken for the next answer
    (rehearsal 2026-09-25: a threat list '1. … 6.' inside answer 14 was scored as answers 1–6 and 8–15 as missing)."""
    marks = [(int(m.group(1)), m.start(), m.end()) for m in ANSWER_MARK.finditer(text)]
    out = {}
    for i, (n, s, e) in enumerate(marks):
        end = marks[i + 1][1] if i + 1 < len(marks) else len(text)
        body = text[e:end]
        body = re.split(r'\n\W*(AMBIGUOUS|ASSUMED KNOWLEDGE|CONTRADICTIONS)\b', body)[0]
        out.setdefault(n, body.strip())
    return out


def score(answers_text, model_id, mode, effort=None):
    defects = []
    answers = []
    marked = split_marked(answers_text)
    for role, n, t, sec in QUESTIONS:
        if len(marked) >= 8:
            a = marked.get(n, '')
            verdict = 'missing' if not a else ('uncertain' if UNCERTAIN.search(a) else 'answered')
            answers.append({'id': n, 'role': role, 'question': t, 'section': sec, 'answer': a[:1500], 'verdict': verdict})
            if verdict != 'answered':
                defects.append({'question': n, 'section': sec, 'verdict': verdict})
            continue
        m = re.search(r'(?:^|\n)\s*' + str(n) + r'[\.\)]\s*(.+?)(?=\n\s*' + str(n + 1) + r'[\.\)]|\nAMBIGUOUS|\Z)', answers_text, re.S)
        a = m.group(1).strip() if m else ''
        verdict = 'missing' if not a else ('uncertain' if UNCERTAIN.search(a) else 'answered')
        answers.append({'id': n, 'role': role, 'question': t, 'section': sec, 'answer': a[:1500], 'verdict': verdict})
        if verdict != 'answered':
            defects.append({'question': n, 'section': sec, 'verdict': verdict})
    return {'model_id': model_id, 'effort': effort, 'mode': mode, 'isolation': 'fresh call; context = set + questions only', 'questions': answers, 'defects': defects, 'defect_count': len(defects)}


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from stage_runner import EFFORTS  # here, not at the top: PRD Studio loads this file by path
    ap = argparse.ArgumentParser()
    ap.add_argument('set_dir'); ap.add_argument('--out', required=True); ap.add_argument('--mode', choices=['api', 'claude-code', 'manual', 'score'], default='manual')
    ap.add_argument('--model', default='reviewer-model-pinned-at-gate-2'); ap.add_argument('--answers'); ap.add_argument('--effort', choices=EFFORTS)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    p = prompt(gather(a.set_dir))
    if a.mode == 'manual':
        open(os.path.join(a.out, 'reader_prompt.md'), 'w', encoding='utf-8').write(p)
        print('manual: paste reader_prompt.md into a fresh session; save the reply as answers.md; re-run with --mode score --answers answers.md'); return
    if a.mode == 'score':
        rec = score(open(a.answers, encoding='utf-8').read(), a.model, 'manual')  # a person's answers: no effort applied
    elif a.mode == 'claude-code':
        from stage_runner import claude_reader_cmd, parse_claude_json, UNPINNED, ISOLATION_RECORD
        if a.model in UNPINNED:
            sys.exit('reader model is not pinned (Gate 2): set reader in models.yaml')
        import tempfile
        empty = tempfile.mkdtemp(prefix='reader-')
        env = dict(os.environ, CLAUDE_CODE_EFFORT_LEVEL=a.effort) if a.effort else None  # as in stage_runner: the pin wins
        r = __import__('subprocess').run(claude_reader_cmd(a.model, a.effort), input=p, capture_output=True, text=True, cwd=empty, env=env)
        if r.returncode != 0:
            sys.exit('claude reader call failed: ' + r.stderr[-300:])
        t0 = time.time(); j = parse_claude_json(r.stdout); raw = j['result']
        open(os.path.join(a.out, 'reader_answers.md'), 'w', encoding='utf-8').write(raw)
        rec = score(raw, a.model, 'claude-code', a.effort)
        rec['usage'] = {'tokens_in': j['tokens_in'], 'tokens_out': j['tokens_out'], 'cache_read': j.get('cache_read', 0), 'cost_usd': j.get('cost_usd')}
        rec['isolation'] = ('fresh claude -p process; stdin = set + questions; ' + ' '.join(ISOLATION_RECORD['flags']) + '; an empty working '
                            "directory (left behind: T13). Not isolated: " + '; '.join(ISOLATION_RECORD['not_isolated']))
    else:
        import anthropic
        msg = anthropic.Anthropic().messages.create(model=a.model, max_tokens=8000, messages=[{'role': 'user', 'content': p}])
        raw = ''.join(b.text for b in msg.content if getattr(b, 'type', '') == 'text')
        open(os.path.join(a.out, 'reader_answers.md'), 'w', encoding='utf-8').write(raw)
        rec = score(raw, a.model, 'api')
    json.dump(rec, open(os.path.join(a.out, 'reader_test.json'), 'w'), indent=2, ensure_ascii=False)
    print('reader test recorded; defects =', rec['defect_count'])


if __name__ == '__main__':
    main()
