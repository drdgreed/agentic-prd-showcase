# `kit/` — the Agentic PRD Assembly Kit

**What a person — or the Assembler — uses to write a document set: a step-by-step playbook, eleven blank templates, the UI reference, and `gates.py`, the nine automated quality checks — seven of which every set must pass.**

The Kit is deliberately small. The [Standard](../standards/) says *what* a set must contain; the Kit says *how to write one*, in what order, and how to know it is done. It assumes you have met the words hub, spoke and M — the Standard's README introduces them.

---

## What is here

| File | What it is |
|---|---|
| [`Agentic_PRD_Assembly_Playbook_v1.3.md`](Agentic_PRD_Assembly_Playbook_v1.3.md) | The procedure, v1.3 (2026-09-14): ingest the source, fill the proportionality worksheet, write the hub in a fixed order, write the spokes, generate M, generate the index, run the quality gates. Also the provenance rule and its tag-scoping detail (§2.1). |
| `Agentic_PRD_Assembly_Playbook_v1.3.docx` | The playbook as a Word file. |
| [`templates/`](templates/) | Eleven blank skeletons — see below. Each heading carries a comment saying what goes under it. |
| [`gates.py`](gates.py) | The nine quality gates as a program. Point it at a set folder; it prints PASS or FAIL per gate and writes a JSON report. |

The Assembler's Skill carries byte-identical copies of `gates.py` and `templates/` (in [`../skills/assembler/`](../skills/assembler/)); a test in its suite fails if the two copies of `gates.py` ever differ.

---

## The one rule everything else follows: provenance

Every substantive statement in a hub or spoke carries one of two tags:

- **`[SRC §x]`** — grounded in the source specification at the cited location.
- **`[draft]`** — written to fill a section the source does not cover, for a human to confirm.

From that rule follow five more: never invent a number; never invent or renumber an ID; never upgrade a classification; never restate (cite the hub by ID instead); and only the hub makes claims. The playbook puts it bluntly: *an untagged assertion is a defect; a section left blank is a defect; a section filled with untagged invention is a worse defect.*

**Tag scoping (§2.1)** says how far one tag reaches. A tag on a heading, on the first paragraph under it, or on the last paragraph of the block covers that whole block of prose — up to the next heading of the same or higher level. A table is covered only by a tag immediately before or after it, or in a provenance column of its own; so an untagged table row cannot hide inside an otherwise-tagged section. Generated files (M, the binding, the index, `AGENTS.md`) inherit their provenance from generation and are not audited line by line.

---

## The procedure, in seven steps

```mermaid
flowchart LR
    S1["1 · Ingest and map<br/><i>read the whole source ·<br/>section map · ID inventory · gap list</i>"]
    S2["2 · Proportionality worksheet<br/><i>T1–T7 · agent class · Full or Lite</i>"]
    S3["3 · Write the hub<br/><i>H4, H3, H9, H12, H10, H11, H6, H5,<br/>H8, H6 Interface, H7, H2, H13, H1, H14, H0</i>"]
    S4["4 · Write the spokes<br/><i>S1–S6, citing hub IDs</i>"]
    S5["5 · Generate M<br/><i>traceability.csv · specs · AGENTS.md ·<br/>README · a change delta</i>"]
    S6["6 · Generate the index"]
    S7{"7 · Quality gates<br/><i>gates.py</i>"}
    S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7
    S7 -->|pass| DONE(["Deliver for review"])
    S7 -->|fail| FIX["Fix the finding — never<br/>the gate"] --> S7

    classDef step fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef gate fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    classDef done fill:#e6f4ef,stroke:#2f7d5b,color:#1f5a41
    class S1,S2,S3,S4,S5,S6 step
    class S7,FIX gate
    class DONE done
```

The hub's write order looks odd until you see the reason: the sections with the most unknowns come first, so that later sections can cite earlier ones. Governing invariants (H4) and purpose (H3) before requirements (H10); the press release (H1) written near the end, in customer language, from what H2–H4 and H9 have established; then the claims matrix (H14) and, last, document control (H0).

---

## The eleven templates and the UI reference

| Template | Produces |
|---|---|
| [`HUB_TEMPLATE.md`](templates/HUB_TEMPLATE.md) | The hub, H0–H14, with the write order and a fill rule under every heading |
| [`S1_TEMPLATE.md`](templates/S1_TEMPLATE.md) … [`S6_TEMPLATE.md`](templates/S6_TEMPLATE.md) | The six spokes, every required subsection present |
| [`M_README_TEMPLATE.md`](templates/M_README_TEMPLATE.md) | M's index — layout, spec format, mapping back to the hub |
| [`AGENTS_TEMPLATE.md`](templates/AGENTS_TEMPLATE.md) | M's `AGENTS.md` — standing instructions and the six non-negotiable boundaries for any agent working in the repo |
| [`INDEX_TEMPLATE.md`](templates/INDEX_TEMPLATE.md) | The set's index — provenance legend, table of artifacts, reading order |
| [`traceability_template.csv`](templates/traceability_template.csv) | The header row of the requirements register |
| [`UI_REFERENCE.md`](templates/UI_REFERENCE.md) | Not a blank template: the fixed UI reference, copied unchanged into every M folder by the Assembler (change ui-reference; its home is here, design D15) |

Every spoke template opens with the same reminder: *every statement carries a tag; never invent a number or an ID; cite the hub by ID, never restate; a section the source does not cover is filled with a tagged draft or "not stated in source", never left blank.*

---

## The nine quality gates

`gates.py` reads every Markdown file in a set (except diagrams, templates and any embedded skill) and runs nine checks. Seven are *blocking* — a failure means the set is not done. Two report but do not block, unless you pass `--strict`.

| Gate | Blocking | What it catches, in plain words |
|---|---|---|
| `provenance` | yes | A sentence in the hub or a spoke with no `[SRC §x]` or `[draft]` tag covering it |
| `id_audit` | yes | An identifier used somewhere that is not in the traceability CSV or a change delta — an invented ID |
| `number_audit` | no | A figure — a dollar amount, a percentage, a count of three or more digits — in an untagged block |
| `link_audit` | yes | A relative link to a file that does not exist |
| `claims_audit` | yes | The word "defensible" used anywhere but the honest-claims matrix, or a hub with no claims matrix at all |
| `boundary_audit` | yes | An H9 boundary answered **No** with no `[negative]` scenario in M to test it |
| `invariant_audit` | yes | A governing invariant in H4 that has no negative journey in H6, or that appears in no spec in M |
| `restatement` | no | The same long sentence appearing in two files — one statement, one place |
| `sections` | yes | A missing required section: H0–H14 in the hub (with its roster, worksheet and self-check); every required subsection in the spokes (S1.1–S1.10, S2.1–S2.10, S3.1–S3.6 including S3.1a, S4.1–S4.7, S5.1–S5.6, S6.1–S6.4); and M's README, AGENTS.md, traceability CSV, at least one spec and one `das.yaml` |

Run it on a set — always pass `--report`, because the default writes `gate_report.json` into whatever folder you are standing in:

```bash
python3 kit/gates.py sets/PCE --report /tmp/pce_gates.json
```

```
provenance       PASS  checked=535   findings=0  (blocking)
id_audit         PASS  checked=126   findings=0  (blocking)
number_audit     PASS  checked=53    findings=0
...
RESULT PASS -> /tmp/pce_gates.json
```

Exit code 0 means every blocking gate passed; 2 means at least one failed. The JSON report lists every finding with the file — or, for the boundary and section checks, the part of the set — it was found in.

The gates are themselves tested by trying to break them: a suite in the Assembler's tests sabotages a passing set eight different ways and checks that the right gate trips each time. Two holes that suite found in the tag-scoping rule are what produced Playbook v1.3.

---

## Playbook checklist versus code

The playbook's Step 7 lists eleven quality-gate rows. Nine are the gates above. The other two — the completeness questions and the reader-test kit — are the Standard's human process gates (§8.1 and §8.2): they are recorded in the set, but no program can run them for you.

---

## Good to know

- The Kit is for authors working by hand. The full runtime — orchestrator, ingest, interview, views, branch writer, reader test, and eight adversarial suites — lives in the [Assembler's Skill](../skills/).
- `gates.py` skips any file named `README.md` for the provenance and number audits (it is treated as generated), but still checks its links, IDs and claim language — which is why a README inside a set folder must not contain an ID it invented or a dead link.
- The templates' header lines cite the Standard editions they were last aligned to (v3, v3.6, v3.8); their *section lists* match what `gates.py` requires today.
