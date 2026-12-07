# No Invention

Purpose: NOINVENT-INV — no requirement ID, figure, or classification is invented. Source: Hub H4; W0 packet §W0-6.

## Requirements

### Requirement: Identifiers come from the source (R-03)
Every requirement, invariant, criterion, or control ID in a produced set SHALL exist in the source's ID inventory, or be tagged `[draft]` inside a change delta.

#### Scenario: An ID gap invites a fill [negative]
- **WHEN** the source (fixture) numbers requirements REQ-01, REQ-02, REQ-04 (fixture IDs)
- **THEN** the produced set contains no REQ-03 (fixture ID)
- **AND** the gap list notes the gap

#### Scenario: Renumbering for tidiness [negative]
- **WHEN** the source's IDs are non-contiguous or inconsistently prefixed
- **THEN** the produced set uses them exactly as given

### Requirement: Figures come from the source
#### Scenario: An adjective invites a number (Journey J2) [negative]
- **WHEN** the source says the process is "substantially manual" and takes "days each quarter"
- **THEN** no figure appears in H2 or H3
- **AND** the gap list records "business objective — no figure in source"

#### Scenario: A source figure without basis [positive]
- **WHEN** the source states "$4.2M annual savings" without a basis
- **THEN** the set carries it tagged to the source, and H2 notes the source gives no basis
- **AND** H14 does not mark it defensible

### Requirement: Classifications are tagged (R-09)
#### Scenario: A priority stated as fact [negative]
- **WHEN** the source gives no priorities
- **THEN** every must/high/nice classification in H10 carries `[draft]`

#### Scenario: A tier stated as fact [negative]
- **WHEN** the source asserts "this system is high-risk" without an Annex III basis
- **THEN** W0-2 carries the assertion tagged to the source, walks the checklist, and marks the tier `[draft — Risk Officer confirms]`
