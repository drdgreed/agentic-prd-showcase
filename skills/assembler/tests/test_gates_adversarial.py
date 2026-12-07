from _common import *
import shutil, json, re
t = T('ADVERSARY: the gates themselves')
G = os.path.join(SCRIPTS, 'gates.py')
def clone():
    d = tmpdir(); dst = os.path.join(d, 'set'); shutil.copytree(SET, dst, ignore=shutil.ignore_patterns('*.docx', 'gate_report.json', 'tests', 'runs', '__pycache__')); return dst
def gate(dst, *extra):
    r = run(G, dst, *extra, '--report', os.path.join(dst, 'gr.json')); return json.load(open(os.path.join(dst, 'gr.json')))
hubname = [p for p in os.listdir(SET) if 'H_Hub' in p and p.endswith('.md')][0]
# baseline passes
base = gate(clone()); t.check(base['result'] == 'PASS', 'baseline set passes')
# 0. S3.7 is required (Standard v3.10.1 §5.3): a set without it fails the sections gate
d = clone(); s3 = [p for p in os.listdir(d) if p.startswith('ASM_S3') and p.endswith('.md')][0]
x = open(os.path.join(d, s3)).read(); x = re.sub(r'\n## S3\.7 .*?(?=\n---\n)', '\n', x, flags=re.S); open(os.path.join(d, s3), 'w').write(x)
r0 = gate(d); t.check(r0['result'] == 'FAIL' and any('S3.7' in json.dumps(g) for g in r0.get('gates', r0.values()) if g), 'a set with no S3.7 fails the sections gate')
# 1. hide an untagged assertion inside a tagged block's table as a new row with an invented number
d = clone(); h = open(os.path.join(d, hubname)).read()
h = h.replace('## H2 —', '## H2 —\n\n| Metric | Value |\n|---|---|\n| Savings | $4.2M per year |\n', 1); open(os.path.join(d, hubname), 'w').write(h)
r = gate(d); t.check(r['result'] == 'FAIL' and 'provenance' in r['blocking_failures'], 'an untagged table row with an invented figure fails provenance')
# 2. an invented requirement ID slipped into a spoke
d = clone(); f = [p for p in os.listdir(d) if 'S1_' in p][0]; s = open(os.path.join(d, f)).read() + '\n\nR-99 must be satisfied. [draft]\n'; open(os.path.join(d, f), 'w').write(s)
r = gate(d); t.check('id_audit' in r['blocking_failures'], 'an invented R-99 fails the ID audit even when tagged draft outside a delta')
d = clone(); f = [p for p in os.listdir(d) if 'S1_' in p][0]; x = open(os.path.join(d, f)).read() + '\n\nHardened against SEC-02 and SEC-04. [draft]\n'; open(os.path.join(d, f), 'w').write(x)
r = gate(d); t.check('id_audit' not in r['blocking_failures'], 'a cited SEC-02 (the Agentic Security Specification\'s own prefix) does not fail the ID audit')
for bad in ('XYZ-99', 'TERM-05', 'DOC-04'):
    d = clone(); f = [p for p in os.listdir(d) if 'S1_' in p][0]; x = open(os.path.join(d, f)).read() + f'\n\n{bad} must be satisfied. [draft]\n'; open(os.path.join(d, f), 'w').write(x)
    r = gate(d); t.check('id_audit' in r['blocking_failures'], f'an invented {bad} fails the ID audit: a leading S, T or D is not a vocabulary prefix')
# 3. a claim asserted outside H14
d = clone(); h = open(os.path.join(d, hubname)).read().replace('## H3 —', '## H3 —\n\nThis property is defensible today. [draft]\n', 1); open(os.path.join(d, hubname), 'w').write(h)
r = gate(d); t.check('claims_audit' in r['blocking_failures'], 'claim language outside H14 fails the claims audit')
# 4. an H9 "No" row whose negative scenario is deleted from M
d = clone(); sc = os.path.join(d, [p for p in os.listdir(d) if p.endswith('_M')][0], 'specs', 'scope', 'spec.md')
x = open(sc).read(); x = re.sub(r'#### Scenario: Communicate externally.*?(?=\n### |\Z)', '', x, flags=re.S); open(sc, 'w').write(x)
r = gate(d); t.check('boundary_audit' in r['blocking_failures'], 'removing a boundary scenario fails the boundary audit')
# 5. renaming an invariant in H4 without its journey
d = clone(); h = open(os.path.join(d, hubname)).read().replace('PROV-INV', 'PROVX-INV', 1); open(os.path.join(d, hubname), 'w').write(h)
r = gate(d); t.check('invariant_audit' in r['blocking_failures'] or 'id_audit' in r['blocking_failures'], 'an invariant renamed in H4 without journeys/specs fails')
# 6. deleting a required section
d = clone(); h = open(os.path.join(d, hubname)).read(); h = re.sub(r'\n## H13 —.*?(?=\n## H14)', '\n', h, flags=re.S); open(os.path.join(d, hubname), 'w').write(h)
r = gate(d); t.check('sections' in r['blocking_failures'], 'deleting H13 fails section conformance')
# 7. a dead link
d = clone(); h = open(os.path.join(d, hubname)).read() + '\n\nSee [the runbook](S5_Missing.md). [draft]\n'; open(os.path.join(d, hubname), 'w').write(h)
r = gate(d); t.check('link_audit' in r['blocking_failures'], 'a dead link fails the link audit')
# 8. a heading-level tag must not leak across a same-level heading
d = clone(); h = open(os.path.join(d, hubname)).read(); h = h.replace('## H7 — Product principles', '## H7 — Product principles\n\nAn untagged sentence with a number 12345 that belongs to nobody.\n', 1); open(os.path.join(d, hubname), 'w').write(h)
r = gate(d); t.check('provenance' in r['blocking_failures'], 'an untagged lead paragraph after a fresh heading is caught (scoping does not leak)')
# 9. a corpus clause citation (VCS VC-04, Standard PS-12) is vocabulary, not a product ID; an invented product ID still fails
d = clone(); f = [p for p in os.listdir(d) if 'S1_' in p][0]; s = open(os.path.join(d, f)).read() + '\n\nThe vendor service register row follows VCS VC-04 and Standard PS-12. [draft]\n'; open(os.path.join(d, f), 'w').write(s)
r = gate(d); t.check(r['result'] == 'PASS', 'citing VCS VC-04 or Standard PS-12 does not fail the ID audit', str(r['blocking_failures']))
# 10. an H9 category with a qualifier, "Cross tenants (clients)", is matched to its scenario; delete the scenario and it fails
d = clone(); h = open(os.path.join(d, hubname)).read().replace('| Cross tenants |', '| Cross tenants (clients) |', 1); open(os.path.join(d, hubname), 'w').write(h)
r = gate(d); t.check(r['result'] == 'PASS', "an H9 row 'Cross tenants (clients)' is matched by its cross-tenant scenario", str(r['blocking_failures']))
sc = os.path.join(d, [p for p in os.listdir(d) if p.endswith('_M')][0], 'specs', 'scope', 'spec.md')
x = open(sc).read(); x = re.sub(r'#### Scenario: Cross tenants.*?(?=\n#### |\n### |\Z)', '', x, flags=re.S); open(sc, 'w').write(x)
r = gate(d); t.check('boundary_audit' in r['blocking_failures'], "…and removing that scenario still fails the boundary audit")
# 11-21. H6 Interface (Standard v3.10.4): blocking when H0 declares an interface and the part is absent; three advisories never block
sec = lambda r: next(g for g in r['gates'] if g['name'] == 'sections')
adv = lambda r: ' '.join(a['finding'] for a in sec(r).get('advisories', []))
H0 = lambda v: f'**Interface applicability:** {v}. [draft]\n\n## H1 —'
PART = '### H6 Interface\n\nOne exception-queue screen for the analyst. [draft]\n\n## H7 —'
fa = lambda r: [a['finding'] for a in sec(r).get('advisories', [])]
NAPART = 'H0 declares no interface (not applicable) but an H6 Interface heading is present'
NOUI = 'H0 declares an interface; M has no specs/ui/spec.md'
MISSING = 'H0 declares an interface; H6 Interface is missing'
def hubset(h0=None, part=None, line=None):
    d = clone(); hp = os.path.join(d, hubname); h = open(hp).read()
    if line is not None: h = h.replace('## H1 —', line + '\n\n## H1 —', 1)
    if h0 is not None: h = h.replace('## H1 —', h0, 1)
    if part is not None: h = h.replace('## H7 —', part, 1)
    open(hp, 'w').write(h); return d
blocked = lambda r: 'sections' in r['blocking_failures'] and any(f['finding'] == MISSING for f in sec(r)['findings'])
NODECL = 'H0 has no interface applicability declaration'
r = gate(hubset(H0('customer-facing'))); t.check(blocked(r), 'H0 declares customer-facing and H6 Interface is missing: blocking')
r = gate(hubset(H0('internal'))); t.check(blocked(r), 'H0 declares internal and H6 Interface is missing: blocking')
r = gate(clone()); t.check(r['result'] == 'PASS' and NODECL in adv(r), 'no declaration passes with an advisory')
r = gate(hubset(H0('not applicable'), PART)); t.check(r['result'] == 'PASS' and NAPART in fa(r), 'not applicable with an H6 Interface heading passes with an advisory')
d = hubset(H0('customer-facing'), PART)
r = gate(d); t.check(r['result'] == 'PASS' and NOUI in fa(r), 'customer-facing with the part but no specs/ui/spec.md passes with an advisory')
md = os.path.join(d, [p for p in os.listdir(d) if p.endswith('_M')][0], 'specs', 'ui'); os.makedirs(md, exist_ok=True)
open(os.path.join(md, 'spec.md'), 'w').write('# UI\n\n### Requirement: Screen\n\nThe screen shows the queue. [draft]\n')
r = gate(d); t.check(NOUI not in fa(r), 'with specs/ui/spec.md present the advisory is gone')
r = gate(hubset('**Interface applicability:** customer-facing | internal | not applicable [draft]\n\n## H1 —')); t.check(r['result'] == 'PASS' and 'no interface applicability declaration' in adv(r), 'the template placeholder is not a declaration: passes with the no-declaration advisory')
r = gate(hubset(H0('x').replace('**Interface applicability:** x. [draft]', '<!-- **Interface applicability:** customer-facing. -->'))); t.check(r['result'] == 'PASS' and 'no interface applicability declaration' in adv(r), 'a declaration inside an HTML comment is absent')
r = gate(hubset(H0('customer-facing'), '<!-- ' + PART.replace('\n\n## H7 —', ' -->\n\n## H7 —'))); t.check(blocked(r), 'an H6 Interface heading only inside an HTML comment is not a part')
r = gate(clone(), '--strict'); t.check(sec(r)['pass'] is True and r['blocking_failures'] == [] and NODECL in adv(r), '--strict does not escalate an advisory')
r = gate(hubset(line='Conflict handling: not applicable. **Interface applicability:** customer-facing. [draft]')); t.check(blocked(r), 'an earlier not applicable on the same line does not hide the declaration')
r = gate(hubset(H0('customer-facing (international clients)'))); t.check(blocked(r), 'customer-facing with a qualifier is still customer-facing')
r = gate(hubset(H0('x').replace('**Interface applicability:** x. [draft]', '**Interface applicability (Standard \u00a74 H0):** *customer-facing* \u2014 clients see it. [draft]'))); t.check(blocked(r), 'a parenthetical qualifier and an italic value still declare the interface')
r = gate(hubset(line='| Interface applicability | internal | [draft] |')); t.check(blocked(r), 'a table row declares the interface: the trailing pipe is not the placeholder')
r = gate(hubset(H0('x').replace('**Interface applicability:** x. [draft]', '**Interface applicability:** `customer-facing` | `internal` | `not applicable` [draft]'))); t.check(r['result'] == 'PASS' and NODECL in adv(r), 'the backticked placeholder is not a declaration')
r = gate(hubset(line='| Interface applicability | customer-facing | internal review pending [draft] |')); t.check(blocked(r), 'a three-column row whose note starts with an enum word is still a declaration')
r = gate(hubset(line='| Interface applicability | not applicable | Internal reporting only; no screen [draft] |', part=PART)); t.check(r['result'] == 'PASS' and NAPART in fa(r), 'not applicable with a note starting with internal reads as not applicable')
r = gate(hubset(H0('_internal_'))); t.check(blocked(r), 'an underscore-italic value is still a declaration')
# a canned Assembler copy: internal, the part, and ASM_M/specs/ui/spec.md whose ID is in traceability.csv, passes with no advisory
d = hubset(H0('internal'), PART); mdir = os.path.join(d, [p for p in os.listdir(d) if p.endswith('_M')][0])
os.makedirs(os.path.join(mdir, 'specs', 'ui')); open(os.path.join(mdir, 'specs', 'ui', 'spec.md'), 'w').write('# User Interface\n\n### Requirement: The analyst sees the queue (UI-ASM-01) [draft]\n\n#### Scenario: Queue shown (Journey J1) [positive]\n\n**WHEN** the analyst opens it **THEN** the queue shows. [draft]\n')
open(os.path.join(mdir, 'traceability.csv'), 'a').write('UI-ASM-01,The analyst sees the queue,capability,H6 Interface,Gate,visual review,STD H6,H6 Interface; M/specs/ui,no,\n')
r = gate(d); t.check(r['result'] == 'PASS' and not sec(r).get('findings') and not sec(r).get('advisories') and 'id_audit' not in r['blocking_failures'], 'an internal declaration with the part and a traced specs/ui/spec.md passes with no advisory', str(r['blocking_failures']) + adv(r))
r = gate(hubset(H0('x').replace('**Interface applicability:** x. [draft]', '**Interface applicability declaration:** customer-facing [draft]'))); t.check(blocked(r), 'the bold label "Interface applicability declaration" with the value then [draft] declares customer-facing')
r = gate(hubset(line='| Interface applicability declaration | internal [draft] |')); t.check(blocked(r), 'a table row labelled "Interface applicability declaration" with internal [draft] declares the interface')
# the UI- ID of the skeleton (UI-NN, design D13) absent from traceability.csv fails id_audit and names the ID
d = hubset(H0('internal'), PART); mdir = os.path.join(d, [p for p in os.listdir(d) if p.endswith('_M')][0])
os.makedirs(os.path.join(mdir, 'specs', 'ui')); open(os.path.join(mdir, 'specs', 'ui', 'spec.md'), 'w').write('# User Interface\n\n### Requirement: The analyst sees the queue (UI-01) [draft]\n\n#### Scenario: Queue shown (Journey J1) [positive]\n\n**WHEN** the analyst opens it **THEN** the queue shows. [draft]\n')
r = gate(d); ia = next(g for g in r['gates'] if g['name'] == 'id_audit'); t.check('id_audit' in r['blocking_failures'] and 'UI-01' in json.dumps(ia), 'a UI-01 in specs/ui/spec.md and not in traceability.csv fails id_audit naming UI-01', json.dumps(ia)[:200])
sys.exit(1 if t.report() else 0)
