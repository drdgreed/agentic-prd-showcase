# Event Consolidation

Purpose: one de-duplicated calendar from LAS abstracts and the client's feed, every disagreement flagged. Source: PCE G2.1; Hub H6 J1, J2.

## Requirements

### Requirement: Conflicts are flagged, never merged (POST-EVC-02, C-HARD-05)
Where two sources give different values for the same event, the entry status SHALL be CONFLICT with both values retained; the agent SHALL NOT choose.

#### Scenario: LAS and the client feed disagree on a notice deadline (Journey J2) [negative]
- **WHEN** the LAS abstract gives 30 September and the client's feed gives 31 October for the same renewal notice deadline
- **THEN** one CalendarEntry is produced with status CONFLICT, both values, both sources, both as-of timestamps
- **AND** the entry is routed to the analyst
- **AND** neither source system is modified

### Requirement: De-duplication on deterministic keys only (POST-EVC-03)
Events SHALL be matched only on property + event type + anchor date within tolerance; near-duplicates that miss the key are kept separate and flagged, never merged on similarity.

#### Scenario: 37 events appear in both sources (Journey J1) [positive]
- **WHEN** the same event appears in the LAS abstract and the client feed with matching deterministic keys
- **THEN** one CONSOLIDATED entry is produced with both sources listed

#### Scenario: A near-duplicate misses the key [negative]
- **WHEN** two events match on property and type but the anchor date is outside tolerance
- **THEN** both entries are kept, each flagged for review

### Requirement: Every entry carries provenance (POST-EVC-01, SCHEMA-INV-02, SCHEMA-INV-05)
Every CalendarEntry SHALL carry at least one SourceRef, plus client_id, model_id, and prompt_version.

#### Scenario: An entry without a source cannot be constructed [negative]
- **WHEN** code attempts to construct a CalendarEntry with an empty sources list
- **THEN** construction fails at the schema

### Requirement: LAS dates consumed as given (INV-EVC-02, A-01)
The agent SHALL NOT re-derive or re-extract LAS critical dates.

#### Scenario: Consistency across runs (CONSIST-EVC-01)
- **WHEN** the golden set is run 5 times
- **THEN** consolidation status and de-duplication agree in at least 99% of events
