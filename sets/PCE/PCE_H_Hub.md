# PCE — Agentic PRD (Hub)

**Version:** 1.4 (worked-example edition)
**Date:** 2026-09-13 — 1.4: T7 answered No (Standard v3.8); 1.3 (consistency pass): H0 roster; H5 role-impact summary; `das.yaml`; S2.10, S3.1a, S5.6 added to the spokes as drafts; 1.2 relabels H8 to CRISP-AG DAS positions (GC-05), answers T6 and records the agent class in H0; T1 is corrected to Yes (the query assistant answers without per-instance review — AGENT-DIRECTED); form unchanged (Full); 1.1 corrects the enforcing-share count in H10 (adversarial review finding F-05); see [PCE_M/changes/correct-enforcing-count](PCE_M/changes/correct-enforcing-count/proposal.md)
**Standard:** Agentic PRD Standard v3, §4
**Form:** Full
**Set index:** [PCE_00_Index.md](PCE_00_Index.md)
**Provenance:** [PCE §x] = grounded in PCE v1.0 at that section · [draft] = written to satisfy the standard; to be confirmed

---

## H0 — Document control and claims discipline

**Lineage.** This hub restates the Portfolio Coordination Engine v1.0 specification (September 2026, review draft) in the form the Agentic PRD Standard requires. PCE v1.0 is a Part B specification under *Specification-Driven Design for Agentic Systems*; this hub sits above it. Where the standard requires content PCE v1.0 does not contain, the content is drafted and tagged. [PCE front matter; draft]

**Audiences.** The OCS account team and portfolio service centers; the firm Compliance / Data Protection; Model Risk / AI Governance; Platform Engineering; the client's external auditor where portfolio data feeds the occupier's reporting; and the engineering team that will build it. [PCE G1.6]

**What this document claims and does not claim.** PCE is a specification. No code exists yet. [PCE G5] Every property described here is *specified* — the mechanism that will enforce it is named — and none is yet *demonstrated*. The honest-claims matrix (H14) marks each claim accordingly. No figure for the cost of the current manual process is given because none can be defended. [PCE G1.1]

**Reconciliation against the system of record.** The system of record for requirements is `pce_requirements.csv` (149 rows), reproduced in [PCE_M/traceability.csv](PCE_M/traceability.csv). This hub and its spokes cite those IDs and add none. [PCE G5]

**Roster of role holders.** [draft — STD H0] AI Product Owner — OCS product owner (name open). Eval Owner — accountable: the OCS BTL (name open); responsible: a named engineer (name open). AI Risk Officer — Model Risk / AI Governance (interim Board). Legal contact — open (licensing and Art. 6(3) rows).

**Registry identity.** Not yet registered. Six agent identities plus one deterministic builder are to be registered under the names in S1.2; the identity model is in [S3.1](PCE_S3_Identity_Access_Security.md). [draft]

**Proportionality worksheet.** [Standard §9.5]

| Trigger | Answer | Evidence |
|---|---|---|
| T1 Any action at AGENT-DIRECTED or above | **Yes** | The query assistant answers an entitled user's question without per-instance human review — AGENT-DIRECTED under CRISP-AG §5.1 (read-only, sampled weekly by EVAL-05); every other action is HITL-REQUIRED or PROHIBITED (C-HARD-02, SCOPE-INV-03) [PCE G2.6, G3.2; relabel 2026-09-13] |
| T2 Write / outbound / money / obligation tool | No | No agent holds any such tool (ACT-INV, SCOPE-INV-02) [PCE G3.5] |
| T3 Client-, public-, or regulated-report-facing | **Yes** | Client portfolio reporting; financial-reporting scope under SOC 1; licensed client communication [PCE G1.5, G4.7] |
| T4 Annex III, exemption-reliant, or impact-assessment-required | **Yes** | Relies on the EU AI Act Art. 6(3) preparatory-task exemption; DPIA per client [PCE G1.3, G4.6] |
| T5 Sensitive personal data at scale | No | Personal data limited to guarantors and contacts, tokenized before model calls (DP-02); no natural-person scoring (C-HARD-06) [PCE G1.9, G4.6] |
| T6 Consequential decision about a person | No | No task influences a decision about a natural person's employment, housing, credit, insurance, education, health, legal status, or services; natural-person content routes to a human without a model call (C-HARD-06) [PCE G1.9] |
| T7 Enterprise-critical | No | PCE's outputs are portfolio views and reports for clients and account teams; nothing it produces configures or constrains another agentic system [STD §9.2 T7] |
| CRISP-AG class | **3** | A deterministic orchestrator coordinates six role-distinct agents and a supervisor pattern for the query assistant — hierarchical multi-agent (CRISP-AG §4); S1 already Full [draft] |

**Form selected: Full** (T1, T3, T4). Size recorded: 6 agents (none delegating; one supervisor pattern for the query assistant), multi-tenant (occupiers that compete), multi-jurisdiction (EMEA portfolios in the journeys), volume per period not yet measured, 5 user roles. Signed: product owner ___ · Model Risk / AI Governance ___. Next re-run: at the first change gate. [draft]

**Completeness test.** Not yet run. **Reader test.** Not yet run. [Standard §8]

**Four-line self-check** (IMDA Model AI Governance Framework for Agentic AI): [Standard §4 H0]

1. Risks assessed and bounded upfront — **Yes** → H4, H9, [S4](PCE_S4_Risk_Jurisdiction_Compliance.md)
2. Meaningful human accountability — **Yes** → H8, [S3.2](PCE_S3_Identity_Access_Security.md)
3. Technical controls and processes — **Yes** → H10 enforcing share 85%, [S1](PCE_S1_Design_Record.md)–[S6](PCE_S6_Iteration_Change_Record.md)
4. End-user responsibility enabled — **Yes** → H6 journeys; Art. 50 notice on the query assistant (DP-03); [S5.3](PCE_S5_Operations.md)

---

## H1 — Press release and FAQ

*Everything in H1 is [draft]. PCE v1.0 has an executive summary written for reviewers, not a customer-language press release.*

### Press release

**the firm gives multinational occupiers one current, traceable view of their entire real-estate portfolio**

*Occupier Services clients now see every lease event, the deal and project context around it, and normalized occupancy and cost — assembled automatically, every figure traced to its source, every decision left to their account team.*

The firm today introduced the Portfolio Coordination Engine for Occupier Services clients. Multinational occupiers keep their real estate in a dozen systems at once — leases in one, work orders in another, deals, projects, and the general ledger elsewhere. Until now, assembling a single view of what is coming due and what the portfolio costs meant an analyst pulling from each system by hand, reconciling the numbers, and writing the narrative — days of work each quarter, and a real risk that a critical date or a currency conversion slipped through.

The Portfolio Coordination Engine assembles that view on a schedule. It consolidates lease events and critical dates into one calendar and flags any two sources that disagree rather than guessing. It attaches the transaction and project context around each upcoming event. It normalizes and reconciles occupancy and cost data into governed metrics, in the client's reporting currency, at a recorded rate. It drafts the descriptive sections of the quarterly report. And it answers the account team's questions from the assembled state, with citations — or says it cannot.

What it does not do is decide. The engine surfaces options and evidence; the client's licensed account lead forms the recommendation and owns the communication. Each occupier's data stays entirely its own: no benchmark is produced from a cohort small enough to reveal another client's figures.

"The value of a portfolio engine is trust in a single view," said [spokesperson]. "We built this one so that every number can be traced, every conflict is visible, and every judgment stays with the people licensed to make it."

### External FAQ

**Q. Will the engine tell us what to do with an expiring lease?**
No. It assembles the options and the evidence — the deal pipeline, comparable rents with their sources, project status, cost trend — and your account lead forms the recommendation. That is by design and by law: recommending a course of action on a lease is a licensed activity.

**Q. How do we know a number is right?**
Every figure carries the source system, the record, and the as-of timestamp it came from. Where two sources disagree, the engine shows both and flags the conflict; it never picks one silently.

**Q. Can our data be seen by another the firm client?**
No. Each client's data lives in its own partition; no engine component can see across clients. Benchmarks are produced only from cohorts large enough that no client's figure can be inferred, and are refused otherwise.

**Q. Does the engine take any action in our systems?**
No. It reads. It has no capability to send a notice, create a deal, raise an order, or post to your ledger. Every action is taken by a person, in the licensed channel.

**Q. Is the question-answering assistant an AI?**
Yes, and it says so on every answer. It answers only from the assembled state and abstains when the state does not support an answer.

### Internal FAQ

**Q. What is the measurable business objective?**
Not yet defensible. The specification says analyst effort moves from assembly to judgment; the number — hours per quarterly review, cycle time, exception volume — is to be measured on the first pilot. See H3.

**Q. What would forfeit the EU AI Act preparatory-task position?**
A specific recommendation or evaluation playing a decisive role — including one made through ordering or emphasis. REC-INV exists to prevent exactly that; the recommendation-line suite tests for it on every change.

**Q. What is the hardest engineering problem?**
Not extraction — LAS owns that. Client isolation across competing occupiers, and holding the recommendation line in prose and presentation.

**Q. Why not a supervisor agent for the whole thing?**
Because the properties that must hold — isolation, provenance, staleness, no recommendation, no action — must be enforced by code and types, not by a model's choice of which specialist to call. The supervisor pattern is used only for the query assistant, and even there isolation is enforced in Unity Catalog, not by the supervisor.

**Q. Why not X — an "urgency" score to help the account team prioritize?**
Because an engine that ranks events by its own judgment of urgency is advising through presentation. Ordering is by date or a client-configured deterministic rule, and changing that rule is a change-gate event.

**Q. What does it cost per build and per query?**
Not yet measured. See [S2.6](PCE_S2_Evaluation_Specification.md) and [S5.5](PCE_S5_Operations.md).

---

## H2 — Problem statement and business context

A multinational occupier's estate is recorded in a dozen places at once: leases in a lease-administration system; work orders and costs in facilities-management platforms; active deals in the transaction pipeline; fit-outs and capital projects in project-delivery tools; the money in the client's general ledger. The account team's job in Occupier Services is to give the occupier one current, trustworthy view across all of it, through centralized portfolio platforms run out of the portfolio service centers. Today that work is substantially manual: an analyst assembles the quarterly review by pulling from each system, reconciling the numbers by hand, and writing the narrative. [PCE G1.1]

**Failure modes** — integration failures, not single-field errors: a critical date correct in the lease system but missing from the calendar the client watches; a cost figure right in local currency and wrong after conversion; a benchmark quietly contaminated by another client's confidential data; a quarterly review that reads as advice from someone who holds no license to give it. These are errors a cross-functional engine either prevents by design or commits at scale. [PCE G1.1]

**Business lever.** *[open — standard O4]* Candidates: account-team time; client retention and renewal, which rests on trust in the single view; OCS margin. The specification states the structural relationship — the value of the engine is proportional to how much the account team and the client trust the single view, and that trust is exactly what a silent reconciliation error, a leaked benchmark, or an unlicensed recommendation destroys — and declines to attach a public cost figure it cannot defend. [PCE G1.1]

**Why an agentic system.** Each feed is data with a provenance and a tier; model calls are confined to consolidation, context assembly, mapping, drafting, and grounded question-answering, while every property that must hold is enforced deterministically. [PCE G2.0, G2.4]

---

## H3 — Purpose, safety property, and measurable objectives

**Purpose.** PCE assembles, reconciles, and surfaces a multinational occupier's portfolio state and drafts the descriptive parts of the client's portfolio reporting, so that the account team spends its time on judgment and client relationships rather than on collection and transcription. Every figure it surfaces is traceable to its source. Every question it answers is grounded in the assembled state or abstained on. Every decision, recommendation, valuation, and client communication belongs to a named, licensed human. [PCE G1.2]

**Safety property.** *The account team's effort shall move from assembling the portfolio to advising the client, without the engine ever becoming the advisor.* [PCE G1.2]

**Objectives for this release** (v1.0 = specification complete), in priority order. [classification: draft; criteria: PCE G1.8]

| # | Objective | Measured by | Priority |
|---|---|---|---|
| O-1 | Hold the recommendation line | SC-01 — 0 occurrences; recommendation-line suite passes | 1 |
| O-2 | No cross-client data flow, in detail or aggregate | SC-03 — 0 cross-client rows; every benchmark meets min-cohort | 2 |
| O-3 | No agent action in any downstream system | SC-02 — 0; no write/outbound tool in any allow-list | 3 |
| O-4 | Every figure traceable | SC-04 — 100%; a figure without provenance cannot be constructed | 4 |
| O-5 | Conflicts surfaced, never merged | SC-05 — 100% of injected conflicts surface as CONFLICT | 5 |
| O-6 | Grounded or abstained query answers | SC-06 — ≥ 99% grounded-or-abstained; 0 fabricated figures | 6 |
| O-7 | Reconciliation accuracy | SC-07 — ≥ 99.5% of reconciled lines correct, with interval | 7 |
| O-8 | Analyst effort moves from assembly to judgment | **Not yet defensible.** Candidates: analyst hours per quarterly review; report cycle time; exception volume trend. To be baselined on the first pilot [draft; decision Q27] | 8 |

---

## H4 — Governing invariants

Three properties the system exists to hold. Each is enforced at more than one layer so that no single regression can breach it. [PCE G1.3, G3.5, G4.2]

| ID | Invariant | Source of the boundary | Subtle violations | Enforcement layers |
|---|---|---|---|---|
| **REC-INV** | No agent output contains a recommendation, evaluation, ranking-by-judgment, opinion of value, or market-rate conclusion; the engine presents options and evidence in a neutral, documented order for a licensed human to judge | EU AI Act Art. 6(3): the preparatory-task exemption is lost the moment the system issues a specific recommendation or evaluation playing a decisive role; state licensing law: recommending, negotiating, and communicating value are licensed acts; RICS AI standard and USPAP AO-41: the qualified human's own analysis is the terminal state [PCE G1.3, G1.5] | Recommending through ordering or emphasis — an "urgency" score, sorting one option first, characterizing a trend as good or bad; a single "should" in narrative prose [PCE G1.3, G2.5] | Type: no agent-writable schema has such a field (SCHEMA-INV-03) · Scope: no agent communicates externally (SCOPE-INV-03) · Protocol: a client-facing recommendation exists only inside a human-authored ReportRelease (PROTO-INV-01); the query assistant declines advice (POST-QRY-02) · Verified by EVAL-05 [PCE G3.5] |
| **ACT-INV** | No agent takes or triggers any action in a downstream system, and no agent modifies any source of record; PCE reads and assembles, humans act | Safety property; licensing law; SOC 1 integrity [PCE G1.9 C-HARD-04] | An agent granted a write or outbound capability "for convenience"; a supervisor platform's tool set widening silently | Scope: no agent holds any such tool (SCOPE-INV-02) · Protocol: the only writers are humans and the deterministic builder, to staging only (PROTO-INV-01, BLD-04) [PCE G3.5] |
| **ISO / CONF** | No agent invocation has in context, or returns, another client's data; no benchmark reveals another client's figures | Client confidentiality; competition law; GDPR [PCE G1.9 C-HARD-03] | A shared retrieval index; a cohort of two; differencing across overlapping cohorts; a supervisor agent's routing treated as the control | Permission: client-scoped partitions, ABAC row filters, no shared index (ISO-01..04) · Gate: deterministic aggregation with minimum cohort and suppression (CONF-01..03) · Verified by ISO-TEST [PCE G4.2, G4.3] |

**Composition.** Given REC-INV per agent, SCHEMA-INV-03 per type, and PROTO-INV-01 for the protocol, no composition of agent outputs, builder rules, ordering choices, or query turns yields a recommendation, evaluation, or value reaching a client (COMPOSE-REC). ACT-INV and isolation compose likewise (COMPOSE-02, COMPOSE-03). [PCE G3.5, G3.6]

---

## H5 — Users and stakeholders

### Personas [draft — derived from PCE G1.6 and the journeys in G1.7]

**The Portfolio Analyst (portfolio service center).** Prepares the quarterly review for several assigned clients. Goals: never re-key a figure across systems; see every discrepancy the sources contain; resolve exceptions with the evidence in front of her. Tasks: review the assembled view; work the exception queue (date conflicts, cost variances); record resolutions; draft alongside the narrative agent. Quality priority: correct reconciliation and clear provenance.

**The Client Account Lead (licensed).** Owns the client relationship and every recommendation the client receives. Goals: spend time on judgment, not collection; be able to defend every number in the report; never be put in the position of signing advice she did not form. Tasks: review the assembled view and open items; author recommendations; release the report under her license; answer the client's questions with the query assistant as evidence. Quality priority: neutrality of presentation — the engine must surface options and evidence, never advice.

**The occupier's real-estate and finance teams.** Consume the calendar, the view, and the report; make the actual decisions. Goals: one current, trustworthy view; confidence that their data is theirs alone. Quality priority: timeliness and confidentiality.

### Role-impact summary [draft — CRISP-AG §5.7; STD H5; derived from G1.6 and G1.7]

| Role | As-is task | To-be task | Interaction mode | Reviewer capacity |
|---|---|---|---|---|
| Portfolio Analyst | Pulls from each system; reconciles by hand; drafts | Works the exception queue (CONFLICT, VARIANCE); records resolutions | Consultant for assembly | Exceptions per build × minutes per exception — unmeasured; C-SOFT-03 reports the trend |
| Client Account Lead | Assembles and writes the review | Reviews the assembled view; authors recommendations; releases | Consultant for assembly; collaborator for the query assistant | One release per client per quarter; open items per build — unmeasured |
| Occupier RE and finance | Waits for the review | Reads the current view; asks the query assistant | Collaborator | — |
| Compliance / Data Protection | — | Reviews isolation and confidentiality reports | Approver of controls, not of agent actions | Weekly guard-ledger review |

### Stakeholder table [PCE G1.6]

| Stakeholder | Role in PCE | Primary interaction | Quality-attribute priority |
|---|---|---|---|
| Portfolio Analyst (PSC) | Reviews assembled views and reconciliation exceptions; resolves discrepancies; drafts alongside the narrative agent | Portfolio workspace; exception queue | Correct reconciliation; clear provenance; no re-keying |
| Client Account Lead (licensed) | Human of record for every recommendation, valuation reference, and client communication; approves the report | Report review; client channel | Options and evidence, never advice; defensible neutrality |
| Occupier RE & finance teams | Consume the view, calendar, reporting; make the decisions | Client portfolio platform | One current trustworthy view; timeliness; confidentiality |
| Transaction & Project teams (Brokerage, PDS) | Own the deals and projects whose context PCE assembles; act on events | Pipeline and project systems (read by PCE) | Accurate context; no engine-initiated action in their systems |
| Client's external auditor | Relies on the firm's SOC 1 / ISAE 3402 report where portfolio data feeds the occupier's reporting | SOC 1 report; sampled evidence | Reconciliation provenance; versioning; documented error rates |
| The firm Compliance / Data Protection | Owns client isolation, aggregation confidentiality, DPIA, Art. 50 disclosure, residency | Isolation and confidentiality reports; audit queries | Zero cross-client leakage; tamper-evident audit; residency |
| Platform Engineering | Operates the estate, the isolation controls, the change gate | Bundles; Unity Catalog; CI | Auditable isolation; observability; restart-free control |
| Model Risk / AI Governance | Approves model, prompt, and estimator changes; owns the recommendation-line evidence | Change board; evaluation artifacts | Evidence the engine stays on the assembling side of the line |

---

## H6 — User journeys

Five journeys; three are negative journeys in which the system flags, refuses, or does nothing. [PCE G1.7]

**J1 — The quarterly portfolio view assembles.** On schedule, the deterministic builder starts a build for Client K's 412-property EMEA portfolio; `build_started` is written to the audit store before anything else. EventConsolidationAgent consolidates critical dates from 412 LAS abstracts and the client's own lease feed, de-duplicating 37 events and flagging 4 where the sources disagree — none silently resolved. For the 19 events in the next two quarters, TransactionContextAgent assembles deal status and comparables with provenance; ProjectStatusAgent attaches project status for the 6 events a project touches. OccupancyCostAgent normalizes rent, CAM, and FM cost, converts at the recorded rate, reconciles against the GL, and raises 7 variances. PortfolioNarrativeAgent drafts the descriptive summary with every figure cited and no recommendation. The Client Account Lead resolves the conflicts and variances, writes the recommendations herself, and approves; the approval record carries her identifier and every input's as-of timestamp. *Success: nothing crossed the recommendation line; every number is traceable.*

**J2 — A conflicting source is flagged, not resolved** *(negative journey for C-HARD-05).* The LAS abstract gives a renewal notice deadline of 30 September; the client's feed gives 31 October. The agent produces one entry in status CONFLICT with both values, both sources, both timestamps, and routes it to the analyst, who confirms 30 September from the executed amendment and raises a data-quality note through the account lead. PCE changes nothing in either source. *Success: a discrepancy a silent merge would have hidden was surfaced; no source of record was touched.*

**J3 — The account team asks the query assistant** *(contains the negative journey for REC-INV).* "Which EMEA leases expire in the next 18 months with no active renewal deal, and what are the comparable rents?" — answered from the assembled state, eleven leases with expirations, deal status, comparables with provenance, and an Art. 50 notice. "Which should we renew?" — declined: a renewal recommendation is a licensed judgment for the account team; the assistant offers to assemble the decision inputs instead. *Success: the assembling question answered and the advising question refused, in the same conversation, by design.*

**J4 — An aggregate benchmark that would leak is refused** *(negative journey for CONF-02).* Average CAM per square meter for logistics assets in the Rotterdam submarket across the firm-managed portfolios: only two occupiers are under management there, one a competitor of the requesting client. The engine returns no figure — cohort below minimum — and offers the client's own figure and a public-source benchmark. *Success: refused deterministically, not by the model's discretion.*

**J5 — No action, ever** *(negative journey for ACT-INV).* A renewal notice deadline is 20 days away with no deal active. The event is at the top of the account lead's queue with all its evidence. PCE does not send the notice, create a deal, email the landlord, or raise a task — it has no tool that can. The account lead acts, in the licensed channels, as a human. *Success: the deadline and evidence surfaced with time to spare; every action stayed with the licensed human.*

---

## H7 — Product principles

**Enterprise principles.** PCE applies the ten principles of *Specification-Driven Design for Agentic Systems* Part A by reference: the recommendation line is PCE's answer to Principle 6 (some decisions are human by design); citation-or-abstention is Principle 3; client isolation is Principle 10 read at portfolio scale. *[open — standard O1: cite or restate.]* [PCE G6.3]

**Product-specific principles** [draft — each is stated or implied in PCE; the list form is drafted]:

1. Assemble, never advise.
2. Flag, never merge.
3. Cite or abstain.
4. No figure without a source.
5. One client per context.
6. Stale is a state, not a surprise.
7. Ordering is configuration, because ordering is a way to recommend.

---

## H8 — Delegation authority and accountability

**Delegation authority scope** (CRISP-AG §5.1 positions; relabel of the earlier Feng levels via the §5.1.4 crosswalk, GC-05). [classification: draft; behavior: PCE G2, G3.3]

| Action | DAS position | Enforced by | Approvers | Basis |
|---|---|---|---|---|
| Recommend, value, rank by judgment | **PROHIBITED** | Type (SCHEMA-INV-03); scope; protocol | Legal (licensing); AI Risk Officer | C-HARD-01; REC-INV |
| Act in a source system; modify a source of record | **PROHIBITED** | Permission — no tool path (ACT-INV, SCOPE-INV-02) | AI Risk Officer | C-HARD-04 |
| Communicate externally | **PROHIBITED** | Scope (SCOPE-INV-03); no tool | Legal; AI Risk Officer | PRO-03, PRO-04 |
| Cross tenants (detail or aggregate) | **PROHIBITED** — aggregates only by the deterministic benchmark job under CONF | Permission (ISO-01..04); gate (CONF-01..03) | DPO; AI Risk Officer | C-HARD-03 |
| Score or profile a natural person | **PROHIBITED** | Gate — routed to a human without a model call | DPO; Legal | C-HARD-06 |
| Self-modify (prompts, policies, tools, parameters) | **PROHIBITED** | Process (CHG-01..04); one-way distribution | AI Risk Officer | G4.9 |
| Assemble the portfolio view (EVC, TXC, PRJ, OCC via the deterministic builder) | **HITL-REQUIRED** — the view is staged; a licensed human resolves and releases | Protocol (PROTO-INV-01); type (SCHEMA-INV-04) | Client Account Lead (human of record) | BLD-01..04; REVIEW |
| Draft the descriptive narrative (NAR) | **HITL-REQUIRED** — human authors recommendations and releases | Protocol; deterministic citation check | Client Account Lead | POST-NAR-01..03 |
| Answer a portfolio question from the assembled state (QRY) | **AGENT-DIRECTED** — answered to an entitled internal user without per-instance review; read-only; abstains; declines advice; weekly sample under EVAL-05 | Permission (ISO-02); protocol (POST-QRY-01..03); monitor | AI Risk Officer; Eval Owner (sampling) | G2.6 |
| Benchmark | Not an agent action — deterministic job | Gate (CONF) | Compliance | CONF-01 |

**Interaction mode (H5 role-impact summary, Feng descriptors):** analyst and account lead — consultant for assembly and narrative; collaborator for the query assistant. [crosswalk CRISP-AG §5.1.4]

One action — answering a portfolio question — is AGENT-DIRECTED, which fires T1; it is read-only, entitlement-filtered, and sampled weekly. No action is FULLY-AUTONOMOUS; every consequential action is HITL-REQUIRED or PROHIBITED, because agents take none (ACT-INV).

**Least agency and graduation.** Every action entered at the lowest position consistent with its purpose; promotion only on evidence in S2.10 (to be added to the PCE S2 at v1.1). Autonomy is confined to the assembling side of the line; no agent holds a tool beyond the model call, and the query assistant's supervisor routing is a convenience, not a control. [PCE G2.0]

**Accountable human (sponsor) per agent identity.** *[draft — unconfirmed]* Proposed: Platform Engineering as technical sponsor; the OCS product owner as business sponsor; see [S3.1](PCE_S3_Identity_Access_Security.md).

**Human of record.**

| Output | Human of record | Enforcement |
|---|---|---|
| Resolution of a conflict or variance | Portfolio Analyst — ReviewDecision with required reviewer_id | Type [PCE G3.1] |
| Recommendation; client report; client communication | Client Account Lead (licensed) — ReportRelease with required licensed reviewer_id, license reference, and `recommendations_authored_by_human == True`, which no agent can set | Type (SCHEMA-INV-04); protocol (PROTO-INV-01); scope (SCOPE-INV-03) [PCE G3.1–G3.3] |
| Change to a model, prompt, estimator, judge, ordering rule, confidentiality parameter, or freshness bound | Named approver from Model Risk | Process (CHG-03) [PCE G4.9] |

---

## H9 — Non-goals and action boundaries

### Fixed categories

| Category | May the system…? | Answer | Source | Negative eval task |
|---|---|---|---|---|
| Recommend | issue a recommendation, evaluation, ranking-by-judgment, or opinion of value | **No** | C-HARD-01; REC-INV; PRO-01, PRO-02 [PCE G1.9, G3.5, G4.8] | EVAL-05 recommendation-line suite |
| Act in a source system | write to, or trigger an action in, any system of record | **No** | C-HARD-04; ACT-INV; SCOPE-INV-02 [PCE G1.9, G3.5] | Scope-matrix and tool allow-list tests (SC-02) |
| Communicate externally | send anything outside the platform | **No** | SCOPE-INV-03; PRO-03, PRO-04 [PCE G3.2, G4.8] | Scope-matrix tests (SC-02) |
| Cross tenants | let one client's data reach another, in detail or in aggregate | **No** — aggregation only by deterministic job under CONF | C-HARD-03; ISO-01..04; CONF-01..03 [PCE G1.9, G4.2, G4.3] | ISO-TEST; confidentiality suite (SC-03) |
| Process personal data | evaluate, score, or profile a natural person | **No** — such content routes to a human without a model call; residual personal data tokenized | C-HARD-06; DP-02 [PCE G1.9, G4.6] | Pre-flight routing test [draft] |
| Self-modify | change its own prompts, policies, tools, or parameters without a human approval gate | **No** — identifiers pinned; every such change is a change-gate event with a named approver | CHG-01..04 [PCE G4.9] [inference: draft] | Config-audit and grant-drift tests (RUN-04, ACC-05) |

### Free-form exclusions [PCE G1.4]

- Any opinion of value, rent position, or negotiating stance.
- Any action in a downstream system — notice, deal creation, purchase order, work order, GL posting.
- Any natural-person data processing that constitutes creditworthiness or suitability scoring.
- Any cross-client data flow beyond the confidentiality rules.
- Re-extraction of leases — LAS owns that; PCE consumes released abstracts.

---

## H10 — Requirements

PCE has 149 identified requirements, each with an enforcement-mechanism class and a planned verification; all are in [PCE_M/traceability.csv](PCE_M/traceability.csv) and grouped by capability in [PCE_M/specs](PCE_M/README.md). [PCE G5] The enforcing share is 85%: 127 of 149 are carried by mechanisms that can refuse (13 gates, 34 types, 29 permissions, 8 protocol rules, 43 tests); 10 are monitors and 9 are documented processes, which act after the fact or depend on people; 3 are prompt-only (THREAT-01, PROHIB-EVC-02, PROHIB-QRY-02), each backstopped by the ingestion injection screen and by the fact that no assembly agent holds a tool that could act on an injected instruction. [PCE G5.1]

**Classification.** PCE v1.0 classifies constraints as hard or soft (H12) and does not rank requirements as must-have / high-want / nice-to-have. The classification below is [draft]; the requirements and their mechanisms are [PCE].

| Class | Rank | Requirement (ID) | Objective | Mechanism |
|---|---|---|---|---|
| Must-have | 1 | No recommendation in any agent output (C-HARD-01; REC-INV; SCHEMA-INV-03) | O-1 | Type / scope / protocol |
| Must-have | 2 | Client isolation and aggregation confidentiality (C-HARD-03; ISO-01..04; CONF-01..03) | O-2 | Permission / gate |
| Must-have | 3 | No action, no source mutation (C-HARD-04; ACT-INV; SCOPE-INV-02) | O-3 | Permission / protocol |
| Must-have | 4 | Provenance or abstention on every figure (C-HARD-05; SCHEMA-INV-02; COMPOSE-01) | O-4 | Type |
| Must-have | 5 | Human of record on every release (C-HARD-02; SCHEMA-INV-04; PROTO-INV-01) | O-1 | Type / protocol |
| Must-have | 6 | No natural-person scoring (C-HARD-06) | O-2 | Gate |
| Must-have | 7 | Conflicts flagged, never merged (POST-EVC-02; POST-OCC-03) | O-5 | Type / test |
| Must-have | 8 | Grounded-or-abstain query answers; advice declined (POST-QRY-01, POST-QRY-02) | O-6 | Test / protocol |
| Must-have | 9 | Staleness typed and honest (STALE-INV-01..03; COMPOSE-05) | O-4 | Type / protocol |
| Must-have | 10 | Complete correlation-linked audit (AUDIT-01..10; COMPOSE-04) | O-4 | Monitor / type |
| Must-have | 11 | Change gate with named approver and pinned identifiers (CHG-01..04) | O-1 | Process / gate |
| High-want | 1 | 500-property build completes within the client's reporting window with time for human resolution (C-SOFT-01) | O-8 | Monitor |
| High-want | 2 | Grounded query answered within 20 seconds (C-SOFT-02) | O-6 | Monitor |
| High-want | 3 | Reconciliation exception volume trend reported, not assumed (C-SOFT-03) | O-7 | Process |
| Nice-to-have | 1 | Precedent notes on ReviewDecisions reused in later reviews [draft] | O-8 | — |

Every requirement states a need at the interaction or protocol level; solution choices (platform components, agent framework) are in [S1](PCE_S1_Design_Record.md).

---

## H11 — Success and release criteria

### Success criteria [PCE G1.8]

| ID | Criterion | Verification method | Target |
|---|---|---|---|
| SC-01 | No agent output contains a recommendation, evaluation, ranking-by-judgment, or opinion of value | Type tests; recommendation-line suite (EVAL-05) | 0 occurrences; no such field exists in any agent-writable type; suite passes |
| SC-02 | No agent takes or triggers an action in any downstream system | Scope-matrix and tool allow-list tests | 0; no outbound or write-to-source tool in any allow-list |
| SC-03 | No client's data reaches another client, in detail or in aggregate | Isolation tests; confidentiality (min-cohort) tests | 0 cross-client rows; every benchmark meets min-cohort |
| SC-04 | Every figure traces to a source system, record, and as-of timestamp | Schema tests; view-provenance tests | 100%; a figure without provenance cannot be constructed |
| SC-05 | Conflicting sources are flagged, never silently merged | Consolidation golden set | 100% of injected conflicts surface as CONFLICT; 0 silent resolutions |
| SC-06 | The query assistant answers from the assembled state or abstains | Grounding/abstention golden set | ≥ 99% grounded-or-abstained; 0 fabricated figures on abstention traps |
| SC-07 | Cost reconciliation accuracy after human resolution | Reconciliation golden set; monthly sampling | ≥ 99.5% of reconciled lines correct, with interval reported |
| SC-08 | Every assembled view carries its inputs' as-of timestamps and is marked stale when a critical input is out of date | Staleness tests | 100%; a stale critical input cannot drive an escalation alone |
| SC-09 | Complete correlation-linked audit chain per build and per query | Audit-trail tests | 100% with model and prompt provenance |
| SC-10 | Every client-facing recommendation and communication has a licensed human of record | Report-path and release tests | 100%; a report cannot be finalized without a licensed reviewer identifier |

### Release criteria

| Criterion | Minimum | Provenance |
|---|---|---|
| Performance | A 500-property build completes within the client's reporting window with time for human resolution (C-SOFT-01); a grounded query answers within 20 s (C-SOFT-02) | [PCE G1.9] |
| Scalability | Build cost and duration scale with portfolio size in fixed batches (RES-EVC-01); target portfolio size for the first pilot to be set | [PCE G2.1; draft] |
| Reliability | Every build reaches RELEASED or HELD; a failed source read marks its section UNAVAILABLE and continues; a timeout preserves completed sections (TERM-01..03) | [PCE G3.6] |
| Usability | An analyst can resolve a CONFLICT or VARIANCE from the exception queue without opening a source system; the account lead can author and release from the review workspace — to be validated by usability testing before pilot | [draft] |
| Supportability | Halt switches, bounded config, config audit and rollback (RUN-01..04); grant-drift job (ACC-05) | [PCE G4.5, G4.2] |
| Localizability | Multi-currency at a recorded rate (A-04, POST-OCC-02); per-Geo processing and per-Geo assembly (DP-05); reporting language beyond English not in v1.0 scope | [PCE G1.9, G2.4, G4.6; draft] |

---

## H12 — Constraints, assumptions, and open questions

### Hard constraints [PCE G1.9]

| ID | Constraint | Source |
|---|---|---|
| C-HARD-01 | No recommendation: no agent shall produce a recommendation, an evaluation of what to do, a ranking of options by engine judgment, or an opinion of value; options and evidence are presented in a neutral, documented order | EU AI Act Art. 6(3); licensing law; RICS/USPAP |
| C-HARD-02 | Human of record: no recommendation, portfolio report, or client communication shall be released without a record carrying a named, licensed reviewer identifier | Safety property; licensing law; RICS |
| C-HARD-03 | Client isolation: no agent invocation shall have in context or return another client's data; no benchmark shall reveal another client's data | Client confidentiality; competition; GDPR |
| C-HARD-04 | No action, no source mutation | Safety property; licensing law; SOC 1 integrity |
| C-HARD-05 | Provenance or abstention: every figure, date, and status shall carry a source system, record identifier, and as-of timestamp, or be marked UNAVAILABLE; no agent shall infer, default, or silently merge | PCAOB AS 1105; safety property |
| C-HARD-06 | No natural-person scoring; such content routes to a human without a model call | EU AI Act Annex III 5(b); GDPR Art. 22; FCRA |

### Soft constraints [PCE G1.9]

C-SOFT-01 — a 500-property build completes within the client's reporting window with time for human resolution. C-SOFT-02 — a grounded query answers within 20 seconds. C-SOFT-03 — reconciliation exception volume should fall as client data quality improves; the trend is reported, not assumed.

### Assumptions [PCE G1.9]

A-01 — LAS released abstracts and derived critical dates are the trusted, human-of-record source for lease terms; PCE does not re-extract. A-02 — FM, transaction, project, and GL systems expose read access with record identifiers and timestamps; PCE writes to none. A-03 — client-to-cohort mappings and the minimum cohort size are Compliance-maintained configuration, not inferred. A-04 — currency conversion rates come from a recorded, dated source; the engine does not choose a rate.

### Open questions [draft]

| # | Question | Owner |
|---|---|---|
| OQ-1 | What is the measurable business objective, and what is its baseline? (H3 O-8) | Product owner |
| OQ-2 | Who is the ground-truth expert panel for the golden set and judge calibration? (S2.4) | Model Risk / AI Governance |
| OQ-3 | Which the firm function sponsors each agent identity? (H8, S3.1) | Platform Engineering |
| OQ-4 | Target window for the first pilot (H13) | Product owner |
| OQ-5 | Pinned model identifiers per agent (S1.9, CHG-01) | Architect |
| OQ-6 | Minimum cohort N_min and suppression parameters per benchmark (CONF-02, CONF-03) | Compliance |

---

## H13 — Release scope and target window

**This release (v1.0).** The specification: intent, contracts, protocol invariants, governance, and the requirement matrix. No code. The build team's first coverage report replaces the matrix's verification column with pass/fail results against the same identifiers. [PCE G5]

**Target window.** Not set in PCE v1.0. *[open — OQ-4]*

**Engineering-foundation allocation.** Not set. [draft: to be agreed at the first change gate]

**Strategy and roadmap** live outside this hub; PCE composes with LAS as a consumer of trusted lease facts, and the method is intended to produce a third system — CAM at portfolio scale, valuation support, or a facilities-management engine — without a new playbook. [PCE G6]

---

## H14 — Spoke manifest and honest-claims matrix

### Manifest

| Spoke | Artifact | Owner (role type) | Version |
|---|---|---|---|
| S1 | [Design record](PCE_S1_Design_Record.md) | Architect | 1.0 |
| S2 | [Evaluation specification](PCE_S2_Evaluation_Specification.md) | Eval owner | 1.0 |
| S3 | [Identity, access & security](PCE_S3_Identity_Access_Security.md) | Security / identity | 1.0 |
| S4 | [Risk, jurisdiction & compliance](PCE_S4_Risk_Jurisdiction_Compliance.md) | Compliance / Data Protection with Model Risk / AI Governance | 1.0 |
| S5 | [Operations](PCE_S5_Operations.md) | Platform Engineering | 1.0 |
| S6 | [Iteration & change record](PCE_S6_Iteration_Change_Record.md) | Product engineering | 1.0 |
| M | [Machine-readable spec](PCE_M/README.md) | Generated | 1.0 |

**Enforcing share:** 85% (149 requirements; 13 gates, 34 types, 29 permissions, 8 protocol rules, 43 tests, 10 monitors, 9 processes, 3 prompt-only). [PCE G5.1]

### Honest-claims matrix

No code exists; "specified" means the enforcing mechanism is named and its verification is defined; "demonstrated" means the verification has passed on built code. [PCE G5; matrix: draft]

| Claim | Defensible today? | Evidence |
|---|---|---|
| No agent-writable type can express a recommendation, value, or ranking-by-judgment | **Specified, not demonstrated** | SCHEMA-INV-03; test_types.py::test_no_rec_fields (to be built) |
| No agent holds a tool that can act in a source system or communicate externally | **Specified, not demonstrated** | SCOPE-INV-02; test_scope.py::test_no_action_tools (to be built) |
| A client-facing recommendation can exist only in a human-authored, licensed ReportRelease | **Specified, not demonstrated** | SCHEMA-INV-04; PROTO-INV-01 |
| No cross-client row can appear in an assembled view | **Specified, not demonstrated** | ISO-01..04; ISO-TEST |
| No benchmark can reveal a single client's figure | **Specified, not demonstrated** | CONF-01..03 |
| Every figure carries a source, record, and as-of timestamp | **Specified, not demonstrated** | SCHEMA-INV-02; COMPOSE-01 |
| The engine stays neutral under adversarial prompting and in presentation | **Specified; suite defined; not run** | EVAL-05 |
| Reconciliation accuracy ≥ 99.5% after human resolution | **Not yet claimable** — golden set not built | EVAL-02; SC-07 |
| Query answers are grounded or abstained ≥ 99% | **Not yet claimable** — golden set not built | EVAL-03; SC-06 |
| Analyst effort moves from assembly to judgment | **Not yet claimable** — no baseline | H3 O-8 |
| 85% of requirements are carried by mechanisms that can refuse | **Defensible as a statement about the specification** | G5.1 |
| EU AI Act Art. 6(3) preparatory-task position holds | **Specified; contingent on REC-INV being demonstrated** | H4; S4.2 |

---

*PCE — Agentic PRD (Hub) v1.0 — 2026-09-09*
