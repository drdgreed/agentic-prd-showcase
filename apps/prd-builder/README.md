# `apps/prd-builder/` — PRD Builder

**A desktop app for making an Agentic PRD with the two agents in this repository. A product owner runs it, usually with the person who has the idea beside them. The app asks the Assembler's ten questions or reads an existing document, checks that there is enough information to go on, has a named person's decision recorded by the Registrar, runs the Assembler for the full draft, and hands out the files.**

PRD Builder is a copy of PRD Studio 0.3.0 ([`../prd-studio/`](../prd-studio/)) for people who only want to build a PRD and its documents. It does what PRD Studio does, apart from the differences of substance David decided (B20, B27, B31, B35; the design record lists them); its screens differ. Like PRD Studio it is a **proof of concept** (decision D27) until the architecture review board decides otherwise. Its own decisions (B1 onwards) and design differences are in [`../../design/PRD_Builder/`](../../design/PRD_Builder/); PRD Studio's decisions, design and build plan, in [`../../design/PRD_Studio/`](../../design/PRD_Studio/), hold unless a B entry changes them. Its dependency exception is [EX-03](../../standards/records/EX-03_PRD_Studio_Node_Toolchain.md) with Amendment 1 (g). `scripts/parity_guard.py` holds it to PRD Studio (B5).

---

## What a session looks like

Seven steps on the route, Set up first (B7): **Set up → Start → Tell us → Brief → Decision → Draft → Files**.

| Step | What happens | Time |
|---|---|---|
| Set up | Your name and role, the shared folder, the models file, whether a live draft can run here, and the spending cap in dollars; PRD Builder opens here until you are named | A minute, once |
| Start | Who's here, the recording notice, and how the idea comes in: one question at a time, all ten on one page, or from a document | About a minute |
| Tell us | The ten scripted questions, opening with the Assembler's AI notice word for word; or the document, then only the questions it leaves open. The brief waits until the Assembler's information threshold is met | About 5 minutes |
| Brief | A one-page brief and the intake record, made by the Assembler's own fixed rules; then **Check for missing information**, one AI model call that only asks follow-up questions, each answered by the requester or dismissed with a reason | Under a minute, in a practice run or live (the check took about 15 seconds live, measured once on the interview door); then the follow-ups |
| Decision | Once the threshold is met, the check has run on the session as it is now and its follow-ups are settled: the operator types the named approver's decision; the app shows the exact record, then the Registrar seals it | A person decides |
| Draft | The Assembler's orchestrator drafts the full set, runs the nine checks and the reader test | Live: not yet measured at high effort, which PRD Builder pins; about 20–22 minutes from answers at medium (measured twice) and about twice as long from documents; under a minute as a practice run |
| Files | Every file grouped by who reads it; save as Markdown, PDF, Word or zip; copy finished files to a shared folder | Now |

**The information threshold and the check for missing information (D50).** The Assembler's own rules (`skills/assembler/scripts/sufficiency.py`, loaded by path, never copied) decide whether there is enough to go on: each of the ten questions covered, by an answer or by the document (question 6, on decisions about people, always by the requester), and none of the five core questions (1, 2, 4, 6, 7) "I don't know"; "N/A" or "TBD" counts as "I don't know". Below it, "Block until met": Tell us shows which questions block and why, in the Assembler's words, and "Answer question N". Then, on the Brief, the operator runs **Check for missing information**: the Assembler's review, one call to the models file's `review` model (`claude-sonnet-5-5` in PRD Builder's own file) against its rubric, which only asks follow-up questions and decides nothing. In a rehearsal the replay stub answers it, free; live, at medium effort, it took about 15 seconds and 4 cents, measured once on the interview door, 3 October (D58). It runs in the background, so leaving the Brief and coming back finds it still running, or its result; one runs at a time, and at most three on the same answers and documents. Each follow-up is answered by the requester ("I don't know" settles it) or dismissed by the operator with a one-line reason; one settled in an earlier check is never dropped. A check that fails is tried again, and after two failures in which a call was made the operator may go on only by recording why; one that could not start (no Claude Code, say) never counts toward that. The request carries the check for the Assembler, which drafts only on a recorded one (D55). Changing an answer or a document afterwards makes the check out of date, and the Decision stop waits for it to run again. Answers and reasons stay in the session's personal table; the session record keeps ids and counts. The follow-ups reach the intake record, the decision's fingerprint and the full draft (`followups.md`, which is never shared).

Answers can be spoken through the computer's own dictation instead of typed (the microphone key or Fn twice on a Mac, Windows + H on a PC); the operator reads the words back before going on (D40).

The app never judges the idea, never decides a tier, form or class, and says "drafted as…" rather than "is…". Every line the Assembler writes keeps its `[SRC …]`, `[draft]` or `[open]` tag.

A document can be Markdown (`.md`), Word (`.docx`) or a PDF with text in it. PRD Builder reads a PDF's text itself, with pypdf, keeps the PDF as it was added, and gives the Assembler that text as Markdown, page breaks marked (D39). A scanned PDF is only pictures of pages, with no text to read, so it is refused: save it as Word or Markdown, or run it through OCR, first. So is a protected (encrypted) PDF. The Assembler finds sections by their Markdown headings, which a PDF's text seldom has, so a PDF usually shows few sections covered and more questions to ask.

## Guides for the people you send it to

Two guides go out with the installers, in [`docs/`](docs/): [Read me first](docs/read-me-first.html) and [How to install PRD Builder](docs/how-to-install.html) (Mac and Windows, with troubleshooting, logs and uninstalling). They are for recipients without the repository: installer route only, no commands. Update them with each release. The other two, Why write a PRD? and Your first PRD, open inside the app's Help (B32; `src/help/guides/`).

## What a PRD is, and why it's worth the time

For requesters and product owners new to PRDs: Help, in the app, opens Why write a PRD? (`src/help/guides/why-write-a-prd.md`): what a PRD is, why it is valuable, the seven steps, and what each reader gets.

## Practice run and live

A **practice run** (the sidecar's word for it is still rehearsal, B2; its saved files are named and marked practice run, B27) is the default. A replay stub stands in for the `claude` command, so the real orchestrator, gates and reader test run on canned content in under a minute and nothing is charged. A practice run's files are watermarked, saved as `PRACTICE_RUN_…`, and never copied to the shared folder. The canned content is the Registrar's own PRD set, so the Files screen says once that these are example files about another agent, not about the idea; only the interview doors' intake record is made from the session's answers (D44).

A **live** draft calls a model. At high effort, which PRD Builder pins, its time and cost are not yet measured. At medium effort a draft from answers took about $6–7 and 20–22 minutes, measured twice on the interview door (27 September and 3 October), and a draft from documents can take about twice as long and cost $20 or more (one run at medium, which stopped before it finished). A live session also calls one before the decision, to check for missing information: about 15 seconds and 4 cents, measured once on the interview door (D52, D58). It needs every stage and the check pinned to a model, and the real `claude` command signed in. PRD Builder carries its own models file, which pins every stage to `claude-opus-5-5`, the demo's Gate-2 pin (D37), the check (`review`) to `claude-sonnet-5-5` (D50), and the effort to high (D41); a models file chosen in Set up → Models file replaces it, and **Use PRD Builder’s own** there goes back to it. Set up shows a chosen file, like every path on screen, with the home folder as `~` (`%USERPROFILE%` on Windows), whether named as the system gives it or by its real path, and on Windows a network home or the home drive's folder as `%HOMESHARE%` or `%HOMEDRIVE%%HOMEPATH%`, so no user name from it is shown; a path anywhere else is shown as it is (D44, D48). A file with no `effort:` line leaves it to Claude Code's own setting (`CLAUDE_CODE_EFFORT_LEVEL`, else its `settings.json`), and the screens say it is not pinned and how to pin it, naming that setting where they can read it; an effort Claude Code does not know, or an `effort:` line with no level, is refused, as the Assembler refuses it. The live confirmation, the Draft screen, the route's timetable, the Decision stop, Sessions and Set up show the effort or the time it takes (from `service/effort.py`). Start offers Live wherever a live draft can run, as Set up shows (one density, B3), and Draft asks for a second confirmation first. On Start the route's Draft time follows the choice, Rehearsal or Live, and a line under **Start the session** says which it is and what its draft takes (D44).

PRD Builder shows what a draft costs in US dollars at list price, in total and for each stage, and stops it once its cost reaches the **spending cap** in Set up, $10 to start (B54). Token counts are in the draft's Details panel only. A stage's dollars are Claude Code's own list-price figure from the run's ledger; only when the ledger has none are its tokens priced from `service/pricing.yaml`, and a model with no price there shows "cost unavailable".

PRD Builder stops a draft that looks stuck: when nothing at all has happened for its effort's idle limit, 20 minutes at medium (no stage wrote a file, a transcript or a line), or when it has run longer than its effort allows, an hour at medium and 90 minutes at high; an effort not pinned gets 30 and 150 minutes. A sleeping Mac counts toward neither (D42). A stopped draft keeps what it wrote, and every stop message says so. The Draft screen lists each file of the set by what happened to it: drafted but not checked, from the interview, cut off mid-stage, or checked and still with problems (D43). A stage stopped by you, by the watchdog or by an interruption carries the neutral Stopped mark; the Dark Red Failed mark is kept for a stage the Assembler stopped, such as checks that still fail after two self-repairs (D46). Every screen but Sessions has **Back to sessions** at its top left, and the route's stops lead back and forth between the stops already reached. Leaving Tell us saves what was typed; an answer over 20,000 characters, which cannot be saved, and a half-made decision, are kept for the session while PRD Builder is open (D47).

## What it never does

- It never passes `--repo` to the orchestrator and never pushes: results are files you save (EX-02 (e)4).
- It never writes `skills/`, `specs/` or `sets/`, and never the repository's `registry/`. Decisions go to the app's own Registrar store, only through `registrar.instruct`.
- It opens no network port. The screens talk to Electron over IPC, and Electron talks to its Python helper over standard input and output.
- It keeps answers and names out of the session's event record; they live in a separate table and go when the session is deleted. The approver's and instructor's names stay in the Registrar's record (D28).

## How it is built

```mermaid
flowchart LR
    R["Screens<br/><i>React, Tailwind, Lucide<br/>sandboxed, app://, strict CSP</i>"]
    M["Electron main<br/><i>dialogs, saving, PDF and Word,<br/>the adapter (adapt.ts)</i>"]
    S["Python sidecar<br/><i>service/: sessions, doors,<br/>decisions, runs, files</i>"]
    A["The agents, read-only<br/><i>interview.py, ingest.py,<br/>orchestrator.py, registrar.py</i>"]
    R -- "window.prdBuilder<br/>(shared/bridge.ts)" --> M
    M -- "JSON lines on stdin/stdout" --> S
    S -- "imports and subprocesses" --> A
```

| Folder | What it holds |
|---|---|
| [`shared/`](shared/) | `bridge.ts`, the contract between the screens and everything behind them; `needs.ts`, the words for "What the full draft will need" |
| [`src/`](src/) | The screens (`screens/`), the design parts (`components/`), the theme (`styles.css`, the palette as Tailwind tokens), and a mock of the bridge for the browser build (`bridge/`) |
| [`electron/`](electron/) | The main process (`main/`) and the preload that exposes the bridge (`preload/`) |
| [`service/`](service/) | The Python sidecar — see its [README](service/README.md); `service/rehearsal/` is the replay stub ([README](service/rehearsal/README.md)) |
| [`fixtures/replay/`](fixtures/replay/) | The canned set a rehearsal replays, generated from `sets/Registrar` with placeholder names |
| [`tests/`](tests/), [`e2e/`](e2e/) | Unit tests (vitest) and render and journey checks (Playwright) |
| [`build/`](build/) | The app icon: `icon.svg` is the source; `icon.png`, `icon.icns` (macOS) and `icon.ico` (Windows) are rendered from it by `scripts/make_icons.sh`. The bundled Python is fetched into `build/python-<platform>-<arch>/` (not committed) |
| [`electron-builder.yml`](electron-builder.yml), [`scripts/`](scripts/) | How the installers are made, and `fetch_python.mjs`, which fetches and checks the Python they carry |

## Install it

The installers come from the [`prd-builder-package`](../../.github/workflows/prd-builder-package.yml) workflow (its run's artifacts, kept 14 days): `prd-builder-mac-dmg` holds `PRD-Builder-<version>-mac-arm64.dmg` (Apple silicon) and `PRD-Builder-<version>-mac-x64.dmg` (Intel), and `prd-builder-windows-installer` holds `PRD-Builder-<version>-win-x64.exe`, where `<version>` is the release (see [Releases](#releases)). Settings → About in the app says which version it is and when it was built, and the home screen's footer names the version (D59). Each carries its own Python with PyYAML, python-docx and pypdf (D34, D36, D39), so nothing else needs installing for a rehearsal. They are not signed with a Developer ID or a code-signing certificate yet (D35), so the first launch warns.

**On a Mac.** Open the `.dmg` and drag **PRD Builder** to Applications. The first time you open it, macOS stops it with "“PRD Builder” Not Opened" and "Apple could not verify “PRD Builder” is free of malware that may harm your Mac or compromise your privacy", because the app isn't signed with an Apple Developer ID yet (D35). Choose **Done**, then open **System Settings → Privacy & Security**, scroll to Security, where it says "“PRD Builder” was blocked to protect your Mac", and choose **Open Anyway**; confirm with your password or Touch ID. macOS remembers the choice. On macOS 14 and earlier, Control-click the app in Applications and choose **Open** instead. (In Terminal, `xattr -dr com.apple.quarantine "/Applications/PRD Builder.app"` does the same.) This is the wording of macOS 15 and later; on a Mac set up for software development the app may open without the warning.

**On Windows.** Run `PRD-Builder-<version>-win-x64.exe`. Windows SmartScreen says "Windows protected your PC": choose **More info**, then **Run anyway**. It installs for you only, in `%LOCALAPPDATA%\Programs\prd-builder`, without asking for administrator rights, adds **PRD Builder** to the Desktop and the Start menu, and opens it. Remove it in Settings → Apps; your sessions stay in `%APPDATA%\PRD Builder`.

**For a live draft** you still need Claude Code, signed in: on a Mac the `claude` command in `~/.local/bin`, on Windows `claude.exe` in `%USERPROFILE%\.local\bin` from Claude Code's own installer, and on Windows also [Git for Windows](https://git-scm.com/download/win), which Claude Code needs there. PRD Builder's own models file pins every stage (D37), so nothing else is needed; Settings shows it. Markdown, Word and text PDFs are read as sources with what the app carries; scanned PDFs are not (no OCR).

## Run it from the repository

For development and the checks below. You need Node 24.15 or later, Python 3.9 or later with PyYAML and pypdf 6.19.0 (`/usr/bin/python3` on a Mac), and, for a live draft only, the `claude` command signed in. It runs on macOS and on Windows 10 or 11.

```bash
cd apps/prd-builder
npm ci                 # exactly the locked packages (EX-03)
npm start              # builds, then opens the desktop app on that build
npx electron .         # the desktop app on the last build, as it is
npm run dev            # the desktop app with hot reload
npm run dev:web        # the screens alone in a browser, on the mock, at http://127.0.0.1:5199
```

`npx electron .` opens whatever `npm run build` made last. When the source beside it has changed since (after a pull, a branch change or an edit), every screen says so in a band: "This copy of PRD Builder was built before the latest changes. Quit, then in Terminal, in apps/prd-builder, run npm start." The build records a fingerprint (sha256) of the files it is made from: the source files under `src/`, `electron/`, `shared/` and `service/`, and `package.json`, `package-lock.json` and `electron.vite.config.mts`; tests, caches, dot folders, virtual environments, READMEs and editors' backups do not count. The app makes the same fingerprint of the source beside it and compares the two, so a file touched but not changed is no change. `npm start` always builds first. A packaged app never checks, and nor does `npm run dev` (D44, D48).

Sessions are kept in `~/Library/Application Support/PRD Builder/` on a Mac and `%APPDATA%\PRD Builder\` on Windows (`PRD_BUILDER_HOME` moves it); the logs are in its `logs` folder. Run this way, Word files need `python-docx` or `pandoc` for that Python, and PDFs need pypdf (`/usr/bin/python3 -m pip install --user pypdf==6.19.0`); the installed app carries both (D36, D39). Without them the app says so and reads Markdown. PRD Builder never uses `pdftotext`, even where it is installed, so a PDF reads the same everywhere.

### On Windows

Install [Node 24](https://nodejs.org) and [Python 3](https://www.python.org/downloads/windows/) from python.org, with the "py launcher" option on, then PyYAML and pypdf for that Python. For a live draft, install Claude Code with its own installer, so that `claude.exe` is in `%USERPROFILE%\.local\bin`, and sign in; Claude Code on Windows also needs [Git for Windows](https://git-scm.com/download/win). An npm-installed `claude.cmd` is refused for a live draft: `cmd.exe` would cut a stage's instructions at the first line break. Then, in Git Bash or PowerShell:

```bash
py -3 -m pip install pyyaml pypdf==6.19.0
cd apps/prd-builder
npm ci
node node_modules/electron/install.js   # fetches the Electron binary; npm runs no install scripts here (EX-03)
npm start                                # builds, then opens it
```

PRD Builder uses the Python `py -3` picks (`PRD_BUILDER_PYTHON` names another one, in an unpackaged build). A rehearsal makes `%APPDATA%\PRD Builder\rehearsal\claude_replay.exe` the first time, the way pip makes its own commands, because the Assembler needs one program to stand in for `claude`. Windows-specific behaviour lives in [`service/oscompat.py`](service/oscompat.py) and [`electron/main/locate.ts`](electron/main/locate.ts).

### Build the installers

On a Mac for the `.dmg` files, on Windows for the installer (CI does both: [`prd-builder-package`](../../.github/workflows/prd-builder-package.yml)):

```bash
cd apps/prd-builder
npm ci
node scripts/fetch_python.mjs --platform darwin --arch arm64   # and --arch x64 (its pip runs under Rosetta); win32 x64 on Windows
npm run build
npm run dist:mac                                                # dist/PRD-Builder-<version>-mac-arm64.dmg and -mac-x64.dmg
npm run dist:win                                                # dist/PRD-Builder-<version>-win-x64.exe, on a Windows PC
```

`dist:mac` and `dist:win` run electron-builder through `scripts/dist.mjs`, which signs only when the credentials below are in the environment and says plainly when it does not.

### Signing

Neither installer is code-signed yet (D35). With no credentials set, the build goes on and prints that it is unsigned; nothing fails.

| To sign | Set these in the environment of the build |
|---|---|
| The Mac app | `CSC_NAME`, the name of an Apple **Developer ID Application** certificate in the Mac's keychain |
| Notarize it (needs the line above) | Either `APPLE_API_KEY`, `APPLE_API_KEY_ID` and `APPLE_API_ISSUER`, or `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` and `APPLE_TEAM_ID` |
| The Windows installer | `WIN_CSC_LINK` (the code-signing certificate, a file path or a base64 value) and `WIN_CSC_KEY_PASSWORD` |

So the accounts needed are an Apple Developer Program membership, for the Developer ID and notarization, and a Windows code-signing certificate from a certificate authority. The signed paths have not been run here: there is no certificate on this machine, and the hardened runtime may need entitlements for the bundled Python that a first signed build will show.

What people see on first launch while it is unsigned: on a Mac, "Apple could not verify “PRD Builder” is free of malware" until they choose **Open Anyway** in System Settings → Privacy & Security; on Windows, "Windows protected your PC" until they choose **More info**, then **Run anyway**. The two send-out guides in `docs/` walk through both.

**The Windows installer is built on Windows.** `fetch_python.mjs` gives the bundled Python its packages with that runtime's own pip, so a Windows runtime cannot be prepared on a Mac. The `prd-builder-package` workflow does it on a Windows runner; on a PC, run `node scripts/fetch_python.mjs --platform win32 --arch x64`, `npm run build` and `npm run dist:win`.

What goes inside: `app.asar` holds only the built `out/` and `package.json` (the main process bundles `docx`, so no `node_modules` ship). Beside it, in the app's Resources, are `python/`, the bundled CPython 3.12.14 with PyYAML, python-docx and pypdf (D34, D36, D39), and `repo/`, a mirror of exactly the repository files the sidecar and the agents read at run time, at their repository paths, so `service/paths.py` finds the repository root as before: `apps/prd-builder/service` (without its tests), `apps/prd-builder/fixtures/replay`, `orchestrator.py` and the seven scripts it runs or imports from `skills/assembler/scripts` (with `sufficiency.py`, the information threshold and its review; not `push_branch.py`: the app never pushes), `skills/assembler/stages`, `templates` and `rubric`, `sets/Assembler/ASM_M/AGENTS.md` (the Assembler's boundaries, which open every stage and repair bundle; without them no draft starts, change `boundaries-path`), `registrar/scripts/registrar.py` and `workflow/workflow.yaml`. The packaged app ignores `PRD_BUILDER_PYTHON` and `PRD_BUILDER_SERVICE`, runs nothing from the computer's own Python, and writes nothing into its own folder. Its Electron fuses turn off `ELECTRON_RUN_AS_NODE`, `NODE_OPTIONS`, `--inspect` and file:// privileges, and turn on asar integrity, loading only from the asar, and cookie encryption.

## Check it

```bash
PYTHONDONTWRITEBYTECODE=1 /usr/bin/python3 -m unittest discover -s apps/prd-builder/service/tests   # from the repo root
cd apps/prd-builder
npm run typecheck && npm test && npm run build
npx playwright test --project=phone --project=tablet --project=desktop --project=projector    # every screen at four widths
npx playwright test --project=electron   # the built desktop app, clicked through against the real sidecar in rehearsal
```

None of these can call a model (D56): the sidecar suite and `scripts/capture_sidecar_replies.py` point `ASM_CLAUDE_BIN` at
`service/tests/claude_deny.py`, a stand-in that refuses and logs every call, and the Electron checks start the app with a
sanitised environment ([`e2e/env.ts`](e2e/env.ts)); each requires the stand-in's log to be empty.

On Windows, run the sidecar suite with `set PYTHONUTF8=1` (PowerShell: `$env:PYTHONUTF8=1`) and `py -3` in place of `/usr/bin/python3`, and give the app's checks your Python: `PRD_BUILDER_PYTHON` set to what `py -3 -c "import sys; print(sys.executable)"` prints.

The installers have their own checks ([`e2e/packaged.spec.ts`](e2e/packaged.spec.ts)): `PRD_BUILDER_SHIPPED_APP=<the app's executable> npx playwright test -c playwright.packaged.config.ts` starts the shipped app as a user would and with each switch it refuses; `PRD_BUILDER_PACKAGED_APP` drives a smoke build through a whole rehearsal. The smoke build is the shipped one with the inspect fuse on and the debugger refusal compiled out, because Playwright needs Node's inspector (D38): `PRD_BUILDER_SMOKE_BUILD=1 npm run build`, then `npx electron-builder --mac dir --arm64 -c.electronFuses.enableNodeCliInspectArguments=true -c.directories.output=dist-smoke`. It is never shipped.

Screenshots from the Playwright runs land in `test-results/screens/`. CI ([`prd-builder-ci`](../../.github/workflows/prd-builder-ci.yml)) runs the sidecar suite on Python 3.9 and 3.12, and the typecheck, unit tests, build and four-width render checks on Ubuntu. On Windows it runs all of it, the Electron journeys included: the sidecar suite on Python 3.12, then the app. Ubuntu has no desktop session for the Electron checks, so on a Mac they run by hand.

## Releases

The version is set in one place, `package.json`. The installers' names, the `.dmg`'s title, the version macOS and Windows show for the app, Settings → About, the home screen's footer and the first line `main.log` writes at each start all take it from there; the build adds its date and the commit it was built from (D59).

| Version | Date | What changed |
|---|---|---|
| 0.2.0-beta.13 | 22 November 2026 | The Board approval reads the day as you meant it: a full stop copied after it, slashes or dots, or a dash that is not a plain hyphen no longer make it "not a real date". A day written day first is refused in words that quote what you typed and say dates are written year first. |
| 0.2.0-beta.12 | 18 November 2026 | The Decision asks where the Board member's approval is, given outside PRD Builder: save or copy the request to send them, then type the reference and the day. Left blank, the decision still records, marked as not confirmed; a practice run asks nothing. |
| 0.2.0-beta.11 | 17 November 2026 | Set up has an Approvers list (name, role, Board identifier). On the Decision you choose a person from it, and a decider who is not on the list is allowed but marked in red on the receipt. |
| 0.2.0-beta.10 | 17 November 2026 | Start hides "Start the session" when you choose "Yes, a document", so Add a document is the one way forward. The intake review also asks who is accountable when a wrong output reaches a client or someone else (rubric version 3), so the reader test is less likely to stop a draft on that question. |
| 0.2.0-beta.9 | 16 November 2026 | Edits from the screen-by-screen review: Start loads a document itself; answers can include # and |; the brief reads more plainly and a line worded like an instruction to the AI gets a loud warning; the Decision says the approver names are not checked; the gate report and the document tags read plainly; the models file pins high effort, and the time and cost quote is by input and says what is not measured. |
| 0.2.0-beta.8 | 13 November 2026 | The report pages read better: Files groups its save options and repeats the decision's conditions beside Copy to shared folder; the reader test results open as questions; the session record gives each run's time and cost; the Decision page says what recording does and shows the earlier decision (B75, B76, B77). |
| 0.2.0-beta.7 | 13 November 2026 | Files: the quality checks line says when advisory checks have findings, the table lists what needs a look first, and Open the check results opens the report (B74). |
| 0.2.0-beta.6 | 13 November 2026 | The Draft page: a stopped draft names the reader questions not answered, says a restart is a new attempt charged again, and the Stop button moves under the heading; the live confirmation names the spending cap (B73). |
| 0.2.0-beta.5 | 12 November 2026 | A question the fresh reader marks uncertain no longer stops a draft: it is listed on Files as still owed, with an owner (B72). Four new prompts in the check for missing information: who approves a change, what happens when sources disagree and how fresh each must be, what would make someone stop the agent, and the cost of one unit of work. |
| 0.2.0-beta.4 | 12 November 2026 | The spending cap's most is $25 (B71), down from $1,000; a cap saved above $25 is held to $25 when a draft starts. The default is still $10. |
| 0.2.0-beta.3 | 10 November 2026 | Help says a failing reader test stops the draft (the Assembler’s reader test now gates a run). Help wording only; no change in function. |
| 0.2.0-beta.2 | 2 November 2026 | The second beta: a Jump to the summary button on long pages (B60), a Help guide on decision conditions (B59), and the Assembler's QA repairs: S3.7 required, all twelve harness controls in W4, T1–T7, a referral record in H0, an ID audit that no longer skips invented IDs, and a plain Yes to question 6 referring to Legal and the DPO. Not code-signed. See [`RELEASE-NOTES.md`](RELEASE-NOTES.md). |
| 0.2.0-beta.1 | 30 October 2026 | The first beta for review: costs in dollars with a spending cap (B54), tooltips for “person” and “tenant”, a clearer ZIP save and an acknowledgement before each question (B56), installers named for the system (`-mac-`, `-win-`), and signing read from the environment (B58). Not code-signed. See [`RELEASE-NOTES.md`](RELEASE-NOTES.md). |
| 0.1.0 | In progress | The first version: a copy of PRD Studio 0.3.0 under PRD Builder's names, with its own app id, data folder and installers (B1), and PRD Studio 0.4.0's security updates: Electron 44.9.3, vite 7.3.7 and undici (B37). PRD Studio's releases are in [its README](../prd-studio/README.md#releases). |

## Contributor notes

**Updating prices.** `service/pricing.yaml` is the one pricing table: US dollars per million tokens at list price, `input` and `output`, for each model id the models file pins (`claude-opus-5-5`, `claude-sonnet-5-5`). Take the prices from the vendor's list-price page, set `as_of` to the date you read them, and change nothing else. A blank price is left out, and that model's cost reads "cost unavailable" with a warning in `main.log`. The shipped table has blank prices until David confirms them, so no price in it is a guess. `service/tests/test_progress.py` checks that the table is read the way this note says.

**Every change to what the installers carry changes the version, in the same pull request** (David, 4 October 2026, D59). What the installers carry is the app (`src/`, `electron/`, `shared/`, `service/`, `fixtures/replay/`), its packaging (`electron-builder.yml`, the icon in `build/`, the packages it is built from, the bundled Python) and the agents' files mirrored into it (listed under [Build the installers](#build-the-installers)), so a change to the Assembler's scripts counts too. Documents, tests and CI alone do not.

- **A functional change**, one that changes what the app does or what it tells someone (a behaviour, a check, a figure, or a fix to any of these): the next minor version, 0.2.0 → 0.3.0.
- **A minor change**, one that changes only how it looks or reads, such as formatting, layout, spacing or a typo: the next patch version, 0.2.0 → 0.2.1.
- **Production:** 1.0.0, when PRD Builder moves into production.

A pull request with both kinds takes the larger step, once. `npm version minor --no-git-tag-version` (or `patch`) in `apps/prd-builder` changes `package.json` and the two version fields of `package-lock.json`, and nothing else. Then add the release to the table above, newest first, change the version in the two send-out guides in [`docs/`](docs/) (their titles, headers and installer names), and say in the change's decision-log entry which kind of change it is and the version it makes. The unit tests check that `package.json`, its lock, the newest release here and that row agree (`tests/version.test.tsx`).

## Open items

The working list is [`TODO.md`](TODO.md). The main ones, from the [decision log](../../design/PRD_Studio/PRD_Studio_Decision_Log_v0.1.md): the `[draft]` map of which scripted question fills which Standard section, now the Assembler's, for David to confirm; a time baseline from a third live run (D49, D58); transcript retention and the shared-folder location (DPO); approver names in the Registrar record (architecture review board, D28); and, before PRD Builder grows past a demonstration, code signing (D35), Registrar sign-in (T10), and the agent-side fixes T2–T14 (T1, the empty boundaries block, is fixed: change `boundaries-path`) — T3 is why answers with a leading `#`, or a `|` in a table answer, are refused for now (D29).
