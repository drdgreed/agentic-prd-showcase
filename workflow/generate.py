#!/usr/bin/env python3
"""Generate Agentic_Delivery_Workflow_v<version>.md from workflow.yaml + workflow_body_template.md.
The file name follows workflow.version, so a new version cannot leave the CI regeneration check comparing an old file.
The stage table (§2) and stage specifications (§5) are produced from the YAML; edit the YAML, not the sections.
Usage: python3 generate.py [--pce pce_notes.yaml]
"""
import yaml, re, sys
wf = yaml.safe_load(open('workflow.yaml'))
roles = {r['id']: r['name'] for r in wf['roles']}
def expand(s):
    for k, v in sorted(roles.items(), key=lambda kv: -len(kv[0])):
        s = re.sub(r'\b' + k + r'\b', v, s)
    return s
def rl(lst): return '; '.join(expand(x) for x in lst)

table = "| Stage | Closes | Primary outputs | Responsible | Approves | Returns to |\n|---|---|---|---|---|---|\n"
for s in wf['stages']:
    outs = s['outputs'][:3] + (['…'] if len(s['outputs']) > 3 else [])
    ret = s['return_path'].split(' — ')[0].split(' via ')[0].split(' if ')[0].split(' for ')[0]
    table += f"| **{s['id']} {s['name']}** | {'; '.join(s['closes'])} | {'; '.join(outs)} | {expand(s['responsible'])} | {rl(s['approvers'])} | {ret} |\n"

pce = {}
try:
    pce = yaml.safe_load(open('pce_notes.yaml')) or {}
except FileNotFoundError:
    pass

specs = ""
for s in wf['stages']:
    specs += f"### {s['id']} — {s['name']}\n\n"
    specs += f"**Closes:** {'; '.join(s['closes'])}.\n\n**Inputs:** {'; '.join(s['inputs'])}.\n\n**Outputs:** {'; '.join(s['outputs'])}.\n\n**The agent:** {s['agent']}.\n\n"
    specs += f"**Responsible:** {expand(s['responsible'])}. **Approves:** {rl(s['approvers'])}."
    if s.get('parallel_with'): specs += f" **May run in parallel with:** {s['parallel_with']}."
    specs += "\n\n| # | Exit check | Evidence |\n|---|---|---|\n"
    for c in s['exit_checks']: specs += f"| {c['id']} | {c['check']} | {c['evidence']} |\n"
    specs += f"\n**Return path on failure:** {s['return_path']}.\n\n"
    if s['id'] in pce: specs += pce[s['id']] + "\n\n"

body = open('workflow_body_template.md').read().replace('{{STAGE_TABLE}}', table).replace('{{STAGE_SPECS}}', specs)
out = f"Agentic_Delivery_Workflow_v{wf['workflow']['version']}.md"
open(out, 'w').write(body)
print("generated", out, len(body.split()), "words")
