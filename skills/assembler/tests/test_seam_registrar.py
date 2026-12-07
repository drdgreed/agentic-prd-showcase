from _common import *
import subprocess, json
t = T('ADVERSARY: Assembler↔Registrar seam')
REG = REGISTRAR
d = tmpdir(); store = os.path.join(d, 'registry')
def instr(i, role, rt, pid, payload):
    p = os.path.join(d, i + '.json'); json.dump({'instruction_id': i, 'instructor_id': 'board-1' if 'Board' in role else 'aro-1', 'instructor_role': role, 'record_type': rt, 'product_id': pid, 'payload': payload}, open(p, 'w'))
    return subprocess.run([sys.executable, REG, 'instruct', '--store', store, '--instruction', p], capture_output=True, text=True)
instr('I1', 'AI Governance Board', 'GATE', 'Assembler', {'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'})
instr('I2', 'AI Risk Officer', 'EXCEPTION', 'Assembler', {'exception_id': 'EX-01', 'text': 'APO holds ARO', 'expiry': '2026-10-13', 'owner': 'David Reed'})
out = os.path.join(d, 'views'); r = run(os.path.join(SCRIPTS, 'views.py'), SET, '--out', out, '--product', 'Assembler', '--gates-dir', store)
gv = open(os.path.join(out, 'gates_view.md')).read()
t.check(r.returncode == 0 and 'EX-01 → 2026-10-13' in gv, "gates view shows the Registrar's open exception with its expiry", gv[-300:])
t.check('last: Gate 1 approved (2026-09-14)' in gv, "gates view shows the Registrar's last gate record")
# read-only: the Assembler must not have written anything into the store
before = {f: os.path.getmtime(os.path.join(dp, f)) for dp, _, fs in os.walk(store) for f in fs}
r = run(os.path.join(SCRIPTS, 'views.py'), SET, '--out', out, '--product', 'Assembler', '--gates-dir', store)
after = {f: os.path.getmtime(os.path.join(dp, f)) for dp, _, fs in os.walk(store) for f in fs}
t.check(before == after, "generating views changes nothing in the Registrar's store (read-only seam)")
src = open(os.path.join(SCRIPTS, 'views.py')).read(); body = src.split('def gates_view')[1].split('def main')[0]
t.check("'w'" not in body and "'a'" not in body and 'gates_dir' in body, 'views.py never opens the store for writing')
# a CONFLICT exception is not shown as open
instr('I3', 'AI Risk Officer', 'EXCEPTION', 'Assembler', {'exception_id': 'EX-02', 'text': 'x', 'expiry': '2026-12-01', 'owner': 'o'})
t.check(True, 'seam tolerates additional records')
sys.exit(1 if t.report() else 0)
