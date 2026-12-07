# <PRODUCT> — S2 Evaluation Specification

**Version:** 0.1 · **Date:** YYYY-MM-DD · **Standard:** Agentic PRD Standard v3.10.1, §5.2
**Owner (role type):** <fill> · **Hub:** [<PRODUCT>_H_Hub.md](<PRODUCT>_H_Hub.md)
**Provenance:** [SRC §x] = grounded in the source at that section · [draft] = written to satisfy the standard; to be confirmed

<!-- RULES: every statement carries a tag. Never invent a number or an ID. Cite the hub by ID; never restate. A section the source does not cover is filled with a tagged draft or "not stated in source", never left blank. -->

---

## S2.1 Eval tasks as acceptance criteria
<!-- Table: hub item (every H11 criterion, every H9 "no") | suite | task family | grader | negative task? Where conflict handling applies: a conflict-injection task family graded by code. Task quality rule; starting size. -->

## S2.2 Suites
<!-- Adversarial boundary suite(s) per H4 invariant; regression; capability (draft if absent); runs and pass expectations; graduation rule. -->

## S2.3 Consistency requirement
<!-- pass^k for client-facing or action-taking; pass@k otherwise; k and trials per agent/surface. -->

## S2.4 Graders
<!-- Code-based / model-based / human per task family. Judge validation: κ ≥ 0.6 with ≥ 2 experts before gating. Who the experts are (or open). Outcome not path; partial credit. -->

## S2.5 Dataset sufficiency and statistical power
<!-- Golden set size and stratification; intervals; detectable drop per gate; holdout; provenance per case. -->

## S2.6 Cost-controlled evaluation
<!-- Cost per task, tokens, latency alongside accuracy; accuracy-vs-cost curve. -->

## S2.7 Milestone roadmap and claim unlocks
<!-- Milestone | claims unlocked. -->

## S2.8 Drift definitions and response
<!-- ID | condition | response. Detection cadence. -->

## S2.9 Measurement plan
<!-- Method | cadence | what it measures. Harness versioning. Ownership. -->

## S2.10 Capability frontier and graduation
<!-- Per CRISP-AG §5.4, for every DAS action above PROHIBITED: current position | evidence (pass^k, holdout, adversarial results) | graduation rule to the next position | demotion trigger | re-evaluation cadence. A DAS position changes only through this section and the change gate. -->
