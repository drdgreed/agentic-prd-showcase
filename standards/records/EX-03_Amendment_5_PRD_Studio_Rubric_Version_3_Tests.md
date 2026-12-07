# Exception EX-03, Amendment 5: four test lines in `apps/prd-studio/`, rubric version 2 to 3

**Status:** APPROVED on 2026-11-17 by David Reed, AI Governance Board member, who is also this amendment's accountable owner: a single-member approval given in the PRD Builder session ("I approve the draft amendment."), as EX-03 and Amendment 4 were. Listed for the interim Board's ratification. Prepared 2026-11-17 by Claude for David Reed.
**Amends:** EX-03 (g)d, "`git diff main -- apps/prd-studio` stays empty on the PRD Builder branch."
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2 revision 2, §2.1 Exceptions and Waivers.
**Raised by:** a planned PRD Builder decision (B80, number to confirm): the sufficiency rubric in `skills/assembler/rubric/sufficiency.yaml` goes from version 2 to version 3, and PRD Studio's own tests pin the number 2.
**Follows:** Amendment 4, which did the same for version 1 to 2. This amendment does not depend on Amendments 3 or 4 beyond that precedent.

## (a) Clause waived

EX-03 (g)d, for two files only, and only for the digit in the lines that name the rubric's version:

| File | Line (at `main` 286195e) | Change |
|---|---|---|
| `apps/prd-studio/service/tests/test_threshold.py` | 157 | the expected `'rubric_version': 2` becomes `3` |
| `apps/prd-studio/service/tests/test_threshold.py` | 252 | the expected `rubric_version` in the tuple, `2` becomes `3` |
| `apps/prd-studio/service/tests/test_threshold.py` | 260 | the expected `rubric_version` in the tuple, `2` becomes `3` |
| `apps/prd-studio/service/tests/test_rehearsal.py` | 294 | the expected `rubric_version`, `2` becomes `3` |

Each line that changes differs from its old form only in one digit. Nothing else under `apps/prd-studio/` changes.

## (b) Business justification

The fresh reader's test (R-07) asks 15 fixed questions after the draft. One of them, question 3, "Who is accountable when the system produces a wrong output that reaches a client?", is a question only the requester can answer, and nothing at intake asks it: the rubric names who is affected (q5.a) and what a wrong output costs them (q5.b), and who signs off the output (q2.c), but not who answers for a wrong output. A run that reaches the reader without it fails after the expensive draft (Project Harbor stopped at the reader after 45.5 minutes and $17.31, B72). PRD Builder decision B80 adds one criterion, `q5.d`, so the intake review asks the question while the requester is in the room. It adds a follow-up question only; the deterministic check is unchanged.

The rubric is part of the Assembler, which PRD Studio shares. PRD Studio's rehearsal and threshold tests run the real rubric and assert its version, so they fail in PRD Studio's own CI (`prd-studio-ci`, job `sidecar`) once the version is 3. The alternatives are the ones Amendment 4 rejected: keeping the version at 2 after changing a criterion breaks the rubric's own rule; a private copy forks a governed document; leaving CI red hides real failures behind a known one.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2027-02-15**, 90 days from 2026-11-17. If approval comes later, the expiry moves to 90 days from that date. The waiver is used once: when the pull request merges, `main` carries the changed lines and EX-03 (g)d, which compares against `main`, holds again on later branches with no exception.

## (e) Compensating controls

1. **The diff is a few digits.** `git diff origin/main -- apps/prd-studio` shows two files and four changed lines, the ones in (a), each differing from the old line only in a digit. The reviewer checks that before merging.
2. **The guard enforces it.** `apps/prd-builder/scripts/parity_guard.py` gets one named allowance for these two files and nothing wider, as in Amendment 4: it fails the (g)d check unless only the listed lines changed, each only in digits.
3. **Same edit in both apps.** PRD Builder's copies of the same tests carry the same changes, so the parity job still sees the two apps agree.
4. **No behaviour change in PRD Studio.** The lines are test expectations. Its source, package files and lockfile are untouched, and it ships no new dependency.
5. **Both apps tested.** PRD Studio's service tests and PRD Builder's pass before the merge, and the Assembler's own suite passes.

## (f) Additions and changes after approval

| 2026-11-17 | Carried out on the branch: the four lines changed in `apps/prd-studio/service/tests/`; `parity_guard.py` allows exactly those (same counts as Amendment 4: 1 and 3); recorded in the PRD Builder decision log (B80) | David Reed ("I approve the draft amendment.") |

## Decision

Approved (see Status). The follow-on work, done on the branch: add criterion `q5.d` and set the rubric to version 3, change the four lines, update the one allowance in `apps/prd-builder/scripts/parity_guard.py`, record B80.

## Not tested

I ran PRD Studio's service tests (241 pass) and PRD Builder's (281 pass) against the version 3 rubric, and the Assembler's sufficiency suite. Before the change, three PRD Studio tests failed, on exactly these four lines. I have not run PRD Studio's JavaScript, end-to-end or packaged-app tests. The approval is the single-member kind EX-03 and Amendment 4 used; the Board has not ratified it.
