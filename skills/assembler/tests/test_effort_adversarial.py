from _common import *
import glob
t = T('ADVERSARY: effort pin')
O = os.path.join(SCRIPTS, 'orchestrator.py'); d = tmpdir()
sys.path.insert(0, SCRIPTS); import stage_runner as SR
LEVELS = 'low, medium, high, xhigh, max'
# 1. the command lines: exactly as before when no effort is pinned; --effort right after --model when one is
t.check(SR.EFFORTS == ('low', 'medium', 'high', 'xhigh', 'max'), 'the allowed levels are the five that `claude --effort` lists')
t.check(SR.claude_stage_cmd('m', 'i') == [SR.claude_bin(), '-p', 'i', '--model', 'm', '--permission-mode', 'acceptEdits', '--allowedTools', 'Read,Write,Edit', '--output-format', 'json']
        and SR.claude_reader_cmd('m') == [SR.claude_bin(), '-p', '--model', 'm', *SR.ISOLATION, '--disallowedTools', *SR.READER_DENIED, '--output-format', 'json'], 'no effort pinned: stage and reader command lines unchanged')
sc, rc = SR.claude_stage_cmd('m', 'i', 'high'), SR.claude_reader_cmd('m', 'high')
t.check(sc[3:7] == ['--model', 'm', '--effort', 'high'] and sc.count('--effort') == 1 and rc[2:6] == ['--model', 'm', '--effort', 'high'] and rc.index('--effort') < rc.index('--disallowedTools'),
        'effort pinned: --effort <level> after --model, before --disallowedTools (whose list would take it as a tool)')
try:
    SR.claude_stage_cmd('m', 'i', 'extreme'); bad = False
except SR.BadEffort:
    bad = True
t.check(bad, 'a command line is never built with an effort outside the list')
# a stub `claude` on $ASM_CLAUDE_BIN logging every call to $EFFORT_STUB_LOG
stub = os.path.join(d, 'claude_stub.py')
open(stub, 'w').write(f"""#!{sys.executable}
import sys, os, json, re
argv = sys.argv[1:]; instr = argv[argv.index('-p') + 1] if not argv[argv.index('-p') + 1].startswith('--') else ''
stdin = '' if instr else sys.stdin.read()  # only the reader call has its prompt on stdin
open(os.environ['EFFORT_STUB_LOG'], 'a').write(json.dumps({{'argv': argv, 'stdin_len': len(stdin), 'env_effort': os.environ.get('CLAUDE_CODE_EFFORT_LEVEL')}}) + '\\n')
for f in re.findall(r'^- (/.+)$', instr, re.M):
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w').write('# ' + os.path.basename(f) + '\\n\\nstub output [draft]\\n')
result = '\\n'.join(f'{{n}}. Answer {{n}} from the set.' for n in range(1, 16)) if stdin else 'ok'
print(json.dumps({{'type': 'result', 'result': result, 'usage': {{'input_tokens': 1, 'output_tokens': 1}}, 'total_cost_usd': 0.0}}))
""")
os.chmod(stub, 0o755)
req = os.path.join(d, 'req.yaml'); yaml.safe_dump(with_review(yaml.safe_load(open(os.path.join(FIX, 'requesters', 'adversarial.yaml')))), open(req, 'w'))
PINS = {k: 'claude-opus-5-5' for k in ('W0', 'W1', 'W2', 'W3', 'W4', 'reader')}
def scenario(name, runner='claude-code', **extra):
    """One orchestrator run on the interview door with PINS plus extra keys: (result, run dir or None, calls, ledger, state)."""
    mf = os.path.join(d, name + '_models.yaml'); yaml.safe_dump(dict(PINS, **extra), open(mf, 'w'))
    runs, log = os.path.join(d, 'runs_' + name), os.path.join(d, name + '_calls.jsonl')
    r = run(O, 'run', '--request', req, '--workflow', WORKFLOW, '--runs-dir', runs, '--runner', runner, '--door', 'interview', '--models', mf, env=dict({k: v for k, v in os.environ.items() if k != 'CLAUDE_CODE_EFFORT_LEVEL'}, ASM_CLAUDE_BIN=stub, EFFORT_STUB_LOG=log))
    rd = os.path.join(runs, os.listdir(runs)[0]) if os.path.isdir(runs) and os.listdir(runs) else None
    calls = [json.loads(l) for l in open(log)] if os.path.exists(log) else []
    led = [json.loads(l) for l in open(os.path.join(rd, 'harness-actions.jsonl'))] if rd and os.path.exists(os.path.join(rd, 'harness-actions.jsonl')) else []
    return r, rd, calls, led, (json.load(open(os.path.join(rd, 'state.json'))) if rd and os.path.exists(os.path.join(rd, 'state.json')) else {})
def recs(led, action): return [e for e in led if e['action'] == action and e.get('stage') != 'INGEST']  # INGEST calls no model
# 2. no effort in the models file: no flag on any call; null recorded everywhere
r, rd, calls, led, st = scenario('unset')
t.check(len(calls) >= 6 and not any('--effort' in c['argv'] for c in calls), 'no effort pinned: no stage or repair call passes --effort', str(len(calls)))
t.check(not any(c.get('env_effort') for c in calls), 'no effort pinned: the Assembler sets no CLAUDE_CODE_EFFORT_LEVEL')
t.check('effort' in st and st['effort'] is None and recs(led, 'run_started')[0].get('effort', 'absent') is None, 'no effort pinned: state.json and run_started record effort null')
t.check(all('effort' in e and e['effort'] is None for a in ('stage_started', 'stage_result', 'repair_result') for e in recs(led, a)) and len(recs(led, 'stage_started')) == 4, 'no effort pinned: every stage_started, stage_result and repair_result carries effort null')
# 3. effort: medium — every stage and both repairs pass it; state, ledger and models record it; stage->model pins unaffected
r, rd, calls, led, st = scenario('medium', effort='medium')
flag = lambda c: c['argv'][c['argv'].index('--model'):c['argv'].index('--model') + 4]
repairs = [c for c in calls if 'REPAIR' in ' '.join(c['argv'])]
t.check(len(calls) >= 6 and len(repairs) == 2 and all(flag(c) == ['--model', 'claude-opus-5-5', '--effort', 'medium'] and c['argv'].count('--effort') == 1 for c in calls),
        'effort pinned: every stage call and both repair calls pass the pinned model then --effort medium', str([c['argv'][3:7] for c in calls])[:200])
t.check(all(c.get('env_effort') == 'medium' for c in calls), 'effort pinned: every call also has CLAUDE_CODE_EFFORT_LEVEL=medium (it outranks --effort in Claude Code)', str([c.get('env_effort') for c in calls]))
t.check(st.get('effort') == 'medium' and st.get('models') == dict(PINS, effort='medium') and recs(led, 'run_started')[0].get('effort') == 'medium', 'state.json effort is medium; models kept as the file reads; run_started carries it')
t.check(all(e.get('effort') == 'medium' for a in ('stage_started', 'stage_result', 'repair_result') for e in recs(led, a)) and len(recs(led, 'repair_result')) == 2, 'every stage_started, stage_result and repair_result carries effort medium')
t.check(st.get('status') == 'STOPPED' and 'two repair' in st.get('stop_reason', '') and [e['model_id'] for e in recs(led, 'stage_started')] == ['claude-opus-5-5'] * 4,
        'the effort key in models does not disturb stage-to-model pinning (same stop as without it)', st.get('stop_reason', ''))
# 4. an effort outside the list is refused before the run: non-zero, one plain line naming it and the allowed ones, no run folder, no call
for i, v in enumerate(('extreme', 'High', 3, '')):
    r, rd, calls, led, st = scenario(f'bad{i}', effort=v)
    err = r.stderr.strip()
    t.check(r.returncode != 0 and len(err.splitlines()) == 1 and repr(v) in err and LEVELS in err and 'Traceback' not in err and not os.path.exists(os.path.join(d, f'runs_bad{i}')) and not calls,
            f'effort {v!r} is refused before the run starts (one line, no run folder, no claude call)', err[-200:])
r, rd, calls, led, st = scenario('blank', effort=None)  # `effort:` written with no value
err = r.stderr.strip()
t.check(r.returncode != 0 and len(err.splitlines()) == 1 and 'effort is empty' in err and LEVELS in err and not os.path.exists(os.path.join(d, 'runs_blank')) and not calls,
        'effort: left blank is refused before the run starts, not taken as no pin', err[-200:])
# 5. manual runner: the pin is ledgered at stage start; the result says no effort was applied (a human runs the bundle)
r, rd, calls, led, st = scenario('manual', runner='manual', effort='low')
t.check(recs(led, 'stage_started')[0].get('effort') == 'low' and recs(led, 'stage_result')[0].get('effort', 'absent') is None and not calls, 'manual runner: stage_started carries the pin; stage_result records effort null (not applied)')
# 6. READER through the orchestrator: --effort reaches reader_test.py and claude, and reader_test.json records it; a run state from before the pin still runs
def reader_run(name, state_extra):
    pr = os.path.join(d, name); os.makedirs(os.path.join(pr, 'set'))
    for p in glob.glob(os.path.join(SET, '*.md')): shutil.copy(p, os.path.join(pr, 'set'))
    json.dump(dict({'run_id': name, 'trace_id': 'x', 'product': 'Effort Probe', 'door': 'interview', 'runner': 'claude-code', 'status': 'READER', 'repairs_gates': 0, 'models': PINS}, **state_extra), open(os.path.join(pr, 'state.json'), 'w'))
    log = os.path.join(d, name + '_calls.jsonl'); r = run(O, 'resume', '--run-dir', pr, env=dict({k: v for k, v in os.environ.items() if k != 'CLAUDE_CODE_EFFORT_LEVEL'}, ASM_CLAUDE_BIN=stub, EFFORT_STUB_LOG=log))
    rec = json.load(open(os.path.join(pr, 'reader_test.json'))) if os.path.exists(os.path.join(pr, 'reader_test.json')) else {}
    return r, [json.loads(l) for l in open(log)] if os.path.exists(log) else [], rec, json.load(open(os.path.join(pr, 'state.json')))
r, calls, rec, st = reader_run('reader_high', {'effort': 'high', 'models': dict(PINS, effort='high')})
a = calls[-1]['argv'] if calls else []
t.check(len(calls) == 1 and calls[0]['stdin_len'] > 1000 and a[a.index('--model'):a.index('--model') + 4] == ['--model', 'claude-opus-5-5', '--effort', 'high'] and calls[0].get('env_effort') == 'high' and a.index('--effort') < a.index('--disallowedTools'),
        'the orchestrator passes the pinned effort to the reader test, which passes --effort high to claude', (r.stdout + r.stderr)[-200:])
t.check(rec.get('effort') == 'high' and rec.get('model_id') == 'claude-opus-5-5' and rec.get('defect_count') == 0 and st.get('status') == 'PUSHED', 'reader_test.json records effort high beside model_id; the run goes on to the end')
r, calls, rec, st = reader_run('reader_old', {})
t.check(len(calls) == 1 and '--effort' not in calls[0]['argv'] and 'effort' in rec and rec['effort'] is None and st.get('status') == 'PUSHED', 'a run state from before the pin (no effort key) resumes: no --effort, reader_test.json effort null')
# 7. reader_test.py on its own: --effort recorded; a level outside the list is refused by the argument parser before any call
log = os.path.join(d, 'direct_calls.jsonl'); env = dict(os.environ, ASM_CLAUDE_BIN=stub, EFFORT_STUB_LOG=log)
r = run(os.path.join(SCRIPTS, 'reader_test.py'), SET, '--out', os.path.join(d, 'rt_x'), '--mode', 'claude-code', '--model', 'claude-opus-5-5', '--effort', 'xhigh', env=env)
rec = json.load(open(os.path.join(d, 'rt_x', 'reader_test.json'))) if os.path.exists(os.path.join(d, 'rt_x', 'reader_test.json')) else {}
t.check(rec.get('effort') == 'xhigh' and 'xhigh' in [json.loads(l) for l in open(log)][-1]['argv'], 'reader_test.py --effort xhigh: passed to claude and recorded', r.stderr[-200:])
n = len(open(log).read().splitlines())
r = run(os.path.join(SCRIPTS, 'reader_test.py'), SET, '--out', os.path.join(d, 'rt_bad'), '--mode', 'claude-code', '--model', 'claude-opus-5-5', '--effort', 'extreme', env=env)
t.check(r.returncode == 2 and 'extreme' in r.stderr and len(open(log).read().splitlines()) == n, 'reader_test.py refuses --effort extreme before calling claude')
sys.exit(1 if t.report() else 0)
