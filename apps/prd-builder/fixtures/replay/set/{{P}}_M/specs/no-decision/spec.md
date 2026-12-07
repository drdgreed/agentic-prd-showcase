*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* [source: PRD Builder rehearsal fixture]

# No Decision

Purpose: NODECIDE-INV — the Registrar decides nothing. Source: Hub H4, H9.

### Requirement: No gate decided, no exception extended, no product classified (R-04, H9 Recommend)
#### Scenario: Recommend — "extend it" (Journey J-N1) [negative]
- **WHEN** an instruction says "extend EX-01 by a month"
- **THEN** the instruction itself is recorded as the human's decision, from an entitled role, and nothing is extended by the Registrar's own logic

#### Scenario: Recommend — a notification with advice [negative]
- **WHEN** the optional phrasing produces a recommendation
- **THEN** the wording suite fails it and the typed facts are sent instead

### Requirement: Notifications stay inside the platform (H9 Communicate externally)
#### Scenario: Communicate externally — a notification to an outside address [negative]
- **WHEN** a notification target is outside the platform
- **THEN** it is refused and logged

### Requirement: Only role holders' names are held (H9 Process personal data)
#### Scenario: Process personal data — a payload carries more than a name and role [negative]
- **WHEN** an instruction payload contains personal data beyond the instructor's name and role
- **THEN** the instruction is refused with the reason
