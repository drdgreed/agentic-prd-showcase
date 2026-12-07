import os, sys, subprocess, tempfile, shutil, json, yaml
HERE = os.path.dirname(os.path.abspath(__file__)); SKILL = os.path.abspath(os.path.join(HERE, '..')); SCRIPTS = os.path.join(SKILL, 'scripts'); FIX = os.path.join(SKILL, 'fixtures')
def _find(candidates, probe):
    for c in candidates:
        c = os.path.abspath(c)
        if probe(c): return c
    return os.path.abspath(candidates[0])
# Two layouts: the workspace (skills inside the set; workflow beside the design folder) and the governed repository
# (skills/assembler at the root; sets/Assembler; workflow/). Environment variables override.
_ws_set = os.path.join(SKILL, '..', '..'); _repo_root = os.path.join(SKILL, '..', '..'); _repo_set = os.path.join(_repo_root, 'sets', 'Assembler')
SET = os.environ.get('ASM_SET') or _find([_ws_set, _repo_set], lambda c: any('H_Hub' in f for f in os.listdir(c)) if os.path.isdir(c) else False)
WORKFLOW = os.environ.get('ASM_WORKFLOW') or _find([os.path.join(_ws_set, '..', '..', 'Agentic_Delivery_Workflow', 'workflow.yaml'), os.path.join(_repo_root, 'workflow', 'workflow.yaml')], os.path.exists)
REGISTRAR = os.environ.get('ASM_REGISTRAR') or _find([os.path.join(_ws_set, '..', '..', 'Registrar_Agent_Design', 'registrar', 'scripts', 'registrar.py'), os.path.join(_repo_root, 'registrar', 'scripts', 'registrar.py')], os.path.exists)
# The deny guard: unless a suite names its own stub, every `claude` the Assembler starts is this one, which logs the call
# and exits 1, so stage_runner never falls back to a real `claude` on PATH. T.report() fails a suite that reached it.
import atexit
_DENY_DIR = tempfile.mkdtemp(prefix='asm-deny-'); atexit.register(shutil.rmtree, _DENY_DIR, True)
DENY_LOG, DENY_STUB = os.path.join(_DENY_DIR, 'calls.jsonl'), os.path.join(_DENY_DIR, 'claude_deny.py')
with open(DENY_STUB, 'w') as _f:
    _f.write(f"#!{sys.executable}\nimport sys, json, os\nopen({DENY_LOG!r}, 'a').write(json.dumps({{'argv': sys.argv[1:], 'cwd': os.getcwd()}}) + '\\n')\n"
             "sys.stderr.write('deny guard: no test may reach claude without its own stub')\nsys.exit(1)\n")
os.chmod(DENY_STUB, 0o755)
os.environ.setdefault('ASM_CLAUDE_BIN', DENY_STUB)
def deny_calls():
    return [json.loads(l) for l in open(DENY_LOG)] if os.path.exists(DENY_LOG) else []
def run(*args, env=None, cwd=None):
    return subprocess.run([sys.executable] + list(args), capture_output=True, text=True, env=env or os.environ.copy(), cwd=cwd)
def tmpdir(): return tempfile.mkdtemp(prefix='asm-test-')
def reader_record(failing=(), verdict='uncertain', **extra):
    """A reader_test.json as reader_test.score writes it: all fifteen questions, the ids in `failing` with `verdict`. `extra`
    keys are added or replace keys, which is how a suite builds a record after the repair pass, or a damaged one."""
    if SCRIPTS not in sys.path: sys.path.insert(0, SCRIPTS)
    import reader_test as RT
    qs = [{'id': n, 'role': role, 'question': q, 'section': sec, 'answer': 'answer', 'verdict': verdict if n in failing else 'answered'} for role, n, q, sec in RT.QUESTIONS]
    ds = [{'question': q['id'], 'section': q['section'], 'verdict': verdict} for q in qs if q['id'] in failing]
    return dict({'model_id': 'm', 'effort': None, 'mode': 'manual', 'questions': qs, 'defects': ds, 'defect_count': len(ds)}, **extra)
def with_review(req, ingest_dir=None):
    """The request with a `review` block on its current material. A suite that does not test the check for missing
    information records it as the operator's dismissal with that reason, which the orchestrator accepts (change
    sufficiency-threshold: it drafts only on a recorded check, or a dismissal with a reason)."""
    if SCRIPTS not in sys.path: sys.path.insert(0, SCRIPTS)
    import sufficiency
    return dict(req, review={'material_sha256': sufficiency.material_sha256(req, ingest_dir), 'status': 'dismissed', 'reason': 'Not under test in this suite.'})
class T:
    def __init__(self, name): self.name = name; self.results = []
    def check(self, cond, label, detail=''):
        self.results.append((bool(cond), label, detail)); return cond
    def report(self):
        if os.environ.get('ASM_CLAUDE_BIN') == DENY_STUB:  # the suite ran under the deny guard: nothing may have reached it
            dc = deny_calls()
            self.check(not dc, 'deny guard: no unexpected claude call', str(dc)[:300])
        fails = [r for r in self.results if not r[0]]
        for ok, label, detail in self.results: print(f"  [{'PASS' if ok else 'FAIL'}] {label}" + (f" — {detail}" if detail and not ok else ''))
        print(f"{self.name}: {len(self.results)-len(fails)}/{len(self.results)} passed"); return len(fails)
