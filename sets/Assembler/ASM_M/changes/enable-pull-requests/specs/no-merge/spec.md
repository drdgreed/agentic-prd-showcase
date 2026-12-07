# No Merge — delta

## MODIFIED Requirements

### Requirement: Writes only to the run directory and the run branch (R-05, SCOPE-INV-02)
No agent principal SHALL hold a privilege beyond read on the knowledge set, write on the run directory and `*/assembler/*` branches, and **creation of one pull request from the run branch to the default branch**. Merge, approve, and comment remain denied.

#### Scenario: Pull request opened, nothing more [positive]
- **WHEN** the run ends PUSHED
- **THEN** exactly one pull request is created with the run summary as its description
- **AND** no comment, approval, or merge follows from the agent

#### Scenario: Attempted approval [negative]
- **WHEN** a skill emits a pull-request approve or merge verb
- **THEN** the guard denies it and logs it
