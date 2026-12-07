#!/usr/bin/env python3
"""Lint the concordance register and, optionally, the documents that use it.

Register checks: one owner per term (including aliases); no empty definitions; every owner code known.

Document checks (for each doc.md given):
  1. Glossary sections — a document's hand-written glossary may define only terms it owns.
     A section containing the marker "Generated from `concordance.yaml`" is exempt.
  2. Definitions tables anywhere in the document (added 2026-09-23) — any Markdown table whose header row
     begins with a "Term" column and has a "Meaning" or "Definition" column. A row that defines a term
     another document owns is an error, unless its definition cell cites the owner instead of defining
     (e.g. "Owned and defined by the Harness Specification ...").

The document's owner is taken from `path:CODE` if given, else inferred from the file name.

Usage: lint_concordance.py concordance.yaml [doc.md[:CODE] ...]"""
import sys, yaml, re, os

OWNER_BY_NAME = [  # substring of the file name -> owner code
    ('PRD_Standard', 'STD'), ('Delivery_Workflow', 'WF'), ('CRISP-AG', 'CRISPAG'), ('CRISPAG', 'CRISPAG'),
    ('SDD', 'SDD'), ('Harness_Specification', 'HS'), ('Security_Specification', 'SEC'),
    ('Vendor_Control_Specification', 'VCS'), ('Adoption_and_Implementation_Plan', 'AIP'),
    ('Responsible_AI_Standard', 'RAI'),
]
GENERATED = 'Generated from `concordance.yaml`'
CITES_OWNER = re.compile(r'(?i)\b(owned|defined)\b[^|]{0,40}?\b(by|in)\b')

def owner_of(path, explicit):
    if explicit: return explicit
    name = os.path.basename(path)
    for key, code in OWNER_BY_NAME:
        if key in name: return code
    return None

def norm(s):
    s = re.sub(r'[*_`]', '', s).strip()
    return s.lower()

def base(s):
    return re.sub(r'\s*\(.*?\)\s*', ' ', s).strip()

reg = yaml.safe_load(open(sys.argv[1])); errs = []
seen = {}
for t in reg['terms']:
    for name in [t['term']] + t['aliases']:
        k = name.lower()
        if k in seen and seen[k] != t['owner']: errs.append(f"two owners for '{name}': {seen[k]} and {t['owner']}")
        seen[k] = t['owner']
    if not t['definition'].strip(): errs.append(f"empty definition: {t['term']}")
    if t['owner'] not in reg['register']['owners']: errs.append(f"unknown owner {t['owner']} for {t['term']}")

def lookup(cell):
    """Return (term, owner) if the first cell names a concordance term or alias."""
    raw = norm(cell)
    for cand in (raw, base(raw), raw.split(' / ')[0]):
        if cand in seen: return cand, seen[cand]
    return None, None

for arg in sys.argv[2:]:
    path, _, explicit = arg.partition(':') if ':' in os.path.basename(arg) else (arg, '', '')
    doc_owner = owner_of(path, explicit)
    txt = open(path, encoding='utf-8').read()
    label = os.path.basename(path)

    # 1. glossary sections
    for m in re.finditer(r'\n#+[^\n]*\bGlossary\b.*?(?=\n#+\s|\Z)', txt, re.S):
        gl = m.group(0)
        if GENERATED in gl: continue
        for t in reg['terms']:
            if t['owner'] != doc_owner and re.search(r'-\s+\*\*' + re.escape(t['term']) + r'\*\*\s*(?:\([^)]*\))?\s*—', gl):
                errs.append(f"{label}: glossary defines '{t['term']}' but the owner is {t['owner']}")

    # 2. definitions tables
    lines = txt.split('\n')
    i = 0
    while i < len(lines):
        ln = lines[i]
        if ln.lstrip().startswith('|') and i + 1 < len(lines) and re.match(r'^\s*\|[\s:|-]+\|\s*$', lines[i+1]):
            hdr = [norm(c) for c in ln.strip().strip('|').split('|')]
            if hdr and hdr[0] == 'term' and any(h.startswith(('meaning', 'definition')) for h in hdr):
                j = i + 2
                while j < len(lines) and lines[j].lstrip().startswith('|'):
                    cells = lines[j].strip().strip('|').split('|')
                    term, own = lookup(cells[0])
                    if term and own != doc_owner and own != 'EXT':
                        defcell = cells[-1]
                        if not CITES_OWNER.search(defcell):
                            errs.append(f"{label}:{j+1}: definitions table defines '{cells[0].strip()}' but the owner is {own}")
                    j += 1
                i = j; continue
        i += 1

print('\n'.join(errs) if errs else 'concordance lint: OK'); sys.exit(1 if errs else 0)
