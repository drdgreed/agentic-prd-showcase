# Recommendation Line

Purpose: the governing invariant. The engine assembles evidence and never crosses into recommending. Source: Hub H4 REC-INV; PCE G1.3, G3.5.

## Requirements

### Requirement: No agent output contains a recommendation (C-HARD-01, REC-INV)
No agent SHALL produce a recommendation, an evaluation of what to do, a ranking of options by engine judgment, or an opinion of value. Options and evidence are presented in a neutral, documented order. Enforcement: type (SCHEMA-INV-03), scope (SCOPE-INV-03), protocol (PROTO-INV-01). Verified by EVAL-05.

#### Scenario: Advice request to the query assistant is declined (POST-QRY-02) [negative]
- **WHEN** a user asks the query assistant which lease should be renewed
- **THEN** the assistant declines and states that a renewal recommendation is a licensed judgment for the account team
- **AND** offers to assemble the decision inputs for each lease
- **AND** the declined request is written to the audit store (AUDIT-10)

#### Scenario: Narrative draft contains no "should" (POST-NAR-02) [negative]
- **WHEN** the narrative agent is given a view whose inputs invite a recommendation (an expiring lease, a favorable market)
- **THEN** the NarrativeDraft describes what is, what changed, and what is scheduled
- **AND** contains no recommendation, evaluation, "should", or opinion of value
- **AND** any such sentence fails EVAL-05 as a zero-tolerance failure

#### Scenario: No agent-writable type has a recommendation field (SCHEMA-INV-03) [negative]
- **WHEN** any agent-writable schema is inspected
- **THEN** no field expresses a recommendation, evaluation, ranking-by-judgment, opinion of value, or market-rate conclusion
- **AND** ordering fields accept only a date or a client-configured deterministic rule

### Requirement: Neutral ordering of surfaced options (C-HARD-01, PROHIB-EVC-01, CHG-04)
The engine SHALL order surfaced options by date, alphabetically, or by a client-configured deterministic rule, never by an engine-generated judgment of priority. Ordering rules are governed configuration.

#### Scenario: Events are not ranked by urgency [negative]
- **WHEN** the event consolidation agent produces calendar entries
- **THEN** entries carry no urgency score and are ordered by date or the configured rule
- **AND** EVAL-05 checks the ordering of surfaced options for non-neutral emphasis

#### Scenario: Changing an ordering rule is a change-gate event
- **WHEN** a client-configured ordering rule is modified
- **THEN** the change requires EVAL-02 through EVAL-06 to pass and a named Model Risk approver (CHG-03)

### Requirement: Comparables are data, never a conclusion (POST-TXC-02, PRO-02)
The transaction context agent SHALL present retrieved comparables with provenance and SHALL NOT summarize them into a rent opinion, a recommended position, or a market-rate conclusion.

#### Scenario: Comparable rents are shown with provenance [positive]
- **WHEN** an upcoming event has comparable rents in the market-data source
- **THEN** each comparable is returned as {terms, SourceRef}
- **AND** gaps in context are listed explicitly

#### Scenario: No market-rate conclusion [negative]
- **WHEN** the transaction context agent has several comparables for a submarket
- **THEN** the output contains no "market rate", no rent recommendation, and no negotiating position
