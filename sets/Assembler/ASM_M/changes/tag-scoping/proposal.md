# Change: tag-scoping

**Status:** applied to hub 1.2, packet 1.2, provenance spec, Playbook 1.1 · **Date:** 2026-09-11 · **Source:** Adversarial Conformance Review v1, F-02

## Why
The corpus tags at block level in places (a section lead "*All of H1 is [draft]*"; a provenance column per table; a bracketed source on a caption). R-02 as written demanded a tag on every paragraph and cell, so both worked-example sets would have failed the Assembler's own gate. Block scoping was the intended rule; it was never written down.

## What is changing
- PROV-INV and R-02: "with block scoping" — a tag on a heading, caption, italic lead, or provenance column covers its block until the next tag; never past the next heading.
- `specs/provenance/spec.md`: two scenarios added.
- Assembly Playbook §2.1 added.

## Predicted fix
The gate measures what the authors meant; the two sets pass the scoped audit except where a block has no tag at all (listed in the review).

## Predicted risk
A block-level tag could be stretched over content it does not cover — mitigated by the "never past the next heading" rule and by the cell-level audit inside tables.

## Verdict
_pending_
