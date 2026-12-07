# Release Path and Human of Record

Purpose: every recommendation, report, and client communication has a named, licensed human. Source: Hub H8; PCE C-HARD-02, SCHEMA-INV-04, PROTO-INV-01, SCOPE-INV-03.

## Requirements

### Requirement: A ReportRelease requires a licensed human (C-HARD-02, SCHEMA-INV-04, SC-10)
A ReportRelease SHALL NOT be constructible without a non-null licensed reviewer_id, a reviewer_license_ref, and recommendations_authored_by_human == True; no agent has a code path that constructs one.

#### Scenario: Release without a licensed reviewer fails [negative]
- **WHEN** code attempts to construct a ReportRelease with a null reviewer_id or without a license reference
- **THEN** construction fails at the schema

#### Scenario: An agent cannot set recommendations_authored_by_human [negative]
- **WHEN** any agent output is inspected for a ReportRelease construction path
- **THEN** none exists

### Requirement: RELEASED is reachable only from REVIEW via a human (PROTO-INV-01)
#### Scenario: Quarterly report released (Journey J1) [positive]
- **WHEN** the Client Account Lead resolves open items, authors the recommendations, and approves
- **THEN** the ReportRelease carries her identifier, her license reference, and the as-of timestamps of every input
- **AND** no builder rule or agent output produced the RELEASED state

### Requirement: Exactly one role may author a recommendation or communicate externally (SCOPE-INV-03, PRO-03, PRO-04)
#### Scenario: Only the licensed account lead may communicate with a client [negative]
- **WHEN** the role-capability matrix is tested
- **THEN** the Client Account Lead is the only role with external communication and recommendation authorship
- **AND** every client-facing artifact names the responsible licensed human

### Requirement: Review decisions carry a reviewer (FIN-02)
#### Scenario: Conflict resolved by the analyst (Journey J2)
- **WHEN** the analyst resolves a CONFLICT
- **THEN** a ReviewDecision with a required reviewer_id records the resolved value and any precedent note
- **AND** no source system is modified
