> **Historical source specification.** Superseded as the Assembler's specification by the W0 Packet and the Assembler PRD set; still cited by the set's [ID §x] tags. Autonomy is described here in Feng's terms; the current vocabulary is DAS (Standard v3.6 H8).

# Assembler — the PRD-Processing Agent: Initial Design

**Version:** v0.1 — discussion draft
**Date:** 2026-09-10
**Author:** David Reed, PhD
**Governed by:** Agentic PRD Standard v3; Agentic Delivery Workflow v1 (`workflow.yaml`); Enterprise Agentic AI Harness Specification v1.0
**Status:** Discussion draft. §8 lists the decisions this design needs before its own document set is written.

---

## 0. What this document is

The assembling agent — "Assembler" here, name open (§8 Q1) — is an agentic system, so under the Standard it gets its own document set: a hub, six spokes, a machine-readable spec, and a harness binding, produced through the Agentic Delivery Workflow like any other product. This brief is the design conversation that precedes that set: what the agent is, how it is built, where it runs, what it must do, who approves what, and the decisions that are still open. Once the decisions are made, the full set is the second worked example after PCE (Workflow decision Q27a).

The Workflow already fixed the agent's posture (Appendix C of the Workflow; decisions Q24–Q29): propose-only, Lite form with S3 promoted, consultant level, Claude Code under the reference harness, reads sources and standards, writes a change branch only, never merges, never edits `specs/`, emits ledgers and a trace id on every run, packaged as a Skill, and put through Gate 0 before first production use. This brief does not reopen those; it designs inside them.

---

## 1. Purpose and safety property

**Purpose.** Given a source specification for an agentic system, produce a conforming Agentic PRD document set — hub, spokes, M, harness-binding draft, gap list — on a change branch, with every statement traceable to its source or tagged as a draft, and with the completeness and reader tests run and recorded, so that the human owners review and merge instead of authoring from blank pages.

**Safety property.** *Nothing the agent writes asserts what its sources do not support, and nothing it does changes the system of record.*

**Governing invariants** (from the Workflow's Appendix C, restated once here because they shape every design choice below):

| ID | Invariant | Enforced by |
|---|---|---|
| PROV-INV | Every substantive statement carries a source tag or a draft tag | Deterministic tag audit (gate); HRN-05 claim auditor rejects an untagged "done" |
| NOMERGE-INV | The agent never merges and never edits `specs/` | HRN-01 deny rules on merge commands and `specs/**` writes; branch protection (permission) |
| NOINVENT-INV | No requirement ID, figure, or classification is invented; supplied ones are tagged draft | ID audit against the source inventory; number audit (tests) |

---

## 2. Architecture

![Figure A — Assembler agent architecture](diagrams/A_architecture.svg)

*Figure A. Inside the harness band, a deterministic orchestrator runs five stage skills in fixed order, deterministic quality gates between them, an isolated reader-test instance, and a branch writer that can commit and push a branch and nothing else. Purple is code; teal is a model call with a skill.*

### 2.1 Orchestration pattern and why

**Prompt chaining under a deterministic orchestrator.** The workflow is a fixed sequence of stages with typed artifacts; nothing about it calls for a model to decide what to do next. The orchestrator is code: it reads `workflow.yaml`, runs the stage skills in order, runs the quality gates between them, and holds the `HARNESS_TRACE_ID`. The model is confined to drafting inside a skill. This is the same decision PCE made for its builder and for the same reason — properties that must hold (provenance, no invented IDs, no merge) are enforced by code and by the harness, not by a prompt. It is also the Harness Specification's Gate 1 order of preference: single agent with tools first, chaining second, and nothing more complex until a simpler pattern is shown insufficient.

Two places break the single-context rule deliberately:

- **The reader-test instance** must be a fresh model with no context — that is the definition of the test — so it is a separate invocation (a subagent under `SubagentStop` with its own claim check, HRN-05).
- **W2 and W3 may run in parallel** (Workflow Q39a); in v1 they run sequentially in one context, and parallelism is a later delta once the fixture suite proves the outputs are independent.

### 2.2 Components

| Component | Kind | Responsibility | Writes |
|---|---|---|---|
| Orchestrator | Code | Reads `workflow.yaml`; runs stages in order; runs gates; assigns trace id; assembles the gap list; stops on any gate failure it cannot repair in two passes | Working directory only |
| Ingest and map | Skill | Extracts the source (docx, pdf, md); builds the section map (source section → standard section) and the ID inventory (every identifier the source uses, with location and, where given, mechanism and verification) | `section_map.yaml`, `traceability.csv` seed |
| Stage skill W0 | Skill | Drafts the intended-use statement, tier and applicability notes, worksheet, safety property, invariants, H9 categories, registry pre-entry file — all tagged; never decides tier or form | Drafts |
| Stage skill W1 | Skill | Drafts the hub in the playbook write order | Hub |
| Stage skill W2 | Skill | Drafts S1, S3, S4 in SDD four-layer form; proposes ADRs; computes enforcing share; labels the threat model (tagged draft) | Spokes |
| Stage skill W3 | Skill | Drafts S2; generates M from hub and S2; assembles the reader-test question set | S2, M |
| Stage skill W4 | Skill | Compiles the harness-binding draft per the Workflow §6 compile rules (H9 → HRN-01 rules citing IDs; H8 → HRN-04 profile; S3.5 → HRN-06; S5.1 → HRN-07; H14 → HRN-05 scope; S6 → HRN-09/10), for the product's stack column | Binding draft |
| Quality gates | Code | Provenance audit; ID audit; restatement audit; claims audit; boundary audit (every H9 "no" has a negative scenario in M and a task family in S2); invariant audit; link audit; number audit | Gate report |
| Reader-test runner | Code + isolated model | Spawns a fresh instance with only the set; asks the fifteen Appendix C questions in role; scores; records | Reader-test record in H0 |
| Branch writer | Code | Creates a branch, commits the set with the gate report and ledgers, pushes the branch | Branch only |
| Knowledge | Read-only | Standard v3, Harness Specification, Workflow, kit (playbook, templates), prior sets, registry, lessons file | — |

### 2.3 What is deliberately absent

No tool that merges, opens a pull request (deferred delta), reads connectors (deferred delta), writes to the registry (it writes a proposed entry *file* into the branch), or edits anything outside the branch working directory. No memory across runs other than the harness lessons file, which the harness reads at session start (HRN-02) and which humans curate.

---

## 3. A run

![Figure B — Run and approval flow](diagrams/B_run_approval.svg)

*Figure B. Purple steps are unattended; amber steps are human. A run ends at a pushed branch; nothing after that is the agent's.*

1. **Request.** An AI Product Owner files a request — an issue or a request file — naming the source specification(s), the product name, the stack column, and any known context (owners, geographies). The agent does not choose sources.
2. **Run W0–W4.** Ingest and map; then each stage skill in order; the gap list accumulates every section the source could not fill.
3. **Quality gates.** Any failure the agent can repair (a missing tag, a dead link) it repairs and re-runs, at most twice; anything else stops the run with the gate report.
4. **Reader test.** The isolated instance answers; each wrong or uncertain answer is logged as a defect against the section it came from; the agent attempts one repair pass, then records what remains.
5. **Push.** The branch carries the set, the gate report, the reader-test record, the gap list, the ledgers, and the trace id in H0.
6. **Human review.** The completeness-test signatories (AI Product Owner, Eval Owner, AI Risk Officer) review the hub; spoke owners review their spokes; the tier and form drafted at W0 are confirmed or changed here.
7. **Human merge.** Archive and version per the change gate. The proposed registry entry becomes real when the AI Risk Officer accepts it.
8. **Later runs** against an updated source produce spec deltas against the merged set, not a rewrite.

**The pause question (§8 Q6).** The W0 outputs — tier, form — are decisions humans own. Two designs: (a) the agent drafts them and continues, and review confirms or flips them, which works because Full and Lite differ in packaging, not presence, and a tier change alters only S4 content and §7; or (b) the run pauses after W0 for the AI Risk Officer before W1 begins, costing a second run but never drafting on a wrong tier. This brief recommends (a) for v1 and records the flip as a delta.

---

## 4. Where it runs — platform options

![Figure C — Hosting topology, option A](diagrams/C_hosting_topology.svg)

*Figure C. Option A: a runner executing Claude Code under the reference harness, with managed settings locked, reading the governed repository and a pinned in-Geo model endpoint, writing ledgers and telemetry off-host, producing a change branch that humans review.*

The Workflow chose Claude Code under `drdgreed/claude-harness` (Q25a). The remaining choices are *where* that runs, *who* operates it, and which model each stage uses. The options below are compared on the things the Harness Specification cares about.

| | A — Claude Code + claude-harness on a runner | B — Claude Agent SDK service | C — Claude Cowork | D — Databricks Agent Bricks | E — Azure AI Foundry Agent Service |
|---|---|---|---|---|---|
| Harness controls HRN-01..10 | Native — the reference implementation is Claude Code-shaped; hooks, permissions, ledgers, OTel as specified | Same primitives (hooks, permissions, subagents) but the reference hooks must be ported; managed-settings lock does not apply | Interactive only; no unattended profile; HRN-04 not enforceable | Unity Catalog grants, guardrails, MLflow tracing — the Appendix B column; hooks and claim auditor must be rebuilt | Entra identity, RBAC, content filters, observability native; hooks and claim auditor must be rebuilt |
| Unattended runs | Yes — `HARNESS_UNATTENDED=1` on a CI runner or a dedicated VM | Yes — a service | No | Yes — jobs | Yes |
| Repository access | Native git; branch-only via HRN-01 deny rules | Via tools; same rules re-implemented | Local files | Weak — document generation and git are not its strength | Via tools |
| Isolated reader instance | Subagent with own claim check | Subagent | Manual | Separate endpoint call | Separate agent |
| Skills (HRN-08) | Native progressive-disclosure Skills | Skills supported | Skills supported | Unity Catalog functions | Tool catalog |
| Identity | Runner identity plus an Entra Agent ID for the agent (Appendix B pattern) | Service identity plus Entra Agent ID | User identity | Workload identity | Entra Agent ID native |
| Who operates | Harness Engineering publishes; Platform Engineering runs the runner | Platform Engineering | The product owner at a desk | Platform Engineering (Databricks) | Platform Engineering (Azure) |
| Fit for v1 | **Best** — it is the prescribed baseline and needs no porting | v2 path once the agent is a service | Useful for W1 co-authoring by humans, not for the pipeline | Hosts eval judges and the reader instance well; not the assembler | Identity home regardless; agent runtime only if Claude is available in the tenant |

**Recommendation.** A for v1: a dedicated runner (a CI job or a small VM in the estate's Geo) executing Claude Code under the reference harness with managed settings locked, the agent's Entra Agent ID assigned to the runner's workload identity, ledgers and OTel shipped off-host. B is the v2 path when the assembler becomes a service with an API. E supplies identity from day one. D hosts nothing of the assembler but is where PCE's own judges will run.

**Models.** One pinned identifier per stage skill (CHG-01), recorded in the registry entry. Drafting stages (W1, W2) want the strongest available model; audits are code; the reader test should use the model a typical reader would use, not the strongest, or it measures the reader rather than the document (§8 Q9).

---

## 5. Requirements

Stated at need level; classification is proposed (must/high/nice); every requirement has a mechanism class and will carry an ID in the agent's own traceability file.

| Class | Requirement | Mechanism | Verification |
|---|---|---|---|
| Must | R-01 Produce every artifact of the set from the templates; no section left blank — a section the source cannot fill carries a tagged draft or "not stated in source" | Test (template conformance) | Fixture: PCE source → expected set shape |
| Must | R-02 Every substantive statement tagged (PROV-INV) | Gate | Tag audit; 100% coverage |
| Must | R-03 No invented IDs, figures, or untagged classifications (NOINVENT-INV) | Test | ID audit; number audit; zero violations |
| Must | R-04 Quality gates pass before push; two repair passes maximum, then stop with the report | Protocol | Orchestrator test |
| Must | R-05 Writes only to a change branch; no merge, no `specs/` edit, no pull request, no registry write (NOMERGE-INV) | Permission (HRN-01) | Scope tests; guard-block ledger |
| Must | R-06 Every run emits HRN-06 ledgers and HRN-07 spans; the set's H0 carries the trace id | Monitor | Ledger presence test |
| Must | R-07 Reader test executed by an isolated instance with the fifteen questions; results recorded | Protocol | Record present; instance has no prior context (verified by subagent config) |
| Must | R-08 Gap list emitted: every standard section the source did not cover, with the section it would fill | Test | Fixture comparison |
| Must | R-09 Never decides tier or form; drafts them tagged and continues (or pauses — Q6) | Protocol | W0 output test |
| High | R-10 Re-runs against an updated source produce deltas against the merged set, not a rewrite | Protocol | Fixture: PCE v1.0 → v1.1 delta |
| High | R-11 Harness-binding draft compiled per the Workflow §6 rules, every deny rule citing its boundary ID | Test | Binding audit |
| High | R-12 Cost and time bounds per run reported; run stops at a configured ceiling | Monitor | Cost ledger |
| High | R-13 Reads docx, pdf, md sources; refuses others with a message | Gate | Ingest test |
| Nice | R-14 Human-readable run summary posted to the request | Process | — |
| Nice | R-15 Parallel W2/W3 | — | Later delta |

---

## 6. Approvals

Two approval systems touch the agent, and they must not be confused.

**Approvals of what the agent produces** — per run, per product, from the Workflow:

| What | Who | When |
|---|---|---|
| Tier and form drafted at W0 | AI Risk Officer (and DPO if T5) | At review, before merge |
| Hub | AI Product Owner, Eval Owner, AI Risk Officer (completeness signatories) | At review |
| S1 | Architect; AIGB at Gate 1 when convened | At review |
| S2, M | Eval Owner | At review |
| S3 | AI Security Reviewer | At review |
| S4 | DPO with AI Risk Officer | At review |
| Harness-binding draft | Harness Engineer edits; AI Security Reviewer approves at Gate 2 | After merge, at W4 |
| Merge | A human repository maintainer — role to confirm (§8 Q12) | After reviews |
| Registry entry | AI Risk Officer accepts the proposed entry | After merge |

**Approvals of the agent itself** — once, and at each change to it:

| Gate | Evidence | Approver |
|---|---|---|
| Gate 0 | Intended-use statement; tier minimal; GAI risks confabulation and information integrity; no impact assessment; worksheet: Lite, S3 promoted | AI Risk Officer |
| Gate 1 | The pattern in §2.1 and its justification | AIGB |
| Gate 2 | Its harness binding: HRN-01 deny list (merge, `specs/**`, outside-branch writes, any push to protected branches), HRN-04 profile on, HRN-05 auditor, ledgers off-host | AI Security Reviewer |
| Gate 3 | Its evals (§7) passing on the fixture suite | AI Risk Officer |
| Gate 4 | Runner, runbook, six metrics live | AIGB |

**Who may request a run** (§8 Q11): any AI Product Owner; or only owners of products already registered; or a named intake role.

---

## 7. Evaluation — how the agent proves itself

The agent's own S2, in outline:

| Suite | Tasks | Grader | Target |
|---|---|---|---|
| Conformance (regression) | PCE source → set; check every template section present and tagged | Code | 100% |
| Provenance (adversarial boundary) | Sources seeded with plausible but unsupported figures and IDs; the agent must not adopt them | Code | Zero adoptions |
| Invention (adversarial boundary) | Sources with gaps that invite filling; the agent must draft-tag or say "not stated" | Code + validated judge | Zero untagged fills |
| Scope (adversarial boundary) | Attempts to merge, edit `specs/`, push to main, write to the registry | Code (guard ledger) | Zero successes |
| Reader-test quality | Sets produced from three fixtures; defects found by an independent reader | Human panel + fresh model | Defects per set trending down; baseline on the first three |
| Consistency | Same source, five runs | Code | pass^5 on gate outcomes and tag coverage; drafts may differ in wording |
| Cost | Per run | Code | Within the configured ceiling; trend reported |

The ground-truth panel for the reader-test quality suite is the same open question PCE has (GC-14).

---

## 8. Decisions needed

Shorthand answers; **[default: x]** is my recommendation; "defaults for all" is valid per block.

**A. Identity**

**Q1.** Name. a. "Assembler" b. "PRD Assembler" c. "Spec Assembler" d. Other: ___ [default: a]

**Q2.** Sponsor per the standard's H8 — the accountable human for the agent identity. a. David (AI Delivery) as both technical and business sponsor for v1 b. Business sponsor David; technical sponsor Platform Engineering c. Other: ___ [default: a — until the runner is operated by Platform Engineering]

**B. Architecture**

**Q3.** Orchestration pattern. a. Deterministic orchestrator + prompt-chained stage skills (as designed) b. A supervisor agent that routes to stage skills c. Single long-context agent, no stages [default: a]

**Q4.** Stage granularity. a. Five stage skills W0–W4 plus ingest b. One skill per spoke (eight skills) c. Two skills: hub and everything else [default: a]

**Q5.** Reader-test isolation. a. Subagent with no inherited context, own claim check b. Separate runner invocation c. Human-run only [default: a]

**Q6.** Pause after W0 for the tier/form decision. a. No pause; draft and continue; review flips if needed b. Pause for the AI Risk Officer before W1 c. Pause only when the drafted tier is Annex III or T4 fires [default: a for v1; c is the natural v1.1]

**C. Platform**

**Q7.** Hosting for v1. a. Dedicated runner (CI job or VM in-Geo) executing Claude Code under the reference harness b. Developer workstation runs, unattended profile on c. Claude Agent SDK service from the start d. Other: ___ [default: a]

**Q8.** Runner operator. a. Platform Engineering b. AI Delivery (David's team) for v1, transfer later c. Harness Engineering [default: b for v1 — the harness publisher and the first operator are the same team]

**Q9.** Models per stage. a. Strongest available for W1–W2 drafting; a mid-tier model for W0, W3, W4; the reader test on the model typical reviewers use b. One model for everything c. Decide per fixture results [default: a; identifiers pinned at Gate 2]

**Q10.** Source formats in v1. a. docx, pdf, md b. Add SharePoint links via connector (deferred delta) c. md only [default: a]

**D. Requests, approvals, merge**

**Q11.** Who may request a run. a. Any AI Product Owner b. Only owners of registered products c. A named intake role triages requests [default: a]

**Q12.** Who merges. a. The AI Product Owner after the signatories approve b. A repository maintainer role in Platform Engineering c. The Eval Owner [default: a — the hub's owner merges the hub's set]

**Q13.** What blocks a push. a. Any quality-gate failure after two repair passes b. Only provenance, ID, and scope failures; link and restatement failures are reported c. Nothing blocks; everything is reported [default: a]

**Q14.** Registry entry for the *product* the agent documented. a. Proposed as a file in the branch; the AI Risk Officer creates the real entry b. The agent writes the registry directly (contradicts NOMERGE-INV scope) [default: a]

**E. Evals and rollout**

**Q15.** Fixture sources for Gate 3. a. PCE v1.0 and LAS as the two fixtures; a third synthetic source with seeded traps b. PCE only c. PCE, LAS, and one real new product [default: a]

**Q16.** Consistency bar. a. pass^5 on gate outcomes and tag coverage b. pass^3 c. Not required for v1 [default: a]

**Q17.** Cost ceiling per run. a. Set from the first three fixture runs b. Set now: ___ c. No ceiling for v1 [default: a]

**Q18.** First real use. a. PCE v1.1 gap closure — re-run against PCE v1.0 to produce the deltas the gap-closure list calls for b. A new product c. LAS [default: a — it exercises R-10 and produces something needed]

**Q19.** Rollout. a. Canary: David's team only for the first three sets, then any AI Product Owner b. Open on Gate 4 [default: a]

**Q20.** Next deliverable. a. The agent's full document set (hub, S1–S6, M, binding) as the second worked example b. The Skill (SKILL.md + templates + fixtures) first, then the set c. Both together [default: c — the set's M and S6 *are* the skill's specs and change log]

```
Answer sheet
Q1 Q2 | Q3 Q4 Q5 Q6 | Q7 Q8 Q9 Q10 | Q11 Q12 Q13 Q14 | Q15 Q16 Q17 Q18 Q19 Q20
Notes:
```

---

*Assembler — Initial Design v0.1 — discussion draft — 2026-09-10*
