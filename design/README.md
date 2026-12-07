# `design/` — the design conversation behind a product

**The thinking that comes before a document set: what the agent is, how it is built, where it runs, who approves what, and which decisions are still open. One folder per product; today there are two, for the Assembler and for PRD Studio.**

A product's *set* (under [`../sets/`](../sets/)) is the governed record. The *design* folder is where that record came from — the early drafts, the discovery work, the platform decision, and the intake packet the set was assembled from. These documents are cited by the set's provenance tags (`[ID §x]`, `[W0 §W0-7]`, `[DP §4]`, `[PB §4]`), so they stay here as the sources of truth for those citations even after the set has superseded them.

---

## What is here

| Path | What it is |
|---|---|
| [`Assembler/`](Assembler/) | The Assembler's design records and figures — four documents, four diagrams |
| [`PRD_Studio/`](PRD_Studio/) | PRD Studio, the desktop app over the Assembler and the Registrar — decision log, design record, build plan |

### `design/PRD_Studio/`

| Document | What it is | Version · date |
|---|---|---|
| [`PRD_Studio_Decision_Log_v0.1.md`](PRD_Studio/PRD_Studio_Decision_Log_v0.1.md) | Every decision behind PRD Studio (D1–D21): what, who, why, and what would reopen it. Appended, never edited. | v0.1 · 2026-09-30 |
| [`PRD_Studio_Design_Record_v0.1.md`](PRD_Studio/PRD_Studio_Design_Record_v0.1.md) | Audience, the six-stop journey, screens, the visual system (colours with contrast, type, spacing, lines), wireframes at three widths, components, icons, motion and words. | v0.1 · 2026-09-30 |
| [`PRD_Studio_Build_Plan_v0.1.md`](PRD_Studio/PRD_Studio_Build_Plan_v0.1.md) | The approved build plan: architecture, storage and session record, entry points, governance records, build sequence, subtasks, verification. | v0.1 · 2026-09-30 |

### `design/Assembler/`

| Document | What it is | Version · date |
|---|---|---|
| [`Assembler_Initial_Design_v0.1.md`](Assembler/Assembler_Initial_Design_v0.1.md) | The first design conversation: what the agent is, how it is built, where it runs, what it must do, who approves what, and twenty decisions (Q1–Q20). Now historical — superseded by the W0 packet and the set — but still cited. | v0.1 discussion draft · 2026-09-10 |
| [`Assembler_Discovery_Packet_v1.md`](Assembler/Assembler_Discovery_Packet_v1.md) | Personas, journeys and jobs-to-be-done for the Assembler's whole audience — ordinary employees, executives, technical teams — used to decide "one agent or a platform?" and to re-derive the hub's users, journeys and requirements at v2. | v1 · 2026-09-13 |
| [`Agentic_Governance_Platform_Brief_v1.md`](Assembler/Agentic_Governance_Platform_Brief_v1.md) | The platform decision: a *product line* of separately specified products with declared seams — Assembler, Views, Registrar, Intake, Workflow. Contains the Registrar's W0 packet skeleton (§4) and a draft Gate 1 record. The file says v1; the header says v1.1. | v1.1 · 2026-09-13 |
| [`Assembler_W0_Packet_v1.9.md`](Assembler/Assembler_W0_Packet_v1.9.md) | The intake bundle — the twelve W0 exit checks scored (ten Yes, two partial: the Eval Owner's and Legal contact's names are still open), the decision log, the scored checklist. This is the source specification the Assembler's own set was assembled from, and the first source the Assembler will process. | v1.9 · 2026-09-13 |

### `design/Assembler/diagrams/`

Four figures, each as SVG and PNG. Figures A and B are also in the set's own `diagrams/` folder, byte-identical.

| Figure | Shows |
|---|---|
| [`A_architecture.svg`](Assembler/diagrams/A_architecture.svg) | Inside the harness band: a deterministic orchestrator, five stage skills in fixed order, deterministic quality gates, an isolated reader-test instance, and a branch writer that can commit and push a branch and nothing else. Purple is code; teal is a model call with a skill; the coral band is the harness. |
| [`B_run_approval.svg`](Assembler/diagrams/B_run_approval.svg) | One run from request to merged set. Purple steps are unattended; amber steps are human. A run ends at a pushed branch; nothing after that is the agent's. |
| [`C_hosting_topology.svg`](Assembler/diagrams/C_hosting_topology.svg) | Where it runs: a runner executing under the reference harness with managed settings locked, reading the governed repository and a pinned in-region model endpoint, writing ledgers and telemetry off-host, producing a change branch that humans review. |
| [`D_doors_core_views.svg`](Assembler/diagrams/D_doors_core_views.svg) | Two entry doors — an idea, a specification — into one assembling core, and four outputs for four audiences: the brief, the decision memo, the gates view, and the full set with M for the technical team. (The fourth view in the hub, the catalog page, is not drawn.) |

![Two doors, one core, four outputs for four audiences](Assembler/diagrams/D_doors_core_views.svg)

---

## How the pieces relate

```mermaid
flowchart LR
    ID["Initial Design v0.1<br/><i>2026-09-10 · twenty decisions</i>"]
    W0["W0 Packet v1.9<br/><i>twelve exit checks answered ·<br/>decision log · scored checklist</i>"]
    DP["Discovery Packet v1<br/><i>personas · journeys ·<br/>one agent or a platform?</i>"]
    PB["Platform Brief v1.1<br/><i>a product line with seams ·<br/>the Registrar's W0 skeleton</i>"]
    SET["sets/Assembler/<br/><i>hub 2.0 · spokes · M · binding</i>"]
    REGSET["sets/Registrar/<br/><i>hub 1.0</i>"]

    ID -->|superseded by| W0
    ID -.->|still cited by| SET
    W0 -->|source specification for| SET
    DP -->|re-derives H1, H5, H6, H10 at v2| SET
    DP -->|decision Q2b: a platform now| PB
    PB -->|§4 skeleton becomes| REGSET

    classDef design fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    classDef set fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    class ID,W0,DP,PB design
    class SET,REGSET set
```

The order to read them in, if you want the story: Initial Design (what was first imagined), then the W0 Packet (what was formally declared at intake), then the Discovery Packet (who it turned out to be for), then the Platform Brief (why that made it two products instead of one).

---

## Good to know

- The Assembler and PRD Studio have design folders. PCE's source is an external document (*The Portfolio Coordination Engine — OCS Companion*), cited but not stored here; the Registrar's intake skeleton lives inside the Platform Brief.
- The W0 packet has moved through ten versions in three days; its changelog in the header records each decision. The set's hub still cites "W0 Packet v1.0" as its source — the citation, not the packet, is what lags.
- The Initial Design describes the Assembler as Lite form and "consultant level"; both changed on 2026-09-13 (Full form by trigger T7). Read it as history, which is what its banner says it is.
