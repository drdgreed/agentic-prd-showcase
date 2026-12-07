*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* [source: PRD Builder rehearsal fixture]

# Registrar — S5 Operations

**Version:** 1.0 · **Date:** 2026-09-13 · **Standard:** v3.9 §5.5 · **Owner:** Platform Engineering · **Hub:** [{{P}}_H_Hub.md]({{P}}_H_Hub.md)
**Provenance:** [PB §x] = Agentic Governance Platform Brief v1.1 (the Registrar's W0 skeleton) · [STD §x] · [WF] · [CRISPAG §x] · [draft] = written to satisfy the standard; to be confirmed by the AI Product Owner (A. Placeholder)

## S5.1 Observability
Ledger per write and notification; diff receipts; expiry-scan runs. [draft]
## S5.2 Runtime controls
Halt: disable the writer's credential; disable the notifier schedule; bounded config: notification lead days (default 7). [draft]
## S5.3 Human-intervention triggers
| Trigger | What happens | Who |
|---|---|---|
| Non-empty diff | Writes halt (DRIFT-01) | AI Security Reviewer |
| Conflict record | Both instructors and the Risk Officer notified; no outcome | AI Risk Officer |
| Unentitled instruction | Refused with the entitled role named | The instructor |
| Notification wording fails | Typed facts sent | Eval Owner |

[draft — PB §4]
## S5.4 Runbook
Halt and resume as above; correction of a wrong record — a new instruction, never an edit; credential rotation. [draft]
## S5.5 Cost and capacity
Trivial per record; capacity: hundreds of products; unmeasured. [draft]
## S5.6 Workflow & Workforce Impact Record
As-is: gate decisions signed in documents and copied by hand. To-be: instructed and recorded once. Role impact: Board members instruct rather than sign-and-forward; exception owners are notified rather than remembering. Reviewer capacity: one instruction per gate. Training: the instruction form shows the exact record before it is written. Monitoring disclosure: instruction timings ledgered, not used for performance management. [draft; CRISPAG §5.7]
