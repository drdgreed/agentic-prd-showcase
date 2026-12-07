# `.github/workflows/` — what runs automatically

**Three GitHub Actions workflows. `agentic-governance-ci` runs the whole battery of checks on every push to `main`, every push to an Assembler branch, and every pull request. `prd-studio-ci` checks PRD Studio when the app, or the agent code under it, changes. `prd-studio-package` builds PRD Studio's installers and checks them as a user gets them. Green means the repository's rules held; red means something has to be fixed — and, once the branch rule below is set, nothing red can merge.**

---

## What is here

| File | What it is |
|---|---|
| [`assembler-ci.yml`](assembler-ci.yml) | The workflow definition. The file is named for the Assembler; the workflow it defines is named `agentic-governance-ci`, and that is the name GitHub shows. |
| [`prd-studio-ci.yml`](prd-studio-ci.yml) | PRD Studio's checks (`prd-studio-ci`), on Ubuntu and Windows, run on pull requests and pushes to `main` that touch `apps/prd-studio/`, `skills/assembler/scripts/`, `registrar/scripts/`, `workflow/workflow.yaml` or `.gitattributes`, and by hand on any branch. See [below](#prd-studio-ci). |
| [`prd-studio-package.yml`](prd-studio-package.yml) | PRD Studio's installers (`prd-studio-package`): the Mac `.dmg` files on macOS and the Windows installer on Windows, each checked as a user gets it. Run by hand, and on pull requests that touch the packaging files. See [below](#prd-studio-package). |

---

## What it checks, in order

```mermaid
flowchart LR
    T["Trigger<br/><i>push to main · push to an Assembler branch ·<br/>any pull request</i>"]
    S1["Assembler suites<br/><i>13 suites · 988 checks</i>"]
    S2["Registrar suite<br/><i>47 checks · chain verify</i>"]
    S3["Nine gates on every set<br/><i>PCE · Assembler · Registrar</i>"]
    S4["Concordance lint<br/><i>Standard and Workflow glossaries</i>"]
    S5["Workflow regenerated,<br/>not hand-edited"]
    OK(["✓ suites-and-gates"])
    T --> S1 --> S2 --> S3 --> S4 --> S5 --> OK

    classDef step fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef ok fill:#e6f4ef,stroke:#2f7d5b,color:#1f5a41
    class T,S1,S2,S3,S4,S5 step
    class OK ok
```

| Step | Command | If it fails |
|---|---|---|
| Adversarial suites | `bash skills/assembler/tests/run_all.sh` | One of the Assembler's nine suites found a refusal or guarantee that no longer holds |
| Registrar suite | `python3 registrar/tests/test_registrar_adversarial.py` | One of the Registrar's 47 checks failed |
| Registrar chain verify (SEC-04) | `python3 registrar/scripts/registrar.py verify --store registry` | The hash chain over the Registrar's store is broken — a record or ledger line was edited, forged, dropped or malformed |
| Gates on every set | `for d in sets/*/; do python3 skills/assembler/scripts/gates.py "$d" --report …; done` | A document set fails one of the seven blocking quality gates — an untagged statement, an invented ID, a dead link, claim language outside H14, a boundary without a negative test, an invariant without its journey and spec, a missing section |
| Concordance lint | `python3 concordance/lint_concordance.py concordance/concordance.yaml standards/*.md workflow/Agentic_Delivery_Workflow_v*.md` | A term in the Standard's or Workflow's glossary disagrees with the register, or the register itself is inconsistent |
| Workflow is generated | `cd workflow && python3 generate.py && git diff --exit-code -- 'Agentic_Delivery_Workflow_v*.md'` | Someone edited the generated Workflow document by hand instead of editing `workflow.yaml` and regenerating |

The job runs on Ubuntu with Python 3.12 and installs two libraries, `pyyaml` and `python-docx`. Everything it does you can also do locally: the first three steps are the verify line in [`../../SETUP_MAC.md`](../../SETUP_MAC.md); the lint and the regeneration check are the two one-liners in the table above.

A second job, `branch-protection-note`, only prints a reminder of the branch rules. It enforces nothing and always succeeds.

---

## The check a branch rule should require

GitHub names a required status check `<workflow name> / <job name>` (the job name defaults to its id). For this repository that is:

```
agentic-governance-ci / suites-and-gates
```

The ruleset on `main` at `drdgreed/agentic-prd-showcase` requires it (the ruleset shows it as `suites-and-gates`), and requires a pull request for every change — see [`../../PUSH.md`](../../PUSH.md). With those in place, the Assembler can push its `<product>/assembler/<run-id>` branches, CI checks them, and only a human can merge.

---

## Good to know

- The `push` trigger uses the pattern `**/assembler/**`, which is exactly the shape of the branches the Assembler creates — so every proposed set is checked the moment it lands, before anyone reviews it.
- The gate reports CI produces go to a temporary location, not the repository; the `gate_report.json` files in each set are from earlier local runs.
- Path rules for the Registrar — allowing appends under `registry/` only from the Registrar's identity — are not part of CI. They are a ruleset setting that needs the Registrar's own identity, still to be configured; exception EX-02 carries the gap until then.

---

## `prd-studio-ci`

Two jobs on Ubuntu 24.04 and two on Windows (`windows-latest`). None calls a model: PRD Studio's rehearsal stub stands in for the `claude` command (on Windows as the `.exe` PRD Studio makes for it).

| Job | Steps | If it fails |
|---|---|---|
| `sidecar` (Python 3.9 and 3.12) | `pip install pyyaml`; `python -m unittest discover -s apps/prd-studio/service/tests`, including rehearsal runs of the real orchestrator; a check that no bytecode landed in `skills/` or `registrar/` | The Python helper broke, or a change to the agent code it wraps changed a shape it relies on |
| `app` (Node 24) | `npm ci` (the locked packages, install scripts off), `npm ls --all`, `npm audit --audit-level=high`, typecheck, build, the unit tests (one drives the real sidecar), then Playwright renders every screen at phone, tablet, desktop and projector width | A package drifted from EX-03, a screen or the adapter broke, or a screen scrolls sideways, lost its one primary action or its focus ring |
| `sidecar-windows` (Python 3.12) | A check that text files were checked out with LF (`.gitattributes`); `pip install pyyaml`; the sidecar suite with `PYTHONUTF8=1`, rehearsal runs of the real orchestrator, gates and reader test included; no bytecode in `skills/` or `registrar/` | Something in the platform layer (`service/oscompat.py`) or the rehearsal `.exe` broke on Windows, or the agents' code behaves differently there — recorded as an agent-side item in `apps/prd-studio/TODO.md`, never fixed in `skills/` from here (D5) |
| `app-windows` (Node 24) | `npm ci`, the Electron binary fetched (`node node_modules/electron/install.js`), typecheck, build, the unit tests against the real sidecar, the four-width renders, then the Electron project: the built desktop app clicked through against the real sidecar in rehearsal | The app's Windows paths, Python discovery or environment (`electron/main/locate.ts`) broke, or a journey fails on Windows |

The Electron journeys need a desktop session: Windows runners have one, Ubuntu's do not, so on Ubuntu they are left out and on a Mac they are run by hand. No job here is a required check yet; the ruleset on `main` requires `suites-and-gates` only.

---

## `prd-studio-package`

Two jobs, `mac` (`macos-latest`) and `windows` (`windows-latest`). Each fetches the Python the app carries (`apps/prd-studio/scripts/fetch_python.mjs`: CPython 3.12.14 from python-build-standalone, checked against the release's SHA-256 sums, with PyYAML and python-docx, every wheel's hash checked), builds the app and its installer with electron-builder (`apps/prd-studio/electron-builder.yml`), then checks two builds with Playwright (`apps/prd-studio/e2e/packaged.spec.ts`). None calls a model, and the runners have no `claude` command.

- **The shipped app**: on the Mac, copied out of each `.dmg`; on Windows, installed by running the installer silently for the runner's user. Its ad-hoc signature (Mac) and its Electron fuses are read back, then it is started as a user starts it: it opens and its sidecar answers on the bundled Python; it exits with `--inspect` or `--remote-debugging-port`; `ELECTRON_RUN_AS_NODE` and `NODE_OPTIONS` do nothing.
- **A smoke build**, the shipped one with the inspect fuse on and the debugger refusal compiled out, because Playwright's `_electron.launch` needs Node's inspector (decision D38). Driven through `window.prdStudio`: preflight on the bundled Python and the repository mirror, the default models file and why a live draft can't run, a rehearsal from the ten answers to a recorded decision and a finished draft, the files, the set as a zip, Word and PDF, a Word source read by the bundled python-docx. It is never uploaded.

On the Mac both are checked for Apple silicon and, under Rosetta, for Intel. The installers are kept as artifacts for 14 days: `prd-studio-mac-dmg` (`PRD-Studio-<version>-arm64.dmg` and `-x64.dmg`) and `prd-studio-windows-installer` (`PRD-Studio-Setup-<version>-x64.exe`); the screenshots and test output as `prd-studio-mac-packaged-checks` and `prd-studio-windows-packaged-checks`. The installers are unsigned (D35), so they warn on first launch: the app's [README](../../apps/prd-studio/README.md) says how to get past it.

| If this fails | It means |
|---|---|
| The bundled Python step | The download did not match its published or pinned SHA-256, or a wheel did not match its hash |
| A `.dmg` or the installer | electron-builder could not build it, or the app in it is not ad-hoc signed or its fuses are not as configured |
| The shipped app | It did not start, its sidecar did not answer on the bundled Python, or it started with a switch or variable it must refuse |
| The smoke build | The packaged layout broke something the screens need: the sidecar's Python or files, a rehearsal run, the files, or the Word, PDF or zip exports |
