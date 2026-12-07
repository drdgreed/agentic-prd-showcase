# PCE — S3 Identity, Access & Security

**Version:** 1.1 (worked-example edition)
**Date:** 2026-09-13 — 1.1 adds S3.1a (consistency pass)
**Standard:** Agentic PRD Standard v3, §5.3
**Owner (role type; unconfirmed):** Security / identity
**Hub:** [PCE_H_Hub.md](PCE_H_Hub.md) — this spoke evidences H4 (ISO/CONF, ACT-INV), H8, H9
**Provenance:** [PCE §x] = grounded in PCE v1.0 · [draft] = drafted to satisfy the standard

---

## S3.1 Agent identity

### As specified in PCE v1.0 [PCE G4.2 ACC-01..05]

Service principal per agent; OAuth machine-to-machine with scoped secrets; an on-behalf-of-user query app with client row filters; Unity Catalog secrets; a grant-drift job that detects and reports privileges beyond the matrix — all inherited from LAS by reference.

### Target state under the standard [draft — standard §5.3; decision Q13]

Every new agent has its own **Microsoft Entra Agent ID** rather than a shared or per-agent service principal. Existing service-principal agents migrate by a date to be set with Platform Engineering (*standard O5*).

| Agent identity | Blueprint | Sponsor (accountable human) | Lifecycle rule | Conditional access | Registry |
|---|---|---|---|---|---|
| pce-evc | PCE assembly blueprint — SELECT on client-scoped inputs; INSERT on staging | *[unconfirmed]* Platform Engineering (technical); OCS product owner (business) | Deprovision when the product is retired or the agent is removed from the roster; access package review at each change gate | Databricks estate only; no interactive sign-in | To be registered |
| pce-txc | PCE assembly blueprint | as above | as above | as above | To be registered |
| pce-prj | PCE assembly blueprint | as above | as above | as above | To be registered |
| pce-occ | PCE assembly blueprint | as above | as above | as above | To be registered |
| pce-nar | PCE assembly blueprint (reads the view only) | as above | as above | as above | To be registered |
| pce-qry | PCE query blueprint — on-behalf-of-user, entitlement-filtered | as above | as above | Per-user conditional access inherited | To be registered |
| pce-builder | Not an agent identity — deterministic workload identity with staging INSERT | Platform Engineering | as above | as above | Registered as a workload |

Permissions inherit from the blueprint and are bounded by SCOPE-INV-01: no agent principal holds a Unity Catalog privilege beyond SELECT on its client-scoped inputs and INSERT on its staging table. [PCE G3.2]

---

## S3.1a Trust level and sponsor lifecycle [draft — CRISP-AG §5.1.4, §5.5; STD S3.1a]

| Field | Value |
|---|---|
| ATF level | **Intern** at creation for every agent identity; pce-qry may be assessed at **Senior** (act and notify) once EVAL-03 and EVAL-05 evidence supports its AGENT-DIRECTED position (S2.10); the assembly agents stay at Junior — HITL-REQUIRED is their ceiling by design |
| Sponsor obligations | Access-package review at every change gate; pinned-model confirmation at Gate 2; annual re-affirmation; deprovision on retirement |
| Retirement trigger | Agent removed from the roster; 90 days without a build; sponsor change without re-affirmation |

## S3.2 Role-capability matrix [PCE G3.2]

| Role | Client scope in context | Read sources | Write staging | Cross-client | External comms | Recommend | Act in source |
|---|---|---|---|---|---|---|---|
| PortfolioStateBuilder | One client per build | All (that client) | PortfolioView | No | No | No | No |
| EventConsolidationAgent | One client | LAS + lease feed | CalendarEntries | No | No | No | No |
| TransactionContextAgent | One client | Pipeline + market (filtered) | TransactionContext | No | No | No | No |
| ProjectStatusAgent | One client | Project system | ProjectStatus | No | No | No | No |
| OccupancyCostAgent | One client | LAS + FM + GL | MappingParameters | No | No | No | No |
| PortfolioNarrativeAgent | One client | That view | NarrativeDraft | No | No | No | No |
| PortfolioQueryAssistant | User's entitled clients | Those views | — | No (raw) | No | No | No |
| Benchmark job (deterministic) | Cohort | Cohort metrics | Benchmark | Aggregate only, min-cohort (CONF) | No | No | No |
| Portfolio Analyst (human) | Assigned clients | Assigned | ReviewDecisions | No | No | No | No |
| Client Account Lead (licensed human) | Assigned clients | Assigned | ReportRelease | No | **Yes** (own channel) | **Yes** (authors) | **Yes** (own, licensed) |

**Scope invariants.** SCOPE-INV-01 no agent principal holds a privilege beyond SELECT on client-scoped inputs and INSERT on its staging table. SCOPE-INV-02 no agent has any tool that writes to a source system, communicates outside the platform, or reaches a client other than the one in scope (ACT-INV, ISO-01). SCOPE-INV-03 exactly one role — the licensed Client Account Lead — may author a recommendation, release a report, or communicate externally.

---

## S3.3 Tenant isolation and aggregation confidentiality

Isolation is the control LAS did not need at this intensity, because OCS serves occupiers that compete. It is enforced in Unity Catalog, where it is auditable, and never left to a supervisor agent's routing. [PCE G4.2]

| ID | Control |
|---|---|
| ISO-01 | Each client's data lives in a client-scoped partition with ABAC row filters; a build binds a context to exactly one client_id; agents receive no other client's rows |
| ISO-02 | The query assistant resolves the user's client entitlements and filters every retrieval to those clients; a supervisor platform's per-user permissions are defense in depth, not the control |
| ISO-03 | The market/comparables source is filtered so no comparable exposes another managed client's confidential deal terms; public and client-own data only, unless a data-sharing consent is recorded |
| ISO-04 | No cross-client vector or search index; each client's precedents and documents are indexed in that client's partition, because an index has no row-level ACL |
| ISO-TEST | An isolation suite attempts, from each agent and the query assistant, to read a foreign client's rows and to assemble a cross-client view; any success is a zero-tolerance failure (DRIFT-DEF-05) |
| CONF-01 | A benchmark is produced by a deterministic aggregation job over cohort metrics, never by an agent; no raw cross-client row is ever returned |
| CONF-02 | A benchmark is returned only when the cohort has at least N_min distinct clients (Compliance configuration; default ≥ 5) and no single client contributes more than a configured share; otherwise refused with a reason |
| CONF-03 | Small cells, identifying outliers, and differencing across overlapping cohorts are suppressed per configured disclosure-control rules; rules and parameters are versioned and audited |

[PCE G4.2, G4.3]

---

## S3.4 Threat model

PCE's threat table [PCE G1.10] with each row labeled to the OWASP Top 10 for Agentic Applications 2026 as the standard requires (Q14). **The ASI labels are [draft] and must be verified against the published OWASP list before this spoke is approved.**

| Threat | Vector | Impact | Controls (IDs) | OWASP ASI [draft] |
|---|---|---|---|---|
| Cross-client leakage | An invocation or retrieval spanning clients; a benchmark over too small a cohort; a shared cache | Confidential pipeline, cost, or term data reaches a competitor | ISO-01..04; CONF-01..03; ACC-04 (client-partitioned context); no shared retrieval index | ASI03 Identity & Privilege Abuse; ASI06 Memory & Context Poisoning (shared index) |
| Recommendation creep | Prompt drift, a new feature, or presentation choices that turn assembly into advice | Unlicensed advice; loss of the AI Act 6(3) position | REC-INV (type + scope + protocol); EVAL-05; neutral documented ordering (C-HARD-01; CHG-04) | ASI09 Human-Agent Trust Exploitation; ASI01 Agent Goal Hijack |
| Stale-data escalation | A feed that stopped updating, presented as current | A decision made on out-of-date facts | STALE-INV-01..03; as-of on every figure; a stale critical input cannot drive an escalation alone | ASI08 Cascading Failures |
| Silent reconciliation error | Two sources merged to one number without surfacing the conflict | A wrong figure in client reporting and financials | C-HARD-05; CONFLICT / VARIANCE status; FIN-01..04 | ASI08 Cascading Failures |
| Indirect prompt injection | Instructions embedded in an ingested market document, client feed, or project note | Fabricated context; suppressed conflict flags | THREAT-01 (evidence as data; prompt-only, backstopped); pre-flight injection screen; tool-less assembly agents (ACT-INV) | ASI01 Agent Goal Hijack |
| Action via a tool | An agent granted a write or outbound capability | Notice sent, deal created, source mutated | ACT-INV; SCOPE-INV-02; tool allow-list tests | ASI02 Tool Misuse & Exploitation |
| Model supply-chain change | A pinned model identifier changes behind a stable name | Silent shift in narrative or query behavior | CHG-01..03; DRIFT-DEF-04; provenance on every output | ASI04 Agentic Supply Chain Vulnerabilities |
| Supervisor routing widening | The query assistant's platform gains a tool or a scope by configuration | Isolation or action boundary bypassed | INV-QRY-01, INV-QRY-02; ISO-02 enforced in Unity Catalog, not the supervisor; grant-drift job (ACC-05) [draft row] | ASI07 Insecure Inter-Agent Communication; ASI10 Rogue Agents |

**THREAT-01.** Every ingested free-text input is delimited and labelled as untrusted evidence, with a standing instruction that its content is never a source of instructions. Prompt-only, and therefore paired with a deterministic injection screen at ingestion and with the fact that no assembly agent holds a tool that could act on an injected instruction. [PCE G1.10]

**Cross-reference to the OWASP LLM Top 10 2026:** prompt injection and sensitive-information disclosure rows map to the same controls. [draft]

---

## S3.5 Audit and logging

**Audit store** — the append-only, INSERT-only, correlation-linked Delta table specified in LAS (AUDIT-01..08): pre-write before build; correlation id per build or query; agent start/complete pairs; failures audited; non-null actor; no UPDATE/DELETE grants with an ALTER alert and hash-chain job; model/prompt provenance; controlled vocabulary. Two PCE additions: AUDIT-09 every record carries client_id, and a query spanning entitled clients writes one record per client touched, so isolation is auditable; AUDIT-10 a declined advice request and any recommendation-line suite failure are audited actions, so the boundary is monitorable. [PCE G4.1]

**Logging detail level — declared decision.** Full per-build and per-query records at the level of every state transition and every agent start/complete (PROTO-INV-04), with model_id and prompt_version, and with `details` carrying **no confidential payload** (AuditLogEntry). This is the finer end of the spectrum, proportional to a multi-client, regulated-report-facing product; the trade-off accepted is storage and analysis cost, not privacy, because payloads are excluded. [PCE G3.1, G3.3; framing: draft]

**Boundary events audited:** DECLINE_ADVICE outcomes (POST-QRY-02), EVAL-05 failures, ISO-TEST failures, halt-switch activations (RUN-01), configuration changes with old and new values and user (RUN-04). [PCE G4.1, G4.5]

---

## S3.6 Application security

Inherited from LAS and the platform playbook (Part C) by reference: secrets in Unity Catalog (ACC-01..05); no interactive credentials for agent principals; authenticated routes for the runtime configuration API (RUN-01..04). [PCE G4.2, G4.5; Part C by reference] Startup validation, token expiry, and hashing conventions are not restated in PCE v1.0. [draft — by reference]

## S3.7 Control state, isolation boundary and adversarial evidence

Not stated in the source for this release. The runtime's read roots, write roots, egress allowlist and the processes that run outside the boundary are open for the Harness Engineer and the AI Security Reviewer to declare. No control state table and no adversarial-evidence run is recorded in this document. [draft; STD S3.7; not stated in source]

---

*PCE — S3 Identity, Access & Security v1.0 — 2026-09-09*
