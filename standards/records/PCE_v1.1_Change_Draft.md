# The Portfolio Coordination Engine — v1.1 Change Draft

**Version:** v1 of the change draft · **Date:** 2026-09-13 · **Against:** PCE v1.0 review draft (Sep 2026) · **Owner:** David Reed
**Purpose:** the two internal inconsistencies the adversarial review found in the source's own traceability matrix (GC-27, GC-28), plus the relabel already applied in the worked-example set (GC-05), written as changes to the source document itself.

## GC-27 — G5: add the six resource-bound requirements the contracts state

**Finding.** G2.1–G2.6 each state a RES-* requirement (RES-EVC-01 max_tokens 4096 and batching; RES-TXC-01; RES-PRJ-01 max_tokens 2048; RES-OCC-01; RES-NAR-01 with structured-output enforcement; RES-QRY-01 with bounded retrieval). The G5 matrix (149 rows) carries none of them.
**Change.** Add six rows to G5 under the contracts layer: REQ-ID RES-EVC-01..RES-QRY-01; mechanism **Type** (token and batch bounds enforced in the model call configuration); verification: contract tests per agent; source: G2.x. The count becomes 155; the enforcing share is recomputed (six Type rows can refuse → 133 of 155, 86%).

## GC-28 — G4.2 / G5: reconcile the access-control numbering

**Finding.** G4.2 says "ACC-01..05 inherited from LAS" and the body cites ACC-04 (client-partitioned context) and ACC-05 (grant-drift job); the G5 matrix numbers the access controls ACC-01..03 with ACC-02 as the drift job.
**Change.** Renumber G5 to ACC-01 service principal per agent; ACC-02 OAuth M2M with scoped secrets; ACC-03 on-behalf-of-user query app with client row filters; ACC-04 client-partitioned context per invocation; ACC-05 grant-drift job. Update every cross-reference (ISO-01 cites ACC-04; DRIFT-DEF-05 cites ACC-05).

## GC-05 — G1.6 / G2 / new G1.11: autonomy vocabulary

**Change.** Replace the Feng task-type descriptors where they carry autonomy with a per-action DAS table (CRISP-AG §5.1), as in the worked-example set's H8: six PROHIBITED rows; assemble and draft HITL-REQUIRED; answer a query AGENT-DIRECTED with the weekly sample as its evidence cadence. Retain the Feng descriptors only as the interaction mode in the stakeholder table. Record the consequence: T1 answers Yes (the query assistant), which does not change the form.

## Also carried from the worked-example set (for the author's judgment)

H1 press release and FAQ; personas with goals and tasks; must/high/nice classification; release criteria beyond performance; a target window; S2.10 capability frontier; S3.1a ATF level; S5.6 workforce record — all drafted in the PCE set and marked [draft]; each is a candidate section for v1.1 or a deliberate omission.

*PCE v1.1 Change Draft — 2026-09-13*
