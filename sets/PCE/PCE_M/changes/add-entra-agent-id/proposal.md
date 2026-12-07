# Change: add-entra-agent-id

**Status:** proposed · **Date:** 2026-09-09 · **Proposer:** standard alignment (decision Q13)

## Why
The Agentic PRD Standard v3 requires every new agent to hold its own Microsoft Entra Agent ID with a sponsor and lifecycle rules (§5.3). PCE v1.0 specifies a service principal per agent (ACC-01), the pre-Agent-ID pattern.

## What is changing
- ACC-01 is modified: each agent principal becomes an Entra Agent ID created from a PCE blueprint, with an assigned sponsor and deprovisioning rule.
- A new requirement adds the registry entry per agent.
- No change to the role-capability matrix, scope invariants, or isolation controls; privileges still bounded by SCOPE-INV-01.

## Predicted fix
Agents become governable as first-class principals: sponsor accountability, access-package review at each change gate, conditional access, and deprovisioning when retired.

## Predicted risk
- Migration of existing service principals could leave a stale principal with residual grants — mitigated by the grant-drift job (ACC-05) and an explicit deprovision task.
- Blueprint inheritance could grant a broader scope than SCOPE-INV-01 — mitigated by ISO-TEST and the scope-matrix tests, which must pass before archive (CHG-03).

## Verdict (recorded at next iteration)
_pending_
