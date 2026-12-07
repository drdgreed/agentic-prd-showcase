# Portfolio Coordination Engine (PCE) — Agentic PRD Document Set

**Version:** 1.0 (worked-example edition)
**Date:** 2026-09-09
**Standard:** Agentic PRD Standard v3
**Form:** Full (proportionality triggers T3 and T4 — see [Hub §H0](PCE_H_Hub.md))
**Product:** Portfolio Coordination Engine — the Occupier Services (OCS) cross-functional portfolio engine
**Source specification:** *The Portfolio Coordination Engine — OCS Companion*, v1.0 review draft, David Reed, , September 2026
**Purpose of this set:** the first complete worked example of the standard; training material; the corpus for an agent that assembles Agentic PRDs

---

## Provenance legend — read this first

Every substantive statement in this set carries one of two tags:

| Tag | Meaning |
|---|---|
| **[PCE §x]** | Grounded in the PCE v1.0 specification at the cited section. Requirement IDs (C-HARD-01, REC-INV, EVAL-05 …) are PCE's own. |
| **[draft]** | Written to satisfy a section the standard requires and PCE v1.0 does not contain. It is a proposal to be confirmed by the product owner, not a fact about PCE. |

An agent assembling a PRD from source material must reproduce this discipline: content it can trace to a source is tagged with the source; content it supplies to fill a required section is tagged as draft. Untagged assertions are defects.

---

## The set

| Artifact | File | Owner (role type; unconfirmed) | Version |
|---|---|---|---|
| **Hub** — the Agentic PRD (H0–H14) | [PCE_H_Hub.md](PCE_H_Hub.md) | Product owner | 1.4 |
| **S1** — Design record | [PCE_S1_Design_Record.md](PCE_S1_Design_Record.md) | Architect | 1.0 |
| **S2** — Evaluation specification | [PCE_S2_Evaluation_Specification.md](PCE_S2_Evaluation_Specification.md) | Eval owner | 1.1 |
| **S3** — Identity, access & security | [PCE_S3_Identity_Access_Security.md](PCE_S3_Identity_Access_Security.md) | Security / identity | 1.1 |
| **S4** — Risk, jurisdiction & compliance | [PCE_S4_Risk_Jurisdiction_Compliance.md](PCE_S4_Risk_Jurisdiction_Compliance.md) | Compliance / Data Protection with Model Risk / AI Governance | 1.0 |
| **S5** — Operations | [PCE_S5_Operations.md](PCE_S5_Operations.md) | Platform Engineering | 1.1 |
| **S6** — Iteration & change record | [PCE_S6_Iteration_Change_Record.md](PCE_S6_Iteration_Change_Record.md) | Product engineering | 1.0 |
| **M** — Machine-readable spec | [PCE_M/README.md](PCE_M/README.md) | Generated; product engineering maintains | 1.0 |

The hub and spokes exist in both markdown and Word. M is markdown and CSV only — it is read by agents and CI, not by people in Word.

---

## Reading order

1. **Hub** — the whole product in fifteen pages: what it is, what it never does, who is accountable, what "correct" means, what it claims.
2. **S1** — how it is built to hold what the hub promises.
3. **S2** — the executable definition of correct.
4. **S3, S4** — who the agents are and what applies where.
5. **S5, S6** — running it and changing it.
6. **M** — the same requirements, scenarios, and boundaries, in the form agents and CI read.

---

## How the set maps to the standard

| Standard | This set |
|---|---|
| §3 document set, rules of the set | Every requirement ID is PCE's own, used once, cited across artifacts; spokes cite the hub by ID; the hub cites spokes by section |
| §4 hub H0–H14 | [PCE_H_Hub.md](PCE_H_Hub.md) — all fourteen sections present; drafts marked |
| §5 spokes S1–S6 | Six files; each opens with the standard's section list and fills it |
| §6 machine-readable spec | [PCE_M](PCE_M/README.md) — OpenSpec-style layout: `specs/`, `changes/`, `AGENTS.md`, `traceability.csv` |
| §7 IDs and traceability | [PCE_M/traceability.csv](PCE_M/traceability.csv) — 149 requirements, mechanism class, verification, source; enforcing share 85% |
| §8 process gates | Hub H0 records worksheet, completeness test, reader test (the latter two not yet run) |
| §9 proportionality | Full — worksheet in Hub H0 |

---

## Notes for the agent builder

What an assembling agent should learn from this set:

- **Section templates.** Each artifact opens with the standard's section list for that artifact and fills every section; a section the source cannot fill is filled with a tagged draft or an explicit "not in source", never left blank and never silently invented.
- **ID discipline.** IDs come from the source when it has them (PCE's C-HARD-, REC-INV, EVAL-, ISO- …); the agent never renumbers, never reuses, and cites by ID rather than paraphrase.
- **Provenance tags.** Every claim is [source §x] or [draft].
- **Cross-linking.** Spokes link to the hub section they evidence; the hub links to each spoke; M links to both.
- **Claims discipline.** Only the hub makes claims, and the honest-claims matrix marks each as defensible or not with the evidence ID. For a specification with no code yet, most claims are "specified, not yet demonstrated" — the agent must say so.
- **What not to do.** Do not invent figures (PCE's own rule in G1.1); do not classify a requirement's priority or an agent's autonomy level without tagging the classification as draft; do not restate a control that another artifact already states — cite it.

---

*PCE Agentic PRD Document Set v1.0 — 2026-09-09*
