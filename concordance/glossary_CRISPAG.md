*Generated from `concordance.yaml` 2.3 (2026-11-29). Terms owned by another document are cited, not redefined. Do not edit by hand.*

**Document:** CRISP-AG v3.0 Draft 6 (2026-11-03; responsible AI alignment RAI-10..RAI-19)

**Terms owned by this document**

- **Agent class** (§4 (Draft 4 qualifier)) *(also: CRISP-AG class)* — Class 1 single-step tool-calling; Class 2 ReAct-loop; Class 3 hierarchical multi-agent; Class 4 autonomous code-executing or production-state-altering. Writes confined to a sandbox or staging area under deny-by-default production-write restrictions and human promotion are not Class 4 writes; such an agent carries the Class 4 write controls. Cross-organizational multi-agent systems are Class 3 with the Draft 5 preconditions.
- **Agent identity record** (§5.5) *(also: AIR, Agent Identity & Registry Record)* — The identity, sponsor, trust level, lifecycle, containment and retirement record of an agent; Draft 5 adds identity type, delegation chain, capability declaration, blueprint and instance identifiers, VSP identifiers and cost and tier fields. The record is recorded, not cryptographically proven, evidence of the sponsor→agent→action chain.
- **AI system impact assessment** (§5.6) *(also: AISIA)* — The assessment of who is affected by an agent, how, and what will be done about it — before architecture; the enterprise instance of ISO/IEC 42005. Draft 5 adds the general-purpose-agent sub-question and the disclosure-sufficiency row.
- **Approval levels** (§5.1.1) — The review levels a DAS row may require: Legal, Operations, Executive, Responsible AI / Privacy, and (Draft 5) Finance / Procurement for budget, cap and new-service decisions.
- **Capability frontier** (§5.4) *(also: capability frontier map, graduation)* — Per DAS action above PROHIBITED: current position, evidence, the graduation rule to the next position, the demotion trigger, and the re-evaluation cadence.
- **Consequential-decision flag** (§5.4.3) *(also: T6 basis)* — A task that materially influences a decision about a person's access to or terms of employment, housing, credit, insurance, education, health care, legal status, or essential services; imposes a HITL-REQUIRED ceiling. Human adoption of a per-individual recommendation does not remove the flag.
- **Containment** (§5.5 (AIR field)) *(also: kill switch (governance field))* — The tested mechanism that halts an agent immediately — credential revocation at the identity provider, egress or proxy cut, inter-agent channel cut, orchestrator quarantine — with who may invoke it, the target time-to-halt, the date last exercised and the resumption evidence required. Required for Class 2 and above. Distinct from SEC's isolation boundary.
- **DAS position** (§5.1) *(also: delegation authority scope, DAS)* — Per action, one of PROHIBITED (no tool path), HUMAN-ONLY (the agent may research or draft; a human decides and executes), HITL-REQUIRED (the agent prepares; a qualified human approves before execution), AGENT-DIRECTED (the agent executes within bounds; a human reviews the output or a sample), FULLY-AUTONOMOUS (the agent executes without per-instance review; reversible low-consequence actions only). Assigned per action, not per agent; an agent's level is the highest position any of its actions holds.
- **DAS–ATF crosswalk** (§5.1.4) — The mapping between DAS positions, Cloud Security Alliance Agentic Trust Framework levels (Intern, Junior, Senior, Principal), and the Feng, McDonald & Zhang interaction modes (operator, collaborator → HUMAN-ONLY; consultant → HITL-REQUIRED; approver → AGENT-DIRECTED; observer → FULLY-AUTONOMOUS). The ATF has no consequence ceiling; CRISP-AG §5.1.2 and §5.4.3 supply it.
- **Demotion** (§5.1.3) — The evidence- or incident-triggered lowering of a DAS position or an ATF level; a critical incident demotes to the lowest level, a change in the underlying model or system or in scope is a review-based trigger, and re-promotion requires full re-passage of the promotion gates.
- **Lifecycle phase** (§6) *(also: phase)* — The nine CRISP-AG phases, mapped to Workflow stages in WF Appendix F.
- **Standing governance invariant** (§6.3) — An invariant that governance maintains across an agent's life (distinct from SDD's governing invariant, which a product holds); Draft 5 makes the four CSA AIGF unconditional escalation triggers the default set for Class 2 and above.
- **Vendor-supplied agent** (§5.8) — An agent built by a vendor and deployed by the firm; the deployer owns every artifact that records its own authority, people, data and affected persons. Distinct from VCS's vendor-configured agent.
- **Workflow & Workforce Impact Record** (§5.7) *(also: WWIR)* — As-is/to-be workflow with DAS positions, role-impact table, reviewer-capacity model (a constraint in both directions), training plan, adoption scorecard, reviewer-monitoring disclosure including each reviewer's own trajectory.

**Terms owned elsewhere and cited here** — the owning document defines them:

- **Accountable human** → Agentic PRD Standard v3.10.4, H8. — cited at §5.5
- **Affected non-user** → Responsible AI Standard v1.0, §6.1 RA-01. — cited at §5.6.1
- **Agent bill of materials** → Agentic Security Specification v1.0 Draft 2, §5 SEC-16. — cited at §5.8
- **Agent card** → external source, A2A Protocol v1.0 AgentCard (Mar 2026; AAIF from 27 Aug 2026). — cited at §4
- **Agent Control Standard** → external source, OWASP ACS specification v0.1.0 (release v0.1.3, 9 Sep 2026). — cited at §7.3
- **Approved AI Service Register** → Vendor Control Specification v1.0 Draft 2, §4 VC-04; §5. — cited at §5.9
- **Concentration report** → Vendor Control Specification v1.0 Draft 2, §4 VC-08. — cited at §8
- **Configured-agent profile** → Vendor Control Specification v1.0 Draft 2, §4 VC-06; Appendix B. — cited at §5.8
- **CSA Agentic Trust Framework** → external source, CSA ATF open specification v0.9.1 (public-review draft, 3 Apr 2026). — cited at §5.1.4, §5.1.3
- **Disclosed principal** → Agentic PRD Standard v3.10.4, H8. — cited at §5.6.2
- **Fairness sub-suite** → Responsible AI Standard v1.0, §6.2 RA-03. — cited at §5.6.1
- **Human of record** → Agentic PRD Standard v3.10.4, H8. — cited at §5.8
- **Isolation boundary** → Agentic Security Specification v1.0 Draft 2, §5 SEC-10 (control: HS HRN-11). — cited at §7
- **Notice before use** → Responsible AI Standard v1.0, §6.7 RA-14. — cited at §5.6.2
- **Overturn authority** → Agentic PRD Standard v3.10.4, H8. — cited at §5.4.3
- **OWASP ASI** → external source, OWASP Top 10 for Agentic Applications 2026 (published 9 Dec 2025). — cited at §7
- **OWASP LLM Top 10 2026** → external source, OWASP GenAI LLM Top 10 2026 (published 3 Aug 2026). — cited at §2, Appendix B
- **OWASP MCP Top 10** → external source, OWASP Foundation MCP Top 10 (beta project). — cited at §7.3
- **Prompt fence** → Agentic Security Specification v1.0 Draft 2, §5 SEC-13. — cited at §7
- **Redress route** → Responsible AI Standard v1.0, §6.4 RA-07. — cited at §5.6.1, §8.1
- **Responsible AI review** → Responsible AI Standard v1.0, §5. — cited at §5.6.1, §6.1
- **Responsible AI tier** → Responsible AI Standard v1.0, §4. — cited at §5.4.3, §6.2
- **Responsible-AI Lead** → Responsible AI Standard v1.0, §3.1. — cited at §5.1.1
- **Review outcome** → Responsible AI Standard v1.0, §5.5. — cited at §5.6.1, §6.1
- **Spend governor** → Enterprise Agentic AI Harness Specification v1.2.1, HRN-12. — cited at §5.3
- **Standards watch** → Agentic PRD Standard v3.10.4, §S4.7. — cited at §2
- **Tool-description integrity** → Agentic Security Specification v1.0 Draft 2, §5 SEC-19. — cited at §7.3
- **Vendor Service Profile** → Vendor Control Specification v1.0 Draft 2, §4 VC-03; §7; Appendix A. — cited at §5.8, §5.9
- **Vendor-configured agent** → Vendor Control Specification v1.0 Draft 2, §4 VC-06. — cited at §5.8
- **Vulnerable group** → Responsible AI Standard v1.0, §6.1 RA-01. — cited at §5.6.1
