# `sets/PCE/` — the Portfolio Coordination Engine

**The first worked example of the Agentic PRD Standard: a real product, specified end to end, before a line of code exists.**

A multinational occupier's real estate is recorded in a dozen places at once — leases in a lease-administration system, work orders and costs in facilities platforms, deals in the transaction pipeline, fit-outs in project tools, the money in the client's general ledger. Today an analyst assembles the quarterly review by hand. PCE assembles, reconciles and surfaces that portfolio state, drafts the descriptive parts of the client's reporting, and answers the account team's questions from the assembled state with citations — or says it cannot. Its first principle is three words: **Assemble, never advise.**

---

## What is here

| File | What it is | Version |
|---|---|---|
| [`PCE_00_Index.md`](PCE_00_Index.md) | Start here — the legend, the table of artifacts, the reading order, and notes for whoever builds it | 1.0 |
| [`PCE_H_Hub.md`](PCE_H_Hub.md) | The Agentic PRD, H0–H14 — the whole product in fifteen pages | 1.4 |
| [`PCE_S1_Design_Record.md`](PCE_S1_Design_Record.md) | How it is built: six agents and a deterministic builder, their contracts, tools, schemas, decisions and stack | 1.0 |
| [`PCE_S2_Evaluation_Specification.md`](PCE_S2_Evaluation_Specification.md) | What "correct" means and how it is measured — eval tasks as acceptance criteria, suites, graders, drift | 1.1 |
| [`PCE_S3_Identity_Access_Security.md`](PCE_S3_Identity_Access_Security.md) | Who the agents are (one identity each), what each may touch, how clients are kept apart, the threat model | 1.1 |
| [`PCE_S4_Risk_Jurisdiction_Compliance.md`](PCE_S4_Risk_Jurisdiction_Compliance.md) | EU AI Act position, jurisdictions, data protection, domain controls | 1.0 |
| [`PCE_S5_Operations.md`](PCE_S5_Operations.md) | Observability, runtime controls, when a human is pulled in, the runbook, cost | 1.1 |
| [`PCE_S6_Iteration_Change_Record.md`](PCE_S6_Iteration_Change_Record.md) | What may be edited, how changes are controlled, release history | 1.0 |
| [`PCE_M/`](PCE_M/) | The machine-readable spec: nine capability specs, the delegation authority table, standing instructions for agents, the requirements register, three change records | 1.0 |
| `gate_report.json` | The last nine-gate result: PASS, zero findings | — |

Every `.md` above has a `.docx` twin. The source it was assembled from is *The Portfolio Coordination Engine — OCS Companion*, v1.0 review draft (September 2026); tags like `[PCE G3.5]` point into it.

---

## What PCE does — and does not do

```mermaid
flowchart LR
    subgraph SRC["Sources of record (read only)"]
        L["Leases"]
        F["Facilities & costs"]
        T["Transactions"]
        P["Projects"]
        G["General ledger"]
    end
    subgraph PCE["PCE"]
        B["Deterministic builder<br/><i>not an agent</i>"]
        AG["Six agents<br/><i>four assembly — events · transactions · projects · occupancy & cost —<br/>plus narrative drafting and the query assistant</i>"]
    end
    VIEW["Portfolio view<br/><i>one calendar of critical dates ·<br/>reconciled occupancy and cost ·<br/>conflicts flagged, never merged</i>"]
    DRAFT["Descriptive report sections<br/><i>drafted, human releases</i>"]
    QA["Answers with citations<br/><i>or 'cannot answer'</i>"]
    HUMAN(["Account team<br/><i>the analyst resolves conflicts; the licensed Client Account Lead<br/>alone advises, releases, or acts</i>"])

    L & F & T & P & G --> B
    B <--> AG
    B --> VIEW
    AG --> DRAFT
    VIEW --> QA
    VIEW --> HUMAN
    DRAFT --> HUMAN
    QA --> HUMAN

    classDef src fill:#e6f4ef,stroke:#2f7d5b,color:#1f5a41
    classDef pce fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef out fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    class L,F,T,P,G src
    class B,AG pce
    class VIEW,DRAFT,QA out
```

**Three governing invariants** (hub H4) hold the whole design together, each enforced at more than one layer so that no single regression can breach it:

| Invariant | In plain words |
|---|---|
| `REC-INV` | No output contains a recommendation, evaluation, ranking-by-judgment, opinion of value or market-rate conclusion. Options and evidence are presented in a neutral, documented order for a licensed human to judge. Even *ordering* counts: "ordering is a way to recommend." |
| `ACT-INV` | No agent takes or triggers any action in a downstream system, and none modifies a source of record. PCE reads and assembles; humans act. |
| ISO / CONF | No agent invocation has in context, or returns, another client's data; no benchmark reveals another client's figures. Isolation is enforced in the data platform, where it is auditable — never left to an agent's routing. |

**The six fixed boundary questions** (hub H9) are all answered **No**: recommend; act in a source system; communicate externally; cross tenants; process personal data; self-modify. Each No has a negative test named beside it and a `[negative]` scenario in M that the `boundary_audit` gate checks for.

**Delegation authority** (hub H8) — the autonomy position of every action the system could take: six actions PROHIBITED, two HITL-REQUIRED (assemble the portfolio view; draft the narrative — a human reviews before anything leaves), and one AGENT-DIRECTED (answer a portfolio question from the assembled state — read-only, abstains, declines advice, sampled weekly). Nothing is FULLY-AUTONOMOUS.

**The seven product principles** (hub H7) are worth reading in full; they are the design in a paragraph: *Assemble, never advise. Flag, never merge. Cite or abstain. No figure without a source. One client per context. Stale is a state, not a surprise. Ordering is configuration, because ordering is a way to recommend.*

---

## Where it sits under the rules

- **Form: Full**, triggered by T1 (the query assistant is AGENT-DIRECTED), T3 (client-facing, in SOC 1 scope) and T4 (relies on a regulatory position). **CRISP-AG Class 3** — a deterministic orchestrator coordinating six role-distinct agents.
- **EU AI Act:** a preparatory task under Article 6(3), not Annex III high-risk — a position that depends on `REC-INV` holding. Article 50 transparency applies to the query assistant since 2 August 2026.
- **Identity:** one identity per agent — `pce-evc`, `pce-txc`, `pce-prj`, `pce-occ`, `pce-nar`, `pce-qry` — with a change record proposing a move from service principals to Microsoft Entra Agent IDs.
- **Enforcing share: 85%** — of 149 requirements, 127 are carried by mechanisms that can refuse (types, permissions, gates, protocol rules, tests); the rest are monitors, documented processes, and three that are prompt-only.

---

## Inside `PCE_M/`

| Path | What it is |
|---|---|
| [`README.md`](PCE_M/README.md) | M's own index — layout, the spec format, and the map from hub sections to files |
| [`AGENTS.md`](PCE_M/AGENTS.md) | Standing instructions for any AI agent working in this repository, with six non-negotiable boundaries |
| [`traceability.csv`](PCE_M/traceability.csv) | The requirements register — ID, source, layer, enforcing mechanism, whether it can refuse, autonomy position |
| [`specs/das.yaml`](PCE_M/specs/das.yaml) | The delegation authority table as data: one row per action with position, enforcing mechanism, approvers, evidence cadence |
| `specs/<capability>/spec.md` | Nine specs — `boundaries`, `client-isolation`, `event-consolidation`, `no-action`, `occupancy-cost`, `query-assistant`, `recommendation-line`, `release-path`, `staleness` — each with requirements and WHEN/THEN scenarios |
| `changes/` | Three change records: `add-entra-agent-id` (proposed), `correct-enforcing-count` (applied in hub 1.1), `das-relabel` (applied in hub 1.2) |

A taste of the spec format, from [`specs/no-action/spec.md`](PCE_M/specs/no-action/spec.md) (abridged):

> **Scenario:** A renewal notice deadline approaches with no active deal *[negative]*
> — **WHEN** a renewal notice deadline is 20 days away and no deal is active
> — **THEN** the event is surfaced at the top of the account lead's queue with its evidence
> — **AND** no notice is sent, no deal is created, no email is sent, no task is raised

---

## Status

PCE is a specification. No code exists yet. Every property described in the set is *specified*, and none is yet *demonstrated* — the hub says so in its first section, and the H14 claims matrix keeps the two words apart on purpose. The completeness test and the reader test have not been run. PCE is not yet registered; its six agent identities and the builder's workload identity are to be registered under the names in S1 and S3.

The Workflow document tracks, stage by stage, where PCE stands at each gate — see the *PCE at this gate* notes in `../../workflow/`.

---

## Good to know

- The hub's header says 1.4 and its footer still says v1.0; the index lists three spokes at 1.1 while the hub's manifest lists them at 1.0. Known, and queued for the next consistency pass.
- The hub says 149 requirements; the register now has 158 rows, the extra rows having been added after an adversarial review. The "149" and "85%" figures are the hub's own and are what the enforcing-share claim rests on.
- Two v1.1 records for PCE — a gap-closure list of the additions that bring it into conformance, and a change draft to the source document itself — live with the Standard's records in `../../standards/records/`.
