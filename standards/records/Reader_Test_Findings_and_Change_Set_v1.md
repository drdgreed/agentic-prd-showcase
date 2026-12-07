> **Applied.** All 21 defects applied in Standard v3.3 (2026-09-12); superseded by the merge (v3.5) and this consistency pass (v3.6).

# Reader Test — Findings and Change Set for the Agentic PRD Standard

**Version:** v1
**Date:** 2026-09-12
**Reader:** a fresh model instance with no context, run by David Reed on Standard v3.2 with the Appendix C protocol (F-01 of the Adversarial Conformance Review)
**Base for the fixes:** Standard v3.2 — unless folded into the change set already in progress (DAS vocabulary, Legal role, concordance register), which is drafted against v3.1
**Status:** proposed; nothing applied until the base is chosen (§5)

---

## 1. Verdict on the test

The reader found what the author could not. Its fifteen answers sort into three kinds:

| Kind | Count | Meaning |
|---|---|---|
| Category mismatch — the question is for a product PRD, the standard only says where the answer must live | 14 of 15 | Not defects. But the reader's answers give the crosswalk from each question to the hub or spoke section that must answer it — now added to Appendix C (§3 below) |
| Genuine content gap in the standard | 1 (Q9: source disagreement) | Defect — D-02 |
| Contradictions, ambiguities, assumed knowledge, structure | 7 + 10 + 2 + 1 | Defects — D-01, D-03 to D-16 |

Every item below is a defect in the document, not in the reader, per §8.2.

---

## 2. Defects and fixes

**Disposition key.** *Now* — independent of the vocabulary change set; can be applied to v3.2 as v3.3. *Vocab* — belongs inside the in-progress change set (DAS, Legal, concordance) and must not be applied twice. *Open* — needs David.

| ID | Reader finding | Severity | Fix — exact change | Target | Disposition |
|---|---|---|---|---|---|
| D-01 | "BTL" expands two ways: Business Owner (§0.1, §10) and Business-line Technology Lead (Appendix C) | High | Define once: **BTL = Business-line Technology Lead**, the business line's technology leader. The Harness Specification's *Business Owner* is a distinct role (accountable for the line's outcome) and is not the BTL. Correct the Workflow's roles table (v1.2 §3: "Business Owner — the BTL") and the Eval Owner rule ("accountable holder may be the BTL" stays as David stated it). Register both terms with one owner each | Glossary; Workflow §3, Appendix A; `workflow.yaml` roles | **Vocab** — and the one item that needs David's confirmation that BTL means Business-line Technology Lead at the firm (§5) |
| D-02 | Source disagreement is not required content anywhere in S1–S6; only staleness is | High | Add to S1.7 a required invariant: **conflict handling** — when two sources disagree, the required behavior (surface both with provenance; never silently merge; any precedence rule stated and sourced) is a protocol invariant, and a negative journey for it is required in H6 (PCE's CONFLICT status, POST-EVC-02, is the pattern). Add to S1.5: trust tiers carry an explicit precedence rule or an explicit "no precedence — conflicts surface" | S1.5, S1.7, H6 | **Now** |
| D-03 | "Confirmed by default" (Appendix B.2, Appendix D heading) undefined; read plainly it means accepted unreviewed | High | Replace with defined language: **"accepted (default option)"** = the product owner accepted the reviewer's recommended option without modification; it is a decision, not evidence. In Appendix B.2 the five counterparts become "accepted (default option); not independently evidenced," and B.4's status column stays. Appendix D heading: "all questions answered with the default option, 2026-09-09" | Appendix B.2, D | **Now** |
| D-04 | §9.1 "minimum suite run" for Lite conflicts with §8.3 (regression and adversarial suites mandatory) | High | §9.1 Lite change gate: "floor suites run — the regression suite and every adversarial boundary suite; the capability suite is optional." §8.3 unchanged. "Minimum" deleted | §9.1 | **Now** |
| D-05 | "Never presence" (§9.1) vs the S2 floor (§9.3), which is less than S2.1–S2.9 | High | Reword §9.3 S2 row: "Floor — **minimum evidence**, all sections present: every S2.1–S2.9 section exists in Lite; S2.5–S2.7 and S2.9 may be brief; the evidence floor is a task suite, a regression suite, and a negative task per action boundary." §9.1 "never changes" list: "the eval *sections* and the evidence floor" | §9.1, §9.3 | **Now** |
| D-06 | The standard makes unevidenced claims about itself (sixty countries, forty amendments, EU dates, "exemplary" ratings) and carries no claims matrix | High | New **Appendix F — Claims this standard makes about itself** (§4 below); "exemplary" in Appendix B.4 marked as reviewer judgment; "nearly 60 countries" sourced to the firm Investor Relations (as the Harness Specification cites) | New Appendix F; Appendix B.4; §2 principle 9 | **Now** |
| D-07 | O2 status inconsistent: §0.1 "partially closes O2"; §0.3 all unconfirmed; §10 column empty | Medium | Apply David's 2026-09-11 decision: enterprise documents stay at role types; named people and the firm functions bind **per product at W0**. O2 closed by design; §10 column renamed "Bound at W0 per product"; O6 likewise | §0.3, §10 | **Now** |
| D-08 | §1.1 disclaims architecture; S1.1 prescribes it (deterministic orchestrator; properties enforced by code and types) | Medium | Narrow §1.1: "It does not prescribe platform or coding choices. It requires the architecture to be recorded, and it imposes one architectural constraint: properties that must hold are enforced by code and types, not by a model's choice." | §1.1 | **Now** |
| D-09 | Reference 21 (Part A) marked "not read" yet H7 and S1.10 cite its constructs | Medium | Keep O1 open and visible until Part A is read; add to O1: "H7 and S1.10 cite Part A constructs by name only; no content is imported" | §0.3 | **Open** — David's re-read |
| D-10 | "Materially configured" (§1.2) has no threshold | Medium | Define: "materially configured = configured in a way that changes an agent's tools, permissions, prompts, autonomy level, or the data it may reach" | §1.2; glossary | **Vocab** |
| D-11 | T5 "at scale" and "otherwise sensitive" undefined | Medium | Define: "sensitive = special-category data under GDPR Art. 9 or an equivalent regime; at scale = above the DPO's DPIA threshold for the geography; absent one, any systematic processing" | §9.2 T5; glossary | **Vocab** (T6 is being weighed in the same change set) |
| D-12 | Enforcing share reported with no acceptable level, so it gates nothing | Low | State the decision (Q12a) where the share is reported: "no threshold until a three-product baseline exists; reported, not gated" | H14, §7 | **Now** |
| D-13 | Agent "tier" (S1.2) required but undefined | Medium | Define tiers as the agent's place in the pipeline — orchestration, assembly, drafting, conversational — with product-specific tiers allowed if defined in S1.2; or drop the field. Recommendation: define | S1.2; glossary | **Vocab** |
| D-14 | Reader test has no pass condition, adjudicator, or remedy loop (§8.2) | Medium | Add: "Pass: zero wrong answers after one repair loop; uncertain answers adjudicated by the product owner and one reviewer from another role; unresolved items logged in H12. Both halves — model and human panel — must pass." | §8.2 | **Now** |
| D-15 | §3.2 page cap (hub ≤ 15, H1 ≤ 6) conflicts with hub content volume; the standard doesn't say which sections may be carried by reference | Medium | State it: "H10 lists load-bearing requirements only and carries the full set by reference to `traceability.csv`; H6, H9, H11, H14 in full; H1 is at most six pages and typically two; the cap applies to the hub body excluding H10's referenced table." | §3.2, H10 | **Now** |
| D-16 | The standard has no objectives, exit criteria, or withdrawal procedure for itself (Q2, Q4) | Medium | Add §0.4: objectives of this version (a product owner can produce a conforming set from it; two worked examples conform; the reader test passes) and the exit from "publish candidate" (reader test passed; Board ratification; open items either closed or carried with owners). Add to §11: deprecation — a superseding version names what it replaces and the migration window | §0.4 (new), §11 | **Now** |
| D-17 | Runbook (S5.4) assigns no one | Low | "Owned by the S5 owner; the halt authority is the runner or platform operator; the Risk Officer may order a halt" | S5.4, S5.3 | **Now** |
| D-18 | §0.1 lists v3.2 above v3.1; "adversarial review F-08" has no key; contents page shows page 1 throughout | Low | Ascending order; cite *Adversarial Conformance Review v1* by name; contents page is a Word field that populates on open (export artifact — note in §0) | §0.1 | **Now** |
| D-19 | Assumed knowledge: Feng levels by name only; OpenSpec format not specified; regulatory architecture; OWASP ASI contents; internal vocabulary (W0, PACCA, PCE, LAS, CRISP-AG, Part A/B/C, OCS) and PCE IDs in Appendix B without a key | High | Feng: superseded by the DAS vocabulary in the change set — do not expand. OpenSpec: add a minimal format paragraph to §6 (`### Requirement:` with `#### Scenario:` WHEN/THEN blocks; delta headings ADDED/MODIFIED/REMOVED). Everything else: the concordance register generates the glossary; add an abbreviations block and a one-line key for PCE's ID prefixes at the top of Appendix B | §6; glossary; Appendix B | **Vocab** (OpenSpec paragraph: Now) |
| D-20 | Eval Owner rule: "may be the BTL" permissive beside "neither may be blank" | Low | Reword: "the accountable holder is named — any role; often the BTL; the responsible engineer is named. The permissiveness is about who, never whether." | §5.2, §10 | **Now** |
| D-21 | H10 "interaction or use-case level" unclear | Low | Define: "describes what a user or system does and what must be true afterward, not the internal mechanism" | H10; glossary | **Now** |

**Count.** 21 defects: 14 *Now*, 5 *Vocab*, 1 *Open*, 1 mixed (D-19).

---

## 3. Addition to Appendix C — testing the standard itself

The fifteen questions are for a product's hub and spokes. When the document under test is the standard, each question becomes "where must a conforming set answer this?" The reader's answers produced the crosswalk; it is added to Appendix C as the pass condition for a standard-level reader test.

| Q | Must be answered in | Reader's finding on v3.2 |
|---|---|---|
| 1 | H3 purpose; H9 boundaries | Home exists |
| 2 | H3 objectives; H11 criteria | Home exists |
| 3 | H8 accountable human and human of record; S3.1 sponsor | Home exists; functions bind at W0 (D-07) |
| 4 | S5.2 controls; S5.3 triggers; S2.8 drift; S5.4 runbook | Home exists; runbook owner missing (D-17) |
| 5 | S5.5; S2.6 | Home exists |
| 6 | H8 levels; H10 mechanism class; S5.2 switch | Home exists; scale changes to DAS (Vocab) |
| 7 | H10 classes; H14 enforcing share | Home exists; share ungated by decision (D-12) |
| 8 | S1.4 | Home exists |
| 9 | S1.7 staleness — **conflict handling absent** | **Gap → D-02** |
| 10 | §8.3; S6.2; S6.3; S5.2, S5.4 | Home exists; Lite wording conflict (D-04) |
| 11 | S4.2 | Home exists |
| 12 | S4.2 classification; T4 | Home exists |
| 13 | S4.5; S3.3; S4.4; H9 personal-data row; T5 | Home exists; T5 terms undefined (D-11) |
| 14 | S3.4; S1.5 | Home exists |
| 15 | H14; §8.4 | Home exists — and the standard did not apply it to itself (D-06) |

Pass condition for the standard: every question has a home; every home is unambiguous. v3.2 fails on Q9 and on the ambiguities listed.

---

## 4. Appendix F (new) — claims this standard makes about itself

| Claim | Defensible? | Evidence |
|---|---|---|
| The firm operates in nearly 60 countries | Yes | The firm Investor Relations, as cited in the Enterprise Agentic AI Harness Specification v1.0 |
| Forty research-backed amendments were applied | Yes | Amendments Research v1 (2026-09-09), 40 amendments, 32 references, all accepted |
| EU AI Act dates: Article 50 from 2 Aug 2026; Annex III from 2 Dec 2027; Annex I from 2 Aug 2028 | Yes | Regulation (EU) 2026/1744, OJ L 2026/1744, 24 July 2026, ELI reg/2026/1744/oj — pending legal confirmation of the Annex I date, which the standard carries from secondary analysis of the Regulation's text |
| Two worked examples conform to the standard | Specified, not demonstrated | PCE set (Full) and Assembler set (Lite) exist and were audited mechanically (Adversarial Conformance Review v1); neither has passed its own reader test |
| Hub-and-spoke form scales better than a consolidated document | Reasoned, not demonstrated | Amendments v1 §1 (Cagan, Amazon, SDD, EU/ISO artifacts); no the firm measurement yet |
| The standard is a state-of-the-art definition of an agentic PRD | Not claimed | It was the engagement's goal; the standard claims conformance to the cited practice as of September 2026, not superiority |
| "Exemplary" ratings in Appendix B.4 | Reviewer judgment | The author's assessment during the crosswalk; not evidence |
| The reader test was run | Yes — once, on v3.2, model half only | This document; human-panel half not yet run |

---

## 5. Decisions needed

1. **Base.** Apply the 14 *Now* fixes to v3.2 as **v3.3** immediately, or hand the whole change set to the in-progress merge (DAS, Legal, concordance) so one v3.x lands. Recommendation: hand the *Vocab* items over and apply *Now* as v3.3, because the *Now* items are section-local and the vocabulary work will rebase on v3.3 with no conflicts.
2. **BTL.** Confirm: BTL = Business-line Technology Lead, distinct from the Harness Specification's Business Owner. If instead the BTL *is* the Business Owner at the firm, D-01's fix inverts.
3. **Agent tier (D-13).** Define the four pipeline tiers, or drop the field.
4. **Human-panel half of the reader test.** One Senior Director peer, the same fifteen questions — before ratification.

---

*Reader Test — Findings and Change Set v1 — 2026-09-12*
