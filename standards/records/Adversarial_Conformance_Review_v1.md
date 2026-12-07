> **Applied.** Fixes F-02..F-08 applied; F-01 (reader test) was run on v3.2 and its findings applied in v3.3; F-04 reproduced mechanically by gates.py on 2026-09-13.

# Adversarial Conformance Review

**Version:** v1
**Date:** 2026-09-11
**Reviewer:** the assistant, acting as adversary against its own corpus, at the AI Product Owner's request
**Scope:** every document produced in this engagement — Agentic PRD Standard (v3 → v3.2), Amendments Research v1, Outline v1/v2, Proportionality Rule v1, Review Questionnaire v1, PCE v1.1 Gap-Closure List, Agentic PRD Assembly Kit (Playbook v1 → v1.1; eleven templates), PCE Agentic PRD Set (hub 1.0 → 1.1), Agentic Delivery Workflow (v1 → v1.2; `workflow.yaml`), Workflow Design Questionnaire v1, Assembler Initial Design v0.1, Assembler W0 Packet (v1.0 → v1.2), Assembler PRD Set (hub 1.0 → 1.2), the harness binding draft, the Skill package
**Question asked:** does the corpus conform to the original requirements and to its own rules?
**Answer:** it conforms to the original requirements with two partial items (§2); it violated its own rules in eight places, six of which are now fixed and two of which need a human (§3).

---

## 1. Method

Adversarial means trying to break it, not summarize it. Five mechanical audits were run over every markdown file with scripts — the same eight gates the Assembler is specified to run, applied by hand to its own corpus — followed by a reading pass hunting for internal contradictions.

| Audit | What it checks | Result |
|---|---|---|
| Link audit | Every relative link resolves to an existing file | 0 dead links across the corpus |
| Version audit | References to superseded versions; stale "Appendix C"; "Outline v2" | 35 references to "Standard v3" (the standard's name, now v3.2); intentional supersession notes; no wrong claims |
| Provenance-tag audit | Paragraphs and table rows carrying a tag, at paragraph and cell granularity as R-02 was written | PCE set: 75% of paragraphs and 73% of table rows untagged at that granularity; Assembler set: 40% / 94% — see F-02 |
| Identifier audit | Every ID used in a set exists in that set's traceability file or the source's matrix | Assembler: 11 IDs used in the hub were absent from `traceability.csv` — F-03; PCE: the source's own G5 matrix omits IDs its contracts use — F-04 |
| Computed-figure audit | Enforcing shares recomputed from the CSVs | PCE 127/149 = 85% correct, but the count in H10 said 146 — F-05; Assembler 11/15 = 73%, but three places said 12/15 = 80% — F-06 |
| Reading pass | Contradictions between documents; circular dependencies; citation quality | F-01, F-07, F-08, F-09 |

---

## 2. Conformance to the original requirements

The requirements as stated at the start of the engagement and in the decisions that followed.

| # | Original requirement | Evidence | Verdict |
|---|---|---|---|
| OR-1 | Derive a PRD outline from the attached PACCA document | Outline v1 — 28-row derivation; Standard Appendix A lineage | **Met** |
| OR-2 | Apply it to a firm use case | PCE Agentic PRD Set — 47 files, Full form | **Met** |
| OR-3 | Research state-of-the-art PM practice; suggest amendments with justifications and citations | Amendments Research v1 — 40 amendments, six themes, 32 references; all accepted | **Met** |
| OR-4 | Be interactive; make no assumptions | Five questionnaires (140+ questions); every default logged; two defaulted answers (Workflow Q15, Q24) later confirmed explicitly | **Met** |
| OR-5 | Support every assertion with a cited example from an authoritative reference | Amendments cite per assertion. The Standard consolidated references and, in six places, relied on secondary sources (law-firm alerts, research notes) for regulatory dates and the IMDA framework | **Partly → fixed for the two that matter most** (F-08): EUR-Lex primary text for Regulation (EU) 2026/1744 and IMDA's own framework and update notice now cited. Remaining secondary: the CSA note on NIST's initiative (NIST primary also cited), Auth0 on OWASP least agency (OWASP primary also cited), Kluwer on the risk-based approach |
| OR-6 | An enterprise-wide definition of a state-of-the-art agentic PRD | Standard v3.2, hub-and-spoke, proportionality, process gates | **Met, pending its own reader test and Board ratification** |
| OR-7 | A workflow incorporating SDD, governance, and harness design; significant graphics; agent-executable | Workflow v1.2; `workflow.yaml` with 65 exit checks; six figures; generator | **Met** |
| OR-8 | An initial agent design, interactive on platforms, requirements, approvals | Initial Design v0.1 (20 decisions); W0 packet; Assembler set | **Met** |
| OR-9 | A training corpus for an agent that assembles PRDs | Kit, two worked-example sets, Skill with fixtures | **Met, with one defect now fixed** (F-02): the corpus would have failed the Assembler's own tag gate as R-02 was written |
| D-1 | Eval-first | S2 in both sets; Appendix B in Lite | Met |
| D-2 | Non-goals as action boundaries, mirrored in testing | H9 in both sets; negative scenarios in both M folders | Met |
| D-3 | Agent identity on the Microsoft stack | S3.1 in both sets; Entra Agent ID | Met |
| D-4 | Machine-readable spec, OpenSpec convention | M in both sets; deltas; archive | Met |
| D-5 | IMDA, NIST initiative, Digital Omnibus | Standard §5.4, H0 self-check; now primary-cited | Met |
| D-6 | Proportionality with a threshold | Standard §9; both worksheets | Met |
| D-7 | Databricks as a stack column | Workflow Appendix B | Met |
| D-8 | Propose-only assembling agent | Assembler S3.2; binding deny rules | Met |
| D-9 | Both formats | Every deliverable in markdown and Word; questionnaires markdown only by design | Met |

---

## 3. Findings

| ID | Severity | Where | Finding | Fix | Status |
|---|---|---|---|---|---|
| F-01 | High | Standard v3.x; both sets | **The standard's own publication gate has never been run.** §8.2 requires a reader test before approval; neither the standard nor either worked example has one. The Assembler set defers its reader test to a system that does not exist yet (H0: "to be executed by the Assembler's own first run") — a circular dependency | Run the reader test on Standard v3.2 with a fresh model and one peer; run it on the Assembler set before its Gate 1 | **Open — needs a human** |
| F-02 | High | R-02; Playbook §2; both sets | **The corpus would fail the Assembler's own provenance gate.** R-02 demanded a tag on every paragraph and cell; the sets tag at block level in places (a section lead, a provenance column, a caption). Block scoping was the intended rule and was never written down | Tag scoping defined: a tag on a heading, caption, italic lead, or provenance column covers its block until the next tag, never past the next heading. Applied to PROV-INV, R-02, the provenance spec (two scenarios), Playbook §2.1 | **Fixed** (delta `tag-scoping`) |
| F-03 | Medium | Assembler `traceability.csv` | Eleven IDs used in the hub (COMPOSE-01, TERM-01, DP-01..05, DRIFT-01..04) were absent from the traceability file — the set's own reconciliation statement was false | Rows added | **Fixed** |
| F-04 | Medium | PCE v1.0 (the source) | PCE's G5 matrix omits the six RES-* resource bounds its contracts state and numbers ACC-01..03 while the body cites ACC-01..05 | Two items for PCE v1.1: GC-27 add RES-* rows; GC-28 reconcile ACC numbering | **Open — PCE owner** |
| F-05 | Medium | PCE hub H10 | "146 of 149 carried by mechanisms that can refuse" — wrong; 127 can refuse (monitors and processes cannot); the 85% was right, the count was not | Corrected with the breakdown | **Fixed** (PCE hub 1.1; delta `correct-enforcing-count`) |
| F-06 | Medium | Assembler hub H0, H10, H14; W0 packet §R | "12 of 15 — 80%" — wrong; 11 of 15 can refuse; R-15 has no mechanism. 73% of 15; 79% of the 14 with a mechanism | Corrected in all four places | **Fixed** (hub 1.2; packet 1.2; delta `correct-enforcing-share`) |
| F-07 | Low | Assembler set; Workflow | The Assembler's Gate 1 approver did not exist until the interim Board was constituted | Recorded in the W0 packet §0.3: the AI Product Owner and senior peers are the interim AI Governance Board | **Fixed** (packet 1.2) |
| F-08 | Medium | Standard references; Workflow conflicts #7 | Regulatory dates and the IMDA framework cited through secondary sources, below the "authoritative reference" bar | EUR-Lex primary text (ELI reg/2026/1744/oj, adopted 8 July, in force 27 July 2026) and IMDA's own PDF and 20 May update notice substituted | **Fixed** (Standard v3.2) |
| F-09 | Low | Amendments v1 reference 15 | Anthropic's infrastructure-noise article cited at the engineering-index level because the article page was not fetched | Cite the article URL when fetched; the claim it supports (harness versioning, S2.9) also rests on the evals guide | **Open — minor** |
| F-10 | Low | Corpus-wide | "Standard v3" is the standard's name in 35 places while the file is now v3.2; harmless but a version-drift hazard | Adopt "Standard v3.x" as the citation form in future edits; no bulk edit | **Accepted as is** |
| F-11 | Low | Assembler S3.4; PCE S3.4 | OWASP ASI labels are drafts, marked as such; unverified against the published list | Verify at Gate 2 (both sets already say so) | **Open — Gate 2** |

---

## 4. What the review could not do

- It could not be the reader who wasn't here. The same reviewer wrote the corpus; the reading pass is a self-check, and the reader test (F-01) is the independent one.
- It could not make any claim *demonstrated*. Every H14 row in both sets still reads "specified, not demonstrated"; only built gates at W5 and a passing Gate 3 change that.
- It did not audit numbers against the PCE source line by line; the number audit was limited to the two computed figures and the assertion that no figure was invented.

---

## 5. Versions after this review

| Artifact | Before | After |
|---|---|---|
| Agentic PRD Standard | v3.1 | v3.2 |
| Assembly Playbook | v1 | v1.1 |
| PCE hub | 1.0 | 1.1 |
| Assembler W0 packet | v1.1 | v1.2 |
| Assembler hub | 1.1 | 1.2 |
| Assembler traceability | 43 rows | 54 rows |
| Agentic Delivery Workflow | v1.2 | v1.2 (unchanged) |

---

*Adversarial Conformance Review v1 — 2026-09-11*
