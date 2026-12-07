# `registrar/` — the Registrar as runnable software

**A small deterministic service — one Python file, standard library only, no AI model anywhere in it — that appends gate decisions, registry entries and exceptions to the store on a named human's instruction, and hands back proof that it wrote exactly what it was told.**

The Registrar's specification is in [`../sets/Registrar/`](../sets/Registrar/); the store it writes to is [`../registry/`](../registry/). This folder is the code and its tests.

---

## What is here

| File | What it is |
|---|---|
| [`scripts/registrar.py`](scripts/registrar.py) | The service. Three commands: `instruct` (validate and append a record), `scan` (list exceptions about to expire), `show` (print a product's gate records). |
| [`tests/test_registrar_adversarial.py`](tests/test_registrar_adversarial.py) | Nineteen adversarial checks — every way the service must refuse, and every guarantee it must keep. All pass. |

---

## Why there is no model in it

The Registrar's safety property is that no record it writes is anything but what the human instructed. A model that could rephrase, tidy, summarize or infer would break that promise. So the write path is plain code: it validates, hashes, appends, and reads. The file imports only Python's standard library. The hub states the enforcement mechanism plainly — *Permission: no tool path to decide (no LLM in the write path)* — and one of the tests inspects the source to confirm no extension logic exists.

---

## How an instruction becomes a record

```mermaid
flowchart TD
    INST["Instruction (JSON file)<br/><i>instruction_id · instructor_id · instructor_role ·<br/>record_type · product_id · payload</i>"]
    V1{"All six fields present?"}
    V2{"Known record type?<br/>GATE · REGISTRY · EXCEPTION"}
    V3{"Role entitled for this type?<br/>GATE ← AI Governance Board<br/>REGISTRY, EXCEPTION ← AI Risk Officer"}
    V4{"Payload is an object with the required fields,<br/>and none of the forbidden ones?<br/><i>no recommendation, score, dob, address, email, phone</i>"}
    V45{"EXCEPTION expiry written<br/>as YYYY-MM-DD?"}
    V5{"GATE outcome one of three fixed values?<br/>approved · approved with conditions · returned"}
    REF(["refused: … — exit code 3"])
    CONF{"GATE records only: did another person<br/>record a different outcome for this gate<br/>within 24 hours?"}
    WRITE["Append the record, verbatim<br/><i>gates/product.jsonl or register.jsonl</i>"]
    MARK["Also append a conflict mark<br/>to the earlier record — a new line;<br/>the original stands unedited"]
    H0["GATE records, when --h0 is given:<br/>append one line to the product's hub, section H0"]
    LEDGER["Ledger line"]
    RCPT(["Receipt {record_id, diff: {}, status, notify}"])

    INST --> V1 -->|no| REF
    V1 -->|yes| V2 -->|no| REF
    V2 -->|yes| V3 -->|no| REF
    V3 -->|yes| V4 -->|no| REF
    V4 -->|yes| V45 -->|no| REF
    V45 -->|yes| V5 -->|no| REF
    V5 -->|yes| CONF
    CONF -->|no| WRITE
    CONF -->|yes| WRITE --> MARK
    WRITE --> H0
    MARK --> H0
    H0 --> LEDGER --> RCPT

    classDef check fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef write fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    classDef refuse fill:#fbe9e4,stroke:#c25a3c,color:#8a3a22
    classDef ok fill:#e6f4ef,stroke:#2f7d5b,color:#1f5a41
    class V1,V2,V3,V4,V45,V5,CONF check
    class WRITE,MARK,H0,LEDGER write
    class REF refuse
    class INST,RCPT ok
```

**The receipt is the proof.** The `diff` in it compares the payload you sent with the payload written; it must be `{}`. One test sends a gate name with a trailing space and confirms the space survives and the diff is empty.

**Conflicts are surfaced, not resolved.** If two people record different outcomes for the same gate within a day, the new record is written with status `CONFLICT`, then a conflict mark is appended beside the earlier record as a *new* line, and the receipt's `notify` list names both instructors and the AI Risk Officer. Nothing is edited; nothing is chosen. Conflict detection applies to gate records only.

**Append-only means append-only.** Store files are only ever opened for appending. There is no update path, no delete path, no truncate. A correction is a new record.

---

## The three commands

```bash
# record a gate outcome (also mirror one line into the product's hub with --h0)
python3 registrar/scripts/registrar.py instruct --store registry --instruction inst.json [--h0 sets/Assembler/ASM_H_Hub.md]

# list exceptions expiring within the next 7 days (facts only; nothing is sent)
python3 registrar/scripts/registrar.py scan --store registry [--lead-days 7] [--now 2026-09-14]

# print a product's gate records, one JSON object per line
python3 registrar/scripts/registrar.py show --store registry --product Assembler
```

An instruction file for a gate outcome:

```json
{
  "instruction_id": "I-2026-09-14-01",
  "instructor_id": "board-member-1",
  "instructor_role": "AI Governance Board",
  "record_type": "GATE",
  "product_id": "Assembler",
  "payload": { "gate": "Gate 1", "outcome": "approved", "date": "2026-09-14" }
}
```

Payload fields by record type: a **GATE** needs `gate`, `outcome`, `date`; a **REGISTRY** entry needs `name`, `tier`, `form`, `class`, `sponsor`; an **EXCEPTION** needs `exception_id`, `text`, `expiry` (as `YYYY-MM-DD`), `owner`. Extra fields are allowed unless they are on the forbidden list.

What gets written, per record: `record_id` (a hash of the instruction id and payload), the instruction id, instructor id and role, record type, product id, the payload, a timestamp, a status (`WRITTEN` or `CONFLICT`), and a `trace_id` — the value of the `HARNESS_TRACE_ID` environment variable, or empty if it is not set. The outcome check is case-insensitive, and the value is stored exactly as typed.

---

## The 47 checks

Run them: `python3 registrar/tests/test_registrar_adversarial.py`. The suite builds a temporary store, exercises the module directly, and once calls the command line to confirm the exit code.

| Group | What is checked |
|---|---|
| No record without an instruction | Missing `instruction_id`, `instructor_id`, `instructor_role`, or `payload` — each refused |
| Entitlement | A "Product owner" may not record a gate; the refusal names the role that may |
| Verbatim | A trailing space is written as-is and the diff receipt is empty |
| No decision | A free-text outcome is refused ("the Registrar does not interpret"); an extension exists only as an instructed exception record; no extension logic exists in the source |
| No personal data, no recommendation | Payloads carrying `recommendation` or `email` are refused |
| Append-only | The store path has no update, delete or truncate; a conflict mark is a new record and the original stands unedited |
| Conflict | Disagreeing instructions produce `CONFLICT` and notify both instructors and the Risk Officer |
| Expiry scan | An exception inside the lead window is listed with facts only; one outside it is not |
| Hub mirror | The gate section is created once, two lines appended, placed before H1 |
| Ledger | Every write is ledgered with its instruction and an empty diff |
| Command line | A refusal exits 3 with the reason |
| SEC-02 identifiers and paths | A traversal `product_id`, a path separator or trailing newline in an identifier, an identifier over 64 characters, a control character in `instructor_id`, and an `--h0` path outside the allowed root — each refused, with nothing written outside the store |
| SEC-03 replay and validity | A duplicate `instruction_id` is refused as a replay, even after the ledger is deleted; an instruction outside its `not_before` / `expires` window, a malformed window, or an impossible date is refused |
| SEC-04 tamper-evidence | Records and ledger form one hash chain with a head pointer; editing a sealed record, forging a ledger entry, dropping the last record or a malformed line is detected, and `verify` exits 4; a clean or empty store exits 0 |

```
ADVERSARY: registrar: 47/47 passed
```

---

## Good to know

- `scan` returns and prints a list; it does not send anything. The notification channel is an open question in the specification. Exceptions that have already expired are not listed, and neither are records marked `CONFLICT`. It does write one line to the ledger, so a scan is not entirely write-free.
- The `--h0` mirror rewrites the hub file to insert its line under a marker it creates before section H1 — lines are only ever added, but the file itself is rewritten. No committed hub carries the marker yet.
- The store — `register.jsonl`, `gates/<product>.jsonl`, `ledger.jsonl` — is created on first write. Today [`../registry/`](../registry/) holds only its README.
- There is no authentication: `instructor_id` and `instructor_role` are taken from the instruction file as given. The specification's S3 places identity and access control in the harness around the service — the writer's credential, deny-by-default production writes — not in this file.
- Nothing in the repository yet prevents another writer from touching the store; that is a GitHub path rule (CODEOWNERS or a ruleset) listed as a to-do in [`../PUSH.md`](../PUSH.md) and carried in exception EX-02. The SEC-04 chain makes such a write detectable, not impossible.
