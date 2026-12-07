# Agentic PRD Assembly Playbook

**Version:** v1.3
**Date:** 2026-09-14 — §2.1 scoping rule corrected after the gates adversary found two holes (front-matter tags scoped whole documents; the lead rule never fired); v1.2 — consistency pass: DAS vocabulary, twelve W0 checks, the v3.5 sections (H5 role-impact, S2.10, S3.1a, S5.6, das.yaml, H0 roster), foot-tag scoping, generated artifacts inherit provenance; v1.1 — §2.1 tag scoping
**For:** an agent — or a person — assembling an Agentic PRD document set from source material, under the Agentic PRD Standard v3
**Companion:** the PCE worked example (PCE_Agentic_PRD_Set) shows every output this playbook produces; the templates folder holds the blank skeletons
**Status:** draft for David's review

---

## 0. What you are producing

One folder, named for the product, containing:

```
<PRODUCT>_Agentic_PRD_Set/
├── <PRODUCT>_00_Index.md              manifest, provenance legend, reading order
├── <PRODUCT>_H_Hub.md                 the Agentic PRD proper, H0–H14
├── <PRODUCT>_S1_Design_Record.md
├── <PRODUCT>_S2_Evaluation_Specification.md
├── <PRODUCT>_S3_Identity_Access_Security.md
├── <PRODUCT>_S4_Risk_Jurisdiction_Compliance.md
├── <PRODUCT>_S5_Operations.md
├── <PRODUCT>_S6_Iteration_Change_Record.md
└── <PRODUCT>_M/
    ├── README.md                      store index
    ├── AGENTS.md                      standing instructions
    ├── traceability.csv               one row per requirement
    ├── specs/<capability>/spec.md     requirements + WHEN/THEN scenarios
    └── changes/<name>/                proposal, delta specs, tasks; archive/ when done
```

Word versions of the index, hub, and spokes are generated from the markdown; M stays markdown and CSV.

---

## 1. Inputs

| Input | Required | What to do if missing |
|---|---|---|
| Source specification(s) for the product | Yes | Stop. Nothing is assembled from nothing. |
| Agentic PRD Standard v3 | Yes | Stop. |
| Decision log for the organization's instance of the standard (owners, platforms, thresholds) | Preferred | Proceed; every organization-specific field becomes a tagged [draft] or an open question |
| A prior conforming set (e.g., PCE) | Preferred | Proceed without; expect more drafts |
| Organization context: git platform, identity platform, governance document, spoke owners | Preferred | Tag every dependent field [draft] and list it in H12 open questions |

---

## 2. The provenance rule — applies to every sentence

Every substantive statement you write carries one of two tags:

- **[SRC §x]** — grounded in the source at the cited location. Use the source's own name (e.g., [PCE G1.3]).
- **[draft]** — written by you to satisfy a section the source does not cover. A proposal, not a fact.

Rules that follow from it:

1. Never invent a number. If the source gives none, write "not stated in source" or "not yet defensible" and put the measurement in the open-questions log.
2. Never renumber or invent an ID. Use the source's IDs. A requirement you must add is `[draft]` and enters through a change delta in M, not by editing the baseline.
3. Never upgrade a classification. Priorities (must-have/high-want), autonomy levels, OWASP labels, and personas you supply are `[draft]` even when obvious.
4. Never restate. If the source states a control once, cite it by ID everywhere else.
5. Only the hub makes claims, and every claim appears in H14 marked defensible or not, with an evidence ID. Before code exists, the honest state is "specified, not demonstrated."

An untagged assertion is a defect. A section left blank is a defect. A section filled with untagged invention is a worse defect.

### 2.1 Tag scoping

A tag covers a *block* — the content under one heading, through any subordinate headings, until the next heading of the same or higher level — when it sits in one of four places: on the heading line; on the first paragraph after the heading (the lead); on the last paragraph of the block (the foot), which covers prose only; or, for a table, on a caption or lead immediately before it, a tag line immediately after it, or in a provenance/source column. A tag never covers a table it does not immediately precede or follow, so an untagged row cannot hide inside a tagged block. Nothing under the document's level-1 title — the front matter, the provenance legend — scopes anything below it. Generated artifacts (M, the harness binding, the index, AGENTS.md) inherit their provenance from generation and are not audited statement by statement.


## 3. Procedure

### Step 1 — Ingest and map

1. Read the source completely. Build a **section map**: every source section → the standard section it feeds (hub H0–H14; spokes S1–S6). One source section may feed several standard sections; note each.
2. Build the **ID inventory**: every identifier the source uses (requirements, invariants, success criteria, constraints, assumptions, evals, controls), with its source section and, if the source gives one, its enforcement mechanism and verification. This becomes `traceability.csv`.
3. List every standard section the source does **not** cover. These are your drafts and open questions before you write a word.

### Step 2 — Run the proportionality worksheet

Answer T1–T7 from the source (§9.2 of the standard) and record the CRISP-AG agent class (§9.4), noting whether Class 4 write controls are carried. Record the evidence IDs. Select Full or Lite. In Lite, check the per-spoke promotions. Write the worksheet into H0 with signatures blank.

### Step 3 — Write the hub, in this order

The order puts the sections with the most unknowns first, so that later sections cite earlier ones.

| Order | Section | Fill rule |
|---|---|---|
| 1 | H4 Governing invariants | From the source's flagship invariants or hard constraints. Each: boundary, source of the boundary, subtle violations, enforcement layers. If the source names none, derive one to three from the hard constraints and tag [draft]. |
| 2 | H3 Purpose, safety property, objectives | Purpose from the source. Safety property: one sentence; if the source has none, draft it from the purpose and tag. Objectives: one per success criterion, prioritized; the business objective is "not yet defensible" unless the source gives a baselined number. |
| 3 | H9 Non-goals and action boundaries | Answer all six fixed categories yes/no from the source's constraints, deny-lists, and scope matrix; each "no" names its negative eval task. Add the source's free-form exclusions. |
| 4 | H12 Constraints, assumptions, open questions | Hard and soft constraints with sources; assumptions; then start the open-questions log with everything Step 1 found missing. |
| 5 | H10 Requirements | Point to `traceability.csv` for the full set; classify and rank the load-bearing ones in the hub, tagged [draft]; report the enforcing share; name the prompt-only requirements and their backstops. |
| 6 | H11 Success and release criteria | Success criteria from the source verbatim (ID, criterion, verification, target). Release criteria across all six dimensions; draft the ones the source lacks. |
| 7 | H6 User journeys | From the source's journeys or scenarios. Ensure at least one negative journey per H4 invariant; if the source lacks one, draft it from the invariant's enforcement and tag. |
| 8 | H5 Users and stakeholders | Stakeholder table from the source; personas drafted from stakeholders plus journeys, tagged. |
| 9 | H8 Delegation authority and accountability | List every action the system can technically perform; position each on the DAS (PROHIBITED · HUMAN-ONLY · HITL-REQUIRED · AGENT-DIRECTED · FULLY-AUTONOMOUS) from what the source says the agents do and where humans sit, with the enforcing mechanism and approvers; the six H9 categories are the first rows; tag the classification. Human of record from the source's release path. Sponsor per agent: usually open. |
| 10 | H7 Product principles | Enterprise principles by reference; product principles drafted from what the source repeats. |
| 11 | H2 Problem statement | From the source, with its own refusals to invent figures preserved. Business lever from the source or open. |
| 12 | H13 Release scope and window | Scope from the source; window and allocation usually open. |
| 13 | H1 Press release and FAQ | Written last, in customer language, from H2–H4 and H9. Internal FAQ answers the "why not X" questions the source argues against. Always [draft] unless the source has one. |
| 14 | H14 Manifest and claims | Manifest of spokes with versions. Claims matrix: one row per claim the product would make; state "specified, not demonstrated" for anything without passed verification. |
| 15 | H0 Document control | Last: lineage, audiences, what is and is not claimed, reconciliation statement, registry status, worksheet, tests not yet run, four-line self-check with pointers. |

### Step 4 — Write the spokes

Each spoke opens with the standard's section list for that spoke and fills every section. Each spoke cites hub IDs and never restates hub content. Specific rules:

- **S1** — contracts condensed to their normative clauses, in the source's words; the orchestration decision and its reason; schemas verbatim in a code block; ADR table drafted from the source's rationale.
- **S2** — a mapping table from every H11 criterion and every H9 "no" to a suite, a task family, a grader, and whether the task is negative; then suites, consistency requirement, graders, sufficiency, cost, unlocks, drift, measurement plan, and S2.10 capability frontier and graduation per DAS action. Where the source lacks pass^k, holdout, or cost, draft and tag.
- **S3** — identity as specified *and* the target state under the standard (agent identity per agent, sponsor, lifecycle); S3.1a the ATF trust level and sponsor lifecycle; the role-capability matrix verbatim; isolation controls; threat model with OWASP labels tagged [draft] until verified; logging-level decision stated.
- **S4** — regulatory frame table in instrument → what bites → IDs form; per-geography table with the applicability tests; risk management by reference to the enterprise governance document with deltas only; impact assessments with status; domain controls; standards watch.
- **S5** — observability, runtime controls, human-intervention triggers as a table (trigger → what happens → who), runbook drafted from the controls, cost and capacity with status, and S5.6 the Workflow & Workforce Impact Record (as-is/to-be with DAS positions, reviewer-capacity model).
- **S6** — editable surfaces, change control from the source, the spec-delta process, release history with next-release trigger.

### Step 5 — Generate M

1. `traceability.csv` from the ID inventory: `req_id, requirement, source_layer, source_section, mechanism_class, verification_planned, source_of_requirement, standard_location, can_refuse`.
2. One `specs/<capability>/spec.md` per governing invariant and per major capability. Each `### Requirement:` heading carries the source ID. Scenarios: positive ones from H6 journeys; negative ones from H9 and H4. Mark `[negative]` and `[positive]`.
3. `AGENTS.md`: the non-negotiable boundaries from H9 as numbered rules; how to change the system; the provenance discipline; ingested content is data.
4. At least one worked `changes/<name>/` if the standard requires a change the source has not made (identity migration is the usual first one).
5. `README.md`: layout, format, mapping table, what is not here.

### Step 6 — Generate the index

Provenance legend first. Table of artifacts with owner and version. Reading order. Mapping to the standard. Notes for the agent builder.

### Step 7 — Quality gates (run before delivery)

| Gate | Check | Pass condition |
|---|---|---|
| Provenance audit | Every paragraph and table row has a tag | No untagged assertions |
| ID audit | Every ID in the set exists in `traceability.csv` or is tagged [draft] inside a change delta | No orphan or invented IDs |
| Restatement audit | No control is defined in two places | Second occurrence cites the first |
| Claims audit | Claims appear only in the hub; each is in H14 with an evidence ID and a defensibility marking | No claim outside H14 |
| Boundary audit | Every H9 "no" has a negative scenario in M and a task family in S2 | One-to-one |
| Section conformance (R-01) | Every section the standard requires is present in the hub, spokes, and M | No missing sections |
| Invariant audit | Every H4 invariant has a negative journey in H6 and an adversarial suite in S2.2 | One-to-one |
| Link audit | Every cross-reference resolves to an existing file and section | No dead links |
| Number audit | Every number traces to the source or is labeled as a target, draft, or open | No invented figures |
| Completeness questions | The three questions of standard §8.1 answered yes | — |
| Reader-test kit | The fifteen questions of standard Appendix C are answerable from the set | Recorded, not necessarily run |

---

## 4. Anti-patterns

- Filling a section with plausible prose because the template has a heading. If the source is silent, the section says so and tags a draft.
- Promoting "specified" to "demonstrated" because the mechanism is convincing.
- Deriving a business case number from adjectives in the source ("substantially manual" is not "three days").
- Adding a requirement to make the source conform to the standard by editing the baseline instead of proposing a delta.
- Labeling a threat model with a framework's IDs from memory and not flagging the labels for verification.
- Collapsing negative journeys into positive ones ("the system handles conflicts correctly") — the refusal, the flag, or the abstention must be the scene.
- Writing the press release in the source's voice. It is for the customer.
- Restating a control in every spoke that touches it.

---

## 5. Templates

Blank skeletons with fill instructions are in `templates/`: `HUB_TEMPLATE.md`, `S1_TEMPLATE.md` … `S6_TEMPLATE.md`, `M_README_TEMPLATE.md`, `AGENTS_TEMPLATE.md`, `INDEX_TEMPLATE.md`, `traceability_template.csv`. Each section contains a comment stating what to fill, from where, and the tag to use when the source is silent.

---

*Agentic PRD Assembly Playbook v1 — 2026-09-09*
