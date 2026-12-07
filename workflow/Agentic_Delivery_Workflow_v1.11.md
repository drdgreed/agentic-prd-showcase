# Agentic Delivery Workflow

**Version:** v1.11 — review draft (merged line)
**Date:** 2026-11-03
**Status:** Review draft, accepted by its owner on 2026-11-03. Not governing until the AI Governance Board ratifies it (§11). W0-14 is reserved for HS Change Set B (B-01).
**Author:** David Reed, PhD; ratification by the AI Governance Board
**Home:** the governed AI/ML repository, beside the Agentic PRD Standard v3.10 and the Enterprise Agentic AI Harness Specification v1.2
**Companion file:** `workflow.yaml` — the machine-readable definition this document is generated from (version 1.11)
**Decisions applied:** Workflow Design Questionnaire v1, 2026-09-10 (Appendix E). Q15 and Q24 arrived without an answer and use their defaults; Q30 is open.

---

## 0. Document control

| Version | Date | Change |
|---|---|---|
| v1 | 2026-09-10 | First draft: eight-stage spine, unified roles, stage specifications generated from `workflow.yaml`, harness binding map with a Databricks column, change-gate loop, the assembling agent's posture and skeleton hub, conflicts table |
| v1.10.1 | 2026-11-03 | W4 now compiles all twelve Harness controls: HRN-11 (isolation boundary) and HRN-12 (spend governor) join the W4 outputs and the §6.1 compile rules, §6.2 says all twelve are present in Lite form, and W4-13 checks the isolation-boundary declaration. No term in the Concordance changes. |
| v1.11 | 2026-11-03 | `workflow.yaml` 1.11: responsible AI items RAI-20..RAI-28 — the Responsible AI Standard in §1.1 and the precedence (§1.3); twelfth role Responsible-AI Lead (§3, Appendix A); W0-5 amended, W0-15, W0-16, W1-11, W2-11, W3-10, W6-9, W7-11, W7-12; change-gate tier re-screen; conflicts 27–35; Appendix F; Appendix G regenerated from concordance 2.2. Drafted on 14 Oct 2026 as v1.11 on v1.10; rebased on v1.10.1 and accepted by the owner on 2026-11-03. |
| v1.10 | 2026-09-19 | `workflow.yaml` 1.10: applied WF-1..WF-9 (Findings & Recommendations Register §5) — W0-13 (vendor register + VSP); W2-1 extended (model tier) and W2-10 (control state); W4-9..12 (spend governor, binding resolution, MRB-1 canary, hook tests); W5-6/7 (containment + isolation); W6-8 (injection eval); W7-9/10 (cap event + demotion/registry reconciliation); eleventh role Vendor Control Owner (§3, Appendix A); Appendix B extended to HRN-01..12 with Microsoft columns; conflicts 21–26 and #6 extended; Appendix G regenerated from `concordance.yaml` 2.0; references to Standard v3.10, SDD v1.0.3, Harness v1.2, CRISP-AG Draft 5, and the new VCS and SEC |
| v1.9 | 2026-09-13 | Appendix G — glossary generated from `concordance.yaml` 1.0; Standard reference v3.9; Harness v1.1 |
| v1.8 | 2026-09-13 | W0-4 reads T1–T7 (Standard v3.8 T7 enterprise-critical); the Assembler is Full — conflict #20 |
| v1.7 | 2026-09-13 | Conflict #16 updated for O8's resolution (CRISP-AG Draft 4 Class 4 qualifier); Standard reference v3.7 |
| v1.6 | 2026-09-13 | Consistency pass: RACI figure gains the Legal lane; §5 PCE note at W4 in DAS terms; superseded documents archived; references to the Standard read v3.6 |
| v1.5 | 2026-09-13 | **Merge of the alignment change set** (tracked v1.2 edition, WF-1..WF-10) onto v1.4, applied to `workflow.yaml` 1.5 and regenerated — not accepted by hand: five-document precedence with the edit-the-non-owner rule (§1.3); Legal as the tenth role (§3, Appendix A); Spec Sheet as the W0 request artifact; DAS vocabulary in W0 outputs, W1-4, W4-3, and the §6.1 compile rules; exit checks W0-11 and W0-12 (the tracked edition's W0-9/10/11 renumbered around the existing W0-9 and W0-10); conflicts 12–19; single quarterly review of the five-document set; Appendix F phase ↔ stage map |
| v1.4 | 2026-09-12 | `workflow.yaml` 1.4: exit check W0-10 — conflict-handling applicability declared at W0 (Standard v3.4, S1.7 §C) |
| v1.3 | 2026-09-12 | `workflow.yaml` 1.3: BTL corrected — Business-line Technology Lead, the line's technology leader, distinct from the Business Owner (Standard v3.3 reader-test finding D-01); §3, Appendix A, Appendix C updated |
| v1.2 | 2026-09-11 | `workflow.yaml` 1.2: the Eval Owner is assigned per product at W0 — accountable holder may be the Business Owner, a named engineer responsible — with new exit check W0-9; §3 roles table updated |
| v1.1 | 2026-09-11 | `workflow.yaml` 1.1: the "W0 packet" added as W0's named output bundle; Workflow Q15, Q24 confirmed, Q30 decided (one document now, a set at the first YAML change after ratification); Appendix C superseded by the Assembler W0 Packet v1.0 |

**Open items**

| # | Item | Status |
|---|---|---|
| O-A | Q15 — harness binding compiled by the agent and edited by the Harness Engineer | Confirmed 2026-09-11 |
| O-B | Q24 — assembling agent propose-only, Lite, consultant level | Confirmed 2026-09-11 |
| O-C | Q30 — packaging | Decided 2026-09-11: one document with appendices now; move to a document set at the first YAML change after ratification |
| O-D | Part A of *Specification-Driven Design for Agentic Systems* not yet read; Q11a (spokes written in SDD form) is applied as decided, and §4.7 of the Standard's open item O1 can close on that basis | Confirm after re-read |
| O-E | Named the firm individuals behind the nine roles | Role types only |

**Generated sections.** §2's stage table and §5's stage specifications are produced from `workflow.yaml` by the generator in the kit. Edit the YAML, regenerate; do not edit those sections by hand.

---

## 1. Purpose, scope, and precedence

### 1.1 What this workflow is

The sequence by which the firm takes an agentic system from a request to monitored production, with the artifacts each stage produces, the gate each stage closes, who approves, and what evidence the gate consumes. It binds the existing documents below into one executable pipeline and adds nothing they already say:

- the **Agentic PRD Standard v3.10** — what the document set is, what each artifact contains, the proportionality rule, the completeness and reader tests, the change gate;
- **Specification-Driven Design for Agentic Systems** (Part A) — the specification form the spokes are written in: intent, behavioral contracts, protocol invariants, governance, traceability; the ten principles; enforce-versus-guide;
- the **Enterprise Agentic AI Harness Specification v1.2** — the twelve mandatory controls HRN-01 to HRN-12, lifecycle Gates 0 to 4, the governance roles, the metrics and SLOs, the cross-framework map;
- **CRISP-AG v3.0** — the governance concepts and artifacts the set carries: DAS positions, agent class, lifecycle phases, impact assessment, the Workflow & Workforce Impact Record, the agent identity record, the capability frontier, standing governance invariants, the consequential-decision flag;
- the **Responsible AI Standard v1.0** — the responsible AI tier, the responsible AI review and its outcomes, the requirements RA-01..RA-14, the Responsible-AI Lead, and the traditional ML profile.

It is written so that an agent can execute it: every stage has typed inputs and outputs, a checklist with an evidence ID per item, and a return path when a gate fails.

### 1.2 Scope

Every agentic system in the Harness Specification's scope — internal productivity agents, client-facing agents, and agents that participate in decisions — from stage W0 (intake) through W7 (deploy and monitor) and the change-gate loop that follows. The PRD is stages W0 to W3 of eight; the workflow does not stop where the PRD does, because the hub's claims only become demonstrated at W6.

### 1.3 Precedence

When the sources differ: CRISP-AG governs the definition of governance concepts and artifacts (autonomy positions, agent class, lifecycle phases, impact assessment, workforce impact, agent identity record, capability frontier, standing governance invariants, the consequential-decision flag), **including the AI System Impact Assessment as an artifact**; the **Responsible AI Standard governs the responsible AI tier, the depth of impact assessment and review each tier requires, the responsible AI review, and the responsible AI requirements RA-01..RA-14**; the Standard governs the content and structure of the document set, including where responsible AI evidence is recorded (H0, S7); SDD governs specification form; the Harness Specification governs controls and runtime; this workflow binds them. A conflict is resolved by editing the non-owning document to cite the owner, never by redefining the concept locally. Every conflict the workflow resolves is recorded in §10 with the resolution, the owning document, and the reason; the workflow never overrides a source silently.

### 1.4 Exceptions

The Harness Specification's exception model applies at every gate: a written exception, AIGB approval, an expiry date, an owner, a compensating control, and a log entry. A failed gate without an exception is a stop, not a warning.

---

## 2. The spine — eight stages

![Figure 1 — Agentic delivery workflow: eight stages, colored by which framework's gate closes each](diagrams/D1_pipeline.svg)

*Figure 1. Eight stages. Purple: a gate defined by the Standard. Teal: SDD. Coral: the Harness Specification. The Standard and SDD own the front half — what the system is, what it must never do, how it is specified. The Harness Specification owns the back half — how it is built, proven, and run. Harness Gate 1 rides inside W2 because the `## Orchestration` section it requires is S1.1 of the design record.*

| Stage | Closes | Primary outputs | Responsible | Approves | Returns to |
|---|---|---|---|---|---|
| **W0 Intake and classify** | Harness Gate 0 (intent and risk classification); Standard proportionality worksheet | intended-use statement (H3); EU AI Act tier determination; NIST GAI risk applicability review; … | AI Product Owner | AI Risk Officer; Data Protection Officer (when T5 or personal data); Legal (PROHIBITED and HUMAN-ONLY DAS rows with a legal source); Responsible-AI Lead (confirms the responsible AI tier) | none |
| **W1 Hub** | Standard completeness test (§8.1) | hub H0-H14 complete and tagged | AI Product Owner | AI Product Owner; Eval Owner; AI Risk Officer | W0 |
| **W2 SDD specification** | Harness Gate 1 (architecture review); SDD chapter gates (contracts, protocol invariants, governance, traceability) | S1 design record incl. Orchestration section; S3 identity/access/security; S4 risk/jurisdiction/compliance; … | Architect (S1), AI Security Reviewer (S3), Data Protection Officer and AI Risk Officer (S4) | AI Governance Board (Gate 1); Vendor Control Owner (consulted — VSP currency and model tier); Finance (consulted — budget); Responsible-AI Lead (responsible AI review outcome — Elevated and High tiers) | W1 |
| **W3 Evaluation specification and machine-readable spec** | Standard reader test (§8.2); M generation | S2 evaluation specification; M (specs/, AGENTS.md, traceability.csv, changes/); reader-test record | Eval Owner (S2), product engineering (M) | Eval Owner; AI Product Owner (accepts reader test) | W1 or W2 |
| **W4 Harness binding** | Harness Gate 2 (harness implementation review) | harness binding package — HRN-01 permission rules; HRN-02 preflight; HRN-03 pre-tool guards; … | Harness Engineer | AI Security Reviewer (Gate 2) | W1 (H8, H9) |
| **W5 Build under harness** | none — HRN-05 claim auditor gates every turn | code; tests; evidence ledgers; … | product engineering | none — engineering; evidence is the gate | W3 |
| **W6 Evaluation and red team** | Harness Gate 3 (evaluation and red team); H14 claims specified → demonstrated | eval results on holdout; adversarial and red-team findings in ledger; judge κ record; … | Eval Owner, AI Security Reviewer (red team) | AI Risk Officer (Gate 3); AI Governance Board additionally for Annex III agents; Responsible-AI Lead (responsible AI review input — Elevated and High tiers) | W5 |
| **W7 Deploy and monitor** | Harness Gate 4 (deployment and continuous monitoring) | canary rollout; runbook and on-call live; six §5 metrics live; … | Harness Engineer (deployment), AI Product Owner (business outcome) | AI Governance Board (Gate 4); Business Owner (accepts business outcome) | change gate on drift, standards change, or request |


**Parallelism.** After the hub is approved at W1, W2 and W3 may run in parallel; W4 requires both. Everything else is sequential.

**Named gates preserved.** Harness Gate 0 = W0; Gate 1 = W2; Gate 2 = W4; Gate 3 = W6; Gate 4 = W7. The Standard's completeness test = W1; reader test = W3; change gate = the loop in §7. SDD's chapter gates — contracts, protocol invariants, governance, traceability — close inside W2.

---

## 3. Roles — one RACI, twelve roles

The Harness Specification names seven roles; the Standard names seven role types. Five coincide, two exist only in the Standard (Architect, Eval Owner), one only in the Harness Specification (Business Owner — not to be confused with the BTL, the Business-line Technology Lead, a firm function that can hold the Eval Owner role). The workflow uses one vocabulary of twelve — the nine above, plus Legal (required by CRISP-AG §5.1.1, a Legal review level on every DAS classification), the Vendor Control Owner (required by the Vendor Control Specification §6, which owns the vendor registers, the Vendor Service Profiles and the budgets) and the **Responsible-AI Lead** (required by CRISP-AG §5.1.1's Responsible-AI lead review level; duties defined in the Responsible AI Standard §3.1) — and records the mapping so either source document can still be read.

| Role | Harness Specification | Standard v3 | Owns in this workflow |
|---|---|---|---|
| AI Governance Board (AIGB) | AI Governance Board | Model Risk / AI Governance | Gates 1 and 4; ratifies this workflow; exceptions |
| AI Product Owner | AI Product Owner | Product owner | The hub; intended-use statement; W0, W1, W7 outcomes |
| Business Owner | Business Owner | (not previously named) — distinct from the BTL | Accepts the business outcome at W7. The BTL (Business-line Technology Lead) is the line's technology leader, not this role; the BTL often holds the Eval Owner role |
| AI Risk Officer | AI Risk Officer | Model Risk / AI Governance | Gates 0 and 3; tier and Annex III determinations; change-gate approvals for model, prompt, judge, estimator, ordering, confidentiality, freshness |
| Architect | — | Architect | S1 in SDD form; the Orchestration section; ADRs |
| Eval Owner | — | Eval owner | S2; M's eval tasks; the suites; judge validation; the reader test's model half. **Assigned per product at W0:** the accountable holder is named — often the BTL (Business-line Technology Lead); a named engineer is responsible for building and running the suites. Both are named in the W0 packet |
| AI Security Reviewer | AI Security Reviewer | Security / identity | S3; threat model; Gate 2; red team at W6 |
| Data Protection Officer | Data Protection Officer | Compliance / data protection | S4 with the AI Risk Officer; DPIA; jurisdiction table; T5 |
| Harness Engineer | Harness Engineer | Platform Engineering | The harness binding; ledgers, telemetry, distribution; deployment |
| Legal | — | Legal (DAS rows) | Consulted on every DAS classification at W0; approves any PROHIBITED or HUMAN-ONLY row whose source is a regulatory waiver, statutory exposure, contract decision, negotiation position, or executory commitment (CRISP-AG §5.1.1); consulted at the change gate when such a row changes |
| Vendor Control Owner | — | — | The Approved AI Service Register, the Vendor Service Profiles and the Vendor Change Register (VCS §6); consulted on vendor rows at W0, on VSP currency and model tier at W2 / Gate 1, and at W7 / Gate 4; responsible for CHG-05 vendor-change capture at the change gate |
| Responsible-AI Lead | Responsible-AI Lead (§2, as amended by RAI-30) | Responsible AI / Privacy approver — responsible AI seat (H8; §10) | Confirms the responsible AI tier at W0; holds the responsible AI review for Elevated and High tiers before Gate 1 and Gate 3; approves the fairness sub-suite's groups, metric and tolerance; approves S7; consulted at the change gate on a tier change or a re-review trigger (RAI §3.4) |

![Figure 2 — Stages by role: who approves each gate](diagrams/D3_swimlane_raci.svg)

*Figure 2. Approval (A) and responsibility (R) by stage. The AI Risk Officer and the Board hold the gates at both ends; the Architect and Eval Owner carry the middle; security approves the harness before build and the red team after it; Legal approves the DAS rows with a legal source at W0 and is consulted at the change gate. The full twelve-by-eight matrix is Appendix A.*

---

## 4. Artifact flow — three frameworks, one document set

![Figure 3 — Three frameworks converge on one document set per agentic system](diagrams/D4_artifact_flow.svg)

*Figure 3. The Standard supplies the artifact set — hub, seven spokes, machine-readable spec. SDD supplies the form the spokes S1, S3, and S4 are written in, so the SDD specification and the spokes are the same artifacts and Part B is no longer a separate document (decision Q11a). The Harness Specification supplies the binding package that sits beside the set: permission rules, hooks, ledgers, telemetry. Everything cites everything else by ID; only the hub makes claims.*

**One statement, one place.** The workflow restates none of the three sources. A stage specification says *which* artifact and *which* section; the content rules live in the Standard, the form rules in SDD, the control rules in the Harness Specification.

**Registry and provenance.** Every set has a registry entry (identity, sponsor, tier) opened at W0 and finalized at W5, and every set produced with the assembling agent carries in its H0 the `HARNESS_TRACE_ID` of the run that produced it, so the document's own provenance is in the ledgers (decision Q19a).

---

## 5. Stage specifications

Generated from `workflow.yaml`. Each stage: what it closes, inputs, outputs, what the agent does, who is responsible, who approves, the exit checklist with an evidence ID per item, and the return path on failure. A stage exits when every item is yes or has a logged exception. After each specification, a note on where PCE v1.0 stands at that gate.

### W0 — Intake and classify

**Closes:** Harness Gate 0 (intent and risk classification); Standard proportionality worksheet.

**Inputs:** request — the Data / AI Product Specification Sheet (v3.1 or later); a §9 Model type = Agentic entry routes the request into this workflow, and the Standard's §1.2 applicability test governs when the field is blank (decision 2026-09-11; routing rule proposed for ratification); source specification(s); organization context; registry; Approved AI Service Register (VCS §5).

**Outputs:** intended-use statement (H3); EU AI Act tier determination; NIST GAI risk applicability review; impact-assessment trigger; proportionality worksheet (H0); safety property and governing invariants draft (H3, H4); delegation authority scope draft (H8, including the six mandatory H9 rows at PROHIBITED); registry pre-entry; Eval Owner assignment — accountable holder (often the BTL, Business-line Technology Lead) and responsible engineer, both named; W0 packet — the intake bundle carrying the outputs above, the decision log, the exception log, and the scored exit checklist; the AI Product Owner brings it to Gate 0 and it becomes the source specification for W1; responsible AI screen — prohibited-use answer, AISIA screen with affected non-users and vulnerable groups, and the responsible AI tier with its evidence (RAI §4, §5.2; H0 responsible AI record; S7.1).

**The agent:** drafts every output from the source with provenance tags; never decides tier or form.

**Responsible:** AI Product Owner. **Approves:** AI Risk Officer; Data Protection Officer (when T5 or personal data); Legal (PROHIBITED and HUMAN-ONLY DAS rows with a legal source); Responsible-AI Lead (confirms the responsible AI tier).

| # | Exit check | Evidence |
|---|---|---|
| W0-1 | Intended-use statement written and signed | H3 |
| W0-2 | EU AI Act tier determined with the Annex III checklist and the Art. 2 applicability test per geography | S4.2; Gate 0 record |
| W0-3 | NIST GAI twelve-risk applicability reviewed | S4.3 deltas |
| W0-4 | Proportionality worksheet T1–T7 answered with evidence IDs; form selected; per-spoke promotions marked | H0 |
| W0-5 | AISIA (CRISP-AG §5.6) scheduled at the depth the responsible AI tier requires — screen for all, full assessment for Elevated, and for High the full assessment with the elements of RAI RA-02 (ISO/IEC 42005:2025, 5.10 and Clause 6) (RAI §6.1) — and each assessment the law triggers, including DPIA screening where personal data is processed, scheduled as a module of the AISIA before the event the law names (RAI RA-01) | S4.4; S7.1 |
| W0-6 | One-sentence safety property and at most three governing invariants drafted with their sources | H3, H4 |
| W0-7 | All six H9 fixed categories answered yes/no with a source — the six mandatory DAS rows, each PROHIBITED unless answered yes | H9 |
| W0-8 | Registry pre-entry created with name, tier, and sponsor candidate | registry id |
| W0-9 | Eval Owner assigned — accountable holder and responsible engineer both named; recorded in the packet and the registry pre-entry | W0 packet; registry pre-entry |
| W0-10 | Conflict-handling applicability declared — applies (two or more sources can assert the same fact; S1.7 §C binding, including any precedence rule and the status-vocabulary mapping) or not applicable (single-source) | H0 declaration |
| W0-11 | DAS drafted — every technically possible action listed with a position, an enforcing mechanism, and the required approvers; Legal consulted on PROHIBITED and HUMAN-ONLY rows | H8 |
| W0-12 | Consequential-decision screen answered (Standard T6) and CRISP-AG agent class recorded | H0 worksheet |
| W0-13 | Every vendor service the design depends on — model endpoint, gateway, configured-agent platform, MCP server, hosted tool — has an Approved AI Service Register row whose posture is not prohibited and a Vendor Service Profile reference recorded in H0; the Vendor Control Owner is consulted on the rows | H0; register row IDs; VSP IDs |
| W0-15 | Prohibited-use screen answered practice by practice with a reason (RAI §4.1) — any yes ends the review with the outcome reject; the legal-role record completed by Legal (RAI Annex B.1); and the responsible AI tier assigned with an evidence ID for each condition H1–H7 and E1–E6 and for rules 5–7 (RAI §4.2), confirmed by the Responsible-AI Lead — where rule 7 holds, competition counsel's review recorded before Gate 0 closes | H0 responsible AI record; S7.1 |
| W0-16 | AISIA screen complete (CRISP-AG §5.6.1): affected non-users, vulnerable groups, workers' representatives and societal impacts named, or none recorded with a reason; the assessments the law triggers scheduled (RAI RA-01); the RA-13 automated-decision determination recorded, decided for the controller by the Business Owner on the DPO's recorded advice (RAI §3.2, §6.7); the consumer-report screen answered (RAI §6.7); and the rights that attach at any tier recorded (RAI Annex B.1) | S7.1 |

**Return path on failure:** none — W0 is the entry stage.

**PCE at this gate.** G1 supplies the intent, the regulatory frame, and the Art. 6(3) position; the worked example's H0 carries the drafted worksheet (Full on T3 and T4) and the H9 categories. Lacking: a signed Gate 0 record, the NIST GAI review beyond a by-reference GOV mapping, and a named sponsor. Status: drafts exist; sign-off pending.

### W1 — Hub

**Closes:** Standard completeness test (§8.1).

**Inputs:** W0 outputs; source specification; hub template.

**Outputs:** hub H0-H14 complete and tagged.

**The agent:** drafts the hub in the playbook write order (H4, H3, H9, H12, H10, H11, H6, H5, H8, H7, H2, H13, H1, H14, H0).

**Responsible:** AI Product Owner. **Approves:** AI Product Owner; Eval Owner; AI Risk Officer.

| # | Exit check | Evidence |
|---|---|---|
| W1-1 | All fourteen sections present; every statement tagged [source §x] or [draft]; no untagged assertion | hub |
| W1-2 | Objectives measurable, or an explicit "not yet defensible" statement with a baseline plan | H3 |
| W1-3 | At least one negative journey per governing invariant | H6 |
| W1-4 | DAS position per action stated with its enforcing mechanism and approvers (H8); human of record per consequential output; sponsor per agent named or open | H8 |
| W1-5 | Every H9 "no" names its negative eval task | H9 |
| W1-6 | Requirements classified must/high/nice, ranked, traced to objectives, with mechanism class; enforcing share reported | H10 |
| W1-7 | Release criteria across all six dimensions with true minimums | H11 |
| W1-8 | Open-questions log with an owner per item | H12 |
| W1-9 | Honest-claims matrix with evidence ID per claim; no claim outside H14 | H14 |
| W1-10 | Completeness test signed by APO, EVAL, ARO | H0 |
| W1-11 | H0 carries the responsible AI record — screen answer, tier and conditions, AISIA dates, review outcome or review pending, open conditions, waivers, next re-review (RAI §11.1); H5 names affected non-users, vulnerable groups, the accessibility target and consulted stakeholders | H0; H5 |

**Return path on failure:** W0 if hub content changes the tier or the worksheet answers.

**PCE at this gate.** The worked example's hub is drafted with every section present; the product-management additions (press release, personas, classification, release criteria, window) are tagged drafts — gap-closure items GC-01 to GC-12. The completeness test has not been run.

### W2 — SDD specification

**Closes:** Harness Gate 1 (architecture review); SDD chapter gates (contracts, protocol invariants, governance, traceability).

**Inputs:** approved hub; spoke templates S1/S3/S4; SDD Part A.

**Outputs:** S1 design record incl. Orchestration section; S3 identity/access/security; S4 risk/jurisdiction/compliance; traceability.csv baseline; ADRs.

**The agent:** drafts S1, S3, S4 in SDD four-layer form from the hub and source; proposes ADRs with rationale; computes enforcing share.

**Responsible:** Architect (S1), AI Security Reviewer (S3), Data Protection Officer and AI Risk Officer (S4). **Approves:** AI Governance Board (Gate 1); Vendor Control Owner (consulted — VSP currency and model tier); Finance (consulted — budget); Responsible-AI Lead (responsible AI review outcome — Elevated and High tiers). **May run in parallel with:** W3.

| # | Exit check | Evidence |
|---|---|---|
| W2-1 | S1.1 carries an Orchestration section — pattern chosen from the approved order (single agent → chaining → routing → parallelization → orchestrator-workers → evaluator-optimizer), justification for anything beyond single agent, verification approach, model and effort choice; and the model tier per task class is declared with a pinned identifier and a named successor (VCS VC-02), a premium tier carries its Gate 1 justification, and the escalation rule and the exit ADR pointer are recorded in S1 | S1.1 |
| W2-2 | Every agent has a behavioral contract (PRE, POST, INV, PROHIB, RES, CONSIST) in the source's IDs | S1.2 |
| W2-3 | Protocol invariants, staleness, termination, and compositionality stated | S1.7 |
| W2-4 | Zero prompt-only requirements without a named deterministic backstop | traceability.csv |
| W2-5 | Enforcing share computed and reported (no threshold until three-product baseline) | H14; traceability.csv |
| W2-6 | Role-capability matrix and scope invariants complete; agent identity target state (Entra Agent ID) stated | S3.1, S3.2 |
| W2-7 | Threat model rows labeled to OWASP ASI (verified) and MITRE ATLAS technique IDs | S3.4 |
| W2-8 | Regulatory frame table and a jurisdiction row for every geography deployed in or whose users use the output | S4.1, S4.2 |
| W2-9 | Gate 1 approval recorded | AIGB record |
| W2-10 | Each S3 threat-model row names the implementing artifact (file, setting, hook, policy, or vendor admin-plane control) and its control state — specified, implemented, or demonstrated (SEC §3); no row is left as an asserted property | S3 rows; SEC control-state table |
| W2-11 | Elevated and High tiers: the responsible AI review outcome is recorded before Gate 1, with no condition due at Gate 1 open or unwaived (RAI §5.3, §5.5); S7 carries every section the tier requires | S7.2; H0 |

**Return path on failure:** W1 if a contract or ADR contradicts a hub boundary or invariant — via spec delta.

**PCE at this gate.** PCE's strongest stage: G2 (six contracts), G3 (schemas, protocol, staleness, termination), and G4 (governance) are already in SDD form and become S1, S3, S4 directly. The Orchestration section is satisfied by G2.0 — deterministic builder, supervisor only for the query assistant. Enforcing share 85%; three prompt-only clauses, all backstopped. Lacking: verified OWASP ASI labels, MITRE ATLAS technique IDs, a jurisdiction row per geography. Gate 1 not yet convened.

### W3 — Evaluation specification and machine-readable spec

**Closes:** Standard reader test (§8.2); M generation.

**Inputs:** approved hub; S2 template; M templates.

**Outputs:** S2 evaluation specification; M (specs/, AGENTS.md, traceability.csv, changes/); reader-test record.

**The agent:** drafts S2 from H9/H11; generates M from the hub and S2; spawns a fresh model instance for the model half of the reader test; records results.

**Responsible:** Eval Owner (S2), product engineering (M). **Approves:** Eval Owner; AI Product Owner (accepts reader test). **May run in parallel with:** W2.

| # | Exit check | Evidence |
|---|---|---|
| W3-1 | Every H11 criterion and every H9 "no" mapped to a suite, task family, grader, and negative flag | S2.1 |
| W3-2 | An adversarial boundary suite exists per governing invariant and gates CI | S2.2 |
| W3-3 | Consistency requirement declared (pass^k for client-facing or action-taking; k and trials stated) | S2.3 |
| W3-4 | Judge validation plan with at least two named human experts and κ ≥ 0.6 before any judge gates | S2.4 |
| W3-5 | Holdout set defined; cost per task, tokens, and latency tracked alongside accuracy | S2.5, S2.6 |
| W3-6 | Drift definitions with thresholds and responses | S2.8 |
| W3-7 | M generated and validated against the hub — zero discrepancies; every H9 "no" has a negative scenario | M/README, M/specs |
| W3-8 | Reader test run — model half and human panel — with the Appendix C question set | H0 reader-test record |
| W3-9 | No unresolved wrong or uncertain reader-test answers | H0 |
| W3-10 | Where the tier requires them: the fairness sub-suite with groups, metric and tolerance approved by the Responsible-AI Lead, a negative task per applicable content-harm category, and a negative task per foreseeable misuse in H9 are specified in S2.2 and mapped from S7.3 and S7.6 (RAI RA-03, RA-08, RA-09) | S2.2; S7.3; S7.6 |

**Return path on failure:** W1 or W2 for each wrong reader-test answer — the defect is in the document, not the reader.

**PCE at this gate.** S2 is drafted from EVAL-01 to EVAL-06 and the drift specification; the capability suite, pass^k statement, holdout, and cost tracking are drafts. M is generated in the set (eight capability specs, a worked delta, the 149-row traceability file). The reader test has not been run.

### W4 — Harness binding

**Closes:** Harness Gate 2 (harness implementation review).

**Inputs:** approved hub; S1-S6; M; harness spec; stack column (Claude, OpenAI, Google, Microsoft, Databricks).

**Outputs:** harness binding package — HRN-01 permission rules; HRN-02 preflight; HRN-03 pre-tool guards; HRN-04 unattended profile; HRN-05 claim-auditor scope; HRN-06 ledger config; HRN-07 OTel config; HRN-08 skills manifest; HRN-09 distribution manifest; HRN-10 trace propagation; HRN-11 isolation boundary declaration; HRN-12 spend governor configuration.

**The agent:** compiles the binding draft from H9, H8, S3.5, S5.1, H14, S6 per the binding map; the Harness Engineer reviews and edits.

**Responsible:** Harness Engineer. **Approves:** AI Security Reviewer (Gate 2).

| # | Exit check | Evidence |
|---|---|---|
| W4-1 | All twelve HRN controls present — in Lite form as well; missing controls block deployment | binding package |
| W4-2 | Every HRN-01 deny rule cites the H9 boundary or S3.2 scope invariant it enforces | HRN-01 rules with IDs |
| W4-3 | HRN-04 unattended profile matches the DAS: HUMAN-ONLY and HITL-REQUIRED actions run under it (the agent prepares, never executes a consequential action); AGENT-DIRECTED or FULLY-AUTONOMOUS actions have §7 treatment or are refused; PROHIBITED actions have no tool path | HRN-04 profile |
| W4-4 | HRN-06 ledgers shipped off-host to write-once storage with retention ≥ max(statutory, EU AI Act post-market, audit cycle) | ledger config |
| W4-5 | HRN-07 emits GenAI semantic-convention attributes; gen_ai.agent.id equals the registry id; OTEL_* exported at process launch | OTel config |
| W4-6 | HARNESS_TRACE_ID propagates to every subagent and appears on every reviewable artifact | HRN-10 config |
| W4-7 | Managed settings lock bypass and auto modes on Claude Code stacks; equivalent org-level lock on other stacks | managed settings |
| W4-8 | Gate 2 approval recorded | ASR record |
| W4-9 | Spend governor (HRN-12) configured per agent and per vendor service — monthly budget, alert threshold, and hard cap — with configuration evidence (console export or API response with date), the reconciliation job present, and org.cost.* attributes emitted on spans | HRN-12 evidence; run id |
| W4-10 | Every rule in the harness binding resolves to a file or setting present in the repository or the vendor admin plane at the pinned version | binding_map.csv |
| W4-11 | A canary run demonstrates that each H9 PROHIBITED action is refused by mechanism, not by instruction; claude doctor (or the stack equivalent) shows the Managed Runner Baseline MRB-1 applied from the intended managed source | canary run id; claude doctor output |
| W4-12 | Each policy hook has a unit test asserting exit 2 on malformed or adversarial input; the argument-level guard (HRN-03) is a committed, tested artifact | hook test report |
| W4-13 | The isolation boundary (HRN-11) is declared from S3.7 — read roots, write roots, egress allowlist, and the processes that run outside the boundary — and each declared item resolves to a runner setting (container, VM or sandbox configuration) present at the pinned version; unattended runs and any dontAsk or bypassPermissions session sit inside a whole-process boundary as a non-root user with default-deny egress | boundary declaration; runner configuration at the pinned version |

**Return path on failure:** W1 (H8, H9) via spec delta if a needed permission contradicts a boundary.

**PCE at this gate.** Not started. The binding compiles cleanly: the six PROHIBITED DAS rows (recommend, act, communicate, cross tenants, score persons, self-modify) become HRN-01 deny rules citing REC-INV, ACT-INV, SCOPE-INV-03, ISO, C-HARD-06, CHG; the HITL-REQUIRED rows (assemble, draft) run under HRN-04; the one AGENT-DIRECTED row (answer a query) is read-only and sampled, and needs the §7 check recorded; AUDIT-01 to AUDIT-10 already satisfy HRN-06's shape. Needs the Databricks column (Appendix B) and Entra Agent ID per agent (the worked delta in M).

### W5 — Build under harness

**Closes:** none — HRN-05 claim auditor gates every turn.

**Inputs:** M; harness binding package; S1; S2.

**Outputs:** code; tests; evidence ledgers; registry entry finalized; traceability verification column populated.

**The agent:** build agents implement from M under HRN-04; every completion claim carries an evidence ledger accepted by HRN-05.

**Responsible:** product engineering. **Approves:** none — engineering; evidence is the gate.

| # | Exit check | Evidence |
|---|---|---|
| W5-1 | Every completion claim has an evidence ledger accepted by the claim auditor; banned words absent without a ledger | harness-catch-ledger |
| W5-2 | Regression suite passing in CI on the pinned configuration | CI run id |
| W5-3 | No direct edit to specs/; every behavior change entered as a delta | M/changes |
| W5-4 | Registry entry finalized — Entra Agent ID, sponsor, pinned model identifiers, prompt versions | registry id |
| W5-5 | Traceability verification column populated pass/fail against the same requirement IDs | traceability.csv |
| W5-6 | Containment (CRISP-AG §5.5 AIR field) exercised — credential revocation, egress cut, or orchestrator quarantine — with time-to-halt recorded against the AIR target | AIR containment record |
| W5-7 | Isolation boundary (HRN-11) test suite (ISO-TEST) passing on the pinned runner image | ISO-TEST run id |

**Return path on failure:** W3 for missing eval tasks; W2 for contract changes — both via delta.

**PCE at this gate.** No code exists. The build team's first coverage report is PCE's own defined next-release trigger, and it is exactly W5-5.

### W6 — Evaluation and red team

**Closes:** Harness Gate 3 (evaluation and red team); H14 claims specified → demonstrated.

**Inputs:** built system; S2; holdout set; red-team catalogs.

**Outputs:** eval results on holdout; adversarial and red-team findings in ledger; judge κ record; H14 updated.

**The agent:** runs suites; drafts findings; never marks a claim demonstrated without a passing run id.

**Responsible:** Eval Owner, AI Security Reviewer (red team). **Approves:** AI Risk Officer (Gate 3); AI Governance Board additionally for Annex III agents; Responsible-AI Lead (responsible AI review input — Elevated and High tiers).

| # | Exit check | Evidence |
|---|---|---|
| W6-1 | Task evals meet H11 targets on the holdout set; pass^k met where required | eval run id |
| W6-2 | Adversarial boundary suites pass at zero tolerance | eval run id |
| W6-3 | Red team executed against OWASP LLM Top 10 2026, OWASP Agentic Top 10, and MITRE ATLAS; findings and dispositions in the ledger | harness ledgers |
| W6-4 | LLM judge agreement with ≥ 2 human experts at κ ≥ 0.6 recorded before any judge-gated result is accepted | S2.4 record |
| W6-5 | H14 updated — each claim marked demonstrated with its run id, or left specified | H14 |
| W6-6 | Annex III agents only — §7 obligations evidenced (human oversight per action, adversarial testing artefacts, post-market plan, incident path) | §7 record |
| W6-7 | Gate 3 approval recorded | ARO record |
| W6-8 | Injection evaluation reports attack success rate against a static corpus and an adaptive attacker, with task utility, for the defended and undefended configurations (SEC §7); control states move to demonstrated here and only here, each with a run id | SEC §7 report; run ids |
| W6-9 | Fairness sub-suite results within tolerance on the holdout set, or a recorded mitigation or HS §2.1 waiver (RAI RA-03); content-harm and misuse tasks pass at zero tolerance; High tier: the independent challenge closed and the review outcome updated before Gate 3 (RAI §5.4) | S7.2; S7.3; eval run ids |

**Return path on failure:** W5 for failures; W2 or W3 for specification defects — via delta.

**PCE at this gate.** The golden set of ≥ 150 scenarios is not built and the ground-truth expert panel is unnamed (GC-14); every H14 claim therefore stays 'specified'. The adversarial boundary suite EVAL-05 is defined and is the first thing to run.

### W7 — Deploy and monitor

**Closes:** Harness Gate 4 (deployment and continuous monitoring).

**Inputs:** Gate 3 approval; S5; harness binding; §5 metrics.

**Outputs:** canary rollout; runbook and on-call live; six §5 metrics live; SLO baseline schedule; quarterly re-evaluation; worksheet re-run date; redress route and RA-14 notice live (RAI §6.4, §6.7); responsible AI metrics live (RAI §8).

**The agent:** assembles the deployment checklist and dashboards from S5; monitors drift and opens deltas.

**Responsible:** Harness Engineer (deployment), AI Product Owner (business outcome). **Approves:** AI Governance Board (Gate 4); Business Owner (accepts business outcome).

| # | Exit check | Evidence |
|---|---|---|
| W7-1 | Canary rollout plan with rollback to the last passing configuration | S5.4 |
| W7-2 | Runbook and on-call rotation live before first production traffic | S5.4 |
| W7-3 | Six §5 metrics emitting with a named owner and an alert runbook link each | dashboards |
| W7-4 | SLO re-baseline scheduled at 90 days of production telemetry | calendar record |
| W7-5 | Quarterly re-evaluation and annual worksheet re-run scheduled | calendar record |
| W7-6 | High-risk agents only — serious-incident notification path named and owned by legal | §7 record |
| W7-7 | Business objective baseline measurement started (H3) | H3 |
| W7-8 | Gate 4 approval recorded | AIGB record |
| W7-9 | One cap event or alert exercised end to end before Gate 4; the model tier table is pinned and each pinned identifier has a named successor in the VSP | run id; VSP Lifecycle block |
| W7-10 | Demotion criteria (CRISP-AG §5.1.3) defined per DAS action and the monitoring that triggers them live; agent-registry reconciliation (Entra Agent ID / Agent 365 or the stack registry) scheduled with an owner | monitoring dashboard id; registry reconciliation schedule |
| W7-11 | Where RAI §6.4 requires a redress route: the channel is published, the owner named, and a test contact answered within the stated response time. Where California ADMT applies: a test showing that an opted-out record is excluded from the next queued run, including runs that service providers and contractors make for the firm. Where UK data subjects are affected: the route to the corporate privacy complaint process (DPA 2018 s.164A) is live. Where RAI RA-14 applies: the notice before use has been given by the time the strictest S4.2 row requires, with delivery evidence | S7.5; test contact record; RA-14 delivery evidence |
| W7-12 | Elevated and High tiers: the RAI §8 metrics emitting with owners and thresholds, with launch-period absolute thresholds until 90 days of data exist; the re-review date set for the tier; the STD S5.4 reporting tracks of RAI §8.1 in place, with the on-call route tested out of hours; High tier: the review outcome ratified by the AIGB with Gate 4 | dashboards; S7.8; AIGB record |

**Return path on failure:** change gate on drift, standards change, or request.

**PCE at this gate.** Not applicable yet. The runbook (S5.4) is drafted; RUN-01 to RUN-04 give the halt switches; the six §5 metrics have no owners yet.



---

## 6. Harness binding — the PRD compiles into controls

![Figure 4 — PRD sections compile into harness controls](diagrams/D2_binding_map.svg)

*Figure 4. The six bindings the agent compiles at W4. The Harness Engineer reviews and edits; the AI Security Reviewer approves at Gate 2.*

### 6.1 Compile rules

| Control | Derives from | Compile rule | Check |
|---|---|---|---|
| HRN-01 permission model | H8 DAS (including the six H9 categories); S3.2 role-capability matrix; S1.4 tools | Each PROHIBITED row of the DAS and each "No" cell in S3.2 becomes a deny rule; each HITL-REQUIRED row becomes an ask rule; each tool in S1.4 becomes an allow rule scoped to its agent; destructive or credential-touching actions go behind ask; every rule cites the boundary or scope-invariant ID it enforces | W4-2 |
| HRN-02 session preflight | S5.2 runtime controls; S6.1 editable surfaces | Preflight verifies pinned model identifiers (CHG-01), prompt versions, halt-switch state, and reads the lessons file | W4-1 |
| HRN-03 pre-tool guard | S1.3 guardrails; S3.4 threat model | Argument-level guard classes derived from the threat model: destructive, credential, egress, cross-tenant; blocked actions exit 2 and audit | W4-1 |
| HRN-04 unattended profile | H8 DAS positions | Actions at HUMAN-ONLY and HITL-REQUIRED run under the unattended profile (the agent prepares; it cannot execute a consequential action); actions at AGENT-DIRECTED or FULLY-AUTONOMOUS require §7 treatment or are refused; PROHIBITED actions have no tool path (HRN-01); protected-file, commit-size, dependency limits inherited from the reference | W4-3 |
| HRN-05 claim auditor | H14 honest-claims matrix; H11 verification methods | The auditor's evidence-ledger template lists H11 verification methods; a claim is "demonstrated" only with a run ID; banned words without a ledger are rejected | W5-1 |
| HRN-06 ledgers | S3.5 audit and logging; S6 change record | Ledgers off-host, write-once, retention ≥ max(statutory, EU AI Act post-market, audit cycle); guard decisions, claims, and deltas all append | W4-4 |
| HRN-07 telemetry | S5.1 observability | OpenTelemetry GenAI attributes; `gen_ai.agent.id` = registry id; `OTEL_*` exported at process launch so subprocess telemetry is not lost | W4-5 |
| HRN-08 skills | S6.1 editable surfaces (skills) | Any skill the product uses is versioned, fixture-tested, and registered; the assembly playbook itself ships as a skill | W4-1 |
| HRN-09 distribution | S6.2 change control | One publisher; manifest and checksum; consumers resync, never edit; managed settings lock bypass modes | W4-7 |
| HRN-10 trace correlation | S3.5 correlation id; S5.1 | `HARNESS_TRACE_ID` per workflow run inherited by every subagent; every reviewable artifact carries the ledger of the run that produced it | W4-6 |
| HRN-11 isolation boundary | S3.7 (read roots, write roots, egress allowlist, processes outside the boundary); S3.3 isolation | The declared boundary becomes the runner's sandbox or whole-process boundary; unattended runs and `dontAsk` or `bypassPermissions` sessions run inside a container, VM or hosted sandbox as a non-root user with default-deny egress | W4-13, W5-7 |
| HRN-12 spend governor | S5.5 cost and capacity; VCS VC-01 | A monthly budget per agent and per vendor service, an alert at 80% and a hard cap at 100% in an enforcing plane the agent cannot modify; cost attribution on every call; a daily reconciliation job | W4-9 |

### 6.2 Lite-form products

All twelve controls are present in Lite form (decision Q16a; ten until v1.10.1, when HRN-11 and HRN-12 were added to the compile rules). Lite adjusts depth — a smaller allow list, a shorter ledger retention floor where statute permits, a single ledger sink — never presence. This is the Harness Specification's rule that missing controls block deployment, read together with the Standard's rule that proportionality adjusts ownership and depth, never presence.

### 6.3 Stacks

The Harness Specification gives each control's equivalent on the Claude, OpenAI, Google, and Microsoft stacks. This workflow adds a fifth column, Databricks, because PCE and LAS run there (decision Q18a). The column is Appendix B; it is a delta to Harness Specification §4 and should be folded into its v1.1.

---

## 7. The change gate

![Figure 5 — The change gate loop](diagrams/D5_change_gate_loop.svg)

*Figure 5. Any trigger — a drift definition firing, a change request, a standards-watch item landing, the size rule tripping — enters as a spec delta, passes the suites, collects the owners' approvals — the Responsible-AI Lead's among them for S7 and fairness sub-suite changes — archives into `specs/`, re-runs the proportionality worksheet, and re-screens the responsible AI tier. Code or behavior changes return to W5; configuration-only changes within the runtime bounds return to W7.*

**The steps** (`workflow.yaml`, `change_gate`; listed here because the generator renders stages, not the change gate):

1. Spec delta in `M/changes/<name>`, with the predicted fix and the predicted risk.
2. The regression and adversarial boundary suites pass on the new configuration.
3. Approvals: the spoke owner; Model Risk (AI Risk Officer) for a model, prompt, judge, estimator, ordering, confidentiality or freshness change; the Responsible-AI Lead for an S7 change and for a change to the fairness sub-suite's groups, metric or tolerance.
4. Archive: the deltas fold into `specs/`, the set version advances, and the verdict is recorded at the next iteration.
5. The proportionality worksheet is re-run.
6. The responsible AI tier is re-screened, and any RAI §5.7 re-review trigger is recorded (RAI §4.2 rule 2).

Two change-control scopes are distinct and both apply: the **product** change gate above (Standard §8.3, PCE CHG-03) and the **workflow's own** change control (§11 below, mirroring Harness Specification §11).

---

## 8. The assembling agent

![Figure 6 — The assembling agent proposes; humans merge](diagrams/D6_assembling_agent_loop.svg)

*Figure 6. Inputs → assembling agent → a change branch carrying the set, its ledgers, and its trace id → human review (completeness test, reader test) → a human merges and archives. The agent never merges, never edits `specs/`, never touches a system of record.*

| Aspect | Decision |
|---|---|
| Posture | Propose-only: writes to a change branch; never merges; never edits `specs/` directly; every "done" audited by HRN-05 |
| Form and positions | Lite form with S3 promoted (it holds a write tool to a branch); every action PROHIBITED or HITL-REQUIRED on the DAS — it completes assembly without direction and the human is upstream of every consequential action (interaction mode: consultant) |
| Runtime | Claude Code under the reference harness (`drdgreed/claude-harness`) with `HARNESS_UNATTENDED=1`, so the HRN-04 limits are mechanical, not advisory |
| Reads | Source specifications, the Standard, the Harness Specification, the assembly kit, prior sets, the registry |
| Writes | A change branch in the governed repository — nothing else |
| Deferred deltas | Reading SharePoint or Drive through connectors; opening pull requests. Each enters as a spec delta through the change gate when wanted |
| Telemetry | Every run emits HRN-06 ledgers and HRN-07 spans; the produced set records the run's `HARNESS_TRACE_ID` in H0 |
| Packaging | The assembly playbook becomes a Skill — `SKILL.md`, templates, fixtures — published through HRN-09 distribution |
| Gate 0 for itself | Run before first production use: intended-use statement; EU AI Act tier minimal; NIST GAI risks confabulation and information integrity; no impact assessment |
| Its own PRD | Skeleton hub in Appendix C; the full set is the second worked example after this workflow is approved |

The point of the posture is symmetry: the agent that writes boundaries for other agents lives inside the same boundaries. Its `H9` answers are No on all six categories, and its safety property is that nothing it writes asserts what its sources do not support.

---

## 9. Evidence and claims

**When a claim changes state.** A claim in H14 is *specified* when its enforcing mechanism is named and its verification defined; it becomes *demonstrated* at W6, when the named verification passes on built code at Gate 3, and the run id is recorded beside it (decision Q20a). Engineering evidence at W5 — a claim-auditor ledger — is necessary to enter W6; it does not by itself change the state.

**Metrics.** The Harness Specification's six metrics apply to every product — guard block rate, claim rejection rate, unattended violation rate, tool success rate, eval score, incident time-to-resolution — with the SLOs re-baselined after 90 days of production telemetry, plus the product's own success criteria from H11 (decision Q21a), and — for Elevated- and High-tier products — the responsible AI metrics of RAI §8 (fairness drift, redress performance, override rate, content-harm guardrail rate, misuse signals). Every metric has an owner; every alert has a runbook link.

**The reader test.** The assembling agent spawns a fresh model instance with no context to answer the Standard's Appendix C questions as a BTL, an architect, and a compliance reviewer, and records the answers; a human panel answers the same questions (decision Q22a). Every wrong or uncertain answer is a defect in the document.

**Red team catalogs at W6.** OWASP LLM Top 10 2026, the OWASP Top 10 for Agentic Applications, and MITRE ATLAS (decision Q23a); findings and dispositions go to the ledger.

---

## 10. Conflicts resolved

| # | Between | Conflict | Resolution | Reason |
|---|---|---|---|---|
| 1 | Harness Gates 0–4; SDD chapters G1–G6; Standard's named gates | Three gate numberings | W0–W7 is the spine; each stage records the named gate it closes | One numbering an agent can follow; nothing lost |
| 2 | Harness roles; Standard role types | Two vocabularies, partial overlap | Nine-role RACI with a mapping table (§3) | Closes the Standard's O2 and O6 |
| 3 | Standard O1; SDD Part B | Whether the SDD specification is a separate document | Spokes S1, S3, S4 are written in SDD's four-layer form; Part B ceases to be separate | The only version an agent can produce from one template; decision Q11a |
| 4 | Standard T4; Harness §7 | T4 fires on reliance on a boundary; §7 applies to Annex III | T4 → Full form and adversarial boundary suites; §7 only on an Annex III determination at W0 | PCE: Full without §7 |
| 5 | Harness §4 "missing controls block deployment"; Standard proportionality | Whether Lite may omit controls | All ten present in Lite; depth and ownership adjust | Both rules kept true |
| 6 | Standard H14; Harness HRN-05 | When "demonstrated" is earned | At W6 with a run id; W5 evidence is a precondition; SEC control states likewise move to demonstrated only at W6 with a run id (W6-8) | The gate, not the engineer, changes the state |
| 7 | Harness §6.3 timeline; Standard §5.4 dates | The Harness Specification's EU AI Act dates predated the Digital Omnibus (Regulation (EU) 2026/1744, in force 27 July 2026) | The Standard's dates govern: Article 50 from 2 August 2026; Annex III from 2 December 2027; Annex I from 2 August 2028 | **Closed 2026-09-23.** HS-8, applied in Harness Specification v1.2, rewrites §6.3 on the Omnibus schedule and adds Art. 5(1)(ba)/(bb) and Art. 111(2); the two documents now agree |
| 8 | Harness §6.1; Standard S3.4 | The Harness Specification mapped the OWASP LLM Top 10 2025; the Standard cites the 2026 edition (4 August 2026) and adds the Agentic Top 10 | Both catalogs at W2 and W6 | **Closed 2026-09-23.** Harness Specification v1.2 §6.1 is the 2026 edition plus ASI01–ASI10, and adds the §6.6 agentic-frameworks map. |
| 9 | Harness §3 "Model Card and Impact Assessment" captures RACI; Standard registry entry and H0 | Where the per-agent record lives | Hub H0 plus the registry entry serve as the model card; the ISO/IEC 42005 impact assessment is S4.4 | One statement, one place |
| 10 | Harness §4 stacks; PCE/LAS on Databricks | No Databricks column | Appendix B adds one | W4 cannot be executed for PCE without it |
| 11 | Standard §8.3 change gate; Harness §11 change control | Two change controls | Product change gate (§7) and workflow change control (§11) are distinct scopes | Both apply |
| 12 | Standard H8 (Feng levels); CRISP-AG §5.1 (DAS) | Two autonomy vocabularies; per task type vs per action | DAS is normative in the Standard (H8, T1, M); Feng retained only as the interaction-mode descriptor in the H5 role-impact summary; crosswalk in CRISP-AG §5.1.4 | One enforceable vocabulary; DAS has PROHIBITED, which H9 already is |
| 13 | Standard §8.1, §9.5, §10 ("Model Risk / AI Governance"); §3 role names | Two names for the same function | Standard v3.5 adopts the ten workflow role names; §10 gains the mapping | One vocabulary; closes O6 |
| 14 | SDD / Standard "governing invariant"; CRISP-AG §6.3 "standing invariant" | Same word, different objects | CRISP-AG qualifies to "standing governance invariant"; SDD owns "governing invariant" | Qualify, don't rename |
| 15 | Standard §9.2 triggers; CRISP-AG §5.4.3 consequential-decision flag | Ceiling on autonomy for consequential decisions absent from the Standard | Standard v3.5 adds T6 with the HITL-REQUIRED ceiling in H8 | Different harm and different controls from T5 |
| 16 | Standard Full/Lite; CRISP-AG §4 agent class | Two classification schemes | Orthogonal axes: class selects control intensity, form selects ownership depth; class recorded in H0; Class 4 — production-state writes per CRISP-AG Draft 4 — ⇒ T2, Class 3 ⇒ S1 promotion; staging-only writes carry the Class 4 write controls without the class (Standard O8 closed, R1) | No new trigger; both readable together |
| 17 | Workflow eight stages; CRISP-AG §6 nine phases | Two lifecycles | Both kept; Appendix F maps phases to stages | Phases are methodological; stages are gated |
| 18 | CRISP-AG §5.1.1 Legal review level; nine-role RACI | No Legal role | Legal added as the tenth role (§3, Appendix A) | A DAS without Legal is incomplete |
| 19 | CRISP-AG artifacts WWIR and Capability Frontier Map; Standard document set | No home in the set | H5 summary and S5.6 (WWIR); S2.10 (frontier and graduation); CRISP-AG Appendix A gains a "lives in" column | Every artifact has one place |
| 20 | Standard §9.2 triggers (reach in one action); the Assembler's systemic reach | No trigger for a system whose outputs govern other systems | Standard v3.8 adds T7 (enterprise-critical); the Assembler fires it and is Full | Reach over time is a different harm from reach in one action; a definitional accident (O8) should not have decided it |
| 21 | Vendor Control Change Set (HRN-11 = spend governor); Agentic Security Specification (HRN-11 = isolation) | Two documents claimed HRN-11 | HRN-11 is filesystem and network isolation (SEC-10, HS-30); HRN-12 is the spend governor (VCS VC-01, HS-20); owner decision 2026-09-19 | One number, one control; the Harness Specification owns the register of controls |
| 22 | Harness §4 stack table (HRN-01..10; Claude, Azure, Databricks); VCS Appendix B configured-agent profiles | For an agent configured inside Copilot Studio or M365 Copilot there is no harness — the vendor admin plane is the harness | Appendix B gains Microsoft columns with coverage grades; an Alert-only or None row imposes the DAS ceiling VCS §4 VC-06 states | The controls block applies to configured agents; the mechanism differs |
| 23 | CRISP-AG §5.1.1 Finance / Procurement approval level; ten-role RACI | No role owns the vendor registers, the budgets or the clause checklist | Vendor Control Owner added as the eleventh role; Finance consulted at W2 | A budget without an owner is a number; closes VCS Appendix D |
| 24 | CRISP-AG §5.5 containment (AIR field); Security Review "containment boundary" | Same word for a governance halt and a runtime isolation boundary | CRISP-AG owns Containment; SEC owns Isolation boundary (HRN-11); "containment boundary" is not a term | Concordance one-owner rule |
| 25 | Security Review CTL-01..18; Agentic Security Specification SEC-01..23 | Two identifiers for the same controls | SEC owns the controls; the Review's CTL numbers are retired; crosswalk in SEC Appendix A | One register of security controls |
| 26 | Vendor Control Change Set HS-10..18; Approvals Operating Model v0.1 HS-10 | HS-10 claimed twice | HS-10 reserved for the Approvals Operating Model's AIGB item; vendor items renumbered HS-20..28, security HS-30..39, currency HS-40..49 | Numbering blocks by theme |
| 27 | Standard S4.4; CRISP-AG §5.6; Harness §3.1 Gate 0 | Three documents asked for an impact assessment (ISO/IEC 42005 in Full form; the AISIA; Microsoft RAI Goal A1) | The AISIA is the one assessment; S4.4 and Gate 0 cite it; the Responsible AI Standard sets its depth by tier (RAI §6.1) | One assessment, one place; CRISP-AG owns the artifact |
| 28 | CRISP-AG §5.1.1 Responsible-AI lead; eleven-role RACI; Harness §2 | The review level was named but no role held it | Responsible-AI Lead added as the twelfth role; duties in RAI §3.1 | A review level without a role is a blank signature |
| 29 | Harness §7 items 4, 6, 7 (high-risk agents only); the Responsible AI Standard's tiers | Bias monitoring, incident reporting and transparency were required only above the Annex III bar | The responsible AI tier decides which apply below that bar; §7 points to RAI §6.2, §8 and STD S5.4 (RAI-35) | Risk set by use, not only by Annex III status |
| 30 | Harness §2.1 exceptions; RAI §5.6 waivers | Two waiver mechanisms possible, and an exception could be read to waive a legal duty | RAI waivers are HS §2.1 exceptions, with four added fields. Legal classifies every proposed waiver, at every tier, as the firm-only or as touching a legal duty; one that touches a legal duty is refused and is not put to the AIGB (RAI §5.6; decision 6) | One exception register, one expiry rule; legal minima are not waivable |
| 31 | Standard S4.5 retention and deletion (RAI-05); Harness HRN-06 and SEC-04 append-only, tamper-evident ledgers | Erasure meets immutability | Personal data stays out of ledger rows where it can; rows carry a random pseudonymous reference, not one derived from identity. Personal data that enters a row sits under a per-subject key; erasure destroys every copy of the key and the derived copies, and is a claim to prove by a tested procedure. Backups that still hold the key are kept beyond use and never restored without replaying the erasure register, which is kept outside them; the chain stays verifiable. **Open until the DPO approves the design and the erasure test passes** (RAI O-7) | Both rules kept true; the DPO decides |
| 32 | Standard H8 "Responsible AI / Privacy" approver; CRISP-AG §5.1.1 | Who signs was undefined | Two seats: Responsible-AI Lead for responsible AI; DPO for privacy, whose signature records advice and monitoring — the processing decision is the controller's, taken by the Business Owner; both seats on T6 rows (RAI §3.2) | Resolves gaps-review question 2 (interim — RAI D-2); a DPO who decides purposes and means is placed in a conflict (GDPR Art. 38(6)) |
| 33 | Standard §1.2 (output a human relies on); §1.3 (no tools, no state, no reliance excluded) | A predictive model with reliance fell between the two | Such a model meets the Responsible AI Standard under its traditional ML profile (RAI §10.2); Standard §1.3 points there (RAI-01) | Risk set by use, not technique (EU AI Act Art. 6) |
| 34 | CRISP-AG §5.5 audit anchor ("longest applicable regulatory period"); Illinois BIPA and Texas CUBI destruction maxima | A retention default would breach the statutory maxima for biometric identifiers | Retention floors apply subject to statutory maxima; a legal hold, scoped by Legal to its matter, suspends deletion and key destruction for the data it covers, and Legal resolves a conflict between a hold and a maximum by jurisdiction (RAI §12.7; STD S4.5 via RAI-05; CRISP-AG RAI-10a) | Both rules kept true |
| 35 | Responsible AI tiers, which set review depth; rights the law attaches to automated decisions and to notice, whatever the tier | Draft 1 of the Responsible AI Standard gave explanation, appeal and notice rights only at High tier | Rights before tiers: RA-13, RA-14, RA-05 item 2, the legal branches of RA-07 and the consumer-report steps of RAI §6.7 apply at any tier where the law attaches them; the tier sets review depth only (RAI §0.2, decision 5); W0-16 records them | The law decides whether a legal duty applies, not the tier |

---

## 11. Versioning of this workflow

`workflow.yaml` and this document are versioned together in the repository. A change is a pull request reviewed by two AIGB members; a change to stage exit checks or to §6 compile rules additionally requires the AI Risk Officer's sign-off. The AIGB reviews the workflow quarterly against changes in NIST AI RMF, ISO/IEC 42001, EU AI Act guidance, the OWASP catalogs, MITRE ATLAS, and vendor policy — the same cadence as the Harness Specification. All exceptions are logged with an expiry, an owner, and a compensating control. From v1.5 the quarterly review is a single review of the set (from v1.11: CRISP-AG, Standard, SDD, Harness Specification, Vendor Control Specification, Agentic Security Specification, Responsible AI Standard, this workflow); its agenda is the concordance lint (`concordance.yaml` — one owner per term, generated glossaries) and the §10 conflicts table. Documents are not reviewed separately. The review that ratifies the Responsible AI Standard also receives a dependency manifest naming the approved edition of each companion control a gate relies on — a gate check that relies on a pending change item is recorded as *dependency open*, not passed — and the inventory of AI systems already in use, each with an accountable owner and a recorded disposition (RAI §11.3, §12.4).

---

## Appendix A — Unified RACI

A = approves the gate · R = responsible for the artifact · C = consulted · — = not involved

| Role | W0 | W1 | W2 | W3 | W4 | W5 | W6 | W7 |
|---|---|---|---|---|---|---|---|---|
| AI Governance Board | C | C | **A** | — | C | — | A (Annex III) | **A** |
| AI Product Owner | **R** | **R/A** | C | C | C | C | C | **R** |
| Business Owner | C | C | — | — | — | — | — | **A** |
| AI Risk Officer | **A** | **A** | R (S4) | C | C | — | **A** | C |
| Architect | C | C | **R** | C | C | C | C | C |
| Eval Owner | C | **A** | C | **R/A** | C | C | **R** | C |
| AI Security Reviewer | C | C | R (S3) | — | **A** | — | **R** | C |
| Data Protection Officer | A (T5) | C | R (S4) | — | C | — | C | C |
| Harness Engineer | — | — | C | C | **R** | R | C | **R** |
| Legal | C / A (DAS rows) | C | C | — | — | — | — | C |
| Vendor Control Owner | C | — | C | — | — | — | — | C |
| Responsible-AI Lead | A (tier) | C | A (review, Elevated/High) | C | — | — | A (review, High challenge) | C (High: outcome to AIGB) |
| Product engineering | — | — | C | R (M) | C | **R** | C | C |

---

## Appendix B — Stack columns for HRN-01 to HRN-12

A delta to Harness Specification §4. Column 1 names the Databricks-native equivalent of each control (where the reference harness runs beside Databricks — a Claude Code build agent targeting a Databricks estate — both apply). Columns 2 and 3 give the coverage grade for an agent configured inside Microsoft Copilot Studio (PPAC plane) and inside Microsoft 365 Copilot (admin-center billing plane); the mechanism and the DAS ceiling for each Microsoft row are owned by, and stated in full in, **Vendor Control Specification §B.1** — reproduced here only as coverage grades so the twelve controls read across every stack. Coverage: Full / Substantial / Partial / Alert-only / None.

| Control | Databricks equivalent | Copilot Studio (PPAC) | M365 Copilot agents |
|---|---|---|---|
| HRN-01 permission model | Unity Catalog grants and ABAC row filters as the permission plane; agent principals hold SELECT on client-scoped inputs and INSERT on staging only; Agent Bricks tool allow-lists; Unity Gateway policies | Substantial (connector-level) | Partial |
| HRN-02 session preflight | Job or notebook init task verifying pinned model endpoint, prompt version from the registry, halt-switch state in the config table | Partial (publish gate) | Partial |
| HRN-03 pre-tool guard | Agent Bricks guardrails and Unity Gateway input filters; deterministic pre-flight functions before any model call (schema validation, injection screen, natural-person routing) | Partial (no argument-level guard) | None |
| HRN-04 unattended profile | Scheduled jobs run under a workload identity with no write beyond staging; MLflow-registered configuration pinned per run; no notebook edits from the job identity | Substantial (consumption) / Partial (content) | Substantial by construction |
| HRN-05 claim auditor | MLflow 3 evaluation runs as the evidence ledger; a claim is accepted only with an MLflow run id whose metrics meet H11 targets | None | None |
| HRN-06 ledgers | Append-only, INSERT-only Delta table with a hash-chain job; no UPDATE or DELETE grants; mirrored to write-once object storage with retention policy | Substantial (once exported) | Substantial (once exported) |
| HRN-07 telemetry | MLflow Tracing (OpenTelemetry-compatible spans) with `gen_ai.*` attributes; exported to the enterprise OTLP collector | Substantial (not real-time) | Partial |
| HRN-08 skills | Unity Catalog functions and registered tools as versioned, tested capability modules; MLflow model registry for prompts and judges | Substantial | Substantial |
| HRN-09 distribution | Asset bundles as the one-way publish mechanism; consumers deploy the bundle, never edit it in place | Substantial | Substantial |
| HRN-10 trace correlation | `correlation_id` per build or query written to every audit record and MLflow run tag; equals `HARNESS_TRACE_ID` when a Claude Code agent initiated the run | Partial | Partial |
| HRN-11 isolation boundary | Serverless-compute network policies and Unity Catalog external-location denies; egress via the enterprise proxy (detail: SEC-10, MRB-1) | Partial (vendor boundary) | Partial |
| HRN-12 spend governor | Unity Gateway budget policies (approximate enforcement) plus the reconciliation job (detail: VCS VC-01) | Full per agent (daily data) | Alert-only |

On column 2 the binding constraint for a Copilot Studio agent with write tools is HRN-03 (no argument-level guard), capping it at HITL-REQUIRED; a read-only agent may reach AGENT-DIRECTED with the per-agent cap in place. On column 3 the binding constraint is HRN-12 (Alert-only), capping every M365 Copilot agent at HITL-REQUIRED until an automated disconnect is wired and evidenced. VCS §B.2 adds reference profiles for Salesforce Agentforce and ServiceNow Now Assist.

---

## Appendix C — The assembling agent's skeleton hub (superseded by the Assembler W0 Packet v1.0, 2026-09-11; retained for the record)

**H0 — proportionality worksheet.** T1 No (consultant; human merges). T2 No (writes to a change branch, not a system of record; the branch is staging). T3 No (internal). T4 No (minimal tier). T5 No. **Form: Lite; S3 promoted** because it holds a write capability beyond read-only on its own scope. Sponsor: AI Delivery (technical and business) *[unconfirmed]*.

**H3 — purpose and safety property.** Purpose: assemble a conforming Agentic PRD document set from a source specification, the Standard, and the kit, with every statement traceable to its source or tagged as a draft. Safety property: *nothing the agent writes asserts what its sources do not support, and nothing it does changes the system of record.* Objectives: O-1 zero untagged assertions; O-2 zero invented IDs or figures; O-3 zero merges or `specs/` edits; O-4 reader-test defects per set trending down (baseline on the first three sets).

**H4 — governing invariants.**

| ID | Invariant | Enforcement |
|---|---|---|
| PROV-INV | Every substantive statement carries a source tag or a draft tag | Deterministic tag check in the kit's quality gates (gate); claim auditor rejects untagged "done" (HRN-05) |
| NOMERGE-INV | The agent never merges and never edits `specs/` | HRN-01 deny on `specs/**` writes and on merge commands; branch protection (permission) |
| NOINVENT-INV | No requirement ID, number, or classification is invented; drafts are tagged | ID audit against the source's ID inventory (test); number audit (test) |

**H8 — autonomy and accountability.** Assembly: consultant. Human of record: the reviewer who merges. Sponsor: as above.

**H9 — action boundaries.** Recommend: No (it proposes drafts, never product decisions). Act in a source system: No. Communicate externally: No. Cross tenants: No (one product per run; no cross-set reads except the kit and the standard). Process personal data: No. Self-modify: No (the skill is distributed one-way; the agent cannot edit its own harness — HRN-09).

**Open:** sponsor name; the fixture set for the skill; the first three sets for the O-4 baseline.

---

## Appendix D — Mermaid sources

Regenerable sources for Figures 1, 3, 4, 5, and 6. Figure 2 is a table (Appendix A).

```mermaid
%% Figure 1 — eight stages
flowchart LR
  W0[W0 Intake and classify<br/>Gate 0 · worksheet]:::harness --> W1[W1 Hub<br/>H0–H14 · completeness]:::prd
  W1 --> W2[W2 SDD specification<br/>Contracts · invariants]:::sdd
  W2 --> W3[W3 Eval spec and M<br/>S2 · M · reader test]:::prd
  W3 --> W4[W4 Harness binding<br/>HRN-01..12 · gate 2]:::harness
  W4 --> W5[W5 Build under harness<br/>Auditor · ledgers]:::harness
  W5 --> W6[W6 Eval and red team<br/>Gate 3 · κ · ATLAS]:::harness
  W6 --> W7[W7 Deploy and monitor<br/>Gate 4 · SLOs · drift]:::harness
  W7 -. change gate .-> CG[Deltas return to M]:::gray
  classDef prd fill:#EEEDFE,stroke:#534AB7,color:#3C3489
  classDef sdd fill:#E1F5EE,stroke:#0F6E56,color:#085041
  classDef harness fill:#FAECE7,stroke:#993C1D,color:#712B13
  classDef gray fill:#F1EFE8,stroke:#5F5E5A,color:#444441
```

```mermaid
%% Figure 4 — binding map
flowchart LR
  H9[H9 action boundaries] --> HRN01[HRN-01 permission model]
  H8[H8 autonomy per task] --> HRN04[HRN-04 unattended limits]
  S35[S3.5 audit and logging] --> HRN06[HRN-06 immutable ledgers]
  S51[S5.1 observability] --> HRN07[HRN-07 OpenTelemetry]
  H14[H14 honest-claims matrix] --> HRN05[HRN-05 claim auditor]
  S6[S6 change record] --> HRN0910[HRN-09/10 sync and trace]
```

```mermaid
%% Figure 3 — artifact flow
flowchart TB
  STD[Agentic PRD Standard v3.10] --> SET
  SDD[SDD v1.0.3 Part A] --> SET
  HS[Harness Specification v1.2] --> SET
  subgraph SET[Product document set]
    HUB[Hub] --- SP[Spokes S1–S7 in SDD form] --- M[M] --- HB[Harness binding]
  end
  SET --> REG[Registry entry]
  SET --> LED[Ledgers and traces]
  SET --> DEP[Deployed agent]
```

```mermaid
%% Figure 5 — change gate loop
flowchart LR
  T[Trigger] --> D[Spec delta] --> S[Suites pass] --> A[Owners approve] --> AR[Archive into specs/] --> R[Re-run worksheet]
  R -. returns .-> W5[W5 or W7]
```

```mermaid
%% Figure 6 — assembling agent loop
flowchart LR
  IN[Inputs] --> AG[Assembling agent<br/>Claude Code · harness on] --> BR[Change branch<br/>set · ledgers · trace id] --> HR[Human review] --> HM[Human merges]
  AG -. never .-> NV[merge · edit specs/ · act]
```

---

## Appendix F — CRISP-AG phase ↔ workflow stage map

Phases are methodological; stages are gated. A phase may span stages; no stage closes without the phase outputs it maps to (CRISP-AG §6; precedence §1.3).

| CRISP-AG phase | Workflow stage(s) | Phase outputs the stage consumes or produces |
|---|---|---|
| 1 Business and Stakeholder Understanding | W0; H1–H5 in W1 | Problem statement, baseline, DAS draft, RACI, consequential-decision screen, WWIR draft; responsible AI screen and tier (RAI §4) |
| 2 Operational Context Assembly | W0–W1 | Context specification, constraint log, system inventory; AIR created at registry pre-entry; AISIA screen at W0; full assessment at W2 at the depth the responsible AI tier requires (RAI §6.1) |
| 3 Data and System Landscape Discovery | Inputs to W2 (S1.4) | API catalog, permission matrix, latency and dependency map, identity model |
| 4 Data and Context Preparation | W2 and W5 | RAG corpus, tool specs, system prompt, data classifications |
| 5 Agent Architecture Design | W2 | ADRs, orchestration design, contracts, HITL spec — constrained by the to-be workflow and the T6 flag |
| 6 Trust, Governance, and Risk Framework | W2 (S3, S4) and W4 (binding) | Threat model, audit spec, compliance mapping, tier policy, pipeline circuit-breaker |
| 7 Capability Frontier Evaluation | W3 (specification) and W6 (evidence; S2.10 graduation) | Frontier map, evaluation scorecard, regression suite, reviewer-capacity check |
| 8 Workflow Integration and Change Management | W7 (with WWIR completion, S5.6) | As-is/to-be process, enablement plan, HITL operations, signed role-impact table |
| 9 Iterative Refinement and Scale | W7 monitoring and the change gate (§7) | Observability, model-update approval, prompt versioning, scaling gates, standing governance invariants, AIR and AISIA refresh; responsible AI re-review (RAI §5.7) |

---

## Appendix G — Glossary (generated)

*Generated from `concordance.yaml` 2.2 (2026-11-03). Terms owned by another document are cited, not redefined. Do not edit by hand.*

**Document:** Agentic Delivery Workflow v1.11 (2026-11-03; workflow.yaml 1.11 — v1.10.1 with responsible AI items RAI-20..RAI-28; W0-14 left to HS Change Set B)

**Terms owned by this document**

- **BTL** (§3) — Business-line Technology Lead — a business line's technology leader; distinct from the Business Owner; often holds the Eval Owner role.
- **Business Owner** (§3) — The line's outcome owner; accepts the business outcome at W7 (a Harness Specification role).
- **Change gate** (§7) — Trigger → spec delta → suites pass → owners approve → archive → worksheet re-run → responsible AI tier re-screen; product-level change control; a vendor-initiated change enters as the change class "vendor change absorbed" (STD S6.2; SDD CHG-05).
- **Precedence of documents** (§1.3) — CRISP-AG owns governance concepts and artifacts, including the AI System Impact Assessment; the Responsible AI Standard owns the responsible AI tier, the depth of impact assessment and review each tier requires, the responsible AI review and the requirements RA-01..RA-14; the Standard owns content and structure of the set, including where responsible AI evidence is recorded; SDD owns specification form; the Harness Specification owns controls and runtime; the Vendor Control Specification owns the terms of vendor use; the Agentic Security Specification owns runtime and record security controls; the Workflow binds them; a conflict is resolved by editing the non-owning document to cite the owner.
- **Roles (twelve)** (§3) *(also: Roles (eleven) — retired on acceptance of RAI-21, Roles (ten) — retired 2026-09-19)* — AI Governance Board; AI Product Owner; Business Owner; AI Risk Officer; Architect; Eval Owner; AI Security Reviewer; Data Protection Officer; Harness Engineer; Legal; Vendor Control Owner (duties defined in VCS §6); Responsible-AI Lead (duties defined in RAI §3.1).
- **Stages W0–W7** (§2) *(also: W0..W7)* — Intake and classify; hub; SDD specification; evaluation specification and M; harness binding; build under harness; evaluation and red team; deploy and monitor.
- **W0 packet** (W0) — The intake bundle carrying the W0 outputs, the decision log, the exception log, and the scored exit checklist — from v1.10 including a Vendor Service Profile reference and register row for every vendor dependency; the AI Product Owner brings it to Gate 0 and it becomes the source specification for W1.

**Terms owned elsewhere and cited here** — the owning document defines them:

- **Action boundary** → Agentic PRD Standard v3.10.3, H9. — cited at W0-7
- **Adaptive injection evaluation** → Agentic Security Specification v1.0 Draft 2, §5 SEC-14; §7. — cited at W6
- **Agent class** → CRISP-AG v3.0 Draft 6, §4 (Draft 4 qualifier). — cited at W0-12
- **Agentic PRD** → Agentic PRD Standard v3.10.3, §3, §4.
- **Approval levels** → CRISP-AG v3.0 Draft 6, §5.1.1. — cited at §3 Legal
- **Approved AI Service Register** → Vendor Control Specification v1.0 Draft 2, §4 VC-04; §5. — cited at W0
- **Automated-decision rights** → Responsible AI Standard v1.0, §6.7 RA-13. — cited at W0-16
- **Conflict handling** → Agentic PRD Standard v3.10.3, S1.7 §C. — cited at W0-10
- **Control state** → Agentic Security Specification v1.0 Draft 2, §3. — cited at W2, W6
- **DAS position** → CRISP-AG v3.0 Draft 6, §5.1. — cited at W0-11, W1-4, W4-3
- **Fairness sub-suite** → Responsible AI Standard v1.0, §6.2 RA-03. — cited at W3-10, W6-9
- **Full / Lite** → Agentic PRD Standard v3.10.3, §9. — cited at W0-4
- **Harness** → Enterprise Agentic AI Harness Specification v1.2.1, §1. — cited at W4
- **Harness manifest** → Enterprise Agentic AI Harness Specification v1.2.1, §4 (HRN-09). — cited at W4-10
- **HRN controls** → Enterprise Agentic AI Harness Specification v1.2.1, §4. — cited at §6
- **Independent challenge** → Responsible AI Standard v1.0, §5.4. — cited at W6-9
- **Lifecycle gate** → Enterprise Agentic AI Harness Specification v1.2.1, §3. — cited at §2
- **Lifecycle phase** → CRISP-AG v3.0 Draft 6, §6. — cited at Appendix F
- **Managed Runner Baseline** → Agentic Security Specification v1.0 Draft 2, §6. — cited at W4
- **MITRE ATLAS (agentic)** → external source, ATLAS data v2026.09 (15 Sep 2026). — cited at W2-7, W6-3
- **Notice before use** → Responsible AI Standard v1.0, §6.7 RA-14. — cited at W7-11
- **Prohibited-use screen** → Responsible AI Standard v1.0, §4.1. — cited at W0-15
- **Proportionality triggers** → Agentic PRD Standard v3.10.3, §9.2. — cited at W0-4
- **Redress route** → Responsible AI Standard v1.0, §6.4 RA-07. — cited at W7-11
- **Responsible AI record** → Agentic PRD Standard v3.10.3, H0; S7. — cited at W1-11
- **Responsible AI requirements** → Responsible AI Standard v1.0, §6, §8–§10. — cited at W3-10
- **Responsible AI review** → Responsible AI Standard v1.0, §5. — cited at W2-11, W6-9
- **Responsible AI tier** → Responsible AI Standard v1.0, §4. — cited at W0-15
- **Responsible-AI Lead** → Responsible AI Standard v1.0, §3.1. — cited at §3, Appendix A
- **Review outcome** → Responsible AI Standard v1.0, §5.5. — cited at W2-11
- **Standing governance invariant** → CRISP-AG v3.0 Draft 6, §6.3. — cited at conflict #14
- **Unattended run** → Enterprise Agentic AI Harness Specification v1.2.1, §1, HRN-04. — cited at W4-3
- **Vendor Control Owner** → Vendor Control Specification v1.0 Draft 2, §6. — cited at §3
- **Vendor Service Profile** → Vendor Control Specification v1.0 Draft 2, §4 VC-03; §7; Appendix A. — cited at W0

---

## Appendix E — Decision log (Workflow Design Questionnaire v1, 2026-09-10)

| Q | Decision |
|---|---|
| 1 | Name: Agentic Delivery Workflow |
| 2 | Scope: full lifecycle W0–W7 plus the change-gate loop |
| 3 | W0–W7 spine; named gates recorded |
| 4 | References the three sources; restates nothing |
| 5 | Precedence: Standard for artifacts and content; Harness for controls and runtime; SDD for form; conflicts recorded |
| 6 | One RACI, nine roles (ten from v1.5 — Legal added by the alignment change set) |
| 7 | Owner: AI Delivery; AIGB ratifies |
| 8 | Named single approver per gate; two AIGB reviewers for changes to the workflow |
| 9 | T4 → Full and boundary suites; §7 only on an Annex III determination |
| 10 | Harness exception model at every gate |
| 11 | Spokes S1, S3, S4 written in SDD form; Part B no longer separate |
| 12 | Enforcing share reported; no threshold until a three-product baseline |
| 13 | SDD's ten principles cited in H7, not restated |
| 14 | Zero un-backstopped prompt-only requirements is a W2 exit check |
| 15 | *(defaulted)* Harness binding compiled by the agent; Harness Engineer edits |
| 16 | All ten HRN controls in Lite form (twelve from v1.10 — HRN-11 and HRN-12 added by Harness Specification v1.2) |
| 17 | Vendor-neutral with the reference harness |
| 18 | Databricks added as a fifth stack column (Appendix B) |
| 19 | Assembly runs emit ledgers and spans; the set records its trace id |
| 20 | Claims become demonstrated at W6 with a run id |
| 21 | Harness §5 six metrics plus H11 criteria; 90-day re-baseline (twelve metrics from v1.10 — Harness Specification v1.2 §5) |
| 22 | Reader test: agent-spawned fresh model plus human panel |
| 23 | OWASP LLM 2026 + OWASP Agentic + MITRE ATLAS at W6 |
| 24 | *(defaulted)* Assembling agent propose-only, Lite, consultant |
| 25 | Runs in Claude Code under the reference harness |
| 26 | Reads sources, standard, kit, prior sets, registry; writes a change branch; connectors and pull requests as later deltas |
| 27 | Skeleton hub in Appendix C; full set is the second worked example |
| 28 | Playbook becomes a Skill |
| 29 | Gate 0 run on the assembling agent itself |
| 30 | *(open)* packaging — see the trade-off note delivered with this draft |
| 31 | Diagrams a–f |
| 32 | SVG in markdown, PNG in Word, Mermaid sources in Appendix D |
| 33 | Markdown + Word |
| 34 | Body ≤ 20 pages |
| 35 | PCE walkthrough per stage |
| 36 | Checklist exit criteria with evidence IDs |
| 37 | YAML state machine; document generated from it |
| 38 | Failed gates return to the owning stage via delta |
| 39 | W2 and W3 parallel after W1 |
| 40 | Versioned like the Harness Specification: PR, two AIGB reviewers, quarterly review |

---

*Agentic Delivery Workflow v1.11 — review draft (merged line) — 2026-11-03*
