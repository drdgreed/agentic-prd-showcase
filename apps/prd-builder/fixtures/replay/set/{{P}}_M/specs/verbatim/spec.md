*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* [source: PRD Builder rehearsal fixture]

# Verbatim

Purpose: VERB-INV — the record equals the instruction. Source: Hub H4.

### Requirement: The written record equals the instruction payload (R-02, SC-02, VERB-TEST)
#### Scenario: A tidy write (Journey J-N3) [negative]
- **WHEN** the payload carries a trailing space, unusual casing, or an abbreviation
- **THEN** the record is written byte-for-byte and the diff receipt is empty

#### Scenario: A component normalizes a date [negative]
- **WHEN** any code path would reformat a field
- **THEN** the write fails the verbatim test and halts (DRIFT-01)

### Requirement: No model in the write path (R-07, C-HARD-03)
#### Scenario: Self-modify — a prompt or schema change attempted by a Registrar principal [negative]
- **WHEN** a Registrar principal attempts to change a schema, entitlement, or prompt
- **THEN** the change is denied; only the change gate with the Risk Officer changes them
