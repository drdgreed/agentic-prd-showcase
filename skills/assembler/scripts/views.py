#!/usr/bin/env python3
"""Views — deterministic generation from a produced set (R-17 brief, R-18 decision memo, R-19 catalog page, R-20 gates view).
No model call; no free text: every sentence is either a template or text lifted from the hub with its section cited.

Usage: views.py <set_dir> --out <dir> [--product NAME] [--requester NAME] [--gates-dir <dir with exception records>] [--portfolio set_dir ...]
"""
import os, re, sys, glob, json, argparse

ART50 = "You are reading material assembled by an AI system (the Assembler). Every decision it describes belongs to a named person."


def read_hub(set_dir):
    hubs = [p for p in glob.glob(os.path.join(set_dir, '*_H_Hub*.md'))]
    if not hubs:
        raise SystemExit('no hub in ' + set_dir)
    return open(hubs[0], encoding='utf-8').read()


def section(txt, tag, nxt):
    m = re.search(r'\n#{2,3} ' + re.escape(tag) + r'.*?(?=\n#{2,3} ' + re.escape(nxt) + r'|\Z)', txt, re.S)
    return m.group(0) if m else ''


def first_para_after(block, marker):
    i = block.find(marker)
    if i < 0:
        return ''
    rest = block[i + len(marker):].strip().split('\n\n')
    for p in rest:
        p = p.strip()
        if p and not p.startswith(('#', '*', '|', '-', '<!--')):
            return re.sub(r'\s*\[[^\]]*\]\s*$', '', p).strip()
    return ''


def rows(block, must_have='|'):
    return [l for l in block.split('\n') if l.startswith('|') and not re.match(r'^\|\s*-', l)]


def strip_tags(s):
    return re.sub(r'\s*\[(PCE|W0|ID|STD|HS|WF|Q\d|WQ|draft|SRC|classification|inference|decision|open|source|Discovery)[^\]]*\]', '', s).strip()


def boundaries(hub):
    h9 = section(hub, 'H9', 'H10')
    out = []
    for r in rows(h9):
        c = [x.strip() for x in r.strip('|').split('|')]
        if len(c) >= 3 and c[0] and c[0] not in ('Category',) and ('No' in c[2] or 'Yes' in c[2]):
            out.append((c[0], 'never' if 'No' in c[2] else 'may', re.sub(r'\*\*', '', c[1])))
    return out


def accountable(hub):
    h8 = section(hub, 'H8', 'H9')
    out = []
    for r in rows(h8):
        c = [x.strip() for x in r.strip('|').split('|')]
        if len(c) >= 3 and c[0] not in ('Output', 'Action', 'Task type') and 'human of record' in r.lower() + c[1].lower():
            out.append((c[0], c[1]))
    m = re.search(r'\*\*Sponsor\.\*\*\s*([^\n]+)', h8)
    return out, (strip_tags(m.group(1)) if m else 'not stated')


def claims(hub):
    h14 = section(hub, 'H14', 'Appendix') or section(hub, 'H14', '\n---')
    demo = spec = other = 0
    for r in rows(h14):
        c = [x.strip() for x in r.strip('|').split('|')]
        if len(c) >= 2 and c[0] != 'Claim' and c[1]:
            v = c[1].lower()
            if 'demonstrated' in v and 'not demonstrated' not in v:
                demo += 1
            elif 'specified' in v or 'not yet' in v or 'not demonstrated' in v:
                spec += 1
            else:
                other += 1
    return demo, spec, other


def purpose(hub):
    h3 = section(hub, 'H3', 'H4')
    m = re.search(r'\*\*Purpose\.\*\*\s*(.+?)(?=\n\n|\*\*Safety)', h3, re.S)
    return strip_tags(m.group(1).strip()) if m else ''


def safety_property(hub):
    h3 = section(hub, 'H3', 'H4')
    m = re.search(r'\*\*Safety property\.?\*\*\s*(.+?)(?=\n\n|\n\|)', h3, re.S)
    return strip_tags(re.sub(r'[*_]', '', m.group(1)).strip()) if m else ''


def invariants(hub):
    """(ID, invariant) from the H4 table — the product's own never-statements, e.g. 'never awards the contract'."""
    out = []
    for r in rows(section(hub, 'H4', 'H5')):
        c = [x.strip() for x in r.strip('|').split('|')]
        if len(c) >= 2 and c[0] and c[0] not in ('ID', 'Anchor') and c[1]:
            txt = strip_tags(re.sub(r'\*\*', '', c[1]))
            if re.search(r'\[draft', c[1], re.I):
                txt += ' *(draft — not yet confirmed)*'  # a proposed invariant never reads as settled
            out.append((re.sub(r'\*\*', '', c[0]), txt))
    return out


def worksheet(hub):
    h0 = section(hub, 'H0', 'H1')
    form = re.search(r'\*\*Form selected: (\w+)', h0) or re.search(r'→\s*\*\*(Full|Lite)', h0) or re.search(r'\*\*(Full|Lite)(?:;|\*\*)', h0)
    cls = re.search(r'CRISP-AG class:\s*\**\s*(?:Class\s*)?(\d|open)', h0) or re.search(r'\| CRISP-AG class \| \**(\d|open)', h0)
    t = re.findall(r'\| (T\d)[^|]*\| \*?\*?(Yes|No)', h0) or [(k, v) for k, v in re.findall(r'\**(T\d)\**\s+\**(Yes|No)', h0)]
    return (form.group(1) if form else '?'), (cls.group(1) if cls else '?'), t


def undecided(x):
    """A classification the record leaves open reads as who decides it, never as a bare '?'."""
    return 'not yet decided (AI Risk Officer)' if x in ('?', 'open', '', None) else x


def brief(hub, product, requester):
    b = boundaries(hub); hr, sponsor = accountable(hub); demo, spec, other = claims(hub)
    lines = [f"# What you asked for — {product}", "", f"*{ART50}*", "",
             f"**What you asked for.** Recorded in the intake record for {product} (H0) as you described it; nothing was added.", "",
             f"**What it would be.** {purpose(hub) or 'Purpose not yet stated in the record (H3).'}", "",
             "**Boundaries.**"]
    lines += [f"- {cat}: **{'never' if v == 'never' else 'allowed'}** — {desc.rstrip('.')}." for cat, v, desc in b] or ['- (boundaries not yet recorded — H9)']
    lines += ["", "**Who decides next.** " + ('; '.join(f"{o} — {w}" for o, w in hr) if hr else 'The AI Product Owner and the AI Risk Officer (H8)') + f". Sponsor: {sponsor}.",
              "", "**By when.** The next gate is recorded in the workflow; the AI Product Owner will tell you the date. This brief does not decide anything and does not judge the idea.",
              "", f"*Evidence status: {demo} properties demonstrated, {spec} specified only.*"]
    return '\n'.join(lines) + '\n'


def memo(hub, product, assembly_cost=None):
    b = boundaries(hub); hr, sponsor = accountable(hub); demo, spec, other = claims(hub); form, cls, t = worksheet(hub)
    first = (f"**Nothing about this agent has been demonstrated yet; {spec} properties are specified only.**" if demo == 0
             else f"**{demo} properties demonstrated; {spec} specified only.**")
    sp = safety_property(hub); inv = invariants(hub)
    lines = [f"# Decision memo — {product}", "", first, "", f"**Purpose.** {purpose(hub) or 'not stated (H3)'}", ""]
    if sp:
        lines += [f"**Safety property.** {sp}", ""]
    if inv:
        lines += ["**Governing invariants.**"] + [f"- {i}: {txt}" for i, txt in inv] + [""]
    lines += [
             "**Boundaries.**"] + [f"- Never: {desc} ({cat})" for cat, v, desc in b if v == 'never']
    lines += ["", f"**Accountable.** Sponsor: {sponsor}. Human of record: " + ('; '.join(f'{o} — {w}' for o, w in hr) or 'see H8') + ".",
              "", f"**Form and class.** Form: {undecided(form)}. CRISP-AG class: {undecided(cls)}. Triggers: " + ', '.join(f'{k} {v}' for k, v in t) + ".",
              "", "**Cost.** To operate: not yet measured unless stated in S5.5 of the set." + (f" To assemble this record: {assembly_cost}." if assembly_cost else ''), "",
              "**What this memo is.** Generated from the set's H3, H4, H8, H9, H14 with no free text. It does not recommend. The decision is yours.", "", f"*{ART50}*"]
    return '\n'.join(lines) + '\n'


def catalog(hub, product):
    b = boundaries(hub); hr, sponsor = accountable(hub); form, cls, t = worksheet(hub)
    lines = [f"# {product}", "", f"**What it does.** {purpose(hub) or 'not stated'}", "", "**Boundaries.**"]
    lines += [f"- Never: {desc}" for cat, v, desc in b if v == 'never']
    lines += ["", f"**Who owns it.** Sponsor: {sponsor}.", "", f"**Is it an AI?** Yes. {ART50}", "", f"*Form: {undecided(form)}; class: {undecided(cls)}. Generated from the set; no free text.*"]
    return '\n'.join(lines) + '\n'


def gates_view(portfolio_dirs, gates_dir=None, names=None):
    lines = ["# Gates view — portfolio", "", "*Read-only; generated from each merged set's H0, H8, H14 and the Registrar's exception records. The Assembler never writes to this view's sources.*", "",
             "| Product | Form | Class | Triggers | PROHIBITED rows | Demonstrated / specified | Open exceptions | Next gate |", "|---|---|---|---|---|---|---|---|"]
    for d in portfolio_dirs:
        hub = read_hub(d); form, cls, t = worksheet(hub); demo, spec, other = claims(hub)
        proh = sum(1 for r in rows(section(hub, 'H8', 'H9')) if 'PROHIBITED' in r)
        name = (names or {}).get(d) or os.path.basename(d.rstrip('/'))
        exc, nxt = 'n/a', 'recorded in the workflow'
        if gates_dir and os.path.isdir(gates_dir):  # the Registrar's store — read only
            reg = os.path.join(gates_dir, 'register.jsonl')
            if os.path.exists(reg):
                recs = [json.loads(l) for l in open(reg, encoding='utf-8') if l.strip()]
                open_exc = [r for r in recs if r.get('record_type') == 'EXCEPTION' and r.get('product_id') == name and r.get('status') != 'CONFLICT']
                exc = ', '.join(f"{r['payload']['exception_id']} → {r['payload']['expiry']}" for r in open_exc) or 'none'
            gp = os.path.join(gates_dir, 'gates', f'{name}.jsonl')
            if os.path.exists(gp):
                g = [json.loads(l) for l in open(gp, encoding='utf-8') if l.strip()]
                last = [r for r in g if r.get('status') == 'WRITTEN']
                if last:
                    nxt = f"last: {last[-1]['payload']['gate']} {last[-1]['payload']['outcome']} ({last[-1]['payload']['date']})"
        lines.append(f"| {name} | {form} | {cls} | {' '.join(f'{k}:{v[0]}' for k, v in t)} | {proh} | {demo} / {spec} | {exc} | {nxt} |")
    return '\n'.join(lines) + '\n'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('set_dir'); ap.add_argument('--out', required=True); ap.add_argument('--product'); ap.add_argument('--requester', default='the requester')
    ap.add_argument('--gates-dir'); ap.add_argument('--portfolio', nargs='*', default=[])
    ap.add_argument('--assembly-cost', help='what assembling this set cost, from the run ledger (e.g. "$6.27 at list price, 21 minutes")')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    hub = read_hub(a.set_dir); product = a.product or os.path.basename(a.set_dir.rstrip('/'))
    open(os.path.join(a.out, 'brief.md'), 'w', encoding='utf-8').write(brief(hub, product, a.requester))
    open(os.path.join(a.out, 'decision_memo.md'), 'w', encoding='utf-8').write(memo(hub, product, a.assembly_cost))
    open(os.path.join(a.out, 'catalog_page.md'), 'w', encoding='utf-8').write(catalog(hub, product))
    open(os.path.join(a.out, 'gates_view.md'), 'w', encoding='utf-8').write(gates_view([a.set_dir] + a.portfolio, a.gates_dir, {a.set_dir: product}))
    print('views written to', a.out)


if __name__ == '__main__':
    main()
