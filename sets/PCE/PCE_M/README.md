# PCE — Machine-Readable Spec (M)

**Version:** 1.0 · **Date:** 2026-09-09 · **Standard:** Agentic PRD Standard v3, §6
**Generated from:** [PCE_H_Hub.md](../PCE_H_Hub.md) (H4, H6, H9, H10, H11, H12) and [PCE_S2_Evaluation_Specification.md](../PCE_S2_Evaluation_Specification.md)
**Convention:** OpenSpec-style layout — `specs/` is the current truth; `changes/<name>/` holds proposed deltas; archiving folds deltas into `specs/`.
**Rule:** M is generated, never authored independently. A discrepancy between M and the hub is a defect in M.

## Layout

```
PCE_M/
├── README.md                     this file
├── AGENTS.md                     standing instructions for any agent working in this repo
├── traceability.csv              149 requirements: id, mechanism class, verification, source, standard location
├── specs/                        current truth, one capability per folder
│   ├── recommendation-line/spec.md
│   ├── client-isolation/spec.md
│   ├── no-action/spec.md
│   ├── event-consolidation/spec.md
│   ├── occupancy-cost/spec.md
│   ├── query-assistant/spec.md
│   ├── staleness/spec.md
│   ├── release-path/spec.md
│   ├── boundaries/spec.md
│   └── das.yaml              H8 delegation authority scope, one row per action
└── changes/
    ├── add-entra-agent-id/       a worked delta (proposal, delta spec, tasks)
    └── archive/                  dated, completed changes (empty at v1.0)
```

## Spec format

Each `spec.md` has `### Requirement:` headings carrying the PCE requirement ID, followed by `#### Scenario:` blocks in WHEN / THEN form. Scenarios in which behavior must **not** occur are the negative eval tasks required by Hub H9; each maps to a suite in S2.

## Mapping to the human-readable set

| Human-readable source | Here |
|---|---|
| Hub H4 governing invariants; H9 boundaries | `specs/recommendation-line`, `specs/no-action`, `specs/client-isolation`, `specs/boundaries` — negative scenarios |
| Hub H8 DAS | `specs/das.yaml`; `das_position` column in traceability.csv |
| Hub H6 journeys | Positive scenarios across the specs |
| Hub H10 requirements; S1.2 contracts | `specs/*` requirements, with IDs |
| Hub H11 success criteria; S2 tasks | One scenario per task family |
| S1.7 schemas | Referenced by name; schema files ship with the code |
| S6.3 deltas | `changes/` |
| Hub H14 manifest | This README is the store index the product repo references |

## What is not here

H1 press release and FAQ, H2 problem statement, H5 personas, H7 principles, H13 release window — narrative sections with no machine-readable form.
