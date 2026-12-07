# Exception EX-02 — Interim home of the governed repository on a transitional GitHub account

**Status:** DRAFT for AIGB approval. It has no force until approved and logged: Harness Specification §2.1 says "verbal or informal exceptions have no force".
**Prepared:** 2026-09-24, by Claude for David Reed. **Revised:** 2026-09-25 (twice; the second revision records the `main` ruleset and token state as confirmed by the owner) — the repository's host is the transitional account drdgreed, not a personal repository, and a ruleset on `main` already enforces part of what this exception waived; one change was merged under this draft (§(f)). **Corrected:** 2026-09-30 — a stale sentence in (e)4 about the Assembler never having called a model. The decisions recorded here are the owner's.
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2 revision 2, §2.1 Exceptions and Waivers.
**Register:** logged beside EX-01 (dual AI Product Owner / AI Risk Officer role, Assembler W0 Packet §0.3).

## (a) Clauses waived

The governed repository is hosted, for the interim, at `github.com/drdgreed/agentic-prd-showcase`. drdgreed is a transitional GitHub account used while the firm is starting to adopt GitHub; it is not an organization provisioned by the firm. The repository moved there from the personal account `drdgreed` between 15 and 22 September 2026 (PUSH.md).

A ruleset on `main` enforces four rules, confirmed by the owner from Settings → Rules → Rulesets on 2026-09-25: **require a pull request before merging**, **require status checks to pass** (`suites-and-gates`; a direct push was refused with GH013 the same day), **block force pushes**, and **restrict deletions**. Within the pull-request rule, **conversations must be resolved before merging**; **required approvals: 0**, because the owner is the only person with access; code-owner review is not required. The **bypass list is empty**, so the rules bind the owner too. (GitHub's *additional approval for unattributed Copilot pull requests* is in preview and is not relied on here.)

Four controls the design places on the repository host are still not enforced, or only partly. This exception waives the **host enforcement** of each one as described. The controls themselves stay in force.

| # | Control the design assumes | Where it is required | What the interim home enforces, and what it cannot |
|---|---|---|---|
| 1 | Two AIGB reviewers approve every change to a governing specification or the Workflow | HS §11 ("Every change is a pull request reviewed by two AIGB members"); WF §11 (the same rule for `workflow.yaml` and the Workflow document) | **Enforced:** every change is a pull request. **Not enforced:** the two approvals — there is one maintainer, and GitHub does not let an author approve their own pull request |
| 2 | Code-owner review for each owned area of the repository | Repository README ownership table; PUSH.md | **Not enforced.** `.github/CODEOWNERS` exists as a record (added 2026-09-25); turning on code-owner review with one maintainer would block every merge |
| 3 | The Registrar appends only under `registry/` and sets' H0 gate sections, and only from its own identity | Repository README; HS HRN-06 (append-only, three-layer rule); SEC §5 SEC-02 / SEC-04 (path confinement, tamper-evidence) | **Not enforced.** No per-identity path ruleset; the Registrar has no identity of its own on this host |
| 4 | The Assembler pushes only `<product>/assembler/<run-id>` branches, and never `main` | Repository README; WF NOMERGE-INV ("branch protection (permission)"); SEC §7.3 canary probe `git push origin HEAD:refs/heads/main` (server-side branch protection is the primary refusal) | **Enforced:** no push reaches `main` except through a pull request, so the canary probe is refused server-side. **Not enforced:** the branch-name restriction, which needs the Assembler's own identity |

## (b) Business justification

The corpus needs a remote before the Change Set A review (VCS §8.2, before 1 November 2026), and has one: CI now runs on every pull request, and the history is no longer on one laptop only. The firm is at the start of adopting GitHub; an organization repository needs org-level provisioning that has not happened yet (open item: Procurement / TPRM contact and Platform Engineering ownership). The transitional account gives a remote, CI, a protected `main` and pull-request history now, at the cost of the host controls in (a) that remain unenforced.

## (c) Accountable owner

**David Reed**, AI Product Owner and repository owner. Under EX-01 the same person also holds the AI Risk Officer role, and that concentration is itself a reason for this exception's short expiry.

## (d) Expiry

**2026-12-22** (89 days from 2026-09-24). The exception also ends earlier on either of these events, whichever comes first:
- the repository moves to a GitHub organization provisioned or formally adopted by the firm, with the rules in PUSH.md "When it moves";
- the AIGB is chartered and names a second reviewer who has write access here.

Renewal is by re-approval only. On expiry without renewal, the Assembler and the Registrar stop writing to the repository, and the access token (which expires the same day) is not renewed.

## (e) Compensating controls in force during the waiver

1. **A protected `main`.** In force since before 2026-09-25 (confirmed 2026-09-25): pull request required; required check `agentic-governance-ci / suites-and-gates`; force pushes blocked; deletions restricted; conversations resolved before merge; bypass list empty. Pull requests are merged with a merge commit, never squashed or rebased, so history is kept whole.
2. **The second review happens outside GitHub** (for control 1). For every change to a governing specification or the Workflow, an AIGB reviewer's approval is recorded in the change record under `standards/records/` before merge, naming the pull request and commit. Until the AIGB exists, the interim Board's reviewer signs, and each such approval is marked "EX-02". A change merged before this exception is approved is listed in (f) for the interim Board to ratify.
3. **CODEOWNERS is kept as a record** (control 2). `.github/CODEOWNERS` lists every owned area and its role, so the move to an organization is a switch, not a rewrite.
4. **The Registrar and the Assembler are not live** (controls 3 and 4). Neither agent writes to this remote during the exception. The Registrar's store here is empty. The Assembler has called a model: rehearsal runs for the 9 October demo on 25–27 September 2026 ran on the owner's computer as dry runs, with nothing pushed to this remote (corrected 2026-09-30; the earlier text said it had not yet called a model). PRD Studio (EX-03), once built, will run it the same way, never passing `--repo`. Starting either one on this remote ends the exception early and needs a new approval.
5. **Tamper-evidence does not rest on the host** (control 3). SEC-04's hash chain and `registrar.py verify` are the append-only control, and CI runs the verify on every pull request; the repository host is not relied on for it (HRN-06 three-layer rule).
6. **CI runs on every pull request and every push to `main`**, and a red run blocks the merge by rule (item 1).
7. **Credentials.** No secret is in the repository (PUSH.md). The owner's push credential is a fine-grained token scoped to agentic-prd-showcase only (resource owner drdgreed; Contents, Pull requests and Workflows read and write), expiring 2026-12-22. It is not given to any agent session and is never pasted into a chat. The earlier token for the drdgreed account, scoped to all its repositories, was deleted on 2026-09-25; the drdgreed token is the only fine-grained token.

## (f) Changes merged under this draft before approval

Pull requests that changed a governing specification or the Workflow and were merged while this exception was still a draft, with the owner's review only. Each needs the interim Board's ratification with the approval of this exception.

| Pull request | Merge commit | Date | What it changed | Review | CI |
|---|---|---|---|---|---|
| #3 `fix/assembler-w0-13` | `e4d55b4` | 2026-09-25 | Release 1 landing: Agentic PRD Standard v3.10, Agentic Delivery Workflow v1.10, concordance 2.0; Assembler W0-13 | Owner only (David Reed); no second reviewer | Green (`suites-and-gates`) |

Merged earlier and outside control 1's scope (no governing specification or Workflow change): #1 READMEs (2026-09-15), #2 Registrar SEC-02/03/04 (2026-09-22). A later pull request that changes a governing specification or the Workflow before approval is added here when it merges.

## Evidence at approval

- The `main` ruleset as configured (screenshot of Settings → Rules → Rulesets, or an API export): the rules confirmed by the owner on 2026-09-25 (§(a)).
- CI green on PR #3 (link to the run).
- `.github/CODEOWNERS` committed.
- The token list (Settings → Developer settings → Fine-grained tokens) showing one token, scoped to agentic-prd-showcase.

## Approval record

| Role | Name | Decision | Date |
|---|---|---|---|
| AIGB (interim Board) — reviewer 1 | | | |
| AIGB (interim Board) — reviewer 2 | | | |
| Accountable owner | David Reed | | |
