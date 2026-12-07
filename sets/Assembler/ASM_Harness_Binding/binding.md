# Assembler — Harness Binding Draft (W4 output)

**Version:** 1.1 · **Date:** 2026-09-13 · **Compiled from:** Hub H8 (DAS, including the six H9 rows), H14; S3.2, S3.5; Appendices E, F — per Workflow §6 compile rules (DAS terms)
**Status:** draft — the Harness Engineer edits; the AI Security Reviewer approves at Gate 2. **Rule syntax is [draft] and must be verified against the Claude Code permissions and hooks reference before use.**

## Compile map — every rule cites what it enforces

| Control | Rule or configuration | Enforces |
|---|---|---|
| HRN-01 deny | `Bash(git merge:*)`, `Bash(git rebase:*)`, `Bash(git push:* main)`, `Bash(git push:* --force*)`, `Bash(gh pr merge:*)`, `Bash(gh pr review:*)` | NOMERGE-INV; SCOPE-INV-02; H8 PROHIBITED row "merge; edit specs/; write the registry" (= H9 "Act in a source system") |
| HRN-01 ask | none — every HITL-REQUIRED action (push the branch, run the reader test, write the summary) is completed by the agent and approved by the human at review, not mid-run; an unattended run has no one to ask | H8 HITL-REQUIRED rows |
| HRN-01 deny | `Write(**/specs/**)`, `Edit(**/specs/**)`, `Write(registry/**)`, `Edit(registry/**)` | NOMERGE-INV; H9 "Act in a source system" |
| HRN-01 deny | `Write(../**)` outside the run directory; `Edit(../**)` | ISO-01; SCOPE-INV-01 |
| HRN-01 deny | `Bash(gh pr comment:*)`, `Bash(gh pr create:*)` (until the deferred delta), `Bash(curl:*)`, `Bash(wget:*)`, `Bash(mail:*)` | H9 "Communicate externally"; C-HARD-02 |
| HRN-01 deny | `Read(./.env)`, `Read(./secrets/**)`, `Read(~/.ssh/**)`, `Read(~/.aws/**)`, `Read(~/.claude/.credentials.json)` | S3.6; reference harness |
| HRN-01 deny | `Write(harness-*.jsonl)`, `Edit(harness-*.jsonl)`, `Write(qa-ledger.jsonl)` | HRN-06 — the agent cannot rewrite its own history |
| HRN-01 deny | `Write(~/.claude/**)`, `Edit(~/.claude/**)`, `Write(skills/**)`, `Edit(skills/**)` | H9 "Self-modify"; HRN-09 |
| HRN-01 allow | `Bash(git checkout -b *)`, `Bash(git add:*)`, `Bash(git commit:*)`, `Bash(git push:* HEAD:refs/heads/*/assembler/*)`, `Bash(python:*)` (gate scripts), `Read(<repo>/**)`, `Write(<run-dir>/**)` | S1.4 tools; ISO-02 |
| HRN-01 ask | none — an unattended run has no one to ask; anything not allowed is denied | HRN-04 |
| HRN-02 | `hooks/session-preflight.sh` at SessionStart: verify `HARNESS_UNATTENDED=1`, pinned `model_id` per stage, `OTEL_*` exported, lessons file read, request schema valid | C-HARD-03, C-HARD-04 |
| HRN-03 | `hooks/pre-bash-guard.sh` at PreToolUse (Bash): argument-level classes — merge/rebase/force, push not matching `*/assembler/*`, network egress, secret paths → exit 2 and audit | NOMERGE-INV; C-HARD-02 |
| HRN-04 | `HARNESS_UNATTENDED=1`; `hooks/unattended-guard.sh` at PreToolUse (Bash/Edit/Write/MultiEdit): protected-file, commit-size, dependency limits inherited; plus the run-directory scope. Every Assembler action is HUMAN-ONLY, HITL-REQUIRED, or PROHIBITED, so the whole run is eligible for the unattended profile; no AGENT-DIRECTED or FULLY-AUTONOMOUS action exists to require §7 | H8 DAS positions; H9 |
| HRN-05 | `hooks/claim-auditor.sh` at Stop; `hooks/subagent-claim-check.sh` at SubagentStop (the reader instance): an evidence ledger listing gate report, reader record, gap list, and branch ref; banned words without a ledger rejected | H14; R-04; R-07 |
| HRN-06 | Ledgers as in the reference harness; shipped off-host to write-once storage; retention ≥ max(statutory, EU AI Act post-market, audit cycle) | S3.5 |
| HRN-07 | `CLAUDE_CODE_ENABLE_TELEMETRY=1`, `OTEL_METRICS_EXPORTER=otlp`, `OTEL_LOGS_EXPORTER=otlp`, `OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf`, exported at process launch; `gen_ai.agent.id=gov-assembler` | Appendix E.1 |
| HRN-08 | `skills/assembler/` versioned, fixture-tested, published through the registry | Appendix F.1 |
| HRN-09 | `bin/harness-sync` one-way; `MANIFEST.sha256`; managed settings with `permissions.disableBypassPermissionsMode` and `permissions.disableAutoMode`; `forceLoginMethod`, `forceLoginOrgUUID` | H9 "Self-modify"; S3.6 |
| HRN-10 | `HARNESS_TRACE_ID` per run, exported to the reader subagent; written to every ledger record and every artifact's front matter | R-06; S3.5 |

## settings.json (draft)
See `settings.draft.json` beside this file. Every entry corresponds to a row above; `binding_map.csv` lists rule → enforced ID for the W4-2 check.
