> **Accepted 2026-11-29 by David Reed (owner), "Accept Agentic PRD standard version 3.10.4 as owner, 2026-11-29."; single-member approval listed for the interim AIGB's ratification. Applied as v3.10.4 at specs 3e1bc5e93c1dc1852208ae51706175474a218a36; this record copies the change file at specs 4ecff2fcd2655986f5681c28b3f7d888f7b9727f.**

# Agentic PRD Standard v3.10.4 — interface change set IFX-01..IFX-05 (change draft)

**Version:** change draft v1 · **Date:** 2026-11-28 · **Against:** v3.10.3 (sha256 8e8d6d4398399a5f45d026dfb5114d1e0d1c4dbae90db4a58a99e5cd67e9e2a1) · **Edition on acceptance:** v3.10.4
**Source:** design record drdgreed/agentic-prd-showcase standards/records/Agentic_PRD_Standard_H6_Interface_Design_v0.1.md (content v0.2) at agentic-prd-showcase 71fce7ef2eca3a106497d8f4d433bcd32d69bf3a (PR #82, merged 2026-11-29) · **Terms:** registry/concordance.yaml 2.3 (held in registry/pending/concordance-terms-v3.10.4.yaml until acceptance; that file is deleted)
**Status:** accepted 2026-11-29 by David Reed (owner); applied as v3.10.4 · **Numbering:** IFX-01..IFX-05
**Applied:** 2026-11-29, in place to `Agentic-PRD-Standard.md` as v3.10.4 with `apply_ifx.py` (applied 11 of 11); terms moved into `registry/concordance.yaml` 2.3. Single-member owner approval, listed for the interim AIGB's ratification.
**Changed at acceptance:** the edition departs from this file in two places, by the owner's decisions of 2026-11-29. The four stale lines listed under On acceptance were corrected (§1.5, Appendix F and the closing line name v3.10.4 and register 2.3; §0.5 is not restated). O14–O16 read "date: to be set by the owner (none was set at the acceptance of v3.10.4, 2026-11-29)", not "set at the acceptance of v3.10.4".

Each heading holds one pair. Current and Replacement text are `~~~text` blocks, matched as whole lines; the content excludes the closing newline.

## IFX-01 — H0: interface applicability declaration
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:212 (a new bullet and Note after it)
**Current text.**
~~~text
- the **conflict-handling applicability declaration**, decided at W0: *applies* (two or more sources can assert the same fact; S1.7 §C is binding) or *not applicable* (single-source);
~~~
**Replacement text.**
~~~text
- the **conflict-handling applicability declaration**, decided at W0: *applies* (two or more sources can assert the same fact; S1.7 §C is binding) or *not applicable* (single-source);
- the **interface applicability declaration**, decided by the AI Product Owner at W0 (O15). A product has a **human interface** where a person reads, hears or acts on something the product itself composes or presents: a screen, a pane, tab or card inside another product, a chat, an email or other message, or a voice exchange. The values are: *customer-facing* (any person who is not the firm's staff uses, or is reasonably likely to see, a human interface of the product, including one that staff operate in that person's presence); *internal* (only people acting for the firm, as employees or contractors under the firm accounts, use or see every human interface of the product); or *not applicable* (the product has no human interface: it only writes data that another system shows under that system's own design, or only produces output that a person rewrites before anyone else sees it). A product with interfaces of both kinds is *customer-facing*. A scheduled or background trigger does not make a product *not applicable*. Where H9 "Communicate externally" is answered yes, the declaration shall not be *not applicable*. *Customer-facing* or *internal* means the product has a human interface for H5 and that H6 Interface applies (H6). The declaration records who uses or sees the interface, not who receives the outputs, and it is not the T3 test. It does not determine whether any law or exception applies, which S4.2 records. A *not applicable* declaration does not decide the conditions of H5's accessibility target, S4.5's transparency notice or S1.7's content marking; those clauses keep their own. A set approved under v3.10.3 or earlier need not carry this declaration until the edition after v3.10.4;
  *Note:* the two interface values record the audience. H6 Interface has the same contents for both. A doubtful case should be declared *customer-facing*.
~~~
**Reason.** Design D4 switches H6 Interface on by a declaration in H0, beside the conflict-handling declaration and in its form. The three values are the design's call (§6.7), approved by David on 2026-11-28; the four declaration rules stand as drafted (D11). A human interface is defined by S4.5's interaction test, so the declaration cannot narrow S4.5, H5 or S1.7. Existing sets have until the edition after v3.10.4 (D15).
**Human verification:** required.

## IFX-02a — H6: the Interface part
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:254 (new paragraphs after it)
**Current text.**
~~~text
H6 shall contain named journeys (J1…Jn), each walked step by step and each ending in a stated success condition. It shall contain **at least one negative journey per governing invariant** — the system refuses, flags, or abstains — so that the boundary is shown holding, not only described. Where conflict handling applies, H6 shall contain **one negative journey for source disagreement**: two sources conflict, the system surfaces both with provenance, routes to a human, and modifies no source (S1.7 §C). Where a conflict is resolved by a precedence rule, that journey shall show the rule applied.
~~~
**Replacement text.**
~~~text
H6 shall contain named journeys (J1…Jn), each walked step by step and each ending in a stated success condition. It shall contain **at least one negative journey per governing invariant** — the system refuses, flags, or abstains — so that the boundary is shown holding, not only described. Where conflict handling applies, H6 shall contain **one negative journey for source disagreement**: two sources conflict, the system surfaces both with provenance, routes to a human, and modifies no source (S1.7 §C). Where a conflict is resolved by a precedence rule, that journey shall show the rule applied.

Where H0 declares an interface (*customer-facing* or *internal*), H6 shall contain an **Interface** part, headed `### H6 Interface` (a subtitle may follow on the heading line), approved with the hub at W1. H6 Interface shall be written from the hub's sources: H5, H6, H8, H9, the answers and the source documents. Where the sources do not state an item, H6 Interface shall record it as *[open] — not stated in source* and shall not supply screens, actions, tone or evidence that the sources do not give. H6 Interface shall state:

1. for each persona and each user role in H5 (role-impact summary), and for each recipient of an outbound communication (H9 "Communicate externally"), the channels used: a screen, a conversation (for example chat, email, SMS or voice), or an embedded channel inside another product (for example a Teams tab or card, or an Outlook pane). Affected non-users and system stakeholders in the H5 stakeholder table are not listed unless they receive such a communication;
2. for screens (pages or views of a graphical interface, including panes, tabs and cards shown inside another product): each screen, who uses it, their main task there, and its primary action, or *none (view only)*;
3. for each action H8 positions HUMAN-ONLY or HITL-REQUIRED, and each consequential output whose human of record acts on it through the interface: what the interface shows beside it (the values, sources and as-of dates that the sources name), and anything the person must still consult outside the interface. For a T6 task, this includes the information H8's overturn-authority test requires, cited and not restated;
4. for each channel that is a surface on which S4.5 requires the transparency notice, where and how the notice and the disclosed principal (H8; a firm requirement, Appendix F) appear. S4.5 states when the notice is required, and S1.7 sets the quality of every disclosure (Art. 50(5)); neither is restated here. In outbound messages, the S1.7 schema field carries the notice. On screens and in conversations, it is carried as a scenario in `specs/ui/spec.md` (§6), traced to an S2 task (H11). Until S4.5 and S1.7 are written (W2), this item draws on H8 and is recorded *[open]*;
5. for each screen and conversation, each of the following states that can occur, with its source, or *cannot occur* with the reason: *error* (the product failed); *empty* (nothing to show); *stale* (an input is older than the S1.7 staleness invariant allows); *refused*, *flagged* or *abstained* (the H6 negative journeys; H4, H9); provenance marked *unavailable* and a surfaced *conflict* (S1.7 §C, where conflict handling applies); *blocked* (an approval or gate in H8 holds the action); and the handoff to a person (S5.3). Each state says what happened and what the person can do next. Until S5.3 is written, the handoff is recorded *[open]*;
6. for conversations: the voice and tone (formality and vocabulary), and how the product declines a request that falls outside its action boundaries or non-goals (H9);
7. the visual standard (colour, type and layout): the UI reference, whose approved home is `kit/` in agentic-prd-showcase, cited as *the UI reference (change `ui-reference`) [open — O14]* until it has an approved edition, and any deviation from it with its reason. Accessibility (H5), the transparency notice (S4.5) and content marking (S1.7) are governed by those clauses, not by the UI reference, and a deviation from the reference does not change them;
8. for screens and embedded channels: for each action H9 excludes the system from taking (each fixed category answered *no*, and each action boundary that names a system action) and each action H8 positions PROHIBITED, that no control is offered that makes the system take it. For conversations: that a request for such an action is declined, as item 6 states. Controls for actions that a person performs (HUMAN-ONLY or HITL-REQUIRED in H8) are not affected. Neither statement replaces the enforcement mechanism H8 names for the action, and neither is a claim in H14.

Each item of H6 Interface that becomes a requirement in `specs/ui/spec.md` shall carry an ID: the H10 requirement ID it traces to, or a `UI-` ID under the ID scheme of §7, traced in `traceability.csv` like any other requirement.

H6 Interface shall cite H5's accessibility conformance target for each channel it covers and shall not restate it. It shall name any channel the target does not cover (for example voice, or a surface whose accessibility the host product controls), together with H5's record of how accessibility is handled there. Where H5 states no target, the citation is recorded *[open] — H5 gap*; H6 Interface does not supply the default. Each journey in H6 that passes through the interface shall name the channels it uses and, where item 2 lists screens, those screens by the names given there. Where H0 declares the interface *not applicable*, H6 Interface should not be present.
~~~
**Reason.** Design D4 makes the interface a conditional part of H6, not a new hub section or spoke; D1 makes it a decision in the PRD; D2 has the AI Product Owner approve it at W1 with the hub. The items cite H5, H8, H9, S1.7, S4.5 and S5.3 by their own units and restate none of their duties. `UI-` IDs per D13; the UI reference's home per D15 (O14 keeps the edition and brand confirmation open). The no-invention rule follows the W2 stage's "not stated in source" precedent.
**Human verification:** required.

## IFX-02b — H6 heading marker
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:252 (replaced)
**Current text.**
~~~text
### H6 — User journeys **[M: as scenarios]**
~~~
**Replacement text.**
~~~text
### H6 — User journeys **[M: as scenarios; H6 Interface as `specs/ui/spec.md`]**
~~~
**Reason.** IFX-03a gives H6 Interface its own machine-readable form, and the marker says so. The section title is unchanged, so no hub's required-section match changes.
**Human verification:** not required.

## IFX-02c — §3.2: the page cap
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:195 (replaced; one sentence added after "H6, H9 and H11 shall always be given in full.")
**Current text.**
~~~text
H1, the press release and FAQ, shall not exceed six pages, following Amazon's practice; two pages is typical. The hub body shall not exceed fifteen pages. So that the cap can hold, H10 shall list the load-bearing requirements only and shall carry the full set by reference to `traceability.csv`, and H14's claims matrix may reference eval run IDs instead of reproducing results. H6, H9 and H11 shall always be given in full. Spokes have no page limit; they are subject to the reader test (§8.2).
~~~
**Replacement text.**
~~~text
H1, the press release and FAQ, shall not exceed six pages, following Amazon's practice; two pages is typical. The hub body shall not exceed fifteen pages. So that the cap can hold, H10 shall list the load-bearing requirements only and shall carry the full set by reference to `traceability.csv`, and H14's claims matrix may reference eval run IDs instead of reproducing results. H6, H9 and H11 shall always be given in full. H6 Interface, where H0 declares an interface, is part of H6: it shall be given in full and counts toward the fifteen-page cap, and its screen, decision-evidence and state items (H6 Interface items 2, 3 and 5) should be written as tables. Spokes have no page limit; they are subject to the reader test (§8.2).
~~~
**Reason.** Design §6.4, approved 2026-11-28: H6 Interface is given in full and counts toward the fifteen-page cap, with no exemption; items 2, 3 and 5 as tables. It does not say per-screen detail lives in M, because §6 Rules generate M from the hub and S2 only.
**Human verification:** required.

## IFX-03a — §6: M mapping row
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:491 (a new row after it)
**Current text.**
~~~text
| H6 journeys | Scenarios in which behavior must occur |
~~~
**Replacement text.**
~~~text
| H6 journeys | Scenarios in which behavior must occur |
| H6 Interface | `specs/ui/spec.md` — one screens-and-channels table, then requirements, each citing the IDs H6 Interface gives them (§7), with positive scenarios (tasks, decision evidence, disclosure placement, and the H6 Interface item 5 states, each saying what happened and what the person can do next) and negative scenarios that cite the H9 boundary scenario by ID and add only the interface assertion (no control is rendered; a conversational request is declined) |
~~~
**Reason.** Design D1 and Goal 2: the UI spec is generated from the approved part, so what is approved is what gets built. The states are positive scenarios under §6 Format's own definition; the H9 boundary is cited by ID, not restated.
**Human verification:** required.

## IFX-03b — §6 Format: the leading-table exception
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:499 (replaced; one sentence added after the first sentence)
**Current text.**
~~~text
**Format.** A spec.md is a sequence of `### Requirement: <name> (<IDs>)` headings, each followed by `#### Scenario: <name> [positive|negative]` blocks in bulleted **GIVEN** / **WHEN** / **THEN** (and **AND**) form, as OpenSpec ≥ 1.13 validates; the `[positive|negative]` tag is a firm extension appended to the scenario name, inert to the tool, and the convention for it is: *positive* — behavior must occur (H6 journeys, H11 criteria); *negative* — behavior must not occur (H4 invariants, H9 boundaries, declared properties). A delta file uses the headings `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements`, with the same structure beneath each; a change folder may carry `.openspec.yaml`. AGENTS.md is prose and carries instructions only — the boundaries as numbered rules, how to change the system, the provenance discipline; no repository overview or restated design. Its effect on the regression suite is measured like any other S6.1 surface. Where a team uses Spec Kit, a `constitution.md` may carry H7 by reference.
~~~
**Replacement text.**
~~~text
**Format.** A spec.md is a sequence of `### Requirement: <name> (<IDs>)` headings, each followed by `#### Scenario: <name> [positive|negative]` blocks in bulleted **GIVEN** / **WHEN** / **THEN** (and **AND**) form, as OpenSpec ≥ 1.13 validates; the `[positive|negative]` tag is a firm extension appended to the scenario name, inert to the tool, and the convention for it is: *positive* — behavior must occur (H6 journeys, H11 criteria); *negative* — behavior must not occur (H4 invariants, H9 boundaries, declared properties). Exception: `specs/ui/spec.md` may open with one screens-and-channels table before its first Requirement heading. A delta file uses the headings `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements`, with the same structure beneath each; a change folder may carry `.openspec.yaml`. AGENTS.md is prose and carries instructions only — the boundaries as numbered rules, how to change the system, the provenance discipline; no repository overview or restated design. Its effect on the regression suite is measured like any other S6.1 surface. Where a team uses Spec Kit, a `constitution.md` may carry H7 by reference.
~~~
**Reason.** Without it, the IFX-03a row and §6 Format contradict each other. Whether OpenSpec ≥ 1.13 accepts a leading table is not yet tested (see On acceptance).
**Human verification:** required.

## IFX-04 — S6.3: deltas from the Business Owner's review of a build
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:458 (replaced)
**Current text.**
~~~text
| S6.3 | Spec deltas and archive | Every behavioral change as a delta — ADDED / MODIFIED / REMOVED requirement or scenario — with predicted fix and predicted risk; verdict recorded at the next iteration; archived by date |
~~~
**Replacement text.**
~~~text
| S6.3 | Spec deltas and archive | Every behavioral change as a delta — ADDED / MODIFIED / REMOVED requirement or scenario — with predicted fix and predicted risk; verdict recorded at the next iteration; archived by date. A change that arises from the Business Owner's review of a build is a delta against each hub section it changes, usually H6 Interface, H6 or H10. Its source cites the Business Owner's recorded words, with the build and the date reviewed. It is raised and accepted by the AI Product Owner (the hub owner, §10) and passes the change gate (§8.3) with any further approvals S6.2 names. A delta that changes H6 Interface item 4, or the channels it applies to, is also an S4 change for §8.3 and has the S4 owner's approval. The next generation of M (§6) includes it |
~~~
**Reason.** Design D3: Business Owner feedback on a build returns to the PRD as a recorded change, and the next build starts from the corrected PRD. Design D5: "D3's 'approved by the AI Product Owner' means the AI Product Owner raises and accepts it within that gate." The S4 sentence applies §8.3's existing spoke-owner rule to the disclosure placement (D12); no role is added.
**Human verification:** required.

## IFX-05a — Header: version and date
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:3–4 (replaced)
**Current text.**
~~~text
**Version:** v3.10.3 — publish candidate (v3.10.2 plus the Responsible AI change set RAI-01..RAI-09 and RAI-05a, change document rev. 3; accepted 3 Nov 2026). v3.11 and v3.12 stay reserved for VCS Change Sets B and C (VCS §8)\
**Date:** 2026-11-03\
~~~
**Replacement text.**
~~~text
**Version:** v3.10.4 (draft) — v3.10.3 plus the Interface change set IFX-01..IFX-05 (design record of 28 Nov 2026, status v0.2); owner acceptance pending. v3.11 and v3.12 stay reserved for VCS Change Sets B and C (VCS §8)\
**Date:** 2026-11-28\
~~~
**Reason.** Design D7 sets the edition to v3.10.4; v3.11 and v3.12 stay reserved for VCS Change Sets B and C.
**Human verification:** not required.

## IFX-05b — Header: status
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:8 (replaced)
**Current text.**
~~~text
**Status:** Publish candidate. Open items are listed in §0.3 and are marked *[open]* where they occur. The Word edition's contents page is a field that populates when the file is opened in Word.
~~~
**Replacement text.**
~~~text
**Status:** Draft edition, pending owner acceptance; v3.10.3 remains the publish candidate in force. Open items are listed in §0.3 and are marked *[open]* where they occur. The Word edition's contents page is a field that populates when the file is opened in Word.
~~~
**Reason.** So that the header does not contradict itself while v3.10.4 is a draft.
**Human verification:** not required.

## IFX-05c — §0.1: revision-table row
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:35 (a new last row after it)
**Current text.**
~~~text
| v3.10.3 | 2026-11-03 | Responsible AI change set RAI-01..RAI-09 and RAI-05a (Responsible AI Standard v1.0 Draft 3 r1, Option B): §1.3 scope pointer for predictive models and §1.5 corpus row; H0 responsible AI record; H5 affected non-users, vulnerable groups, accessibility target and consulted stakeholders; H8 note on the two Responsible AI / Privacy seats; H9 foreseeable misuse; new spoke S7 — Responsible AI record (Lite appendix G; §9.1, §9.3, §9.5, §10); S2.2 fairness, content-harm and misuse sub-suites, S2.8 fairness drift, S2.9 redress; S4.4 by pointer to the AISIA; S4.5 legal basis and retention and deletion schedule; S1.7 content marking and rationale; S3.5 rationale; S5.4 external reporting; S5.5 energy estimate; new S6.5 retirement and disposal; §8.1 and §8.3 lines; O12; new S4.2 rows for China, Korea, Quebec, Ontario, Brazil, Australia, Connecticut, NYC, BIPA, CUBI, Virginia, New Jersey and US federal statutes, with corrections on Art. 111(2), Art. 5(1)(ba)/(bb) and Colorado (RAI-05a); S4.5 retention maxima and legal hold, biometric identifiers, emotion recognition, staff publication; S1.7 deep-fake disclosure and explicit labels; S5.4 EU-deployer and US paths. Rev. 3: H0 rights at any tier, legal-role summary and competition answer; H8 DPO seat as advice; S7.1 and S7.5 contents; S4.4 statutory-assessment modules and DPIA; S4.5 record classes, erasure as a tested claim, holds, public-interest text, notice content and consumer reports; S1.7 marking by provider role; S5.4 RAI §8.1 tracks and the Art. 26(5) fallback; S4.2 rows and corrections from the Official Journal and court records; §8.1 dependency line. Glossary regenerated from concordance 2.2. Consequential edits of 14 Oct 2026 (application log): §0.5 and §1.5 name the draft set; S1–S7 in §1.5 and the H0 self-check; the S4.2 pointer and two joins; references 11 and 40. Drafted on 14 Oct 2026 under an interim number; accepted by the owner on 3 Nov 2026 with the Q4 2026 citation refresh carried in, the glossary regenerated from concordance 2.2, and v3.10.3 as the final number |
~~~
**Replacement text.**
~~~text
| v3.10.3 | 2026-11-03 | Responsible AI change set RAI-01..RAI-09 and RAI-05a (Responsible AI Standard v1.0 Draft 3 r1, Option B): §1.3 scope pointer for predictive models and §1.5 corpus row; H0 responsible AI record; H5 affected non-users, vulnerable groups, accessibility target and consulted stakeholders; H8 note on the two Responsible AI / Privacy seats; H9 foreseeable misuse; new spoke S7 — Responsible AI record (Lite appendix G; §9.1, §9.3, §9.5, §10); S2.2 fairness, content-harm and misuse sub-suites, S2.8 fairness drift, S2.9 redress; S4.4 by pointer to the AISIA; S4.5 legal basis and retention and deletion schedule; S1.7 content marking and rationale; S3.5 rationale; S5.4 external reporting; S5.5 energy estimate; new S6.5 retirement and disposal; §8.1 and §8.3 lines; O12; new S4.2 rows for China, Korea, Quebec, Ontario, Brazil, Australia, Connecticut, NYC, BIPA, CUBI, Virginia, New Jersey and US federal statutes, with corrections on Art. 111(2), Art. 5(1)(ba)/(bb) and Colorado (RAI-05a); S4.5 retention maxima and legal hold, biometric identifiers, emotion recognition, staff publication; S1.7 deep-fake disclosure and explicit labels; S5.4 EU-deployer and US paths. Rev. 3: H0 rights at any tier, legal-role summary and competition answer; H8 DPO seat as advice; S7.1 and S7.5 contents; S4.4 statutory-assessment modules and DPIA; S4.5 record classes, erasure as a tested claim, holds, public-interest text, notice content and consumer reports; S1.7 marking by provider role; S5.4 RAI §8.1 tracks and the Art. 26(5) fallback; S4.2 rows and corrections from the Official Journal and court records; §8.1 dependency line. Glossary regenerated from concordance 2.2. Consequential edits of 14 Oct 2026 (application log): §0.5 and §1.5 name the draft set; S1–S7 in §1.5 and the H0 self-check; the S4.2 pointer and two joins; references 11 and 40. Drafted on 14 Oct 2026 under an interim number; accepted by the owner on 3 Nov 2026 with the Q4 2026 citation refresh carried in, the glossary regenerated from concordance 2.2, and v3.10.3 as the final number |
| v3.10.4 (draft) | 2026-11-28 | Interface change set IFX-01..IFX-05 (design record *Design: a conditional Interface part of H6*, status v0.2, 28 Nov 2026). H0 gains the interface applicability declaration, decided by the AI Product Owner at W0: *customer-facing*, *internal* or *not applicable*, with a definition of a human interface; a set approved earlier need not carry it until the edition after v3.10.4. H6 gains H6 Interface, which applies where H0 declares an interface and is approved with the hub at W1. It states the channels for each H5 persona, user role and outbound recipient; the screens, their users, tasks and primary action; the evidence beside each HUMAN-ONLY or HITL-REQUIRED action and each consequential output acted on through the interface; where the S4.5 transparency notice and the H8 disclosed principal appear; the error, empty, stale, refused, flagged, abstained, unavailable, conflict and blocked states and the handoff (S5.3); the conversational voice and tone and the declining of requests outside the action boundaries (H9); the UI reference by pointer (O14); and no control for any action the system is excluded from taking. Items not stated in the sources are recorded *[open]*. H6 Interface requirements carry IDs (§7). The accessibility target stays in H5, cited per channel and not restated. The H6 marker names `specs/ui/spec.md`. §3.2: H6 Interface counts toward the fifteen-page cap and is given in full. §6 gains a mapping row for `specs/ui/spec.md` and a Format exception for its leading table. S6.3: a change arising from the Business Owner's review of a build is a delta against each hub section it changes, raised and accepted by the AI Product Owner and passed through the existing change gate; a change to the disclosure placement also has the S4 owner's approval. §0.3 gains O14–O16. No hub section added (§9.1 unchanged); worksheet T1–T7 unchanged. H6 Interface cites S4.5, S1.7 and H5 for disclosure and accessibility and restates neither. Two STD terms (H6 Interface; Interface applicability declaration) are added; glossary regenerated from concordance 2.3. v3.11 and v3.12 stay reserved for VCS Change Sets B and C. Drafted 28 Nov 2026; owner acceptance pending |
~~~
**Reason.** Design IFX-05. §0.1 is listed oldest first, so the row goes last.
**Human verification:** required.

## IFX-05d — §0.3: open items
**Locations.** specs/engineering/agentic-prd-standard/Agentic-PRD-Standard.md:50 (new rows after the O12 row)
**Current text.**
~~~text
| O12 | Responsible AI decisions D-1..D-6 (RAI §0.3): Option B confirmation; the Responsible AI / Privacy approver and EX-01; ML variant or template; fairness-metric ownership; demographic data; AIGB charter | Open; interim positions in RAI §0.3; owner: AI Product Owner with the head of data and the AIGB |
~~~
**Replacement text.**
~~~text
| O12 | Responsible AI decisions D-1..D-6 (RAI §0.3): Option B confirmation; the Responsible AI / Privacy approver and EX-01; ML variant or template; fairness-metric ownership; demographic data; AIGB charter | Open; interim positions in RAI §0.3; owner: AI Product Owner with the head of data and the AIGB |
| O14 | The UI reference (H6 Interface item 7), whose approved home is `kit/` in agentic-prd-showcase: an approved edition; its accessibility and AI-labelling lines replaced by pointers to H5, S1.7 and S4.5; brand owner's confirmation | Open; owner: AI Product Owner; date: set at the acceptance of v3.10.4 |
| O15 | Workflow W0 check for the interface applicability declaration (as W0-10 is for conflict handling), accepted by the Workflow owner | Open; owner: Workflow owner; date: set at the acceptance of v3.10.4 |
| O16 | Reconcile H8's "disclosed under EU AI Act Art. 50(1)" (disclosed principal) with Appendix F, which records the disclosed principal as a firm construct drawn from Art. 50(1) | Open; owner: Legal; date: set at the acceptance of v3.10.4 |
~~~
**Reason.** §0.4 requires every open item carried with an owner and a date. O13 is not opened: D15 settled it (blocking from the edition after v3.10.4, written into IFX-01). O14 keeps only what D15 left open. O15 and O16 stay open as drafted. The dates are the owner's to set.
**Human verification:** required.

## On acceptance
This list is the change record entry (IFX-05). It has no Current text.
- The edition is applied in place to `Agentic-PRD-Standard.md` with `apply_ifx.py`. The `(draft)` markers and "owner acceptance pending" are replaced by the acceptance date, and the Status line returns to "Publish candidate. …", as at v3.10.3.
- §11 is regenerated from the register once the two terms move in. It is not hand-edited. The generator is drdgreed/agentic-prd-showcase `concordance/generate_glossary.py` (usage `generate_glossary.py <concordance.yaml> STD`; it prints to stdout), run against this repository's updated `registry/concordance.yaml` (2.3), not agentic-prd-showcase's copy, which stays at 2.2 until the companion mirror PR. It also writes §11's Generated-from line from the register's version and date, and its Document line from `owners.STD`.
- In `registry/concordance.yaml`, the register is bumped to 2.3 (D14), with a new `date` and `supersedes: 2.2 (2026-11-03)`, 2.2 archived as 2.1 was (Plan B's mirror exception covers agentic-prd-showcase's archive, D14); `owners.STD` and `short_labels.STD` name v3.10.4, and `change_summary` records IFX-01..IFX-05. The two pending terms move under the STD section without '(v3.10.4 draft)'. These `used_in` pointers are added: Business Owner (WF §3) gains `STD S6.3` (its existing STD uses are not listed today either; the WF owner reconciles them); Change gate gains `STD S6.3`; Roles (twelve) gains `STD S6.3`; the two new terms take `STD §3.2`, `STD §6` and `STD S6.3` as their uses outside their own sections.
- In `registry/specs.yaml`, `registers[concordance]` takes `version: "2.3"`, `terms: 130` and a recomputed `sha256_source`, and its `pending:` block is removed. `registry/pending/concordance-terms-v3.10.4.yaml` is deleted.
- In `registry/specs.yaml`, the STD version becomes `3.10.4` and the `pending_changes` item becomes a `history` entry that keeps this file's path (the `crisp-ag/changes/draft4-class4-qualifier.md` precedent, specs.yaml:46).
- This file stays in `changes/`, with its Status line changed to `accepted <date> by <owner>; applied as v3.10.4` and an `**Applied:**` line, as the Q4 refresh carries. It is not deleted.
- Gates: a missing interface applicability declaration, and a declared interface with M present and no `specs/ui/spec.md`, are advisory findings in v3.10.4, as an `advisories` list on the sections gate's result, which never affects its pass, even under `--strict`; no new gate is added (owner's ruling, 2026-11-29). Both become blocking from the edition after v3.10.4 (D15). Existing sets (PCE, the Assembler, the Registrar) pass with the advisory finding until then; each set's owner decides when to add the declaration.
- H6 Interface counts toward the fifteen-page hub cap (§3.2), with no exemption (design §6.4).
- Tooling pull request: `HUB_TEMPLATE.md` gains an H5 accessibility-target placeholder and puts the declaration on its own H0 line, `**Interface applicability:** customer-facing | internal | not applicable`; the W1 stage writes H6 Interface after H8, then revisits the H6 journeys to name the screens; the ID gate accepts `UI-` (D13); the UI reference lives in `kit/`, with the Assembler's copy kept identical by a test (D15).
- Not yet tested: that OpenSpec ≥ 1.13 validates a `spec.md` opening with a table (IFX-03b). If it does not, the table moves into the `specs/ui/` README and §6 Format is amended again.
- Not edited by this set, and stale: the §1.5 corpus row still reads "v3.10.1 is the publish candidate; v3.10.2 and this v3.10.3 are drafts", and §0.5 ("restated at each version") is not restated for v3.10.4. The edition's closing line (v3.10.3 line 1035) still reads `*Agentic PRD Standard v3.10.3 — publish candidate — 2026-11-03 — David Reed, PhD — .*`, and the Appendix F glossary row (v3.10.3 line 1030) still reads "from v3.10.3 the glossary is generated from `concordance.yaml` 2.2, lint passing", while §11 will come from 2.3. All four contradict the v3.10.4 header once applied; the owner decides their text at acceptance.
- Citing the H5 target in H6 Interface makes no accessibility conformance claim for a host-product surface or for voice.
- Still open: O15 (the Workflow W0 check; Workflow owner) and O16 (Legal: H8's Art. 50(1) wording against Appendix F). Rubric version 4 is a separate approval (D8).
