# Assembler — Agentic PRD Document Set

**Version:** 1.1 (worked-example edition) · **Date:** 2026-09-13 · **Standard:** Agentic PRD Standard v3.8 · **Form:** Full (T7 — enterprise-critical)
**Product:** Assembler — the PRD-processing agent · **AI Product Owner:** David Reed, PhD
**Source specification:** Assembler — W0 Packet v1.0; Assembler — Initial Design v0.1
**Purpose of this set:** the second worked example of the standard; the Assembler's own specification; the first source the Assembler will process

## Provenance legend
| Tag | Meaning |
|---|---|
| **[W0 §x]** / **[ID §x]** | Grounded in the W0 packet / the Initial Design at that section |
| **[STD §x]** / **[HS §x]** / **[WF]** | The Standard, the Harness Specification, the Workflow |
| **[draft]** | Written to satisfy a required section; to be confirmed |

## The set
| Artifact | File | Owner (role type) | Version |
|---|---|---|---|
| Hub H0–H14 | [ASM_H_Hub.md](ASM_H_Hub.md) | AI Product Owner | 2.0 |
| S1 Design record | [ASM_S1_Design_record.md](ASM_S1_Design_record.md) | Architect | 1.0 |
| S2 Evaluation specification | [ASM_S2_Evaluation_specification.md](ASM_S2_Evaluation_specification.md) | Eval Owner — BTL accountable; engineer responsible | 1.0 |
| S3 Identity, access & security | [ASM_S3_Identity_Access_Security.md](ASM_S3_Identity_Access_Security.md) | AI Security Reviewer | 1.1 |
| S4 Risk, jurisdiction & compliance | [ASM_S4_Risk_jurisdiction_and_compliance.md](ASM_S4_Risk_jurisdiction_and_compliance.md) | DPO with AI Risk Officer | 1.0 |
| S5 Operations | [ASM_S5_Operations.md](ASM_S5_Operations.md) | Runner operator | 1.0 |
| S6 Iteration & change record | [ASM_S6_Iteration_and_change_record.md](ASM_S6_Iteration_and_change_record.md) | Product engineering | 1.0 |
| M — machine-readable spec | [ASM_M/README.md](ASM_M/README.md) | Generated | 1.0 |
| Harness binding draft (W4 output) | [ASM_Harness_Binding/binding.md](ASM_Harness_Binding/binding.md) | Harness Engineer edits; Security approves | 1.1 |
| Skill package | [skills/assembler/SKILL.md](https://github.com/drdgreed/agentic-prd-showcase/tree/main/skills/assembler/SKILL.md) | Product engineering | 1.0 |
| Figures | diagrams/ | — | — |

## Reading order
Hub → S1 → S2 → S3, S4 → S5, S6 → M → binding → Skill.

## Why Full
The Assembler fires T7 — enterprise-critical: every set it produces is consumed as an input to the governance of another agentic system. Under §9 that means six separately owned spokes with their own approvers. The set was Lite until 2026-09-13; the split changed ownership and numbering (A.n → S1.n), not content.
