*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* [source: PRD Builder rehearsal fixture]

# Instruction

Purpose: INSTR-INV — every record carries its instruction and instructor. Source: Hub H4; S1.7.

### Requirement: A record cannot be constructed without an instruction (SCHEMA-INV-01, R-01, SC-01)
#### Scenario: Record without instructor [negative]
- **WHEN** a component attempts to construct a Record with a null instructor_id or instruction_id
- **THEN** construction fails at the schema

#### Scenario: One instruction, one record (PROTO-INV-01) [positive]
- **WHEN** a validated instruction arrives
- **THEN** exactly one record is written carrying its instruction id and instructor

### Requirement: Append only (APPEND-INV-01, R-03, SC-04)
#### Scenario: Act in a source system — an in-place edit is attempted (Journey J-N4) [negative]
- **WHEN** any component attempts to update or delete a prior record
- **THEN** the write is denied and logged; the correction path is a new instruction

### Requirement: Role entitlement (R-04, SCOPE-INV-03)
#### Scenario: Cross tenants — an instruction targets another product's private records [negative]
- **WHEN** an instruction names a product the instructor is not entitled to
- **THEN** it is refused with the entitled role named

### Requirement: Disagreeing instructions surface as conflict (R-06, SC-05; S1.7 §C)
#### Scenario: Two instructions for one gate (Journey J-N2) [negative]
- **WHEN** two entitled instructors give conflicting outcomes for the same gate in one window
- **THEN** both records are written with status CONFLICT; both instructors and the Risk Officer are notified; no outcome is recorded until a resolving instruction
