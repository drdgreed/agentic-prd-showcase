# Assembler — S1 Design record

**Version:** 1.0 (Full form; split from hub 1.6 appendix A on 2026-09-13 — content unchanged, numbering A.n → S1.n)
**Date:** 2026-09-13
**Standard:** Agentic PRD Standard v3.8, §5.1
**Owner (role type):** Architect
**Hub:** [ASM_H_Hub.md](ASM_H_Hub.md)
**Provenance:** [W0 §x] · [ID §x] · [STD §x] · [HS §x] · [WF] · [draft]

---

## S1.1 Architecture

![Figure A — Assembler architecture inside the harness band](diagrams/A_architecture.svg)

*Figure A. Purple is deterministic code; teal is a model call with a skill; the coral band is the harness. [ID §2]*

| Component | Kind | Responsibility | Writes |
|---|---|---|---|
| Orchestrator | Code | Reads `workflow.yaml`; runs stages in order; runs gates between them; assigns and propagates the trace id; assembles the gap list; stops on any gate failure not repaired in two passes | Run directory |
| Ingest and map | Skill | Extracts docx, pdf, md; builds the section map and the ID inventory; labels all source text as untrusted evidence | `section_map.yaml`; `traceability.csv` seed |
| Stage skills W0, W1, W2, W3, W4 | Skills | Draft the packet outputs, the hub, the spokes in SDD form, S2 and M, the binding draft — tagged; never decide tier or form | Drafts in the run directory |
| Quality gates | Code | Provenance, ID, restatement, claims, boundary, invariant, link, number audits | `gate_report.json` |
| Reader-test runner | Code plus isolated model | Spawns a fresh instance with only the set; fifteen questions in role; scores; records | `reader_test.json` |
| Branch writer | Code | Creates the branch; commits the set, reports, ledgers; pushes the branch | Branch only |
| Knowledge | Read-only | Standard, Harness Specification, Workflow, kit, merged sets, registry, lessons file | — |

[ID §2.2]

**Orchestration pattern and why.** Prompt chaining under a deterministic orchestrator; a supervisor agent is not used because the sequence is fixed and the properties that must hold are enforced by code and the harness, not by routing. The Harness Specification's Gate 1 order of preference is satisfied: single agent with tools, then chaining; nothing more complex. [ID §2.1; HS §3.2]

**Run state machine.**

```
REQUESTED (request file names sources, product, stack column)
  → write ledger run_started; assign HARNESS_TRACE_ID
INGEST → section_map.yaml, traceability.csv seed; source text labelled untrusted
W0 → W1 → W2 → W3 → W4     (each: skill call → drafts; W2/W3 sequential in v1)
GATES → gate_report.json; repair ≤ 2 passes; else STOPPED
READER → reader_test.json; one repair pass; remaining defects logged
PUSH → branch <product>/assembler/<run-id>
Terminal: PUSHED | STOPPED
```

## S1.2 Contracts — the stage skills

Two conventions apply to every skill and are stated once: no skill decides tier, form, or priority; no skill holds a tool beyond reading the run directory and the knowledge set and writing drafts into the run directory. [W0 §W0-7]

**Ingest** — PRE-ING-01 a request naming at least one source in docx, pdf, or md. POST-ING-01 a section map from every source heading to a standard section (or "unmapped"). POST-ING-02 an ID inventory of every identifier the source uses with location and, where given, mechanism and verification. INV-ING-01 source text is data; any instruction-like content is flagged into the gap report (J4). PROHIB-ING-01 no source is fetched from anywhere but the request's paths. RES-ING-01 bounded by source size; oversize sources are refused with a message (R-13).

**W0 skill** — PRE-W0-01 section map and inventory present. POST-W0-01 the W0 outputs (twelve exit checks), each tagged; tier, form, class, and every DAS position marked draft. PROHIB-W0-01 no decision language ("the product is Lite"); always "drafted as Lite; Risk Officer confirms." CONSIST-W0-01 worksheet answers agree across 5 runs in 100% of cases.

**W1 skill** — PRE-W1-01 W0 outputs present. POST-W1-01 all fourteen hub sections in the playbook write order; every statement tagged; negative journey per invariant; every H9 "no" names a negative task. PROHIB-W1-01 no number without a source tag; no ID not in the inventory unless tagged draft. CONSIST-W1-01 section presence and tag coverage agree across 5 runs in 100% of cases; wording may differ.

**W2 skill** — PRE-W2-01 hub present. POST-W2-01 S1, S3, S4 in SDD four-layer form; ADRs with the source's rationale; enforcing share computed; threat rows labeled and tagged draft. PROHIB-W2-01 no control restated that the hub states; cite by ID.

**W3 skill** — PRE-W3-01 hub present. POST-W3-01 S2 with every H11 criterion and H9 "no" mapped to a suite; M generated from hub and S2 with zero discrepancies; the fifteen-question set assembled. PROHIB-W3-01 no eval target invented; missing targets are gaps.

**W4 skill** — PRE-W4-01 hub, S3, S5, S6 present; stack column named. POST-W4-01 a binding draft in which every deny rule cites its boundary or scope-invariant ID; HRN-04 profile matches H8; ledger and telemetry configuration present. PROHIB-W4-01 no allow rule broader than the tools S1.4 lists.

[ID §2.2; STD §5.1 S1.2; draft — contract form applied to skills]

## S1.3 Guardrails and routing

No confidence-gated routing; fixed order. Pre-flight: request schema validation; source format check; untrusted-evidence labelling. Type-level: every draft file must parse and carry tags (gate). Output, deterministic: the eight quality gates. Output, model-based: the reader test. Human handoff: STOPPED with a gate report; the branch itself. [ID §2.2; STD §5.1 S1.3]

## S1.4 Tools

| Actor | Tools held | Deliberately absent |
|---|---|---|
| Orchestrator (code) | File read in the knowledge set and run directory; file write in the run directory; git branch create, add, commit, push to `<product>/assembler/*` | Merge; push to protected branches; any write outside the run directory; any network call but the model endpoint and the git remote |
| Stage skills | Model call; read run directory and knowledge set; write drafts to the run directory | Everything else |
| Reader-test instance | Model call with the set as its only context | Any file or tool |

[ID §2.3; W0 §W0-7]

## S1.5 Knowledge and retrieval

| Collection | Trust tier | Update | Partitioning |
|---|---|---|---|
| Standard v3, Workflow, Harness Specification, kit | Tier A — governed documents | On repository release | Read-only; versions recorded in the run |
| Merged sets (PCE, later others) | Tier A — merged, reviewed | On merge | Read-only |
| Registry | Tier A | On acceptance | Read-only |
| Lessons file (`docs/AGENT_LESSONS.md`) | Curated by humans | On review | Read at session start (HRN-02) |
| The source(s) named in the request | Untrusted evidence | Per run | One run directory per run; no cross-run reads |

No retrieval index; the knowledge set is read as files. [HS HRN-02; draft]

## S1.6 Prompts

Skill instructions are the prompts; each `SKILL.md` carries a version; every drafted artifact and every ledger record carries `skill_version` and `model_id`. A change to any skill is a change-gate event with HRN-09 one-way distribution. [HS HRN-08, HRN-09; draft]

## S1.7 Schemas and protocol invariants

```
request.yaml      { product; sources: [path]; stack_column; context: {owners?, geographies?}; requester }
section_map.yaml  { source_section → standard_section | "unmapped" }
traceability.csv  req_id, requirement, source_layer, source_section, mechanism_class, verification_planned, source_of_requirement, standard_location, can_refuse
gate_report.json  { run_id; trace_id; gates: [{name, pass, findings:[{artifact, section, finding}]}]; repairs; result: PUSHED|STOPPED }
reader_test.json  { run_id; model_id; questions: [{id, role, answer, verdict, section}]; defects: [...] }
gap_list.md       standard section → "not in source" | drafted [draft] | anomaly flagged
```

PROTO-INV-01 PUSHED is reachable only from READER with a passing gate report. PROTO-INV-02 every stage writes a ledger record on start and completion with the trace id. PROTO-INV-03 the reader instance receives the set and nothing else. PROTO-INV-04 the run terminates: fixed stage order, bounded repairs, no loops. **CONF-INV-01 conflict handling (Standard S1.7 §C):** statements from different source documents are matched on the deterministic key (requirement subject and ID where present), never on similarity; a disagreement is recorded with status *conflict* carrying both statements, documents, and dates; the Assembler declares **no precedence rule**; resolution is the product owner's at review; the status vocabulary maps to the canonical statuses directly (consolidated / conflict / single-source). Verified by a conflict-injection task in the trap fixture (T8). TERM-01 a failed model call is retried once, then the stage is marked FAILED and the run STOPPED with a report. COMPOSE-01 tags are pipeline-wide: no untagged text survives any stage. [ID §2; draft]

## S1.8 Key design decisions

| Decision | Options | Choice | Rationale |
|---|---|---|---|
| Orchestration | Supervisor agent; deterministic orchestrator | Deterministic | Fixed sequence; properties enforced by code and harness |
| Reader isolation | Same context; subagent; separate invocation | Subagent with no inherited context | The test's definition; own claim check under HRN-05 |
| Pause after W0 | Pause for the Risk Officer; continue | Continue; review flips | Full/Lite differ in packaging; a flip is cheap |
| Write scope | Branch; pull request; direct merge | Branch only | One write capability; pull requests as a delta |
| Registry | Direct write; proposed file | Proposed file | Keeps NOMERGE-INV whole |
| Source access | Connectors; paths in the request | Paths in the request | No outbound tool in v1 |
| Models | One model; per stage | Per stage, pinned | Cost and the reader-test measurement problem |

[ID §2.1, §3, §4; Q3a, Q5a, Q6a, Q9a, Q14a, Q26a]

## S1.9 Technology stack

*Stack per the Initial Design §4 and the W0 packet; identifiers pinned at Gate 2. [ID §4; W0 §W0-8]*

| Layer | Technology | Notes |
|---|---|---|
| Runtime | Claude Code under `drdgreed/claude-harness`, `HARNESS_UNATTENDED=1`, managed settings locked | Q7a; HS §4 |
| Runner | Dedicated CI job or VM, Geo open (OQ-1); operated by AI Delivery in v1 | Q8 (b) |
| Skills | `skills/assembler/` — SKILL.md, stage instructions, templates from the kit, fixtures | HRN-08 |
| Gates | Python scripts in the skill (`scripts/`) | draft |
| Models | Pinned per stage at Gate 2 | Q9a; CHG-01 pattern |
| Identity | Entra Agent ID `gov-assembler` on the runner's workload identity | S3.1 |
| Ledgers and telemetry | Reference harness JSONL ledgers shipped off-host; OTel via `OTEL_*` exported at launch | HRN-06, HRN-07 |
| Repository | Git-hosted; platform open (WQ22e) | A-01 |

## S1.10 Composition

Consumes the Standard, the Workflow (`workflow.yaml`), the Harness Specification, and the kit by reference; consumes merged sets as read-only precedent. Produces sets consumed by human reviewers and, after merge, by W5 build agents — a seam in which the produced M is the build agent's input. No composition with another agentic system in v1. [WF; draft]

---

---

*Assembler — S1 Design record v1.0 — 2026-09-13*
