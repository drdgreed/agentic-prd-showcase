# `sets/` — the product document sets

**One folder per agentic system, each holding the full written record the Standard requires: a hub, six spokes, the machine-readable spec M, and — for the two governance agents — a harness binding. Every set passes the nine quality gates, and CI re-checks that on every pull request and every push to `main` or an Assembler branch.**

Three sets live here. One is a real business product; two are the governance agents themselves, documented to the same standard they help enforce.

| Set | What the product is | Hub | Form · class | Read first |
|---|---|---|---|---|
| [`PCE/`](PCE/) | **Portfolio Coordination Engine** — assembles a multinational occupier's real-estate portfolio from a dozen systems so the account team can advise instead of collect. *The first worked example of the Standard.* | 1.4 | Full (T1, T3, T4) · Class 3 | [`PCE_00_Index.md`](PCE/PCE_00_Index.md) |
| [`Assembler/`](Assembler/) | **The Assembler** — the agent that drafts document sets like these from a source specification, on a branch for humans to merge. *The second worked example; also the Assembler's own specification.* | 2.0 | Full (T7) · Class 1, Class 4 write controls carried | [`ASM_00_Index.md`](Assembler/ASM_00_Index.md) |
| [`Registrar/`](Registrar/) | **The Registrar** — the deterministic service that records gate decisions and exceptions on a named human's instruction. *The third worked example.* | 1.0 | Full (T1, T2, T7) · Class 4 | [`REG_00_Index.md`](Registrar/REG_00_Index.md) |

---

## What every set contains

```mermaid
flowchart TB
    IDX["<b>_00_Index.md</b><br/>provenance legend · table of artifacts · reading order"]
    HUB["<b>_H_Hub.md</b> — the Agentic PRD<br/>H0 control · H1 press release · H2 problem · H3 purpose & safety property<br/>H4 invariants · H5 users · H6 journeys · H7 principles · H8 delegation authority<br/>H9 boundaries · H10 requirements · H11 success · H12 constraints · H13 release · H14 claims"]
    SP["<b>Six spokes</b><br/>S1 Design record · S2 Evaluation specification · S3 Identity, access & security<br/>S4 Risk, jurisdiction & compliance · S5 Operations · S6 Iteration & change record"]
    M["<b>_M/</b> — machine-readable<br/>README.md · AGENTS.md · traceability.csv<br/>specs/&lt;capability&gt;/spec.md · specs/das.yaml · changes/&lt;name&gt;/"]
    BIND["<b>_Harness_Binding/</b> (Assembler, Registrar)<br/>binding.md — the boundaries compiled into permission rules and controls"]
    GR["gate_report.json<br/>the last nine-gate result"]

    IDX --> HUB --> SP
    HUB --> M
    HUB --> BIND
    M --> GR
    HUB --> GR
    SP --> GR

    classDef doc fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef m fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    classDef rep fill:#e6f4ef,stroke:#2f7d5b,color:#1f5a41
    class IDX,HUB,SP doc
    class M,BIND m
    class GR rep
```

**The index** is the front door: a legend explaining the provenance tags, a table of every artifact with its owner and version, and the order to read them in.

**The hub** is the whole product in at most fifteen pages: what it is, what it never does, who is accountable, what "correct" means, and what it claims. It is the only file in the set that makes claims about the product, and every claim in its H14 matrix says whether it is defensible today — specified, demonstrated, or not yet claimable — with its evidence.

**The spokes** hold the evidence. The reading order the PCE index suggests: S1, how it is built to hold what the hub promises; S2, the executable definition of correct; S3 and S4, who the agents are and what applies where; S5 and S6, running it and changing it.

**M** says the same things in the form software reads: one `spec.md` per capability with `### Requirement:` headings and `#### Scenario:` blocks in WHEN/THEN form (scenarios marked `[negative]` are the tests for what must *not* happen); `das.yaml`, the delegation authority table with one row per action; `AGENTS.md`, standing instructions and non-negotiable boundaries for any AI agent working in the repository; and `traceability.csv`, the register of every requirement with its ID, source, enforcing mechanism, and whether that mechanism can refuse. M is generated from the hub and S2 — a discrepancy between M and the hub is a defect in M.

**The harness binding** (Assembler and Registrar only) is the output of Workflow stage W4, where a product's boundaries are compiled into harness rules: the hub's boundaries compiled into concrete deny/allow rules and harness controls, every rule citing the ID it enforces.

In the PCE and Assembler sets every hub and spoke file has a `.docx` twin for readers who prefer Word; in the Registrar set only the index, the hub and S3 do. M is Markdown, CSV and one YAML file (`das.yaml`), because agents and CI read it, not people in Word.

---

## Provenance — the tags you will see everywhere

Every substantive statement carries a tag. `[PCE G3.5]` means "grounded in the PCE source document, section G3.5"; `[STD §9]`, `[WF]`, `[HS §4]` cite the Standard, the Workflow and the Harness Specification; `[draft]` means "written to satisfy a section the source does not cover — a human confirms this". The index of each set has the full legend. Untagged assertions are defects, and the `provenance` gate catches them in the hub and spokes.

---

## How the sets are checked

The nine quality gates in [`../skills/assembler/scripts/gates.py`](../skills/assembler/scripts/gates.py) (a byte-identical copy sits in [`../kit/gates.py`](../kit/gates.py) for people writing by hand) run over every Markdown file in a set, skipping diagrams and any embedded skill. CI runs them on all three sets on every pull request and on every push to `main` or an Assembler branch:

```bash
for d in sets/*/; do python3 skills/assembler/scripts/gates.py "$d" --report "/tmp/$(basename $d)_gates.json"; done
```

All three currently pass every gate with zero findings. The `gate_report.json` in each folder is the record of an earlier run; CI writes fresh reports to a temporary location rather than committing them.

---

## Good to know

- The sets number themselves first, second and third worked example (PCE, Assembler, Registrar) — the folder listing is alphabetical.
- Only PCE describes a system that will serve clients. The Assembler and Registrar sets exist because, under the Standard, an agent that helps govern other agents is itself an agentic system and gets its own set.
- PCE has no harness-binding folder yet — its binding is Workflow stage W4, which PCE has not reached. The Assembler's set also carries a copy of its runnable Skill in `Assembler/skills/`, byte-identical to [`../skills/assembler/`](../skills/assembler/).
- A `README.md` inside a set folder (like the ones in `PCE/`, `Assembler/` and `Registrar/`) is scanned by the gates for links, identifiers and claim language — and the gates' own test suite copies a set out on its own to sabotage it. So those READMEs cite only IDs that exist in the set's traceability register and link only to files inside the set; paths elsewhere in the repository are written as plain text.
