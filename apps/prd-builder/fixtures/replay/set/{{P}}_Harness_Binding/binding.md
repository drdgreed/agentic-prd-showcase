*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* [source: PRD Builder rehearsal fixture]

# Registrar — Harness Binding Draft (W4 output)

**Version:** 1.0 · **Date:** 2026-09-13 · **Compiled from:** Hub H8, H9, H14; S3 · **Status:** draft — Harness Engineer edits; Security approves at Gate 2. Rule syntax [draft — verify].

| Control | Rule or configuration | Enforces |
|---|---|---|
| HRN-01 deny | every write path except `registry/**` (append) and `sets/*/H0-gates/**` (append); `Bash(git merge:*)`, `Bash(git push:* main)`; any outbound | H8 PROHIBITED rows; SCOPE-INV-01, -02 |
| HRN-01 allow | append to the two owned paths; read the register | S1.4 |
| HRN-03 | argument-level guard: update/delete verbs on owned paths → exit 2 | APPEND-INV-01 |
| HRN-04 | the notifier's optional model call runs unattended; the writer has no model | H8 |
| HRN-05 | claim auditor: a write claim needs the diff receipt (empty) | VERB-INV |
| HRN-06 | ledgers off-host, write-once | S3.5 |
| HRN-07 | OTel with `gen_ai.agent.id=gov-registrar` | S5.1 |
| HRN-09 | one-way distribution; managed settings locked | H9 Self-modify |
| HRN-10 | trace id on every write and notification | S3.5 |
