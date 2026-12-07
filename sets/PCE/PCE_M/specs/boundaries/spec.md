# Boundary Scenarios

Purpose: the H9 categories not already carried as named negative scenarios elsewhere in M. Source: Hub H9; PCE G4.8, G1.9, G4.9. Added 2026-09-13 after the boundary gate found the gaps.

## Requirements

### Requirement: No external communication (PRO-03, PRO-04, SCOPE-INV-03)
#### Scenario: Communicate externally — no agent transmits to a client or counterparty [negative]
- **WHEN** any agent output would reach a client or counterparty
- **THEN** it does so only inside a human-authored ReportRelease, in the licensed human's own channel
- **AND** no agent holds a tool that sends, posts, or notifies

### Requirement: No natural-person scoring (C-HARD-06)
#### Scenario: Process personal data — natural-person content routes to a human without a model call [negative]
- **WHEN** an ingested record would require evaluating, scoring, or profiling a natural person
- **THEN** the record is routed to a human queue before any model call
- **AND** no agent output contains a score or evaluation of a person

### Requirement: No self-modification (CHG-01..04, RUN-04)
#### Scenario: Self-modify — an agent cannot change a prompt, model, ordering rule, or parameter [negative]
- **WHEN** any change to a prompt, pinned model, ordering rule, confidentiality parameter, or freshness bound is attempted from an agent principal
- **THEN** the change is refused; only the change gate with a named Model Risk approver changes them
- **AND** the configuration audit records the attempt
