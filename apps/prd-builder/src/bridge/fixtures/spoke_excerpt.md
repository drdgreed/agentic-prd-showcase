# Project Meridian — S1 Design Record (excerpt)

**Version:** 0.1 · **Date:** 2026-10-04 · **Standard:** Agentic PRD Standard v3.8, §5.1 [draft]
**Owner (role type):** AI Risk Officer (holder open) [draft; SRC W0 packet W0-8] · **Hub:** [Project_Meridian_H_Hub.md](Project_Meridian_H_Hub.md) [draft]
**Tier:** [draft — AI Risk Officer decides] [SRC W0 packet W0-4, W0-12] · **Sponsor:** [open]
**Provenance:** [SRC qN] = the requester's interview answer N · [SRC W0-N] = W0 packet section N · [draft] = written to satisfy the standard; to be confirmed by the AI Product Owner and the AI Risk Officer [SRC W0 packet Routing]

*Nothing in this record decides a tier, form or position; each is cited from the hub, where it is held as a draft for the AI Risk Officer [SRC Hub H0, H8].* [draft]

---

## S1.1 Architecture [SRC q3]

**Components.** [draft] Every row is a design draft; the sources name only the lease administration system, the shared drive of abstracts and the review queue [SRC q3, q10].

| Component | Responsibility | Persistence / platform | Provenance |
|---|---|---|---|
| Intake trigger | Starts one run per portfolio each Monday | Platform not stated in source | [draft; SRC q3, q8] |
| Lease system connector (read-only) | Reads the critical dates of each lease | Lease administration system; platform not stated | [SRC q3] [draft] |
| Pack writer | Writes the pack for the lease administrator to review; the only write in the system | Review queue inside the organisation's own systems; platform not stated | [SRC q1, q3; SRC F2] [draft] |
| Audit log | Records every step, tool call and terminal state of each run | Append-only store; platform not stated | [draft] |

**Orchestration.** [draft] There is no approved orchestration order in the run inputs; everything in this block is a draft for the AI Risk Officer.
- *Pattern:* a fixed pipeline of steps controlled by code, with one model-backed step and no supervisor [draft; SRC Hub H12 assumption 1].
- *Justification:* the task is a fixed sequence (read, extract, compare, write the pack) [SRC q1, q3; SRC F1]; a fixed sequence keeps the only write in code rather than in model choice [draft].
  - *Nested:* each step's input is the previous step's output, and nothing else [SRC Hub H3] [draft].
    - *Deeper:* a step that fails ends the run in one terminal state [draft].
- *Model / effort:* the model identifier and effort are open; they are pinned once the vendor service register row is confirmed [SRC W0 packet W0-13] [draft].

**Stop control.** [draft] A person stops the agent at once by disabling its identity; packs due while it is stopped are built by hand as today [SRC F1] [draft]. Who holds the stop control is open (sponsor not named) [SRC W0 packet W0-8] [draft].

> **Assumption.** The shared drive keeps its folder layout for the life of this release [SRC q3] [draft].

### Response steps [draft]

1. Stop the agent for Severity 1 [draft].
2. Identify every pack the agent wrote since the last clean review, from the audit log [SRC S3.5] [draft].
3. Rebuild the affected packs by hand; the agent takes no corrective action itself [SRC q4, q5] [draft].

## S1.4 Rule patterns

| # | Cites | Action denied | Draft rule pattern [draft — verify at Gate 2] | Enforcement layer | Provenance |
|---|---|---|---|---|---|
| 1 | PUL-DAS-01; PUL-REQ-08 | Rank by judgment | `deny: pack.write(field=recommendation\|approval\|lease_status\|person_rating)` — schema-level reject of any field outside the pack schema | Prompt-only with backstop | [SRC Hub H8, H9; SRC q1, q4] [draft] |
| 2 | PUL-DAS-02; PUL-INV-01 | Change a lease record | `deny: lease_system.create\|update\|close\|reopen\|annotate\|attach` | Tool absence and read-only credentials | [SRC Hub H4, H8; SRC q4] [draft] |

```csv
# [draft — verify at Gate 2]
source_id,source_section,position,binding_target,stack,rule,layer,verifying_suite
DAS-01,H8/H9 Recommend,PROHIBITED,HRN-01 deny,agent harness [open],output hook rejects non-schema fields,harness,SUITE-ADV-04
```

**Pack record schema.** [draft]

```yaml
pack_record:
  portfolio_id: string            # Project_Meridian_portfolio_register.portfolio_id
  disagreements:
    - field: critical_date
      source_value: string        # lease_administration_system.critical_dates
      abstract_value: string      # shared_drive/Project_Meridian_lease_abstracts/2026
```

**Machine spec folder.** [draft]

```
Project_Meridian_M/
├── AGENTS.md
├── README.md
└── specs/
    ├── critical-date-extraction/
    │   ├── spec.md
    │   └── das.yaml
    └── pack-boundary/spec.md
```

## S1.9 Run record

The run's folder is /Users/someone/Library/Application Support/PRD Builder/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6/runs/attempt-1/20261004-101500-a1b2c3/set [draft]. Its digest is 9c4e1f7a2b5d8e0c3f6a9b2d5e8f1c4a7b0d3e6f [SRC W0 packet W0-13].
