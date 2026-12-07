# Design: a conditional Interface part of H6

**Status:** design v0.2, 2026-11-28. **Approved by David Reed (AI Product Owner), 2026-11-28**, including D1–D8 and every element marked *(my call)*. Not yet a change to the Standard.

## 1. Intent: why this exists

For customer-facing agentic products and automations, the interface matters as much as the function. Today the PRD defines the function in detail and says almost nothing about the experience. The first build therefore comes out functionally right but rough. The Business Owner (BLO) can only steer function, because the experience they see is not close to production.

**Purpose:** raise the quality of the first build so that the BLO sees something close to a production experience. They can then guide both functionality and the downstream user interactions, earlier and with better information. *(David, 2026-11-28)*

**Evidence it works:** the PCE UX spike, 2026-11-27, outside this repository, at `~/David_Portfolio/ux-spike-pce/`. Three builds came from the same spec folder, and a blind design review scored them:
- **A:** spec as it is: 22/50.
- **B:** spec plus a hand-written UI spec derived only from PCE's H5/H6: 40/50.
- **C:** spec plus the fixed brand reference and the frontend design skill: 39/50.

C showed that a fixed brand reference is enough for brand conformance and visual quality; it was applied in change `ui-reference`. B showed that per-role screens, tasks and decision evidence are what produce the right workflow, such as the analyst's exception queue and the release flow. That second part needs product-specific content, which is what this design puts in the PRD.

## 2. Decisions already made (David, 2026-11-28)

| # | Decision |
|---|---|
| D1 | The interface definition is a **decision** in the PRD, approved before build. It is not only builder instructions in the M folder. |
| D2 | The **AI Product Owner approves** it, at W1, as part of the hub they already approve. No change to the Workflow's approvers. The BLO's role is to react to the resulting first build, not to gate the PRD. |
| D3 | **BLO feedback on a build comes back into the PRD as a recorded change** (the existing S6 change mechanism, approved by the AI Product Owner). The next build starts from the corrected PRD. |
| D4 | It lives in the Standard as a **conditional part of H6 (User journeys)**, switched on by a declaration in H0. Not a new hub section (more amendment, longer hub) and not a new spoke (spokes are approved at later stages by other roles, which conflicts with D2). |
| D5 | BLO feedback enters through the **existing change gate with its usual approvers** (the S6 owner, the AI Risk Officer where prompts or ordering change, passing suites, the worksheet re-run). No Workflow change. D3's "approved by the AI Product Owner" means the AI Product Owner raises and accepts it within that gate. |
| D6 | The amendment is **drafted first in the specifications repository** as a draft edition with pending concordance entries, then mirrored here after acceptance. The gate, template and stage changes here **wait for the owner's acceptance** of the edition. |
| D7 | Edition number: **v3.10.4**. |
| D8 | **Rubric version 4** (the question 8 change) is a **separate approval**, not part of this change. It needs David's recorded approval and a PRD Studio exception amendment. |
| D6a | The v3.10.4 draft lands in the specifications repository as a **change set against v3.10.3** (like the Q4 refresh change set), within the ~200-line commit limit and with no exception. The full text is a generated preview until acceptance. *(David, 2026-11-28)* |
| D9 | **Owner acceptance starts Plan B.** David's acceptance as owner is recorded and listed for the interim AI Governance Board to ratify, the route v3.10.3 took. *(David, 2026-11-28)* |
| D10 | This design record lands in agentic-prd-showcase now, as a **docs-only pull request**, before owner acceptance, so the draft cites a committed record. *(David, 2026-11-28)* |
| D11 | The four declaration rules added in spec-text review are accepted. (1) A human interface is anywhere a person reads, hears or acts on something the product composes or presents. (2) A product that communicates externally (H9) cannot be "not applicable". (3) Staff and non-staff use together counts as customer-facing. (4) The AI Product Owner decides the value at W0. *(David, 2026-11-28)* |
| D12 | A BLO-feedback change to **where the AI disclosure appears** (H6 Interface item 4) also needs the **S4 owner's** approval, applying the existing §8.3 rule. *(David, 2026-11-28)* |
| D13 | H6 Interface requirements use a new **UI- ID prefix** (UI-01, UI-02, …), which the ID gate must accept. *(David, 2026-11-28)* |
| D14 | On acceptance the concordance register is **bumped to 2.3**. Plan B's mirror exception covers archiving concordance 2.2. *(David, 2026-11-28)* |
| D15 | A missing declaration, and a missing `specs/ui/spec.md` where one is declared, become **blocking from the edition after v3.10.4** (O13). The UI reference's approved home is **`kit/`**, with the Assembler's copy kept identical by a test (O14). *(David, 2026-11-28)* |

## 3. Goals, non-goals, anti-goals

**Goals**
- When a product has an interface, its PRD states what each user sees and does, the evidence beside each decision, how the AI disclosure appears, and what happens when things go wrong. Every statement carries a source tag or `[draft]`.
- The coding agent's UI spec (`<P>_M/specs/ui/spec.md`) is generated from that part, so what is approved is what gets built.
- BLO feedback after a build changes the PRD, through a change record, and reaches the next build.
- Products without an interface are not slowed down: they declare "not applicable" and the part is absent.

**Non-goals**
- Pixel designs, wireframes or mock-ups in the PRD. The part states requirements a builder can meet; the look comes from the fixed UI reference (change `ui-reference`) and the builder's design skill.
- Per-client or per-business-unit style guides. One the firm brand guide (David, 2026-11-27).
- Replacing the BLO's acceptance of the business outcome at W7.
- New interview questions beyond the question 8 change already drafted (the interview stays at ten questions).

**Anti-goals: failure even if it technically works**
- The part becomes boilerplate copied between PRDs. The existing restatement check flags repeated long lines, and the provenance gate rejects untagged statements.
- The Assembler invents screens or features the source and answers never mentioned. "Never invent" holds: anything not grounded is `[draft]` for a human to confirm, or `[open]`.
- Background automations are forced to fill in an interface part.
- BLO feedback is applied to the build or to M only, so the PRD and the product drift apart (D3).

## 4. Constraints

- **Standard governance.** The Standard (v3.10.3, accepted 2026-11-03) is ratified by the AI Governance Board. This is a normative addition, so it needs a change record in `standards/records/`, a new edition number set by the owner, the Board's acceptance, and a regenerated glossary.
- **One owner per term.** Any new term (the declaration) is registered in `concordance/concordance.yaml` with the Standard as owner. The concordance lint must pass, and glossaries are generated, never hand-edited.
- **Gates.** `gates.py` exists in two places, `kit/` and `skills/assembler/scripts/`, and must stay identical (checked by `test_dependencies.py`). Existing sets (PCE, Assembler, Registrar) must keep passing in CI.
- **Rubric governance.** `skills/assembler/rubric/sufficiency.yaml` changes only by a new version with David's recorded approval.
- **Parity.** PRD Builder and PRD Studio share the agent code. App-side changes, if any, go through `apps/prd-builder/scripts/parity_allowlist.yaml`.
- **Tags.** Every new hub line must carry a tag the gates recognise (`[SRC …]`, `[draft]`, `[open]`, …).

## 5. Approaches considered

| Approach | Trade-off | Outcome |
|---|---|---|
| A. New conditional hub section "H15 — Interface and experience" | Most visible; largest amendment (section list, gate, templates, stages, M mapping, reader test); hub longer for everyone | Not chosen |
| **B. Conditional part of H6** | Journeys already describe what people experience and already feed M; same pattern as H5's existing "where the product has a human interface" clause; smallest amendment | **Chosen (D4)** |
| C. New optional spoke "S8 — Experience specification" | Keeps the hub lean, but spokes are approved at later stages by other roles (e.g. the Board at Gate 1), contradicting D2 | Dropped |
| (Also considered earlier) Builder instructions in M only | Cheap; no one approves what customers see | Rejected by D1 |

## 6. The design

### 6.1 Standard amendment (change set IFX-01 to IFX-05, *(my call on the label)*)

**IFX-01: H0 declaration.** Add one bullet to the H0 list, beside the conflict-handling declaration:

> - the **interface applicability declaration**, decided at W0: *customer-facing* (customers, clients or the public use an interface of the product), *internal* (only the firm staff use an interface), or *not applicable* (no human interface: the product works in the background and its outputs reach people through other systems). Where it is customer-facing or internal, the Interface part of H6 is binding.

**IFX-02: H6 Interface part.** Add a paragraph and list to H6, after the conflict-handling sentence:

> Where H0 declares an interface, H6 shall contain an **Interface** part, headed `H6 Interface`, approved with the hub at W1. It shall state:
> 1. for each user group in H5, the channels they use: a screen, a conversation (chat, email, voice), or a surface inside another product (for example Teams or Outlook);
> 2. for screens: each screen, who uses it, their main task there, and its one primary action;
> 3. for each decision a person makes through the interface (H8), what the interface shows beside that decision so it can be made without leaving it;
> 4. where and how the AI-interaction disclosure appears at first exposure, on each channel (the requirement; S1.7 implements it);
> 5. the error, empty, stale, refused and blocked states, and the hand-off to a person (S5.3), each saying what happened and what the user can do;
> 6. for conversations: the register and tone, and how the product declines a request outside its boundaries (H9);
> 7. the visual standard: the UI reference, by pointer, and any deviation with its reason;
> 8. for every action in H9 the product must never take, that the interface offers no control for it.
>
> The accessibility target stays in H5 and is cited, not restated. Each journey in H6 that passes through the interface names the screens or channels it uses.

**IFX-03: §6 M mapping.** Add a row to the table that maps hub content to M:

> | H6 Interface | `specs/ui/spec.md`: a screens-and-channels table, then requirements with positive scenarios (tasks, decision evidence, disclosure) and negative scenarios (no control for an H9 action; states that say what to do) |

**IFX-04: S6 iteration.** In S6.3 (deltas), state that a change arising from BLO review of a build is a delta against H6 Interface (or H6, H10). It carries the BLO's words as its source, is raised by the AI Product Owner, and passes the existing change gate with its usual approvers (D5). The next M generation includes it.

**IFX-05: edition record.** Add a revision-table row and an entry in the Standard's change record. The edition is **v3.10.4** (D7). v3.11 and v3.12 stay reserved for VCS Change Sets B and C.

### 6.2 Concordance

Register **Interface applicability declaration** (owner: the Standard, §4 H0) and **Interface part** (owner: the Standard, §4 H6). Regenerate the glossaries. The concordance lint must pass.

### 6.3 Gates (`gates.py`, kit and skill copies identical)

In `gate_sections`:
- Read the H0 declaration (a line containing `interface applicability` followed by `customer-facing`, `internal` or `not applicable`, case-insensitive).
- **Declared `customer-facing` or `internal`, and no heading matching `H6 Interface`:** blocking finding, "H0 declares an interface; H6 Interface is missing".
- **No declaration at all:** advisory (non-blocking) finding, "H0 has no interface applicability declaration". This keeps the three existing sets green until they are revised. *(My call: it becomes blocking at the edition after next, recorded in the change record.)*
- **Declared `not applicable` but an `H6 Interface` heading is present:** advisory finding.

- **Declared interface, M present, no `specs/ui/spec.md`:** advisory finding *(my call, from the builder check)*. It becomes blocking with the missing-declaration finding.

`test_gates_adversarial.py` gains these cases, each shown to trip.

### 6.4 Templates (skill and kit copies)

- **`HUB_TEMPLATE.md`:** an H0 placeholder line for the declaration, and under H6 a commented `### H6 Interface` scaffold listing items 1–8, to be deleted when the declaration is "not applicable".
- **`M_README_TEMPLATE.md`:** the IFX-03 mapping row.
- **`S6_TEMPLATE.md`:** one line on BLO-feedback deltas (IFX-04).

**Page cap** *(my call, from the builder check)*: H6 Interface counts toward the hub's fifteen-page cap (§3.2), so H6 keeps being "given in full" without a cap exemption. Items 2, 3 and 5 are written tightly, as tables, and the per-screen detail lives in `specs/ui/spec.md`. The spike's hand-written UI spec was 1,041 words; the hub part is aimed at under a third of that.

### 6.5 Assembler stages

- **W0 (`01_w0.md`):** draft the declaration from the source or answers (question 8), tagged `[draft]` for a human to confirm. It is a classification, which the Assembler never decides.
- **W1 (`02_w1.md`):** when the declaration is not "not applicable", write H6 Interface.
  - **Sources:** H5 personas and the role-impact summary, H6 journeys, H8 decisions, H9 boundaries, S1.7 disclosure, and question 8's answers and follow-ups.
  - **Tagging:** every line tagged. What the material does not support is `[draft]` or `[open]`, never invented.
  - **Write order:** add H6 Interface after H8 in the playbook's write order, since two of its sources (H5, H8) are written after H6 *(my call, from the builder check)*.
- **W3 (`04_w3.md`):** generate `specs/ui/spec.md` from H6 Interface (IFX-03). The shape is the spike's hand-written `B/PCE_M/specs/ui/spec.md`. The AGENTS.md "User interface" section from `ui-reference` stays as it is.

### 6.6 Interview: a separate change, not part of this one (D8)

Until rubric version 4 is approved, W1 draws on today's question 8. On the interview route the Interface part will be mostly `[draft]` and `[open]`; on the document route it draws on the document's users and journeys. When approved, the separate change will:

Adopt the draft in `~/David_Portfolio/ux-spike-pce/INTERVIEW_DRAFT.md`:
- broaden question 8 with one sentence about what people would do on a screen
- add follow-up criteria q8.d–f (users and tasks, evidence for each decision, where and on what device)

The criteria's `sections` fields gain `H6 Interface`. The deterministic threshold check is unchanged.

### 6.7 The feedback loop (D3) in practice

1. The first build is made from M and shown to the BLO.
2. The BLO's reactions are written down in their words.
3. The AI Product Owner opens a change (S6.3 delta) against H6 Interface, or H6 or H10 where the feedback is about function, citing the BLO's words.
4. The change passes the existing change gate with its usual approvers (D5), the hub version advances, and the next M generation and build include it.

No new tooling is required for v1. PRD Builder already produces the set; the change record is a document. *(My call: a PRD Builder screen for capturing BLO feedback is a later, separate decision.)*

**Order of work (D6, then my call):**
1. Draft edition v3.10.4 and pending concordance entries in the specifications repository.
2. Owner acceptance.
3. Mirror the edition and concordance here.
4. The tooling pull request: gates, templates, stages and tests.

Between steps 1 and 4, this repo is unchanged and the Assembler demands nothing new, so no stage between pull requests asks for a section that no accepted Standard requires.

**Branching** *(my call, from the builder check)*: this change starts on its own branch from `main` after change `ui-reference` merges. That change is uncommitted today, on `feat/ui-reference`. IFX-02 item 7 and the W3 stage depend on it.

**The three-way declaration** (customer-facing / internal / not applicable) is *my call*. David framed the need around customer-facing products. The PCE spike, an internal tool, showed the same benefit, so internal interfaces are included.

## 7. Left to the builder

- Exact wording of the Standard paragraphs, within the content of IFX-01 to IFX-05.
- The regular expressions for the declaration and heading in `gates.py`, and the gate's finding texts.
- The template scaffold's layout.
- Whether existing sets (PCE, Assembler, Registrar) get a declaration in this change or at their next revision. Adding "not applicable" or "internal" plus an H6 Interface part to PCE is a set revision with its own owner.

## 8. Verification

- **Assembler suites:** `bash skills/assembler/tests/run_all.sh` passes, including the new gate cases, each shown to fail when the gate logic is removed.
- **Gates on every set:** all three sets pass with the new gate. A copy of PCE declared `customer-facing` without H6 Interface fails the blocking finding.
- **Concordance and Workflow:** the concordance lint passes; the Workflow regeneration check passes (`workflow.yaml` is not changed).
- **PRD Builder:** the sidecar tests pass (`python -m unittest discover -s apps/prd-builder/service/tests`).
- **End to end:** a practice run of the interview door with an answer to question 8 that describes screens produces a hub with a tagged H6 Interface and an M folder with `specs/ui/spec.md`. A live run on the PCE source is compared with the spike's B build: scored blind on the same rubric as `DESIGN_EVAL_3WAY.md`.

## Orchestration

Pattern: sequential, single agent. No fan-out: the parts are ordered by dependency (Standard text → concordance → gates → templates → stages → rubric), and each must agree with the one before.
Verification: the commands in §8 run and pass before each commit, and a fresh-context reviewer (`pr-review-toolkit:code-reviewer`) reviews the diff against this document before the pull request.
Model: session default, standard effort.

## 9. Builder-check record

A fresh-context builder check raised seven questions.
- **David answered four:** D5 to D8.
- **I settled three as my calls:** the write order after H8; the page cap counts, with detail in M; an advisory gate for a missing `specs/ui/spec.md`. Also my calls: the branching after `ui-reference`, and the three-way declaration.

Nothing is open.
