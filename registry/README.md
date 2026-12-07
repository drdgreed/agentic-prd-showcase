# `registry/` — the Registrar's store

**The append-only record of the firm's agentic products: which ones exist, what each gate decided, and which exceptions are open and when they expire. Written only by the Registrar, only on a named human's instruction. Read by the Assembler for its gates view, and never written by it.**

---

## What will be here

The folder holds only this README until the first instruction is recorded. The Registrar creates the files on first write:

| File | Holds | Written by |
|---|---|---|
| `register.jsonl` | Registry records (a product's name, tier, form, class, sponsor) and exception records (id, text, expiry, owner) — one JSON object per line, which is what the `.jsonl` ending means | `registrar.py instruct`, on the AI Risk Officer's instruction |
| `gates/<product>.jsonl` | Gate records for one product (gate, outcome, date) — one per line | `registrar.py instruct`, on an AI Governance Board member's instruction |
| `ledger.jsonl` | One line per write (what, when, on whose instruction, whether the diff was empty) and one per scan (when, the lead window, how many exceptions were listed) | `registrar.py instruct` and `registrar.py scan` |

Every record carries the instruction that produced it, the instructor's identity and role, a hash-based record id, a timestamp, a status (`WRITTEN` or `CONFLICT`), and a trace id field — filled from `HARNESS_TRACE_ID` when the caller sets it, otherwise empty.

---

## The rules of the store

```mermaid
flowchart LR
    HUMAN(["A named, entitled human"]) -->|instruction| REG["Registrar<br/><i>no model · validates · appends</i>"]
    REG -->|append only| STORE[("registry/<br/>register.jsonl · gates/*.jsonl · ledger.jsonl")]
    ASM["Assembler<br/><i>gates view</i>"] -. read only .-> STORE
    X["Anyone else"] -. "no sanctioned write path<br/>(GitHub path rule pending)" .-> STORE

    classDef agent fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef store fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    classDef no fill:#fbe9e4,stroke:#c25a3c,color:#8a3a22
    class REG,ASM agent
    class STORE store
    class X no
```

- **Append-only.** Files are opened only for appending. Nothing is updated, deleted or truncated. A correction, an extension, even a conflict mark is a new line; the original stands.
- **One writer.** The [Registrar](../registrar/) writes here and nowhere else in the repository except a product hub's H0 gate lines. The [Assembler](../skills/) reads `register.jsonl` and `gates/` to build its portfolio gates view and is forbidden — by its own specification, its harness binding, and a test that checks file timestamps — from writing here.
- **Verbatim.** What is written equals what was instructed; the receipt's empty diff is the proof.
- **No decisions.** A gate outcome is one of three fixed values — approved, approved with conditions, returned. An exception is extended only by a new instructed exception record. The store records what humans decided; it never decides.

---

## Why it is empty

Products enter the registry in two steps. At Workflow stage W0, the Assembler writes a *pre-entry* — a file inside its run directory and the product's intake packet, never a registry write. The real entry is created when the AI Risk Officer instructs the Registrar, after Gate 2. No product has reached that point: the Assembler and the Registrar carry pre-entry identities (`gov-assembler`, `gov-registrar`), PCE's hub says "Not yet registered", and no gate has been formally recorded.

---

## Good to know

- Nothing in the repository yet *prevents* another writer: "only the Registrar" is enforced today by the Registrar's tests and the Assembler's seam test, and will be enforced by a GitHub path rule (CODEOWNERS or a ruleset) that [`../PUSH.md`](../PUSH.md) lists as a to-do.
- The Registrar can also mirror a gate record into the product's own hub (`--h0`), so a product's set carries its gate history alongside the store.
