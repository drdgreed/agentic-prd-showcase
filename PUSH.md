# Push — how changes reach the governed repository on GitHub

**State (2026-09-25):** `main` on GitHub is `e4d55b4`, the merge of pull request #3. It carries the Release 1 landing (Agentic PRD Standard v3.10, Agentic Delivery Workflow v1.10, concordance 2.0 with seven glossaries, the verification pass, EX-02 draft), the README set (PR #1), the Registrar's SEC-02/03/04 hardening (PR #2), and the Assembler's thirteenth W0 exit check (W0-13). CI was green on PR #3: eight Assembler suites (124 checks), Registrar suite (47) and chain verify, gates on all three sets, concordance lint, Workflow regeneration.

**Remote:** `origin` is `https://github.com/drdgreed/agentic-prd-showcase.git`. drdgreed is a **transitional GitHub account**, used while the firm is starting to adopt GitHub; it is not yet an organization provisioned by the firm. The repository moved there from the personal account `drdgreed` between 15 and 22 September 2026; the old address redirects. A move to a firm-provisioned organization is still intended — §"When it moves" below is what changes then.

**Credentials:** one fine-grained personal access token (the earlier drdgreed token was deleted 2026-09-25), resource owner **drdgreed**, repository access **agentic-prd-showcase only**, permissions *Contents*, *Pull requests* and *Workflows* read and write, expiring **2026-12-22** (the same day as EX-02). macOS Keychain holds it for `git`. No agent session is given it, and no credential is pasted into a chat.

## The rules on `main`, as the host enforces them

Confirmed 2026-09-25 from Settings → Rules → Rulesets (and by a direct push refused with `GH013: Repository rule violations`):

1. **Require a pull request before merging.** Nobody pushes to `main` directly. Conversations must be resolved before merging. Required approvals: **0** — the owner is the only person with access. Code-owner review is not required.
2. **Require status checks to pass** — `suites-and-gates` (workflow `agentic-governance-ci`) must be green before a pull request can merge.
3. **Block force pushes.**
4. **Restrict deletions.**

The **bypass list is empty**, so the rules bind the owner as well. EX-02 §(a) and §(e)1 record the same.

## How a change reaches `main`

On your Mac, in Terminal:

```bash
cd ~/work/Repo/agentic-governance
git checkout main && git pull --ff-only          # start from GitHub's main
git checkout -b <kind>/<short-name>              # e.g. docs/tidy-up-2026-09-25
# … make and commit the change …
git push -u origin <kind>/<short-name>
```

Then on GitHub: open the link Terminal prints → **Create pull request** (base `main`) → wait for **suites-and-gates** to go green → **Merge pull request** with **Create a merge commit** (not squash, not rebase, so local history stays in step) → **Confirm merge**. Back in Terminal: `git checkout main && git pull --ff-only`.

If the check is red, do not merge. The Details link shows which step failed.

For a change to a governing specification or the Workflow, the second review required by HS §11 and WF §11 is recorded outside GitHub while EX-02 stands (EX-02 §(e)2), and any such pull request merged before EX-02 is approved gets a row in EX-02's table of changes merged under the draft.

## What the host does not enforce yet

These four controls are assumed by the design. EX-02 is the written exception under Harness §2.1 that carries them until the move.

- **Two-reviewer rule** for changes to the Workflow and the governing specifications. There is one maintainer; GitHub does not let an author approve their own pull request.
- **Code-owner review.** `.github/CODEOWNERS` (added 2026-09-25) is the record of who owns which area. It is enforced only if the ruleset turns on *Require review from Code Owners*, which with one maintainer would block every merge; so for now it is documentation.
- **Per-identity path rules for the Registrar** (only under `registry/` and sets' H0 gate sections). Not bound to an identity on this host. SEC-04's hash chain makes an outside write detectable; nothing makes it impossible. Open compensating-control gap against HRN-06.
- **Assembler branch naming** (`<product>/assembler/<run-id>`). The pull-request rule already stops the Assembler pushing to `main`; the branch-name restriction is a convention until the Assembler has its own identity.

## When it moves to a firm-provisioned organization

1. Transfer `agentic-prd-showcase` (Settings → General → Transfer) or create `<org>/agentic-governance` and push `main`; make it `origin` (`git remote set-url origin …`).
2. Re-create the `main` ruleset there: pull request required, **two approvals**, *Require review from Code Owners*, required check `suites-and-gates`, block force pushes and deletions.
3. Replace the placeholder owners in `.github/CODEOWNERS` with the org's teams.
4. Give the Registrar and the Assembler their own identities; add the path ruleset for `registry/` and H0 gate sections and the branch-name ruleset for the Assembler.
5. Create a new token with the org as resource owner; delete the drdgreed token.
6. Close EX-02, and update this file and the Harness Specification's Appendix C repository reference.

## Then increment two starts

- Pin the model identifiers per stage in `skills/assembler/scripts/models.yaml` (copy `models.example.yaml`) — the Architect's call, yours until one exists.
- `HARNESS_UNATTENDED=1 python3 skills/assembler/scripts/orchestrator.py run --request <request.yaml> --workflow workflow/workflow.yaml --runner api --repo . --models skills/assembler/scripts/models.yaml`
- The first three runs are the canary sets in the runbook's order: PCE v1.1 delta, the Assembler's own packet, the interview-door run against `fixtures/requesters/adversarial.yaml`. Starting either agent on this remote ends EX-02 early (EX-02 §(e)4) and needs a new approval.

*Rewritten 2026-09-25 for the transitional drdgreed home and the ruleset found on `main`. Supersedes the 2026-09-23 version, which assumed a personal repository with no protection.*
