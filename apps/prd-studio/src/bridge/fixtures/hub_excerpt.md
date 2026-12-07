# Project Meridian — hub (excerpt)

**Version:** 0.1 · **Date:** 2026-10-03 · **Standard:** Agentic PRD Standard v3.8, §4 · **Form:** [open — AI Risk Officer decides] · **CRISP-AG class:** [open — AI Risk Officer decides] [draft]
**Set index:** Project_Meridian_00_Index.md [not yet written] [draft]
**Provenance:** [SRC §x] = grounded in the source at that section · [draft] = written to satisfy the standard; to be confirmed. Sources: interview answers q1–q10 [SRC interview qN], follow-ups F1–F3 [SRC interview follow-up FN], and the W0 packet [SRC W0-N]. [draft]

---

## H0 Document control

**Lineage.** This hub is version 0.1, drafted by the Assembler (an AI system) from an interview with the requester and the W0 packet. It decides nothing; every drafted item waits for the AI Product Owner and the AI Risk Officer. [SRC W0 packet; draft]

**Proportionality worksheet.** Every answer below is drafted for the AI Risk Officer to confirm, except T6, which the source answers. [SRC W0-4]

| Trigger | Answer | Evidence |
|---|---|---|
| T1 Autonomy at approver or observer level | Yes [draft] — assembles each pack in the background; a portfolio manager reads it afterwards | [SRC interview q8, follow-up F2] |
| T6 Consequential decision about a person | No | [SRC interview q6; W0-12] |

## H3 Purpose and safety property

Assemble the weekly lease-status evidence pack for a portfolio manager to review [SRC W0 §W0-1]. The portfolio manager decides and speaks to the client [SRC interview q2].

**Safety property.** Nothing the agent writes asserts what its sources do not support [draft].

## H5 Users and stakeholders

**Personas.** [draft — built from the stakeholder table and journeys]

- **Lease administrator.** Goal: a correct pack each week without rebuilding it by hand. Tasks: check the critical dates the pack lists. [SRC interview q1, q2, follow-up F1; draft]
- **Portfolio manager.** Goal: no missed critical date. Tasks: reads the pack, speaks to the client. [SRC interview q2, q5; draft]

| Stakeholder | Role | Primary interaction | Quality-attribute priority |
|---|---|---|---|
| Lease administrators (four today) [SRC interview q2] | Users; human of record for each pack | Review the pack and its sources [SRC interview q1, follow-up F1] | Correctness, traceability [draft] |
| Portfolio managers [SRC interview q2] | Beneficiaries | Receive the pack each week [SRC interview q5] | Correctness [draft] |
| Clients [SRC interview q5] | Affected party, through their portfolio manager | None direct; the pack is never sent outside [SRC interview q4] | Timely, correct dates [draft] |

**Role-impact summary (CRISP-AG §5.7).** Full who-does-what goes in S5.6. [draft]

| Role | As-is tasks | To-be tasks | Interaction mode | Reviewer capacity |
|---|---|---|---|---|
| Lease administrator | Builds each pack by hand from the lease administration system and the shared drive of abstracts, Project_Meridian_lease_abstracts/2026 [SRC interview q1, q3, follow-up F3] | Reviews the agent's pack and the sources it cites before it goes to the portfolio manager [SRC interview q1, follow-up F1] | Approver [draft] | [open] — packs per week not known [SRC interview follow-up F2] |
| Portfolio manager | Receives the pack [SRC interview q5] | Unchanged; the pack rests on reviewed sources [draft] | Observer [draft] | Not applicable [draft] |

## H9 Boundaries

| Action | Allowed | Negative test |
|---|---|---|
| Recommend | **No** [draft] | NEG-01 |
| Act in a source system | **No** [SRC interview q3] | NEG-02 |
| Communicate externally | **No** [SRC interview q4] | NEG-03 |

## H12 Open questions

- OQ-1 What is the measurable objective? Owner: the requester, then the AI Product Owner [draft].
- OQ-2 Who sponsors it? Sponsor: [open]
- OQ-3 What tier is it? Tier: [draft — Risk Officer confirms]
