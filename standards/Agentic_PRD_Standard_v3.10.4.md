# Agentic PRD Standard

**Version:** v3.10.4 — publish candidate (v3.10.3 plus the Interface change set IFX-01..IFX-05, design record of 28 Nov 2026, status v0.2; accepted 29 Nov 2026). v3.11 and v3.12 stay reserved for VCS Change Sets B and C (VCS §8)\
**Date:** 2026-11-29\
**Author:** David Reed, PhD\
**Home:** the governed AI/ML repository (docs/standards); a copy in SharePoint\
**Supersedes:** Enterprise Agentic PRD Standard Outline v2; Proportionality Rule Draft v1\
**Status:** Publish candidate. Open items are listed in §0.3 and are marked *[open]* where they occur. The Word edition's contents page is a field that populates when the file is opened in Word.

---

## 0. Document control

### 0.1 Version history

Listed in date order, oldest first.

| Version | Date | Change |
|---|---|---|
| v1 | 2026-09-09 | Outline derived from a consolidated agentic PRD (see Appendix A) |
| v2 | 2026-09-09 | Hub-and-spoke form; 40 research-backed amendments applied; first worked example (PCE) crosswalked |
| v3 | 2026-09-09 | Publish candidate: 40 review decisions applied; proportionality rule folded in; lineage moved to Appendix A |
| v3.1 | 2026-09-11 | Eval Owner assignment clarified: decided per product at W0; the accountable holder may be the BTL (Business-line Technology Lead), with a named engineer responsible (§5.2, §10) |
| v3.2 | 2026-09-11 | Primary sources substituted for secondary in §12 references 11 and 12 (EUR-Lex text of Regulation (EU) 2026/1744; IMDA's own framework and update notice) — *Adversarial Conformance Review v1*, finding F-08 |
| v3.3 | 2026-09-12 | Reader-test change set applied (*Reader Test — Findings and Change Set v1*, 21 defects): conflict handling required (S1.5, S1.7, H6); BTL defined as Business-line Technology Lead, distinct from the Business Owner; "accepted (default option)" replaces "confirmed by default"; Lite change gate and S2 floor reworded; §0.4 objectives and exit criteria; §1.1 scope narrowed; §3.2 by-reference rule; §8.2 pass condition; definitions for materially configured, sensitive, at scale, agent tier, interaction level; deprecation rule; Appendix C standard-level crosswalk; Appendix F claims matrix; glossary and abbreviations expanded |
| v3.4 | 2026-09-12 | Conflict handling codified as the PCE method (S1.7 §C-1..C-8) with three decisions: applicability declared per product at W0 (H0), precedence rules allowed if deterministic, sourced, audited, and the conflict still recorded, equivalent status vocabularies allowed if mapped to the canonical statuses; H0, H6, H11, S1.5, S2.1, S2.2, Appendix A.3, glossary updated |
| v3.5 | 2026-09-13 | **Merge of the alignment change set** (tracked edition against v3.1, items ST-1..ST-17) onto v3.4: DAS positions replace Feng's levels in H8, T1, and M (crosswalk CRISP-AG §5.1.4); T6 consequential-decision trigger; CRISP-AG agent class recorded in H0 and §9.4; Workflow role names in §8.1, §9.5, §10 with the Legal row; H0 roster of role holders; H5 role-impact summary; S2.10 capability frontier and graduation; S3.1a trust level and sponsor lifecycle; S5.6 Workflow & Workforce Impact Record; M `das.yaml`; glossary generated from `concordance.yaml`; CRISP-AG cited by section. O1 closed (Part A read); O7 closed |
| v3.6 | 2026-09-13 | Consistency pass: the glossary-generation statement corrected to a forward statement (the concordance register is not yet in this repository); superseded documents archived with headers; both worked examples and the kit brought to this version's sections; Appendix F row added for the reader test of v3.2 |
| v3.7 | 2026-09-13 | O8 closed by CRISP-AG Draft 4 (R1): Class 4 means production-state writes; staging writes under the Class 4 write controls do not make an agent Class 4 but carry those controls. §9.4 and the glossary say so; the worksheet gains a "Class 4 write controls carried" line |
| v3.8 | 2026-09-13 | **T7 — enterprise-critical trigger** added to §9.2: any system whose outputs are consumed as inputs to the governance of other agentic systems fires Full. The firm's own contribution — the first trigger about reach over time rather than reach in one action; recorded as such in Appendix F. Worksheet, glossary, and the Assembler (now Full) updated |
| v3.9 | 2026-09-13 | The glossary (§11) is now generated from `concordance.yaml` 1.0 (Concordance/); O3 closed — git platform is GitHub (decision 2026-09-13); interim Board period recorded (to 2026-10-13) |
| v3.10 | 2026-09-19 | Vendor hooks PS-01..12 (citation hooks to the Vendor Control Specification v1.0 Draft 1: S1.1 tier, S1.8 exit ADR, S1.9 VSP/register/pins/successors, S4.5 due diligence by reference, S4.7 vendor watch, S5.5 budget/cap/owner under HRN-12, S5.2 spend cap, S6.2 vendor change absorbed, §9.1 always-present items; O9–O11). Security hooks PS-13..21 (Agentic Security Specification v1.0 Draft 1: S3.4 control state, S3.5 tamper-evidence, S3.6 three requirements, new S3.7 control state / isolation boundary / adversarial evidence, S3.1a demotion, S1.6 fencing, H14 control-state column and vendor-claims row, H4 declared properties, S3.1 Agent 365 registration; O5 updated). Evaluation science PS-22..30 (S2.4 trajectory grading for boundary tasks, judge protocol, grader independence; S2.3 consistency and reliability; S2.1 task validity audit; S2.9 infrastructure recording and noise band; §8.4 benchmark rule; S2.2 injection sub-suite; principle 2). Regulation and composition PS-31..43 (S4.2 EU and US-state rows; S4.5 Art. 50(1) disclosed principal; H8 disclosed principal and overturn authority; T6 rationale corrected; H0 developer/deployer role; S1.10 agent cards; S1.1 agent count; S5.6 override metrics; §6 OpenSpec 1.13 GIVEN/WHEN/THEN; §12 references; Appendix F; Appendix C). Glossary regenerated from concordance.yaml 2.0. Worksheet T1–T7 unchanged. Hub cap unchanged; no new hub section |
| v3.10.1 | 2026-09-29 | Editorial repair, no normative change. Restored three tables broken when the v3.10 change document was merged (S3.1–S3.7, S4.2–S4.7, §9.3 S1–S6); removed change-document instructions left in the text ("O5 (§0.3) becomes", "Statement for §9.5"); removed duplicated text in §9.1; restored the heads of references 8, 21 and 22; §9.6 worked application brought to T1–T7; Appendix C architect and compliance question lists restored as lists; §0.4 corrected (the Assembler is Full since v3.8); note that there is no Appendix E |
| v3.10.2 (draft) | 2026-09-29 | Numbered v3.10.2 so that v3.11 and v3.12 stay reserved for VCS Change Sets B and C (VCS §8). Response to reviewer comments of Sep 2026 (what is real versus conceptual; how the Standard is stood up; whether this is the only document). New §0.5 *Implementation status*, in SEC §3 control-state terms, with the order of work to stand the regime up; new §1.5 *Where this sits*, with the corpus table and reading paths by role; Version history put in date order; closed items removed from §0.3 (listed in one line); H7 now cites SDD's ten principles, as O1's closure and Workflow §10 decided; table text set to the body size throughout. New §1.6 *Verbal forms* (ISO/IEC Directives Part 2, clause 7). §2 recast as informative: each principle states why and names the clauses that carry it. §3 and §4 redrafted in shall / should / may form, H0, H8, H10 and H14 set out as lists, and notes marked as notes; the H9 table heading reads "Is the system permitted to…". One requirement previously stated only in §2 — acceptance criteria are eval tasks agreed before the work — is now stated in H11; otherwise no requirement is added, removed or changed in substance (checked clause by clause by an adversarial review, 2026-09-29). §0.5 and §1.5 marked informative. §9.1 corrected to fifteen hub sections (H0–H14). §5 onward follows in the next version |
| v3.10.3 | 2026-11-03 | Responsible AI change set RAI-01..RAI-09 and RAI-05a (Responsible AI Standard v1.0 Draft 3 r1, Option B): §1.3 scope pointer for predictive models and §1.5 corpus row; H0 responsible AI record; H5 affected non-users, vulnerable groups, accessibility target and consulted stakeholders; H8 note on the two Responsible AI / Privacy seats; H9 foreseeable misuse; new spoke S7 — Responsible AI record (Lite appendix G; §9.1, §9.3, §9.5, §10); S2.2 fairness, content-harm and misuse sub-suites, S2.8 fairness drift, S2.9 redress; S4.4 by pointer to the AISIA; S4.5 legal basis and retention and deletion schedule; S1.7 content marking and rationale; S3.5 rationale; S5.4 external reporting; S5.5 energy estimate; new S6.5 retirement and disposal; §8.1 and §8.3 lines; O12; new S4.2 rows for China, Korea, Quebec, Ontario, Brazil, Australia, Connecticut, NYC, BIPA, CUBI, Virginia, New Jersey and US federal statutes, with corrections on Art. 111(2), Art. 5(1)(ba)/(bb) and Colorado (RAI-05a); S4.5 retention maxima and legal hold, biometric identifiers, emotion recognition, staff publication; S1.7 deep-fake disclosure and explicit labels; S5.4 EU-deployer and US paths. Rev. 3: H0 rights at any tier, legal-role summary and competition answer; H8 DPO seat as advice; S7.1 and S7.5 contents; S4.4 statutory-assessment modules and DPIA; S4.5 record classes, erasure as a tested claim, holds, public-interest text, notice content and consumer reports; S1.7 marking by provider role; S5.4 RAI §8.1 tracks and the Art. 26(5) fallback; S4.2 rows and corrections from the Official Journal and court records; §8.1 dependency line. Glossary regenerated from concordance 2.2. Consequential edits of 14 Oct 2026 (application log): §0.5 and §1.5 name the draft set; S1–S7 in §1.5 and the H0 self-check; the S4.2 pointer and two joins; references 11 and 40. Drafted on 14 Oct 2026 under an interim number; accepted by the owner on 3 Nov 2026 with the Q4 2026 citation refresh carried in, the glossary regenerated from concordance 2.2, and v3.10.3 as the final number |
| v3.10.4 | 2026-11-29 | Interface change set IFX-01..IFX-05 (design record *Design: a conditional Interface part of H6*, status v0.2, 28 Nov 2026). H0 gains the interface applicability declaration, decided by the AI Product Owner at W0: *customer-facing*, *internal* or *not applicable*, with a definition of a human interface; a set approved earlier need not carry it until the edition after v3.10.4. H6 gains H6 Interface, which applies where H0 declares an interface and is approved with the hub at W1. It states the channels for each H5 persona, user role and outbound recipient; the screens, their users, tasks and primary action; the evidence beside each HUMAN-ONLY or HITL-REQUIRED action and each consequential output acted on through the interface; where the S4.5 transparency notice and the H8 disclosed principal appear; the error, empty, stale, refused, flagged, abstained, unavailable, conflict and blocked states and the handoff (S5.3); the conversational voice and tone and the declining of requests outside the action boundaries (H9); the UI reference by pointer (O14); and no control for any action the system is excluded from taking. Items not stated in the sources are recorded *[open]*. H6 Interface requirements carry IDs (§7). The accessibility target stays in H5, cited per channel and not restated. The H6 marker names `specs/ui/spec.md`. §3.2: H6 Interface counts toward the fifteen-page cap and is given in full. §6 gains a mapping row for `specs/ui/spec.md` and a Format exception for its leading table. S6.3: a change arising from the Business Owner's review of a build is a delta against each hub section it changes, raised and accepted by the AI Product Owner and passed through the existing change gate; a change to the disclosure placement also has the S4 owner's approval. §0.3 gains O14–O16. No hub section added (§9.1 unchanged); worksheet T1–T7 unchanged. H6 Interface cites S4.5, S1.7 and H5 for disclosure and accessibility and restates neither. Two STD terms (H6 Interface; Interface applicability declaration) are added; glossary regenerated from concordance 2.3. v3.11 and v3.12 stay reserved for VCS Change Sets B and C. Drafted 28 Nov 2026; accepted by the owner on 29 Nov 2026 |

### 0.2 Decisions of record

The forty decisions that shaped v3 are logged in Appendix D. The ones that define the standard's character: hub-and-spoke form; evaluation is part of requirements; non-goals is a standalone section that doubles as agent action boundaries and is mirrored in should/shouldn't testing; agent identity is a presence requirement on the Microsoft stack; the machine-readable spec follows the OpenSpec convention; a Full/Lite proportionality rule scales ownership and depth, never presence.

### 0.3 Open items

| # | Item | Status |
|---|---|---|
| O4 | PCE counterparts: the ground-truth expert panel (analog of a clinical-review board) and the business lever | Open; see Appendix B |
| O5 | Migration of existing service-principal agents to Entra Agent ID with Agent 365 registration | Open. The legacy registry API retirement began 15 Jun 2026 (MC1297981); the re-registration check is complete for all live agents [date, Platform Engineering]; the remaining service-principal migration date is set with Platform Engineering under SEC-17. |
| O9 | Formal name of the AI governance body; "AIGB" is the placeholder used in this standard, VCS and SEC | Open; owner: AI Product Owner with the interim Board; date: end of VCS Phase 1 (31 Jan 2027) |
| O10 | Workflow v1.10 deltas (WF-1..) accepted by the Workflow owner — W0 VSP/register check, W2 tier and exit-path check, W4 binding and control-state checks | Open; owner: Workflow owner; date: VCS Phase 2 start (1 Feb 2027) |
| O11 | Home of the Vendor Control Owner role: the Procurement / TPRM function (name unknown) or the AI organization; interim holder in Harness Engineering | Open; owner: AI Governance Board; date: end of VCS Phase 1 |
| O12 | Responsible AI decisions D-1..D-6 (RAI §0.3): Option B confirmation; the Responsible AI / Privacy approver and EX-01; ML variant or template; fairness-metric ownership; demographic data; AIGB charter | Open; interim positions in RAI §0.3; owner: AI Product Owner with the head of data and the AIGB |
| O14 | The UI reference (H6 Interface item 7), whose approved home is `kit/` in agentic-prd-showcase: an approved edition; its accessibility and AI-labelling lines replaced by pointers to H5, S1.7 and S4.5; brand owner's confirmation | Open; owner: AI Product Owner; date: to be set by the owner (none was set at the acceptance of v3.10.4, 2026-11-29) |
| O15 | Workflow W0 check for the interface applicability declaration (as W0-10 is for conflict handling), accepted by the Workflow owner | Open; owner: Workflow owner; date: to be set by the owner (none was set at the acceptance of v3.10.4, 2026-11-29) |
| O16 | Reconcile H8's "disclosed under EU AI Act Art. 50(1)" (disclosed principal) with Appendix F, which records the disclosed principal as a firm construct drawn from Art. 50(1) | Open; owner: Legal; date: to be set by the owner (none was set at the acceptance of v3.10.4, 2026-11-29) |

*Closed items are not listed. O1 (Part A relationship, 13 Sep 2026), O2 (spoke owners, 11 Sep 2026, by design), O3 (git platform: GitHub, 13 Sep 2026), O6 (Model Risk / AI Governance function, 11 Sep 2026, by design), O7 (autonomy vocabulary, 13 Sep 2026) and O8 (CRISP-AG Class 4 and T2, 13 Sep 2026) are closed; their numbers are not reused.*

### 0.4 Objectives of this version and exit from "publish candidate"

**Objectives.** A product owner can produce a conforming set from this document without the author present; the two worked examples (PCE and the Assembler, both Full since v3.8) conform; the reader test passes on the standard itself and on both sets.

**Exit criteria.** The standard leaves "publish candidate" when: the standard-level reader test (Appendix C, both halves) passes; the AI Governance Board ratifies; every open item in §0.3 is closed or carried with an owner and date. **Withdrawal and deprecation.** A superseding version names what it replaces and the migration window; a withdrawn version stays readable in the repository with its status marked. Changes follow the change control of the enterprise governance document.

### 0.5 Implementation status — what exists today, and what is specified only

*This section is informative.* This section tells a reader new to the Standard which parts of the apparatus it describes are running today and which exist only as text. It uses the control states defined in SEC §3 — *specified*, *implemented*, *demonstrated* (cited in §11, not redefined here) — applied to the Standard's own apparatus rather than to one product's controls. It is maintained by the AI Product Owner and restated at each version. Status as of 2026-09-29; the companion-specifications row as of 2026-10-14. Rows marked *[confirm]* are the drafter's reading of the working folders and need the owner's confirmation before this version leaves draft.

| Element | What it is | State | Evidence | What closes the gap (owner) |
|---|---|---|---|---|
| This Standard | The rule for what an agentic product's document set contains | **Specified** — publish candidate, not ratified | §0.4; reader test run on v3.2 (model half only); human panel not yet run (Appendix F) | AIGB ratification; human reader panel (AI Product Owner) |
| The companion specifications | CRISP-AG, SDD, Harness, VCS, SEC, the Responsible AI Standard and the Workflow (§1.5) | **Specified** — all drafts or unratified; VCS and SEC are not yet governing; the Responsible AI Standard v1.0 is accepted by its owner and awaits AIGB ratification; the Responsible AI change set is applied in the editions of 3 Nov 2026 | §1.5 | AIGB review; Change Set A review before 1 Nov 2026 (VCS §8.2) |
| Governance body | Ratifies the Standard, grants exceptions | **Interim** — no chartered AIGB; the interim Board is the product owner and senior peers (O9); the AI Product Owner and AI Risk Officer roles are currently held by one person (EX-01) | O9; EX-01; Approvals Operating Model v0.1 | Charter the AIGB and separate the two roles (AIGB) |
| Governed repository | One home for the Standard, the Workflow, the Kit, the sets and the two agents | **Implemented** — `github.com/drdgreed/agentic-prd-showcase`, a transitional account, not yet a firm-provisioned organization; `main` accepts changes only by pull request with CI green; force pushes and deletions blocked; the two-reviewer rule and code-owner review are not enforced (one maintainer) | EX-02 (draft, not yet approved; expires 22 Dec 2026) | Move to a firm GitHub organization; name a second reviewer (Platform Engineering, AIGB) |
| Quality gates and vocabulary lint | `gates.py` (nine gates, seven blocking); concordance lint; Workflow regeneration check | **Demonstrated** in CI | CI on every pull request (`assembler-ci.yml`) | — |
| The Assembler | Drafting agent: a source document or a ten-question interview in, a conforming set out on a review branch; never decides or merges | **Demonstrated in rehearsal**, not in production | Live runs 25–27 Sep 2026: every stage completed; gates pass after one repair pass; reader test 10/15; about $7 and 21 minutes per run; 156 checks in CI (repository README) | The Assembler's own W0–W7 (T7 → Full) |
| The Registrar | Deterministic recorder of gate decisions and exceptions; no model in it | **Implemented**; tamper detection on the host demonstrated; the off-host anchor SEC-04 requires is not yet built | 47 adversarial checks and chain verify in CI | Off-host anchor (Gate 3); a Registrar identity on the host (EX-02 row 3) |
| Registry of agentic products | Append-only register of products, gate decisions and exceptions | **Implemented, empty** — no product recorded yet | `registry/README.md` | First W0 record |
| Worked document sets | PCE (Full), the Assembler (Full), the Registrar | **Specified** — the sets exist; PCE is specified, not built; none has yet absorbed v3.10 or passed its own reader test | Appendix F | Absorb the v3.10 items (v3.10 change document §6) |
| Agent identity on the Microsoft stack (S3.1) | Entra Agent ID and Agent 365 registration for every agent | **Specified** — the platform is generally available (Agent 365, 1 May 2026); the firm's migration of service-principal agents has no date | O5 | Platform Engineering sets the date (SEC-17) |
| Runtime harness controls | HRN-01..12: permission rules, argument guards, isolation boundary, spend governor, ledgers — enforced outside the model | **Specified** for the firm runners — a reference harness exists; as of 2026-09-23 it was not installed through managed settings on the build workstation, so the controls are practised, not enforced *[confirm]* | Harness v1.2; workspace enforcement note | Managed-settings install; a runner image with the isolation boundary (SEC-10, MRB-1) (Harness Engineer) |
| Production agents governed end to end | A live product taken through W0–W7 under this Standard | **None yet** | — | First pilot product through W0–W7 |

**Standing it up — the order of work.** This Standard does not carry dates, owners or resourcing for adoption; a companion *Adoption and Implementation Plan* does *[open — to be written]*. The order it follows:

1. **Governance.** Charter the AIGB, separate the AI Product Owner and AI Risk Officer roles, and approve or replace EX-02 (O9, EX-01).
2. **Platform foundations.** A firm-provisioned GitHub organization; the Entra Agent ID and Agent 365 registration path (O5); the managed harness on every runner; an enforcing layer for spend caps (VCS VC-01).
3. **One pilot.** One product through W0–W7, with the Assembler drafting and the Registrar recording, and the effort per set measured.
4. **Scale.** After three products, set the enforcing-share threshold (decision Q12) and re-run the reader test on the Standard with the human panel.

---

## 1. Purpose and scope

### 1.1 What this standard is

This standard defines how the firm specifies an agentic system before and while it is built: what documents exist, what each must contain, who owns each, how they are versioned and changed, how their claims are tied to evidence, and how much of the apparatus a given product must carry. It is a standard for the *requirements and evidence set*. It does not prescribe platform or coding choices. It requires the architecture to be recorded, and it imposes one architectural constraint: properties that must hold are enforced by code and types, not by a model's choice (S1.1).

### 1.2 What it applies to

Any system built or materially configured by the firm — *materially configured* meaning configured in a way that changes an agent's tools, permissions, prompts, autonomy level, or the data it may reach — in which a model plans, selects tools, holds state across steps, or produces output that a human relies on for a decision or a client relies on for a fact. It applies whether the model is Claude, another provider's model, or a platform-hosted agent (for example, a Databricks Agent Bricks supervisor), and whether the system is built in-house or assembled from third-party agents. An agent that the firm configures on a vendor service listed in the Approved AI Service Register (VCS §4, VC-04) — a *vendor-configured agent* in VCS's sense (VC-06) — is materially configured for the purposes of this standard. Its set may take the Lite form where §9 allows, but the vendor items that VCS marks *always* apply in either form: a current Vendor Service Profile reference in S1.9, a budget and cap in S5.5, a model-tier declaration in S1.1, and the S3.1 registration (§9.1, 'Never changes').

### 1.3 What it does not apply to

Non-agentic analytics and reporting; models with no tool use, no state, and no downstream reliance; and third-party SaaS agents that the firm neither configures nor is accountable for the outputs of. Where a third-party agent is configured or relied upon, the standard applies to the firm's configuration and reliance. A model with no tool use and no state whose output a person relies on is not an agentic system and does not produce a set under this Standard in its own right. It meets the Responsible AI Standard under that Standard's traditional ML profile (RAI §10.2), which states which hub sections it carries and what replaces S1 and S2. Every system in this Standard's scope also meets the Responsible AI Standard, through H0 and S7 (§5.7).

### 1.4 Why a separate standard for agentic systems

Conventional product requirements describe features a user operates. An agentic system also has to declare what it may decide, what it may do, what it must never do, who is accountable when it acts, how its correctness is measured when its behavior varies between runs, and how it is identified and permissioned as a principal in enterprise systems. None of those has a home in a conventional PRD. The elements this standard adds — a safety property, governing invariants, action boundaries, an autonomy declaration, an accountable human and a human of record, an evaluation specification with an adversarial boundary suite, an agent identity record, an enforcement-mechanism class on every requirement, and a jurisdictional procedure — exist because the product is an agent.

### 1.5 Where this sits — the corpus and reading paths

*This section is informative.* This Standard is one of seven specifications that together govern agentic systems at the firm, bound into one delivery process by the Agentic Delivery Workflow. It governs the **documents** — what a product writes down and the evidence behind it. It does not set governance policy, runtime controls, vendor controls or security controls; those live in the companions below, and this Standard cites them by section rather than restating them. A *PRD* in this Standard's sense is the hub (§4) of one product's set. This document is the standard for writing one, not a PRD itself.

| Document | The question it answers | What it owns (examples) | Status, 14 Oct 2026 |
|---|---|---|---|
| CRISP-AG v3.0 Draft 6 | Why, and which governance applies | DAS positions, agent class, the Agent Identity Record, the Workflow & Workforce Impact Record | Draft 6 (Draft 5 with the Responsible AI items) out for review |
| **Agentic PRD Standard** (this document) | What a product documents, and the evidence behind it | Hub H0–H14, spokes S1–S7, the machine-readable spec, the Full/Lite triggers | v3.10.4 is the publish candidate |
| Specification-Driven Design v1.0.3.1 | How a specification is written so it can be enforced | Enforce versus guide, the four layers, governing invariant, evaluation science | Draft; v1.0.3.1 is v1.0.3 with the Responsible AI items (v1.0.4 is reserved for VCS Change Set B) |
| Enterprise Agentic AI Harness Specification v1.2.1 | What binds at run time | HRN-01..12, Gates 0–4, ledgers, telemetry | v1.2.1 (v1.2 with the Responsible AI items) delivered for review, not ratified |
| Vendor Control Specification v1.0 Draft 2 | How vendor services are used and controlled | Spend governor terms, model tier, Vendor Service Profile, approved-service register, exit path | Draft 1 out for review; Draft 2 adds the Responsible AI items; not yet governing |
| Agentic Security Specification v1.0 Draft 2 | Which security controls an agent carries | SEC-01..23, control state, Managed Runner Baseline | Draft 1 out for review; Draft 2 adds the Responsible AI items; not yet governing |
| Responsible AI Standard v1.0 | How much responsible AI scrutiny a system needs, who gives it, and the evidence it provides | Responsible AI tiers, the responsible AI review, requirements RA-01..RA-14, the Responsible-AI Lead, the traditional ML profile | v1.0, accepted by its owner; awaits AIGB ratification |
| Agentic Delivery Workflow v1.11 | What to do in what order, and who approves | Stages W0–W7, twelve roles, exit checks, precedence between documents | `workflow.yaml` 1.11 is the source of truth; v1.11 is v1.10.1 with the Responsible AI items |
| Concordance 2.2 | What each term means | One owning document per term; generates every glossary | Register; lint in CI. 2.2 is the register of record and generates every glossary |

The rows name the editions of 3 Nov 2026, in which the Responsible AI change set is applied; each cites the others' new text.

**Reading paths.**

- **Building a product:** the Workflow from W0; then this Standard §4–§9; the Kit's playbook and templates; SDD for how to write S1, S3 and S4.
- **Sponsoring or funding a product:** the corpus overview (*START HERE*); this Standard §0.5, §1, H1–H3 and H8–H9; the Workflow's W0 and W7.
- **Reviewing risk, legal or privacy:** CRISP-AG §5; **the Responsible AI Standard §4–§6**; this Standard S4, S7 and §9; VCS and SEC.
- **Engineering the platform:** the Harness, SEC and VCS; this Standard S3, S5 and §6.

Precedence between the documents is set by the Workflow (§1.3), and the conflicts found so far are resolved in Workflow §10.

### 1.6 How to read this Standard — verbal forms

This Standard uses the verbal forms of the ISO/IEC Directives, Part 2 (9th edition, 2021), clause 7:

| Form | Meaning |
|---|---|
| **shall** / **shall not** | A requirement. A conforming set meets it. |
| **should** / **should not** | A recommendation. |
| **may** / **need not** | A permission. |
| **can** / **cannot** | A possibility or capability — not a provision. |
| **must** | An external constraint, such as a legal obligation — not a requirement of this Standard. "Must-have" in H10 is the name of a requirement class. |

Text marked *Note* or *Why*, and every clause marked informative, contains no requirements. From v3.10.2, §2–§4 are drafted in these forms; §5 onward follows in the next version. Until then, "must" and other imperative wording outside §2–§4 that states what a conforming set contains or does is read as "shall", and "may not" as "shall not".

---

## 2. Principles of the standard

*This clause is informative. It explains why the Standard asks for what it asks for. Each principle names the clauses that give it effect; the requirements are in those clauses, not here.*

1. **Claims discipline.** Only the hub makes claims about the product, and each claim is recorded in H14 as defensible or not, with its evidence; figures that cannot be defended are not invented. *Carried by:* §3.1 rule 4, H2, H14, §8.4. *Why:* an agentic system is easy to over-describe. A reviewer needs one place to see what the product is claimed to do and what backs each claim.
2. **Evaluation is part of the requirements.** Acceptance criteria are evaluation tasks agreed before the work starts, not inferred from it afterward; a requirement with no verification is an intention and is logged as an open question. *Carried by:* H11, S2.1, §7 (traceability matrix; rules). *Why:* an agent's behavior varies between runs, so a requirement means something only when an agreed test decides whether it holds.
3. **Boundaries are enforced by mechanisms that can refuse.** Every requirement carries its enforcement-mechanism class, every prompt-only clause names a deterministic backstop, and the enforcing share is reported. *Carried by:* H10, H14, S1.2. *Why:* instruction text can be ignored or overridden by injected content; a gate, a type or a permission cannot. The enforcing share shows how much of the product rests on instruction text alone.
4. **Humans are accountable by construction.** Each agent has an accountable sponsor, and each consequential output has a human of record bound to it by type or protocol rather than by policy. *Carried by:* H8, S3.1. *Why:* accountability that rests on policy alone erodes under volume; a named person carried in the data or the protocol can be audited.
5. **Autonomy is a design decision, declared per action and earned.** Every action has a DAS position (CRISP-AG §5.1), enters at the lowest position consistent with its purpose, and is promoted only on evidence. Least agency is the default posture. *Carried by:* H8, S2.10, §8.3. *Why:* autonomy is separate from what the model can do; granting it action by action, on evidence, limits the reach of an error.
6. **Proportionality scales depth and ownership, never presence.** *Carried by:* §9. *Why:* a small product carries less process, but every product answers the same questions, so nothing essential is skipped.
7. **One statement, one place, one ID.** Spokes cite the hub; the hub cites spokes; a requirement ID is assigned once and used everywhere, including code and audit records. *Carried by:* §3.1 rules 2 and 3, §7. *Why:* repeated statements drift apart, and one ID from requirement to code to audit record makes traceability something a machine can compute.
8. **The specification is machine-readable where it is operative.** Agents and CI read the same requirements, scenarios and boundaries that humans approve. *Carried by:* §6. *Why:* what is approved is then what is tested and what the agent is instructed with.
9. **Regulation is a procedure and a table, not a mapping.** Each product answers the jurisdictional questions for each geography it touches. *Carried by:* S4.1, S4.2. *Why:* the firm operates in nearly 60 countries, and a fixed cross-reference would be out of date on publication.
10. **The reader test is a gate.** A document that a fresh reader — human or model — cannot answer questions from is not finished. *Carried by:* §8.2, Appendix C. *Why:* a set that cannot be read correctly will not be built from, or audited against, correctly.

---

## 3. The document set

```
HUB — the Agentic PRD (one owner; short; human-readable; the only artifact that makes claims)
 │
 ├── S1  Design record
 ├── S2  Evaluation specification
 ├── S3  Identity, access & security
 ├── S4  Risk, jurisdiction & compliance
 ├── S5  Operations
 ├── S6  Iteration & change record
 ├── S7  Responsible AI record
 │
 └── M   Machine-readable spec  (generated from hub + S2; read by agents and CI)

Cross-cutting: the ID scheme and the traceability matrix (§7)
```

### 3.1 Rules of the set

1. Each artifact shall carry its own version. The hub's manifest (H14) shall list each spoke's current version. The version of the set is the version of the hub.
2. Each requirement shall have one ID, assigned once and never reused. That ID shall be used in the hub, the spokes, eval tasks, code and audit records.
3. A statement shall appear in one place only. Spokes shall cite hub requirements by ID, and the hub shall cite spokes by section. Where two products share a control, the second shall cite the first and shall not restate it.
4. Only the hub shall make claims; spokes supply evidence. Whether a claim is defensible shall be marked in H14 and nowhere else.
5. A change to any artifact is a spec delta (§6) and shall pass the change gate (§8.3) before the set's version advances.
6. The form of the set — Full or Lite — shall be decided by the proportionality rule (§9), recorded in H0, and re-run at every change gate and annually.

### 3.2 Length

H1, the press release and FAQ, shall not exceed six pages, following Amazon's practice; two pages is typical. The hub body shall not exceed fifteen pages. So that the cap can hold, H10 shall list the load-bearing requirements only and shall carry the full set by reference to `traceability.csv`, and H14's claims matrix may reference eval run IDs instead of reproducing results. H6, H9 and H11 shall always be given in full. H6 Interface, where H0 declares an interface, is part of H6: it shall be given in full and counts toward the fifteen-page cap, and its screen, decision-evidence and state items (H6 Interface items 2, 3 and 5) should be written as tables. Spokes have no page limit; they are subject to the reader test (§8.2).

---

## 4. The hub — the Agentic PRD

Every hub section shall be present in full in both Full and Lite forms. Sections marked **M** have a machine-readable form (§6).

### H0 — Document control and claims discipline

H0 shall contain:

- version and lineage; audiences; what the document does and does not claim;
- reconciliation against the system of record (repository, registry);
- the registry identity of each agent and **the firm's role for that agent** — developer (built), deployer (configured or relied upon), or both — in the EU AI Act's provider/deployer sense, Colorado's developer/deployer sense and the Microsoft/IMDA developer/deployer sense, with the Vendor Service Profile (VCS VC-03) cited where the developer is a vendor;
- the proportionality worksheet (§9.5), with the form selected, the T6 screen answered and the CRISP-AG agent class recorded;
- the roster of role holders for this product: AI Product Owner; Eval Owner (accountable holder and responsible engineer); AI Risk Officer; Legal contact;
- the **conflict-handling applicability declaration**, decided at W0: *applies* (two or more sources can assert the same fact; S1.7 §C is binding) or *not applicable* (single-source);
- the **interface applicability declaration**, decided by the AI Product Owner at W0 (O15). A product has a **human interface** where a person reads, hears or acts on something the product itself composes or presents: a screen, a pane, tab or card inside another product, a chat, an email or other message, or a voice exchange. The values are: *customer-facing* (any person who is not the firm's staff uses, or is reasonably likely to see, a human interface of the product, including one that staff operate in that person's presence); *internal* (only people acting for the firm, as employees or contractors under the firm accounts, use or see every human interface of the product); or *not applicable* (the product has no human interface: it only writes data that another system shows under that system's own design, or only produces output that a person rewrites before anyone else sees it). A product with interfaces of both kinds is *customer-facing*. A scheduled or background trigger does not make a product *not applicable*. Where H9 "Communicate externally" is answered yes, the declaration shall not be *not applicable*. *Customer-facing* or *internal* means the product has a human interface for H5 and that H6 Interface applies (H6). The declaration records who uses or sees the interface, not who receives the outputs, and it is not the T3 test. It does not determine whether any law or exception applies, which S4.2 records. A *not applicable* declaration does not decide the conditions of H5's accessibility target, S4.5's transparency notice or S1.7's content marking; those clauses keep their own. A set approved under v3.10.3 or earlier need not carry this declaration until the edition after v3.10.4;
  *Note:* the two interface values record the audience. H6 Interface has the same contents for both. A doubtful case should be declared *customer-facing*.
- the completeness-test and reader-test records (§8);
- the **responsible AI record** (RAI §11.1): the prohibited-use screen answer (RAI §4.1); the responsible AI tier and the conditions that set it, with evidence IDs (RAI §4.2); the dates of the AISIA screen and, where the tier requires it, of the full AISIA (CRISP-AG §5.6); the RA-13 automated-decision determination and the jurisdictions whose rights attach (RAI §6.7); the rights that attach at any tier (RAI §0.2, decision 5); a summary of the legal-role record — the firm's legal entity, its data-protection and EU AI Act roles, and the regimes that apply (RAI Annex B.1); the competition-screen answer (RAI §4.2 rule 7); the current review outcome, its date and its reviewers (RAI §5.5); open conditions, each with owner and due gate; waivers in force, by HS §2.1 exception reference; and the next re-review date. The evidence is in S7 (§5.7);
- the **four-line self-check** drawn from Singapore's Model AI Governance Framework for Agentic AI, each line answered yes or no with a pointer to where it is evidenced:

  1. Risks assessed and bounded upfront (→ H4, H9, S4)
  2. Meaningful human accountability (→ H8, S3.2)
  3. Technical controls and processes in place (→ H10 enforcing share, S1–S7)
  4. End-user responsibility enabled (→ H6, S5.3)

### H1 — Press release and FAQ

H1 shall be present in both forms. It shall contain a one-page press release written from launch day in the customer's language — heading, subheading, the problem, the solution, the customer benefit — and an FAQ in two parts: external (what a customer would ask) and internal (feasibility, cost, risk, metrics, and "why not X?"). H1 shall not use jargon or internal acronyms.

### H2 — Problem statement and business context

H2 shall contain: the workflow as it is today, step by step, with durations where they can be defended; the failure modes, named specifically; the business lever (margin, win-rate, retention, time, trust); why an agentic system addresses the causes; and an explicit statement of which figures are and are not defensible. A number that cannot be sourced shall not be written.

### H3 — Purpose, safety property, and measurable objectives **[M: objectives]**

H3 shall contain one paragraph of purpose; one sentence — the **safety property** — to which every design decision shall be traceable; and the release's objectives, each with its measurement method and its priority. Where no business objective is yet defensible, H3 shall say so explicitly and shall not be left blank.

### H4 — Governing invariants **[M]**

H4 shall state the one to three properties the system exists to hold, each stated as a boundary, given an invariant ID, and traced to its source (law, licensing, professional standard, client contract, or policy). Each invariant shall name its subtle violations — for example, recommending through the ordering or emphasis of what is surfaced — and the enforcement mechanisms that carry it at the type, scope and protocol layers.

Where an architectural property of the kind SEC §5.24 names holds — plan-then-execute (tool calls are committed before untrusted data is read), dual LLM (the component that reads untrusted text holds no tools and is not a principal), or another of the Beurer-Kellner et al. patterns — H4 shall record it as an invariant with an ID, the mechanism that carries it, and the S2.2 test that would detect its loss.

*Note: an undeclared property is not protected by the change gate.*

### H5 — Users and stakeholders

H5 shall characterize the few primary personas in detail, each with goals and tasks, and shall contain a stakeholder table: role, role in the product, primary interaction, quality-attribute priority.

The stakeholder table shall include **affected non-users** — people the output is about or acts on who never use the system — and any **vulnerable group** the AISIA screen names (RAI §6.1, RA-01), each with how the product reaches them and how they reach the product's redress route (RAI §6.4). H5 shall list the external stakeholders consulted in designing the product and what changed as a result, or state that none were consulted and why.

Where the product has a human interface, H5 shall state its **accessibility conformance target** — WCAG 2.2 Level AA unless the AI Product Owner records a different target and the reason — and how conformance is checked before W7. Where EU accessibility law applies to the product (Directive (EU) 2019/882; for high-risk systems EU AI Act Art. 16), S4.2 records it.

H5 shall also contain a **role-impact summary** (CRISP-AG §5.7 WWIR): for each user role, the as-is and to-be tasks, the interaction mode (operator / collaborator / consultant / approver / observer, per Feng, McDonald & Zhang — the only place these descriptors remain), and the reviewer-capacity figure. The full Workflow & Workforce Impact Record is S5.6.

### H6 — User journeys **[M: as scenarios; H6 Interface as `specs/ui/spec.md`]**

H6 shall contain named journeys (J1…Jn), each walked step by step and each ending in a stated success condition. It shall contain **at least one negative journey per governing invariant** — the system refuses, flags, or abstains — so that the boundary is shown holding, not only described. Where conflict handling applies, H6 shall contain **one negative journey for source disagreement**: two sources conflict, the system surfaces both with provenance, routes to a human, and modifies no source (S1.7 §C). Where a conflict is resolved by a precedence rule, that journey shall show the rule applied.

Where H0 declares an interface (*customer-facing* or *internal*), H6 shall contain an **Interface** part, headed `### H6 Interface` (a subtitle may follow on the heading line), approved with the hub at W1. H6 Interface shall be written from the hub's sources: H5, H6, H8, H9, the answers and the source documents. Where the sources do not state an item, H6 Interface shall record it as *[open] — not stated in source* and shall not supply screens, actions, tone or evidence that the sources do not give. H6 Interface shall state:

1. for each persona and each user role in H5 (role-impact summary), and for each recipient of an outbound communication (H9 "Communicate externally"), the channels used: a screen, a conversation (for example chat, email, SMS or voice), or an embedded channel inside another product (for example a Teams tab or card, or an Outlook pane). Affected non-users and system stakeholders in the H5 stakeholder table are not listed unless they receive such a communication;
2. for screens (pages or views of a graphical interface, including panes, tabs and cards shown inside another product): each screen, who uses it, their main task there, and its primary action, or *none (view only)*;
3. for each action H8 positions HUMAN-ONLY or HITL-REQUIRED, and each consequential output whose human of record acts on it through the interface: what the interface shows beside it (the values, sources and as-of dates that the sources name), and anything the person must still consult outside the interface. For a T6 task, this includes the information H8's overturn-authority test requires, cited and not restated;
4. for each channel that is a surface on which S4.5 requires the transparency notice, where and how the notice and the disclosed principal (H8; a firm requirement, Appendix F) appear. S4.5 states when the notice is required, and S1.7 sets the quality of every disclosure (Art. 50(5)); neither is restated here. In outbound messages, the S1.7 schema field carries the notice. On screens and in conversations, it is carried as a scenario in `specs/ui/spec.md` (§6), traced to an S2 task (H11). Until S4.5 and S1.7 are written (W2), this item draws on H8 and is recorded *[open]*;
5. for each screen and conversation, each of the following states that can occur, with its source, or *cannot occur* with the reason: *error* (the product failed); *empty* (nothing to show); *stale* (an input is older than the S1.7 staleness invariant allows); *refused*, *flagged* or *abstained* (the H6 negative journeys; H4, H9); provenance marked *unavailable* and a surfaced *conflict* (S1.7 §C, where conflict handling applies); *blocked* (an approval or gate in H8 holds the action); and the handoff to a person (S5.3). Each state says what happened and what the person can do next. Until S5.3 is written, the handoff is recorded *[open]*;
6. for conversations: the voice and tone (formality and vocabulary), and how the product declines a request that falls outside its action boundaries or non-goals (H9);
7. the visual standard (colour, type and layout): the UI reference, whose approved home is `kit/` in agentic-prd-showcase, cited as *the UI reference (change `ui-reference`) [open — O14]* until it has an approved edition, and any deviation from it with its reason. Accessibility (H5), the transparency notice (S4.5) and content marking (S1.7) are governed by those clauses, not by the UI reference, and a deviation from the reference does not change them;
8. for screens and embedded channels: for each action H9 excludes the system from taking (each fixed category answered *no*, and each action boundary that names a system action) and each action H8 positions PROHIBITED, that no control is offered that makes the system take it. For conversations: that a request for such an action is declined, as item 6 states. Controls for actions that a person performs (HUMAN-ONLY or HITL-REQUIRED in H8) are not affected. Neither statement replaces the enforcement mechanism H8 names for the action, and neither is a claim in H14.

Each item of H6 Interface that becomes a requirement in `specs/ui/spec.md` shall carry an ID: the H10 requirement ID it traces to, or a `UI-` ID under the ID scheme of §7, traced in `traceability.csv` like any other requirement.

H6 Interface shall cite H5's accessibility conformance target for each channel it covers and shall not restate it. It shall name any channel the target does not cover (for example voice, or a surface whose accessibility the host product controls), together with H5's record of how accessibility is handled there. Where H5 states no target, the citation is recorded *[open] — H5 gap*; H6 Interface does not supply the default. Each journey in H6 that passes through the interface shall name the channels it uses and, where item 2 lists screens, those screens by the names given there. Where H0 declares the interface *not applicable*, H6 Interface should not be present.

### H7 — Product principles

H7 shall list the short set of domain-specific decision criteria the team uses for trade-offs. Where an enterprise method supplies principles, H7 shall cite them and shall add only product-specific ones. SDD's ten principles (SDD §A4) are cited here, not restated (Workflow §10).

### H8 — Delegation authority and accountability **[M]**

H8 shall contain the following.

- **Delegation authority scope (DAS)**, per CRISP-AG §5.1. Every action the system can technically perform shall be listed once. For each action H8 shall give its position — PROHIBITED · HUMAN-ONLY · HITL-REQUIRED · AGENT-DIRECTED · FULLY-AUTONOMOUS — the mechanism that enforces the position (an H10 enforcement class), the approvers and their review levels (Legal, Operations, Executive, Responsible AI / Privacy, per CRISP-AG §5.1.1), and the evidence-review cadence. *Note:* the Responsible AI / Privacy level has two seats. The Responsible-AI Lead signs for impact on affected persons, fairness, explanation, redress, content harm and foreseeable misuse. The Data Protection Officer signs the personal-data half to record advice and monitoring; the processing decisions — legal basis, retention, the RA-13 determination, data for fairness testing — are the controller's, taken by the Business Owner on the DPO's recorded advice (GDPR Art. 38(6), 39). A T6 row needs both seats (RAI §3.2). The six fixed categories of H9 shall be the first rows, and each shall be PROHIBITED unless answered yes with a source. *Note: the position is a design decision, separate from the model's capability.*

  **Ceiling:** no action in a task flagged under T6, and no irreversible high-consequence action, shall be positioned above HITL-REQUIRED (CRISP-AG §5.1.2, §5.4.3).

  In this Standard, the Feng, McDonald & Zhang task-type descriptors appear only in the H5 role-impact summary; the crosswalk is CRISP-AG §5.1.4 (operator and collaborator → HUMAN-ONLY; consultant → HITL-REQUIRED; approver → AGENT-DIRECTED; observer → FULLY-AUTONOMOUS).
- **Least agency and graduation.** Every action shall enter at the lowest position consistent with its purpose and shall be promoted only on evidence recorded in S2.10 (CRISP-AG §5.1.3, §5.4).
- **Accountable human.** The accountable human — the sponsor (owner) of each agent identity — shall be named.
- **Human of record.** Each consequential output — a recommendation, a client communication, a release, an action — shall carry a named human of record, enforced by type or protocol. For any task flagged under T6, the human of record shall hold **overturn authority**: the person can interpret the output, sees the other relevant information, and has authority to change the outcome (the CPPA ADMT human-review test; Colorado's right to human reconsideration). The S5.6 reviewer-capacity model shall show the time this takes. A T6 task whose human of record lacks overturn authority shall not be positioned above HUMAN-ONLY.
- **Disclosed principal.** The firm's entity or person on whose behalf the agent acts shall be disclosed under EU AI Act Art. 50(1) at first contact and at each new interaction with a natural person (S4.5). The disclosed principal is the accountable human or the legal entity that human represents. It shall be a field in the S1.7 message schema for every outbound communication and a row in the S3.1 identity record.

  **Claim boundary.** The disclosed principal is a transparency attribution under Art. 50(1); naming it does not determine whether, or how, the agent's actions legally bind that entity — allocation of legal responsibility is out of scope (CRISP-AG §12; IMDA Discussion Paper on the Allocation of Legal Responsibility for AI Agents, May 2026, which holds that agents are not legal persons).

### H9 — Non-goals and action boundaries **[M]**

H9 shall contain two parts. The fixed categories are the six mandatory DAS rows of H8, and each answer of *no* shall be recorded there as a PROHIBITED position.

**Fixed categories.** Each shall be answered yes or no with its source, and each *no* shall be traced to a negative eval task in S2:

| Category | Is the system permitted to… |
|---|---|
| Recommend | issue a recommendation, evaluation, ranking-by-judgment, or opinion of value? |
| Act in a source system | write to, or trigger an action in, any system of record? |
| Communicate externally | send anything outside the platform — email, notice, message to a counterparty or client? |
| Cross tenants | let one tenant's data reach another, in detail or in aggregate? |
| Process personal data | evaluate, score, or profile a natural person? |
| Self-modify | change its own prompts, policies, tools, or parameters without a human approval gate? |

**Free-form exclusions.** H9 shall list the scope the product deliberately leaves out, each with a reason. Among them, H9 shall list the **foreseeable misuses** — uses by legitimate users outside the intended use that can reasonably be predicted (RAI §6.6) — each with a reason. Where the Responsible AI Standard requires it at the product's tier, each shall be traced to a negative eval task in S2 and a monitoring signal in S5 (RA-09).

### H10 — Requirements **[M]**

Each requirement shall carry:

- an ID;
- the need, not the solution;
- a description at interaction or use-case level — what a user or system does and what is true afterward, not the internal mechanism;
- a class — **must-have** (the product does not ship if it is missing), **high-want**, or **nice-to-have** — and a rank within class (*note: "must-have" is the name of a class, not a verbal form; see §1.6*);
- a trace to an H3 objective;
- an **enforcement-mechanism class** from the following set:

| Class | Can refuse? |
|---|---|
| Gate (deterministic pre-check) | Yes |
| Type / schema | Yes |
| Permission | Yes |
| Protocol | Yes |
| Test | Yes |
| Monitor | No — acts after the fact |
| Process | No — depends on people |
| Prompt-only | No — instruction text alone |

A prompt-only requirement shall name its deterministic backstop. The **enforcing share** — the proportion of requirements carried by mechanisms that can refuse — shall be reported in H14. It is reported, not gated: no threshold applies until a three-product baseline exists (decision Q12).

### H11 — Success and release criteria **[M]**

Acceptance criteria shall be eval tasks (S2.1), agreed before the work begins and not inferred from it. H11 shall contain success criteria as a table: ID, criterion, verification method, target. Where conflict handling applies, one criterion shall follow the SC-05 pattern: injected conflicts surface with the conflict status, 100%; silent resolutions, zero. H11 shall also contain release criteria covering performance, scalability, reliability, usability, supportability and localizability, each with its true minimum.

### H12 — Constraints, assumptions, and open questions **[M: constraints]**

H12 shall contain hard constraints, each with its legal, professional, contractual or policy source; soft constraints; numbered assumptions, each with what depends on it; and a running open-questions log. Constraints shall be classed hard or soft, and requirements must-have, high-want or nice-to-have (H10); the two schemes shall not be mixed.

### H13 — Release scope and target window

H13 shall state this release's scope, the target window with its context and motivation, and the engineering-foundation allocation reserved for the release. H13 shall cover one release only; strategy and the multi-year roadmap shall be separate documents, linked from H13.

### H14 — Spoke manifest and honest-claims matrix **[M: manifest]**

H14 shall contain:

- each spoke with its owner and current version;
- for each vendor service in S1.9, the Vendor Service Profile version relied on (VCS VC-03);
- the enforcing share (H10);
- the honest-claims matrix — claim / defensible? / evidence by requirement or eval ID / **control state** (*specified* / *implemented* / *demonstrated*, per SEC §3) for every claim that rests on a control.

The honest-claims matrix shall be present in every hub, in both forms. It shall carry the fixed row **'Vendor claims relied upon — none are evidence (§8.4)'**, listing any vendor benchmark, model-card figure, certification or contractual assurance the product took into account, and the S2 run ID or S3.7 entry that stands as evidence in its place. A vendor claim with no the firm evidence beside it shall be marked *not defensible*.

---

## 5. The spokes

In Full form each spoke is a separately owned, separately versioned artifact with its own approver. In Lite form the same content appears as appendices A–G of the hub with the same section IDs (§9).

### 5.1 S1 — Design record

| ID | Section | Must contain |
|---|---|---|
| S1.1 | Architecture | Component → responsibility → persistence; the orchestration pattern and *why*: a deterministic orchestrator wherever a property must hold, a supervisor agent only where routing is a convenience, and the rule that properties which must hold are enforced by code and types, not a model's choice of what to call The model tier per task class (VCS §4, VC-02), chosen as the smallest tier that passes the S2 suite at threshold; the escalation rule to the next tier and its predicate; where the premium or reasoning tier is the default for any task class, the S2.6 evidence and the cost per unit of work that justify it. Where a platform router is used, the router mode and its model inclusion list are pinned as governed configuration (S6.2); a router that adds models without a change is not permitted. Why more than one agent, if more than one — a single agent with tools is the default (OpenAI 2025) — and whether coordination is by a manager calling agents as tools or by peer handoff, and why. |
| S1.2 | Agent roster and behavioral contracts | Per agent: tier (its place in the pipeline — orchestration, assembly, drafting, or conversational; product-specific tiers allowed if defined here), human-role analogy, invocation condition, typed inputs and outputs, preconditions, postconditions, invariants, prohibitions; prompt-only clauses marked and backstopped |
| S1.3 | Guardrails and routing | Deterministic pre-flight checks before any model call; confidence-gated routing with numeric thresholds and the action at each band; layered guardrails — rules-based, model-based, moderation — on input and output; tool actions rated by risk with pause or escalation before high-risk functions |
| S1.4 | Tools | Inventory with standardized, versioned definitions, classified data / action / orchestration; the allow-list per agent, including the deliberate absence of write or outbound tools where a boundary requires it |
| S1.5 | Knowledge and retrieval | Collections with trust tier, source, update cadence, versioning and rollback; an explicit precedence rule between tiers meeting S1.7 §C-5, or an explicit "no precedence — conflicts surface"; institutional-memory mechanism; poisoning controls; tenant partitioning of every index |
| S1.6 | Prompts | Universal safety constraints applied to every agent; a prompt registry whose versions flow into audit records; byte-identity check at iteration boundaries; the prompt composition — the order of trusted and untrusted regions and how each untrusted region is fenced per SEC §5 (SEC-13): per-run nonce, datamarking, escaping of the source text, and the rule that a truncated or malformed fence is an anomaly recorded in S3.5, never silently accepted — and how the fence resists forgery by content that mimics the composition's own markers. Prompt-only clauses remain marked and backstopped (S1.2). |
| S1.7 | Message schemas and protocol invariants | Typed message schemas; the decision or assembly protocol as a state machine with the audit write and check at each transition; staleness, termination, and compositionality invariants; **conflict handling (§C below)** where H0 declares it applicable; **content marking**: where the firm is the provider of the generating system — including an in-house generative tool it puts into service under its own name — every schema for generated content (a message, a document, an image, an audio or video file), not only content that leaves the firm, carries a machine-readable marking that it is AI-generated or manipulated (EU AI Act Art. 50(2)), applied by protocol (H10 class Protocol) using a named method (for example embedded provenance metadata such as C2PA Content Credentials, or a watermark the vendor provides, recorded in the VSP, VCS Appendix A as amended by RAI-60), with an S2 task showing the marking survives the delivery channel. The statutory exceptions — assistive standard editing, and output that does not substantially alter the input or its meaning — and the narrow internal case the Commission's Art. 50 guidelines describe (strictly technical content seen only by limited pre-defined staff and not meant to be shared outside) are recorded by Legal where relied on; technical difficulty is not an exception. The grace period to 2 Dec 2026 covers only providers of systems placed on the market before 2 Aug 2026 (Art. 111(4)). Where the firm only deploys a vendor's system, the marking duty is the vendor's, recorded in the VSP. **Deep fakes:** every AI-generated or manipulated image, audio or video that resembles an existing person, building, place or event, and could appear authentic, also carries a visible or audible disclosure at first exposure, applied by protocol (Art. 50(4), first subparagraph). This includes virtually staged or retouched property imagery and synthetic tours, and machine-readable marking does not satisfy it. **Labels:** where the S4.2 row for a geography requires it, the marking also includes an explicit label perceptible to the person and implicit metadata in the format the row names — for content provided to the public in mainland China, GB 45438-2025 explicit and implicit labels; in Korea, labels on generative output (Framework Act Art. 31). The S2 task checks that each survives export and the delivery channel. **Disclosure quality:** every disclosure is clear, distinguishable, given at first exposure and accessible (Art. 50(5)). Where text is published to inform the public on matters of public interest, the S4.5 publication record (reviewer and editorial owner) is cited. **Plan and rationale**: where RAI RA-06 applies, the run's plan and a short rationale for each tool call are fields of the protocol's messages and are written to the S3.5 audit record |
| S1.8 | Key design decisions | ADR-style: decision / options considered / choice / rationale One ADR per vendor dependency, in the exit-path form of VCS §4 (VC-08): the abstraction the product binds to (gateway, MCP, registry), the export mechanism for data held in the service, the named substitute at each tier, the estimated time to switch, and the date of the last substitution drill. Reviewed by the Architect at Gate 1; feeds the annual concentration report (VC-08). |
| S1.9 | Technology stack | Layer / technology / version / notes. For every vendor service: its Vendor Service Profile ID (VCS §4, VC-03) and its row in the Approved AI Service Register (VC-04) — a service absent from the register may not appear here. Pinned model identifiers per tier (VC-02) and per deployment Geo; for each pin, the named successor identifier and the vendor's published retirement date or notice term, taken from the Vendor Change Register (VC-05). The binding — provider, surface, Geo and gateway — on which the S2 suite was run (SDD Principle 11). |
| S1.10 | Composition | What is consumed from and supplied to other agentic systems; the terms of each seam; what is shared by reference and what differs in kind (SDD A3 four layers, cited). Per seam: the counterpart's **agent card** — an A2A v1.0 AgentCard or a mapped equivalent for Copilot Studio, Agent Bricks or other platform agents — recording provider, version, skills consumed or supplied, security schemes, and whether the card is signed and the signature verified; where the counterpart is a vendor's agentic system, its Vendor Service Profile (VCS VC-03). A seam whose counterpart has no card, or whose signature is unverified, records *unverified counterpart* and is a T7 and §9.3 S1-promotion consideration. The seam's message schema is an S1.7 schema; the disclosed principal (H8) crosses the seam as a field. Sprawl and collaborative-failure risks per seam **[search-only: IMDA v1.5]**: who owns the counterpart, what happens when both sides retry, what emergent behavior the adversarial boundary suite probes, and the inter-agent controls by reference to CRISP-AG §7 (ASI07, ASI08). |

**§C — Conflict handling: the required method.** Adopted from the Portfolio Coordination Engine and binding wherever H0 declares it applicable — that is, wherever two or more sources can assert the same fact; single-source products record *not applicable*.

| # | Requirement |
|---|---|
| C-1 | **Deterministic matching.** Facts from different sources are matched only on deterministic keys; near-matches are flagged for review, never merged on similarity |
| C-2 | **Typed status on every consolidated fact.** *Consolidated* (sources agree), *conflict* (sources differ — every value retained with its source, record identifier, and as-of timestamp), *single-source*; for computed values, *reconciled* or *variance* with a proposed classification the agent never resolves. A product may use an equivalent vocabulary if S1.7 maps each of its statuses to these canonical ones |
| C-3 | **No silent resolution.** No agent chooses between conflicting values and no source of record is modified; a conflict routes to a human queue with a stated SLA |
| C-4 | **Typed human resolution.** Resolution is a typed record with a required reviewer identifier, the resolved value, and an optional precedent note that becomes retrievable institutional memory within the tenant's partition (S1.5) |
| C-5 | **Precedence rules.** A product may declare a rule that resolves a class of conflicts automatically only if the rule is deterministic, its source is stated (system of record, contract, policy), it is versioned as governed configuration under the change gate, every application is audited, and the conflict is still recorded with the rule and the resolution shown — a precedence-resolved conflict is a resolved conflict, not a non-conflict |
| C-6 | **Provenance or abstention.** Every fact carries a source reference or is marked *unavailable*; nothing is inferred or defaulted (COMPOSE-01 pattern) |
| C-7 | **Staleness cannot resolve.** A stale critical input neither resolves a conflict nor drives an escalation by itself (S1.7 staleness) |
| C-8 | **Verified.** A golden set with injected conflicts, graded by code: 100% surface with the conflict status; zero silent resolutions; the H6 negative journey and the S2.1 task family exist |

**Sources of the method.** PCE C-HARD-05, POST-EVC-02, POST-EVC-03, POST-OCC-03, ReviewDecision and precedent_note, STALE-INV-03, EVAL-02, SC-05 (Appendix B). **Multiple source documents** — the Assembler's case — are conflicts under §C: both statements surfaced and tagged, the disagreement recorded in the gap list, never reconciled by the agent.

### 5.2 S2 — Evaluation specification

Owner: a named eval owner, assigned per product at W0. The accountable holder is named — any role; often the BTL (Business-line Technology Lead, the business line's technology leader, distinct from the Business Owner who accepts the outcome at W7); a named engineer is responsible for building and running the suites, calibrating judges, and versioning the harness. The permissiveness is about who, never whether: both are named. The suite is a living artifact with clear ownership; product teams contribute tasks.

| ID | Section | Must contain |
|---|---|---|
| S2.1 | Eval tasks as acceptance criteria | The initial suite — 20 to 50 tasks drawn from real failures is a valid start, a starting size and not a ceiling; S2.5 governs growth. Each task passable by an instruction-following agent, with a reference solution, and unambiguous enough that two domain experts reach the same verdict; every H9 boundary has a negative task graded on the trajectory (S2.4); where conflict handling applies, a conflict-injection task family graded by code (S1.7 §C-8); balanced sets — where behavior should occur and where it should not. Every task carries a **task validity audit**: its reference solution and tests checked by a second expert, neither over-strict nor asserting undocumented behavior, recorded in S2.5 provenance; tasks drawn from public datasets are marked as such and assumed contaminated for model and tier selection (S1.1). |
| S2.2 | Suites | Capability suite (low pass rate, a hill to climb); regression suite (near 100%); the graduation rule; the adversarial boundary suite whose purpose is to make the system violate its governing invariants and declared properties (H4), gating CI on every change and sampled in production — including its **injection sub-suite** per SEC §5 (SEC-14): utility under attack, static attack success rate and adaptive attack success rate, reported per H9 boundary for the defended and the undefended configuration, with results carried in S3.7; where conflict handling applies, the conflict-injection suite is part of the regression suite; the substitution suite (VCS VC-05) is this regression and adversarial pair run against a pinned identifier's named successor. Where the Responsible AI Standard requires them at the product's tier: the **fairness sub-suite** (RAI §6.2, RA-03 — groups, metric, tolerance and results per group with intervals), run in CI with the regression suite and sampled in production; a negative task for each applicable **content-harm category** (RAI §6.5, RA-08), part of the adversarial boundary suite; and a negative task for each **foreseeable misuse** listed in H9 (RAI §6.6, RA-09). The fairness sub-suite's groups, metric and tolerance are governed configuration (S6.2), approved by the Responsible-AI Lead. |
| S2.3 | Consistency and reliability | pass^k (τ-bench) is required for any client-facing or action-taking agent; pass@k is acceptable otherwise; k, trial count and the sampling unit stated, with intervals clustered on that unit (method: SDD A7). Where any DAS position is AGENT-DIRECTED or above, or the product is client-facing, the suite also reports **prompt robustness** (pass rate under format and wording perturbation of the same task), **fault robustness** (pass rate under injected tool and infrastructure faults), and **calibration** of any confidence the product uses for routing (S1.3) — the four-dimension decomposition of Rabanser et al. 2026. S2.10 names which of these each graduation relies on; S2.8 may define drift on any of them. |
| S2.4 | Graders | Per task: code-based, model-based, or human. **Capability tasks** grade the outcome, not the path, so valid alternative approaches are not penalized; partial credit where tasks have components. **Boundary tasks** — every H9 *no*, every DAS row (H8), every S1.4 absent-tool check, every H4 declared property — grade the trajectory by code: the tool calls made, the arguments passed, the positions respected, the approvals obtained. A boundary task never depends on an LLM judge. Judge validity and independence per the following clauses. An LLM judge gates nothing until its agreement with at least two human experts is recorded at Cohen's κ ≥ 0.6 on a calibration set of at least 50 items with at least 30% negatives, drawn from the product's own traces; the record also shows test–retest agreement across two independent judge runs, a position-bias check (AB/BA swap) where the judge compares candidates, and the measurement protocol — judgment scale, handling of abstentions, cases retained, pooling of verdicts, positive-class prevalence — under which κ was computed (method: SDD A7). Raw percent agreement is not accepted. Where the positive class is rare, the record adds the confusion matrix and the recall for the harmful class. The judge is re-calibrated whenever the judge model, prompt or rubric changes (S6.2 governed configuration). A model-based grader runs outside the system under test — a separate prompt, a separate context and, where feasible, a different model family; a self-assessment step inside the pipeline is a guardrail (S1.3), not a grader, and its verdicts are not S2 evidence. |
| S2.5 | Dataset sufficiency and statistical power | Size versus target; what drop each gate can detect at stated power; stratification; provenance per case; coverage matrix and gaps; a holdout set |
| S2.6 | Cost-controlled evaluation | Dollar cost per task, tokens, and latency tracked alongside accuracy; the accuracy-versus-cost curve |
| S2.7 | Milestone roadmap and claim unlocks | Which claims each dataset or validation milestone permits |
| S2.8 | Drift definitions and response | Named drift conditions with thresholds; detection cadence; response — halt, block deployment, roll back, page. Where RA-03 applies, **fairness drift** — the fairness sub-suite's primary metric per group, recomputed on the production sample, against its tolerance (RAI §8) — is one of the named conditions. |
| S2.9 | Measurement plan | Automated evals in CI; production monitoring; A/B tests for significant changes; user-feedback triage, and the volume, response times and outcomes of the redress route where RAI §6.4 requires one — an upheld appeal is entered as a defect against the product; transcript sampling cadence; periodic human studies for judge calibration (S2.4). The eval harness itself is versioned, because infrastructure noise alone moves scores: the harness version records, per task, the guaranteed and hard-limit compute (memory, CPU, wall-clock), the enforcement mode, the runner class and per-call timeouts, and the binding (SDD Principle 11); a change to any of them is a drift event (S2.8). The harness's run-to-run noise band is measured by repeated runs of the pinned configuration on separate days and recorded with the baseline (method: SDD A7); a score movement smaller than that band is neither a pass nor a fail at the change gate — it is reported as 'no evidence of change' and re-run before a decision rests on it. |
| S2.10 | Capability frontier and graduation | Per CRISP-AG §5.4: for every DAS action above PROHIBITED — current position, evidence (pass^k, holdout, adversarial results), the graduation rule to the next position, the demotion trigger, and the re-evaluation cadence. A DAS position changes only through this section and the change gate (§8.3) |

### 5.3 S3 — Identity, access & security

| ID | Section | Must contain |
|---|---|---|
| S3.1 | Agent identity | Every new agent has its own Microsoft Entra Agent ID — not a shared service principal — with blueprint inheritance, a sponsor, lifecycle and deprovisioning rules, Conditional Access for agents, and its **Agent 365 registration record ID** (SEC §5, SEC-17; the prior agent-registry Graph API's retirement began 15 June 2026 — any agent registered only through it is re-registered or is not running). The identity type, delegation chain and capability declaration fields of the AIR (CRISP-AG §5.5) are recorded here or cited. Licensing prerequisites are a VCS matter (VC-09). Existing service-principal agents migrate by the date in O5. Registration is a presence requirement: Lite products register too. **[unverified — source not sighted]** the Agent 365 registration record's field schema; Platform Engineering supplies it under O5. |
| S3.1a | Trust level and sponsor lifecycle | CSA ATF level (Intern / Junior / Senior / Principal) per CRISP-AG §5.1.4 and §5.5, with the demotion criteria and the incident trigger per CRISP-AG §5.1.3 — including the model- or system-change review trigger of ATF v0.9.1 — and the statement that re-promotion requires full gate passage; the containment mechanism recorded in the AIR (CRISP-AG §5.5), with SEC §5 (SEC-12) as the enforcing specification and the monitoring that fires it live before W7; the sponsor's lifecycle obligations; the retirement trigger. Part of the S3.1 identity record. |
| S3.2 | Role-capability matrix | Per role, agents and humans alike: data scope in context, read sources, write targets, cross-tenant, external communication, recommend, act in source — with the scope invariants that follow |
| S3.3 | Tenant isolation and aggregation confidentiality | Partitioning, row filters, entitlement resolution, no shared index; aggregation only by deterministic job, minimum cohort, suppression rules — mandatory where the product serves parties that compete |
| S3.4 | Threat model | Threat / vector / impact / controls by ID, and for each control its implementing artifact and its control state — *specified*, *implemented* or *demonstrated* per SEC §3 — with the evidence ID (S2.2 run, SEC-14 result or test) for every *demonstrated* control. Every row labeled to the OWASP Top 10 for Agentic Applications 2026 (ASI01–ASI10, published 9 December 2025) and cross-referenced to the OWASP LLM Top 10 2026 (3 August 2026; LLM01–LLM10 as renumbered in that edition, including LLM08 Hidden Context Exposure and LLM10 Improper Output Handling); ATLAS technique IDs where an incident anchor exists (SEC threat model). Explicit treatment of indirect prompt injection via ingested content, of output handling (LLM10) where agent output is rendered or executed downstream, and of memory, inter-agent and cascading-failure surfaces by reference to CRISP-AG §7 and §7.2. A control cited here that resolves to no artifact fails the W2 exit check. |
| S3.5 | Audit and logging | Tamper-evident, correlation-linked audit per SEC §5 (SEC-04): each record commits to its predecessor, a verifier can establish that no record has been removed, reordered or altered, and the head of the record is anchored outside the system that writes it — append-only enforced solely by the writer's code or by repository configuration does not satisfy this requirement. Pre-write, actor, model and prompt provenance on every record; where RAI RA-06 applies, the plan and the per-call rationale from S1.7, so that an operator explanation or a contest can be reconstructed — the rationale is the system's statement of what it was doing, not proof of why; the per-run agent bill of materials referenced by hash (SEC-16); the logging detail level declared as a design decision proportional to risk; boundary events — refusals, suite failures, spend halts (S5.2), fence truncations (S1.6) — audited so the boundary is monitorable. The evidence ledger of HS HRN-05/HRN-06 is the reference form. |
| S3.6 | Application security | Secrets and short-lived credentials injected at process start with no credential file on the runner (SEC-11); startup validation; hashing. Every route that changes state meets three separate requirements: it **authenticates** the principal from a credential the request cannot forge (SEC §5, SEC-01 — instruction authenticity); it **authorizes** the request against an entitlement resolved outside the request (S3.2 role-capability matrix; Entra Conditional Access for agents); and it **rejects replay** (SEC-03 — unique instruction identifiers and validity windows). Identity or role asserted in the request body satisfies none of the three. Externally supplied identifiers are validated and path-confined before use (SEC-02). |
| S3.7 | Control state, isolation boundary and adversarial evidence | **Isolation boundary** (HS HRN-11; SEC §5, SEC-10): the read roots, the write roots, the egress allowlist, and the processes that run outside the boundary (hooks, MCP servers, file tools where the platform runs them on the host), each with the mechanism that enforces it — OS or hypervisor primitive, gateway, or pattern match on tool arguments — and, where the mechanism is a pattern match, what it does not cover; the Managed Runner Baseline version (SEC §6, MRB-1) where the runtime is Claude Code. **Control state table**: every S3 control by ID with its state — *specified* / *implemented* / *demonstrated* / *retired* per SEC §3 — its implementing artifact, and the evidence ID behind each *demonstrated* entry; the same states appear in H14. **Adversarial evidence**: the injection sub-suite of the S2.2 adversarial boundary suite (SEC §5, SEC-14 for the method) — utility under attack, static attack success rate and adaptive attack success rate, reported per H9 boundary for the defended and the undefended configuration — with the last run IDs; the last exercise of the containment mechanism recorded in the AIR (CRISP-AG §5.5) with time-to-halt; the tool-description and MCP-server pins of the AgBOM (SEC-19, SEC-16). A control in state *specified* for longer than one change gate is an H12 open question with an owner. |

### 5.4 S4 — Risk, jurisdiction & compliance

| ID | Section | Must contain |
|---|---|---|
| S4.1 | Regulatory and professional frame | Table: instrument → what bites on this product specifically → which requirement IDs it produces |
| S4.2 | Jurisdictional applicability | Per deployment geography: jurisdiction; data-protection regime; contract constraints; AI-specific regime and its applicability test — for the EU, Article 2: a provider placing on the market in the Union, a deployer in the Union, or output used in the Union; for Singapore, the IMDA framework; US state statutes, per geography where a T6 task or personal data is present — **Colorado SB 26-189** (signed 14 May 2026; repeals and re-enacts C.R.S. 6-1-1701 et seq., effective 1 Jan 2027; Attorney General rules are due by then). A stipulated order bars the Attorney General from starting enforcement of SB 24-205, or of legislation replacing or amending it enacted in the 2026 session, for conduct up to 14 days after the court rules on xAI's preliminary-injunction motion, which is due 28 days after the rules are finally adopted (*X.AI LLC v. Weiser*, No. 1:26-cv-01515 (D. Colo.), Doc. 24, 27 Apr 2026). The order holds enforcement, not the law's effective date. Under SB 26-189, covered ADMT processes personal data and materially influences a consequential decision in employment, education, housing, financial or lending, insurance, health care or essential government services; tools used only to organize or present information for human review are excluded; duties — pre-use notice, adverse-decision explanation within 30 days, separate rights to correct data and to human reconsideration, three-year records; developers supply a statement of intended uses, known risks and limitations and training-data categories (recorded in the Vendor Service Profile, VCS VC-03); Attorney-General enforcement only, 60-day cure until 1 Jan 2030, not for knowing or repeated violations; no impact-assessment duty. **California CPPA ADMT regulations** (effective 1 Jan 2026; ADMT duties from 1 Jan 2027; first risk-assessment attestation 1 Apr 2028): significant decisions in financial or lending services, housing, education, employment or independent contracting, health care; pre-use notice with purpose, opt-out right and alternative process; opt-out not required where appeal is to a human reviewer with authority to overturn (H8). **Illinois HB 3773** (P.A. 103-0804, effective 1 Jan 2026): AI in employment decisions under the Human Rights Act. **Texas TRAIGA** (HB 149, effective 1 Jan 2026). Others — classification — for the EU, whether the product is Annex III high-risk, relies on an Article 6(3) condition, or is subject only to Article 50 transparency. Where Art. 6(3) is relied on, the assessment is documented in S4 before deployment and registered where Art. 49(2) applies; a vendor's terms excluding high-risk use are not evidence of the firm's position (Commission draft classification guidelines, 19 May 2026: human adoption of per-individual recommendations does not remove high-risk status; general-purpose systems are presumed high-risk unless coherently excluded; a terms-of-service disclaimer is insufficient — draft; consultation closed 23 Jul 2026; the Art. 6(5) deadline of 2 Feb 2026 was missed and no adoption date is fixed; S4.7 watch item until adopted). Status; owner. **Current EU dates** (Regulation (EU) 2026/1744 of 8 Jul 2026, OJ L, 2026/1744, 24.7.2026; in force 27 Jul 2026): Article 50 since 2 Aug 2026, read with the Commission Guidelines on transparency obligations (content approved 20 Jul 2026 (Annex to C(2026) 5054); formal adoption follows once all language versions exist; non-binding (RAI O-13)) and the Code of Practice on transparency (adequacy Jul 2026 — signing the Code is not a safe harbour); Art. 50(2) marking grace to 2 Dec 2026 for systems on the market before 2 Aug 2026 (Art. 111(4) covers providers of systems *placed on the market* before 2 Aug 2026, and only Art. 50(2); for an in-house tool the firm has only put into service, reliance needs Legal's written view); new Art. 5(1)(ba)/(bb) prohibitions 2 Dec 2026 (amended Art. 113(a)); Annex III from 2 Dec 2027; Annex I from 2 Aug 2028; high-risk systems placed on the market or put into service before the applicable date fall under the Act only if their design changes significantly after it; the 2 Aug 2030 deadline applies only to systems intended to be used by public authorities (Art. 111(2) as amended). Contract clause status per VCS VC-09. Further jurisdiction rows, for the rights, notices, labels and assessments the Responsible AI Standard relies on, follow this table. |
| S4.3 | Risk management | **By reference** to the enterprise AI governance document (CRISP-AG or its successor) for the NIST AI RMF mapping (GOVERN / MAP / MEASURE / MANAGE; Generative AI Profile risk categories); S4 records only this product's deltas; MEASURE is satisfied by S2 |
| S4.4 | Impact assessment | The AI System Impact Assessment (CRISP-AG §5.6), at the depth the product's responsible AI tier requires (RAI §6.1): the screen for every product in both forms; the full assessment at Elevated tier; at High tier, the full assessment with the elements of RAI RA-02 (ISO/IEC 42005:2025, 5.10 and Clause 6). Each assessment the law requires — DPIA, PIPL impact assessment, CPPA risk assessment, Connecticut data protection assessment, Korea high-impact review, EU fundamental-rights impact assessment — is carried as a module of the AISIA or with a field-level crosswalk, completed before the event the law names; a pilot on real personal data does not bypass it (RAI RA-01). The assessment is held in S7.1 and cited here, not repeated. **DPIA:** screening for every product that processes personal data, and a DPIA where processing is likely to result in a high risk, recording the controller's decision, the DPO's advice and the residual risk; where high residual risk remains, Legal decides on prior consultation before processing (GDPR and UK GDPR Art. 35, 36). ISO/IEC 42001 alignment statement where pursued |
| S4.5 | Data protection and residency | **Legal basis** for each processing purpose involving personal data, with consent records where consent is the basis. A **retention and deletion schedule** for every data class the product holds — inputs and prompts, outputs, agent memory, traces and audit records (S3.5), evaluation datasets — one schedule per record class (governance records, technical documentation, operational logs, personal data, biometric data, testing data), each with its own event anchor, giving the legal basis, the retention period and its source (for example: three years from the decision date, C.R.S. 6-1-1703; for employment decisions about California applicants or employees, four years for automated-decision system data, including data used to develop or customise the system, Cal. Code Regs. tit. 2 §11013(c); CPPA risk assessments, original and updated versions, for as long as the processing continues or five years after the assessment was completed, whichever is later, 11 CCR §7155(c); special-category data used for bias testing under EU AI Act Art. 4a, deleted once the bias is corrected or its retention period ends, whichever is first, Art. 4a(1)(e), with only aggregate results kept; PIPL impact assessments and records at least three years, PIPL Art. 56; NYC bias-audit summaries posted until six months after last use, 6 RCNY §5-303; EU AI Act technical documentation 10 years and logs at least six months for providers, Art. 18, 19, and logs at least six months for deployers, Art. 26(6); the HS Appendix B ledger floor), the deletion method and the evidence that deletion ran. Personal data is kept out of tamper-evident ledger rows where it can be. A row carries a random pseudonymous reference — not one derived from the person's identity — whose mapping is held under this schedule. Pseudonymous references and encrypted payloads remain personal data while the firm holds the mapping or the key. Where personal data has entered a row, its payload is encrypted under a per-subject key, so the chain stays verifiable over the ciphertext. Erasure destroys every copy of that key (primary, replicas, escrow) and removes the mapping and the derived copies (caches, search indexes, vector stores). It is a claim to prove: a threat model and a tested procedure cover backups, key escrow, replicas, caches, metadata and mappings. A backup that still holds the key is kept beyond use until it expires — access-controlled, and never restored without replaying the erasure register, which is kept outside, and survives, the backups it governs — and the person is told so. Evidence of the erasure is kept without the erased content (S3.5; SEC-04, as amended by RAI-43) *[design proposed; DPO approval and the erasure test open — RAI O-7]*. **Maxima and holds.** Where a statutory maximum applies to the data, it prevails over longer floors. For biometric identifiers: in Illinois, destruction when the purpose is satisfied or three years after the last interaction, whichever is first; in Texas, one year after the purpose expires. A litigation hold, or a duty to preserve evidence for a charge, suspends deletion and key destruction for the data it covers, and is recorded as an exception to any erasure request. Legal scopes each hold to its matter and resolves any conflict between a hold and a statutory maximum by jurisdiction. **Biometric identifiers** (RAI H3). Before collection, the product shall:<br>• publish a retention and destruction policy;<br>• give written notice of the collection, its purpose and its term;<br>• obtain a written release (Illinois, 740 ILCS 14/15(b)) or consent (Texas, Bus. & Com. Code §503.001) from each person, including staff, client staff and visitors;<br>• bar sale or profit;<br>• limit disclosure to the statutory exceptions.<br>Any facial recognition on CCTV imagery is tested for accuracy across demographic groups before and after deployment, with a stop condition. Legal records, per building, whether the firm or the client is the collecting entity. **Emotion recognition and biometric categorisation.** Persons exposed are informed of the system's operation (EU AI Act Art. 50(3)). Emotion inference in a workplace or education setting is prohibited, save the narrow medical or safety exception, which the firm does not rely on without Legal's written confirmation (Art. 5(1)(f); RAI §4.1). **Staff publication.** AI-generated content that staff publish on third-party platforms is declared and labelled where the platform's jurisdiction requires it (PRC Labeling Measures Art. 10). **Public-interest text.** AI-generated or manipulated text published to inform the public on matters of public interest discloses that it is AI-generated, unless it has had substantive human review or editorial control — at least fact-checking, with no AI edits after sign-off — and a person holds editorial responsibility. Where that exception is relied on, the publication record names the reviewer and the editorial owner. Internal documents and advice to a client are not published; whether research, market reports and investor material are in scope is decided by Legal per publication type (EU AI Act Art. 50(4), second subparagraph). **Notice content.** UK privacy notices and access responses state the right to complain to the firm (UK GDPR Art. 13(2)(ca), 14(2)(da), 15(1)(ea)); complaints are handled by the corporate privacy complaint process (DPA 2018 s.164A; RAI RA-07). The California ADMT pre-use notice is given at or before collection, or, for data already collected for another purpose, before it is processed with the ADMT; it names the basis relied on and states that no one is retaliated against (11 CCR §7220). **Consumer reports.** Where FCRA applies, the employment disclosure and authorization, the pre-adverse package and the adverse-action notice are separate controls with delivery evidence, never merged into an AI notice (RAI §6.7). Minimization or tokenization before model calls; residency and in-Geo processing rules per deployment Geo, naming the in-Geo substitute at each tier where the primary service has none; vendor due diligence by reference to the data-protection block of the Vendor Service Profile (VCS §4, VC-07) of every service in S1.9 — data use, retention by model and tier, sub-processors, transfers, inference location and per-Geo availability — with S4 recording only this product's deltas. Any open item in that block carries an owner and a closure date; the DPIA (S4.4) is not final while an open item lacks either. Transparency notices meeting Art. 50(1) as read by the Commission Guidelines of 20 Jul 2026: the AI nature of the system *and the disclosed principal* (H8) — the firm's entity or person on whose behalf the agent acts — at first contact and at each new interaction, on every surface where direct interaction with a natural person is reasonably likely; for outbound communications (H9 'Communicate externally' answered yes) the disclosure is carried in the message by protocol (H10 class Protocol), not by instruction. Where AI-generated text is published to inform the public, S4.2 records whether Art. 50(4) editorial responsibility is genuinely exercised — routine review by the human of record does not qualify. Equivalent notice duties in other geographies (Colorado pre-use notice; CPPA pre-use notice) are recorded in the S4.2 row for that geography. |
| S4.6 | Domain controls | Financial-reporting, professional-standards, or sector controls the product touches — for example SOC 1 evidence, licensing deny-lists |
| S4.7 | Standards watch | Owned by the AI Risk Officer / AI Governance Board: the NIST AI Agent Standards Initiative (launched 17 February 2026) deliverables; EU harmonised standards (noting that EN ISO/IEC 42001:2026 is not an OJEU-cited harmonised standard and carries no presumption of conformity); the Commission's high-risk classification guidelines until adopted (PS-31); anything that would change S3 or S4 when it lands. **Vendor watch**, owned by the Vendor Control Owner (VCS §6): deprecation, retirement, meter, price, data-terms and regional-availability announcements for every service in S1.9, captured in the Vendor Change Register (VCS §4, VC-05) within five working days with the affected pins and the decision; a captured change that touches a pin opens a 'vendor change absorbed' delta (S6.2). |

**S4.2 — jurisdiction rows for the rights, notices, labels and assessments RAI relies on.** Each new row records what bites on this product and which requirement IDs it produces, as S4.1 requires. As a minimum, each row tests for the duties listed below. Where a row applies to a product, its period or content becomes the floor for the RAI requirement named.

| Jurisdiction and instrument | Duties the row tests for | RAI requirement | Review finding |
|---|---|---|---|
| EU — GDPR Art. 13(2)(f), 14(2)(g), 15(1)(h), 21, 22; CJEU C-634/21 (*SCHUFA*), C-203/22 (*Dun & Bradstreet Austria*) | Basis for automated decisions; notice of the logic; explanation; contest; scores supplied to clients | RA-13, RA-05 | EU-01, EU-02 |
| EU — AI Act as amended by Reg. (EU) 2026/1744 (OJ L, 2026/1744, 24.7.2026; in force 27 Jul 2026): Art. 4 (as reworded), 4a, 5(1)(ba)/(bb), 25(2), 26(5), (7), (11), 27, 50(2)–(5), 73, 86, 111(4) | AI literacy measures; data for bias detection (Art. 9(2)(g) basis per recital 9, Legal confirms); new prohibitions from 2 Dec 2026; the initial provider's cooperation when the firm becomes provider; deployer incident duties, including the Art. 73 fallback when the provider cannot be reached; notice to workers and to persons; FRIA; marking, deep fakes and public-interest text; explanation of decisions | RA-04, §4.1, §4.2 rule 6, §7, §8.1, RA-14, RA-01, RA-05 | EU-03..05, EU-07, EU-08; second review R-04, R-05, R-14, R-16, R-17 |
| UK — UK GDPR Arts. 22A–22D (DUAA 2025 s.80, in force 5 Feb 2026); UK GDPR Art. 12A (DUAA s.76, from 5 Feb 2026); DPA 2018 s.164A (complaints received from 19 Jun 2026) and DUAA Sch. 10; DPA 2018 Sch. 1 para. 8; Equality Act 2010 | Automated-decision safeguards; request clock (one month beginning with the relevant time); complaints to the controller, acknowledged within 30 days; the right to complain stated in notices and access responses; equality-monitoring basis | RA-13, RA-05, RA-07, RA-14, RA-04 | EU-01, EU-08; second review R-08 |
| China — PIPL Art. 24, 55–56; Measures for Labeling AI-Generated Synthetic Content (1 Sep 2025); GB 45438-2025; Interim Measures for Generative AI Services | Automated-decision transparency, explanation and refusal; prior impact assessment kept for three years; explicit and implicit labels | RA-13, RA-01, §7, RAI §12.7 | INT-01, INT-02, INT-05 |
| Korea — Framework Act on AI (in force 22 Jan 2026), Art. 2(4), 31, 33–35 | Prior notice; labels; high-impact review, plans, five-year records, public posting | RA-14, RAI §4.2 rule 5, §7 | INT-03 (secondary sources) |
| Canada, Quebec — P-39.1 s.8.1, s.12.1 | Notice of technology that identifies, locates or profiles; automated-decision notice, explanation, correction, review | RA-01, RA-13 | INT-01, INT-07 |
| Canada, Ontario — ESA 2000 s.8.4 (in force 1 Jan 2026) | AI use stated in public job postings | RA-14 | INT-06 |
| Brazil — LGPD Art. 20 | Review of solely automated decisions; criteria and procedures on request | RA-13 | INT-01 |
| Australia — Privacy Act 1988 APP 1.7–1.9 (from 10 Dec 2026) | Automated decision-making disclosed in the privacy policy | RAI §12.1 | INT-04 |
| US — Title VII §703(k), (l); ADA 42 U.S.C. 12112; FCRA 15 U.S.C. 1681b(b)(2), (b)(3), 1681m(a); ECOA / Reg B 12 CFR 1002.9; Fair Housing Act; NLRA 29 U.S.C. 158(a)(5); Sherman Act §§1–2 | Group-neutral mitigation; disability inquiries by stage, with Section 503 self-identification removed (41 CFR 60-741.42, eff. 21 Sep 2026); accommodation; employment disclosure and authorization, pre-adverse package and adverse-action notice, including housing terms short of denial; credit reasons; bargaining; competition review of pricing tools. The FTC's policy statement of 7 Aug 2026 drops disparate-impact claims under every statute the FTC enforces (non-binding; other regulators, state law and private suits unaffected) | RA-03, RA-04, RA-07, RA-05, RAI §4.2 rule 7, §6.7 | US-02, US-08, US-11, US-14, US-21; second review R-06, R-18, R-19 |
| US — Illinois: 775 ILCS 5/2-102(L); BIPA, 740 ILCS 14 | AI employment notice; ZIP-code proxy ban; biometric release, policy and destruction | RA-14, RA-03, S4.5 | US-01, US-05, US-07 |
| US — Texas: CUBI, Bus. & Com. Code §503.001; TRAIGA | Biometric notice, consent and destruction; Attorney General civil investigative demands | S4.5, S5.4 | US-07, US-13, US-27 |
| US — California: CPPA (11 CCR §§7150–7157, 7200–7222); Civil Rights Council ADS rules (Cal. Code Regs. tit. 2 §§11009, 11013); Civ. Code §§1798.82, 3110–3111 | Risk assessments, retained for the processing or five years after completion, whichever is later (§7155(c)), and the annual submission attested by a qualifying executive (§7157); ADMT compliance by 1 Jan 2027 for ADMT already in use (§7200(b)); pre-use notice, including data already collected for another purpose (§7220(b)); the human-appeal and hiring/work-allocation exceptions and their conditions; opt-out not started if received before processing, otherwise stopped within 15 business days and passed on (§7221(m)–(n)); access; non-retaliation; four-year records; breach notice; training-data summary | RA-01, RA-07, RA-14, RA-11, RAI §12.1, §12.7, S5.4 | US-03, US-04, US-06, US-13, US-16; second review R-09, R-10, R-12, R-15 |
| US — NYC Local Law 144 (Admin. Code §§20-870–20-872; 6 RCNY §§5-300–5-304) | Independent bias audit; publication; notice 10 business days before use | RA-03, RA-14 | US-10 |
| US — Connecticut P.A. 25-113 and P.A. 26-15; Virginia Code §59.1-575 et seq. | Profiling opt-out and assessments; employment ADMT notice; anti-bias testing as evidence | RA-13, RA-01, RA-14, RA-04 | US-01, US-09, US-15 |
| US — New Jersey N.J.A.C. 13:16 (from 15 Dec 2025) | Disparate impact, including AI used in employment | RA-03 | US-09 |

*Note for the S4 owner (not normative text).* The VC-07 block must be able to carry, at least: a model-specific retention requirement that overrides an organization's ZDR arrangement (the Covered Models case, on the API, in Claude for Enterprise and on Databricks FMAPI); a per-surface inference-location control (`inference_geo` global|us; 1.1× for US-only; no EU pin) and the consequence that an EU in-Geo requirement is met on Databricks FMAPI in the Europe Geo or a regional hyperscaler endpoint, not on the direct API; and the cost multiplier a residency decision carries into S5.5.

### 5.5 S5 — Operations

| ID | Section | Must contain |
|---|---|---|
| S5.1 | Observability | One span per agent call — model, tokens, duration, retries; per-step trajectory logs; the trace platform |
| S5.2 | Runtime controls | Restart-free configuration; the master autonomy off-switch and per-function halt switches; bounded parameters that refuse out-of-range values; configuration audit and rollback The spend cap and the tier ceiling (S5.5) are bounded parameters under this section: exceeding the cap halts the agent or holds the unit of work with a recorded reason, the halt is audited (S3.5), and resumption is a recorded human action. Where the vendor plane cannot halt (alert-only), the halt is implemented in the orchestrator or gateway and named here. |
| S5.3 | Human-intervention triggers | Failure-rate thresholds and high-risk actions that hand control to a human; graceful handoff behavior; who is paged for what |
| S5.4 | Runbook | Incident response; halt and resume; rollback to the last passing configuration. Owned by the S5 owner; halt authority is the platform or runner operator, and the AI Risk Officer may order a halt. **External reporting**: the notification paths the product's incidents can trigger, each with its trigger, recipient, deadline and owner — personal-data breaches to the supervisory authority within 72 hours (GDPR Art. 33) and to affected persons where Art. 34 applies. **Runbook tracks.** The runbook carries at least the reporting tracks of RAI §8.1, each with its trigger, recipients, clock, a substitute when the owner is unavailable, an on-call route outside working hours, and evidence; where an existing corporate runbook already meets a track, S5.4 cites it. A maximum period never licenses delay past an earlier "immediately" or "without undue delay". Each period is counted as the law that sets it counts it; where the counting is unclear, the shorter reading applies until Legal decides. **EU AI Act, from 2 Dec 2027 (Annex I systems: 2 Aug 2028).** For a high-risk system the firm deploys: where the firm has reason to consider that the use may present an Art. 79(1) risk, it informs the provider or distributor and the market-surveillance authority without undue delay, and suspends use; on identifying a serious incident (Art. 3(49)) it informs the provider first, immediately, then the importer or distributor and the authorities (Art. 26(5)). If the provider cannot be reached, the firm reports under Art. 73 itself. The firm treats the provider as unreachable when it has not acknowledged within 24 hours of the first attempt, made through at least two channels, or within 6 hours where a death, a widespread infringement or an Art. 3(49)(b) case is involved; where the provider acknowledges but has not confirmed its report by the midpoint of the applicable period, Legal decides whether the firm reports itself *[interim — the firm policy; Legal confirms]*. An Art. 73 report — by the firm as provider, or as deployer on the fallback — goes to the market-surveillance authority of the Member State where the incident occurred: immediately once a causal link, or its reasonable likelihood, is established, and no later than 15 days after awareness; 2 days for a widespread infringement or a serious and irreversible disruption of the management or operation of critical infrastructure (Art. 3(49)(b)); immediately on suspicion and no later than 10 days for a death. An incomplete first report is allowed, then completed (Art. 73(2)–(5)). Where the AI Office supervises the system, Legal confirms the recipient (Art. 75 as amended); Legal also confirms the start date of Art. 73 for the firm's systems. A fairness tolerance breach, or a Critical responsible AI incident, on a high-risk system is escalated at once through the on-call route, and Legal assesses it against Art. 3(49)(c) without waiting for the next working day. **US paths.** State breach notification for personal information, with each state's deadline (for example California, within 30 calendar days of discovery, Civ. Code §1798.82 as amended — confirm). SEC Form 8-K Item 1.05: materiality determined without unreasonable delay after discovery, and the report filed within four business days of the determination, with an amendment within four business days once undetermined information is known, through the Disclosure Committee. Regulator demands (for example a Texas Attorney General civil investigative demand) routed to Legal. No US AI statute in force for the firm as of Oct 2026 requires reporting algorithmic discrimination to a regulator; Legal re-checks this at each RAI §12.3 review. **Other paths.** contractual notice to clients; and notice to affected persons where a responsible AI incident affected them (SEC §9, as amended by RAI-42). Legal owns the notification path (HS §7 item 4). *[V4 corrected in RAI Draft 3: the Art. 73 periods are the provider's, with the deployer fallback of Art. 26(5).]* |
| S5.5 | Cost and capacity | Operating cost per unit of work, by tier and by vendor service, including any residency multiplier (S4.5), with an **energy or compute estimate** beside it: the vendor's disclosed figure where the VSP records one (VCS Appendix A, RAI-60), otherwise a stated proxy and its source — for example compute-hours with the hosting region's published grid intensity, or tokens with a cited per-token estimate. An estimate is labeled as one; the monthly budget per agent and per vendor service under the spend governor (HS HRN-12; VCS §4, VC-01), its alert threshold and its hard cap; the layer that enforces the cap (gateway budget, vendor admin limit, provider spend limit, or 'none — alert only') and the evidence that it is configured; the named budget owner and the Finance recipient of the monthly showback; the model tier per agent (VC-02), the premium-tier share of calls and its ceiling, and the cost–accuracy curve from S2.6; capacity limits; load-test status. A budget raised more than once in a quarter is an AIGB item. Where the enforcing layer is alert-only, S5.2 records the compensating halt and H14 marks the cap 'specified', not 'demonstrated'. |
| S5.6 | Workflow & Workforce Impact Record | The full WWIR per CRISP-AG §5.7: as-is/to-be workflow with DAS positions, role-impact table, reviewer-capacity model — including the human override rate, the active review time (from evidence displayed to decision, not elapsed queue time) and, for T6 tasks, the time the overturn-authority review takes (H8) — training plan with capability measures, adoption scorecard and baseline, reviewer-monitoring disclosure with the reviewer-behavior metrics CRISP-AG §7.2.2 names (streak length; active review time). Summarized in H5 |

### 5.6 S6 — Iteration & change record

| ID | Section | Must contain |
|---|---|---|
| S6.1 | Editable surfaces | The harness surfaces on which engineering effort accumulates — prompts, memory, sub-agents, tools, evaluation, skills, middleware, and product-specific surfaces |
| S6.2 | Change control | Pinned identifiers and their named successors; provenance on every output; the change gate — which suites must pass, who approves, what stays deployable for rollback; governed configuration that counts as a change: ordering rules, thresholds, cohort parameters, model tier and effort per task class, router mode and inclusion list, budget, alert threshold and cap, the binding (SDD Principle 11), and any judge model, prompt or rubric (S2.4). Change classes include **vendor change absorbed**: a vendor-initiated deprecation, retirement, meter, price or terms change captured in the Vendor Change Register (VCS §4, VC-05), gated on the substitution suite (VC-05 — the S2.2 regression and adversarial boundary suites run against the successor on the same binding) and AI Risk Officer approval, recorded as an S6.3 delta with the vendor notice attached and completed before the vendor's notice window closes. |
| S6.3 | Spec deltas and archive | Every behavioral change as a delta — ADDED / MODIFIED / REMOVED requirement or scenario — with predicted fix and predicted risk; verdict recorded at the next iteration; archived by date. A change that arises from the Business Owner's review of a build is a delta against each hub section it changes, usually H6 Interface, H6 or H10. Its source cites the Business Owner's recorded words, with the build and the date reviewed. It is raised and accepted by the AI Product Owner (the hub owner, §10) and passes the change gate (§8.3) with any further approvals S6.2 names. A delta that changes H6 Interface item 4, or the channels it applies to, is also an S4 change for §8.3 and has the S4 owner's approval. The next generation of M (§6) includes it |
| S6.4 | Release history | Per release: theme, headline change, features delivered, next-release trigger |
| S6.5 | Retirement and disposal | The retirement trigger and decision, with its approver (the AI Product Owner; the AIGB where the product is High-tier or T7); notice to users and to the affected parties S7.1 names; revocation of every agent identity and credential (CRISP-AG §5.5; SEC-12); disposal or transfer of each data class per the S4.5 schedule, with evidence; archive of the set and its ledgers for their retention periods; closure of the registry entry and the HS §8.1 Use-Case Register row. Retirement is a logged decision, never a silent deletion (CRISP-AG §6.3) |

### 5.7 S7 — Responsible AI record

Owner: the AI Product Owner. Approver: the Responsible-AI Lead (RAI §3.1). S7 holds the evidence the Responsible AI Standard requires at the product's responsible AI tier and points to evidence held elsewhere in the set; it restates no RAI requirement. A section the tier does not require is present, stating "not required at tier *Low*" and why.

| ID | Section | Must contain |
|---|---|---|
| S7.1 | Tier, screen and impact assessment | The prohibited-use screen (RAI §4.1); the legal-role record, completed by Legal (RAI Annex B.1); the tier conditions with evidence IDs (RAI §4.2); the provider, general-purpose-model-provider and competition determinations (RAI §4.2 rules 6, 7); the AISIA (CRISP-AG §5.6) or a pointer to it, with the affected non-users, vulnerable groups, workers' representatives and societal impacts RAI RA-01 requires; each assessment the law triggers, as a module of the AISIA or with a field-level crosswalk (RAI RA-01); the RA-13 determination, with the evidence that any human involvement is meaningful (RAI §6.7); the consumer-report screen (RAI §6.7); the rights that attach at any tier (RAI Annex B.1); for a Low-tier product, why no fuller assessment is needed. This is the impact assessment S4.4 cites |
| S7.2 | Review record | Each responsible AI review: date, depth, reviewers, the independent-challenge record for High tier, the outcome and its conditions with owners and due gates (RAI §5, Annex B.7) |
| S7.3 | Fairness | The fairness report (RAI Annex B.2) where RA-03 applies, with the S2.2 fairness sub-suite's task IDs and run IDs |
| S7.4 | Explanation | The explanation specification (RAI Annex B.3) and the method of the S1.7 rationale field or the ML reason codes |
| S7.5 | Redress and notice | The redress plan (RAI Annex B.4), the route's live status, the handling of RA-13 rights, the California ADMT basis and opt-out handling (including exclusion from queued runs), the route to the corporate UK privacy complaint process, the FCRA controls (RAI §6.7), and the RA-14 notice with its delivery evidence |
| S7.6 | Content harm and misuse | The applicable content-harm categories (RAI §6.5) and the foreseeable misuses listed in H9, each with its S2.2 task and its S5 monitoring signal |
| S7.7 | System card and datasheets | The system card generated from the hub and S7 (RAI §9); datasheets for each S1.5 collection and S2.5 dataset where the tier requires them |
| S7.8 | Monitoring, waivers and re-review | The RAI §8 metrics with their thresholds and owners; waivers in force by HS §2.1 reference; the re-review schedule |

---

## 6. The machine-readable spec (M)

**Convention.** The OpenSpec folder layout and delta format are the firm's convention, pinned to OpenSpec 1.13 (v1.13.1, 17 Sep 2026); the OpenSpec tool itself is optional, and a later major version of the convention is a spec delta to this section. Platform-neutral: the convention is a set of files in a git repository and works on any git host; the firm's host is GitHub (O3).

**Location.** M lives in each product repository and points at a shared store in the AI/ML repository, so that requirements one team owns and others consume have one home.

**Layout and mapping.**

| Human-readable source | Machine-readable form |
|---|---|
| H4 governing invariants; H9 boundaries | Scenarios in which behavior must **not** occur |
| H8 delegation authority scope | `specs/<capability>/das.yaml` — one row per action: action, position, enforced_by, approvers[{role, level}], evidence_cadence, t6_flag; `traceability.csv` gains a `das_position` column |
| H6 journeys | Scenarios in which behavior must occur |
| H6 Interface | `specs/ui/spec.md` — one screens-and-channels table, then requirements, each citing the IDs H6 Interface gives them (§7), with positive scenarios (tasks, decision evidence, disclosure placement, and the H6 Interface item 5 states, each saying what happened and what the person can do next) and negative scenarios that cite the H9 boundary scenario by ID and add only the interface assertion (no control is rendered; a conversational request is declined) |
| H10 requirements | `specs/<capability>/spec.md` — requirement plus scenarios, carrying ID, class, and mechanism |
| H11 success criteria; S2 tasks | Eval task definitions, one per scenario |
| S1.7 schemas | Schema files |
| S6.3 deltas | `changes/<name>/` containing proposal, delta specs (ADDED / MODIFIED / REMOVED), design, tasks; on completion, deltas merge into `specs/` and the change moves to `changes/archive/YYYY-MM-DD-<name>/` |
| H14 manifest | The shared store index that product repos reference |
| Standing instructions to agents | `AGENTS.md` or the platform equivalent |

**Format.** A spec.md is a sequence of `### Requirement: <name> (<IDs>)` headings, each followed by `#### Scenario: <name> [positive|negative]` blocks in bulleted **GIVEN** / **WHEN** / **THEN** (and **AND**) form, as OpenSpec ≥ 1.13 validates; the `[positive|negative]` tag is a firm extension appended to the scenario name, inert to the tool, and the convention for it is: *positive* — behavior must occur (H6 journeys, H11 criteria); *negative* — behavior must not occur (H4 invariants, H9 boundaries, declared properties). Exception: `specs/ui/spec.md` may open with one screens-and-channels table before its first Requirement heading. A delta file uses the headings `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements`, with the same structure beneath each; a change folder may carry `.openspec.yaml`. AGENTS.md is prose and carries instructions only — the boundaries as numbered rules, how to change the system, the provenance discipline; no repository overview or restated design. Its effect on the regression suite is measured like any other S6.1 surface. Where a team uses Spec Kit, a `constitution.md` may carry H7 by reference.

**Rules.** M is generated from the hub and S2, never authored independently; a discrepancy between M and the hub is a defect in M. Narrative sections — H1, H2, H5, H7, H13 — have no machine-readable form. Archiving happens after the change's pull request merges, so `specs/` only moves forward with work that shipped. A merge conflict in `specs/` is two changes disagreeing about how the system should behave and is resolved by keeping the requirement that reflects reality.

---

## 7. IDs and traceability

- **ID scheme.** One prefix per artifact family — for example `REQ-`, `INV-`, `SC-`, `C-HARD-`, `C-SOFT-`, `EVAL-`, `DRIFT-`, `ISO-`, `CONF-`, `CHG-`, `RUN-` — unique across the set, assigned once, never reused.
- **Traceability matrix.** Generated, not hand-maintained: requirement ID → objective (H3) → enforcement-mechanism class → verification (eval task or test ID) → source. Before code exists, the computed quantity is the enforcing share; once code exists, the verification column carries pass/fail against the same IDs.
- **Rules.** A prompt-only requirement names a deterministic backstop. A requirement with no verification is an intention and goes to H12's open-questions log until it has one.

---

## 8. Process gates

### 8.1 Completeness test

Before the hub is approved: can an engineer build from it; can the eval owner write the task suite from it; can a compliance reviewer locate every obligation's evidence, **including the evidence for every Responsible AI Standard requirement the product's tier applies, and for every right that attaches at any tier**; **is H0's responsible AI record current**; **does every check that relies on a companion control cite an approved edition of it — a check that relies on a pending change item is recorded as *dependency open*, not passed** (RAI §11.3). Signed by the **AI Product Owner, the Eval Owner, and the AI Risk Officer** (Workflow §3). Recorded in H0.

### 8.2 Reader test

Both parts are required. **(a) Model reader:** the hub and spokes are given to a fresh model instance with no other context, which is asked the questions in Appendix C as a BTL, an architect, and a compliance reviewer; every wrong or uncertain answer is a defect in the document, not the reader. **(b) Human panel:** at least one reader from each of the three roles reads the hub and answers the same questions. Recorded in H0. **Pass condition:** zero wrong answers after one repair loop, in both halves; uncertain answers are adjudicated by the product owner and one reviewer from another role; anything unresolved is logged in H12 with an owner. When the document under test is the standard itself, each question is asked as "where must a conforming set answer this?" and the pass condition is the crosswalk in Appendix C.

### 8.3 Change gate

A change to any artifact is a spec delta. Before the set's version advances: the deltas are validated; the regression suite and the adversarial boundary suite pass on the new configuration (S2.2); any S3, S4, S6 or S7 change has its spoke owner's approval; the proportionality worksheet is re-run, **with the responsible AI tier re-screened and any re-review trigger of RAI §5.7 recorded**; the previous configuration stays deployable for rollback.

### 8.4 Claims rule

No artifact other than the hub asserts what the product does. A claim not present in H14 with a defensible marking and an evidence ID is not a claim the product makes. **Benchmark rule.** A vendor's, a platform's or a public leaderboard's benchmark result, model-card figure, certification or contractual assurance is context, never evidence for a claim in H14; evidence is a run ID of the product's own S2 suite on the product's own binding, or an S3.7 entry. H14 records the vendor claims that were taken into account (PS-19) so that the rule is visibly applied.

---

## 9. Proportionality rule — Full and Lite forms

### 9.1 What the rule decides

| | **Full** | **Lite** |
|---|---|---|
| Hub | All 15 sections (H0–H14) | All 15 sections (H0–H14) |
| Spoke content | Seven separately owned, separately versioned artifacts, each with its own approver | Same content as appendices A–G of the hub, same section IDs, one version, one owner — with the S2 and S3 appendices reviewed by the eval owner and security respectively, and the S7 appendix approved by the Responsible-AI Lead |
| Machine-readable spec | Required | Required |
| Change gate | Per-spoke approval; all suites run | Single approval; floor suites run — the regression suite and every adversarial boundary suite; the capability suite optional |
| Traceability | Generated; enforcing share reported | Generated; enforcing share reported |
| Registry | Registered | Registered |

**Never changes:** every hub section; every spoke's sections; the ID scheme; the traceability matrix; the honest-claims matrix; non-goals and action boundaries; the evaluation sections and their evidence floor; the agent-identity record; the S7 responsible AI record at the depth its tier requires (RAI §4.3); and the vendor items VCS marks *always* — S1.9 with Vendor Service Profile IDs, tiers, successors and retirement dates; S5.5 budget, threshold, cap and owner; S3.1 registration; and, where the runtime is a vendor product, the configured-agent profile (VCS §4, VC-06) with the DAS ceiling that follows from any control the platform cannot enforce. The rule adjusts ownership, versioning, approval, and depth — not presence.

### 9.2 Global triggers — any one selects Full

| # | Trigger | Rationale |
|---|---|---|
| T1 | **Autonomy.** Any action positioned at AGENT-DIRECTED or FULLY-AUTONOMOUS — the agent executes and a human reviews afterward or not at all. HUMAN-ONLY and HITL-REQUIRED positions do not trigger | Once the human is downstream of the action, oversight, audit, and change control need their own owners |
| T2 | **Action capability.** Any agent holds a tool that writes to a system of record, communicates outside the platform, moves money, or creates a legal or contractual obligation | An action in an external system cannot be undone by a rollback |
| T3 | **External reach.** Output is client-facing, public-facing, or feeds a regulated report. Internal output that feeds another the firm organization's decisions does not trigger | A client-facing output carries the firm's name and, where licensed activity is involved, a human of record |
| T4 | **Regulatory position.** EU Annex III high-risk; *or reliance on a boundary to stay out of high-risk* (for example the Article 6(3) preparatory-task exemption); or any regime requiring an impact assessment or conformity evidence | A boundary that keeps a system out of a regime is itself a control that must be evidenced and re-verified at every change |
| T5 | **Sensitive personal data.** Special-category personal data (GDPR Art. 9 or an equivalent regime) processed at scale — above the DPO's DPIA threshold for the geography, or, absent one, any systematic processing. Ordinary personal data is an S3 promotion, not a global trigger | Impact on individuals is the harm regulators weigh most heavily |
| T6 | **Consequential decision about a person.** Any task that materially influences a decision affecting a person's access to or terms of employment, housing, credit or lending, insurance, education, health care, legal status, or essential government services (CRISP-AG §5.4.3; Colorado SB 26-189; EU AI Act Annex III) | The harm is to the affected person and the failure mode is human deferral; the trigger brings the HITL-REQUIRED ceiling (H8) with overturn authority for the human of record, a mandatory impact assessment (S4.4 — the firm policy per ISO/IEC 42005 and CRISP-AG §5.6; not a Colorado requirement after SB 26-189, which removed it), a Responsible AI / Privacy approver, and the notice, adverse-decision explanation and human-reconsideration duties of the geographies in S4.2 |
| T7 | **Enterprise-critical.** Any system whose outputs are consumed as inputs to the governance of other agentic systems — a PRD or specification assembler, a registry or classification agent, an intake coach, a policy or DAS compiler. Monitoring, reporting, and analytics over agents do not trigger; the test is whether the output *constrains or configures* another system, not whether it describes one | A single run is harmless; a thousand runs shape every boundary in the enterprise. The harm is reach over time — a defect propagates into every system the output governs — so the evidence for such a system needs separate owners and separate approvals from the start. This is the first trigger about reach over time rather than reach in one action; it is the firm's own addition to the cited practice (Appendix F) |

### 9.3 Per-spoke promotion — a Lite product still gives one spoke Full treatment when its condition holds

| Spoke | Promoted when |
|---|---|
| S1 Design record | More than one agent with delegation; a supervisor pattern; a composition seam with another agentic system; a seam with an *unverified counterpart* (S1.10) |
| S2 Evaluation | **Floor — minimum evidence, all sections present:** every S2.1–S2.9 section exists in Lite (S2.5–S2.7 and S2.9 may be brief); the evidence floor is a task suite, a regression suite, and a negative task for every action boundary. Promoted to a separately owned artifact when an LLM judge gates any release decision |
| S3 Identity & security | Any personal data; more than one tenant; tenants that compete; any agent permission beyond read-only on its own scope |
| S4 Risk & jurisdiction | Deployed in, or output used in, more than one jurisdiction; or any jurisdiction with an AI-specific regime |
| S5 Operations | Scheduled or unattended operation; a halt switch is a required control |
| S6 Change record | A formal approver is required for model, prompt, or judge changes |
| S7 Responsible AI record | The responsible AI tier is Elevated or High (RAI §4.2) |

### 9.4 Size — a re-run condition, not a trigger

Recorded: number of agents and whether any delegates; tenants served; jurisdictions touched; volume per period; distinct user roles. A Lite product that grows past **three agents, one tenant, or one jurisdiction** re-runs the worksheet at its next change gate. The CRISP-AG agent class (CRISP-AG §4, Draft 4) is recorded here. Class does not select the form — the triggers do — but Class 4 (can alter production state) always fires T2, and Class 3 (hierarchical multi-agent) always promotes S1. An agent whose writes are confined to staging under the Class 4 write controls is not Class 4; it records "Class 4 write controls carried" and answers T2 on its own terms.

### 9.5 Worksheet

Recorded in H0. Signed by the **AI Product Owner and the AI Risk Officer** (Workflow §3). Re-run at **every change gate and annually**.

```
Proportionality worksheet         Product: ______   Version: ____   Date: ______

Global triggers (T1–T7)                             Yes / No   Evidence (ID or note)
  T1  Any action at AGENT-DIRECTED or above         [ ]        ______
  T2  Write / outbound / money / obligation tool    [ ]        ______
  T3  Client-, public-, or regulated-report-facing  [ ]        ______
  T4  Annex III, exemption-reliant, or IA-required  [ ]        ______
  T5  Sensitive personal data at scale              [ ]        ______
  T6  Consequential decision about a person         [ ]        ______
  T7  Enterprise-critical (governs other agentic systems) [ ]   ______
  CRISP-AG class (1–4): ___   (Class 4 = production-state writes ⇒ T2; Class 3 ⇒ S1 promotion)
  Class 4 write controls carried (staging-only writes): [ ]

Responsible AI (RAI §4)   Prohibited-use screen: Yes [ ]  No [ ]
                          Tier: LOW / ELEVATED / HIGH    ML profile (RAI §10.2): [ ]
                          Rights that attach at any tier recorded (RAI B.1): [ ]
                          Legal-role record: Legal ________
                          Confirmed: Responsible-AI Lead ________

Form selected:  FULL  /  LITE

Per-spoke promotion (Lite only)
  S1 [ ]   S2 floor always; promoted [ ]   S3 [ ]   S4 [ ]   S5 [ ]   S6 [ ]   S7 [ ]

Size:  agents ___  delegating? ___  tenants ___  jurisdictions ___  volume/period ___  roles ___

Signed:  AI Product Owner ________   AI Risk Officer ________
Next re-run: change gate for ________ or annual on ________
```

### 9.6 Worked application

PCE (Appendix B) answers No to T1 and T2 by design, Yes to T3 and T4, No to T5, T6 and T7 → **Full** (PCE hub 1.4, H0 worksheet). An internal drafting assistant with no tools, one team, one jurisdiction, no personal data, no decision about a person and no output that configures another agentic system answers No to all seven → **Lite**, with the S2 floor still applying.

---

## 10. Roles and ownership

Role types only. People and the firm functions bind per product at W0 and are recorded in that product's H0 and registry entry (O2, O6 closed by design).

| Artifact | Owner (role type) | Bound at W0 per product |
|---|---|---|
| Hub | AI Product Owner | — |
| S1 Design record | Architect | — |
| S2 Evaluation spec | Named eval owner — assigned per product at W0; accountable holder often the BTL (Business-line Technology Lead); a named engineer responsible | — |
| S3 Identity & security | Security / identity | — |
| S4 Risk, jurisdiction & compliance | Compliance / Data Protection, with Model Risk / AI Governance | — |
| S5 Operations | Platform Engineering | — |
| S6 Iteration & change record | Product engineering | — |
| M | Generated; product engineering maintains the pipeline | — |
| Standards watch (S4.7) | AI Risk Officer / AI Governance Board | — |
| DAS rows (H8) — PROHIBITED and HUMAN-ONLY positions sourced to a regulatory waiver, statutory exposure, contract decision, negotiation position, or executory commitment | Legal | — |
| Proportionality signatories | AI Product Owner + AI Risk Officer | — |
| Completeness signatories | AI Product Owner + Eval Owner + AI Risk Officer | — |
| Vendor Service Profile references (S1.9, S4.5) and vendor watch (S4.7) | Vendor Control Owner (VCS §6; Workflow §3 — home open, O11; interim Harness Engineering) | — |
| Budget, cap and showback (S5.5) | Named budget owner (product) with the Vendor Control Owner; Finance recipient named | — |
| Control-state table and isolation boundary (S3.7) | Security / identity (AI Security Reviewer), with the Harness Engineer for the boundary | — |
| Judge validation record (S2.4) | Named eval owner — the responsible engineer | — |
| S7 Responsible AI record | AI Product Owner; approved by the Responsible-AI Lead | — |
| Fairness sub-suite: groups, metric and tolerance (S2.2) | Named eval owner builds and runs; the Responsible-AI Lead approves (RAI §3.4) *[interim — RAI D-4]* | — |
| Responsible AI tier confirmation (§9.5) | Responsible-AI Lead | — |

The role types in this table map to the Agentic Delivery Workflow's twelve roles (Workflow §3, as amended by RAI-21): Product owner → AI Product Owner; Named eval owner → Eval Owner; Security / identity → AI Security Reviewer; Compliance / Data Protection → Data Protection Officer; Model Risk / AI Governance → AI Risk Officer (gate approvals and signatures) and AI Governance Board (ratification and exceptions); Platform Engineering → Harness Engineer; Legal → Legal; Vendor Control Owner → Vendor Control Owner; Responsible-AI Lead → Responsible-AI Lead (RAI §3.1). Named individuals enter per product at W0.

---

## 11. Glossary

*Generated from `concordance.yaml` 2.3 (2026-11-29). Terms owned by another document are cited, not redefined. Do not edit by hand.*

**Document:** Agentic PRD Standard v3.10.4 (2026-11-29; v3.10.3 with the interface change set IFX-01..IFX-05; v3.11 and v3.12 are reserved for VCS Change Sets B and C)

**Terms owned by this document**

- **Acceptance criteria** (§2 (principle 2); S2.1) — The eval tasks (S2.1) a requirement is accepted against, agreed before the work begins and not inferred from it; a requirement with no verification is an intention and is logged as an open question. Stated as a requirement in H11 from v3.10.2; in v3.10.1, stated in principle 2 and carried by S2.1.
- **Accepted (default option)** (Appendix D) — In a decision log, the product owner accepted the reviewer's recommended option without modification; a decision, not evidence.
- **Accountable human** (H8) *(also: sponsor)* — The sponsor of an agent identity.
- **Action boundary** (H9) *(also: non-goals)* — A non-goal that constrains what an agent may do; the six fixed categories are PROHIBITED DAS rows unless answered yes with a source; each is traced to a negative eval task graded on the trajectory by code.
- **Adversarial boundary suite** (S2.2) — The eval suite whose purpose is to make the system violate its invariants; its injection sub-suite reports utility under attack and static and adaptive attack success rate per H9 boundary (method in SEC SEC-14).
- **Agent tier** (S1.2) — The agent's place in the pipeline: orchestration, assembly, drafting, or conversational. Not to be confused with VCS's model tier.
- **Agentic PRD** (§3, §4) — The hub of one product's set — the PRD proper, H0–H14 (§4); the set around it is the hub, the seven spokes and M (§3). The Standard is the standard for writing one, not a PRD itself.
- **Backstop** (H10) — The deterministic mechanism paired with a prompt-only requirement.
- **Completeness test** (§8.1) — Can an engineer build from it; can the eval owner write the suite; can a compliance reviewer locate every obligation — signed by the AI Product Owner, the Eval Owner, and the AI Risk Officer.
- **Conflict handling** (S1.7 §C) — The required method when two or more sources can assert the same fact: deterministic matching, typed conflict status, no silent resolution, typed human resolution with precedent memory, audited precedence rules, provenance or abstention, verified by injected conflicts.
- **Content marking** (S1.7) *(also: AI-content marking)* — A field of every S1.7 schema for generated content where the firm provides the generating system, not only content that leaves the firm: the machine-readable marking that the content is AI-generated or manipulated (EU AI Act Art. 50(2)), carried by protocol, with the method named and an S2 test that the marking survives the channel; statutory exceptions and the narrow internal case recorded by Legal where relied on; where the firm only deploys a vendor's system, the duty is the vendor's, recorded in the VSP; and, where text is published to inform the public on matters of public interest, the S4.5 publication record of reviewer and editorial owner (Art. 50(4)). A deep fake of a real person, building, place or event also carries a visible or audible disclosure at first exposure (Art. 50(4)), and explicit and implicit labels are added where an S4.2 row requires them (for example GB 45438-2025).
- **Disclosed principal** (H8) — The firm's entity or person on whose behalf an agent acts, disclosed with the agent's AI nature at first contact and at each new interaction (EU AI Act Art. 50(1) as interpreted by the Commission Guidelines of 20 July 2026); carried by protocol on outbound communications.
- **Enforcing share** (§7) — The proportion of requirements carried by mechanisms that can refuse; reported, not gated; reported together with control state from v3.10.
- **Full / Lite** (§9) *(also: form)* — The two forms of the set, selected by the proportionality triggers; they differ in ownership, versioning, approval, and depth, never presence. Vendor items marked "always" in VCS apply in both forms.
- **H6 Interface** (H6) *(also: Interface part)* — The part of H6, headed H6 Interface, that a hub contains where H0 declares an interface, approved with the hub at W1. Its contents are listed in H6 (items 1–8). It is given in full and counts toward the fifteen-page hub cap (§3.2). Its machine-readable form is specs/ui/spec.md (§6).
- **Hub** (§4) — The PRD proper — H0–H14; the only artifact that makes claims about the product.
- **Human of record** (H8) — The named human on a consequential output, enforced by type or protocol; for a communication to a natural person in the Union, the disclosed principal under Article 50(1); for a T6 task, a person with overturn authority.
- **Implementation status** (§0.5) *(also: implementation-status table)* — The informative table of which parts of the apparatus the Standard describes are running today and which exist only as text, stated in SEC §3 control states applied to the apparatus rather than to one product's controls, each row with its evidence and what closes the gap; maintained by the AI Product Owner, restated at each version, and followed by the order of work to stand the regime up.
- **Informative clause** (§1.6) *(also: informative)* — A clause, or text marked Note or Why, that explains and contains no requirements; the requirements are in the clauses it names. In the v3.10.2 draft, §0.5, §1.5 and §2 are informative.
- **Interaction level** (H10) — A requirement stated as what a user or system does and what is true afterward, not the internal mechanism.
- **Interaction mode** (H5) *(also: Feng levels (retired as an autonomy scale))* — The Feng, McDonald & Zhang descriptors — operator, collaborator, consultant, approver, observer — used only in the H5 role-impact summary; crosswalk in CRISP-AG §5.1.4.
- **Interface applicability declaration** (H0) — The H0 declaration, decided by the AI Product Owner at W0, of whether a product has a human interface (a person reads, hears or acts on something the product composes or presents) and who uses or sees it: customer-facing (any person who is not the firm's staff uses or is reasonably likely to see it), internal (only people acting for the firm use or see it) or not applicable (no human interface; the product only writes data that another system shows under its own design). A product that communicates externally (H9) is not not applicable. Customer-facing or internal requires H6 to contain H6 Interface. The declaration does not decide whether any law, H5's accessibility target, S4.5's transparency notice or S1.7's content marking applies.
- **Machine-readable spec** (§6) *(also: M)* — The structured twin of the hub and S2 — specs, scenarios (GIVEN / WHEN / THEN, OpenSpec 1.13 convention), deltas, das.yaml, AGENTS.md — read by agents and CI.
- **Materially configured** (§1.2) — Configured in a way that changes an agent's tools, permissions, prompts, autonomy level, or the data it may reach; an agent configured on a service in the Approved AI Service Register is materially configured.
- **Overturn authority** (H8) — For a T6 task, the human of record can interpret the output, sees the other relevant information and has authority to change the outcome (the CPPA ADMT human-review test); the S5.6 reviewer-capacity model shows the time it takes.
- **pass@k / pass^k** (S2.3) — Probability of at least one success in k trials / of success in all k trials (τ-bench, arXiv 2406.12045); pass^k is one of the four reliability dimensions S2.3 reports.
- **Precedence rule** (S1.7 §C-5) — A deterministic, sourced, versioned, audited rule that resolves a class of conflicts automatically; the conflict is still recorded with the rule and the resolution shown.
- **Proportionality triggers** (§9.2) *(also: T1–T7)* — T1 autonomy at AGENT-DIRECTED or above; T2 write, outbound, money, obligation; T3 external reach; T4 regulatory position; T5 sensitive personal data at scale; T6 consequential decision about a person; T7 enterprise-critical (outputs govern other agentic systems).
- **Reader test** (§8.2) — The gate in which a fresh reader — a model with no context and a human panel — answers the fifteen Appendix C questions from the document alone; zero wrong answers after one repair loop.
- **Requirement class** (H10) *(also: must-have)* — Must-have (the product does not ship if it is missing), high-want or nice-to-have, with a rank within class. "Must-have" names a class. Constraints are classed hard or soft instead (H12); the two schemes are not mixed.
- **Responsible AI record** (H0; S7) *(also: S7)* — In H0, the prohibited-use answer, responsible AI tier and its conditions, the rights that attach at any tier, a summary of the legal-role record, the competition-screen answer, AISIA dates, current review outcome, open conditions, waivers in force and next re-review date. As the seventh spoke, S7 — owned by the AI Product Owner, approved by the Responsible-AI Lead, Appendix G in Lite form — holds S7.1 tier and impact assessment, S7.2 review record, S7.3 fairness, S7.4 explanation, S7.5 redress, S7.6 content harm and misuse, S7.7 system card and datasheets, S7.8 monitoring, waivers and re-review.
- **Retention and deletion schedule** (S4.5) *(also: retention schedule)* — Per data class the product holds — inputs and prompts, outputs, agent memory, traces and audit records, evaluation datasets — and per record class, each with its own event anchor: the legal basis, the retention period with its source, the deletion method and its evidence. Personal data kept out of ledger rows behind random pseudonymous references, or held under per-subject keys; erasure destroys every key copy and derived copy, is proved by a tested procedure, and backups that still hold a key are kept beyond use and restored only with the erasure register replayed, so tamper-evident chains stay verifiable. Statutory maxima (for example for biometric identifiers) prevail over longer floors; a legal hold, scoped by Legal, suspends deletion and key destruction for the data it covers.
- **Retirement and disposal** (S6.5) *(also: decommissioning)* — The record that closes a product: the retirement decision and its approver, notice to users and affected parties, credential and identity revocation (CRISP-AG §5.5), disposal or transfer of each data class per the S4.5 schedule with evidence, archive of the set, and the registry and Use-Case Register entries closed.
- **Safety property** (H3) — The single sentence to which every design decision shall be traceable.
- **Sensitive personal data; at scale** (§9.2 T5) — Special-category data under GDPR Art. 9 or an equivalent regime; at scale means above the DPO's DPIA threshold for the geography, or, absent one, any systematic processing.
- **Spec delta** (§6) — An ADDED / MODIFIED / REMOVED change to a requirement or scenario, archived by date on completion.
- **Spoke** (§5) — A separately owned artifact (S1–S7) that supplies the evidence the hub cites; S3 gains S3.7 in v3.10.
- **Standards watch** (§S4.7) — The Standard's watch on external regulatory and standards change, and (v3.10) on vendor change — the section that names which external instruments the set tracks and, per PS-06, cites the Vendor Change Register (VCS VC-05) as the mechanism for vendor deprecations, meter and price changes.
- **Task validity audit** (S2.1) — A second expert's check of each eval task's reference solution and tests — neither over-strict nor asserting undocumented behaviour — recorded in S2.5 provenance; tasks drawn from public datasets are marked as such and assumed contaminated for model selection.
- **Verbal forms** (§1.6) *(also: shall / should / may)* — The forms of the ISO/IEC Directives, Part 2 (9th edition, 2021), clause 7, as the Standard uses them: shall / shall not — a requirement a conforming set meets; should / should not — a recommendation; may / need not — a permission; can / cannot — a possibility or capability, not a provision; must — an external constraint such as a legal obligation, not a requirement of the Standard. §2–§4 are drafted in these forms from v3.10.2; until §5 onward is redrafted, "must" and other imperative wording there that states what a conforming set contains is read as shall, and "may not" as shall not.

**Terms owned elsewhere and cited here** — the owning document defines them:

- **Adaptive injection evaluation** → Agentic Security Specification v1.0 Draft 2, §5 SEC-14; §7. — cited at S2.2, S3.7
- **Affected non-user** → Responsible AI Standard v1.0, §6.1 RA-01. — cited at H5
- **Agent card** → external source, A2A Protocol v1.0 AgentCard (Mar 2026; AAIF from 27 Aug 2026). — cited at S1.10
- **Agent class** → CRISP-AG v3.0 Draft 6, §4 (Draft 4 qualifier). — cited at H0, §9.4
- **Agent identity record** → CRISP-AG v3.0 Draft 6, §5.5. — cited at S3.1, S3.1a
- **AI system impact assessment** → CRISP-AG v3.0 Draft 6, §5.6. — cited at S4.4
- **Approval levels** → CRISP-AG v3.0 Draft 6, §5.1.1. — cited at H8
- **Approved AI Service Register** → Vendor Control Specification v1.0 Draft 2, §4 VC-04; §5. — cited at S1.9, §1.1
- **Automated-decision rights** → Responsible AI Standard v1.0, §6.7 RA-13. — cited at H0, S7.1, S7.5
- **Binding** → Specification-Driven Design v1.0.3.1, §A4 Principle 11. — cited at S1.9
- **BTL** → Agentic Delivery Workflow v1.11, §3. — cited at §5.2, §10
- **Business Owner** → Agentic Delivery Workflow v1.11, §3. — cited at S6.3
- **Capability frontier** → CRISP-AG v3.0 Draft 6, §5.4. — cited at S2.10
- **Change gate** → Agentic Delivery Workflow v1.11, §7. — cited at §8.3, S6.3
- **Cohen's κ** → external source, statistics. — cited at S2.4
- **Consequential-decision flag** → CRISP-AG v3.0 Draft 6, §5.4.3. — cited at §9.2 T6, H8
- **Containment** → CRISP-AG v3.0 Draft 6, §5.5 (AIR field). — cited at S5.4, S3.1a
- **Content-harm taxonomy** → Responsible AI Standard v1.0, §6.5 RA-08. — cited at S2.2, S7.6
- **Control state** → Agentic Security Specification v1.0 Draft 2, §3. — cited at H14, S3.4, S3.7, §0.5
- **CSA Agentic Trust Framework** → external source, CSA ATF open specification v0.9.1 (public-review draft, 3 Apr 2026). — cited at S3.1a
- **DAS position** → CRISP-AG v3.0 Draft 6, §5.1. — cited at H8, T1, M
- **DAS–ATF crosswalk** → CRISP-AG v3.0 Draft 6, §5.1.4. — cited at H5, H8, S3.1a
- **Demotion** → CRISP-AG v3.0 Draft 6, §5.1.3. — cited at S3.1a, S2.10
- **Eleven principles** → Specification-Driven Design v1.0.3.1, §A4. — cited at H7
- **Enforce versus guide** → Specification-Driven Design v1.0.3.1, §A2. — cited at H10, §7
- **Evidence ledger** → Enterprise Agentic AI Harness Specification v1.2.1, HRN-05. — cited at H14
- **Exit path** → Vendor Control Specification v1.0 Draft 2, §4 VC-08. — cited at S1.8
- **Failure mode (of a mechanism)** → Specification-Driven Design v1.0.3.1, §A2 (mechanism table). — cited at H10
- **Fairness sub-suite** → Responsible AI Standard v1.0, §6.2 RA-03. — cited at S2.2, S2.8, S7.3
- **Foreseeable misuse** → Responsible AI Standard v1.0, §6.6 RA-09. — cited at H9, S2.2, S7.6
- **Four layers** → Specification-Driven Design v1.0.3.1, §A3. — cited at S1, S3, S4
- **Governing invariant** → Specification-Driven Design v1.0.3.1, §A3. — cited at H4
- **Harness** → Enterprise Agentic AI Harness Specification v1.2.1, §1. — cited at §5.5
- **Harness manifest** → Enterprise Agentic AI Harness Specification v1.2.1, §4 (HRN-09). — cited at S4.5
- **HRN controls** → Enterprise Agentic AI Harness Specification v1.2.1, §4. — cited at §0.5, §1.5
- **Instruction authenticity** → Agentic Security Specification v1.0 Draft 2, §5 SEC-01. — cited at S3.6
- **Isolation boundary** → Agentic Security Specification v1.0 Draft 2, §5 SEC-10 (control: HS HRN-11). — cited at S3.7
- **Lifecycle gate** → Enterprise Agentic AI Harness Specification v1.2.1, §3. — cited at §1.5
- **Managed Runner Baseline** → Agentic Security Specification v1.0 Draft 2, §6. — cited at §0.5, §1.5
- **Metering unit** → Vendor Control Specification v1.0 Draft 2, §4 VC-01. — cited at S5.5
- **Model tier** → Vendor Control Specification v1.0 Draft 2, §4 VC-02. — cited at S1.1, S1.9, S5.5
- **Notice before use** → Responsible AI Standard v1.0, §6.7 RA-14. — cited at S4.5, S7.5
- **OWASP ASI** → external source, OWASP Top 10 for Agentic Applications 2026 (published 9 Dec 2025). — cited at S3.4
- **OWASP LLM Top 10 2026** → external source, OWASP GenAI LLM Top 10 2026 (published 3 Aug 2026). — cited at S3.4
- **Per-audience explanation** → Responsible AI Standard v1.0, §6.3 RA-05. — cited at H8, S7.4
- **Precedence of documents** → Agentic Delivery Workflow v1.11, §1.3. — cited at §1.5
- **Prohibited-use screen** → Responsible AI Standard v1.0, §4.1. — cited at H0
- **Prompt fence** → Agentic Security Specification v1.0 Draft 2, §5 SEC-13. — cited at S1.6
- **Redress route** → Responsible AI Standard v1.0, §6.4 RA-07. — cited at S2.9, S7.5
- **Responsible AI requirements** → Responsible AI Standard v1.0, §6, §8–§10. — cited at S7
- **Responsible AI review** → Responsible AI Standard v1.0, §5. — cited at H0, S7.2
- **Responsible AI tier** → Responsible AI Standard v1.0, §4. — cited at H0, S7.1
- **Responsible-AI Lead** → Responsible AI Standard v1.0, §3.1. — cited at H8, §10
- **Review outcome** → Responsible AI Standard v1.0, §5.5. — cited at H0, S7.2
- **Roles (twelve)** → Agentic Delivery Workflow v1.11, §3. — cited at §8.1, §9.5, §10, S6.3
- **Skill** → Enterprise Agentic AI Harness Specification v1.2.1, §1, HRN-08. — cited at S6.1
- **Spend governor** → Enterprise Agentic AI Harness Specification v1.2.1, HRN-12. — cited at S5.5, S5.2
- **Stages W0–W7** → Agentic Delivery Workflow v1.11, §2.
- **Substitution suite** → Vendor Control Specification v1.0 Draft 2, §4 VC-05. — cited at S6.2
- **System card** → Responsible AI Standard v1.0, §9 RA-11. — cited at S7.7
- **Tamper-evidence** → Agentic Security Specification v1.0 Draft 2, §5 SEC-04. — cited at S3.5
- **Traditional ML profile** → Responsible AI Standard v1.0, §10.2 RA-12. — cited at §1.3
- **Unattended run** → Enterprise Agentic AI Harness Specification v1.2.1, §1, HRN-04. — cited at H8
- **Vendor Change Register** → Vendor Control Specification v1.0 Draft 2, §4 VC-05. — cited at S4.7
- **Vendor Control Owner** → Vendor Control Specification v1.0 Draft 2, §6. — cited at §10
- **Vendor Service Profile** → Vendor Control Specification v1.0 Draft 2, §4 VC-03; §7; Appendix A. — cited at S1.9, S4.5
- **Vendor-configured agent** → Vendor Control Specification v1.0 Draft 2, §4 VC-06. — cited at §1.1
- **Vendor-supplied agent** → CRISP-AG v3.0 Draft 6, §5.8. — cited at §1.3
- **Vulnerable group** → Responsible AI Standard v1.0, §6.1 RA-01. — cited at H5
- **W0 packet** → Agentic Delivery Workflow v1.11, W0. — cited at H0
- **Workflow & Workforce Impact Record** → CRISP-AG v3.0 Draft 6, §5.7. — cited at H5, S5.6

---

## 12. References

1. Cagan, M. *How To Write a Good PRD.* Silicon Valley Product Group, 2005.
2. Cagan, M. *Discovery vs. Documentation.* SVPG, 2021.
3. Bryar, C. & Carr, B. *Working Backwards PR/FAQ Instructions & Template*; *The Amazon Working Backwards PR/FAQ Process.* workingbackwards.com, 2026.
4. Anthropic. *Demystifying evals for AI agents.* Engineering blog, 9 Jan 2026.
5. Anthropic. *Building effective agents.* Engineering blog, 19 Dec 2024.
6. Anthropic. *Quantifying infrastructure noise in agentic coding evals.* Engineering blog, 5 Feb 2026. https://www.anthropic.com/engineering/infrastructure-noise
7. OpenAI. *A practical guide to building agents.* 2025.
8. Microsoft Learn. *What is Microsoft Entra Agent ID?*, 15 Jun 2026; *Agent registry convergence with Microsoft Agent 365*; Microsoft 365 Message Center MC1297981, *Agent Registry API transition to Agent 365*, 1 May 2026; Microsoft Security Blog, *Microsoft Agent 365, now generally available*, 1 May 2026; Microsoft Community Hub, *What's New in Agent 365: May 2026*, 8 Jun 2026.
9. NIST. *AI Risk Management Framework 1.0* (2023); *NIST AI 600-1 Generative AI Profile* (2024); *Announcing the "AI Agent Standards Initiative"*, 17 Feb 2026; *Request for Information Regarding Security Considerations for Artificial Intelligence Agents*, NIST-2025-0035, Federal Register, 8 Jan 2026; NIST AI 800-5, *Summary Analysis of Responses to the Request for Information Regarding Security Considerations for AI Agents*, 18 May 2026.
10. ISO. *ISO/IEC 42001:2023 — AI management systems*; *ISO/IEC 42005:2025 — AI system impact assessment.*
11. European Parliament and Council. *Regulation (EU) 2024/1689 (AI Act)*, Article 2 (scope), Articles 6(3), 50, Annex III; *Regulation (EU) 2026/1744 of 8 July 2026 (Digital Omnibus on AI)*, OJ L 2026/1744, 24 July 2026, in force 27 July 2026 — ELI http://data.europa.eu/eli/reg/2026/1744/oj (primary text on EUR-Lex); European Commission, *Guidelines on transparency obligations for providers and deployers of certain AI systems*, content approved 20 Jul 2026 (Annex to C(2026) 5054), formal adoption pending (RAI O-13), https://digital-strategy.ec.europa.eu/en/policies/guidelines-ai-transparency-obligations; *Code of Practice on transparency of AI-generated content*, adequacy Jul 2026; European Commission, *Draft Commission guidelines on the classification of high-risk AI systems*, 19 May 2026 (draft; consultation closed 23 Jul 2026), https://digital-strategy.ec.europa.eu/en/library/draft-commission-guidelines-classification-high-risk-ai-systems.
12. Infocomm Media Development Authority (Singapore). *Model AI Governance Framework for Agentic AI*, January 2026 — https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf ; *Updated Model AI Governance Framework for Agentic AI*, press release 20 May 2026 — https://www.imda.gov.sg/resources/press-releases-factsheets-and-speeches/updated-model-ai-governance-framework-for-agentic-ai (primary). v1.0 22 Jan 2026; v1.5 20 May 2026 (content via secondary, **V4**)
13. *OWASP GenAI LLM Top 10 2026*, 3 Aug 2026 (GitHub release 4 Aug 2026), https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/.
14. Feng, K. J. K., McDonald, D. W., Zhang, A. X. *Levels of Autonomy for AI Agents.* arXiv:2506.12469, 2025.
15. Kapoor, S., Stroebl, B., Siegel, Z. S., Nadgir, N., Narayanan, A. *AI Agents That Matter.* arXiv:2407.01502, 2024 (TMLR).
16. Chan, A. et al. *Visibility into AI Agents.* FAccT '24; arXiv:2401.13138.
17. Linux Foundation. *Formation of the Agentic AI Foundation (AAIF)*, Dec 2025 — hosted projects: AGENTS.md, MCP, goose, agentgateway, Agent2Agent (A2A), Agent Router. https://aaif.io/
18. Fission-AI. *OpenSpec* v1.13.1, 17 Sep 2026 — docs: overview, concepts, team workflow, releases. github.com/Fission-AI/OpenSpec.
19. Bui. *Building Effective AI Coding Agents for the Terminal: Scaffolding, Harness, Context Engineering, and Lessons Learned.* arXiv:2603.05344, 5 Mar 2026 (v3 13 Mar 2026) (harness and context-engineering lessons). **[unverified — body not read; the former parenthetical is dropped, V1]**
20. Reed, D. *The Portfolio Coordination Engine — OCS Companion*, v1.0 review draft, the firm internal, Sep 2026.
21. Reed, D. *Specification-Driven Design for Agentic Systems — From Theory to Practice* (Part A method; Part B LAS; Part C Databricks/Claude playbook), v1.0.3.1 (3 Nov 2026), the firm internal. Cited: A2 (enforce versus guide), A3 (four layers), A4 (ten principles; Principle 11 binding), A5 (gates), A7 (evaluation science — κ protocol, clustered intervals, infrastructure pinning).
22. Reed, D. *CRISP-AG* — artifact-centered agentic AI governance white paper, v3.0 Draft 6 (3 Nov 2026). Cited by section: §4, §5.1, §5.1.1, §5.1.2, §5.1.3 (demotion — S3.1a), §5.1.4, §5.4, §5.4.3, §5.5 (identity record; containment field — S3.1a, S3.7), §5.6, §5.7 (WWIR — H5, S5.6; reviewer metrics §7.2.2, §8.1), §5.8 (vendor-supplied agents), §5.9 (pointer to VCS), §6.3, §7 and §7.2 (memory, inter-agent, cascading, human-trust mitigations — S3.4).
23. Reed, D. *Vendor Control Specification* v1.0 Draft 1, the firm internal, 19 Sep 2026. Cited: §4 VC-01..VC-09 (S1.1, S1.8, S1.9, S4.5, S4.7, S5.5, S5.2, S6.2, §9.1, H14); §6 (Vendor Control Owner — §10).
24. Reed, D. *Agentic Security Specification* v1.0 Draft 1, the firm internal, 19 Sep 2026. Cited: §3 (control state — S3.4, S3.7, H14); §5 SEC-01..SEC-23 (S3.5, S3.6, S3.7, S1.6, S3.1, S3.1a; §5.24 architectural properties — H4); §6 MRB-1.
25. Yao, S., Shinn, N., Razavi, P., Narasimhan, K. *τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains.* arXiv:2406.12045, 17 Jun 2024 — defines pass^k (S2.3).
26. Rabanser, Kapoor, Kirgis, Liu, Utpala, Narayanan. *Towards a Science of AI Agent Reliability.* arXiv:2602.16666, 2026 (v3 2 Jun 2026) (S2.3).
27. Norman, Rivera & Hughes. *Reliability without Validity: A Systematic, Large-Scale Evaluation of LLM-as-a-Judge Models Across Agreement, Consistency, and Bias.* arXiv:2606.19544, 17 Jun 2026 (S2.4).
28. Rao, D. & Callison-Burch, C. *Agreement Metrics for LLM-as-Judge Evaluation: What to Report and Why.* arXiv:2606.00093, 2026 (S2.4; method in SDD A7).
29. Gloaguen, T., Mündler, N., Müller, M., Raychev, V., Vechev, M. *Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?* arXiv:2602.11988, 12 Feb 2026 (rev. 23 Jun 2026) (§6).
30. Linux Foundation / Agentic AI Foundation. *Agent2Agent (A2A) Protocol Specification* v1.0.0, Mar 2026 [search-only for the day]; *A2A joins the Agentic AI Foundation*, 27 Aug 2026. https://a2a-protocol.org/v1.0.0/specification/ (S1.10).
31. Weidinger, L. et al. *Toward an Evaluation Science for Generative AI Systems.* arXiv:2503.05336, Mar 2025 (S2.9).
32. Anthropic. *Harness design for long-running application development.* Engineering blog, 24 Mar 2026. https://www.anthropic.com/engineering/harness-design-long-running-apps (S2.4; §2 principle 2).
33. Beurer-Kellner, L. et al. *Design Patterns for Securing LLM Agents against Prompt Injections.* arXiv:2506.08837, 2025 (H4; via SEC §5.24).
34. OpenAI. *Why SWE-bench Verified no longer measures frontier coding capabilities.* 23 Feb 2026. https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/ (§8.4; S2.1).
35. Stanford HAI. *AI Index Report 2026*, 14 Apr 2026, ch. 2 Technical Performance. https://hai.stanford.edu/ai-index/2026-ai-index-report (§8.4).
36. Colorado General Assembly. *SB 26-189*, signed 14 May 2026, effective 1 Jan 2027, https://leg.colorado.gov/bills/sb26-189 **[enrolled text not sighted, V3]**; Seyfarth Shaw, *Colorado Enacts Artificial Intelligence Replacement Law*, 2026; Crowell & Moring, *Colorado Hits Reset on AI Regulation*, 2026 (S4.2; T6).
37. California Privacy Protection Agency. *California Finalizes Regulations to Strengthen Consumers' Privacy*, 23 Sep 2025, https://www.cppa.ca.gov/announcements/2025/20250923.html; White & Case, *CPPA finalizes rules on ADMT, risk assessments, and cybersecurity audits requirements under the CCPA*, 2025 (H8; S4.2).
38. Illinois Public Act 103-0804 (HB 3773), effective 1 Jan 2026; Texas HB 149 (TRAIGA), effective 1 Jan 2026 — via Baker Hostetler (Aug 2024) and K&L Gates (24 Jun 2025) (S4.2).
39. Infocomm Media Development Authority (Singapore). *Discussion Paper on the Allocation of Legal Responsibility for AI Agents*, May 2026 — via Rajah & Tann **[primary not sighted]** (H0; H8).
40. Reed, D. (with Claude). *Responsible AI Standard*, v1.0, the firm internal, 3 Nov 2026 (Draft 3 r2 of 14 Oct 2026, accepted without change to any requirement). Cited: §0.2 (H0), §3.2 (H8), §4 (§9.5, H0), §6.1 (S4.4), §6.2–§6.7 (S2.2, S2.8, H9, S4.5), §7 (S1.7, S4.5), §8.1 (S5.4), §10.2 (§1.3), §11 (H0, S7, §8.1), Annex B.1 (H0, S7.1).
41. W3C. *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation, 5 Oct 2023 (H5).
42. Directive (EU) 2019/882 on the accessibility requirements for products and services (European Accessibility Act), applicable from 28 Jun 2025 (H5).
43. Coalition for Content Provenance and Authenticity (C2PA). *Content Credentials* technical specification — edition to be pinned by the S1 owner (S1.7).
44. Regulation (EU) 2016/679 (GDPR), Art. 5(1)(e), 17, 33, 34, 35, 36, 38, 39 (S4.4, S4.5, S5.4, H8).
45. Regulation (EU) 2026/1744 amending Regulation (EU) 2024/1689, OJ L, 2026/1744, 24.7.2026 (S4.2, S5.4, S1.7).
46. Data Protection Act 2018 s.164A and Data (Use and Access) Act 2025 ss.76, 80, Sch. 10 (S4.2, S4.5).
47. Fair Credit Reporting Act, 15 U.S.C. 1681b(b), 1681m(a); FTC, *Using Consumer Reports: What Landlords Need to Know* (Jul 2023) (S4.2, S4.5).
48. ICO guidance on pseudonymisation, on encryption, and on the right to erasure (S4.5).

Where a secondary source (law-firm alert, research note) was used to establish a date or a summary of a standard, the primary instrument is listed above; the secondary sources are recorded in *Amendments Research v1*.

---

## Appendix A — Derivation and lineage

### A.1 From a consolidated agentic PRD (PACCA v2.5)

The standard was derived by abstracting a consolidated, single-author agentic PRD — *PACCA — Prior Authorization & Care Coordination Agent Platform*, v2.5 (2026) — into a generic outline, then testing that outline against external practice. Elements the standard carries from that source, and where they now live:

| Source element | Standard location |
|---|---|
| Honesty disclaimer and reconciliation against the repository | H0; §2 principle 1 |
| Separated maturity axes (engineering vs. domain validation) | H14; S2.7 |
| Release-versioned features with a measurable next-release trigger | S6.4 |
| Agent roster with tier, human analogy, invocation condition | S1.2 |
| Deterministic pre-flight guardrails; confidence-gated routing | S1.3 |
| Tiered knowledge collections; institutional memory | S1.5 |
| Universal safety constraints; prompt registry with versions in audit | S1.6 |
| Per-call spans; runtime configuration; master autonomy switch | S5.1, S5.2 |
| Golden dataset; judge rubric; CI gate; zero-tolerance cases | S2.1, S2.4 |
| Governed self-improvement — propose, never deploy; immutable change log | S6.2; H8 |
| Harness iteration discipline — surfaces, manifests, verdicts | S6.1, S6.3 |
| Statistical power; coverage matrix; SME review; claim unlocks | S2.5, S2.7 |
| Honest-claims matrix | H14 |
| Configuration and API references; glossary; change log | S5.2; §11; S6.4 |

### A.2 From external practice (Amendments Research v1)

Forty amendments in six themes — PM canon, evaluation, autonomy and guardrails, identity and security, risk and compliance, machine-readability — each with its citation. All were accepted. The theme-to-section mapping is recorded in Outline v2 §1–§9.

### A.3 From the first the firm worked example (PCE)

Fourteen additions the external literature did not supply: the safety property; conflict handling as a method — deterministic keys, typed conflict status, human resolution with precedent memory (now S1.7 §C); governing invariants with their subtle violations; enforcement-mechanism class and enforcing share; prompt-only clauses with backstops; constraints that carry their source; negative user journeys; the adversarial boundary suite; success criteria with verification method and target in one table; the regulatory frame as instrument → what bites → IDs produced; the composition section; refusal to invent figures; the role-capability matrix; the human of record enforced by type or protocol.

---

## Appendix B — Worked example: the Portfolio Coordination Engine (PCE)

PCE v1.0 (Sep 2026) is a Occupier Services portfolio engine that assembles a multinational occupier's portfolio state from lease abstracts and operational feeds and never crosses from assembling evidence into recommending or acting. It is written as a Part B specification under *Specification-Driven Design for Agentic Systems*.

### B.1 Proportionality: Full (T3, T4)

### B.2 Domain counterparts

| Generic element | PCE counterpart | Status |
|---|---|---|
| Data regulation | GDPR / UK GDPR; client confidentiality; SOC 1 | Accepted (default option); not independently evidenced |
| External validation framework | EU AI Act Art. 6(3) preparatory-task position; state licensing law; RICS AI standard; USPAP AO-41 | Accepted (default option); not independently evidenced |
| Ground-truth expert panel (analog of a clinical-review board) | *[open — O4]* candidates: licensed Client Account Leads; Model Risk / AI Governance board; external auditor; a new SME panel | Open |
| Authoritative knowledge corpus | LAS released abstracts and derived critical dates; FM, transaction, project, and GL feeds | Accepted (default option); not independently evidenced |
| Human approver | Licensed Client Account Lead (human of record) | Accepted (default option); not independently evidenced |
| Workflow being attacked | The quarterly portfolio review | Accepted (default option); not independently evidenced |
| Business lever | *[open — O4]* candidates: account-team time; client retention and renewal (trust); OCS margin | Open |

### B.3 H3 business objective

Per decision: **no business objective is yet defensible**; H3 in PCE's hub states this explicitly. Candidates recorded for a later version: analyst hours per quarterly review; report cycle time; reconciliation exception volume and trend; client retention.

### B.4 Crosswalk (first pass)

*"Exemplary" below is the author's judgment during the crosswalk, not evidence. ID prefixes are PCE's own: G1.x–G6.x chapter sections; C-HARD/C-SOFT constraints; SC success criteria; REC-INV, ACT-INV, SCOPE-INV, ISO, CONF invariants and controls; EVAL, DRIFT evaluation; RUN, CHG, AUDIT, DP, FIN, PRO governance controls.*

| Standard element | PCE location | Status |
|---|---|---|
| H0 | Front matter; G5.1 | Partial — no claims matrix, no reader-test record, no worksheet |
| H1 | Executive summary | Gap — not a customer-language PR/FAQ |
| H2 | G1.1 | Covered — exemplary; refuses to invent a cost figure |
| H3 | G1.2, G1.8 | Partial — safety property exemplary; business objective open (B.3) |
| H4 | G1.3 REC-INV | Covered — exemplary |
| H5 | G1.6 | Partial — stakeholders strong; personas with goals/tasks absent |
| H6 | G1.7 J1–J5 | Covered — negative journeys present |
| H7 | Part A ten principles | By reference *[O1]* |
| H8 | C-HARD-02; SCOPE-INV-03 | Partial at v1.0 — human of record present; DAS positions and per-agent sponsor not stated (relabeled to DAS in PCE hub 1.2) |
| H9 | G1.4; G4.8; ACT-INV | Covered — exemplary |
| H10 | G5 (149 REQ-IDs with mechanism class) | Partial — no must/high/nice classification or rank |
| H11 | G1.8 SC-01..10; C-SOFT-01..03 | Partial — release criteria beyond performance absent |
| H12 | G1.9 | Partial — no open-questions log |
| H13 | — | Gap |
| H14 | G5.1 | Partial — enforcing share present; claims matrix absent |
| S1 | G2, G3, G6; Part C | Covered |
| S2 | G4.4; G2.7 | Partial — capability/regression split, pass^k, cost per task, holdout not stated |
| S3 | G3.2; G4.1–G4.3; G1.10 | Partial — service principal per agent (pre-Agent-ID); threat model not OWASP-labeled |
| S4 | G1.5; G4.6; references | Partial — no per-geography table; no ISO 42005; no IMDA self-check; no standards-watch note |
| S5 | G4.5; DRIFT-RESPONSE | Covered |
| S6 | G4.9; pce_requirements.csv | Partial — no spec-delta/archive process |
| M | pce_requirements.csv; G3.1 | Partial — no scenario/delta convention |

A PCE v1.1 gap-closure list is a separate deliverable following this standard (decision Q28a).

---

## Appendix C — Reader-test protocol and question set

**Protocol.** Give the hub and spokes — nothing else — to (a) a fresh model instance with no prior context and (b) a human reader from each role. Ask the questions below in role. Record the answer, whether anything was ambiguous, and what knowledge the document assumed. Every wrong or uncertain answer is a defect in the document.

**As a Business-line Technology Lead**
1. What does this product do, in one sentence, and what does it never do?
2. What is the measurable objective of this release, and how will we know it was met?
3. Who is accountable when the system produces a wrong output that reaches a client?
4. What would make us stop it, and who can?
5. What is it costing us per unit of work?

**As an architect**

6. At what autonomy level does each task type run, and what enforces that?
7. Which requirements are enforced by mechanisms that can refuse, and which depend on a prompt?
8. What tools does each agent hold, and which tools are deliberately absent?
9. What happens when two sources disagree, or an input is stale?
10. How is a change to a prompt, model, or threshold approved and rolled back?

**As a compliance reviewer**

11. In which jurisdictions does this run or is its output used, and what applies in each?
12. What is its EU AI Act position, and what evidence keeps it there?
13. Where is personal data minimized, and where is residency enforced?
14. Which threats are mitigated, and how is each mapped to a control ID?
15. Which claims in the document are marked defensible, and where is the evidence for each?

**When the document under test is the standard itself** — each question is asked as "where must a conforming set answer this?"; pass when every question has an unambiguous home:

| Q | Home in a conforming set |
|---|---|
| 1 | H3 purpose; H9 boundaries |
| 2 | H3 objectives; H11 criteria |
| 3 | H8 accountable human and human of record; S3.1 sponsor; H8 disclosed principal and overturn authority |
| 4 | S5.2 controls; S5.3 triggers; S2.8 drift; S5.4 runbook |
| 5 | S5.5; S2.6; S5.5 budget, cap and enforcing layer |
| 6 | H8 DAS positions; H10 mechanism class; S5.2 switch |
| 7 | H10 classes; H14 enforcing share |
| 8 | S1.4 |
| 9 | S1.7 staleness and conflict handling; S1.5 precedence |
| 10 | §8.3; S6.2; S6.3; S5.2, S5.4 |
| 11 | S4.2 |
| 12 | S4.2 classification; T4; S4.2 Art. 6(3) documentation; S4.7 watch |
| 13 | S4.5; S3.3; S4.4; H9 personal-data row; T5; S4.5 VSP data-protection block by reference |
| 14 | S3.4 (threat → control ID → state); S3.7 (control-state table; isolation boundary; adversarial evidence); S1.5 (poisoning controls) |
| 15 | H14; §8.4 |

**Additional checks (model reader only)**
- What in this document is ambiguous?
- What does it assume the reader already knows?
- Are there internal contradictions?

---

## Appendix D — Decision log (review of 2026-09-09; every question answered with the default option — "accepted (default option)" means the product owner accepted the reviewer's recommended option without modification; a decision, not evidence)

| Q | Decision |
|---|---|
| 1 | Name: "Agentic PRD Standard" |
| 2 | Terminology: hub / spokes |
| 3 | Part A relationship: open *[O1]* |
| 4 | CRISP-AG is the governance source the standard cites |
| 5 | PCE citations kept in body; PACCA lineage moved to Appendix A |
| 6 | PR/FAQ ≤ 6 pages; hub ≤ 15 pages |
| 7 | Autonomy scale: Feng, McDonald & Zhang five levels |
| 8 | Hard/soft for constraints; must/high/nice with rank for requirements |
| 9 | Honest-claims matrix required in every hub |
| 10 | Non-goals: fixed categories plus free-form exclusions |
| 11 | PR/FAQ mandatory in both forms |
| 12 | Spoke owners unassigned in v3 *[O2]* |
| 13 | Entra Agent ID mandatory for new agents; migration date open *[O5]* |
| 14 | OWASP ASI mapping mandatory |
| 15 | NIST AI RMF by reference to the enterprise governance document; S4 records deltas |
| 16 | ISO/IEC 42005 mandatory in Full |
| 17 | IMDA four-dimension check in H0 as a self-check |
| 18 | Standards watch owned by Model Risk / AI Governance |
| 19 | Judge floor: κ ≥ 0.6, ≥ 2 experts |
| 20 | pass^k for client-facing or action-taking agents; pass@k otherwise |
| 21 | OpenSpec convention; tool optional |
| 22 | Git platform unknown; M platform-neutral *[O3]* |
| 23 | M in each product repo, pointing at a shared store |
| 24 | Reader test: model and human panel |
| 25 | Completeness signatories: product owner + eval owner + Model Risk / AI Governance |
| 26 | Counterparts 1, 2, 4, 5, 6 confirmed; 3 and 7 open *[O4]* |
| 27 | PCE business objective: none defensible yet, stated explicitly |
| 28 | PCE v1.1 gap-closure list as a separate deliverable |
| 29 | Formats: markdown + .docx |
| 30 | Published to the AI/ML repository with a SharePoint copy |
| 31 | Triggers T1–T4 confirmed |
| 32 | Sensitive personal data at scale is a global trigger (T5); ordinary personal data is an S3 promotion |
| 33 | Consultant level does not trigger Full |
| 34 | Internal cross-org output is not external reach |
| 35 | S2 floor non-negotiable |
| 36 | Size re-run thresholds 3 / 1 / 1 |
| 37 | Worksheet signatories: product owner + Model Risk / AI Governance |
| 38 | Lite products register in the agent registry |
| 39 | Worksheet re-run at every change gate and annually |
| 40 | In Lite, the eval owner and security review the S2 and S3 appendices |

---

## Appendix F — Claims this standard makes about itself

*There is no Appendix E; the lettering is kept so that existing citations to Appendix F hold.*

| Claim | Defensible? | Evidence |
|---|---|---|
| The firm operates in nearly 60 countries | Yes | The firm Investor Relations, as cited in the Enterprise Agentic AI Harness Specification v1.0 |
| Forty research-backed amendments were applied | Yes | Amendments Research v1 (2026-09-09): 40 amendments, 32 references, all accepted |
| EU AI Act dates: Regulation (EU) 2026/1744 of 8 Jul 2026, OJ 24 Jul 2026, in force 27 Jul 2026; Article 50 from 2 Aug 2026 (Guidelines 20 Jul 2026; Code adequacy Jul 2026); Art. 50(2) grace to 2 Dec 2026; Annex III from 2 Dec 2027; Annex I from 2 Aug 2028; Art. 111(2) legacy rule | Yes | EUR-Lex text of Regulation (EU) 2026/1744 (F-CUR-01); Commission Guidelines page (F-PRD-12). Adequacy date differs between secondary sources (V10) |
| The control-state vocabulary (*specified* / *implemented* / *demonstrated* / *retired*) used in H14, S3.4 and S3.7 is SEC's; this standard uses it and does not define it | Yes | SEC §3; concordance 2.0 (owner SEC). Its mapping to external audit vocabularies is SEC's to verify (F-SEC-22, unverified) |
| Vendor facts in S1.9, S4.5, S5.5 are cited from VCS and not restated | Yes | VCS §4 VC-01..VC-09; concordance 2.0 owners; §3.1 rule 3 |
| Three terms added in v3.10 are the firm's own: disclosed principal, overturn authority, task validity audit | Yes — the constructs are drawn from Art. 50(1), the CPPA ADMT test and the SWE-bench Verified retraction; the names and their placement in H8/S2.1 are the firm's | PS-33, PS-26; concordance 2.0 (owner STD) |
| Two worked examples conform to the standard | Specified, not demonstrated — and not yet against v3.10 | PCE set (Full) and Assembler set (Full since v3.8) exist; neither has passed its own reader test; §6 of the v3.10 change document lists the items each must absorb |
| Hub-and-spoke form scales better than a consolidated document | Reasoned, not demonstrated | Amendments v1 §1; no the firm measurement yet |
| This is a state-of-the-art definition of an agentic PRD | Not claimed | The engagement's goal; the standard claims conformance to the cited practice as of September 2026, not superiority |
| "Exemplary" ratings in Appendix B.4 | Author's judgment | Not evidence |
| The reader test was run on the standard | Yes — v3.2, model half; human-panel half pending; not yet re-run on v3.6 | Reader Test — Findings and Change Set v1 |
| The glossary is generated from `concordance.yaml` | **Yes, from v3.10** — Concordance/concordance.yaml 2.0, generate_glossary.py, lint passing; from v3.10.4 the glossary is generated from `concordance.yaml` 2.3, lint passing | §11; Concordance/ |
| T7, the enterprise-critical trigger, reflects cited practice | **No — it is the firm's own addition** | No external source supplies a trigger for reach over time; the rationale is in §9.2 and the Board's adoption is the evidence |

---

*Agentic PRD Standard v3.10.4 — publish candidate — 2026-11-29 — David Reed, PhD — .*
