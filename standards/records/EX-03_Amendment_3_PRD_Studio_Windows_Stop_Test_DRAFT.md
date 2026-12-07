# Exception EX-03, Amendment 3 (DRAFT, not approved): one test file in `apps/prd-studio/`

**Status:** DRAFT, not approved. It awaits approval by the AI Governance Board. Nothing here is in force, and nothing under `apps/prd-studio/` may change until it is approved. Prepared 2026-11-03 by Claude for David Reed.
**Amends:** EX-03 (g)d, "`git diff main -- apps/prd-studio` stays empty on the PRD Builder branch."
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2 revision 2, §2.1 Exceptions and Waivers.
**Raised by:** PRD Builder decision B66 (pull request 54, commit 293a6cf), which fixed the same test in PRD Builder and recorded that "PRD Studio's copy of the test is frozen (EX-03 (g)d) and keeps the race."

## (a) Clause waived

EX-03 (g)d, for one file only:

`apps/prd-studio/service/tests/test_runs_control.py`

The change is the one PRD Builder received in 293a6cf: in `assert_group_gone`, the Windows branch stops asserting that `group_alive(pgid)` is false at once and instead calls `wait_for(lambda: not oscompat.group_alive(pgid), 10, 'the group to be gone')`, failing with "the group is still alive ten seconds after the stop" if the wait runs out. It is one test helper, about eight changed lines. The assertion is the same; only the allowance of ten seconds is new. Nothing else under `apps/prd-studio/` changes. EX-03 (g)d stays in force for every other path.

## (b) Business justification

`test_stop_kills_the_whole_process_group` failed once on the Windows runner after the merge of pull request 51; a re-run passed on identical code. `runs.stop` waits until the group is gone, and `group_alive` counts the leader's process id, which Windows can give to a new process at once, so a check made a moment later can see a stranger. The cause is inferred from the code and was not reproduced, because there is no Windows machine here (B66).

PRD Studio's CI (`prd-studio-ci`, job `sidecar-windows`) runs the same test, so it can fail the same way and turn a branch or `main` red for a reason unrelated to the change under review. A known flake trains reviewers to re-run red jobs, which hides real failures.

The alternatives were weaker. Leaving the race in place keeps the flake. Skipping the test on Windows removes the only check that a stop kills the whole group there. Dropping PRD Studio's CI trigger is a wider change than this one.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2027-02-01**, which is 90 days from 2026-11-03. If the Board approves on a later date, the expiry moves to 90 days from that date. EX-03 itself lapses on 2026-12-28 unless renewed; if it lapses first, this amendment lapses with it and must be renewed with it. The waiver is used once: when the change merges, `main` carries the edited test, and EX-03 (g)d, which compares against `main`, holds again on later branches with no exception.

## (e) Compensating controls

1. **Same change as PRD Builder.** The edit is a copy of the PRD Builder helper from 293a6cf. The parity guard compares the two apps' tests, so a difference between them still fails.
2. **The diff is small and visible.** `git diff origin/main -- apps/prd-studio` shows this one file and no other. The reviewer checks that before merging.
3. **One allowance, nothing wider.** The parity guard gets one named allowance for this path. Until approval it keeps failing on any change under `apps/prd-studio/`, as it should.
4. **No behaviour change.** It is test code. PRD Studio's source, package files and lockfile are untouched, and no dependency is added.
5. **The check is kept.** The test still fails if the group is alive after ten seconds, so a real stop failure is still caught.
6. **Both apps tested.** PRD Studio's service tests and PRD Builder's pass before the merge.

## (f) Additions and changes after approval

| Date | Change | Approved by |
|---|---|---|
| (none) | Not approved. No change has been made to `apps/prd-studio/`. | n/a |

## Decision

Pending. If approved, the follow-on work is: apply the PRD Builder edit to PRD Studio's `test_runs_control.py`, add the one allowance to `apps/prd-builder/scripts/parity_guard.py` (or its allowlist), and record the approval here and in the decision log. If refused, PRD Studio's copy keeps the race and its Windows job may fail now and then; a re-run is the workaround.

## Not tested

I have not run the fix on Windows, in either app, and the cause is inferred. I have not checked how the parity guard treats a changed `test_runs_control.py` in PRD Studio, so control 3 may need a different change from the one named. I have not run PRD Studio's tests for this draft.
