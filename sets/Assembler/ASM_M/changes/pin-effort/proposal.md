# Change: pin-effort

**Status:** applied to `skills/assembler/scripts/` (stage_runner.py, orchestrator.py, reader_test.py) · **Date:** 2026-10-01 · **Decided by:** the AI Product Owner (David Reed), 2026-10-01

## Why
The Claude Code runner called `claude -p … --model <id>` with no effort flag, so every stage, every repair and the reader test ran at whatever effort the user's own Claude Code settings named. On the Mac that ran the Assembler, that setting was changed to xhigh on 30 September. The 27 September live run ran at medium: W1 195 s, W2 263 s, W3 459 s, W4 190 s, about $6.3 in all. The 1 October run ran at xhigh: W1 698 s, W2 836 s, about 3.5 times the output tokens and three times the cost, and PRD Studio's watchdog stopped it in W3. Effort is part of what a run is pinned to, like the model, and nothing recorded it.

## What is changing
- The models file may set `effort:` at the top level, one of `low`, `medium`, `high`, `xhigh`, `max` (the levels `claude --effort` lists in Claude Code 2.1.286). One level applies to every stage, every repair and the reader test.
- When it is set, the stage and repair command line and the reader command line carry `--effort <level>` straight after `--model`, and those calls also get `CLAUDE_CODE_EFFORT_LEVEL=<level>` in their environment (in Claude Code that variable outranks `--effort`, so an operator's own export cannot override the pin). When it is not set, the command lines are as before: models files without `effort` run unchanged.
- Any other value (a misspelling, `High`, a number, an empty string, or `effort:` left blank) is refused before the run starts. The orchestrator exits non-zero with one line naming the value and the allowed levels, and makes no run folder.
- Recorded: `state.json` has a top-level `effort` (null when none is pinned). The ledger's `run_started`, `stage_started`, `stage_result` and `repair_result` records carry `effort`. `reader_test.py` takes `--effort`, which the orchestrator passes, and `reader_test.json` records it beside `model_id`.
- `models` in `state.json` is kept as the file reads, so it holds the `effort` key too. Every reader of it looks a stage up by name; none iterates it.
- Only the Claude Code runner applies effort. The manual and API runners record `effort: null` in their results, and so does `reader_test.py --mode score` (a person's answers); `stage_started` still records the pin.
- The copy of the skill under `sets/Assembler/skills/` is not changed (known gap T11).

## Predicted fix
Once a models file pins effort, a run requests that level on every call and its run folder shows which level was requested. It takes effect only where the models file sets it: PRD Studio's default live models file pins medium in its own change. Claude Code can still lower the level it applies (an organisation's `maxEffortLevel`, or a model without `xhigh` or `max` drops to `high`), so the record is of the level requested. At medium, stage times and cost return to about the 27 September figures [inference].

## Predicted risk
- A Claude Code version without `--effort` would fail every call once a models file sets it. Files without it are unaffected.
- The API runner does not pass effort; a run on it with effort pinned runs at the API's default, and its results say `effort: null`.
- PRD Studio's rehearsal stub reads `-p` and `--model` and ignores other flags, so `--effort` passes through a rehearsal. Gates, views and the push are unaffected (suites pass; `test_effort_adversarial.py` covers the pin).

## Verdict (recorded at next iteration)
_pending_
