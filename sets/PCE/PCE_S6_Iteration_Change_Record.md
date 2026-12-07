# PCE — S6 Iteration & Change Record

**Version:** 1.0 (worked-example edition)
**Date:** 2026-09-09
**Standard:** Agentic PRD Standard v3, §5.6 and §6
**Owner (role type; unconfirmed):** Product engineering
**Hub:** [PCE_H_Hub.md](PCE_H_Hub.md) — this spoke evidences H8 (change approver), H9 (self-modify = No), H13
**Provenance:** [PCE §x] = grounded in PCE v1.0 · [draft] = drafted to satisfy the standard

---

## S6.1 Editable surfaces

The surfaces on which engineering effort will accumulate once code exists. PCE names the governed configuration items; the surface list is the standard's framing. [PCE G4.9; list: draft]

| Surface | Instances in PCE | Governed by |
|---|---|---|
| Prompts | Six agent prompts (EVC, TXC, PRJ, OCC, NAR, QRY); the THREAT-01 untrusted-evidence framing | prompt_version on every output (CHG-02); change gate (CHG-03) |
| Models | Pinned identifier per agent (CHG-01) — values open (OQ-5) | CHG-01..03; DRIFT-DEF-04 |
| Tools | None held by assembly agents; bounded retrieval for QRY | SCOPE-INV-02; allow-list tests — adding any tool is a change to H9 and a change-gate event |
| Ordering rules for surfaced options | Client-configured deterministic rules | CHG-04 — a change is a change-gate event because ordering is a way to recommend |
| Confidentiality parameters | N_min; single-client share; suppression rules | RUN-03; CHG-03 |
| Freshness bounds | Per source | RUN-02; CHG-03 |
| Calculators and estimators | Versioned deterministic calculator (POST-OCC-02) | CHG-03 |
| Judges | Neutrality and grounding judges (EVAL-06) | CHG-03; re-validation at κ ≥ 0.6 |
| Golden set | ≥ 150 scenarios, content-hash versioned (EVAL-01) | Eval owner; versioned |
| Memory | Precedent notes on ReviewDecisions, per client partition | ISO-04; human-authored only |
| Sub-agents / middleware / skills | Not used in v1.0 | Adding any is a change to S1.1 and H8 |

---

## S6.2 Change control [PCE G4.9]

| ID | Control |
|---|---|
| CHG-01 | Pinned identifiers — exact model identifiers per agent; no floating aliases; recorded in config and the registry |
| CHG-02 | Provenance — model_id and prompt_version on every output and audit record; a scheduled job diffs observed against pinned and raises DRIFT-DEF-04 |
| CHG-03 | Change gate — a change to any model, prompt, estimator, judge, ordering rule, confidentiality parameter, or freshness bound requires, before assembly or query resumes: EVAL-02 through EVAL-06 pass on the new configuration (including the recommendation-line and isolation suites); a stratified report reviewed; a named approver from Model Risk records the approval. The previous configuration stays deployable for rollback |
| CHG-04 | Ordering-rule governance — the neutral ordering rules for surfaced options (C-HARD-01) are governed configuration; a change to them is a change-gate event, because ordering is a way to recommend |

**Relationship to the standard's change gate (§8.3).** PCE's CHG-03 is the change gate for configuration and model changes. The standard adds: every change to any *artifact* in this set is a spec delta (S6.3); S3, S4, and S6 changes carry their spoke owner's approval; the proportionality worksheet is re-run. [draft]

---

## S6.3 Spec deltas and archive

Not present in PCE v1.0. Under the standard, every behavioral change is recorded as a delta against the machine-readable spec: [draft — convention per standard §6]

- `PCE_M/changes/<name>/proposal.md` — why, what is changing, predicted fix, predicted risk
- `PCE_M/changes/<name>/specs/<capability>/spec.md` — `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements`, each with scenarios
- `PCE_M/changes/<name>/tasks.md` — implementation checklist
- On completion, after the pull request merges: deltas fold into `PCE_M/specs/`, the change moves to `PCE_M/changes/archive/YYYY-MM-DD-<name>/`, and the verdict on the predicted fix and predicted risk is recorded at the next iteration.

A worked delta — migrating agent identities to Entra Agent ID — is in [PCE_M/changes/add-entra-agent-id](PCE_M/changes/add-entra-agent-id/proposal.md).

**Relationship to PCE's own matrix.** `pce_requirements.csv` is the baseline `specs/` in tabular form; the build team's first coverage report replaces its verification column with pass/fail results against the same identifiers. [PCE G5]

---

## S6.4 Release history

| Release | Date | Theme | Headline change | Next-release trigger |
|---|---|---|---|---|
| v1.0 review draft | September 2026 | Specification complete | Four layers (intent, contracts, protocol invariants, governance), the recommendation line, 149 requirements at 85% enforcing share; no code | The build team's first coverage report against the same identifiers [PCE G5] |
| v1.1 (planned) | — | Standard alignment | Close the gaps found in the standard's crosswalk: PR/FAQ, personas, requirement classification, release criteria, target window, Entra Agent ID, OWASP labels, jurisdiction table, ISO 42005, spec-delta process | Product owner's acceptance of the gap-closure list [draft] |

---

*PCE — S6 Iteration & Change Record v1.0 — 2026-09-09*
