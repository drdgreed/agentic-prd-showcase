# <PRODUCT> — Machine-Readable Spec (M)

**Version:** 0.1 · **Standard:** Agentic PRD Standard v3.10.4, §6 · **Generated from:** hub (H4, H6, H9, H10, H11, H12) and S2
**Convention:** OpenSpec-style — `specs/` is current truth; `changes/<name>/` holds deltas; archive folds deltas in after merge.
**Rule:** generated, never authored independently; a discrepancy with the hub is a defect in M.

## Layout
<!-- tree of specs/<capability>/spec.md, changes/, archive/, AGENTS.md, traceability.csv -->

## Spec format
`### Requirement: <name> (<source IDs>)` then `#### Scenario: <name> [positive|negative]` with **WHEN** / **THEN** / **AND** lines.

## Mapping to the human-readable set
| Human-readable source | Here |
|---|---|
| H4 invariants; H9 boundaries | negative scenarios |
| H8 DAS | `specs/<capability>/das.yaml` — one row per action: action, position, enforced_by, approvers[{role, level}], evidence_cadence, t6_flag; traceability.csv gains `das_position` |
| H6 journeys | positive scenarios |
| H6 Interface | `specs/ui/spec.md`: one screens-and-channels table, then requirements, each with the H10 ID it traces to or a `UI-NN` ID (§7), with positive scenarios (tasks, decision evidence, disclosure placement, and the item 5 states, each saying what happened and what the person can do next) and negative scenarios that cite the H9 boundary scenario by ID and add only the interface assertion (no control is rendered; a conversational request is declined) |
| H10 requirements; S1.2 contracts | requirements with IDs |
| H11 criteria; S2 tasks | one scenario per task family |
| S6.3 deltas | changes/ |

## UI spec skeleton
```
# User Interface
## Screens
| Screen | Who | Main task | Primary action |
|---|---|---|---|
## Requirements
### Requirement: <statement> (UI-NN) [tag]
#### Scenario: <name> (Journey Jn) [positive]
#### Scenario: <name> [negative]
```
Each UI requirement ID goes into `traceability.csv` (the blocking `id_audit` gate fails an ID missing from it). Requirements cite H6 Interface by item instead of copying its lines.

## What is not here
H1, H2, H5, H7, H13 — narrative.
