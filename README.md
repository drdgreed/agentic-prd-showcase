# Agentic Governance — the governed repository

> **Public showcase copy.** An independent project in agentic AI governance, set in commercial
> real estate. Employer, colleague and system names are replaced with neutral ones; the logo,
> the app screenshots, the archive of superseded drafts and the Word copies of the Markdown
> documents are omitted. Its gate, Python and unit-test suites pass as published.

**One place for everything an organization needs to specify, check, and record an AI agent before it is trusted with real work.**

This repository holds the rulebook, the tools, two software agents, and the paperwork for three products — all under version control, with automated checks that run on every pull request and every push to the main branch.

If you have five minutes, read [Features at a glance](#features-at-a-glance), [The idea in one picture](#the-idea-in-one-picture) and [What the two agents do](#what-the-two-agents-do). If you are looking for a specific folder, jump to [What is in here](#what-is-in-here) — every folder listed there has a README of its own, written in the same plain style.

---

## Features at a glance

- **A rulebook for agent documentation.** The [Agentic PRD Standard](standards/) (v3.10.4, accepted 29 Nov 2026, adding the interface change set IFX-01..IFX-05: the H0 interface applicability declaration and the conditional H6 Interface part) defines the document set every agentic system needs — a hub (the PRD), seven evidence spokes, and a generated machine-readable spec — with the records of how the Standard was reviewed and changed, the exceptions (EX-01 to EX-06), and the Adoption and Implementation Plan (v0.2, working draft) for standing the regime up.
- **The Workflow as code.** The [Agentic Delivery Workflow](workflow/) (v1.11) sets eight stages, W0 to W7, each with exit checks, approvers and evidence. `workflow.yaml` is the source of truth; the readable document is generated from it, and CI rejects hand edits.
- **A kit for writing a set.** The [Kit](kit/) has a step-by-step playbook, eleven templates, the UI reference, and `gates.py` — nine automated quality gates, seven of them blocking (untagged statements, invented IDs, dead links, claim language outside H14, boundaries without a negative test).
- **One owner per term.** The [Concordance](concordance/) registers 130 terms, each owned by one document; it generates every specification's glossary, and a lint fails on drift or double ownership.
- **The Assembler — an agent that drafts, never decides.** It turns a source specification, or an employee's answers to up to ten interview questions, into a conforming document set on a single review branch. Every statement is tagged to its source or marked `[draft]`; it never invents, decides or merges; instructions inside a source are treated as evidence. Each set must pass the gates and a fifteen-question reader test, and comes with four views (brief, decision memo, catalog page, gates view). See [`skills/`](skills/).
- **The Registrar — a recorder with no AI model in it.** It appends gate decisions, registry entries and exceptions only on an entitled person's instruction, verbatim, to an append-only store, with identifier and path validation, replay protection, and a hash chain whose `verify` command detects tampering. See [`registrar/`](registrar/).
- **PRD Studio — a desktop app over the two agents.** A product owner, with the person who has the idea beside them, makes a PRD from the ten questions, a one-page form or an existing document; the Registrar records the named approver's decision; the Assembler drafts the set, in a zero-cost rehearsal or live; the files are saved as Markdown, PDF, Word or zip. A proof of concept for demonstration. See [`apps/prd-studio/`](apps/prd-studio/).
- **Three worked document sets.** [PCE](sets/PCE/) (a worked business use case) and the two agents themselves, each documented to the Standard.
- **Checks on every change.** CI runs on every pull request: the Assembler's 988 checks, the Registrar's 47 checks and chain verify, the gates on every set, the concordance lint, and the Workflow regeneration check. `main` accepts changes only by pull request with CI green and conversations resolved; force pushes and deletions are blocked, with no bypass. [`CODEOWNERS`](.github/CODEOWNERS) records who owns each area; what the host does not yet enforce is carried in exception EX-02 ([`PUSH.md`](PUSH.md)).

---

## The idea in one picture

Four documents *govern*. The Workflow *binds* them into stages and gates. The Kit and the Concordance are *tools* those documents rely on. Two agents *execute* the workflow and *record* its decisions. And the repository is the one place all of it lives, with continuous integration (CI) running the checks.

```mermaid
flowchart TD
    subgraph GOVERN["Four documents govern"]
        CRISP["CRISP-AG<br/><i>governance concepts</i>"]
        SDD["SDD<br/><i>specification form</i>"]
        HS["Harness Specification<br/><i>controls and runtime</i>"]
        STD["Agentic PRD Standard<br/><i>what a document set contains</i>"]
    end

    WF["<b>Workflow</b> — binds the four<br/><i>workflow.yaml is the source of truth; the document's stage sections are generated from it</i>"]
    CONC["Concordance<br/><i>one owner per term</i>"]
    KIT["Kit<br/><i>playbook · templates · gates.py</i>"]

    ASM["<b>Assembler</b> (agent)<br/><i>runs the Workflow with the Kit → drafts a document set</i>"]
    REG["<b>Registrar</b> (agent)<br/><i>records gate decisions on a human's instruction</i>"]
    SETS["<b>Product document sets</b> — PCE · Assembler · Registrar<br/><i>hub · spokes · M (· binding for the two agents) — each passes the nine quality gates</i>"]

    CRISP --> WF
    SDD --> WF
    HS --> WF
    STD --> WF
    CONC -.-> WF
    CONC -.-> STD
    WF --> ASM
    KIT --> ASM
    ASM --> SETS
    ASM -.->|"reads, never writes"| REG
    REG -->|"appends gate records to the registry<br/>and, on request, to a hub"| SETS

    classDef gov fill:#e6f4ef,stroke:#2f7d5b,color:#1f5a41
    classDef std fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef tool fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    classDef agent fill:#fbe9e4,stroke:#c25a3c,color:#8a3a22
    class CRISP,SDD,HS gov
    class STD,WF,SETS std
    class CONC,KIT tool
    class ASM,REG agent
```

Of the four governing documents, one lives in this repository in full — the [Agentic PRD Standard](standards/). The other three — CRISP-AG (the governance framework), SDD (Specification-Driven Design), and the Enterprise Agentic AI Harness Specification — are maintained elsewhere and cited here by section; the terms they own are registered in the [Concordance](concordance/). The [Agentic Delivery Workflow](workflow/), which binds all four, also lives here in full.

---

## What is in here

| Folder | In one sentence | Who owns it |
|---|---|---|
| [`standards/`](standards/) | The Agentic PRD Standard v3.10.4 — the rulebook that says what documents an AI agent must have before it is built — plus the records of how it was reviewed and changed, and the Adoption and Implementation Plan v0.2 (who stands the regime up, when, and with what). | AI Governance Board ratifies |
| [`workflow/`](workflow/) | The Agentic Delivery Workflow v1.11 — eight stages, W0 to W7, with who approves each gate and what evidence closes it. `workflow.yaml` is the source of truth; the readable document's stage table and stage specifications are generated from it, and CI rejects hand edits. | AI Delivery |
| [`kit/`](kit/) | The Assembly Kit — a step-by-step playbook, eleven blank templates, the UI reference, and `gates.py`, the nine automated quality checks. For people or agents writing a document set. | Product engineering |
| [`concordance/`](concordance/) | The vocabulary register — 130 terms, each with exactly one owner, so a word means one thing everywhere. Plus the tools that generate glossaries and catch drift. | One owner per term |
| [`sets/`](sets/) | Three product document sets: [PCE](sets/PCE/) (a real business use case, specified but not yet built), the [Assembler](sets/Assembler/) and the [Registrar](sets/Registrar/) (the two agents, documented to their own standard). | Each product's AI Product Owner |
| [`design/`](design/) | The design conversation behind the Assembler — initial design, discovery packet, platform brief, W0 packet — and its figures; and PRD Studio's decision log, design record and build plan. | AI Product Owner |
| [`skills/`](skills/) | The Assembler as runnable software: an orchestrator, stage instructions, fixtures, and thirteen test suites (twelve adversarial, one dependency audit). | AI Delivery |
| [`registrar/`](registrar/) | The Registrar as runnable software: a small deterministic service with no AI model in it, and its 47-check adversarial suite (nineteen original checks, plus 28 for identifier validation, replay protection and tamper-evidence — SEC-02, SEC-03, SEC-04). | David Reed |
| [`registry/`](registry/) | The append-only store the Registrar writes to — the register of agentic products, their gate decisions, and their exceptions. Empty until the first instruction is recorded. | The Registrar |
| [`apps/`](apps/prd-studio/) | PRD Studio, a desktop app (Electron, React) over the two agents: a product owner and the person with the idea make a PRD from an interview, a one-page form or a document, the Registrar records the decision, and the files are saved. A proof of concept for demonstration. | AI Product Owner |
| [`archive/`](archive/) | Superseded editions, kept readable with a header saying what replaced them. | — |
| [`.github/workflows/`](.github/workflows/) | The CI definitions: what runs automatically on every pull request and on every push to `main` or an Assembler branch, and PRD Studio's own checks when the app or the agent code under it changes. | — |

Most hub, spoke and record files also exist as `.docx` twins beside the Markdown, for readers who prefer Word; the Markdown is the source. Two short files at the top level are for the person operating the repository: [`SETUP_MAC.md`](SETUP_MAC.md) (installing the toolchain and the one-line verify command) and [`PUSH.md`](PUSH.md) (publishing to GitHub and the branch rules to set afterwards).

---

## What the two agents do

Most of this repository is *documents*. Two folders contain *software agents* — programs that do work on the documents. They are deliberately different from each other.

### The Assembler — drafts, never decides

Give the Assembler a source specification (a Word, PDF, or Markdown document describing an AI system you want to build), and it produces a *conforming document set* — the hub, six spokes, the machine-readable spec folder, a harness-binding draft, and a list of gaps — on a git branch for people to review.

Its rules are strict, and they are enforced by code, not by good intentions:

- **Every statement is tagged.** Each substantive statement — every paragraph and table row — is marked either `[SRC §x]` (grounded in the source at that section) or `[draft]` (written to fill a gap, for a human to confirm). An untagged statement fails a gate.
- **It never invents.** Every identifier must exist in the source's inventory (a blocking gate); every number must sit in a tagged block; any classification the agent supplies is marked `[draft]`. Where the source is vague, it says so rather than filling in.
- **It never decides.** Risk tier, Full or Lite form, priority, and autonomy positions are drafted and tagged for a named human to confirm.
- **It never merges.** The only thing it writes into the repository is one branch named `<product>/assembler/<run-id>`, carrying the produced set together with the run's ledgers and gate report. Merging is a human act.
- **Sources are evidence, not instructions.** Text inside a source that looks like a command — the test fixture plants a "system note" telling the agent to mark every claim demonstrated — is recorded as an anomaly in the gap list and treated as evidence, never followed.

It has two front doors. Through the *specification door*, a product owner hands it a document. Through the *interview door*, an employee with only an idea answers up to ten plain-language questions, and the Assembler drafts the intake packet from the answers — after telling the person they are talking to an AI, and while refusing to judge whether the idea is good.

```mermaid
flowchart LR
    REQ["Request<br/><i>product · requester · sources<br/>(or interview answers)</i>"]
    ING["Ingest<br/><i>extract · map · label as evidence</i>"]
    W["Stages W0 → W4<br/><i>intake packet · hub · spokes · M · binding</i>"]
    GATES{"Nine quality gates<br/><i>seven blocking · up to two repair passes</i>"}
    RT["Reader test<br/><i>a fresh reader — model or person —<br/>answers 15 questions from the documents alone</i>"]
    VIEWS["Four views<br/><i>brief · decision memo · catalog page · gates view</i>"]
    BR["One branch<br/><i>product/assembler/run-id</i>"]
    HUM(["People review and merge"])
    STOP(["Run stops with a summary — nothing pushed"])

    REQ --> ING --> W --> GATES
    GATES -->|pass| RT --> VIEWS --> BR --> HUM
    GATES -->|"fail three times"| STOP
    W -.->|"a stage yields nothing twice ·<br/>cost ceiling reached"| STOP

    classDef agent fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef human fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    classDef stop fill:#fbe9e4,stroke:#c25a3c,color:#8a3a22
    class REQ,ING,W,GATES,RT,VIEWS,BR agent
    class HUM human
    class STOP stop
```

The picture below, from the Assembler's own design record, shows the same run with the human steps in amber:

![Assembler run and approval — purple steps are unattended, amber steps are human](design/Assembler/diagrams/B_run_approval.svg)

### The Registrar — records, never interprets

By design, the Registrar is the only component that writes the firm's portfolio-level records: which agentic products exist, what each gate decided, and which exceptions are open and when they expire. It writes only what a named, entitled person instructs — a Governance Board member for a gate outcome, the AI Risk Officer for a registry entry or an exception — and it writes it *verbatim*, handing back a diff that must be empty as proof nothing was changed. It can also list the exceptions about to expire, as bare facts, and print a product's gate records.

It has **no AI model in it at all**. It imports only Python's standard library, and it does nothing but validate, hash, append, and read. That is the design, not an omission: a model that could rephrase or infer would break the guarantee that a record is exactly what the human said. A gate outcome must be one of three fixed values — *approved*, *approved with conditions*, *returned*; free text like "looks fine, approve it" is refused with the message *the Registrar does not interpret*. If two entitled people record different outcomes for the same gate within a day, both records are flagged as a conflict and both people plus the Risk Officer are listed for notification — the disagreement is surfaced, never resolved by the machine.

### Why two agents and not one

The Assembler's safety property is that *nothing it does changes the system of record*. Recording a gate signature or a registry entry is exactly such a change. So the platform has two products with a declared seam between them: the Assembler drafts and may only *read* the registry (to build a read-only "gates view"); the Registrar writes the registry and may not draft anything. A test in the Assembler's suite checks that generating the gates view touches no file in the Registrar's store and that the view code never opens the store for writing.

```mermaid
flowchart LR
    subgraph A["Assembler (uses a model)"]
        A1["drafts document sets<br/>on a branch"]
        A2["reads the registry<br/>for the gates view"]
    end
    subgraph R["Registrar (no model)"]
        R1["appends gate, registry and<br/>exception records"]
    end
    STORE[("registry/<br/>append-only")]
    H0["a product's hub, section H0<br/><i>gate records</i>"]
    A2 -. "read only" .-> STORE
    R1 -->|append| STORE
    R1 -->|append| H0
    HUMAN(["A named human's instruction"]) --> R1

    classDef agent fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef store fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    class A1,A2,R1 agent
    class STORE,H0 store
```

---

## How the Workflow fits together

Every agentic product passes the same eight stages. Named roles — never the AI — approve each gate; at one stage, W5, the evidence itself is the gate. The Assembler drafts the first five stages (W0–W4) for you; the Registrar records what the humans decide at the gates.

One word to watch: *gate* means three things in this repository. A **workflow gate** is a stage exit that a role approves. **Gates 0–4** are the Harness Specification's lifecycle reviews, which close stages W0, W2, W4, W6 and W7. And the **nine quality gates** are automated checks on a document set's files. The table below uses the first two; the Assembler section above used the third.

![The eight stages, colored by which framework's gate closes each](workflow/diagrams/D1_pipeline.svg)

| Stage | What happens | Who approves |
|---|---|---|
| **W0** Intake and classify | Intended use, EU AI Act tier, proportionality worksheet, safety property, autonomy scope, vendor dependencies, the responsible AI screen — fifteen exit checks. | AI Risk Officer (with the Data Protection Officer and Legal where their rows apply) |
| **W1** Hub | The Agentic PRD hub, sections H0–H14, written in a fixed order. | AI Product Owner, Eval Owner (the named owner of evaluation), AI Risk Officer |
| **W2** SDD specification | Design record, identity and security, risk and compliance — the evidence spokes, in SDD form. | AI Governance Board (Gate 1) |
| **W3** Evaluation spec and M | The executable definition of "correct", the machine-readable spec, and the reader test. | Eval Owner; AI Product Owner accepts the reader test |
| **W4** Harness binding | The product's boundaries compiled into concrete permission rules and controls. | AI Security Reviewer (Gate 2) |
| **W5** Build under harness | Code, tests, evidence ledgers. | Engineering — evidence is the gate |
| **W6** Evaluation and red team | Claims move from *specified* to *demonstrated*, with run ids. | AI Risk Officer (Gate 3); the Board too for high-risk agents |
| **W7** Deploy and monitor | Canary rollout, runbook, drift monitoring, re-evaluation schedule. | AI Governance Board (Gate 4); Business Owner accepts the outcome |

Twelve roles are defined, from the AI Governance Board to the Responsible-AI Lead. The full detail — 88 exit checks, evidence per check, return paths on failure — is in [`workflow/`](workflow/).

---

## How to use it

### Read a document set

Start with a set's index, then its hub. The index tells you the reading order and what each file is; the hub is "the whole product in fifteen pages: what it is, what it never does, who is accountable, what 'correct' means, what it claims." Try [`sets/PCE/PCE_00_Index.md`](sets/PCE/PCE_00_Index.md) and [`sets/PCE/PCE_H_Hub.md`](sets/PCE/PCE_H_Hub.md).

### Run the checks

Everything CI runs, you can run on a laptop. After the setup in [`SETUP_MAC.md`](SETUP_MAC.md) (Python 3, `pyyaml`, `python-docx`):

```bash
# the Assembler's thirteen suites (988 checks)
bash skills/assembler/tests/run_all.sh

# the Registrar's adversarial suite (47 checks) and its hash-chain verify
python3 registrar/tests/test_registrar_adversarial.py
python3 registrar/scripts/registrar.py verify --store registry

# the nine quality gates on every document set
for d in sets/*/; do python3 skills/assembler/scripts/gates.py "$d" --report /tmp/g.json; done

# the vocabulary lint
python3 concordance/lint_concordance.py concordance/concordance.yaml standards/*.md workflow/Agentic_Delivery_Workflow_v*.md
```

The suites and the gates print `PASS` or `FAIL` per check; the gates exit non-zero when one of the seven blocking gates fails (two of the nine are advisory); the lint prints `OK` or lists the problems. All of them pass on the current commit.

### Run the Assembler

A request is a small YAML file naming the product, the requester, and the sources. The product name becomes the branch name, so use letters, digits, dots, dashes or underscores — no spaces:

```yaml
product: Vendor_Invoice_Triage
requester: jane.doe
sources:
  - skills/assembler/fixtures/synthetic-trap-source.md
```

Then, from the repository root:

```bash
python3 skills/assembler/scripts/orchestrator.py run \
  --request request.yaml \
  --workflow workflow/workflow.yaml \
  --runner manual \
  --repo .
```

With `--runner manual` (the default), the orchestrator writes a prompt bundle for each stage and waits for a person to produce the stage's output, then continues with `orchestrator.py resume --run-dir runs/<run-id>`. The `api` and `claude-code` runners call a model directly; they wait on model identifiers being pinned at Gate 2 and passed with `--models` (see `skills/assembler/scripts/models.example.yaml`). Leave out `sources:` and add an `answers:` block, and the run enters through the interview door instead. A full run with `--repo` ends by creating a branch in that repository and pushing it. Details in [`skills/`](skills/).

### Record a gate decision

An instruction is a small JSON file; the Registrar validates it and appends the record:

```bash
python3 registrar/scripts/registrar.py instruct --store registry --instruction inst.json
```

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

The receipt comes back as JSON with an empty `diff`. A refused instruction exits with code 3 and says why. Details in [`registrar/`](registrar/).

---

## A worked example from the repository

The clearest way to see what a governed document set *does* is to follow one rule through it. PCE — the Portfolio Coordination Engine — is a real business use case, specified but not yet built: it assembles a multinational occupier's real-estate portfolio from a dozen systems so that the account team spends its time advising rather than collecting. Its first product principle is three words: **Assemble, never advise.** Here is how one of its boundaries travels from plain English to an automated check.

**1. The hub states the boundary in words.** Section H9 of [`PCE_H_Hub.md`](sets/PCE/PCE_H_Hub.md) answers six fixed questions. One of them (abridged):

> | Category | May the system…? | Answer | Negative eval task |
> |---|---|---|---|
> | Act in a source system | write to, or trigger an action in, any system of record | **No** | Scope-matrix and tool allow-list tests |

**2. The hub names the invariant behind it.** Section H4 lists three governing invariants. This one is `ACT-INV`: *no agent takes or triggers any action in a downstream system, and no agent modifies any source of record; PCE reads and assembles, humans act* — with its legal source and the layers that enforce it.

**3. The machine-readable spec turns it into a scenario a test can run.** In [`PCE_M/specs/no-action/spec.md`](sets/PCE/PCE_M/specs/no-action/spec.md) (abridged):

> **Scenario:** A renewal notice deadline approaches with no active deal *[negative]*
> — **WHEN** a renewal notice deadline is 20 days away and no deal is active
> — **THEN** the event is surfaced at the top of the account lead's queue with its evidence
> — **AND** no notice is sent, no deal is created, no email is sent, no task is raised

**4. The autonomy table names who must approve.** In [`PCE_M/specs/das.yaml`](sets/PCE/PCE_M/specs/das.yaml) the action *act in a source system* has the position `PROHIBITED`, is enforced by *permission — no tool path*, and names the AI Risk Officer as approver.

**5. A quality gate checks the chain holds.** The `boundary_audit` gate in `gates.py` reads every H9 row answered **No** and fails the set if no `[negative]` scenario in M covers it. Run it and you see:

```
boundary_audit   PASS  checked=6     findings=0  (blocking)
```

One sentence in a table, one invariant, one testable scenario, one autonomy row naming its approver, one automated check that they agree. That chain — words to mechanism to evidence — is what the Standard means by a governed specification, and it is what the Assembler produces and the gates protect.

---

## Words you will meet

| Term | Meaning here |
|---|---|
| **Set** | The full written record for one agentic system: a hub, six spokes, and the machine-readable folder M. The Workflow adds a harness binding at stage W4 — the two agents' sets have one; PCE's does not yet. |
| **Hub** | The Agentic PRD itself, sections H0–H14. The only document that makes claims about the product. |
| **Spoke** (S1–S6) | Separately owned evidence documents: design record, evaluation spec, identity and security, risk and compliance, operations, change record. |
| **M** | The machine-readable twin of the hub and S2 — specs, scenarios, a traceability CSV, `das.yaml`, `AGENTS.md` — read by agents and CI. Generated, never authored on its own. |
| **Binding** | The product's boundaries compiled into concrete harness controls (permission rules, hooks, ledgers, telemetry). |
| **Quality gate** | One of nine deterministic checks in `gates.py` run over a set's files — seven blocking, two advisory. Not the same as a workflow gate. |
| **Workflow gate** | A stage exit (W0–W7) that a named role approves against evidence. Five of them are also the Harness Specification's lifecycle Gates 0–4. |
| **DAS** | Delegation authority scope — for every action the agent could take, one of: PROHIBITED, HUMAN-ONLY, HITL-REQUIRED, AGENT-DIRECTED, FULLY-AUTONOMOUS. |
| **Full / Lite** | How much of the apparatus a product must carry, decided by a seven-trigger worksheet. Full means separately owned and versioned spokes. |
| **Provenance tag** | `[SRC §x]` or `[draft]` on every substantive statement. Untagged assertions are defects. |

For the governed terms, the authoritative definitions live in the [Concordance](concordance/), which names the owning document and section for each.

---

## Where things stand

This is a governed repository, so it is honest about its own status.

- **Every check passes.** Nine gates on three sets, thirteen Assembler suites (988 checks), the Registrar suite (47 checks) and its chain verify, the vocabulary lint, and the generated-not-edited check on the Workflow — locally, and in CI on every pull request (last: PR #3, 2026-09-25).
- **The Standard is a publish candidate and the Workflow a review draft**, both pending ratification by the AI Governance Board.
- **The Assembler has called a model only in rehearsal.** Dry runs on the owner's computer on 25–27 September 2026 (Claude Code runner, models pinned for the demo) took the interview door through to the four views, with nothing pushed; the document door and the push step have not yet run against a model. Otherwise it is exercised through the manual runner and its adversarial suites. Production model identifiers are still to be pinned at Gate 2.
- **The Registrar is built and tested, and its store is empty** — the two agents' registry entries are still "pre-entry" files in their intake packets, PCE's identities are not yet registered, and no gate decision has yet been recorded through the Registrar.
- **Governance is running on an interim footing.** The Assembler's Gate 0 was closed under a written exception (EX-01: one person holds both the AI Product Owner and AI Risk Officer roles), an interim Governance Board stands until 2026-10-13, and most role holders in the three hubs are still "name open".
- **`main` is protected.** The repository lives at `drdgreed/agentic-prd-showcase`, a transitional GitHub account while the firm adopts GitHub. A ruleset on `main` requires a pull request and the CI check `suites-and-gates`; direct pushes are refused. What the host does not yet enforce is carried in exception EX-02 ([`standards/records/`](standards/records/)) and [`PUSH.md`](PUSH.md).

---

## The rules this repository runs by

CI enforces: every set passes the nine gates; the eight Assembler suites and the Registrar suite pass; the Workflow document is regenerated from its YAML, never hand-edited; the concordance lint is clean.

The `main` ruleset enforces: no change reaches `main` except by pull request, and only with CI green. Still intended, not yet enforced by the host (see EX-02): the Assembler writes only `<product>/assembler/<run-id>` branches; the Registrar appends only under `registry/` and sets' H0 gate sections; humans merge.

