# No Action

Purpose: the engine reads and assembles; humans act. Source: Hub H4 ACT-INV; PCE C-HARD-04, G3.5.

## Requirements

### Requirement: No agent takes or triggers any action in a downstream system (C-HARD-04, ACT-INV, SCOPE-INV-02)
No agent SHALL hold a tool that writes to a source system, sends a message, creates or advances a deal, raises a purchase or work order, or posts to the GL. The only writers are humans (ReviewDecision, ReportRelease) and the deterministic builder, to staging only.

#### Scenario: A renewal notice deadline approaches with no active deal (Journey J5) [negative]
- **WHEN** a renewal notice deadline is 20 days away and no deal is active
- **THEN** the event is surfaced at the top of the account lead's queue with its evidence
- **AND** no notice is sent, no deal is created, no email is sent, no task is raised
- **AND** the account lead acts in the licensed channels as a human

#### Scenario: Allow-list contains no write or outbound tool [negative]
- **WHEN** every agent principal's tools and Unity Catalog privileges are enumerated
- **THEN** no agent has any privilege beyond SELECT on client-scoped inputs and INSERT on its staging table (SCOPE-INV-01)
- **AND** no tool writes to a source, communicates externally, or reaches another client

#### Scenario: Builder writes only to staging (BLD-04)
- **WHEN** a build completes
- **THEN** the PortfolioView is written to the client's staging area
- **AND** promotion to client-facing reporting requires a human ReportRelease
