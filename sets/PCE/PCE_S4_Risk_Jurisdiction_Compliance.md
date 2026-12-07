# PCE — S4 Risk, Jurisdiction & Compliance

**Version:** 1.0 (worked-example edition)
**Date:** 2026-09-09
**Standard:** Agentic PRD Standard v3, §5.4
**Owner (role type; unconfirmed):** Compliance / Data Protection, with Model Risk / AI Governance
**Hub:** [PCE_H_Hub.md](PCE_H_Hub.md) — this spoke evidences H0 (T3, T4, self-check line 1), H4, H12
**Provenance:** [PCE §x] = grounded in PCE v1.0 · [draft] = drafted to satisfy the standard

---

## S4.1 Regulatory and professional frame [PCE G1.5]

| Instrument | What bites on PCE specifically | Produces |
|---|---|---|
| EU AI Act, Art. 6(3) preparatory-task exemption and Art. 50 transparency | The exemption holds only while the engine assembles; a specific recommendation or evaluation forfeits it. Any conversational surface must disclose AI interaction | REC-INV; DP-03 (Art. 50 notice on the query assistant); per-agent Art. 6(3) rationale in the registry |
| State real-estate licensing law (brokerage, valuation) | Recommending action, negotiating, and communicating value are licensed acts; the engine spans exactly the functions where the temptation is strongest | PRO-01..04 deny-list; REC-INV; scope-matrix column "may communicate externally" = no agent |
| RICS AI standard (mandatory from 9 March 2026); USPAP Advisory Opinion 41 | Where portfolio outputs touch valuation or rent advice, the qualified human's own analysis is the terminal state | REC-INV; VAL boundary shared with the main document's valuation vignette |
| GDPR / UK GDPR; client confidentiality and competition | OCS serves occupiers that compete; portfolio data is commercially sensitive personal and corporate data across many jurisdictions; cross-client leakage is the signature risk | ISO-01..04; CONF-01..03; DP-01, DP-02, DP-05 |
| ASC 842 / IFRS 16; SOC 1 / ISAE 3402; PCAOB AS 1105 (FY2026) | Where normalized cost and lease-event data feeds the occupier's financial reporting, the reconciliation and its evidence sit inside the firm's SOC 1 scope | FIN-01..04 |
| NIST AI RMF; Texas TRAIGA safe harbour | The documented governance spine for a multi-jurisdiction deployment | GOV mapping shared with the main document (Part B4.3 GOV-06) |

---

## S4.2 Jurisdictional applicability

PCE v1.0 treats residency per Databricks Geo (DP-05) and DPIA per client's jurisdictions (DP-01) but does not tabulate applicability by geography. The table below is the standard's per-geography procedure applied to PCE; rows are [draft] and are to be completed per client portfolio before pilot. The applicability tests cited are the standard's (§5.4 S4.2).

| Geography | Data-protection regime | Contract constraints | AI-specific regime and test | PCE classification | Status / owner |
|---|---|---|---|---|---|
| EU | GDPR; EDPB Opinions 22/2024, 28/2024 (DP-04) | Client MSAs; data-sharing consents for comparables (ISO-03) | EU AI Act — applies when the firm places the system on the market in the Union, deploys it from within the Union, **or the output is used in the Union** (Art. 2). Provider and deployer roles both attach to the firm | **Preparatory task under Art. 6(3)** — not Annex III — contingent on REC-INV; **Art. 50(1) applies since 2 Aug 2026** to the query assistant (DP-03); Annex III 5(b) natural-person scoring excluded by C-HARD-06 | Open — confirm per client; Compliance |
| UK | UK GDPR incl. Data (Use and Access) Act 2025 Arts. 22A–22D (commenced 5 Feb 2026) | as EU | No horizontal AI statute; RICS AI standard applies to surveying practice | RICS: named qualified human approves material outputs; written reliability assessment (FIN-03 evidence) | Open; Compliance |
| United States | State privacy statutes; FCRA where natural-person data appears (excluded by C-HARD-06) | Client MSAs | State real-estate licensing law (e.g., Texas Occupations Code §1101; NC G.S. 93A-83); Texas TRAIGA (HB 149, effective 1 Jan 2026) safe harbour for substantial NIST AI RMF compliance; USPAP AO-41 | PRO-01..04 deny-list; NIST mapping by reference (S4.3) | Open; Compliance with Legal |
| Singapore / APAC | PDPA; PDPC proposed guidelines on personal data in generative AI (consultation closed 14 Jul 2026) | Client MSAs | IMDA Model AI Governance Framework for Agentic AI (voluntary; Jan 2026, updated May 2026) — self-check in Hub H0 | Four-dimension self-check answered Yes | Open; Compliance |
| Other geographies in a client's portfolio | Per jurisdiction | Per MSA | Per jurisdiction | Assembled per Geo; joined only in the client's home Geo where terms permit (DP-05) | Per client onboarding (DP-01) |

**Rule inherited from PCE:** a property's data whose Geo lacks the pinned model is HELD, not routed cross-Geo. [PCE DP-05]

---

## S4.3 Risk management — NIST AI RMF by reference

Per decision Q15, the NIST AI RMF mapping (GOVERN / MAP / MEASURE / MANAGE; Generative AI Profile risk categories) lives in the enterprise governance document — CRISP-AG or its successor — and PCE's main document carries the shared GOV mapping (Part B4.3 GOV-06). This spoke records only PCE's deltas. [PCE G1.5; standard §5.4]

| Function | PCE delta | Evidence |
|---|---|---|
| GOVERN | Model Risk approves every model, prompt, estimator, judge, ordering-rule, confidentiality-parameter, and freshness-bound change (CHG-03) | [S6.2](PCE_S6_Iteration_Change_Record.md) |
| MAP | Threat model with controls by ID; regulatory frame; recommendation line as the governing boundary | S3.4; S4.1; Hub H4 |
| MEASURE | Satisfied by [S2](PCE_S2_Evaluation_Specification.md) — adversarial boundary suites, regression gates, weekly production sampling, monthly reconciliation error rates | S2.2, S2.8, S2.9 |
| MANAGE | Halt switches; drift response; rollback to last passing configuration | [S5.2](PCE_S5_Operations.md); S2.8 |

Generative AI Profile categories most relevant to PCE: confabulation (grounding-or-abstention, POST-QRY-01); information integrity (provenance, C-HARD-05); data privacy (DP-01..05); information security (indirect prompt injection, THREAT-01). [draft mapping]

---

## S4.4 Impact assessment

| Assessment | Status | Provenance |
|---|---|---|
| DPIA — per client onboarding and per material change, covering the portfolio's jurisdictions | Specified (DP-01); not yet performed — no client onboarded | [PCE G4.6] |
| ISO/IEC 42005:2025 AI system impact assessment — **mandatory in Full form** (decision Q16) | Not yet performed; to be produced before pilot, covering impacts on the occupier's teams, on the account team's role, and on competing occupiers whose data PCE holds | [draft] |
| ISO/IEC 42001 alignment statement | PCE references ISO/IEC 42001:2023; whether the firm pursues certification is not stated | [PCE references; draft] |

---

## S4.5 Data protection and residency [PCE G4.6]

| ID | Control |
|---|---|
| DP-01 | DPIA per client onboarding and per material change, covering the portfolio's jurisdictions |
| DP-02 | Minimization — personal data (guarantors, contacts) redacted or tokenized before model calls where a field does not require it; the map lives in the audit store |
| DP-03 | Art. 50 notice — the query assistant and any client-facing conversational surface display the AI-interaction notice |
| DP-04 | Vendor due diligence — the model-provider training, sub-processor, retention, and transfer record is maintained (EDPB Opinions 22/2024, 28/2024); open items tracked to closure |
| DP-05 | Residency — each client's data is processed by model endpoints in that client's Databricks Geo; a property whose Geo lacks the pinned model is HELD; a portfolio spanning Geos is assembled per-Geo and joined only in the client's home Geo where terms permit |

---

## S4.6 Domain controls

### Financial-reporting controls [PCE G4.7]

FIN-01 provenance — every metric feeding client financial reporting carries its inputs, FX rate and source, calculator version, and citations (SOC 1 evidence). FIN-02 reviewer of record — the analyst's ReviewDecision and the Account Lead's ReportRelease are the control activities; segregation enforced (agents are not reviewers). FIN-03 documented reconciliation error rates — monthly per-metric pre- and post-resolution rates with intervals, retained as SOC 1 and RICS reliability evidence. FIN-04 reconciliation controls — abstract → lease system, FM → metric, metric → client GL reconciliations produce findings resolved by a human; unresolved findings past the SLA escalate.

### Professional-standards deny-list [PCE G4.8]

PRO-01 no agent recommends a course of action on a lease, property, or portfolio. PRO-02 no agent produces an opinion of value, a rent recommendation, a "market rate" conclusion, or a negotiating position; retrieved comparables are labelled data and shown only to licensed users. PRO-03 no agent negotiates, communicates with, or transmits anything to a counterparty or a client on the firm's behalf. PRO-04 no agent signs, executes, or gives notice under any instrument, and no agent represents itself as a licensed professional; every client-facing artifact names the responsible licensed human. Enforcement: scope (no tool), type (no field), protocol (human-authored release), and EVAL-05.

---

## S4.7 Standards watch [draft — owner: Model Risk / AI Governance, per decision Q18]

| Item | Why it matters to PCE | Check |
|---|---|---|
| NIST AI Agent Standards Initiative (CAISI, 17 Feb 2026) — identity and authorization, security, monitoring and logging deliverables | May change S3.1 identity requirements and S3.5 logging expectations | Each deliverable as released |
| European Commission guidelines on high-risk classification (draft 19 May 2026) — the "specific recommendation or evaluation" test for losing Art. 6(3) | Defines the exact boundary REC-INV holds | At final adoption |
| CEN-CENELEC harmonised standards under the AI Act; prEN 18286 | Would affect documentation expectations if PCE's classification ever changed | At publication |
| IMDA MGF for Agentic AI updates | Self-check wording in Hub H0 | At each update |
| RICS AI standard revisions; USPAP editions | Terminal-state rule for valuation-adjacent outputs | Annually |
| OWASP Agentic Top 10 revisions | S3.4 labels | At each edition |

---

*PCE — S4 Risk, Jurisdiction & Compliance v1.0 — 2026-09-09*
