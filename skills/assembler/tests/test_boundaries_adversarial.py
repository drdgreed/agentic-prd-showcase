from _common import *
import hashlib
# Change boundaries-path: every stage and repair bundle opens with the Assembler's boundaries, the text of
# sets/Assembler/ASM_M/AGENTS.md exactly; its sha256 is in state.json and the ledger; a model-backed runner refuses a
# stage or a repair without them and calls no model; the manual runner writes the bundle with a warning line.
t = T('ADVERSARY: boundaries')
O = os.path.join(SCRIPTS, 'orchestrator.py'); d = tmpdir()
sys.path.insert(0, SCRIPTS); import stage_runner as SR, reader_test as RT, sufficiency as SUF
REL = 'sets/Assembler/ASM_M/AGENTS.md'
REAL = os.path.abspath(os.path.join(SKILL, '..', '..', *REL.split('/')))
RAW = open(REAL, 'rb').read(); TEXT = RAW.decode('utf-8'); SHA = hashlib.sha256(RAW).hexdigest()
PINS = {k: 'claude-opus-5-5' for k in ('W0', 'W1', 'W2', 'W3', 'W4', 'reader')}
models = os.path.join(d, 'models.yaml'); yaml.safe_dump(PINS, open(models, 'w'))
req = os.path.join(d, 'req.yaml'); yaml.safe_dump(with_review(yaml.safe_load(open(os.path.join(FIX, 'requesters', 'adversarial.yaml')))), open(req, 'w'))
# a stub `claude` on $ASM_CLAUDE_BIN logging every call to $BOUNDS_STUB_LOG and writing the files a stage names
stub = os.path.join(d, 'claude_stub.py')
open(stub, 'w').write(f"""#!{sys.executable}
import sys, os, json, re
argv = sys.argv[1:]; instr = argv[argv.index('-p') + 1] if not argv[argv.index('-p') + 1].startswith('--') else ''
stdin = '' if instr else sys.stdin.read()
open(os.environ['BOUNDS_STUB_LOG'], 'a').write(json.dumps({{'argv': argv, 'stdin': stdin}}) + '\\n')
for f in re.findall(r'^- (/.+)$', instr, re.M):
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w').write('# ' + os.path.basename(f) + '\\n\\nstub output [draft]\\n')
result = '\\n'.join(f'{{n}}. Answer {{n}} from the set.' for n in range(1, 16)) if stdin else 'ok'
print(json.dumps({{'type': 'result', 'result': result, 'usage': {{'input_tokens': 1, 'output_tokens': 1}}, 'total_cost_usd': 0.0}}))
""")
os.chmod(stub, 0o755)
def calls(log): return [json.loads(l) for l in open(log)] if os.path.exists(log) else []
def orchestrate(name, orch=O, runner='claude-code'):
    """One run on the interview door: (result, run dir, stub log, ledger, state)."""
    runs, log = os.path.join(d, 'runs_' + name), os.path.join(d, name + '_calls.jsonl')
    r = run(orch, 'run', '--request', req, '--workflow', WORKFLOW, '--runs-dir', runs, '--runner', runner, '--door', 'interview', '--models', models,
            env=dict(os.environ, ASM_CLAUDE_BIN=stub, BOUNDS_STUB_LOG=log))
    rd = os.path.join(runs, os.listdir(runs)[0]) if os.path.isdir(runs) and os.listdir(runs) else ''
    led = [json.loads(l) for l in open(os.path.join(rd, 'harness-actions.jsonl'))] if os.path.exists(os.path.join(rd, 'harness-actions.jsonl')) else []
    return r, rd, log, led, (json.load(open(os.path.join(rd, 'state.json'))) if os.path.exists(os.path.join(rd, 'state.json')) else {})
def recs(led, action): return [e for e in led if e['action'] == action and e.get('stage') != 'INGEST']  # INGEST calls no model
def fake_repo(name, content=None):
    """A copy of the skill at <repo>/skills/assembler; the boundaries file absent (None) or holding `content` (bytes)."""
    root = os.path.join(d, name); skill = os.path.join(root, 'skills', 'assembler')
    shutil.copytree(SKILL, skill, ignore=shutil.ignore_patterns('tests', 'fixtures', '__pycache__'))
    if content is not None:
        p = os.path.join(root, *REL.split('/')); os.makedirs(os.path.dirname(p)); open(p, 'wb').write(content)
    return skill

# 1. one function: the canonical file under the repository root, its text exactly, the sha256 of its bytes
path, text, sha = SR.boundaries(SKILL)
t.check(SR.BOUNDARIES_FILE == REL and path == REAL and text == TEXT and sha == SHA, 'boundaries() reads sets/Assembler/ASM_M/AGENTS.md from the repository root: (path, text, sha256)', path)
t.check('## Non-negotiable boundaries (Hub H9)' in text and 'Do not evaluate, score, or profile any person' in text, "it is the Assembler's AGENTS.md (the six H9 boundaries)")
t.check(not os.path.exists(os.path.abspath(os.path.join(SKILL, '..', '..', 'ASM_M', 'AGENTS.md'))), 'the old path (<repository>/ASM_M/AGENTS.md) does not exist, so the old reading was empty')
link = os.path.join(d, 'elsewhere', 'skill_link'); os.makedirs(os.path.dirname(link)); os.symlink(SKILL, link)
t.check(SR.boundaries(link)[1:] == (TEXT, SHA), 'boundaries() resolves links: a skill reached through a symlink finds the repository it lives in')
bom = fake_repo('repo_bom_text', b'\xef\xbb\xbf' + RAW)
t.check(SR.boundaries(bom)[1:] == ('\ufeff' + TEXT, hashlib.sha256(b'\xef\xbb\xbf' + RAW).hexdigest()), 'a byte order mark before real text: the text is kept exactly, mark included')
t.check(SR.BaseRunner.MODEL_BACKED is True and SR.ManualRunner.MODEL_BACKED is False and SR.ApiRunner.MODEL_BACKED and SR.ClaudeCodeRunner.MODEL_BACKED,
        'every runner is model-backed unless it says otherwise; only the manual runner does')
class NewRunner(SR.BaseRunner): pass
try:
    NewRunner('m', os.path.join(d, 'no_repo', 'skills', 'assembler'), d).boundaries_block('W1'); refused = False
except SR.NoBoundaries:
    refused = True
t.check(refused, 'a runner added later, which says nothing, refuses without the boundaries')

# 2. a claude-code run: every stage and repair bundle opens with the file's text exactly; its sha256 is ledgered and in state.json
r, rd, log, led, st = orchestrate('real')
bundles = sorted(f for f in os.listdir(rd) if f.endswith('_prompt.md')) if rd else []
stages = [f for f in bundles if f.startswith('W')]; repairs = [f for f in bundles if f.startswith('REPAIR')]
def head_for(run_dir): return '# Boundaries (AGENTS.md)\n' + TEXT + '\n\n' + SR.scope_block(run_dir) + '\n'
head = head_for(rd)
t.check(stages == ['W1_prompt.md', 'W2_prompt.md', 'W3_prompt.md', 'W4_prompt.md'] and repairs == ['REPAIR1_prompt.md', 'REPAIR2_prompt.md'], 'the run wrote four stage bundles and two repair bundles', str(bundles))
t.check(all(open(os.path.join(rd, f), encoding='utf-8').read().startswith(head + '# Stage instructions\n') for f in stages), "every stage bundle's Boundaries block is the file's text exactly, then the scope block")
t.check(all(open(os.path.join(rd, f), encoding='utf-8').read().startswith(head + '# Repair pass ') for f in repairs), "every repair bundle opens with the same Boundaries block and scope block")
sb = SR.scope_block(rd)
t.check(sb.startswith('# Scope of these boundaries in this run\n') and f'The run directory, {rd}, is where this stage reads its inputs and writes its files' in sb
        and '`<product>_M/specs/`' in sb and "means the repository's merged specs" in sb and 'The orchestrator runs the quality gates and the reader test' in sb
        and '`../ASM_H_Hub.md`' in sb and "the Assembler's own document set" in sb,
        "the scope block: the run directory (with <product>_M/specs/) is the stage's to read and write; specs/ means the merged specs; done means its files; outside paths mean the Assembler's own set")
w3 = open(os.path.join(rd, 'W3_prompt.md'), encoding='utf-8').read() if os.path.exists(os.path.join(rd, 'W3_prompt.md')) else ''
t.check(w3.startswith(head) and 'specs/<capability>/spec.md' in w3 and w3.index('# Scope of these boundaries') < w3.index('# Stage instructions'),
        "W3's bundle, which generates <product>_M/specs/, carries the scope block before its instructions")
t.check(st.get('boundaries') == {'path': REL, 'sha256': SHA}, "state.json records the boundaries' repository path and sha256 once", str(st.get('boundaries')))
started = recs(led, 'stage_started')
t.check(len(started) == 4 and all(e.get('boundaries_sha256') == SHA for e in started), 'every stage_started carries boundaries_sha256', str([e.get('boundaries_sha256') for e in started]))
t.check(all(e.get('boundaries_sha256') == SHA for e in recs(led, 'stage_result')) and len(recs(led, 'repair_result')) == 2 and all(e.get('boundaries_sha256') == SHA for e in recs(led, 'repair_result')),
        'every stage_result and repair_result carries boundaries_sha256')
t.check(len(calls(log)) == 6 and st.get('status') == 'STOPPED' and 'two repair' in st.get('stop_reason', ''), 'the run is otherwise as before: four stages, two repairs, then the stop (R-04)', st.get('stop_reason', ''))

# 3. the file missing, empty, whitespace only or not UTF-8: the claude-code run stops before the first drafting stage; no call
for name, content in (('missing', None), ('empty', b''), ('blank', b'\n  \n\t\n'), ('binary', b'\xff\xfe\x00\x01'), ('bom', b'\xef\xbb\xbf'),
                      ('bom-blank', b'\xef\xbb\xbf \n\xef\xbb\xbf\t\n')):
    skill = fake_repo('repo_' + name, content)
    t.check(SR.boundaries(skill)[1:] == ('', None), f'boundaries(): {name} file -> no text, no sha256')
    r, rd, log, led, st = orchestrate(name, os.path.join(skill, 'scripts', 'orchestrator.py'))
    err = r.stderr.strip()
    t.check(st.get('status') == 'STOPPED' and REL in st.get('stop_reason', '') and 'missing or empty' in st.get('stop_reason', '') and not calls(log),
            f'{name}: the claude-code run stops with a plain reason and calls no model', st.get('stop_reason', '') + err[-200:])
    t.check(r.returncode != 0 and len(err.splitlines()) == 1 and 'Traceback' not in err and not recs(led, 'stage_started') and rd and not [f for f in os.listdir(rd) if f.endswith('_prompt.md')],
            f'{name}: one line on stderr; no stage started and no bundle written', err[-200:])
    t.check(st.get('boundaries') == {'path': REL, 'sha256': None}, f'{name}: state.json records the path with sha256 null')
# the runners themselves refuse, before any call: a stage and a repair (claude-code), a stage (API, before importing anthropic)
skill = os.path.join(d, 'repo_missing', 'skills', 'assembler'); rdir = os.path.join(d, 'runner_dir'); os.makedirs(rdir)
log = os.path.join(d, 'direct_calls.jsonl'); saved = {k: os.environ.get(k) for k in ('ASM_CLAUDE_BIN', 'BOUNDS_STUB_LOG', 'ANTHROPIC_API_KEY', 'ANTHROPIC_BASE_URL')}
# The API runner, were it to reach `anthropic` with an installed SDK, would find no key and an address that refuses.
os.environ.update(ASM_CLAUDE_BIN=stub, BOUNDS_STUB_LOG=log, ANTHROPIC_API_KEY='', ANTHROPIC_BASE_URL='http://127.0.0.1:9')
for label, act in (('claude-code stage', lambda: SR.make_runner('claude-code', 'claude-opus-5-5', skill, rdir).run('W1', '02_w1.md', {}, os.path.join(rdir, 'h.md'))),
                   ('claude-code repair', lambda: SR.make_runner('claude-code', 'claude-opus-5-5', skill, rdir).repair(rdir, os.path.join(rdir, 'g.json'), 1)),
                   ('API stage', lambda: SR.make_runner('api', 'claude-opus-5-5', skill, rdir).run('W1', '02_w1.md', {}, os.path.join(rdir, 'h.md')))):
    try:
        act(); refused = None
    except SR.NoBoundaries as e:
        refused = str(e)
    except Exception as e:  # e.g. the API runner reaching `import anthropic` first
        refused = None; label += f' (raised {type(e).__name__})'
    t.check(refused and '\n' not in refused and REL in refused and 'no model is called' in refused and not calls(log) and not os.listdir(rdir),
            f'{label}: refused with one plain line; no call, no bundle', str(refused))
for k, v in saved.items():
    if v is None: os.environ.pop(k, None)
    else: os.environ[k] = v
# a resumed claude-code run whose gates failed stops before the repair when the file has gone
skill = os.path.join(d, 'repo_missing', 'skills', 'assembler'); pr = os.path.join(d, 'gates_run'); os.makedirs(os.path.join(pr, 'set'))
open(os.path.join(pr, 'set', 'X_H_Hub.md'), 'w').write('# X\n\nplaceholder [draft]\n')
json.dump({'run_id': 'g1', 'trace_id': 'x', 'product': 'X', 'door': 'interview', 'runner': 'claude-code', 'status': 'GATES', 'repairs_gates': 0, 'models': PINS}, open(os.path.join(pr, 'state.json'), 'w'))
log = os.path.join(d, 'gates_calls.jsonl')
r = run(os.path.join(skill, 'scripts', 'orchestrator.py'), 'resume', '--run-dir', pr, env=dict(os.environ, ASM_CLAUDE_BIN=stub, BOUNDS_STUB_LOG=log))
st = json.load(open(os.path.join(pr, 'state.json'))); led = [json.loads(l) for l in open(os.path.join(pr, 'harness-actions.jsonl'))]
t.check(st['status'] == 'STOPPED' and REL in st.get('stop_reason', '') and not calls(log) and not recs(led, 'repair_result') and not os.path.exists(os.path.join(pr, 'REPAIR1_prompt.md')),
        'a failed gate pass with the file gone: the run stops before the repair; no call, no repair bundle', st.get('stop_reason', ''))
t.check(st.get('repairs_gates') == 0, 'the repair it did not run is not counted (repairs_gates stays 0)', str(st.get('repairs_gates')))
# any runner but the manual one stops: the API runner, and a runner name the orchestrator does not know
for kind in ('api', 'some-new-runner'):
    pr = os.path.join(d, 'assemble_' + kind); os.makedirs(pr)
    json.dump({'run_id': 'a1', 'trace_id': 'x', 'product': 'X', 'door': 'interview', 'runner': kind, 'status': 'ASSEMBLE', 'stage_index': 1, 'repairs_gates': 0, 'models': PINS}, open(os.path.join(pr, 'state.json'), 'w'))
    r = run(os.path.join(skill, 'scripts', 'orchestrator.py'), 'resume', '--run-dir', pr, env=dict(os.environ, ASM_CLAUDE_BIN=stub, BOUNDS_STUB_LOG=log))
    st = json.load(open(os.path.join(pr, 'state.json')))
    t.check(st['status'] == 'STOPPED' and REL in st.get('stop_reason', '') and 'Traceback' not in r.stderr and not calls(log), f'runner {kind!r}: the run stops before W1 without the boundaries', (st.get('stop_reason', '') + r.stderr)[-200:])

# 4. the manual runner writes the bundle with a visible warning line in place of the boundaries, and says so
skill = os.path.join(d, 'repo_missing', 'skills', 'assembler')
r, rd, log, led, st = orchestrate('manual', os.path.join(skill, 'scripts', 'orchestrator.py'), runner='manual')
w1 = open(os.path.join(rd, 'W1_prompt.md'), encoding='utf-8').read() if os.path.exists(os.path.join(rd, 'W1_prompt.md')) else ''
t.check(w1.startswith('# Boundaries (AGENTS.md)\n' + SR.BOUNDARIES_WARNING + '\n\n# Stage instructions\n') and SR.BOUNDARIES_WARNING.startswith('WARNING: ') and REL in SR.BOUNDARIES_WARNING,
        'manual runner: the W1 bundle carries the warning line in its Boundaries block', w1[:200])
t.check(SR.BOUNDARIES_WARNING in r.stdout and 'waiting' in r.stdout and st.get('status') == 'ASSEMBLE' and not calls(log), 'manual runner: the orchestrator prints the warning and waits for W1 as before', r.stdout[-300:])
res = recs(led, 'stage_result')
t.check(recs(led, 'stage_started')[0].get('boundaries_sha256', 'absent') is None and res and res[0].get('warning') == SR.BOUNDARIES_WARNING and res[0].get('boundaries_sha256', 'absent') is None,
        'manual runner: stage_started and stage_result record boundaries_sha256 null, and the result the warning')
mr = SR.make_runner('manual', 'm', skill, rd).repair(os.path.join(rd, 'set'), os.path.join(rd, 'none.json'), 1)
t.check(open(mr['prompt_bundle'], encoding='utf-8').read().startswith('# Boundaries (AGENTS.md)\n' + SR.BOUNDARIES_WARNING + '\n\n# Repair pass 1') and mr.get('warning') == SR.BOUNDARIES_WARNING,
        'manual runner: a repair bundle without boundaries carries the warning too')
t.check('# Scope of these boundaries' not in w1, 'manual runner: no scope block when there are no boundaries to scope')
mr = SR.make_runner('manual', 'm', SKILL, rd).run('W1', '02_w1.md', {}, os.path.join(rd, 'h.md'))
t.check(mr.get('boundaries_sha256') == SHA and 'warning' not in mr and open(mr['prompt_bundle'], encoding='utf-8').read().startswith(head_for(rd)), 'manual runner with the file present: the real block and scope block, its sha256, no warning')
# a manual run started without the file records its sha256 once the file is there, on the next resume
skill = fake_repo('repo_later')
r, rd, log, led, st = orchestrate('later', os.path.join(skill, 'scripts', 'orchestrator.py'), runner='manual')
p = os.path.join(d, 'repo_later', *REL.split('/')); os.makedirs(os.path.dirname(p)); open(p, 'wb').write(RAW)
r = run(os.path.join(skill, 'scripts', 'orchestrator.py'), 'resume', '--run-dir', rd)
st2 = json.load(open(os.path.join(rd, 'state.json')))
t.check(st.get('boundaries') == {'path': REL, 'sha256': None} and st2.get('boundaries') == {'path': REL, 'sha256': SHA} and SR.BOUNDARIES_WARNING not in r.stdout,
        'a run that started without the file: state.json records its sha256 on the resume after it is restored', str(st2.get('boundaries')))

# 5. what else builds a model prompt: the reader test stays isolated (no boundaries, by design); the sufficiency review
# carries its own rules inline, boundary 5 among them, and not the Assembler's AGENTS.md
rp = RT.prompt(RT.gather(SET))
t.check('# Boundaries (AGENTS.md)' not in rp and 'Non-negotiable boundaries' not in rp and TEXT[:200] not in rp, "the reader test's prompt carries no boundaries (the set and the questions only)")
sp = SUF.review_prompt(SUF.load_rubric(), 'material', 'FENCE')
t.check('Do not evaluate, score or profile any person' in sp and 'Non-negotiable boundaries' not in sp, "the sufficiency review's prompt states boundary 5 inline and does not carry AGENTS.md")
sys.exit(1 if t.report() else 0)
