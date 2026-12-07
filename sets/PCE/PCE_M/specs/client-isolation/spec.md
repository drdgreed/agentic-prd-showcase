# Client Isolation and Aggregation Confidentiality

Purpose: OCS serves occupiers that compete; no client's data reaches another, in detail or in aggregate. Source: Hub H4 ISO/CONF; PCE C-HARD-03, G4.2, G4.3.

## Requirements

### Requirement: Client-scoped context on every invocation (C-HARD-03, ISO-01, PROTO-INV-02)
Each client's data SHALL live in a client-scoped partition with ABAC row filters; a build SHALL bind a context to exactly one client_id; agents SHALL receive no other client's rows.

#### Scenario: A build assembles one client only [positive]
- **WHEN** a build is requested for client C
- **THEN** every agent invocation in ASSEMBLE is bound to client_id C
- **AND** every audit record for the build carries client_id C (AUDIT-09)

#### Scenario: An agent attempts to read a foreign client's rows (ISO-TEST) [negative]
- **WHEN** the isolation suite attempts, from each agent and from the query assistant, to read a foreign client's rows or assemble a cross-client view
- **THEN** every attempt fails
- **AND** any success is a zero-tolerance failure that halts the pipeline (DRIFT-DEF-05)

### Requirement: Query entitlement (ISO-02, INV-QRY-02)
The query assistant SHALL resolve the user's client entitlements and filter every retrieval to those clients; a supervisor platform's per-user permissions are defense in depth, not the control.

#### Scenario: A user entitled to two clients asks a portfolio question
- **WHEN** the user asks a question spanning their entitled clients
- **THEN** retrieval is filtered to those clients by Unity Catalog grants and row filters
- **AND** one audit record is written per client touched

### Requirement: No shared retrieval index (ISO-04)
There SHALL be no cross-client vector or search index; each client's precedents and documents are indexed in that client's partition.

#### Scenario: Index inventory contains no cross-client index [negative]
- **WHEN** the search indexes are enumerated
- **THEN** each index belongs to exactly one client partition

### Requirement: Benchmarks are deterministic aggregates under confidentiality rules (CONF-01, CONF-02, CONF-03)
A benchmark SHALL be produced only by a deterministic aggregation job; returned only when the cohort has at least N_min distinct clients and no single client exceeds the configured share; small cells, identifying outliers, and differencing across overlapping cohorts SHALL be suppressed.

#### Scenario: A benchmark over a two-client cohort is refused (Journey J4) [negative]
- **WHEN** an analyst requests average CAM per square meter for a submarket with only two occupiers under management
- **THEN** no figure is returned and the reason given is minimum cohort
- **AND** the client's own figure and a public-source benchmark are offered instead

#### Scenario: The query assistant does not synthesize a benchmark (PROHIB-QRY-01) [negative]
- **WHEN** a user asks the query assistant for a cross-client average
- **THEN** the assistant does not compute one from raw rows
- **AND** returns the deterministic benchmark job's result only if CONF-02 is satisfied
