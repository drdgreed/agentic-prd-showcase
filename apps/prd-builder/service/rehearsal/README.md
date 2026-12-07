# Rehearsal — the Assembler end to end, with no model

Rehearsal (decision D12) runs the Assembler's real orchestrator, gates, reader test and views, but a stub stands in
for the `claude` CLI. No model is called, nothing leaves the machine and nothing is spent. It lets someone walk
every stop of PRD Builder, and lets the tests drive the orchestrator end to end.

The drafted set is canned. It is the Registrar worked example (`sets/Registrar`, which passes all nine gates), put
under the run's own file names. So the hub, spokes and views describe the Registrar, whatever product was named.
Only the W0 packet is the run's own on the interview door, because the orchestrator builds it from the answers
without a model. On the document door the W0 packet is a fixed rehearsal text.

So nobody takes it for a real draft, every Markdown file of the fixture opens with the visible line
"*Practice run: canned content from a replay; no model wrote it, and it describes no real product.*" (tagged, so the
gates pass), and the names of real people in `sets/Registrar` are replaced with placeholders ("A. Placeholder";
`PEOPLE` in `build_fixture.py`, which fails if one survives).

## Files

| Path | What it is |
|---|---|
| `claude_replay.py` | The stub. Set `ASM_CLAUDE_BIN` to its absolute path (on Windows, to the `.exe` below). Standard library only |
| `models.rehearsal.yaml` | Sets every stage (W0–W4), `reader` and `review` (the check for missing information) to the model id `rehearsal-replay` |
| `build_fixture.py` | Builds `../../fixtures/replay/` from `sets/Registrar`. The same input always gives the same output |
| `authored_w0_packet.md` | The document door's W0 packet, with every statement tagged |
| `../../fixtures/replay/` | Generated: `set/` (with the token `{{P}}` where `REG_` was), `reader_answers.md`, `manifest.json` (which stage writes which file) |

## How the stub answers

`stage_runner.py` makes three kinds of call. The stub tells them apart by their arguments:

- **Stage:** `-p "Read <run>/W<n>_prompt.md … Write these files, in full: - <path> …"`. The stub reads the product
  prefix and the set folder from the requested paths. It then writes that stage's files from the fixture, with
  `{{P}}` replaced by the prefix. The stage that writes the M folder (W3) also writes the index, `specs/**/spec.md`
  and `das.yaml`, because the gates need them and no stage asks for them.
- **Repair:** `-p "Read <run>/REPAIR<n>_prompt.md …"`. The stub changes nothing.
- **Reader:** `-p` with no value, and the prompt on stdin. The stub returns the fifteen canned answers.
- **Review** (the check for missing information, `sufficiency.py review`, which PRD Builder runs before the decision;
  change `sufficiency-threshold`): `-p` with no value, and a prompt on stdin that opens with the review's first line. The
  stub returns canned follow-up questions as one JSON object, each on a criterion of the Assembler's rubric: three on
  the ten answers (what makes q4's action unacceptable, where the data must stay, today's figure), two on a document
  (whether it writes, whether a person checks the output first). Logged as kind `review`.

Every call prints the one JSON line `claude --output-format json` prints, with zero tokens and `total_cost_usd` 0.

## Scenarios

Set `PRD_REHEARSAL_SCENARIO`:

| Value | What happens | How the run ends |
|---|---|---|
| `pass` (default) | Every stage writes its files | `PUSHED`, "COMPLETE — dry run, nothing pushed"; gates PASS |
| `gates-fail` | The hub gets a dead link, so `link_audit` fails. Repairs change nothing | `STOPPED`: "gates failed after two repair passes (R-04)" |
| `stage-missing` | The stage named in `PRD_REHEARSAL_MISSING_STAGE` (default `W2`) writes nothing | `STOPPED`: "stage W2 did not produce … after retry (TERM-01)" |
| `slow` | Each stage call first waits `PRD_REHEARSAL_SLEEP` seconds (default 5) | As `pass`, only slower |
| `review-fails` | The review call fails (an error result, exit 1); stages are as in `pass` | The check for missing information did not finish; PRD Builder offers it again, and after two failures going on with a reason |

Optional settings: `PRD_REHEARSAL_LOG=<file>` adds one JSON line per call (kind, stage, model, cwd, files written).
`PRD_REHEARSAL_FIXTURE=<dir>` uses another fixture folder.

## Run it by hand

Use absolute paths, and start it from any folder outside the repository. The paths below assume the repository
root is `$REPO`:

```sh
REH="$REPO/apps/prd-builder/service/rehearsal"
ASM_CLAUDE_BIN="$REH/claude_replay.py" PYTHONDONTWRITEBYTECODE=1 HARNESS_UNATTENDED=1 \
/usr/bin/python3 "$REPO/skills/assembler/scripts/orchestrator.py" run \
  --request "$REPO/skills/assembler/fixtures/requesters/complete.yaml" \
  --workflow "$REPO/workflow/workflow.yaml" --runs-dir "$PWD/runs" \
  --runner claude-code --models "$REH/models.rehearsal.yaml" \
  --door interview --cost-ceiling 1500000 --dry-run < /dev/null
```

It ends with `COMPLETE — dry run, nothing pushed <run-id>` in about a second. For the document door, give the
request a `sources:` list of absolute paths and pass `--door spec`.

**On Windows** `ASM_CLAUDE_BIN` cannot be the `.py`: Windows runs only programs, and a `.cmd` wrapper would go through
`cmd.exe`, which cuts the stage's multi-line instruction at its first line break. PRD Builder makes
`<data root>\rehearsal\claude_replay.exe` when a rehearsal starts (`preflight.stub_bin`). It is made the way pip makes its
own commands (`oscompat.console_script`): pip's launcher (`t64.exe`, read from the installed pip, never imported), a
`#!` line naming this Python, and a zip whose `__main__.py` runs `claude_replay.py`. The launcher starts that Python
directly, so every argument arrives whole. The stub reads Windows paths in the stage call (`- C:\...\set\P_H_Hub.md`)
as it reads POSIX ones. To make one by hand, with `apps/prd-builder/service` as the current folder:

```sh
py -3 -c "import os, oscompat; print(oscompat.console_script(os.path.join(os.environ['TEMP'], 'claude_replay.exe'), os.path.abspath('rehearsal/claude_replay.py')))"
```

then run the command above with `ASM_CLAUDE_BIN` set to that `.exe`, `PYTHONUTF8=1`, and `py -3` for `/usr/bin/python3`.

To rebuild the fixture after `sets/Registrar`, the stage list in `orchestrator.py` or `reader_test.QUESTIONS`
changes, run `PYTHONDONTWRITEBYTECODE=1 /usr/bin/python3 apps/prd-builder/service/rehearsal/build_fixture.py`. Then
run the tests: `PYTHONDONTWRITEBYTECODE=1 /usr/bin/python3 -m unittest discover -s apps/prd-builder/service/tests -v`.

## What it never does

- It never calls a model or opens a network connection. It imports only `json`, `os`, `re`, `sys` and `time`, and a
  test checks this.
- It writes only inside the set folder named in the stage call, plus the `PRD_REHEARSAL_LOG` file if you set one.
  Repairs and reader calls write nothing else.
- It never uses `--repo` and never pushes. Rehearsal always runs with `--dry-run`.
- Its content never comes from a real person's run. The fixture is built only from `sets/Registrar` and from text
  written for it.
- It never changes `skills/`, `sets/`, `specs/` or `registrar/`. `PYTHONDONTWRITEBYTECODE=1` keeps `.pyc` files out
  of `skills/`.

`models.rehearsal.yaml` is only for use with the stub. Without `ASM_CLAUDE_BIN`, the orchestrator would call the
real `claude` with the model id `rehearsal-replay`, which is not a real model. Don't do that.
