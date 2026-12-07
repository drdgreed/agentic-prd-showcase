# Exception EX-03, Amendment 6: one advisory exception in `apps/prd-studio/scripts/audit.mjs`

**Status:** APPROVED on 2026-11-17 by David Reed, AI Governance Board member, who is also this amendment's accountable owner: a single-member approval given in the PRD Builder session ("I approve the picomatch exception and Amendment 6."), as EX-03 and Amendments 2, 4 and 5 were. Listed for the interim Board's ratification. Prepared 2026-11-17 by Claude for David Reed.
**Amends:** EX-03 (g)d, "`git diff main -- apps/prd-studio` stays empty on the PRD Builder branch."
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2 revision 2, §2.1 Exceptions and Waivers.
**Raised by:** pull request 75. CI's `npm audit` fails both apps on GHSA-fc5q-39xc-vjpf (`picomatch` <= 4.0.7). PRD Studio's CI runs on pull request 75 because Amendment 5 changes its test lines.
**Companion record:** the EX-03 (f) row of 2026-11-17, which carries the exception itself.

## (a) Clause waived

EX-03 (g)d, for one file only: `apps/prd-studio/scripts/audit.mjs` gains one entry in its `EXCEPTED` list (six added lines, none removed): GHSA-fc5q-39xc-vjpf, record `EX-03 (f), 2026-11-17`, expiring `2027-02-15`. PRD Builder's copy of the file gets the same lines, so the two stay identical.

## (b) Business justification

No patched `picomatch` exists (the advisory covers up to 4.0.7, which is the latest release), so updating the lockfile cannot clear the finding. The package is reached only through development and test tooling and is not in the packaged app. The alternatives are weaker: leaving PRD Studio's CI red hides real failures behind a known one, and editing only PRD Builder's copy would let the two apps' audit scripts differ, which the parity check watches.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2027-02-15**, 90 days from 2026-11-17, or earlier when a patched `picomatch` ships. Both apps' CI fail on the day after (the script reports a lapsed exception). The waiver is used once: when the pull request merges, `main` carries the entry and EX-03 (g)d, which compares against `main`, holds again on later branches.

## (e) Compensating controls

1. **The diff is six added lines.** `git diff origin/main -- apps/prd-studio/scripts/audit.mjs` shows added lines only. The reviewer checks that before merging.
2. **The guard enforces it.** `apps/prd-builder/scripts/parity_guard.py` allows that one file to gain at most six lines and lose none, and nothing else under `apps/prd-studio/` beyond Amendments 2, 4 and 5.
3. **The exception names one advisory, a record and a lapse date**, and the script fails after the date. PRD Builder's `tests/audit.test.ts` pins that it is the second and last entry, that it is allowed before 2027-02-15, that it fails on 2027-02-16, and that it lapses within 90 days of its record.
4. **No dependency changes.** No package is added, removed or updated.
5. **Same edit in both apps.** The parity job still sees the two audit scripts agree.

## (f) Additions and changes after approval

| Date | Change | Approved by |
|---|---|---|
| 2026-11-17 | Carried out on the branch: the entry in both `audit.mjs` files; the allowance in `parity_guard.py`; the EX-03 (f) row; three tests; a TODO item to lift the exception | David Reed ("I approve the picomatch exception and Amendment 6.") |

## Decision

Approved (see Status).

## Not tested

I have not run PRD Studio's own `audit.test.ts` (its file is unchanged and does not cover the new entry); PRD Builder's covers it. CI is the first run of both apps' audit step with the new entry. The approval is the single-member kind earlier amendments used; the Board has not ratified it.
