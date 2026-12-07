# Reader Test

Purpose: an isolated instance answers the fifteen reviewer questions from the set alone. Source: R-07; PROTO-INV-03; Standard Appendix C.

## Requirements

### Requirement: The reader instance has no inherited context (PROTO-INV-03, R-07)
#### Scenario: Isolation verified
- **WHEN** the reader instance is spawned
- **THEN** its context contains the produced set and the question list, and nothing else
- **AND** the subagent configuration is recorded in `reader_test.json`

### Requirement: Every wrong or uncertain answer is a defect in the document
#### Scenario: An uncertain answer [negative]
- **WHEN** the reader cannot state the measurable objective from the set
- **THEN** a defect is logged against H3
- **AND** one repair pass is attempted; what remains is recorded, not hidden

### Requirement: The record travels with the set
#### Scenario: Record in H0
- **WHEN** the branch is pushed
- **THEN** H0 references `reader_test.json` and the defect count
