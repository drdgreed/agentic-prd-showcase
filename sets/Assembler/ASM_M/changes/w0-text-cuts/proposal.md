# Change: w0-text-cuts

**Status:** applied to `skills/assembler/scripts/interview.py` · **Date:** 2026-10-02 · **Decided by:** the AI Product Owner (David Reed), 2026-10-02

## Why
In a PRD Studio rehearsal, the interview door's W0 packet showed two text defects. W0-2 read "no client data.. Tier:": the template adds a full stop after q7 even when the answer ends with one. W0-7's table quoted q3 as "It should not writ" and W0-13 as "it woul.": both cut the answer at a fixed number of characters, in the middle of a word, with nothing to show that it was cut. The brief's q2 sentence had a narrower form of the first defect: it removed a final full stop and added one, so an answer ending in "?" or "!" read "?." or "!.".

## What is changing
- A full stop follows an answer only if the answer does not already end with . ! ? or … (before any closing quote, bracket or emphasis mark). This applies to W0-2 (q7) and W0-13 (q3) in the packet, and to q2 and q4 in the brief. In the brief, a q4 with no stop of its own now gets one before "In addition".
- W0-7's table cell and W0-13's candidates line still quote q3 short, within the same limits (80 and 120 characters). A longer answer is cut at the last space before the limit and ends with "…", which counts within the limit; a single word longer than the limit is cut at the limit. An answer that fits is quoted exactly. W0-4 T2 quotes q3 in full, as before.
- The requester's words are otherwise unchanged. No requirement, invariant or boundary changes.
- The copy of the skill under `sets/Assembler/skills/` is not changed (known gap T11).

## Predicted fix
W0-2, W0-13 and the brief end each answer with one stop. A reader of W0-7 and W0-13 sees where q3 was shortened, and finds all of it in W0-4 T2.

## Predicted risk
Where q7 ends with its own stop or q3 is longer than 80 characters, the W0 packet's text changes, so its sha256 changes: a decision PRD Studio recorded against an older packet for such answers reads as stale and is recorded again. Packets already written keep their text and fingerprint. An answer whose only space comes early (a short word, then a long web address) is cut at that space, so W0-7 may show only its first word; W0-4 T2 still has the whole answer. Gates, the reader test and the views are unaffected (suites pass).

## Verdict (recorded at next iteration)
_pending_
