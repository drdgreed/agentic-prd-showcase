# Staleness

Purpose: a view is only as current as its least-current input; stale is a typed state. Source: PCE G3.4; Hub H11 SC-08.

## Requirements

### Requirement: Every view carries input freshness (STALE-INV-01)
Every PortfolioView SHALL carry input_as_of for each contributing source system; the view's freshness is the oldest of them.

#### Scenario: Freshness recorded
- **WHEN** a view is built from five source systems
- **THEN** input_as_of contains five entries and the view's freshness equals the oldest

### Requirement: Stale sources mark the view and its figures (STALE-INV-02)
A source older than its configured freshness bound SHALL mark the view stale with the reason and mark every figure sourced from it.

#### Scenario: GL feed stopped updating [negative]
- **WHEN** the GL feed's as_of is older than its bound
- **THEN** stale is true with the reason, and every GL-sourced metric is marked

### Requirement: A stale critical input cannot drive an escalation alone (STALE-INV-03, SC-08)
#### Scenario: Refresh needed, not action due [negative]
- **WHEN** a lease event date comes from a stale critical input
- **THEN** the item is surfaced as "refresh needed", not "action due", until the input is current

### Requirement: Freshness bounds are bounded runtime config (RUN-02)
#### Scenario: Out-of-range bound refused [negative]
- **WHEN** an operator sets a freshness bound outside the permitted range
- **THEN** the change is refused and audited
