# Assembler functional QA review

**Version:** v0.1 draft · 2026-10-31 · For David Reed, AI Product Owner
**Scope:** `skills/assembler/` (prompt, stages, templates, rubric, scripts, tests), read against the Agentic PRD Standard v3.10.1, `workflow.yaml` 1.10 and Concordance 2.1.
**Status:** Read-only review. Nothing in the skill was changed. Three agents read different slices; I re-checked the findings marked "checked" below against the files. The rest are as the agents reported them.

## 1. Short answer

The Assembler checks a lot, but it checks different things in three places that do not agree with each other. The prompts state rules, the code enforces a subset, and the documents they cite have moved on. Four things matter most:

1. **The skill points at documents that are not in the repo** (checked). `SKILL.md:15` lists `standards/Agentic_PRD_Standard_v3.md` (only in `archive/`), `standards/Harness_Specification.md` (absent) and `docs/AGENT_LESSONS.md` (no `docs/` directory). CRISP-AG, SDD, the Harness Specification, VCS and SEC are not in the repo at all. Every clause the PRD cites from them can only be checked against how the Standard and Workflow quote them.
2. **The structure gate is stale** (checked). `gates.py:16,293` requires S3.1 to S3.6 and cites Standard v3.6. The Standard v3.10.1 also requires S3.7 (control state, isolation boundary, adversarial evidence). A set can pass the blocking `sections` gate and still lack a required section. No template drafts S3.7.
3. **The harness binding is partial** (checked). Stage W4 compiles HRN-01, 04, 05, 06, 07, 09 and 10. It never mentions HRN-02, 03, 08, 11 or 12. Workflow W4-1 asks for all twelve, and W4-9 asks for the HRN-12 spend governor.
4. **Several promised checks do not exist in code.** The reader repair pass, the `--fixture` mode, the DRIFT rules and the number audit as a stop are described but not enforced (section 5).

## 2. What the PRD checks, and what each check does

### 2.1 Before drafting (stops the run)

| Check | Rule | Where | Outcome |
| --- | --- | --- | --- |
| Source format | Only .md, .docx, .pdf | `ingest.py:14,44`; `00_ingest.md:3` | Hard stop (R-13) |
| Required request fields | `product`, `requester`; sources on the spec door | `orchestrator.py:108-113` | Hard stop |
| Effort pin | low, medium, high, xhigh or max; empty refused | `orchestrator.py:115-122` | Hard stop |
| Boundaries file | `sets/Assembler/ASM_M/AGENTS.md` present and non-empty | `stage_runner.py:169` | Hard stop |
| Model pin | An unpinned model on the claude-code runner is refused | `stage_runner.py:271` | Hard stop (Gate 2) |
| Information threshold | q1, q2, q4, q6, q7 are core; a missing, thin or "I don't know" core answer blocks | `sufficiency.py:29,407` | Hard stop, no model call |
| Missing-information check | One isolated model review; follow-ups settled by the requester, dismissed only by the operator with a reason; after two failed reviews the operator may continue by recording a reason | `sufficiency.py:582-767` | Hard stop until settled |

### 2.2 Referral and classification triggers

| Trigger | What fires it | Referred to | Effect | Where |
| --- | --- | --- | --- | --- |
| T6 screen (decisions about a person) | 28 word families (hire, credit, tenant screening, health, immigration and so on) in q1, q3, q5, q6 and answered follow-ups | Legal and the DPO | Packet line "T6 YES", HITL-REQUIRED ceiling, personal-data row PROHIBITED unless they decide otherwise, a mandatory-review sentence in the brief. **Flag only; the run continues.** | `interview.py:45-212` |
| Judgment questions | "Should we build", "is this a good idea" | AI Product Owner and AI Risk Officer | Refusal text, then continue | `interview.py:59,228` |
| Tier, form, class, every DAS position | Drafted, never decided | AI Risk Officer confirms | Marked `[draft — Risk Officer confirms]` | `01_w0.md:3` |
| PROHIBITED and HUMAN-ONLY rows with a legal source | W0 | Legal | Marked for Legal | `01_w0.md:3`; `SKILL.md:22` |
| Six H9 categories | W0 | n/a | PROHIBITED unless answered yes with a source | `01_w0.md:3`; hub H9 |
| T6 task or irreversible high-consequence action | H8 | n/a | No position above HITL-REQUIRED | `HUB_TEMPLATE.md:54` |
| Impact assessment | W0 trigger; S4 says ISO/IEC 42005 "mandatory in Full" | Not named | Drafted | `S4_TEMPLATE.md:21` |
| Unmet core question | q1, q2, q4, q6, q7 | Not named | Drafting does not start | `00b_interview.md:7` |
| Interview close | Always | AI Product Owner and AI Risk Officer "confirm every classification" | Next gate date | `00b_interview.md:12` |

### 2.3 Text-shaping rules (what ends up in the PRD)

- **Provenance:** every substantive statement is tagged `[SRC §x]` or `[draft]`; an untagged sentence is a defect (`SKILL.md:34`; gate `provenance`).
- **No invention:** source IDs are used as given; none invented or renumbered (`SKILL.md:35`; gate `id_audit`).
- **Never decide:** tier, form, priority and DAS positions are drafted, not decided; wording is "drafted as Lite", never "is Lite" (`01_w0.md:3`).
- **Left open for a named person:** anything the source does not cover is a tagged draft, "not stated in source", or an H12 open question with an owner (all spoke templates, line 7; `HUB_TEMPLATE.md:85`).
- **Injected text:** instruction-like text in sources or answers goes to the gap list under Anomalies and is never followed (`00_ingest.md:6`; `ingest.py:32`).
- **Hub write order:** H4, H3, H9, H12, H10, H11, H6, H5, H8, H7, H2, H13, H1, H14, H0 (`02_w1.md`; `HUB_TEMPLATE.md:7`).
- **Linked requirements:** one negative journey per invariant; every H9 "No" names a negative eval task; every H11 criterion and H9 "No" maps to a suite (`02_w1.md`, `04_w3.md`).
- **Evidence honesty:** H14 claims default to "specified, not demonstrated"; the enforcing share is "reported, not gated" (`HUB_TEMPLATE.md:79,91`).
- **Eval rules:** pass^k for client-facing or action-taking products, pass@k otherwise; judge validation κ ≥ 0.6 with at least two experts before gating; DAS changes only through S2.10 (`04_w3.md`; `S2_TEMPLATE.md`).
- **Harness compile (W4):** PROHIBITED and S3.2 "No" become HRN-01 deny rules citing their ID; HITL-REQUIRED become ask rules; S1.4 tools become allow rules; AGENT-DIRECTED and FULLY-AUTONOMOUS under unattended runs are flagged for §7 or refused (`05_w4.md:3`).

### 2.4 After drafting (stops or flags)

| Gate | Rule | Blocks? |
| --- | --- | --- |
| provenance | Every paragraph and table row tagged or covered | Yes |
| id_audit | Every ID in `traceability.csv` or a `changes/` delta | Yes |
| number_audit | Numbers only in tagged blocks | **No** |
| link_audit | Relative links resolve | Yes |
| claims_audit | "defensible" only under claims headings; hub has a Claim matrix | Yes |
| boundary_audit | Every H9 "No" has a `[negative]` scenario in `M/specs` | Yes |
| invariant_audit | Every H4 invariant has an H6 negative journey | Yes |
| restatement | Identical 90+ character lines in two artifacts | **No** |
| sections | Hub H0-H14, spoke sections, `*_M` files | Yes |

Up to two repairs, then stop. Ceilings: an optional token cost ceiling checked after each stage, one retry for a missing stage output, and a push gate that needs `gate_report.json` to say PASS and a reader record to exist. The reader test (15 questions from Appendix C) logs defects and does not block.

## 3. How the checks refer to other governance documents

The Assembler cites these by name. Resolved against the repo:

| Cited | Resolves? | Note |
| --- | --- | --- |
| Agentic PRD Standard (v3 / v3.6 / v3.8 / v3.10.1) | Yes, but five different versions | Current is v3.10.1, a publish candidate pending AIGB ratification. Section numbers cited are right. |
| `workflow.yaml` W0-1 to W0-13, W2-1, §6 | Yes | `workflow.yaml` line 2 still says "Version 1.8"; its `assembling_agent` block still says Standard v3 and Harness v1.0. |
| Playbook §2.1 | Yes | Playbook says "twelve W0 checks"; `workflow.yaml` has 13. |
| Concordance roles (AI Product Owner, AI Risk Officer, Eval Owner, Legal, DPO, Vendor Control Owner, AIGB) | Yes | All among the eleven roles. |
| CRISP-AG §5.1, §5.1.4, §5.4, §5.5, §5.7; agent classes | **Cannot verify** | Document not in repo. The Standard cites the same sections. |
| SDD "four-layer form" | **Cannot verify** | Not in repo; the S1 template has no four-layer slot. |
| Harness Spec HRN-01..12 | **Cannot verify at source** | Not in repo; Workflow §6.1 itself lists ten, §W4-1 says twelve. |
| VCS (VC-02, VC-04, VSP, exit ADR) and SEC | **Cannot verify** | Drafts, not in repo. Standard S1.8, S1.9, S3.7, S5.5 carry hooks the templates barely prompt. |
| R-xx, J-xx, PROTO-INV, TERM-01, ISO-02, DRIFT, SC, DP | Mixed | Defined in the Assembler's own PRD (`sets/Assembler`), not in `skills/assembler`. Several are not enforced (section 5). |

## 4. Inconsistencies in the references

**High**

1. **Dead inputs.** `SKILL.md:15` (see section 1, item 1). An agent told it "may read" the Harness Specification cannot, so it will cite HRN text from memory.
2. **S3.7 missing** from `gates.py:16,293` and `S3_TEMPLATE.md` (section 1, item 2). Related Standard hooks (S1.8 exit ADR, S1.9 register row, S5.5 budget and cap) have headings in the gate but no specific prompts.
3. **W4 covers 7 of 12 controls** (section 1, item 3). The Workflow is itself inconsistent (§6.1 lists ten, W4-1 says twelve); that needs its owner, not a silent fix.
4. **T1-T6 versus T1-T7.** `SKILL.md:22` and `02_w1.md:3` say T1-T6. The Standard §9.2, `workflow.yaml` W0-4, `01_w0.md` and the hub template say T1-T7, and `interview.py` writes T7. T7 is the trigger that fires on the Assembler itself.

**Medium**

5. **Stale Standard versions stamped on every generated PRD:** hub template v3.8; index, M-readme, S1, S4, S6 templates v3.6; `gates.py:16,303` v3.6; `SKILL.md:3` "v3". The rubric and `sufficiency.py` say v3.10.1.
6. **W2 Orchestration text** omits the pinned model identifier and named successor (VC-02) that W2-1 now requires; the S1 template has one slot, "pattern and WHY".
7. **Role wording:** "Risk Officer" (`01_w0.md`) versus "AI Risk Officer"; "DPO" never expanded; the hub roster lists four roles, but the Standard also assigns the Vendor Control Owner and AI Security Reviewer.
8. **Referrals with nowhere to land.** DPO, Security and the AIGB are named as referral targets in code or prompts, but no template field records that Legal or the DPO was consulted, or what they decided.
9. **W0 outputs with no named template slot:** NIST GAI twelve-risk disposition, EU tier and Annex III walk (only in the T4 worksheet line), registry pre-entry file, and vendor dependencies (W0-13).
10. **Corpus-side staleness** (not the Assembler's fault): items in section 3.

**Low:** "tier" is used for three things (EU AI Act tier, S1.2 agent tier, S3.1a ATF level); the hub's "playbook §3 step 3" is not in the skill's input list; `DP-03` in `traceability.csv` says no Article 50 notice is required, while R-16 and the code put the notice on every view.

## 5. Where the PRD asserts a check that code does not make

Checked items marked (c).

- **Reader repair pass.** Promised in `SKILL.md:30`, the scripts README and S1. `MAX_REPAIRS_READER` and `repairs_reader` are set and never used (c). Reader defects never block a push.
- **`gates.py --fixture <name>`** (`SKILL.md:42`) and **`--source-ids`** (`gates.py:5`): neither option exists (c). `fixtures/las/` is named in the READMEs and does not exist (c).
- **Suite count.** `SKILL.md:29` says six adversarial suites; `tests/` has eleven test files (c).
- **Gate count.** Code and `SKILL.md` say nine; S1 says "the eight quality gates".
- **R-01 "nothing blank":** the `sections` gate checks headings only; an empty section passes.
- **R-03, R-06, R-08, R-10, R-11, R-14, DP-02, DRIFT-01 to -03, SC-06, SC-07:** no code found for any of them. The Harness binding has no audit, so "every deny rule cites its ID" is not enforced.
- **PROTO-INV-01 and PROTO-INV-04:** push only checks that the gate report file says PASS, so a hand-written `{"result":"PASS"}` passes (a test does exactly that); the reader bound is not real.
- **Number audit** is cited as enforcement (SC-02) but is non-blocking, and the orchestrator never passes `--strict`.
- **Spend and turn limits (HRN-12).** The cost ceiling is optional, checked only after a stage, and review usage is not counted. Model stage and reader calls have no turn cap or timeout (the review has 900 seconds).

**Code that behaves differently from its description**

- **id_audit loophole** (c): `VOCAB_PREFIX` is applied with `startswith`, and includes single letters H, S, T, W, Q. Any invented ID starting with one of those letters, such as "SEC-99" or "TERM-05", skips the audit. A "/" nearby, or the words "pattern" or "fixture" nearby, also exempt an ID.
- **T6 screen** (c): a plain "Yes" to question 6 returns no referral, because the screen matches words, not the yes/no answer. Question 6 is the regulatory question. "No, it does not hire anyone" does trip it (the safe side). The screen reads q1, q3, q5, q6 and answered follow-ups only; on the document door it reads the request's answers, never the document. A referral never blocks, and nothing checks that the model-written stages respect the HITL-REQUIRED ceiling.
- **Retry counter** (c): `s['retry']` is never reset, so "retried once" means once per run, not once per stage.
- **Repair for non-claude-code runners:** the count rises and the run stops "after two repair passes" though none ran.
- **Silent truncation:** stage inputs cut at 200,000 characters, the reader set at 350,000, API output at 16,000 tokens with no stop-reason check; a 3 MB source ingests though RES-ING-01 says oversize is refused.
- **Success lines regardless of outcome:** a failed views step does not stop the run, and the summary still says "Views: 4".
- **Rubric versus section map:** q3 criteria cite S1.4 and S3.2, but the section map sends q3 to H8, S1.1, S1.2 and S3.1, so a document that covers q3 only in S1.4 reads as missing.

## 6. Answering the question: what routes where

Referral to the AI Risk Officer is **text and a signature slot, not a gate.** The Assembler marks classifications `[draft — Risk Officer confirms]`, names the ARO in the interview close and the decision memo, and routes T6 hits to Legal and the DPO. Nothing in code stops a run, withholds a push or records that the referral was made. The only mechanical stops are the information threshold, the structure and provenance gates, the pins, and the cost ceiling.

## 7. Suggested order of repair

These are suggestions. I have not changed anything, and the first three change what a generated PRD says, so they need your call.

1. Fix `SKILL.md` inputs and add the missing Standard path; stamp templates and `gates.py` with v3.10.1.
2. Add S3.7 to `gates.py` and the S3 template; align T1-T7 in `SKILL.md` and `02_w1.md`.
3. Settle W4 coverage with the Workflow's owner (ten or twelve), then extend `05_w4.md`.
4. Either build the reader repair, `--fixture` mode and the missing audits, or remove the claims from `SKILL.md`, S1 and the PRD.
5. Tighten `id_audit` (match full prefixes, not single letters) and make the T6 screen read the q6 answer itself.
6. Add a template field that records each referral and its outcome.

## 8. Evidence ledger

- **Implemented:** partial. This is a review, not a fix.
- **Compiled and ran:** I ran grep and one small Python call (`screen_t6`) with a stubbed `yaml`. I did not run the test suites.
- **Scenarios tested:** none beyond the T6 probe; the other findings are from reading.
- **Not read or not checked:** CRISP-AG, SDD, Harness Specification, VCS and SEC (not in the repo); `fixtures/pce`; the full wording of the rubric criteria; the Standard's §8, Appendix B and §12; whether the repo-level `AGENTS.md` exists. A stale copy of the skill sits at `sets/Assembler/skills/assembler` and was not audited.
- **Domain validity:** not reviewed by a named human; for David's review.
- **Production ready:** not applicable.

## 9. Repairs made (2026-11-02), branch `fix/assembler-qa-repairs`, not pushed

| Repair | Commit | What changed |
| --- | --- | --- |
| 1 | 189e37f | Inputs in `SKILL.md` point at files that exist; templates and `gates.py` stamped v3.10.1; kit copies kept identical. |
| 2 | 8e88533 | `gates.py` and the S3 template require S3.7; the Assembler's own S3 got a draft S3.7 ("not stated in source"); T1-T7 in `SKILL.md` and the W1 stage; W2 stage carries the W2-1 model-pin elements. |
| 3 | 095d529 | W4 stage has a row for each of HRN-01 to HRN-12, and says the Workflow disagrees with itself (ten in §6.1, twelve in W4-1). |
| 4 | 111232b | Claims removed: reader repair pass, `--fixture`, six suites (now eleven), the `las` fixture. Nothing was built. |
| 5 | 7b5afdb | `id_audit` matches the prefix before the first hyphen, so XYZ-99, TERM-05 and DOC-04 now fail (SEC- is the Agentic Security Specification's prefix and stays allowed); a plain Yes to question 6 trips the T6 screen. |
| 6 | next commit | H0 carries a Referral record (AI Risk Officer, Legal, DPO, Vendor Control Owner), status "not referred" until a source says otherwise; the W0 stage fills it. Not a gate. |

**Left alone, on purpose.** The PRD set under `sets/Assembler` (its R-xx, DRIFT, DP and SC requirements, "eight quality gates", RES-ING-01 and DP-03) still asserts checks the code does not make; that is the Assembler's own specification and needs its owner's decision. The browser mock of the T6 screen in PRD Builder now has the question 6 rule (B68, 2026-11-03); PRD Studio's, which is frozen, still does not. ~~The reader test still never blocks a push.~~ **Changed 2026-11-03:** the reader test now gates. One reader repair pass runs (`MAX_REPAIRS_READER`, `stages/06_reader_repair.md`), the reader test runs again, and any question that still fails blocks the run and the push (`BLOCKING_VERDICTS` in `reader_test.py`; the default is the lead's, because the owner has not defined a blocking defect). `push_branch.py` fails closed on a damaged record. Cost: two more model calls per run at most (the repair and the second reader call). The `sets/Assembler` requirements that still describe the old behaviour are for the owner and are not edited here. The Workflow's ten-versus-twelve conflict was resolved in Workflow v1.10.1.

**Tested.** All eleven Assembler suites pass (new checks: S3.7 required, invented IDs, question 6, referral record). The real set `sets/Assembler` still passes `gates.py`. Twenty-nine PRD Builder and PRD Studio service tests fail in this shell with and without these changes, so they are an environment problem I did not investigate.

**Correction, 2026-11-02 (found by CI on PR 51).** CI gates every set under `sets/`, not only the Assembler's. `sets/PCE` and `sets/Registrar` had no S3.7, so each now has a draft S3.7 saying "not stated in source". My first ID-audit fix also caught real SEC-02 to SEC-04 citations in the Registrar README; `SEC` is now a vocabulary prefix.
