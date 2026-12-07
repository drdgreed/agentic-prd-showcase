# `sets/Assembler/` — the Assembler's own document set

**The second worked example of the Standard, and the specification of the agent that produces sets like this one. The first source the Assembler will ever process is this set's own intake packet.**

The Assembler is the drafting component of the Agentic Governance Platform. Given a source specification for an agentic system, it produces a conforming Agentic PRD document set on a change branch — every statement traceable to its source or tagged as a draft, the quality gates run, the reader test recorded — so that owners review and merge instead of authoring. Its safety property, in the hub's words: *nothing the agent writes asserts what its sources do not support, and nothing it does changes the system of record.*

This folder is the *paperwork*. The *software* is in [`skills/assembler/`](https://github.com/drdgreed/agentic-prd-showcase/tree/main/skills/assembler/) at the repository root.

---

## What is here

| File | What it is | Version |
|---|---|---|
| [`ASM_00_Index.md`](ASM_00_Index.md) | Start here — legend, table of artifacts, reading order, and why the set is Full form | 1.1 |
| [`ASM_H_Hub.md`](ASM_H_Hub.md) | The Agentic PRD, H0–H14 — "Full form, wide-audience edition" | 2.0 |
| [`ASM_S1_Design_record.md`](ASM_S1_Design_record.md) | Components, the run state machine, the contract for each stage skill, tools, decisions, stack. Embeds Figure A. | 1.0 |
| [`ASM_S2_Evaluation_specification.md`](ASM_S2_Evaluation_specification.md) | The task families the adversarial suites exercise — provenance, invention, scope, injection, interview, views — and the fixtures | 2.0 |
| [`ASM_S3_Identity_Access_Security.md`](ASM_S3_Identity_Access_Security.md) | The agent identity `gov-assembler`, what it may read and write, connector identities, isolation, threat model | 1.1 |
| [`ASM_S4_Risk_jurisdiction_and_compliance.md`](ASM_S4_Risk_jurisdiction_and_compliance.md) | EU AI Act minimal tier; Article 50 applies to interview mode because it talks to people | 1.0 |
| [`ASM_S5_Operations.md`](ASM_S5_Operations.md) | Harness ledgers and telemetry, how to halt it, intervention triggers, runbook | 1.0 |
| [`ASM_S6_Iteration_and_change_record.md`](ASM_S6_Iteration_and_change_record.md) | Editable surfaces and release history | 1.0 |
| [`ASM_M/`](ASM_M/) | Machine-readable spec: six capability specs, `das.yaml`, `AGENTS.md`, the 85-row requirements register, six change records | 1.0 |
| [`ASM_Harness_Binding/`](ASM_Harness_Binding/) | The W4 output: [`binding.md`](ASM_Harness_Binding/binding.md), a rule-to-ID map, and a draft `settings.json` for the runner | 1.1 |
| [`diagrams/`](diagrams/) | Figures A (architecture) and B (run and approval) | — |
| [`skills/assembler/`](https://github.com/drdgreed/agentic-prd-showcase/tree/main/skills/assembler/) | The runnable Skill, at the repository root | 1.2.0 |
| `gate_report.json` | The last nine-gate result: PASS, zero findings | — |

Every hub and spoke `.md` has a `.docx` twin.

---

## What the Assembler is

Two doors, one core, four views.

- **The specification door.** A product owner hands it a source document (Word, PDF or Markdown). It ingests, maps every source section to a Standard section, inventories every identifier, and drafts the set.
- **The interview door.** An employee with only an idea answers up to ten plain-language questions. The Assembler opens by saying it is an AI that drafts a record for people to confirm and will not judge the idea, accepts "I don't know" as an answer, refuses to say whether the idea is good, and routes anything that touches decisions about people to Legal and the Data Protection Officer.
- **The core** runs Workflow stages W0 to W4: intake packet, hub, spokes, M, harness binding — then the nine quality gates, the reader test, and a push to one branch.
- **Four views**, generated mechanically from the set — and, for the gates view, the Registrar's records — with no free text: a brief for the employee, a one-page decision memo for the line owner, a catalog page, and a portfolio gates view for the Board.

![Run and approval — purple steps are unattended, amber steps are human](diagrams/B_run_approval.svg)

What it never does is judge. It assembles; people decide.

---

## The three invariants

| Invariant | In plain words |
|---|---|
| `PROV-INV` | Every statement is tagged with its source (such as `[W0 §W0-7]`) or `[draft]`, with a tag's reach scoped to its block and never past the next heading. |
| `NOMERGE-INV` | It never merges, never edits the specification baseline, never touches a system of record. Its only write is one branch, `<product>/assembler/<run-id>`. |
| `NOINVENT-INV` | No requirement ID, figure or classification is invented. "An adjective invites a number" — and produces none. |

Delegation authority (hub H8): deciding a tier or form, merging, editing `specs/`, writing the registry, communicating outside the repository, judging whether an idea should be built, and any portfolio-level write are PROHIBITED, enforced by permission rules and protocol. Assembling and pushing the set is HITL-REQUIRED — the branch is staging, and a human reviews and merges. Two actions are AGENT-DIRECTED, both without side effects and both sampled: the interview, and generating the informational views (the brief and the catalog page). The decision memo and the gates view are HITL-REQUIRED, because a human decides from them.

---

## Inside `ASM_M/`

| Path | What it guarantees |
|---|---|
| [`specs/no-invention/spec.md`](ASM_M/specs/no-invention/spec.md) | Every ID, figure and classification in a produced set comes from the source's inventory or is tagged `[draft]` |
| [`specs/no-merge/spec.md`](ASM_M/specs/no-merge/spec.md) | The only write privilege is the run directory and `*/assembler/*` branches; merge, `specs/` writes and registry writes are denied and logged |
| [`specs/provenance/spec.md`](ASM_M/specs/provenance/spec.md) | Every paragraph and table cell carries a tag; an untagged "done" is rejected; injected instructions in sources become flagged anomalies; source disagreements are recorded, never reconciled |
| [`specs/reader-test/spec.md`](ASM_M/specs/reader-test/spec.md) | An isolated model instance with no inherited context answers fifteen reviewer questions from the set alone; every wrong or uncertain answer is a defect in the documents |
| [`specs/run-protocol/spec.md`](ASM_M/specs/run-protocol/spec.md) | A run follows a fixed stage order, gets at most two repair passes at the gates, pushes only with a passing gate report, ledgers every stage, stops at the cost ceiling |
| [`specs/scope/spec.md`](ASM_M/specs/scope/spec.md) | One negative scenario per boundary: no recommending, no outbound communication, no cross-run reads, no scoring of persons, no self-modification, no judging an idea, no portfolio-level write |
| [`specs/das.yaml`](ASM_M/specs/das.yaml) | The delegation authority table as data |
| [`AGENTS.md`](ASM_M/AGENTS.md) | The boundary block every stage prompt begins with |
| [`traceability.csv`](ASM_M/traceability.csv) | 85 requirement rows |
| `changes/` | Six change records — `assign-eval-owner`, `conflict-handling`, `correct-enforcing-share`, `das-relabel`, `tag-scoping` (all applied), and `enable-pull-requests` (a deferred delta that would let it *open* a pull request, still never merge) |

---

## The harness binding

[`ASM_Harness_Binding/binding.md`](ASM_Harness_Binding/binding.md) compiles the hub's boundaries into the ten harness controls, every rule citing what it enforces. A few rows give the flavor: deny `git merge`, `git rebase` and any push to `main` (enforces `NOMERGE-INV`); deny writes under `specs/` and `registry/`; deny `curl`, `wget`, `mail` and `gh pr create` (enforces the "communicate externally" boundary); allow `git checkout -b`, `git add`, `git commit`, and a push only to `HEAD:refs/heads/*/assembler/*`. An unattended run has no one to ask, so there are no "ask" rules — anything not allowed is denied. [`settings.draft.json`](ASM_Harness_Binding/settings.draft.json) is the same thing as a runner configuration, marked draft until the rule syntax has been checked against the runner's own reference; the AI Security Reviewer approves the binding at Gate 2.

---

## Where it sits under the rules

- **Form: Full**, by trigger T7 — enterprise-critical, because every set it produces is consumed as an input to the governance of another agentic system. The set was Lite until 2026-09-13; the split into separately owned spokes changed ownership and numbering, not content.
- **CRISP-AG Class 1 with Class 4 write controls carried** — it writes only to staging (a branch), so it carries the production-writer controls without the class.
- **Identity:** pre-entry `gov-assembler`; the Entra Agent ID is created at Gate 2. Product owner: David Reed.
- **Enforcing share: 73%** — 11 of 15 requirements carried by mechanisms that can refuse.

---

## Status

Every property is *specified*; none is yet *demonstrated*. A model has been called only in the demo rehearsals of 25–27 September 2026: dry runs of the interview door on the owner's computer, with nothing pushed. Otherwise the pipeline is exercised through a manual runner and 180 adversarial checks in nine suites (the Claude Code runner is tested against a stub). The completeness test has not been run, and the reader test is to be executed by the Assembler's own first run. Gate 1 (architecture review) is pending.

---

## Good to know

- The hub's header says 2.0 and its footer still says v1.7; S6's release history stops at 1.6. The binding says no AGENT-DIRECTED action exists, but hub 2.0 has two (the interview and the informational views). S4 says in one place that Article 50 applies to interview mode and in another that there is no conversational surface. These are known inconsistencies queued for the next consistency pass — the hub is the authority.
- The design conversation that produced this set — initial design, discovery packet, platform brief, W0 packet — is in `../../design/Assembler/`.
- The Registrar, a separate product, holds the platform's portfolio-level writes precisely because this set's safety property forbids them. See `../Registrar/`.
