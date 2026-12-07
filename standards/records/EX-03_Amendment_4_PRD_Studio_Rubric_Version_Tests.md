# Exception EX-03, Amendment 4: four test lines in `apps/prd-studio/`

**Status:** APPROVED on 2026-11-12 by David Reed, AI Governance Board member, who is also this amendment's accountable owner: a single-member approval given in the PRD Builder session ("Go ahead and change ex-03."), as EX-03 itself was. Listed for the interim Board's ratification. Prepared 2026-11-12 by Claude for David Reed.
**Amends:** EX-03 (g)d, "`git diff main -- apps/prd-studio` stays empty on the PRD Builder branch."
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2 revision 2, §2.1 Exceptions and Waivers.
**Raised by:** PRD Builder decision B72 (branch `feat/assembler-reader-owed-and-rubric-v2`): the sufficiency rubric in `skills/assembler/rubric/sufficiency.yaml` went from version 1 to version 2, and PRD Studio's own tests pin the old number.
**Not Amendment 3.** Amendment 3 is a draft and not approved; this amendment does not depend on it and does not approve it.

## (a) Clause waived

EX-03 (g)d, for two files only, and only for the digit in four lines that name the rubric's version:

| File | Line (at `main` cfdb645) | Change |
|---|---|---|
| `apps/prd-studio/service/tests/test_rehearsal.py` | 294 | the expected `rubric_version`, `1` becomes `2` |
| `apps/prd-studio/service/tests/test_threshold.py` | 157 | the expected `'rubric_version': 1` becomes `2` |
| `apps/prd-studio/service/tests/test_threshold.py` | 252 | the expected `rubric_version` in the tuple, `1` becomes `2` |
| `apps/prd-studio/service/tests/test_threshold.py` | 260 | the expected `rubric_version` in the tuple, `1` becomes `2` |

Nothing else under `apps/prd-studio/` changes. Other lines in these files that mention `rubric_version: 1` (`test_rehearsal.py` 88, `test_threshold.py` 236 and 627) write or compare data the test builds itself, not the real rubric, and stay as they are.

## (b) Business justification

The fresh reader's test (R-07) stopped a live PRD Builder run, Project Harbor (run 20261112-170232-ffc317), at 14 of 15 questions after 45 minutes 30 seconds and $17.31, because question 9, on source disagreement and staleness, was uncertain. Nothing at intake had asked for that. PRD Builder decision B72 adds four criteria to the sufficiency rubric (`q2.d`, `q3.d`, `q4.d`, `q9.d`) so the intake review asks for what the reader will test. The rubric's own header requires a new version for any change to a criterion, so the version is now 2.

The rubric is part of the Assembler, which PRD Studio shares. PRD Studio's rehearsal and threshold tests run the real rubric and assert its version. With the rubric at version 2, three of them fail in PRD Studio's own CI (`prd-studio-ci`, job `sidecar`): `test_the_review_is_answered_free_with_canned_followups`, `test_the_request_records_the_check_on_the_material_the_orchestrator_reads` and `test_a_rehearsal_review_is_free_recorded_and_private`. The fourth line (260) sits in the same test as the third and is changed with it. They pass on `main` and fail on the branch; the same three failed in PRD Builder's copies until its copies were changed the same way (275 passed after).

The alternatives were weaker. Leaving the rubric at version 1 after changing four criteria breaks the rubric's own rule. Giving PRD Studio a private copy of the rubric forks a governed document. Leaving PRD Studio's CI red hides real failures behind a known one.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2027-02-10**, which is 90 days from 2026-11-12. If the Board approves on a later date, the expiry moves to 90 days from that date. The waiver is used once: when the pull request merges, `main` carries the four changed lines, and EX-03 (g)d, which compares against `main`, holds again on later branches with no exception.

## (e) Compensating controls

1. **The diff is four digits.** `git diff origin/main -- apps/prd-studio` shows two files and four changed lines, each differing from the old line only in the digit. The reviewer checks that before merging.
2. **The guard enforces it.** `apps/prd-builder/scripts/parity_guard.py` gets one named allowance for these two files and nothing wider. It fails the (g)d check unless exactly four lines changed, each differing from its old form only in digits, and unless nothing else under `apps/prd-studio/` changed.
3. **Same edit in both apps.** PRD Builder's copies of the same tests carry the same four changes, so the parity job still sees the two apps agree.
4. **No behaviour change.** The lines are test expectations. PRD Studio's source, its package files and its lockfile are untouched, and it ships no new dependency.
5. **Both apps tested.** PRD Studio's service tests and PRD Builder's pass before the merge, and the Assembler's own suite passes (all suites, 0 failures).

## (f) Additions and changes after approval

| Date | Change | Approved by |
|---|---|---|
| 2026-11-12 | Carried out on the branch: the four lines changed in `apps/prd-studio/service/tests/`; `parity_guard.py` allows exactly those, by the check in (e)2; recorded in the PRD Builder decision log (B72) | David Reed ("Go ahead and change ex-03.") |

## Decision

Approved (see Status). The follow-on work, done on the branch and not yet pushed, was: change the four lines, add the one allowance to `apps/prd-builder/scripts/parity_guard.py`, and record the approval in decision B72. Had it been refused, the fallback was to keep the rubric at version 1, which breaks its own versioning rule, so the four criteria would have waited.

## Not tested

I have not run PRD Studio's JavaScript tests, its end-to-end tests or its packaged-app tests, and I have not seen the three failures on CI's own logs for PRD Studio; the cause above comes from my local run on `main` and on the branch. The approval is the single-member kind EX-03 and Amendment 2 used; the Board has not ratified it.
