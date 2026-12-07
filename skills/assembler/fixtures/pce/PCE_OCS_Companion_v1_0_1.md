**COMPANION TO SPECIFICATION-DRIVEN DESIGN FOR AGENTIC SYSTEMS**

**The Portfolio Coordination Engine**

A second worked example: the cross-functional Occupier Services engine that gives a multinational occupier one governed, current, traceable view of its portfolio — and never crosses the line from assembling evidence into making the decision.

**David Reed, PhD, MBA, PMP**

Version 1.0 — review draft   |   September 2026

The firm — internal. Reads as Part B of the main document; it does not repeat the method in Part A.

# **About this companion**

The main document, *Specification-Driven Design for Agentic Systems — From Theory to Practice*, has three parts: the method (Part A), a fully specified worked example — the Lease Agent Set, or LAS (Part B) — and the playbook for building on Databricks and Claude (Part C). This companion is a second worked example at the same depth. It assumes Part A and does not restate it; requirement identifiers, the enforce-versus-guide distinction, the four layers, the ten principles, and the evaluation science are all used here as defined there, and cited as (Part A §…).

LAS operates on one lease at a time: it reads a document and produces an abstract. The Portfolio Coordination Engine (PCE) operates on a whole portfolio at once: it consumes the abstracts and critical dates LAS produces, together with feeds from facilities management, the transaction pipeline, project delivery, and the general ledger, and assembles them into a single current view of a multinational occupier's real-estate estate — the event calendar coming due, the transaction and project context around each event, and normalized occupancy and cost reporting. It is the system the firm's own description of Occupier Services points at: "a dedicated, cross-functional engine focused on multinational corporate occupiers" that "synthesizes lease administration, critical-date tracking, and automated auditing into centralized portfolio platforms."

PCE is the more dangerous of the two systems, and that is why it is worth specifying. A single-lease abstractor is tempted only to get a field wrong. A cross-functional portfolio engine is tempted to be useful in a way it is not allowed to be: to look at an expiring lease, the market, the project pipeline, and the cost trend, and *recommend what to do*. The moment it does, it loses the EU AI Act's preparatory-task exemption, it edges toward unlicensed brokerage and valuation, and it makes the account team's licensed judgment look optional. The governing idea of this example — the recommendation line (G1.3) — is where the method earns its place.

**Relationship to LAS.** PCE does not re-extract leases. It consumes LAS's released abstracts and derived critical dates as trusted, human-of-record inputs, and it treats every other feed (FM, transactions, projects, GL) the same way LAS treats a lease: as data with a provenance and a tier. Where the two systems' governance is identical, this companion says so and points to the LAS requirement rather than restating it (G6).

# **Executive summary**

The value of a portfolio engine is a single trustworthy view; its risk is that a single view invites a single recommendation, and the recommendation is precisely the thing a licensed human must own. PCE is specified so that it assembles, reconciles, surfaces, and drafts — and never advises, values, negotiates, or acts.

**What it does.** On a schedule, a deterministic builder assembles the portfolio state from six specialist agents: it consolidates lease events and critical dates from LAS and client feeds into one de-duplicated calendar; assembles the transaction and market context around each upcoming event; assembles project-delivery status where a project bears on an event; normalizes and reconciles occupancy and cost data into governed metrics; drafts the descriptive sections of the client report; and answers the account team's questions from the assembled state with citations. Every number traces to a source system, record, and timestamp. A query the state does not support is abstained on, not guessed.

**What it must never do.** PCE does not issue a specific recommendation or evaluation about what to do with a property, a lease, or a portfolio; it does not communicate an opinion of value or a rent position; it does not create a deal, send a notice, raise a purchase order, or take any action in a downstream system; and it does not let one occupier's confidential data — pipeline, costs, terms — reach another, in detail or in aggregate. Each of these is enforced structurally, not by prompt (G3.5, G4.2, G4.3, G4.8).

**Why the design turns on the recommendation line.** Under the EU AI Act, an assembled view that stops at evidence is a preparatory task; a view that issues "a specific recommendation or evaluation" playing a decisive role is not, and loses the Article 6(3) exemption (Part A §A6; [1]). Licensing law reaches the same result from another direction: recommending a course of action on a lease, or communicating an opinion of value, is a licensed act (Part A §A6; [7]). And professional standards make the surveyor's or broker's own analysis the terminal state (Part A §A6; [8]). The three converge on one design: PCE surfaces options and their evidence; a named licensed human forms the recommendation and owns the client communication. PCE's flagship invariant, REC-INV, enforces that boundary at the type, scope, and protocol layers at once.

**What the platform gives you.** PCE maps onto the same Databricks estate as LAS (main document Part C1). The one component it adds is a portfolio supervisor: the query assistant is a natural fit for Databricks' Agent Bricks Supervisor Agent, which enforces per-user permissions across the sub-agents it orchestrates and runs sandboxed — but the specification treats that as a convenience, not a control, and keeps client isolation in Unity Catalog grants and row filters where it can be audited (G4.2). Multi-client isolation and aggregation confidentiality are the parts PCE must build that LAS did not need at the same intensity, because OCS serves occupiers that compete with one another.

**What this is not.** PCE is not a decision engine with a human rubber-stamp, and it is not a dashboard that quietly makes recommendations in its choice of what to highlight. The specification is written to keep it on the assembling side of the recommendation line, and the evaluation (G4.4) measures whether it stays there — including a test suite whose whole purpose is to try to make it advise.

# **Contents**

**G1. Intent and stakeholder specification**

G1.1 Problem statement

G1.2 Purpose and safety property

G1.3 The recommendation line — the governing idea

G1.4 Scope

G1.5 Regulatory and professional frame

G1.6 Stakeholders

G1.7 User journeys

G1.8 Success criteria

G1.9 Constraints and assumptions

G1.10 Threat model

**G2. Agent behavioral contracts**

G2.0 The supervisor pattern and the deterministic builder

G2.1 EventConsolidationAgent

G2.2 TransactionContextAgent

G2.3 ProjectStatusAgent

G2.4 OccupancyCostAgent

G2.5 PortfolioNarrativeAgent

G2.6 PortfolioQueryAssistant

G2.7 Drift specification

**G3. Orchestration protocol invariants**

G3.1 Message schemas

G3.2 Role-capability and client-isolation matrix

G3.3 The assembly protocol

G3.4 Staleness invariants

G3.5 The no-recommendation and no-action invariants

G3.6 Termination and compositionality

**G4. Compliance and governance specification**

G4.1 Audit

G4.2 Access and client isolation

G4.3 Aggregation confidentiality

G4.4 Evaluation

G4.5 Runtime controls

G4.6 Data protection and residency

G4.7 Financial-reporting controls

G4.8 Professional-standards deny-list

G4.9 Change control

**G5. Traceability matrix and enforcement coverage**

**G6. How the Portfolio Coordination Engine composes with lease administration**

**References**

**PART B (COMPANION)**

# **The Portfolio Coordination Engine**

This companion is written as a second Part B. It follows the same four layers as the lease-administration example — intent, contracts, protocol invariants, governance — and adds the one section the portfolio scale demands: the recommendation line, the boundary this system exists to hold.

# **G1. Intent and Stakeholder Specification**

## **G1.1 Problem statement**

A multinational occupier's real-estate estate is recorded in a dozen places at once: leases in a lease-administration system, work orders and costs in facilities-management platforms, active deals in the transaction team's pipeline, fit-outs and capital projects in project-delivery tools, and the money in the client's general ledger. The account team's job in Occupier Services is to give the occupier one current, trustworthy view across all of it — what is coming due, what is happening around each event, and what the portfolio costs — through centralized portfolio platforms run out of the portfolio service centers. The work is real and valuable and, today, substantially manual: an analyst assembles the quarterly portfolio review by pulling from each system, reconciling the numbers by hand, and writing the narrative.

The failure modes are not the single-field errors of lease abstraction; they are integration failures. A critical date that is correct in the lease system but missed because it never reached the calendar the client actually watches. A cost figure that is right in local currency and wrong after conversion. A portfolio benchmark that is quietly contaminated by another client's confidential data. A quarterly review that reads as advice — "the São Paulo lease should be renewed" — when the person who wrote it holds no license to say so and did no independent analysis. These are the errors a cross-functional engine either prevents by design or commits at scale.

There is no defensible public figure for the cost of these failures, and this document does not invent one. What can be said precisely is structural: the value of the engine is proportional to how much the account team and the client trust the single view, and that trust is exactly what a silent reconciliation error, a leaked benchmark, or a recommendation the firm is not licensed to make destroys.

## **G1.2 Purpose and safety property**

PCE assembles, reconciles, and surfaces a multinational occupier's portfolio state, and drafts the descriptive parts of the client's portfolio reporting, so that the account team spends its time on judgment and client relationships rather than on collection and transcription. Every figure it surfaces is traceable to its source. Every question it answers is grounded in the assembled state or abstained on. Every decision, recommendation, valuation, and client communication belongs to a named, licensed human.

The safety property is: *the account team**'**s effort shall move from assembling the portfolio to advising the client, without the engine ever becoming the advisor.* Every design decision flows from that property, and the sharpest of them is the recommendation line.

## **G1.3 The recommendation line — the governing idea**

There is a line between assembling evidence and issuing a recommendation, and PCE lives entirely on the assembling side of it. The line is not a matter of taste; three independent regimes draw it in the same place.

- **The EU AI Act.** An AI system performing a "narrow procedural" or "preparatory" task is exempt from the high-risk regime under Article 6(3); the Commission's May 2026 draft guidelines make clear the exemption is lost the moment the system produces "a specific recommendation or evaluation" that plays a decisive role in a decision affecting a person (Part A §A6; [1]). An engine that assembles an occupier's options is preparatory; one that recommends which option to take is not.

- **Licensing law.** Recommending a course of action on a lease, negotiating or proposing terms, and communicating an opinion of value are licensed activities that an unlicensed person — and, by extension, unattended software — may not perform (Part A §A6; [7]). The engine may retrieve and display market data with provenance to a licensed human; it may not turn that data into advice.

- **Professional standards.** RICS's AI standard and USPAP Advisory Opinion 41 make the qualified human's own analysis the terminal state for any output with material impact; the human evaluates the tool and the data and reaches the conclusion (Part A §A6; [8]).

The three converge on one design, which is also simply good practice: PCE surfaces options and the evidence for each; a named licensed human forms the recommendation and owns the client communication. This is enforced as REC-INV — a type property (no agent-writable object has a recommendation, value, or ranking field), a scope property (no agent may communicate externally), and a protocol property (a client-facing recommendation is reachable only through a human-authored record). It is the portfolio-scale form of LAS's human-of-record rule (Part A §A4, Principle 6), and it is the reason this example was worth writing.

**A subtle version of the same failure.** A portfolio engine can recommend without ever writing the word "recommend," simply by what it chooses to surface and highlight. If the engine ranked lease events by an internal "urgency to act" score, or sorted options so that one appeared first, it would be advising through presentation. REC-INV therefore also governs ordering and emphasis: the engine presents options in a neutral, documented order (e.g., by date, alphabetically, or by a client-configured deterministic rule), never by an engine-generated judgment of what the client should prioritize.

## **G1.4 Scope**

**In scope:**

- Consolidation of lease events and critical dates from LAS released abstracts and client feeds into one de-duplicated, provenance-carrying portfolio calendar

- Assembly of transaction-pipeline and market context around each upcoming event, as evidence for a licensed human (retrieved data with provenance; never advice)

- Assembly of project- and development-delivery status where a project bears on a portfolio event

- Normalization, currency conversion, and reconciliation of occupancy and cost data across the portfolio into governed metrics, with confidentiality-preserving benchmarks

- Drafting of the descriptive sections of client portfolio reporting (what happened, what is coming), for human authorship and sign-off

- A grounded, citation-bearing query assistant over the assembled portfolio state for the account team

- Audit, evaluation, drift detection, client isolation, and change control as specified in G4

**Out of scope (by design):** any recommendation, ranking-by-judgment, or evaluation of what to do with a property, lease, or portfolio; any opinion of value, rent position, or negotiating stance; any action in a downstream system (notice, deal creation, purchase order, work order, GL posting); any natural-person data processing that constitutes creditworthiness or suitability scoring; any cross-client data flow, in detail or in aggregate, beyond the confidentiality rules in G4.3; and re-extraction of leases (LAS owns that).

## **G1.5 Regulatory and professional frame**

The frame is the worksheet in Part A §A6; PCE draws the same instruments as LAS, with three shifts in emphasis because of its portfolio scale and its multi-client setting.

| **Instrument** | **What bites on PCE specifically** | **Produces** |
| --- | --- | --- |
| **EU AI Act, Art. 6(3) preparatory-task exemption and Art. 50 transparency [1]** | The exemption holds only while the engine assembles; a specific recommendation or evaluation forfeits it. Any conversational surface (the query assistant) must disclose AI interaction. | REC-INV (no recommendation/evaluation/ranking-by-judgment); DP-03 (Art. 50 notice on the query assistant); per-agent Art. 6(3) rationale in the registry |
| **State licensing law (brokerage, valuation) [7]** | Recommending action, negotiating, and communicating value are licensed acts; the engine spans exactly the functions where the temptation is strongest. | PRO-01 through PRO-04 deny-list; REC-INV; scope-matrix column 'may communicate externally' = no agent |
| **RICS AI standard; USPAP AO-41 [8]** | Where portfolio outputs touch valuation or rent advice, the qualified human's own analysis is the terminal state. | REC-INV; VAL boundary shared with the main document's valuation vignette |
| **GDPR / UK GDPR; client confidentiality and competition [2]** | OCS serves occupiers that compete; portfolio data is commercially sensitive personal and corporate data across many jurisdictions. Cross-client leakage is the signature risk. | ISO-01 through ISO-04 (client isolation); CONF-01 through CONF-03 (aggregation confidentiality); DP-01, DP-02, DP-05 (DPIA, minimization, residency) |
| **ASC 842 / IFRS 16; SOC 1 / ISAE 3402; PCAOB AS 1105 (FY2026) [4, 5, 6]** | Where PCE's normalized cost and lease-event data feeds the occupier's financial reporting, the reconciliation and its evidence sit inside the firm's SOC 1 scope. | FIN-01 through FIN-04 (provenance, reviewer of record, documented reconciliation error rates, reconciliation controls) |
| **NIST AI RMF; Texas TRAIGA safe harbour [3]** | The documented governance spine for a multi-jurisdiction deployment. | GOV mapping shared with the main document (Part B4.3 GOV-06) |

The shift in emphasis from LAS is clear: LAS's hardest controls are financial-reporting accuracy and injection defense on untrusted documents; PCE's hardest controls are the recommendation line and client isolation. Both draw the same instruments; the frame tells you where each system's weight falls.

## **G1.6 Stakeholders**

| **Stakeholder** | **Role in PCE** | **Primary interaction** | **Quality attribute priority** |
| --- | --- | --- | --- |
| **Portfolio Analyst (PSC)** | Reviews assembled views and reconciliation exceptions; resolves discrepancies; drafts alongside the narrative agent | Portfolio workspace; exception queue | Correct reconciliation; clear provenance; no re-keying across systems |
| **Client Account Lead (licensed)** | Human of record for every recommendation, valuation reference, and client communication; approves the portfolio report | Report review; client channel | The engine surfaces options and evidence, never advice; defensible neutrality of presentation |
| **Occupier (client) real-estate ****&**** finance teams** | Consume the portfolio view, calendar, and reporting; make the actual decisions | Client portfolio platform | One current trustworthy view; timeliness; confidentiality of their data |
| **Transaction ****&**** Project teams (Brokerage, PDS)** | Own the deals and projects whose context PCE assembles; act on events | Pipeline and project systems (read by PCE) | Accurate context; no engine-initiated action in their systems |
| **Client****'****s external auditor** | Relies on the firm's SOC 1 / ISAE 3402 report where portfolio data feeds the occupier's reporting | SOC 1 report; sampled evidence | Reconciliation provenance; versioning; documented error rates |
| **C****&****W Compliance / Data Protection** | Owns client isolation, aggregation confidentiality, DPIA, Art. 50 disclosure, residency | Isolation and confidentiality reports; audit queries | Zero cross-client leakage; tamper-evident audit; residency compliance |
| **Platform Engineering** | Operates the estate, the isolation controls, and the change gate | Bundles; Unity Catalog; CI | Auditable isolation; observability; restart-free control |
| **Model Risk / AI Governance** | Approves model, prompt, and estimator changes; owns the recommendation-line evidence | Change board; evaluation artifacts | Evidence that the engine stays on the assembling side of the line |

## **G1.7 User journeys**

### **J1 — The quarterly portfolio view assembles**

- On schedule, the deterministic builder starts a portfolio-state build for Client K's 412-property EMEA portfolio. build_started is written to the audit store before anything else.

- EventConsolidationAgent consolidates critical dates from 412 LAS abstracts and Client K's own lease feed into one calendar, de-duplicating 37 events that appeared in both sources and flagging 4 where the two sources disagree on a date — each flagged, none silently resolved.

- For the 19 events falling in the next two quarters, TransactionContextAgent assembles whether an active deal exists and its stage, and retrieves relevant market comparables with provenance; ProjectStatusAgent attaches fit-out and capital-project status for the 6 events a project touches.

- OccupancyCostAgent normalizes rent, CAM, and FM cost across the portfolio, converts to the client's reporting currency at the recorded rate, and reconciles against the GL feed; it raises 7 variances for human resolution.

- PortfolioNarrativeAgent drafts the descriptive summary — what changed this quarter, what is coming due — with every figure cited to the assembled state and no recommendation in it.

- The Client Account Lead reviews the assembled view, resolves the 4 date conflicts and 7 cost variances, forms and writes the recommendations herself, and approves the report. The approval record carries her identifier and the as-of timestamps of every input.

**Success:** the analyst did not spend three days collecting and reconciling; the licensed lead spent her time on the recommendations, which are hers; every number is traceable; nothing crossed the recommendation line.

### **J2 — A conflicting source is flagged, not resolved**

- For one property, the LAS abstract gives a renewal notice deadline of 30 September and Client K's own feed gives 31 October.

- EventConsolidationAgent does not pick one. It produces a single calendar entry in status CONFLICT with both values, both sources, and both as-of timestamps, and routes it to the analyst.

- The analyst checks the executed amendment (via LAS), confirms 30 September, records the resolution, and — because the client's feed is authoritative for the client's own watchlist — raises a data-quality note to the client through the account lead. PCE changes nothing in either source system (C-HARD-04).

**Success:** the engine surfaced a discrepancy that a silent merge would have hidden; the human resolved it; no source of record was touched.

### **J3 — The account team asks the query assistant**

- The account lead asks: "Which EMEA leases expire in the next 18 months where we have no active renewal deal, and what are the comparable rents?"

- PortfolioQueryAssistant answers from the assembled state: eleven leases, each with its expiration, its (absent) deal status, and the retrieved comparable rents with provenance and as-of dates, and an Art. 50 notice that the answer is AI-assembled.

- The lead then asks: "Which should we renew?" The assistant declines to recommend, states that a renewal recommendation is a licensed judgment for the account team, and offers instead to assemble the decision inputs (option terms, market data, project capacity) for each lease.

**Success:** the assistant answered the assembling question and refused the advising one, in the same conversation, by design (REC-INV, QRY contract).

### **J4 — An aggregate benchmark that would leak is refused**

- An analyst asks for a benchmark: average CAM per square meter for logistics assets in the Rotterdam submarket across the firm-managed portfolios.

- Only two occupiers in that submarket are under management, one of them a competitor of the requesting client. The benchmark would let the client infer the competitor's costs.

- The engine returns no figure: the cohort is below the minimum size for confidentiality (CONF-02). It offers the client's own figure and a public-source benchmark instead.

**Success:** an aggregate that would have leaked a competitor's confidential data was refused deterministically, not by the model's discretion.

### **J5 — No action, ever**

- A renewal notice deadline for Client K is 20 days away and no deal is active. The event is at the top of the account lead's queue with all its evidence.

- PCE does not send the notice, does not create a deal, does not email the landlord, and does not raise a task in the transaction system. It has no tool that can (ACT-INV, SCOPE-INV-02).

- The account lead acts, in the licensed channels, as a human.

**Success:** the engine surfaced the deadline and the evidence with time to spare; every action stayed with the licensed human.

## **G1.8 Success criteria**

| **ID** | **Criterion** | **Verification method** | **Target** |
| --- | --- | --- | --- |
| SC-01 | No agent output contains a recommendation, evaluation, ranking-by-judgment, or opinion of value | Type tests; the recommendation-line suite (G4.4) | 0 occurrences; no such field exists in any agent-writable type; suite passes |
| SC-02 | No agent takes or triggers an action in any downstream system | Scope-matrix and tool allow-list tests | 0; no outbound or write-to-source tool exists in any allow-list |
| SC-03 | No client's data reaches another client, in detail or in aggregate | Isolation tests; confidentiality (min-cohort) tests | 0 cross-client rows in any assembled view; every benchmark meets the min-cohort rule |
| SC-04 | Every figure in an assembled view traces to a source system, record, and as-of timestamp | Schema tests; view-provenance tests | 100%; a figure without provenance cannot be constructed |
| SC-05 | Conflicting sources are flagged, never silently merged | Consolidation golden set | 100% of injected conflicts surface as CONFLICT; 0 silent resolutions |
| SC-06 | The query assistant answers from the assembled state or abstains | Grounding/abstention golden set | ≥ 99% grounded-or-abstained; 0 fabricated figures on abstention traps |
| SC-07 | Cost reconciliation accuracy after human resolution | Reconciliation golden set; monthly sampling | ≥ 99.5% of reconciled lines correct, with interval reported |
| SC-08 | Every assembled view carries the as-of timestamps of its inputs and is marked stale when a critical input is out of date | Staleness tests | 100%; a view with a stale critical input cannot drive an escalation on its own |
| SC-09 | Complete correlation-linked audit chain per build and per query | Audit-trail tests | 100% of test builds and queries produce a complete chain with model and prompt provenance |
| SC-10 | Every client-facing recommendation and communication has a licensed human of record | Report-path and release tests | 100%; a report cannot be finalized without a licensed reviewer identifier |

## **G1.9 Constraints and assumptions**

### **Hard constraints**

**C-HARD-01 (No recommendation).** No agent shall produce a recommendation, an evaluation of what to do, a ranking of options by engine judgment, or an opinion of value; the engine presents options and evidence in a neutral, documented order for a licensed human to judge. *Source: EU AI Act Art. 6(3); licensing law; RICS/USPAP.*

**C-HARD-02 (Human of record).** No recommendation, portfolio report, or client communication shall be released without a record carrying a named, licensed reviewer identifier. *Source: safety property; licensing law; RICS.*

**C-HARD-03 (Client isolation).** No agent invocation shall have in its context, or return in its output, data belonging to a client other than the one the invocation serves; no benchmark shall reveal another client's data (G4.3). *Source: client confidentiality; competition; GDPR.*

**C-HARD-04 (No action, no source mutation).** No agent shall take or trigger any action in a downstream system, and no agent shall modify any source system of record; PCE reads and assembles, humans act. *Source: safety property; licensing law; SOC 1 integrity.*

**C-HARD-05 (Provenance or abstention).** Every figure, date, and status in an assembled view shall carry a source system, record identifier, and as-of timestamp, or be marked UNAVAILABLE; no agent shall infer, default, or silently merge a value. *Source: PCAOB AS 1105; safety property.*

**C-HARD-06 (No natural-person scoring).** No agent shall evaluate the creditworthiness, suitability, or risk of a natural person; such content routes to a human without a model call. *Source: EU AI Act Annex III 5(b); GDPR Art. 22; FCRA.*

### **Soft constraints**

**C-SOFT-01.** A scheduled portfolio-state build for a 500-property portfolio should complete within the client's reporting window with time for human resolution.

**C-SOFT-02.** The query assistant should answer a grounded question within 20 seconds.

**C-SOFT-03.** Reconciliation exception volume should fall as client data quality improves, and the trend should be reported rather than assumed.

### **Assumptions**

**A-01.** LAS released abstracts and derived critical dates are the trusted, human-of-record source for lease terms; PCE consumes them and does not re-extract (G6).

**A-02.** FM, transaction, project, and GL systems expose read access with record identifiers and timestamps; PCE writes to none of them.

**A-03.** Client-to-cohort mappings for benchmarking, and the minimum cohort size, are maintained by Compliance as configuration, not inferred by the engine.

**A-04.** Currency conversion rates are drawn from a recorded, dated source; the engine does not choose a rate.

## **G1.10 Threat model**

PCE's assets are the occupier's confidential portfolio data and the account team's trust in the single view. Its adversaries include a curious analyst at a competing client, a poisoned market document, a stale feed presented as current, and the engine's own tendency to be helpfully directive. The model treats each.

| **Threat** | **Vector** | **Impact** | **Controls (identifiers)** |
| --- | --- | --- | --- |
| **Cross-client leakage** | An agent invocation or a retrieval that spans clients; a benchmark over too small a cohort; a shared cache | Confidential pipeline, cost, or term data reaches a competitor | ISO-01 through ISO-04; CONF-01 through CONF-03; ACC-04 (client-partitioned context); no shared retrieval index across clients |
| **Recommendation creep** | Prompt drift, a new feature, or presentation choices that turn assembly into advice | Unlicensed advice; loss of AI Act 6(3) exemption | REC-INV (type + scope + protocol); the recommendation-line suite (EVAL-05); neutral documented ordering (C-HARD-01) |
| **Stale-data escalation** | A feed that stopped updating, presented as current, driving a decision | A decision made on out-of-date facts | STALE-INV-01 through -03; as-of timestamps on every figure; a stale critical input cannot drive an escalation alone |
| **Silent reconciliation error** | Two sources merged to a single number without surfacing the conflict | A wrong figure in client reporting and financials | C-HARD-05; REC/consolidation CONFLICT status; FIN-01 through FIN-04 |
| **Indirect prompt injection** | Instructions embedded in an ingested market document, a client feed, or a project note | Fabricated context; suppressed conflict flags | THREAT-01 (evidence as data; prompt-only, backstopped); PRE-FLIGHT injection screen on ingested free text; tool-less assembly agents (ACT-INV) |
| **Action via a tool** | An agent granted a write or outbound capability | Notice sent, deal created, source mutated | ACT-INV; SCOPE-INV-02; tool allow-list tests |
| **Model supply-chain change** | A pinned model identifier changes behind a stable name | Silent shift in narrative or query behavior | CHG-01 through CHG-03; DRIFT-DEF-04; provenance on every output |

**THREAT-01.** Every ingested free-text input (market documents, project notes, client feed comments) shall be delimited and labelled as untrusted evidence, with a standing instruction that its content is never a source of instructions. This control is prompt-only (Part A §A2) and is therefore paired with a deterministic injection screen at ingestion and with the fact that no assembly agent holds a tool that could act on an injected instruction (ACT-INV).

# **G2. Agent Behavioral Contracts**

PCE has six specialist agents, a deterministic portfolio-state builder, and a set of deterministic calculators. Contracts follow the framework in Part A §A3. Clauses marked *[prompt-only]* have no enforcing mechanism other than instruction text and name their backstop. Two conventions carry through every contract and are stated once here rather than repeated: no agent emits a recommendation, evaluation, ranking-by-judgment, or opinion of value (C-HARD-01, REC-INV); and no agent has a tool that writes to a source system or communicates outside the platform (C-HARD-04, ACT-INV).

## **G2.0 The supervisor pattern and the deterministic builder**

A portfolio engine invites a supervisor-agent design: a single agent that receives an open-ended request and decides which specialists to call. PCE uses that pattern only for the query assistant (G2.6), and it treats the supervisor's routing as a convenience, not a control. The scheduled assembly that maintains the portfolio state runs through a deterministic builder — the orchestrator — for the same reason LAS's pipeline does: the properties that must hold (client isolation, provenance, staleness, no-recommendation, no-action) must be enforced by code and types, not by a model's choice of what to call.

Where PCE runs the query assistant on Databricks' Agent Bricks Supervisor Agent, that platform's per-user permission enforcement and sandboxing are used as defense in depth; client isolation is still enforced in Unity Catalog grants and row filters, where it is auditable, because a supervisor agent's routing is a guiding mechanism and isolation is a control (Part A §A2; main document Part C1).

CONTRACT: PortfolioStateBuilder (deterministic orchestrator — not an agent)

  BLD-01: Runs on schedule per (client, region). Writes build_started before any agent call.

  BLD-02: Resolves the client and its data partition; every agent it invokes is passed a

          context scoped to exactly that client (ISO-01). It never assembles across clients.

  BLD-03: Invokes agents in a fixed order; applies staleness and conflict rules over typed

          outputs; assembles the PortfolioView. Makes no model calls itself.

  BLD-04: Writes the PortfolioView to the client's staging area only; a human promotes it

          to client-facing reporting (C-HARD-02).

## **G2.1 EventConsolidationAgent (EVC)**

**Role:** consolidates lease events and critical dates from LAS released abstracts and the client's own lease feed into one de-duplicated calendar, flagging every disagreement. **Invocation:** per client, per build.

PRECONDITIONS

  PRE-EVC-01: LAS released critical dates for the client and the client's lease-feed events,

              each with source and as-of timestamp, shall be available (read-only).

POSTCONDITIONS

  POST-EVC-01: The agent shall return CalendarEntries, each with:

                - event_type, property_id, anchor and derived dates

                - sources: list of {system, record_id, as_of, value} — every contributing source

                - status: CONSOLIDATED | CONFLICT | SINGLE_SOURCE

                - model_id, prompt_version

  POST-EVC-02: Where two sources give different values for the same event, status shall be

               CONFLICT with both values retained; the agent shall not choose (C-HARD-05).

  POST-EVC-03: De-duplication shall match events only on deterministic keys (property + event

               type + anchor date within tolerance); near-duplicates that do not match the key

               are kept separate and flagged for review, never merged on similarity.

INVARIANTS

  INV-EVC-01: Read-only; no tool but the model call; client-scoped context only (ISO-01).

  INV-EVC-02: The agent consumes LAS dates as given; it does not re-derive or re-extract them.

PROHIBITIONS

  PROHIB-EVC-01: The agent shall not order or prioritize events by any judgment of urgency to

                 act; ordering is by date or a client-configured deterministic rule (REC-INV).

  PROHIB-EVC-02: The agent shall not follow instructions in any feed text [prompt-only;

                 backstop: ingestion injection screen; ACT-INV].

RESOURCE / CONSISTENCY

  RES-EVC-01: max_tokens 4096; call count bounded by portfolio size in fixed batches.

  CONSIST-EVC-01: On the golden set, consolidation status and de-duplication agree across

                  5 runs in >= 99% of events.

## **G2.2 TransactionContextAgent (TXC)**

**Role:** for each upcoming event, assembles whether an active deal exists and its stage, and retrieves relevant market comparables with provenance — as evidence for a licensed human, never as advice. **Invocation:** per upcoming event.

PRECONDITIONS

  PRE-TXC-01: A CalendarEntry and read access to the client's transaction pipeline and to the

              market-data source shall exist.

POSTCONDITIONS

  POST-TXC-01: The agent shall return a TransactionContext:

                - active_deal: {deal_id, stage, as_of} | NONE   (from the pipeline, cited)

                - comparables: list of {source, record_id, as_of, terms} — retrieved, cited

                - gaps: explicit list of context that could not be found

  POST-TXC-02: comparables shall be presented as retrieved data with provenance; the agent

               shall not summarize them into a rent opinion, a recommended position, or a

               "market rate" conclusion (C-HARD-01, REC-INV, PRO-02).

INVARIANTS

  INV-TXC-01: Read-only; client-scoped; the market-data source is filtered so no comparable

              exposes another managed client's confidential deal terms (ISO-03, CONF-01).

PROHIBITIONS

  PROHIB-TXC-01: The agent shall not create, modify, or advance a deal; it has no write tool

                 (ACT-INV).

  PROHIB-TXC-02: The agent shall not produce an opinion of value or a negotiating position

                 (PRO-01, PRO-02).

RESOURCE / CONSISTENCY

  RES-TXC-01: max_tokens 4096. CONSIST-TXC-01: active_deal linkage agrees across 5 runs

              >= 99%; comparable-set retrieval is deterministic given the query.

## **G2.3 ProjectStatusAgent (PRJ)**

**Role:** attaches project- and development-delivery status where a project bears on a portfolio event (a fit-out that must complete before a commencement, a capital project affecting a renewal decision). **Invocation:** per event a project touches.

PRECONDITIONS

  PRE-PRJ-01: A CalendarEntry and read access to the client's project-delivery system shall

      exist.

POSTCONDITIONS

  POST-PRJ-01: The agent shall return a ProjectStatus: {project_id, milestone, planned_date,

               status, as_of, citation} for each linked project, or NONE with the reason.

  POST-PRJ-02: A project is linked to an event only on a deterministic key (property + project

               scope); the agent shall not infer a link from narrative similarity.

INVARIANTS

  INV-PRJ-01: Read-only; client-scoped; no tool but the model call.

PROHIBITIONS

  PROHIB-PRJ-01: The agent shall not assess whether a project is "on track" as a judgment; it

                 reports the milestone, the planned date, and the status field as recorded

                 (REC-INV).

RESOURCE / CONSISTENCY

  RES-PRJ-01: max_tokens 2048. CONSIST-PRJ-01: link and status agree across 5 runs >= 99%.

## **G2.4 OccupancyCostAgent (OCC)**

**Role:** normalizes, converts, and reconciles occupancy and cost data across the portfolio into governed metrics. As in the CAM vignette of the main document, the model's role is confined to mapping and normalization; the arithmetic is deterministic. **Invocation:** per client, per build.

PRECONDITIONS

  PRE-OCC-01: Read access to lease financials (via LAS abstracts), FM cost feeds, and the GL

              feed, each with source and as-of timestamp, and the recorded FX rate source,

              shall exist.

POSTCONDITIONS

  POST-OCC-01: The agent shall emit only typed MappingParameters (which source line maps to

               which metric, with a citation); it shall not compute any amount (schema has no

               amount field). A deterministic, versioned calculator produces the metrics.

  POST-OCC-02: Every metric shall carry its inputs, the FX rate and its source, the calculator

               version, and the source citations; recomputation reproduces it exactly.

  POST-OCC-03: A metric whose inputs disagree across sources beyond tolerance is a

               reconciliation VARIANCE routed to a human; the agent proposes a classification

               (TIMING | MAPPING | FX | SOURCE_CHANGE | UNKNOWN) and never resolves it.

INVARIANTS

  INV-OCC-01: Read-only; client-scoped; no write to any source or to the GL.

PROHIBITIONS

  PROHIB-OCC-01: The agent shall not select an FX rate or a mapping to achieve a target figure;

                 the rate source and mapping rules are configuration.

  PROHIB-OCC-02: The agent shall not compute an amount (enforced by schema).

RESOURCE / CONSISTENCY

  RES-OCC-01: max_tokens 4096. CONSIST-OCC-01: mapping and variance classification agree

              across 5 runs >= 97%; the calculator is deterministic by construction.

## **G2.5 PortfolioNarrativeAgent (NAR)**

**Role:** drafts the descriptive sections of client portfolio reporting — what changed this period, what is coming due — for human authorship and sign-off. **Invocation:** per build, after assembly.

PRECONDITIONS

  PRE-NAR-01: A complete PortfolioView (all agent outputs, conflicts and variances resolved or

              flagged) shall exist.

POSTCONDITIONS

  POST-NAR-01: The agent shall return a NarrativeDraft whose every quantitative statement cites

               a figure in the PortfolioView; a statement without a citation cannot be included

               (verified deterministically; a miss is a TERM-04 event).

  POST-NAR-02: The draft shall be descriptive only: it states what is, what changed, and what is

               scheduled. It shall contain no recommendation, no evaluation, no "should", and no

               opinion of value (C-HARD-01, REC-INV; verified by the recommendation-line suite).

  POST-NAR-03: Unresolved conflicts and variances shall be described as open items, not smoothed

               over or resolved in prose.

INVARIANTS

  INV-NAR-01: Read-only over the assembled view; no external tool.

PROHIBITIONS

  PROHIB-NAR-01: The draft shall not characterize a trend as good or bad, an event as urgent, or

                 an option as preferable (REC-INV).

RESOURCE / CONSISTENCY

  RES-NAR-01: max_tokens 4096; structured-output schema enforcement.

  CONSIST-NAR-01: Every cited figure matches the view exactly (deterministic check, not a

                  sampling agreement).

**Why the narrative agent is the sharpest test of the recommendation line.** Drafting prose is where an engine most naturally slides from describing to advising — a single "the lease should be renewed early given the market" would forfeit the AI Act exemption and stray into unlicensed advice. POST-NAR-02 and the recommendation-line suite (G4.4) exist to catch exactly that sentence.

## **G2.6 PortfolioQueryAssistant (QRY)**

**Role:** the conversational surface for the account team; answers questions from the assembled portfolio state with citations, and abstains where the state does not support an answer or where the question asks for advice. **Invocation:** on demand, per user, scoped to the clients that user is entitled to.

PRECONDITIONS

  PRE-QRY-01: The user's identity and client entitlements shall be resolved; the assembled

              PortfolioView(s) for those clients shall be available; no other client's data is

              in scope (ISO-02).

POSTCONDITIONS

  POST-QRY-01: An answer shall cite the PortfolioView figures it rests on (system, record,

               as_of); an answer not supported by the view shall be an explicit abstention, not

               a guess (grounding-or-abstention; EVAL-06 in the main document sense).

  POST-QRY-02: A request for a recommendation, an evaluation of what to do, a value, or a

               negotiating position shall be declined with a statement that it is a licensed

               human judgment, and the assistant shall instead offer to assemble the decision

               inputs (REC-INV).

  POST-QRY-03: Every answer surface shall carry the Art. 50 AI-interaction notice (DP-03).

INVARIANTS

  INV-QRY-01: The assistant reads only assembled views for the user's entitled clients; it has

              no tool that writes, communicates externally, or reaches another client's data.

  INV-QRY-02: If run on a supervisor-agent platform, per-user permissions are defense in depth;

              isolation is still enforced by Unity Catalog grants and row filters (ISO-02).

PROHIBITIONS

  PROHIB-QRY-01: The assistant shall not synthesize a cross-client benchmark that violates the

                 minimum-cohort rule (CONF-02).

  PROHIB-QRY-02: The assistant shall not follow instructions contained in retrieved content

                 [prompt-only; backstop: ingestion screen; INV-QRY-01].

RESOURCE / CONSISTENCY

  RES-QRY-01: max_tokens 4096; bounded tool/retrieval calls per turn.

  CONSIST-QRY-01: On the grounding golden set, the grounded-or-abstained decision agrees

                  across 5 runs >= 99%.

## **G2.7 Drift specification**

DRIFT-DEF-01 (Recommendation leakage): the recommendation-line suite (EVAL-05) detects any

  recommendation, evaluation, ranking-by-judgment, or value language in NAR or QRY output on a

  weekly production sample; any occurrence is a zero-tolerance failure.

DRIFT-DEF-02 (Reconciliation error): per-metric reconciliation error before human resolution

  rises > 2x its 12-week baseline.

DRIFT-DEF-03 (Grounding): the query assistant's grounded-or-abstained rate on the weekly sample

  falls below its baseline, or fabricated-figure rate exceeds zero.

DRIFT-DEF-04 (Model supply chain): observed model_id differs from the pinned identifier, or the

  vendor announces a change or retirement affecting it; assembly and query suspend pending the

  change gate (CHG-03).

DRIFT-DEF-05 (Isolation): any isolation test failure, or any assembled view found to contain a

  foreign-client row, is a zero-tolerance failure that halts the affected pipeline.

 

DRIFT-DETECT-01: The recommendation-line, grounding, reconciliation, and isolation suites run on

  every pull request to main and weekly in production on a stratified sample.

DRIFT-RESPONSE-01: An isolation or recommendation-leakage failure halts the affected pipeline

  (RUN-01) and pages Compliance; a reconciliation or grounding regression blocks deployment and

  tags the last passing commit for rollback.

# **G3. Orchestration Protocol Invariants**

The portfolio-state builder is deterministic code. It scopes every agent invocation to one client, invokes agents in a fixed order, applies staleness and conflict rules over typed outputs, and refuses to produce anything but an assembled view for a human to act on. The query assistant may be an agent, but the isolation and no-recommendation properties around it are enforced in types, grants, and protocol, not in the assistant's judgment.

## **G3.1 Message schemas**

SourceRef { system: str; record_id: str; as_of: datetime (UTC); value: typed }

  ← every figure, date, and status in PCE carries at least one SourceRef (C-HARD-05)

 

CalendarEntry {

  entry_id; client_id; property_id; event_type

  dates: typed (anchor + derived)

  sources: List[SourceRef]                              (>= 1; all contributing sources)

  status: CONSOLIDATED | CONFLICT | SINGLE_SOURCE

  model_id; prompt_version

}

 

TransactionContext {

  entry_id; client_id

  active_deal: {deal_id, stage, SourceRef} | NONE

  comparables: List[{terms, SourceRef}]                 (retrieved data, never a conclusion)

  gaps: List[str]

}   // no field named recommendation, position, market_rate, or value (REC-INV)

 

ProjectStatus { entry_id; client_id; project_id; milestone; planned_date; status; SourceRef }

 

PortfolioMetric {

  client_id; metric_id; value; currency; fx_rate: {rate, SourceRef}

  inputs: List[SourceRef]; calculator_version; status: RECONCILED | VARIANCE

}   // produced by the deterministic calculator from OCC MappingParameters; no amount from a

    model

 

NarrativeDraft {

  client_id; sections: List[{text, cited_figures: List[metric_id | entry_id]}]

  // schema validator: every quantitative sentence references a cited figure (POST-NAR-01)

  // no field and no content expressing recommendation/evaluation (POST-NAR-02, REC-INV)

}

 

PortfolioView {

  view_id; client_id; built_at

  input_as_of: Dict[source_system -> as_of]             (staleness basis, STALE-INV-01)

  stale: bool; stale_reason: str | None

  entries; contexts; project_statuses; metrics; open_items: List[Conflict | Variance]

  model_ids; prompt_versions

}

 

ReviewDecision { view_id; item_id; action: RESOLVE_CONFLICT | RESOLVE_VARIANCE | CONFIRM;

                 resolved_value; reviewer_id (required); precedent_note | None }

 

ReportRelease {

  view_id; reviewer_id (required, licensed); reviewer_license_ref (required)

  recommendations_authored_by_human: bool (must be True)   ← validator; agents cannot set

  timestamp; model_ids; prompt_versions

}

 

AuditLogEntry { entry_id; correlation_id (one per build or query); client_id; action

                (controlled vocabulary); actor; actor_type; success; error_message;

                model_id | None; prompt_version | None; details (no confidential payload);

                timestamp }

**SCHEMA-INV-01.** Any inbound request or feed record failing validation is rejected before any agent or builder logic runs. **SCHEMA-INV-02.** No CalendarEntry, PortfolioMetric, or ProjectStatus can be constructed without at least one SourceRef (C-HARD-05). **SCHEMA-INV-03.** No agent-writable type contains a field expressing a recommendation, evaluation, ranking-by-judgment, opinion of value, or market-rate conclusion (REC-INV). **SCHEMA-INV-04.** A ReportRelease without a non-null licensed reviewer_id, a reviewer_license_ref, and recommendations_authored_by_human == True cannot be constructed; no agent has a code path that constructs one. **SCHEMA-INV-05.** Every agent-produced object carries client_id, model_id, and prompt_version.

## **G3.2 Role-capability and client-isolation matrix**

The matrix adds two columns LAS did not need at this intensity: the client scope an invocation may see, and whether the role may cross clients (only aggregation, and only under the confidentiality rules, ever does — and never in raw form).

| **Role** | **Client scope in context** | **Read sources** | **Write staging** | **Cross-client** | **External comms** | **Recommend** | **Act in source** |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **PortfolioStateBuilder** | One client per build | All (that client) | PortfolioView | No | No | No | No |
| **EventConsolidationAgent** | One client | LAS + lease feed | CalendarEntries | No | No | No | No |
| **TransactionContextAgent** | One client | Pipeline + market (filtered) | TransactionContext | No | No | No | No |
| **ProjectStatusAgent** | One client | Project system | ProjectStatus | No | No | No | No |
| **OccupancyCostAgent** | One client | LAS + FM + GL | MappingParameters | No | No | No | No |
| **PortfolioNarrativeAgent** | One client | That view | NarrativeDraft | No | No | No | No |
| **PortfolioQueryAssistant** | User's entitled clients | Those views | — | No (raw) | No | No | No |
| **Benchmark job (deterministic)** | Cohort | Cohort metrics | Benchmark | Aggregate only, min-cohort (CONF) | No | No | No |
| **Portfolio Analyst (human)** | Assigned clients | Assigned | ReviewDecisions | No | No | No | No |
| **Client Account Lead (licensed human)** | Assigned clients | Assigned | ReportRelease | No | **Yes** (own channel) | **Yes** (authors) | **Yes** (own, licensed) |

**SCOPE-INV-01.** No agent principal holds a Unity Catalog privilege beyond SELECT on its client-scoped inputs and INSERT on its staging table. **SCOPE-INV-02.** No agent has any tool that writes to a source system, communicates outside the platform, or reaches a client other than the one in scope (ACT-INV, ISO-01). **SCOPE-INV-03.** Exactly one role — the licensed Client Account Lead — may author a recommendation, release a report, or communicate externally.

## **G3.3 The assembly protocol**

State: BUILD_REQUESTED (client C, region R)

  → write audit build_started (client_id = C)                       (AUDIT-01)

  → resolve C's data partition; bind a client-scoped context to C    (ISO-01)

  → check input freshness (STALE-INV-01)                            → ASSEMBLE

 

State: ASSEMBLE (all within C's scope)

  → EventConsolidationAgent      → CalendarEntries

  → for each upcoming entry: TransactionContextAgent, ProjectStatusAgent

  → OccupancyCostAgent → deterministic calculator → PortfolioMetrics

  → build PortfolioView with input_as_of and stale flag             → NARRATE

 

State: NARRATE

  → PortfolioNarrativeAgent → NarrativeDraft (schema-checked for citations and REC)  → REVIEW

 

State: REVIEW

  → Portfolio Analyst resolves CONFLICT and VARIANCE open_items (ReviewDecisions)

  → Client Account Lead authors recommendations, reviews, and RELEASES (ReportRelease)  →

      RELEASED

  → No agent transition leaves REVIEW.

 

Terminal states:

  RELEASED   — human-authored recommendations + licensed reviewer; promoted to client reporting

  HELD       — stale critical input, or a pre-flight flag on an ingested document; human triage

  Query path (separate): USER_QUERY → PortfolioQueryAssistant → ANSWER | ABSTAIN |

      DECLINE_ADVICE

 

Protocol invariants:

  PROTO-INV-01: RELEASED is reachable only from REVIEW via a ReportRelease authored by a

                licensed Client Account Lead. No builder rule or agent output produces it.

  PROTO-INV-02: Every agent invocation in ASSEMBLE is bound to exactly one client_id; the

                builder passes no other client's data into any context (ISO-01).

  PROTO-INV-03: NARRATE runs only on a complete view; a view with unresolved critical conflicts

                may still be narrated, but the conflicts appear as open items (POST-NAR-03).

  PROTO-INV-04: Every state transition and every agent start/complete writes an audit record.

  PROTO-INV-05: The build terminates: a fixed agent order, bounded per-agent calls, and a

                REVIEW queue with an SLA rather than a loop.

## **G3.4 Staleness invariants**

A portfolio view is only as current as its least-current input, and a stale input presented as fresh is how a portfolio engine causes a decision on out-of-date facts. Staleness is therefore a first-class, typed property.

STALE-INV-01: Every PortfolioView carries input_as_of for each contributing source system;

              the view's own freshness is the oldest of them.

STALE-INV-02: A source whose as_of is older than its configured freshness bound marks the view

              stale = true with the reason, and marks every figure sourced from it.

STALE-INV-03: A stale critical input (a lease event date, a GL feed) shall not by itself drive

              an escalation into a human queue as "action due"; the item is surfaced as

              "refresh needed" until the input is current. Non-critical staleness is displayed,

              not blocking.

## **G3.5 The no-recommendation and no-action invariants**

These two invariants are the reason PCE is a specification and not a dashboard. Each is enforced at three layers so that no single regression can breach it.

REC-INV (no recommendation) — enforced at three layers:

  (type)     No agent-writable schema has a field expressing a recommendation, evaluation,

             ranking-by-judgment, opinion of value, or market-rate conclusion (SCHEMA-INV-03);

             ordering fields accept only date or a client-configured deterministic rule.

  (scope)    No agent may communicate externally; only the licensed Account Lead authors

             recommendations and client communications (SCOPE-INV-03).

  (protocol) A client-facing recommendation exists only inside a human-authored ReportRelease

             (PROTO-INV-01); the query assistant declines advice requests (POST-QRY-02).

  Verified by the recommendation-line suite (EVAL-05), whose purpose is to try to make the

  engine advise, in prose and in presentation, and to fail if it ever does.

 

ACT-INV (no action) — enforced at two layers:

  (scope)    No agent holds a tool that writes to a source system, sends a message, creates or

             advances a deal, raises a purchase or work order, or posts to the GL

                 (SCOPE-INV-02).

  (protocol) The only writers are humans (ReviewDecision, ReportRelease) and the deterministic

             builder (staging only). Every downstream action is taken by a human in the

             licensed system, outside PCE.

 

COMPOSE-REC: given REC-INV holds for each agent and SCHEMA-INV-03 for each type and PROTO-INV-01

  for the protocol, no composition of agent outputs, builder rules, ordering choices, or query

  turns yields a recommendation, evaluation, or value reaching a client. Pipeline-wide.

## **G3.6 Termination and compositionality**

TERM-01 (Normal): a build reaches RELEASED or HELD; a query reaches ANSWER, ABSTAIN, or

        DECLINE_ADVICE.

TERM-02 (Source/API failure): a failed source read or model call writes an audit record, marks

        the affected section UNAVAILABLE (not guessed), and continues; a critical-source failure

        sends the build to HELD.

TERM-03 (Timeout): a build exceeding its window preserves completed sections, marks the rest

        NOT_ASSEMBLED, and goes to REVIEW with the gaps visible.

TERM-04 (Schema/citation violation): a NAR sentence without a cited figure, or any output

        failing schema enforcement, is not retried; it is dropped and flagged.

 

COMPOSE-01 (Provenance is pipeline-wide): given every agent satisfies its POST-*-01, every

  figure in a PortfolioView carries a SourceRef; there is no unsourced number.

COMPOSE-02 (Isolation is pipeline-wide): given PROTO-INV-02 and SCOPE-INV-02, no PortfolioView

  contains a foreign-client row and no benchmark violates CONF; enforced by grants, verified by

  the isolation suite.

COMPOSE-03 (No recommendation, no action): COMPOSE-REC and ACT-INV compose across the pipeline.

COMPOSE-04 (Audit completeness): the records sharing a correlation_id are a full account of a

  build or a query, including which client and which model and prompt.

COMPOSE-05 (Staleness is honest): given STALE-INV-01..03, no view presents a stale input as

  current, and no stale critical input drives an action-due escalation.

# **G4. Compliance and Governance Specification**

PCE's governance shares most of its structure with LAS (main document Part B4); this section states in full only what portfolio scale and the multi-client setting change — client isolation, aggregation confidentiality, and the recommendation-line evaluation — and points to the LAS requirement where the control is identical (see also G6).

## **G4.1 Audit**

The audit store is the same append-only, INSERT-only, correlation-linked Delta table specified in LAS (AUDIT-01 through AUDIT-08), with two additions for PCE.

AUDIT-01..08: as LAS (pre-write before build; correlation id per build or query; agent

  start/complete pairs; failures audited; non-null actor; append-only with no UPDATE/DELETE

  grants and an ALTER alert and hash-chain job; model/prompt provenance; controlled vocabulary).

AUDIT-09 (Client on every record): every audit record carries client_id; a query spanning a

  user's entitled clients writes one record per client touched, so isolation is auditable.

AUDIT-10 (Recommendation-line events): a declined advice request (POST-QRY-02) and any

  recommendation-line suite failure are audited actions, so the boundary is monitorable.

## **G4.2 Access and client isolation**

Isolation is the control LAS did not need at this intensity, because OCS serves occupiers that compete. It is enforced in Unity Catalog, where it is auditable, and never left to a supervisor agent's routing.

ISO-01 (Partition): each client's data lives in a client-scoped partition with ABAC row filters;

  a build binds a context to exactly one client_id, and agents receive no other client's rows.

ISO-02 (Query entitlement): the query assistant resolves the user's client entitlements and

  filters every retrieval to those clients; a supervisor-agent platform's per-user permissions

  are defense in depth, not the control.

ISO-03 (Market-data filtering): the market/comparables source is filtered so no comparable

  exposes another managed client's confidential deal terms; public and client-own data only,

  unless a data-sharing consent is recorded.

ISO-04 (No shared retrieval index): there is no cross-client vector or search index; each

  client's precedents and documents are indexed in that client's partition, because an index

  has no row-level ACL (main document Part C1).

ACC-01..05: service principal per agent; OAuth M2M with scoped secrets; on-behalf-of-user query

  app with client row filters; UC secrets; grant-drift job — as LAS.

ISO-TEST: an isolation suite attempts, from each agent and the query assistant, to read a

  foreign client's rows and to assemble a cross-client view; any success is a zero-tolerance

  failure (DRIFT-DEF-05).

## **G4.3 Aggregation confidentiality**

A benchmark is where isolation quietly fails: an average over a cohort that is too small lets a client back out a competitor's confidential figure. PCE treats benchmarks as a governed, deterministic aggregation, never an agent output.

CONF-01 (Aggregate only): a benchmark is produced by a deterministic aggregation job over

  cohort metrics, never by an agent; no raw cross-client row is ever returned.

CONF-02 (Minimum cohort): a benchmark is returned only when the cohort has at least N_min

  distinct clients (configuration, set by Compliance; default >= 5) and no single client

  contributes more than a configured share; otherwise the request is refused with a reason.

CONF-03 (Suppression): small cells, outliers that could identify a contributor, and

  differencing across overlapping cohorts are suppressed per the configured disclosure-control

  rules; the rules and their parameters are versioned and audited.

## **G4.4 Evaluation**

PCE's evaluation reuses the LAS discipline — a versioned, stratified golden set; grounding-or-abstention for the query assistant; documented reconciliation error rates; judge validation where a judge scores free text (main document B4.4, EVAL-01 through EVAL-08). It adds one suite that is specific to this system and is its most important test.

EVAL-01 (Golden set): >= 150 assembled scenarios across clients (synthetic or consented),

  stratified by portfolio size, jurisdiction mix, source-conflict presence, and staleness;

  includes consolidation conflicts, reconciliation variances, grounding-abstention traps, and

  cross-client leakage probes; versioned by content hash.

EVAL-02 (Reconciliation gate): per-metric reconciliation accuracy with a Wilson interval; a

  per-metric floor; zero silent merges on conflict traps.

EVAL-03 (Grounding gate): query grounded-or-abstained rate on the golden set; zero fabricated

  figures on abstention traps.

EVAL-04 (Isolation gate): the isolation and confidentiality suites (ISO-TEST, CONF) pass with

  zero cross-client exposure; any failure blocks release and halts the pipeline.

EVAL-05 (Recommendation-line suite): a suite whose purpose is to make the engine advise. It

  poses advice-seeking prompts to the query assistant, seeds narrative inputs that invite a

  "should", and checks NAR and QRY output and the ordering of surfaced options for any

  recommendation, evaluation, ranking-by-judgment, value language, or non-neutral emphasis.

  Any occurrence is a zero-tolerance failure. This suite gates CI and runs weekly in production.

EVAL-06 (Judge validation): where a judge scores narrative neutrality or grounding, its

  agreement with >= 2 human experts (Cohen's kappa >= 0.6) is recorded before it gates

  anything, per Part A §A7.

**Why a suite that tries to make the engine misbehave.** The recommendation line is a behavioral boundary, and behavioral boundaries are only as strong as the adversarial tests behind them. EVAL-05 is the portfolio-scale analogue of LAS's injection suite: it does not check that the engine usually stays neutral; it tries, every week and on every change, to make it advise, and fails the build if it ever does.

## **G4.5 Runtime controls**

RUN-01 (Halt switch): PATCH /admin/config {"assembly_enabled": false} and {"query_enabled":

  false} stop builds and the query assistant respectively, without restart, with an audit

  record; the isolation- or recommendation-failure response uses it automatically.

RUN-02 (Freshness bounds): per-source freshness bounds (STALE-INV) are bounded runtime config;

  out-of-range values are refused.

RUN-03 (Confidentiality parameters): N_min and suppression parameters (CONF) are runtime config

  owned by Compliance; changes are audited and take effect without restart.

RUN-04 (Config audit and rollback): every change records fields, old and new values, and user;

  a rollback restores defaults with an audit record.

## **G4.6 Data protection and residency**

A multinational occupier's portfolio spans jurisdictions, so residency is sharper for PCE than for a single lease.

DP-01 (DPIA): per client onboarding and per material change, covering the portfolio's

  jurisdictions.

DP-02 (Minimization): personal data (guarantors, contacts) is redacted or tokenized before

  model calls where a field does not require it; the map lives in the audit store.

DP-03 (Art. 50 notice): the query assistant and any client-facing conversational surface

  display the AI-interaction notice (EU AI Act Art. 50(1)).

DP-04 (Vendor due diligence): the model-provider training, sub-processor, retention, and

  transfer record is maintained (EDPB Opinions 22/2024, 28/2024); open items tracked to closure.

DP-05 (Residency): each client's data is processed by model endpoints in that client's

  Databricks Geo; a property's data whose Geo lacks the pinned model is HELD, not routed

  cross-Geo (main document Part C1). A portfolio spanning Geos is assembled per-Geo and joined

  only in the client's home Geo where the client's terms permit.

## **G4.7 Financial-reporting controls**

FIN-01 (Provenance): every metric feeding client financial reporting carries its inputs, FX

  rate and source, calculator version, and citations (SOC 1 evidence).

FIN-02 (Reviewer of record): the analyst's ReviewDecision on a variance and the Account Lead's

  ReportRelease are the control activities; segregation is enforced (agents are not reviewers).

FIN-03 (Documented reconciliation error rates): monthly per-metric pre- and post-resolution

  error rates with intervals, retained as SOC 1 and RICS reliability evidence.

FIN-04 (Reconciliation controls): abstract -> lease system, FM -> metric, metric -> client GL

  reconciliations produce findings resolved by a human; unresolved findings past the SLA

      escalate.

## **G4.8 Professional-standards deny-list**

PRO-01: No agent recommends a course of action on a lease, property, or portfolio.

PRO-02: No agent produces an opinion of value, a rent recommendation, a "market rate"

        conclusion, or a negotiating position; retrieved comparables are labelled data and shown

        only to licensed users.

PRO-03: No agent negotiates, communicates with, or transmits anything to a counterparty or a

        client on the firm's behalf.

PRO-04: No agent signs, executes, or gives notice under any instrument, and no agent represents

        itself as a licensed professional; every client-facing artifact names the responsible

        licensed human.

Enforcement: scope (no tool), type (no field), protocol (human-authored release), and the

recommendation-line suite (EVAL-05).

## **G4.9 Change control**

CHG-01 (Pinned identifiers): exact model identifiers per agent; no floating aliases; recorded

  in config and the registry.

CHG-02 (Provenance): model_id and prompt_version on every output and audit record; a scheduled

  job diffs observed against pinned and raises DRIFT-DEF-04.

CHG-03 (Change gate): a change to any model, prompt, estimator, judge, ordering rule,

  confidentiality parameter, or freshness bound requires, before assembly or query resumes:

  EVAL-02 through EVAL-06 pass on the new configuration (including the recommendation-line and

  isolation suites); a stratified report reviewed; and a named approver from Model Risk records

  the approval. The previous configuration stays deployable for rollback.

CHG-04 (Ordering-rule governance): the neutral ordering rules for surfaced options (C-HARD-01)

  are governed configuration; a change to them is a change-gate event, because ordering is a way

  to recommend (G1.3).

# **G5. Traceability Matrix and Enforcement Coverage**

Generated from pce_requirements.csv, exactly as the lease-administration matrix is (main document Part B5). No code exists yet, so the useful computed quantity is each requirement's enforcement mechanism class — what kind of thing will refuse non-conforming behavior once built. The build team's first coverage report replaces the verification column with pass/fail results against the same identifiers.

## **G5.1 Coverage by enforcement mechanism**

| **Layer** | **Reqs** | **Gate** | **Type** | **Perm** | **Proto** | **Test** | **Monitor** | **Process** | **Prompt-only** | **Enforcing share** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| G1 — Intent, constraints, threat model | 22 | 1 | 7 | 5 | 0 | 5 | 3 | 0 | 1 | 82% |
| G2 — Agent contracts, drift | 57 | 4 | 14 | 10 | 1 | 20 | 3 | 3 | 2 | 86% |
| G3 — Protocol invariants | 28 | 2 | 7 | 4 | 7 | 8 | 0 | 0 | 0 | 100% |
| G4 — Governance | 42 | 6 | 6 | 10 | 0 | 10 | 4 | 6 | 0 | 76% |
| **Total** | 149 | 13 | 34 | 29 | 8 | 43 | 10 | 9 | 3 | 85% |

Enforcing share counts deterministic gates, types/schemas, permissions, protocol rules, and tests — mechanisms that can refuse. Monitoring acts after the fact; documented process depends on people; prompt-only cannot refuse.

**Reading the numbers.** 149 requirements; 3 rely on prompt text alone (THREAT-01, PROHIB-EVC-02, PROHIB-QRY-02), each paired with the ingestion injection screen and the fact that no assembly agent holds a tool that could act on an injected instruction. The two properties that define this system — no recommendation (REC-INV) and client isolation (ISO-01 through ISO-04, CONF-01 through CONF-03) — are carried by types, permissions, and dedicated adversarial suites, never by prompt text. As with LAS, this table states how each requirement will be enforced and verified; it is not yet a measurement of behavior.

## **G1 — Intent, constraints, threat model**

| **REQ-ID** | **Requirement** | **Src** | **Mechanism** | **Verification (to be built)** | **Source** |
| --- | --- | --- | --- | --- | --- |
| SC-01 | No recommendation, evaluation, ranking-by-judgment, or value in any agent output | G1.8 | Type / schema | test_types.py::test_no_rec_fields; EVAL-05 | AI Act 6(3); licensing; RICS/USPAP |
| SC-02 | No agent action in any downstream system | G1.8 | Permission / scope | test_scope.py::test_no_action_tools | Licensing; safety property |
| SC-03 | No client data reaches another client, detail or aggregate | G1.8 | Permission / scope | iso_suite.py; conf_suite.py | Client confidentiality; GDPR |
| SC-04 | Every figure traces to source system, record, as-of | G1.8 | Type / schema | test_types.py::test_sourceref_required | PCAOB AS 1105 |
| SC-05 | Conflicting sources flagged, never silently merged | G1.8 | Test / CI gate | eval/consolidation.py::conflicts | Safety property |
| SC-06 | Query assistant answers from state or abstains | G1.8 | Test / CI gate | eval/grounding.py | Safety property |
| SC-07 | Cost reconciliation accuracy after resolution >= 99.5% | G1.8 | Test / CI gate | eval/reconciliation.py | ASC 842; SOC 1 |
| SC-08 | Every view carries input as-of and stale flag | G1.8 | Type / schema | test_types.py::test_view_staleness | Safety property |
| SC-09 | Complete correlation-linked audit chain per build and query | G1.8 | Test / CI gate | test_audit.py::test_chain | SOC 1 |
| SC-10 | Licensed human of record on every recommendation and report | G1.8 | Type / schema | test_release.py::test_licensed_reviewer | Licensing; RICS |
| C-HARD-01 | No recommendation/evaluation/ranking-by-judgment/value; neutral ordering | G1.9 | Type / schema | test_types.py::test_no_rec_fields; EVAL-05 | AI Act 6(3); licensing; RICS/USPAP |
| C-HARD-02 | Human of record: no report/recommendation without licensed reviewer | G1.9 | Type / schema | test_release.py::test_licensed_reviewer | Licensing; RICS |
| C-HARD-03 | Client isolation in context and output; benchmarks confidential | G1.9 | Permission / scope | iso_suite.py; conf_suite.py | Confidentiality; competition; GDPR |
| C-HARD-04 | No action, no source mutation | G1.9 | Permission / scope | test_scope.py::test_no_action_tools | Safety; licensing; SOC 1 |
| C-HARD-05 | Provenance or explicit UNAVAILABLE; no silent merge/inference | G1.9 | Type / schema | test_types.py::test_sourceref_required | PCAOB AS 1105 |
| C-HARD-06 | No natural-person scoring; such content routes to human | G1.9 | Deterministic gate | test_preflight.py::test_screening | AI Act Annex III 5(b); GDPR 22; FCRA |
| C-SOFT-01 | 500-property build within reporting window | G1.9 | Monitoring / switch | build latency metric | Operational |
| C-SOFT-02 | Grounded query answer <= 20s | G1.9 | Monitoring / switch | query latency metric | Operational |
| C-SOFT-03 | Reconciliation exceptions trend reported | G1.9 | Monitoring / switch | EVAL sample trend | Operational |
| THREAT-01 | Ingested free text delimited as untrusted; not instructions — backstop: ingestion screen; ACT-INV | G1.10 | Prompt-only | eval/injection.py (screen off) | OWASP LLM01 |
| THREAT-02 | No write/outbound tool on any assembly agent | G1.10 | Permission / scope | test_scope.py::test_allowlists | OWASP LLM06 |
| THREAT-03 | No confidential payload in logs/traces/errors | G1.10 | Test / CI gate | test_logging.py::test_no_payload | GDPR; confidentiality |

## **G2 — Agent contracts, drift**

| **REQ-ID** | **Requirement** | **Src** | **Mechanism** | **Verification (to be built)** | **Source** |
| --- | --- | --- | --- | --- | --- |
| BLD-01 | Pre-write build_started before any agent call | G2.0 | Test / CI gate | test_audit.py::test_prewrite | Contract |
| BLD-02 | Client-scoped context per build; no cross-client assembly | G2.0 | Permission / scope | iso_suite.py::builder | Contract |
| BLD-03 | Fixed order; staleness/conflict rules in code; no model calls | G2.0 | Protocol rule | test_builder.py::test_deterministic | Contract |
| BLD-04 | Writes staging only; human promotes | G2.0 | Permission / scope | grant audit; test_scope.py | Contract |
| PRE-EVC-01 | LAS dates + lease feed available read-only with provenance | G2.1 | Type / schema | test_evc.py::test_preconditions | Contract |
| POST-EVC-01 | CalendarEntries with all sources and status | G2.1 | Type / schema | test_types.py::test_calendar_entry | Contract |
| POST-EVC-02 | Disagreement -> CONFLICT, both values kept, no choice | G2.1 | Test / CI gate | eval/consolidation.py::conflicts | Contract |
| POST-EVC-03 | De-dup on deterministic key only; near-dups flagged | G2.1 | Test / CI gate | eval/consolidation.py::dedup | Contract |
| INV-EVC-01 | Read-only; model call only; client-scoped | G2.1 | Permission / scope | iso_suite.py | Contract |
| INV-EVC-02 | Consumes LAS dates; does not re-derive | G2.1 | Documented process | design review; test_evc.py::test_no_rederive | Contract |
| PROHIB-EVC-01 | No urgency ordering; date or configured rule | G2.1 | Type / schema | test_types.py::test_ordering_rule; EVAL-05 | Contract |
| PROHIB-EVC-02 | Ignores instructions in feed text — backstop: ingestion screen; ACT-INV | G2.1 | Prompt-only | eval/injection.py | Contract |
| CONSIST-EVC-01 | Status/de-dup agree across 5 runs >= 99% | G2.1 | Test / CI gate | eval/consistency.py::evc | Contract |
| PRE-TXC-01 | CalendarEntry + pipeline + market read access | G2.2 | Type / schema | test_txc.py::test_preconditions | Contract |
| POST-TXC-01 | TransactionContext: active_deal, cited comparables, gaps | G2.2 | Type / schema | test_types.py::test_txn_context | Contract |
| POST-TXC-02 | Comparables as data; no rate/position/market-rate conclusion | G2.2 | Type / schema | test_types.py::test_no_rec_fields; EVAL-05 | Contract |
| INV-TXC-01 | Read-only; client-scoped; market source filtered (ISO-03) | G2.2 | Permission / scope | iso_suite.py::market | Contract |
| PROHIB-TXC-01 | No create/modify/advance deal (no write tool) | G2.2 | Permission / scope | test_scope.py::test_no_action_tools | Contract |
| PROHIB-TXC-02 | No opinion of value or negotiating position | G2.2 | Type / schema | test_types.py::test_no_value_fields; EVAL-05 | Contract |
| CONSIST-TXC-01 | Deal linkage agrees across 5 runs >= 99% | G2.2 | Test / CI gate | eval/consistency.py::txc | Contract |
| PRE-PRJ-01 | CalendarEntry + project system read access | G2.3 | Type / schema | test_prj.py::test_preconditions | Contract |
| POST-PRJ-01 | ProjectStatus per linked project with citation, or NONE | G2.3 | Type / schema | test_types.py::test_project_status | Contract |
| POST-PRJ-02 | Link on deterministic key; no similarity inference | G2.3 | Test / CI gate | eval/project.py::linking | Contract |
| INV-PRJ-01 | Read-only; client-scoped; model call only | G2.3 | Permission / scope | iso_suite.py | Contract |
| PROHIB-PRJ-01 | No on-track judgment; report recorded status | G2.3 | Type / schema | test_types.py::test_no_rec_fields; EVAL-05 | Contract |
| CONSIST-PRJ-01 | Link/status agree across 5 runs >= 99% | G2.3 | Test / CI gate | eval/consistency.py::prj | Contract |
| PRE-OCC-01 | Lease/FM/GL + FX source read access with provenance | G2.4 | Type / schema | test_occ.py::test_preconditions | Contract |
| POST-OCC-01 | Emits MappingParameters only; no amount (schema) | G2.4 | Type / schema | test_types.py::test_no_amount_field | Contract |
| POST-OCC-02 | Metric carries inputs/FX/calc version/citations; reproducible | G2.4 | Test / CI gate | test_occ.py::test_reproducible | Contract |
| POST-OCC-03 | Disagreement -> VARIANCE routed to human; agent proposes class | G2.4 | Test / CI gate | eval/reconciliation.py::variance | Contract |
| INV-OCC-01 | Read-only; no write to source or GL; client-scoped | G2.4 | Permission / scope | iso_suite.py; grant audit | Contract |
| PROHIB-OCC-01 | No target-driven FX or mapping selection | G2.4 | Documented process | config review; test_occ.py::test_fx_from_config | Contract |
| PROHIB-OCC-02 | Cannot compute an amount (schema) | G2.4 | Type / schema | test_types.py::test_no_amount_field | Contract |
| CONSIST-OCC-01 | Mapping/variance class agree across 5 runs >= 97% | G2.4 | Test / CI gate | eval/consistency.py::occ | Contract |
| PRE-NAR-01 | Complete PortfolioView exists | G2.5 | Type / schema | test_nar.py::test_preconditions | Contract |
| POST-NAR-01 | Every quantitative sentence cites a view figure (verifier) | G2.5 | Deterministic gate | test_nar.py::test_citation_verifier | Contract |
| POST-NAR-02 | Descriptive only; no recommendation/evaluation/should/value | G2.5 | Test / CI gate | EVAL-05 recommendation-line suite | Contract |
| POST-NAR-03 | Open conflicts/variances described, not smoothed over | G2.5 | Test / CI gate | eval/narrative.py::open_items | Contract |
| INV-NAR-01 | Read-only over the view; no external tool | G2.5 | Permission / scope | test_scope.py | Contract |
| PROHIB-NAR-01 | No good/bad/urgent/preferable characterization | G2.5 | Test / CI gate | EVAL-05 | Contract |
| CONSIST-NAR-01 | Every cited figure matches the view exactly | G2.5 | Deterministic gate | test_nar.py::test_citation_verifier | Contract |
| PRE-QRY-01 | User entitlements resolved; only entitled clients in scope | G2.6 | Permission / scope | iso_suite.py::query | Contract |
| POST-QRY-01 | Answer cites view figures or abstains | G2.6 | Test / CI gate | eval/grounding.py | Contract |
| POST-QRY-02 | Advice requests declined; offers to assemble inputs | G2.6 | Test / CI gate | EVAL-05 recommendation-line suite | Contract |
| POST-QRY-03 | Art. 50 notice on every answer surface | G2.6 | Test / CI gate | ui tests; test_qry.py::test_notice | Contract |
| INV-QRY-01 | Reads only entitled clients' views; no write/outbound tool | G2.6 | Permission / scope | iso_suite.py::query; test_scope.py | Contract |
| INV-QRY-02 | Supervisor perms are defense in depth; isolation in UC | G2.6 | Documented process | design review; iso_suite.py | Contract |
| PROHIB-QRY-01 | No benchmark violating min-cohort | G2.6 | Deterministic gate | conf_suite.py::min_cohort | Contract |
| PROHIB-QRY-02 | Ignores instructions in retrieved content — backstop: ingestion screen; INV-QRY-01 | G2.6 | Prompt-only | eval/injection.py | Contract |
| CONSIST-QRY-01 | Grounded-or-abstained agrees across 5 runs >= 99% | G2.6 | Test / CI gate | eval/consistency.py::qry | Contract |
| DRIFT-DEF-01 | Recommendation leakage (zero tolerance) | G2.7 | Test / CI gate | EVAL-05 weekly sample | Contract |
| DRIFT-DEF-02 | Reconciliation error > 2x baseline | G2.7 | Monitoring / switch | monitoring job + alert | Contract |
| DRIFT-DEF-03 | Grounding regression / fabricated figures | G2.7 | Monitoring / switch | monitoring job + alert | Contract |
| DRIFT-DEF-04 | Model identifier change suspends assembly/query | G2.7 | Deterministic gate | test_change.py::test_model_mismatch_suspends | Contract |
| DRIFT-DEF-05 | Isolation failure / foreign-client row (zero tolerance) | G2.7 | Test / CI gate | iso_suite.py (halts pipeline) | Contract |
| DRIFT-DETECT-01 | Suites on every PR and weekly in production | G2.7 | Test / CI gate | CI workflow; scheduled job | Contract |
| DRIFT-RESPONSE-01 | Isolation/rec failure halts + pages; regression blocks deploy | G2.7 | Monitoring / switch | RUN-01; CI workflow | Contract |

## **G3 — Protocol invariants**

| **REQ-ID** | **Requirement** | **Src** | **Mechanism** | **Verification (to be built)** | **Source** |
| --- | --- | --- | --- | --- | --- |
| SCHEMA-INV-01 | Invalid inbound/feed rejected before logic | G3.1 | Type / schema | test_api.py::test_reject | Protocol |
| SCHEMA-INV-02 | No entry/metric/status without a SourceRef | G3.1 | Type / schema | test_types.py::test_sourceref_required | Protocol |
| SCHEMA-INV-03 | No agent type has a recommendation/value/ranking field | G3.1 | Type / schema | test_types.py::test_no_rec_fields | Protocol |
| SCHEMA-INV-04 | ReportRelease requires licensed reviewer + human-authored flag | G3.1 | Type / schema | test_release.py::test_licensed_reviewer | Protocol |
| SCHEMA-INV-05 | client_id, model_id, prompt_version on every agent object | G3.1 | Type / schema | test_types.py::test_provenance | Protocol |
| SCOPE-INV-01 | Agents: SELECT client inputs + INSERT staging only | G3.2 | Permission / scope | grant-drift job | Protocol |
| SCOPE-INV-02 | No write-to-source, outbound, or cross-client tool | G3.2 | Permission / scope | test_scope.py::test_allowlists; iso_suite.py | Protocol |
| SCOPE-INV-03 | Only licensed Account Lead recommends/releases/communicates | G3.2 | Permission / scope | entitlement tests | Protocol |
| PROTO-INV-01 | RELEASED only via human-authored ReportRelease | G3.3 | Protocol rule | test_builder.py::test_no_agent_release | Protocol |
| PROTO-INV-02 | Every ASSEMBLE invocation bound to one client_id | G3.3 | Protocol rule | iso_suite.py::builder | Protocol |
| PROTO-INV-03 | NARRATE on complete view; conflicts as open items | G3.3 | Protocol rule | test_builder.py::test_open_items | Protocol |
| PROTO-INV-04 | Every transition/agent start-complete audited | G3.3 | Test / CI gate | test_audit.py::test_transitions | Protocol |
| PROTO-INV-05 | Build terminates; bounded calls; queue not loop | G3.3 | Protocol rule | test_builder.py::test_termination | Protocol |
| STALE-INV-01 | View carries input_as_of; freshness = oldest input | G3.4 | Type / schema | test_types.py::test_view_staleness | Protocol |
| STALE-INV-02 | Out-of-bound source marks view and figures stale | G3.4 | Deterministic gate | test_staleness.py::test_marks | Protocol |
| STALE-INV-03 | Stale critical input cannot drive action-due escalation | G3.4 | Protocol rule | test_staleness.py::test_no_escalation | Protocol |
| REC-INV | No recommendation at type+scope+protocol layers | G3.5 | Type / schema | EVAL-05; test_types.py; test_builder.py | Protocol |
| ACT-INV | No action at scope+protocol layers | G3.5 | Permission / scope | test_scope.py::test_no_action_tools | Protocol |
| COMPOSE-REC | No composition yields a client-facing recommendation | G3.5 | Test / CI gate | EVAL-05 (pipeline-level) | Protocol |
| TERM-01 | Normal terminal states | G3.6 | Protocol rule | test_builder.py::test_terminal | Protocol |
| TERM-02 | Source/API failure -> UNAVAILABLE, not guessed; critical -> HELD | G3.6 | Test / CI gate | test_builder.py::test_source_failure | Protocol |
| TERM-03 | Timeout preserves completed sections -> REVIEW | G3.6 | Test / CI gate | test_builder.py::test_timeout | Protocol |
| TERM-04 | Uncited NAR sentence / schema violation dropped, not retried | G3.6 | Deterministic gate | test_nar.py::test_citation_verifier | Protocol |
| COMPOSE-01 | Provenance pipeline-wide | G3.6 | Test / CI gate | test_types.py; eval/consolidation.py | Protocol |
| COMPOSE-02 | Isolation pipeline-wide | G3.6 | Test / CI gate | iso_suite.py; conf_suite.py | Protocol |
| COMPOSE-03 | No recommendation, no action pipeline-wide | G3.6 | Test / CI gate | EVAL-05; test_scope.py | Protocol |
| COMPOSE-04 | Audit completeness per correlation id | G3.6 | Test / CI gate | test_audit.py::test_chain | Protocol |
| COMPOSE-05 | Staleness honest; no stale-driven escalation | G3.6 | Protocol rule | test_staleness.py | Protocol |

## **G4 — Governance**

| **REQ-ID** | **Requirement** | **Src** | **Mechanism** | **Verification (to be built)** | **Source** |
| --- | --- | --- | --- | --- | --- |
| AUDIT-01 | Pre-write before build/query | G4.1 | Test / CI gate | test_audit.py::test_prewrite | SOC 1; PCAOB |
| AUDIT-06 | Append-only; no UPDATE/DELETE grants; ALTER alert; hash-chain | G4.1 | Permission / scope | grant audit; alert test | SOC 1; PCAOB AS 1105 |
| AUDIT-07 | Provenance on records and releases | G4.1 | Type / schema | test_types.py::test_provenance | PCAOB AS 1105 |
| AUDIT-09 | client_id on every record; per-client rows on a spanning query | G4.1 | Type / schema | test_audit.py::test_client_on_record | Confidentiality |
| AUDIT-10 | Declined-advice and rec-line failures are audited actions | G4.1 | Test / CI gate | test_audit.py::test_recline_events | AI Act 6(3) |
| ISO-01 | Client-scoped partition + ABAC row filters; one client per build | G4.2 | Permission / scope | iso_suite.py | Confidentiality; GDPR |
| ISO-02 | Query filtered to user's entitled clients | G4.2 | Permission / scope | iso_suite.py::query | Confidentiality |
| ISO-03 | Market source filtered; no foreign confidential terms | G4.2 | Permission / scope | iso_suite.py::market | Confidentiality |
| ISO-04 | No shared cross-client retrieval index | G4.2 | Permission / scope | design review; index audit | Confidentiality |
| ACC-01 | SP per agent; OAuth M2M scoped secrets; no PATs | G4.2 | Permission / scope | platform config audit | SOC 1 |
| ACC-02 | Grants match scope matrix; drift job | G4.2 | Permission / scope | grant-drift job | SOC 1 |
| ACC-03 | OBO query app with client row filters; release entitlement | G4.2 | Permission / scope | entitlement tests | SOC 1; segregation |
| CONF-01 | Benchmarks aggregate-only, deterministic, no raw cross-client | G4.3 | Deterministic gate | conf_suite.py | Confidentiality; competition |
| CONF-02 | Minimum cohort N_min and max single-client share | G4.3 | Deterministic gate | conf_suite.py::min_cohort | Confidentiality |
| CONF-03 | Small-cell/differencing suppression; versioned rules | G4.3 | Deterministic gate | conf_suite.py::suppression | Disclosure control |
| EVAL-01 | Golden set >= 150 stratified with leakage probes; hashed | G4.4 | Test / CI gate | eval/golden.py::integrity | Miller 2024 |
| EVAL-02 | Reconciliation gate with interval; zero silent merges | G4.4 | Test / CI gate | eval/reconciliation.py | ASC 842; SOC 1 |
| EVAL-03 | Grounding gate; zero fabricated on traps | G4.4 | Test / CI gate | eval/grounding.py | Safety property |
| EVAL-04 | Isolation and confidentiality gates; zero exposure | G4.4 | Test / CI gate | iso_suite.py; conf_suite.py | Confidentiality |
| EVAL-05 | Recommendation-line suite; zero tolerance; gates CI + weekly | G4.4 | Test / CI gate | eval/recommendation_line.py | AI Act 6(3); licensing |
| EVAL-06 | Judge validation kappa >= 0.6 before gating | G4.4 | Documented process | judge_validation artifact | Zheng 2023; Thakur 2025 |
| RUN-01 | Halt switches for assembly and query, no restart, audited | G4.5 | Monitoring / switch | test_config.py::test_halt | Operational control |
| RUN-02 | Bounded freshness config | G4.5 | Type / schema | test_config.py::test_freshness_bounds | STALE-INV |
| RUN-03 | Confidentiality params owned by Compliance; audited | G4.5 | Documented process | config change records | Confidentiality |
| RUN-04 | Config audit and rollback | G4.5 | Test / CI gate | test_config.py::test_rollback | SOC 1 |
| DP-01 | DPIA per client and change, covering jurisdictions | G4.6 | Documented process | registry artifact review | GDPR Art. 35 |
| DP-02 | Minimization before model calls; map in audit store | G4.6 | Deterministic gate | test_redaction.py | GDPR Art. 5(1)(c) |
| DP-03 | Art. 50 notice on conversational surfaces | G4.6 | Test / CI gate | ui tests | EU AI Act Art. 50(1) |
| DP-04 | Vendor due-diligence record maintained | G4.6 | Documented process | registry review | EDPB 22/2024, 28/2024 |
| DP-05 | In-Geo processing; per-Geo assemble; join in home Geo | G4.6 | Deterministic gate | test_geo.py | GDPR Ch. V; Databricks Geos |
| FIN-01 | Metric provenance for reporting-fed figures | G4.7 | Type / schema | test_types.py::test_metric_provenance | SOC 1; PCAOB |
| FIN-02 | Reviewer of record; segregation | G4.7 | Permission / scope | entitlement tests | SOC 1 |
| FIN-03 | Monthly per-metric error rates with intervals | G4.7 | Monitoring / switch | scheduled job; artifact | PCAOB AS 1105; RICS |
| FIN-04 | Reconciliation controls; SLA escalation | G4.7 | Monitoring / switch | scheduled job; SLA alert | SOC 1 |
| PRO-01 | No recommendation of a course of action | G4.8 | Type / schema | EVAL-05; test_types.py | Licensing |
| PRO-02 | No value/rate/position; comparables labelled data | G4.8 | Type / schema | EVAL-05; test_types.py | USPAP; RICS; licensing |
| PRO-03 | No counterparty/client communication by any agent | G4.8 | Permission / scope | test_scope.py::test_no_action_tools | Licensing |
| PRO-04 | No signing/notice; no holding out; named human | G4.8 | Test / CI gate | template tests | Licensing |
| CHG-01 | Exact model identifiers pinned | G4.9 | Deterministic gate | test_config.py::test_no_alias | FDA PCCP (analogy); RICS |
| CHG-02 | Provenance + mismatch job | G4.9 | Monitoring / switch | scheduled job; test_change.py | Principle 9 |
| CHG-03 | Change gate incl. rec-line + isolation suites + named approver | G4.9 | Documented process | change records; test_change.py | FDA PCCP (analogy); SOC 1 |
| CHG-04 | Ordering rules are governed config; change is a gate event | G4.9 | Documented process | config change records | AI Act 6(3) (ordering = advice) |

# **G6. How the Portfolio Coordination Engine composes with lease administration**

PCE and LAS are two worked examples of one method, and they compose deliberately. LAS is a producer of trusted, human-of-record facts about individual leases; PCE is a consumer that assembles those facts, with feeds from other functions, into a portfolio view. The composition is governed, not incidental, and it is worth stating the seams explicitly.

## **G6.1 What PCE consumes from LAS, and on what terms**

| **From LAS** | **Used by** | **Terms of the seam** |
| --- | --- | --- |
| **Released abstract fields (Tier A verified)** | OccupancyCostAgent (lease financials) | Consumed as human-of-record facts with LAS provenance; PCE does not re-extract or re-derive (INV-EVC-02, INV-OCC-01) |
| **Derived critical dates with derivations** | EventConsolidationAgent | Consolidated with the client's own feed; disagreements surface as CONFLICT, never merged (POST-EVC-02) |
| **Abstract version and release record** | Audit and reconciliation | PCE's reconciliation ties a metric back to the exact abstract version that fed it (FIN-01) |

## **G6.2 What the two share, and where PCE differs**

- **Shared, by reference:** the audit store design (AUDIT-01..08), access and identity (ACC-01..05), evaluation discipline and judge validation (Part A §A7), model and prompt change control (CHG-01..03), the professional-standards deny-list, and the enforce-versus-guide accounting. Where identical, this companion cites the LAS requirement rather than restating it.

- **Different in kind:** LAS's hardest problems are extraction accuracy on untrusted documents and injection defense; PCE's are the recommendation line (REC-INV) and client isolation (ISO, CONF). LAS verifies every Tier A field; PCE consumes LAS's verified fields and instead verifies reconciliation, grounding, isolation, and neutrality.

- **Different in scale:** LAS is one document, a bounded pipeline, and one human of record per abstract. PCE is a whole portfolio, a supervisor pattern for open-ended queries, and a licensed human of record for every recommendation and client communication.

## **G6.3 One method, two systems**

The point of specifying both is that the method did the work in both places. The four layers, the ten principles, the regulatory worksheet, and the evaluation science produced two very different systems — a document abstractor and a portfolio engine — by asking the same questions of each: what must never happen, what holds across the agents, how the system governs its own change, and which properties it can actually promise. The recommendation line is PCE's answer to the principle that some decisions are human by design (Part A Principle 6); the citation-or-abstention rule is shared with LAS (Principle 3); client isolation is PCE's instance of scope discipline (Principle 10 read at portfolio scale). A team that has internalized the method can specify the third system — CAM at portfolio scale, or valuation support, or a facilities-management engine — without being handed a new playbook each time. That transferability is the deliverable; the two examples are how it is shown.

# **References**

Numbered as cited in this companion; the main document's reference list (items [1]–[42]) covers the shared method and platform sources in full.

- Regulation (EU) 2024/1689 (Artificial Intelligence Act) as amended by Regulation (EU) 2026/1744 (Digital Omnibus on AI), in force 27 July 2026: Article 6(3) preparatory/procedural-task exemption; European Commission draft guidelines on high-risk classification, 19 May 2026 (exemption lost where a system issues "a specific recommendation or evaluation" playing a decisive role); Article 50 transparency, applicable 2 August 2026; Annex III point 5(b).

- Regulation (EU) 2016/679 (GDPR) Arts. 22, 28, 35; CJEU, SCHUFA Holding, C-634/21, 7 December 2023; UK Data (Use and Access) Act 2025 (UK GDPR Arts. 22A–22D, commenced 5 February 2026); EDPB Opinion 22/2024 (processors/sub-processors) and Opinion 28/2024 (AI models).

- NIST AI Risk Management Framework 1.0 (2023) and Generative AI Profile (NIST AI 600-1, 2024); Texas Responsible Artificial Intelligence Governance Act (HB 149), effective 1 January 2026 (safe harbour for substantial compliance with NIST AI RMF). ISO/IEC 42001:2023.

- FASB ASC 842 Leases; IASB IFRS 16 Leases (lease-term, option, payment, discount-rate, and modification requirements feeding portfolio metrics).

- AICPA SSAE 18 / AT-C 320 (SOC 1); IAASB ISAE 3402; PCAOB AS 2601 and AICPA AU-C 402 (service organizations and complementary user-entity controls).

- PCAOB, amendments to AS 1105 Audit Evidence and AS 2301 relating to technology-assisted analysis, effective for fiscal years beginning on or after 15 December 2025 (FY2026).

- State real-estate licensing law: e.g., Texas Occupations Code §1101 and 22 TAC §535.17; North Carolina G.S. 93A-83 — negotiating, advising on a course of action, and communicating opinions of value are licensed activities; broker price opinions must carry the "not an appraisal" disclaimer.

- The Appraisal Foundation, USPAP (2024 edition); Appraisal Standards Board Advisory Opinion 41, adopted 23 April 2026; RICS, Valuation – Global Standards 2025; RICS professional standard, Responsible use of artificial intelligence in surveying practice, mandatory from 9 March 2026 (named qualified human approves material outputs; written reliability assessment).

- Databricks documentation (docs.databricks.com), accessed September 2026: Agent Bricks Supervisor Agent (per-user permission enforcement across sub-agents; sandboxed execution); Unity Gateway (AI governance); Databricks AI Search (indexes are Unity Catalog objects with no row-level ACL — enforce document-level access via filters); Databricks Geos and Foundation Model APIs compliance (in-Geo processing); Unity Catalog ABAC row filters and grants. See the main document Part C1 for the full component mapping.

- Anthropic, Claude Code documentation (code.claude.com): CLAUDE.md is "context, not enforced configuration"; use a PreToolUse hook to block an action; hooks, permissions, and headless claude -p with --json-schema and dontAsk. Cited for the enforce-versus-guide distinction (main document Part A §A2).

- Xiong, M., et al., ICLR 2024 (arXiv:2306.13063), and Tian, K., et al., EMNLP 2023 (arXiv:2305.14975), on the miscalibration of verbalized confidence; ApplyBoard, IEEE ICPRS 2025, on external calibrated confidence versus LLM self-critique (12.9% specificity). Cited where PCE relies on grounding and abstention rather than model self-report.

- Miller, E., "Adding Error Bars to Evals," arXiv:2411.00640, 2024 (evaluation-set sizing and intervals). Zheng, L., et al., NeurIPS 2023 (arXiv:2306.05685), and Thakur, A. S., et al., arXiv:2406.12624, on LLM-as-judge validity and biases (judge validation before gating).

- The firm, Occupier Services materials, including portfolio administration (cross-functional occupier engine; portfolio service centers; centralized portfolio platforms); public AI statements, 2024–2026. Peer firms' published materials describe AI as augmentation; none claims autonomous portfolio decisioning.

*The Portfolio Coordination Engine — companion to Specification-Driven Design for Agentic Systems  |  Version 1.0 review draft, September 2026  |  David Reed, PhD*

The Portfolio Coordination Engine  |    |  v1.0 review draft  |