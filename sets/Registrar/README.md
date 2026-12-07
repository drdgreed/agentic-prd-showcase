# `sets/Registrar/` — the Registrar's document set

**The third worked example of the Standard, and the specification of the only component allowed to write the firm's portfolio-level records — on a named human's instruction, verbatim, and never on its own judgment.**

The Registrar records the outcome of a gate into a product's hub and into the registry; maintains the register of agentic products; tracks exceptions and their expiry; and notifies owners before an exception expires. Its safety property: *no record it writes exists without a named human's instruction for that record, and no record it writes is anything but what the human instructed.* It decides nothing, extends nothing, and classifies nothing.

This folder is the specification. The running service — about 160 lines of Python with no AI model in it — is in `../../registrar/`, and the store it writes to is `../../registry/`.

---

## What is here

| File | What it is | Version |
|---|---|---|
| [`REG_00_Index.md`](REG_00_Index.md) | Start here — table of artifacts and reading order | 1.0 |
| [`REG_H_Hub.md`](REG_H_Hub.md) | The Agentic PRD, H0–H14, written to Standard v3.9 | 1.0 |
| [`REG_S1_Design_Record.md`](REG_S1_Design_Record.md) | A deterministic service — validator, writer, notifier — with no model in the write path; the schemas for an instruction, a record and a notification | 1.0 |
| [`REG_S2_Evaluation_Specification.md`](REG_S2_Evaluation_Specification.md) | Suites at zero tolerance: verbatim, append-only, decision, conflict, scope | 1.0 |
| [`REG_S3_Identity_Access_Security.md`](REG_S3_Identity_Access_Security.md) | The identity `gov-registrar` and the Class 4 write controls: deny-by-default production writes except the two owned record types | 1.0 |
| [`REG_S4_Risk_Jurisdiction_Compliance.md`](REG_S4_Risk_Jurisdiction_Compliance.md) | Minimal tier; the only personal data held is role holders' names | 1.0 |
| [`REG_S5_Operations.md`](REG_S5_Operations.md) | Halting it means disabling the writer's credential and the notifier schedule | 1.0 |
| [`REG_S6_Iteration_Change_Record.md`](REG_S6_Iteration_Change_Record.md) | Release history — including 1.0.1, "service built", on 2026-09-14 | 1.0 |
| [`REG_M/`](REG_M/) | Machine-readable spec: three capability specs, `das.yaml`, `AGENTS.md`, the requirements register | 1.0 |
| [`REG_Harness_Binding/binding.md`](REG_Harness_Binding/binding.md) | The binding draft: deny every write path except the two owned ones | 1.0 |
| `gate_report.json` | The last nine-gate result: PASS, zero findings | — |

Only the index, the hub and S3 have `.docx` twins; the other spokes are Markdown only.

---

## Why a second agent at all

The Assembler's safety property forbids it from changing the system of record. Writing a gate signature, an exception or a registry entry is exactly that kind of change. So the platform has two products with a declared seam: the Assembler drafts and may only read the registry; the Registrar writes the registry and may not draft anything. One writer per record.

```mermaid
sequenceDiagram
    actor Board as AI Governance Board member
    participant R as Registrar
    participant Store as registry/gates/(product).jsonl
    participant Hub as Product hub, H0
    Board->>R: instruction (who, which product, payload {gate, outcome, date})
    R->>R: validate — required fields, entitled role,<br/>closed vocabulary, no personal data, no recommendation
    alt refused
        R-->>Board: "refused: …" (exit code 3)
    else accepted
        R->>Store: append the record, verbatim
        R->>Hub: append one line under "Gate records" (when a hub path is given)
        R-->>Board: receipt {record_id, diff: {}, status: WRITTEN, notify: []}
    end
    Note over R,Store: If another person recorded a different outcome for the same gate within 24 hours,<br/>both records are marked CONFLICT and the receipt lists who to notify.
```

---

## The three invariants

| Invariant | In plain words |
|---|---|
| `INSTR-INV` | No record without a named human's instruction. Every record carries the instruction id and the instructor's identity and role. |
| `VERB-INV` | The record equals the instruction, byte for byte — proved by a diff receipt that must be empty. Verified by type, not by prose. |
| `NODECIDE-INV` | It decides no gate, extends no exception, classifies no product. In the built service a gate outcome must be one of three fixed values — approved, approved with conditions, returned; anything else is refused with *the Registrar does not interpret*. |

**Boundaries (hub H9)** — the fixed yes/no questions every hub answers. This is the one set in which the question *may the system act in a source system?* is answered **Yes — those records only**: the registry and products' H0 gate records, on instruction, append-only. Everything else is No: recommend, communicate externally, cross tenants, process personal data beyond role holders' names, self-modify. Free-form exclusions: drafting any document (that is the Assembler's), running any evaluation of a product, any write outside the two owned record types.

**Delegation authority (hub H8).** Deciding, recommending, communicating outside the platform, crossing tenants, processing personal data and self-modifying are PROHIBITED — the first of these enforced by *no tool path; no model in the write path*. Writing a gate record and writing a registry or exception record are HITL-REQUIRED, where "the instruction is the approval" and the instructing human is the human of record. Notifying an owner before an exception expires is AGENT-DIRECTED: facts only, sampled.

---

## Inside `REG_M/`

| Path | What it guarantees |
|---|---|
| [`specs/instruction/spec.md`](REG_M/specs/instruction/spec.md) | A record cannot be constructed without an instruction id and an instructor; one instruction produces one record; only entitled roles may instruct; disagreeing instructions surface as a conflict |
| [`specs/no-decision/spec.md`](REG_M/specs/no-decision/spec.md) | No gate is decided, no exception extended, no product classified; "extend it" is itself recorded as the human's decision; notifications carry facts only |
| [`specs/verbatim/spec.md`](REG_M/specs/verbatim/spec.md) | The written record equals the instruction payload with an empty diff as receipt; no model in the write path |
| [`specs/das.yaml`](REG_M/specs/das.yaml) | The delegation authority table as data — six PROHIBITED, two HITL-REQUIRED, one AGENT-DIRECTED |
| [`AGENTS.md`](REG_M/AGENTS.md) | Standing instructions and boundaries |
| [`traceability.csv`](REG_M/traceability.csv) | The requirements register |

---

## Where it sits under the rules

- **Form: Full**, by T1, T2 (it acts in a source system) and T7 (its records govern every other agentic system's gates and exceptions). **CRISP-AG Class 4** — it alters production state, the registry, by definition.
- **Identity:** pre-entry `gov-registrar`; sponsor AI Delivery. Owner: David Reed.
- **Enforcing share: 89%** — 8 of 9 requirements carried by mechanisms that can refuse.
- **Who may instruct what:** a gate outcome only from the AI Governance Board; a registry entry or exception only from the AI Risk Officer. The Workflow's roles are the entitlement list.

---

## Status

The specification is v1.0 (2026-09-13). The service was built the next day — `registrar/scripts/registrar.py`, nineteen adversarial checks passing — and S6 records that as release 1.0.1. On 2026-09-20 the service was hardened against the Agentic Security Specification (SEC-02 identifier validation and path confinement, SEC-03 replay protection, SEC-04 hash-chained tamper-evidence); the suite now has 47 checks, and CI runs `registrar.py verify` on the store. The set's S6 does not yet record that change. Gate 3 has not convened, and the store is empty: no gate decision has yet been recorded through the Registrar, and the products are either pre-entries in intake packets or not yet registered at all.

---

## Good to know

- The hub's first section still says "no code exists"; S6 says the service was built. The hub was not bumped past 1.0 — the code and S6 are current.
- The exact shape of the "gate section" the Registrar writes into a product's hub is an open question in the hub (OQ-1). The built service places a line under a marker it creates just before H1; no committed hub carries one yet.
- `REG_M/README.md` describes a `changes/` folder; none exists yet — this set has had no change deltas.
- The Registrar's W0 packet skeleton lives in the platform brief in `../../design/Assembler/`, not in a design folder of its own.
