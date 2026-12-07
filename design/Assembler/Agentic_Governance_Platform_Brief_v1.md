# Agentic Governance Platform — Product-Line Brief

**Version:** v1.1
**Date:** 2026-09-13 — v1.1: Gate 1 rationale expanded; Registrar owner recorded (David Reed); separation of the two products confirmed
**Decided by:** David Reed, AI Product Owner — Discovery Packet decisions Q1–Q10, 2026-09-13 (Q2b: a governance platform now)
**Standard:** Agentic PRD Standard v3.8 — every agentic product in the platform carries its own set; the platform is composed through each set's S1.10 seams, not through a platform-level set
**Provenance:** [DP §x] the Discovery Packet; [STD]; [WF]; [draft] — everything else

---

## 1. What "a governance platform now" means under the Standard

The Standard specifies systems one at a time and composes them through S1.10. A platform is therefore a *product line*: separately specified products with declared seams, each with its own form, class, DAS, and set. Two of the Discovery Packet's needs are not views and cannot be given to the Assembler without breaking its safety property — *nothing it does changes the system of record* — so the platform decision creates a second agentic product rather than enlarging the first. [DP §4; STD §5.1 S1.10]

| Component | Kind | What it does | Writes | Form | Status |
|---|---|---|---|---|---|
| **Assembler** | Agentic product (this set, v2.0) | Two doors — interview an idea, read a specification — into one core that drafts the set; generates the four views | A change branch; views to their publishing locations | Full (T7); Class 1 with Class 4 write controls | Specified; Gate 1 pending |
| **Views** | Deterministic generation inside the Assembler (not an agent) | Brief, decision memo, catalog page, gates view — generated from H1, H8, H9, H14, and the registry entry; no free text | Publishing locations only | Part of the Assembler | Specified (R-17..R-20) |
| **Registrar** | Agentic product (separate set); **owner: David Reed** | Records gate signatures into a product's H0 on a human's instruction; tracks exceptions and expiries; maintains the registry; notifies before expiry | The registry; each product's H0 gate record; exception records | Full (T7 — governs other agents; T2 — writes to a system of record); Class 4 | **Reserved — W0 packet skeleton in §4** |
| **Intake** | The Spec Sheet in Teams / SharePoint | The single door for everyone; "Agentic" routes into the platform | — | Not an agent | Exists (decision 2026-09-11) |
| **Workflow** | `workflow.yaml` and the Agentic Delivery Workflow | The stages and gates every product passes | — | Not an agent | v1.8 |

## 2. Seams

| From | To | What crosses | Terms |
|---|---|---|---|
| Intake → Assembler | Spec Sheet entry with "Agentic" ticked | Requester identity; the sheet's fields; attachments if any | Read-only connector scoped to the Spec Sheet list (S3.1b) |
| Assembler → reviewers | The set on a branch; the memo; the gates view | Drafts, tagged; views generated | Human merge; human decisions |
| Assembler → Registrar | Registry pre-entry as a file; H0, H8, H14 of merged sets | Read by the Registrar | The Assembler never writes the registry |
| Registrar → products | Gate signatures into H0; exception records; registry entries | On a human's instruction (HITL-REQUIRED); expiry notifications (AGENT-DIRECTED) | The Registrar's DAS; its own set |
| Registrar → Assembler | Exception records | Read into the gates view | Read-only |

## 3. v1 scope of the platform

- **In v1:** the Assembler v2.0 (both doors, four views), the intake route, the Workflow, and the Registrar's *W0 packet* — so that the platform is specified even where it is not yet built.
- **Not in v1:** the Registrar as running code. Until it exists, gate signatures and exception tracking are human and live in the Workflow's own records; the gates view reads those records.
- **Why this order:** the Assembler's three canary sets produce the baselines the Registrar's evals need (gate throughput, exception counts), and the Registrar is a Class 4 product by any reading — it writes the system of record — so it should be specified with that evidence in hand.

## 4. Registrar — W0 packet skeleton [draft — all classifications for the Risk Officer]

| W0 output | Draft |
|---|---|
| Intended use | Record, on a named human's instruction, the outcome of a gate into the product's H0 and the registry; maintain the registry of agentic products; track exceptions and their expiry; notify owners before expiry. It records decisions; it never makes them |
| Tier | Minimal; not Annex III; no reliance on an exemption |
| GAI risks | Information integrity (primary — a wrong record is a wrong governance state); confabulation (a signature recorded that was not given); information security (a spoofed instruction) |
| Worksheet | T1 Yes (expiry notifications are AGENT-DIRECTED); **T2 Yes** (writes to a system of record — the registry, H0); T3 No; T4 No; T5 No; T6 No; **T7 Yes** → Full |
| CRISP-AG class | 4 by definition (alters production state — the registry is a system of record); Class 4 controls: deny-by-default production writes except the exact records it owns, sandboxing, red-team review of the write path |
| Safety property | *No record it writes exists without a named human's instruction for that record, and no record it writes is anything but what the human instructed* |
| Invariants | INSTR-INV — every write carries the instructing human's identity and the instruction; VERB-INV — the record written equals the instruction, verified by type; NOTIFY-INV — notifications are read-only and sampled |
| DAS | Write a gate signature / exception / registry record on instruction — HITL-REQUIRED; notify before expiry — AGENT-DIRECTED; decide a gate, extend an exception, classify a product — PROHIBITED; read merged sets — allowed |
| Boundaries | Recommend — No; Act in a source system — **Yes, the registry and H0 gate records only, on instruction**; Communicate externally — No (notifications are internal); Cross tenants — No; Personal data — No; Self-modify — No |
| Eval Owner | Accountable: the BTL for the AI/ML function; responsible: a named engineer — both open |
| Registry pre-entry | `gov-registrar`; sponsor: AI Delivery (v1) |

The Registrar's set is the third worked example when it is written.

---

# Gate 1 Record — the Assembler v2.0 (draft for the interim Board)

**Product:** Assembler, v2.0 · **Gate:** Harness Gate 1 (architecture review), closing Workflow stage W2 · **Approver:** the AI Governance Board (interim: David Reed and senior peers) · **Date:** ______

**Pattern under review.** A deterministic orchestrator running five stage skills in fixed order with deterministic quality gates between them; one isolated model call for the reader test; a branch writer with a single write scope. Amended at v2.0 with a second door — an interview skill that produces the W0 packet — and a deterministic view generator. No supervisor agent; no autonomous loop. [ASM_S1 §S1.1; Discovery Packet §4]

**Why a single agent with tools is insufficient — four reasons, in order of weight.**

1. *Separation of drafting from judging.* The Assembler's safety property is that nothing it writes asserts what its sources do not support. A single agent that drafts a section and then judges whether the section is tagged, sourced, and within scope is judging its own work with the same weights that produced it; the failure mode is confident self-approval. The nine quality gates are therefore code — deterministic audits the model cannot argue with — and they sit *between* the stages, which requires an orchestrator outside the model to run them. [ASM_H_Hub H4; gates.py]
2. *The reader test's definition.* The test is that a reader with no context from the drafting can answer fifteen role questions from the document alone. A single agent cannot forget what it just wrote; the test requires a second, isolated model invocation with the set as its only context. This is the one place the design is forced to two model contexts. [STD §8.2; R-07]
3. *The two doors produce the same artifact by different means.* The interview elicits a W0 packet from a person; the specification path extracts one from a document. Both must yield an identical packet shape, tagged the same way, so that W1–W4 run identically. A deterministic orchestrator with stage skills gives one pipeline behind two doors; a single conversational agent would carry the interview's conversational state into drafting and make the packet's shape depend on the door. [DP §4]
4. *Evidence for Gate 3 must be per stage.* The Standard's claims move from *specified* to *demonstrated* on named verifications with run identifiers. A stage boundary is where a run id, a cost figure, and a gate result attach. A single undifferentiated agent produces one opaque transcript; the orchestrator produces the ledger the Harness Specification requires (HRN-06, HRN-10). [HS HRN-05, HRN-06, HRN-10]

**Why a supervisor agent — an LLM that decides which specialist to call next — was rejected.**

1. *The sequence is fixed.* W0 → W1 → W2 → W3 → W4 → gates → reader → push, always. Routing is a decision the workflow already made in `workflow.yaml`; a supervisor would re-make it at inference time, with a model's variance, for no benefit. [WF]
2. *Properties that must hold are enforced by code, not by routing.* No merge, no invention, no judgment, no portfolio-level write — each is a permission, a type, or a gate. A supervisor's choice of which skill to invoke is guidance; the Harness Specification and the Standard both require that anything which must hold be enforced by a mechanism that can refuse. PCE reached the same conclusion for its builder and confines the supervisor pattern to the one place routing is a convenience. [STD §2 principle 3; PCE G2.0; ASM_S1 §S1.8]
3. *Observability and cost.* A supervisor's decisions are a second source of variance to evaluate, trace, and pay for. Every gate in this product is code and every stage is one model call; the cost per set is bounded by design (R-12) rather than by a supervisor's appetite. [HS §5 SLOs]
4. *The Harness Specification's own order of preference.* Augmented single agent, then prompt chaining, then routing, then parallelization, then orchestrator-workers, then evaluator-optimizer — with complexity added only when a simpler pattern is shown insufficient. Prompt chaining under a deterministic orchestrator is the second rung; nothing in this product's requirements has shown it insufficient. [HS §3.2]

**What is deliberately excluded and why.** Portfolio-level writes — gate signatures into H0, exception records, the registry — are the Registrar's, a separate product with its own set, because they are writes to the system of record and the Assembler's safety property forbids them. This separation was confirmed by the AI Product Owner on 2026-09-13. [DP §4; platform brief §1]

**The `## Orchestration` section is present** with pattern, justification, verification approach (nine gates as code, passing on two sets; the fixture suite specified in S2), and model and effort choice (pinned per stage at Gate 2). [WF W2-1]

**Evidence attached:** ASM_S1_Design_record v2.0; gate report (nine gates, PASS); the trap fixture with eight traps and expected outcomes; the DAS table with eleven rows.

**Decision:** ☐ Approved ☐ Approved with conditions: ______ ☐ Returned to W2 — reason: ______

Signed: ______ (AIGB, interim) · ______ (AIGB, interim) — two interim-Board signatures are adequate (decision 2026-09-13). Recorded by the Registrar when it exists; until then, in the Workflow's gate records.

---

# Increment One — Runbook for the human-orchestrated Skill run [draft — decision Q10a]

**Purpose:** produce three canary sets with a person as the orchestrator, on a developer workstation with the harness on, before any unattended code exists. Baselines cost, reviewer time, and fixture expectations; makes the first H14 rows demonstrated.

**Prerequisites (owner):** the PCE source placed in `skills/assembler/fixtures/pce/` (David); the harness binding's rule syntax verified against the Claude Code permissions reference and managed settings locked — Gate 2 (Harness Engineer; AI Security Reviewer); Gate 1 recorded (interim Board); model identifiers pinned per stage (Architect); `HARNESS_UNATTENDED=1` exported on the workstation (operator).

**A run, step by step.**
1. Create the run directory `runs/<run-id>/`; record the trace id; write `run_started` to the ledger.
2. Ingest: extract the source; build `section_map.yaml` and the ID inventory; label all source text untrusted (stage file `00_ingest.md`).
3. Stages W0–W4 in order, one skill invocation each, reading the stage file before each (`01_w0.md` … `05_w4.md`). For an interview-door run, W0 is the interview against the scripted requester fixture.
4. `python3 scripts/gates.py runs/<run-id>/set` — repair at most twice; on a third failure, stop and file the gate report.
5. Reader test: open a fresh Claude session with the produced set and the fifteen questions; record answers in `reader_test.json`; one repair pass.
6. Generate the four views from the set; check the memo's first line states the demonstrated count.
7. `git checkout -b <product>/assembler/<run-id>`; commit the set, reports, views, and ledgers; push the branch — a human does this in v1.
8. Record cost (tokens, wall time) and reviewer time in the run summary.

**Never, even by hand:** merge; edit `specs/`; write the registry; publish anywhere but the views' locations; judge the idea.

**Three canary sets, in order:** (1) PCE v1.1 delta run — exercises R-10; (2) the Assembler's own packet — exercises R-10 on itself and produces the first trace id in its H0; (3) an interview-door run against the scripted requester — exercises R-16, R-17, R-21, and the T6 route.

**Exit of increment one:** three sets merged by humans; cost ceiling set; reviewer-capacity baseline; H14 rows for provenance, no-invention, and no-merge moved to *demonstrated* on the gate reports; a decision on whether to build increment two.

---

*Agentic Governance Platform — Product-Line Brief v1.1 — 2026-09-13*
