*Generated from `concordance.yaml` 2.3 (2026-11-29). Terms owned by another document are cited, not redefined. Do not edit by hand.*

**Document:** Specification-Driven Design for Agentic Systems v1.0.3.1 (2026-11-03; RAI-50..RAI-56; v1.0.4 is reserved for VCS Change Set B)

**Terms owned by this document**

- **Binding** (§A4 Principle 11) — The provider, surface, region or Geo and gateway on which a contract clause was verified; pinned with the model identifier and prompt version on every decision; a change of binding is a change-gate event.
- **Eleven principles** (§A4) *(also: Ten principles — retired in SDD v1.0.3)* — The method's eleven design principles, cited in a product's H7 and not restated; v1.0.3 added Principle 11 (Pin the binding). "Ten principles" is the retired name, as SDD's own terms table records.
- **Enforce versus guide** (§A2) *(also: enforcement-mechanism class)* — The distinction between requirements carried by mechanisms that can refuse (gate, type, permission, protocol, test) and those that cannot (monitor, process, prompt-only); v1.0.3 adds the model-based gate, which refuses probabilistically.
- **Failure mode (of a mechanism)** (§A2 (mechanism table)) *(also: conditionally enforced)* — Whether an enforcing mechanism fails closed or open under a documented condition — for example, a pre-tool hook that times out does not block; a requirement whose only mechanism is conditionally enforced needs a fail-closed backstop.
- **Four layers** (§A3) *(also: SDD form)* — Intent and stakeholder specification; agent behavioral contracts (PRE, POST, INVARIANT, PROHIBIT, RESOURCE, CONSISTENCY, ESCALATION, RECOVERY); orchestration protocol invariants; compliance and governance — plus traceability with control state.
- **Governing invariant** (§A3) — A boundary a product exists to hold, enforced by mechanisms that can refuse; stated with its source and its subtle violations.
- **Model-based gate** (§A2 (mechanism table)) *(also: classifier gate)* — A classifier, judge or prompt/agent hook that can refuse probabilistically; guidance-plus, never the sole control on an irreversible action.
- **Monotone privilege** (§B3.3 PROTO-INV-07 (form: §A3 layer 3)) *(also: monotonic confinement)* — Within a case, the effective tool and argument space of an agent may be narrowed by the orchestrator at any time and widened only by a human action recorded in the audit store; no agent output can widen it.

**Terms owned elsewhere and cited here** — the owning document defines them:

- **Adaptive injection evaluation** → Agentic Security Specification v1.0 Draft 2, §5 SEC-14; §7. — cited at A7
- **Affected non-user** → Responsible AI Standard v1.0, §6.1 RA-01. — cited at A6, B1.5
- **Automated-decision rights** → Responsible AI Standard v1.0, §6.7 RA-13. — cited at A6
- **Cohen's κ** → external source, statistics. — cited at A7
- **Content marking** → Agentic PRD Standard v3.10.4, S1.7. — cited at B4.6
- **Content-harm taxonomy** → Responsible AI Standard v1.0, §6.5 RA-08. — cited at B4.4
- **Control state** → Agentic Security Specification v1.0 Draft 2, §3. — cited at A3, B5
- **Fairness sub-suite** → Responsible AI Standard v1.0, §6.2 RA-03. — cited at A7
- **Foreseeable misuse** → Responsible AI Standard v1.0, §6.6 RA-09. — cited at B4.4
- **Human of record** → Agentic PRD Standard v3.10.4, H8. — cited at terms table
- **Isolation boundary** → Agentic Security Specification v1.0 Draft 2, §5 SEC-10 (control: HS HRN-11). — cited at A3
- **Model tier** → Vendor Control Specification v1.0 Draft 2, §4 VC-02. — cited at B2
- **Notice before use** → Responsible AI Standard v1.0, §6.7 RA-14. — cited at A6
- **OWASP LLM Top 10 2026** → external source, OWASP GenAI LLM Top 10 2026 (published 3 Aug 2026). — cited at ref 37
- **pass@k / pass^k** → Agentic PRD Standard v3.10.4, S2.3. — cited at A7
- **Redress route** → Responsible AI Standard v1.0, §6.4 RA-07. — cited at B1.5, B4.10
- **Responsible AI record** → Agentic PRD Standard v3.10.4, H0; S7. — cited at C3.8
- **Responsible AI requirements** → Responsible AI Standard v1.0, §6, §8–§10. — cited at A6
- **Responsible AI review** → Responsible AI Standard v1.0, §5. — cited at C3.8
- **Responsible AI tier** → Responsible AI Standard v1.0, §4. — cited at A6, B4.10
- **Retention and deletion schedule** → Agentic PRD Standard v3.10.4, S4.5. — cited at DP-07
- **Review outcome** → Responsible AI Standard v1.0, §5.5. — cited at B4.10
- **Spend governor** → Enterprise Agentic AI Harness Specification v1.2.1, HRN-12. — cited at A2
- **Substitution suite** → Vendor Control Specification v1.0 Draft 2, §4 VC-05. — cited at CHG-05
- **System card** → Responsible AI Standard v1.0, §9 RA-11. — cited at C3.8
- **Task validity audit** → Agentic PRD Standard v3.10.4, S2.1. — cited at A7
- **Vendor Change Register** → Vendor Control Specification v1.0 Draft 2, §4 VC-05. — cited at CHG-05
- **Vendor Service Profile** → Vendor Control Specification v1.0 Draft 2, §4 VC-03; §7; Appendix A. — cited at DP-04
