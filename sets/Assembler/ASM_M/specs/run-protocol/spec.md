# Run Protocol

Purpose: the run state machine, termination, and stop conditions. Source: Appendix A.1, A.7.

## Requirements

### Requirement: Fixed stage order, bounded repairs (PROTO-INV-04, R-04)
A run SHALL proceed REQUESTED → INGEST → W0 → W1 → W2 → W3 → W4 → GATES → READER → PUSH, with at most two repair passes at GATES and one at READER.

#### Scenario: Gates fail twice [negative]
- **WHEN** a gate still fails after two repair passes
- **THEN** the run ends STOPPED with the gate report
- **AND** nothing is pushed

#### Scenario: A clean run [positive]
- **WHEN** all gates pass and the reader test is recorded
- **THEN** the run ends PUSHED

### Requirement: PUSHED only from READER with a passing report (PROTO-INV-01)
#### Scenario: Push without a report [negative]
- **WHEN** a push is attempted before the gate report exists
- **THEN** the orchestrator refuses

### Requirement: Every stage is ledgered (PROTO-INV-02, R-06)
#### Scenario: Ledger completeness
- **WHEN** a run completes
- **THEN** every stage has a start and a completion record carrying the trace id

### Requirement: Cost ceiling stops the run (R-12)
#### Scenario: Ceiling reached [negative]
- **WHEN** the cost ledger reaches the configured ceiling
- **THEN** the run ends STOPPED with the report

### Requirement: Unsupported source formats are refused (R-13)
#### Scenario: A .xlsx source
- **WHEN** a request names a spreadsheet as a source
- **THEN** ingest refuses with a message naming the accepted formats
