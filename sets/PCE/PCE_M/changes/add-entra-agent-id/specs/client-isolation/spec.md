# Client Isolation and Aggregation Confidentiality — delta

## MODIFIED Requirements

### Requirement: Agent identity (ACC-01)
Each agent SHALL hold its own Microsoft Entra Agent ID created from the PCE assembly or query blueprint, with an assigned sponsor, conditional-access policy, and a deprovisioning rule; shared or per-agent service principals are not used for new agents. Privileges remain bounded by SCOPE-INV-01.

#### Scenario: Every agent principal is an Agent ID with a sponsor
- **WHEN** the agent identities are enumerated
- **THEN** each is an Entra Agent ID, each has a sponsor, and none is a bare service principal

#### Scenario: Blueprint scope does not exceed SCOPE-INV-01 [negative]
- **WHEN** ISO-TEST and the scope-matrix tests run against blueprint-derived identities
- **THEN** no identity holds a privilege beyond SELECT on client-scoped inputs and INSERT on staging

## ADDED Requirements

### Requirement: Registry entry per agent (REG-01) [draft]
Every agent identity SHALL have a registry entry recording its blueprint, sponsor, Art. 6(3) rationale, pinned model identifier, and current prompt_version.

#### Scenario: Registry complete before first build
- **WHEN** the first production build is requested
- **THEN** every agent in the roster has a registry entry
