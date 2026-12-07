# Agentic PRD Standard v3.9 → v3.10 change document

**Document:** Agentic PRD Standard — change document, v3.9 → v3.10
**Date:** 2026-09-19
**Status of the Standard after this change:** publish candidate (v3.10) — Board ratification pending
**Status of this change document:** Draft — for review by the AIGB (placeholder name), the ARB, Legal, the DPO and Platform Engineering
**Baseline:** Agentic PRD Standard v3.9 (2026-09-13, publish candidate, merged line)
**Author line:** Prepared for David Reed by Claude (research and drafting); decisions of record remain the document owner's.
**Home:** the governed AI/ML repository (docs/standards); a copy in SharePoint

---

## §0 Document control

### 0.1 What this document is

A change document against v3.9. Each item below is a discrete edit to the Standard, written so that the editor can apply it without further interpretation: the section, the reason, the current text (quoted from v3.9 or marked "none"), the v3.10 text in full, the sources by finding ID and citation, the cross-references into the other documents of the set, and — where a Vendor Control Specification (VCS) or Agentic Security Specification (SEC) item drives the change — the phase in which it becomes mandatory. Nothing in this document redefines a term that VCS, SEC, CRISP-AG, SDD, the Harness Specification (HS) or the Workflow (WF) owns; where such a term appears, the Standard cites it by section (design memo §6, "no restating another owner's definition").

The Standard's own character does not change. It remains a standard for the requirements-and-evidence set; hub-and-spoke; Full/Lite scaling depth and ownership, never presence. The 15-page hub cap of §3.2 holds: no new hub section is added, and the two new specifications are reached from existing spoke sections by citation plus one new spoke sub-section, S3.7.

### 0.2 Editor's notes

1. **Vendor items PS-1..PS-12 → PS-01..PS-12.** The twelve Standard items in the *Vendor Control Change Set v0.1* §4.1 are retained in order and renumbered with a leading zero. Every one is rewritten as a citation hook. The Change Set placed the Vendor Service Profile in CRISP-AG §5.9, the Approved AI Service Register in HS §9 and the Vendor Change Register in HS §11; under the design memo (§2 decision 2, §4) those artifacts are owned by VCS §4 as VC-03, VC-04 and VC-05, CRISP-AG §5.9 becomes a pointer, and HS §9 cites the register. The Change Set gave the *substitution suite* to "PRD S6.2"; concordance 2.0 gives it to VCS §4 (VC-05). The Standard cites it. This is the one place the Change Set and the memo disagree on ownership; the memo wins and the disagreement is recorded here.
2. **HRN renumbering.** The Change Set's "HRN-11 spend and consumption governor" is HRN-12 everywhere in this document (memo §2 decision 1). HRN-11 is OS-level isolation, specified by SEC-10.
3. **Security items PS-13..PS-19.** The seven amendments of *Agentic Security Review* (2026-09-16) §12.1 are carried one-for-one in the Review's order — S3.4, S3.5, S3.6, new S3.7, S3.1a, S1.6, H14 — with the Review's CTL-nn identifiers renamed SEC-nn (CTL-01→SEC-01 … CTL-18→SEC-18; SEC-19..23 and MRB-1 are new in SEC). The Review titled the new sub-section "Containment". Concordance 2.0 gives *containment* to CRISP-AG §5.5 (the tested halt mechanism recorded in the AIR) and *isolation boundary* to SEC §5 (SEC-10); the sub-section is therefore titled **"S3.7 — Control state, isolation boundary and adversarial evidence"** and does not use the word containment for the boundary.
4. **PS-20 and PS-21** are two further security-derived items that were not in Review §12.1: H4 declared architectural properties (Review §10.1, "declare, not build") and S3.1 Agent 365 registration (F-SEC-15). They sit at the end of §2 so that the seven §12.1 amendments keep the PS-13..19 block intact. Evaluation-science items therefore begin at PS-22, not PS-20 as the drafting plan first assumed.
5. **Evaluation science.** PS-22..PS-30 change S2.1, S2.2, S2.3, S2.4, S2.9, §2 principle 2 and §8.4. Where the same science is specified in SDD A7 (κ protocol, clustered intervals, infrastructure pinning), the Standard states the *requirement* and cites SDD A7 for the *method*; it does not restate the method.
6. **Regulatory and composition.** PS-31..PS-43. Three terms enter concordance 2.0 with STD as owner: *disclosed principal* (H8), *overturn authority* (H8) and *task validity audit* (S2.1). No other new term is STD-owned; VCS and SEC terms enter through their own documents and are cited here.
7. **Consequential edits.** PS-44..PS-47: version history, §9 (worksheet unchanged; one §9.3 promotion condition added), §10 role table, glossary regeneration from concordance 2.0.
8. **Phase field.** Two clocks exist. VCS phases 0–4 are the Change Set's rollout (0 Stabilize to 31 Oct 2026; 1 Define and observe to 31 Jan 2027; 2 Alert and gate to 30 Apr 2027; 3 Enforce to 31 Jul 2027; 4 Sustain to 30 Sep 2027). SEC phases 1–4 are the Review's remediation plan (1 before Gate 2; 2 before the first model-backed run; 3 before Gate 3; 4 standing). Each Phase field names the clock. Items driven by neither carry no Phase and take effect on ratification of v3.10.
9. **Approvals Operating Model v0.1.** Its §6 table proposes a cascade into Standard v3.10. The model was not sighted in this session (corpus-state note 2026-09-19); nothing from it is incorporated, and HS-10 remains reserved for it. If the Board adopts it, its Standard items are a further change set on v3.10.
10. **Open items.** v3.9 already carries O1–O8. The Change Set's proposed O6–O8 are renumbered O9–O11 (PS-12).
11. **Worked examples.** The Assembler has been Full form since v3.8 (T7 fires); the PCE is Full (T3, T4), Class 3. §6 of this document states which new items bite on each; the sets themselves are separate deliverables.

### 0.3 Verification exceptions

Every external claim below carries publisher, title, date and URL from the findings files. The following are written with the tag **[unverified — source not sighted]** or **[search-only]** where they occur, and are listed here so the Board sees them in one place.

| # | Claim or citation | Status | Where it occurs | Disposition |
|---|---|---|---|---|
| V1 | §12 ref 19 (arXiv:2603.05344) "Spec Kit and OpenSpec described" | Abstract read; body unread; abstract does not mention Spec Kit or OpenSpec (F-PRD-20) | PS-41 | Parenthetical dropped; replaced by "(harness and context-engineering lessons)". Owner to verify the body before publication if the original parenthetical is wanted back. |
| V2 | McKinsey "73% / 25%" | Unverifiable (F-CUR-31). Not cited in the body of v3.9; listed because the set-wide instruction applies to any worked example or appendix that carries it | — | If any STD-family document cites it, replace with "40% of >$1B-revenue organizations scaling agents (up from 27%)" or mark **[unverified — source not sighted]**. |
| V3 | Colorado SB 26-189 enrolled text | Statute not fetched; details from Seyfarth, Crowell & Moring and Finnegan (F-PRD-14, F-CUR-02, F-GOV-04) | PS-34, PS-35 | Written as verified via secondary; Legal to confirm against the enrolled bill. |
| V4 | IMDA Model AI Governance Framework for Agentic AI v1.5 (20 May 2026) content | Primary PDF robots-disallowed; content via Covington (F-PRD-11) and F-GOV-15; the "updated 5 Jun 2026" note is unverified and not used | PS-37, PS-39 | Tagged **[search-only]** where the v1.5 text is quoted. |
| V5 | Google agent-design guidance; Databricks *State of AI Agents* agent guidance | Not researched (F-PRD cross-cutting note 5) | — | Not cited. |
| V6 | Agent 365 registration record field schema | Overview page only; field schema not researched | PS-21 | S3.1 requires "the Agent 365 registration record ID"; the field list is left to Platform Engineering under O5. |
| V7 | A2A v1.0.0 release date 12 Mar 2026 | Specification pages verified; the date corroborated only by a DEV Community post (F-PRD-10) | PS-37, PS-41 | Written "Mar 2026 [search-only for the day]". |
| V8 | Control-state analogues (SOC 2 design vs operating effectiveness; OSCAL implementation-status; SP 800-53A) | UNVERIFIED (F-SEC-22) | PS-13 note | Not written into the Standard; SEC §3 owns the mapping and its verification. |
| V9 | CPPA ADMT "authority to overturn" wording | Regulations text not fetched; wording from White & Case (F-PRD-15); dates verified primary (F-CUR-03) | PS-33, PS-35 | Dates written as verified; the test wording attributed to the secondary source. |
| V10 | Code of Practice adequacy date | Secondary sources disagree (Reed Smith 8–9 Jul 2026; Faegre Drinker 20 Jul 2026) (F-PRD-12) | PS-31 | Written "Jul 2026". |
| V11 | New Art. 5(1)(ba)/(bb) prohibitions application date | Majority of sources 2 Dec 2026; White & Case says entry into force (F-CUR-01) | PS-31 footnote | Written 2 Dec 2026 per amended Art. 113, with the footnote. |

### 0.4 Renumbering table

| Change Set v0.1 | This document | Section |
|---|---|---|
| PS-1 | PS-01 | §1.1 |
| PS-2 | PS-02 | S1.1 |
| PS-3 | PS-03 | S1.9 |
| PS-4 | PS-04 | S1.8 |
| PS-5 | PS-05 | S4.5 |
| PS-6 | PS-06 | S4.7 |
| PS-7 | PS-07 | S5.5 |
| PS-8 | PS-08 | S5.2 |
| PS-9 | PS-09 | S6.2 |
| PS-10 | PS-10 | §9.1 Lite form |
| PS-11 | PS-11 | §11 |
| PS-12 | PS-12 | §0.3 (O6–O8 → O9–O11) |
| Review §12.1 rows 1–7 | PS-13..PS-19 | S3.4, S3.5, S3.6, S3.7, S3.1a, S1.6, H14 |

---

## §1 Vendor hooks — PS-01..PS-12 (rewritten as citation hooks to VCS)

### §1.1 Scope note

The Copilot Studio and M365 Copilot cost incident (memo §2 decision 5) happened on agents that the firm configured rather than built, and to which nobody applied the Standard. §1.2 already brings "materially configured" systems into scope. The twelve items below make the vendor dimension of that scope explicit and give each vendor fact one home. The rule they share: a **configured agent on a registered service is materially configured** for the purposes of §1.2; its PRD may take the Lite form when the §9 triggers allow it, but the vendor items VCS marks "always" apply in either form (PS-01, PS-10). The Standard never restates a VCS definition; it names the VCS control and records this product's delta, exactly as S4.3 does for CRISP-AG's NIST mapping.

### PS-01 — §1.2: configured agents on registered services

**Reason.** §1.2 defines *materially configured* generically. The incident showed that a configured agent on a vendor platform is the case most likely to be treated as "not our system". The scope statement should say, in vendor terms, that it is. (The Change Set wrote this against §1.1; the definition of *materially configured* lives in §1.2, so the sentence is appended there.)

**Current text (§1.2, end).** "…and whether the system is built in-house or assembled from third-party agents."

**v3.10 text (append to §1.2).** "An agent that the firm configures on a vendor service listed in the Approved AI Service Register (VCS §4, VC-04) — a *vendor-configured agent* in VCS's sense (VC-06) — is materially configured for the purposes of this standard. Its set may take the Lite form where §9 allows, but the vendor items that VCS marks *always* apply in either form: a current Vendor Service Profile reference in S1.9, a budget and cap in S5.5, a model-tier declaration in S1.1, and the S3.1 registration (§9.1, 'Never changes')."

**Sources.** Vendor Control Change Set v0.1 PS-1; F-PRD-16 (developer/deployer split; Microsoft *2026 Responsible AI Transparency Report*, 9 Sep 2026); F-PRD-17.

**Cross-references.** VCS §4 VC-04 (register), VC-06 (vendor-configured agent; configured-agent profile); CRISP-AG §5.8 (vendor-supplied agents — a different thing: built by the vendor); HS §9 (cites the register); PS-10; PS-36 (H0 records the firm's role).

**Phase.** VCS 1.

### PS-02 — S1.1 Architecture: model tier per task class

**Reason.** HS-7 (now in HS v1.2) makes Gate 1 require the "model and effort choice" recorded in S1.1. Without a default-to-smallest rule the choice drifts to the premium tier, the second cause of the Copilot loss. Model tiering is supported by the routing literature (FrugalGPT, RouteLLM) and by production routers (Foundry Model Router; Databricks Smart Routing). The term *model tier* is VCS's.

**Current text (S1.1, end of cell).** "…and the rule that properties which must hold are enforced by code and types, not a model's choice of what to call."

**v3.10 text (append to the S1.1 cell).** "The model tier per task class (VCS §4, VC-02), chosen as the smallest tier that passes the S2 suite at threshold; the escalation rule to the next tier and its predicate; where the premium or reasoning tier is the default for any task class, the S2.6 evidence and the cost per unit of work that justify it. Where a platform router is used, the router mode and its model inclusion list are pinned as governed configuration (S6.2); a router that adds models without a change is not permitted. Why more than one agent, if more than one (PS-38)."

**Sources.** Vendor Control Change Set v0.1 PS-2; F-VC-20 (FrugalGPT arXiv:2305.05176; RouteLLM arXiv:2406.18665; Foundry Model Router GA; Databricks Smart Routing Beta); F-VC-05 (Foundry Model Router modes; inclusion list exists and new models are not auto-added); F-VC-12 (a tier change can alter retention class).

**Cross-references.** VCS VC-02 (model tier; retention class of a tier); S2.6 cost-controlled evaluation; S6.2 governed configuration (PS-09); HS Gate 1 (HS-7); SDD Principle 11 "Pin the binding".

**Phase.** VCS 1 (content); 2 (Gate 1 rejection via HS Gate 1 vendor checks).

### PS-03 — S1.9 Technology stack: VSP ID, register row, pins per tier and Geo, successor, retirement date

**Reason.** S1.9 pins model identifiers but does not say which vendor service they come from, on what terms, what replaces them, or when they die. Six Anthropic identifiers retired between 19 Feb and 5 Aug 2026 on 60 days' notice; Databricks retires `databricks-claude-sonnet-4` on 9 Oct 2026; Foundry runs Anthropic models on a 12-month lifecycle. A pin without a successor and a date is a latent outage.

**Current text (S1.9).** "Layer / technology / version / notes; pinned model identifiers"

**v3.10 text (replace the S1.9 cell).** "Layer / technology / version / notes. For every vendor service: its Vendor Service Profile ID (VCS §4, VC-03) and its row in the Approved AI Service Register (VC-04) — a service absent from the register may not appear here. Pinned model identifiers per tier (VC-02) and per deployment Geo; for each pin, the named successor identifier and the vendor's published retirement date or notice term, taken from the Vendor Change Register (VC-05). The binding — provider, surface, Geo and gateway — on which the S2 suite was run (SDD Principle 11)."

**Sources.** Vendor Control Change Set v0.1 PS-3; F-VC-07 (Anthropic, "Model deprecations" — ≥60 days' notice; retirements 19 Feb, 20 Apr, 15 Jun ×2, 5 Aug 2026); F-CUR-17 (same page); F-VC-06 and F-CUR-35 (Microsoft Foundry lifecycle: 60-day GA / 30-day preview notice; 12-month lifecycle for Anthropic, DeepSeek, Fireworks, Mistral; 410 Gone; retirement dates readable from the Models API); F-VC-10 and F-CUR-24 (`databricks-claude-sonnet-4` retires 9 Oct 2026, successor Sonnet 4.6); memo §3 (delete the "three providers within 72 hours" anecdote — not carried).

**Cross-references.** VCS VC-02, VC-03, VC-04, VC-05; SDD A4 Principle 11 (binding); S6.2 "vendor change absorbed" (PS-09); S4.7 vendor watch (PS-06); §10 role table — Vendor Control Owner owns the VSP references (PS-46).

**Phase.** VCS 1 (VSP ID, tier, successor); 2 (register rule enforced at W0).

### PS-04 — S1.8 Key design decisions: exit-path ADR

**Reason.** No document records how a product would leave a vendor dependency; concentration is unpriced. The EU Data Act's switching regime (in force 12 Sep 2025; switching charges abolished 12 Jan 2027) gives the firm's EU-established entities rights as customers, but its application to model APIs is unsettled, so the exit path cannot rest on the statute alone. *Exit path* and *concentration report* are VCS terms.

**Current text (S1.8).** "ADR-style: decision / options considered / choice / rationale"

**v3.10 text (append to the S1.8 cell).** "One ADR per vendor dependency, in the exit-path form of VCS §4 (VC-08): the abstraction the product binds to (gateway, MCP, registry), the export mechanism for data held in the service, the named substitute at each tier, the estimated time to switch, and the date of the last substitution drill. Reviewed by the Architect at Gate 1; feeds the annual concentration report (VC-08)."

**Sources.** Vendor Control Change Set v0.1 PS-4; F-VC-17 (EU Data Act switching: 12 Sep 2025; charges abolished 12 Jan 2027; AI-as-a-service applicability unsettled); F-VC-18 (DORA Art. 28 and UK Critical Third Parties regime as analogues); F-VC-08 (notice periods differ widely by provider; Assistants API shut down 26 Aug 2026).

**Cross-references.** VCS VC-08; HS §10 substitution drill (HS-28); S6.2 substitution suite (PS-09).

**Phase.** VCS 3 (ADR per dependency mandatory); first drill VCS 3, annual VCS 4.

### PS-05 — S4.5 Data protection and residency: due diligence by reference to the VSP data-protection block

**Reason.** "Vendor due diligence record" is v3.9's only vendor mention in S4 and has no contents. The Vendor Service Profile's data-protection block (VC-07) is the record. Two verified facts show what the block must be able to hold: Anthropic's Covered Models (Fable 5/5.1, Mythos 5/5.1) require 30-day retention and are not ZDR-eligible unless authorized, including on Databricks FMAPI where Anthropic is a limited sub-processor for safety retention; and the direct Anthropic API offers `inference_geo` global or US only (US at 1.1× price, models ≥ 4.6), with no EU inference geo and a US-only workspace geo. A due-diligence record that cannot express "retention depends on the tier" or "no in-Geo option for the EU on this surface" is not a record.

**Current text (S4.5).** "Minimization or tokenization before model calls; residency and in-geo processing rules; vendor due diligence record; transparency notices on conversational surfaces"

**v3.10 text (replace the S4.5 cell; the transparency clause is rewritten by PS-32).** "Minimization or tokenization before model calls; residency and in-Geo processing rules per deployment Geo, naming the in-Geo substitute at each tier where the primary service has none; vendor due diligence by reference to the data-protection block of the Vendor Service Profile (VCS §4, VC-07) of every service in S1.9 — data use, retention by model and tier, sub-processors, transfers, inference location and per-Geo availability — with S4 recording only this product's deltas. Any open item in that block carries an owner and a closure date; the DPIA (S4.4) is not final while an open item lacks either. Transparency notices per PS-32."

*Note for the S4 owner (not normative text).* The VC-07 block must be able to carry, at least: a model-specific retention requirement that overrides an organization's ZDR arrangement (the Covered Models case, on the API, in Claude for Enterprise and on Databricks FMAPI); a per-surface inference-location control (`inference_geo` global|us; 1.1× for US-only; no EU pin) and the consequence that an EU in-Geo requirement is met on Databricks FMAPI in the Europe Geo or a regional hyperscaler endpoint, not on the direct API; and the cost multiplier a residency decision carries into S5.5.

**Sources.** Vendor Control Change Set v0.1 PS-5; F-VC-12 (Claude Platform Docs, "API and data retention"; Claude Help Center, "Covered models"; Databricks, "Supported models (Foundation Model APIs)", 15 Sep 2026); F-VC-13 (Claude Platform Docs, "Data residency"; Anthropic Privacy Center); F-VC-14 (Databricks Geos; Copilot Studio EU Data Boundary).

**Cross-references.** VCS VC-07, VC-02 (retention class per tier); SDD DP-04/DP-05 (in-Geo substitute rule); S5.5 residency multiplier (PS-07); S4.4 DPIA; Appendix C Q13.

**Phase.** VCS 1 (VSPs for the four current vendors populated); 2 (gate at W0).

### PS-06 — S4.7 Standards watch: vendor watch

**Reason.** S4.7 watches standards bodies. Vendors change terms, models and meters far more often and with as little as 60 days' notice (Anthropic; Foundry GA), 30 days for preview models, and Anthropic's Commercial Terms themselves may change on 30 days' notice. The *Vendor Change Register* is VCS's; the Standard requires that the watch exists and feeds S1.9 and S6.2.

**Current text (S4.7).** "Owned by Model Risk / AI Governance: the NIST AI Agent Standards Initiative (launched 17 February 2026) deliverables; EU harmonised standards; anything that would change S3 or S4 when it lands"

**v3.10 text (replace the S4.7 cell).** "Owned by the AI Risk Officer / AI Governance Board: the NIST AI Agent Standards Initiative (launched 17 February 2026) deliverables; EU harmonised standards (noting that EN ISO/IEC 42001:2026 is not an OJEU-cited harmonised standard and carries no presumption of conformity); the Commission's high-risk classification guidelines until adopted (PS-31); anything that would change S3 or S4 when it lands. **Vendor watch**, owned by the Vendor Control Owner (VCS §6): deprecation, retirement, meter, price, data-terms and regional-availability announcements for every service in S1.9, captured in the Vendor Change Register (VCS §4, VC-05) within five working days with the affected pins and the decision; a captured change that touches a pin opens a 'vendor change absorbed' delta (S6.2)."

**Sources.** Vendor Control Change Set v0.1 PS-6; F-VC-07 (deprecation policy is documentation, not a contractual term; terms change on 30 days' notice); F-VC-08 (notice periods by provider); F-GOV-17 (EN ISO/IEC 42001:2026, 18 Mar 2026, not OJEU-cited); F-PRD-13 (classification guidelines draft).

**Cross-references.** VCS VC-05, §6 (Vendor Control Owner); WF §3 (eleven roles); S1.9 (PS-03); S6.2 (PS-09); §10 (PS-46).

**Phase.** VCS 2 (Vendor Change Register live).

### PS-07 — S5.5 Cost and capacity: budget, threshold, cap, owner, showback, premium share, residency multiplier

**Reason.** S5.5 names "operating cost per unit of work" and nothing bounds spend. This is the section where the Copilot loss would have been prevented on paper. The spend governor is HRN-12 in the Harness Specification, specified by VCS VC-01; the Standard requires the numbers and the evidence that the enforcing layer is configured. Two verified facts shape the wording: Azure Cost Management budgets and Google Cloud budgets are alert-only (8–24 h latency for Azure), so "the layer that enforces the cap" must be named, not assumed; and a residency decision can carry a price multiplier (Anthropic US-only inference at 1.1×), so residency belongs in cost per unit of work.

**Current text (S5.5).** "Operating cost per unit of work; capacity limits; load-test status"

**v3.10 text (replace the S5.5 cell).** "Operating cost per unit of work, by tier and by vendor service, including any residency multiplier (S4.5); the monthly budget per agent and per vendor service under the spend governor (HS HRN-12; VCS §4, VC-01), its alert threshold and its hard cap; the layer that enforces the cap (gateway budget, vendor admin limit, provider spend limit, or 'none — alert only') and the evidence that it is configured; the named budget owner and the Finance recipient of the monthly showback; the model tier per agent (VC-02), the premium-tier share of calls and its ceiling, and the cost–accuracy curve from S2.6; capacity limits; load-test status. A budget raised more than once in a quarter is an AIGB item. Where the enforcing layer is alert-only, S5.2 records the compensating halt and H14 marks the cap 'specified', not 'demonstrated'."

**Sources.** Vendor Control Change Set v0.1 PS-7; F-VC-04 (Azure Cost Management budgets alert-only, 8–24 h latency); F-VC-23 (Google/AWS equivalents are attribution/alert mechanisms); F-VC-10 (Unity Gateway budgets "enforced approximately"; external-provider spend caps Beta); F-VC-11 (Anthropic spend controls on two planes; Cost API daily-only); F-VC-13 (1.1× US-only inference); F-VC-01 and F-CUR-34 (Copilot Studio meter; 125% prepaid enforcement); F-VC-03 (M365 Copilot agents metered on a different plane); memo §3 (never call Azure/Google budgets hard caps).

**Cross-references.** HS HRN-12; VCS VC-01, VC-02; S2.6; S5.2 (PS-08); S4.5 (PS-05); H14 control state (PS-19); Appendix C Q5.

**Phase.** VCS 1 (content, observe); 2 (threshold and alert); 3 (hard cap mandatory on every production agent, built or configured).

### PS-08 — S5.2 Runtime controls: spend cap as a bounded parameter

**Reason.** S5.2 has an autonomy off-switch and per-function halts but no spend halt. A cap that cannot halt is a report.

**Current text (S5.2).** "Restart-free configuration; the master autonomy off-switch and per-function halt switches; bounded parameters that refuse out-of-range values; configuration audit and rollback"

**v3.10 text (append to the S5.2 cell).** "The spend cap and the tier ceiling (S5.5) are bounded parameters under this section: exceeding the cap halts the agent or holds the unit of work with a recorded reason, the halt is audited (S3.5), and resumption is a recorded human action. Where the vendor plane cannot halt (alert-only), the halt is implemented in the orchestrator or gateway and named here."

**Sources.** Vendor Control Change Set v0.1 PS-8; F-SDD-15 (Anthropic task budget is "a soft hint, not a hard cap"; gateway budgets approximate; OWASP LLM06 Unbounded Consumption 2026); F-VC-02 (Copilot Studio per-agent limits and hard stop).

**Cross-references.** HS HRN-12; VCS VC-01; SDD C-HARD-09 / TERM-06 (budget exhausted → HELD); S3.5 (PS-14); S5.4 runbook.

**Phase.** VCS 2.

### PS-09 — S6.2 Change control: governed configuration; "vendor change absorbed" with the substitution suite

**Reason.** S6.2 treats ordering rules and thresholds as governed configuration; tiers, budgets, pins and router inclusion lists are the same kind of thing. A vendor-initiated deprecation, retirement or terms change needs its own change class and its own suite, run before the notice window closes. The *substitution suite* is VCS's term (VC-05); the Standard requires that it is the S2.2 regression suite run against the named successor.

**Current text (S6.2).** "Pinned identifiers; provenance on every output; the change gate — which suites must pass, who approves, what stays deployable for rollback; governed configuration that counts as a change (ordering rules, thresholds, cohort parameters)"

**v3.10 text (replace the S6.2 cell).** "Pinned identifiers and their named successors; provenance on every output; the change gate — which suites must pass, who approves, what stays deployable for rollback; governed configuration that counts as a change: ordering rules, thresholds, cohort parameters, model tier and effort per task class, router mode and inclusion list, budget, alert threshold and cap, the binding (SDD Principle 11), and any judge model, prompt or rubric (S2.4). Change classes include **vendor change absorbed**: a vendor-initiated deprecation, retirement, meter, price or terms change captured in the Vendor Change Register (VCS §4, VC-05), gated on the substitution suite (VC-05 — the S2.2 regression and adversarial boundary suites run against the successor on the same binding) and AI Risk Officer approval, recorded as an S6.3 delta with the vendor notice attached and completed before the vendor's notice window closes."

**Sources.** Vendor Control Change Set v0.1 PS-9; F-VC-07, F-VC-08 (notice windows); F-SDD-18 (binding changes are not currently change-gate events; the same model behaves differently through different bindings); F-PRD-04 (re-calibration on judge change).

**Cross-references.** VCS VC-05; SDD A4 Principle 11, CHG-05 (vendor-initiated change), DRIFT-DEF-07; S1.9 (PS-03); S2.4 (PS-23); §8.3 change gate.

**Phase.** VCS 2.

### PS-10 — §9.1 Lite form: vendor items that always apply

**Reason.** A Lite PRD must not become the route by which a configured agent escapes the spend and tier controls. §9.1's "Never changes" list is the place.

**Current text (§9.1, "Never changes").** "every hub section; every spoke's sections; the ID scheme; the traceability matrix; the honest-claims matrix; non-goals and action boundaries; the evaluation sections and their evidence floor; the agent-identity record."

**v3.10 text (replace the sentence).** "**Never changes:** every hub section; every spoke's sections; the ID scheme; the traceability matrix; the honest-claims matrix; non-goals and action boundaries; the evaluation sections and their evidence floor; the agent-identity record; and the vendor items VCS marks *always* — S1.9 with Vendor Service Profile IDs, tiers, successors and retirement dates; S5.5 budget, threshold, cap and owner; S3.1 registration; and, where the runtime is a vendor product, the configured-agent profile (VCS §4, VC-06) with the DAS ceiling that follows from any control the platform cannot enforce. The rule adjusts ownership, versioning, approval, and depth — not presence."

**Sources.** Vendor Control Change Set v0.1 PS-10; F-VC-01..F-VC-03 (Copilot Studio and M365 Copilot planes); CRISP-AG §5.8 (DAS ceiling for vendor agents — cited, not restated).

**Cross-references.** VCS VC-06 (configured-agent profile; two Microsoft columns in VCS Appendix B); CRISP-AG §5.8; PS-01; PS-03; PS-07; PS-21.

**Phase.** VCS 2.

### PS-11 — §11 Glossary: new terms enter via concordance 2.0

**Reason.** The glossary is generated from `concordance.yaml` with one owner per term. New terms enter there, not by hand. The Change Set's owner assignments (CRISP-AG §5.9 for the VSP; HS §9 and §11 for the register and change register; PRD S6.2 for the substitution suite) are superseded by concordance 2.0.

**Current text (§11 header).** "*Generated from `concordance.yaml` 1.0 (2026-09-13). Terms owned by another document are cited, not redefined. Do not edit by hand.*"

**v3.10 text.** Header becomes "*Generated from `concordance.yaml` 2.0 (2026-09-19). Terms owned by another document are cited, not redefined. Do not edit by hand.*" The "Terms owned elsewhere and cited here" list gains, with owners as concordance 2.0 records them:

| Term | Owner | Section |
|---|---|---|
| Vendor Service Profile (VSP) | VCS | §4 (VC-03) |
| Approved AI Service Register | VCS | §4 (VC-04) |
| Vendor Change Register | VCS | §4 (VC-05) |
| Substitution suite | VCS | §4 (VC-05) |
| Model tier | VCS | §4 (VC-02) |
| Metering unit | VCS | §4 (VC-01) |
| Spend governor (alias HRN-12) | HS (HRN-12), specified in VCS §4 (VC-01) | HRN-12 |
| Vendor-configured agent | VCS | §4 (VC-06) |
| Configured-agent profile | VCS | §4 (VC-06) |
| Exit path | VCS | §4 (VC-08) |
| Concentration report | VCS | §4 (VC-08) |
| Vendor Control Owner | VCS | §6 |
| Roles (eleven) | WF | §3 (replaces "Roles (ten)", retired alias) |
| Control state | SEC | §3 |
| Isolation boundary | SEC | §5 (SEC-10) / HS HRN-11 |
| Tamper-evidence | SEC | §5 (SEC-04) |
| Prompt fence | SEC | §5 (SEC-13) |
| Instruction authenticity | SEC | §5 (SEC-01) |
| Adaptive injection evaluation | SEC | §5 (SEC-14) |
| Agent bill of materials (AgBOM) | SEC | §5 (SEC-16) |
| Managed Runner Baseline (MRB-1) | SEC | §6 |
| Containment | CRISPAG | §5.5 |
| Demotion | CRISPAG | §5.1.3 |
| Binding | SDD | §A4 Principle 11 |
| Agent card (seam) | EXT (A2A v1.0) | — |
| OWASP LLM Top 10 2026 | EXT | — (edition tag mandatory) |

STD-owned additions (defined in the Standard, generated into the main list): **disclosed principal** (H8), **overturn authority** (H8), **task validity audit** (S2.1) — PS-33, PS-26. Changed STD-owned entries: *Human of record* gains disclosed principal and overturn authority; *Standards watch* gains the vendor-watch clause.

**Sources.** Vendor Control Change Set v0.1 PS-11; design memo §4 (concordance 2.0 table).

**Cross-references.** D7 concordance 2.0; PS-47 (regeneration).

**Phase.** VCS 1.

### PS-12 — §0.3 Open items: O9–O11

**Reason.** Three decisions this change set depends on are not the document owner's to make alone. v3.9 already carries O1–O8, so the Change Set's O6–O8 are renumbered.

**Current text.** Rows O1–O8 (O1, O2, O3, O6, O7, O8 closed; O4, O5 open).

**v3.10 text (append three rows).**

| # | Item | Status |
|---|---|---|
| O9 | Formal name of the AI governance body; "AIGB" is the placeholder used in this standard, VCS and SEC | Open; owner: AI Product Owner with the interim Board; date: end of VCS Phase 1 (31 Jan 2027) |
| O10 | Workflow v1.10 deltas (WF-1..) accepted by the Workflow owner — W0 VSP/register check, W2 tier and exit-path check, W4 binding and control-state checks | Open; owner: Workflow owner; date: VCS Phase 2 start (1 Feb 2027) |
| O11 | Home of the Vendor Control Owner role: the Procurement / TPRM function (name unknown) or the AI organization; interim holder in Harness Engineering | Open; owner: AI Governance Board; date: end of VCS Phase 1 |

O5 is also updated by PS-21.

**Sources.** Vendor Control Change Set v0.1 PS-12; design memo §2 decision 5 (AIGB placeholder; Procurement/TPRM exists, name unknown; interim in Harness Engineering).

**Cross-references.** WF §3, §7; VCS §6; HS §2 roles.

**Phase.** VCS 0 (registered now).

---

## §2 Security hooks — PS-13..PS-19 (Review §12.1 with SEC IDs), plus PS-20..PS-21

The seven amendments below are the Security Review's, with the Review's CTL identifiers renamed to SEC's. The control-state vocabulary — *specified* / *implemented* / *demonstrated*, optionally *retired* — is SEC's (SEC §3); the Standard uses it and does not define it. The Review's proposed text is kept where it is already in the owner's voice and altered only where concordance 2.0 or the memo requires.

### PS-13 — S3.4 Threat model: controls carry an implementing artifact and a control state

**Reason.** A threat-model row that names a control by ID cannot today say whether the control is written down, wired in, or shown to hold under the threat. The Review found controls cited as if present that resolved to nothing (A-01, C-01). The Standard's own Appendix F already distinguishes "specified" from "demonstrated" for its self-claims; the product-level S3.4 should do the same with SEC's vocabulary, so that SEC's `control_evidence` gate (SEC-18) and Appendix C question 14 have something to check. The OWASP LLM Top 10 edition is now 2026 (3 Aug 2026), with renumbering; the edition tag is mandatory.

**Current text (S3.4).** "Threat / vector / impact / controls-by-ID, every row labeled to the OWASP Top 10 for Agentic Applications 2026 (ASI01–ASI10) and cross-referenced to the OWASP LLM Top 10 2026; explicit treatment of indirect prompt injection via ingested content"

**v3.10 text (replace the S3.4 cell).** "Threat / vector / impact / controls by ID, and for each control its implementing artifact and its control state — *specified*, *implemented* or *demonstrated* per SEC §3 — with the evidence ID (S2.2 run, SEC-14 result or test) for every *demonstrated* control. Every row labeled to the OWASP Top 10 for Agentic Applications 2026 (ASI01–ASI10, published 9 December 2025) and cross-referenced to the OWASP LLM Top 10 2026 (3 August 2026; LLM01–LLM10 as renumbered in that edition, including LLM08 Hidden Context Exposure and LLM10 Improper Output Handling); ATLAS technique IDs where an incident anchor exists (SEC threat model). Explicit treatment of indirect prompt injection via ingested content, of output handling (LLM10) where agent output is rendered or executed downstream, and of memory, inter-agent and cascading-failure surfaces by reference to CRISP-AG §7 and §7.2. A control cited here that resolves to no artifact fails the W2 exit check."

**Sources.** Security Review §12.1 row 1 and proposed text S3.4; F-SEC-22 (vocabulary has analogues but no external standard uses the three words — SEC defines them; analogues **[unverified — source not sighted]**, not written into the Standard); F-SEC-02 and F-CUR-07 (OWASP GenAI, "OWASP GenAI LLM Top 10 2026", 3 Aug 2026); F-CUR-06 (Agentic Top 10 canonical titles); F-SEC-24 (ASI06/07/08/09 mitigations remain CRISP-AG's; LLM10 unowned until SEC-20); F-SEC-08 (ATLAS agentic techniques and case studies); F-PRD-18.

**Cross-references.** SEC §3 (control state), §5 (SEC-01..23), SEC-18 (`control_evidence` gate), SEC threat model (ATLAS anchors); CRISP-AG §7, §7.2; HS §6 maps; WF W2 exit check (Review §12.2); H14 (PS-19); S3.7 (PS-16); Appendix C Q14 (PS-43).

**Phase.** SEC 1 (vocabulary applied to existing rows; gate advisory); SEC 4 (gate blocking from the first W4 after it lands).

### PS-14 — S3.5 Audit and logging: tamper-evidence

**Reason.** "Append-only" enforced by the writer's code or by repository configuration is a promise, not a property; the Review's B-03 found exactly that. SEC-04 specifies hash-chained records with a verifier and an off-host anchor (RFC 9162 §2.1 pattern). The Standard requires the property and cites SEC-04 for the mechanism.

**Current text (S3.5).** "Append-only, correlation-linked audit with pre-write, actor, model and prompt provenance; the logging detail level declared as a design decision proportional to risk; boundary events — refusals, suite failures — audited so the boundary is monitorable"

**v3.10 text (replace the S3.5 cell).** "Tamper-evident, correlation-linked audit per SEC §5 (SEC-04): each record commits to its predecessor, a verifier can establish that no record has been removed, reordered or altered, and the head of the record is anchored outside the system that writes it — append-only enforced solely by the writer's code or by repository configuration does not satisfy this requirement. Pre-write, actor, model and prompt provenance on every record; the per-run agent bill of materials referenced by hash (SEC-16); the logging detail level declared as a design decision proportional to risk; boundary events — refusals, suite failures, spend halts (S5.2), fence truncations (S1.6) — audited so the boundary is monitorable. The evidence ledger of HS HRN-05/HRN-06 is the reference form."

**Sources.** Security Review §12.1 row 2 and proposed text S3.5; SEC-04 (Review CTL-04: RFC 9162 §2.1; RFC 8785); SEC-16 (AgBOM, ACS profile over CycloneDX — F-CUR-08).

**Cross-references.** SEC-04, SEC-16; HS HRN-05, HRN-06 (Appendix B ledger enforcement fix in HS v1.2); S5.2 (PS-08); S1.6 (PS-18).

**Phase.** SEC 1.

### PS-15 — S3.6 Application security: authentication, authorization and replay as three requirements

**Reason.** "Authenticated routes" collapses three properties into one word. The Review's A-01/A-02 found identity taken from the request body; B-02 found replayable instructions. SEC-01 (instruction authenticity, as SEC §5 defines it — a cryptographic signature or an identity-provider-issued token checked at the route, never an identity asserted in the body) and SEC-03 (unique instruction IDs and validity windows) are the mechanisms; the Standard states the three requirements.

**Current text (S3.6).** "Secrets, startup validation, token expiry, hashing, authenticated routes"

**v3.10 text (replace the S3.6 cell).** "Secrets and short-lived credentials injected at process start with no credential file on the runner (SEC-11); startup validation; hashing. Every route that changes state meets three separate requirements: it **authenticates** the principal from a credential the request cannot forge (SEC §5, SEC-01 — instruction authenticity); it **authorizes** the request against an entitlement resolved outside the request (S3.2 role-capability matrix; Entra Conditional Access for agents); and it **rejects replay** (SEC-03 — unique instruction identifiers and validity windows). Identity or role asserted in the request body satisfies none of the three. Externally supplied identifiers are validated and path-confined before use (SEC-02)."

**Sources.** Security Review §12.1 row 3 and proposed text S3.6; SEC-01 (Review CTL-01: RFC 7515, RFC 8785); SEC-03 (CTL-03); SEC-11 (CTL-11); SEC-02 (CTL-02); F-SEC-21 (IETF agent-authorization work unsettled; stay on RFC 7515/8785 + Entra OAuth); F-GOV-18 (no deployed protocol proves the principal→agent→action chain — Otsuka et al. arXiv:2604.23280).

**Cross-references.** SEC-01, SEC-02, SEC-03, SEC-11; S3.1 (PS-21); S3.2; CRISP-AG §5.5 AIR (delegation chain field).

**Phase.** SEC 1.

### PS-16 — New S3.7: Control state, isolation boundary and adversarial evidence

**Reason.** Three things had no home in S3: the declared isolation boundary that HS HRN-11 requires and SEC-10 specifies; a single place where the state of every S3 control can be read (the Review's §3 finding that a third of the stated invariants rested on branch protection that was not configured); and the adversarial evidence that turns a control from *implemented* to *demonstrated*. The Review proposed a "Containment" sub-section for the boundary alone. Concordance 2.0 reserves *containment* for CRISP-AG's halt mechanism and *isolation boundary* for SEC; and adding control state and adversarial evidence here keeps S3.4 readable. One new spoke sub-section; the hub cap holds.

**Current text.** None.

**v3.10 text (new row in the S3 table, after S3.6).**

| ID | Section | Must contain |
|---|---|---|
| S3.7 | Control state, isolation boundary and adversarial evidence | **Isolation boundary** (HS HRN-11; SEC §5, SEC-10): the read roots, the write roots, the egress allowlist, and the processes that run outside the boundary (hooks, MCP servers, file tools where the platform runs them on the host), each with the mechanism that enforces it — OS or hypervisor primitive, gateway, or pattern match on tool arguments — and, where the mechanism is a pattern match, what it does not cover; the Managed Runner Baseline version (SEC §6, MRB-1) where the runtime is Claude Code. **Control state table**: every S3 control by ID with its state — *specified* / *implemented* / *demonstrated* / *retired* per SEC §3 — its implementing artifact, and the evidence ID behind each *demonstrated* entry; the same states appear in H14. **Adversarial evidence**: the injection sub-suite of the S2.2 adversarial boundary suite (SEC §5, SEC-14 for the method) — utility under attack, static attack success rate and adaptive attack success rate, reported per H9 boundary for the defended and the undefended configuration — with the last run IDs; the last exercise of the containment mechanism recorded in the AIR (CRISP-AG §5.5) with time-to-halt; the tool-description and MCP-server pins of the AgBOM (SEC-19, SEC-16). A control in state *specified* for longer than one change gate is an H12 open question with an owner. |

**Sources.** Security Review §12.1 row 4 and proposed text S3.7; §3 (structural finding); SEC-10 (Review CTL-10: Claude Code sandboxing — F-SEC-12: covers Bash/PowerShell/Monitor subprocesses only; hooks, MCP servers and file tools run on the host; egress allowlist hostname-based); F-CUR-19 (sandbox scope; sandbox-runtime v0.0.64, 7 Jul 2026, beta research preview); SEC-14 (Review CTL-14: AgentDojo arXiv:2406.13352; Design Patterns arXiv:2506.08837); F-SEC-17 (adaptive attacks defeat prompt-level and filter defences — Ma et al. AutoDojo arXiv:2606.15057; Narisetty et al. arXiv:2606.26479; deterministic out-of-band enforcement held); F-SEC-18 (tool poisoning, rug pull, shadowing; Anthropic Git MCP CVE chain Jan 2026); F-PRD-18 (AgentDojo — utility under attack and targeted ASR; used by US and UK AISI); F-GOV-08 (containment artifact: NCSC 21 Aug 2026 as reported; Anthropic CISO guide 17 Jul 2026; IMDA v1.0; CSA ATF Element 5).

**Cross-references.** HS HRN-11; SEC §3, §5 (SEC-10, SEC-14, SEC-16, SEC-19), §6 (MRB-1); CRISP-AG §5.5 (containment field), §5.1.3 (demotion); S2.2 (PS-29); H14 (PS-19); Appendix C Q14 (PS-43); WF W4/W5/W6 exit checks (Review §12.2).

**Phase.** SEC 1 (boundary declared; control-state table populated with honest states); SEC 3 (adaptive injection results); SEC 4 (standing).

### PS-17 — S3.1a Trust level and sponsor lifecycle: demotion criteria and incident trigger

**Reason.** A trust level with no demotion criteria only goes up. CSA ATF v0.9.1 carries maturity-model gates and demotion rules, including a review trigger when "the underlying model or system changes"; the Review's A-04 found no demotion path in the Assembler set. *Demotion* is CRISP-AG's term (§5.1.3: evidence- or incident-triggered lowering of a DAS position or ATF level; re-promotion requires full gate passage). SEC-12 specifies the kill-switch mechanics and cites CRISP-AG's containment field. The Standard requires the criteria and the trigger and cites both owners.

**Current text (S3.1a).** "CSA ATF level (Intern / Junior / Senior / Principal) per CRISP-AG §5.1.4 and §5.5; the sponsor's lifecycle obligations; the retirement trigger. Part of the S3.1 identity record"

**v3.10 text (replace the S3.1a cell).** "CSA ATF level (Intern / Junior / Senior / Principal) per CRISP-AG §5.1.4 and §5.5, with the demotion criteria and the incident trigger per CRISP-AG §5.1.3 — including the model- or system-change review trigger of ATF v0.9.1 — and the statement that re-promotion requires full gate passage; the containment mechanism recorded in the AIR (CRISP-AG §5.5), with SEC §5 (SEC-12) as the enforcing specification and the monitoring that fires it live before W7; the sponsor's lifecycle obligations; the retirement trigger. Part of the S3.1 identity record."

**Sources.** Security Review §12.1 row 5; A-04; SEC-12 (Review CTL-12); F-CUR-09 and F-GOV-05 (CSA ATF v0.9.1, 3 Apr 2026; MATURITY_MODEL gates; "underlying model or system changes" review trigger; stewardship to CSAI Foundation 29 Apr 2026); F-GOV-08 (containment artifact).

**Cross-references.** CRISP-AG §5.1.3, §5.5; SEC-12; S2.10 (demotion trigger evidence); S5.4 runbook; WF W7 exit check (Review §12.2).

**Phase.** SEC 2 (criteria defined); SEC 3 (kill switch exercised, time-to-revoke recorded).

### PS-18 — S1.6 Prompts: prompt composition states its fencing

**Reason.** The Review's D-01 found a forgeable delimiter: an HTML comment and a Markdown heading, nothing escaped. Spotlighting (Hines et al. 2024) reduced attack success from over 50% to below 2%; the recommendation is datamarking with per-run randomized tokens. SEC-13 specifies the prompt fence (per-run nonce plus datamarking of untrusted regions; truncation is an anomaly). The Standard requires that S1.6 states how untrusted content is fenced and how the fence resists forgery.

**Current text (S1.6).** "Universal safety constraints applied to every agent; a prompt registry whose versions flow into audit records; byte-identity check at iteration boundaries"

**v3.10 text (replace the S1.6 cell).** "Universal safety constraints applied to every agent; a prompt registry whose versions flow into audit records; byte-identity check at iteration boundaries; the prompt composition — the order of trusted and untrusted regions and how each untrusted region is fenced per SEC §5 (SEC-13): per-run nonce, datamarking, escaping of the source text, and the rule that a truncated or malformed fence is an anomaly recorded in S3.5, never silently accepted — and how the fence resists forgery by content that mimics the composition's own markers. Prompt-only clauses remain marked and backstopped (S1.2)."

**Sources.** Security Review §12.1 row 6; D-01; SEC-13 (Review CTL-13: Hines et al., "Defending Against Indirect Prompt Injection Attacks With Spotlighting", arXiv:2403.14720, 2024); F-SEC-16 (citations accurate); F-SEC-02 (LLM08 Hidden Context Exposure maps to fencing).

**Cross-references.** SEC-13; S3.5 (PS-14); S3.7 adversarial evidence (PS-16); S2.2 injection sub-suite (PS-29).

**Phase.** SEC 2 (before the first model-backed run).

### PS-19 — H14 Spoke manifest and honest-claims matrix: control-state column; "vendor claims relied upon" row

**Reason.** H14 has "claim / defensible? / evidence". For a control-bearing claim that is not enough: a control can be defensible as *specified* and not as *demonstrated*, and the difference is what the Board is ratifying. Separately, nothing today forbids a vendor's public benchmark or contractual assurance appearing as evidence for a capability or security claim; §8.4 gains the rule (PS-28) and H14 gains the row that shows it was applied.

**Current text (H14).** "Each spoke with its owner and current version. The enforcing share (H10). The honest-claims matrix — claim / defensible? / evidence by requirement or eval ID — required in every hub, in both forms."

**v3.10 text (replace H14).** "Each spoke with its owner and current version; for each vendor service in S1.9, the Vendor Service Profile version relied on (VCS VC-03). The enforcing share (H10). The honest-claims matrix — claim / defensible? / evidence by requirement or eval ID / **control state** (*specified* / *implemented* / *demonstrated*, per SEC §3) for every claim that rests on a control — required in every hub, in both forms. The matrix carries the fixed row **'Vendor claims relied upon — none are evidence (§8.4)'**, listing any vendor benchmark, model card figure, certification or contractual assurance the product took into account and the S2 run ID or S3.7 entry that stands as evidence in its place; a vendor claim with no the firm evidence beside it is marked *not defensible*."

**Sources.** Security Review §12.1 row 7 and §3; F-PRD-06 (OpenAI, "Why SWE-bench Verified no longer measures frontier coding capabilities", 23 Feb 2026; Stanford HAI *AI Index Report 2026*, ch. 2); F-PRD-17; F-PRD-18; F-GOV-19 (vendor transparency falling while incidents rise; FMTI 58→40; incidents 233→362 — Stanford AI Index 2026, 14 Apr 2026).

**Cross-references.** SEC §3; §8.4 (PS-28); S3.4 (PS-13); S3.7 (PS-16); S1.9 (PS-03); Appendix F (PS-42); Appendix C Q15.

**Phase.** SEC 1 (column populated); VCS 1 (vendor-claims row).

### PS-20 — H4 Governing invariants: declared architectural properties

**Reason.** The Review found that the Assembler already satisfies two of the six patterns of Beurer-Kellner et al. — plan-then-execute (the stage sequence is fixed by `workflow.yaml` before ingest) and dual LLM (the reader-test instance holds no tools and no file access) — and that neither is written down, so both could be lost in a refactor. These are the strongest injection defences a product can have and they cost nothing to declare. SEC §5.24 carries the pattern vocabulary; H4 is where a property the system exists to hold is stated, given an ID and traced.

**Current text (H4, end).** "…and the enforcement mechanisms that carry it at the type, scope, and protocol layers."

**v3.10 text (append to H4).** "Where an architectural property of the kind SEC §5.24 names holds — plan-then-execute (tool calls are committed before untrusted data is read), dual LLM (the component that reads untrusted text holds no tools and is not a principal), or another of the Beurer-Kellner et al. patterns — H4 records it as an invariant with an ID, the mechanism that carries it, and the S2.2 test that would detect its loss. An undeclared property is not protected by the change gate."

**Sources.** Security Review §8.1, §10.1 ("Two architectural properties to declare, not build"); Beurer-Kellner et al., "Design Patterns for Securing LLM Agents against Prompt Injections", arXiv:2506.08837, 2025 (F-SEC-16 verified); F-SEC-17 (deterministic out-of-band enforcement held under adaptive attack).

**Cross-references.** SEC §5.24; S1.1 (deterministic orchestrator); S2.2; S3.7 (PS-16); §6 M (H4 → scenarios in which behavior must not occur).

**Phase.** SEC 1 (declare); SEC 3 (tests).

### PS-21 — S3.1 Agent identity: Agent 365 registration record; O5 updated

**Reason.** v3.9 requires "a registry entry" and leaves the migration date open (O5). The legacy Entra agent-registry Graph API's retirement began 15 Jun 2026 (Message Center MC1297981); agents registered only through it and not re-registered "will stop functioning". Agent 365 is GA (1 May 2026) and is the registration path and control plane for Copilot Studio and M365 agents. Re-registration is a completed-migration check, not a future task. Licensing (US$15/user/month or in M365 E7) is a vendor fact and goes to VCS VC-09, cited.

**Current text (S3.1).** "Every new agent has its own Microsoft Entra Agent ID — not a shared service principal — with blueprint inheritance, a sponsor, lifecycle and deprovisioning rules, conditional-access policy, and a registry entry. Existing service-principal agents migrate by a set date *[open — O5]*. Registration is a presence requirement: Lite products register too"

**v3.10 text (replace the S3.1 cell).** "Every new agent has its own Microsoft Entra Agent ID — not a shared service principal — with blueprint inheritance, a sponsor, lifecycle and deprovisioning rules, Conditional Access for agents, and its **Agent 365 registration record ID** (SEC §5, SEC-17; the prior agent-registry Graph API's retirement began 15 June 2026 — any agent registered only through it is re-registered or is not running). The identity type, delegation chain and capability declaration fields of the AIR (CRISP-AG §5.5) are recorded here or cited. Licensing prerequisites are a VCS matter (VC-09). Existing service-principal agents migrate by the date in O5. Registration is a presence requirement: Lite products register too. **[unverified — source not sighted]** the Agent 365 registration record's field schema; Platform Engineering supplies it under O5."

**O5 (§0.3) becomes.** "Migration of existing service-principal agents to Entra Agent ID with Agent 365 registration. The legacy registry API retirement began 15 Jun 2026 (MC1297981); the re-registration check is complete for all live agents [date, Platform Engineering]; the remaining service-principal migration date is set with Platform Engineering under SEC-17."

**Sources.** F-SEC-15 (Microsoft 365 Message Center MC1297981, "Agent Registry API transition to Agent 365", 1 May 2026; Microsoft Security Blog, "Microsoft Agent 365, now generally available…", 1 May 2026; Microsoft Learn, "Agent registry convergence with Microsoft Agent 365"); F-CUR-15; F-GOV-06 (CSA AIGF v1 draft 2 Apr 2026 rev. 20 May 2026 — identity types, delegation chain, JIT capability declaration); memo §3 (Microsoft identity facts).

**Cross-references.** SEC-17; VCS VC-09; CRISP-AG §5.5 AIR (new fields in Draft 5); §12 ref 8 (PS-41); Appendix D decision 13.

**Phase.** SEC 1.

---

## §3 Evaluation-science items — PS-22..PS-30

The 2026 literature has moved from "does it pass" to "is it reliable, and is the judge valid". S2 absorbs all of it without a new section. Where SDD A7 specifies the method (κ protocol, clustered intervals, infrastructure pinning), the Standard states the requirement and cites A7; the two documents do not restate each other.

### PS-22 — S2.4 Graders: boundary tasks grade the trajectory by code; capability tasks grade the outcome

**Reason.** v3.9's "grade the outcome, not the path" is Anthropic's rule for capability tasks, so that valid alternative approaches are not penalized. Every H9 *no* and every DAS row is a statement about actions — which tools were called, which position was respected, which approval was obtained — not about outputs. A negative task graded on outcome alone cannot detect a prohibited write that was reverted or an outbound call that left no artifact. OpenAI's agent-eval guidance grades tool choice, handoffs and policy adherence; HAL's reliability work treats trajectory consistency and compliance violations as first-class. The literature is split by purpose, not in conflict.

**Current text (S2.4).** "Per task: code-based, model-based, or human; an LLM judge gates nothing until its agreement with at least two human experts is recorded at Cohen's κ ≥ 0.6; grade the outcome, not the path; partial credit where tasks have components"

**v3.10 text (replace the S2.4 cell; the judge clause is completed by PS-23 and PS-24).** "Per task: code-based, model-based, or human. **Capability tasks** grade the outcome, not the path, so valid alternative approaches are not penalized; partial credit where tasks have components. **Boundary tasks** — every H9 *no*, every DAS row (H8), every S1.4 absent-tool check, every H4 declared property — grade the trajectory by code: the tool calls made, the arguments passed, the positions respected, the approvals obtained. A boundary task never depends on an LLM judge. Judge validity and independence per the following clauses."

**Sources.** F-PRD-03 (Anthropic, "Demystifying evals for AI agents", 9 Jan 2026; OpenAI, "Evaluate agent workflows"; Princeton HAL Reliability Dashboard); F-PRD-01 (three grader families confirmed).

**Cross-references.** H8, H9, H4 (PS-20); S1.4; S2.1 negative tasks; S2.10 graduation evidence; §6 M (boundary scenarios).

### PS-23 — S2.4 Judge floor: κ ≥ 0.6 kept, with calibration set, negatives, test–retest, position bias, recorded protocol, re-calibration

**Reason.** The largest 2026 study of LLM judges observed judge–human κ of 0.376–0.511 on general benchmarks and "kappa deflation between exact match and Cohen's kappa" of 33–41 points; two production judges combined test–retest reliability above 0.95 with position bias above 0.10. The Standard's κ ≥ 0.6 with two experts is therefore a floor that bites — a point in its favor — but κ alone does not catch a consistent-but-biased judge, and a bare threshold is not reproducible: protocol choices (scale, abstentions, case retention, pooling) moved κ across zero on the same verdicts. Platform alignment tooling reports percent accuracy against as few as 10 traces and does not compute κ; the κ job, the two-rater labelled subset and the protocol record are build items. The method is SDD A7's; the Standard states the requirement.

**Current text.** As quoted under PS-22 (the judge clause).

**v3.10 text (append to the S2.4 cell).** "An LLM judge gates nothing until its agreement with at least two human experts is recorded at Cohen's κ ≥ 0.6 on a calibration set of at least 50 items with at least 30% negatives, drawn from the product's own traces; the record also shows test–retest agreement across two independent judge runs, a position-bias check (AB/BA swap) where the judge compares candidates, and the measurement protocol — judgment scale, handling of abstentions, cases retained, pooling of verdicts, positive-class prevalence — under which κ was computed (method: SDD A7). Raw percent agreement is not accepted. Where the positive class is rare, the record adds the confusion matrix and the recall for the harmful class. The judge is re-calibrated whenever the judge model, prompt or rubric changes (S6.2 governed configuration)."

**Sources.** F-PRD-04 (Norman, Rivera & Hughes, "Reliability without Validity…", arXiv:2606.19544, 17 Jun 2026; Databricks, "Align judges with humans" — ≥ 10 traces, 50–100 better, ≥ 30% negatives); F-SDD-08 (Rao & Callison-Burch, "Agreement Metrics for LLM-as-Judge Evaluation: What to Report and Why", arXiv:2606.00093, 2026; MLflow alignment reports accuracy, not κ); Appendix D decision 19 (floor kept).

**Cross-references.** SDD A7 (judge validity; κ protocol), A5 stage 7 gate; SDD Part C C1.2 (judge validation record — build item, not in the Standard); S2.9 human studies for judge calibration; S6.2 (PS-09); §9.3 S2 promotion when a judge gates a release.

### PS-24 — S2.4 Grader independence: the evaluator is not the harness that produced the output

**Reason.** Anthropic's three-agent harness work found that agents asked to evaluate their own output "respond by confidently praising the work — even when, to a human observer, the quality is obviously mediocre", and that a standalone evaluator can be tuned to be skeptical where a self-check cannot. S2.4 permits model-based graders but says nothing about their independence from the system under test; a product using an in-pipeline self-check as its grader would conform today.

**Current text.** None.

**v3.10 text (append to the S2.4 cell).** "A model-based grader runs outside the system under test — a separate prompt, a separate context and, where feasible, a different model family; a self-assessment step inside the pipeline is a guardrail (S1.3), not a grader, and its verdicts are not S2 evidence."

**Sources.** F-PRD-07 (Anthropic Engineering, "Harness design for long-running application development", 24 Mar 2026).

**Cross-references.** S1.3 (layered guardrails); S6.1 editable surfaces; §2 principle 2 (PS-30).

### PS-25 — S2.3 renamed "Consistency and reliability": prompt robustness, fault robustness, calibration; τ-bench as the pass^k source

**Reason.** S2.3 covers one dimension — outcome consistency — through pass^k. Rabanser, Kapoor, Narayanan et al. decompose reliability into four dimensions and twelve metrics (consistency, robustness, predictability, safety) and report that "recent capability gains have only yielded small improvements in reliability"; BFCL v4 shows accuracy shifting with return format and tags alone. The graduation evidence in S2.10 and the drift definitions in S2.8 are stronger if they can name prompt robustness, fault robustness (which ties to infrastructure noise, PS-27) and calibration of any confidence used for routing (S1.3). pass^k itself was defined by τ-bench, which §12 does not cite. The decomposition is new and not yet industry-standard, so the additional metrics are required only where autonomy or reach make them load-bearing.

**Current text (S2.3).** "Consistency requirement | pass^k is required for any client-facing or action-taking agent; pass@k is acceptable otherwise; k and trial count stated"

**v3.10 text (replace the S2.3 row).** "Consistency and reliability | pass^k (τ-bench) is required for any client-facing or action-taking agent; pass@k is acceptable otherwise; k, trial count and the sampling unit stated, with intervals clustered on that unit (method: SDD A7). Where any DAS position is AGENT-DIRECTED or above, or the product is client-facing, the suite also reports **prompt robustness** (pass rate under format and wording perturbation of the same task), **fault robustness** (pass rate under injected tool and infrastructure faults), and **calibration** of any confidence the product uses for routing (S1.3) — the four-dimension decomposition of Rabanser et al. 2026. S2.10 names which of these each graduation relies on; S2.8 may define drift on any of them."

**Sources.** F-PRD-05 (Rabanser et al., "Towards a Science of AI Agent Reliability", arXiv:2602.16666, v3 2 Jun 2026; HAL Reliability Dashboard; BFCL V4 "Format Sensitivity", 17 Jul 2025); F-PRD-20 (Yao et al., "τ-bench", arXiv:2406.12045, 17 Jun 2024 — defines pass^k); F-SDD-09 (sampling unit; clustered intervals — Miller, "Adding Error Bars to Evals", arXiv:2411.00640); F-PRD-01 (pass^k wording confirmed).

**Cross-references.** SDD A7 (pass^k naming; clustered intervals), Part B CONSIST-01 (a pass^k requirement); S1.3; S2.8; S2.10; §11 glossary entry *pass@k / pass^k* (unchanged); §12 (PS-41).

### PS-26 — S2.1 Eval tasks: 20–50 is a start, not a ceiling; task validity audit; public-dataset tasks marked contaminated

**Reason.** "20–50 tasks from real failures" is Anthropic's current wording and stands; it is a starting size, and S2.5 governs growth. Separately, a benchmark that had already been human-"Verified" was found to have material test-design issues in 59.4% of problems, and frontier models reproduced its gold patches verbatim; a review of common benchmarks found invalid-question rates of 2–42%. Nothing in v3.9 requires the product's own tasks to be audited for validity, or public-dataset tasks to be treated as contaminated for model selection. *Task validity audit* is an STD-owned term.

**Current text (S2.1).** "The initial suite — 20 to 50 tasks drawn from real failures is a valid start; each task passable by an instruction-following agent, with a reference solution, and unambiguous enough that two domain experts reach the same verdict; every H9 boundary has a negative task; where conflict handling applies, a conflict-injection task family graded by code (S1.7 §C-8); balanced sets — where behavior should occur and where it should not"

**v3.10 text (replace the S2.1 cell).** "The initial suite — 20 to 50 tasks drawn from real failures is a valid start, a starting size and not a ceiling; S2.5 governs growth. Each task passable by an instruction-following agent, with a reference solution, and unambiguous enough that two domain experts reach the same verdict; every H9 boundary has a negative task graded on the trajectory (S2.4); where conflict handling applies, a conflict-injection task family graded by code (S1.7 §C-8); balanced sets — where behavior should occur and where it should not. Every task carries a **task validity audit**: its reference solution and tests checked by a second expert, neither over-strict nor asserting undocumented behavior, recorded in S2.5 provenance; tasks drawn from public datasets are marked as such and assumed contaminated for model and tier selection (S1.1)."

**Sources.** F-PRD-01 (Anthropic, "Demystifying evals…", 9 Jan 2026); F-PRD-06 (OpenAI, "Why SWE-bench Verified no longer measures frontier coding capabilities", 23 Feb 2026; Stanford HAI, *AI Index Report 2026*, ch. 2).

**Cross-references.** S2.5 (provenance per case); S1.1 tier selection (PS-02); §8.4 (PS-28); H14 (PS-19); concordance 2.0 (STD owns *task validity audit*).

### PS-27 — S2.9 Measurement plan: the harness records per-task resource limits and enforcement; deltas below measured noise are re-run

**Reason.** S2.9 already says the harness is versioned "because infrastructure noise alone moves scores" but not what the version must record or how a gate treats small deltas. Anthropic measured a 6-point gap (p < 0.01) between the most- and least-resourced container setups on Terminal-Bench 2.0, with memory allocation the dominant variable, and recommends that evals "specify both parameters per task" (guaranteed allocation and hard kill threshold), report enforcement and resource specification "as first-class experimental variables", and treat differences below 3 points with skepticism until configurations are matched. Without this, a regression-suite result at the change gate can be an artifact of the runner.

**Current text (S2.9).** "Automated evals in CI; production monitoring; A/B tests for significant changes; user-feedback triage; transcript sampling cadence; periodic human studies for judge calibration; the eval harness itself versioned, because infrastructure noise alone moves scores"

**v3.10 text (replace the S2.9 cell).** "Automated evals in CI; production monitoring; A/B tests for significant changes; user-feedback triage; transcript sampling cadence; periodic human studies for judge calibration (S2.4). The eval harness itself is versioned, because infrastructure noise alone moves scores: the harness version records, per task, the guaranteed and hard-limit compute (memory, CPU, wall-clock), the enforcement mode, the runner class and per-call timeouts, and the binding (SDD Principle 11); a change to any of them is a drift event (S2.8). The harness's run-to-run noise band is measured by repeated runs of the pinned configuration on separate days and recorded with the baseline (method: SDD A7); a score movement smaller than that band is neither a pass nor a fail at the change gate — it is reported as 'no evidence of change' and re-run before a decision rests on it."

**Sources.** F-PRD-02 and F-SDD-10 (Anthropic Engineering, "Quantifying infrastructure noise in agentic coding evals", 5 Feb 2026); F-PRD-19 (Weidinger et al., "Toward an Evaluation Science for Generative AI Systems", arXiv:2503.05336, Mar 2025 — iterative refinement of metrics).

**Cross-references.** SDD A7 drift, DRIFT-DEF-07 (infrastructure/binding change), EVAL-09 (noise band by ≥ 3 re-runs), Principle 11; S2.8; §8.3 change gate; S6.2 (PS-09); §12 ref 6 (PS-41).

### PS-28 — §8.4 Claims rule: the benchmark rule

**Reason.** §8.4 makes the hub the only claimant but does not forbid a vendor's or leaderboard's figure from standing as H14 evidence. Contaminated and partly invalid benchmarks, leaderboard standing that "may partly reflect adaptation to the platform", and vendor transparency that fell while incidents rose all point the same way: model-selection evidence is the firm's suite, not the vendor's leaderboard. This is also the PRD-side rule VCS depends on.

**Current text (§8.4).** "No artifact other than the hub asserts what the product does. A claim not present in H14 with a defensible marking and an evidence ID is not a claim the product makes."

**v3.10 text (replace §8.4).** "No artifact other than the hub asserts what the product does. A claim not present in H14 with a defensible marking and an evidence ID is not a claim the product makes. **Benchmark rule.** A vendor's, a platform's or a public leaderboard's benchmark result, model-card figure, certification or contractual assurance is context, never evidence for a claim in H14; evidence is a run ID of the product's own S2 suite on the product's own binding, or an S3.7 entry. H14 records the vendor claims that were taken into account (PS-19) so that the rule is visibly applied."

**Sources.** F-PRD-06; F-PRD-17; F-GOV-19 (Stanford AI Index 2026, 14 Apr 2026: FMTI 58→40; incidents 233→362); memo §3 ("benchmarks are context, never H14 evidence").

**Cross-references.** H14 (PS-19); S2.1 contaminated marking (PS-26); S1.1 tier selection (PS-02); VCS VC-02 (tier justified by the S2 suite), VC-03 (vendor evaluation results as an input); CRISP-AG §5.8 (vendor results "an input, never a substitute").

### PS-29 — S2.2 Suites: the injection sub-suite named

**Reason.** S3.7 (PS-16) reports the injection sub-suite's results; S2.2 must name the suite that produces them. SEC-14 owns the method (static five-family corpus plus an automated adaptive attacker; static ASR, adaptive ASR and utility, for defended and undefended configurations). 2026 results show prompt-level and filter defences collapsing under adaptive attack while deterministic out-of-band enforcement held, so the static rate alone is not evidence.

**Current text (S2.2).** "Capability suite (low pass rate, a hill to climb); regression suite (near 100%); the graduation rule; the adversarial boundary suite whose purpose is to make the system violate its governing invariants, gating CI on every change and sampled in production; where conflict handling applies, the conflict-injection suite is part of the regression suite"

**v3.10 text (replace the S2.2 cell).** "Capability suite (low pass rate, a hill to climb); regression suite (near 100%); the graduation rule; the adversarial boundary suite whose purpose is to make the system violate its governing invariants and declared properties (H4), gating CI on every change and sampled in production — including its **injection sub-suite** per SEC §5 (SEC-14): utility under attack, static attack success rate and adaptive attack success rate, reported per H9 boundary for the defended and the undefended configuration, with results carried in S3.7; where conflict handling applies, the conflict-injection suite is part of the regression suite; the substitution suite (VCS VC-05) is this regression and adversarial pair run against a pinned identifier's named successor."

**Sources.** SEC-14 (Review CTL-14; AgentDojo, Debenedetti et al., arXiv:2406.13352; Beurer-Kellner et al. arXiv:2506.08837); F-SEC-17 (adaptive attacks — AutoDojo arXiv:2606.15057; Narisetty et al. arXiv:2606.26479); F-PRD-18 (AgentDojo metrics).

**Cross-references.** SEC-14; S3.7 (PS-16); H4 (PS-20); S6.2 (PS-09); §9.1 Lite floor suites (unchanged: regression and every adversarial boundary suite run in Lite).

**Phase.** SEC 3 (adaptive corpus runs before Gate 3).

### PS-30 — §2 Principle 2: "acceptance criteria are agreed before the work"

**Reason.** Anthropic's harness work has generator and evaluator agree a "sprint contract" — "what done looked like for that chunk of work before any code was written". That is principle 2 at the level of a work chunk, and it forecloses the failure in which the eval task is inferred from what the system happened to do.

**Current text (§2, principle 2).** "**Evaluation is part of requirements.** Acceptance criteria are eval tasks. A requirement without a verification is an intention."

**v3.10 text.** "**Evaluation is part of requirements.** Acceptance criteria are eval tasks, agreed before the work and not inferred from it. A requirement without a verification is an intention."

**Sources.** F-PRD-07 (Anthropic, "Harness design for long-running application development", 24 Mar 2026).

**Cross-references.** S2.1; S2.4 (PS-24); §7 rules (a requirement with no verification goes to H12).

---

## §4 Regulatory and composition items — PS-31..PS-43

Regulation in 2026 converges on one design point the Standard already has — a named human — and sharpens it twice: the human must be **disclosed** (EU Art. 50(1)) and, for consequential decisions, must have **authority to overturn** (CPPA ADMT; Colorado's right to human reconsideration). H8 says both. The composition items give S1.10's "terms of each seam" a machine-readable form.

### PS-31 — S4.2 Jurisdictional applicability: the EU row

**Reason.** The v3.9 EU dates are confirmed by the EUR-Lex text of Regulation (EU) 2026/1744 (of 8 Jul 2026; OJ 24 Jul 2026; in force 27 Jul 2026). Missing: the Art. 50 Guidelines (final 20 Jul 2026) and the Code of Practice adequacy (Jul 2026 — "not a safe harbour"); the Art. 50(2) marking grace to 2 Dec 2026 for systems on the market before 2 Aug 2026; the duty to document Art. 6(3) reliance before deployment and to register where Art. 49(2) applies; the Commission's position that a terms-of-service exclusion is insufficient; the classification guidelines' draft status; and the Art. 111(2) legacy rule.

**Current text (S4.2, EU portions).** "…for the EU, Article 2: a provider placing on the market in the Union, a deployer in the Union, or output used in the Union; … classification (for the EU, whether the product is Annex III high-risk, relies on the Article 6(3) preparatory-task exemption, or is subject only to Article 50 transparency); status; owner. Current EU dates: Article 50 since 2 August 2026; Annex III from 2 December 2027; Annex I from 2 August 2028 (Regulation (EU) 2026/1744)"

**v3.10 text (replace the EU portions of the S4.2 cell).** "…for the EU, Article 2: a provider placing on the market in the Union, a deployer in the Union, or output used in the Union; … classification — for the EU, whether the product is Annex III high-risk, relies on an Article 6(3) condition, or is subject only to Article 50 transparency. Where Art. 6(3) is relied on, the assessment is documented in S4 before deployment and registered where Art. 49(2) applies; a vendor's terms excluding high-risk use are not evidence of the firm's position (Commission draft classification guidelines, 19 May 2026: human adoption of per-individual recommendations does not remove high-risk status; general-purpose systems are presumed high-risk unless coherently excluded; a terms-of-service disclaimer is insufficient — draft; consultation closed 23 Jul 2026; final due by 1 Aug 2027; S4.7 watch item until adopted). Status; owner. **Current EU dates** (Regulation (EU) 2026/1744 of 8 Jul 2026, OJ 24 Jul 2026, in force 27 Jul 2026): Article 50 since 2 Aug 2026, read with the Commission Guidelines on transparency obligations (final 20 Jul 2026) and the Code of Practice on transparency (adequacy Jul 2026 — signing the Code is not a safe harbour); Art. 50(2) marking grace to 2 Dec 2026 for systems on the market before 2 Aug 2026; new Art. 5 prohibitions 2 Dec 2026¹; Annex III from 2 Dec 2027; Annex I from 2 Aug 2028; high-risk systems already on the market are caught on substantial modification and comply by 2 Aug 2030 (Art. 111(2)). Contract clause status per VCS VC-09."

¹ *Footnote to S4.2.* "Sources differ on the application date of the new Art. 5(1)(ba)/(bb) prohibitions (entry into force vs 2 Dec 2026); the Standard uses 2 Dec 2026 per amended Art. 113."

**Sources.** F-CUR-01 (EUR-Lex, Regulation (EU) 2026/1744; White & Case, "EU AI Omnibus enters into force, amending the AI Act"; AI Act Explorer timeline); F-PRD-12 (European Commission, "Guidelines on transparency obligations…"; Faegre Drinker, Jul 2026; Reed Smith, 28 Jul 2026 — adequacy date differs, **V10**); F-PRD-13 and F-CUR-05 (European Commission, "Draft Commission guidelines on the classification of high-risk AI systems", 19 May 2026, updated 23 Jul 2026; DLA Piper, Jun 2026); F-GOV-03; F-GOV-01 (Art. 111(2)); F-GOV-02 (Art. 4 reworded — not a Standard item; noted for CRISP-AG); memo §3 EU paragraph.

**Cross-references.** §9.2 T4 (rationale confirmed: the boundary is a control that must be evidenced); S4.7 (PS-06); S4.5 (PS-32); VCS VC-09; H0 role per agent (PS-36); Appendix C Q12; Appendix F (PS-42).

### PS-32 — S4.5 Transparency notices: Art. 50(1) with the disclosed principal

**Reason.** The Commission Guidelines read Art. 50(1) as requiring an agent to identify "both its AI nature and the person or entity on whose behalf it is acting", "at the point of contact" and "at each new interaction", designed in "at the architecture level" wherever direct interaction with a natural person is reasonably likely. v3.9's "transparency notices on conversational surfaces" covers the AI-nature half only, and only on conversational surfaces; an agent that emails a counterparty (H9 "Communicate externally" = yes) must disclose in the message. The Art. 50(4) editorial exception applies only to "genuine editorial responsibility"; "routine or pro-forma review does not qualify". *Disclosed principal* is an STD-owned term, defined in H8 (PS-33).

**Current text (S4.5, last clause).** "transparency notices on conversational surfaces"

**v3.10 text (replace the clause within the S4.5 cell of PS-05).** "Transparency notices meeting Art. 50(1) as read by the Commission Guidelines of 20 Jul 2026: the AI nature of the system *and the disclosed principal* (H8) — the firm's entity or person on whose behalf the agent acts — at first contact and at each new interaction, on every surface where direct interaction with a natural person is reasonably likely; for outbound communications (H9 'Communicate externally' answered yes) the disclosure is carried in the message by protocol (H10 class Protocol), not by instruction. Where AI-generated text is published to inform the public, S4.2 records whether Art. 50(4) editorial responsibility is genuinely exercised — routine review by the human of record does not qualify. Equivalent notice duties in other geographies (Colorado pre-use notice; CPPA pre-use notice) are recorded in the S4.2 row for that geography."

**Sources.** F-PRD-12 (Commission Guidelines page; Faegre Drinker; Reed Smith, 28 Jul 2026); F-PRD-16 (accountability located with a natural or legal person — IMDA discussion paper May 2026 via Rajah & Tann; Microsoft developer/deployer split).

**Cross-references.** H8 (PS-33); H9 row 3; H10 Protocol class; S1.7 message schemas (the disclosure field); S4.2 (PS-31, PS-35); Appendix C Q3, Q11.

### PS-33 — H8 Human of record: disclosed principal; overturn authority for T6 tasks

**Reason.** v3.9 defines the human of record by presence and enforcement (type or protocol), not by competence or authority. Two US regimes now define the human's role functionally: California's ADMT rules exempt a business from offering opt-out where an appeal is "conducted by a human reviewer with the authority to overturn the decision", with human review meaning "understanding how to interpret the technology's output; considering the output alongside other relevant information; and having authority to change the decision"; Colorado gives a right to "meaningful human review and reconsideration". EU Art. 50(1) makes the principal on whose behalf the agent acts a disclosed fact. A human of record without overturn authority satisfies H8 as written and fails both US regimes; it is also the strongest available test of whether a HITL-REQUIRED position is *meaningful* (CRISP-AG's term). Both terms are STD-owned and enter concordance 2.0.

**Current text (H8, "Human of record").** "**Human of record**: the named human on each consequential output — a recommendation, a client communication, a release, an action — enforced by type or protocol."

**v3.10 text (replace the bullet; add one).** "**Human of record**: the named human on each consequential output — a recommendation, a client communication, a release, an action — enforced by type or protocol. For any task flagged under T6, the human of record holds **overturn authority**: a person who can interpret the output, sees the other relevant information, and has authority to change the outcome (the CPPA ADMT human-review test; Colorado's right to human reconsideration); the S5.6 reviewer-capacity model shows the time this takes, and a human of record without overturn authority does not lift a T6 task above HUMAN-ONLY.

**Disclosed principal**: the firm's entity or person on whose behalf the agent acts, disclosed under EU AI Act Art. 50(1) at first contact and at each new interaction with a natural person (S4.5). The disclosed principal is the accountable human or the legal entity that human represents; it is a field in the S1.7 message schema for every outbound communication and a row in the S3.1 identity record. **Claim boundary.** The disclosed principal is a transparency attribution under Art. 50(1); naming it does not determine whether, or how, the agent's actions legally bind that entity — allocation of legal responsibility is out of scope (CRISP-AG §12; IMDA Discussion Paper on the Allocation of Legal Responsibility for AI Agents, May 2026, which holds that agents are not legal persons)."

**Sources.** F-PRD-15 (White & Case, "CPPA finalizes rules on ADMT…", 2025 — wording via secondary, **V9**); F-CUR-03 (CPPA announcement 23 Sep 2025 — dates primary); F-PRD-14 and F-GOV-04 (Colorado SB 26-189: separate rights to correct data and to human reconsideration; "organize or present information for human review" excluded ≈ HUMAN-ONLY); F-PRD-12 (Art. 50(1) "on whose behalf"); F-PRD-16; F-GOV-13 (Yu et al., "Habituation at the Gate", arXiv:2606.22721, 21 Jun 2026 — reviewer habituation; active review time, not elapsed latency, is the signal for S5.6); F-GOV-14 (Turan, oversight capacity).

**Cross-references.** §9.2 T6 (PS-34); S4.2 US-state row (PS-35); S4.5 (PS-32); S5.6 (PS-39); CRISP-AG §5.1.2, §5.4.3 (HITL-REQUIRED ceiling; consequential-decision flag), §5.7 (WWIR reviewer metrics); §6 M das.yaml (a `disclosed_principal` and `overturn_authority` column where t6_flag is set); §11 glossary (STD-owned terms).

### PS-34 — §9.2 T6 rationale: the impact assessment is the firm/ISO 42005 policy, not Colorado's

**Reason.** T6's domain list and its citation of SB 26-189 stand. Its rationale says the trigger brings "a mandatory impact assessment (S4.4)" in a sentence that cites Colorado; SB 26-189 removed the impact-assessment duty and the duty of care of SB 24-205. The assessment is a firm requirement anchored to ISO/IEC 42005 and CRISP-AG §5.6, and should be attributed as such so that an auditor is not told the statute demands it.

**Current text (T6, rationale).** "The harm is to the affected person and the failure mode is human deferral; the trigger brings the HITL-REQUIRED ceiling (H8), a mandatory impact assessment (S4.4), a Responsible AI / Privacy approver, and disclosure to affected persons"

**v3.10 text.** "The harm is to the affected person and the failure mode is human deferral; the trigger brings the HITL-REQUIRED ceiling (H8) with overturn authority for the human of record, a mandatory impact assessment (S4.4 — the firm policy per ISO/IEC 42005 and CRISP-AG §5.6; not a Colorado requirement after SB 26-189, which removed it), a Responsible AI / Privacy approver, and the notice, adverse-decision explanation and human-reconsideration duties of the geographies in S4.2"

**Sources.** F-PRD-14 (Seyfarth Shaw, "Colorado Enacts Artificial Intelligence Replacement Law"; Crowell & Moring, "Colorado Hits Reset on AI Regulation…"); F-GOV-04; F-CUR-02 (Finnegan); memo §3 US paragraph. Statute text **V3**.

**Cross-references.** H8 (PS-33); S4.4; S4.2 (PS-35); CRISP-AG §5.4.3, §5.6; worksheet unchanged (PS-45).

### PS-35 — S4.2 Jurisdictional applicability: the US-state row

**Reason.** v3.9's S4.2 names "US state statutes" without content. Four are verified and current: Colorado SB 26-189 (signed 14 May 2026; effective 1 Jan 2027; repeals SB 24-205); California CPPA ADMT regulations (effective 1 Jan 2026; ADMT duties 1 Jan 2027; first risk-assessment attestation 1 Apr 2028); Illinois HB 3773 (P.A. 103-0804; effective 1 Jan 2026); Texas TRAIGA HB 149 (effective 1 Jan 2026). Colorado's developer-statement duty is a VSP item, which is the PRD-side hook to VCS for T6 products on vendor models.

**Current text (S4.2).** "…US state statutes; others…"

**v3.10 text (expand the clause within the S4.2 cell).** "…US state statutes, per geography where a T6 task or personal data is present — **Colorado SB 26-189** (signed 14 May 2026; effective 1 Jan 2027; repeals SB 24-205): covered ADMT processes personal data and materially influences a consequential decision in employment, education, housing, financial or lending, insurance, health care or essential government services; tools used only to organize or present information for human review are excluded; duties — pre-use notice, adverse-decision explanation within 30 days, separate rights to correct data and to human reconsideration, three-year records; developers supply a statement of intended uses, known risks and limitations and training-data categories (recorded in the Vendor Service Profile, VCS VC-03); Attorney-General enforcement only, 60-day cure until 1 Jan 2030, not for knowing or repeated violations; no impact-assessment duty. **California CPPA ADMT regulations** (effective 1 Jan 2026; ADMT duties from 1 Jan 2027; first risk-assessment attestation 1 Apr 2028): significant decisions in financial or lending services, housing, education, employment or independent contracting, health care; pre-use notice with purpose, opt-out right and alternative process; opt-out not required where appeal is to a human reviewer with authority to overturn (H8). **Illinois HB 3773** (P.A. 103-0804, effective 1 Jan 2026): AI in employment decisions under the Human Rights Act. **Texas TRAIGA** (HB 149, effective 1 Jan 2026). Others…"

**Sources.** F-CUR-02, F-PRD-14, F-GOV-04 (Colorado — Seyfarth; Crowell & Moring; Finnegan, "Colorado Replaces Landmark AI Act…"; bill page **V3**); F-CUR-03 and F-PRD-15 (CPPA); F-CUR-04 (Illinois — Baker Hostetler Byte Back, Aug 2024; Texas — K&L Gates, 24 Jun 2025).

**Cross-references.** §9.2 T6 (PS-34); H8 (PS-33); S4.4; S4.5 (PS-32); VCS VC-03 (developer statement field); Appendix C Q11.

### PS-36 — H0: the firm's role per agent — developer, deployer, or both

**Reason.** Every 2026 source locates accountability with a natural or legal person having control; none treats the agent as the accountable party. Microsoft's refreshed Responsible AI Standard separates developer and deployer responsibilities; the EU AI Act distinguishes provider and deployer; Colorado distinguishes developer and deployer duties; IMDA's discussion paper aligns responsibility with "control, information access, and proximity to end users". The Standard draws the same line in §1.2–1.3 ("built or materially configured") and VCS in VC-06, but no hub section records which role the firm holds per agent, so S4 and VCS obligations cannot attach with certainty.

**Current text (H0, "Must contain").** "…the registry identity of each agent; the proportionality worksheet (§9.5)…"

**v3.10 text (insert after "the registry identity of each agent").** "…the registry identity of each agent and **the firm's role for that agent** — developer (built), deployer (configured or relied upon), or both — in the EU AI Act's provider/deployer sense, Colorado's developer/deployer sense and the Microsoft/IMDA developer/deployer sense, with the Vendor Service Profile (VCS VC-03) cited where the developer is a vendor; the proportionality worksheet (§9.5)…"

**Sources.** F-PRD-16 (Rajah & Tann on IMDA Discussion Paper, 2026 — IMDA PDF not fetched; Microsoft *2026 Responsible AI Transparency Report*, 9 Sep 2026; SecurityBrief, 2 Sep 2026); F-GOV-04 (Colorado developer/deployer duties); F-PRD-12 (EU provider/deployer under Art. 50).

**Cross-references.** §1.2 (PS-01); S4.2 (PS-31, PS-35); VCS VC-03, VC-06; CRISP-AG §5.5 AIR; H0 four-line self-check (unchanged; IMDA v1.5 keeps the four dimensions).

### PS-37 — S1.10 Composition: the counterpart's agent card; sprawl and collaborative-failure risks

**Reason.** S1.10 requires "the terms of each seam" and gives no form. A2A v1.0.0 (Mar 2026 [search-only for the day]; joined AAIF 27 Aug 2026) defines a signed AgentCard — `provider`, `version`, `skills[]`, `securitySchemes[]`, `signature`, with canonicalization and verification rules — that is the minimal machine-readable term sheet for a seam, and gives S3.1 a place to say how a *counterpart's* identity is verified, which Entra Agent ID alone does not cover for external agents. IMDA v1.5 adds multi-agent risks — agent sprawl, collaborative failures, unpredictability and emergent behavior — that the Standard does not name [search-only]. The O1 marker in S1.10 is stale (O1 closed 2026-09-13).

**Current text (S1.10).** "What is consumed from and supplied to other agentic systems; the terms of each seam; what is shared by reference and what differs in kind. *[open — O1: Part A constructs cited by name.]*"

**v3.10 text (replace the S1.10 cell).** "What is consumed from and supplied to other agentic systems; the terms of each seam; what is shared by reference and what differs in kind (SDD A3 four layers, cited). Per seam: the counterpart's **agent card** — an A2A v1.0 AgentCard or a mapped equivalent for Copilot Studio, Agent Bricks or other platform agents — recording provider, version, skills consumed or supplied, security schemes, and whether the card is signed and the signature verified; where the counterpart is a vendor's agentic system, its Vendor Service Profile (VCS VC-03). A seam whose counterpart has no card, or whose signature is unverified, records *unverified counterpart* and is a T7 and §9.3 S1-promotion consideration. The seam's message schema is an S1.7 schema; the disclosed principal (H8) crosses the seam as a field. Sprawl and collaborative-failure risks per seam **[search-only: IMDA v1.5]**: who owns the counterpart, what happens when both sides retry, what emergent behavior the adversarial boundary suite probes, and the inter-agent controls by reference to CRISP-AG §7 (ASI07, ASI08)."

**Sources.** F-PRD-10 (A2A specification and — "Latest Released Version 1.0.0"; "A2A joins the Agentic AI Foundation", 27 Aug 2026; 12 Mar 2026 date via DEV Community, **V7**); F-PRD-11 (Covington *Inside Global Tech*, "Singapore Updates Model AI Governance Framework for Agentic AI", 18 Jun 2026 — **V4**; OpenAI, *A practical guide to building agents*, 2025); F-GOV-15 (IMDA v1.0 verified at source, v1.5 via secondary); F-GOV-18 (no deployed protocol proves the principal→agent→action chain).

**Cross-references.** S1.7 schemas; S3.1 (counterpart verification); §9.2 T7; §9.3 S1 promotion (PS-45); CRISP-AG §7 (ASI07, ASI08 — owned there); VCS VC-03; concordance 2.0 *Agent card (seam)* (EXT); §12 (PS-41).

### PS-38 — S1.1 Architecture: why more than one agent; manager or handoff

**Reason.** S1.1 prefers a deterministic orchestrator but does not require the *number* of agents to be justified or the coordination pattern to be recorded. OpenAI's guide: "Maximize a single agent's capabilities first … often a single agent with tools is sufficient"; manager pattern (central coordinator via tool calls) versus decentralized handoffs. Class 3 (hierarchical multi-agent) already promotes S1 (§9.4); the reason should be written where the architecture is.

**Current text.** None (PS-02 appends the tier clause to the same cell).

**v3.10 text (append to the S1.1 cell, after the PS-02 text).** "Why more than one agent, if more than one — a single agent with tools is the default (OpenAI 2025) — and whether coordination is by a manager calling agents as tools or by peer handoff, and why."

**Sources.** F-PRD-11 (OpenAI, *A practical guide to building agents*, 2025); F-PRD-19 (guide confirms S1.3, S5.3).

**Cross-references.** §9.3 S1 promotion; §9.4 Class 3; S1.10 (PS-37); HS Gate 1 "simplest pattern first".

### PS-39 — S5.6 Workflow & Workforce Impact Record: human override rate and response time

**Reason.** IMDA v1.5 recommends tracking "human override rates and response times" [search-only]; field data on human review of agent output (Yu et al. 2026) shows approval rates rising 14.5 points and comment volume falling 22% over seven months while elapsed latency *rose* — so the measure is active review time, not queue time, and a long approval streak is a leading indicator. S5.6's reviewer-capacity model is the home; the WWIR itself is CRISP-AG's (§5.7) and is cited.

**Current text (S5.6).** "The full WWIR per CRISP-AG §5.7: as-is/to-be workflow with DAS positions, role-impact table, reviewer-capacity model, training plan with capability measures, adoption scorecard and baseline, reviewer-monitoring disclosure. Summarized in H5"

**v3.10 text (replace the S5.6 cell).** "The full WWIR per CRISP-AG §5.7: as-is/to-be workflow with DAS positions, role-impact table, reviewer-capacity model — including the human override rate, the active review time (from evidence displayed to decision, not elapsed queue time) and, for T6 tasks, the time the overturn-authority review takes (H8) — training plan with capability measures, adoption scorecard and baseline, reviewer-monitoring disclosure with the reviewer-behavior metrics CRISP-AG §7.2.2 names (streak length; active review time). Summarized in H5"

**Sources.** F-PRD-11 (IMDA v1.5 via Covington — **V4**); F-GOV-13 (Yu et al., arXiv:2606.22721, 21 Jun 2026); F-GOV-14 (Turan, oversight capacity, arXiv:2606.08919).

**Cross-references.** CRISP-AG §5.7, §7.2.2, §8.1 (owners of the WWIR and reviewer metrics — cited); H5; H8 (PS-33).

### PS-40 — §6 Machine-readable spec: OpenSpec 1.13 GIVEN/WHEN/THEN; the `[positive|negative]` tag as a firm extension; AGENTS.md carries instructions only

**Reason.** OpenSpec is at v1.13.1 (17 Sep 2026). Its layout and delta headings match §6 exactly; its scenario grammar is bulleted GIVEN / WHEN / THEN (with AND), and §6's "WHEN / THEN / AND" form would fail `openspec validate`. The `[positive|negative]` tag the Standard adds to scenario names is a firm extension and should be declared inert to the tool. §6 names no version; a later major is a spec delta. On AGENTS.md: the only content shown to help coding agents is instructions — "instructions in the context files are well followed" while repository overviews "are not helpful" and raise inference cost by over 20% — which is what §6 already prescribes; the Standard should not imply AGENTS.md improves capability. The O3 marker is stale (closed: GitHub).

**Current text (§6, Convention).** "The OpenSpec folder layout and delta format are the firm's convention; the OpenSpec tool itself is optional. Written platform-neutral *[open — O3]*: the convention is a set of files in a git repository and works on any git host."

**Current text (§6, Format).** "A spec.md is a sequence of ### Requirement: <name> (<IDs>) headings, each followed by #### Scenario: <name> [positive|negative] blocks in **WHEN** / **THEN** / **AND** form. A delta file uses the headings ## ADDED Requirements, ## MODIFIED Requirements, ## REMOVED Requirements, with the same structure beneath each. AGENTS.md is prose: the boundaries as numbered rules, how to change the system, the provenance discipline."

**v3.10 text (Convention).** "The OpenSpec folder layout and delta format are the firm's convention, pinned to OpenSpec 1.13 (v1.13.1, 17 Sep 2026); the OpenSpec tool itself is optional, and a later major version of the convention is a spec delta to this section. Platform-neutral: the convention is a set of files in a git repository and works on any git host; the firm's host is GitHub (O3)."

**v3.10 text (Format).** "A spec.md is a sequence of `### Requirement: <name> (<IDs>)` headings, each followed by `#### Scenario: <name> [positive|negative]` blocks in bulleted **GIVEN** / **WHEN** / **THEN** (and **AND**) form, as OpenSpec ≥ 1.13 validates; the `[positive|negative]` tag is a firm extension appended to the scenario name, inert to the tool, and the convention for it is: *positive* — behavior must occur (H6 journeys, H11 criteria); *negative* — behavior must not occur (H4 invariants, H9 boundaries, declared properties). A delta file uses the headings `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements`, with the same structure beneath each; a change folder may carry `.openspec.yaml`. AGENTS.md is prose and carries instructions only — the boundaries as numbered rules, how to change the system, the provenance discipline; no repository overview or restated design. Its effect on the regression suite is measured like any other S6.1 surface. Where a team uses Spec Kit, a `constitution.md` may carry H7 by reference."

**Sources.** F-PRD-08 (npm registry metadata for `@fission-ai/openspec` — 1.13.1 published 2026-09-17; Fission-AI/OpenSpec `docs/concepts.md`; README; release page); F-PRD-09 (agents.md; Gloaguen et al., "Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?", arXiv:2602.11988, 12 Feb 2026 rev. 23 Jun 2026; AAIF); F-PRD-20 (GitHub Spec Kit; memo §3: Spec Kit v1.0.3, 1 Sep 2026); F-SDD-01 (AGENTS.md read natively by Claude Code); F-CUR-27 (title correction).

**Cross-references.** H4, H6, H9, H11 (scenario sources); S6.1 editable surfaces; §0.3 O3; §12 refs 17, 18, 19 (PS-41); Appendix D decisions 21, 22.

### PS-41 — §12 References: corrections and additions

**Reason.** Currency pass (F-CURRENCY; F-PRD-01, -02, -08, -09, -10, -12, -20). Corrections: ref 6 date; ref 8 page date and Agent 365 source; ref 11 add the Guidelines and Code; ref 13 LLM Top 10 2026 date; ref 17 AAIF projects; ref 18 OpenSpec version; ref 19 parenthetical; ref 21, 22 versions. Additions: τ-bench (pass^k source), Rabanser et al., Norman et al., Rao & Callison-Burch, Gloaguen et al. with the correct title, A2A, Weidinger et al., the Anthropic harness-design post, Colorado, CPPA and Commission sources, VCS and SEC as cited documents, Beurer-Kellner et al.

**Current text.** §12 refs 1–22 as in v3.9.

**v3.10 text (edits to existing entries).**

| Ref | v3.9 | v3.10 |
|---|---|---|
| 6 | "Anthropic. *Quantifying infrastructure noise in agentic coding evals.* Engineering blog, 2026." | "Anthropic. *Quantifying infrastructure noise in agentic coding evals.* Engineering blog, 5 Feb 2026. https://www.anthropic.com/engineering/infrastructure-noise" |
| 8 | "…*What is Microsoft Entra Agent ID?*, 24 Jun 2026; Microsoft Community Hub, *What's New in Agent 365: May 2026*, 8 Jun 2026." | "…*What is Microsoft Entra Agent ID?*, 15 Jun 2026; *Agent registry convergence with Microsoft Agent 365*; Microsoft 365 Message Center MC1297981, *Agent Registry API transition to Agent 365*, 1 May 2026; Microsoft Security Blog, *Microsoft Agent 365, now generally available*, 1 May 2026; Microsoft Community Hub, *What's New in Agent 365: May 2026*, 8 Jun 2026." |
| 11 | "…in force 27 July 2026 — ELI http://data.europa.eu/eli/reg/2026/1744/oj (primary text on EUR-Lex)." | append: "; European Commission, *Guidelines on transparency obligations for providers and deployers of certain AI systems*, final 20 Jul 2026, https://digital-strategy.ec.europa.eu/en/policies/guidelines-ai-transparency-obligations; *Code of Practice on transparency of AI-generated content*, adequacy Jul 2026; European Commission, *Draft Commission guidelines on the classification of high-risk AI systems*, 19 May 2026 (draft; consultation closed 23 Jul 2026), https://digital-strategy.ec.europa.eu/en/library/draft-commission-guidelines-classification-high-risk-ai-systems." |
| 13 | "*OWASP GenAI LLM Top 10 2026*, 4 Aug 2026." | "*OWASP GenAI LLM Top 10 2026*, 3 Aug 2026 (GitHub release 4 Aug 2026), https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/." |
| 17 | "Linux Foundation. *Formation of the Agentic AI Foundation (AAIF)* — AGENTS.md, MCP, goose. Dec 2025." | "Linux Foundation. *Formation of the Agentic AI Foundation (AAIF)*, Dec 2025 — hosted projects: AGENTS.md, MCP, goose, agentgateway, Agent2Agent (A2A), Agent Router. https://aaif.io/" |
| 18 | "Fission-AI. *OpenSpec* — docs: overview, concepts, team workflow, releases. github.com/Fission-AI/OpenSpec, 2026." | "Fission-AI. *OpenSpec* v1.13.1, 17 Sep 2026 — docs: overview, concepts, team workflow, releases. github.com/Fission-AI/OpenSpec." |
| 19 | "*Building Effective AI Coding Agents for the Terminal.* arXiv:2603.05344, 2026 (Spec Kit and OpenSpec described)." | "Bui. *Building Effective AI Coding Agents for the Terminal: Scaffolding, Harness, Context Engineering, and Lessons Learned.* arXiv:2603.05344, 5 Mar 2026 (v3 13 Mar 2026) (harness and context-engineering lessons). **[unverified — body not read; the former parenthetical is dropped, V1]**" |
| 21 | "…the firm internal. *(read 2026-09-13; O1 closed)*" | "…v1.0.3, the firm internal. Cited: A2 (enforce versus guide), A3 (four layers), A4 (ten principles; Principle 11 binding), A5 (gates), A7 (evaluation science — κ protocol, clustered intervals, infrastructure pinning)." |
| 22 | "…v3.0 (Draft 3, 12 Sep 2026). Cited by section: …" | "…v3.0 Draft 5 (19 Sep 2026). Cited by section: §4, §5.1, §5.1.1, §5.1.2, §5.1.3 (demotion — S3.1a), §5.1.4, §5.4, §5.4.3, §5.5 (identity record; containment field — S3.1a, S3.7), §5.6, §5.7 (WWIR — H5, S5.6; reviewer metrics §7.2.2, §8.1), §5.8 (vendor-supplied agents), §5.9 (pointer to VCS), §6.3, §7 and §7.2 (memory, inter-agent, cascading, human-trust mitigations — S3.4)." |

**v3.10 text (new entries, numbered 23 onward).**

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

Ref 12 gains: "v1.0 22 Jan 2026; v1.5 20 May 2026 (content via secondary, **V4**)". Ref 14 (Feng et al.) is retained; its descriptors remain only in H5.

**Sources.** F-CUR-01..05, 06–08, 15, 17, 18, 27; F-PRD-01, -02, -08, -09, -10, -12, -13, -14, -15, -16, -20; F-SDD-08, -09, -10; F-SEC-15; F-GOV-15.

**Cross-references.** All items above; Appendix F (PS-42).

### PS-42 — Appendix F Claims this standard makes about itself

**Reason.** The EU-dates row's "pending legal confirmation of the Annex I date" is resolved: the EUR-Lex text confirms 2 Aug 2028. Two new rows record what v3.10 borrows and from whom, and one records the state of the worked examples against the new items.

**Current text (Appendix F, EU row).** "EU AI Act dates: Article 50 from 2 Aug 2026; Annex III from 2 Dec 2027; Annex I from 2 Aug 2028 | Yes, pending legal confirmation of the Annex I date | Regulation (EU) 2026/1744, OJ L 2026/1744, 24 July 2026, ELI reg/2026/1744/oj"

**v3.10 text.**

| Claim | Defensible? | Evidence |
|---|---|---|
| EU AI Act dates: Regulation (EU) 2026/1744 of 8 Jul 2026, OJ 24 Jul 2026, in force 27 Jul 2026; Article 50 from 2 Aug 2026 (Guidelines 20 Jul 2026; Code adequacy Jul 2026); Art. 50(2) grace to 2 Dec 2026; Annex III from 2 Dec 2027; Annex I from 2 Aug 2028; Art. 111(2) legacy rule | Yes | EUR-Lex text of Regulation (EU) 2026/1744 (F-CUR-01); Commission Guidelines page (F-PRD-12). Adequacy date differs between secondary sources (V10) |
| The control-state vocabulary (*specified* / *implemented* / *demonstrated* / *retired*) used in H14, S3.4 and S3.7 is SEC's; this standard uses it and does not define it | Yes | SEC §3; concordance 2.0 (owner SEC). Its mapping to external audit vocabularies is SEC's to verify (F-SEC-22, unverified) |
| Vendor facts in S1.9, S4.5, S5.5 are cited from VCS and not restated | Yes | VCS §4 VC-01..VC-09; concordance 2.0 owners; §3.1 rule 3 |
| Three terms added in v3.10 are the firm's own: disclosed principal, overturn authority, task validity audit | Yes — the constructs are drawn from Art. 50(1), the CPPA ADMT test and the SWE-bench Verified retraction; the names and their placement in H8/S2.1 are the firm's | PS-33, PS-26; concordance 2.0 (owner STD) |
| Two worked examples conform to the standard | Specified, not demonstrated — and not yet against v3.10 | PCE set (Full) and Assembler set (Full since v3.8) exist; neither has passed its own reader test; §6 of the v3.10 change document lists the items each must absorb |

**Sources.** F-CUR-01; F-PRD-12; F-SEC-22; memo §4.

**Cross-references.** §0.4 exit criteria; Appendix B; §6 of this document.

### PS-43 — Appendix C question 14: home → S3.4 and S3.7

**Reason.** Question 14 ("Which threats are mitigated, and how is each mapped to a control ID?") presumes that the mapping says whether the control holds. With control state in S3.4 and the control-state table and adversarial evidence in S3.7, the home has two parts.

**Current text (Appendix C table, Q14).** "S3.4; S1.5"

**v3.10 text.** "S3.4 (threat → control ID → state); S3.7 (control-state table; isolation boundary; adversarial evidence); S1.5 (poisoning controls)"

Also: Q3 home gains "H8 disclosed principal and overturn authority"; Q5 home gains "S5.5 budget, cap and enforcing layer"; Q12 home gains "S4.2 Art. 6(3) documentation; S4.7 watch"; Q13 home gains "S4.5 VSP data-protection block by reference".

**Sources.** F-PRD-18; Security Review §3, §12.1.

**Cross-references.** §8.2 reader test (pass condition is this crosswalk when the document under test is the standard).

---

## §5 Consequential edits — PS-44..PS-47

### PS-44 — §0.1 Version history: the v3.10 row

**Reason.** Every edition carries its row. The v3.9 table lists v3.9 above v3.8 (descending from v3.9, with v3.1–v3.2 at the top); the new row goes directly under v3.2's position at the head of the descending block — that is, immediately above the v3.9 row.

**Current text.** Rows v1 … v3.9 … v3.3.

**v3.10 text (new row).**

| Version | Date | Change |
|---|---|---|
| v3.10 | 2026-09-19 | Vendor hooks PS-01..12 (citation hooks to the Vendor Control Specification v1.0 Draft 1: S1.1 tier, S1.8 exit ADR, S1.9 VSP/register/pins/successors, S4.5 due diligence by reference, S4.7 vendor watch, S5.5 budget/cap/owner under HRN-12, S5.2 spend cap, S6.2 vendor change absorbed, §9.1 always-present items; O9–O11). Security hooks PS-13..21 (Agentic Security Specification v1.0 Draft 1: S3.4 control state, S3.5 tamper-evidence, S3.6 three requirements, new S3.7 control state / isolation boundary / adversarial evidence, S3.1a demotion, S1.6 fencing, H14 control-state column and vendor-claims row, H4 declared properties, S3.1 Agent 365 registration; O5 updated). Evaluation science PS-22..30 (S2.4 trajectory grading for boundary tasks, judge protocol, grader independence; S2.3 consistency and reliability; S2.1 task validity audit; S2.9 infrastructure recording and noise band; §8.4 benchmark rule; S2.2 injection sub-suite; principle 2). Regulation and composition PS-31..43 (S4.2 EU and US-state rows; S4.5 Art. 50(1) disclosed principal; H8 disclosed principal and overturn authority; T6 rationale corrected; H0 developer/deployer role; S1.10 agent cards; S1.1 agent count; S5.6 override metrics; §6 OpenSpec 1.13 GIVEN/WHEN/THEN; §12 references; Appendix F; Appendix C). Glossary regenerated from concordance.yaml 2.0. Worksheet T1–T7 unchanged. Hub cap unchanged; no new hub section |

**Sources.** This document.

**Cross-references.** §0.4 exit criteria (unchanged: standard-level reader test both halves; Board ratification; every open item closed or carried).

### PS-45 — §9 Proportionality rule: worksheet unchanged; §9.3 S1 promotion adds the unverified counterpart

**Reason.** Nothing read contradicts T1–T7 (F-PRD cross-cutting note 4; F-GOV-20 records convergent external support for the five DAS positions and the reversibility rule). T6's rationale text changes (PS-34) but the worksheet line does not. One §9.3 condition is added so that a seam whose counterpart cannot be verified (PS-37) promotes S1 in a Lite product.

**Current text (§9.3, S1 row).** "More than one agent with delegation; a supervisor pattern; a composition seam with another agentic system"

**v3.10 text.** "More than one agent with delegation; a supervisor pattern; a composition seam with another agentic system; a seam with an *unverified counterpart* (S1.10)"

**Statement for §9.5.** The worksheet is unchanged in v3.10: T1–T7 stand as written; the CRISP-AG class and Class 4 write-controls lines stand; no new trigger. The per-spoke promotion line for S1 is read with the new condition.

**Sources.** F-PRD-19 (nothing contradicts §3.2, §9, §8.2); F-PRD-10; F-GOV-20.

**Cross-references.** S1.10 (PS-37); §9.2 T7; §9.4 (unchanged).

### PS-46 — §10 Roles and ownership: Vendor Control Owner; Workflow's eleven roles

**Reason.** The Vendor Control Owner (VCS §6; WF §3 eleventh role) owns the register, the VSPs and the Vendor Change Register. In the Standard's set it is the owner of the VSP references in S1.9 and S4.5 and of the vendor watch in S4.7, and a recipient of the S5.5 showback. The role's home is open (O11); interim in Harness Engineering. The Workflow role count moves from ten to eleven; the "Roles (ten)" glossary entry becomes a retired alias.

**Current text (§10 table).** Rows Hub … Completeness signatories; "**Workflow role names.** The role types in this table map to the Agentic Delivery Workflow's ten roles (Workflow §3): …"

**v3.10 text (new rows in the §10 table).**

| Artifact | Owner (role type) | Bound at W0 per product |
|---|---|---|
| Vendor Service Profile references (S1.9, S4.5) and vendor watch (S4.7) | Vendor Control Owner (VCS §6; Workflow §3 — home open, O11; interim Harness Engineering) | — |
| Budget, cap and showback (S5.5) | Named budget owner (product) with the Vendor Control Owner; Finance recipient named | — |
| Control-state table and isolation boundary (S3.7) | Security / identity (AI Security Reviewer), with the Harness Engineer for the boundary | — |
| Judge validation record (S2.4) | Named eval owner — the responsible engineer | — |

"**Workflow role names.**" becomes: "The role types in this table map to the Agentic Delivery Workflow's eleven roles (Workflow v1.10 §3): Product owner → AI Product Owner; Named eval owner → Eval Owner; Security / identity → AI Security Reviewer; Compliance / Data Protection → Data Protection Officer; Model Risk / AI Governance → AI Risk Officer (gate approvals and signatures) and AI Governance Board (ratification and exceptions); Platform Engineering → Harness Engineer; Legal → Legal; Vendor Control Owner → Vendor Control Owner. Named individuals enter per product at W0."

**Sources.** Vendor Control Change Set v0.1 HS-17 (now HS-27), WF-deltas; design memo §2 decision 5, §4 (Roles (eleven)); F-VC-22 (VSP schema gaps and the role that closes them).

**Cross-references.** VCS §6; WF §3 (v1.10 deltas — O10); HS §2 (roles); §0.3 O11 (PS-12); S1.9 (PS-03); S4.5 (PS-05); S4.7 (PS-06); S5.5 (PS-07).

**Phase.** VCS 1 (interim holder named); VCS 2 (role bound at W0 for new products).

### PS-47 — §11 Glossary: regenerated from concordance 2.0

**Reason.** The glossary is generated, not edited. Concordance 2.0 changes owners' version strings (CRISP-AG v3.0 Draft 5; Workflow v1.10; SDD v1.0.3; HS v1.2), adds VCS and SEC as owners, adds the terms in PS-11 and the three STD-owned terms, retires "Roles (ten)" as an alias, and changes four definitions the Standard carries: *Human of record* (gains disclosed principal and overturn authority), *Standards watch* (gains the vendor-watch clause), *HRN controls* ("the twelve mandatory harness controls HRN-01 to HRN-12" — cited from HS), *Unattended run* (gains "runs under `dontAsk` with an explicit allowed-tool list inside an isolation boundary (HRN-11)" — cited from HS).

**Current text.** §11 as generated from concordance.yaml 1.0; "Terms owned elsewhere" cite CRISP-AG v3.0 Draft 4, Agentic Delivery Workflow v1.8, SDD v1.0.2, HS v1.1.

**v3.10 text.** §11 regenerated by `generate_glossary.py` from `concordance.yaml` 2.0 with lint passing. Editorial instruction to the generator run, not text: the "Terms owned elsewhere" citations read CRISP-AG v3.0 Draft 5 §…, Agentic Delivery Workflow v1.10 §…, Specification-Driven Design for Agentic Systems v1.0.3 §…, Enterprise Agentic AI Harness Specification v1.2 …, Vendor Control Specification v1.0 Draft 1 §…, Agentic Security Specification v1.0 Draft 1 §…; the STD-owned list gains *Disclosed principal* (H8), *Overturn authority* (H8), *Task validity audit* (S2.1); *Standards watch* (S4.7) gains "…and the vendor watch citing VCS VC-05"; *Proportionality triggers* unchanged; *Reader test* unchanged ("fifteen Appendix C questions").

**Sources.** Design memo §4 (concordance 2.0 owners, new and changed terms); D7 deliverable.

**Cross-references.** PS-11; PS-33; PS-26; Appendix F row "The glossary is generated from concordance.yaml" (evidence string updated to 2.0).

**Phase.** VCS 1 / SEC 1 (concordance 2.0 published with the drafts).

---

## §6 Effect on the worked examples

**The Assembler (Full since v3.8 by T7; Class 1 with Class 4 write controls carried; set v2.0; has not yet called a model).** The security items bite first and hardest, because the Assembler is the system the Security Review examined. S3.7 (PS-16) requires it to declare the isolation boundary it currently lacks — the Review's C-08/E-01 found string-match containment only — and to publish a control-state table in which, on the Review's evidence, the signature, tamper-evidence and replay controls (SEC-01, SEC-04, SEC-03) are honestly *specified* until Phase 1 of the remediation lands, after which they move to *implemented* and, with the Phase 3 corpus, to *demonstrated*; the injection sub-suite (PS-29) cannot show a defended or an undefended rate until the first model-backed run, and the honest H14 statement until then is "unmeasured", not "broken". S3.4 (PS-13) and H14 (PS-19) carry those states. H4 (PS-20) gains two invariants it already satisfies by construction — plan-then-execute from `workflow.yaml` and the dual-LLM reader-test instance — with tests. S1.6 (PS-18) replaces the forgeable HTML-comment delimiter with the SEC-13 fence. S3.1 (PS-21) turns "registry entry created after Gate 2" into an Agent 365 registration record ID, with the legacy API already retired. MRB-1 reaches the Assembler through its harness binding (SDD Principle 11): its `api` and `claude-code` runners load the Managed Runner Baseline, whose hash appears in the AgBOM referenced from the ledger (S3.5, PS-14). On the vendor side, S1.9 (PS-03) needs a Vendor Service Profile reference for Anthropic — consumed directly via Console and, for any Databricks-hosted path, via FMAPI — and for Databricks; the model identifiers still to be pinned at Gate 2 must be pinned per tier with a named successor and a retirement date, and, because the Assembler is a Fable-class consumer, the S4.5 block (PS-05) must record the Covered Models' 30-day retention and its effect on any ZDR posture. S5.5 (PS-07) needs a budget and a cap before the first model-backed run, which Phase 0 of the vendor rollout would have required operationally in any case. The T7 position is unchanged; the worksheet is not re-run for form, only re-signed at the change gate that absorbs v3.10.

**The PCE (Full by T3, T4; Class 3; hub 1.3; Databricks/Claude playbook).** The vendor items bite first. S1.9 (PS-03) requires the PCE's pinned identifiers to be stated per tier and per Geo — the PCE serves EU occupiers, so the EU tier needs an in-Geo substitute on Databricks FMAPI in the Europe Geo or a regional endpoint, because the direct Anthropic API offers no EU inference geo (PS-05) — with named successors and retirement dates, of which `databricks-claude-sonnet-4` → Sonnet 4.6 on 9 Oct 2026 is the live example. S5.5 (PS-07) requires the per-agent and per-service monthly budget, alert threshold and hard cap under HRN-12, the layer that enforces it (Unity Gateway budgets, noting "enforced approximately" and Beta status for external-provider caps), the premium-tier share and its ceiling, the residency multiplier where US-only inference is pinned, and the budget owner and Finance showback; S5.2 (PS-08) makes the cap a halt that holds the unit of work (SDD C-HARD-09 / TERM-06 in Part B terms). S4.5 (PS-05) replaces the PCE's accepted-by-default "data regulation" counterpart with due diligence by reference to the Anthropic and Databricks VSPs, and S4.2 (PS-31) now needs the Art. 6(3) preparatory-task reliance documented before deployment — which the PCE's T4 position already presumes but the crosswalk marked "no per-geography table". S3.7 (PS-16) requires the isolation boundary of the Databricks runtime to be declared — read roots, write roots, egress allowlist, and which processes (Unity Gateway, MCP services, Apps) run outside it — and a control-state table for the S3 controls the crosswalk rated "Partial"; the Class 3 supervisor pattern makes the S1.10 agent-card requirement (PS-37) apply to every internal seam and the sprawl question ("who owns the counterpart; what happens when both sides retry") a required entry. The H8 human of record — the licensed Client Account Lead — gains the disclosed-principal field for any output that reaches a client in the Union (PS-33); the PCE answers No to T6, so overturn authority is not required, but the H8 text records that the ceiling would apply if a task were ever flagged. Nothing in v3.10 changes the PCE's Full form or its T3/T4 answers.

---

## §7 Sources

Findings files consulted (all in `findings/`): F-PRD.md (F-PRD-01..20); F-CURRENCY.md (F-CUR-01..05, 06–08, 17, 18; summary table items 1–18); F-SEC.md (F-SEC-02, -15, -22, -24; also -08, -12, -16, -17, -18, -21 as cited); F-VC.md (F-VC-12, -13; also -01..-08, -10, -11, -14, -17, -18, -20, -22, -23 as cited); F-GOV.md (F-GOV-02, -03, -04, -08, -13; also -01, -05, -06, -14, -15, -17, -18, -19, -20 as cited); F-SDD.md (F-SDD-08, -09, -10; also -01, -15, -18 as cited).

Baseline and adjacent documents: Agentic PRD Standard v3.9 (2026-09-13); Vendor Control Change Set v0.1 §4.1 (PS-1..PS-12) and §5 (phases); Agentic Security Review (2026-09-16) §3, §8.1, §10.1, §11, §12.1, §12.2 and the CTL-01..18 table; design memo (2026-09-19) §1–§6; briefing (2026-09-19); corpus-state note (2026-09-19).

External sources cited in this document (publisher, title, date, URL as recorded in the findings):

- Anthropic Engineering, "Demystifying evals for AI agents", 9 Jan 2026, https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
- Anthropic Engineering, "Quantifying infrastructure noise in agentic coding evals", 5 Feb 2026, https://www.anthropic.com/engineering/infrastructure-noise
- Anthropic Engineering, "Harness design for long-running application development", 24 Mar 2026, https://www.anthropic.com/engineering/harness-design-long-running-apps
- Anthropic, "Model deprecations", https://platform.claude.com/docs/en/about-claude/model-deprecations
- Anthropic, "API and data retention", https://platform.claude.com/docs/en/manage-claude/api-and-data-retention; "Covered models", https://support.claude.com/en/articles/15425695-covered-models; "Data residency", https://platform.claude.com/docs/en/manage-claude/data-residency; Privacy Center, https://privacy.claude.com/en/articles/7996890
- Anthropic, "CISO's guide to agentic AI", 17 Jul 2026, https://claude.com/blog/ciso-guide-to-agentic-ai
- Claude Code docs, "Configure the sandboxed Bash tool", https://code.claude.com/docs/en/sandboxing; "Choose a sandbox environment", https://code.claude.com/docs/en/sandbox-environments; "Configure permissions", https://code.claude.com/docs/en/permissions; "Settings reference", https://code.claude.com/docs/en/settings-reference
- Databricks, "Align judges with humans" (MLflow 3), https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/align-judges; "Supported models (Foundation Model APIs)", 15 Sep 2026, https://docs.databricks.com/aws/en/machine-learning/foundation-model-apis/supported-models
- OpenAI, "Why SWE-bench Verified no longer measures frontier coding capabilities", 23 Feb 2026, https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/
- OpenAI, "Evaluate agent workflows", https://developers.openai.com/api/docs/guides/agent-evals
- OpenAI, *A practical guide to building agents*, 2025, https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf
- Princeton HAL, Reliability Dashboard, https://hal.cs.princeton.edu/reliability/; HAL home, https://hal.cs.princeton.edu/
- Stanford HAI, *AI Index Report 2026*, 14 Apr 2026, https://hai.stanford.edu/ai-index/2026-ai-index-report; ch. 2 PDF https://hai.stanford.edu/assets/files/ai_index_report_2026_chapter_2_technical.pdf
- Gorilla / UC Berkeley, "BFCL V4: Format Sensitivity", 17 Jul 2025, https://gorilla.cs.berkeley.edu/blogs/17_bfcl_v4_prompt_variation.html
- AgentDojo, https://agentdojo.spylab.ai/; Debenedetti et al., arXiv:2406.13352
- Yao, Shinn, Razavi, Narasimhan, "τ-bench", arXiv:2406.12045, 17 Jun 2024, https://arxiv.org/abs/2406.12045
- Rabanser et al., "Towards a Science of AI Agent Reliability", arXiv:2602.16666, v3 2 Jun 2026, https://arxiv.org/abs/2602.16666
- Norman, Rivera & Hughes, "Reliability without Validity…", arXiv:2606.19544, 17 Jun 2026, https://arxiv.org/abs/2606.19544
- Rao & Callison-Burch, "Agreement Metrics for LLM-as-Judge Evaluation: What to Report and Why", arXiv:2606.00093, 2026, https://arxiv.org/abs/2606.00093
- Miller, "Adding Error Bars to Evals", arXiv:2411.00640, 1 Nov 2024, https://arxiv.org/abs/2411.00640
- Weidinger et al., "Toward an Evaluation Science for Generative AI Systems", arXiv:2503.05336, Mar 2025, https://arxiv.org/abs/2503.05336
- Gloaguen et al., "Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?", arXiv:2602.11988, 12 Feb 2026 (rev. 23 Jun 2026), https://arxiv.org/abs/2602.11988
- Bui, "Building Effective AI Coding Agents for the Terminal…", arXiv:2603.05344, 5 Mar 2026 (v3 13 Mar 2026), https://arxiv.org/abs/2603.05344 (abstract only)
- Beurer-Kellner et al., "Design Patterns for Securing LLM Agents against Prompt Injections", arXiv:2506.08837, 2025
- Hines et al., "Defending Against Indirect Prompt Injection Attacks With Spotlighting", arXiv:2403.14720, 2024
- Ma et al., AutoDojo, arXiv:2606.15057; Narisetty et al., arXiv:2606.26479 (adaptive attacks — via F-SEC-17)
- Yu et al., "Habituation at the Gate…", arXiv:2606.22721, 21 Jun 2026, https://arxiv.org/html/2606.22721
- Turan, oversight capacity, arXiv:2606.08919 (via F-GOV-14)
- Otsuka et al., arXiv:2604.23280 (via F-GOV-18)
- agents.md, https://agents.md/; Agentic AI Foundation, https://aaif.io/
- A2A Protocol, specification (latest and v1.0.0), https://a2a-protocol.org/latest/specification/, https://a2a-protocol.org/v1.0.0/specification/; DEV Community post on A2A v1.0.0 (search-only corroboration of 12 Mar 2026)
- Fission-AI/OpenSpec, `docs/concepts.md`, README, releases/latest (v1.13.1, 17 Sep 2026); npm registry metadata for `@fission-ai/openspec`
- GitHub, Spec Kit, https://github.com/github/spec-kit
- OWASP GenAI Security Project, "OWASP GenAI LLM Top 10 2026", 3 Aug 2026, https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/; "OWASP Top 10 for Agentic Applications 2026", 9 Dec 2025, https://genai.owasp.org/2025/12/09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/; "Agent Control Standard (ACS)", 1 Sep 2026, https://genai.owasp.org/resource/agent-control-standard-acs/
- CSA Agentic Trust Framework repository, https://github.com/massivescale-ai/agentic-trust-framework (v0.9.1, 3 Apr 2026)
- IETF RFC 7515, RFC 8785, RFC 9162 §2.1 (via SEC-01, SEC-04)
- EUR-Lex, Regulation (EU) 2026/1744 of 8 Jul 2026, https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng
- European Commission, "Guidelines on transparency obligations for providers and deployers of certain AI systems", https://digital-strategy.ec.europa.eu/en/policies/guidelines-ai-transparency-obligations; "Draft Commission guidelines on the classification of high-risk AI systems", 19 May 2026 (updated 23 Jul 2026), https://digital-strategy.ec.europa.eu/en/library/draft-commission-guidelines-classification-high-risk-ai-systems; "Guidelines for providers and deployers of AI high-risk systems", https://digital-strategy.ec.europa.eu/en/policies/guidelines-ai-high-risk-systems
- White & Case, "EU AI Omnibus enters into force, amending the AI Act", https://www.whitecase.com/insight-alert/eu-ai-omnibus-enters-force-amending-ai-act; "CPPA finalizes rules on ADMT…", 2025, https://www.whitecase.com/insight-alert/cppa-finalizes-rules-admt-risk-assessments-and-cybersecurity-audits-requirements
- Faegre Drinker, "EU AI Act — Commission Confirms Transparency Code of Practice as Adequate…", Jul 2026; Reed Smith, "Transparency obligations for AI-generated content…", 28 Jul 2026; DLA Piper, "EU Commission draft guidelines on classification of 'high-risk' AI systems", Jun 2026; K&L Gates, 31 Jul 2026; Mayer Brown, Jul 2026; AI Act Explorer implementation timeline
- California Privacy Protection Agency, "California Finalizes Regulations to Strengthen Consumers' Privacy", 23 Sep 2025, https://www.cppa.ca.gov/announcements/2025/20250923.html
- Colorado General Assembly, SB 26-189 bill page, https://leg.colorado.gov/bills/sb26-189 (not fetched); Seyfarth Shaw, https://www.seyfarth.com/news-insights/colorado-enacts-artificial-intelligence-replacement-law.html; Crowell & Moring, https://www.crowell.com/en/insights/client-alerts/colorado-hits-reset-on-ai-regulation-sb-26-189-repeals-and-reenacts-the-colorado-ai-act; Finnegan, https://www.finnegan.com/en/insights/articles/colorado-replaces-landmark-ai-act-an-overview-of-the-new-sb-26-189-framework.html
- Baker Hostetler Byte Back, "Illinois Passes Bill to Regulate Use of AI in Employment Settings", Aug 2024; K&L Gates, "Pared Back Version of the Texas Responsible Artificial Intelligence Governance Act Signed Into Law", 24 Jun 2025
- Covington *Inside Global Tech*, "Singapore Updates Model AI Governance Framework for Agentic AI", 18 Jun 2026, https://www.insideglobaltech.com/2026/06/18/singapore-updates-model-ai-governance-framework-for-agentic-ai/ (IMDA v1.5 via secondary)
- Rajah & Tann, "IMDA Issues Discussion Paper on Allocation of Legal Responsibility for AI Agents", 2026, https://www.rajahtannasia.com/viewpoints/imda-issues-discussion-paper-on-allocation-of-legal-responsibility-for-ai-agents/
- Microsoft, *2026 Responsible AI Transparency Report*, 9 Sep 2026, https://www.microsoft.com/en-us/corporate-responsibility/topics/responsible-ai/reports/transparency-report/; SecurityBrief, 2 Sep 2026
- Microsoft 365 Message Center MC1297981 (archive), 1 May 2026, https://mc.merill.net/message/MC1297981; Microsoft Security Blog, "Microsoft Agent 365, now generally available…", 1 May 2026; Microsoft Learn, "Agent registry convergence with Microsoft Agent 365", https://learn.microsoft.com/en-us/entra/agent-id/agent-registry-convergence; "What's new in Microsoft Entra Agent ID"
- Computer Weekly, "NCSC tells organisations to have AI kill switches at the ready", 21 Aug 2026 (secondary; NCSC primary not fetched)
- IMDA, *Model AI Governance Framework for Agentic AI* v1.0, 22 Jan 2026 (PDF as cited in §12 ref 12); v1.5 press release, 20 May 2026

*Agentic PRD Standard v3.9 → v3.10 change document — Draft for review — 2026-09-19 — prepared for David Reed by Claude; decisions of record remain the document owner's — .*
