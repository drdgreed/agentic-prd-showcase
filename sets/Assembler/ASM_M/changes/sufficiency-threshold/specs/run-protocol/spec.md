# Run Protocol — delta

## ADDED Requirements

### Requirement: Drafting starts only above the information threshold, on a recorded check (change sufficiency-threshold)
After INGEST and before W0, a run SHALL check the information threshold (`sufficiency.py check`) on the request's answers and, on the spec door, the ingest report of its documents, leaving out the source the request marks as the requester's own answers (`answers_source`). It SHALL record the result in `sufficiency.json` and the ledger record `sufficiency_checked` (ids and statuses only). It SHALL stop, with no drafting stage and no model call, unless the threshold is met, every follow-up in the request is answered by the requester or dismissed by the operator with a reason, and the request's `review` block matches its current material: the check ran, or the operator dismissed it with a reason after it failed.

#### Scenario: Below the threshold [negative]
- **WHEN** a question is missing or thin, or a core question (q1, q2, q4, q6, q7) is "I don't know"
- **THEN** the run ends STOPPED after INGEST, naming the questions
- **AND** no stage prompt is written and no model is called

#### Scenario: A follow-up left open [negative]
- **WHEN** a follow-up in the request is neither answered nor dismissed with a reason
- **THEN** the run ends STOPPED after INGEST, naming the follow-up

#### Scenario: No recorded check [negative]
- **WHEN** the request has no `review` block, or one made on other material, or one that cannot be read
- **THEN** the run ends STOPPED after INGEST, saying which
- **AND** no model is called

#### Scenario: A document is never the answer to q6 [negative]
- **WHEN** a document on the spec door has a regulatory section and the requester has not answered q6
- **THEN** the threshold is not met

#### Scenario: Check recorded [positive]
- **WHEN** the threshold is met, every follow-up is settled, and the `review` block matches the current material
- **THEN** W0 starts
- **AND** every drafting stage reads the settled follow-ups as `followups.md`, the requester's words labelled as evidence, with a dismissed follow-up shown only as dismissed
- **AND** on the spec door every drafting stage reads the request's own answers and the T6 screen as `requester_answers.md`, unless a source is marked as the answers
