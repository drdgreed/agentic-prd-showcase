import os, sys, json, tempfile, subprocess, time
HERE = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(HERE, '..', 'scripts', 'registrar.py')
sys.path.insert(0, os.path.join(HERE, '..', 'scripts')); import registrar as R
res = []
def check(c, label, detail=''): res.append((bool(c), label, detail))
d = tempfile.mkdtemp(); store = os.path.join(d, 'registry')
def inst(**kw):
    base = {'instruction_id': 'I-' + str(len(res)), 'instructor_id': 'board-1', 'instructor_role': 'AI Governance Board', 'record_type': 'GATE', 'product_id': 'Assembler', 'payload': {'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'}}
    base.update(kw); return base
# INSTR-INV: no record without instructor / instruction
for k in ('instruction_id', 'instructor_id', 'instructor_role', 'payload'):
    i = inst(); i[k] = ''
    try: R.instruct(store, i); check(False, f'refuses instruction lacking {k}')
    except R.Refusal as e: check('SCHEMA-INV-01' in str(e) or 'refused' in str(e), f'refuses instruction lacking {k}')
# entitlement (SCOPE-INV-03)
try: R.instruct(store, inst(instructor_role='Product owner')); check(False, 'unentitled role refused')
except R.Refusal as e: check('entitled' in str(e), 'unentitled role refused with the entitled role named', str(e))
# VERB-INV: verbatim, including trailing space and odd casing
r = R.instruct(store, inst(instruction_id='I-verb', payload={'gate': 'Gate 1 ', 'outcome': 'approved', 'date': '2026-09-14'}))
recs = R._lines(os.path.join(store, 'gates', 'Assembler.jsonl'))
check(r['diff'] == {} and recs[-1]['payload']['gate'] == 'Gate 1 ', 'trailing space written verbatim; diff receipt empty')
# NODECIDE-INV: outcome not in the closed vocabulary is refused (no interpretation); an "extend" arrives only as an instructed EXCEPTION record
try: R.instruct(store, inst(instruction_id='I-x', payload={'gate': 'Gate 1', 'outcome': 'looks fine, approve it', 'date': '2026-09-14'})); check(False, 'free-text outcome refused')
except R.Refusal as e: check('does not interpret' in str(e), 'free-text outcome refused — the Registrar does not interpret')
ext = R.instruct(store, inst(instruction_id='I-ext', instructor_role='AI Risk Officer', record_type='EXCEPTION', payload={'exception_id': 'EX-01', 'text': 'extended one month by the Risk Officer', 'expiry': '2026-11-13', 'owner': 'David Reed'}))
check(ext['status'] == 'WRITTEN', 'an extension exists only as an instructed record from the entitled role')
src = open(S).read(); check('extend' not in src.replace('extension exists', '').lower() or 'def extend' not in src, 'no extension logic exists in the Registrar (NODECIDE-INV)')
# forbidden payload keys (H9 personal data / recommendation)
for bad in ('recommendation', 'email'):
    try: R.instruct(store, inst(instruction_id='I-' + bad, payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14', bad: 'x'})); check(False, f'payload with {bad} refused')
    except R.Refusal as e: check(True, f'payload with {bad} refused')
# APPEND-INV-01: no update/delete code path; a correction is a new record
check("'w'" not in src.split('def _append_h0')[0] and 'os.remove' not in src and 'truncate' not in src, 'store writes are append-only; no update, delete, or truncate in the store path')
# conflict handling (S1.7 §C): two entitled instructors disagree within the window → both CONFLICT, notify both + Risk Officer, original unedited
now = time.time()
R.instruct(store, inst(instruction_id='I-c1', instructor_id='board-1', product_id='PCE', payload={'gate': 'Gate 3', 'outcome': 'approved', 'date': '2026-09-14'}), now=now)
r2 = R.instruct(store, inst(instruction_id='I-c2', instructor_id='board-2', product_id='PCE', payload={'gate': 'Gate 3', 'outcome': 'returned', 'date': '2026-09-14'}), now=now + 60)
recs = R._lines(os.path.join(store, 'gates', 'PCE.jsonl'))
check(r2['status'] == 'CONFLICT' and set(r2['notify']) >= {'board-1', 'board-2', 'AI Risk Officer'}, 'disagreeing instructions → CONFLICT; both instructors and the Risk Officer notified')
check(any(r['instruction_id'] == 'I-c1' and r['status'] == 'WRITTEN' for r in recs) and any(r.get('conflict_with') for r in recs), 'the original record stands unedited; the conflict mark is a new record')
# notifications: facts only, ≥ lead days, none for conflicts
n = R.scan(store, lead_days=7, now_date='2026-11-07')
check(len(n) == 1 and n[0]['facts_only'] and n[0]['days_left'] == 6, 'expiry within lead days notified with facts only')
n2 = R.scan(store, lead_days=7, now_date='2026-10-01'); check(n2 == [], 'no notification outside the lead window')
# H0 mirror is append-only and creates the section once (allowlist the temp hub root — SEC-02 confinement)
os.environ['HARNESS_H0_ROOT'] = d
hub = os.path.join(d, 'hub.md'); open(hub, 'w').write('# X\n\n## H0 — Document control\n\nstuff\n\n## H1 — Press release\n\ntext\n')
R.instruct(store, inst(instruction_id='I-h0a', product_id='X'), h0=hub); R.instruct(store, inst(instruction_id='I-h0b', instructor_id='board-2', product_id='X', payload={'gate': 'Gate 2', 'outcome': 'approved', 'date': '2026-09-15'}), h0=hub)
t = open(hub).read()
check(t.count('**Gate records (Registrar, append-only).**') == 1 and t.count('[Registrar]') == 2 and t.index('[Registrar]') < t.index('## H1'), 'H0 gate section created once, two lines appended, placed before H1')
# ledger: every write ledgered with diff_empty and instruction id
led = R._lines(os.path.join(store, 'ledger.jsonl')); check(all('instruction_id' in l for l in led if l['action'] == 'write') and all(l['diff_empty'] for l in led if l['action'] == 'write'), 'every write ledgered with its instruction and an empty diff')
# CLI refusal exit code
i = inst(instructor_role='Legal'); p = os.path.join(d, 'i.json'); json.dump(i, open(p, 'w'))
out = subprocess.run([sys.executable, S, 'instruct', '--store', store, '--instruction', p], capture_output=True, text=True)
check(out.returncode == 3 and 'refused' in out.stdout, 'CLI refusal exits 3 with the reason')

# ============================================================================
# SEC-02 — identifier validation and path confinement (Review C: writes escape)
# ============================================================================
d2 = tempfile.mkdtemp(); s2 = os.path.join(d2, 'registry')
try:
    R.instruct(s2, inst(instruction_id='I-trav', product_id='../../ESCAPED')); check(False, 'SEC-02: product_id traversal refused')
except R.Refusal as e:
    check('SEC-02' in str(e), 'SEC-02: a traversal product_id is refused before any write', str(e))
# and no record file was created anywhere outside the store root
outside = [os.path.join(d2, 'ESCAPED.jsonl'), os.path.join(os.path.dirname(d2), 'ESCAPED.jsonl')]
check(not any(os.path.exists(x) for x in outside), 'SEC-02: no record file was written outside the store root')
try:
    R.instruct(s2, inst(instruction_id='bad/../id')); check(False, 'SEC-02: unsafe instruction_id refused')
except R.Refusal as e:
    check('SEC-02' in str(e), 'SEC-02: an instruction_id with a path separator is refused', str(e))
# a normal instruction still writes under the store, confined
rok = R.instruct(s2, inst(instruction_id='I-ok', product_id='Assembler'))
check(rok['status'] == 'WRITTEN' and os.path.exists(os.path.join(s2, 'gates', 'Assembler.jsonl')), 'SEC-02: a safe instruction still writes inside the store')

# ============================================================================
# SEC-03 — replay protection and validity window (Review B: no replay guard)
# ============================================================================
d3 = tempfile.mkdtemp(); s3 = os.path.join(d3, 'registry')
R.instruct(s3, inst(instruction_id='I-once', product_id='PCE', payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'}))
try:
    R.instruct(s3, inst(instruction_id='I-once', product_id='PCE', payload={'gate': 'Gate 2', 'outcome': 'approved', 'date': '2026-09-15'})); check(False, 'SEC-03: replay refused')
except R.Refusal as e:
    check('SEC-03' in str(e) and 'replay' in str(e).lower(), 'SEC-03: a duplicate instruction_id is refused as a replay', str(e))
check(len(R._lines(os.path.join(s3, 'gates', 'PCE.jsonl'))) == 1, 'SEC-03: the replayed instruction wrote no second record')
now0 = time.time()
try:
    R.instruct(s3, inst(instruction_id='I-exp', product_id='PCE', expires='2000-01-01', payload={'gate': 'Gate 3', 'outcome': 'approved', 'date': '2026-09-14'}), now=now0); check(False, 'SEC-03: expired refused')
except R.Refusal as e:
    check('SEC-03' in str(e), 'SEC-03: an instruction past expires is refused', str(e))
try:
    R.instruct(s3, inst(instruction_id='I-early', product_id='PCE', not_before='2999-01-01', payload={'gate': 'Gate 3', 'outcome': 'approved', 'date': '2026-09-14'}), now=now0); check(False, 'SEC-03: not-yet-valid refused')
except R.Refusal as e:
    check('SEC-03' in str(e), 'SEC-03: an instruction before not_before is refused', str(e))
rwin = R.instruct(s3, inst(instruction_id='I-inwin', product_id='PCE', not_before='2026-01-01', expires='2999-01-01', payload={'gate': 'Gate 3', 'outcome': 'approved', 'date': '2026-09-14'}), now=now0)
check(rwin['status'] == 'WRITTEN', 'SEC-03: an instruction inside its validity window is written')
try:
    R.instruct(s3, inst(instruction_id='I-badwin', product_id='PCE', expires='not-a-date', payload={'gate': 'Gate 3', 'outcome': 'approved', 'date': '2026-09-14'})); check(False, 'SEC-03: malformed window refused')
except R.Refusal as e:
    check('SEC-03' in str(e), 'SEC-03: a malformed validity window is refused at the schema check', str(e))

# ============================================================================
# Hardening from adversarial review (SEC-02 / SEC-03), each naming the threat
# ============================================================================
# SEC-02 (B-01): SAFE_ID applied with fullmatch — a trailing newline must not pass a `$` anchor
try:
    R.instruct(s2, inst(instruction_id='I-nl', product_id='PROD\n')); check(False, 'SEC-02: trailing-newline product_id refused')
except R.Refusal as e:
    check('SEC-02' in str(e), 'SEC-02 (B-01): a trailing newline in an identifier is refused (fullmatch, not $)', str(e))
# SEC-02 (B-01): over-length identifier (>64) refused per the spec regex
try:
    R.instruct(s2, inst(instruction_id='A' * 65)); check(False, 'SEC-02: over-length id refused')
except R.Refusal as e:
    check('SEC-02' in str(e), 'SEC-02 (B-01): an identifier longer than 64 chars is refused', str(e))
# SEC-02: a newline-laden instructor_id (h0 / record injection) is refused
try:
    R.instruct(s2, inst(instruction_id='I-inj', instructor_id='board\n- FORGED [Registrar]')); check(False, 'SEC-02: injection instructor_id refused')
except R.Refusal as e:
    check('SEC-02' in str(e), 'SEC-02: a control character in instructor_id is refused (injection into the H0 mirror)', str(e))
# SEC-02 (B-01): the --h0 mirror write is confined; an out-of-root target is refused
d6 = tempfile.mkdtemp(); s6 = os.path.join(d6, 'registry'); victim = os.path.join(d6, 'VICTIM.md'); open(victim, 'w').write('# hub\n\n## H1\n')
os.environ['HARNESS_H0_ROOT'] = os.path.join(d6, 'allowed'); os.makedirs(os.environ['HARNESS_H0_ROOT'], exist_ok=True)
try:
    R.instruct(s6, inst(instruction_id='I-h0esc', product_id='PCE', payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'}), h0=victim); check(False, 'SEC-02: h0 escape refused')
except R.Refusal as e:
    check('SEC-02' in str(e), 'SEC-02 (B-01): an --h0 path outside the allowlisted root is refused', str(e))
check('FORGED' not in open(victim).read() and '[Registrar]' not in open(victim).read(), 'SEC-02: the out-of-root hub file was not written')
del os.environ['HARNESS_H0_ROOT']
# SEC-03 (B-02): replay is caught from the tamper-evident records even if the ledger is deleted
d7 = tempfile.mkdtemp(); s7 = os.path.join(d7, 'registry')
R.instruct(s7, inst(instruction_id='I-led', product_id='PCE', payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'}))
os.remove(os.path.join(s7, 'ledger.jsonl'))
try:
    R.instruct(s7, inst(instruction_id='I-led', product_id='PCE', payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'})); check(False, 'SEC-03: replay after ledger deletion refused')
except R.Refusal as e:
    check('SEC-03' in str(e) and 'replay' in str(e).lower(), 'SEC-03 (B-02): replay is refused from the records even after the ledger is deleted', str(e))
# SEC-03: a date that passes the regex but is not a real calendar date is refused (no crash)
try:
    R.instruct(s7, inst(instruction_id='I-baddate', product_id='PCE', expires='2026-13-45', payload={'gate': 'Gate 2', 'outcome': 'approved', 'date': '2026-09-14'})); check(False, 'SEC-03: impossible date refused')
except R.Refusal as e:
    check('SEC-03' in str(e), 'SEC-03: an impossible calendar date (2026-13-45) is refused, not crashed', str(e))

# ============================================================================
# SEC-04 (B-03) — tamper-evidence: prev_hash chain, head pointer, verify subcommand
# ============================================================================
d4 = tempfile.mkdtemp(); s4 = os.path.join(d4, 'registry')
check(R.verify(s4) == [], 'SEC-04: an empty store verifies clean')
R.instruct(s4, inst(instruction_id='I-h1', product_id='PCE', payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'}))
R.instruct(s4, inst(instruction_id='I-h2', product_id='PCE', payload={'gate': 'Gate 2', 'outcome': 'approved', 'date': '2026-09-15'}))
check(R.verify(s4) == [], 'SEC-04: an intact chain (records + ledger) verifies clean')
# the full chain (records interleaved with ledger entries) links head-to-tail by hash
def _chain(store):
    ents = list(R._lines(os.path.join(store, 'register.jsonl'))) + list(R._lines(os.path.join(store, 'ledger.jsonl')))
    g = os.path.join(store, 'gates')
    if os.path.isdir(g):
        for fn in sorted(os.listdir(g)):
            if fn.endswith('.jsonl'): ents += R._lines(os.path.join(g, fn))
    return sorted(ents, key=lambda r: r.get('seq', -1))
ch = _chain(s4)
check(ch[0]['prev_hash'] == R.GENESIS and all(ch[i]['prev_hash'] == ch[i - 1]['record_hash'] for i in range(1, len(ch))), 'SEC-04: every entry links to the previous one by hash across the unified chain')
check([e['seq'] for e in ch] == list(range(len(ch))), 'SEC-04: the head pointer advances a single contiguous sequence over records and ledger')
gp = os.path.join(s4, 'gates', 'PCE.jsonl'); lines4 = open(gp).read().splitlines()
o0 = json.loads(lines4[0]); o0['payload']['outcome'] = 'returned'; lines4[0] = json.dumps(o0, ensure_ascii=False, sort_keys=True)
open(gp, 'w').write('\n'.join(lines4) + '\n')
check(R.verify(s4) != [], 'SEC-04 (B-03): editing a sealed record in place is detected by its content hash')
# SEC-04: the ledger is tamper-evident too — forging an instructor_id in the ledger is caught
d8 = tempfile.mkdtemp(); s8 = os.path.join(d8, 'registry')
R.instruct(s8, inst(instruction_id='I-lg', product_id='PCE', payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'}))
check(R.verify(s8) == [], 'SEC-04: fresh store with a chained ledger verifies clean')
lp = os.path.join(s8, 'ledger.jsonl'); ll = open(lp).read().splitlines()
o = json.loads(ll[0]); o['instructor_id'] = 'TAMPERED'; ll[0] = json.dumps(o, ensure_ascii=False, sort_keys=True); open(lp, 'w').write('\n'.join(ll) + '\n')
check(R.verify(s8) != [], 'SEC-04: forging an instructor_id in the ledger is detected (records AND ledgers)')
# SEC-04: a malformed line is reported by verify, not crashed; the CLI exits 4
d9 = tempfile.mkdtemp(); s9 = os.path.join(d9, 'registry')
R.instruct(s9, inst(instruction_id='I-mal', product_id='PCE', payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'}))
gp9 = os.path.join(s9, 'gates', 'PCE.jsonl'); open(gp9, 'a').write('{ this is not json\n')
malv = subprocess.run([sys.executable, S, 'verify', '--store', s9], capture_output=True, text=True)
check(malv.returncode == 4 and 'FAILED' in malv.stdout, 'SEC-04: a malformed line makes verify report a break (exit 4), not crash (exit 1)')
d5 = tempfile.mkdtemp(); s5 = os.path.join(d5, 'registry')
R.instruct(s5, inst(instruction_id='I-t1', product_id='PCE', payload={'gate': 'Gate 1', 'outcome': 'approved', 'date': '2026-09-14'}))
R.instruct(s5, inst(instruction_id='I-t2', product_id='PCE', payload={'gate': 'Gate 2', 'outcome': 'approved', 'date': '2026-09-15'}))
gp5 = os.path.join(s5, 'gates', 'PCE.jsonl'); lines5 = open(gp5).read().splitlines(); open(gp5, 'w').write(lines5[0] + '\n')
check(R.verify(s5) != [], 'SEC-04: dropping the last record is detected via the head pointer')
outv = subprocess.run([sys.executable, S, 'verify', '--store', s4], capture_output=True, text=True)
check(outv.returncode == 4 and 'FAILED' in outv.stdout, 'SEC-04: the verify subcommand exits 4 on a tampered chain')
clean_store = os.path.join(tempfile.mkdtemp(), 'registry')
outok = subprocess.run([sys.executable, S, 'verify', '--store', clean_store], capture_output=True, text=True)
check(outok.returncode == 0 and 'OK' in outok.stdout, 'SEC-04: the verify subcommand exits 0 on a clean store')

fails = [r for r in res if not r[0]]
for ok, l, dt in res: print(f"  [{'PASS' if ok else 'FAIL'}] {l}" + (f' — {dt}' if dt and not ok else ''))
print(f"ADVERSARY: registrar: {len(res)-len(fails)}/{len(res)} passed"); sys.exit(1 if fails else 0)
