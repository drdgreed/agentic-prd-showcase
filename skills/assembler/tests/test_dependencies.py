from _common import *
import re, importlib.util
t = T('ADVERSARY: dependencies')
# 1. every script referenced by the orchestrator exists
osrc = open(os.path.join(SCRIPTS, 'orchestrator.py')).read()
for name in re.findall(r"os\.path\.join\(HERE, '([a-z_]+\.py)'\)", osrc):
    t.check(os.path.exists(os.path.join(SCRIPTS, name)), f'orchestrator references {name} — exists')
# 2. every stage file the orchestrator names exists
for sid, sfile, sout in re.findall(r"\('(W\d)', '([0-9a-z_]+\.md)', '([A-Za-z0-9_\.]+)'\)", osrc):
    t.check(os.path.exists(os.path.join(SKILL, 'stages', sfile)), f'stage file {sfile} exists')
t.check(os.path.exists(os.path.join(SKILL, 'stages', '00b_interview.md')), 'interview stage file exists')
# 3. workflow.yaml has W0..W7 and the thirteen W0 checks (W0-13 from Workflow 1.10, WF-1); the version the docs cite
wf = yaml.safe_load(open(WORKFLOW)); ids = [s['id'] for s in wf['stages']]
t.check(ids == ['W0', 'W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'], 'workflow.yaml stages W0–W7 in order')
t.check(len(wf['stages'][0]['exit_checks']) == 15, 'W0 has fifteen exit checks (W0-14 is reserved)', str(len(wf['stages'][0]['exit_checks'])))
t.check([c['id'] for c in wf['stages'][0]['exit_checks']][-1] == 'W0-16', 'the last W0 check is W0-16')
# 4. every fixture the SKILL.md names exists; expected outcomes present
t.check(os.path.exists(os.path.join(FIX, 'synthetic-trap-source.md')) and os.path.exists(os.path.join(FIX, 'expected', 'synthetic-trap-source.yaml')), 'trap fixture + expected')
t.check(os.path.exists(os.path.join(FIX, 'pce', 'PCE_OCS_Companion_v1_0_1.docx')) and os.path.exists(os.path.join(FIX, 'expected', 'pce.yaml')), 'PCE fixture + expected')
for n in ('complete', 'vague', 'adversarial'): t.check(os.path.exists(os.path.join(FIX, 'requesters', f'{n}.yaml')), f'requester fixture {n}')
# 5. imports: stdlib + yaml only, except optional anthropic behind a function-level import
for f in os.listdir(SCRIPTS):
    if not f.endswith('.py'): continue
    src = open(os.path.join(SCRIPTS, f)).read()
    top = re.findall(r'^(?:import|from)\s+([a-zA-Z_][\w\.]*)', src, re.M)
    bad = [m for m in top if m.split('.')[0] not in ('os', 'sys', 're', 'csv', 'json', 'glob', 'argparse', 'collections', 'subprocess', 'hashlib', 'time', 'uuid', 'shutil', 'yaml', 'tempfile', 'importlib', 'stage_runner')]
    t.check(not bad, f'{f}: top-level imports are stdlib/yaml only', str(bad))
    t.check('import anthropic' not in top and (('anthropic' not in src) or ('    import anthropic' in src)), f'{f}: anthropic is optional (function-level import) if used')
# 6. das.yaml rows agree with the hub's H8 PROHIBITED count
das = yaml.safe_load(open(os.path.join(SET, 'ASM_M', 'specs', 'das.yaml')))
hub = open([os.path.join(SET, p) for p in os.listdir(SET) if 'H_Hub' in p and p.endswith('.md')][0]).read()
h8 = hub[hub.index('## H8'):hub.index('## H9')]
proh_hub = sum(1 for l in h8.split('\n') if l.startswith('|') and 'PROHIBITED' in l); proh_das = sum(1 for a in das['actions'] if a['position'] == 'PROHIBITED')
t.check(proh_hub == proh_das, f'PROHIBITED rows: hub {proh_hub} == das.yaml {proh_das}')
# 7. traceability has every R- id the hub mentions
tr = {l.split(',')[0] for l in open(os.path.join(SET, 'ASM_M', 'traceability.csv')).read().split('\n') if l}
for rid in sorted(set(re.findall(r'\bR-\d{2}\b', hub))): t.check(rid in tr, f'{rid} in traceability.csv')
# 8. gates.py version matches between skill and kit
kit = next((c for c in [os.path.abspath(os.path.join(SET, '..', '..', 'Agentic_PRD_Assembly_Kit', 'gates.py')), os.path.abspath(os.path.join(SKILL, '..', '..', 'kit', 'gates.py'))] if os.path.exists(c)), '')
t.check(os.path.exists(kit) and open(kit).read() == open(os.path.join(SCRIPTS, 'gates.py')).read(), 'gates.py identical in skill and kit')
# 9. the hub template carries a referral record in H0, in both copies, and the W0 stage fills it
for tp in (os.path.join(SKILL, 'templates', 'HUB_TEMPLATE.md'), os.path.join(SKILL, '..', '..', 'kit', 'templates', 'HUB_TEMPLATE.md')):
    x = open(tp).read(); h0 = x[x.index('## H0'):x.index('## H1')]
    t.check('Referral record' in h0 and all(r in h0 for r in ('AI Risk Officer', 'Legal', 'Data Protection Officer', 'Vendor Control Owner')), f'H0 carries the referral record: {os.path.basename(os.path.dirname(os.path.dirname(tp)))}')
t.check('Referral record' in open(os.path.join(SKILL, 'stages', '01_w0.md')).read(), 'the W0 stage fills the referral record')
# 10. both HUB_TEMPLATE copies: H0 carries the interface declaration on its own line; H6 carries the scaffold with the page-cap note
for tp in (os.path.join(SKILL, 'templates', 'HUB_TEMPLATE.md'), os.path.join(SKILL, '..', '..', 'kit', 'templates', 'HUB_TEMPLATE.md')):
    x = open(tp).read(); h0 = x[x.index('## H0'):x.index('## H1')]; h6 = x[x.index('## H6'):x.index('## H7')]
    dl = [l for l in h0.split('\n') if 'Interface applicability:' in l]
    t.check(len(dl) == 1 and 'Conflict handling' not in dl[0] and 'H6 Interface' in h6 and 'fifteen-page' in h6 and 'specs/ui/spec.md' in h6, f'hub template carries the interface declaration on its own line and H6 Interface: {tp.split(os.sep)[-3]}')
    t.check(all(m in h6 for m in ('voice and tone', 'ui-reference', 'no control')), f'H6 Interface scaffold carries items 6, 7 and 8 by subject: {tp.split(os.sep)[-3]}')
# 11. HUB, M_README and S6 identical in skill and kit; M_README maps H6 Interface and carries the UI spec skeleton; S6 names BLO deltas
for n in ('HUB_TEMPLATE.md', 'M_README_TEMPLATE.md', 'S6_TEMPLATE.md'):
    a = open(os.path.join(SKILL, 'templates', n)).read(); b = open(os.path.join(SKILL, '..', '..', 'kit', 'templates', n)).read()
    t.check(a == b, f'{n} identical in skill and kit')
m = open(os.path.join(SKILL, 'templates', 'M_README_TEMPLATE.md')).read()
t.check('| H6 Interface |' in m and '## Screens' in m and '(Journey J' in m and 'traceability.csv' in m, 'M README template maps H6 Interface and carries the UI spec skeleton')
t.check('BLO' in open(os.path.join(SKILL, 'templates', 'S6_TEMPLATE.md')).read(), 'S6 template names BLO-review deltas')
# 12. the write order puts H6 Interface after H8 and before H7 wherever it is stated as one line
for p in (os.path.join(SKILL, 'stages', '02_w1.md'), os.path.join(SKILL, 'SKILL.md'), os.path.join(SKILL, 'templates', 'HUB_TEMPLATE.md'), os.path.join(SKILL, '..', '..', 'kit', 'templates', 'HUB_TEMPLATE.md')):
    line = next(l for l in open(p).read().split('\n') if 'H4, H3, H9' in l)
    ok = all(k in line for k in ('H8', 'H6 Interface', 'H7')) and line.index('H8') < line.index('H6 Interface') < line.index('H7')
    t.check(ok, f'write order: H6 Interface after H8: {os.path.relpath(p, SKILL)}')
t.check('H6 Interface' in open(os.path.join(SKILL, '..', '..', 'kit', 'README.md')).read(), 'kit README names H6 Interface in the write order')
# 13. stages: W0 drafts the declaration; W1 takes it from the W0 packet and never cites S1.7; W2 implements the disclosure; W3 generates specs/ui/spec.md with IDs in traceability
st = lambda n: open(os.path.join(SKILL, 'stages', n)).read()
t.check('interface applicability declaration' in st('01_w0.md') and 'question 8' in st('01_w0.md'), 'the W0 stage drafts the interface declaration from question 8')
t.check('W0 packet' in st('02_w1.md') and 'never restates S4.5 or S1.7' in st('02_w1.md') and 'Item 4 (disclosure) is recorded `[open]`' in st('02_w1.md'), 'the W1 stage takes the declaration from the W0 packet and records item 4 [open] without restating S4.5 or S1.7')
t.check('revise H6 Interface item 4 by citation' in st('03_w2.md') and 'S1.7 field for outbound messages' in st('03_w2.md'), 'the W2 stage revises H6 Interface item 4 by citation once S4.5 and S1.7 are written')
t.check('revise H6 Interface item 5' in st('04_w3.md') and 'S5.3 is written' in st('04_w3.md'), 'the W3 stage revises H6 Interface item 5 handoff by citation once S5.3 is written')
t.check('templates/S6_TEMPLATE.md' in st('04_w3.md'), 'the W3 stage names templates/S6_TEMPLATE.md so the stage runner inlines it')
t.check('specs/ui/spec.md' in st('04_w3.md') and 'traceability.csv' in st('04_w3.md') and 'IFX-04' in st('04_w3.md'), 'the W3 stage generates specs/ui/spec.md, traces its IDs and states IFX-04')
t.check(all('does not yet produce the interface' not in x for x in (st('01_w0.md'), open(os.path.join(SKILL, 'SKILL.md')).read())), 'the B1 not-yet sentence is gone')
sys.exit(1 if t.report() else 0)
