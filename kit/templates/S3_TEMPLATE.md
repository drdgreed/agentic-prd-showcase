# <PRODUCT> — S3 Identity, Access & Security

**Version:** 0.1 · **Date:** YYYY-MM-DD · **Standard:** Agentic PRD Standard v3.10.1, §5.3
**Owner (role type):** <fill> · **Hub:** [<PRODUCT>_H_Hub.md](<PRODUCT>_H_Hub.md)
**Provenance:** [SRC §x] = grounded in the source at that section · [draft] = written to satisfy the standard; to be confirmed

<!-- RULES: every statement carries a tag. Never invent a number or an ID. Cite the hub by ID; never restate. A section the source does not cover is filled with a tagged draft or "not stated in source", never left blank. -->

---

## S3.1 Agent identity
<!-- As specified in source; target state under the standard: identity per agent | blueprint | sponsor | lifecycle | conditional access | registry. Migration date (or open). -->

## S3.1a Trust level and sponsor lifecycle
<!-- CSA ATF level (Intern / Junior / Senior / Principal) per CRISP-AG §5.1.4 and §5.5; sponsor lifecycle obligations; retirement trigger. Part of the S3.1 identity record. -->

## S3.2 Role-capability matrix
<!-- Role | scope in context | read | write | cross-tenant | external comms | recommend | act in source. Scope invariants. -->

## S3.3 Tenant isolation and aggregation confidentiality
<!-- ID | control. -->

## S3.4 Threat model
<!-- Threat | vector | impact | controls (IDs) | OWASP ASI label [draft until verified]. Prompt-injection treatment. -->

## S3.5 Audit and logging
<!-- Audit store design; logging detail level as a stated decision with the trade-off; boundary events audited. -->

## S3.6 Application security
<!-- Secrets, startup validation, token expiry, hashing, authenticated routes — or by reference. -->

## S3.7 Control state, isolation boundary and adversarial evidence
<!-- Isolation boundary: read roots, write roots, egress allowlist, and what runs outside the boundary (hooks, MCP servers, file tools), each with its enforcing mechanism; where the mechanism is a pattern match, what it does not cover. Control state table: every S3 control by ID, its state (specified | implemented | demonstrated | retired), implementing artifact, and the evidence ID behind each demonstrated entry; the same states appear in H14. Adversarial evidence: injection sub-suite results per H9 boundary, defended and undefended, with the last run IDs. A control left at "specified" for more than one change gate is an H12 open question with an owner. Draft from the source; where it says nothing, write "not stated in source" and open a question. -->
