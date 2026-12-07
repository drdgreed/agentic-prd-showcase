# `workflow/` — the Agentic Delivery Workflow

**The route every agentic product takes from first request to a monitored system in production: eight stages, W0 to W7 — seven closed by a gate that a named role approves against evidence, and one, the build stage, where the evidence itself is the gate.**

The Workflow invents no new rules. It stitches four existing documents — the Agentic PRD Standard (what a document set contains), CRISP-AG (the governance framework), SDD (the specification method), and the Harness Specification (the runtime controls) — into one pipeline, decides which of them owns which question, and "adds nothing they already say."

---

## What is here

| File | What it is |
|---|---|
| [`workflow.yaml`](workflow.yaml) | **The source of truth.** The eight stages with their inputs, outputs, exit checks and approvers; the twelve roles; the change gate; which document owns which domain. Version 1.11. Software reads this file — the Assembler's orchestrator loads it at the start of every run. |
| [`Agentic_Delivery_Workflow_v1.11.md`](Agentic_Delivery_Workflow_v1.11.md) | The human-readable document, v1.11 (review draft, accepted by its owner 2026-11-03): v1.10.1 with the Responsible AI items RAI-20..28. Its §2 stage table and §5 stage specifications are **generated** from the YAML; the prose around them is hand-written. |
| [`Agentic_Delivery_Workflow_v1.11.docx`](Agentic_Delivery_Workflow_v1.11.docx) | The Word file, v1.11, built from the Markdown with `md2docx.js` (command below). Same content as the Markdown, with a table of contents. The v1.10.1 and v1.10 Word editions are in [`../archive/`](../archive/). Edits made directly in Word are not carried back to the Markdown, so edit the Markdown or the YAML and rebuild. |
| [`generate.py`](generate.py) | Builds the Markdown document from `workflow.yaml`, the template, and the PCE notes. Run it from inside this folder: `cd workflow && python3 generate.py`. |
| [`workflow_body_template.md`](workflow_body_template.md) | The hand-written prose with two placeholders, `{{STAGE_TABLE}}` and `{{STAGE_SPECS}}`, where the generated sections go. Edit prose here; edit stages in the YAML; never edit the generated `.md` directly. |
| [`pce_notes.yaml`](pce_notes.yaml) | Eight short notes — one per stage — on where the PCE worked example stands at that gate. `generate.py` drops each one under its stage. |
| [`md2docx.js`](md2docx.js) | A Node script that turns the Markdown into Word: `node md2docx.js <src.md> <out.docx> [footer text] [toc\|notoc]`. Needs the `docx` package (9.8.1, as installed in `apps/prd-studio/node_modules`; run with `NODE_PATH` pointing there). The v1.10.1 edition was built with `node md2docx.js Agentic_Delivery_Workflow_v1.10.1.md Agentic_Delivery_Workflow_v1.10.1.docx "Agentic Delivery Workflow v1.10.1 — Page " toc`. |
| [`diagrams/`](diagrams/) | Six figures, each as SVG (used in Markdown) and PNG (embedded in Word). Described below. |

---

## The eight stages

![The eight stages, colored by which framework's gate closes each](diagrams/D1_pipeline.svg)

Each stage has typed inputs and outputs, a checklist of exit checks with an evidence ID per item, named approvers, and a return path when the gate fails. There are 88 exit checks in all; W0-14 is reserved for HS Change Set B. Here is the shape of it:

| Stage | Closes | Primary outputs | Who approves |
|---|---|---|---|
| **W0** Intake and classify | Harness Gate 0; the proportionality worksheet | Intended-use statement, EU AI Act tier, worksheet T1–T7, safety property and invariants, the autonomy draft, a registry pre-entry, vendor dependencies (W0-13), the responsible AI screen (W0-15, W0-16), the W0 packet — fifteen exit checks | AI Risk Officer; Data Protection Officer where personal data is involved; Legal for autonomy rows with a legal source |
| **W1** Hub | The Standard's completeness test | The hub, H0–H14, written in a fixed order and tagged | AI Product Owner, Eval Owner, AI Risk Officer |
| **W2** SDD specification | Harness Gate 1 (architecture review) | S1, S3, S4 in SDD form; the traceability baseline; architecture decision records | AI Governance Board |
| **W3** Evaluation spec and M | The Standard's reader test | S2, the machine-readable spec M, the reader-test record | Eval Owner; AI Product Owner accepts the reader test |
| **W4** Harness binding | Harness Gate 2 (implementation review) | The binding package — twelve controls HRN-01 to HRN-12 compiled from the hub (H8, H9, H14) and spokes S3, S5 and S6 | AI Security Reviewer |
| **W5** Build under harness | Nothing by signature — the claim auditor gates every turn | Code, tests, evidence ledgers, the registry entry finalized | Engineering; evidence is the gate |
| **W6** Evaluation and red team | Harness Gate 3 | Claims move from *specified* to *demonstrated*, each with a run id | AI Risk Officer; the Board too for high-risk (Annex III) agents |
| **W7** Deploy and monitor | Harness Gate 4 | Canary rollout, runbook, dashboards, drift monitoring, re-evaluation dates | AI Governance Board; Business Owner accepts the business outcome |

After W1, stages W2 and W3 may run in parallel; W4 needs both. When a gate fails, the product goes back to the stage that owns the defect — a wrong reader-test answer, for instance, returns to W1 or W2, because "the defect is in the document, not the reader." A failed gate without a written exception is a stop, not a warning.

---

## Who decides — twelve roles

```mermaid
flowchart LR
    subgraph Gates["The gates and who holds them"]
        direction LR
        W0["W0<br/>Gate 0"] --> W1["W1<br/>completeness"] --> W2["W2<br/>Gate 1"] --> W3["W3<br/>reader test"] --> W4["W4<br/>Gate 2"] --> W5["W5<br/>evidence"] --> W6["W6<br/>Gate 3"] --> W7["W7<br/>Gate 4"]
    end
    ARO(["AI Risk Officer"]) -.-> W0
    ARO -.-> W1
    ARO -.-> W6
    APO(["AI Product Owner"]) -.-> W1
    APO -.-> W3
    EVAL(["Eval Owner"]) -.-> W1
    EVAL -.-> W3
    AIGB(["AI Governance Board"]) -.-> W2
    AIGB -.-> W7
    ASR(["AI Security Reviewer"]) -.-> W4
    BLO(["Business Owner"]) -.-> W7

    classDef stage fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef role fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    class W0,W1,W2,W3,W4,W5,W6,W7 stage
    class ARO,APO,EVAL,AIGB,ASR,BLO role
```

The twelve roles are the AI Governance Board, AI Product Owner, Business Owner, AI Risk Officer, Architect, Eval Owner, AI Security Reviewer, Data Protection Officer, Legal, Harness Engineer, Vendor Control Owner, and Responsible-AI Lead. Legal was the tenth to be added, because an autonomy classification without legal review "is incomplete"; the Vendor Control Owner was the eleventh, in v1.10, to own the vendor service register and profiles the Vendor Control Specification requires; the Responsible-AI Lead was the twelfth, in v1.11, accountable for the responsible AI review. Two roles carry no gate signature but own artifacts: the Architect (S1) and the Harness Engineer (the binding, ledgers, deployment). The Data Protection Officer approves W0 when personal data is in scope. The full matrix — the roles plus product engineering, by eight stages — is Appendix A of the document; a simplified swimlane is Figure 2. The diagram above shows the unconditional approvals; Legal at W0 (for autonomy rows with a legal source), the Data Protection Officer at W0 (where personal data is in scope) and the Board at W6 (for high-risk agents) are conditional and not drawn.

One thing the Workflow is firm about: named roles approve; the AI drafts. At W0, for instance, the agent "drafts every output from the source with provenance tags; never decides tier or form," and at W6 it "never marks a claim demonstrated without a passing run id."

---

## Which document wins when two disagree

The Workflow assigns each governing document a domain it owns. A conflict is resolved by editing the *non-owning* document to cite the owner — never by redefining the concept locally — and is logged in the document's conflicts table, which stands at twenty entries.

| Question | Owning document |
|---|---|
| Governance concepts — autonomy positions, agent class, lifecycle phases, impact assessment | CRISP-AG |
| What the document set contains, and its content | Agentic PRD Standard |
| Controls and runtime — permission rules, ledgers, telemetry, lifecycle gates | Harness Specification |
| The form a specification is written in | SDD (Part A) |
| Binding them into stages and gates | This Workflow |

---

## The change gate

Once a product is live, any change — a drift definition firing, a change request, a new regulation landing, or the size rule tripping — goes through one loop:

![The change gate loop](diagrams/D5_change_gate_loop.svg)

A spec delta in `M/changes/<name>` with its predicted fix and risk → the regression and adversarial-boundary suites pass → the spoke owner approves (and the AI Risk Officer, for changes to a model, prompt, judge, estimator, ordering, confidentiality or freshness) → the delta folds into `specs/` and the set version advances → the proportionality worksheet is re-run. Code or behavior changes return to W5; configuration-only changes return to W7.

---

## The six figures

| Figure in the document | File | Shows |
|---|---|---|
| Figure 1 | [`D1_pipeline.svg`](diagrams/D1_pipeline.svg) | The eight stages left to right, colored by whose gate closes each |
| Figure 2 | [`D3_swimlane_raci.svg`](diagrams/D3_swimlane_raci.svg) | Who is responsible and who approves, stage by stage (simplified; Appendix A is the full matrix) |
| Figure 3 | [`D4_artifact_flow.svg`](diagrams/D4_artifact_flow.svg) | Three frameworks converging on one document set per system |
| Figure 4 | [`D2_binding_map.svg`](diagrams/D2_binding_map.svg) | Which hub sections compile into which harness controls at W4 |
| Figure 5 | [`D5_change_gate_loop.svg`](diagrams/D5_change_gate_loop.svg) | The change-gate loop |
| Figure 6 | [`D6_assembling_agent_loop.svg`](diagrams/D6_assembling_agent_loop.svg) | The assembling agent proposes; humans merge |

Note that figure numbers and file numbers differ for Figures 2–4. Mermaid sources for Figures 1, 3, 4, 5 and 6 are in the document's Appendix D.

---

## How to change the Workflow

1. Edit **`workflow.yaml`** for anything about stages, exit checks, roles, or the change gate. Edit **`workflow_body_template.md`** for prose.
2. Regenerate: `cd workflow && python3 generate.py` (needs `pyyaml`).
3. Commit the YAML, the template, and the regenerated `.md` together.

CI runs `generate.py` and fails the build if the committed document differs from the regenerated one — so a hand edit to `Agentic_Delivery_Workflow_v1.11.md` will be caught. `generate.py` names its output from `workflow.version`, so the check follows the version. CI also lints the document's glossary against the [Concordance](../concordance/).

Changes to the Workflow itself are a pull request reviewed by two Board members; changes to exit checks or the compile rules need the AI Risk Officer's sign-off. The document is reviewed quarterly, together with the four documents it binds.

---

## Good to know

- `workflow.yaml` is the only file in this folder the Assembler reads at run time. The orchestrator requires stages W0–W4 to be present and records the workflow version in every run.
- The generated document tracks, gate by gate, where PCE stands — those notes come from `pce_notes.yaml`, so the document shows the Workflow applied to something real.
- The document is a review draft pending Board ratification. A few strings inside it lag the header (the YAML's comment still opens at 1.8; §1.1 says it binds "three" documents and then lists more); they belong to the next consistency pass.
- The `assembling_agent` block at the bottom of the YAML, §8 and Appendix C describe the Assembler as Lite form; the Assembler became Full on 2026-09-13 (conflict 20). The current description is the [Assembler's own set](../sets/Assembler/).
