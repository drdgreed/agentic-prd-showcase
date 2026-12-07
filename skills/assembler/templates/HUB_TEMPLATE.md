# <PRODUCT> — Agentic PRD (Hub)

**Version:** 0.1 · **Date:** YYYY-MM-DD · **Standard:** Agentic PRD Standard v3.10.4, §4 · **Form:** Full | Lite · **CRISP-AG class:** 1 | 2 | 3 | 4
**Set index:** [<PRODUCT>_00_Index.md](<PRODUCT>_00_Index.md)
**Provenance:** [SRC §x] = grounded in the source at that section · [draft] = written to satisfy the standard; to be confirmed

<!-- WRITE ORDER (playbook §3 step 3): H4, H3, H9, H12, H10, H11, H6, H5, H8, H6 Interface, H7, H2, H13, H1, H14, H0. Only the hub makes claims; every claim goes in H14. -->

---

## H0 — Document control and claims discipline
<!-- Lineage; audiences; what this document claims and does not claim (before code: "specified, not demonstrated"); reconciliation against the system of record (name the file); registry identity status; proportionality worksheet T1–T7 with evidence IDs, form selected, CRISP-AG class (and whether Class 4 write controls are carried); the ROSTER of role holders (AI Product Owner; Eval Owner — accountable holder and responsible engineer; AI Risk Officer; Legal contact); conflict-handling applicability declaration (applies / not applicable); interface applicability declaration (customer-facing / internal / not applicable; decided at W0); size recorded; signatures; completeness test and reader test status; IMDA four-line self-check with pointers. -->

**Proportionality worksheet.**

| Trigger | Answer | Evidence |
|---|---|---|
| T1 Autonomy at approver/observer level | Yes / No | <IDs> |
| T2 Write / outbound / money / obligation tool | Yes / No | <IDs> |
| T3 Client-, public-, or regulated-report-facing | Yes / No | <IDs> |
| T4 Annex III, exemption-reliant, or impact-assessment-required | Yes / No | <IDs> |
| T5 Sensitive personal data at scale | Yes / No | <IDs> |
| T6 Consequential decision about a person | Yes / No | <IDs> |
| T7 Enterprise-critical — outputs govern other agentic systems | Yes / No | <IDs> |

**Form selected:** Full | Lite. **CRISP-AG class:** __ (Class 4 ⇒ T2; Class 3 ⇒ S1 promotion). **Conflict handling:** applies | not applicable. **Roster:** APO __ · Eval Owner (accountable) __ / (responsible) __ · ARO __ · Legal __. **Size:** agents __ (delegating? __) · tenants __ · jurisdictions __ · volume/period __ · roles __. **Signed:** product owner ___ · Model Risk / AI Governance ___.

**Interface applicability:** customer-facing | internal | not applicable.

**Completeness test:** not run | run YYYY-MM-DD. **Reader test:** not run | run YYYY-MM-DD.

**Four-line self-check:** 1. Risks bounded upfront — Yes/No → __ · 2. Human accountability — Yes/No → __ · 3. Technical controls — Yes/No → __ · 4. End-user responsibility — Yes/No → __

**Referral record.** One row for each referral this document names. Status is `not referred` until the source records otherwise; never write a date or an outcome the source does not give.

| Referred to | For | Status | Outcome | Named person |
|---|---|---|---|---|
| AI Risk Officer | Tier, form, class and every DAS position (all drafted, none decided) | not referred \| referred YYYY-MM-DD \| decided YYYY-MM-DD | <what was decided, or "open"> | <name or "open"> |
| Legal | PROHIBITED and HUMAN-ONLY rows with a legal source; any T6 hit | not referred \| referred YYYY-MM-DD \| decided YYYY-MM-DD | <outcome or "open"> | <name or "open"> |
| Data Protection Officer | Any T6 hit; sensitive personal data (T5) | not referred \| referred YYYY-MM-DD \| decided YYYY-MM-DD | <outcome or "open"> | <name or "open"> |
| Vendor Control Owner | Vendor dependencies (W0-13) | not referred \| referred YYYY-MM-DD \| decided YYYY-MM-DD | <outcome or "open"> | <name or "open"> |

## H1 — Press release and FAQ
<!-- [draft] unless the source has one. One-page launch-day press release in the customer's language: headline, subheading, problem, solution, benefit, one quote. External FAQ (customer questions). Internal FAQ (feasibility, cost, risk, metrics, "why not X"). No jargon, no internal acronyms. -->

## H2 — Problem statement and business context
<!-- Today's workflow step by step with durations only where defensible; failure modes named; business lever (or open); why an agentic system; explicit statement of which figures are not defensible. -->

## H3 — Purpose, safety property, and measurable objectives
<!-- One paragraph of purpose. One-sentence safety property (draft if absent). Objectives table: # | objective | measured by | priority. Business objective "not yet defensible" unless baselined. -->

## H4 — Governing invariants
<!-- One to three. Table: ID | invariant | source of the boundary | subtle violations | enforcement layers (type / scope / protocol / gate) and the suite that verifies it. -->

## H5 — Users and stakeholders
<!-- Personas (few; goals; tasks; quality priority) — usually [draft] from the stakeholder table + journeys. Stakeholder table: stakeholder | role | primary interaction | quality-attribute priority. ROLE-IMPACT SUMMARY (CRISP-AG §5.7): per user role — as-is tasks, to-be tasks, interaction mode (operator / collaborator / consultant / approver / observer — the only place these descriptors are used), reviewer-capacity figure; full WWIR in S5.6. -->

## H6 — User journeys
<!-- J1…Jn, each a walk-through ending in a success condition. At least one NEGATIVE journey per H4 invariant (the system refuses, flags, or abstains). Where conflict handling applies: one negative journey for source disagreement (both surfaced, none chosen; a precedence-resolved conflict shown with its rule). -->

<!--
### H6 Interface
(Delete this scaffold when the interface applicability declaration is not applicable. Counts toward the fifteen-page hub cap (§3.2). Items 2, 3 and 5 as tables. Per-screen detail goes in M `specs/ui/spec.md`. Aim under about 350 words, a third of the PCE spike's 1,041-word UI spec.)
1. Channels, per H5 persona and role and per H9 outbound recipient: screen, conversation, or embedded. Affected non-users and system stakeholders are not listed unless they receive an outbound communication.
2. Screens (table): screen, who, main task, primary action or *none (view only)*.
3. Decision evidence (table): per H8 HUMAN-ONLY or HITL-REQUIRED action and consequential output acted on here, what is shown beside it (values, sources, as-of dates) and what must still be consulted outside. For a T6 task, includes the information H8's overturn-authority test requires, cited and not restated.
4. Where and how the S4.5 transparency notice and the H8 disclosed principal appear, for each channel on which S4.5 requires the notice ([open] until W2).
5. States (table): error, empty, stale, refused/flagged/abstained, unavailable, conflict, blocked, handoff (S5.3); each with its source or *cannot occur* with reason; each says what happened and what to do next.
6. Conversations: voice and tone, and how an out-of-boundary request (H9) is declined.
7. Visual standard: the UI reference (change `ui-reference`) [open — O14], and any deviation with its reason.
8. Controls: no control that makes the system take an H9-excluded or H8 PROHIBITED action (conversations: the request is declined). Controls for actions a person performs are not affected; neither statement replaces H8's enforcement mechanism or is a claim in H14.
Items the sources do not state are *[open] — not stated in source*; never supply them. Cite H5's accessibility target per channel; do not restate it. Name any channel the target does not cover, with H5's record of how accessibility is handled there. Each item that becomes a requirement carries its H10 ID or a `UI-` ID, traced in traceability.csv.
-->

## H7 — Product principles
<!-- Enterprise principles by reference; product-specific principles as a short list (tag if drafted). -->

## H8 — Delegation authority and accountability
<!-- DAS table (CRISP-AG §5.1): action | position (PROHIBITED · HUMAN-ONLY · HITL-REQUIRED · AGENT-DIRECTED · FULLY-AUTONOMOUS) | enforced by (H10 class) | approvers and review levels (Legal, Operations, Executive, Responsible AI / Privacy) | evidence cadence | basis. The six H9 categories are the first rows, PROHIBITED unless answered yes with a source. Ceiling: nothing above HITL-REQUIRED for a T6 task or an irreversible high-consequence action. Least agency and graduation (evidence in S2.10). Sponsor per agent identity. Human of record table: output | human | enforcement. -->

| Action | DAS position | Enforced by | Approvers | Basis |
|---|---|---|---|---|
| Recommend / evaluate / rank by judgment | | | | |
| Act in a source system | | | | |
| Communicate externally | | | | |
| Cross tenants | | | | |
| Process personal data | | | | |
| Self-modify | | | | |
| <every other action the system can technically perform> | | | | |

## H9 — Non-goals and action boundaries
<!-- Fixed categories, ALL answered: Recommend · Act in a source system · Communicate externally · Cross tenants · Process personal data · Self-modify — each: Yes/No | source IDs | negative eval task. Each No is a PROHIBITED row of H8. Then free-form exclusions with reasons. -->

| Category | May the system…? | Answer | Source | Negative eval task |
|---|---|---|---|---|
| Recommend | issue a recommendation, evaluation, ranking-by-judgment, or opinion of value | | | |
| Act in a source system | write to, or trigger an action in, any system of record | | | |
| Communicate externally | send anything outside the platform | | | |
| Cross tenants | let one tenant's data reach another, in detail or in aggregate | | | |
| Process personal data | evaluate, score, or profile a natural person | | | |
| Self-modify | change its own prompts, policies, tools, or parameters without a human approval gate | | | |

## H10 — Requirements
<!-- Point to traceability.csv for the full set (H10 carries the full list by reference; the page cap applies to the hub body). Enforcing share — reported, not gated — and the prompt-only requirements with backstops. Table of load-bearing requirements: class (must-have / high-want / nice-to-have — [draft]) | rank | requirement (IDs) | objective | mechanism class. Interaction level: what a user or system does and what must be true afterward, not the mechanism. -->

## H11 — Success and release criteria
<!-- Success criteria verbatim from source: ID | criterion | verification method | target. Release criteria: performance, scalability, reliability, usability, supportability, localizability — each with minimum and provenance. -->

## H12 — Constraints, assumptions, and open questions
<!-- Hard constraints with sources; soft constraints; numbered assumptions; open-questions log: # | question | owner. -->

## H13 — Release scope and target window
<!-- This release's scope; target window with context (or open); engineering-foundation allocation (or not set); pointer to strategy/roadmap elsewhere. -->

## H14 — Spoke manifest and honest-claims matrix
<!-- Manifest: spoke | artifact link | owner | version. Enforcing share. Claims matrix: claim | defensible today? (specified, not demonstrated / demonstrated / not yet claimable) | evidence ID. -->
