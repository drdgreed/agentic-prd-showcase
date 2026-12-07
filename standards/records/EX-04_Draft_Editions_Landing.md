# Exception EX-04 — Landing the draft editions verbatim

**Status:** APPROVED on 2026-11-03 by David Reed, AI Governance Board member, who is also this exception's accountable owner. This is a single-member approval, given in the session that prepared it ("I approve the exception"). Listed for the interim Board's ratification alongside EX-02 and EX-03.
**Prepared:** 2026-11-03, by Claude for David Reed.
**Governing clause:** Enterprise Agentic AI Harness Specification v1.2, §2.1 Exceptions and Waivers.
**Register:** logged beside EX-01, EX-02 and EX-03.

## (a) Clause waived

HRN-04 hard limit **"~200 changed lines per commit"**, for the commits listed below only. Each adds one document, verbatim, that is already written and reviewed outside the repositories. Every other commit in the same work keeps to the limit.

**drdgreed/Agentic-Specifications-and-Research** (the home of spec text, D-01):

| Document | Source (`~/work/`) | Destination | Lines |
|---|---|---|---|
| Agentic PRD Standard v3.10.3 DRAFT | `PRD/Agentic_PRD_Standard_v3.10.3_DRAFT.md` | `specs/engineering/agentic-prd-standard/changes/v3.10.3-draft.md` | 1,035 |
| CRISP-AG v3.0 Draft 6 | `CRISP-AG/CRISP-AG_v3.0_Draft6.md` | `specs/governance/crisp-ag/changes/draft-6.md` | 1,516 |
| Agentic Delivery Workflow v1.11 DRAFT | `Workflow/Agentic_Delivery_Workflow_v1.11_DRAFT.md` | `specs/engineering/agentic-delivery-workflow/changes/v1.11-draft.md` | 762 |
| Workflow v1.11 DRAFT, machine-readable | `Workflow/workflow_1.11_DRAFT.yaml` | `specs/engineering/agentic-delivery-workflow/changes/workflow-v1.11-draft.yaml` | 604 |
| Harness Specification v1.2.1 DRAFT | `Harness/Enterprise_Agentic_AI_Harness_Specification_v1.2.1_DRAFT.md` | `specs/engineering/harness-specification/changes/v1.2.1-draft.md` | 650 |
| Agentic Security Specification v1.0 Draft 2 | `Security/Agentic_Security_Specification_v1.0_Draft2.md` | `specs/engineering/security/changes/draft-2.md` | 1,296 |
| SDD v1.0.3.1 DRAFT | `SDD/SDD_Agentic_Systems_v1.0.3.1_DRAFT.md` | `specs/design/sdd-agentic-systems/changes/v1.0.3.1-draft.md` | 3,008 |
| Vendor Control Specification v1.0 Draft 2 | `Vendor/Vendor_Control_Specification_v1.0_Draft2.md` | `specs/governance/vendor-control/changes/draft-2.md` | 925 |
| Concordance 2.2 DRAFT | `Concordance/concordance_2.2_DRAFT.yaml` | `registry/pending/concordance-2.2-draft.yaml` | 1,322 |
| Responsible AI Standard v1.0 Draft 3 (new) | `ResponsibleAI/Responsible_AI_Standard_v1.0_Draft3_Final.md` | `specs/governance/responsible-ai/Responsible-AI-Standard.md` | 1,461 |
| Adoption and Implementation Plan v0.2, with figures A1–A7 | `Adoption/Agentic_Adoption_and_Implementation_Plan_v0.2.md` | `specs/governance/adoption-plan/Adoption-and-Implementation-Plan.md` (replaces Outline 0.1) | 585 |

**drdgreed/agentic-prd-showcase** (its own documents only, beside the editions of record):

| Document | Destination | Lines |
|---|---|---|
| Agentic PRD Standard v3.10.3 DRAFT, with `.docx` | `standards/Agentic_PRD_Standard_v3.10.3_DRAFT.md` | 1,035 |
| Workflow v1.11 DRAFT, with `.docx` | `workflow/Agentic_Delivery_Workflow_v1.11_DRAFT.md` | 762 |
| Workflow v1.11 DRAFT, machine-readable | `workflow/workflow_1.11_DRAFT.yaml` | 604 |
| Workflow v1.11 DRAFT, template | `workflow/workflow_body_template_1.11_DRAFT.md` | 513 |
| Concordance 2.2 DRAFT, with its nine glossaries | `concordance/concordance_2.2_DRAFT.yaml`, `concordance/glossaries_2.2_DRAFT/` | 1,322 + glossaries |
| Adoption and Implementation Plan v0.2, with `.docx` and figures | `standards/Agentic_Adoption_and_Implementation_Plan_v0.2.md` (Outline 0.1 moves to `archive/`) | 585 |

## (b) Business justification

The Responsible AI change set was applied on 14 Oct 2026 to new draft editions of seven specifications and the concordance, beside a new Responsible AI Standard. Each is "not governing; pending owner acceptance". They exist only in the owner's working folders, so reviewers cannot read them where the specifications live, and the repositories show older text as the latest. Splitting a verbatim document across several commits adds no review value: the review of these documents happens on the text itself, and a partial document in an intermediate commit would be wrong. The size limit exists to keep generated changes reviewable. These changes are copies whose sameness to a known source can be checked mechanically.

## (c) Accountable owner

**David Reed**, AI Product Owner and AI Governance Board member.

## (d) Expiry

**2026-12-03** (30 days from 2026-11-03), or when the commits in (a) are merged, whichever comes first. It does not renew; a later landing needs its own exception.

## (e) Compensating controls

1. **Verbatim, and shown to be.** Every file in (a) is byte-identical to its source, with one stated exception. In the specs repository's `changes/` copies, image paths gain a `../` prefix (`media/` → `../media/`, `diagrams/` → `../diagrams/`), so that they resolve against the figures the edition of record already holds. Those figures were compared with the images in each draft's `.docx` on 2026-11-03: CRISP-AG's 11 and the Workflow's 6 are identical. Each commit message carries the source path, the source SHA-256 and the committed file's SHA-256. For a prefixed copy, it also carries the empty `diff` that results after the prefix is removed again.
2. **One document per commit.** A document's `.docx` review copy and figures may share its commit. Registry, README, CHANGELOG and folder-README edits go in separate commits that keep to the limit.
3. **Not of record.** The draft editions are registered `ratified: false`, as the v3.10.2 draft is now. The editions of record, agentic-prd-showcase's `workflow/workflow.yaml` (which PRD Studio and PRD Builder ship) and `concordance/concordance.yaml` do not change, and the pull request shows an empty `git diff` on their paths. **One stated exception:** the Adoption and Implementation Plan v0.2 replaces Outline 0.1 as the plan's registered edition. The plan is informative and stays `draft`.
4. **Known gaps recorded, not fixed.** The draft editions predate the Q4 citation refresh (7 Oct). Workflow v1.11 DRAFT is built on v1.10 and does not carry v1.10.1 (W4-13, HRN-11 and HRN-12). Each registry entry says so, for the owner to resolve at acceptance.
5. **Checks green at every pushed head.** In the specs repository: `pytest` and `tools/verify.sh`. In agentic-prd-showcase: the `suites-and-gates` steps, including the concordance lint and the Workflow regeneration check.
6. **People merge.** The work is opened as draft pull requests on `claude/` branches in the specs repository (D-03), which David pushes (D-05), and as pull requests in agentic-prd-showcase. Every governed pull request carries "AIGB review pending".
7. **Excluded.** The Responsible AI `review/`, `acceptance/`, `legal/` (including the draft, unsent request to Legal) and `change_set/` folders, the application logs, and the build scripts stay out of both repositories.

## (f) Approval

| Date | Decision | By |
|---|---|---|
| 2026-11-03 | Approved as drafted. | David Reed ("I approve the exception") |
| 2026-11-03 | **Closed.** The commits in (a) merged (specs repository #3 and #4; agentic-prd-showcase #59), which ends the exception under (d). The drafts were then accepted and promoted under EX-05. | — |
