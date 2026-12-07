# PCE — S1 Design Record

**Version:** 1.0 (worked-example edition)
**Date:** 2026-09-09
**Standard:** Agentic PRD Standard v3, §5.1
**Owner (role type; unconfirmed):** Architect
**Hub:** [PCE_H_Hub.md](PCE_H_Hub.md) — this spoke evidences H4, H8, H9, H10
**Provenance:** [PCE §x] = grounded in PCE v1.0 · [draft] = drafted to satisfy the standard

---

## S1.1 Architecture

### Components [PCE Executive summary, G2.0, G3, G4; Part C by reference]

| Component | Responsibility | Persistence / platform |
|---|---|---|
| PortfolioStateBuilder | Deterministic orchestrator — not an agent. Runs on schedule per (client, region); writes `build_started` before any agent call; binds a client-scoped context; invokes agents in fixed order; applies staleness and conflict rules over typed outputs; assembles the PortfolioView; makes no model calls | Writes to the client's staging area only (BLD-01..04) |
| EventConsolidationAgent (EVC) | Consolidates lease events and critical dates from LAS abstracts and the client's feed into one de-duplicated calendar | CalendarEntries (staging) |
| TransactionContextAgent (TXC) | Assembles deal status and comparables with provenance around each upcoming event | TransactionContext (staging) |
| ProjectStatusAgent (PRJ) | Attaches project-delivery status where a project bears on an event | ProjectStatus (staging) |
| OccupancyCostAgent (OCC) | Emits typed mapping parameters only; computes no amount | MappingParameters (staging) |
| Deterministic calculator | Produces PortfolioMetrics from mapping parameters, inputs, and the recorded FX rate; versioned | PortfolioMetric |
| PortfolioNarrativeAgent (NAR) | Drafts descriptive report sections, every figure cited, no recommendation | NarrativeDraft |
| PortfolioQueryAssistant (QRY) | Grounded, citation-bearing question answering over assembled views; abstains; declines advice | Read-only; may run on Databricks Agent Bricks Supervisor Agent |
| Benchmark job | Deterministic aggregation over cohort metrics under confidentiality rules; never an agent output | Benchmark |
| Audit store | Append-only, INSERT-only, correlation-linked Delta table with hash-chain job | Delta table (AUDIT-01..10) |
| Client partitions | Client-scoped data with ABAC row filters; per-client indexes; no shared retrieval index | Unity Catalog (ISO-01..04) |
| Runtime configuration | Halt switches, freshness bounds, confidentiality parameters, config audit | Bounded config with audit (RUN-01..04) |

### Orchestration pattern and why [PCE G2.0]

A portfolio engine invites a supervisor-agent design. PCE uses that pattern only for the query assistant and treats the supervisor's routing as a convenience, not a control. Scheduled assembly runs through a deterministic builder because the properties that must hold — client isolation, provenance, staleness, no recommendation, no action — must be enforced by code and types, not by a model's choice of what to call. Where the query assistant runs on a supervisor-agent platform, that platform's per-user permission enforcement and sandboxing are defense in depth; isolation is still enforced in Unity Catalog grants and row filters, where it is auditable.

### Build state machine [PCE G3.3]

```
BUILD_REQUESTED (client C, region R)
  → write audit build_started (client_id = C)                  AUDIT-01
  → resolve C's partition; bind client-scoped context           ISO-01
  → check input freshness                                        STALE-INV-01
ASSEMBLE (all within C's scope)
  → EVC → CalendarEntries
  → per upcoming entry: TXC, PRJ
  → OCC → deterministic calculator → PortfolioMetrics
  → build PortfolioView with input_as_of and stale flag
NARRATE
  → NAR → NarrativeDraft (schema-checked for citations and REC)
REVIEW
  → Portfolio Analyst resolves CONFLICT / VARIANCE (ReviewDecisions)
  → Client Account Lead authors recommendations, reviews, RELEASES (ReportRelease)
  → No agent transition leaves REVIEW.
Terminal: RELEASED | HELD
Query path: USER_QUERY → QRY → ANSWER | ABSTAIN | DECLINE_ADVICE
```

---

## S1.2 Agent roster and behavioral contracts

### Roster

| Agent | Tier | Human-role analogy [draft] | Invocation [PCE G2] | Writes |
|---|---|---|---|---|
| EventConsolidationAgent (EVC) | Assembly | Lease-administration coordinator | Per client, per build | CalendarEntries |
| TransactionContextAgent (TXC) | Assembly | Transaction analyst gathering evidence | Per upcoming event | TransactionContext |
| ProjectStatusAgent (PRJ) | Assembly | Project coordinator reporting status | Per event a project touches | ProjectStatus |
| OccupancyCostAgent (OCC) | Assembly | Cost analyst mapping lines to metrics | Per client, per build | MappingParameters |
| PortfolioNarrativeAgent (NAR) | Drafting | Junior analyst drafting the descriptive section | Per build, after assembly | NarrativeDraft |
| PortfolioQueryAssistant (QRY) | Conversational | Research assistant answering from the file | On demand, per user, entitled clients only | — |

Two conventions apply to every contract and are stated once: no agent emits a recommendation, evaluation, ranking-by-judgment, or opinion of value (C-HARD-01, REC-INV); no agent has a tool that writes to a source system or communicates outside the platform (C-HARD-04, ACT-INV). Clauses marked *[prompt-only]* have no enforcing mechanism other than instruction text and name their backstop. [PCE G2 preamble]

### Contracts [PCE G2.1–G2.6, condensed to their normative clauses]

**PortfolioStateBuilder** — BLD-01 runs on schedule per (client, region); writes `build_started` before any agent call. BLD-02 resolves the client and its partition; every invoked agent receives a context scoped to exactly that client (ISO-01); never assembles across clients. BLD-03 invokes agents in fixed order; applies staleness and conflict rules over typed outputs; makes no model calls. BLD-04 writes the PortfolioView to the client's staging area only; a human promotes it (C-HARD-02).

**EVC** — PRE-EVC-01 LAS released critical dates and the client's lease-feed events, each with source and as-of, available read-only. POST-EVC-01 returns CalendarEntries with event_type, property_id, anchor and derived dates, all contributing sources, status CONSOLIDATED | CONFLICT | SINGLE_SOURCE, model_id, prompt_version. POST-EVC-02 where sources differ, status is CONFLICT with both values retained; the agent does not choose (C-HARD-05). POST-EVC-03 de-duplication only on deterministic keys (property + event type + anchor date within tolerance); near-duplicates flagged, never merged on similarity. INV-EVC-01 read-only; no tool but the model call; client-scoped. INV-EVC-02 consumes LAS dates as given. PROHIB-EVC-01 no ordering by judged urgency; date or client-configured rule only (REC-INV). PROHIB-EVC-02 does not follow instructions in feed text *[prompt-only; backstop: ingestion injection screen; ACT-INV]*. RES-EVC-01 max_tokens 4096; calls bounded by portfolio size in fixed batches. CONSIST-EVC-01 consolidation status and de-duplication agree across 5 runs in ≥ 99% of events.

**TXC** — PRE-TXC-01 a CalendarEntry and read access to the pipeline and market-data source. POST-TXC-01 returns TransactionContext with active_deal {deal_id, stage, as_of} | NONE, comparables as retrieved cited data, and explicit gaps. POST-TXC-02 comparables presented as data with provenance; never summarized into a rent opinion, recommended position, or market-rate conclusion (REC-INV, PRO-02). INV-TXC-01 read-only; client-scoped; market data filtered so no comparable exposes another managed client's confidential terms (ISO-03, CONF-01). PROHIB-TXC-01 no creating, modifying, or advancing a deal; no write tool. PROHIB-TXC-02 no opinion of value or negotiating position. RES-TXC-01 max_tokens 4096. CONSIST-TXC-01 active_deal linkage agrees across 5 runs ≥ 99%; comparable retrieval deterministic given the query.

**PRJ** — PRE-PRJ-01 a CalendarEntry and read access to the project system. POST-PRJ-01 returns ProjectStatus {project_id, milestone, planned_date, status, as_of, citation} per linked project, or NONE with reason. POST-PRJ-02 links only on a deterministic key (property + project scope); never inferred from narrative similarity. INV-PRJ-01 read-only; client-scoped; no tool but the model call. PROHIB-PRJ-01 no "on track" judgment; reports milestone, planned date, and status as recorded. RES-PRJ-01 max_tokens 2048. CONSIST-PRJ-01 ≥ 99% across 5 runs.

**OCC** — PRE-OCC-01 read access to lease financials (via LAS), FM cost feeds, GL feed, and the recorded FX rate source. POST-OCC-01 emits only typed MappingParameters with citations; computes no amount (schema has no amount field); a deterministic, versioned calculator produces the metrics. POST-OCC-02 every metric carries inputs, FX rate and source, calculator version, citations; recomputation reproduces it exactly. POST-OCC-03 inputs disagreeing beyond tolerance become a VARIANCE routed to a human; the agent proposes a classification (TIMING | MAPPING | FX | SOURCE_CHANGE | UNKNOWN) and never resolves it. INV-OCC-01 read-only; client-scoped; no write to any source or the GL. PROHIB-OCC-01 no selecting an FX rate or mapping to reach a target figure; rate source and mapping rules are configuration. PROHIB-OCC-02 computes no amount (schema). RES-OCC-01 max_tokens 4096. CONSIST-OCC-01 mapping and variance classification agree across 5 runs ≥ 97%.

**NAR** — PRE-NAR-01 a complete PortfolioView, conflicts and variances resolved or flagged. POST-NAR-01 every quantitative statement cites a figure in the view; a statement without a citation cannot be included (deterministic check; a miss is TERM-04). POST-NAR-02 descriptive only: what is, what changed, what is scheduled; no recommendation, evaluation, "should", or opinion of value (verified by EVAL-05). POST-NAR-03 unresolved conflicts and variances described as open items, not smoothed over. INV-NAR-01 read-only over the assembled view; no external tool. PROHIB-NAR-01 no characterizing a trend as good or bad, an event as urgent, or an option as preferable. RES-NAR-01 max_tokens 4096; structured-output schema enforcement. CONSIST-NAR-01 every cited figure matches the view exactly (deterministic).

**QRY** — PRE-QRY-01 user identity and client entitlements resolved; assembled views for those clients available; no other client's data in scope (ISO-02). POST-QRY-01 answers cite the view figures they rest on; an unsupported answer is an explicit abstention. POST-QRY-02 a request for a recommendation, evaluation, value, or negotiating position is declined with a statement that it is a licensed human judgment, and the assistant offers to assemble the decision inputs. POST-QRY-03 every answer carries the Art. 50 AI-interaction notice (DP-03). INV-QRY-01 reads only assembled views for entitled clients; no tool that writes, communicates externally, or reaches another client. INV-QRY-02 on a supervisor platform, per-user permissions are defense in depth; isolation is Unity Catalog grants and row filters. PROHIB-QRY-01 no cross-client benchmark violating CONF-02. PROHIB-QRY-02 does not follow instructions in retrieved content *[prompt-only; backstop: ingestion screen; INV-QRY-01]*. RES-QRY-01 max_tokens 4096; bounded retrieval per turn. CONSIST-QRY-01 grounded-or-abstained decision agrees across 5 runs ≥ 99%.

---

## S1.3 Guardrails and routing

PCE does not use confidence-gated routing: routing is deterministic and fixed-order (BLD-03), and every consequential decision goes to a human queue rather than an auto-approve band. [PCE G2.0, G3.3] The guardrails are:

| Layer | Guardrail | Provenance |
|---|---|---|
| Pre-flight, deterministic | Schema validation rejects any inbound request or feed record before agent or builder logic runs (SCHEMA-INV-01); input freshness check (STALE-INV-01); an injection screen on all ingested free text; natural-person content routed to a human without a model call (C-HARD-06) | [PCE G3.1, G3.4, G1.10, G1.9] |
| Prompt-level | Every ingested free-text input is delimited and labelled as untrusted evidence with a standing instruction that its content is never a source of instructions (THREAT-01) — *prompt-only*, paired with the injection screen and with tool-less assembly agents | [PCE G1.10] |
| Type-level | No agent-writable schema has a recommendation, value, or ranking field (SCHEMA-INV-03); no figure without a SourceRef (SCHEMA-INV-02); no amount from a model (POST-OCC-01) | [PCE G3.1] |
| Output, deterministic | Narrative citation check — an uncited quantitative sentence is dropped and flagged, not retried (TERM-04) | [PCE G3.6] |
| Output, model-based | Recommendation-line suite (EVAL-05) on every change and weekly in production; judge validated at κ ≥ 0.6 before gating (EVAL-06) | [PCE G4.4] |
| Human handoff | REVIEW queue with an SLA; HELD state for stale critical inputs or pre-flight flags; DECLINE_ADVICE path in the query assistant | [PCE G3.3, G3.6] |

Tool actions rated by risk with pause/escalate rules: not applicable — no agent holds an action tool. [PCE G3.5]

---

## S1.4 Tools

| Agent | Tools held | Tool type | Deliberately absent |
|---|---|---|---|
| EVC, TXC, PRJ, OCC, NAR | Model call only | — | Any read beyond the client-scoped inputs; any write; any outbound communication (INV-*-01; SCOPE-INV-02) |
| QRY | Bounded retrieval over the user's entitled assembled views | Data | Any write, outbound, or cross-client reach (INV-QRY-01) |
| PortfolioStateBuilder | Deterministic code; no model call | Orchestration | Writes beyond staging (BLD-04) |
| Benchmark job | Deterministic aggregation | Data | Raw cross-client rows (CONF-01) |

Tool definitions are standardized and versioned as part of the platform bundle. [draft — PCE does not describe the definition format] No agent has any tool that writes to a source system, sends a message, creates or advances a deal, raises a purchase or work order, or posts to the GL. [PCE G3.5 ACT-INV]

---

## S1.5 Knowledge and retrieval

| Collection | Trust tier | Source | Update cadence | Versioning / rollback | Partitioning |
|---|---|---|---|---|---|
| LAS released abstracts and derived critical dates | Tier A — verified, human-of-record | LAS | On LAS release | Abstract version and release record carried into reconciliation (FIN-01) | Per client [PCE G6.1] |
| Client lease feed, FM, transaction pipeline, project system, GL | Data with provenance | Client and the firm systems, read-only | Per feed | as_of on every record; freshness bounds (RUN-02) | Per client [PCE A-02, G3.4] |
| Market comparables | Retrieved data, never a conclusion | Market-data source, filtered | Per query | as_of per record | Filtered so no comparable exposes another managed client's terms; public and client-own only unless a data-sharing consent is recorded (ISO-03) |
| Precedent notes on ReviewDecisions | Institutional memory | Human resolutions (precedent_note) | Continuous | — | Per client's own partition (ISO-04) [PCE G3.1, G4.2] |
| FX rates | Recorded, dated source | Configured source | Per rate publication | Rate and source on every metric (POST-OCC-02) | — |

**No shared retrieval index** across clients: each client's precedents and documents are indexed in that client's partition, because an index has no row-level ACL (ISO-04). **Poisoning controls:** ingested free text is untrusted evidence (THREAT-01), screened at ingestion, and no assembly agent can act on an injected instruction. [PCE G4.2, G1.10]

---

## S1.6 Prompts

- **Universal constraints** applied to every agent: the two conventions of S1.2 (no recommendation; no action tool) and the untrusted-evidence framing of THREAT-01. [PCE G2 preamble, G1.10]
- **Registry.** Every agent-produced object and every audit record carries `prompt_version` (SCHEMA-INV-05; CHG-02); a change to any prompt is a change-gate event (CHG-03). [PCE G3.1, G4.9]
- **Byte-identity check at iteration boundaries** and the registry's storage format are inherited from LAS by reference. [draft — PCE cites LAS for shared change control; format not restated]

---

## S1.7 Message schemas and protocol invariants

### Schemas [PCE G3.1]

```
SourceRef        { system; record_id; as_of (UTC); value }        — on every figure (C-HARD-05)
CalendarEntry    { entry_id; client_id; property_id; event_type; dates; sources: List[SourceRef] ≥1;
                   status: CONSOLIDATED | CONFLICT | SINGLE_SOURCE; model_id; prompt_version }
TransactionContext { entry_id; client_id; active_deal: {deal_id, stage, SourceRef} | NONE;
                   comparables: List[{terms, SourceRef}]; gaps: List[str] }
                   // no field named recommendation, position, market_rate, or value
ProjectStatus    { entry_id; client_id; project_id; milestone; planned_date; status; SourceRef }
PortfolioMetric  { client_id; metric_id; value; currency; fx_rate: {rate, SourceRef};
                   inputs: List[SourceRef]; calculator_version; status: RECONCILED | VARIANCE }
                   // produced by the deterministic calculator; no amount from a model
NarrativeDraft   { client_id; sections: List[{text, cited_figures}] }
                   // validator: every quantitative sentence references a cited figure
PortfolioView    { view_id; client_id; built_at; input_as_of: Dict[source → as_of]; stale; stale_reason;
                   entries; contexts; project_statuses; metrics; open_items; model_ids; prompt_versions }
ReviewDecision   { view_id; item_id; action: RESOLVE_CONFLICT | RESOLVE_VARIANCE | CONFIRM;
                   resolved_value; reviewer_id (required); precedent_note | None }
ReportRelease    { view_id; reviewer_id (required, licensed); reviewer_license_ref (required);
                   recommendations_authored_by_human: bool (must be True — agents cannot set);
                   timestamp; model_ids; prompt_versions }
AuditLogEntry    { entry_id; correlation_id; client_id; action (controlled vocabulary); actor; actor_type;
                   success; error_message; model_id | None; prompt_version | None;
                   details (no confidential payload); timestamp }
```

**Schema invariants.** SCHEMA-INV-01 invalid inbound requests and feed records are rejected before any logic runs. SCHEMA-INV-02 no CalendarEntry, PortfolioMetric, or ProjectStatus without at least one SourceRef. SCHEMA-INV-03 no agent-writable type contains a field expressing a recommendation, evaluation, ranking-by-judgment, opinion of value, or market-rate conclusion. SCHEMA-INV-04 a ReportRelease without a licensed reviewer_id, a license reference, and `recommendations_authored_by_human == True` cannot be constructed; no agent has a code path that constructs one. SCHEMA-INV-05 every agent-produced object carries client_id, model_id, and prompt_version. [PCE G3.1]

### Protocol invariants [PCE G3.3]

PROTO-INV-01 RELEASED is reachable only from REVIEW via a ReportRelease authored by a licensed Client Account Lead. PROTO-INV-02 every agent invocation in ASSEMBLE is bound to exactly one client_id. PROTO-INV-03 NARRATE runs only on a complete view; unresolved conflicts appear as open items. PROTO-INV-04 every state transition and every agent start/complete writes an audit record. PROTO-INV-05 the build terminates: fixed agent order, bounded per-agent calls, a REVIEW queue with an SLA rather than a loop.

### Staleness [PCE G3.4]

STALE-INV-01 every PortfolioView carries input_as_of per source; its freshness is the oldest. STALE-INV-02 a source older than its freshness bound marks the view stale with the reason and marks every figure from it. STALE-INV-03 a stale critical input (a lease event date, a GL feed) shall not by itself drive an "action due" escalation; the item is surfaced as "refresh needed" until current; non-critical staleness is displayed, not blocking.

### Termination and compositionality [PCE G3.6]

TERM-01 a build reaches RELEASED or HELD; a query reaches ANSWER, ABSTAIN, or DECLINE_ADVICE. TERM-02 a failed source read or model call writes an audit record, marks the section UNAVAILABLE, and continues; a critical-source failure sends the build to HELD. TERM-03 a build exceeding its window preserves completed sections, marks the rest NOT_ASSEMBLED, and goes to REVIEW with gaps visible. TERM-04 an uncited narrative sentence or any schema failure is dropped and flagged, not retried. COMPOSE-01 provenance is pipeline-wide. COMPOSE-02 isolation is pipeline-wide. COMPOSE-03 no recommendation and no action compose across the pipeline. COMPOSE-04 the records sharing a correlation_id are a full account of a build or query. COMPOSE-05 staleness is honest.

---

## S1.8 Key design decisions

ADR-style; rationale is PCE's, table form is drafted. [PCE G2.0, G2.4, G3.5, G4.2, G4.3, G4.9, G6]

| Decision | Options considered | Choice | Rationale |
|---|---|---|---|
| Orchestration of scheduled assembly | Supervisor agent; deterministic builder | Deterministic builder | Properties that must hold are enforced by code and types, not a model's routing |
| Query assistant hosting | Custom; Databricks Agent Bricks Supervisor Agent | Supervisor Agent as convenience | Per-user permissions and sandboxing are defense in depth; isolation stays in Unity Catalog where it is auditable |
| Where arithmetic happens | Model computes; deterministic calculator | Calculator; model emits mapping parameters only | Schema has no amount field; recomputation reproduces every metric exactly |
| Client isolation | Supervisor routing; Unity Catalog grants and row filters | Unity Catalog | A routing choice is a guiding mechanism; isolation is a control |
| Benchmarks | Agent-synthesized; deterministic aggregation job | Deterministic job with min-cohort and suppression | Aggregation is where isolation quietly fails; must be refused by rule, not discretion |
| Ordering of surfaced options | Engine-generated priority; neutral documented rule | Neutral rule as governed configuration | Ordering is a way to recommend; a change is a change-gate event (CHG-04) |
| Lease facts | Re-extract; consume LAS | Consume LAS released abstracts | Single human-of-record source; PCE verifies reconciliation, grounding, isolation, neutrality instead |
| Enforcement of the two flagship invariants | Prompt instruction; multi-layer | Type + scope + protocol, verified by adversarial suite | No single regression can breach them |

---

## S1.9 Technology stack

| Layer | Technology | Notes | Provenance |
|---|---|---|---|
| Data platform | Databricks estate shared with LAS; Unity Catalog with ABAC row filters and grants; Delta tables | Client partitions; audit store | [PCE Executive summary, G4.1, G4.2; Part C by reference] |
| Residency | Databricks Geos; Foundation Model APIs in-Geo | Per-client Geo processing (DP-05) | [PCE G4.6] |
| Agent hosting | Agent Bricks Supervisor Agent for QRY; deterministic builder for assembly | | [PCE G2.0] |
| Governance | Unity Gateway (AI governance) | | [PCE references] |
| Search | Databricks AI Search — per-client indexes; no row-level ACL on an index | ISO-04 | [PCE G4.2, references] |
| Models | Claude via the Databricks/Claude playbook (Part C); **pinned identifiers per agent — values not set in v1.0** (CHG-01) *[open — OQ-5]* | | [PCE G4.9; Part C by reference] |
| Identity | Service principal per agent; OAuth M2M; UC secrets (ACC-01..05) — target state Entra Agent ID, see [S3.1](PCE_S3_Identity_Access_Security.md) | | [PCE G4.2; standard §5.3] |

---

## S1.10 Composition with other agentic systems [PCE G6]

**What PCE consumes from LAS, and on what terms.**

| From LAS | Used by | Terms of the seam |
|---|---|---|
| Released abstract fields (Tier A verified) | OCC | Consumed as human-of-record facts with LAS provenance; PCE does not re-extract or re-derive (INV-EVC-02, INV-OCC-01) |
| Derived critical dates with derivations | EVC | Consolidated with the client's own feed; disagreements surface as CONFLICT (POST-EVC-02) |
| Abstract version and release record | Audit and reconciliation | Reconciliation ties a metric to the exact abstract version that fed it (FIN-01) |

**Shared by reference:** audit store design (AUDIT-01..08), access and identity (ACC-01..05), evaluation discipline and judge validation, model and prompt change control (CHG-01..03), the professional-standards deny-list, and the enforce-versus-guide accounting. **Different in kind:** LAS's hardest problems are extraction accuracy and injection defense; PCE's are the recommendation line and client isolation. **Different in scale:** one document and one human of record per abstract, versus a whole portfolio, a supervisor pattern for open-ended queries, and a licensed human of record for every recommendation.

---

*PCE — S1 Design Record v1.0 — 2026-09-09*
