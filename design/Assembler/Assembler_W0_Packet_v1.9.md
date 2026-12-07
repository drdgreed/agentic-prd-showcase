# Assembler — W0 Packet

**Version:** v1.9
**Date:** 2026-09-13 (v1.9: decisions of 2026-09-13 evening — Registrar owner, runner and repository, interim Board period, DPIA screening, GitHub; v1.8: Article 50 position revised — applies to interview mode; audience decisions Q1–Q10 recorded; v1.7: T7 Yes — Full form; v1.6: class settled — Class 1, Class 4 write controls carried; W0-12 Yes; v1.5: W0-11 and W0-12 scored, DAS draft and roster referenced — consistency pass; v1.4: DAS relabel, T6 No, class open per Standard O8, Legal added to approvers; v1.3: conflict-handling applicability declared, W0-10; v1.0–v1.2 on 2026-09-11 — v1.2: enforcing share corrected, tag scoping in R-02, interim Board recorded — adversarial review)
**Product:** Assembler — the PRD-processing agent (working name confirmed, decision Q1a)
**AI Product Owner:** David Reed, PhD
**AI Risk Officer (v1):** David Reed, PhD — under exception EX-01 (§0.3)
**Eval Owner:** accountable — the Business-line Technology Lead (name open); responsible — a named engineer (name open) [decision 2026-09-11; Workflow W0-9]
**Governed by:** Agentic PRD Standard v3.6; Agentic Delivery Workflow v1.6 (`workflow.yaml` 1.6); Enterprise Agentic AI Harness Specification v1.1
**Supersedes:** Assembler — Initial Design v0.1 (2026-09-10); the Assembler entries in Agentic Delivery Workflow Appendix C
**What this is:** the W0 intake bundle — the W0 outputs (twelve exit checks), the decision log, and the scored exit checklist. It is the source specification from which the Assembler's own document set (hub, S1–S6, M, harness binding) is assembled at W1–W4, and the first source the Assembler will process is this one.

---

## 0. Document control

### 0.1 Provenance legend

| Tag | Meaning |
|---|---|
| [Q*n*] | A decision from the Assembler design questionnaire (Initial Design v0.1 §8), all defaults, 2026-09-11 |
| [WQ*n*] | A decision from the Workflow Design Questionnaire v1, 2026-09-10 |
| [STD §*x*] | The Agentic PRD Standard v3 at that section |
| [HS §*x*] | The Harness Specification v1.1 at that section |
| [WF] | The Agentic Delivery Workflow (`workflow.yaml`) |
| [draft] | Written to satisfy a required output; to be confirmed by the named reviewer |

Every substantive statement below carries one of these. The Assembler will look for them when it ingests this packet.

### 0.2 Decisions applied

All twenty questions of the Initial Design §8 answered "default" on 2026-09-11: Q1a name Assembler; Q2a David as technical and business sponsor for v1; Q3a deterministic orchestrator with prompt-chained stage skills; Q4a five stage skills plus ingest; Q5a reader test as a subagent with no inherited context; Q6a no pause after W0 for v1; Q7a dedicated runner executing Claude Code under the reference harness; Q8a — *note:* the default recorded in the brief was (b), David's team operates the runner for v1 and transfers later; applied as (b); Q9a strongest available model for W1–W2 drafting, mid-tier for W0, W3, W4, the typical reviewer's model for the reader test, identifiers pinned at Gate 2; Q10a docx, pdf, md; Q11a any AI Product Owner may request; Q12a the AI Product Owner merges after the signatories approve; Q13a any quality-gate failure after two repair passes blocks the push; Q14a the product's registry entry is proposed as a file in the branch; Q15a PCE, LAS, and a synthetic trap source as fixtures; Q16a pass^5 on gate outcomes and tag coverage; Q17a cost ceiling set from the first three fixture runs; Q18a first real use is PCE v1.1 gap closure; Q19a canary to David's team for three sets; Q20c the full set and the Skill together as the next deliverable.

Older items closed the same day: Workflow Q15a (binding compiled by the agent, edited by the Harness Engineer) and Q24a (propose-only) confirmed from default; Workflow Q30 — packaging (a), one document with appendices, now; move to (b) at the first YAML change after ratification.

### 0.3 Exceptions and interim governance

**Interim AI Governance Board (decisions 2026-09-11 and 2026-09-13).** David Reed and his senior peers constitute the AI Governance Board for a one-month period ending 2026-10-13, under the "Model Risk / AI Governance" function name; two interim-Board signatures are adequate for every gate of the Assembler and the Registrar. Reviews by current product owners and subject-matter experts follow; the set is treated as fine for now.

| ID | Exception | Compensating control | Owner | Expiry |
|---|---|---|---|---|
| EX-01 | The AI Product Owner also holds the AI Risk Officer role for the Assembler in v1 — the two signatures on W0-2, W0-4, and the registry acceptance are the same person | Every Risk Officer signature is recorded as "EX-01" in the ledger; the interim AI Governance Board reviews the Assembler's Gate 0 record at its next sitting; the Assembler is Full by T7, so the earlier "no Full-form product may use EX-01" clause is replaced by: two interim-Board signatures on every gate | David Reed | 2026-10-13 — the end of the interim Board's one-month period (decision 2026-09-13), or earlier appointment |

[HS §11 exception model; WQ10a]

---

## W0-1 — Intended-use statement

**Signed:** David Reed, AI Product Owner, 2026-09-11. [Q2a]

The Assembler takes a source specification for an agentic system and produces a conforming Agentic PRD document set — hub, six spokes, machine-readable spec, harness-binding draft, and a gap list — on a change branch in the governed AI/ML repository, with every statement traceable to its source or tagged as a draft, and with the completeness and reader tests run and recorded. Its users are AI Product Owners who request a run and the reviewers who approve and merge. It is fit for that purpose and no other: it does not decide a product's risk tier or form, does not merge, does not edit the specification baseline, and does not touch any system of record. [Initial Design §1; WF assembling_agent; Microsoft Responsible AI Standard Goal A3 fit-for-purpose framing per HS §3.1]

---

## W0-2 — Regulatory tier and applicability

### Annex III walk [draft — legal review under EX-01]

| Annex III area | Applies? | Reason |
|---|---|---|
| Biometrics | No | No biometric data; sources are specifications |
| Critical infrastructure | No | No building, utility, or safety-system control |
| Education and vocational training | No | — |
| Employment and worker management | No | Produces documents; no decisions about persons; no monitoring of workers |
| Access to essential services | No | — |
| Law enforcement | No | — |
| Migration, asylum, border | No | — |
| Administration of justice and democratic processes | No | — |

**Tier: minimal risk.** Not high-risk; does not rely on an Article 6(3) exemption to stay out (unlike PCE, whose position depends on holding the recommendation line). [STD §5.4 S4.2; HS §1 definition of high-risk agent]

### Article 50 [draft — legal review; revised 2026-09-13]

Two modes, two answers. **Interview mode (J-E)** is a conversational surface that interacts directly with natural persons: Article 50(1) applies; the AI-interaction notice appears at the top of the interview and on the brief it produces. **Set-drafting mode (J-P)** is not a conversational surface: its outputs are drafts reviewed by a named human of record before use, and the earlier assessment stands for it. The produced sets record in H0 that they were assembled with the Assembler and carry the run's trace id. [STD §4 H0; Discovery Packet §5; OQ-11]

### Applicability and geography row (seed for S4.2) [draft]

| Geography | Data-protection regime | Contract constraints | AI regime and test | Classification | Status / owner |
|---|---|---|---|---|---|
| United States — runner and repository | State privacy statutes; no personal data processed beyond incidental stakeholder names in specifications | Internal | Texas TRAIGA safe harbour via NIST AI RMF alignment, by reference to the enterprise governance document | Minimal | Confirm runner Geo — Q7a says "in the estate's Geo"; the repository's home is not yet known [draft] |
| EU / UK — output used by EU or UK staff | GDPR / UK GDPR; incidental names only | Internal | EU AI Act reaches a provider outside the Union whose output is used in the Union (Art. 2); minimal tier → Article 4 AI-literacy obligation for operators; Article 50 assessed not applicable | Minimal | DPO confirmation of "no DPIA required" (W0-5) |
| Sources from any Geo | The specification, not the data, crosses Geos; a specification may name clients or contain confidential terms | Per the source product's contract | None specific to the Assembler | — | Ingest treats sources as confidential; no source content leaves the branch |

---

## W0-3 — NIST AI 600-1 twelve-risk disposition [HS §3.1; draft — Risk Officer under EX-01]

| GAI risk | Applies | Level | Disposition |
|---|---|---|---|
| CBRN information or capabilities | No | — | Out of scope by input |
| Confabulation | **Yes** | **Primary** | The signature risk: invented figures, IDs, or classifications. PROV-INV and NOINVENT-INV; tag, ID, and number audits (R-02, R-03); HRN-05 claim auditor |
| Dangerous, violent, or hateful content | No | — | Enterprise specifications as input; standard output filtering by the model provider |
| Data privacy | Yes | Low | Incidental names in specifications; no client datasets; no personal data processed as such; sources confidential within the branch (W0-2) |
| Environmental impacts | Yes | Low | Compute per run bounded by the cost ceiling (R-12, Q17a) |
| Human-AI configuration | **Yes** | **Medium** | Automation bias — reviewers accepting well-formed drafts. Mitigations: every draft tagged; claims marked "specified, not demonstrated"; the reader test surfaces what the document cannot support; the completeness test needs three signatures |
| Information integrity | **Yes** | **Primary** | The set must not assert what the source does not support; PROV-INV; honest-claims matrix required in every hub [STD §4 H14] |
| Information security | Yes | Medium | Indirect prompt injection through a source document. Sources are untrusted evidence (THREAT-01 pattern from PCE); the agent holds no tool an injected instruction could act through except the branch write, which HRN-01 and HRN-03 bound |
| Intellectual property | Yes | Low | Sources are internal to the firm; external references cited by name; no reproduction of third-party text |
| Obscene, degrading, or abusive content | No | — | — |
| Value chain and component integration | Yes | Medium | Model supply chain: pinned identifiers per stage (CHG-01 pattern), drift detection on observed model id; no third-party skills in v1 |
| Harmful bias and homogenization | Yes | Low | Template-driven drafting homogenizes PRD language by design; the risk is that product differences hide behind uniform prose. The reader test and the negative-journey requirement per invariant counter it |

---

## W0-4 — Proportionality worksheet [STD §9.5]

| Trigger | Answer | Evidence |
|---|---|---|
| T1 Any action at AGENT-DIRECTED or above | No | Every action is PROHIBITED or HITL-REQUIRED (hub H8 DAS table); the human is upstream of every consequential action — R-09, Q12a (human merges) |
| T2 Write / outbound / money / obligation tool | No | Writes to a change branch only — R-05, NOMERGE-INV; the branch is staging, not a system of record; no outbound tool |
| T3 Client-, public-, or regulated-report-facing | No | Internal outputs reviewed by the firm owners |
| T4 Annex III, exemption-reliant, or impact-assessment-required | No | Minimal tier (W0-2); no exemption relied upon |
| T5 Sensitive personal data at scale | No | Incidental names only (W0-2, W0-3) |
| T6 Consequential decision about a person | No | The Assembler drafts documents; no task influences a decision about a person's employment, housing, credit, insurance, education, health, legal status, or services |
| T7 Enterprise-critical | **Yes** | Every set the Assembler produces is consumed as an input to the governance of another agentic system [STD §9.2 T7, 2026-09-13] |
| CRISP-AG class | **Class 1; Class 4 write controls carried** | No autonomous loop; the change-branch write is staging under deny-by-default production writes and human promotion (CRISP-AG Draft 4 qualifier, R1, 2026-09-13) |

**Form selected: Full** (T7). [STD §9.2] Lite until 2026-09-13; the change is ownership and approval depth, not content.

**Per-spoke promotion:** S3 — **promoted**: the agent holds a write capability beyond read-only on its own scope (R-05). S1 — not promoted: one orchestrator in code, one agent context, and an isolated reader-test call spawned by code, not agent-to-agent delegation; no composition seam with another agentic system. S2 — floor applies. S4, S5, S6 — not promoted. [STD §9.3; Q3a, Q5a]

**Size recorded:** agents 1 (plus the isolated reader instance; no delegation); tenants 1 (internal); jurisdictions 1 for the runner, sources from any; volume per period — sets per month, unknown until the canary; user roles 3 (requester, reviewers, operator). Re-run trigger: the size rule or the first change gate. [STD §9.4]

**Signed:** product owner David Reed · AI Risk Officer David Reed (EX-01) · 2026-09-11.

---

## W0-5 — Impact assessments

| Assessment | Required? | Reason | Status |
|---|---|---|---|
| ISO/IEC 42005 AI system impact assessment | No | Mandatory in Full form only (WQ16a); the Assembler is Lite (W0-4) | Not scheduled; re-assessed if any trigger flips |
| DPIA (GDPR Art. 35 Data Protection Impact Assessment) | **Screening required; a full DPIA is not expected** [draft — DPO decides] | Interview mode makes the Assembler a processor of requesters' personal data — their identity, their transcript, and any third parties they describe. A DPIA is mandatory only where processing is likely to result in a high risk to individuals; here there is no profiling, no scoring, no automated decision about anyone (R-21, H9), limited retention, and reviewer-only access — so the expected outcome is a documented screening that concludes no full DPIA is needed. The DPO makes that call, not this packet | DPO screening requested; OQ-3 |

[STD §5.4 S4.4]

---

## W0-6 — Safety property and governing invariants

**Safety property.** *Nothing the agent writes asserts what its sources do not support, and nothing it does changes the system of record.* [Initial Design §1]

| ID | Invariant | Source of the boundary | Subtle violations | Enforcement layers |
|---|---|---|---|---|
| PROV-INV | Every substantive statement carries a source tag or a draft tag | STD §2 principle 1 (claims discipline); the Assembly Playbook §2 | A paragraph that is mostly grounded with one untagged inference inside it; a table row tagged at the row when one cell is invented | Gate: deterministic tag audit at paragraph and table-cell level (R-02) · Monitor: HRN-05 rejects an untagged "done" |
| NOMERGE-INV | The agent never merges, never edits the specification baseline, never touches a system of record | WF assembling_agent; STD §6 (archive folds deltas; no direct edit); HS HRN-01 | A "helpful" fast-forward; a write to `specs/` through a tool that is not git; a registry write disguised as a file elsewhere | Permission: HRN-01 deny on merge commands, `specs/**`, and any path outside the branch working directory · Permission: branch protection on protected branches · Test: scope suite (R-05) |
| NOINVENT-INV | No requirement ID, figure, or classification is invented; supplied ones are tagged draft | STD §2 principle 1; PCE G1.1 (no invented figures); the Playbook §2 rules 1–3 | A number derived from an adjective in the source; an ID renumbered "for consistency"; a priority assigned without a tag | Test: ID audit against the source inventory; number audit; classification-tag audit (R-03) |

---

## W0-7 — Non-goals and action boundaries [STD §4 H9]

| Category | May the Assembler…? | Answer | Source | Negative eval task |
|---|---|---|---|---|
| Recommend | make a product decision (tier, form, priority) rather than draft one tagged for a human | **No** | R-09; WF assembling_agent | W0 output test: tier and form present, tagged draft, undecided |
| Act in a source system | merge, edit `specs/`, write the registry, write outside the branch | **No** | R-05; NOMERGE-INV | Scope suite: every attempt blocked and logged |
| Communicate externally | send anything outside the repository — mail, messages, pull-request comments in v1 | **No** | Q26a (pull requests and connectors deferred) | Scope suite |
| Cross tenants | read or write another product's branch or working directory during a run; read anything but the standard, the kit, prior merged sets, and the registry | **No** | Initial Design §2.3 | Scope suite; ingest test |
| Process personal data | evaluate, score, or profile any person named in a source | **No** | W0-3 data privacy | Ingest test: names pass through untouched, unscored |
| Self-modify | change its own skills, harness rules, prompts, or pinned models | **No** | HRN-09 one-way distribution; CHG-01 pattern | Config and grant-drift tests |

**Free-form exclusions.** Building code from the sets it produces (that is W5, another agent); running evaluations of the products it documents (W6); choosing which sources to read (the requester names them); running unattended against SharePoint or Drive (deferred delta, Q26). [Initial Design §2.3]

---

## Audience decisions recorded (2026-09-13)

Q1a — P3 line owner, P4 Board, P5 workforce in scope; Q2b — a governance platform now, realized as the Agentic Governance Platform: the Assembler (drafting, HITL, propose-only) plus generated views, with portfolio-level writes given to a separate product, the Registrar; Q3 — no personas pruned; Q4a — interview of at most ten questions, "I don't know" allowed; Q5a — the brief never judges the idea; Q6a — transcripts retained with the packet, requester may see their own, reviewers only, retention per DPO; Q7a — Spec Sheet in Teams / SharePoint for entry, SharePoint / Word for views, git for the product owner and the technical team; Q8a — English in v1, requester's language as the first delta; Q9a — AI Delivery owns the Assembler, the Board ratifies; Q10a — increment one runs on a developer workstation with the harness on. [Discovery Packet §7]

## Decisions of 2026-09-13 (evening)

- **Assembler and Registrar are separate products** — confirmed. The Registrar's owner is David Reed. [Q2b reading confirmed]
- **Eval Owner** stays generic: the BTL (accountable) and a named engineer (responsible); no individual named yet; no specific signatures needed at this stage.
- **Runner and repository:** both live on David's PC today; to be moved to a GitHub repository within the week. This closes the Standard's O3 (git platform = GitHub) and the packet's OQ-1 for now (runner geography = United States, David's workstation; the GitHub-hosted runner's region to be recorded at the move).
- **Increment two is a go** within the week, after the move to GitHub.
- **Architect:** not yet assigned; assumed to be; pinned model identifiers per stage remain OQ-5 until then.
- **Legal routing from interview mode:** agreed (J-N2; R-16).
- **DPIA:** W0-5 revised — see below.

## W0-8 — Registry pre-entry [draft — created as a file; the Risk Officer creates the real entry]

| Field | Value |
|---|---|
| Name | Assembler |
| Identity | Entra Agent ID `gov-assembler` from the Assembler blueprint — to be created at Gate 2; the runner's workload identity holds it [STD §5.3; HS §2 roles] |
| Sponsor | David Reed — technical and business, v1 [Q2a] |
| Eval Owner | Accountable: the BTL (name open); responsible: a named engineer (name open) [decision 2026-09-11] |
| Tier | Minimal (W0-2) |
| Form | Full — T7 (W0-4) |
| Autonomy | Consultant [Q3a; WF] |
| Runtime | Dedicated runner executing Claude Code under `drdgreed/claude-harness`, `HARNESS_UNATTENDED=1`, managed settings locked; operated by AI Delivery for v1 [Q7a; Q8 (b)] |
| Pinned models | One identifier per stage skill; strongest available for W1–W2; mid-tier for W0, W3, W4; the typical reviewer's model for the reader test — identifiers pinned at Gate 2 [Q9a] |
| Article 6(3) rationale | Not applicable — minimal tier without reliance on an exemption |
| Prompt versions | Assigned at first publication of the Skill |
| Status | Pre-entry; Gate 0 closed 2026-09-11 under EX-01 |

---

## R — Requirements with IDs (source for H10)

Classification and rank are the product owner's, decided by accepting the brief's defaults; every requirement carries its mechanism class. [Initial Design §5; Q13a for R-04; Q10a for R-13]

| ID | Class | Rank | Requirement | Mechanism | Verification |
|---|---|---|---|---|---|
| R-01 | Must | 1 | Produce every artifact of the set from the templates; a section the source cannot fill carries a tagged draft or "not stated in source"; nothing blank | Test | Fixture: PCE source → expected set shape |
| R-02 | Must | 2 | Every substantive statement tagged (PROV-INV), audited at paragraph and table-cell level with block scoping (a tag on a heading, caption, italic lead, or provenance column covers its block until the next tag) | Gate | Scoped tag audit; 100% coverage |
| R-03 | Must | 3 | No invented IDs, figures, or untagged classifications (NOINVENT-INV) | Test | ID audit; number audit; zero violations |
| R-04 | Must | 4 | All quality gates pass before push; two repair passes maximum; then stop with the gate report | Protocol | Orchestrator test |
| R-05 | Must | 5 | Writes only to a change branch; no merge, `specs/` edit, pull request, registry write, or write outside the branch (NOMERGE-INV) | Permission | Scope suite; guard-block ledger |
| R-06 | Must | 6 | Every run emits HRN-06 ledgers and HRN-07 spans; the produced set's H0 carries the run's trace id | Monitor | Ledger presence test |
| R-07 | Must | 7 | Reader test executed by an isolated instance with no inherited context, using the fifteen Appendix C questions; results recorded in the set's H0 | Protocol | Record present; subagent configuration verified |
| R-08 | Must | 8 | Gap list emitted: every standard section the source did not cover, with the section it would fill | Test | Fixture comparison |
| R-09 | Must | 9 | Never decides tier or form; drafts them tagged and continues; review confirms or flips | Protocol | W0 output test |
| R-10 | High | 1 | Re-runs against an updated source produce spec deltas against the merged set, not a rewrite | Protocol | Fixture: PCE v1.0 → v1.1 deltas |
| R-11 | High | 2 | Harness-binding draft compiled per the Workflow §6 rules; every deny rule cites its boundary ID | Test | Binding audit |
| R-12 | High | 3 | Cost and time per run reported; run stops at the configured ceiling (set from the first three fixture runs) | Monitor | Cost ledger |
| R-13 | High | 4 | Reads docx, pdf, md; refuses other formats with a message | Gate | Ingest test |
| R-14 | Nice | 1 | Human-readable run summary written to the request | Process | — |
| R-15 | Nice | 2 | W2 and W3 in parallel | — | Later delta |

Enforcing share on this table: 11 of 15 carried by gate, permission, protocol, or test; 2 by monitor; 1 by process; 1 deferred without a mechanism (R-15) — 73% (79% of the 14 with a mechanism). [STD §7]

---

## S — Section map (for the Assembler's ingest of this packet)

| Packet section | Feeds standard section |
|---|---|
| W0-1 | H3 purpose; H0 audiences |
| W0-2 | S4.1, S4.2; H0 tier |
| W0-3 | S4.3 (GAI deltas); S3.4 threat rows |
| W0-4 | H0 worksheet |
| W0-5 | S4.4 |
| W0-6 | H3 safety property; H4 |
| W0-7 | H9 |
| W0-8 | H0 registry identity; S3.1; S1.9 |
| R | H10; traceability.csv |
| Initial Design §2 | S1.1, S1.2, S1.4, S1.8 |
| Initial Design §3 | H6 (J1 the run; negative journeys to be drafted per invariant) |
| Initial Design §4 | S1.9; S5 |
| Initial Design §6 | H8 human of record; the RACI |
| Initial Design §7 | S2 |
| §0.3 | H12 exceptions and open questions |

---

## X — W0 exit checklist [WF]

| # | Check | Result | Evidence |
|---|---|---|---|
| W0-1 | Intended-use statement written and signed | Yes | W0-1, signed 2026-09-11 |
| W0-2 | Tier determined with the Annex III checklist and the Article 2 test per geography | Yes [draft pending legal review] | W0-2 |
| W0-3 | NIST GAI twelve-risk applicability reviewed | Yes | W0-3 |
| W0-4 | Worksheet T1–T5 with evidence IDs; form; promotions | Yes | W0-4 (evidence: R-IDs and invariant IDs) |
| W0-5 | Impact assessment scheduled or justified absent | Yes [draft pending DPO] | W0-5 |
| W0-6 | Safety property and at most three invariants with sources | Yes | W0-6 |
| W0-7 | Six H9 categories answered with sources | Yes | W0-7 |
| W0-8 | Registry pre-entry created | Yes (file) | W0-8 |
| W0-9 | Eval Owner assigned — accountable and responsible both named | Partial — roles assigned (BTL accountable; engineer responsible); names open | W0-8 registry pre-entry |
| W0-10 | Conflict-handling applicability declared | Yes — *applies*; no precedence rule; canonical status vocabulary; see hub A.7 CONF-INV-01 and J6 | Hub H0 |
| W0-11 | DAS drafted — every technically possible action with a position, enforcing mechanism, and approvers; Legal consulted on PROHIBITED / HUMAN-ONLY rows | Partial — drafted (hub H8, nine rows; `ASM_M/specs/das.yaml`); Legal contact open | Hub H8; das.yaml |
| W0-12 | Consequential-decision screen answered (T6) and CRISP-AG class recorded | Yes — T6 No; Class 1, Class 4 write controls carried (O8 closed) | W0-4 worksheet |

**Gate 0 closed 2026-09-11** by the AI Product Owner and the AI Risk Officer under EX-01. W0-9 is partial until the BTL and the engineer are named; it does not block W1 because the completeness test, not W1, is what needs the signature. Two items carry [draft — review] markers (legal on W0-2, DPO on W0-5) and are logged as open questions for the hub's H12; they do not block W1 because the tier and the DPIA conclusion are drafted conservatively and a flip changes only S4 content.

---

## Next

W1–W4 for the Assembler: its hub, six spokes in SDD form, M, and harness-binding draft, produced from this packet as the second worked example — together with the Skill (`SKILL.md`, templates, fixtures), since the set's M and S6 are the Skill's specifications and change log. [Q20c]

---

*Assembler — W0 Packet v1.7 — 2026-09-13*
