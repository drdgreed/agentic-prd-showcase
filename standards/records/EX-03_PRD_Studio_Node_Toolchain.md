# Exception EX-03 — Node.js toolchain and packages for PRD Studio

**Status:** APPROVED on 2026-09-30 by David Reed, AI Governance Board member, who is also this exception's accountable owner — a single-member approval, given in the planning session for PRD Studio ("I'm on the governance board and approve the exceptions"). Listed for the interim Board's ratification alongside EX-02. The owner notes that the harness rules this waives are not yet in force; the record is kept because this repository writes approvals down.
**Prepared:** 2026-09-30, by Claude for David Reed.
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2 revision 2, §2.1 Exceptions and Waivers.
**Register:** logged beside EX-01 and EX-02.

## (a) Clause waived

HRN-04 hard limit **"No new dependency installs"**, for the PRD Studio desktop app under `apps/prd-studio/` only (decision log D1, D4, D10: `design/PRD_Studio/PRD_Studio_Decision_Log_v0.1.md`).

Waived for:

| Item | Where | Why |
|---|---|---|
| Node.js LTS, 22.12 or later (24 LTS preferred) | The owner's Mac; CI | Electron, Vite, Tailwind and the tests run on Node; vitest needs ^22.12 or ^24 |
| `python-docx` | The owner's Mac | The document door reads `.docx` through `ingest.py`; CI already installs it (`assembler-ci.yml`) |
| npm runtime packages: `react`, `react-dom`, `lucide-react`, `react-markdown`, `remark-gfm`, `docx` (9.x) | `apps/prd-studio/package.json` | The interface (D1), safe rendering of agent Markdown without raw HTML (D19), Word export |
| npm development packages: `electron` (exact), `electron-vite` 5.0.0, `vite` 7.3.x, `@vitejs/plugin-react` 5.1.x, `tailwindcss` 4, `@tailwindcss/vite` 4.3.x, `typescript`, `@types/react`, `@types/react-dom`, `@types/node`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event` | `apps/prd-studio/package.json` | Build, development server, types, tests. Versions are the planning review's starting pins; each is confirmed with `npm ls` at install and recorded in the lockfile |

Not covered, and needing an entry here first: `pdftotext` (the document door's PDF reader, not installed; until then .pdf is refused with a plain message); any other npm package; native Node modules (`better-sqlite3`, `keytar`, `node-pty` and the like); packaging and signing tools (`electron-builder`, `@electron/fuses`); anything in the Python sidecar beyond the standard library and PyYAML.

## (b) Business justification

PRD Studio lets a product owner create a PRD with the Assembler from an interview, a one-page intake form or an existing document, see what each step needs and what follows, record the session, and download the results (build plan, `design/PRD_Studio/PRD_Studio_Build_Plan_v0.1.md`). The owner chose React, Tailwind CSS and Lucide for the interface and Electron for the desktop port; none can be built or run without Node and its packages.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2026-12-28** (89 days from 2026-09-30). Renewal by re-approval, recorded here. It ends earlier if PRD Studio is withdrawn or moves to another repository.

## (e) Compensating controls

In force from the commit that adds `apps/prd-studio/package.json`; until then they are planned. Items 2 and 4 are in force once the app's CI job and window security land.

1. **Exact pins and a committed lockfile.** Every package is pinned to an exact version in `package.json`; `package-lock.json` is committed in its own commit; after the first install only `npm ci` is used.
2. **Audit in CI.** The app's CI job runs `npm ci`, `npm ls` (no missing or invalid peers), `npm audit` over all packages (Electron, the shipped runtime, is a development package) and the build on Ubuntu, which also proves the lockfile carries the Linux builds of the bundlers' prebuilt binaries (esbuild, rollup, `@tailwindcss/oxide`, lightningcss).
3. **No native Node modules.** Storage and zip live in the Python sidecar's standard library, so nothing needs rebuilding for Electron.
4. **Nothing extra at runtime.** The installed app opens no network port and loads no remote content (strict CSP, `connect-src 'none'`); the only outbound connection is the `claude` CLI's own, during a live run.
5. **Scope.** The packages are used only under `apps/prd-studio/`; the agents' code in `skills/` and `registrar/` stays standard library plus PyYAML (their dependency suite is unchanged).
6. **Additions are logged.** A package added later gets a line in (f) before it is installed.

## (f) Additions and changes after approval

| Date | Change | Approved by |
|---|---|---|
| 2026-09-30 | `@playwright/test` 1.63.0 and its Chromium test browser (development only), to render every screen at phone, tablet, desktop and projector widths and drive the Electron app itself, as a user would see it | David Reed ("Use Playwright to ensure that all the renders are executed exactly as a user would see them") |
| 2026-09-30 | Pins confirmed at install: `electron` 44.5.1, `electron-vite` 5.0.0, `vite` 7.3.6, `@vitejs/plugin-react` 5.2.0, `tailwindcss` and `@tailwindcss/vite` 4.3.3, `typescript` 5.9.3, `vitest` 5.0.3, `jsdom` 30.1.1, `react` and `react-dom` 19.3.0, `lucide-react` 1.49.0, `react-markdown` 10.1.0, `remark-gfm` 4.0.1, `docx` 9.8.1, `@types/node` 24.19.0, `@types/react` and `@types/react-dom` 19.3.0, `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2, `@testing-library/user-event` 14.6.7, `@playwright/test` 1.63.0. Node 24.21.0 LTS installed under the owner's home folder (`~/.local`), SHA-256 checked against nodejs.org | David Reed |
| 2026-09-30 | Recorded from the dependency review: `rollup` 4.63.5 brings the optional native package `@napi-rs/lzma-linux-x64-gnu` 1.5.1, installed on Linux only (CI), from the npm registry with an integrity hash; nothing in the app calls it. esbuild's and fsevents' install scripts are switched off (the tools find their prebuilt binaries without them). | David Reed |
| 2026-10-01 | `electron-builder` 26.15.3 (exact, development only), to build the installers: a `.dmg` for Mac (Apple silicon and Intel) and a per-user NSIS installer for Windows x64, from `apps/prd-studio/electron-builder.yml`. It brings 257 packages of its own; no existing pin changed, `npm ls --all` is clean and `npm audit` finds nothing. Among them are `@electron/fuses` 1.8.0, which sets the Electron fuses through electron-builder's `electronFuses` option, and `@electron/osx-sign` 1.3.3, which ad-hoc signs the Mac app. npm marks four of them deprecated (`glob` 7, `inflight`, `rimraf` 2, `boolean`), all build-time only. One has an install script, `electron-winstaller` 5.4.0 (Squirrel.Windows, not used), and it is switched off in `allowScripts`. At build time electron-builder downloads Electron's own zip for each target and its packaging tools (dmgbuild on Mac, NSIS on Windows) from GitHub; none of them ships in the app. The main process bundles `docx`, so the app ships no `node_modules`. | David Reed (proceed with packaging, D34–D35) |
| 2026-10-01 | The packaged app's own Python (D34) and what is in it (D36). CPython 3.12.14 from python-build-standalone release 20260929, `install_only` builds for `aarch64-apple-darwin`, `x86_64-apple-darwin` and `x86_64-pc-windows-msvc`, fetched by `apps/prd-studio/scripts/fetch_python.mjs`, which checks each against the release's SHA256SUMS and against the digest pinned in the script. Into it, with its own pip, every wheel's hash checked (`scripts/python-requirements.txt`): PyYAML 6.0.3, and python-docx 1.2.0 with its dependencies lxml 6.1.3 and typing-extensions 4.16.0. pip 26.2.1 stays in the runtime, because the Windows rehearsal makes its stand-in for `claude` with pip's launcher. These live only inside the app's runtime: nothing is installed into the build machine's Python or the user's. `pdftotext` is still not bundled. | David Reed (proceed with packaging, D34–D35; python-docx, D36) |
| 2026-10-01 | `pypdf` 6.19.0 (BSD-3-Clause, pure Python; exact pin), so PRD Studio reads text PDFs itself (D39). In the packaged app's Python: `apps/prd-studio/scripts/python-requirements.txt` pins the one wheel, `pypdf-6.19.0-py3-none-any.whl`, by its PyPI SHA-256 (`7e5d6e730e7dae87d560a2cee218b852f6498c8be61966f3cd02ead971e48d14`, checked again against a download on 2026-10-01), and `fetch_python.mjs` installs it with the others and checks its version. On Python 3.12 it needs nothing else (`typing_extensions` only below 3.11); none of its extras (`crypto`, `image`, `full`) is installed. On the owner's Mac, for `/usr/bin/python3` (3.9), in the user's own site-packages, hash-checked and with `--no-deps`: the `typing_extensions` it needs there (4.16.0) was already installed. That install was made in the same session, just before this line was written. In CI, `pip install pyyaml pypdf==6.19.0` in each `prd-studio-ci` job, on Ubuntu and Windows (on Python 3.9 pip brings `typing_extensions` with it). Only `apps/prd-studio/service/pdftext.py`, in a child process, and the checks' PDF maker import it; the import scan enforces that. `pdftotext` (poppler, GPL) is not bundled, and PRD Studio no longer uses it. | David Reed (2026-10-01: "Make PRD Studio read text PDFs as source documents, using the BSD-licensed `pypdf` … no GPL pdftotext") |
| 2026-10-03 | Advisory exception, lapsing **2027-01-01** or when a patched version ships, whichever is first: GHSA-ch52-4w7c-c8xp (high; `http-cache-semantics` <= 4.2.0, max-stale handling can disclose cross-user cached responses; no patched version exists). It reaches PRD Studio only through the installer build tooling (`electron-builder` 26.15.3 → `app-builder-lib` → `@electron/get` → `got` → `cacheable-request`), which downloads Electron in CI; nothing of it ships in the app, and no shared HTTP cache is involved. CI's advisory step (`apps/prd-studio/scripts/audit.mjs`) excepts this one advisory by id and still fails on any other high or critical one, on a report npm cannot make, and on this advisory once the exception lapses. Owner: David Reed (AI Product Owner). Compensating controls: the downloads are pinned and checked (Electron by electron-builder's checksums; Python by `fetch_python.mjs`'s SHA-256); the build runs on single-use CI runners. | David Reed, 2026-10-03: "Narrow, expiring exception (Recommended)" |
| 2026-10-26 | Security updates for three high advisories published after 4 October, found by CI's `npm audit` on PRD Builder's pull request 45. `electron` 44.5.1 → 44.9.3 (GHSA-jr5w-w6x2-84p9, compromised eMudhra intermediate certificates): the runtime that ships in the app. `vite` 7.3.6 → 7.3.7 (GHSA-587h-7wmj-h5pm, the dev server on Windows): development only. `undici` (GHSA-xjj6-f33q-929c, denial of service), which the app does not ship, in three copies: 6.29.0 → 6.29.1 under `node-gyp` (electron-builder), 7.30.0 → 7.30.1 under `@electron/get` (electron's installer) and 8.11.2 → 8.12.3 under `jsdom` (tests). Exact pins, in `apps/prd-studio/` first, then the same lockfile in `apps/prd-builder/`. No package is added or removed; none of the five has an install script; electron's and vite's own dependencies are unchanged; `npm audit` on the new lockfile finds only the advisory excepted on 2026-10-03. | David Reed, 2026-10-26: "I approve the EX-03 (f) line as drafted." |
| 2026-11-17 | Advisory exception, lapsing **2027-02-15** (90 days) or when a patched version ships, whichever is first: GHSA-fc5q-39xc-vjpf (high; `picomatch` <= 4.0.7, ReDoS through single-branch repeated extglobs; the latest release, 4.0.7, is affected, so no patched version exists). It reaches the project only through development and test tooling (`vite`, `vitest`, `tinyglobby`, `fdir`, dev dependencies that match our own file names), not the packaged app. Found by CI's `npm audit` on PRD Builder's pull request 75, and failing `main` since the merge of pull request 74. The entry is in `scripts/audit.mjs` in both apps (identical files); PRD Studio's copy is changed under Amendment 6. | David Reed, 2026-11-17: "I approve the picomatch exception and Amendment 6." |

## (g) Amendment 1: PRD Builder (`apps/prd-builder/`)

**Status:** APPROVED on 2026-10-25 by David Reed, AI Governance Board member and this exception's accountable owner, after reviewing the draft in the PRD Builder planning session ("In this form, proceed."). Like EX-03 itself, a single-member approval, listed for the interim Board's ratification.
**Prepared:** 2026-10-25, by Claude for David Reed, from the approved PRD Builder plan (decision log [`design/PRD_Builder/PRD_Builder_Decision_Log_v0.1.md`](../../design/PRD_Builder/PRD_Builder_Decision_Log_v0.1.md), B1–B6).
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2, §2.1 Exceptions and Waivers.

PRD Builder is a copy of PRD Studio for people who only want to build a PRD and its documents. It keeps PRD Studio's functions unchanged and changes the screens: settings first, an information bubble on every control, a progress bar on every page, and a Help panel. PRD Studio itself is not changed.

**1. Scope widened.** The clause waived in (a), HRN-04 "No new dependency installs", also covers `apps/prd-builder/`, for the same items and at the same exact pins as `apps/prd-studio/`, including the additions in (f): `@playwright/test`, `electron-builder` and what it brings, the packaged app's own Python with PyYAML, python-docx and pypdf, and the advisory exception for GHSA-ch52-4w7c-c8xp until 2027-01-01. Nothing else. A package that only PRD Builder needs gets its own line in (f) before it is installed.

**2. CI workflows.** The waiver covers two new workflow files, `.github/workflows/prd-builder-ci.yml` and `.github/workflows/prd-builder-package.yml`. They are copies of the PRD Studio workflows with the paths changed, plus a parity job. Their runner minutes bill to the drdgreed organisation, as PRD Studio's do (Mac at 10x).

**3. One oversized commit.** HRN-04 "~200 changed lines per commit" is waived for **one commit only**: the verbatim copy of `apps/prd-studio/` into `apps/prd-builder/`, leaving out `node_modules`, `out` and `test-results`. Every later commit keeps to the limit.

**Compensating controls,** in addition to (e)1–6, which apply to `apps/prd-builder/` as written:

- (g)a. The copy commit's message carries the output of `diff -r` between the two folders, showing no difference.
- (g)b. `apps/prd-builder/package-lock.json` is byte-identical to PRD Studio's at the copy commit; its SHA-256 is in the commit message. After that only `npm ci` is used.
- (g)c. A parity guard (`apps/prd-builder/scripts/parity_guard.py`) runs in CI. It fails if PRD Builder's sidecar, bridge contract or mock differ from PRD Studio's in anything but brand names and a short, reasoned allowlist.
- (g)d. `git diff main -- apps/prd-studio` stays empty on the PRD Builder branch.

**Expiry:** unchanged, **2026-12-28**, for both apps. Renewal by re-approval, recorded here.

**Approval:** David Reed, 2026-10-25: "In this form, proceed."

**Notes, 2026-10-25, from the checkpoint review after Set up (PRD Builder decision B12), recorded by Claude for David Reed:**
- (e)1, as written for PRD Builder: the lock's own name and version fields changed with the renames, in commits a4aafa8 and 0030724, not in a commit of their own. No dependency changed; the parity guard holds `package-lock.json` to PRD Studio's apart from those two fields.
- (g)2: PRD Builder's CI runs when PRD Builder's or the agents' code changes, as approved; it no longer also runs on a change to PRD Studio alone. Such a change is held to PRD Builder by the parity job on PRD Builder's next run.
- (g)c and (e)2 are configured but have not run in CI: the branch is not pushed yet.

**Notes, 2026-10-26, from the checkpoint review before the first installers (PRD Builder decisions B34 and B35), drafted by Claude for David Reed's approval:**
- PRD Builder no longer keeps every one of PRD Studio's functions unchanged, as the opening of (g) says. David decided these differences of substance, each in PRD Builder only and each on the parity guard's allowlist with its reason: B20 (Start and Tell us say what the AI models read; Make the brief saves every changed answer first; I don't know resets its box), B27 (a practice run's saved copies are named and marked as one; the live question says what the cost ceiling does), B31 (Files shows a shared folder the picker refuses; the Session record's delete lines and three state lines) and B35 (Tell us's "I don't know" line, the practice run's documents' first line, the interrupted-draft message, the sidecar's messages naming Set up, and the conditions words). None changes a dependency, a model call, its inputs or its limits: the checkpoint's AI-enabled review found the calls, pins, effort, ceiling, prompts and rubric the same in both apps, and a live check in each read the same material. They are listed here for the Board's ratification with this amendment.
- (g)c's allowlist holds 74 replacements with them, each naming its decision. The guard also now keeps a minimum number of checks in the five tests that only PRD Builder has (review Q-05).
- (g)c and (e)2 still have not run in CI: the branch is not pushed yet.

**Approval of this note:** David Reed, 2026-10-26: "The checkpoint fixes, the two send-out guides and the EX-03 note are signed off and approved as shown. Commit them." Like the amendment, a single-member approval, listed for the Board's ratification.

**Waiver, 2026-10-26: a second oversized commit.** HRN-04's "~200 changed lines per commit" is waived for one more commit only: the removal of `apps/prd-builder/docs/why-write-a-prd.html` (339 lines) and `apps/prd-builder/docs/your-first-prd.html` (446 lines), 785 lines by git's count, a commit that only deletes them. The two guides inside Help take their place (B32, B33), and neither send-out guide nor the README links them (B34, review M-04). This amends 3 above ("Every later commit keeps to the limit") for that one commit. Compensating control: the commit's message carries git's `--stat` summary of it, showing the two files deleted and nothing added or changed. Every other commit keeps to the limit.

**Approval of this waiver:** David Reed, 2026-10-26: "I approve a one-commit waiver of the ~200-line limit to remove docs/why-write-a-prd.html and docs/your-first-prd.html, which only deletes them. Record it in EX-03 and commit the removal." Like the amendment, a single-member approval, listed for the Board's ratification.
