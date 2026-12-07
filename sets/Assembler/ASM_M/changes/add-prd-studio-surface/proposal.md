# Change: add-prd-studio-surface

**Status:** proposed · **Date:** 2026-09-30 · **Decided by:** the AI Product Owner (David Reed), who as an AI Governance Board member approved the build (PRD Studio decision log D20)

## Why
Today a person reaches the Assembler through a terminal: `interview_live.py` for the interview door, a hand-written request file for the document door. The designed intake surface, the Spec Sheet in Teams / SharePoint (R-22, S3.1b), is not built. PRD Studio is a desktop app (Electron, React) that a product owner drives, often with the requester beside them. It asks the ten scripted questions, takes a document, records the gate decision through the Registrar, starts the orchestrator, and hands out the finished files. Design and decisions: `design/PRD_Studio/`.

PRD Studio holds no model and makes no decision. It changes how requests reach the Assembler and where finished files may go, so the set should say so.

## What is changing
- **H5 / H6.** P2 (AI Product Owner) gains a surface: PRD Studio on their own computer, with P1 beside them. J-E (an idea) can start there as well as from the Spec Sheet; J-P (a specification) can start there as well as from a source document on the branch. Both journeys end, in PRD Studio, in downloaded files and an optional shared copy — not in a pushed branch, a merge or a status check, which the hub's journeys end in today (H6).
- **S1.1.** A second intake surface next to the Spec Sheet: a local app that writes `request.yaml` and runs `orchestrator.py run … --dry-run` without `--repo`. No change to the orchestrator, the stage skills, the gates, or the reader test.
- **R-22.** Add: "or from PRD Studio on the operator's computer; PRD Studio publishes nothing on its own; the operator may copy finished files to a shared folder (below)."
- **S3.1b.** Add a PRD Studio row: the requester's answers and names are kept on the operator's computer, in a table separate from the session's event record; the event record holds no personal data; the requester may read their own transcript on request; retention per the DPO (OQ-10). On a single-user computer "reviewers only" rests on the operator's account and disk encryption, not on the app.
- **ISO-03 and S4.5 DP-01.** Two new destinations for source content, both on the operator's side: run folders live in the app's data folder on the operator's computer rather than only in the run directory and the branch; and the operator may copy an allowlist of finished files (`set/**` without the intake record, the four views, gate report, reader-test record, run summary, both ledgers, and PDF or Word renderings of these) to a shared folder. DP-01 ("no source content leaves the repository") and ISO-03 ("no copy elsewhere") are amended to allow exactly these. Inputs, `ingest/`, `w0/`, `request.yaml`, the prompt bundles and the transcript are never copied. The intake record `set/*_W0_Packet.md` is left out by default because on the interview doors it quotes the requester's answers and names them; the rest of the set is drafted from the requester's words and may quote them, and the share dialog says so.
- **S3.6 and C-HARD-04.** Changed in substance. S3.6 has the runner hold a workload identity with no interactive login, pin Claude Code to the enterprise organisation, and pull requests from the repository. Under PRD Studio the runner is the operator's computer: the Claude Code runner uses the operator's own `claude` login, and requests come from the app rather than the repository. What still holds: no inbound network surface (PRD Studio opens no port and talks to its Python helper over standard input and output), no secret in the repository, and pinned models. C-HARD-04 (`HARNESS_UNATTENDED=1` with managed settings locked) is met only in part: the variable is set, but no locked managed settings exist on the operator's computer. Both are recorded as open for live runs.
- **S4.** The Article 50 notice appears first in PRD Studio's interview, exactly as `interview.ART50` has it, and cannot be dismissed there.
- **S5.** One run at a time is enforced by the app as well (a lock). The operator can stop a run; the stop is recorded in the app's event record, because the orchestrator writes nothing after it is killed.
- **Gate records.** PRD Studio calls `registrar.instruct` with an instruction the operator types on the approver's behalf. It does not write the store itself. Identity is as typed until Registrar sign-in (SEC-01) is built.

## Predicted fix
Requesters no longer need a terminal or a hand-written request file. Every session carries one trace id through the interview, the gate record and the run (the demo's gate records had `"trace_id": ""`). Finished files reach their readers without anyone copying run folders by hand.

## Predicted risk
- **Personal data or source text reaching a shared folder.** Mitigated by the allowlist above, the intake record left out by default, a dialog that says the set may quote the requester's words, and a test of the allowlist.
- **An unattended runner under a personal login** (S3.6, C-HARD-04 above). Mitigated by rehearsal as the default, one run at a time, and a confirmation before each live run.
- **Untrusted agent Markdown shown in a privileged desktop app** (OWASP LLM05). Mitigated by a sandboxed renderer, a strict content security policy, and Markdown rendering with no raw HTML, no images and links as text.
- **Spend.** A live run costs about $6–7. Mitigated by a zero-cost rehearsal mode as the default, a confirmation showing time and cost, and the cost ceiling.
- **Identity as typed at the Decision stop.** Recorded as an open item until SEC-01 sign-in reaches the Registrar.

## Verdict (recorded at next iteration)
_pending_
