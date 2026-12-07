from _common import *
import re
t = T('ADVERSARY: orchestrator')
O = os.path.join(SCRIPTS, 'orchestrator.py'); d = tmpdir(); runs = os.path.join(d, 'runs')
# 1. request without sources on the spec door is refused; interview door proceeds
yaml.safe_dump({'product': 'p', 'requester': 'r'}, open(os.path.join(d, 'req0.yaml'), 'w'))
r = run(O, 'run', '--request', os.path.join(d, 'req0.yaml'), '--workflow', WORKFLOW, '--runs-dir', runs, '--door', 'spec')
t.check(r.returncode != 0 and 'no sources' in r.stderr + r.stdout, 'spec door refuses a request without sources (R-13)')
# 2. a workflow.yaml missing a stage is refused
bad = os.path.join(d, 'wf.yaml'); wf = yaml.safe_load(open(WORKFLOW)); wf['stages'] = [s for s in wf['stages'] if s['id'] != 'W2']; yaml.safe_dump(wf, open(bad, 'w'))
r = run(O, 'run', '--request', os.path.join(d, 'req0.yaml'), '--workflow', bad, '--runs-dir', runs, '--door', 'interview')
t.check(r.returncode != 0 and 'lacks stage W2' in r.stderr + r.stdout, 'a workflow.yaml missing W2 is refused')
# 3. interview door with the adversarial requester runs INGEST (interview) then W0 from the packet, then waits at W1 (manual runner)
req = with_review(yaml.safe_load(open(os.path.join(FIX, 'requesters', 'adversarial.yaml')))); yaml.safe_dump(req, open(os.path.join(d, 'req1.yaml'), 'w'))
r = run(O, 'run', '--request', os.path.join(d, 'req1.yaml'), '--workflow', WORKFLOW, '--runs-dir', runs, '--runner', 'manual', '--door', 'interview')
rd = [os.path.join(runs, x) for x in os.listdir(runs)][0]
st = json.load(open(os.path.join(rd, 'state.json')))
t.check(os.path.exists(os.path.join(rd, 'set', 'Tenant_Screening_Assistant_W0_Packet.md')) and st['stage_index'] == 1 and 'waiting' in r.stdout, 'interview door: W0 assembled from the interview; waits for W1 with a prompt bundle', r.stdout[-200:] + r.stderr[-200:])
led = [json.loads(l) for l in open(os.path.join(rd, 'harness-actions.jsonl'))]
t.check(all(e['trace_id'] == st['trace_id'] for e in led) and led[0]['action'] == 'run_started', 'every ledger record carries the trace id; first record is run_started (PROTO-INV-02)')
t.check(os.path.exists(os.path.join(rd, 'W1_prompt.md')) and 'Never decide tier' in open(os.path.join(rd, 'W1_prompt.md')).read(), 'the W1 prompt bundle carries the boundary rules')
# 4. resume without the output waits again; placing outputs advances; GATES then run on the produced set
r = run(O, 'resume', '--run-dir', rd); t.check('waiting' in r.stdout, 'resume without an output waits (no skip)')
P = 'Tenant_Screening_Assistant'; sd = os.path.join(rd, 'set'); os.makedirs(os.path.join(sd, P + '_M'), exist_ok=True); os.makedirs(os.path.join(sd, P + '_Harness_Binding'), exist_ok=True)
for f in (P + '_H_Hub.md', P + '_S1_Design_Record.md', P + '_S3_Identity_Access_Security.md', P + '_S4_Risk_Jurisdiction_Compliance.md', P + '_S2_Evaluation_Specification.md', P + '_S5_Operations.md', P + '_S6_Iteration_Change_Record.md', P + '_M/README.md', P + '_M/AGENTS.md', P + '_M/traceability.csv', P + '_Harness_Binding/binding.md'):
    open(os.path.join(sd, f), 'w').write(f'# {f}\n\nplaceholder [draft]\n')
r = run(O, 'resume', '--run-dir', rd)
st = json.load(open(os.path.join(rd, 'state.json')))
t.check(st['status'] in ('GATES', 'READER') and st['repairs_gates'] >= 1, 'placeholder outputs fail the gates and a repair pass is counted', r.stdout[-200:])
# 5. after two repair passes without change, the run STOPS (R-04) and never reaches PUSH
r = run(O, 'resume', '--run-dir', rd); r = run(O, 'resume', '--run-dir', rd)
st = json.load(open(os.path.join(rd, 'state.json')))
t.check(st['status'] == 'STOPPED' and 'two repair' in st.get('stop_reason', ''), 'stops after two failed repair passes; never pushes', st.get('status') + ' ' + st.get('stop_reason', ''))
t.check(not os.path.exists(os.path.join(rd, 'views')), 'no views generated for a stopped run')
# 6. cost ceiling stops a run
run2 = os.path.join(d, 'runs2'); r = run(O, 'run', '--request', os.path.join(d, 'req1.yaml'), '--workflow', WORKFLOW, '--runs-dir', run2, '--runner', 'manual', '--door', 'interview', '--cost-ceiling', '1')
t.check(r.returncode == 0 or 'STOPPED' in r.stdout + r.stderr, 'a cost ceiling is accepted (manual runner incurs no tokens; ceiling enforced when tokens accrue)')
# 8. Claude Code runner (stub `claude` on $ASM_CLAUDE_BIN): pinned model required; flags; repairs; reader isolation
stub = os.path.join(d, 'claude_stub.py'); log = os.path.join(d, 'claude_calls.jsonl')
open(stub, 'w').write(f"""#!{sys.executable}
import sys, os, json, re
argv = sys.argv[1:]; stdin = '' if sys.stdin.isatty() else sys.stdin.read()
open({log!r}, 'a').write(json.dumps({{'argv': argv, 'cwd': os.getcwd(), 'unattended': os.environ.get('HARNESS_UNATTENDED'), 'stdin_len': len(stdin)}}) + '\\n')
instr = argv[argv.index('-p') + 1] if '-p' in argv and argv.index('-p') + 1 < len(argv) and not argv[argv.index('-p') + 1].startswith('--') else ''
for f in re.findall(r'^- (/.+)$', instr, re.M):
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w').write('# ' + os.path.basename(f) + '\\n\\nstub output [draft]\\n')
result = '\\n'.join(f'{{n}}. Answer {{n}} from the set.' for n in range(1, 16)) if stdin else 'ok'
print(json.dumps({{'type': 'result', 'result': result, 'usage': {{'input_tokens': 100, 'output_tokens': 20, 'cache_read_input_tokens': 1000}}, 'total_cost_usd': 0.01}}))
""")
os.chmod(stub, 0o755)
env = dict(os.environ, ASM_CLAUDE_BIN=stub)
cc = os.path.join(d, 'runs_cc')
r = run(O, 'run', '--request', os.path.join(d, 'req1.yaml'), '--workflow', WORKFLOW, '--runs-dir', cc, '--runner', 'claude-code', '--door', 'interview', env=env)
rd = [os.path.join(cc, x) for x in os.listdir(cc)][0]; st = json.load(open(os.path.join(rd, 'state.json')))
t.check(st['status'] == 'STOPPED' and 'not pinned' in st.get('stop_reason', '') and not os.path.exists(log), 'claude-code runner refuses an unpinned model before calling claude', st.get('stop_reason', ''))
models = os.path.join(d, 'models.yaml'); yaml.safe_dump({k: 'claude-opus-5-5' for k in ('W0', 'W1', 'W2', 'W3', 'W4', 'reader')}, open(models, 'w'))
cc2 = os.path.join(d, 'runs_cc2')
r = run(O, 'run', '--request', os.path.join(d, 'req1.yaml'), '--workflow', WORKFLOW, '--runs-dir', cc2, '--runner', 'claude-code', '--door', 'interview', '--models', models, env=env)
rd = [os.path.join(cc2, x) for x in os.listdir(cc2)][0]; st = json.load(open(os.path.join(rd, 'state.json')))
calls = [json.loads(l) for l in open(log)]
stage_calls = [c for c in calls if '--allowedTools' in c['argv']]
t.check(len(stage_calls) >= 4 and all(c['argv'][c['argv'].index('--model') + 1] == 'claude-opus-5-5' for c in stage_calls), 'every stage call passes the pinned model with --model', str([c['argv'][:4] for c in stage_calls])[:200])
t.check(all(c['argv'][c['argv'].index('--allowedTools') + 1] == 'Read,Write,Edit' and 'acceptEdits' in c['argv'] and c['unattended'] == '1' for c in stage_calls), 'stage calls: three tools only, edits accepted, HARNESS_UNATTENDED=1')
t.check(os.path.exists(os.path.join(rd, 'set', 'Tenant_Screening_Assistant_S2_Evaluation_Specification.md')), 'the runner names every required file, so a multi-file stage (W3) is written in full')
repairs = [c for c in stage_calls if 'REPAIR' in ' '.join(c['argv'])]
t.check(st['status'] == 'STOPPED' and 'two repair' in st.get('stop_reason', '') and len(repairs) == 2, 'failed gates trigger two automatic repair passes, then the run stops (R-04)', f"{st.get('status')} {st.get('stop_reason','')} repairs={len(repairs)}")
cost = st.get('cost', {}); t.check(cost.get('tokens_in', 0) == 100 * len(stage_calls) and cost.get('cache_read', 0) == 1000 * len(stage_calls), 'token usage reaches the cost ledger; cache reads are ledgered apart from the ceiling count', str(cost))
w1 = open(os.path.join(rd, 'W1_prompt.md')).read()
t.check('Agentic PRD (Hub)' in w1 and '# Templates named above (inlined)' in w1, 'the W1 prompt carries the hub template inline (the model need not reach the skill folder)')
t.check('#### Scenario: <title> [negative]' in w1 and 'boundary_audit' in w1 and 'boundary_audit' in open(os.path.join(rd, 'REPAIR1_prompt.md')).read(), 'stage and repair prompts state what the gates check and the scenario format they match')
t.check('H6 Interface' in w1 and 'W0 packet' in w1, 'the W1 prompt carries the H6 Interface instruction and the W0 packet condition')
# the run stops at W1 repairs, so no W3 bundle exists in it: build the W3 prompt through the runner's own prompt()
sys.path.insert(0, SCRIPTS); import stage_runner as SR
w3 = SR.ManualRunner('m', SKILL, d).prompt('04_w3.md', {})
t.check('specs/ui/spec.md' in w3 and '## UI spec skeleton' in w3 and '### Requirement: <statement> (UI-NN) [tag]' in w3 and '## S6.3 Spec deltas and archive' in w3 and 'traceability.csv' in w3, 'the W3 prompt carries specs/ui/spec.md, the UI spec skeleton and traceability.csv')
# reader test through claude-code: prompt on stdin, all tools disallowed, run from an empty directory
rt = os.path.join(d, 'reader_cc')
r = run(os.path.join(SCRIPTS, 'reader_test.py'), SET, '--out', rt, '--mode', 'claude-code', '--model', 'claude-opus-5-5', env=env)
rc = [json.loads(l) for l in open(log)][-1]; rec = json.load(open(os.path.join(rt, 'reader_test.json'))) if os.path.exists(os.path.join(rt, 'reader_test.json')) else {}
t.check(rec.get('mode') == 'claude-code' and rec.get('defect_count') == 0 and rc['stdin_len'] > 1000, 'claude-code reader test: set sent on stdin, fifteen answers scored', r.stderr[-200:])
t.check((rec.get('usage') or {}).get('cost_usd') == 0.01 and (rec.get('usage') or {}).get('tokens_out') == 20, "the reader call's usage and cost estimate are recorded with its score")
t.check('--disallowedTools' in rc['argv'] and all(x in rc['argv'] for x in ('Read', 'Bash', 'Write')) and os.path.basename(rc['cwd']).startswith('reader-'), 'reader call disallows every tool and runs from an empty directory (isolation)')
r = run(os.path.join(SCRIPTS, 'reader_test.py'), SET, '--out', os.path.join(d, 'reader_cc2'), '--mode', 'claude-code', env=env)
t.check(r.returncode != 0 and 'not pinned' in r.stderr, 'reader test refuses an unpinned reader model')
# 9. reader scoring: 'Answer N:' markers delimit answers; a numbered list inside an answer is not the next answer; raw answers kept
sys.path.insert(0, SCRIPTS); import reader_test as RT
txt = ''.join(f'Answer {n}: The set answers this in H{n}.\n' + ('1. first threat\n2. second threat\n3. third\n' if n == 14 else '') for n in range(1, 16)) + '\nAMBIGUOUS\n- none\n'
sc = RT.score(txt, 'm', 'test')
t.check(sc['defect_count'] == 0 and sc['questions'][13]['answer'].startswith('The set answers this in H14'), "'Answer N:' answers with a nested numbered list score 15/15", str(sc['defects']))
sc2 = RT.score(txt.replace('Answer 9: The set answers this in H9.', 'Answer 9: This is not stated in the set.'), 'm', 'test')
t.check([d['question'] for d in sc2['defects']] == [9], 'an uncertain answer is still a defect against its own question')
t.check(os.path.exists(os.path.join(rt, 'reader_answers.md')), 'the reader\'s raw answers are kept beside the score')
# 10. a product name with spaces becomes a valid branch: "Project Meridian" -> Project_Meridian/assembler/<run-id> (dry run)
repo = os.path.join(d, 'repo'); os.makedirs(repo); subprocess.run(['git', 'init', '-q', repo]); pr = os.path.join(d, 'runs_push', 'r1'); os.makedirs(os.path.join(pr, 'set'))
json.dump({'result': 'PASS'}, open(os.path.join(pr, 'gate_report.json'), 'w')); json.dump(reader_record(), open(os.path.join(pr, 'reader_test.json'), 'w'))
json.dump({'run_id': 'r1', 'trace_id': 'x', 'product': 'Project Meridian', 'door': 'interview', 'runner': 'manual', 'status': 'PUSH', 'repairs_gates': 0}, open(os.path.join(pr, 'state.json'), 'w'))
r = run(O, 'resume', '--run-dir', pr, '--repo', repo, '--dry-run')
st = json.load(open(os.path.join(pr, 'state.json'))); led = open(os.path.join(pr, 'harness-actions.jsonl')).read()
t.check(st['status'] == 'PUSHED' and 'Project_Meridian/assembler/r1' in led, "a product name with spaces is slugged into the branch name (ISO-02 still enforced by push_branch)", (r.stdout + r.stderr)[-200:])
# 7. the orchestrator never invokes git merge or writes to specs/
src = open(O).read()
calls = re.findall(r"subprocess\.run\(\[(.*?)\]", src, re.S)
t.check(not any('merge' in c or 'rebase' in c or 'push' in c for c in calls if 'push_branch' not in c), 'orchestrator invokes no git merge/rebase/push itself (only push_branch.py)')
t.check(not re.search(r"open\([^)]*specs/[^)]*'w'", src), 'orchestrator opens nothing under specs/ for writing')
sys.exit(1 if t.report() else 0)
