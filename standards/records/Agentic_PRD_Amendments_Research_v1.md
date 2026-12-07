> **Research record, 2026-09-09.** All forty amendments were accepted and applied; the Standard has since moved to DAS positions (amendment C1's Feng scale is superseded by CRISP-AG §5.1) and ten roles.

# Amendments to the Agentic PRD Outline — Research Findings

**Version:** v1
**Date:** 2026-09-09
**Applies to:** Agentic PRD Outline Derived from PACCA v1 (2026-09-09)
**Source categories admitted (per David, 2026-09-09):** PM canon (SVPG, Amazon PR/FAQ); vendor guidance (Anthropic, OpenAI, Microsoft); standards and regulators (NIST, ISO/IEC, EU AI Act, plus IMDA Singapore and OWASP, which fall in this category); peer-reviewed / arXiv.
**Status:** Proposed. Every amendment is open for David's accept / modify / reject. Nothing below has been applied to the outline yet.

---

## 0. How to read this document

Each amendment carries:

- **ID** — theme letter + number
- **Type** — ADD (new section), MODIFY (change an existing outline section), KEEP (PACCA already does this; the citation is the evidence), NOTE (track, no change yet)
- **Outline section** — the row in the v1 outline it touches
- **Proposal** — what changes
- **Justification** — why, in my words
- **Source** — numbered reference in §9

Where a source is secondary (a law-firm alert, a research note summarizing a standard), it is marked *(secondary)*. Where I could not find an authoritative source for something, I say so rather than assert it.

---

## 1. The form question: consolidated vs. split

David deferred this decision to the research. Here is what the sources say.

### 1.1 Evidence

**PM canon separates document types by purpose and audience.** Cagan distinguishes the PRD from the MRD (the opportunity), from product strategy (2–5 year vision), and from the roadmap; the PRD "describes a particular product release along that path." He also warns that a spec so massive "the product team doesn't even read it" fails, and that the medium matters far less than the content — but that it must be easy to access and updatable throughout the project. [1]

**Amazon's PR/FAQ is deliberately short and is the parent of other documents.** The PR/FAQ is a ~6-page narrative — a one-page press release plus external and internal FAQs — and is the starting point from which other product documents follow. Complex projects use more than one PR/FAQ (Fulfillment by Amazon used two, seller-side and buyer-side). [2][3]

**Regulators and standards bodies define distinct compliance artifacts.** The EU AI Act's high-risk regime (now applying to Annex III stand-alone systems from 2 December 2027, Annex I embedded systems from 2 August 2028, per Regulation (EU) 2026/1744 in force 27 July 2026) imposes obligations around risk management, data quality, transparency, human oversight, accuracy, registration, quality management, monitoring, record-keeping, and incident reporting — each of which generates its own evidence. [4][5][6] ISO/IEC 42005:2025 defines an AI system impact assessment as a repeatable, lifecycle-continuous artifact; ISO/IEC 42001:2023 is a certifiable management system with its own documentation requirements. [7][8]

**Spec-driven development layers machine-readable artifacts.** GitHub's Spec Kit uses a four-phase workflow (Specify, Plan, Tasks, Implement) governed by a `spec.md` and optional `constitution.md`; OpenSpec generates spec deltas (ADDED/MODIFIED/REMOVED requirements) against a persistent baseline so modifications are auditable before code is written. [9] Amazon's Kiro structures a spec into five sections: Goal & Why; What & Success Criteria; All Needed Context; Implementation Blueprint; Validation Loop. [10] `AGENTS.md`, now stewarded by the Agentic AI Foundation under the Linux Foundation (formed December 2025, with Anthropic, OpenAI, Microsoft, Google, AWS as platinum members), is a standard machine-readable instruction file for agents. [11]

**The evaluation suite is a living artifact with its own owner.** Anthropic's guidance is that "an eval suite is a living artifact that needs ongoing attention and clear ownership," that early on "product requirements naturally translate into test cases," and that defining eval tasks is one of the best ways to stress-test whether requirements are concrete enough to build. [12]

### 1.2 What this implies

PACCA's consolidated form works for a solo-authored portfolio system with one author holding all five roles. At enterprise scale, with BIOs, architects, security, and compliance each owning different sections, the sources point toward a **governed document set**: a short narrative at the top (PR/FAQ-style), a PRD core that fits Cagan's four areas, and linked artifacts each owned by the function that maintains it (design record, eval spec, risk/impact assessment, agent identity/registry entry, runbook). The "consolidated PRD" then becomes an index with version control over the set — which is what David's governed AI/ML repository (started 6 Sept 2026) is already designed to hold.

### 1.3 Options for David

| Option | Description | Fits which sources | Cost |
|---|---|---|---|
| A — Consolidated | One document, PACCA-style, all sections | None explicitly; PACCA precedent | Single owner; hard to keep sections current at scale (Cagan's "too much detail" pitfall) |
| B — Hub + spokes | Thin PRD (narrative + purpose + requirements + release criteria) that indexes linked artifacts with their own owners | Cagan, Amazon, EU AI Act, ISO 42005, SDD, Anthropic evals | Requires the repository and role-based ownership David is already building |
| C — Hybrid | Consolidated for small products; hub + spokes above a risk or size threshold | Same as B, plus proportionality | Needs a threshold rule |

**My recommendation is B, with C as the enterprise rule** (a threshold decides which form a given product uses). This is a recommendation, not a decision — see §8.

---

## 2. Theme A — Product core (PM canon)

| ID | Type | Outline § | Proposal | Justification | Source |
|---|---|---|---|---|---|
| A1 | ADD | new §0.5 | Open with a one-page press release written from launch day, plus an FAQ split into external (customer) and internal (feasibility, cost, risk, metrics) questions | Amazon's method forces the customer problem and benefit to be stated in plain language before anything is built; internal FAQ is where feasibility, cost, and risk get answered | [2][3] |
| A2 | ADD | new §3.5 | User profiles (personas), each with goals and tasks; identify the primary profiles and cut the rest | Cagan's step 3: features must map to tasks that map to user goals; PACCA names document audiences but not product users | [1] |
| A3 | MODIFY | §4 | Objectives for this release must be measurable and prioritized, with the measurement method stated for each | Cagan's step 2: "specify exactly what the objectives of this specific product release is, and how they will be measured" | [1] |
| A4 | ADD | new §4.4 | Product principles — a short list of domain-specific decision criteria the whole team uses for trade-offs | Cagan's step 4 (TiVo, eBay examples); resolves trade-offs without re-litigating | [1] |
| A5 | MODIFY | §18 | Requirements state the need, not the solution; described at interaction-design / use-case level; each classified must-have / high-want / nice-to-have and rank-ordered within class; each traced to an objective | Cagan steps 7–8: "what versus how" pitfall; requirements traceability; must-have means "should not ship if even one is not ready" | [1] |
| A6 | MODIFY | §14 → rename "Release criteria" | Expand the NFR table into release criteria covering performance, scalability, reliability, usability, supportability, localizability — each with a true minimum | Cagan: release criteria are "often just hand-waved"; PACCA §14 covers performance and scalability only | [1] |
| A7 | ADD | new §0.6 | Assumptions register and open-questions log, maintained through the project | Cagan step 6 (identify and question assumptions) and step 10 (resolve questions by pointing to the PRD; "if it's not in the PRD, put it in the PRD") | [1] |
| A8 | ADD | new §5.5 | Discovery evidence: what feasibility, usability, and concept testing was done before build, with results | Cagan step 5: validate before engineering begins; Cagan's 2021 warning against PRDs displacing discovery | [1][13] |
| A9 | MODIFY | §2, §22 | The PRD scopes one release; strategy and multi-year roadmap live in a separate, linked document | Cagan: PRD vs strategy vs roadmap are distinct; PACCA's §22 mixes release scope with 18-month horizons | [1] |
| A10 | ADD | new §22.0 | Target window with context and motivation, not a bare date | Cagan: schedule section should explain why the window matters | [1] |
| A11 | ADD | §22 | Reserve a stated percentage (Cagan suggests 10–20%) of each release for engineering foundation work | Cagan's "pay your taxes" pitfall; avoids the re-architecture trap | [1] |

**Confirmation of v1 §5 hypotheses:** personas (A2), success metrics (A3), UX at interaction level (A5), assumptions/dependencies (A7), open questions (A7) — all confirmed. "Non-goals" as a named section: no source mandates it; Cagan's focus/"less is more" discipline and prioritization (A5) cover the same ground. I recommend folding non-goals into A5 rather than adding a section.

---

## 3. Theme B — Evaluation (vendor guidance and peer-reviewed)

| ID | Type | Outline § | Proposal | Justification | Source |
|---|---|---|---|---|---|
| B1 | MODIFY | §11, §18 | Acceptance criteria are written as eval tasks; the PRD links to (or contains) the initial eval suite. Start with 20–50 tasks drawn from real failures; every task must be one where two domain experts would reach the same pass/fail verdict, and must ship with a reference solution | Anthropic: requirements translate into test cases early; ambiguous tasks become noise in metrics; 0% pass across many trials usually means a broken task | [12] |
| B2 | ADD | §11 | Declare two suites: capability evals (start at low pass rate, a hill to climb) and regression evals (near-100%, protect against backsliding); state the graduation rule | Anthropic's capability-vs-regression distinction; regression suite is the PACCA "safety net" formalized | [12] |
| B3 | ADD | §11 | Declare the consistency requirement per use case: pass@k (one success matters) vs. pass^k (every trial must succeed) | Anthropic: "which to use depends on product requirements"; pass^k matters for customer-facing agents | [12] |
| B4 | MODIFY | §11 | Specify grader types per task (code-based, model-based, human); LLM judges must be calibrated against human expert grading before their scores are trusted; grade the outcome, not the path; allow partial credit | Anthropic's grader taxonomy and calibration guidance; rigid step-checking produces brittle tests | [12] |
| B5 | KEEP | §17.6 | PACCA's "≥1 case on each side of every policy gate" | Anthropic: build balanced problem sets — test where behavior should and should not occur; "one-sided evals create one-sided optimization" | [12] |
| B6 | ADD | new §11.5 | Cost-controlled evaluation: report dollar cost per task alongside accuracy; plot accuracy vs. cost; maintain a holdout set | Kapoor et al.: accuracy-only evals reward needlessly complex, costly agents; downstream evaluation should account for dollar cost; inadequate holdouts cause benchmark overfitting | [14] |
| B7 | ADD | new §11.6 | Holistic measurement plan: automated evals (pre-launch, CI), production monitoring (post-launch drift), A/B tests (significant changes), user feedback triage, weekly transcript sampling, periodic systematic human studies for judge calibration; name the eval-suite owner | Anthropic's "Swiss cheese" layering; "no single evaluation layer catches every issue"; suite needs clear ownership | [12] |
| B8 | KEEP | §17.4, §17.9 | PACCA's statistical-power evidence and honest-claims matrix | Kapoor et al. found "absence of statistical significance testing" and "overoptimistic claims" pervasive in agent evaluation; PACCA's discipline is the remedy | [14] |
| B9 | NOTE | §17 | Infrastructure configuration alone can swing agentic benchmark scores by several points | Anthropic engineering, 2026 ("Quantifying infrastructure noise in agentic coding evals"); implies the eval harness itself must be versioned in the PRD | [15] |

---

## 4. Theme C — Autonomy, oversight, guardrails

| ID | Type | Outline § | Proposal | Justification | Source |
|---|---|---|---|---|---|
| C1 | KEEP + MODIFY | §4.2 | Declare autonomy level per task type using Feng et al.'s five levels (operator, collaborator, consultant, approver, observer); state that autonomy is a design decision separate from model capability | Feng, McDonald & Zhang: autonomy is "a deliberate design decision, separate from its capability and operational environment"; PACCA already cites this — make it a required field | [16] |
| C2 | ADD | new §9.5 | Guardrail specification: layered (LLM-based, rules-based, moderation), on input and output; tool actions rated by risk with automatic pause or escalation before high-risk functions | OpenAI: guardrails as "a layered defense mechanism," coupled with auth, access control, and standard security; risk-rated actions trigger pause or human escalation | [17] |
| C3 | ADD | §7 | Human-intervention triggers stated explicitly (failure-rate thresholds, high-risk actions) with graceful handoff behavior | OpenAI: human intervention "is a critical safeguard," especially early in deployment; Anthropic: agents pause for human feedback at checkpoints or blockers | [17][18] |
| C4 | MODIFY | §7 | Tool inventory with standardized definitions, versioned, classified as data / action / orchestration tools | OpenAI: each tool should have a standardized definition; well-documented, tested, reusable tools prevent redundant definitions | [17] |
| C5 | ADD | §4.2 | State the "least agency" posture: autonomy is earned per capability, not a default | OWASP Agentic Top 10 frames least agency alongside least privilege *(secondary summary of OWASP; primary in [19])* | [19][20] |
| C6 | ADD | new §4.5 | Named accountable human for each agent (sponsor/owner), with what they are accountable for | IMDA MGF dimension 2, "making humans meaningfully accountable"; Microsoft Entra sponsor lifecycle "ensures each agent identity has an assigned user responsible" | [21][22][23] |
| C7 | KEEP | §15 | Governed self-improvement with no deployment path | IMDA: human oversight is integral and humans are accountable for agent risks; EU AI Act Art. 14 human-oversight duty *(secondary)* | [21][24] |

---

## 5. Theme D — Identity, security, visibility

| ID | Type | Outline § | Proposal | Justification | Source |
|---|---|---|---|---|---|
| D1 | ADD | new §12.5 | Agent identity and permissions: each agent has its own identity (not a shared service principal), scoped permissions inherited from a blueprint, a sponsor, conditional-access policy, lifecycle and deprovisioning rules, and a registry entry | Microsoft Entra Agent ID treats agents as first-class principals with lifecycle rules; Agent 365 (GA 1 May 2026) is the registry/control plane; NIST's NCCoE concept paper covers agent authentication, authorization, auditing, non-repudiation; Chan et al. propose agent identifiers as a core visibility measure. Directly relevant: the firm is an Azure shop | [22][23][25][26] |
| D2 | MODIFY | §12 | Threat model against the OWASP Top 10 for Agentic Applications 2026 (ASI01 goal hijack, ASI02 tool misuse, ASI03 identity/privilege abuse, ASI05 unexpected code execution, ASI06 memory/context poisoning, ASI07 insecure inter-agent communication, etc.), cross-referenced to the OWASP LLM Top 10 2026 | OWASP's peer-reviewed list, built with 100+ practitioners, is the agent-action threat catalog; the LLM list covers model-level risks | [19][27] |
| D3 | MODIFY | §8, §10 | Memory/RAG poisoning controls stated as requirements; logging detail level declared as an explicit design decision proportional to risk | OWASP ASI06; Chan et al.: level of logging detail is "a key design decision," finer for high-risk environments, with cost and privacy trade-offs | [19][26] |
| D4 | ADD | §0 | Registry entry: the PRD records the agent's inventory identity | NIST RMF implementation starts with inventorying every AI system; Agent 365 provides the enterprise registry *(NeuralTrust is secondary on NIST)* | [22][28] |

---

## 6. Theme E — Risk and compliance mapping

| ID | Type | Outline § | Proposal | Justification | Source |
|---|---|---|---|---|---|
| E1 | ADD | new §13.5 | Risk section mapped to NIST AI RMF functions (GOVERN, MAP, MEASURE, MANAGE) and the Generative AI Profile's 12 risk categories (including confabulation, prompt injection, data privacy) | NIST AI 600-1 (July 2024) is the cross-sectoral profile for generative AI; the most common implementation failure is dropping MEASURE — which the eval sections (Theme B) directly supply *(NeuralTrust secondary on the failure mode)* | [28][29] |
| E2 | ADD | linked artifact | AI system impact assessment per ISO/IEC 42005:2025, linked from the PRD; statement of alignment to ISO/IEC 42001:2023 if the firm pursues it | ISO 42005 is the standard for identifying, evaluating, and documenting impacts on individuals, groups, and society across the lifecycle; 42001 is the certifiable management system it plugs into | [7][8] |
| E3 | MODIFY | §13 | Generalize the regulatory cross-reference: state the EU AI Act risk classification and, if high-risk, map to its obligations with the current binding dates (Annex III: 2 Dec 2027; Annex I: 2 Aug 2028; Art. 50 transparency: applying since 2 Aug 2026) | The firm operates in EMEA; the dates changed on 27 July 2026 and internal documents should no longer call them provisional | [4][5][6] |
| E4 | ADD | new §13.6 | IMDA four-dimension check: (1) bound risks upfront, (2) meaningful human accountability, (3) technical controls and processes, (4) end-user responsibility; address multi-agent systems, third-party agents, and automation bias | Singapore's MGF (22 Jan 2026; updated 20 May 2026) is the first governance framework written specifically for agentic AI; the May update adds access controls, guardrails, human approvals, logging, and monitoring as core components of an agent | [21][30] |
| E5 | NOTE | App. D | Track NIST's AI Agent Standards Initiative (CAISI, 17 Feb 2026): three pillars — industry-led standards, open-source protocols, agent security and identity research. Deliverables expected through 2026 | Anything the PRD standard says about identity, authorization, and logging should be checked against NIST outputs as they land | [25][31] |
| E6 | MODIFY | §13 | Data governance requirements: sources, ownership, retention, lineage, and quality criteria, stated as requirements | EU AI Act high-risk obligations include data quality; NIST GenAI Profile includes data privacy among its 12 risks *(secondary on EU list)* | [6][29] |

---

## 7. Theme F — Document form and machine-readability

| ID | Type | Outline § | Proposal | Justification | Source |
|---|---|---|---|---|---|
| F1 | ADD | companion artifact | A machine-readable companion to the PRD: a structured spec with acceptance criteria as verifiable conditions, an `AGENTS.md`-style instruction file, and spec deltas (ADDED/MODIFIED/REMOVED) for every change | Spec-driven development treats the spec as the source of truth from which implementation, tests, and docs derive; agents consuming the PRD fill gaps with assumptions unless scope is explicit; PACCA's change manifests are already a form of spec delta | [9][10][11][32] |
| F2 | MODIFY | §0 | Completeness test as a required gate: can an engineer build from it, can QA design a test plan from it, and does a fresh reader (human or model) answer the same way the author would | Cagan step 9; Anthropic: two engineers reading the same spec can interpret edge cases differently, and an eval suite resolves the ambiguity | [1][12] |
| F3 | KEEP | §0 | PACCA's reconciliation against the repository and its honesty disclaimer | Kapoor et al. on overoptimistic claims; Cagan on the PRD as the living record of decisions | [1][14] |

---

## 8. Decisions requested

1. **Form** — accept Option B (hub + spokes) with Option C as the enterprise threshold rule, or choose differently. (§1.3)
2. **Amendment triage** — for each of A1–A11, B1–B9, C1–C7, D1–D4, E1–E6, F1–F3: accept, modify, or reject. Shorthand is fine ("accept all A; reject A11; modify C5 — the firm term is X").
3. **Non-goals** — fold into A5 (my recommendation) or keep as a standalone section despite no source mandating it.
4. **Regulatory scope** — confirm whether the OCS Companion is in EU scope, so E3 is either binding or a statement of non-applicability.
5. **Naming** — the enterprise definition needs a name. "Agentic PRD" is David's term; none of the sources use it, which is fine — but it should be defined once in the glossary.

Once these are decided, v2 of the outline applies the accepted amendments, and the firm's application (Phase 2) proceeds against v2 using the Companion document.

---

## 9. References

1. Cagan, M. *How To Write a Good PRD.* Silicon Valley Product Group, 2005. https://www.svpg.com/wp-content/uploads/2024/07/How-To-Write-a-Good-PRD.pdf
2. Bryar, C. & Carr, B. *Working Backwards PR/FAQ Instructions & Template.* workingbackwards.com, 2026. https://workingbackwards.com/resources/working-backwards-pr-faq/
3. Bryar, C. & Carr, B. *The Amazon Working Backwards PR/FAQ Process.* workingbackwards.com, 2026. https://workingbackwards.com/concepts/working-backwards-pr-faq-process/
4. Cloud Security Alliance. *EU AI Act's High-Risk Deadline: Deferred, Not Cancelled.* 1 Aug 2026 *(secondary)*. https://labs.cloudsecurityalliance.org/research/csa-research-note-eu-ai-act-high-risk-deadline-omnibus-20260/
5. Praxikon. *The Digital Omnibus and the postponement of high-risk obligations to December 2027.* 2026 *(secondary)*. https://www.praxikon.com/en/posts/digital-omnibus-high-risk-postponement-december-2027
6. Pinsent Masons. *Rules on 'high-risk' AI to be delayed under EU 'omnibus' deal.* Out-Law, 5 Jul 2026 *(secondary)*. https://www.pinsentmasons.com/out-law/news/rules-high-risk-ai-delayed-under-eu-omnibus-deal
7. ISO. *ISO/IEC 42005:2025 — AI system impact assessment.* https://www.iso.org/standard/42005
8. ISO. *ISO/IEC 42001:2023 — AI management systems.* https://www.iso.org/standard/42001
9. *Building Effective AI Coding Agents for the Terminal: Scaffolding, Harness, Context Engineering, and Lessons Learned.* arXiv:2603.05344, 2026. https://arxiv.org/pdf/2603.05344
10. *Agentic Software Engineering: Foundational Pillars and a Research Roadmap.* arXiv:2509.06216, 2025. https://arxiv.org/pdf/2509.06216
11. Linux Foundation. *Linux Foundation Announces the Formation of the Agentic AI Foundation (AAIF).* Press release, 2025/2026. https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation
12. Anthropic. *Demystifying evals for AI agents.* Engineering blog, 9 Jan 2026. https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
13. Cagan, M. *Discovery vs. Documentation.* SVPG, 25 Aug 2021. https://www.svpg.com/discovery-vs-documentation/
14. Kapoor, S., Stroebl, B., Siegel, Z. S., Nadgir, N., Narayanan, A. *AI Agents That Matter.* arXiv:2407.01502, 2024 (TMLR). https://arxiv.org/abs/2407.01502
15. Anthropic. *Engineering at Anthropic* index — *Quantifying infrastructure noise in agentic coding evals*, 2026. https://www.anthropic.com/engineering
16. Feng, K. J. K., McDonald, D. W., Zhang, A. X. *Levels of Autonomy for AI Agents.* arXiv:2506.12469, 2025. https://arxiv.org/abs/2506.12469
17. OpenAI. *A practical guide to building agents.* 2025. https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf
18. Anthropic. *Building effective agents.* Engineering blog, 19 Dec 2024. https://www.anthropic.com/engineering/building-effective-agents
19. OWASP GenAI Security Project. *OWASP Top 10 for Agentic Applications for 2026.* 9 Dec 2025. https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/
20. Auth0. *Lessons from OWASP Top 10 for Agentic Applications.* 20 Feb 2026 *(secondary)*. https://auth0.com/blog/owasp-top-10-agentic-applications-lessons/
21. Baker McKenzie. *Singapore: Governance Framework for Agentic AI Launched.* 29 Jan 2026 *(secondary; primary is IMDA, 22 Jan 2026)*. https://www.bakermckenzie.com/en/insight/publications/2026/01/singapore-governance-framework-for-agentic-ai-launched
22. Microsoft Learn. *Governing Agent Identities — Microsoft Entra ID Governance.* 16 Jun 2026. https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview
23. Microsoft Community Hub. *What's New in Agent 365: May 2026.* 8 Jun 2026. https://techcommunity.microsoft.com/blog/agent-365-blog/what%E2%80%99s-new-in-agent-365-may-2026/4516340
24. *Trust Without Trusting: A Recomputable Trust Protocol for Autonomous Agents.* arXiv:2605.06738, 2026 (for its summary of EU AI Act Arts. 14–15 as applied to agents).
25. NIST. *Announcing the "AI Agent Standards Initiative" for Interoperable and Secure Innovation.* 17 Feb 2026. https://www.nist.gov/news-events/news/2026/02/announcing-ai-agent-standards-initiative-interoperable-and-secure
26. Chan, A. et al. *Visibility into AI Agents.* FAccT '24; arXiv:2401.13138. https://arxiv.org/abs/2401.13138
27. OWASP GenAI Security Project. *OWASP GenAI LLM Top 10 2026.* 4 Aug 2026. https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/
28. NeuralTrust. *NIST AI RMF 1.0 Implementation Guide for Enterprises 2026.* 25 Jun 2026 *(secondary)*. https://neuraltrust.ai/blog/nist-ai-rmf-implementation-guide
29. NIST. *AI Risk Management Framework* (AI RMF 1.0, Jan 2023; NIST AI 600-1 Generative AI Profile, Jul 2024; Critical Infrastructure profile concept note, 7 Apr 2026). https://www.nist.gov/itl/ai-risk-management-framework
30. Baker McKenzie. *Singapore: IMDA updates Model AI Governance Framework for Agentic AI.* 23 Jun 2026 *(secondary; primary is IMDA, 20 May 2026)*. https://www.bakermckenzie.com/en/insight/publications/2026/06/singapore-imda-updates-model-ai-governance-framework-for-agentic-ai
31. Cloud Security Alliance. *NIST AI Agent Standards: What It Means for Enterprise Security.* 4 Aug 2026 *(secondary)*. https://labs.cloudsecurityalliance.org/research/csa-research-note-nist-ai-agent-standards-initiative-2026040/
32. Augment Code. *What Is Spec-Driven Development?* 23 Apr 2026 *(secondary)*. https://www.augmentcode.com/guides/what-is-spec-driven-development

---

*v1 — 40 amendments across six themes; 32 references. Awaiting David's triage before v2 of the outline is produced.*
