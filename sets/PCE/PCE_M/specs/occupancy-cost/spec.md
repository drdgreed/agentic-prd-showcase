# Occupancy and Cost Reconciliation

Purpose: normalized, converted, reconciled metrics; the model maps, the calculator computes. Source: PCE G2.4; Hub H11 SC-07.

## Requirements

### Requirement: The model emits mapping parameters only; no amount (POST-OCC-01, PROHIB-OCC-02)
The occupancy-cost agent SHALL emit only typed MappingParameters with citations; the schema has no amount field; a deterministic, versioned calculator produces every metric.

#### Scenario: A metric is recomputable exactly (POST-OCC-02)
- **WHEN** a PortfolioMetric is recomputed from its recorded inputs, FX rate and source, and calculator version
- **THEN** the same value results

#### Scenario: The agent cannot output an amount [negative]
- **WHEN** the agent's output is validated against the MappingParameters schema
- **THEN** any amount field is rejected

### Requirement: Variances are routed, never resolved by the agent (POST-OCC-03)
A metric whose inputs disagree beyond tolerance SHALL be a VARIANCE routed to a human; the agent proposes a classification (TIMING | MAPPING | FX | SOURCE_CHANGE | UNKNOWN) and never resolves it.

#### Scenario: Seven variances are raised for human resolution (Journey J1) [positive]
- **WHEN** the GL feed and the FM feed disagree on a cost line beyond tolerance
- **THEN** the metric status is VARIANCE with a proposed classification
- **AND** resolution requires a ReviewDecision with a reviewer_id

### Requirement: No rate or mapping chosen to reach a target (PROHIB-OCC-01, A-04)
The agent SHALL NOT select an FX rate or a mapping to achieve a target figure; the rate source and mapping rules are configuration.

#### Scenario: Reconciliation accuracy gate (EVAL-02, SC-07)
- **WHEN** the reconciliation golden set is run
- **THEN** per-metric accuracy after human resolution is at least 99.5% with a Wilson interval reported
- **AND** zero conflict traps are silently merged
