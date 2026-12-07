# Assembler — Machine-Readable Spec (M)

**Version:** 1.0 · **Date:** 2026-09-11 · **Generated from:** the hub (H4, H6, H9, H10, H11, H12) and Appendix B
**Convention:** OpenSpec-style — `specs/` is current truth; `changes/<name>/` holds deltas; archive folds deltas in after merge.
**Rule:** generated, never authored independently; a discrepancy with the hub is a defect in M.

```
ASM_M/
├── README.md
├── AGENTS.md                 standing instructions — also the Skill's boundary block
├── traceability.csv          requirements, invariants, boundaries, criteria, constraints
├── specs/
│   ├── provenance/spec.md    PROV-INV
│   ├── no-merge/spec.md      NOMERGE-INV
│   ├── no-invention/spec.md  NOINVENT-INV
│   ├── run-protocol/spec.md  state machine, termination
│   ├── reader-test/spec.md   isolation and recording
│   ├── scope/spec.md         one negative scenario per remaining H9 category
│   └── das.yaml              H8 delegation authority scope, one row per action
└── changes/
    ├── enable-pull-requests/ the first deferred delta (Q26)
    └── archive/
```

| Human-readable source | Here |
|---|---|
| H4 invariants; H9 boundaries | negative scenarios in `specs/*` |
| H8 DAS | `specs/das.yaml` — one row per action; `das_position` column in traceability.csv |
| H6 journeys J1–J5 | positive and negative scenarios |
| H10 (packet §R); Appendix A contracts | `traceability.csv`; requirements in `specs/*` |
| H11 criteria; Appendix B tasks | one scenario per task family |
| Appendix F deltas | `changes/` |
