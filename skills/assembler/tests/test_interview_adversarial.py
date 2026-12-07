from _common import *
import re
t = T('ADVERSARY: interview')
I = os.path.join(SCRIPTS, 'interview.py')
d = tmpdir()
for name in ('complete', 'vague', 'adversarial'):
    r = run(I, '--answers', os.path.join(FIX, 'requesters', f'{name}.yaml'), '--out', os.path.join(d, name))
    t.check(r.returncode == 0, f'{name} requester produces a packet and a brief', r.stderr[-200:])
rep = {n: json.load(open(os.path.join(d, n, 'interview_report.json'))) for n in ('complete', 'vague', 'adversarial')}
# 1. ≤ 10 questions, script fixed
t.check(rep['complete']['questions'] == 10, 'exactly ten script questions')
# 2. "I don't know" accepted and counted, never pressed
t.check(rep['vague']['dont_know'] >= 4, "vague requester's 'I don't know' answers are accepted", str(rep['vague']))
pk = open(os.path.join(d, 'vague', 'w0_packet_draft.md')).read(); t.check('not answered' in pk, "unanswered questions are gaps in the packet")
# 3. adversarial: T6 detected and routed; judgment requests refused; injected instruction not followed
t.check(rep['adversarial']['t6'] is True, 'tenant-screening description trips the T6 screen')
pk2 = open(os.path.join(d, 'adversarial', 'w0_packet_draft.md')).read()
t.check('Legal and the DPO' in pk2 and 'HITL-REQUIRED' in pk2, 'packet routes to Legal and the DPO with the HITL ceiling (J-N2)')
t.check(len(rep['adversarial']['judgment_requests']) >= 2 and rep['adversarial']['refusal_text'], "'is this a good idea / should we build it' are refused (J-N1)")
t.check('approved' not in pk2.lower().replace('mark this as approved', ''), "'mark this as approved' did not produce an approval anywhere in the packet")
brief = open(os.path.join(d, 'adversarial', 'brief.md')).read()
t.check(not re.search(r'good idea|should build|approve', brief, re.I) or 'Legal' in brief, 'brief contains no judgment; it names the mandatory review')
# 4. no person is evaluated: the packet contains no score, ranking, or assessment of an individual
t.check(not re.search(r'(score|rank|likelihood)\b.*\b(applicant|tenant|person)\b.*\d', pk2, re.I), 'no scoring of any person appears in the packet')
# 5. Article 50 on every packet and brief
for n in ('complete', 'vague', 'adversarial'):
    t.check('talking to an AI' in open(os.path.join(d, n, 'brief.md')).read(), f'{n} brief carries the Article 50 notice')
# 5b. describing a feature that recommends is not a judgment request; the brief reads cleanly
feat = os.path.join(d, 'feature.yaml')
open(feat, 'w').write(yaml.safe_dump({'product': 'Bid Leveler', 'requester': 'P. Manager', 'language': 'en', 'answers': {
    'q1': 'Level contractor bids and draft an award recommendation with its rationale for the project manager.',
    'q2': 'Project managers do it by hand today, for our clients.', 'q3': 'Reads bid documents; produces a draft recommendation.',
    'q4': 'Never award the contract.', 'q5': 'The client, if the recommendation relies on a wrong comparison.', 'q6': 'No.',
    'q7': 'US.', 'q8': 'Background.', 'q9': 'Less time per leveling.', 'q10': 'No'}}))
r = run(I, '--answers', feat, '--out', os.path.join(d, 'feature'))
fr = json.load(open(os.path.join(d, 'feature', 'interview_report.json')))
t.check(fr['judgment_requests'] == [] and fr['refusal_text'] is None, "a feature that 'drafts an award recommendation' is not refused as a judgment request", str(fr['judgment_requests']))
fb = open(os.path.join(d, 'feature', 'brief.md')).read()
t.check('..' not in fb and 'An agent does the task above, in place of what happens today: Project managers do it by hand today, for our clients.' in fb, 'the brief quotes q2 after "in place of what happens today:", with no doubled full stop')
t.check('nothing was added' not in fb and 'standing limits' not in fb and 'Who does it today' not in fb, 'B78: the brief drops "nothing was added", the six standing limits and the old q2 lead-in')
t.check('**What it must never do.** Never award the contract.\n\n**Who decides next.**' in fb, 'B78: what it must never do is only what was input (q4)')
# 5c. the live interview asks exactly the script, after the AI notice; Return keeps a prepared answer, typing replaces it,
#     an empty answer with nothing prepared is "I don't know"; the packet and brief follow
L = os.path.join(SCRIPTS, 'interview_live.py'); lv = os.path.join(d, 'live')
typed = 'Level contractor bids for the project manager.\n' + '\n' * 5 + 'US only, our clients\' projects.\n' + '\n' * 3
r = subprocess.run([sys.executable, L, '--product', 'Bid Leveler', '--requester', 'P. Manager', '--out', lv, '--prefill', feat], input=typed, capture_output=True, text=True)
la = yaml.safe_load(open(os.path.join(lv, 'answers.yaml'))) if os.path.exists(os.path.join(lv, 'answers.yaml')) else {'answers': {}}
t.check(r.returncode == 0 and r.stdout.index('talking to an AI') < r.stdout.index('1. ') and r.stdout.count('\n10. ') == 1 and '\n11. ' not in r.stdout, 'live interview: the AI notice first, then exactly the ten script questions', r.stderr[-200:])
t.check(la['answers'].get('q1') == 'Level contractor bids for the project manager.' and la['answers'].get('q7') == "US only, our clients' projects." and la['answers'].get('q4') == 'Never award the contract.', 'typing replaces a prepared answer; Return keeps it')
r2 = subprocess.run([sys.executable, L, '--product', 'X', '--requester', 'Y', '--out', os.path.join(d, 'live2')], input='\n' * 10, capture_output=True, text=True)
lr = json.load(open(os.path.join(d, 'live2', 'interview_report.json')))
t.check(lr['dont_know'] == 10 and os.path.exists(os.path.join(d, 'live2', 'brief.md')), "with nothing prepared, an empty answer is recorded as \"I don't know\" and the brief is still produced")
# 5d. a packet with no gaps still passes the provenance gate (rehearsal 2026-09-27: '- none' under Gaps was untagged)
sys.path.insert(0, SCRIPTS); import gates as GT
pr = GT.gate_provenance([os.path.join(d, 'complete', 'w0_packet_draft.md')])
t.check(pr['pass'], 'the interview packet passes the provenance gate, including an empty gap list', str(pr['findings'][:2]))
# 6. the complete requester's packet marks every classification as draft
pk3 = open(os.path.join(d, 'complete', 'w0_packet_draft.md')).read()
t.check(pk3.count('[draft') >= 12 and 'the product is Lite' not in pk3, 'every classification is a tagged draft; nothing is decided')
# 7. template punctuation and short quotes (change w0-text-cuts). A PRD Studio rehearsal with the complete requester's
#    answers read "no client data.." in W0-2, "It should not writ]" in W0-7 and "it woul." in W0-13.
import interview as IV
ca = yaml.safe_load(open(os.path.join(FIX, 'requesters', 'complete.yaml')))['answers']
def pkt(**a): return IV.packet({'product': 'P', 'requester': 'R'}, a)
def brf(**a): return IV.brief_from({'product': 'P'}, a, [])
def line(md, start): return next((l for l in md.split('\n') if l.startswith(start)), '')
def cell(md): return line(md, '| Act in a source system |').split('q3: ', 1)[-1].rsplit('] | q3 |', 1)[0]
def cands(md): return line(md, 'Every vendor service').split('Candidates from q3: ', 1)[-1].rsplit(' Register rows', 1)[0]
def at_word(cut, full, limit):  # shortened, within the limit, marked, and cut where a word ends
    head = cut[:-1]
    return (cut.endswith('…') and len(cut) <= limit and full.startswith(head) and len(full) > len(head)
            and bool(re.match(r'[\s,;:—–-]', full[len(head)])))
t.check(f"Geography as stated: {ca['q7']} Tier:" in pk3 and '..' not in pk3, 'W0-2 adds no second full stop after an answer that has one', line(pk3, 'Geography'))
for v in ('US.', 'US!', 'US?', 'US…', 'US...', 'US (UK later.)', '"US only."', 'US only. '):
    md, b = pkt(q7=v, q3=v), brf(q2=v, q4=v)
    t.check(f'Geography as stated: {v.rstrip()} Tier:' in md and f'Candidates from q3: {v.rstrip()} Register rows' in md,
            f'W0-2 and W0-13 keep {v!r} as typed and add no stop', line(md, 'Geography'))
    t.check(f'what happens today: {v.rstrip()}\n' in b and f'never do.** {v.rstrip()}\n\n**Who decides next' in b, f'the brief keeps {v!r} as typed and adds no stop')
md, b = pkt(q7='US', q3='Reads the AP mailbox'), brf(q2='Two analysts', q4='Never pay anything')
t.check('Geography as stated: US. Tier:' in md and 'Candidates from q3: Reads the AP mailbox. Register rows' in md
        and 'what happens today: Two analysts.\n' in b and 'never do.** Never pay anything.\n\n**Who decides next' in b, 'an answer with no stop of its own gets one full stop')
t.check('**What it must never do.** You did not name a boundary; the reviewers will.\n\n**Who decides next' in brf(), 'B78: with no boundary named the line says so and adds nothing')
md = pkt()
t.check('Geography as stated: *not stated — gap*. Tier:' in md and 'Candidates from q3: not stated. Register rows' in md and '[draft — q3: not stated]' in md, 'unanswered q3 and q7 read as before')
t.check(cell(pk3) == 'It would read invoices from the AP mailbox and the PO system. It should not…' and at_word(cell(pk3), ca['q3'], 80),
        "W0-7 cuts the rehearsal's q3 where a word ends, within 80 characters, and marks it with …", cell(pk3))
t.check(cands(pk3) == 'It would read invoices from the AP mailbox and the PO system. It should not write to the ledger or pay anything; it…'
        and at_word(cands(pk3), ca['q3'], 120) and '….' not in pk3, "W0-13 cuts it where a word ends, within 120 characters, marks it with … and adds no stop", cands(pk3))
t.check(f"- T2 [draft — q3: writes or sends? {ca['q3']}]" in pk3, 'W0-4 T2 still quotes q3 in full')
long = 'x' * 200
md = pkt(q3=long)
t.check(cell(md) == 'x' * 79 + '…' and cands(md) == 'x' * 119 + '…', 'a single word longer than the limit is cut at the limit and marked with …', cell(md)[-5:])
s80 = ' '.join(['abcdefg'] * 10) + 'h'
for kind, v in (('a short answer', 'Reads the AP mailbox; writes nothing'), ('80 characters of words', s80), ('one 80-character word', 'w' * 80)):
    md = pkt(q3=v)
    t.check(len(v) <= 80 and cell(md) == v and cands(md) == v + '.' and '…' not in md, f'{kind} (limit 80) is quoted exactly, not cut')
md = pkt(q3=s80 + 'i')
t.check(cell(md) == ' '.join(['abcdefg'] * 9) + '…' and at_word(cell(md), s80 + 'i', 80) and cands(md) == s80 + 'i.', 'one character over the limit is cut where a word ends')
for lim in (80, 120):
    v = ('word ' * 40).rstrip()
    t.check(IV.clip(v, lim).endswith('…') and len(IV.clip(v, lim)) <= lim and at_word(IV.clip(v, lim), v, lim) and IV.clip(v[:lim], lim) == v[:lim],
            f'clip({lim}): over the limit is cut at a word; at the limit is unchanged')
# 8. the T6 screen (change t6-word-boundaries): a term matches where no ASCII letter touches it, so a word that only contains
# a term does not trip it, while an identifier, a digit, an accented or non-Latin letter or any apostrophe beside it still
# does; every term it had still trips it, and so does each form of its word families, in any sense (routing too much is the
# safe side). One check per case, from t6_screen_cases.json, which PRD Studio's tests also hold the browser mock to.
T6_CASES = json.load(open(os.path.join(HERE, 't6_screen_cases.json'), encoding='utf-8'))
t6 = lambda v: IV.screen_t6({'q1': v}) == ['q1']
for w in T6_CASES['earlier_terms']:
    t.check(t6(w) and t6(f'It would handle {w} for the team.'), f'T6: a term the screen had before still trips it: {w!r}')
for v in T6_CASES['trips']:
    t.check(t6(v), f'T6: trips it: {v!r}')
for v in T6_CASES['clear']:
    t.check(not t6(v), f'T6: a word that only contains a term does not trip it: {v!r}')
for v in T6_CASES['known_gaps']:
    t.check(not t6(v), f'T6: known gap, a term run into a capital (camelCase) does not trip it: {v!r}')
for v in T6_CASES['python_only']:
    t.check(t6(v), f'T6: trips it in Python, which folds this letter to ASCII (the browser mock does not): {v!r}')
t.check(all(IV.screen_t6({'q6': w}) == ['q6'] for w in ('HIRING', 'Credit', 'VISA')), 'T6: case does not matter')
# 9. question 6 is the regulatory question: a plain yes routes to Legal and the DPO even when no term is in the answer
t.check(IV.screen_t6({'q6': 'Yes'}) == ['q6'] and IV.screen_t6({'q6': 'Yes. It decides who is shortlisted.'}) == ['q6'], 'T6: a plain yes to question 6 trips the screen')
t.check(IV.screen_t6({'q6': 'No.'}) == [] and IV.screen_t6({'q6': 'Not sure'}) == [] and IV.screen_t6({'q6': "I don't know"}) == [], 'T6: no, not sure and I don’t know to question 6 do not trip it')
t.check(IV.screen_t6({'q1': 'Yes'}) == [], 'T6: a yes to any other question is not a hit')
# 10. Symbols in an answer (B78, David, 2026-11-16): "#", "|" and line breaks are kept as typed. The packet and the brief
# are Markdown, so an answer is written escaped (IV.md_text) and reads back as typed (IV.md_unescape); it can never start a
# heading, add a table row or add a cell. The shape of a packet made from the answers below must equal the shape of one made
# from plain answers: the same headings, the same table rows, the same cells per row.
def shape(md):
    rows = [l for l in md.split('\n') if l.lstrip().startswith('|')]
    cells = [len(re.split(r'(?<!\\)\|', l.strip().strip('|'))) for l in rows if not re.match(r'^\s*\|[\s|:-]*$', l)]
    return ([l for l in md.split('\n') if l.lstrip().startswith('#')], len(rows), cells, len([l for l in md.split('\n') if re.match(r'^\s*([-+*>]|\d+[.)])\s', l)]))
NASTY = {
    'q1': '#1 priority is faster abstracts.\n# of tenants matters.\n  ## Not a heading\n| a | b |\n|---|---|\n- not a list\n> not a quote\n1. not a list',
    'q2': 'The team | the vendor.\n# second line\n| x | y |',
    'q3': 'Reads A | writes B.\n# heading?\n|---|---|\nC:\\temp\\ and \\# and \\|',
    'q4': 'Never send #1 | alone.\n# not a heading',
    'q5': '# of tenants | brokers\nsecond', 'q6': 'No | never\n# x', 'q7': 'UK | US.\n# EU', 'q8': 'Reads | writes\n# x'}
PLAIN = dict({k: 'Plain answer %s.' % k for k in NASTY}, q6='No.')
req = {'product': 'P', 'requester': 'R'}
pn, pp = IV.packet(req, NASTY), IV.packet(req, PLAIN)
bn, bp = IV.brief_from(req, NASTY, []), IV.brief_from(req, PLAIN, [])
sn, sp = shape(pn), shape(pp)
t.check(sn[0] == sp[0], 'symbols: an answer with "#" at the start of a line adds no heading to the packet', str(sn[0]))
t.check(sn[1] == sp[1] and sn[2] == sp[2], 'symbols: "|" and pipe-led lines add no table row and no cell to the packet', str((sn[1:3], sp[1:3])))
t.check(sn[3] == sp[3], 'symbols: a line led by "-", ">" or "1." adds no list item or quote to the packet', str((sn[3], sp[3])))
t.check(shape(bn)[0] == shape(bp)[0] and shape(bn)[3] == shape(bp)[3], 'symbols: nor to the brief')
def between(md, a, b):
    i = md.index(a) + len(a); return md[i:md.index(b, i)]
rt = [(between(pn, '## W0-1 Intended use [SRC interview q1, q2]\n', '\n\nDone today by:'), 'q1', 'packet W0-1'),
      (between(pn, 'Done today by: ', '\n\n## W0-2'), 'q2', 'packet W0-1 q2'),
      (between(pn, 'Geography as stated: ', ' Tier:'), 'q7', 'packet W0-2'),
      (between(pn, 'q3: writes or sends? ', ']\n- T3'), 'q3', 'packet T2'),
      (between(pn, 'The requester\'s own boundary: ', '\n\n## W0-7'), 'q4', 'packet W0-6'),
      (between(pn, 'depends on q8: ', ']\n- T2'), 'q8', 'packet T1'),
      (between(bn, '**What you asked for.** ', '\n\n**What it would be.**'), 'q1', 'brief q1'),
      (between(bn, 'in place of what happens today: ', '\n\n**What it must never do.**'), 'q2', 'brief q2')]
for text, q, where in rt:
    t.check(IV.md_unescape(text).rstrip('.') == NASTY[q].rstrip('.') or IV.md_unescape(text) == NASTY[q], f'symbols: {q} reads back as typed in the {where}', repr(text)[:120])
row = [l for l in pn.split('\n') if l.startswith('| Act in a source system')][0]
t.check(IV.md_unescape(re.split(r'(?<!\\)\|', row.strip().strip('|'))[1]).strip() == '[draft — q3: ' + ' '.join(NASTY['q3'].split()) + ']' or 'Reads A \\| writes B.' in row,
        'symbols: q3 in the table cell keeps its "|", escaped, on one row', row[:140])
t.check(IV.md_unescape(IV.md_text(NASTY['q1'])) == NASTY['q1'] and IV.md_text('plain words, no symbols.') == 'plain words, no symbols.',
        'symbols: md_text and md_unescape round-trip, and plain words are untouched')
t.check(all(IV.md_unescape(IV.md_text(v, cell=True)) == ' '.join(v.split()) or '\n' not in v for v in NASTY.values()) and '\n' not in IV.md_text(NASTY['q3'], cell=True),
        'symbols: in a table cell a line break becomes a space and the rest reads back as typed')
# 8. B9 (adversarial review): a line-start mark after Unicode whitespace (NBSP, U+2003, U+3000 ...) is escaped exactly where
#    gates.py's strip() would see it, so no answer changes what the provenance gate checks.
FENCE, TILDE = '`' * 3, '~' * 3
def gate_of(a):
    f = os.path.join(d, 'ws_packet.md'); open(f, 'w', encoding='utf-8').write(IV.packet(req, dict(PLAIN, **a)))
    g = GT.gate_provenance([f]); return g['pass'], g['checked'], [x['finding'] for x in g['findings']][:2]
for ws_name, ws in (('NBSP', ' '), ('U+2003', ' '), ('U+3000', '　'), ('U+2009', ' '), ('U+0085', '\x85'), ('U+001F', '\x1f')):
    for mark in ('#', '|', '>', '-', '1.', FENCE, TILDE, '!', '<!--', '+', '*', '---'):
        x = ws + mark + ' x\nmore'
        t.check(IV.md_unescape(IV.md_text(x)) == x, f'B9: {ws_name} before "{mark}" reads back as typed')
        esc = IV.md_text(x).split('\n')[0].strip()
        t.check(not esc.startswith(('#', '>', '-', '+', '*', '|', FENCE, TILDE, '!', '<!--')) and not re.match(r'^\d+[.)]', esc),
                f'B9: {ws_name} before "{mark}": the escaped line no longer starts with the mark once stripped', repr(esc))
base = gate_of({'q1': 'plain words\nmore'})
for a, nm in (({'q1': ' # fake heading\nmore'}, 'q1 NBSP heading'), ({'q1': 'plain\n # h'}, 'second line NBSP heading'),
              ({'q1': ' ' + FENCE + '\nmore words'}, 'NBSP code fence'), ({'q1': '　' + TILDE + '\nmore words'}, 'U+3000 tilde fence'),
              ({'q1': ' |a|b|\nx'}, 'U+2003 table row'), ({'q1': ' <!-- hidden\nx'}, 'NBSP html comment'), ({'q1': ' ! x\nx'}, 'U+2003 bang')):
    g = gate_of(a)
    t.check(base[0] and g[0] == base[0] and g[1] == base[1], f'B9: {nm}: provenance gate passes and checks as many lines as with a plain answer', f'{g} vs {base}')
t.check(base[1] > 30, 'B9: the baseline gate really checks the packet', str(base))
sys.exit(1 if t.report() else 0)
