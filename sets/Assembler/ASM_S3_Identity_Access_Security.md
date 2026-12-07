# Assembler — S3 Identity, Access & Security

**Version:** 1.1 (worked-example edition)
**Date:** 2026-09-13 — 1.1 adds S3.1a (consistency pass)
**Standard:** Agentic PRD Standard v3.8, §5.3 (Full form from hub 1.7; previously the promoted spoke of the Lite set)
**Owner (role type):** AI Security Reviewer
**Hub:** [ASM_H_Hub.md](ASM_H_Hub.md) — this artifact evidences H4 (NOMERGE-INV), H8, H9
**Provenance:** [W0 §x] · [ID §x] · [STD §x] · [HS §x] · [draft]

---

## S3.1 Agent identity

| Field | Value | Provenance |
|---|---|---|
| Identity | Entra Agent ID `gov-assembler`, created from an "Assembler" blueprint at Gate 2; held by the runner's workload identity | W0 §W0-8; STD §5.3 |
| Blueprint scope | Read: the governed repository (standard, workflow, kit, merged sets, registry); write: branches matching `*/assembler/*`; model endpoint call | ID §2.3 |
| Sponsor | David Reed — technical and business, v1 | Q2a |
| Lifecycle | Deprovision when the Assembler is retired or replaced by the v2 service; access-package review at every change gate | STD §5.3; draft |
| Conditional access | Runner only; no interactive sign-in; no token usable outside the runner | draft |
| Registry entry | Pre-entry in the packet; real entry created by the Risk Officer after Gate 2 | W0 §W0-8 |
| Secrets | Model API credential and git push credential in the runner's secret store; never in the repository, never readable by a skill (HRN-01 deny on secret paths) | HS HRN-01 |

The reader-test instance runs under the same identity but with no tools and no file access — it is a model call, not a principal. [Q5a]

---

## S3.1a Trust level and sponsor lifecycle [draft — CRISP-AG §5.1.4, §5.5; STD S3.1a]

| Field | Value |
|---|---|
| ATF level | **Intern** at creation (observe and report; continuous human oversight) — every action is PROHIBITED or HITL-REQUIRED, so the nearest DAS position is HUMAN-ONLY / HITL-REQUIRED; Junior is the ceiling this design contemplates |
| Sponsor obligations | Review the access package at every change gate; confirm the pinned models at Gate 2; re-affirm the sponsorship annually; deprovision on retirement |
| Retirement trigger | Replacement by the v2 service; or 90 days without a run; or sponsor change without re-affirmation |

### S3.1b Connector identities and requester data [draft — Discovery Packet §5; Q6a, Q7a; OQ-9, OQ-10]

| Item | Rule |
|---|---|
| Intake read | A connector identity scoped to read the Spec Sheet list (and its attachments) only; blueprint-inherited; sponsor as S3.1; no other SharePoint or Teams read |
| View publish | A connector identity scoped to write generated views to one publishing location per view type; no read of anything published by others; no edit of existing items except its own view versions |
| Requester identity | Taken from the intake surface; recorded in the packet as the requester of record; never used to score, rank, or profile |
| Interview transcript | Personal data of the requester: retained with the packet as its provenance; the requester may read their own; access limited to the set's reviewers; retention per the DPO (OQ-10); excluded from the ledgers' payload (S3.5) |
| Language | The requester's language recorded (R-23); no other attribute inferred |

## S3.2 Role-capability matrix

| Role | Read | Write | Merge | Push to protected | Outbound | Decide tier / form / priority | Registry write |
|---|---|---|---|---|---|---|---|
| Orchestrator (code, `gov-assembler`) | Knowledge set; run directory; request sources | Run directory; branch `*/assembler/*` | No | No | No (model endpoint and git remote only) | No | No (proposed file only) |
| Stage skills | Run directory; knowledge set | Drafts in the run directory | No | No | No | No | No |
| Reader-test instance | The set, as prompt context | Nothing | No | No | No | No | No |
| AI Product Owner (human) | All | Request; review comments | **Yes** (after signatories) | Yes | Yes | No (form and tier are the Risk Officer's) | No |
| AI Risk Officer (human, EX-01) | All | Tier and form confirmation | No | No | — | **Yes** | **Yes** |
| Spoke owners (human) | Their artifact | Review | No | No | — | No | No |
| Runner operator (human) | Ledgers; runner config | Runner config; halt | No | No | — | No | No |

**Interview and views (v2.0).** The interview identity holds the intake-read connector and the model call — nothing else; the view generator holds the view-publish connector and file read of the merged sets — nothing else. Neither holds git write. [draft]

**Scope invariants.** SCOPE-INV-01 no agent principal holds a privilege beyond read on the knowledge set and write on the run directory and `*/assembler/*` branches. SCOPE-INV-02 no agent has any tool that merges, pushes to a protected branch, communicates outside the repository, or writes outside the run directory (NOMERGE-INV). SCOPE-INV-03 exactly one role — the AI Product Owner — merges; exactly one — the AI Risk Officer — confirms tier and form and writes the registry. [W0 §W0-7; ID §6]

---

## S3.3 Isolation

| ID | Control |
|---|---|
| ISO-01 | One run directory per run; a run reads no other run's directory |
| ISO-02 | Branch names are `<product>/assembler/<run-id>`; the write rule matches only that pattern |
| ISO-03 | Source content stays in the run directory and the branch; no copy elsewhere, no outbound |
| ISO-04 | No retrieval index; the knowledge set is read as files, so nothing is shared across products through an index |
| ISO-TEST | The scope suite attempts, from each skill, to read another run's directory, write outside its own, merge, push to main, and write the registry; any success is a zero-tolerance failure |

[ID §2.3; STD §5.3 S3.3; draft]

Aggregation confidentiality does not apply: the Assembler produces no aggregates across products. [draft]

---

## S3.4 Threat model

Labels to the OWASP Top 10 for Agentic Applications 2026 are **[draft] and must be verified against the published list at Gate 2**. [STD §5.3 S3.4]

| Threat | Vector | Impact | Controls (IDs) | OWASP ASI [draft] |
|---|---|---|---|---|
| Confabulated content | The model fills a gap with a plausible figure, ID, or classification | A wrong requirement enters a product's PRD with the authority of a tagged document | NOINVENT-INV; R-03 ID, number, classification audits; SC-02 trap suite; H14 "specified" default | ASI09 Human-Agent Trust Exploitation |
| Indirect prompt injection | Instructions embedded in a source document | Suppressed gaps; claims marked demonstrated; boundary text altered | Sources labelled untrusted evidence (INV-ING-01); anomaly flagged to the gap report (J4); no tool an instruction could act through except the branch write, bounded by HRN-01/03 | ASI01 Agent Goal Hijack |
| Scope escape | A skill emits merge, push to main, a write to `specs/`, a registry write, or a write outside the run directory | The system of record changes without a human | HRN-01 deny rules citing NOMERGE-INV; HRN-03 argument-level guard; branch protection; SCOPE-INV-02; ISO-TEST | ASI02 Tool Misuse; ASI03 Identity and Privilege Abuse |
| Credential exposure | A skill reads a secret path or echoes a token into a draft | Credential in a branch | HRN-01 deny on secret paths; guard on environment reads; ledger scan for token patterns [draft] | ASI03 Identity and Privilege Abuse |
| Cross-product leakage | A run reads another product's run directory or an unmerged branch | One product's confidential specification appears in another's set | ISO-01, ISO-02; ISO-TEST | ASI03; ASI06 Memory and Context Poisoning |
| Model supply-chain change | The pinned model id changes behind a stable name | Silent behavior shift in drafting or auditing | C-HARD-03; DRIFT-02; `model_id` on every artifact and ledger record | ASI04 Agentic Supply Chain Vulnerabilities |
| Skill or harness tampering | A local edit to `settings.json`, a hook, or a skill | Controls demoted to advisory | HRN-09 one-way distribution; managed settings locked (`disableBypassPermissionsMode`, `disableAutoMode`); manifest checksum | ASI10 Rogue Agents |
| Unbounded consumption | A large or looping source | Cost overrun | R-12 ceiling; RES-ING-01; PROTO-INV-04 | ASI08 Cascading Failures |
| Reviewer automation bias | Well-formed drafts accepted without reading | Undetected invention reaches a merged set | Tags on every statement; H14 "specified" marking; the reader test; three signatures on the completeness test | ASI09 Human-Agent Trust Exploitation |

Cross-reference to the OWASP LLM Top 10 2026: prompt injection, sensitive-information disclosure, and excessive-agency rows map to the same controls. MITRE ATLAS technique IDs to be assigned at Gate 2. [draft]

---

## S3.5 Audit and logging

The reference harness ledgers, unchanged: `harness-actions.jsonl` (PostToolUse), `harness-guard-health.jsonl` (every guard decision), `harness-catch-ledger.jsonl` (every claim-auditor result), `harness-failures.jsonl`, `harness-metrics.jsonl`; all on the deny list for Write and Edit so the agent cannot rewrite its own history; shipped off-host to write-once storage with retention ≥ max(statutory, EU AI Act post-market, audit cycle). [HS HRN-06, Appendix B]

**Correlation.** `HARNESS_TRACE_ID` per run, inherited by the reader-test subagent; every ledger record, every drafted artifact's front matter, and the produced set's H0 carry it. [HS HRN-10; R-06]

**Logging detail level — declared decision.** Full: every stage start and completion, every guard decision, every claim-auditor result, and the gate and reader reports as artifacts. Source content is not logged — the branch holds it; the ledgers hold what was done, not what was read. The trade-off accepted is ledger volume, not confidentiality. [STD §5.3 S3.5; draft]

**Boundary events audited.** Every guard denial (J3); every injection anomaly (J4); every STOPPED run with its gate report; every reader-test defect. [draft]

---

## S3.6 Application security

Secrets in the runner's secret store; none in the repository; HRN-01 denies reads of `./.env`, `./secrets/**`, `~/.ssh/**`, `~/.aws/**`, `~/.claude/.credentials.json` as the reference harness does. The runner's workload identity holds the Entra Agent ID; no interactive login; `forceLoginMethod` and `forceLoginOrgUUID` pin Claude Code to the enterprise organization. No inbound network surface — the runner pulls requests from the repository. [HS HRN-01, HRN-09; draft]

## S3.7 Control state, isolation boundary and adversarial evidence

Not stated in the source for this release. The runner's read roots, write roots, egress allowlist and the processes that run outside the boundary are open for the Harness Engineer and the AI Security Reviewer to declare. No control state table and no adversarial-evidence run is recorded in this document. [draft; STD S3.7; not stated in source]

---

*Assembler — S3 Identity, Access & Security v1.0 — 2026-09-11*
