# Change: h6-interface

**Status:** approved; applied on branch `feat/h6-interface-tooling` (`skills/assembler/` and `kit/`: scripts/gates.py; templates/HUB_TEMPLATE.md, M_README_TEMPLATE.md, S6_TEMPLATE.md; stages/01_w0.md, 02_w1.md, 03_w2.md, 04_w3.md; SKILL.md; tests/test_gates_adversarial.py) · **Date:** 2026-11-30 · **Decided by:** the AI Product Owner (David Reed), 2026-11-30 ("Approved. Continue.")

## Why
Agentic PRD Standard v3.10.4 (accepted 2026-11-29, mirrored in agentic-prd-showcase #83) adds a conditional H6 Interface part (IFX-01 to IFX-05). The Assembler does not yet produce it: H0 has no interface applicability declaration, H6 has no Interface part, and M has no `specs/ui/spec.md`. Until this change lands, SKILL.md and `01_w0.md` say so in one "does not yet produce" sentence.

The purpose is the design record's: a first build close enough to a production experience that the Business Owner can steer the interface as well as the function, earlier [SRC standards/records/Agentic_PRD_Standard_H6_Interface_Design_v0.1.md §1]. The PCE UX spike (2026-11-27) built PCE from the same M three ways. A blind review scored M as it is at 22/50, and M plus a UI spec derived only from PCE's H5/H6 at 40/50. The UI spec is what produced the right per-role workflow, such as the analyst's exception queue and the release flow [SRC spike DESIGN_EVAL_3WAY.md].

## What is changing
- **W0 (`01_w0.md`):** drafts the H0 interface applicability declaration (customer-facing, internal or not applicable) from the source or answers, tagged `[draft]`. It is a classification, so a person confirms it.
- **W1 (`02_w1.md`):** when the declaration is not "not applicable", writes H6 Interface (items 1–8) from H5, H6, H8, H9 and the answers. Every line is tagged; what the material does not support is `[draft]` or `[open]`. H6 Interface comes after H8 in the write order, everywhere the order is stated.
- **W2 (`03_w2.md`):** implements H6 Interface's disclosure item in S1.7.
- **W3 (`04_w3.md`):** generates `specs/ui/spec.md` from H6 Interface (IFX-03). S6.3 states that BLO-review changes are deltas against H6 Interface (IFX-04).
- **Gate (`gates.py`, kit and skill copies identical):** one blocking finding, "H0 declares an interface; H6 Interface is missing". There are three advisories, reported in a new `advisories` list on the sections gate. They never affect its pass, even under `--strict`, and no tenth gate is added:
  - no declaration;
  - "not applicable" with an H6 Interface heading;
  - a declared interface with no M `specs/ui/spec.md`.
- **Templates (skill and kit copies identical):** the HUB template gains the H0 declaration line and a commented H6 Interface scaffold. The M README template gains the IFX-03 mapping row and a short UI spec skeleton. The S6 template gains the IFX-04 line.
- **Removed:** B1's "does not yet produce" sentence in SKILL.md and `01_w0.md`.

## Not changed
- The sufficiency rubric and `sufficiency.py` (interview question 8 is a separate change, D8).
- PRD Studio and PRD Builder app code, and `workflow/workflow.yaml`.
- The stale second skill copy under `sets/Assembler/skills/` (known gap T11).
- The playbook v1.3 (an open item).
- Existing sets (PCE, Assembler, Registrar) get no declaration in this change. Each gets one at its next revision, with its own owner (design §7). That includes the Assembler's own H0 declaration: PRD Studio and PRD Builder arguably make it "internal".

## Predicted fix
- A new run's hub carries an H0 declaration and, where one applies, an H6 Interface part. Its M carries `specs/ui/spec.md`.
- A coding agent building from M gets per-role screens, tasks and decision evidence, not only the firm's brand rules.
- On the spike's evidence the first build moves toward B-level workflow fit. That is an inference from one product and one AI reviewer, not a measured result [inference].

## Predicted risk
- **Advisory noise:** the three existing sets show the "no declaration" advisory on every gate run until their next revision. It is non-blocking by design, and becomes blocking at the edition after next.
- **W1 inventing screens:** the material may not support a screen list. This is held off by the tagging rule (`[draft]`/`[open]`, never invented) and by the human confirmation of W0's declaration.
- **Advisories not visible in the apps:** the app screens read `findings`, so advisories appear only in the CLI output and the JSON report.
- **Page cap:** H6 Interface counts toward the fifteen-page hub cap (§3.2). Per-screen detail goes to `specs/ui/spec.md` to keep the hub part short.

## Verdict (recorded at next iteration)
_pending_
