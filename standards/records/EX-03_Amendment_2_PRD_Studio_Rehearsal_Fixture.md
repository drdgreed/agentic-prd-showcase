# Exception EX-03, Amendment 2: one generated file in `apps/prd-studio/`

**Status:** APPROVED on 2026-11-02 by David Reed, AI Governance Board member, who is also this amendment's accountable owner: a single-member approval given in the PRD Builder session ("It is approved. Proceed."), as EX-03 itself was. Listed for the interim Board's ratification. Prepared 2026-11-02 by Claude for David Reed.
**Amends:** EX-03 (g)d, "`git diff main -- apps/prd-studio` stays empty on the PRD Builder branch."
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2 revision 2, §2.1 Exceptions and Waivers.
**Raised by:** pull request 51, `feat/prd-builder-beta-upgrade` (PRD Builder 0.2.0-beta.2), CI run for commit eabe4f8.

## (a) Clause waived

EX-03 (g)d, for one file only:

`apps/prd-studio/fixtures/replay/set/{{P}}_S3_Identity_Access_Security.md`

The change is what `apps/prd-studio/service/rehearsal/build_fixture.py` writes when it is re-run: four added lines, a new section `S3.7 Control state, isolation boundary and adversarial evidence` that says "not stated in the source". Nothing else under `apps/prd-studio/` changes. EX-03 (g)d stays in force for every other path.

## (b) Business justification

The Assembler's section gate now requires S3.7, as the Agentic PRD Standard v3.10.1 §5.3 does. The gate runs on every set under `sets/`, so `sets/Registrar` and `sets/PCE` each gained a draft S3.7 (commit 5471e04).

PRD Studio's rehearsal fixture is built from `sets/Registrar`. The stored copy was made before S3.7 existed. Without the regenerated file, two things fail in PRD Studio's own CI (`prd-studio-ci`, job `sidecar` on Python 3.9 and 3.12 and `sidecar-windows`):

1. every practice run stops at the gates, because the canned set has no S3.7; and
2. `test_generator_rerun_has_no_diff`, because the stored fixture no longer equals what the generator writes.

In my local run 30 PRD Studio service tests fail on this one cause. They pass in PRD Builder, where the regenerated file is in place (248 passed).

The alternatives were weaker. Making S3.7 non-blocking leaves the Standard's requirement unenforced for every set. Leaving PRD Studio's CI red hides real failures behind a known one.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2027-01-31**, which is 90 days from 2026-11-02. If the Board approves on a later date, the expiry moves to 90 days from that date. The waiver is used once: when the pull request merges, `main` carries the regenerated file, and EX-03 (g)d, which compares against `main`, holds again on later branches with no exception.

## (e) Compensating controls

1. **Generated, not hand-edited.** The file is the output of `build_fixture.py`, which is deterministic. `test_generator_rerun_has_no_diff` fails if it was edited by hand or is stale.
2. **The diff is small and visible.** `git diff origin/main -- apps/prd-studio` shows this one file and four added lines. The reviewer checks that before merging.
3. **Parity is still guarded.** The parity job keeps failing on any other change under `apps/prd-studio/`. Once approved, the guard gets one named allowance for this path and nothing wider; until then it fails as it should.
4. **No behaviour change.** The file is test and rehearsal content. PRD Studio's source, its package files and its lockfile are untouched, and it ships no new dependency.
5. **Both apps tested.** PRD Studio's service tests and PRD Builder's pass before the merge.

## (f) Additions and changes after approval

| Date | Change | Approved by |
|---|---|---|
| 2026-11-02 | Carried out: PRD Studio's fixture regenerated; `parity_guard.py` excludes the one path from (g)d and fails if it loses a line; PRD Builder's allowlist entry for the same file removed (B63) | David Reed ("Proceed") |

## Decision

Approved (see Status). The follow-on work, now done locally and not yet pushed, was: restore the regenerated fixture in `apps/prd-studio/`, add the one allowance to `apps/prd-builder/scripts/parity_guard.py`, and record the approval in the PRD Builder decision log. Had it been refused, the fallback was to make S3.7 a non-blocking finding in `gates.py` and to revert the S3.7 additions to `sets/PCE` and `sets/Registrar`.

## Not tested

I have not run PRD Studio's end-to-end or packaged-app tests, and I have not confirmed the 30-failure count on CI's own logs for PRD Studio. The cause above comes from my local run and from the matching failure in PRD Builder's earlier CI run.
