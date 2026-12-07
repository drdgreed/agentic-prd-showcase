# Change: w0-4-trigger-list

**Status:** applied to `skills/assembler/scripts/interview.py` · **Date:** 2026-10-01 · **Decided by:** the AI Product Owner (David Reed)

## Why
The interview door's W0 packet wrote the W0-4 worksheet as one line: T1–T7, joined with "·", then Form and Class on a second line that Markdown runs into the same paragraph. Read in PRD Studio, or anywhere Markdown is rendered, the seven triggers look like a single sentence.

## What is changing
- W0-4 is written as a list: one bullet per trigger, T1 to T7, then Form and Class, each on its own line.
- The text of each item, its tag (`[draft …]` or `[SRC interview …]`) and the T6 screen are unchanged. No requirement, invariant or boundary changes.

## Predicted fix
Each trigger can be read and confirmed by the Risk Officer one at a time, as W0-4 intends.

## Predicted risk
The W0 packet's text changes, so its sha256 changes: a decision PRD Studio recorded against an older packet reads as stale and is recorded again. Gates, the reader test and the views are unaffected (suites pass).

## Verdict (recorded at next iteration)
_pending_
