#!/usr/bin/env python3
"""Write the mock bridge's fixtures from the agents' own code, so the browser build
shows the real notice, refusal and questions rather than a copy that can drift; the
sidecar's effort table (service/effort.py, D41), so the mock expects what the sidecar does;
the Draft stop's stages as the sidecar shows them (service/progress.py board(), with
runwatch.stop_notes): each door's rows and labels, and the rows of a finished draft, one a
person stopped, and one whose checks still failed, made by the sidecar's own code from
ledgers like the orchestrator's (D44). service/tests/test_progress.py holds stages.json to it.
And the information threshold's rules and words (skills/assembler/scripts/sufficiency.py,
change sufficiency-threshold), with the rehearsal stub's follow-up questions as the
Assembler's review keeps them, so the mock's check follows the Assembler's. And, for the app's tests only
(tests/fixtures/t6_screen.json), Python's verdict on each case of the T6 screen's cases
(skills/assembler/tests/t6_screen_cases.json), so tests/t6-screen.test.ts can check the mock's RegExp agrees.

Run from apps/prd-builder:  python3 scripts/make_mock_fixtures.py
"""
import importlib.util
import json
import pathlib
import sys

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent.parent
REPO = HERE.parents[1]
OUT = HERE / 'src' / 'bridge' / 'fixtures'
T6_CASES = 'skills/assembler/tests/t6_screen_cases.json'


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, REPO / rel)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# The ledger lines the orchestrator writes (orchestrator.py advance()), one second apart. The finished draft has one
# self-repair and a reader who answered 10 of 15, as the mock's files summary says (src/bridge/mockFiles.ts).
DRAFTING = ['W1', 'W2', 'W3', 'W4']


def _ledger(door, upto):
    """The orchestrator's ledger for a draft that got as far as `upto`: 'W1' (that stage started), 'gates_failed' (the
    checks failed three times, the run stopped) or 'complete'."""
    out, t = [], [0]

    def line(action, **kw):
        out.append(dict(kw, action=action, ts=float(t[0])))
        t[0] += 1
    line('run_started')
    line('stage_started', stage='INGEST')
    line('stage_completed', stage='INGEST')
    if door == 'interview':
        line('stage_completed', stage='W0', note='W0 packet assembled from the interview')
    else:
        line('stage_started', stage='W0')
        line('stage_completed', stage='W0')
    for sid in DRAFTING:
        line('stage_started', stage=sid)
        if upto == sid:
            return out
        line('stage_result', stage=sid, cost_usd=0, tokens_in=0, tokens_out=0)
        line('stage_completed', stage=sid)
    if upto == 'gates_failed':
        for n in range(3):
            line('gates_run', result='FAIL', pass_no=n)
            if n < 2:
                line('repair_result', stage='R%d' % (n + 1), cost_usd=0, tokens_in=0, tokens_out=0)
        return out
    line('gates_run', result='FAIL', pass_no=0)
    line('repair_result', stage='R1', cost_usd=0, tokens_in=0, tokens_out=0)
    line('gates_run', result='PASS', pass_no=1)
    line('reader_test', mode='claude-code', out='reader test: defects = 5')
    line('views_generated', ok=True, err='')
    return out


def stages():
    """The Draft stop's stages for the mock, by the orchestrator's door (interview | spec): the rows, and the rows of a
    finished draft, one a person stopped in W1, and one whose checks still failed after two self-repairs."""
    if str(HERE / 'service') not in sys.path:
        sys.path.insert(0, str(HERE / 'service'))
    import progress
    import runwatch
    out = {}
    for door in ('interview', 'spec'):
        def ended(upto, status, by):
            ledger = _ledger(door, upto)
            rows = progress.board(ledger, None, door, status, ledger[-1]['ts'] + 1, None, 0)['rows']
            return [{k: r[k] for k in ('key', 'label', 'state', 'note') if k in r} for r in runwatch.stop_notes(rows, by, status)]
        out[door] = {'rows': [{'key': k, 'label': label} for k, label in progress.rows_for(door)],
                     'complete': ended('complete', 'complete', 'orchestrator'),
                     'stopped': ended('W1', 'stopped', 'operator'),
                     'gates_failed': ended('gates_failed', 'stopped', 'orchestrator')}
    return out


def script_of(interview, ingest):
    """The interview script, its notice and refusal, and the patterns the answer checks use (interview.DK, T6_RX,
    JUDGMENT_RX and ingest.INJECTION_RX), so the mock's checks (src/bridge/mockCheck.ts) are the agents' own."""
    return {'notice': interview.ART50, 'refusal': interview.REFUSAL,
            'questions': [{'id': qid, 'text': text} for qid, text in interview.SCRIPT],
            'patterns': {'dont_know': interview.DK.pattern, 't6': interview.T6_RX.pattern, 'judgment': interview.JUDGMENT_RX.pattern,
                         'q6_yes': interview.Q6_YES.pattern, 'injection': ingest.INJECTION_RX.pattern}}


def t6_screen(interview):
    """Python's verdict (interview.T6_RX) on every case of the T6 screen's cases, for the app's check that the browser
    mock's RegExp reads the same pattern the same way (tests/t6-screen.test.ts). `agree`: the mock must give the same
    verdict; `python_only`: letters Python folds to ASCII and the mock's RegExp (flag i, no u) does not."""
    cases = json.loads((REPO / T6_CASES).read_text(encoding='utf-8'))
    verdicts = lambda keys: [{'text': v, 'python': bool(interview.T6_RX.search(v))} for k in keys for v in cases[k]]
    return {'source': T6_CASES, 'agree': verdicts(('earlier_terms', 'trips', 'clear', 'known_gaps')),
            'python_only': verdicts(('python_only',))}


def sufficiency(interview):
    """The threshold's rules as data for the mock (src/bridge/mockSufficiency.ts): the constants and patterns of
    sufficiency.py, the stub's canned follow-ups as the review parses them (with their ids), and the sidecar's words for a
    review that did not finish (service/threshold.py)."""
    sys.modules.setdefault('assembler_interview', interview)
    suf = load('assembler_sufficiency', 'skills/assembler/scripts/sufficiency.py')
    sys.modules['assembler_sufficiency'] = suf
    stub = load('prd_claude_replay', 'apps/prd-builder/service/rehearsal/claude_replay.py')
    rubric = suf.load_rubric()
    followups = {k: suf.parse_followups(stub.review_reply(p), rubric)[0] for k, p in (('answers', ''), ('document', '\n# Document: a.md\n'))}
    if str(HERE / 'service') not in sys.path:
        sys.path.insert(0, str(HERE / 'service'))
    import threshold
    return {'rules_version': suf.RULES_VERSION, 'core': list(suf.CORE), 'core_why': suf.CORE_WHY, 'closed': list(suf.CLOSED),
            'always_asked': list(suf.ALWAYS_ASKED), 'document_answers': list(suf.DOCUMENT_ANSWERS),
            'section_questions': suf.SECTION_QUESTIONS, 'section_names': suf.SECTION_NAMES,
            'min_answer_words': suf.MIN_ANSWER_WORDS, 'min_closed_words': suf.MIN_CLOSED_WORDS, 'min_section_words': suf.MIN_SECTION_WORDS,
            'dont_know': interview.DK.pattern, 'placeholder': suf.PLACEHOLDER_RX.pattern, 'lorem': suf.LOREM_RX.pattern,
            # rules version 2: smart quotes and odd spaces read as plain ones; what answers a closed question
            'plain': {chr(k): v for k, v in sorted(suf.PLAIN.items())}, 'yes_no': sorted(suf.YES_NO),
            'closed_markers': {q: rx.pattern for q, rx in suf.CLOSED_MARKERS.items()}, 'closed_ask': suf.CLOSED_ASK,
            'hedge': suf.HEDGE_RX.pattern,
            'followups': followups, 'failed': threshold.WORDS['call_failed'], 'failed_rehearsal': threshold.REHEARSAL_FAILED,
            'not_ready': threshold.WORDS['not_ready'], 'flagged': threshold.FLAGGED, 'empty_from_flagged': threshold.EMPTY_FROM_FLAGGED,
            'fails_before_dismiss': threshold.FAILS_BEFORE_DISMISS, 'made_no_call': list(threshold.MADE_NO_CALL), 'max_per_material': threshold.MAX_PER_MATERIAL}


def main():
    interview = load('asm_interview', 'skills/assembler/scripts/interview.py')
    script = script_of(interview, load('asm_ingest', 'skills/assembler/scripts/ingest.py'))
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'script.json').write_text(json.dumps(script, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print('wrote', (OUT / 'script.json').relative_to(HERE), len(script['questions']), 'questions')
    effort = load('prd_effort', 'apps/prd-builder/service/effort.py')
    (OUT / 'effort.json').write_text(json.dumps(effort.table(), indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print('wrote', (OUT / 'effort.json').relative_to(HERE), len(effort.LEVELS), 'levels')
    rows = stages()
    (OUT / 'stages.json').write_text(json.dumps(rows, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print('wrote', (OUT / 'stages.json').relative_to(HERE), ', '.join('%s %d rows' % (d, len(v['rows'])) for d, v in rows.items()))
    suf = sufficiency(interview)
    (OUT / 'sufficiency.json').write_text(json.dumps(suf, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print('wrote', (OUT / 'sufficiency.json').relative_to(HERE), 'rules v%d' % suf['rules_version'])
    t6 = t6_screen(interview)
    t6_out = HERE / 'tests' / 'fixtures' / 't6_screen.json'
    t6_out.write_text(json.dumps(t6, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print('wrote', t6_out.relative_to(HERE), len(t6['agree']) + len(t6['python_only']), 'T6 cases')


if __name__ == '__main__':
    main()
