# <PRODUCT> — S1 Design Record

**Version:** 0.1 · **Date:** YYYY-MM-DD · **Standard:** Agentic PRD Standard v3.10.1, §5.1
**Owner (role type):** <fill> · **Hub:** [<PRODUCT>_H_Hub.md](<PRODUCT>_H_Hub.md)
**Provenance:** [SRC §x] = grounded in the source at that section · [draft] = written to satisfy the standard; to be confirmed

<!-- RULES: every statement carries a tag. Never invent a number or an ID. Cite the hub by ID; never restate. A section the source does not cover is filled with a tagged draft or "not stated in source", never left blank. -->

---

## S1.1 Architecture
<!-- Component | responsibility | persistence/platform. Orchestration pattern and WHY (deterministic vs supervisor). State machine as a code block. -->

## S1.2 Agent roster and behavioral contracts
<!-- Roster: agent | tier (orchestration / assembly / drafting / conversational) | human-role analogy [draft] | invocation | writes. Then each contract's normative clauses in the source's words: PRE / POST / INV / PROHIB / RES / CONSIST; mark [prompt-only] with backstop. -->

## S1.3 Guardrails and routing
<!-- Pre-flight deterministic checks; prompt-level; type-level; output deterministic; output model-based; human handoff. Confidence-gated routing thresholds if used; tool risk rating if any action tools exist. -->

## S1.4 Tools
<!-- Agent | tools held | type (data / action / orchestration) | deliberately absent. Definition/versioning convention. -->

## S1.5 Knowledge and retrieval
<!-- Collection | trust tier | source | cadence | versioning/rollback | partitioning. Institutional memory. Poisoning controls. Index partitioning. -->

## S1.6 Prompts
<!-- Universal constraints; registry and versions in audit; byte-identity check. -->

## S1.7 Message schemas and protocol invariants
<!-- Schemas verbatim (code block); schema invariants; protocol invariants; staleness; termination and compositionality; conflict handling per Standard S1.7 §C where H0 declares it applicable (matching, status vocabulary mapping, precedence rule or none, human resolution). -->

## S1.8 Key design decisions
<!-- ADR table: decision | options considered | choice | rationale. -->

## S1.9 Technology stack
<!-- Layer | technology | notes | provenance. Pinned model identifiers (or open). -->

## S1.10 Composition with other agentic systems
<!-- What is consumed / supplied; terms of each seam; shared by reference; different in kind; different in scale. -->
