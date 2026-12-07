from _common import *
import filecmp, re
t = T('ADVERSARY: the UI reference in M (change ui-reference)')
sys.path.insert(0, SCRIPTS); import orchestrator as O
TPL = os.path.join(SKILL, 'templates', O.UI_REFERENCE)
G = os.path.join(SCRIPTS, 'gates.py')

# 1. the template exists and AGENTS_TEMPLATE links to it by the same name
t.check(os.path.isfile(TPL) and os.path.getsize(TPL) > 0, 'templates/UI_REFERENCE.md exists and is not empty')
agents_tpl = open(os.path.join(SKILL, 'templates', 'AGENTS_TEMPLATE.md'), encoding='utf-8').read()
t.check(f']({O.UI_REFERENCE})' in agents_tpl, "AGENTS_TEMPLATE's User interface section links to the reference by its file name")
KIT = os.path.abspath(os.path.join(SKILL, '..', '..', 'kit', 'templates', O.UI_REFERENCE))
if os.path.isdir(os.path.dirname(KIT)):  # governed-repo layout: kit/ is the reference's home (design D15); the skill's copy must match it
    t.check(os.path.isfile(KIT) and filecmp.cmp(KIT, TPL, shallow=False), "kit/templates/UI_REFERENCE.md exists and is byte-identical to the skill's copy")
    kd, sd = os.path.dirname(KIT), os.path.join(SKILL, 'templates')
    drift = sorted(set(os.listdir(kd)) ^ set(os.listdir(sd))) + [f for f in sorted(set(os.listdir(kd)) & set(os.listdir(sd))) if not filecmp.cmp(os.path.join(kd, f), os.path.join(sd, f), shallow=False)]
    t.check(not drift, 'every kit template is byte-identical to the skill template of the same name (skills/README.md)', str(drift))

# 2. placed unchanged into an existing M folder, replacing whatever a stage wrote there
d = tmpdir(); m = os.path.join(d, 'PCE_M'); os.makedirs(m)
open(os.path.join(m, O.UI_REFERENCE), 'w').write('a model-written paraphrase\n')
p = O.place_ui_reference(d, 'PCE')
t.check(p == os.path.join(m, O.UI_REFERENCE) and filecmp.cmp(p, TPL, shallow=False), 'a stage-written copy is replaced by the fixed reference, byte for byte')
t.check(O.place_ui_reference(d, 'PCE') == p and filecmp.cmp(p, TPL, shallow=False), 'placing twice (a resumed run) leaves the same file')

# 3. no M folder: nothing is created
d2 = tmpdir()
t.check(O.place_ui_reference(d2, 'PCE') is None and os.listdir(d2) == [], 'no M folder: returns None and creates nothing')

# 4. a missing template is an error, not a silent skip
saved = O.SKILL; O.SKILL = tmpdir()
try:
    O.place_ui_reference(d, 'PCE'); raised = False
except FileNotFoundError:
    raised = True
O.SKILL = saved
t.check(raised, 'a missing template raises FileNotFoundError (the orchestrator stops the run with a message)')

# 5. the gates: AGENTS.md linking to the reference passes once it is placed, and fails the blocking link gate when it is not
def gate_set(place):
    s = os.path.join(tmpdir(), 'set'); shutil.copytree(SET, s)
    mdir = next(os.path.join(s, x) for x in os.listdir(s) if x.endswith('_M'))
    with open(os.path.join(mdir, 'AGENTS.md'), 'a', encoding='utf-8') as f:
        f.write(f'\n## User interface\nIf this system has screens, build every one to [the UI reference]({O.UI_REFERENCE}).\n')
    if place:
        shutil.copyfile(TPL, os.path.join(mdir, O.UI_REFERENCE))
    rep = os.path.join(os.path.dirname(s), 'gate_report.json')
    r = run(G, s, '--report', rep)
    return r.returncode, open(rep, encoding='utf-8').read() if os.path.exists(rep) else ''
rc_ok, rep_ok = gate_set(True)
rc_bad, rep_bad = gate_set(False)
t.check(rc_ok == 0, 'with the reference placed, every gate passes on the Assembler set', rep_ok[-300:])
t.check(rc_bad != 0 and f'dead link: {O.UI_REFERENCE}' in rep_bad, 'without it, the blocking link gate fails on the dangling link (control)')

# 6. the reference carries the rules the PCE spike found missing in every build
ref = open(TPL, encoding='utf-8').read()
for rule, label in [('#E4002B', 'Red'), ('Arial', 'Arial'), ('One primary action per screen', 'one primary action'),
                    ('WCAG 2.2 Level AA', 'WCAG 2.2 AA'), ('No sideways scrolling at 400px', 'no sideways scroll at 400px')]:
    t.check(rule in ref, f'the reference states: {label}')
sys.exit(1 if t.report() else 0)
