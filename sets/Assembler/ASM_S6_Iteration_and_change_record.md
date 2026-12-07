# Assembler — S6 Iteration & change record

**Version:** 1.0 (Full form; split from hub 1.6 appendix F on 2026-09-13 — content unchanged, numbering F.n → S6.n)
**Date:** 2026-09-13
**Standard:** Agentic PRD Standard v3.8, §5.6
**Owner (role type):** Product engineering
**Hub:** [ASM_H_Hub.md](ASM_H_Hub.md)
**Provenance:** [W0 §x] · [ID §x] · [STD §x] · [HS §x] · [WF] · [draft]

---

## S6.1 Editable surfaces

*The surfaces the Initial Design names, in the standard's framing. [ID §2; draft]*

| Surface | Instances | Governed by |
|---|---|---|
| Skills | ingest; W0; W1; W2; W3; W4 | Version per skill; change gate; HRN-09 |
| Gates | Eight audit scripts | Change gate; fixture suite |
| Templates | The kit's eleven templates | Kit versioning |
| Fixtures | PCE; LAS; synthetic trap; holdout | Eval Owner |
| Pinned models | One per stage | CHG-01 pattern |
| Lessons file | Human-curated | Review |

## S6.2 Change control — every change to a skill, gate, template, fixture, or pinned model: the adversarial suites and the regression suite pass; the Risk Officer records approval (EX-01 in v1); the previous package stays deployable; distributed one-way (HRN-09). [HS §11; STD §8.3]

## S6.3 Spec deltas and archive — the convention in [ASM_M](ASM_M/README.md); the first deferred delta, opening pull requests, is drafted at `ASM_M/changes/enable-pull-requests`. [Q26a]

## S6.4 Release history

| Release | Date | Theme | Next-release trigger |
|---|---|---|---|
| 1.0 | 2026-09-11 | Specification: hub, appendices, S3, M, binding draft, Skill package; no code | Fixture suite passing at Gate 3 on built code |
| 1.1 | 2026-09-11 | Eval Owner assigned — BTL accountable, engineer responsible — via delta `assign-eval-owner` | as above |
| 1.2 | 2026-09-11 | Enforcing share corrected (11 of 15); tag scoping added to PROV-INV/R-02 — deltas `correct-enforcing-share`, `tag-scoping` | as above |
| 1.3 | 2026-09-12 | Conflict handling applicable; CONF-INV-01; journey J6; trap T8 — delta `conflict-handling` | as above |
| 1.4 | 2026-09-13 | H8 relabeled to DAS positions; T6 No; class open (O8) — delta `das-relabel` | as above |
| 1.6 | 2026-09-13 | Class 1, Class 4 write controls carried — O8 resolved by CRISP-AG Draft 4 (R1); delta `das-relabel` verdict recorded | as above |

---

*Assembler — Agentic PRD (Hub, Lite form) v1.4 — 2026-09-13*

---

*Assembler — S6 Iteration & change record v1.0 — 2026-09-13*
