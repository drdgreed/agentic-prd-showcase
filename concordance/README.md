# `concordance/` — the vocabulary register

**A hundred and thirty terms, each with exactly one owner, so that a word means one thing everywhere in the corpus.**

Eight documents share a vocabulary — the Agentic PRD Standard, the Agentic Delivery Workflow, CRISP-AG, SDD, the Harness Specification, the Vendor Control Specification, the Agentic Security Specification and the Adoption and Implementation Plan — and several of their terms sound alike but are not the same. *Governing invariant* (SDD) is not *standing governance invariant* (CRISP-AG). A *lifecycle gate* (Harness Specification) is not the *change gate* (Workflow). The *BTL* — the Business-line Technology Lead — is not the *Business Owner*. The concordance settles who defines each term; every other document cites the owner and never redefines it.

---

## What is here

| File | What it is |
|---|---|
| [`concordance.yaml`](concordance.yaml) | The register, version 2.3 (2026-11-29). A hundred and thirty entries, each with the term, its owner, the owning section, a definition, aliases, and where the term is used. Byte-identical to the specs repository's `registry/concordance.yaml`, where the register is now maintained (D-24). Supersedes 2.2 (128 terms), kept as [`../archive/concordance_v2.2.yaml`](../archive/concordance_v2.2.yaml); 2.1 (98 terms) is kept as [`../archive/concordance_v2.1.yaml`](../archive/concordance_v2.1.yaml); 2.0 (94 terms) is kept as [`../archive/concordance_v2.0.yaml`](../archive/concordance_v2.0.yaml); 1.0 (55 terms) is kept as [`../archive/concordance_v1.0.yaml`](../archive/concordance_v1.0.yaml). |
| [`generate_glossary.py`](generate_glossary.py) | Writes a document's glossary from the register: the terms that document owns are defined; every other term it uses is cited to its owner's short name, with the sections it is cited at. |
| [`lint_concordance.py`](lint_concordance.py) | The checker. Fails on a term with two owners, an empty definition, an unknown owner code, or a document that defines a term it does not own — in a Glossary section or in a definitions table (first column "Term", with a "Meaning" or "Definition" column). A row whose definition says the term is owned or defined by another document passes. CI runs it on every pull request and on every push to `main` or an Assembler branch. |
| `glossary_<CODE>.md` | The nine generated glossaries, one per owning document: [`STD`](glossary_STD.md), [`WF`](glossary_WF.md), [`CRISPAG`](glossary_CRISPAG.md), [`SDD`](glossary_SDD.md), [`HS`](glossary_HS.md), [`VCS`](glossary_VCS.md), [`SEC`](glossary_SEC.md), [`AIP`](glossary_AIP.md), [`RAI`](glossary_RAI.md). Each is the glossary appendix its document carries; the plan's owns one term and cites the rest. |

---

## Who owns what

```mermaid
pie showData title Terms by owning document (130)
    "Agentic PRD Standard" : 40
    "Responsible AI Standard" : 18
    "CRISP-AG" : 14
    "External source, cited" : 14
    "Vendor Control Specification" : 11
    "Agentic Security Specification" : 9
    "SDD (Part A)" : 8
    "Harness Specification" : 8
    "Agentic Delivery Workflow" : 7
    "Adoption and Implementation Plan" : 1
```

| Owner code | Document | Owns, for example |
|---|---|---|
| `STD` | Agentic PRD Standard v3.10.4 | hub, spoke, machine-readable spec, Full / Lite, safety property, action boundary, enforcing share, reader test, interface applicability declaration, H6 Interface (alias Interface part) |
| `CRISPAG` | CRISP-AG v3.0 Draft 6 | DAS position, agent class, approval levels, capability frontier, lifecycle phase, standing governance invariant |
| `WF` | Agentic Delivery Workflow v1.11 | the twelve roles, the eight stages, the BTL, the change gate, the W0 packet, precedence of documents |
| `HS` | Enterprise Agentic AI Harness Specification v1.2.1 | harness, HRN controls, unattended run, skill, evidence ledger, lifecycle gate |
| `SDD` | Specification-Driven Design v1.0.3.1, Part A | governing invariant, four layers, eleven principles, enforce versus guide |
| `VCS` | Vendor Control Specification v1.0 Draft 2 | Vendor Service Profile, Approved AI Service Register, substitution suite, exit path, Vendor Control Owner |
| `SEC` | Agentic Security Specification v1.0 Draft 2 | control state, isolation boundary, tamper-evidence, agent bill of materials, prompt fence |
| `AIP` | Adoption and Implementation Plan v0.2 | Waves 0–4 — not VCS phases, Harness day bands or CRISP-AG lifecycle phases |
| `RAI` | Responsible AI Standard v1.0 | responsible AI tier, prohibited-use screen, responsible AI review, Responsible-AI Lead, RA-01..RA-14, redress route, foreseeable misuse |
| `EXT` | An external source, cited | OWASP ASI (a security threat catalogue), OWASP LLM Top 10 2026, MITRE ATLAS, Cohen's κ (an agreement statistic), the CSA governance maturity model |

---

## What an entry looks like

```yaml
- term: DAS position
  owner: CRISPAG
  section: §5.1
  definition: Per action, one of PROHIBITED (no tool path), HUMAN-ONLY (the agent may
    research or draft; a human decides and executes), HITL-REQUIRED (the agent prepares;
    a qualified human approves before execution), AGENT-DIRECTED (the agent executes
    within bounds; a human reviews the output or a sample), FULLY-AUTONOMOUS (the agent
    executes without per-instance review; reversible low-consequence actions only).
  aliases:
  - delegation authority scope
  - DAS
  used_in:
  - STD H8, T1, M
  - WF W0-11, W1-4, W4-3
```

Six fields, always the same six. The `used_in` list is what lets the glossary generator know which foreign terms a document should cite.

---

## How to use it

**Look up a word.** Search `concordance.yaml` for the term or one of its aliases. The `owner` and `section` tell you where the authoritative definition lives.

**Regenerate a glossary** after the register changes:

```bash
for o in STD WF CRISPAG SDD HS VCS SEC AIP; do
  python3 concordance/generate_glossary.py concordance/concordance.yaml $o > concordance/glossary_$o.md
done
```

Then carry each output into its document's glossary appendix (for the Workflow, into `workflow_body_template.md`, then regenerate). Each generated glossary opens with a line saying it was generated and must not be edited by hand; a glossary carrying that line is exempt from the linter's foreign-definition check, since its content came from the register.

**Check nothing has drifted** — this is the exact command CI runs:

```bash
python3 concordance/lint_concordance.py concordance/concordance.yaml standards/*.md workflow/Agentic_Delivery_Workflow_v*.md
```

It prints `concordance lint: OK` and exits 0, or lists each problem and exits 1.

**Add a term.** Add one entry with all six fields; give it exactly one owner; run the linter; regenerate the eight glossaries. If two documents both seem to need to define it, that is the conflict the register exists to surface — decide the owner first.

---

## Good to know

- The rule in the register's own words: *One owner per term. The owning document defines it; every other document cites it by section and never redefines it.*
- Edition strings in the register's owner list (2.3) now mix editions: STD names v3.10.4 (accepted 29 Nov 2026); WF, CRISPAG, SDD, HS, VCS, SEC and RAI still name the editions accepted on 3 Nov 2026; AIP names the working draft of 29 Sep 2026. Its short labels are what every glossary cites.
- The three product sets under [`../sets/`](../sets/) do not cite the concordance directly; they cite the Standard and the Workflow, whose glossaries it generates.
