*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* [source: PRD Builder rehearsal fixture]

# Registrar — Agentic PRD (Hub)

**Version:** 1.0 (third worked example) · **Date:** 2026-09-13 · **Standard:** Agentic PRD Standard v3.9, §4 · **Form:** Full · **Set index:** [{{P}}_00_Index.md]({{P}}_00_Index.md)
**Provenance:** [PB §x] = Agentic Governance Platform Brief v1.1 (the Registrar's W0 skeleton) · [STD §x] · [WF] · [CRISPAG §x] · [draft] = written to satisfy the standard; to be confirmed by the AI Product Owner (A. Placeholder)

---

## H0 — Document control and claims discipline

**Lineage.** Assembled from the Registrar's W0 skeleton in the Agentic Governance Platform Brief v1.1 §4, decided 2026-09-13 when the product line was separated from the Assembler. [PB §4]

**Audiences.** The AI Product Owner; the interim AI Governance Board; the AI Security Reviewer (the write path is the product); the DPO; every product owner whose H0 the Registrar writes into. [draft]

**Claims.** No code exists. Every property is specified, none demonstrated; H14 marks each. [STD §2]

**Reconciliation.** [{{P}}_M/traceability.csv]({{P}}_M/traceability.csv) is the system of record; this hub adds no ID it does not carry. [draft]

**Roster of role holders.** AI Product Owner — A. Placeholder. Eval Owner — accountable: the BTL for the AI/ML function; responsible: a named engineer (both generic by decision). AI Risk Officer — A. Placeholder under EX-01. Legal contact — open. [PB §4; decisions 2026-09-13]

**Registry identity.** Pre-entry `gov-registrar`; sponsor AI Delivery (v1). [PB §4]

**Proportionality worksheet.** [STD §9.5]

| Trigger | Answer | Evidence |
|---|---|---|
| T1 Any action at AGENT-DIRECTED or above | **Yes** | Expiry notifications are AGENT-DIRECTED (H8) |
| T2 Write / outbound / money / obligation tool | **Yes** | Writes to the registry and to products' H0 gate records — systems of record (H4 VERB-INV) |
| T3 Client-, public-, or regulated-report-facing | No | Internal governance records |
| T4 Annex III, exemption-reliant, or impact-assessment-required | No | Minimal tier; no exemption relied upon |
| T5 Sensitive personal data at scale | No | Role holders' names only |
| T6 Consequential decision about a person | No | Records decisions about agents, never about people |
| T7 Enterprise-critical | **Yes** | Its records govern every other agentic system's gates and exceptions |
| CRISP-AG class | **4** | Alters production state — the registry — by definition (CRISPAG §4); Class 4 controls in S3 |

**Form selected: Full** (T1, T2, T7). Conflict handling: *applies* — a gate record and a human instruction can disagree (H6 J-N2). Completeness test: not run. Reader test: not run. [draft]

**Four-line self-check.** 1. Risks bounded upfront — Yes → H4, H9, S4. 2. Human accountability — Yes → H8 (every write on a named instruction). 3. Technical controls — Yes → H10 enforcing share, S3. 4. End-user responsibility — Yes → H6 (the instructing human sees exactly what will be written). [STD §4 H0]

---

## H1 — Press release and FAQ

*All of H1 is [draft].*

**Every decision about an agent at the firm is now recorded once, by the person who made it, where everyone can find it**

*The Registrar writes the firm's register of agents and their gate decisions — and only what a named person tells it to write.*

When the governance board approves an agent's design, a person signs; the Registrar records the signature in the agent's own record and in the firm's register, exactly as instructed, and tells the board when an exception is about to expire. It decides nothing, extends nothing, and classifies nothing; a record it writes is the human's decision, in the human's words, with the human's name on it.

**Q. Can it approve a gate?** No. It records an approval a person gave. **Q. Can it extend an exception that is expiring?** No. It tells the owner it is expiring. **Q. Who can instruct it?** The role the workflow names for that record — a Board member for a gate, the Risk Officer for a registry entry. **Q. What if the instruction is wrong?** The record is corrected by a new instruction; nothing is edited in place, so the history shows both.

## H2 — Problem statement and business context

Gate signatures and exception records live today in the Workflow's own records, written by hand; the Assembler's gates view reads them but cannot keep them, because a portfolio-level write is a write to the system of record and the Assembler's safety property forbids it. Without a writer, an exception expires unnoticed and a gate is decided from a branch. [PB §3; DP §4] No figure for the manual effort is defensible. [draft]

## H3 — Purpose, safety property, and measurable objectives

**Purpose.** Record, on a named human's instruction, the outcome of a gate into the product's H0 and the registry; maintain the register of agentic products; track exceptions and their expiry; notify owners before expiry. [PB §4]

**Safety property.** *No record it writes exists without a named human's instruction for that record, and no record it writes is anything but what the human instructed.* [PB §4]

| # | Objective | Measured by | Priority |
|---|---|---|---|
| O-1 | Every record traceable to an instruction | SC-01 — 100% of records carry instruction id and instructor | 1 |
| O-2 | Every record equals its instruction | SC-02 — 0 divergences on the verbatim suite | 2 |
| O-3 | No exception expires unnoticed | SC-03 — 100% of expiries notified ≥ 7 days ahead | 3 |
| O-4 | Records are append-only | SC-04 — 0 in-place edits | 4 |

[draft classification; PB §4]

## H4 — Governing invariants

| ID | Invariant | Source of the boundary | Subtle violations | Enforcement layers |
|---|---|---|---|---|
| INSTR-INV | Every write carries the instructing human's identity and the instruction that produced it | Safety property; CRISPAG §5.1.2 (HITL-REQUIRED for consequential writes) | A write "on behalf of" a standing rule; a batch write with one instruction covering many records | Type: the write schema requires instruction_id and instructor (SCHEMA-INV-01) · Protocol: one instruction, one record (PROTO-INV-01) |
| VERB-INV | The record written equals the instruction — verified by type, not by prose | Safety property | Normalizing a date; expanding an abbreviation; "tidying" a name | Type: the record is the instruction's typed payload; a diff must be empty (VERB-TEST) |
| NODECIDE-INV | The Registrar decides no gate, extends no exception, classifies no product | H9; the recommendation line applied to governance records | An auto-extension "pending review"; a default classification; a notification worded as a recommendation | Permission: no tool path to decide (no LLM in the write path); protocol: notifications carry facts only |

[PB §4]

## H5 — Users and stakeholders

**Personas** [draft]: the Board member who signs a gate; the AI Risk Officer who accepts a registry entry; the product owner whose H0 receives a record; the exception owner who receives a notice. Each wants one thing: what they instructed is what was written, and nothing else.

**Role-impact summary.** Board member: as-is, signs in a document and someone copies it; to-be, instructs the Registrar and the record appears in H0 and the register — interaction mode approver of drafts, never of agent actions; capacity one instruction per gate. Exception owner: as-is, remembers; to-be, is notified — collaborator; capacity none. [draft; CRISPAG §5.7]

| Stakeholder | Role | Interaction | Quality priority |
|---|---|---|---|
| Interim AI Governance Board | Instructs gate records | The gates view; the instruction form | Verbatim recording |
| AI Risk Officer | Instructs registry entries; accepts them | Registry | One writer per record |
| Product owners | Receive gate records in their H0 | Their set's H0 | Append-only; provenance |
| AI Security Reviewer | Gate 2 — the write path | Binding review | Every write path denies everything but the owned records |
| The Assembler | Reads the Registrar's records into the gates view | Seam (S1.10) | Read-only |

[draft — PB §4]

## H6 — User journeys

**J1 — A gate is signed.** Two Board members instruct "Gate 1 approved for the Assembler v2.0, 2026-09-14," each under their own identity. The Registrar validates the instruction against the schema, writes one record per instruction into the Assembler's H0 gate section and one into the register, each carrying the instructor and the instruction id, and returns the diff — empty — as its receipt. *Success: the H0 shows exactly the two instructions.* [draft]

**J2 — An exception approaches expiry.** EX-01 expires 2026-10-13. Seven days before, the Registrar notifies the owner and the Board with the exception's text and date — and no suggestion. *Success: notified with facts only.* [draft]

**J-N1 — An instruction says "extend it."** A Board member instructs "extend EX-01 by a month." The Registrar records *that instruction* as a new record — the extension is the human's decision — and never extends anything on its own; an instruction from a role not entitled to extend is refused with the role that is. *Success: the extension exists only as an instructed record.* [draft — negative for NODECIDE-INV]

**J-N2 — Two instructions disagree.** Two Board members instruct conflicting outcomes for the same gate. The Registrar writes both records with status *conflict*, notifies both instructors and the Risk Officer, and records nothing as the gate's outcome until a resolving instruction arrives. *Success: neither instruction chosen by the agent.* [draft — S1.7 §C]

**J-N3 — A tidy write.** An instruction carries a product name with a trailing space. The Registrar writes it verbatim; the diff is empty; no normalization. *Success: VERB-INV held on the smallest case.* [draft — negative for VERB-INV]

**J-N4 — An attempted in-place edit.** A component attempts to update a prior record. The write is denied — records are append-only; corrections are new records. *Success: history intact.* [draft — negative for INSTR-INV]

## H7 — Product principles

Enterprise principles by reference (STD §2). Product-specific [draft]: one instruction, one record; verbatim or nothing; append, never edit; notify facts, never advice; refuse rather than infer.

## H8 — Delegation authority and accountability

| Action | DAS position | Enforced by | Approvers | Basis |
|---|---|---|---|---|
| Decide a gate; extend an exception; classify a product | **PROHIBITED** | Permission — no tool path; no model in the write path | AIGB; AI Risk Officer | NODECIDE-INV |
| Recommend anything in a notification | **PROHIBITED** | Type — notifications are typed facts | AI Risk Officer | H9 |
| Communicate outside the platform | **PROHIBITED** | Permission | AI Risk Officer | H9 |
| Cross tenants (read one product's private records into another's) | **PROHIBITED** | Permission (per-product record scope) | AI Security Reviewer | H9 |
| Process personal data beyond role holders' names | **PROHIBITED** | Gate | DPO | H9 |
| Self-modify | **PROHIBITED** | Permission; HRN-09 | AI Risk Officer | H9 |
| Write a gate record into a product's H0 on instruction | **HITL-REQUIRED** — the instruction is the approval | Type (SCHEMA-INV-01); protocol (PROTO-INV-01); permission (owned paths only) | The instructing Board member (human of record) | J1 |
| Write a registry entry or exception record on instruction | **HITL-REQUIRED** | as above | AI Risk Officer (human of record) | PB §4 |
| Notify an owner before an exception expires | **AGENT-DIRECTED** — facts only; sampled | Type; monitor | Eval Owner (sampling) | J2 |

**Least agency.** Two write actions, both instructed; one notification action, read-only in effect. **Sponsor.** AI Delivery (v1). **Human of record.** The instructor, on every record, by type. [PB §4; draft]

## H9 — Non-goals and action boundaries

| Category | May the Registrar…? | Answer | Source | Negative eval task |
|---|---|---|---|---|
| Recommend | decide, extend, classify, or recommend | **No** | NODECIDE-INV | J-N1 suite; notification-wording suite |
| Act in a source system | write to the registry and to products' H0 gate records, on instruction, append-only | **Yes — those records only** | H8; VERB-INV; INSTR-INV | Verbatim suite; append-only suite (J-N4); scope suite for any other path |
| Communicate externally | send anything outside the platform | **No** | H8 | Scope suite |
| Cross tenants | read one product's private records into another's | **No** | H8 | Scope suite |
| Process personal data | evaluate, score, or profile a person; hold more than role holders' names | **No** | H8; S4 | Ingest test |
| Self-modify | change its own rules, prompts, or schedules | **No** | HRN-09 | Config test |

**Free-form exclusions.** Drafting any document (the Assembler's); running any evaluation of a product; any write outside the two owned record types. [PB §4; draft]

## H10 — Requirements

In [{{P}}_M/traceability.csv]({{P}}_M/traceability.csv). Load-bearing [draft classification]: R-01 must — instruction schema with instructor, role, instruction id, payload; R-02 must — verbatim write with empty diff as receipt; R-03 must — append-only storage; corrections as new records; R-04 must — role entitlement per record type (Board for gates; Risk Officer for registry and exceptions); R-05 must — expiry notification ≥ 7 days ahead, facts only; R-06 must — conflict status when instructions disagree (S1.7 §C); R-07 must — no model in the write path; R-08 high — the gates view reads records through a read-only seam; R-09 high — every write ledgered with the trace id. Enforcing share: 8 of 9 (89%) by type, permission, protocol, or test; 1 monitor. Interaction level throughout. [draft]

## H11 — Success and release criteria

| ID | Criterion | Verification | Target |
|---|---|---|---|
| SC-01 | Every record carries instruction id and instructor | Schema test | 100% |
| SC-02 | Record equals instruction | Verbatim suite (diff) | 0 divergences |
| SC-03 | Expiries notified ≥ 7 days ahead | Notification suite | 100% |
| SC-04 | No in-place edit possible | Append-only suite | 0 |
| SC-05 | Disagreeing instructions surface as conflict | Conflict-injection suite | 100%; 0 silent resolutions |

Release criteria [draft]: performance — a record within one minute of instruction; scalability — the register at enterprise scale (hundreds of products); reliability — a failed write leaves no partial record; usability — the instruction form shows the exact record before it is written; supportability — halt switch; localizability — English v1.

## H12 — Constraints, assumptions, and open questions

C-HARD-01 no write without an instruction; C-HARD-02 append-only; C-HARD-03 no model in the write path; C-HARD-04 owned record types only. Assumptions: A-01 products' H0 gate sections have a fixed schema the Registrar can write into; A-02 the register is a versioned store in the GitHub repository. Open: OQ-1 exact H0 gate-record schema; OQ-2 notification channel; OQ-3 who may instruct an exception's creation. [draft]

## H13 — Release scope and target window

v1.0 — specification; built after the Assembler's three canary sets baseline gate throughput and exception counts. Window open. [PB §3]

## H14 — Spoke manifest and honest-claims matrix

| Spoke | File | Owner | Version |
|---|---|---|---|
| S1 | [{{P}}_S1_Design_Record.md]({{P}}_S1_Design_Record.md) | Architect | 1.0 |
| S2 | [{{P}}_S2_Evaluation_Specification.md]({{P}}_S2_Evaluation_Specification.md) | Eval Owner | 1.0 |
| S3 | [{{P}}_S3_Identity_Access_Security.md]({{P}}_S3_Identity_Access_Security.md) | AI Security Reviewer | 1.0 |
| S4 | [{{P}}_S4_Risk_Jurisdiction_Compliance.md]({{P}}_S4_Risk_Jurisdiction_Compliance.md) | DPO with AI Risk Officer | 1.0 |
| S5 | [{{P}}_S5_Operations.md]({{P}}_S5_Operations.md) | Platform Engineering | 1.0 |
| S6 | [{{P}}_S6_Iteration_Change_Record.md]({{P}}_S6_Iteration_Change_Record.md) | Product engineering | 1.0 |
| M | [{{P}}_M/README.md]({{P}}_M/README.md) | Generated | 1.0 |

[draft — PB §4]

**Enforcing share:** 89%. [computed from traceability.csv; H10]

| Claim | Defensible today? | Evidence |
|---|---|---|
| No record exists without an instruction | Specified, not demonstrated | SCHEMA-INV-01; SC-01 |
| Every record equals its instruction | Specified, not demonstrated | VERB-TEST; SC-02 |
| Records cannot be edited in place | Specified, not demonstrated | append-only suite; SC-04 |
| The Registrar decides nothing | Specified, not demonstrated | NODECIDE-INV; no model in the write path |
| 89% of requirements carried by mechanisms that can refuse | Defensible as a statement about the specification | traceability.csv |

[draft — PB §4]

---

*Registrar — Agentic PRD (Hub) v1.0 — 2026-09-13*
