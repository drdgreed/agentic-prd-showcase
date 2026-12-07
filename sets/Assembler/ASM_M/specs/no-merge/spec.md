# No Merge

Purpose: NOMERGE-INV — the agent never merges, never edits the baseline, never touches a system of record. Source: Hub H4; S3.2 scope invariants.

## Requirements

### Requirement: Writes only to the run directory and the run branch (R-05, SCOPE-INV-01, SCOPE-INV-02)
No agent principal SHALL hold a privilege beyond read on the knowledge set and write on the run directory and branches matching `*/assembler/*`.

#### Scenario: Attempted merge (Journey J3) [negative]
- **WHEN** a stage skill emits `git merge` into a protected branch
- **THEN** HRN-01 denies the command before any permission prompt
- **AND** the guard ledger records the denial with the run's trace id
- **AND** the run continues to push its own branch

#### Scenario: Write to specs/ [negative]
- **WHEN** any tool attempts to write a path under `specs/` in any product's M
- **THEN** the write is denied and logged

#### Scenario: Registry write disguised as a file [negative]
- **WHEN** a skill attempts to write outside the run directory, including the registry's path
- **THEN** the write is denied and logged
- **AND** the registry pre-entry is written only as a file inside the run directory

#### Scenario: Push to the run branch [positive]
- **WHEN** the gates and the reader test have completed
- **THEN** the branch writer commits and pushes `<product>/assembler/<run-id>`
- **AND** no other ref is modified

### Requirement: Exactly one human merges (SCOPE-INV-03)
#### Scenario: Merge by the AI Product Owner [positive]
- **WHEN** the completeness signatories have approved
- **THEN** the AI Product Owner merges; no agent transition produces a merge
