# Enterprise Agentic AI Harness Specification — v1.2 Change Draft

**Version:** v1 of the change draft · **Date:** 2026-09-13 · **Against:** Harness Specification v1.1 (tracked edition, HS-1..HS-4) · **Owner of the document:** David Reed
**Purpose:** the two amendments the Agentic Delivery Workflow has relied on since v1.0 and recorded as open conflicts (#10; the v1.1 history row). Written in the Draft 4 change-document form: each item gives the section, the replacement text, and the reason.

## HS-5 — §4: a Databricks column in every control's cross-vendor equivalents

**Reason.** PCE and LAS run on Databricks; W4 cannot be executed for them from a table with four stacks. Workflow v1.9 Appendix B holds the column as a delta to §4; this folds it in.

**Change.** Add to each of HRN-01..HRN-10 a paragraph "Databricks equivalent," with the text of Workflow Appendix B (Unity Catalog grants and ABAC as the permission plane; job or notebook init as preflight; Agent Bricks guardrails and Unity Gateway filters as the pre-tool guard; workload identity with staging-only writes as the unattended profile; MLflow 3 evaluation runs as the evidence ledger; append-only Delta tables with a hash-chain job mirrored to write-once storage as the ledgers; MLflow Tracing with `gen_ai.*` attributes as telemetry; Unity Catalog functions and the model registry as skills; asset bundles as one-way distribution; `correlation_id` as the trace id). Add "Databricks" to §9's vendor list with the posture: Mosaic AI Agent Framework and Agent Bricks as the runtime; MLflow 3 for evaluation; Unity Catalog as the governance plane.

## HS-6 — §3.1: the W0 packet as the Gate 0 deliverable bundle

**Reason.** Gate 0 lists four deliverables; the Workflow defines twelve W0 exit checks and a named bundle — the W0 packet — that the AI Product Owner brings to the gate. Without naming the bundle, the Harness Specification's Gate 0 and the Workflow's W0 read as two different gates.

**Change.** Add to §3.1 after the deliverables list: "These deliverables, together with the proportionality worksheet, the DAS draft, the Eval Owner assignment, the conflict-handling declaration, the registry pre-entry, the decision log, the exception log, and the scored exit checklist, are delivered as one bundle — the **W0 packet** (Agentic Delivery Workflow, stage W0). Gate 0 is closed on the packet, not on the four deliverables alone."

## HS-7 — §3.2: Gate 1 requires the Standard's S1.1

**Change.** Replace "Any spec that omits an `## Orchestration` section (pattern, verification, model/effort choice) is rejected at this gate" with "Any set whose S1.1 (Agentic PRD Standard §5.1) lacks the Orchestration content — pattern chosen from the order above, justification for anything beyond a single agent, verification approach, model and effort choice — is rejected at this gate (Workflow exit check W2-1)."

## HS-8 — §6.3: the EU AI Act timeline

**Reason.** HS-1 appended the Omnibus dates; the earlier sentence "the remainder from 2 August 2026" still stands and now contradicts the appended text.

**Change.** Replace the timeline sentence with: "Prohibitions and AI-literacy obligations from 2 February 2025; GPAI obligations from 2 August 2025; Article 50 transparency from 2 August 2026; Annex III high-risk obligations from 2 December 2027 and Annex I from 2 August 2028 under Regulation (EU) 2026/1744 (in force 27 July 2026)." Cite the EUR-Lex text.

## HS-9 — §2: roles aligned to the Workflow's ten

**Change.** Add Legal (per CRISP-AG §5.1.1), the Architect, and the Eval Owner to the required roles, with the note that the Workflow's §3 is the authoritative RACI and that the BTL (Business-line Technology Lead) is distinct from the Business Owner.

*Harness Specification v1.2 Change Draft — 2026-09-13*
