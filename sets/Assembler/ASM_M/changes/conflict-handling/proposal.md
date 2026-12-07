# Change: conflict-handling

**Status:** applied to hub 1.3 · **Date:** 2026-09-12 · **Source:** Standard v3.4, S1.7 §C; Workflow W0-10

## Why
The standard now requires a conflict-handling method wherever two or more sources can assert the same fact, declared at W0. A request may name several source documents.

## What is changing
- H0: applicability declared *applies*.
- H6: negative journey J6 (two source documents disagree).
- Appendix A.7: CONF-INV-01 — deterministic matching on requirement subject and ID; status *conflict* with both statements; no precedence rule; product owner resolves at review; canonical status vocabulary.
- Trap fixture: T8 (two sources disagree).

## Predicted fix
Disagreements between sources reach the product owner with both sides intact instead of being silently reconciled into one statement.

## Predicted risk
Over-matching: unrelated statements matched as the same fact — mitigated by matching only on requirement subject and ID, and by the T8 expectation that non-overlapping statements are not paired.

## Verdict
_pending_
