# PRD Builder: the first live draft, compared with PRD Studio's of 4 October

**Version:** 0.1 · **Date:** 2026-10-27 · **Owner:** David Reed · **Decision:** B38 in [`PRD_Builder_Decision_Log_v0.1.md`](PRD_Builder_Decision_Log_v0.1.md)

PRD Builder ran one full live draft at medium effort on 27 October 2026, with the inputs of PRD Studio's live run of 4 October. Both completed and passed all nine quality gates. They used the same models, effort and prompts, and the check for missing information read the same answers. Their drafts differ, and every difference found traces to the model or to one follow-up question the check asked differently, not to PRD Builder. The draft was not reviewed by a person, so what it says about the product is ILLUSTRATIVE.

## 1. What was run

| | |
|---|---|
| Asked for | David, 2026-10-27: "Go ahead with one full live draft in PRD Builder at medium effort, about $6–7, and compare it with PRD Studio's 4 October run." |
| Code | `apps/prd-builder` and `skills/` as on main at `0545239` (pull request 45); the checkout ran at `1ec6a0b`, whose two folders are identical |
| How | PRD Builder's sidecar, started with the environment its Electron app gives it (`electron/main/locate.ts`, `sidecarCommand`), and called method by method as the screens call it. The screens themselves were not driven. |
| Data folder | PRD Builder's own default, `~/Library/Application Support/PRD Builder`, so the session opens in the app |
| Models | The default models file (D37): W0–W4 and the reader on `claude-opus-5-5`, the check on `claude-sonnet-5-5`, effort medium. PRD Studio's file differs only in the app's name in a comment. |
| Claude Code | 2.1.311, the user's own sign-in and settings. Each stage runs `claude -p` in `acceptEdits` with Read, Write and Edit only. |
| Ceiling | 1,500,000 tokens, as on 4 October |

## 2. Inputs

The session took 4 October's working name, business line, interview door, requester ("A. Analyst") and ten answers, word for word. The live check read the same material: its hash, `80a38988…`, is the one recorded on 4 October.

The check asked eight follow-up questions, as on 4 October, but in its own words. No requester was present, so none was answered afresh. Each one that asked what a 4 October follow-up asked got that day's answer, "I don't know" included. The one with no match got "I don't know", which the draft marks open.

| 27 Oct | Question | 4 Oct match | Settled as |
|---|---|---|---|
| F1 | q1: the analysts' steps today, and which the agent takes over | F1 | 4 October's answer |
| F2 | q1: what the manual process costs today | F3 | I don't know |
| F3 | q2: who checks the queue and signs off | F4 | I don't know |
| F4 | q3: does it send anything outside the platform | F2 | I don't know |
| F5 | q5: does an analyst see the matches first | F5 | 4 October's answer |
| F6 | q7: rules on where the data is stored | F7 | 4 October's answer |
| F7 | q8: what starts the agent | none | I don't know |
| F8 | q9: the backlog and complaints, and the target | F8 | 4 October's answer |

4 October's F6 asked about identifiable people (q6) and was answered "only the vendor contact names and email addresses on the invoices". The 27 October check did not ask it. That is the one difference in what the two drafts were given.

The decision was recorded as on 4 October: approved, by "Priya Nair, Business Owner" (the name the apps' test data uses), on the instruction of `aigb-dreed`.

## 3. Results

| | PRD Studio, 4 Oct | PRD Builder, 27 Oct |
|---|---|---|
| Run | `20261004-134907-0b31c6` | `20261027-083314-e508df` |
| Result | complete; gates pass after one repair | complete; gates pass after one repair |
| Time | 20.0 min | 25.0 min |
| Tokens | 517,458 | 634,390 |
| Cost, list-price estimate | $6.22 | $7.66, and $0.045 for the check |
| Reader test | 15 questions, 3 defects | 15 questions, 2 defects |
| Files handed to Files | 36 | 27 |
| Words in the set and views | 28,292 | 30,393 |

| Stage | 4 Oct min | 27 Oct min | 4 Oct $ | 27 Oct $ |
|---|---|---|---|---|
| W1, the hub | 3.9 | 4.2 | 0.94 | 1.03 |
| W2, design, security, risk | 3.3 | 5.0 | 0.98 | 1.37 |
| W3, evaluation, operations, machine spec | 8.1 | 7.4 | 2.30 | 2.17 |
| W4, harness binding | 2.1 | 2.8 | 1.14 | 1.33 |
| Repair | 0.3 | 1.9 | 0.17 | 0.79 |
| Reader test | n/a | n/a | 0.68 | 0.97 |

| Gate | Blocking | 4 Oct: checked, findings | 27 Oct: checked, findings |
|---|---|---|---|
| provenance | yes | 673, 0 | 732, 0 |
| id_audit | yes | 77, 0 | 40, 0 |
| number_audit | no | 24, 0 | 35, 0 |
| link_audit | yes | 19, 0 | 22, 0 |
| claims_audit | yes | 19, 0 | 17, 0 |
| boundary_audit | yes | 0, 0 | 0, 0 |
| invariant_audit | yes | 3, 0 | 3, 0 |
| restatement | no | 161, 0 | 142, 0 |
| sections | yes | 68, 0 | 68, 0 |

Neither run's documents name either app.

## 4. What differed, and why

**The follow-up.** Without 4 October's answer on contact data, the 27 October set has no `contact-data` capability and mentions vendor contact names five times, against 36.

**Autonomy positions.** The machine spec's DAS rows, drafted for the AI Product Owner to confirm, moved for some actions on the same answers:

| Action | 4 Oct | 27 Oct |
|---|---|---|
| Read invoices from the AP mailbox; look up POs | FULLY-AUTONOMOUS | FULLY-AUTONOMOUS |
| Sort an invoice | AGENT-DIRECTED | no row |
| Record a match | HITL-REQUIRED | AGENT-DIRECTED |
| Put a mismatch in the queue | AGENT-DIRECTED | FULLY-AUTONOMOUS |
| Decide what happens to a queue item | no row | HUMAN-ONLY |
| Email a buyer about a mismatch | HUMAN-ONLY | HUMAN-ONLY |
| Read vendor contact names and emails | AGENT-DIRECTED | no row |
| The nine prohibited actions: judgement, source systems, external messages, other tenants, personal data, self-modification, payments, POs, the ledger | PROHIBITED | PROHIBITED |

**The machine spec's shape.** 4 October drafted eight capabilities, each with its own `das.yaml` (16 actions; one file has none). 27 October drafted six, with all 15 actions in one `das.yaml`. The traceability matrix fell from 127 rows to 42, with different columns.

**How gaps are marked.** 27 October marks 39 gaps plain `[open]`; 4 October wrote the same kind of gap as a draft for a named role to confirm. Both pass the provenance gate. Across the set, 27 October has 1,188 draft tags, 45 open markers and 530 source citations, against 957, 4 and 698.

## 5. Findings

1. **The quoted time and cost are low.** At medium, PRD Builder quotes "about 20–22 minutes" and "about $6–7" (`service/effort.py`, from 27 September and 3 October). The runs so far: 27 September about 20 minutes and $6–7; 3 October a little over 22 minutes and $6.43; 4 October 20.0 minutes and $6.22; 27 October 25.0 minutes and $7.66. The figure is in the sidecar both apps share, so changing it changes PRD Studio too.
2. **One gate is weaker than the prompt.** W3's prompt asks for `specs/<capability>/das.yaml`, one row per action. `gates.py:334` checks only that some `das.yaml` exists, so one file for six capabilities passes. The gate is the Assembler's, in `skills/`.
3. **The autonomy positions are not stable.** On the same answers, two actions moved a step toward autonomy and one lost its row. They are drafts for the AI Product Owner to confirm, and this run shows that confirmation is doing real work.

## 6. What this does not show

One run of each app, so run-to-run variation cannot be told apart from anything else; the two runs are not a measure of either app's quality. The screens were not used: the Electron app, its confirm step and its progress display were not exercised live. Only the interview door at medium effort was run. No person has reviewed either draft's content.

## 7. Where the runs are

| | Session | Run folder |
|---|---|---|
| PRD Studio | `9bef45a02d8b4d1db6efce0176641eb2` | `~/Library/Application Support/PRD Studio/sessions/9bef45a0…/runs/attempt-1/20261004-134907-0b31c6` |
| PRD Builder | `ade273316dea4507ae47d796ab42c4a9` | `~/Library/Application Support/PRD Builder/sessions/ade27331…/runs/attempt-1/20261027-083314-e508df` |

Running it also completed PRD Builder's Set up on David's Mac, naming him operator, as AI Product Owner.
