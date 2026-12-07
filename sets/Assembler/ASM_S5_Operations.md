# Assembler — S5 Operations

**Version:** 1.0 (Full form; split from hub 1.6 appendix E on 2026-09-13 — content unchanged, numbering E.n → S5.n)
**Date:** 2026-09-13
**Standard:** Agentic PRD Standard v3.8, §5.5
**Owner (role type):** Runner operator (AI Delivery, v1)
**Hub:** [ASM_H_Hub.md](ASM_H_Hub.md)
**Provenance:** [W0 §x] · [ID §x] · [STD §x] · [HS §x] · [WF] · [draft]

---

## S5.1 Observability — the reference harness ledgers (`harness-actions`, `harness-guard-health`, `harness-catch-ledger`, `harness-metrics`, `harness-failures`) and OTel spans with `gen_ai.agent.id = gov-assembler`; per-stage spans with tokens and duration; the gate report and reader record as run artifacts. [HS HRN-06, HRN-07]

## S5.2 Runtime controls — halt: disable the runner job (no in-run switch is needed because a run has no external effect until push, and push is the last step); managed settings locked so no local override; cost ceiling as bounded config. [draft]

## S5.3 Human-intervention triggers

*From the run protocol and the Initial Design. [ID §2, §3; draft where marked]*

| Trigger | What happens | Who |
|---|---|---|
| Gate failure after two repairs | STOPPED with report; no push | Requester |
| Injection anomaly flagged | Run continues; anomaly in the gap report; requester notified in the run summary | Requester; Security if repeated |
| Cost ceiling reached | STOPPED with report | Operator |
| Model id drift | Runs suspend | Risk Officer |
| Scope block (guard denial) | Logged; run continues | Security reviews the guard ledger weekly |

## S5.4 Runbook [draft]

Halt — disable the job; confirm no run in PUSH. Resume — confirm the suites pass on the current skill version; enable. Rollback — redeploy the previous skill package via HRN-09; re-run the fixture suite. Repeated injection anomalies from one source — hold that source; Security reviews. Model retirement — pin the replacement through the change gate.

## S5.6 Workflow & Workforce Impact Record [draft — CRISP-AG §5.7; STD S5.6]

**As-is / to-be.** As-is: a product owner and spoke owners author a set by hand from a source specification. To-be: the Assembler drafts the set (HITL-REQUIRED — nothing takes effect until a human merges); owners review and merge. **Role-impact table:** H5. **Reviewer-capacity model:** sets per month × review minutes per set ÷ available reviewer minutes — unmeasured until the canary; the first three sets baseline it. **Training:** reviewers learn the tag legend and the gate report; measure: a reviewer can locate every [draft] in a set without help. **Adoption scorecard:** sets requested, sets merged, review rounds per set, reader defects per set. **Reviewer-monitoring disclosure:** review timings are recorded per set for the capacity model, disclosed to reviewers, and not used for individual performance management (CRISP-AG §8.1).

## S5.5 Cost and capacity — unmeasured; ceiling from the first three fixture runs; one run at a time in v1. [Q17a; draft]

---

---

*Assembler — S5 Operations v1.0 — 2026-09-13*
