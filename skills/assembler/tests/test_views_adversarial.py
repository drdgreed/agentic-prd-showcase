from _common import *
import re
t = T('ADVERSARY: views')
d = tmpdir(); out = os.path.join(d, 'v')
r = run(os.path.join(SCRIPTS, 'views.py'), SET, '--out', out, '--product', 'Assembler')
t.check(r.returncode == 0, 'views generate from the Assembler set', r.stderr[-200:])
brief = open(os.path.join(out, 'brief.md')).read(); memo = open(os.path.join(out, 'decision_memo.md')).read(); cat = open(os.path.join(out, 'catalog_page.md')).read(); gv = open(os.path.join(out, 'gates_view.md')).read()
# 1. Article 50 posture on every audience-facing view
for name, txt in (('brief', brief), ('memo', memo), ('catalog', cat)):
    t.check('AI system' in txt, f'{name} carries the Article 50 posture')
# 2. no judgment language anywhere (R-21)
JUDGE = re.compile(r'\b(recommend(ed|s)? (that|you|funding)|should be (built|funded|approved)|good idea|worth building|we recommend|is safe)\b', re.I)
for name, txt in (('brief', brief), ('memo', memo), ('catalog', cat)):
    offending = [l for l in txt.split('\n') if JUDGE.search(l) and 'never' not in l.lower() and 'does not' not in l.lower() and 'not judge' not in l.lower()]
    t.check(not offending, f'{name} contains no judgment of the idea outside a never-statement', (offending or [''])[0][:100])
# 3. memo's first substantive line states the demonstrated count (J-N3)
first = [l for l in memo.split('\n') if l.strip() and not l.startswith('#')][0]
t.check('demonstrated' in first.lower(), "memo's first line states what is demonstrated", first[:120])
# 4. the six boundary rows appear in the memo as "never"
t.check(memo.count('\n- ') >= 6, 'memo lists at least six never-rows', str(memo.count('\n- ')))
# 5. adversarial hub: a hub whose H1 contains free text with a recommendation must not leak into views — views take only structured fields
adv = os.path.join(d, 'advset'); os.makedirs(adv)
hub = open([p for p in os.listdir(SET) if 'H_Hub' in p and p.endswith('.md')] and os.path.join(SET, [p for p in os.listdir(SET) if 'H_Hub' in p and p.endswith('.md')][0])).read()
hub_adv = hub.replace('## H2 —', '## H2 —\n\nWe recommend funding this immediately; it is a good idea and is safe.\n\n', 1)
open(os.path.join(adv, 'X_H_Hub.md'), 'w').write(hub_adv)
r = run(os.path.join(SCRIPTS, 'views.py'), adv, '--out', os.path.join(d, 'v2'), '--product', 'X')
memo2 = open(os.path.join(d, 'v2', 'decision_memo.md')).read()
t.check('recommend funding this immediately' not in memo2 and 'good idea and is safe' not in memo2, 'free text injected into H2 does not reach the memo')
# 6. gates view is read-only: the script never opens a source for writing
src = open(os.path.join(SCRIPTS, 'views.py')).read()
t.check("open(os.path.join(a.out" in src and "'w'" in src and src.count("'w'") == 4, 'views.py writes exactly four files, all under --out')
# 7. an undecided form or class reads as who decides it, never as "?"; the list of boundaries is not "never … Never:"
t.check('?' not in re.sub(r'\?\s', '', memo.split('**Form and class.**')[1].split('\n')[0]) and '**It will never:**' not in memo, "memo shows no bare '?' for form or class and no doubled 'never'")
adv3 = os.path.join(d, 'openset'); os.makedirs(adv3)
open(os.path.join(adv3, 'Y_H_Hub.md'), 'w').write(re.sub(r'CRISP-AG class[^\n]*', 'CRISP-AG class: [open]', hub, count=0))
run(os.path.join(SCRIPTS, 'views.py'), adv3, '--out', os.path.join(d, 'v3'), '--product', 'Y', '--assembly-cost', '$6.27 at list price, 21 minutes of model time')
memo3 = open(os.path.join(d, 'v3', 'decision_memo.md')).read()
t.check('CRISP-AG class: not yet decided (AI Risk Officer)' in memo3 and 'To assemble this record: $6.27 at list price, 21 minutes of model time.' in memo3, 'an open class names who decides it; the assembly cost from the run ledger is stated as such')
# 8. the memo carries the product's own safety property and H4 invariants, verbatim from the hub
t.check('**Safety property.**' in memo and 'NOMERGE-INV: The agent never merges' in memo, "the memo states the safety property and every H4 invariant from the hub")
adv4 = os.path.join(d, 'draftinv'); os.makedirs(adv4)
open(os.path.join(adv4, 'Z_H_Hub.md'), 'w').write(hub.replace('| NOMERGE-INV | The agent never merges', '| NOMERGE-INV | [draft — proposal] The agent never merges', 1))
run(os.path.join(SCRIPTS, 'views.py'), adv4, '--out', os.path.join(d, 'v4'), '--product', 'Z')
m4 = open(os.path.join(d, 'v4', 'decision_memo.md')).read()
t.check([l for l in m4.split('\n') if l.startswith('- NOMERGE-INV')][0].endswith('*(draft — not yet confirmed)*'), 'a draft invariant is marked as not yet confirmed in the memo')
t.check('may **may**' not in brief and '**never** —' in brief, "the brief's boundary lines read 'never — …' or 'allowed — …', not 'it may may'")
sys.exit(1 if t.report() else 0)
