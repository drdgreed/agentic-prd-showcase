# Scripts — the Assembler's code (W5, increment two)

| Script | Role | Enforces |
|---|---|---|
| `orchestrator.py` | The deterministic core: INGEST → (information threshold and a recorded check for missing information) → W0–W4 → GATES → READER → VIEWS → PUSH; two repair passes at GATES, one at READER (then the reader test is run again; a question still missing stops the run, one marked uncertain is carried as an owed item); ledgers with the trace id; cost ceiling | PROTO-INV-01..04, TERM-01, R-04, R-06, R-12 |
| `ingest.py` | Extract docx/pdf/md; section map; ID inventory; untrusted labelling; anomaly flags | INV-ING-01, R-13, NOINVENT-INV (inventory) |
| `stage_runner.py` | The drafting stages' and repairs' model calls: manual / API / Claude Code runners behind one interface, each bundle opening with the boundaries from `sets/Assembler/ASM_M/AGENTS.md` (a model-backed runner refuses without them; change boundaries-path); and the isolated command line (`claude_reader_cmd`, `ISOLATION`) that the reader test and the sufficiency review use for theirs. Three scripts call a model: this one, `reader_test.py` and `sufficiency.py review` | S1.1 |
| `sufficiency.py` | The information threshold both doors must meet before a person decides: `check` (deterministic rules; they alone decide pass or hold), `review` (one isolated model call against `../rubric/sufficiency.yaml` that only raises follow-up questions) and `ask` (the check in a terminal: the threshold, the review, each follow-up answered or dismissed, written into the request with the `review` block the orchestrator requires) | change sufficiency-threshold |
| `interview.py` | The interview door: ten-question script, "I don't know", Article 50, T6 screen and routing, refusal of judgment, packet and brief assembly | R-16, R-17, R-21 |
| `gates.py` | Nine quality gates | PROV-INV, NOINVENT-INV, R-01, R-02, R-03 |
| `reader_test.py` | Fresh-reader test, API (isolated call), Claude Code (`claude_reader_cmd`) or manual, scored; `reader_blockers` / `BLOCKING_VERDICTS` say what still blocks a push after the repair pass (only a missing answer); `reader_owed` lists the uncertain ones that travel as owed items | R-07, PROTO-INV-03 |
| `views.py` | Brief, decision memo, catalog page, gates view — generated, no free text | R-17..R-20 |
| `push_branch.py` | The only write to the repository; refuses everything outside `<product>/assembler/<run-id>` | R-05, NOMERGE-INV, SCOPE-INV-02, ISO-02 |
| `models.example.yaml` | Pinned identifiers per stage (placeholders until the Architect sets them), the sufficiency review's `review:` model, and an optional `effort:` for the whole run | CHG-01 pattern |

Tests: `../tests/` — adversarial suites per component and a dependency audit; `../tests/run_all.sh` runs them in parallel.

Rubric: `../rubric/sufficiency.yaml` — the criteria the sufficiency review reads the intake material against, version 1, approved by the AI Product Owner on 2026-10-02.
