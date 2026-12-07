#!/usr/bin/env python3
"""Rehearsal replay stub for the `claude` CLI (PRD Builder, D12). Point ASM_CLAUDE_BIN at this file (on Windows at the .exe
that runs it, which PRD Builder makes: preflight.stub_bin).

It takes the argv the Assembler gives `claude` (skills/assembler/scripts/stage_runner.py) and answers without a model
and without the network, printing the one JSON line `--output-format json` prints, with zero usage and zero cost:
  stage   -p "Read <run>/W<n>_prompt.md ... Write these files, in full:\n- <path> ..."  writes that stage's files
  repair  -p "Read <run>/REPAIR<n>_prompt.md ..."                                     changes nothing
  reader  -p with no value, the prompt on stdin                                        returns the canned answers
  review  -p with no value, the sufficiency review's prompt on stdin (sufficiency.py review, change
          sufficiency-threshold): returns canned follow-up questions, as one JSON object — three on the ten answers,
          two on a document (the material says which), each on a criterion of the rubric
The product prefix is read from the requested paths (POSIX or Windows ones); the fixture's {{P}} token is replaced with it.

PRD_REHEARSAL_SCENARIO: pass (default) | gates-fail | stage-missing | slow | review-fails
  gates-fail     the hub carries a dead link, so link_audit (blocking) fails on every pass and repairs change nothing
  stage-missing  the stage named by PRD_REHEARSAL_MISSING_STAGE (default W2) writes nothing
  slow           every stage call sleeps PRD_REHEARSAL_SLEEP seconds first (default 5)
  review-fails   the review call fails (an error result), as a model call that did not succeed; stages are as in pass
Also: PRD_REHEARSAL_FIXTURE (fixture folder), PRD_REHEARSAL_LOG (append one JSON line per call). Standard library only.
"""
import json, os, re, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
FIXTURE = os.environ.get('PRD_REHEARSAL_FIXTURE') or os.path.normpath(os.path.join(HERE, '..', '..', 'fixtures', 'replay'))
SCENARIOS = ('pass', 'gates-fail', 'stage-missing', 'slow', 'review-fails')
# The first line of the sufficiency review's prompt (sufficiency.review_prompt), which tells a review from the reader test.
REVIEW_PROMPT = 'You check intake material for information that is missing or vague.'
# Canned, plausible follow-ups for the rehearsal fixtures: what the complete requester's answers leave out (q4's reason,
# where the data must stay, today's figure), and what a document seldom says plainly (whether it writes, who checks).
FOLLOWUPS = {
    'answers': [
        {'qid': 'q4', 'criterion': 'q4.b', 'question': 'What rule, contract term or harm makes the action you named unacceptable?',
         'why': 'The answer names an action it must never take, but not what makes it unacceptable.'},
        {'qid': 'q7', 'criterion': 'q7.c', 'question': 'Must the data stay in a particular country, or is no residency rule or client term known yet?',
         'why': 'The answer says where it would run, but not where the data must stay.'},
        {'qid': 'q9', 'criterion': 'q9.c', 'question': "What is today's figure for the change you expect, or is none known yet?",
         'why': 'The answer names a change a quarter later, but gives no figure or target for it.'},
    ],
    'document': [
        {'qid': 'q3', 'criterion': 'q3.b', 'question': 'Would the agent write to any of the systems it reads, or start an action in one, or does it write nothing?',
         'why': 'The material names what it reads, but does not say plainly whether it writes to any of it.'},
        {'qid': 'q5', 'criterion': 'q5.c', 'question': "Does a person see the agent's output before it reaches the people it affects?",
         'why': 'The material names who is affected, but not whether a person checks the output first.'},
    ],
}
DEAD_LINK = '\nRehearsal (gates-fail): [this link is broken on purpose](rehearsal_missing_target.md) [draft]\n'


def manifest(fixture=FIXTURE):
    with open(os.path.join(fixture, 'manifest.json'), encoding='utf-8') as f:
        return json.load(f)


def locate(paths, templates, token):
    """(set_dir, prefix) from the requested paths: `<set>/Acme_M/README.md` matches `{{P}}_M/README.md`."""
    found = set()
    for p in paths:
        for t in templates:
            m = re.search(r'(?:^|/)([^/]+?)' + re.escape(t[len(token):]) + r'$', p)
            if m and t.startswith(token):
                found.add((p[:m.start(1)].rstrip('/') or '.', m.group(1)))
                break
    if len(found) != 1:
        raise SystemExit(f'rehearsal: cannot tell the set folder and product prefix from {paths}: {sorted(found)}')
    return found.pop()


def slashed(path):
    """A path with '/' between its parts, as the fixture's names have them (Windows paths use '\\')."""
    return path.replace(os.sep, '/')


def instantiate(names, set_dir, prefix, fixture=FIXTURE, token='{{P}}', dead_link=False):
    """Write fixture files into set_dir with the token replaced by the prefix. Returns the paths written."""
    wrote = []
    for n in names:
        with open(os.path.join(fixture, 'set', *n.split('/')), encoding='utf-8', newline='') as f:
            text = f.read().replace(token, prefix)
        if dead_link and n.endswith('_H_Hub.md'):
            text += DEAD_LINK
        dst = os.path.join(set_dir.replace('/', os.sep), *n.replace(token, prefix).split('/'))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, 'w', encoding='utf-8', newline='') as f:
            f.write(text)
        wrote.append(dst)
    return wrote


def stage(instruction, name, scenario):
    man = manifest()
    token, stages = man['token'], man['stages']
    requested = [slashed(os.path.abspath(p.strip())) for p in re.findall(r'^- (.+)$', instruction, re.M)]
    templates = sorted({t for ts in stages.values() for t in ts})
    set_dir, prefix = locate(requested, templates, token)
    if scenario == 'slow':
        time.sleep(float(os.environ.get('PRD_REHEARSAL_SLEEP', '5')))
    if scenario == 'stage-missing' and name == os.environ.get('PRD_REHEARSAL_MISSING_STAGE', 'W2'):
        return f'rehearsal ({scenario}): {name} wrote nothing', []
    wanted = set(stages.get(name, []))
    wanted |= {t for t in templates for p in requested if p == slashed(os.path.join(set_dir, t.replace(token, prefix)))}
    wrote = instantiate(sorted(wanted), set_dir, prefix, token=token, dead_link=scenario == 'gates-fail')
    return f'rehearsal ({scenario}): {name} wrote {len(wrote)} file(s) from the fixture', wrote


def review_reply(prompt):
    """The review's answer: the canned follow-ups for the material in the prompt (a document's when it has one)."""
    return json.dumps({'followups': FOLLOWUPS['document' if '\n# Document: ' in prompt else 'answers']})


def reply(result, is_error=False):
    """The shape `claude -p --output-format json` prints; parse_claude_json reads the last line."""
    return json.dumps({'type': 'result', 'subtype': 'error_during_execution' if is_error else 'success', 'is_error': is_error,
                       'duration_ms': 0, 'duration_api_ms': 0,
                       'num_turns': 1, 'result': result, 'session_id': 'rehearsal-replay', 'total_cost_usd': 0,
                       'usage': {'input_tokens': 0, 'cache_creation_input_tokens': 0, 'cache_read_input_tokens': 0,
                                 'output_tokens': 0}})


def main(argv):
    if '--version' in argv:
        print('rehearsal-replay (PRD Builder claude_replay.py; no model)'); return 0
    scenario = os.environ.get('PRD_REHEARSAL_SCENARIO', 'pass') or 'pass'
    if scenario not in SCENARIOS:
        sys.stderr.write(f'rehearsal: unknown PRD_REHEARSAL_SCENARIO {scenario!r}; one of {", ".join(SCENARIOS)}\n'); return 2
    if '-p' not in argv:
        sys.stderr.write('rehearsal: expected -p (a stage, repair or reader call)\n'); return 2
    i = argv.index('-p')
    instruction = argv[i + 1] if i + 1 < len(argv) and not argv[i + 1].startswith('-') else None
    model = argv[argv.index('--model') + 1] if '--model' in argv and argv.index('--model') + 1 < len(argv) else None
    wrote, bundle, failed = [], '', False
    if instruction is None:  # the reader test or the sufficiency review: prompt on stdin, every tool disallowed
        prompt = sys.stdin.read()
        stdin_len = len(prompt)
        if prompt.startswith(REVIEW_PROMPT):
            kind, name = 'review', 'REVIEW'
            failed = scenario == 'review-fails'
            result = 'rehearsal (review-fails): the review call did not succeed' if failed else review_reply(prompt)
        else:
            kind, name = 'reader', 'READER'
            with open(os.path.join(FIXTURE, manifest()['reader_answers']), encoding='utf-8') as f:
                result = f.read()
    else:
        stdin_len = 0
        m = re.match(r'Read (.+?) and follow it exactly\.', instruction)
        bundle = os.path.basename(m.group(1)) if m else ''
        m = re.match(r'(W\d+|REPAIR\d+)_prompt\.md$', bundle)
        name = m.group(1) if m else ''
        if name.startswith('REPAIR'):
            kind, result = 'repair', f'rehearsal ({scenario}): {name} changed nothing'
        elif name:
            kind = 'stage'
            result, wrote = stage(instruction, name, scenario)
        else:
            sys.stderr.write('rehearsal: not a stage or repair instruction: ' + instruction[:200] + '\n'); return 2
    log = os.environ.get('PRD_REHEARSAL_LOG')
    if log:
        with open(log, 'a', encoding='utf-8') as f:
            f.write(json.dumps({'kind': kind, 'name': name, 'model': model, 'scenario': scenario, 'cwd': os.getcwd(),
                                'argv': argv[:i + 1] + ['<instruction>'] + argv[i + 2:] if instruction else argv, 'stdin_len': stdin_len,
                                'unattended': os.environ.get('HARNESS_UNATTENDED'),
                                'effort_env': os.environ.get('CLAUDE_CODE_EFFORT_LEVEL'), 'wrote': wrote}) + '\n')
    print(reply(result, failed))
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
