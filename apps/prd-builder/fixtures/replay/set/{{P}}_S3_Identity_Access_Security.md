*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* [source: PRD Builder rehearsal fixture]

# Registrar — S3 Identity, Access & Security

**Version:** 1.0 · **Date:** 2026-09-13 · **Standard:** v3.9 §5.3 · **Owner:** AI Security Reviewer · **Hub:** [{{P}}_H_Hub.md]({{P}}_H_Hub.md)
**Provenance:** [PB §x] = Agentic Governance Platform Brief v1.1 (the Registrar's W0 skeleton) · [STD §x] · [WF] · [CRISPAG §x] · [draft] = written to satisfy the standard; to be confirmed by the AI Product Owner (A. Placeholder)

## S3.1 Agent identity
Entra Agent ID `gov-registrar` from a Registrar blueprint; sponsor AI Delivery (v1); conditional access: runner only; registry entry created by the Risk Officer. [PB §4; STD §5.3; draft]
## S3.1a Trust level and sponsor lifecycle
ATF level Junior at creation (acts on instruction with continuous oversight); Senior never contemplated — a governance record is always instructed. Sponsor re-affirms annually; deprovision on replacement. [draft; CRISPAG §5.1.4]
## S3.1b Class 4 write controls
Class 4 by definition (alters production state — the register). Controls: sandboxed service; deny-by-default production writes except the two owned record types and the H0 gate sections; red-team review of the write path at Gate 3; branch protection with a single allow rule for the Registrar's paths. [CRISPAG §4; draft]
## S3.2 Role-capability matrix
| Role | Read | Write | Decide | Notify externally |
|---|---|---|---|---|
| Registrar writer (`gov-registrar`) | Register; H0 gate sections | Register; H0 gate sections (append) | No | No |
| Registrar notifier | Register | Notifications (internal) | No | No |
| Board member (human) | All | Instructs gate records | **Yes** (the gate) | — |
| AI Risk Officer (human) | All | Instructs registry and exception records | **Yes** | — |
| Product owner (human) | Own H0 | — | No | — |
SCOPE-INV-01 no Registrar principal writes outside the register and H0 gate sections; SCOPE-INV-02 no update or delete privilege exists; SCOPE-INV-03 exactly the entitled human instructs each record type. [draft]
## S3.3 Isolation
Per-product record scope; notifications carry one product's records only. [draft]
## S3.4 Threat model
| Threat | Vector | Impact | Controls | OWASP ASI [draft] |
|---|---|---|---|---|
| Spoofed instruction | A forged instructor identity | A false governance record | Entra identity on every instruction; signature | ASI03 |
| Rewritten payload | A component "normalizes" | Record ≠ instruction | VERB-TEST; no model in the write path | ASI09 |
| Silent extension | Scheduled logic extends an exception | Governance state changed without a human | NODECIDE-INV; no tool path | ASI02 |
| Overwrite | Update path | History lost | Append-only store; SCOPE-INV-02 | ASI02 |
| Notification as advice | Phrasing model adds a recommendation | Automation bias in the Board | Facts-only judge; typed fallback | ASI09 |

[draft — PB §4]
## S3.5 Audit and logging
Every write ledgered with instruction id, instructor, trace id; the diff receipt stored; notifications ledgered. Logging level: full, since every record is small and none confidential. [draft]
## S3.6 Application security
Secrets in the runner's store; no interactive login; the write credential scoped to the owned paths only. [draft]

## S3.7 Control state, isolation boundary and adversarial evidence

Not stated in the source for this release. The service's read roots, write roots, egress allowlist and the processes that run outside the boundary are open for the Harness Engineer and the AI Security Reviewer to declare. No control state table and no adversarial-evidence run is recorded in this document. [draft; STD S3.7; not stated in source]
