# Increment Two — Build Report

**Date:** 2026-09-13 · **Scope:** items 9–12 of the remaining-work list, executed without prompting · **Method:** each component written, then attacked by an adversarial suite written to break it; a dependency audit checks every cross-reference between code, YAML, skill files, and fixtures; the six suites run in parallel (`tests/run_all.sh`); an end-to-end run of the pipeline with the Assembler's own set standing in for a perfect skill.

## Built

| Component | File | What it enforces | Adversary | Result |
|---|---|---|---|---|
| Orchestrator | `scripts/orchestrator.py` | INGEST → W0–W4 (real set layout) → GATES (two repairs) → READER (one) → VIEWS → PUSH; ledgers with trace id; cost ceiling; STOPPED with report | `test_orchestrator_adversarial.py` — 12 checks | 12/12 |
| Ingest | `scripts/ingest.py` | docx/pdf/md; section map; ID inventory; untrusted labelling; injection anomalies; R-13 refusal | `test_ingest_adversarial.py` — 9 | 9/9 |
| Stage runner | `scripts/stage_runner.py` | manual / API / Claude Code behind one interface; the only model call | dependency audit | — |
| Interview door | `scripts/interview.py` + `stages/00b_interview.md` + three scripted requesters | ten questions; "I don't know"; Article 50; T6 screen → Legal/DPO; refusal of judgment; packet and brief | `test_interview_adversarial.py` — 16 | 16/16 |
| Views | `scripts/views.py` | brief, decision memo, catalog page, gates view — generated, no free text, every never-row self-contained | `test_views_adversarial.py` — 11 | 11/11 |
| Branch writer | `scripts/push_branch.py` | only `<product>/assembler/<run-id>`; refuses without PASS report and reader record; never main; no merge/rebase in source | `test_push_adversarial.py` — 10 | 10/10 |
| Reader test | `scripts/reader_test.py` | fresh API call (isolation by construction) or manual prompt; scored; defects by section | e2e | — |
| Dependencies | `tests/test_dependencies.py` | scripts, stage files, fixtures, YAML shape, imports, das.yaml vs hub, traceability vs hub, kit/skill parity | 51 | 51/51 |

**Total: 109 adversarial checks, all passing after fixes.**

## What the adversaries found in my own code — and fixed
1. `ingest.py` crashed on a Word paragraph with no style (`p.style is None`) — found by ingesting the real PCE document. Fixed.
2. `orchestrator.py` passed a duplicate keyword to the ledger (`stage=`) and crashed on every stage result. Fixed.
3. Stage outputs were single files (`hub.md`) but the gates and the standard need the set's real layout — found by the end-to-end run, not by a unit test. Restructured: each stage writes real set files; "done" = every required path exists.
4. Views: never-rows were not self-contained (a bullet under "It will never:" read as a recommendation when quoted alone). Fixed: every row begins "Never:".
5. Views: the gates view could not parse the merged line's H0 phrasing (form after an arrow; class in a table row). Fixed for both hubs.
6. Four tests were miscalibrated (matching legitimate negated text, or the words "merge"/"specs/" in comments); recalibrated and labelled as such.

## End-to-end
Run `20260913-230345-e5683d`: spec door; ingest of the packet; W0–W4 satisfied by the Assembler's own set; gates PASS; reader test scored (stand-in answers); four views generated — the memo's first line reads "Nothing about this agent has been demonstrated yet; 12 properties are specified only"; dry-run push to `Assembler/assembler/<run-id>`; ledger complete with one trace id. A first run stopped after two failed repair passes — a correct R-04 outcome — because my stand-in copy had thirteen dead links and the packet had one unqualified `CHG-01` citation, which the gates caught and which is now fixed in the packet.

## Also delivered
- Workflow v1.9 with Appendix G, its glossary generated from `concordance.yaml`; lint clean on both the Standard and the Workflow.
- Harness Specification v1.2 change draft (HS-5..HS-9): Databricks column, the W0 packet at Gate 0, Gate 1 tied to S1.1, the timeline sentence, ten roles.
- PCE v1.1 change draft (GC-27, GC-28, GC-05).
- The Registrar's full set — the third worked example: hub, six spokes, M with three specs and `das.yaml`, binding draft; nine gates pass.
- The PCE fixture placed with expected outcomes; SKILL.md at 1.2.0.

## What is not done, and why
- No model has been called. The API runner and the Claude Code runner exist; the first real run waits on pinned model identifiers (Architect) and the repository on GitHub.
- The reader test's "isolated instance" is an API call in this code; the subagent variant belongs in the harness repository.
- `claude -p` in the Claude Code runner is the documented headless flag; verify against the installed version at Gate 2.
- Cost is zero in every ledger because no tokens were spent; the ceiling is enforced but untested against a real spend.


---

# Addendum — 2026-09-14

## Built
- **The Registrar as running code** (`registrar/scripts/registrar.py`): no model in the write path; append-only JSONL store; every record carries instructor and instruction; verbatim write with an empty diff receipt; role entitlement per record type; free-text outcomes refused (the Registrar does not interpret); forbidden payload keys (recommendation, personal data) refused; disagreeing instructions → both records CONFLICT, both instructors and the Risk Officer notified, the original unedited; expiry scan with facts-only notifications; an H0 gate-section mirror that appends and never edits. Adversary: 19/19.
- **The Assembler↔Registrar seam**: the gates view reads the Registrar's store — open exceptions with expiry, the last gate record — through a read-only path; adversary proves generating views changes nothing in the store. 5/5.
- **An adversary aimed at the gates themselves**, which found two real holes: a bold provenance legend under the level-1 title was scoping the whole document (any untagged insertion passed), and a blank line reset the lead-paragraph rule so it never fired. Both fixed at the rule level; the Playbook's §2.1 now states the rule the code enforces (v1.3). All three sets pass the stricter gates after their tables were given the tags the rule requires. 9/9.
- **The repository layout and CI** (`Repo_Layout/`): `build_repo.py` assembles the governed repository from this workspace in one command — standards, workflow, kit, concordance, sets, design records (outside the sets, so the gates don't scan them), skills, registrar, an empty append-only registry, archive, and a GitHub Actions workflow that runs the eight suites, the Registrar suite, the gates on every set, the concordance lint, and a check that the Workflow document was regenerated from its YAML. Every CI step was dry-run inside the assembled layout: all pass; 274 files.

## Totals
Eight Assembler suites (133 checks) + Registrar (19) = **152 adversarial checks passing**; three sets passing nine gates; CI green in the assembled layout.

## Still not done, and why
No model call; no real tokens; the Claude Code runner's flag unverified — the three things that wait on the pinned identifiers and the GitHub move.
