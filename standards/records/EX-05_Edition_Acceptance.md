# Exception EX-05 — Promoting the accepted editions of 3 Nov 2026

**Status:** APPROVED on 2026-11-03 by David Reed, AI Governance Board member, who is also this exception's accountable owner. This is a single-member approval, given in the session that prepared it ("Approve as drafted"). Listed for the interim Board's ratification alongside EX-02 to EX-04.
**Prepared:** 2026-11-03, by Claude for David Reed.
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2.1, §2.1 Exceptions and Waivers.
**Register:** logged beside EX-01 to EX-04.

## (a) Clause waived

HRN-04 hard limit **"~200 changed lines per commit"**, for the commits below only. The owner accepted the Responsible AI draft editions on 3 Nov 2026. These commits make them the editions of record under their final numbers. Every other commit in the same work keeps to the limit. EX-04 does not cover this work; it covered only the verbatim landing of the drafts.

**drdgreed/Agentic-Specifications-and-Research:**

| Commit | Changed lines (approx.) | Why it exceeds the limit |
|---|---|---|
| `registry/concordance.yaml`: re-serialise 2.1 in the 2.2 file format | 600 | Formatting only; the parsed register is identical |
| `registry/concordance.yaml`: 2.1 → 2.2 | 450 | 128 terms; RAI joins as an owner, with its 18 terms |
| `specs/engineering/agentic-delivery-workflow/workflow.yaml`: re-serialise 1.10.1 in the 1.11 file format | 1,050 | Formatting only; the parsed definition is identical |
| `specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md`: v3.10.1 → v3.10.3 | 470 | v3.10.3 carries v3.10.2 (§0.5, §1.5, §1.6, §2–§4) as well as the Responsible AI items |
| Removing the superseded pending copies from `changes/` and `registry/pending/` | one file per commit | Deletions of files the editions of record now carry |

**drdgreed/agentic-prd-showcase:** the same promotion for this repository's own documents (Standard, Workflow and its sources, concordance and glossaries), made by renaming each committed draft to its final name, and moving the superseded editions to `archive/`. Any of those commits that exceeds the limit is covered on the same terms.

## (b) Business justification

The owner has accepted the draft editions as the editions of record. Their text, apart from document control, was reviewed as drafts and landed verbatim under EX-04. What changes now is the rebase (the Q4 citation refresh carried in; the Workflow rebased on v1.10.1), the final numbers, and the glossaries regenerated from register 2.2. Splitting one edition across commits would leave intermediate commits that are neither the old edition nor the new one. The re-serialisation commits are separated so that the content change can be reviewed on its own.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2026-12-03** (30 days from 2026-11-03), or when the commits in (a) are merged, whichever comes first. It does not renew.

## (e) Compensating controls

1. **Built, not hand-typed.** Each promoted file is the output of a recorded build. A three-way merge with the 29 Sep editions as base carries the Q4 refresh into each draft, with the glossary held out of the merge. Document-control edits follow, as exact-match edits that fail unless each matches exactly once. The glossaries are then regenerated from register 2.2. Each commit message carries the file's SHA-256.
2. **Formatting proven empty.** Each re-serialisation commit is checked by parsing the YAML before and after: the two must be equal. The commit message says so.
3. **Checks green at every pushed head.** In the specs repository: `pytest`, `tools/verify.sh` (concordance lint, cross-document citations, the ingestion gate) and the render no-op. In agentic-prd-showcase: `suites-and-gates`, the concordance lint, the Workflow regeneration check (now keyed to the YAML's version), and the PRD Studio and PRD Builder app suites, because `workflow.yaml` changes.
4. **Final numbers keep the reservations.** STD v3.10.3, SDD v1.0.3.1, HS v1.2.1 and Workflow v1.11. Standard v3.11 and v3.12, Harness v1.3 and v1.4 and SDD v1.0.4 stay reserved (VCS §8), and W0-14 stays reserved for HS Change Set B.
5. **People merge.** Pull requests only; David merges and the set is tagged after the merge.

## (f) Approval

| Date | Decision | By |
|---|---|---|
| 2026-11-03 | Approved as drafted. | David Reed ("Approve as drafted") |
