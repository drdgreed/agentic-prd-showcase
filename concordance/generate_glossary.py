#!/usr/bin/env python3
"""Generate a document's glossary from concordance.yaml (v2.0 format).
Usage: generate_glossary.py concordance.yaml <OWNER_CODE> [--all]
Owned terms are defined; every other term the document uses is cited to its owner (short name) with the sections it is cited at."""
import sys, yaml
reg = yaml.safe_load(open(sys.argv[1]))
owner = sys.argv[2]; show_all = '--all' in sys.argv
owners = reg['register']['owners']
CODES = set(owners.keys())
# Short display names used in cited references (the full edition string is used in the Document header).
SHORT = {
    'STD': 'Agentic PRD Standard v3.10.1',
    'WF': 'Agentic Delivery Workflow v1.10',
    'CRISPAG': 'CRISP-AG v3.0 Draft 5',
    'SDD': 'Specification-Driven Design v1.0.3',
    'HS': 'Enterprise Agentic AI Harness Specification v1.2',
    'VCS': 'Vendor Control Specification v1.0 Draft 1',
    'SEC': 'Agentic Security Specification v1.0 Draft 1',
    'AIP': 'Adoption and Implementation Plan outline v0.1',
    'RAI': 'Responsible AI Standard v1.0',
    'EXT': 'external source',
}
# A register may carry its own short labels (for example a draft register describing draft editions).
SHORT.update(reg['register'].get('short_labels', {}))
def short_label(o):
    return SHORT.get(o, owners.get(o, o).split(' (')[0])
def cited_refs(used_in, target):
    refs=[]; current=None
    for elem in used_in:
        elem=elem.strip(); parts=elem.split(' ',1); code=parts[0]
        if code in CODES:
            current=code; rest=parts[1].strip() if len(parts)>1 else ''
            if current==target and rest: refs.append(rest)
        elif current==target and elem:
            refs.append(elem)
    return refs
def uses(used_in, target):
    return any(e.strip().split(' ',1)[0]==target for e in used_in)
out=[f"*Generated from `concordance.yaml` {reg['register']['version']} ({reg['register']['date']}). Terms owned by another document are cited, not redefined. Do not edit by hand.*",""]
out+=[f"**Document:** {owners.get(owner, owner)}","","**Terms owned by this document**",""]
own=[t for t in reg['terms'] if t['owner']==owner]
for t in sorted(own,key=lambda x:x['term'].lower()):
    al=f" *(also: {', '.join(t['aliases'])})*" if t['aliases'] else ''
    out.append(f"- **{t['term']}** ({t['section']}){al} — {t['definition']}")
cited=[t for t in reg['terms'] if t['owner']!=owner and (show_all or uses(t['used_in'],owner))]
if cited:
    out+=["","**Terms owned elsewhere and cited here** — the owning document defines them:",""]
    for t in sorted(cited,key=lambda x:x['term'].lower()):
        refs=cited_refs(t['used_in'],owner)
        suffix=f" — cited at {', '.join(refs)}" if refs else ""
        out.append(f"- **{t['term']}** → {short_label(t['owner'])}, {t['section']}.{suffix}")
print('\n'.join(out))
