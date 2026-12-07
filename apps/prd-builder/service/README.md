# PRD Builder sidecar (`apps/prd-builder/service/`)

The Python process behind PRD Builder. It wraps the agents' own code (`skills/assembler/scripts/`,
`registrar/scripts/registrar.py`) without copying or editing it, keeps the session record, and talks to the
Electron main process over stdin/stdout. Standard library plus PyYAML, and pypdf for text PDFs (`pdftext.py`, in a child
process, D39); Python 3.9 and 3.12; macOS, Linux and
Windows. No network port of any kind (D10). Everything that differs by platform is in `oscompat.py`.

## Run the tests

From the repository root:

```bash
PYTHONDONTWRITEBYTECODE=1 /usr/bin/python3 -m unittest discover -s apps/prd-builder/service/tests > /tmp/sidecar.log 2>&1; tail -3 /tmp/sidecar.log
```

Every test uses a temporary data root and a temporary Registrar store; nothing is written to the repository. No test can
reach a model: `tests/support.py` points `ASM_CLAUDE_BIN` at `tests/claude_deny.py`, a stand-in for `claude` that answers
`--version` and refuses and logs every other call, gives Claude Code an empty folder (`CLAUDE_CONFIG_DIR`), and fails the
run if anything called the stand-in that did not mean to (D56). The checks
that read a PDF need pypdf for that Python (`/usr/bin/python3 -m pip install --user pypdf==6.19.0`; CI installs it) and
skip, saying so, without it. They make their PDFs as they run (`tests/pdfs.py`).

On Windows (Git Bash; PowerShell sets the variables with `$env:NAME=1`):

```bash
PYTHONUTF8=1 PYTHONDONTWRITEBYTECODE=1 py -3 -m unittest discover -s apps/prd-builder/service/tests > sidecar.log 2>&1; tail -3 sidecar.log
```

One check is skipped there, and only there: `test_interview_request_and_the_exact_w0_packet`, because the agents' code
writes the W0 packet with CRLF on Windows (agent-side item T15 in [`../TODO.md`](../TODO.md)).

## Run the sidecar

```bash
/usr/bin/python3 apps/prd-builder/service/main.py
PYTHONUTF8=1 py -3 apps/prd-builder/service/main.py       # on Windows
```

It prints `{"event":"sidecar.ready","data":{"protocol":1,"methods":[...]}}`, then answers one JSON request per
line until stdin closes. `PRD_BUILDER_HOME` moves the data root (tests always set it). If it cannot start it
prints a `sidecar.failed` event and exits 1.

## Protocol (`protocol.py`)

| Line | Shape |
|---|---|
| Request | `{"id": 1, "method": "sessions.create", "params": {...}}` — `id` is a number or a string |
| Result | `{"id": 1, "result": ...}` |
| Error | `{"id": 1, "error": {"code": "unsupported_type", "message": "plain English", "detail": {...}}}` — `detail` only sometimes |
| Event | `{"event": "run.progress", "data": {...}}` — pushed at any time |

sidecar.log (stderr) writes the home folder as `~` (`protocol.TildeFormatter`, `TildeStream`). A line longer than 1 MB
is answered `line_too_long` (id null). Invalid JSON, a missing id or method, or params
that are not an object are answered `bad_request` / `bad_params`; an unknown method `unknown_method`; anything
unexpected `internal` (the traceback goes to stderr, never to the reply). The sidecar never exits on a bad line.
stdout is the protocol only: `main.py` points `sys.stdout` at stderr, so a stray `print` cannot corrupt it.

## Methods

Parameters are keyword names (snake_case). `session_id` is a 32-character hex id.

| Method | Params | Returns |
|---|---|---|
| `app.methods` | — | every registered method name |
| `app.facts` | — | `questions` 10, `reader_questions` 15, `gates` 9, `blocking_gates` 7, `intake_checks` 15, `standard_sections` 24, gate names — read from the code |
| `app.preflight` | — | python, yaml, claude (`ASM_CLAUDE_BIN` or `~/.local/bin/claude`; on Windows `claude.exe` there, else `claude` on PATH), repo layout, extractors (`python_docx`, `pandoc`, `pypdf` (its version, or null), `reads`; `.pdf` is readable when pypdf 3 or later imports, never through `pdftotext`), data root, `live {ready, problems[], models {file, default, ids, effort}}` (a live draft can run here: the `models_file` setting names a readable file with W0–W4 and `reader` pinned — no `stage_runner.UNPINNED` value, not `rehearsal-replay` — and no `effort:` line or one naming low, medium, high, xhigh or max (a line with no level is refused, as the Assembler refuses it), and claude is the real one, not the stub; each problem is one plain sentence saying where to fix it. `effort {level, from, expected, check}` (D41, D58, `effort.py`): `from` is models, claude_code (the file sets none; `CLAUDE_CODE_EFFORT_LEVEL` in the sidecar's environment, else Claude Code's own `settings.json`, names one) or unknown; `expected {minutes, minutes_to?, cost, basis, estimated}` (the full draft) and `check {seconds, cost, basis, estimated}` (the check for missing information, live), each null where that effort is not measured), `draft {ready, problems[]}` (any draft, live or rehearsal: the Assembler's boundaries file `sets/Assembler/ASM_M/AGENTS.md` is there with text; its problem is in `live.problems` too), `ready {interview, live_run}` |
| `settings.get` | `key?` | `operator`, `operator_role` (''), `registrar_store`, `view_mode`, `shared_folder` (''), `models_file` (''), `cost_ceiling_tokens` (1500000), `density` (sharing), `details` (false). `registrar_store` refuses any folder of the repository, `registry/` included (D23) |
| `settings.set` | `key`, `value` | the stored value |
| `interview.script` | — | `notice` (ART50), `refusal`, `dont_know`, `t6_questions`, `questions [{id, text}]` |
| `interview.check` | `qid`, `text?` | `dont_know`, `judgment` + `refusal`, `t6`, `instruction_like`, `flags`, `messages [{flag, text}]` |
| `sessions.create` | `product`, `requester`, `business_line`, `door` (interview \| form \| document \| combined), `operator?` (else the Settings default), `language?` ("en"), `rehearsal?` (true) | the session (as `sessions.get`) |
| `sessions.list` | — | rows with `stop`, `rehearsal`, requester, answered and source counts |
| `sessions.get` | `session_id` | session (incl. `stop`, `rehearsal`), people, current answers, `files` (input rows carry `id`), `sources [{id, rel_path, name, ext, sha256, bytes, personal, shareable, created_at}]` (`id` is the stored rel_path), `decision_state`: none \| unlocks \| returned \| conflict \| stale \| skipped, and when stale `decision_stale_cause`: changed \| intake_wording (D45) |
| `sessions.advance` | `session_id`, `to` (a stop), `skip?` (false) | the session. Moves: tell→brief (an answer or a source), brief→tell, brief→decision, decision→tell (after `returned`), decision→draft (the decision unlocks it, or `skip` on a rehearsal), draft→decision (only while `decision_state` is stale or conflict, and no draft is running), draft→files (the latest run completed). An earlier stop already passed is refused `stop_passed`: the app only shows it |
| `sessions.events` | `session_id` | `events` and `verify {ok, events, head, problems}` |
| `sessions.saveAnswer` | `session_id`, `qid`, `text?`, `mode?` | the check result + `answer` as stored + `revision`. Blank or null is stored as `I don't know`. Symbols such as `#`, `|` and line breaks are stored as typed; the packet, the brief and the answers file write them escaped (`interview.md_text`) so they read back as typed (B78). Different words after a decision that unlocked the draft mark it stale |
| `sessions.addSources` | `session_id`, `paths` (absolute) | `added [{rel_path, sha256, bytes, ext}]`. An interview or form session becomes combined (`door_changed`). Only the types this Mac can read (`preflight.extractors`): `unsupported_type` / `cannot_read_here` name them; nothing is copied if one is refused. A `.pdf` is kept as added, and its text, read with pypdf in a child process (`pdftext.py`, two minutes at most), is written beside it as `inputs/NN_<stem>.md` (files role `input_text`, `added[].text_copy`): what `request.yaml` and the preview name, so ingest never needs `pdftotext` (D39). After an unlocking decision it goes stale |
| `sessions.preview` | `session_id` | `facts` (t6, dont_know, judgment_requests, instruction_like, sources), `brief`, `packet {markdown, sha256}` once all ten are answered, `missing`; document and combined doors: `request_sha256` |
| `sessions.removeSource` | `session_id`, `source_id` (the source's `id`) | the session. Removes the copy (and a PDF's text copy), its rows and the out-of-date preview; `source_removed`; a switched session with no document left goes back to its interview door. Refused `draft_started` once a draft exists |
| `sessions.delete` | `session_id` | `purged_at`, `verify`. Refused `owner_only` unless the owner has unlocked in this run (and when no passphrase is set), then `run_active` while a draft runs |
| `owner.status` | — | `has_passphrase`, `unlocked`, `retry_after` (seconds until another try; 0 when one is allowed). Never the hash |
| `owner.setPassphrase` | `passphrase` (8 to 200 characters), `current?` | the status. The first passphrase needs no `current`; a change needs it. Unlocks. `bad_passphrase`, `wrong_passphrase`, `owner_wait` |
| `owner.removePassphrase` | `current` | the status. Locks. `no_passphrase` when none is set |
| `owner.unlock` | `passphrase` | the status. `no_passphrase` when none is set, `wrong_passphrase`, `owner_wait` after 5 wrong tries in a row (30 s, 2 min, 10 min, 30 min, 1 h) |
| `owner.lock` | — | the status |

An unreadable `owner_passphrase` record (edited or damaged) makes `owner.status` add `damaged: true`, makes unlock, change and remove answer `owner_corrupt` (each counts toward the wait), and keeps `sessions.delete` refused. The only reset is to close the app and delete the `owner_passphrase` row from the `settings` table of `prd-builder.db` in the data folder, with a database tool. A passphrase can't contain a null character.
| `doors.buildRequest` | `session_id` | `path` of `request.yaml`, `door_arg` (interview \| spec), `sha256`, counts. The combined door's request carries the answers in `answers` as well as in the labelled source; every door's carries `followups` once the check for missing information has some (D50) |
| `doors.ingestPreview` | `session_id` | `coverage {covered, total}`, `covered_sections` (the required sections covered, in the Standard's order; `covered` is its length), `gaps`, `fills {section: [qids]}` (every gap, from `doors.SECTION_QUESTIONS`, the one map; `[]`: no question fills it), `questions_to_ask` (the union of `fills` plus q6, in script order), `anomalies`, `sections_found`, `section_map`. A PDF's text copy is named as the PDF throughout |
| `sufficiency.state` | `session_id`, `read?` (true) | `threshold` (the Assembler's `sufficiency.check` exactly: `rules_version`, `threshold_met`, `blocking`, `summary`, `questions {q1..q10: {status, source, sections, why}}`, `core`, `always_asked`, `inputs`, `followups`, `rules`), `threshold_block {code, message}` or null (as Tell → Brief refuses it), `document {door, sources, read}`, `review {state: none \| running \| current \| stale \| failed \| dismissed, mode, attempts, failures (those in which a call was made), on_material, cap, can_dismiss, expected (always null: what a live check takes is `effort.check`, in `app.preflight`), running? {review, since, mode}, review?, at?, model_id?, rubric_version?, effort?, seconds?, cost_usd?, dropped?, flagged? (plain words: the material reads like an instruction), error_kind?, error?, reason?}`, `followups [{id, qid, criterion, question, why, status: open \| answered \| dismissed, current, answer?, reason?, flags?}]`, `kept` (settled in earlier checks and not asked again, ids `R<check>.<id>`), `checks_cost_usd`, `material_sha256` (`sufficiency.material_sha256` of the request as `doors.build_request` writes it), `gate {ok, code?, message?}`. On a document door it reads the documents again when the reading is out of date (a document added or taken out); `read: false` never does. Change `sufficiency-threshold`, D50 |
| `sufficiency.review` | `session_id` | the state at once, the check `running`: it runs on a worker thread, and `sufficiency.state` says when it has ended (poll it; D56). The child is the Assembler's `sufficiency.py review` (`-B`, stdin closed, `cwd` the session's `review/`, `TMPDIR` its `tmp/`, the session's trace id, `HARNESS_UNATTENDED=1`, at most 16 minutes) on `review/request-N.json` (the product, the answers and, combined, `answers_source`; JSON that `yaml.safe_load` reads back exactly) and, on a document door, `preview/`, with the rehearsal models file and the replay stub in a rehearsal, else the live models file and the claude command (`preflight.live_checks` must pass, `review` pin included; else a failure `not_ready`, with no call). Its record is `review/review-N.json` (0600, files role `review`); a failure's kind is review.json's `kind`. Only at Tell, Brief or Decision, only above the threshold, one at a time (`review_running`), and at most three that make a call on the same material (`review_cap`) |
| `sufficiency.answerFollowup` | `session_id`, `followup_id`, `text?` | the state, and `check` (interview.check on the follow-up's qid, plus `mentions_people`). Blank or null is "I don't know", which settles it. Only a follow-up of the check on the current material |
| `sufficiency.dismissFollowup` | `session_id`, `followup_id`, `reason` | the state. The reason is required, one line, at most 300 characters |
| `sufficiency.dismissReview` | `session_id`, `reason` | the state. Only after the check failed twice on the current material; the reason as above |
| `decision.preview` | `session_id`, `outcome`, `instructor`, `approver?`, `conditions?` (approved with conditions), `reason?` (returned), `date?`, `gate?` ("Gate 0"), `instructor_role?` — `approver` (name and role) goes in the record's payload, never in an event. Only at the Decision stop | the exact `instruction` and its `json`, `store`, `decides_on`. `product_id` is the slug + `_` + the session id's first 6 hex (D30). Payload: `packet_sha256` (interview doors) or `request_sha256` (document doors). Conditions and reason are one line |
| `decision.record` | `session_id`, `instruction_id` (from the preview). Only at the Decision stop | `record_id`, `status`, `diff`, `notify`, `decided_by` (payload approver, else the instructor), `instructed_by`, `instructor_role`, `verify`, `record`, `store` |
| `decision.receipt` | `session_id` | the last `decision`, its Registrar `record`, `verify`, `decided_by`, `instructed_by`, `instructor_role`, `notify` (rebuilt from the store as registrar.py:228 builds it: on a CONFLICT the instructors and the AI Risk Officer, else none) |
| `runs.start` | `session_id`, `mode?` (rehearsal \| live; default: the session's own) | the status object. Only at Draft, when the decision unlocks it or a rehearsal skipped it (and no decision came after the skip); live needs a live session and `app.preflight` `live.ready` (the first problem is the refusal); an effort Claude Code does not know is refused `bad_effort`. `run_started` records `effort` and `effort_from` (D41) |
| `runs.stop` | `session_id` | the status object (`stopped`, by the operator) |
| `runs.status` | `session_id` | the latest attempt's status object, or null |
| `files.list` | `session_id` | the latest attempt that ended: `run_id`, `mode`, `status` (complete \| stopped \| interrupted), `partial`, `decision` (the receipt summary it ran under: `record_id, outcome, status, gate, recorded_at, chain_ok, decided_by, instructed_by, instructor_role, notify, conditions?, reason?`; null after a skip), `summary`, `checks` (from gate_report.json when present), `files [{id, role, name, rel_path, bytes, sha256, personal, shareable, kind, formats, partial, draft_state?}]`, `owed [{question, owner}]`. `draft_state` (D43), on the files of the set of a draft that stopped or was interrupted: drafted \| from_interview (the interview door's intake record) \| cut_off \| checks_failed \| checks_passed (`files.draft_states`: the files' times against the ledger's step ends — a stage once `stage_completed` — and its last `gates_run`); `summary.checked_after_repairs`: the self-repairs before that last pass. `kind`: md \| json \| csv \| dir \| zip \| text; `formats`: md → md, pdf, docx; json; csv; dir → zip |
| `files.read` | `session_id`, `file_id` | `text` (512 KB of the file, cut further if its JSON would pass 960 KB, so the reply fits one line; a folder gives a listing), `kind`, `truncated`, `notice` (views.py's ART50, for Markdown in `set/` and `views/`) |
| `files.path` | `session_id`, `file_id` | `path` — for the main process only |
| `exports.bundle` | `session_id`, `bundle?` (set \| all), `include_intake?` (false) | `path` of a zip in `exports/` (`PRACTICE_RUN_…` for a rehearsal, B27). Complete drafts only; each export is its own zip (`-2`, `-3` …) and its own `files` row |
| `exports.sharePreview` | `session_id`, `include_intake?` (false) | `include`, `exclude` (plain names; `exclude` is what `exports.share` returns as `excluded`), `warnings` (the set may quote the requester; the intake record names them; a rehearsal is never shared; no shared folder yet). Copies nothing |
| `exports.share` | `session_id`, `include_intake?` (false) | `dest`, `count`, `excluded` (plain names). A finished live run only. `harness-actions.jsonl`, `run_summary.md` and `gate_report.json` are copied with paths relative to the run folder, the home folder as ~ (`%USERPROFILE%` on Windows for the last two) and the user name removed; MANIFEST.json `notes` says so. `sufficiency.json` is shared (ids, statuses and the rules' words, and the T6 screen's hits as ids); `followups.md` and `requester_answers.md` never: they quote the requester (D53) |

**Refusals** (`error.code`; the message is plain English for the operator, `detail` only sometimes). New in the review
fix pass:

| Code | From | When |
|---|---|---|
| `not_at_decision` | `decision.preview`, `decision.record` | the session is not at the Decision stop |
| `request_changed` | `decision.record` | on a document door, an answer or a document changed after the preview (`packet_changed` on the interview doors) |
| `cannot_read_here` | `sessions.addSources` | a type ingest accepts but this Mac cannot read (detail `type`, `accepted`) |
| `unsupported_type` | `sessions.addSources` | not .md, .docx or .pdf; the message names only the types readable here |
| `pdf_no_text`, `pdf_protected`, `pdf_unreadable` | `sessions.addSources` | a PDF with no text to read (a scan: "Save it as Word or Markdown, or run it through OCR"), a protected (encrypted) one, even if it opens without a password, or one pypdf cannot read in two minutes or at all (D39); nothing is kept |
| `extractor_missing` | `doors.ingestPreview`, `doors.buildRequest` | a source this computer cannot read now, or a PDF stored before D39 (no text copy: remove it and add it again) |
| `not_found`, `draft_started` | `sessions.removeSource` | no such source in the session; a draft has been made from the documents |
| `stop_passed`, `draft_running` | `sessions.advance` draft→decision | the decision is not stale or a conflict; a draft is running |
| `threshold_not_met`, `document_missing`, `document_not_read` | `sessions.advance` tell→brief, the gate, `sufficiency.review`, `runs.start` | the Assembler's information threshold is not met (one line: the questions, where to start, its why), or a document door has no document or no reading of it (D50) |
| `review_needed`, `review_stale`, `review_failed`, `followups_unsettled` | the gate: `sessions.advance` brief→decision and a rehearsal's skip, `decision.preview`, `decision.record`; `followups_unsettled` also `runs.start` | no check yet; the answers or documents changed since it ran; it failed (the operator may go on with a reason after two failures); a follow-up is neither answered nor dismissed |
| `review_closed`, `review_not_failed` | `sufficiency.review`, `sufficiency.dismissReview` | the session is past the Decision stop; the check has not failed twice on the current material |
| `review_running`, `review_cap` | `sufficiency.review`; `review_running` also the gate | a check is running for the session (it goes on if the screen is left); three checks that made a call ran on the material as it is now |
| `review_unpinned` | `runs.start` live, `app.preflight` `live.problems`, the live check | the models file pins no `review` model |
| `no_boundaries` | `runs.start`, live or rehearsal; `app.preflight` `draft.problems` and `live.problems` (not the live check, which does not use the file) | the Assembler's boundaries file `sets/Assembler/ASM_M/AGENTS.md` is missing, empty or unreadable here, so the Assembler would draft nothing (change `boundaries-path`) |
| `no_models`, `bad_models`, `models_unpinned`, `bad_effort`, `no_claude`, `stub_for_live`, `claude_wrapper`, `rehearsal_session` | `runs.start` live (`bad_effort` also for a rehearsal) | as `app.preflight` `live.problems`; `claude_wrapper`: on Windows, a `claude.cmd` (an npm install), which would cut a stage's instructions at the first line break |
| `bad_setting` | `settings.set` `registrar_store` / `operator_role`, `decision.*` | a store inside the repository (D23), also one chosen before D23; a role that is not one line of text |
| `no_files` | `files.*`, `exports.*` | no attempt has ended (files) or none completed (bundles, the shared copy) |

**The check for missing information's events** (D50; ids and counts only, never a question, an answer or a reason):
`review_run {review, followups, dropped, rubric_version, model_id, effort, cost_usd, seconds, material_sha256, mode,
material_flagged, empty_from_flagged}`, `review_failed {review, error_kind, material_sha256, mode, model_id, cost_usd, seconds}`
(a failure before any call, such as `not_ready`, counts neither toward going on nor toward the cap),
`followup_answered {review, id, qid, chars, dont_know, carried_from?}`,
`followup_dismissed {review, id, qid, chars}`, `review_dismissed {review, chars, material_sha256}`; `decision_stale` gains the
cause `followup`; `decision_recorded` adds `rules_version`, `review`, `review_state` and `followups`; `request_built` adds
`followups` and `review` (ran \| dismissed \| null). `request.yaml` carries the check for the orchestrator, which drafts only
on it: `review {material_sha256, status: ran \| dismissed, reason (dismissed), rubric_version, model_id}`, and on the
combined door `answers_source` (D55). A decision recorded before the check existed is stale with the cause `check_added`.

**Session record events added:** `trace_bound {trace_id}` (at create), `door_changed {from, to}`,
`source_removed {ext, bytes, sha256}`, `pdf_converted {sha256, copy_sha256, copy_bytes, pages, blank_pages, reader, version}`
(by `app`, per PDF added, D39), `decision_stale {record_id, cause}` (answer \| source), `run_outputs {attempt,
run_id, files, manifest_sha256}` (after a complete run; with one `files` row of role `output` per file). The
`decision_recorded` payload adds `registrar_product_id` and, on the document doors, `request_sha256`.

**Run events.** `run.progress` (on change) and `run.ended` (once) carry the status object plus `session_id`:
`{run_id, attempt, mode, status, rows [{key, label, state, seconds?, note?}], elapsed_s, cost_usd, tokens, ceiling,
started_at, ended_at, effort {level, from, expected}, stop_reason? {raw, plain}, note?}`. `status` is running \| complete \| stopped \| interrupted;
`state` is waiting \| running \| done \| failed \| skipped; a complete run has `note` "Complete — nothing submitted".
`plain` never holds a path or the user name; `raw` is the orchestrator's own words. Rows and plain reasons are ported
from the demo's `watch_board.py` (`progress.py`).

**Run control** (`runs.py`, `runwatch.py`). The orchestrator runs as a child in `runs/attempt-N/`: `--dry-run`, never
`--repo`, stdin closed, its own process group, `cwd` the session folder, `TMPDIR=<session>/tmp`, the session's trace id,
`HARNESS_UNATTENDED=1`, `PYTHONUTF8=1`, plus `/usr/bin/caffeinate -i -w <pid>`. One run at a time: a check for any run
without an end, and a lock on `run.lock` (`flock`). The watcher polls `state.json` (keeping the last good copy) and the
ledger every 1.5 s. The watchdog (D42) stops a run after its effort's idle limit with no activity at all — no ledger
line, no file written under the attempt folder, no Claude Code transcript for the run folder or the reader-* folders,
looked at every 20 s — or after its effort's total limit (`effort.IDLE_LIMIT_S`, `effort.TOTAL_LIMIT_S`: 20 and 60
minutes at medium; at least 30 and 150 when the effort is not known or not pinned). A gap of more than 120 s between two
looks (sleep, a clock jump) moves both clocks on by the gap; a scan that fails leaves the ledger as the heartbeat.
A reattached run reads its effort from `run_started`. Every stop says what it kept. Stop is SIGTERM
to the group, then SIGKILL after 10 s, recorded as `run_stopped`. On start the sidecar reattaches to a run still going
(`/bin/ps` shows our orchestrator and its folder), or records it from `state.json`: PUSHED → complete, STOPPED → stopped,
else interrupted. An interrupted run is never resumed; starting again makes a new attempt.

On Windows (`oscompat.py`, standard library only): the lock is `msvcrt.locking`; the run starts with
`CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW`, and its group is the leader and every process descended from it; Stop is
`taskkill /T`, then `taskkill /T /F` (at once when the polite one cannot end a console process, which is always); the
reattach check reads the process's command line through `ctypes` (`NtQueryInformationProcess`) — and liveness is never
`os.kill(pid, 0)`, which on Windows ends the process; keep-awake is a small Python helper holding
`SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED)` until the run's process ends, so, like `caffeinate -w`, it
outlasts the app. Rehearsal's `ASM_CLAUDE_BIN` is `<data root>\rehearsal\claude_replay.exe` (`preflight.stub_bin`): pip's
own launcher, a `#!` line naming this Python and a zipped `__main__.py` that runs the stub, because `stage_runner` needs one
executable and a `.cmd` would go through `cmd.exe`, which cuts the multi-line stage instruction.

## Adding methods from another module

Put a module in this folder with a `register(registry, ctx)` function; `main.py` imports every `*.py` here in name
order and calls it, so no other file changes. Keep module import free of side effects.

```python
import functools
from protocol import ServiceError, emit

def start(ctx, session_id, mode='rehearsal'):
    ...                                  # raise ServiceError('code', 'What happened and how to fix it.') for the operator
    emit('run.progress', {'stage': 'W1'})   # thread-safe
    return {...}

def register(registry, ctx):
    registry.add('runs.start', functools.partial(start, ctx))
```

Also available: `ctx.store.append_event(session_id, kind, payload, actor_role)` (the payload guard refuses keys
such as name, answer, text, path, and prose values), `ctx.store.tx()`, `settings.register_key(name, default, check)`,
`sessions.PURGE_HOOKS.append(fn)` (for Claude Code transcripts and reader-test folders on delete),
`decision.latest(ctx, session_id)` (`unlocks_draft`, `stale`, `packet_matches`, `request_matches`), `decision.state()`,
`decision.note_change()`, `preflight.live_checks()`, `preflight.child_env()` (PATH for a Finder-launched app,
`PYTHONDONTWRITEBYTECODE=1`, `PYTHONUTF8=1` — the agents' `open()` calls without an encoding then read UTF-8 on Windows
too — and the whole environment, so `preflight.PASS_THROUGH` — proxy and CA variables —
reach every child), `ctx.env_lock` (held while `os.environ` is changed around an
in-process agent call — pass an explicit `env=` to child processes).

## Data layout

```
<data root>/                      0700; ~/Library/Application Support/PRD Builder/ (Windows: %APPDATA%\PRD Builder\;
                                  Linux: $XDG_DATA_HOME or ~/.local/share, then PRD Builder/) or $PRD_BUILDER_HOME
  prd-builder.db (+ -wal, -shm)    0600, SQLite WAL, foreign keys on, secure_delete on
  registrar/                      default Registrar store (Settings: registrar_store; never a folder of the repository, D23)
  sessions/<session_id>/          0700
    inputs/NN_<stem>.<ext>        copies of the documents added (sha256 and bytes in files)
    inputs/NN_<stem>.md           beside a PDF: its text, as the Assembler reads it (D39); goes when the PDF is removed
    interview/requester_interview_answers.md   combined door: the answers as a labelled source
    preview/                      ingest.py output for "What your document covers", and read_from.json (the documents it read)
    review/                       the check for missing information: request-N.yaml and review-N.json, per check (personal)
    request.yaml                  what the orchestrator will be given
    runs/attempt-N/               orchestrator.log and <run-id>/ (the orchestrator's own run folder)
    tmp/                          TMPDIR for runs: the reader test's reader-* folders land here
    exports/                      zips from exports.bundle
  rehearsal/claude_replay.exe     Windows only: the rehearsal stub as one program (made when a rehearsal starts)
  run.lock                        locked while a run is watched
```

Tables (`schema.sql`): `sessions`, `session_events`, `personal`, `runs`, `files`, `shared_copies`, `settings`,
`schema_version`. Names and answers live only in `personal`. Schema 2 (a forward migration in `store.MIGRATIONS`) adds
`sessions.stop`, `sessions.rehearsal`, `runs.run_id` and `runs.stopped_by`; schema 3 adds `personal.ref`, the key of a
follow-up's answer or dismissal (`R<check>:<id>`) or a failed check's dismissal (`R<check>`).

**Delete after a run** (`purge.py`) also removes Claude Code's own transcript folders for the run folders and the
reader-* folders (`~/.claude/projects/<path with every non-alphanumeric character as '-'>`, as claude 2.1.285 names
them), and only those. On Windows the rule is the same with the drive (`C:\Users\x\run` → `C--Users-x-run`), under
`%USERPROFILE%\.claude\projects`, and names are compared ignoring case (`oscompat.claude_project_name`, `fold`). On
Windows, 0700 and 0600 mean only "inside the user's profile folder", whose ACL keeps other users out (`oscompat.is_private`).

**The session record.** `session_events` is append-only and hash-chained per session: seq starts at 1,
`prev_hash` of the first event is 64 zeros, and `hash = sha256(prev_hash + canonical JSON of {seq, session_id, ts,
kind, actor_role, payload})` (sorted keys, no spaces, UTF-8). Per session so that deleting one session leaves every
chain whole: delete removes the folder, the personal and file rows, then appends a `session_purged` tombstone to
that session's own chain. Triggers abort UPDATE and DELETE and any insert that does not extend the chain.
`verify_chain` re-walks it. Limit: someone who can rewrite the database file can rebuild a chain; the chain makes
an in-place edit or a gap detectable, not impossible.

**Decisions.** The app builds the Registrar's GATE instruction and shows it before writing; the Registrar decides
whether to accept it. Only `approved` and `approved with conditions` with status `WRITTEN` unlock a full draft; a
`CONFLICT` record (two Board members, different outcomes, within a day) does not. The Registrar's `product_id` is
the slug plus the session id's first six hex characters (D30), so two similar names never share a gates file.

A decision is recorded against a fingerprint: on the interview doors the exact W0 packet (`packet_sha256`), which lists
the check's follow-ups and how each was settled (interview.py's threshold section), on the document doors
`request_sha256` = sha256 of the canonical JSON (sorted keys, no spaces, UTF-8) of
`{"answers": {qid: answer}, "sources": [each document's sha256, sorted]}`, with `"followups": [...]` (as request.yaml
carries them) once the check has follow-ups. Before it is recorded, the gate (D50) must pass. It unlocks only while that still matches
and no `decision_stale` follows it: different words in an answer, or a document added or removed, after an
unlocking decision are recorded as they are and mark it stale once. `decision_state` is `stale` then, and the
session may go draft→decision to record a new one. A decision recorded after a rehearsal skip always wins over it.
Why it is stale is told apart from the session's own event chain (D45, `decision.latest` `stale_cause`): `changed`
when an `answer_recorded`, `sources_added`, `source_removed` or `decision_stale` follows the `decision_recorded`;
`intake_wording` when none does and only the packet no longer matches, because the Assembler now words the intake
record differently (its template changed, as with w0-text-cuts). The Draft stop's refusal then says so: "The
Assembler's intake record has been worded differently since the decision was recorded, though no answer changed, so the
decision is not on the intake record as it is now. Go back to the Decision stop and record the decision again on the
new intake record." It is decided again the same way.

**Files.** `files.list` reads the latest attempt that ended; a stopped or interrupted one lists what it wrote with
`partial` true. Bundles and the shared copy come only from a complete draft.
