# Change: ui-reference

**Status:** applied on branch `feat/ui-reference` to `skills/assembler/` (templates/UI_REFERENCE.md new; templates/AGENTS_TEMPLATE.md; stages/04_w3.md; scripts/orchestrator.py; tests/test_ui_reference_adversarial.py new) · **Date:** 2026-11-27 · **Decided by:** the AI Product Owner (David Reed), 2026-11-27 ("Add the fixed brand reference")

## Why
A coding agent builds the first version of a product from its machine-readable spec folder (M). M says nothing about how screens should look or behave, so builds come out off-brand and engineered-looking.

The PCE UX spike (2026-11-27, outside this repository) built PCE three times from the same M with the same model, effort and prompt:
- **A:** M as it is.
- **B:** M plus hand-written UI specs.
- **C:** M plus a fixed the UI reference and an instruction to use a frontend design skill.

A blind design review scored A at 22/50, B at 40/50 and C at 39/50 [SRC spike DESIGN_EVAL_3WAY.md]. A's stylesheet carried no Red; B's and C's did. The reference alone, with no change to the interview, accounted for most of the gain on brand and visual quality.

## What is changing
- **New fixed file:** `templates/UI_REFERENCE.md`. It holds the firm's colour tokens with their usage rules, Arial, one primary action per screen, plain-language labels, WCAG 2.2 Level AA, and no sideways scrolling at 400px wide or wider. Every spike build failed that last rule.
- **Copied by the orchestrator:** once every drafting stage is done and before the gates run, the orchestrator copies that file unchanged into `set/<P>_M/` (`place_ui_reference`). It replaces any copy a stage wrote, so the file is always the fixed one. The ledger records `ui_reference_placed`.
- **No M folder:** nothing is copied, and nothing is created.
- **Missing template:** the run stops with a message naming the file.
- **New AGENTS.md section:** `AGENTS_TEMPLATE.md` gains a fixed "User interface" section. It says that if the system has screens, every one is built to the reference; that a frontend design skill is used where the environment offers one, with the reference winning where they differ; and that boundaries win over UI rules. `04_w3.md` tells the stage to copy that section unchanged and not to write the reference itself.
- **Home in the kit:** the reference's approved home is `kit/templates/UI_REFERENCE.md` (design record D15, 2026-11-28). The skill's copy must be byte-identical to it, and so must every other kit template and its skill twin. `test_ui_reference_adversarial.py` checks both. The kit's `AGENTS_TEMPLATE.md` carries the same "User interface" section.
- **Not changed:** the interview, the sufficiency rubric, the gates and the hub. The copy of the skill under `sets/Assembler/skills/` is not changed either (known gap T11, as in pin-effort).

## Predicted fix
- Every M folder from a new run carries the reference, and its AGENTS.md links to it.
- A coding agent building from M meets the firm's brand rules without the requester being asked anything.
- On the spike's evidence, brand conformance and visual quality move from A-level to about C-level. That is an inference from a single product and a single AI reviewer, not a measured result across products [inference].

## Predicted risk
- **Dangling link:** if a stage drops or rewrites the AGENTS.md section, the link may be missing. If a run's M lacked the file, the link would dangle and the blocking link gate would fail. The orchestrator places the file before the gates, so the second case cannot arise in a run. The suite shows the gate does fail without the file.
- **Background-only products:** these carry an unused file. The section's wording ("If this system has screens") makes that harmless.
- **Brand accuracy:** the reference is derived from PRD Builder's tokens and is not confirmed by the firm's brand owner. A wrong rule would reach every build until corrected through a change.
- **Environment-specific instruction:** "a frontend design skill" names a Claude Code capability. Other coding agents ignore the sentence.
- **Workflow is not addressed:** the spike's other finding, that per-role screens and tasks produced the analyst's exception queue and the release flow, needs requester input and is not part of this change.

## Verdict (recorded at next iteration)
_pending_
