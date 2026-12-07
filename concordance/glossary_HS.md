*Generated from `concordance.yaml` 2.3 (2026-11-29). Terms owned by another document are cited, not redefined. Do not edit by hand.*

**Document:** Enterprise Agentic AI Harness Specification v1.2.1 (2026-11-03; RAI-30..RAI-39; v1.3 and v1.4 are reserved for VCS Change Sets B and C)

**Terms owned by this document**

- **Evidence ledger** (HRN-05) *(also: claim auditor)* — The record a completion claim must carry: implemented, compiled and ran, scenarios tested, not tested, domain validity, production readiness.
- **Harness** (§1) — The out-of-model enforcement, telemetry, audit, isolation and spend-governance layer around an agent: hooks, permission rules, guards, evaluators, ledgers, the isolation boundary and the spend governor.
- **Harness manifest** (§4 (HRN-09)) *(also: manifest)* — The versioned, one-way-distributed record of what a harness ships — permission rules, hooks, skills, MCP servers, managed settings and the pinned tool versions — curated by Harness Engineering and consumed unchanged; the per-run bill of materials extends it (SEC AgBOM).
- **HRN controls** (§4) *(also: HRN-01..12)* — The twelve mandatory harness controls HRN-01 to HRN-12. HRN-11 is OS-level isolation (detail in SEC SEC-10 and MRB-1); HRN-12 is the spend and consumption governor (detail in VCS VC-01 and VC-02).
- **Lifecycle gate** (§3) *(also: Gate 0..4)* — Harness Gates 0–4: intent and risk classification; architecture review; harness implementation review; evaluation and red team; deployment and monitoring.
- **Skill** (§1, HRN-08) — A versioned, fixture-tested capability module with metadata, instructions, and executable assets.
- **Spend governor** (HRN-12) *(also: HRN-12)* — The out-of-model monthly budget, alert threshold and hard cap per agent and per vendor service, enforced per run and per period; content specified in VCS §4 (VC-01, VC-02).
- **Unattended run** (§1, HRN-04) *(also: unattended profile, HRN-04)* — An agent invocation without an interactive human reviewer for each tool call; runs in dontAsk mode with an explicit allowed-tool list inside an isolation boundary (HRN-11), under monotone privilege.

**Terms owned elsewhere and cited here** — the owning document defines them:

- **Adaptive injection evaluation** → Agentic Security Specification v1.0 Draft 2, §5 SEC-14; §7. — cited at §3.4
- **Agent bill of materials** → Agentic Security Specification v1.0 Draft 2, §5 SEC-16. — cited at HRN-08, HRN-09
- **Agent Control Standard** → external source, OWASP ACS specification v0.1.0 (release v0.1.3, 9 Sep 2026). — cited at Appendix A
- **AI system impact assessment** → CRISP-AG v3.0 Draft 6, §5.6. — cited at §3.1
- **Approved AI Service Register** → Vendor Control Specification v1.0 Draft 2, §4 VC-04; §5. — cited at §9
- **Automated-decision rights** → Responsible AI Standard v1.0, §6.7 RA-13. — cited at §3.1
- **Binding** → Specification-Driven Design v1.0.3.1, §A4 Principle 11. — cited at HRN-12
- **Configured-agent profile** → Vendor Control Specification v1.0 Draft 2, §4 VC-06; Appendix B. — cited at §4
- **Containment** → CRISP-AG v3.0 Draft 6, §5.5 (AIR field). — cited at §7
- **Content-harm taxonomy** → Responsible AI Standard v1.0, §6.5 RA-08. — cited at §3.4
- **Control state** → Agentic Security Specification v1.0 Draft 2, §3. — cited at §3.1
- **DAS position** → CRISP-AG v3.0 Draft 6, §5.1. — cited at HRN-04, HRN-11
- **Demotion** → CRISP-AG v3.0 Draft 6, §5.1.3. — cited at HRN-12
- **Disclosed principal** → Agentic PRD Standard v3.10.4, H8. — cited at §7
- **Exit path** → Vendor Control Specification v1.0 Draft 2, §4 VC-08. — cited at §10
- **Failure mode (of a mechanism)** → Specification-Driven Design v1.0.3.1, §A2 (mechanism table). — cited at HRN-03
- **Fairness sub-suite** → Responsible AI Standard v1.0, §6.2 RA-03. — cited at §3.4, §7
- **Independent challenge** → Responsible AI Standard v1.0, §5.4. — cited at §3.4
- **Isolation boundary** → Agentic Security Specification v1.0 Draft 2, §5 SEC-10 (control: HS HRN-11). — cited at HRN-11
- **Managed Runner Baseline** → Agentic Security Specification v1.0 Draft 2, §6. — cited at HRN-09, HRN-11
- **Metering unit** → Vendor Control Specification v1.0 Draft 2, §4 VC-01. — cited at HRN-12
- **MITRE ATLAS (agentic)** → external source, ATLAS data v2026.09 (15 Sep 2026). — cited at §6.4
- **Model tier** → Vendor Control Specification v1.0 Draft 2, §4 VC-02. — cited at §3.2
- **Model-based gate** → Specification-Driven Design v1.0.3.1, §A2 (mechanism table). — cited at HRN-03
- **Monotone privilege** → Specification-Driven Design v1.0.3.1, §B3.3 PROTO-INV-07 (form: §A3 layer 3). — cited at HRN-04
- **Notice before use** → Responsible AI Standard v1.0, §6.7 RA-14. — cited at §3.5
- **OWASP ASI** → external source, OWASP Top 10 for Agentic Applications 2026 (published 9 Dec 2025). — cited at §6.1
- **OWASP LLM Top 10 2026** → external source, OWASP GenAI LLM Top 10 2026 (published 3 Aug 2026). — cited at §6.1
- **OWASP MCP Top 10** → external source, OWASP Foundation MCP Top 10 (beta project). — cited at HRN-08
- **Prohibited-use screen** → Responsible AI Standard v1.0, §4.1. — cited at §2.1, §3.1
- **Redress route** → Responsible AI Standard v1.0, §6.4 RA-07. — cited at §3.5
- **Responsible AI requirements** → Responsible AI Standard v1.0, §6, §8–§10. — cited at §3.1
- **Responsible AI review** → Responsible AI Standard v1.0, §5. — cited at §2, §3.5
- **Responsible AI tier** → Responsible AI Standard v1.0, §4. — cited at §2, §2.1, §3.1, §7, §8.1
- **Responsible-AI Lead** → Responsible AI Standard v1.0, §3.1. — cited at §2, §3.1, §3.4, §8.1
- **Retention and deletion schedule** → Agentic PRD Standard v3.10.4, S4.5. — cited at Appendix B
- **Review outcome** → Responsible AI Standard v1.0, §5.5. — cited at §3.4, §3.5, §8.1
- **Roles (twelve)** → Agentic Delivery Workflow v1.11, §3. — cited at §2
- **Standards watch** → Agentic PRD Standard v3.10.4, §S4.7. — cited at §6
- **Substitution suite** → Vendor Control Specification v1.0 Draft 2, §4 VC-05. — cited at §10
- **System card** → Responsible AI Standard v1.0, §9 RA-11. — cited at §2
- **Tamper-evidence** → Agentic Security Specification v1.0 Draft 2, §5 SEC-04. — cited at HRN-06
- **Tool-description integrity** → Agentic Security Specification v1.0 Draft 2, §5 SEC-19. — cited at HRN-08
- **Vendor Change Register** → Vendor Control Specification v1.0 Draft 2, §4 VC-05. — cited at §11
- **Vendor Control Owner** → Vendor Control Specification v1.0 Draft 2, §6. — cited at §2
- **Vendor Service Profile** → Vendor Control Specification v1.0 Draft 2, §4 VC-03; §7; Appendix A. — cited at §9
- **Vendor-configured agent** → Vendor Control Specification v1.0 Draft 2, §4 VC-06. — cited at §4
- **W0 packet** → Agentic Delivery Workflow v1.11, W0. — cited at §3.1
