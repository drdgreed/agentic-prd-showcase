# `standards/` — the Agentic PRD Standard

**The rulebook. It says what documents an AI agent must have before and while it is built, what each must contain, who owns each, and how claims are tied to evidence.**

If you only read one thing in this repository, read the Standard's §1 (Purpose and scope) and §3 (The document set). Everything else in the folders beside this one — the Workflow, the Kit, the Assembler, the three product sets — exists to apply what those two sections say.

---

## What is here

| File | What it is |
|---|---|
| [`Agentic_PRD_Standard_v3.10.4.md`](Agentic_PRD_Standard_v3.10.4.md) | The Standard, v3.10.4 — the publish candidate, accepted by its owner on 29 Nov 2026 (single-member approval, listed for the interim AI Governance Board's ratification). It is v3.10.3 plus the interface change set IFX-01..IFX-05: the H0 interface applicability declaration and the conditional H6 Interface part ([change record](records/Agentic_PRD_Standard_v3.10.4_Change.md)); v3.10.3 is v3.10.1 plus the v3.10.2 text (§0.5 implementation status, §1.5 where the Standard sits, §1.6 verbal forms, §2–§4 in shall/should/may form) and the Responsible AI change set (RAI-01..09, RAI-05a: spoke S7, the responsible AI record; foreseeable misuses in H9; open item O12). v3.11 and v3.12 stay reserved for the Vendor Control Specification's Change Sets B and C. Markdown is the source; byte-identical to the specs repository's edition. |
| `Agentic_PRD_Standard_v3.10.4.docx` | The same document as a Word file, copied byte-for-byte from the specifications repository, which renders it with `tools/render.sh` (pandoc). |
| [`Agentic_Adoption_and_Implementation_Plan_v0.2.md`](Agentic_Adoption_and_Implementation_Plan_v0.2.md) (+ `.docx`, figures in [`diagrams/`](diagrams/)) | The companion §0.5 names: the working draft of 2026-09-29 (the outline v0.1 is in `../archive/`) of who stands the regime up, when, with what resources, and how progress is measured, on one calendar (Waves 0–4, to 30 Sep 2027). Informative; it states no requirements. |
| [`records/`](records/) | Twenty-six records from the Standard's governance and the work around it — reviews, tests, merges, exceptions, and change drafts for the neighbouring documents. The table below lists the main ones. |

Older editions are in [`../archive/`](../archive/), each with a header saying what replaced it; v3.10 is the most recent of them.

---

## Why a separate standard for AI agents?

A conventional product requirements document describes features a user operates. An AI agent is different: it plans, chooses tools, holds state across steps, and produces output that people rely on. So its specification also has to declare **what it may decide, what it may do, what it must never do, who is accountable when it acts, how its correctness is measured when its behavior varies between runs, and how it is identified and permissioned** in enterprise systems. None of those has a home in a conventional PRD. The Standard gives them one.

It applies to any system the firm builds or materially configures in which a model plans, selects tools, holds state, or produces output a person relies on for a decision. It does not apply to plain analytics and reporting, to models with no tool use, no state and no downstream reliance, or to third-party SaaS agents the firm neither configures nor is accountable for.

---

## The document set the Standard defines

The Standard asks for one *set* of documents per agentic system, arranged as a hub with spokes.

```mermaid
flowchart TB
    HUB["<b>Hub — the Agentic PRD</b><br/>H0–H14 · one owner · at most fifteen pages<br/><i>the only document that makes claims</i>"]
    S1["S1<br/>Design record"]
    S2["S2<br/>Evaluation<br/>specification"]
    S3["S3<br/>Identity, access<br/>& security"]
    S4["S4<br/>Risk, jurisdiction<br/>& compliance"]
    S5["S5<br/>Operations"]
    S6["S6<br/>Iteration &<br/>change record"]
    M["<b>M — machine-readable spec</b><br/>specs · scenarios · das.yaml · AGENTS.md · traceability.csv<br/><i>generated from the hub and S2; read by agents and CI</i>"]

    HUB --- S1
    HUB --- S2
    HUB --- S3
    HUB --- S4
    HUB --- S5
    HUB --- S6
    HUB --> M
    S2 --> M

    classDef hub fill:#ecebfa,stroke:#5b55c7,color:#3b3699
    classDef spoke fill:#e6f4ef,stroke:#2f7d5b,color:#1f5a41
    classDef m fill:#fbf1de,stroke:#b8862a,color:#7a5a17
    class HUB hub
    class S1,S2,S3,S4,S5,S6 spoke
    class M m
```

**The hub** is the PRD proper, in fifteen sections H0–H14: document control and claims discipline; a press release and FAQ; the problem; purpose, safety property and objectives; governing invariants; users; journeys; principles; delegation authority and accountability; non-goals and action boundaries; requirements; success and release criteria; constraints and open questions; release scope; and finally the spoke manifest and honest-claims matrix. It is the only artifact that makes claims about the product, and every claim is marked defensible or not, with its evidence.

**The six spokes** supply the evidence the hub cites. In *Full* form each is a separately owned, separately versioned document with its own approver. In *Lite* form the same content appears as appendices of the hub.

**M** is the structured twin of the hub and S2 — requirement specs with WHEN/THEN scenarios, the autonomy table `das.yaml`, standing instructions for agents in `AGENTS.md`, and a traceability CSV. It is generated, never written on its own; if M and the hub disagree, M is wrong.

Two things you will see beside a set in this repository are *not* defined by the Standard: the **index** (`<PRODUCT>_00_Index.md`, from the [Kit's playbook](../kit/)) and the **harness binding** (the Workflow's stage W4). The Standard defines the hub, spokes and M; the Workflow and Kit add the rest.

---

## The rules that make it work

A few rules do most of the work, and the automated quality gates in [`../kit/gates.py`](../kit/gates.py) enforce several of them directly.

| Rule | In plain words | Where |
|---|---|---|
| One statement, one place | A requirement appears once, with one ID. Spokes cite the hub by ID; they never restate it. | §3.1, §7 |
| The hub alone makes claims | Spokes supply evidence. H14 is the only place a claim is marked defensible. | §3.1, §8.4 |
| Claims discipline | Every claim is marked defensible or not, with its evidence; figures that cannot be defended are not invented. (The Workflow adds the timing: a claim becomes *demonstrated* only at stage W6, with a passing run id.) | §2, H0, H14 |
| Boundaries enforced by mechanisms that can refuse | "The agent must never…" is not a sentence; it is a permission rule, a type, a protocol check, or a gate — with a negative test. | §2, H9, H10 |
| Autonomy declared per action | Every action the agent could take has a position — PROHIBITED, HUMAN-ONLY, HITL-REQUIRED, AGENT-DIRECTED, FULLY-AUTONOMOUS — an enforcing mechanism, and the approver roles and their review levels. | H8 |
| Proportionality | A seven-question worksheet (T1–T7) decides whether a product carries the Full or Lite form. It scales depth and ownership, not presence. | §9 |
| Process gates | The completeness test, the reader test, the change gate, and the claims rule. A fresh reader — human panel and a model with no context — must be able to answer fifteen questions from the set alone. | §8, Appendix C |
| Regulation is a procedure and a table | EU AI Act tier, jurisdictions, and domain controls are worked through in S4 with dates and sources, not asserted. | S4, §5.4 |

**Roles.** The Standard names role *types* — AI Product Owner for the hub, Architect for S1, a named Eval Owner for S2, Security for S3, Compliance and Data Protection for S4, Platform Engineering for S5, Product Engineering for S6 — and maps them to the [Workflow's](../workflow/) eleven roles. People are bound per product at stage W0.

**Ratification.** The AI Governance Board ratifies the Standard. Until one is chartered, an interim Board of the product owner and senior peers stands in (recorded to 2026-10-13).

---

## The records — how v3.10 came to be

The Standard has been through its own governance. Each step left a record here, and each record is the honest kind: the adversarial review found that the corpus "violated its own rules in eight places, six of which are now fixed and two of which need a human."

| Record | What it is | Date |
|---|---|---|
| [`Agentic_PRD_Amendments_Research_v1.md`](records/Agentic_PRD_Amendments_Research_v1.md) | Forty proposed amendments in six themes, with 32 references, to the first outline. All forty were accepted. | 2026-09-09 |
| [`PCE_v1.1_Gap_Closure_List_v1.md`](records/PCE_v1.1_Gap_Closure_List_v1.md) | The 26 additions that bring the PCE worked example into conformance — twelve of them pilot-blocking. | 2026-09-09 |
| [`Adversarial_Conformance_Review_v1.md`](records/Adversarial_Conformance_Review_v1.md) | A self-review of the whole corpus with five mechanical audits plus a reading pass: eleven findings (F-01 to F-11), whose fixes moved the Standard from v3.1 to v3.2. | 2026-09-11 |
| [`Reader_Test_Findings_and_Change_Set_v1.md`](records/Reader_Test_Findings_and_Change_Set_v1.md) | The model half of the Standard's own reader test: 21 defects with exact fixes, all applied in v3.3. | 2026-09-12 |
| [`Merge_Log_2026-09-13.md`](records/Merge_Log_2026-09-13.md) | Merging the alignment change set onto the Standard and Workflow: eight collisions and how each was resolved. | 2026-09-13 |
| [`CRISPAG_Draft4_Change_Class4_Qualifier.md`](records/CRISPAG_Draft4_Change_Class4_Qualifier.md) | A change to CRISP-AG's agent classes: Class 4 means altering *production* state; staging-only writers carry the Class 4 controls without the class. | 2026-09-13 |
| [`Harness_Specification_v1.2_Change_Draft.md`](records/Harness_Specification_v1.2_Change_Draft.md) | Five changes proposed to the Harness Specification (HS-5 to HS-9), including the corrected EU AI Act timeline. | 2026-09-13 |
| [`PCE_v1.1_Change_Draft.md`](records/PCE_v1.1_Change_Draft.md) | Changes to the PCE source document itself — six new requirements, renumbering, per-action autonomy. | 2026-09-13 |
| [`Increment_Two_Build_Report_2026-09-13.md`](records/Increment_Two_Build_Report_2026-09-13.md) | The build report for the Assembler runtime and, in its addendum, the Registrar service, the CI, and this repository's layout. | 2026-09-13 / 14 |
| [`Adversarial_Review_Report_v1.0.md`](records/Adversarial_Review_Report_v1.0.md) | Four adversarial reviews (accuracy, functionality, compliance, cross-document dependencies) of the upgraded set of 19–20 September, including the v3.10 change document: 40 findings, no blockers, 37 repaired in the drafts. | 2026-09-20 |
| [`Findings_and_Recommendations_Register_v1.0.md`](records/Findings_and_Recommendations_Register_v1.0.md) | The 173 research findings of 19 September, each with its recommendation and the change draft it landed in — the source of the Standard's PS-01..43 and the Workflow's WF-1..9. | 2026-09-20 |
| [`Agentic_PRD_Standard_v3.10_Change.md`](records/Agentic_PRD_Standard_v3.10_Change.md) | The change document against v3.9: vendor hooks, security hooks, evaluation science, regulation and composition (PS-01..43). | 2026-09-19 |
| [`Corpus_Verification_Pass_2026-09-23.md`](records/Corpus_Verification_Pass_2026-09-23.md) | The verification pass after v3.10 and Workflow v1.10 landed: findings F-1..F-10 and their dispositions. | 2026-09-23 |
| [`EX-02_Interim_Repository_Home_DRAFT.md`](records/EX-02_Interim_Repository_Home_DRAFT.md) | Draft exception under Harness §2.1 for the repository's transitional GitHub home — the host controls not yet enforced and what compensates. Pending approval. | 2026-09-24 |
| [`EX-03_PRD_Studio_Node_Toolchain.md`](records/EX-03_PRD_Studio_Node_Toolchain.md) | Exception under Harness §2.1 for the Node.js toolchain and npm packages PRD Studio needs (HRN-04 "no new dependency installs"), with its compensating controls. Approved by David Reed, an AIGB member and its accountable owner (single-member approval, for ratification with EX-02); expires 2026-12-28. | 2026-09-30 |
| [`EX-04_Draft_Editions_Landing.md`](records/EX-04_Draft_Editions_Landing.md) | Exception under Harness §2.1 waiving HRN-04 "~200 changed lines per commit" for the verbatim landing of the 14 Oct 2026 draft editions (the Responsible AI change set) and the Adoption Plan v0.2, in this repository and the specs repository. Approved by David Reed, an AIGB member and its accountable owner; expires 2026-12-03 or when the commits merge. | 2026-11-03 |
| [`EX-05_Edition_Acceptance.md`](records/EX-05_Edition_Acceptance.md) | Exception under Harness §2.1 waiving HRN-04 "~200 changed lines per commit" for promoting the editions the owner accepted on 3 Nov 2026 (the Responsible AI change set, under final numbers) in this repository and the specs repository. Approved by David Reed, an AIGB member and its accountable owner; expires 2026-12-03 or when the commits merge. | 2026-11-03 |
| [`EX-06_Std_v3.10.4_Mirror.md`](records/EX-06_Std_v3.10.4_Mirror.md) | Exception under Harness §2.1 waiving HRN-04 "~200 changed lines per commit" for the verbatim archive copies that the v3.10.4 mirror keeps (`archive/Agentic_PRD_Standard_v3.10.3.md`, `archive/Agentic_PRD_Standard_v3.10.3.docx` and `archive/concordance_v2.2.yaml`), in this repository. Approved by David Reed, an AIGB member and its accountable owner; expires 2026-12-29 or when the commits merge. | 2026-11-29 |
| [`Agentic_PRD_Standard_v3.10.4_Change.md`](records/Agentic_PRD_Standard_v3.10.4_Change.md) | The change record against v3.10.3: the interface change set IFX-01..IFX-05: the H0 interface applicability declaration and the conditional H6 Interface part. Accepted by David Reed (owner) on 2026-11-29; single-member approval, listed for the interim AIGB's ratification. | 2026-11-29 |

Most records have a `.docx` twin; the Amendments Research, the verification pass, EX-02 to EX-06 and the v3.10.4 change record do not.

---

## How to read the Standard

- **New to all of this?** §1 and §2 (ten principles), then Appendix B — the PCE crosswalk, which maps each Standard section to where PCE's source answers it and where it does not. The filled-in hub itself is [`../sets/PCE/PCE_H_Hub.md`](../sets/PCE/PCE_H_Hub.md).
- **Writing a set?** §3 through §7 tell you what goes where; then use the [Kit](../kit/) for templates and the step-by-step playbook.
- **Reviewing a set?** §8 (process gates) and Appendix C (the fifteen reader-test questions) are your checklist.
- **Deciding Full or Lite?** §9 — the worksheet is one page.
- **Looking up a word?** §11 is a generated glossary; the [Concordance](../concordance/) is its source.

---

## Good to know

- The Standard's own vocabulary is governed: its §11 glossary is generated from [`../concordance/concordance.yaml`](../concordance/concordance.yaml), and the automated checks (CI) fail if a term drifts.
- Version history runs v1 (2026-09-09) through v3.10.4 (2026-11-29), each edition recorded in §0.1 with what changed. v3.10.1, the v3.10.2 draft, the v3.10.3 draft and v3.10.3 are in `../archive/` (the v3.10.3 draft's text became v3.10.3).
- Nine open items remain in §0.3: the PCE expert panel and business lever (O4), the Entra Agent ID migration date (O5), the governance body's formal name (O9), acceptance of the Workflow v1.10 deltas (O10), the home of the Vendor Control Owner role (O11), the Responsible AI interim positions (O12), the UI reference's approved edition (O14), the Workflow W0 check for the interface applicability declaration (O15), and the reconciliation of H8's Art. 50(1) wording with Appendix F (O16).
- The Word files were given a presentation pass in Microsoft Word on 2026-09-29: a page-number footer; a contents page rebuilt by Word, with the title no longer listed and the body starting on a new page; headings kept with their text; table columns balanced; compatibility mode lifted; title and author properties set. Their words are still the Markdown's, apart from the contents page. That includes v3.10's Release 1 Word edition (2026-09-24), now archived, whose Word-only edits were to layout, not text.
- v3.10.1 corrects the internal references that lagged v3.10's header: §0.4 now describes the Assembler as Full (it became Full in v3.8), and §9.1 counts fifteen hub sections, H0–H14.
- §11 of v3.10.4 carries the glossary generated from concordance 2.3, the current register; [`../concordance/glossary_STD.md`](../concordance/glossary_STD.md) is the text generated from the same register.
