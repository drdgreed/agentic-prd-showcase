# PCE — S5 Operations

**Version:** 1.1 (worked-example edition)
**Date:** 2026-09-13 — 1.1 adds S5.6 (consistency pass)
**Standard:** Agentic PRD Standard v3, §5.5
**Owner (role type; unconfirmed):** Platform Engineering
**Hub:** [PCE_H_Hub.md](PCE_H_Hub.md) — this spoke evidences H0 self-check line 4, H11 (supportability, reliability)
**Provenance:** [PCE §x] = grounded in PCE v1.0 · [draft] = drafted to satisfy the standard

---

## S5.1 Observability

| Signal | Content | Provenance |
|---|---|---|
| Audit record per state transition and per agent start/complete | correlation_id, client_id, action (controlled vocabulary), actor, actor_type, success, error_message, model_id, prompt_version, timestamp; no confidential payload | [PCE G3.1 AuditLogEntry; G3.3 PROTO-INV-04] |
| Per-agent-call spans | Model, input/output tokens, duration, retries — the standard's per-call span is not restated in PCE and is inherited from the LAS observability design by reference | [draft — by reference] |
| Per-step trajectory | For QRY: each turn's retrieval scope (entitled clients), grounding decision (ANSWER / ABSTAIN / DECLINE_ADVICE), cited figures | [PCE G2.6; framing: draft] |
| Build-level view metadata | input_as_of per source; stale flag and reason; model_ids; prompt_versions | [PCE G3.1 PortfolioView] |
| Trace platform | Not named in PCE v1.0; the Databricks estate's tracing per Part C | [draft — by reference] |

---

## S5.2 Runtime controls [PCE G4.5]

| ID | Control |
|---|---|
| RUN-01 | Halt switches — `PATCH /admin/config {"assembly_enabled": false}` and `{"query_enabled": false}` stop builds and the query assistant respectively, without restart, with an audit record; the isolation- or recommendation-failure response uses them automatically |
| RUN-02 | Freshness bounds — per-source freshness bounds (STALE-INV) are bounded runtime config; out-of-range values are refused |
| RUN-03 | Confidentiality parameters — N_min and suppression parameters (CONF) are runtime config owned by Compliance; changes are audited and take effect without restart |
| RUN-04 | Config audit and rollback — every change records fields, old and new values, and user; a rollback restores defaults with an audit record |

**Master autonomy off-switch:** the pair `assembly_enabled` + `query_enabled` is the master switch; setting both false stops every model call. [PCE RUN-01; framing: draft]

---

## S5.3 Human-intervention triggers

| Trigger | What happens | Who | Provenance |
|---|---|---|---|
| Isolation failure or recommendation leakage (DRIFT-DEF-01, -05) | Affected pipeline halts (RUN-01); Compliance paged | Compliance | [PCE DRIFT-RESPONSE-01] |
| Reconciliation or grounding regression (DRIFT-DEF-02, -03) | Deployment blocked; last passing commit tagged for rollback | Eval owner; Platform Engineering | [PCE DRIFT-RESPONSE-01] |
| Model supply-chain drift (DRIFT-DEF-04) | Assembly and query suspend pending the change gate | Model Risk | [PCE G2.7, CHG-03] |
| Stale critical input or pre-flight flag on an ingested document | Build goes to HELD; human triage | Portfolio Analyst | [PCE G3.3] |
| Critical-source failure | Build to HELD | Portfolio Analyst | [PCE TERM-02] |
| Build exceeds its window | Completed sections preserved; rest marked NOT_ASSEMBLED; REVIEW with gaps visible | Portfolio Analyst | [PCE TERM-03] |
| Every build, by design | REVIEW: analyst resolves CONFLICT and VARIANCE; account lead authors and releases; no agent transition leaves REVIEW | Analyst; Client Account Lead | [PCE G3.3] |
| Unresolved reconciliation finding past SLA | Escalates | Account lead; Compliance | [PCE FIN-04] |
| Natural-person scoring content | Routed to a human without a model call | Portfolio Analyst | [PCE C-HARD-06] |
| Advice request to the query assistant | DECLINE_ADVICE; assistant offers to assemble decision inputs; event audited (AUDIT-10) | Client Account Lead (the licensed judgment) | [PCE POST-QRY-02] |

**Graceful handoff:** a failed source read marks its section UNAVAILABLE and the build continues; nothing is guessed. [PCE TERM-02]

---

## S5.4 Runbook [draft — assembled from PCE's controls; procedures are proposals]

| Situation | Procedure |
|---|---|
| Halt | Set `assembly_enabled` / `query_enabled` false (RUN-01); confirm audit record; notify the account teams for affected clients |
| Resume | Confirm the triggering suite passes on the current configuration; Model Risk records approval if a change was involved (CHG-03); set switches true; confirm audit record |
| Rollback | Restore the previous configuration, which stays deployable (CHG-03); RUN-04 restores config defaults with an audit record; re-run regression suites |
| Isolation incident | Halt (automatic); page Compliance; preserve audit records for the correlation_id; identify every client touched (AUDIT-09); DPIA review for affected clients (DP-01) |
| Recommendation leakage | Halt affected pipeline; page Compliance; quarantine the NAR draft or QRY answer; Model Risk reviews prompt, model, and ordering-rule versions in the audit record |
| Model retirement notice from vendor | Suspend (DRIFT-DEF-04); change gate on the replacement identifier (CHG-01..03) |

---

## S5.6 Workflow & Workforce Impact Record [draft — CRISP-AG §5.7; STD S5.6]

**As-is / to-be.** As-is: the portfolio service center analyst assembles the quarterly review by pulling from each system, reconciling by hand, and writing the narrative [PCE G1.1]. To-be: the engine assembles (HITL-REQUIRED); the analyst works the exception queue; the account lead authors recommendations and releases; the query assistant answers grounded questions (AGENT-DIRECTED, sampled). **Role-impact table:** hub H5. **Reviewer-capacity model:** exceptions per build × minutes per exception, plus one release review per client per quarter — to be measured on the first pilot; C-SOFT-01 requires the build to leave time for human resolution. **Training:** analysts learn the CONFLICT / VARIANCE queue and the precedent note; account leads learn the recommendation line and the release record; measure: an analyst can resolve a seeded conflict from the queue alone. **Adoption scorecard:** builds released, open items per build, exception volume trend (C-SOFT-03), reader defects per report. **Reviewer-monitoring disclosure:** resolution timings are recorded for the capacity model and disclosed to analysts; not used for individual performance management (CRISP-AG §8.1).

## S5.5 Cost and capacity

| Measure | Target / bound | Status | Provenance |
|---|---|---|---|
| Build duration | A 500-property build completes within the client's reporting window with time for human resolution (C-SOFT-01) | Not measured — no code | [PCE G1.9] |
| Query latency | ≤ 20 s for a grounded answer (C-SOFT-02) | Not measured | [PCE G1.9] |
| Token bounds | max_tokens 4096 per agent call (2048 for PRJ); calls bounded by portfolio size in fixed batches; bounded retrieval per QRY turn | Specified | [PCE RES-*] |
| Cost per build; cost per query | To be measured on the first pilot and reported in S2.6 | Not measured | [draft] |
| Capacity limits | Per-Geo endpoints (DP-05); reporting-window concurrency across clients not stated | Open | [draft] |
| Load-test status | Not performed | — | [draft] |

---

*PCE — S5 Operations v1.0 — 2026-09-09*
