*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* [source: PRD Builder rehearsal fixture]

# Registrar — S1 Design Record

**Version:** 1.0 · **Date:** 2026-09-13 · **Standard:** v3.9 §5.1 · **Owner:** Architect · **Hub:** [{{P}}_H_Hub.md]({{P}}_H_Hub.md)
**Provenance:** [PB §x] = Agentic Governance Platform Brief v1.1 (the Registrar's W0 skeleton) · [STD §x] · [WF] · [CRISPAG §x] · [draft] = written to satisfy the standard; to be confirmed by the AI Product Owner (A. Placeholder)

## S1.1 Architecture
Deterministic service; no model in the write path. Components [draft]: instruction intake (typed form or API), validator (schema, role entitlement), writer (append-only to the register and to products' H0 gate sections), notifier (expiry scan on a schedule), ledger. **Orchestration:** none — a request/response service with a scheduled notifier; the simplest pattern; no agent loop (Harness Gate 1 order). A model is used only, optionally, to phrase notification text from typed facts — and the typed facts are what is sent if the phrasing fails the wording suite.

## S1.2 Agent roster and behavioral contracts
| Component | Tier | Analogy [draft] | Invocation | Writes |
|---|---|---|---|---|
| Validator | Orchestration (code) | Clerk checking the form | Per instruction | — |
| Writer | Orchestration (code) | Recorder | Per valid instruction | Owned records only |
| Notifier | Conversational (typed facts; optional phrasing) | Reminder | Scheduled | Notifications |
Contracts [draft]: PRE-WR-01 a validated instruction; POST-WR-01 exactly one record equal to the payload, carrying instructor and instruction id; PROHIB-WR-01 no write without an instruction; RES-WR-01 one record per call. PRE-NT-01 an exception with expiry within 7 days; POST-NT-01 a notification of typed facts; PROHIB-NT-01 no recommendation, no extension.

## S1.3 Guardrails and routing
Schema validation before any write; role entitlement check; diff-equals-empty as the receipt; refusal with the entitled role named; no confidence routing. [draft]

## S1.4 Tools
Writer: append to the register store and to a product's H0 gate section — nothing else; no delete, no update. Notifier: read the register; send internal notifications. Deliberately absent: merge, edit, any read of product content beyond H0 gate sections, any outbound. [draft]

## S1.5 Knowledge and retrieval
The register (Tier A, the system of record it maintains); products' H0 gate sections (write-only for it, read for the gates view); the Workflow's role entitlements. No precedence rule — conflicts surface (S1.7 §C). [draft]

## S1.6 Prompts
Only the optional notification phrasing has a prompt; versioned; a failed wording suite falls back to typed facts. [draft]

## S1.7 Message schemas and protocol invariants
```
Instruction  { instruction_id; instructor_id; instructor_role; record_type: GATE | REGISTRY | EXCEPTION; product_id; payload (typed per record_type); timestamp }
Record       { record_id; instruction_id; instructor_id; record_type; product_id; payload; written_at; status: WRITTEN | CONFLICT }
Notification { exception_id; product_id; expiry; owner; facts_only: true }
```
SCHEMA-INV-01 a Record cannot be constructed without instruction_id and instructor_id. PROTO-INV-01 one instruction → one record; RECORDED reachable only from VALIDATED. PROTO-INV-02 every write ledgered with the trace id. APPEND-INV-01 no update or delete path exists. **Conflict handling (§C):** two instructions for the same gate or exception in the same window → both written with status CONFLICT; both instructors and the Risk Officer notified; no outcome until a resolving instruction; no precedence rule. [draft]

## S1.8 Key design decisions
| Decision | Options | Choice | Rationale |
|---|---|---|---|
| Model in the write path | Yes; no | No | VERB-INV is verifiable by type only if nothing rewrites the payload |
| Storage | Editable table; append-only store | Append-only | INSTR-INV; history shows corrections |
| Conflicts | Last write wins; surface | Surface | S1.7 §C; the Registrar decides nothing |
| Phrasing of notifications | Model; typed facts | Typed facts with optional phrasing and fallback | NODECIDE-INV |

[draft — PB §4]

## S1.9 Technology stack
GitHub repository as the register's store (versioned files) and products' H0 gate sections; a small service on the runner; the reference harness for the notifier's optional model call. [draft; decision 2026-09-13 GitHub]

## S1.10 Composition
Reads: the Assembler's registry pre-entry files; the Workflow's gate records. Writes: the register; products' H0 gate sections. The Assembler reads the Registrar's records into the gates view — read-only. [PB §2]
