# PRD Studio — build plan

**Version:** 0.1 · **Approved:** 2026-09-30 by David Reed · **Decisions:** [`PRD_Studio_Decision_Log_v0.1.md`](PRD_Studio_Decision_Log_v0.1.md) · **Design:** [`PRD_Studio_Design_Record_v0.1.md`](PRD_Studio_Design_Record_v0.1.md)

The plan as approved, kept here so the build can be checked against it. Progress is recorded in commits and pull requests, not by editing this file.

---


## Context

The PRD agents in `drdgreed/agentic-prd-showcase` (the **Assembler** drafts a PRD set; the **Registrar**
records a named human's gate decision) run today only from a terminal: `interview_live.py`
asks ten questions with `input()`, `orchestrator.py` runs for ~20 minutes, and results are
Markdown files in a run folder. David wants a guided, branded desktop app (**PRD Studio**,
React + Tailwind + Lucide, packaged with Electron) that lets a product owner, often with the
requester beside them, create a PRD from any starting point, understand each step, keep a
record of the session, and download the results — without reimplementing or editing the
agents. Gaps found in the agents become separate subtasks.

Local clone: `~/work/Repo/agentic-governance` (main `15a126a`). Canonical agent
code: `skills/assembler/scripts/` (the copy under `sets/Assembler/skills/` is stale).
This plan was shaped by three explorers, two designers and one adversarial reviewer; the
reviewer's 15 findings are folded in below.

## Decisions (D1–D21) — the first commit stores them

Written to `design/PRD_Studio/PRD_Studio_Decision_Log_v0.1.md` (date, decision, source,
reason, what would reopen it). Later decisions append; none are edited.

| # | Decision | Source |
|---|---|---|
| D1 | React + Tailwind CSS + Lucide React, exclusively | David, brief 8 |
| D2 | Aesthetic from `brand-system`; alternatives offered where it is silent | David, brief 6 |
| D3 | No generic card layouts, no default shadows; fluid phone → tablet → desktop → projector | David, brief 8 |
| D4 | Packaged with Electron; the UI talks to a typed bridge so it also runs in a browser with a mock | David, 2026-09-30 |
| D5 | Wrap the agents; never edit `skills/` | David; ASM H8 |
| D6 | v1 operator: a product owner drives, requester beside them; technical detail behind **Details** | David, 2026-09-30 |
| D7 | Visual direction **Route plan**: a wayfinding line, each stop with its time and what happens next | David, 2026-09-30 |
| D8 | Storage on this computer + an operator-triggered copy of finished files to a synced shared folder | David, 2026-09-30 |
| D9 | Arial now behind one font token; licensed Gotham later | David, 2026-09-30 |
| D10 | Electron main + sandboxed renderer + a **Python sidecar** (stdlib + PyYAML) over stdin/stdout JSON lines — **no network port** (keeps ASM S3.6) | Design review |
| D11 | Never `--repo`, never push, never write `skills/`, `specs/`, `sets/`; gate records reach a Registrar store only through `registrar.instruct` | Design review |
| D12 | **Rehearsal** is the default: a replay stub via `ASM_CLAUDE_BIN` with model id `rehearsal-replay`, zero cost. Live runs need real pinned models and a confirmation showing the measured time and cost | Review #7 |
| D13 | Session record = append-only, hash-chained event table with no personal data + a separate personal-data table (transcript, names); one `HARNESS_TRACE_ID` per session, also passed to the Registrar | ASM S3.1b; HRN-10 |
| D14 | Shared copy is an allowlist of finished files; transcripts, inputs, `ingest/`, `w0/`, `request.yaml`, prompt bundles never copied | ISO-03; S3.1b |
| D15 | Combined entry: answers written as a labelled "requester's own words" Markdown source whose headings hit the Standard's section keys, passed beside the document; native support is subtask T2 | Review #5 |
| D16 | Decision stop: the operator records, on the named approver's instruction, one of the three outcomes through `registrar.instruct`, sees the exact record first, then `verify` and the sealed receipt. Interview doors decide on the exact W0 packet (its sha256 in the payload); document doors record a go-ahead to draft. "Start the full draft" unlocks only on approved / approved with conditions (rehearsal may skip, watermarked). Identity as typed; Registrar sign-in is subtask T10. Default store is the app's own; the repo's `registry/` is a Settings choice | David, 2026-09-30; review #6 |
| D17 | Copy: "No AI runs yet" → "The questions are fixed; the AI model runs only at the full draft" (it contradicted the mandated AI notice) | Design review |
| D18 | **Sharing / Working switch**; **light theme only**; checks **Green pass / Dark Red fail / Yellow fill + Charcoal advisory / Grey not run**, icon + word; Red kept for the main action; no illustration; Red "You are here" dot; white header, Indigo logo ≥72px | David, 2026-09-30; design review |
| D19 | Agent output is untrusted: `react-markdown` + `remark-gfm`, no raw HTML, links as text, no images — in the viewer and in Word export | OWASP LLM05; review #14 |
| D20 | David (AIGB) approves exceptions; the harness rules are not in force. Approvals are written down but do not block the build | David, 2026-09-30 |
| D21 | Scope extras before the run state only facts (T6 screen, source count, "I don't know" gaps); everything else is worded "If the Risk Officer finds…, the draft will need…" — the app never classifies | Review #4 |

> **Note, 2026-10-02 (appended; the rows above are not edited).** D17 is amended by D51 in the decision log: the check for missing information calls an AI model before the decision, so the line is now "The questions are fixed; an AI model checks for missing information before the decision, and the full draft is written at the end." D50 to D56 add the information threshold, the check and its follow-ups (change `sufficiency-threshold`).

## What the person experiences

Six stops on the route line: **Start → Tell us → Brief → Decision → Draft → Files**.

| Stop | Time | Who acts | Needs | After this |
|---|---|---|---|---|
| Start | ~1 min | Operator + requester | Requester name and business line, working name, operator | Ten questions, or their document |
| Tell us | ~5 min (document: seconds + missing questions) | Requester answers, operator types as said | Answers or a document | Interview: a one-page brief in seconds. Document: "What your document covers" |
| Brief | The brief in seconds by fixed rules; then the check for missing information, one AI model call in the background (a rehearsal's stand-in: under a minute; live: not measured yet), and its follow-ups, as long as the requester takes (D50, D56) | The app; operator runs the check; requester answers follow-ups | The information threshold met | A named person decides, once the gate passes |
| Decision | Same day or later | Operator records on the named approver's instruction | Approver, instructing Board member, outcome, conditions or reason | Approved → Draft (conditions carried); returned → Tell us with the reason |
| Draft | ~20 min, ~$6–7 (measured once, interview door; document doors scale with source size) | Assembler; operator starts it | A recorded go-ahead | Files, plus decisions still owed, each with an owner |
| Files | Now | Operator | — | Hand each file to its reader; optional shared copy |

**Brief stop by door.** Interview and one-page doors show `brief_from()` (q1, q2, q4) and the
exact W0 packet from `interview.packet()`. Document doors show the ingest result — coverage
of the 24 sections, gaps, flagged lines. Combined doors show both when q1, q2 and q4 were
asked.

**"What the full draft will need"** (brief item 3c), each row tied to what was said:
facts — "Because you mentioned decisions about people, Legal and the DPO review first"
(`screen_t6`, which reads q1, q3, q5, q6), "Two documents: disagreements are kept side by
side", "You answered 'I don't know' to 3 questions: the draft marks them open"; conditionals —
"If the Risk Officer finds any of the seven triggers, the draft is Full form: more depth and
named owners", personal data → privacy screening, each place it runs → one compliance row,
talks to clients or acts → a reliability target; names always needed (sponsor, Eval Owner,
Legal contact, vendor services) shown `[open]`, never filled by the app.

**Explainer** ("What is a PRD?", a side panel from anywhere): the four questions — who owns
it, what must it never do, how will we know it's right, who said yes — and "you write none of
it". Counts (ten questions, 15 reader questions, nine checks, 13 intake checks) come live
from the code via `facts`.

## Architecture

```
React renderer (sandboxed, app:// + strict CSP)
   │ window.prdStudio  (CommonJS preload, contextBridge, allowlisted methods/events)
Electron main — dialogs, save/print, PDF, Word, single-instance lock
   │ NDJSON over stdin/stdout (no port); logs on stderr
Python sidecar apps/prd-studio/service/main.py  (/usr/bin/python3, stdlib + yaml; 3.9 and 3.12)
   ├─ loads interview.py, ingest.py via importlib.util.spec_from_file_location under
   │    namespaced names; PYTHONDONTWRITEBYTECODE=1 (no .pyc into skills/)
   ├─ adapter.check(text) composes DK, JUDGMENT_RX + REFUSAL, screen_t6, INJECTION_RX
   ├─ ingest preview = ingest.py as a subprocess into <session>/preview/, read ingest_report.json
   ├─ registrar.py (instruct, verify, show) for the Decision stop; GATE instruction
   │    {instruction_id, instructor_id, instructor_role "AI Governance Board", record_type GATE,
   │    product_id = slug, payload {gate, outcome, date, conditions?, packet_sha256?}}
   ├─ SQLite store + session folders
   └─ spawns orchestrator.py run … --dry-run (never --repo); reads state.json + ledger
```

**Reuse, do not copy:** `interview.py` (`SCRIPT`, `ART50`, `REFUSAL`, `DK`, `JUDGMENT_RX`,
`screen_t6`, `packet`, `brief_from`; a test asserts `adapter.SCRIPT is interview.SCRIPT`),
`ingest.py`, `reader_test.QUESTIONS`, `views.py` outputs as-is, `gates.py` check names,
`registrar.py`. Port the `ROWS`/`PLAIN` tables of `~/work/Demo_2026-10-09/watch_board.py`
into `progress.py` (data, not ANSI). Port `workflow/md2docx.js` into `electron/main/docx.ts`
with title/author/footer parameters, **no `updateFields`** (it makes Word prompt on open),
links as text, no images, Arial and colours.

**Bridge contract** (`apps/prd-studio/shared/bridge.ts`, the sync point between streams):
`app.preflight/facts`, `settings.get/set/pick`, `interview.script/check`,
`sessions.create/list/get/events/delete/saveAnswer/addSources/preview`,
`decision.preview/record/receipt`, `runs.start/stop/status`, `files.list/read`,
`exports.save/share`; events `run.progress | run.ended | sidecar.down`. The renderer never
supplies a path; main owns dialogs; the sidecar `realpath`-checks paths against the session root.

**Run control.**
- `Popen([py, orchestrator.py, 'run', '--request', …, '--workflow', <repo>/workflow/workflow.yaml,
  '--runs-dir', <session>/runs/attempt-N, '--runner', 'claude-code', '--models', M, '--door', D,
  '--cost-ceiling', N, '--dry-run'], stdin=DEVNULL, stdout/stderr → attempt-N/orchestrator.log,
  start_new_session=True)` — all arguments absolute (the orchestrator finds its own files from
  its location). Environment: absolute `PATH` incl. `~/.local/bin` and `/opt/homebrew/bin`,
  `HOME`, `HARNESS_TRACE_ID`, `HARNESS_UNATTENDED=1`, `ASM_CLAUDE_BIN`,
  `PYTHONDONTWRITEBYTECODE=1`; same absolute interpreter as the sidecar (PyYAML is in the user
  site-packages, so no `-I`/`-s`).
- `caffeinate -i -w <pid>` alongside, so sleep can't stop a run even if the app quits.
- Progress: poll `state.json` every 1.5 s, retry on a half-written file and keep the last good
  state; tail `harness-actions.jsonl` by byte offset up to the last newline. One run folder per
  `attempt-N`, so it is found without parsing stdout.
- Stop: `killpg` SIGTERM then SIGKILL after 10 s; the app writes the stop to its own event
  table (the orchestrator writes no `run_stopped` or summary after a kill).
- Watchdog: 20 min without a ledger line or 60 min total. One run at a time (ASM S5.5):
  single-instance lock + `flock` + DB check. On restart: reattach if the PID is ours and alive,
  else classify from `state.json`; an interrupted run restarts as a new attempt.
- "PUSHED" without `--repo` is shown as "Complete — nothing submitted".

**Rehearsal.** `service/rehearsal/claude_replay.py` (executable, one path in
`ASM_CLAUDE_BIN`) answers stage, repair and reader calls (a call with no `-p` value is the
reader) from a fixture, printing the one JSON line `parse_claude_json` reads. Scenarios:
pass, gates-fail, stage-missing, slow. `models.rehearsal.yaml` pins every stage to
`rehearsal-replay`. Fixture built at no cost from `sets/Registrar` (it passes all nine gates
today) by a generator that rewrites the `REG_` prefix in file names **and** link targets,
writes the index and the full M folder (`specs/**/spec.md`, `das.yaml`) at W3, and adds an
authored, tagged W0 packet for document doors. Proven with `gates.py` against all three
requester fixtures. Exports watermarked `REHEARSAL_`; sharing disabled. Never the Meridian run
(it holds a VP's answers).

## Storage and the session record

`~/Library/Application Support/PRD Studio/` (0700): `prd-studio.db` (WAL), `run.lock`,
`logs/`, `sessions/<sid>/{inputs/, preview/, interview/, runs/attempt-N/, exports/}`.

Tables: `sessions` (id, trace_id, product, status, door, retention_until, purged_at);
`session_events` (seq, ts, kind, actor_role, payload_json, prev_hash, hash — UPDATE/DELETE
triggers abort; no personal data, e.g. `answer_recorded {qid, chars, flags}`,
`decision_recorded {outcome, record_id}`); `personal` (requester, operator, approver names;
transcript: question, answer verbatim, mode, flags); `runs` (attempt, mode, pid, pgid,
status, stop_reason, tokens, cost_usd, ceiling, models_sha256); `files` (sha256, `personal`,
`shareable`); `shared_copies`; `settings`; `schema_version`.

**Delete** purges the session folder, the personal rows, **Claude Code's own per-folder
session transcripts** for each attempt (under `~/.claude/projects/`, path checked against
the installed `claude` version), and the reader test's temp folders; then appends a
`session_purged` tombstone so the chain stays whole. Retention defaults to "until deleted"
while OQ-10 is open. Honest limit, stated in the app: a single-user desktop cannot enforce
"reviewers only"; FileVault protects the disk.

**Shared copy** (D8, D14): on click, after a complete live run, to
`<shared>/PRD Studio/<slug>/<run-id>/` via `.partial` then rename, never overwriting, with
`MANIFEST.json`. Allowlist: `set/**`, `views/*.md`, `gate_report.json`, `reader_test.json`,
`reader_answers.md`, `run_summary.md`, both ledgers, PDFs and Word files made from these. The
dialog warns that the W0 packet quotes interview answers and that ledgers and the gate report
contain file paths with the Mac username. R-22 (location) and OQ-10 (retention) are open.

## Entry points (brief item 2)

| Door | What you'll need (shown first) | Becomes |
|---|---|---|
| One question at a time | The person with the idea; ~5 min | `request.yaml {product, requester, language, answers}`, `--door interview` |
| All on one page (intake form) | Same ten questions; blanks become "I don't know" | same |
| Start from a document | .md now; .docx once `python-docx` is installed; .pdf once `pdftotext` is (preflight says which) | copied to `inputs/NN_<stem>`, sha256 recorded, `--door spec` |
| Document + missing questions | A document, then only the scripted questions for uncovered sections (q6 always) | document + `requester_interview_answers.md` as a second source, `--door spec` |

The AI notice (`ART50`) comes first, exactly, not dismissible. `check()` shows the fixed
REFUSAL live for judgment requests, the Legal/DPO notice for T6, and marks instruction-like
text neutrally ("Worded like an instruction; kept as written for a person to review" — a
requester's "must never override…" can match). The two interview modes are two views of the
same answers. The answers file's headings are chosen to hit ingest's `STANDARD_SECTIONS`
keys (e.g. "Out of scope — what it must never do (q4)" → H9), with a unit test; the
section → question map is marked `[draft]` for David to confirm.

## Design system (full record: `design/PRD_Studio/PRD_Studio_Design_Record_v0.1.md`)

**Audience.** Two people, one screen: the question is the largest type (28→36px), readable
from 1.5 m; Sharing mode body 18px with Details hidden, Working mode 16px. P3 line owners
and P4 approvers get files, not the app — Files is a directory board grouped by reader.
Always "drafted as", never "is"; never a judgment of the idea.

**Tokens** (Tailwind v4 `@theme`; contrast computed):
`ink #2A2C2C` body · `ink-quiet #545859` captions/H3 · `anchor #1D1740` headings, route
line, rails, dark bands · `action #E4002B` one primary button per screen and the "You are
here" dot (white bold ≥16px) · `link #0093AD` underlines, focus ring, selected borders —
never small text; link text is `anchor` with a `link` underline · `success #007C58` ·
`attention #F1B434` fills/icons only, `ink` on top · `alert #8E1000` error text and fail ·
surfaces `#FFFFFF / #EAEBEB / #E0F2F5 / #BFE4EB`, tints `#E0EFEB / #FCECCC / #F1E2E0` ·
`rule #D4D5D6`, `rule-strong #7F8283`. Tints never for text.
Type: `--default-font-family` and `--font-brand` = `Arial, sans-serif` (no Helvetica
fallback); scale caption 14/20, ui 16/24, body 16→18, h3 21 regular grey, h2 24 indigo,
h1 28→36 bold indigo, question 28→36 regular, display 36→48 (Start only); prose ≤66
characters; tabular numerals for time and cost; sentence case, no all-caps labels.
Spacing 4px base (4…96). Radius hierarchy: 0 bands/tables/panels, 2px buttons/inputs, 6px
menus and the phone route sheet, full only for stops and dots. Shadows cleared in `@theme`
(`--shadow-*: initial; --inset-shadow-*: initial; --drop-shadow-*: initial`). Focus ring 2px
`link` + 2px offset everywhere. Breakpoints reset to 480 / 768 / 1080 / 1360 / 1680.

**The one bold element — the route line.** A 6px Indigo transit line with timetable times;
done stops filled with a check, current stop a Red dot, upcoming `rule-strong` rings. Phone:
a 4px strip map with six 12px dots, "Stop 2 of 6: Tell us", and a Route button opening a
vertical sheet — never a horizontal scroll. The Draft stop branches into a sub-line of stages
with real elapsed times (no fake percentage). Motion: the route draws itself once on Start
(~0.9 s); otherwise only motion that answers an action; reduced motion shows it drawn.

**Components without the card kit.** "After this" band (Blue-12, 4px Indigo rail, square);
AI notice band (`Bot`); refusal in the Assembler's voice (`Hand`), not an error; Legal/DPO
band (Yellow-25, `Scale`); provenance as "ink and pencil" — solid `link` underline for
from-source, dotted for draft, tooltip "From your answer to question 4" / "Drafted. The AI
Risk Officer confirms", raw `[SRC §x]`/`[draft]` in the margin under Details; checks as a
ruled table ("Must pass" / "Advisory", icon + word); decision form with three equal radio
options, no default, no colour; sessions as a ruled table with a mini route per row; errors
as a Dark Red-12 band saying what happened and how to fix it; inline status under the
button, announced to screen readers, no toasts. Buttons: primary Red fill ≥44px, secondary
1px Indigo outline, tertiary underlined text; no arrows. Icons (Lucide): stops `DoorOpen,
MessageSquareText, FileText, UserCheck, PenLine, FolderOpen`; doors `MessageSquareText,
ClipboardList, FileUp`; checks `CircleCheck, CircleX, CircleAlert, CircleDashed, CircleDot,
CircleStop` (stopped, neutral: D46); also `Clock, Coins, Quote, PencilLine, TriangleAlert, Paperclip, Download,
FolderInput, Lock, Stamp, CircleHelp, History, Settings, ChevronLeft`.

**Copy.** Verbs carried through: "Make the brief" → "Brief made in 2 seconds"; "Read
document" → "Document read: covers 15 of 24 sections"; "Record decision" → "Decision recorded
by the Registrar"; "Start the full draft" → "Full draft started"; "Save all files" → "Saved
to Downloads"; "Copy to shared folder" → "Copied to shared folder". Errors say what happened
and the fix, e.g. "This file is a .pptx. PRD Studio reads .md, .docx and .pdf. Save it as a
PDF, then add it again."

## Governance records (written, not blocking — D20)

1. **EX-03, approved by David 2026-09-30** — `standards/records/EX-03_PRD_Studio_Node_Toolchain.md`
   in EX-02's (a)–(f) format; ≤90-day expiry; additions logged in it. Covers Node.js LTS
   **≥22.12**, `python-docx` locally, and exact-pinned npm packages (starting pins from the
   review, confirmed with `npm ls` at install):
   runtime `react`, `react-dom`, `lucide-react`, `react-markdown`, `remark-gfm`, `docx@9`;
   dev `electron`, `electron-vite@5.0.0`, `vite@7.3.x`, `@vitejs/plugin-react@5.1.x`,
   `tailwindcss@4`, `@tailwindcss/vite@4.3.x`, `typescript`, `@types/react`,
   `@types/react-dom`, `@types/node`, `vitest`, `jsdom`, `@testing-library/react`,
   `@testing-library/dom`, `@testing-library/user-event`. No npm zip (Python `zipfile`), no
   native Node modules; the build tools' prebuilt binaries (esbuild, rollup, oxide,
   lightningcss) are checked by `npm ci && npm run build` on Ubuntu in CI. Packaging
   (`electron-builder`, fuses, signing) deferred.
2. **Spec delta** — `sets/Assembler/ASM_M/changes/add-prd-studio-surface/` records the new
   intake surface and shared-folder destination against H5/H6, S1.1, S3.1b/S3.6, S4, S5,
   R-22, ISO-03; must pass the CI gates on `sets/*/`.
3. **EX-02** — the app never pushes; correct its stale "The Assembler has not yet called a model".
4. **Working practice** — small reviewable commits (lockfile and generated fixtures in their
   own commits, generator command in the message); branch `<kind>/<short-name>`; explicit
   staging; existing tests untouched; David pushes and merges.

## Build sequence (brief item 10)

- **P0 records (now, docs only):** decision log → design record (tokens, screens, wireframes
  at phone/tablet/desktop, copy deck, alternatives) → build plan (this plan) → EX-03 → spec
  delta → `design/README.md` and repo `README.md` rows → `.gitignore` (`node_modules/`,
  `out/`, `dist/`) → feedback memory (David approves exceptions; harness rules not in force).
- **Stream A — Python sidecar (no installs needed):** protocol → store + schema → sessions +
  personal table → interview adapter + `check()` → doors + ingest preview + answers file →
  replay stub + fixture generator → runs/lock/stop/watchdog/caffeinate → progress →
  recovery → decision (Registrar) → exports/share/delete purge → facts/preflight → tests.
- **Stream B — Electron shell (once Node is installed):** scaffold + lockfile →
  `shared/bridge.ts` → sidecar client (NDJSON framing, crash → `sidecar.down`) →
  window/security (sandbox, contextIsolation, CSP, navigation and window.open blocked,
  permissions denied) → IPC allowlist + dialogs → CommonJS preload → mock bridge + fixtures
  → vitest.
- **Stream C — screens (against the mock, after B's contract + mock):** shell + route line →
  explainer → Start/door choice → one-at-a-time → one page → document/combined → brief +
  "what the full draft will need" → decision → draft progress/stop → files + safe viewer →
  export/share → sessions + record + delete → settings (operator, Registrar store, shared
  folder, models file, ceiling, Sharing/Working).
- **P4:** PDF (`printToPDF` of the sanitised print route) → Word port → `prd-studio-ci.yml`
  (Python 3.9/3.12; Node on Ubuntu) → app README.
- **Subagents:** A and C run in parallel in git worktrees on their own branches; I integrate.
  Three adversarial reviewers at each checkpoint (store, runs, decision, exports, bridge,
  security, viewer, CI): **functional** (every door end to end in rehearsal against brief
  items 1–5), **dependency** (pins vs EX-03, `npm ls` clean, stdlib + yaml imports, no
  listener, no `--repo`, no writes to `skills/ specs/ sets/`, preload CJS), **governance**
  (ART50 exact and first, ten questions, no judgment copy, "drafted as", provenance visible,
  share allowlist, no personal data in events). Findings fixed or logged before moving on.
  This fan-out spends tokens; the one live run at the end costs ~$7.

## Subtasks split off (agent gaps — separate change requests)

T1 boundaries block empty: `stage_runner.py:91` reads `ASM_M/AGENTS.md` beside the stale set
copy, so canonical runs send no boundaries (safety). · T2 combined door native
(`orchestrator.py:80` ignores `answers` when `sources` exist; `context`, `stack_column`
unread). · T3 interview injection flagging and Markdown escaping. · T4 cancel/timeout/safe
resume. · T5 "PUSHED" when nothing pushed; run id printed only at the end. · T6 view
failures ignored; views misread the live hub. · T7 cost ceiling in tokens, checked only
between stages. · T8 gates can pass with `checked=0`; interview answers with IDs or claim
words can fail `id_audit`/`claims_audit`. · T9 portable house-style Word export. · T10
Registrar sign-in (SEC-01). · T11 stale `sets/Assembler/skills/assembler` copy. · T12 English
only (R-23). · T13 reader-test temp folders never removed (`reader_test.py:100`). · T14
the 24-section list is local to `ingest.main()` — expose it.

## Verification

- Python: `python3 -m unittest discover apps/prd-studio/service/tests` (3.9 here, 3.12 in CI):
  store chain and triggers, adapter identity, `check()` cases, answers-file headings map to
  H-sections, argv has no `--repo` and stdin is DEVNULL, lock, stop, watchdog, half-written
  `state.json`, ledger tail, recovery, Registrar record and refusal, share allowlist, delete
  purge list, import scan.
- Rehearsal door smokes through the protocol: guided, one page, document
  (`synthetic-trap-source.md`), combined → brief → decision → run → files → zip → share to a
  temp folder; gates-fail ends STOPPED with the plain reason; fixtures pass `gates.py`.
- Existing suites unchanged and green: `bash skills/assembler/tests/run_all.sh`,
  `python3 registrar/tests/test_registrar_adversarial.py`, gates on every `sets/*/`,
  concordance lint.
- UI: `npm ls && npm run typecheck && npm test && npm run build`; `npm run dev:web`
  screenshots at 375, 820, 1440 and 1680 wide; keyboard-only walk; reduced motion; contrast
  spot checks; XSS fixtures render inert; a test asserts `webPreferences`, the CSP and that
  `window.prdStudio` exists in the packaged preload.
- One live run (~$7, David's click) on `fixtures/requesters/complete.yaml`: compare time,
  cost and gate results with the 27 Sep run; confirm `pgrep -g` finds no stray child after
  a stop test.
- Each completion report carries the evidence ledger (what ran, output, what wasn't tested).

## Risks

Spend (rehearsal default, confirmation, ceiling) · Finder-launched PATH, `claude` login,
user-site PyYAML (preflight, absolute paths) · runs under Application Support no longer pick
up `work/CLAUDE.md` as the 27 Sep runs did — the first live run is the comparison point ·
process-group kill may miss a child · personal or source data reaching SharePoint (allowlist,
warnings) · untrusted Markdown in a privileged app (sandbox, CSP, no HTML) · drift in
`state.json`/ledger formats (contract tests; CI path filter on `skills/assembler/scripts/**`)
· npm peer ranges move (exact pins, `npm ls` in CI) · Node not yet installed delays B and C.

---

**Note, 2026-10-03 (appended; the plan above is unchanged).** T1 is fixed by the Assembler's change `boundaries-path`
(`sets/Assembler/ASM_M/changes/boundaries-path/proposal.md`, PR #35): the stage runner reads
`sets/Assembler/ASM_M/AGENTS.md` from the repository root, every stage and repair bundle opens with its text and a block
saying how it applies in a run, a model-backed runner refuses without it, and PRD Studio's packaged mirror carries it.
Every run before the change, the 27 September live run included, drafted with an empty boundaries block.
