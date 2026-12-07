*Generated from `concordance.yaml` 2.3 (2026-11-29). Terms owned by another document are cited, not redefined. Do not edit by hand.*

**Document:** Agentic Security Specification v1.0 Draft 2 (2026-11-03; RAI-40..RAI-44)

**Terms owned by this document**

- **Adaptive injection evaluation** (§5 SEC-14; §7) — A static five-family injection corpus plus an automated adaptive attacker; static attack success rate, adaptive attack success rate and utility reported for defended and undefended configurations, on action-open and precisely-specified task variants.
- **Agent bill of materials** (§5 SEC-16) *(also: AgBOM)* — The per-run CycloneDX (OWASP ACS profile) inventory of model pins, runtime version, settings and hook hashes, dependencies, MCP servers and tool-description hashes, referenced by hash from the run ledger.
- **Control state** (§3) *(also: specified / implemented / demonstrated)* — The evidence state of a security control: specified (artefact does not exist), implemented (artefact exists, not exercised against the threat), demonstrated (a passing test naming the threat, with a run id, at W6), optionally retired; STD H14 and S3.7 and SDD B5 carry it as a column.
- **Instruction authenticity** (§5 SEC-01) — JWS over a JCS-canonical payload with keys bound to Entra identities, or an Entra-issued OAuth 2.0 access token validated at the route; identity or role asserted in the body is never accepted.
- **Isolation boundary** (§5 SEC-10 (control: HS HRN-11)) — The declared read roots, write roots, egress allowlist and the processes outside the boundary, enforced by OS or hypervisor primitives, tiered by DAS position; not to be called containment.
- **Managed Runner Baseline** (§6) *(also: MRB-1)* — The versioned managed-settings payload every unattended Claude Code runner loads (permission mode, lock keys, sandbox block, telemetry), verified at preflight, with its hash recorded in the AgBOM.
- **Prompt fence** (§5 SEC-13) *(also: datamarking)* — Per-run nonce fencing plus datamarking of untrusted regions of a prompt; truncation of a fenced region is an anomaly, never silent.
- **Tamper-evidence** (§5 SEC-04) — Hash-chained records with a verifier and an off-host anchor; append-only enforced by writer code alone or by repository configuration alone does not qualify.
- **Tool-description integrity** (§5 SEC-19) — Pinning of MCP server version and the hash of its tool-description set in the AgBOM; a changed description fails preflight; descriptions are rendered to the reviewer at Gate 2.

**Terms owned elsewhere and cited here** — the owning document defines them:

- **Adversarial boundary suite** → Agentic PRD Standard v3.10.4, S2.2. — cited at §7
- **Agent class** → CRISP-AG v3.0 Draft 6, §4 (Draft 4 qualifier). — cited at §1
- **Agent Control Standard** → external source, OWASP ACS specification v0.1.0 (release v0.1.3, 9 Sep 2026). — cited at SEC-16
- **Agent identity record** → CRISP-AG v3.0 Draft 6, §5.5. — cited at SEC-12, SEC-17
- **Approved AI Service Register** → Vendor Control Specification v1.0 Draft 2, §4 VC-04; §5. — cited at SEC-23
- **Containment** → CRISP-AG v3.0 Draft 6, §5.5 (AIR field). — cited at SEC-12, §7.4
- **Content-harm taxonomy** → Responsible AI Standard v1.0, §6.5 RA-08. — cited at §7.9, §9.4, B.6
- **CSA Agentic Trust Framework** → external source, CSA ATF open specification v0.9.1 (public-review draft, 3 Apr 2026). — cited at SEC-12
- **DAS position** → CRISP-AG v3.0 Draft 6, §5.1. — cited at §4
- **DAS–ATF crosswalk** → CRISP-AG v3.0 Draft 6, §5.1.4. — cited at SEC-12
- **Demotion** → CRISP-AG v3.0 Draft 6, §5.1.3. — cited at SEC-12
- **Failure mode (of a mechanism)** → Specification-Driven Design v1.0.3.1, §A2 (mechanism table). — cited at SEC-09
- **Foreseeable misuse** → Responsible AI Standard v1.0, §6.6 RA-09. — cited at §7.9, §9.4
- **Harness manifest** → Enterprise Agentic AI Harness Specification v1.2.1, §4 (HRN-09). — cited at SEC-16, §6.2
- **HRN controls** → Enterprise Agentic AI Harness Specification v1.2.1, §4. — cited at §5
- **MITRE ATLAS (agentic)** → external source, ATLAS data v2026.09 (15 Sep 2026). — cited at §4
- **Model-based gate** → Specification-Driven Design v1.0.3.1, §A2 (mechanism table). — cited at §4.4
- **Monotone privilege** → Specification-Driven Design v1.0.3.1, §B3.3 PROTO-INV-07 (form: §A3 layer 3). — cited at SEC-10
- **OWASP ASI** → external source, OWASP Top 10 for Agentic Applications 2026 (published 9 Dec 2025). — cited at §4
- **OWASP LLM Top 10 2026** → external source, OWASP GenAI LLM Top 10 2026 (published 3 Aug 2026). — cited at §4
- **OWASP MCP Top 10** → external source, OWASP Foundation MCP Top 10 (beta project). — cited at SEC-19, SEC-23
- **Redress route** → Responsible AI Standard v1.0, §6.4 RA-07. — cited at §9.4
- **Responsible AI record** → Agentic PRD Standard v3.10.4, H0; S7. — cited at §7.9
- **Responsible AI review** → Responsible AI Standard v1.0, §5. — cited at §2.2, §9.4
- **Responsible AI tier** → Responsible AI Standard v1.0, §4. — cited at §2.2, §7.9
- **Responsible-AI Lead** → Responsible AI Standard v1.0, §3.1. — cited at §9.4
- **Retention and deletion schedule** → Agentic PRD Standard v3.10.4, S4.5. — cited at SEC-04
- **Standing governance invariant** → CRISP-AG v3.0 Draft 6, §6.3. — cited at §5
- **Unattended run** → Enterprise Agentic AI Harness Specification v1.2.1, §1, HRN-04. — cited at §6
