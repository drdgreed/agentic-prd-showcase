> **Status 2026-09-13.** GC-05 (relabel) is done in PCE hub 1.2 (DAS); GC-27 (RES-* rows) and GC-28 (ACC numbering) were added by the adversarial review and are carried in PCE_M/traceability.csv with provenance pending the source's v1.1.

# PCE v1.1 — Gap-Closure List

**Version:** v1
**Date:** 2026-09-09
**Applies to:** The Portfolio Coordination Engine — OCS Companion v1.0 (review draft, Sep 2026)
**Against:** Agentic PRD Standard v3; the PCE Agentic PRD Document Set v1.0 (worked example)
**Decision:** Q28a — a separate deliverable after the standard
**Purpose:** the list of additions that turn PCE v1.0 into a v1.1 conforming to the standard. Where the worked-example set already contains a tagged [draft], the draft is the starting text and the effort is review, not authorship.

---

## 0. What v1.1 must not change

The 149 requirements and their IDs; the three governing invariants (REC-INV, ACT-INV, ISO/CONF) and their enforcement layers; the six agent contracts; the message schemas; the assembly protocol; the change gate. Every item below is an addition or a classification; none alters a requirement. If closing a gap appears to require changing a requirement, that is a spec delta through the change gate, not a v1.1 edit.

---

## 1. Effort and status keys

**Effort** — S: a section written from the existing draft with review; M: needs a decision, a workshop, or a first measurement; L: needs external work (a platform migration, a formal assessment).
**Draft in set** — where the worked example already contains the text, tagged [draft].
**Blocks pilot** — whether the first client pilot should wait for it.

---

## 2. Hub gaps

| ID | Gap | Standard § | What v1.1 adds to PCE | Draft in set | Effort | Owner (role type) | Blocks pilot |
|---|---|---|---|---|---|---|---|
| GC-01 | No customer-language press release or FAQ | H1 | New front section: one-page press release; external FAQ; internal FAQ including "why not X" | Hub H1 | S | Product owner | No |
| GC-02 | No measurable business objective | H3 | Either a baselined objective (analyst hours per quarterly review; report cycle time; exception volume trend) or the explicit statement that none is defensible yet, with the baseline plan | Hub H3 O-8 (explicit "not yet defensible") | M | Product owner | No — but the pilot must baseline it |
| GC-03 | Stakeholders but no personas with goals and tasks | H5 | Three personas: Portfolio Analyst, Client Account Lead, occupier RE/finance team | Hub H5 | S | Product owner | No |
| GC-04 | Product principles by reference only | H7 | Seven product-specific principles; enterprise principles cited or restated once O1 is decided | Hub H7 | S | Product owner | No |
| GC-05 | Autonomy level not stated in Feng terms; no sponsor per agent | H8 | Per-task-type levels (consultant / consultant / collaborator); sponsor per agent identity | Hub H8 (levels); sponsor open | S | Product owner; Platform Engineering | Sponsor: Yes |
| GC-06 | Non-goals as prose, not fixed categories with negative eval tasks | H9 | Six fixed categories answered yes/no with source and negative task; free-form exclusions retained | Hub H9 | S | Product owner | No |
| GC-07 | No must-have / high-want / nice-to-have classification or rank | H10 | Classification and rank over the 149 requirements; hard/soft kept for constraints | Hub H10 (top 15 classified) | M — review all 149 | Product owner with architect | No |
| GC-08 | Release criteria cover performance only | H11 | Scalability, reliability, usability, supportability, localizability minimums; usability testing before pilot | Hub H11 | M — usability plan | Product owner | Usability: Yes |
| GC-09 | No open-questions log | H12 | Running log with owners | Hub H12 (OQ-1..6) | S | Product owner | No |
| GC-10 | No release scope statement, target window, or engineering allocation | H13 | State v1.0 = specification; set the pilot window; set the allocation | Hub H13 (scope only) | S once decided | Product owner | Window: Yes |
| GC-11 | No honest-claims matrix | H14 | Claim / defensible? / evidence, with "specified, not demonstrated" as the honest state pre-code | Hub H14 | S | Product owner | No |
| GC-12 | No proportionality worksheet, completeness test, reader test, or IMDA self-check | H0 | Worksheet signed (Full: T3, T4); completeness test run and signed; reader test run; four-line self-check | Hub H0 (worksheet and self-check drafted; tests not run) | S + running the tests | Product owner; eval owner; Model Risk | Tests: Yes |

---

## 3. Spoke gaps

| ID | Gap | Standard § | What v1.1 adds | Draft in set | Effort | Owner | Blocks pilot |
|---|---|---|---|---|---|---|---|
| GC-13 | Evaluation lacks the capability/regression split, pass^k statement, holdout, cost per task, claim unlocks, harness versioning | S2.2, S2.3, S2.5–S2.7, S2.9 | Declare the split and graduation rule; state pass^k (k=5) for QRY and NAR; 20% content-hash holdout; cost and latency per build and per query; milestone unlocks; harness/scenario/judge/model versions on every run | S2 | M | Eval owner | Holdout and cost tracking: Yes |
| GC-14 | Ground-truth expert panel unnamed (EVAL-06 needs ≥ 2 experts) | S2.4 | Name the panel — candidates: licensed Client Account Leads; Model Risk / AI Governance; external auditor; a new SME panel | Open (OQ-2) | M | Model Risk / AI Governance | Yes — nothing gates without judge validation |
| GC-15 | Agent identity is service principal per agent (pre-Agent-ID) | S3.1 | Entra Agent ID per agent from a blueprint, with sponsor, lifecycle, conditional access; migrate legacy principals | M/changes/add-entra-agent-id (proposal, delta, tasks) | L | Platform Engineering; security | Yes for new agents |
| GC-16 | Threat model not labeled to OWASP ASI | S3.4 | Verify and fix the draft ASI labels against the published 2026 list; add the supervisor-routing-widening row | S3.4 (labels drafted, unverified) | S | Security | No |
| GC-17 | Logging detail level not stated as a decision | S3.5 | One paragraph: full transition-level records, no confidential payload, trade-off accepted | S3.5 | S | Security | No |
| GC-18 | No per-geography applicability table | S4.2 | Complete the table per client portfolio before onboarding: regime, contract, AI test, classification, status, owner | S4.2 (skeleton with EU, UK, US, Singapore rows) | M per client | Compliance | Yes — per client |
| GC-19 | No ISO/IEC 42005 impact assessment | S4.4 | Perform it (mandatory in Full form) before pilot; DPIA per client remains | Open | L | Compliance | Yes |
| GC-20 | No standards-watch note | S4.7 | Table of instruments watched, why, and check cadence | S4.7 | S | Model Risk / AI Governance | No |
| GC-21 | No runbook | S5.4 | Halt, resume, rollback, isolation incident, leakage incident, model retirement | S5.4 | S | Platform Engineering | Yes |
| GC-22 | Cost and capacity unmeasured | S5.5 | Measure on pilot; set capacity limits; load test | Open | M | Platform Engineering | Load test: before scale, not pilot |
| GC-23 | No spec-delta / archive process; no machine-readable spec | S6.3; §6 | Adopt the M folder: specs by capability, changes with deltas, archive after merge, AGENTS.md, traceability CSV | PCE_M (complete) | M — adoption and CI wiring | Product engineering | No |
| GC-24 | Pinned model identifiers not set | S1.9; CHG-01 | Set exact identifiers per agent | Open (OQ-5) | S | Architect | Yes |
| GC-25 | No registry entries | H0; S3.1 | Register six agents and the builder with blueprint, sponsor, Art. 6(3) rationale, model id, prompt_version (REG-01) | M delta (REG-01) | S | Platform Engineering | Yes |
| GC-26 | Editable surfaces not enumerated | S6.1 | Table of surfaces and their governance | S6.1 | S | Product engineering | No |

---

## 4. Sequencing

**Before pilot (blocking):** GC-05 sponsor, GC-08 usability, GC-10 window, GC-12 tests, GC-13 holdout and cost tracking, GC-14 panel, GC-15 for new agents, GC-18 per client, GC-19, GC-21, GC-24, GC-25.

**With the first pilot:** GC-02 baseline, GC-22 measurement.

**Anytime, from the drafts:** GC-01, 03, 04, 06, 07, 09, 11, 16, 17, 20, 23, 26.

**Dependent on open decision O1 (Part A):** GC-04 wording only.

---

## 5. Acceptance

v1.1 is complete when: every GC item is closed or explicitly deferred with an owner and date in the open-questions log; the proportionality worksheet and completeness test are signed; the reader test has been run with no unresolved wrong answers; and H14 shows which claims moved from "specified" to "demonstrated."

---

*PCE v1.1 Gap-Closure List v1 — 26 items; 12 pilot-blocking; drafts exist for 19 — 2026-09-09*
