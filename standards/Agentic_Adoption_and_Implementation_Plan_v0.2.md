# Agentic Governance — Adoption and Implementation Plan

**Document:** v0.2 — working draft\
**Date:** 2026-09-29\
**Owner:** AI Product Owner (David Reed, PhD)\
**Executive sponsor:** head of data *[to confirm]*\
**Status:** Working draft for review. Informative: every requirement this plan relies on lives in a specification and is cited there.

---

## How to use this document

This plan says how the firm puts the agentic-governance corpus into operation: who does what, in what order, and by when.

- **§1–§6** set the frame: scope, capabilities, calendar and organization.
- **§7–§10** are the four operating procedures that run from Wave 1 onward: onboarding a new product, bringing a live agent under the standards, exceptions, and changes to an agent's autonomy.
- **§11–§17** cover pilots, people, platform work, resources, measures, risks and the executive decisions.

Each procedure states what starts it, who owns it, its steps, what it produces and when it is finished, with a figure showing the flow. Where this plan and a specification differ, the specification governs and the plan is corrected. Inputs still needed from named people are listed in §0.2.

---

## 0. Document control

### 0.1 Version history

| Version | Date | Change |
|---|---|---|
| v0.1 | 2026-09-29 | Outline: thirteen sections, capability map, four waves, executive decisions |
| v0.2 | 2026-09-29 | Working procedures: sections written as steps, owners, outputs and exit criteria; four procedures added (§7–§10); seven figures with sources (Appendix B); calendar crosswalk (Appendix A); outside references removed except regulatory deadlines |

### 0.2 Open inputs

| # | Input | Needed for | Owner | By |
|---|---|---|---|---|
| I-1 | Executive sponsor confirmed | §6, §17 | head of data | 13 Oct 2026 |
| I-2 | AIGB seat holders named | §6 | Executives | 13 Oct 2026 (31 Oct if the interim period is extended) |
| I-3 | Agent inventory results | §2, §8 | Vendor Control Owner (interim: Harness Engineering) | 31 Oct 2026 |
| I-4 | Platform components confirmed; evaluation and trace platforms chosen | §4, §13 | Platform Engineering | 31 Oct 2026 |
| I-5 | Work-package estimates | §13, §14 | Platform Engineering; AI Security Reviewer | 31 Oct 2026 |
| I-6 | Pilot business sponsors | §11 | Business-line leaders | 31 Oct 2026 |
| I-7 | Program office lead | §6 | Executive sponsor | 1 Nov 2026 |
| I-8 | Finance partner | §14 | Finance | 1 Nov 2026 |
| I-9 | HR / L&D partner and training time per role | §12 | HR | 1 Nov 2026 |

### 0.3 Review and approval

The plan is reviewed at each wave exit (§5.2) and at the AIGB's quarterly sitting (Harness §2.1; Workflow §11). The AIGB approves it once chartered; until then the interim Board does.

---

## 1. Summary

- **What is being stood up.** The corpus — CRISP-AG, the Agentic PRD Standard, SDD, the Harness Specification, the Vendor Control Specification (VCS) and the Agentic Security Specification (SEC), bound by the Agentic Delivery Workflow — moved from documents into operation: a chartered board, a shared platform, product teams working to the Workflow, and every production agent registered and under control.
- **By when.** Four waves from 29 Sep 2026 to 30 Sep 2027 (§5), ahead of EU AI Act Annex III obligations on 2 Dec 2027.
- **How.** Four procedures run throughout: onboarding a new product (§7), bringing a live agent under the standards (§8), exceptions and renewals (§9), and changing an agent's autonomy (§10).
- **What is needed now.** Ten decisions (§17). The first three fall due on 13 Oct 2026, when the interim Board and exception EX-01 lapse.
- **Where things stand.** Standard §0.5 records what is running today and what is specified only.

---

## 2. Starting point — baseline

**Owner:** AI Product Owner, with the Vendor Control Owner. **When:** Wave 0, complete by 31 Oct 2026.

| Step | Action | Output |
|---|---|---|
| 2.1 | Record the implementation status of each element of the corpus as *specified*, *implemented* or *demonstrated* (Standard §0.5) | Implementation-status table |
| 2.2 | Inventory every agent running or configured on a vendor service: runtime, model tier, invoking identities and triggers, three months' spend, whether a cap exists; confirm each live Microsoft agent holds a complete Agent 365 record (VCS §8.1) | Agent inventory |
| 2.3 | Write the baseline incident retrospective in the Harness runbook's incident form (VCS §8.1) | Retrospective |
| 2.4 | Set the current state of each capability in §4 | Capability baseline for §15 |

**Done when** all four outputs are filed in the governed repository and noted at the first AIGB sitting.

---

## 3. Target state and scope

**Target date:** 30 Sep 2027 (end of VCS Phase 4).

**Target state** — true for every production agent:

- registered, with its own Entra Agent ID and Agent 365 record (Standard S3.1);
- a DAS position for every action, each enforced by a declared mechanism (Standard H8, H10);
- running under the managed harness inside an isolation boundary (Harness HRN-01..11; SEC-10);
- a declared model tier and an enforced spend cap (VCS VC-01, VC-02; Harness HRN-12);
- a document set in its correct form, Full or Lite, with every gate decision in the registry (Standard §9; Workflow W0–W7);
- no exception past its expiry (Harness §2.1).

**Scope:** agents the firm builds; agents the firm configures on a vendor service, where the VCS "always" items apply in either form (Standard §1.2); and vendor agents the firm relies on, to the extent of the firm's configuration and reliance (Standard §1.3). Out of scope: Standard §1.3.

---

## 4. Capability map

What gets built, on what, by whom. The *Today* column is refreshed at each wave exit.

| Capability | Required by | Platform component | Owner (role) | Today | Wave |
|---|---|---|---|---|---|
| Agent inventory and registry | Standard S3.1; CRISP-AG §5.5; Workflow W0 | Registrar and `registry/`; Agent 365 registry | AI Product Owner; Platform Engineering | Registrar built; registry empty | 0–1 |
| Agent identity and access | Standard S3.1, S3.6; SEC-17 | Microsoft Entra Agent ID; Conditional Access for agents; Agent 365 | AI Security Reviewer | Specified; migration date open (O5) | 1 |
| Delegation authority (autonomy per action) | Standard H8; CRISP-AG §5.1 | `das.yaml` in each product repository; enforced through permissions and gateway policy | AI Product Owner; Legal for PROHIBITED rows | Specified; worked sets only | 1 |
| Specification and evidence set | Standard §3–§9; Kit; Workflow | Kit templates and `gates.py`; the Assembler; GitHub | AI Product Owner | Demonstrated in rehearsal | 1 |
| Evaluation and red team | Standard S2; Harness Gate 3; SEC-14 | Evaluation harness *[platform to choose — I-4]*; adversarial suites in CI | Eval Owner | Suites exist for the two agents | 1–2 |
| Runtime guardrails and isolation | Harness HRN-01..11; SEC-10; MRB-1 | Managed settings; runner image with an OS-level boundary | Harness Engineer | Specified; not enforced on the build workstation | 1 |
| Spend and model-tier control | Harness HRN-12; VCS VC-01, VC-02; Standard S5.5 | Unity Gateway budgets; PPAC and M365 billing limits; Anthropic Console and Enterprise caps | Vendor Control Owner; Finance partner | Phase 0 caps being switched on | 0–3 |
| Vendor register and profiles | VCS VC-03..VC-05 | Approved AI Service Register; Vendor Service Profiles; Vendor Change Register | Vendor Control Owner | Draft | 1–2 |
| Audit and tamper-evidence | Standard S3.5; SEC-04; Harness HRN-06 | Registrar hash chain; off-host anchor *[to build]*; ledgers | AI Security Reviewer | Chain on host; anchor not built | 2 |
| Observability | Harness HRN-07; Standard S5.1 | OpenTelemetry GenAI conventions; trace platform *[to choose — I-4]* | Harness Engineer | Specified | 1–2 |
| Change control and CI | Standard §8.3; Workflow §7, §11 | GitHub organization, rulesets, CI suites | Platform Engineering | Transitional account (EX-02) | 0–1 |
| Human oversight and workforce impact | Standard H8, S5.6; CRISP-AG §5.7 | Reviewer queues; reviewer-behavior metrics | Business Owner; AI Risk Officer | Specified | 2 |
| Regulatory classification and notices | Standard S4; Harness §6.3 | Per-product S4 records; Art. 50 disclosure field in message schemas | Legal; Data Protection Officer | Specified | 1–2 |
| Halt, incident and rollback | Standard S5.2–S5.4; Harness Gate 4 | Kill switches; runbooks; rollback to the last passing configuration | Platform Engineering | Specified | 2 |
| Training and AI literacy | EU AI Act Art. 4; Standard S5.6 | Role training (§12) | AI Product Owner; HR / L&D | Course design started | 0–2 |

---

## 5. Roadmap — one calendar, four waves

![Figure 1 — One calendar](diagrams/A1_one_calendar.png)

*Figure 1. The four waves (the Vendor Control Specification's phases) and what lands in each lane. Regulatory deadlines are fixed points the waves must meet. Appendix A maps the Harness Specification's day-count roadmap onto the same dates.*

### 5.1 The waves

| Wave | Dates | Deliverables | Exit criteria | Accountable |
|---|---|---|---|---|
| 0 — Decide and stabilize | 29 Sep – 31 Oct 2026 | AIGB chartered; EX-02 approved or replaced; decisions 1–6 and 10 taken (§17); agent inventory (§2); existing caps switched on — Copilot Studio agent limits, M365 billing-policy budgets, Unity Gateway budgets in alert mode, Anthropic Console and Enterprise limits (VCS §8.1); the firm GitHub organization requested; O5 identity migration date set; pilots chosen | Board sitting held and minuted; inventory filed; every live agent has a cap or is listed as a gap | Executive sponsor |
| 1 — Define and pilot | 1 Nov 2026 – 31 Jan 2027 | Change Set A ratified, including VCS and SEC; two pilots through W0–W7 (§7); one live agent through the retrofit procedure (§8); managed harness on runners; Entra Agent ID registration path; OpenTelemetry and ledgers; first red team; T6 screen live before 1 Jan 2027 | Change Set A merged; register published with postures for all current services; Vendor Service Profiles current; pilots with three months of cost-per-unit data; substitution suite run once on a pilot (VCS §8.2) | AI Product Owner |
| 2 — Gate every new product | 1 Feb – 30 Apr 2027 | Change Set B; gates check the artifacts for every new product — VSP and register row at W0, tier justification at Gate 1, budget with an 80% alert before production; alerts on all production agents; Vendor Change Register live; retrofit list agreed; off-host audit anchor; EU AI Act tier determined across the portfolio | Change Set B merged; first product through W0 and Gate 1 with the new checks; an alert exercised end to end on each plane; retrofit list agreed; first quarterly review of the register (VCS §8.3) | AI Risk Officer |
| 3 — Enforce and retrofit | 1 May – 31 Jul 2027 | Change Set C; hard caps and tier table on every production agent; retrofit program, one agent at a time (§8); enforcing-share threshold set from three products (Standard decision Q12); first substitution drill | Every production agent capped and tiered, or under a logged exception; premium-tier share within its ceiling two months running; exit ADRs for all dependencies; drill completed and timed (VCS §8.4) | AI Product Owner |
| 4 — Sustain | 1 Aug – 30 Sep 2027 | Change Set D; thresholds re-baselined; annual cadence begins (VSP review, concentration report, substitution drill, re-tiering review); ISO/IEC 42001 alignment evidence pack (VCS §8.5); specifications leave "publish candidate" | Twelve months of telemetry; open items closed or carried with owners; evidence pack assembled; next year's calendar published | Executive sponsor |

### 5.2 Wave-exit review

| Step | Action | Owner |
|---|---|---|
| 1 | Two weeks before the wave ends, compile the evidence for each exit criterion, with a link to where it is filed | Program office |
| 2 | Mark each criterion met, met with a named action, or not met | Wave's accountable owner |
| 3 | AIGB reviews and decides: next wave starts, or the current wave is extended with named actions and a new date | AIGB |
| 4 | Registrar records the decision; §4 *Today* column and §15 measures are refreshed | Program office; Registrar |

---

## 6. Operating model — who runs it

![Figure 2 — Operating model](diagrams/A2_operating_model.png)

*Figure 2. The board approves gates and receives evidence. A product team owns each agentic product end to end, whichever of the three onboarding paths it takes. The platform team runs the shared services every product consumes; the enabling team coaches teams until they are self-sufficient; the program office runs the plan with the vendor, finance and HR partners.*

### 6.1 AI Governance Board

As proposed in the Approvals Operating Model §2.2 (to be settled as Harness HS-10):

| Item | Arrangement |
|---|---|
| Seats | Chair; AI Risk Officer; Data Protection Officer; Legal; at least one Business Owner; at least one member holding no Workflow role on any product in flight |
| Chair | One chair and one named deputy; the chair's instruction is the Board's decision and is what the Registrar records |
| Quorum | The chair plus two members, at least one of whom holds no role on the product under decision |
| Recusal | A member who is the AI Product Owner, AI Risk Officer, Eval Owner or Architect of the product presents but does not vote |
| Decision rule | Consensus of those voting; otherwise the chair decides and the dissent is recorded |
| Outcomes | Approved · approved with conditions · returned |
| Conditions | Written as exceptions (§9); a condition that lapses unrenewed reopens the gate it conditioned |
| Cadence | On request for gate decisions; quarterly for the standing review |

### 6.2 Roles

The Workflow's eleven roles (Workflow §3), each bound to a firm function and a named holder:

| Role | Owns | The firm function | Holder |
|---|---|---|---|
| AI Governance Board | Gates 1 and 4; exceptions; ratification | Board (§6.1) | I-2 |
| AI Product Owner | The hub; W0, W1 and W7 outcomes | Per product | Per product at W0 |
| Business Owner | Accepts the business outcome at W7 | Business line | Per product at W0 |
| AI Risk Officer | Gates 0 and 3; tier determinations; change-gate approvals | *[to assign — must not be the AI Product Owner]* | I-2 |
| Architect | S1; the orchestration section; ADRs | Per product | Per product at W0 |
| Eval Owner | S2; suites; judge validation | Per product (accountable holder and responsible engineer) | Per product at W0 |
| AI Security Reviewer | S3; threat model; Gate 2; red team | Security | *[to assign]* |
| Data Protection Officer | S4 with the AI Risk Officer; DPIA; T5 | Privacy | *[to assign]* |
| Harness Engineer | Harness binding; ledgers; telemetry; deployment | Platform Engineering | *[to assign]* |
| Legal | PROHIBITED and HUMAN-ONLY DAS rows with a legal source | Legal | *[to assign]* |
| Vendor Control Owner | Register, Vendor Service Profiles, Vendor Change Register | *[open — Standard O11]*; interim Harness Engineering | Interim holder |

### 6.3 Teams

| Team | Responsibilities | Works with product teams by |
|---|---|---|
| Product team (one per agentic product) | Owns the agent and its document set end to end; runs §7 or §8, and §9–§10 as needed | — |
| Platform team | Runs the shared services in §4: identity, runtime harness, spend caps and tiers, evaluation harness, registry, observability, source control and CI | Providing them as services with documented interfaces |
| Enabling team (AI Delivery) | The Assembler and Kit; playbook coaching; role training; reader tests | Working alongside a team until it is self-sufficient, then stepping back |
| Program office | The plan, waves, wave-exit reviews, reporting | Tracking each product's progress and blockers |
| Partners | Vendor Control Owner; Finance partner; HR / L&D | As named in §12–§14 |

### 6.4 Cadence

| Forum | Frequency | Inputs | Outputs |
|---|---|---|---|
| AIGB standing review | Quarterly | §15 measures; open exceptions; register; risks | Decisions; exceptions renewed or closed; plan changes |
| AIGB gate sitting | On request | Gate evidence | Gate outcome, recorded by the Registrar |
| Wave-exit review | End of each wave | Exit evidence (§5.2) | Next wave, or extension with actions |
| Vendor-terms review | Monthly (VCS §8.2) | Vendor Change Register | Register updates; "vendor change absorbed" deltas |
| Program stand-up | Weekly | Product status; blockers | Actions with owners |

### 6.5 Separation of duties

The AI Product Owner and the AI Risk Officer are different people on any product (closes EX-01). No one approves a gate on a product where they hold a Workflow role (§6.1, recusal).

---

## 7. Procedure — onboarding a new product

![Figure 3 — Onboarding a new product](diagrams/A3_onboarding_new_product.png)

*Figure 3. From request to Gate 0. The Assembler drafts the W0 packet and tags every statement; people decide. A returned gate goes back to the AI Product Owner with reasons.*

**Applies to:** any new agent the firm builds or configures. **Owner:** AI Product Owner. **Starts with:** a request — the Data / AI Product Specification Sheet (v3.1 or later), or the Assembler's ten-question interview.

| Step | Action | Owner | Evidence (Workflow W0 exit check) |
|---|---|---|---|
| 1 | Submit the request | Requester | Request on file |
| 2 | Apply the applicability test (Standard §1.2). If the system is not agentic, it leaves this procedure and follows normal IT and SOC controls | AI Product Owner | Recorded decision |
| 3 | Run the Assembler to draft the W0 packet: intended use, proportionality worksheet (T1–T7), the six H9 rows, DAS, safety property and invariants — each statement tagged to its source or marked `[draft]` | AI Product Owner (the Assembler drafts) | Draft packet on a review branch |
| 4 | Confirm or correct every drafted item; answer T1–T7 and the T6 screen; record the agent class; declare conflict handling; name the Eval Owner | AI Product Owner | W0-1, W0-4, W0-6, W0-7, W0-9, W0-10, W0-11, W0-12 |
| 5 | Select the form: any trigger → Full; none → Lite; mark per-spoke promotions (Standard §9.3) | AI Product Owner | W0-4 |
| 6 | Obtain reviews where needed: Data Protection Officer for personal data and DPIA (T5); Legal for PROHIBITED and HUMAN-ONLY rows with a legal source; Vendor Control Owner for vendor rows | DPO; Legal; Vendor Control Owner | W0-5, W0-11, W0-13 |
| 7 | Approve Gate 0: EU AI Act tier and applicability per geography, NIST GAI review, all thirteen exit checks evidenced; sign the worksheet with the AI Product Owner | AI Risk Officer | W0-2, W0-3; signed worksheet |
| 8 | Record: registry pre-entry (instructed by the AI Risk Officer) and the Gate 0 record (instructed by the Board chair) | Registrar | W0-8; registry and gate records |

**Outputs:** W0 packet; signed proportionality worksheet; registry pre-entry; Gate 0 record.
**Done when** Gate 0 is recorded. The product then proceeds through W1–W7 (Workflow §5), with each gate decision recorded by the Registrar.
**If returned:** the AI Risk Officer states the reasons; the AI Product Owner revises from step 4.

---

## 8. Procedure — bringing a live agent under the standards

![Figure 4 — Bringing a live agent under the standards](diagrams/A4_retrofit_live_agent.png)

*Figure 4. A live agent keeps running while it is brought under the standards. Open gaps are covered by a time-limited exception with a compensating control. If the work stalls past the exception's expiry, the agent comes out of production.*

**Applies to:** any agent in production, or configured on a vendor service, before its product passed W0–W7. **Owner:** the agent's AI Product Owner (assigned at step 2 if there is none). **Starts with:** the agent's row in the inventory (§2.2).

| Step | Action | Owner | Output |
|---|---|---|---|
| 1 | Confirm the inventory row: runtime, model tier, identities, triggers, three months' spend, cap or none | Vendor Control Owner | Inventory row |
| 2 | Triage: applicability (Standard §1.2), triggers T1–T7, agent class → Full or Lite; assign an AI Product Owner | AI Product Owner; AI Risk Officer | Triage record |
| 3 | Assess the gap against each control: registration (S3.1), spend cap (VC-01), model tier (VC-02), Vendor Service Profile (VC-03), DAS (H8), harness controls (HRN-01..12), evaluation suites (S2) | AI Product Owner; Harness Engineer | Gap list, one row per control |
| 4 | Agree the retrofit order across all live agents with their product owners; note it at the AIGB (VCS §8.3) | Program office; AIGB | Retrofit list |
| 5 | Raise an exception for each open gap (§9): clause, owner, expiry within 90 days, compensating control. For a configured agent with no enforceable cap, the compensating control is the DAS ceiling of VC-06 (VCS §8.4) | AI Product Owner; AI Risk Officer | Recorded exceptions |
| 6 | Retrofit while the agent runs: draft the document set (the Assembler can draft from existing documentation), install the controls, build the suites — one agent at a time | Product team; platform team | Document set; controls in place |
| 7 | Cutover review: Gate 3 and Gate 4 evidence; exceptions closed | AI Risk Officer; AIGB | Gate records |
| 8 | Registered and monitored: registry entry complete; W7 monitoring; all further changes through the change gate (Standard §8.3) | Product team; Registrar | Registry entry |

**If the retrofit is not done before an exception expires:** renew once by re-approval (§9, step 7) if the work is nearly done; otherwise the agent is taken out of production (Harness §2.1).
**Done when** step 8 is complete and no exception remains open for the agent.

---

## 9. Procedure — exceptions and renewals

![Figure 5 — Exceptions and renewals](diagrams/A5_exceptions_and_renewals.png)

*Figure 5. Every deviation is a written, recorded, time-limited exception. The Registrar scans for expiries; at expiry the exception is closed, renewed by re-approval, or lapses.*

**Applies to:** any deviation from a specification — relaxing a control, skipping a gate deliverable, or running an agent outside the HRN controls (Harness §2.1). **Owner:** the AI Product Owner of the affected product. **Starts with:** a gap that cannot be closed before the next gate or deadline.

| Step | Action | Owner |
|---|---|---|
| 1 | Draft the exception with all five fields: (a) the clause waived, (b) the business justification, (c) a named accountable owner, (d) an expiry no more than 90 days out, (e) the compensating controls | AI Product Owner |
| 2 | Review for completeness and for the adequacy of the compensating control; return if incomplete | AI Risk Officer |
| 3 | Decide: approved, approved with conditions, or returned | AIGB |
| 4 | Record the EXCEPTION, instructed by the AI Risk Officer; the record is append-only and mirrored into the product's H0 | Registrar |
| 5 | Operate under the waiver with the compensating controls in force; the exception is listed at each quarterly review | Product team |
| 6 | Expiry scan: seven days ahead, the Registrar notifies the owner with the facts only | Registrar |
| 7 | At expiry: **close** if the control is now met; **renew** by re-approval only (back to step 2 with a new expiry); otherwise the exception **lapses** — the agent is taken out of production, and a lapsed gate condition reopens that gate | AI Product Owner; AI Risk Officer; AIGB |

**Rules:** verbal or informal exceptions have no force (Harness §2.1). An exception never extends past 90 days without a new approval.
**Done when** the exception is closed, or the agent is out of production.

---

## 10. Procedure — changing an agent's autonomy

![Figure 6 — Changing an agent's autonomy](diagrams/A6_autonomy_promotion_demotion.png)

*Figure 6. Positions are held per action. An action rises one position at a time, only on its evidence record and through the change gate. It drops automatically on a threshold breach or a critical incident, is suspended on a model or scope change, and re-earns its position from the lowest step.*

**Applies to:** any change to a DAS position (Standard H8, S2.10; CRISP-AG §5.1.3). **Owner:** AI Product Owner; the Eval Owner builds the evidence.

**Promotion**

| Step | Action | Owner |
|---|---|---|
| 1 | Each action enters at the lowest position consistent with its purpose (Standard H8) | AI Product Owner |
| 2 | Keep the evidence record per action at the review cadence set in S2.10: sample size, pass rate, pass^k, holdout and adversarial results, incidents, override rate | Eval Owner |
| 3 | Check the graduation rule written for the action in S2.10; if it is not met, keep collecting | Eval Owner |
| 4 | Raise a spec delta and pass the change gate: regression and adversarial suites pass on the new configuration; the AI Risk Officer approves; Legal approves where the row has a legal source (Standard §8.3, §10) | AI Product Owner; AI Risk Officer; Legal |
| 5 | Raise the action one position; update the DAS, `das.yaml` and the traceability matrix; record the decision and set the next review date | AI Product Owner; Registrar |

**Ceilings:** no action in a task flagged under T6, and no irreversible high-consequence action, goes above HITL-REQUIRED (Standard H8).

**Demotion**

| Trigger | Effect |
|---|---|
| Pass rate below its threshold, or a critical incident | Demoted at once, pending review — enforced at the same layer that enforces the position |
| Change to the model (including inside a vendor product), system, tool, corpus, scope or purpose | Current position suspended pending review |
| After any demotion | The action re-earns its position from the lowest step with a full evidence record |

---

## 11. Pilots

**Owner:** AI Product Owner. **When:** chosen in Wave 0; run in Wave 1.

- **Selection criteria:** one Full and one Lite set; one built agent and one vendor-configured agent (to exercise VC-06); one live agent through §8; bounded blast radius; a named business sponsor; a measurable business outcome.
- **Candidates *[decision 6]*:** PCE (Occupier Services; Full; specified, not built); Project Meridian (the subject of the 9 Oct 2026 leadership demo); one live Copilot Studio agent from the inventory; one live agent for the retrofit procedure, chosen from the inventory.
- **Each pilot records:** effort hours per set (Full versus Lite); elapsed days W0 → W7; gate first-pass rate; reader-test score; Assembler cost per run; defects the gates catch; reviewer time per decision; cost per unit of work including governance effort (Standard S5.5); the result against H3.
- **Go / no-go for Wave 2** *(proposed; confirmed before the pilots start)*: every pilot has passed its gates or holds a recorded exception; each set has passed its reader test; effort and cost per set are recorded; no exception is past expiry; each sponsor has accepted the result.

---

## 12. People and training

**Owner:** AI Product Owner, with the HR / L&D partner (I-9). **When:** Waves 0–2, then ongoing.

| Audience | Must be able to | Format | Wave |
|---|---|---|---|
| Executive sponsor and board members | Run a gate decision; grant and review exceptions; read the quarterly measures | One-hour briefing; first gate sitting with the enabling team | 0–1 |
| AI Product Owners and Business Owners | Write or confirm a hub; run the W0 worksheet; own a product through W0–W7 | Role course; coached pilot | 1 |
| Eval Owners | Build and run suites; calibrate judges; keep the S2.10 evidence record | Role course; pairing with the enabling team | 1 |
| Reviewers — humans of record | Exercise overturn authority; know what to check; log overrides | Short course before go-live; supervised review in the pilots | 1–2 |
| Architects and Harness Engineers | Write S1 in SDD form; bind the harness; install controls | Technical course; platform documentation | 1 |
| AI Risk Officer, DPO, Legal, AI Security Reviewer | Apply T4–T6, Art. 50 and state ADMT duties; sign worksheets and DAS rows; review threat models | Working sessions on the first sets | 0–1 |
| All staff who operate or use AI systems | Meet the EU AI Act Art. 4 AI-literacy duty | Firm-wide module | 1–2 |

- **Communications:** one message per wave — what changes, for whom, and where help is.
- **Community of practice:** monthly from Wave 2 for product teams, run by the enabling team.
- **Reviewer capacity:** taken from each product's S5.6 record before go-live.
- **Automation bias:** override rate and active review time are monitored per reviewer (CRISP-AG §7.2.2) and fed back at the community of practice.

---

## 13. Platform work packages

**Owner:** Platform Engineering. Estimates are input I-5.

| WP | Scope | Depends on | Owner | Wave | Estimate |
|---|---|---|---|---|---|
| WP-1 | The firm GitHub organization; `main` rulesets; code-owner review; move the repository (PUSH.md) | Decision 4 | Platform Engineering | 0–1 | *[I-5]* |
| WP-2 | Managed-settings harness and runner image with an OS-level isolation boundary (HRN-01..11; SEC-10; MRB-1) | WP-1 | Harness Engineer | 1 | *[I-5]* |
| WP-3 | Entra Agent ID and Agent 365 registration path; service-principal migration (S3.1; SEC-17; O5) | Decision 5 | AI Security Reviewer | 1 | *[I-5]* |
| WP-4 | Spend-cap enforcement on each plane; tier table (VC-01, VC-02; HRN-12) | Inventory (§2.2) | Vendor Control Owner; Harness Engineer | 0–3 | *[I-5]* |
| WP-5 | OpenTelemetry pipeline, ledgers and dashboards (HRN-06, HRN-07) | WP-2 | Harness Engineer | 1–2 | *[I-5]* |
| WP-6 | Evaluation harness: suites in CI; judge calibration (S2) | I-4 | Eval Owner (platform) | 1–2 | *[I-5]* |
| WP-7 | Registrar off-host anchor and host identity (SEC-04; EX-02) | WP-1 | AI Security Reviewer | 2 | *[I-5]* |
| WP-8 | The Assembler through its own W0–W7 (Full, T7) | WP-1, WP-2 | AI Product Owner | 1–2 | *[I-5]* |

---

## 14. Resourcing and cost

**Owner:** Program office, with the Finance partner (I-8).

| Line | Basis | Wave 0 | Wave 1 | Wave 2 | Wave 3 | Wave 4 |
|---|---|---|---|---|---|---|
| People — platform team | WP estimates (§13) | *[I-5]* | | | | |
| People — enabling team | Pilots and coaching load | | | | | |
| People — board and risk roles | Gate and review hours | | | | | |
| Run cost — models and vendors | VCS budgets per agent and service | | | | | |
| Licensing | Agent 365 and Entra Agent ID prerequisites (VCS VC-09) | | | | | |
| Tooling | Evaluation and trace platforms (I-4) | | | | | |

Each product records its cost per unit of work, including governance effort, in S5.5; the program totals roll up from those records.

---

## 15. Measures

Reported quarterly to the AIGB and at each wave exit.

| Measure | Definition | Source | Target |
|---|---|---|---|
| Registration | Production agents registered with their own Entra Agent ID ÷ all production agents | Registry; Agent 365 | 100% by Wave 4 |
| DAS coverage | Production agents with a DAS position for every action ÷ all | Registry; `das.yaml` | 100% by Wave 4 |
| Harness coverage | Production agents under the managed harness ÷ all | Harness ledgers | 100% by Wave 4 |
| Exceptions past expiry | Count | Registrar | Zero |
| Cycle time | Median days W0 → W7, for Lite and for Full | Registrar gate records | Baseline from pilots; target set at Wave 2 |
| Gate wait | Median days from gate request to decision | Registrar | Baseline from pilots; target set at Wave 2 |
| Gate first-pass rate | Gates passed at first submission ÷ all gate submissions | Registrar | Baseline from pilots |
| Reader-test pass rate | Sets passing at first run ÷ all sets | Set records | Baseline from pilots |
| Enforcing share | Per product | H14 | Threshold set after three products (decision Q12) |
| Spend under cap | Spend on services with an enforceable hard cap ÷ all agentic spend | VCS §9 | 100% of production agents by Wave 3 |
| Premium-tier share | Premium or reasoning-tier calls ÷ all calls, per product | VCS §9 | Within ceiling two months running |
| Cost per unit of work | Spend ÷ units of work, including governance effort | S5.5; VCS §9 | Within each product's S5.5 target |
| Outcome | Each product's H3 objective | Product hub | As set in H3 |

---

## 16. Risks and dependencies

| Risk | Effect | Mitigation | Owner |
|---|---|---|---|
| The corpus and both agents rest on one author | Single point of failure for changes and support | Enabling team staffed; second maintainer on the repository; documented runbooks | Executive sponsor |
| AI Product Owner and AI Risk Officer held by one person (EX-01) | Gate independence not met | Decision 3; recusal rule (§6.1) | Executives |
| Repository on a transitional account (EX-02) | Host rules not fully enforced; expiry 22 Dec 2026 | WP-1; decision 4 | Platform Engineering |
| Platform Engineering capacity | Controls specified but not enforced during pilots | Decision 5; WP priorities | Executive sponsor |
| Vendor planes that can only alert, not stop | Spend overruns | Enforcing layer at the gateway or orchestrator; VC-06 DAS ceiling as the compensating control | Vendor Control Owner |
| Regulatory change — Commission high-risk guidelines due by 1 Aug 2027 | Classification positions change | Standards watch (Standard S4.7); re-run affected worksheets | AI Risk Officer |
| Burden on product teams leads to bypass | Agents built outside the Workflow | Platform services and enabling team; Assembler drafting; cycle-time and gate-wait measures (§15) | AI Product Owner |
| Live agents not retrofitted in time | Agents taken out of production at exception expiry | Retrofit list agreed early (Wave 2); one agent at a time; renewal only by re-approval | Program office |

---

## 17. Executive decisions

![Figure 7 — Executive decisions](diagrams/A7_decision_map.png)

*Figure 7. The decisions by deadline and owner, each with its default and the consequence of delay.*

| # | Decision | Default | Deadline | If late | Owner |
|---|---|---|---|---|---|
| 1 | Charter the AIGB and name its seats | Seats by role, quorum with an independent member (§6.1) | 13 Oct 2026 (31 Oct if extended) | No body can approve gates or exceptions | Executives |
| 2 | Name an executive sponsor | The head of data | 13 Oct 2026 | No single owner for trade-offs | Executives |
| 3 | Separate the AI Product Owner and AI Risk Officer roles | AI Risk Officer from a second function | 13 Oct 2026 | EX-01 concentration continues | Executives |
| 4 | Provision a firm GitHub organization | Move the repository per PUSH.md | 1 Nov 2026 | EX-02 expires 22 Dec 2026; the agents stop writing | Executives |
| 5 | Commit Platform Engineering capacity | Named engineers for identity, harness and caps | 1 Nov 2026 | Pilots run without enforced controls | Executives |
| 6 | Choose the pilots and their business sponsors | PCE, Project Meridian, one Copilot Studio agent, one live agent to retrofit | 31 Oct 2026 | Wave 1 ends without evidence | Executives |
| 7 | Confirm the Art. 50(1) "disclosed principal" reading | Keep the disclosure as firm policy meanwhile | Before the first production agent | A live duty rests on unconfirmed wording | Legal |
| 7b | Confirm DORA / UK critical-third-party scope | Treat as analogues until decided | By Wave 4 | A duty over- or under-claimed | Legal |
| 8 | Default posture for browser and computer-use agents | HITL-REQUIRED with SEC-21 controls; PROHIBITED for T6 tasks | Before the first production agent | Pilots of these agents stall | AIGB |
| 9 | ISO/IEC 42001: align or certify | Align; certify only if clients require it | By Wave 4 | Nothing immediate | AIGB |
| 10 | Set the program budget | Sized from §14 once estimates land | 1 Nov 2026 | The waves slip | Executives |

---

## Appendix A — Calendar crosswalk

Harness §10 counts days from the start of adoption, taken here as 29 Sep 2026.

| Wave | Dates | VCS phase | Harness §10 window | Change set carried |
|---|---|---|---|---|
| 0 | 29 Sep – 31 Oct 2026 | Phase 0 — Stabilize | Days 0–30 (to 29 Oct 2026) | None normative |
| 1 | 1 Nov 2026 – 31 Jan 2027 | Phase 1 — Define and observe | Days 30–90 (to 28 Dec 2026) and the start of Days 90–180 | A: Standard v3.10, CRISP-AG Draft 5, Harness v1.2, SDD v1.0.3, VCS v1.0, SEC v1.0 |
| 2 | 1 Feb – 30 Apr 2027 | Phase 2 — Alert and gate | Days 90–180 (to 28 Mar 2027) and the start of Days 180–365 | B: Standard v3.11, Harness v1.3, SDD v1.0.4, Workflow deltas WF-1..WF-5 |
| 3 | 1 May – 31 Jul 2027 | Phase 3 — Enforce | Days 180–365 | C: Standard v3.12, Harness v1.4 |
| 4 | 1 Aug – 30 Sep 2027 | Phase 4 — Sustain | Days 180–365 (to 29 Sep 2027) | D: SLO re-baseline; glossary; leave "publish candidate" |

## Appendix B — Figure sources

Figures 1–6 have Mermaid sources below. Figure 7 is a card layout. All seven are generated by `diagrams/source/figures.py`.

```mermaid
%% Figure 1 — one calendar
gantt
  dateFormat YYYY-MM-DD
  section Waves
  Wave 0 Decide and stabilize :2026-09-29, 2026-10-31
  Wave 1 Define and pilot     :2026-11-01, 2027-01-31
  Wave 2 Gate new products    :2027-02-01, 2027-04-30
  Wave 3 Enforce and retrofit :2027-05-01, 2027-07-31
  Wave 4 Sustain              :2027-08-01, 2027-09-30
  section Governance
  Interim Board and EX-01     :2026-09-13, 2026-10-13
  AIGB chartered              :milestone, 2026-10-31, 0d
  Change Set A                :2026-11-01, 2027-01-31
  Change Set B                :2027-02-01, 2027-04-30
  Change Set C                :2027-05-01, 2027-07-31
  Change Set D                :2027-08-01, 2027-09-30
  EX-02 expires               :milestone, 2026-12-22, 0d
  section Platform
  Caps on and inventory       :2026-09-18, 2026-10-31
  GitHub org, harness, Entra Agent ID :2026-11-01, 2027-01-31
  OpenTelemetry and ledgers   :2026-12-01, 2027-03-31
  Off-host audit anchor       :2027-02-01, 2027-04-30
  Hard caps enforced          :2027-05-01, 2027-07-31
  section Products
  Two pilots W0-W7            :2026-11-01, 2027-01-31
  Retrofit pilot              :2026-11-01, 2027-01-31
  Gates for every new product :2027-02-01, 2027-04-30
  Retrofit list agreed        :2027-02-01, 2027-04-30
  Retrofit program            :2027-05-01, 2027-07-31
  section People
  Leadership demo             :milestone, 2026-10-09, 0d
  Role training               :2026-11-01, 2027-04-30
  Community of practice       :2027-02-01, 2027-12-31
  section Regulatory deadlines
  Art. 50(2) grace ends       :milestone, 2026-12-02, 0d
  Colorado SB 26-189 and CPPA ADMT :milestone, 2027-01-01, 0d
  Commission high-risk guidelines :milestone, 2027-08-01, 0d
  EU Annex III high-risk      :milestone, 2027-12-02, 0d
```

```mermaid
%% Figure 2 — operating model
flowchart TB
  B[Executive sponsor and AI Governance Board] -->|gate decisions| P
  P -.->|evidence: H14, registry records| B
  subgraph P[Product teams]
    N[New built agent] --- V[Vendor-configured agent] --- L[Live agent being retrofitted]
  end
  E[Enabling team: Assembler, Kit, coaching, training] -->|coaching| P
  PL[Platform team: identity, harness, caps, evaluation, registry, observability, CI] -->|services| P
  PO[Program office and partners] -->|plan and reporting| P
```

```mermaid
%% Figure 3 — onboarding a new product
flowchart LR
  R[1 Submit request] --> A{2 Agentic? Standard 1.2}
  A -- no --> X[Normal IT and SOC controls]
  A -- yes --> D[3 Assembler drafts W0 packet]
  D --> C[4 AI Product Owner confirms drafts]
  C --> F{5 Full or Lite?}
  F --> RV[6 DPO and Legal review where needed]
  F -- no review needed --> G{7 AI Risk Officer approves Gate 0}
  RV --> G
  G -- returned --> C
  G -- approved --> REC[8 Registrar records registry pre-entry and Gate 0]
  REC --> W1[W1 Hub]
```

```mermaid
%% Figure 4 — bringing a live agent under the standards
flowchart LR
  I[1 Inventory] --> T[2 Triage] --> GA[3 Gap assessment] --> O[4 Retrofit order]
  O --> EX[5 Exception for open gaps] --> RW[6 Retrofit while running]
  RW --> Q{Done before expiry?}
  Q -- yes --> CR[7 Cutover review] --> RM[8 Registered and monitored]
  Q -- no, nearly done --> RN[Renew once by re-approval] --> EX
  Q -- no, stalled --> OUT[Take the agent out of production]
```

```mermaid
%% Figure 5 — exceptions and renewals
flowchart LR
  D[1 Draft: clause, justification, owner, expiry, compensating controls] --> RV{2 AI Risk Officer review}
  RV -- incomplete --> D
  RV -- complete --> DC{3 AIGB decides}
  DC -- returned --> D
  DC -- approved --> REC[4 Registrar records EXCEPTION]
  REC --> OP[5 Operate under the waiver]
  OP --> SC[6 Expiry scan, seven days ahead]
  SC --> AE{7 At expiry}
  AE -- control met --> CL[Close]
  AE -- renew --> RV
  AE -- lapsed --> LP[Agent out of production; gate reopens]
```

```mermaid
%% Figure 6 — changing an agent's autonomy
flowchart TB
  E1[1 Enter at the lowest position] --> E2[2 Evidence record per action]
  E2 --> E3{3 Graduation rule met?}
  E3 -- not yet --> E2
  E3 -- yes --> E4[4 Spec delta and change gate]
  E4 --> E5[5 Raise one position; record]
  E5 --> E2
  E2 -. threshold breach or critical incident .-> DM[Demoted at once, pending review]
  E2 -. model, system, scope or purpose change .-> SU[Position suspended pending review]
  DM --> E1
  SU --> E1
```

## Appendix C — Terms

Terms are used as Concordance 2.0 defines them; this plan defines none.

## Corpus references

- Agentic PRD Standard v3.10.1 (publish candidate) and v3.10.2 (draft)
- CRISP-AG v3.0 Draft 5
- Specification-Driven Design v1.0.3
- Enterprise Agentic AI Harness Specification v1.2
- Vendor Control Specification v1.0 Draft 1
- Agentic Security Specification v1.0 Draft 1
- Agentic Delivery Workflow v1.10 (`workflow.yaml` 1.10)
- Concordance 2.0
- Approvals Operating Model v0.1
- Open Decisions Executive Summary v1.0
- Exceptions EX-01 and EX-02

---

*Agentic Governance — Adoption and Implementation Plan — v0.2 working draft — 2026-09-29 — .*
