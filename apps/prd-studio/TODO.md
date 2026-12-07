# PRD Studio — TODO

Work still to do on PRD Studio, functional and documentation. PRD Studio is a proof of concept for demonstration (decision D27); items marked **before expansion** are needed before it is used beyond demonstrations.

How to use this list: add an item where it fits, with an owner. When an item is decided rather than built, record the decision in the [decision log](../../design/PRD_Studio/PRD_Studio_Decision_Log_v0.1.md) and link it here. Delete an item once its pull request is merged.

Owners: **David** = David Reed (AI Product Owner); **Claude** = can be done in a Claude Code session; named roles as the decision log uses them.

## At a glance (2026-10-03)

The items below, grouped by when they matter. Each is described in full in its section further down.

- **Before the first live run:** nothing. T1, the boundaries block, is fixed (change `boundaries-path`).
- **Needs live runs:** a time baseline from live runs (a third at medium; the first live run from PRD Studio, 3 October, was the second, D58), and calibrating the check's follow-ups (Runs and records).
- **For later (documentation and demonstration):**
  - The machine spec folder's Markdown files, one by one in the viewer; a rehearsal draft that can be stopped (D60).
  - Rehearsal walkthrough; screenshots in the README.
  - A sample spec for a demo run-through; a packaged demo video; documentation built into the app.
- **For later (David's decisions or checks):**
  - Code signing; updates.
  - Try the installers on real machines, and a check on a real PC.
  - Confirm the `[draft]` maps; ratify EX-03 alongside EX-02.
- **Before expansion:**
  - Registrar sign-in (T10); retention and the shared folder (DPO); approver names in the Registrar record.
  - Reconcile cost; Claude Code's own effort, read in full; an owner-only folder on Windows.
  - Calibrate the check's follow-ups.
- **Agent-side fixes:** T2–T15 and the low items from the information threshold's reviews (Agent-side fixes).
- **Optional:** a true speech-to-text engine; scanned PDFs (OCR); sections in a PDF; a smaller runtime; "This Mac" in messages; time and cost at the other efforts.
- **On a date:** lift the advisory exception by 2027-01-01.

---

## Functional

### Getting PRD Studio to other people

- [ ] **Code signing** (David, with IT). Installers are unsigned for now (D35). Get an Apple Developer ID (for signing and notarization) and a Windows code-signing certificate; the firm may already hold certificates. Then add signing to the packaging.
- [ ] **Try the installers on real machines** (David). CI runs the Intel `.dmg` only under Rosetta and the Windows installer only on Windows Server. On an Intel Mac, a Mac without the developer tools (no `/usr/bin/python3`), and a Windows 10 or 11 PC: install, get past the first-launch warning as the README says (and confirm its wording: on 2026-10-01 a quarantined copy opened on the developer Mac without any dialog, although Gatekeeper's own assessment rejected it), run a rehearsal and open Settings (it should show PRD Studio's own models file). Note whether macOS asks for the Keychain ("PRD Studio Safe Storage", from cookie encryption), especially after installing a newer build over an older one.
- [ ] **Lift the advisory exception** (Claude; by 2027-01-01). CI excepts GHSA-ch52-4w7c-c8xp (`http-cache-semantics`, reached only through electron-builder) until then (EX-03 (f), 2026-10-03; `scripts/audit.mjs`). When a patched version ships, or electron-builder drops the chain, update and remove the exception; if neither has happened by the date, CI fails and David decides whether to renew it.
- [ ] **Updates** (David decides). There is no auto-update: a new version is a new download. Decide whether that is enough for demonstrations.
- [ ] **A smaller runtime** (Claude, optional). The bundled Python is about 100 MB unpacked on a Mac (lxml's universal wheel is 20 MB; Tcl/Tk, IDLE, `ensurepip` and the headers are not needed). Trim it in `fetch_python.mjs` if the download size matters.

### Demonstration and help

- [ ] **The machine spec folder's Markdown files, one by one in the viewer** (Claude; from the acceptance test of 0.2.0, D60). The folder opens as the list of its files (in the live draft of 4 October, ten Markdown files: `AGENTS.md`, `README.md` and eight `specs/…/spec.md`) and saves as one `.zip`, so their text cannot be read or checked inside PRD Studio. Opening them needs `files.read` to take a file inside a catalogued folder (checked to be one of the folder's own files, as `safe_files` does), the listing shown as buttons, and Save for one file; it widens the sidecar's read surface, so it is its own change, with its tests.
- [ ] **A rehearsal draft that can be stopped** (David decides; from the acceptance test of 0.2.0, D60). A rehearsal's full draft replays in about a second ("Full draft finished in under a second"), so Stop the draft, then Stop the draft now, cannot really be practised: the stopped-draft screens are first seen in a live draft, which costs money. An option for a slower rehearsal (for example, the replay paced over a minute) would let a presenter practise stopping; it changes the rehearsal's promise of "under a minute", so it is David's call.

- [ ] **A sample spec for a demo run-through** (Claude drafts, David approves). A fictional product spec, with no client or personal data, for showing the "Start from a document" door. Provide it as Markdown, Word and a text PDF. It should cover most of the 24 sections, leave a few gaps on purpose so the missing questions appear, and come with a short script of what each screen will show. Keep it with the app's fixtures. Add a test that the coverage preview gives the expected result, so a demo never surprises the presenter.
- [ ] **A packaged demo video** (David decides when; Claude can script and record). Make it once the features are complete. It walks through a PRD from start to files, and also explains how PRDs are used: who reads each file, what the decision and the quality checks are for, and what happens after the draft. Ship it with the installers, and keep the script in the repo so the video can be remade when screens change.
- [ ] **Documentation built into the app** (Claude). Help inside PRD Studio, growing from the "What is a PRD?" panel and the explainer page `docs/why-write-a-prd.html` (written 2026-10-04; open it from the panel): each stop explained, a glossary from the concordance, and links to the other specs (the Agentic PRD Standard, CRISP-AG, SDD, the Harness Specification and the Workflow). Decide whether the links open the copies bundled with the app or the repository. Either way they open outside the app window, which blocks navigation (D10), so they need a deliberate "open in browser" path in main.

### Windows support

Built (merged; see the README and the service README) and checked by the `sidecar-windows` and `app-windows` CI jobs on Windows Server, GitHub's runner — not yet a real PC. The agents' code uses no Mac-only modules; one agent-side difference showed up (T15 below).

- [ ] **A check on a real PC** (David). Install, run a rehearsal, then a live draft, following the guide. Look especially at what CI cannot: no console window flashes, at start or during a run; Windows Security or SmartScreen lets `claude_replay.exe` run; the PC does not sleep during a long draft (`powercfg /requests` lists python.exe); quitting during a run with "Keep it running" and opening again reattaches; Stop leaves no `python.exe` or `claude.exe` behind (Task Manager); a live draft finds `claude.exe` (Claude Code on Windows also needs Git for Windows); deleting a live session removes its `C--Users-…` folders under `%USERPROFILE%\.claude\projects`; a user name with a space or an accent; a session with accented answers saved as Word and PDF.
- [ ] **"This Mac" in messages** (Claude). Some messages and the Draft screen say "this Mac" or "the Mac"; on Windows they should say "this PC".
- [ ] **An owner-only folder on Windows** (Claude, before expansion). PRD Studio's folder counts as private there because it is inside the user's profile (`oscompat.is_private`); it sets no ACL of its own. Give the data root an explicit owner-only ACL, and decide whether it belongs in `%LOCALAPPDATA%` rather than the roaming `%APPDATA%`.

### Speech

- [ ] **A true speech-to-text engine for the ten questions** (Claude builds; David decides the service). Today the screens point to the computer's own dictation, as an alternative to typing (D40). The engine would add a record button on each question, words appearing as they are spoken, editable by the operator before the usual checks, with no audio kept. Choose one:
  - **Azure AI Speech:** fits the firm's Microsoft estate, audio stays in a chosen region, and custom phrase lists teach it property terms.
  - **Another cloud service:** OpenAI transcription, Deepgram or AssemblyAI.
  - **On-device Whisper (whisper.cpp):** nothing leaves the computer, but the installers grow 1–2 GB.

  What it takes:
  - microphone permission (microphone only), and the Mac and Windows permission prompts;
  - the speech client in Electron's main process, so the screens stay sandboxed;
  - sign-in through Entra, or a key in the OS keychain, never in the repo;
  - a notice and the requester's consent;
  - recorded-audio test fixtures and a stand-in service in CI;
  - an accuracy measurement on a sample interview.

  Approvals: a vendor-register entry, the DPO (a voice is personal data, and the CRE rules treat biometric-like data as off by default), EX-03 for the SDK, and a change to D10's "no network". Effort: moderate engineering for a cloud service (about one to two builder passes), large for on-device. Running cost is about $1 per audio hour at list price for Azure; check it against the firm's agreement.

### Runs and records

- [ ] **Calibrate the check's follow-ups** (AI Product Owner, before expansion). No measure exists of how well its follow-up questions match what people would ask (Standard S2.4 would need one before it gated anything). Today it gates only through its follow-ups, which a person settles.
- [ ] **A follow-up's answer and the decisions-about-people screen** (David decides). The T6 screen reads the ten answers only; a follow-up's answer that mentions such a decision gets a note to change question 6's answer, and changes nothing itself.
- [ ] **A time baseline from live runs** (Claude; David's point, 2026-10-02). There is no reliable time baseline yet: "about 20–22 minutes" at medium is two measured runs (27 September and 3 October, the interview door, medium; D58). Each live run's stage times are already recorded, in its ledger (`harness-actions.jsonl`, a line as each stage starts and ends) and its cost ledger (`cost-ledger.jsonl`). Once there are at least three live runs at an effort level, show their typical time (the median) in place of "measured twice"; until then keep the table's words. David chose, 2026-10-02: from this computer's own live runs, read from its sessions (D49). Not built yet. When it is, it reads the runs of every session on this computer, keeps the table in `service/effort.py` as the fallback, and needs a rule for whether a document-door run counts (the table is measured on the interview door, D41).
- [ ] **Time and cost at the other efforts** (David decides whether it matters). Only medium is measured; xhigh is estimated from the 1 October run, which the watchdog stopped in W3; low, high and max say "not measured yet" (D41).
- [ ] **Claude Code's own effort, read in full** (Claude, before expansion). When a models file pins no effort, PRD Studio names the setting from `CLAUDE_CODE_EFFORT_LEVEL` in its own environment, else the user's `settings.json` (D41). Not read yet: the top-level `effortLevel` treated as a legacy key, `maxEffortLevel`, an organisation's caps on effort, model aliases (a `modelSettings` entry under an alias rather than the model id), and managed `managed-settings.json`, which can override the user's file. Until then such a run is not pinned and gets at least the watchdog's "not known" limits (D42).
- [ ] **Reconcile cost** (Claude, before expansion). The cost shown is a list-price estimate from token counts. Reconcile it against the account's real usage (HRN-12).
- [ ] **Scanned PDFs (OCR)** (David decides; later, optional). A scan has no text, so it is refused with "save it as Word or Markdown, or run it through OCR" (D39). Reading scans would need an OCR engine (Tesseract, or the operating system's own: Vision on a Mac, Windows.Media.Ocr) and an EX-03 entry first.
- [ ] **Sections in a PDF** (Claude, optional). ingest maps only Markdown `#` headings, and a PDF's text seldom has them, so a PDF usually shows few sections covered (D39). PRD Studio could mark headings in the text copy from the PDF's outline (its bookmarks); it would be PRD Studio's reading of the PDF, so it needs David's decision first.
- [ ] **Registrar sign-in, T10** (before expansion). Identities are recorded as typed. SEC-01 wants a signed-in identity on every instruction.
- [ ] **Retention and the shared folder** (DPO). How long transcripts are kept (OQ-10), and where the shared copy goes (R-22).
- [ ] **Approver names in the Registrar record** (architecture review board, D28).

### Agent-side fixes (separate change requests, not in PRD Studio)

- [ ] **T2:** the combined door isn't native to the orchestrator. PRD Studio passes the answers as a second source (D15), and since change `sufficiency-threshold` in `answers` too, which the orchestrator's information threshold reads (D50).
- [ ] **T3:** the interview inlines answers unescaped (`interview.py:48`). That is why PRD Studio refuses `#` and `|` in some answers (D29).
- [ ] **T4–T14:** listed in the build plan. They cover cancel and resume, "PUSHED" without a push, views, the token-only cost ceiling, gates that pass on nothing checked, Word export, Registrar sign-in, the stale set copy, English only, reader-test temp folders, and the section list inside `ingest.main()`.
- [ ] **W0 packet: a non-Latin full stop** (Assembler, low). `interview.py` `sentence()` adds "." after an answer that already ends with a stop of another script (。？！।), because `ENDS_SENTENCE` knows only Latin stops, so such an answer ends with two.
- [ ] **W0 packet: `clip()` and trailing whitespace** (Assembler, low). `clip()` measures an answer with its trailing whitespace, so a hand-written request YAML whose answer ends with a newline can be cut with "…" and lose its last word. PRD Studio strips answers before it saves them, so the app is not affected.
- [ ] **The check: q6 wording is strict** (Assembler, low; change `sufficiency-threshold`). Question 6 needs a plain yes or no first, so "Absolutely not", "Definitely yes", "Negative", "It does not" and "Does not apply" read as "I don't know" and hold the brief. Accept emphatic and negated forms of yes and no.
- [ ] **The check: the T6 line on the combined door** (Assembler, low). With `answers_source` set, the T6 screen line never reaches the drafting stages (`sufficiency.py` returns no answers file then); the words reach them through `followups.md`, and the Brief and intake record route to Legal and the DPO. Give the stages the T6 line on every door.
- [ ] **The Assembler suites' deny guard can be bypassed** (Assembler, low). `_common.py` uses `setdefault`, so an `ASM_CLAUDE_BIN` already set in the environment skips the guard and its check. Always point it at the deny stub unless a suite names its own.
- [ ] **A Terminal run with `--repo` pushes the requester's words** (Assembler, note). `push_branch.py` pushes the whole run folder, `requester_answers.md` and `followups.md` included. `request.yaml` already carried the same words before, so nothing new is exposed, but "never shared" holds for PRD Studio's copies only. Decide whether a push should leave them out.
- [ ] **T15:** on Windows the agents' code writes its text files with CRLF line ends: `open(..., 'w')` without `newline=''`, e.g. `interview.py:93` (the W0 packet draft), which the orchestrator copies into the set as `*_W0_Packet.md`. So on Windows that file's sha256 is not the `packet_sha256` PRD Studio records the decision on (it hashes the same text with LF). Found by `test_doors.RequestTest.test_interview_request_and_the_exact_w0_packet` (sha256 of the file ≠ `adapter.packet(...)['sha256']`), skipped on Windows only until this is fixed. The gates, the reader test and the views read CRLF correctly, so runs pass.

## Documentation

- [ ] **Rehearsal walkthrough** (Claude). A short guide to a no-cost demonstration, for the leadership audience.
- [ ] **Confirm the `[draft]` maps** (David):
  - which scripted question fills which Standard section (design record §4; since change `sufficiency-threshold` the Assembler's `sufficiency.SECTION_QUESTIONS`, which PRD Studio reads, D54);
  - the four leader-question grouping of the 24 sections (`src/screens/intake/coverage.ts`);
  - the plain names of the nine checks (`service/files.py`);
  - question 3's combined-door heading, which lands on S1.4 (D32).
- [ ] **Update the Assembler's set** after the first live run, per the `add-prd-studio-surface` spec delta (`sets/Assembler/ASM_M/changes/add-prd-studio-surface/tasks.md`).
- [ ] **Ratify EX-03 alongside EX-02** (interim Board), as EX-03's status line says.
- [ ] **Screenshots in the README** (Claude). Add a few of the real app, so readers see the route line and the Files screen without running it.
