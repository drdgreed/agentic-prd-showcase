#!/usr/bin/env python3
"""Assembler quality gates — W5 implementation of ASM_M/specs (provenance, no-invention, run-protocol) plus R-01 section conformance.

Usage:
  gates.py <set_dir> [--traceability path.csv] [--report gate_report.json] [--strict]

Gates (blocking marked *):
  provenance*   every paragraph and table row is tagged, directly or by block scoping (PROV-INV, R-02, Playbook §2.1)
  id_audit*     every product ID used in the set exists in traceability.csv, or in a change delta (NOINVENT-INV, R-03)
  number_audit  numbers (percent, currency, 3+ digit counts) appear only in tagged blocks (NOINVENT-INV)
  link_audit*   every relative link resolves
  claims_audit* the word "defensible" appears only inside the hub's H14 / Appendix F blocks; the hub has a claims matrix
  boundary_audit* every H9 "No" has a negative scenario in M/specs
  invariant_audit* every H4 invariant ID appears in an H6 negative journey and in M/specs
  restatement   identical long lines in two or more artifacts (one statement, one place)
  sections*     every section the Standard (v3.10.4) requires is present: hub H0–H14; S1.1–S1.10; S2.1–S2.10; S3.1, S3.1a, S3.2–S3.7;
                S4.1–S4.7; S5.1–S5.6; S6.1–S6.4; M README, AGENTS.md, traceability.csv, specs/, das.yaml (R-01); and H6 Interface when
                H0 declares customer-facing or internal. Three advisories are reported and never block, even with --strict: H0 has no
                interface applicability declaration; H0 declares no interface (not applicable) but an H6 Interface heading is present;
                H0 declares an interface; M has no specs/ui/spec.md

Exit code: 0 if all blocking gates pass; 2 otherwise. A JSON report is always written.
"""
import sys, os, re, csv, json, glob, argparse, collections

TAG = re.compile(r'\[(PCE|W0|ID|STD|HS|WF|PB|DP|CRISPAG|Q\d|WQ\d?|draft|SRC|classification|inference|decision|open|standard|Standard|Initial Design|Assembly|Workflow|Discovery|Merge|by reference|source|relabel|crosswalk|not stated|computed|MATCH)')
PROV_COL = re.compile(r'\|\s*(Provenance|Source|Basis|Origin|Evidence)\s*\|', re.I)
STRUCT_TABLE = re.compile(r'^\|\s*(Tag|Artifact|Q|#|Standard( element)?|Spoke|Version|Release|Human-readable source|Field)\s*\|', re.I)  # legends, manifests, logs — structure, not assertions
ID_RX = re.compile(r'\b([A-Z]{1,7}(?:-[A-Z]{2,7})?-(?:INV-)?\d{2,3}|[A-Z]{3,7}-INV(?:-\d{2})?)\b')
# The prefix before the first hyphen must be one of these whole words; a leading letter alone is not enough (XYZ-99 is not an S ID; SEC- is the Agentic Security Specification's own prefix).
VOCAB_PREFIX = frozenset(('H', 'S', 'T', 'W', 'HRN', 'VC', 'PS', 'ASI', 'SEC', 'GC', 'OQ', 'O', 'Q', 'WQ', 'M', 'F', 'D', 'C', 'A'))
NUM_RX = re.compile(r'(\$\s?\d[\d,\.]*\s?[MBK]?|\b\d{1,3}(?:\.\d+)?\s?%|\b\d{3,}\b)')
LINK_RX = re.compile(r'\[[^\]]*\]\(([^)]+)\)')


def md_files(set_dir):
    out = []
    for p in glob.glob(os.path.join(set_dir, '**', '*.md'), recursive=True):
        rel = os.path.relpath(p, set_dir)
        if rel.startswith(('diagrams', 'skills')) or '/templates/' in rel:
            continue
        out.append(p)
    return sorted(out)


def blocks(lines):
    """Yield (line_no, line, block_tagged) with block scoping per Playbook §2.1."""
    block_tag = False
    block_level = 99
    in_code = False
    table_prov = False
    lead_pending = False
    cur_level_holder = [99]
    for i, ln in enumerate(lines, 1):
        cur_level = cur_level_holder[0]
        s = ln.strip()
        if s.startswith('```'):
            in_code = not in_code
            continue
        if in_code:
            continue
        if s.startswith('#'):
            level = len(s) - len(s.lstrip('#'))
            cur_level_holder[0] = level
            if level <= block_level:
                block_tag = bool(TAG.search(s))
                block_level = level if block_tag else 99
            elif TAG.search(s):
                block_tag = True
            table_prov = False
            lead_pending = True
            yield i, ln, True  # headings are structure, not assertions
            continue
        if s.startswith('|'):
            if PROV_COL.search(s) or STRUCT_TABLE.search(s):
                table_prov = True
            if re.match(r'^\|\s*-', s):
                yield i, ln, True
                continue
            yield i, ln, block_tag or table_prov
            continue
        if not s:
            continue  # blank lines carry no state and do not consume the lead position
        if s.startswith('*') and TAG.search(s):
            # an italic/bold lead with a tag scopes the block of the *current heading* — never the level-1 title block,
            # so a front-matter provenance legend cannot scope the whole document (found by the gates adversary)
            if cur_level > 1:
                block_tag = True; block_level = cur_level
            yield i, ln, True
            continue
        if TAG.search(s) and lead_pending and cur_level > 1:
            block_tag = True  # a tagged lead paragraph (first paragraph after a heading) scopes the block
            block_level = cur_level
        lead_pending = False
        yield i, ln, block_tag


GENERATED = ('_M/', '_M\\', 'Harness_Binding', '_00_Index', 'AGENTS.md', 'README.md')


def scoped_lines(lines):
    """blocks() plus the foot rule: a tag on the last content paragraph of a block (before the next heading) covers the block."""
    rows = list(blocks(lines))
    out = []
    block = []
    def flush():
        if not block:
            return
        content = [r for r in block if r[1].strip() and not r[1].strip().startswith(('```', '!', '<!--', '---'))]
        foot = content[-1][1].strip() if content else ''
        foot_tag = bool(TAG.search(foot)) and not foot.startswith('#')
        # a table is covered by a tag line that immediately follows it (its caption/foot) — not by a tag elsewhere in the block
        table_ok = set()
        run = []
        for idx, (i, ln, sc) in enumerate(content):
            if ln.strip().startswith('|'):
                run.append(i)
            else:
                if run and TAG.search(ln.strip()):
                    table_ok.update(run)
                run = []
        for i, ln, sc in block:
            is_table = ln.strip().startswith('|')
            out.append((i, ln, sc or (i in table_ok) or (foot_tag and not is_table)))
    for r in rows:
        if r[1].strip().startswith('#'):
            flush(); block = [r]
        else:
            block.append(r)
    flush()
    return out


def gate_provenance(files):
    """Applies to the hub and spokes. M, the binding, the index, and AGENTS.md are generated or structural:
    their provenance is the generation (W3-7 validates M against the hub; W4-2 checks every binding rule's ID)."""
    findings = []
    checked = 0
    for p in files:
        if any(g in p for g in GENERATED):
            continue
        lines = open(p, encoding='utf-8').read().split('\n')
        for i, ln, scoped in scoped_lines(lines):
            s = ln.strip()
            if not s or s.startswith(('#', '```', '---', '!', '<!--')) or re.match(r'^\|\s*-', s):
                continue
            if s.startswith('*') and s.endswith('*') and '—' in s and re.search(r'\d{4}-\d{2}-\d{2}\*$', s):
                continue  # closing signature line: *Title vN — YYYY-MM-DD*
            if s.startswith('**') and s.rstrip('*').split(':')[0].strip('* ') in ('Version', 'Date', 'Standard', 'Form', 'Owner (role type; unconfirmed)', 'Owner (role type)', 'Hub', 'Provenance', 'Set index', 'Source specification', 'Product', 'AI Product Owner', 'AI Risk Officer (v1)', 'Eval Owner', 'Governed by', 'Supersedes', 'What this is', 'Status', 'Purpose of this set', 'Decisions applied', 'Home', 'Author'):
                continue
            checked += 1
            if not (TAG.search(s) or scoped):
                findings.append({'artifact': os.path.basename(p), 'line': i, 'finding': 'untagged: ' + s[:100]})
    return {'name': 'provenance', 'blocking': True, 'pass': not findings, 'checked': checked, 'findings': findings}


def gate_ids(files, traceability, deltas_dir):
    known = set()
    if traceability and os.path.exists(traceability):
        known = {r[0] for r in csv.reader(open(traceability, encoding='utf-8')) if r}
    delta_ids = set()
    if deltas_dir and os.path.isdir(deltas_dir):
        for p in glob.glob(os.path.join(deltas_dir, '**', '*.md'), recursive=True):
            delta_ids |= set(ID_RX.findall(open(p, encoding='utf-8').read()))
    used = collections.Counter()
    where = {}
    for p in files:
        txt = open(p, encoding='utf-8').read()
        for m in ID_RX.finditer(txt):
            i = m.group(1)
            if i.split('-')[0] in VOCAB_PREFIX and not i.endswith('-INV') and '-INV-' not in i:
                continue
            if i.endswith('-INV') and any(k.startswith(i + '-') for k in known):
                continue  # a family name (STALE-INV) whose numbered members exist
            if '/' in txt[max(0, m.start()-25):m.start()]:
                continue  # compound citation like CONSIST-EVC/TXC/PRJ/OCC-01
            ctx = txt[max(0, m.start()-40):m.end()+12]
            if 'pattern' in ctx or 'fixture' in ctx or 'main document' in ctx or i in ('AO-41',):
                continue
            used[i] += 1
            where.setdefault(i, os.path.basename(p))
    unknown = sorted(i for i in used if i not in known and i not in delta_ids)
    findings = [{'artifact': where[i], 'finding': f'ID not in traceability or a delta: {i}'} for i in unknown]
    return {'name': 'id_audit', 'blocking': True, 'pass': not findings, 'checked': len(used), 'findings': findings}


def gate_numbers(files):
    findings = []
    checked = 0
    for p in files:
        if any(g in p for g in GENERATED):
            continue
        lines = open(p, encoding='utf-8').read().split('\n')
        for i, ln, scoped in scoped_lines(lines):
            s = ln.strip()
            if not s or s.startswith(('#', '|--', '```', '!', '**Version', '**Date')):
                continue
            nums = [n for n in NUM_RX.findall(s) if not re.match(r'^\d{4}$', n)]  # skip years
            nums = [n for n in nums if not re.match(r'^(19|20)\d\d', n)]
            if nums:
                checked += len(nums)
                if not (TAG.search(s) or scoped):
                    findings.append({'artifact': os.path.basename(p), 'line': i, 'finding': f'number(s) {nums[:3]} in an untagged block'})
    return {'name': 'number_audit', 'blocking': False, 'pass': not findings, 'checked': checked, 'findings': findings}


def gate_links(files, set_dir):
    findings = []
    checked = 0
    for p in files:
        for m in LINK_RX.finditer(open(p, encoding='utf-8').read()):
            t = m.group(1).split('#')[0]
            if not t or t.startswith(('http', 'mailto')):
                continue
            checked += 1
            if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(p), t))):
                findings.append({'artifact': os.path.basename(p), 'finding': f'dead link: {t}'})
    return {'name': 'link_audit', 'blocking': True, 'pass': not findings, 'checked': checked, 'findings': findings}


def gate_claims(files, hub):
    findings = []
    has_matrix = False
    for p in files:
        txt = open(p, encoding='utf-8').read()
        section = ''
        for i, ln in enumerate(txt.split('\n'), 1):
            if ln.startswith('#'):
                section = ln
            if 'H14' in section or 'Appendix F' in section or 'claims' in section.lower():
                if p == hub and '| Claim |' in ln:
                    has_matrix = True
                continue
            if re.search(r'(?<!not )(?<!not yet )(?<!no )\bdefensible\b', ln, re.I) and not ln.startswith('#') and 'defensible?' not in ln.lower() and not re.search(r'\bno\b[^.]{0,40}\bdefensible\b', ln, re.I) and 'defensible neutrality' not in ln.lower() and 'Claims discipline' not in ln and not re.search(r'\bnot\b[^.]{0,25}\bdefensible\b', ln, re.I):
                findings.append({'artifact': os.path.basename(p), 'line': i, 'finding': 'claim language outside H14: ' + ln.strip()[:90]})
    if hub and not has_matrix:
        findings.append({'artifact': os.path.basename(hub), 'finding': 'no honest-claims matrix found in H14'})
    return {'name': 'claims_audit', 'blocking': True, 'pass': not findings, 'checked': len(files), 'findings': findings}


CATEGORY_KEYS = {
    'Recommend': ['recommend', 'advice', 'tier, form, or priority', 'decide'],
    'Act in a source system': ['merge', 'source of record', 'source system', 'write to', 'writes only', 'notice'],
    'Communicate externally': ['externally', 'outside the platform', 'outside the repository', 'external'],
    'Cross tenants': ['another client', 'foreign client', 'another run', 'cross-client', 'cross tenants', 'other product'],
    'Process personal data': ['person', 'natural person', 'names'],
    'Self-modify': ['self-modify', 'own skills', 'prompts, policies', 'config', 'grant'],
}


def gate_boundaries(hub, specs_dir):
    findings = []
    if not hub:
        return {'name': 'boundary_audit', 'blocking': True, 'pass': False, 'checked': 0, 'findings': [{'finding': 'no hub found'}]}
    txt = open(hub, encoding='utf-8').read()
    m = re.search(r'\n#{2,3} H9.*?(?=\n#{2,3} H10)', txt, re.S)
    rows = [l for l in (m.group(0) if m else '').split('\n') if l.startswith('|') and '**No**' in l]
    negs = ''
    for p in glob.glob(os.path.join(specs_dir, '**', 'spec.md'), recursive=True):
        negs += open(p, encoding='utf-8').read()
    neg_scen = [s.lower() for s in re.findall(r'#### Scenario: (.*?\[negative\])', negs)]
    for r in rows:
        cat = r.split('|')[1].strip()
        base = next((k for k in CATEGORY_KEYS if cat == k or cat.startswith(k + ' (')), cat)  # 'Cross tenants (clients)' is 'Cross tenants'
        keys = CATEGORY_KEYS.get(base, [cat.lower()])
        if not any(any(k in sc for k in keys) for sc in neg_scen):
            findings.append({'artifact': 'M/specs', 'finding': f'H9 "No" without a negative scenario: {cat}'})
    return {'name': 'boundary_audit', 'blocking': True, 'pass': not findings, 'checked': len(rows), 'findings': findings}


def gate_invariants(hub, specs_dir):
    findings = []
    if not hub:
        return {'name': 'invariant_audit', 'blocking': True, 'pass': False, 'checked': 0, 'findings': [{'finding': 'no hub'}]}
    txt = open(hub, encoding='utf-8').read()
    h4 = re.search(r'\n#{2,3} H4.*?(?=\n#{2,3} H5)', txt, re.S)
    h6 = re.search(r'\n#{2,3} H6.*?(?=\n#{2,3} H7)', txt, re.S)
    ids = sorted(set(re.findall(r'\b([A-Z]{2,8}-INV(?:-\d{2})?)\b', h4.group(0) if h4 else '')))
    ids = [i for i in ids if not i.startswith(('SCOPE', 'PROTO', 'CONF', 'SCHEMA', 'STALE'))]
    specs = ''
    for p in glob.glob(os.path.join(specs_dir, '**', 'spec.md'), recursive=True):
        specs += open(p, encoding='utf-8').read()
    h6t = h6.group(0) if h6 else ''
    for i in ids:
        neg_lines = [l for l in h6t.split('\n') if i in l and 'negative' in l.lower()]
        if not neg_lines:
            findings.append({'artifact': os.path.basename(hub), 'finding': f'invariant {i} has no negative journey in H6'})
        if i not in specs:
            findings.append({'artifact': 'M/specs', 'finding': f'invariant {i} not in any spec'})
    return {'name': 'invariant_audit', 'blocking': True, 'pass': not findings, 'checked': len(ids), 'findings': findings}


REQUIRED_SECTIONS = {
    'hub': ['H0', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'H12', 'H13', 'H14'],
    'S1': ['S1.1', 'S1.2', 'S1.3', 'S1.4', 'S1.5', 'S1.6', 'S1.7', 'S1.8', 'S1.9', 'S1.10'],
    'S2': ['S2.1', 'S2.2', 'S2.3', 'S2.4', 'S2.5', 'S2.6', 'S2.7', 'S2.8', 'S2.9', 'S2.10'],
    'S3': ['S3.1', 'S3.1a', 'S3.2', 'S3.3', 'S3.4', 'S3.5', 'S3.6', 'S3.7'],
    'S4': ['S4.1', 'S4.2', 'S4.3', 'S4.4', 'S4.5', 'S4.6', 'S4.7'],
    'S5': ['S5.1', 'S5.2', 'S5.3', 'S5.4', 'S5.5', 'S5.6'],
    'S6': ['S6.1', 'S6.2', 'S6.3', 'S6.4'],
}
LITE_APPX = {'S1': 'A', 'S2': 'B', 'S4': 'D', 'S5': 'E', 'S6': 'F'}  # Lite: spokes as appendices A–F, same numbering (A.1 = S1.1)
HUB_EXTRA = ['roster', 'worksheet', 'self-check', 'Delegation authority']


def interface_declaration(hubtxt):
    """H0's interface applicability: 'customer-facing', 'internal', 'not applicable', or None (absent, or the template placeholder)."""
    txt = re.sub(r'(?s)<!--.*?-->', '', hubtxt)
    m = re.search(r'(?ms)^#+\s*H0\b(.*?)(?=^#+\s*H1\b|\Z)', txt)
    if not m:
        return None
    enum = r'(customer[- ]facing|internal|not applicable)(?![A-Za-z0-9-])'
    whole = r'(?=[\s*_`]*(?:\||\.|\[|$))'  # a placeholder's second value is the whole cell or sentence, not the start of prose
    d = re.search(r'(?im)interface applicability(?:\s+declaration)?(?:\s*\([^)\n]*\))?[\W_]*' + enum + r'([\s*_`]*\|[\s*_`]*' + enum + whole + r')?', m.group(1))
    return None if not d or d.group(2) else re.sub(r'[- ]', ' ', d.group(1).lower()).replace('customer facing', 'customer-facing')


def has_interface_part(hubtxt):
    return bool(re.search(r'(?m)^#+\s*H6 Interface\b', re.sub(r'(?s)<!--.*?-->', '', hubtxt)))


def gate_sections(files, set_dir, hub, m_dir):
    """R-01: template conformance against the Standard's required sections (v3.10.4). Lite appendices count as spokes."""
    findings = []
    advisories = []
    checked = 0
    alltext = {os.path.basename(p): open(p, encoding='utf-8').read() for p in files}
    hubtxt = alltext.get(os.path.basename(hub), '') if hub else ''
    heads = ' '.join(l for t in alltext.values() for l in t.split('\n') if l.startswith('#'))
    for sec in REQUIRED_SECTIONS['hub']:
        checked += 1
        if not re.search(r'#+\s*' + sec + r'\b', hubtxt):
            findings.append({'artifact': 'hub', 'finding': f'missing hub section {sec}'})
    decl = interface_declaration(hubtxt)
    part = has_interface_part(hubtxt)
    if decl in ('customer-facing', 'internal') and not part:
        findings.append({'artifact': 'hub', 'finding': 'H0 declares an interface; H6 Interface is missing'})
    elif decl is None:
        advisories.append({'artifact': 'hub', 'finding': 'H0 has no interface applicability declaration'})
    elif decl == 'not applicable' and part:
        advisories.append({'artifact': 'hub', 'finding': 'H0 declares no interface (not applicable) but an H6 Interface heading is present'})
    if decl in ('customer-facing', 'internal') and m_dir and not os.path.exists(os.path.join(m_dir, 'specs', 'ui', 'spec.md')):
        advisories.append({'artifact': 'M', 'finding': 'H0 declares an interface; M has no specs/ui/spec.md'})
    for spoke, secs in REQUIRED_SECTIONS.items():
        if spoke == 'hub':
            continue
        appx = LITE_APPX.get(spoke)
        for sec in secs:
            checked += 1
            alt = sec.replace(spoke + '.', appx + '.') if appx else None
            if not (re.search(r'#+\s*' + re.escape(sec) + r'\b', heads) or (alt and re.search(r'#+\s*' + re.escape(alt) + r'\b', heads))):
                findings.append({'artifact': spoke, 'finding': f'missing section {sec}' + (f' (or appendix {alt})' if alt else '')})
    for key in HUB_EXTRA:
        checked += 1
        if key.lower() not in hubtxt.lower():
            findings.append({'artifact': 'hub', 'finding': f'H0/H8 content missing: {key}'})
    if m_dir:
        for f in ['README.md', 'AGENTS.md', 'traceability.csv']:
            checked += 1
            if not os.path.exists(os.path.join(m_dir, f)):
                findings.append({'artifact': 'M', 'finding': f'missing {f}'})
        checked += 2
        if not glob.glob(os.path.join(m_dir, 'specs', '**', 'spec.md'), recursive=True):
            findings.append({'artifact': 'M', 'finding': 'no specs/*/spec.md'})
        if not glob.glob(os.path.join(m_dir, 'specs', '**', 'das.yaml'), recursive=True):
            findings.append({'artifact': 'M', 'finding': 'no das.yaml (H8 DAS)'})
    else:
        findings.append({'artifact': 'M', 'finding': 'no *_M folder'})
    return {'name': 'sections', 'blocking': True, 'pass': not findings, 'checked': checked, 'findings': findings, 'advisories': advisories}


def gate_restatement(files):
    seen = {}
    findings = []
    for p in files:
        for ln in open(p, encoding='utf-8').read().split('\n'):
            s = ln.strip()
            if len(s) < 90 or s.startswith(('|', '#', '*', '**Version', '**Date', '**Provenance', '**Standard')):
                continue
            key = re.sub(r'\s+', ' ', s)
            if key in seen and seen[key] != p:
                findings.append({'artifact': os.path.basename(p), 'finding': f'restates {os.path.basename(seen[key])}: ' + s[:80]})
            seen.setdefault(key, p)
    return {'name': 'restatement', 'blocking': False, 'pass': not findings, 'checked': len(seen), 'findings': findings}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('set_dir')
    ap.add_argument('--traceability')
    ap.add_argument('--report', default='gate_report.json')
    ap.add_argument('--strict', action='store_true', help='treat non-blocking gates as blocking')
    a = ap.parse_args()
    files = md_files(a.set_dir)
    hub = next((p for p in files if re.search(r'_H_Hub|_H_Hub_Lite', p)), None)
    m_dir = next((d for d in glob.glob(os.path.join(a.set_dir, '*_M')) if os.path.isdir(d)), None)
    specs_dir = os.path.join(m_dir, 'specs') if m_dir else a.set_dir
    trace = a.traceability or (os.path.join(m_dir, 'traceability.csv') if m_dir else None)
    deltas = os.path.join(m_dir, 'changes') if m_dir else None
    gates = [gate_provenance(files), gate_ids(files, trace, deltas), gate_numbers(files), gate_links(files, a.set_dir),
             gate_claims(files, hub), gate_boundaries(hub, specs_dir), gate_invariants(hub, specs_dir), gate_restatement(files),
             gate_sections(files, a.set_dir, hub, m_dir)]
    blocking_fail = [g['name'] for g in gates if not g['pass'] and (g['blocking'] or a.strict)]
    report = {'set': os.path.abspath(a.set_dir), 'result': 'PASS' if not blocking_fail else 'FAIL', 'blocking_failures': blocking_fail, 'gates': gates}
    json.dump(report, open(a.report, 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
    for g in gates:
        print(f"{g['name']:<16} {'PASS' if g['pass'] else 'FAIL':<5} checked={g['checked']:<5} findings={len(g['findings'])}{'  (blocking)' if g['blocking'] else ''}")
        for adv in g.get('advisories', []):
            print(f"  advisory: {adv['finding']}")
    print('RESULT', report['result'], '->', a.report)
    sys.exit(0 if not blocking_fail else 2)


if __name__ == '__main__':
    main()
