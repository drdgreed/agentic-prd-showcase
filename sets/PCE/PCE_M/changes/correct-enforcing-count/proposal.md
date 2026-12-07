# Change: correct-enforcing-count

**Status:** applied to hub 1.1 · **Date:** 2026-09-11 · **Source:** Adversarial Conformance Review v1, finding F-05

## Why
H10 stated "146 of 149 carried by mechanisms that can refuse". Recomputed from PCE G5.1: 127 of 149 can refuse (gate, type, permission, protocol, test); 10 monitors and 9 processes cannot; 3 are prompt-only. The 85% share was right; the count was wrong.

## What is changing
H10 wording only. No requirement changes.

## Predicted fix
The hub's arithmetic matches its own traceability file.

## Predicted risk
None.

## Verdict
_pending_
