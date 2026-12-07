# Exception EX-06 — Landing the v3.10.4 mirror's verbatim archive copies

**Status:** APPROVED on 2026-11-29 by David Reed, AI Governance Board member, who is also this exception's accountable owner. This is a single-member approval, given in the session that prepared it ("Approve as drafted"). Listed for the interim Board's ratification alongside EX-02 to EX-05.
**Prepared:** 2026-11-29, by Claude for David Reed.
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2.1, §2.1 Exceptions and Waivers.
**Register:** logged beside EX-01 to EX-05.

## (a) Clause waived

HRN-04 hard limit **"~200 changed lines per commit"**, for the commits below only. On 2026-11-29 David Reed (owner) accepted Agentic PRD Standard v3.10.4: "Accept Agentic PRD standard version 3.10.4 as owner, 2026-11-29." This is a single-member approval, listed for the interim AIGB's ratification. agentic-prd-showcase mirrors that edition. The mirror keeps verbatim archive copies of the editions it supersedes, and two of those copies exceed the limit. Every other commit in the same work keeps to the limit. EX-05 does not cover this work; it covered the promotion of the 3 Nov 2026 editions.

**drdgreed/agentic-prd-showcase:**

| Commit | Changed lines (approx.) | Why it exceeds the limit |
|---|---|---|
| `archive/Agentic_PRD_Standard_v3.10.3.md`: verbatim copy of v3.10.3 | 1,037 | A 2-line header plus the 1,035-line v3.10.3, added as one new file |
| `archive/concordance_v2.2.yaml`: verbatim copy of register 2.2 | one whole file (line count to be stated in the commit message) | The register moves 2.2 → 2.3 on this acceptance, so the 2.2 file is archived whole |
| `archive/Agentic_PRD_Standard_v3.10.3.docx`: byte copy of the v3.10.3 Word file | binary (git counts no lines) | Every archived edition is kept as a `.md` and `.docx` pair (`archive/Agentic_PRD_Standard_v3.10.1.md` / `.docx`); listed for completeness, with control 1 applied as a byte-identical check |

## (b) Business justification

Each file is a copy of bytes already in git history, so it can be checked mechanically against its source. Nothing in either copy is new content. Splitting a verbatim copy across commits would leave intermediate commits that hold part of an edition and could not be checked against the whole. The edition change itself lands as a rename with edits, under the limit.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2026-12-29** (30 days from the approval of 2026-11-29), or when the commits in (a) are merged, whichever comes first. It does not renew.

## (e) Compensating controls

1. **Bytes proven equal.** For the Standard copy, the header-stripped SHA-256 equals the SHA-256 of the old file, and the commit message carries it. For the register copy, its SHA-256 equals the old file's, and the commit message carries it.
2. **One file per commit.**
3. **Checks green at every pushed head:** `suites-and-gates`, the concordance lint, and the Workflow regeneration check.
4. **People merge.** David merges, with "Create a merge commit".
5. **Board review flagged.** `AIGB review pending` on the pull request.

## (f) Approval

| Date | Decision | By |
|---|---|---|
| 2026-11-29 | Approved as drafted. | David Reed ("Approve as drafted") |
| 2026-11-30 | **Closed.** The commits in (a) merged in agentic-prd-showcase #83 (merge commit `94064028d591211bed1ed1c498d33ec353bb7c8b`, 2026-11-30), which ends the exception under (d). | — |
