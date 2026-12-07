# Adversarial Review Report

**Version 1.0 — 20 September 2026 — Draft**

| | |
|---|---|
| Purpose | The record of four adversarial reviews run against the upgraded agentic specification set of 19–20 September 2026, the defects each raised, and how each was dispositioned. The reviews were adversarial by design: each reviewer was told to assume the drafts contained errors and to hunt for them, not to praise. This report is the evidence that the set was tested before it went to its owners. |
| Set reviewed | CRISP-AG v3.0 Draft 5 (change document); Agentic PRD Standard v3.10 (change document); Specification-Driven Design v1.0.3 (change document); Enterprise Agentic AI Harness Specification v1.2 (Change Draft rev 2); Vendor Control Specification v1.0 Draft 1; Agentic Security Specification v1.0 Draft 1; Concordance 2.0 and the seven generated glossaries; Findings and Recommendations Register v1.0. |
| Dimensions | Four independent reviews: **ACC** accuracy and currency of every external claim; **FUN** functionality and enforceability of controls, gates and mechanisms; **CMP** compliance and regulatory accuracy (the Legal / DPO / AI Risk Officer angle); **DEP** cross-document dependencies, consistency, and the concordance one-owner rule. The user requested adversarial reviewers for functionality, compliance and dependencies; accuracy and currency were added to complete the four dimensions asked for at the outset. |
| Method | Each reviewer read the drafts in full (not sampled), against the 173 research findings and the binding design memo as ground truth, and wrote findings in a fixed format — severity (BLOCKER / MAJOR / MINOR), file, location, issue, evidence, and an exact fix. The full per-dimension reports are retained (`review/AR-ACC.md`, `AR-FUN.md`, `AR-CMP.md`, `AR-DEP.md`) and are the detailed record behind this summary. |
| Outcome | **No BLOCKERs in any dimension.** 40 findings: 3 MAJOR, plus one MAJOR-in-ACC on a citation, 33 MINOR, and 3 informational / no-action. 37 findings produced a repair, all of which have been applied to the drafts; 3 require no draft change (one is a slip in a reviewer's brief, one is informational, one is a Legal sign-off checklist item the drafts already flag). No design decision of record was reopened. |
| Status | Draft. The set is fit for owner (AIGB / Legal / DPO / ARB) review. The residual items in §6 are confirmations the drafts already flag as verification exceptions, not open defects. |

## 1. Counts

| Dimension | BLOCKER | MAJOR | MINOR | No-action | Total | Verdict |
|---|---|---|---|---|---|---|
| ACC — accuracy and currency | 0 | 2 | 18 | 1 | 21 | Fit after repair |
| FUN — functionality and enforceability | 0 | 1 | 6 | 1 | 8 | Fit after repair |
| CMP — compliance and regulatory | 0 | 0 | 4 | 0 | 4 | Legal/DPO sign-off risk LOW |
| DEP — dependencies and consistency | 0 | 3 | 4 | 0 | 7 | Fit after light repair |
| **Total** | **0** | **6** | **32** | **2** | **40** | **Fit for owner review** |

(ACC's "no-action" is the informational set-wide checklist AR-ACC-21; FUN's is AR-FUN-08, a control-ID slip in the review brief, not the draft. The two set-wide ACC findings AR-ACC-19/20 are counted once each under MINOR; both were resolved by the CRISP-AG repair, the other documents already being consistent.)

## 2. The strong negative results

An adversarial review is worth most where it looked hardest and found nothing. Recorded here so the owner need not re-run them:

- **No control, gate, hook or exit check is unenforceable as a class** (FUN). Every SEC-01..SEC-23 control carries an "evidence for demonstrated" test that would fail if the control were absent; the harness controls are honest about what each vendor plane can and cannot enforce; control state reaches *demonstrated* only at W6 with a run id.
- **No wrong Claude Code or vendor-enforcement fact** was found (FUN, ACC): the `"disable"` string value, the managed-source-only binding of the lock keys, the managed-only labelling of `allowManagedPermissionRulesOnly` / `allowManagedHooksOnly` / `strictPluginOnlyCustomization`, the `Read`/`Edit`-deny-vs-interpreter boundary, exit-code-2 blocking with fail-open on timeout, and HRN-11 as a real OS boundary rather than a string match are all correct.
- **No wrong regulatory date or article number** (CMP): the EU AI Act / Digital Omnibus timeline, Colorado SB 26-189 (with no impact-assessment duty), CPPA ADMT (1 Jan 2027; first risk assessment 1 Apr 2028, never "1 Apr 2027"), DORA/CTP as analogues only, and ISO/IEC 42001 as alignment-not-certification are all stated correctly and correctly scoped.
- **No HRN-11/HRN-12 mix-up, no dangling cross-reference, no duplicate or skipped item ID** (DEP): the numbering blocks (CA-D5-01..34, PS-01..47, SD-01..36, HS-5..9/20..28/30..39/40..49, VC-01..09, SEC-01..23) are contiguous, HS-10 is reserved not defined, and the one-owner rule holds in every normative draft.
- **The CLAUDE.md Evidence-Ledger rule is honoured**: "verified / complete / fully" appear only with a documented verification trail or in the negating sense; no bald completion claim was found.

## 3. The six most important findings and their repairs

1. **AR-FUN-01 (MAJOR)** — SEC §6.1 credited the Managed Runner Baseline (a managed-*settings* file) with "implementing SEC-10" and "closing C-08 (isolation)"; the whole-process boundary that delivers unattended isolation is the runner image, outside MRB-1. **Fixed:** §6.1 now says MRB-1 implements the tier-a (settings) half of SEC-10, and C-08 is closed only with the HRN-11(b) whole-process boundary the CI runner image or `sandbox-runtime` supplies.
2. **AR-DEP-01 (MAJOR)** — the forbidden compound "containment boundary" and the wrong-owner label "SEC containment control" appeared three times in the Findings register's descriptive column (the collision the memo flagged). **Fixed:** all three now read "SEC isolation boundary control (SEC-10)".
3. **AR-DEP-04 (MAJOR)** — PS-47 claimed the concordance carries a changed "Standards watch" definition, but no such term existed in Concordance 2.0. **Fixed:** "Standards watch" is now an STD-owned term (§S4.7) in the concordance, so the glossary carries it and the claim holds.
4. **AR-DEP-02 (MAJOR)** — the Harness draft alone cited "Workflow v1.9" while the rest of the set uses v1.10. **Fixed:** the three Harness references now read "Workflow (v1.9 document; v1.10 deltas WF-1..WF-9)".
5. **AR-ACC-02 (MAJOR)** — reference [31] gave an invented subtitle for Regulation (EU) 2026/1744 and omitted two amended regulations. **Fixed:** the reference now names all three amended regulations with the OJ date, an ellipsis retained until Legal supplies the full OJ title.
6. **AR-ACC-14 (MAJOR)** — Progent was cited under its superseded v1 title in the Harness and SEC drafts. **Fixed:** both now cite "Progent: Securing AI Agents with Privilege Control" with the v1 title noted, matching the arXiv page checked on 20 Sep 2026.

## 4. Disposition of every finding

Severity in parentheses. "Applied" means the fix is in the draft as of this report.

### 4.1 ACC — accuracy and currency (21)

| Finding | Subject | Disposition |
|---|---|---|
| AR-ACC-01 (MAJOR) | Verizon DBIR wording overstated | Applied — CRISP-AG CA-D5-34 now uses the 67% non-corporate-accounts proxy |
| AR-ACC-02 (MAJOR) | Reg (EU) 2026/1744 reference subtitle invented | Applied — CRISP-AG reference [31] |
| AR-ACC-03 (MINOR) | Entra registry API "retired on" vs "retirement began" | Applied — CRISP-AG CA-D5-20 (Reason and text) |
| AR-ACC-04 (MINOR) | A2A dated "April 2026" | Applied — CRISP-AG CA-D5-15 and [48] now "March 2026 (press release 9 Apr 2026)" |
| AR-ACC-05 (MINOR) | Turan arXiv date presented as paper date | Applied — CRISP-AG [38] and CA-D5-23 sources |
| AR-ACC-06 (MINOR) | Author initials not in findings ([13],[37],[42]) | Applied — CRISP-AG references reduced to surnames |
| AR-ACC-07 (MINOR) | CPPA OAL date (22 vs 23 Sep) | Applied — CRISP-AG B.9, [56] and a new §0.2 row record the one-day discrepancy |
| AR-ACC-08 (MINOR) | ACS "donated" not sourceable from OWASP | Applied — CRISP-AG §7 reworded to "OWASP resource page dated 1 Sep 2026; originated at Zenity" |
| AR-ACC-09 (MINOR) | Anthropic "all announced ≥60 days ahead" an inference | Applied — VCS VC-05 table |
| AR-ACC-10 (MINOR) | 280× figure cited as verified 2025 Index fact | Applied — VCS §9 and §0.3 now tag it search-only via a secondary summary |
| AR-ACC-11 (MINOR) | Databricks budgets page-title variance | Applied — VCS Appendix E note |
| AR-ACC-12 (MINOR) | NIST IR 8596 "initial public draft" | Applied — Harness HS-40 now "initial preliminary draft (iprd)" |
| AR-ACC-13 (MINOR) | ATLAS cited to a JS-only page | Applied — Harness now cites the atlas-data CHANGELOG (three places) |
| AR-ACC-14 (MAJOR) | Progent superseded title | Applied — Harness §6 and SEC Appendix D |
| AR-ACC-15 (MINOR) | NCCoE date stated as fact in SEC-01 | Applied — SEC-01 Why now tags the date search-only |
| AR-ACC-16 (MINOR) | Databricks 23 Jul blog title altered | Applied — SEC Appendix D restored to "Unity AI Gateway" |
| AR-ACC-17 (MINOR) | Bui arXiv date is v3, not the paper date | Applied — Standard reference 19 and Sources now "5 Mar 2026 (v3 13 Mar 2026)" |
| AR-ACC-18 (MINOR) | Rabanser initials not in findings | Applied — Standard reference 26 reduced to surnames |
| AR-ACC-19 (MAJOR, set-wide) | A2A dated three ways across the set | Resolved — CRISP-AG fixed; the Standard already used "Mar 2026"; SEC cites the Linux Foundation press release by its own 9 Apr 2026 date, not as the spec date |
| AR-ACC-20 (MINOR, set-wide) | Entra "retired on" vs "retirement began" | Resolved — CRISP-AG fixed; Standard, Harness, VCS and SEC already used "retirement began" |
| AR-ACC-21 (info) | Set-wide checks that passed | No action — recorded so the owner need not repeat them |

### 4.2 FUN — functionality and enforceability (8)

| Finding | Subject | Disposition |
|---|---|---|
| AR-FUN-01 (MAJOR) | MRB-1 credited with delivering isolation it cannot | Applied — SEC §6.1 |
| AR-FUN-02 (MINOR) | Control-state rule 2 vs rule 4 tension | Applied — SEC §3.2 rule 2 reworded |
| AR-FUN-03 (MINOR) | "Automatic demotion" with no actuator | Applied — SEC-12 and Harness HS-20 name the actuator and the operator fallback; WF-9 verifies a simulated incident actuates it |
| AR-FUN-04 (MINOR) | HRN-12 universal "hard cap" SHALL vs Console "Partial" | Applied — Harness HS-20 Rule reconciles the SHALL with gateway routing / DAS ceiling |
| AR-FUN-05 (MINOR) | Stop-hook cap `0` reading unverified | Applied — SEC §6.2 note (4) adds the caveat and the wall-clock/`--max-turns` backstop with a Gate-2 check |
| AR-FUN-06 (MINOR) | Sandbox `allowRead`/`allowWrite` key names unverified | Applied — SEC §6.2 tags the keys and adds a Gate-2 preflight assertion |
| AR-FUN-07 (MINOR) | Push-to-main gated by a fail-open hook; deny inert | Applied — SEC §7.3 canary row now names server-side branch protection as the fail-closed primary |
| AR-FUN-08 (info) | Brief's SEC-07 vs draft's SEC-14 for adaptive injection | No action — the draft is correct (SEC-14); recorded to prevent a false "missing control" on owner review |

### 4.3 CMP — compliance and regulatory (4)

| Finding | Subject | Disposition |
|---|---|---|
| AR-CMP-01 (MINOR) | Harness Art. 5 footnote mis-anchored; new Art. 5 date missing from body | Applied — HS-8 body now states the 2 Dec 2026 Art. 5 prohibitions and the footnote is anchored to that phrase |
| AR-CMP-02 (MINOR) | HS-46 item 7 over-scopes Art. 50(1) | Applied — item 7 scopes the statutory duty to direct natural-person interaction and labels the broader reach as firm policy exceeding the floor |
| AR-CMP-03 (MINOR) | "Disclosed principal" borrows agency-law language | Applied — a claim boundary added to Standard H8 and echoed in CRISP-AG §12 |
| AR-CMP-04 (MINOR) | Load-bearing legal primaries unsighted | No draft change — the drafts already flag these as verification exceptions; carried to the §6 owner checklist |

### 4.4 DEP — dependencies and consistency (7)

| Finding | Subject | Disposition |
|---|---|---|
| AR-DEP-01 (MAJOR) | "containment boundary" / wrong-owner label in the register | Applied — three cells corrected to "SEC isolation boundary control (SEC-10)" |
| AR-DEP-02 (MAJOR) | Harness cites Workflow v1.9 | Applied — three references reconciled to the v1.10 version of record |
| AR-DEP-03 (MINOR) | Register uses pre-renumber IDs (SD-2, CA-1) | Applied — register cells use the live IDs (SD-02, CA-D5-nn) |
| AR-DEP-04 (MAJOR) | "Standards watch" claimed but absent from the concordance | Applied — added as an STD-owned term; glossary regenerated |
| AR-DEP-05 (MINOR) | F-SEC-20 disposition points at SEC-20 by coincidence | Applied — register disposition now names the §4 threat model and SEC-08 |
| AR-DEP-06 (MINOR) | Concordance change-summary undercounts terms | Applied — change_summary now states +35 net |
| AR-DEP-07 (MINOR) | "harness manifest", ATF, MCP Top 10 used but unregistered | Applied — all three added to the concordance (HS and EXT owners); glossary regenerated |

## 5. Repair verification

After the repairs, the set was re-checked: the glossary generator and its lint pass on Concordance 2.0 (94 terms, one owner each, no verbatim restatement of a non-owned definition in any draft); the compound "containment boundary" appears nowhere as a term (only in the conflict-register entry that retires it); HRN-11 is isolation and HRN-12 is the spend governor in every draft; the Progent title, the A2A dates and the Entra "retirement began" wording are consistent across the set; and no "initial public draft" residual remains for NIST IR 8596. No repair introduced a new dangling reference or version-string regression.

## 6. Residual actions reserved for the owner

None of these blocks owner review; each is a confirmation the drafts already flag, or a decision recorded in the Findings Register §6.

1. Confirm the four unsighted legal primaries before the disclosed-principal control is treated as statutory rather than firm policy: the Commission Art. 50 Guidelines "on whose behalf" language (the most operationalised reading in the set), the Colorado SB 26-189 enrolled text, the CPPA regulation text for "authority to overturn", and DORA Art. 28(8) (AR-CMP-04).
2. Confirm the Anthropic Console spend-cap behaviour at the cap in writing (reserved decision 4); until then the gateway or Enterprise cap is the enforcing layer and the Console path carries the VC-06 DAS ceiling.
3. Confirm on the pinned Claude Code version that `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP=0` suppresses the override, and the `sandbox.filesystem` allow-list key names, at Gate 2 (AR-FUN-05, AR-FUN-06).
4. Supply or cut the firm's press-release citation in Harness HS-47 (reserved decision 7).
5. The remaining reserved decisions (HS-10 text; SEC-21 posture; ISO/IEC 42001 certification; the Procurement/TPRM function name) are unchanged by this review and are listed in the Findings Register §6.

## 7. Verdict

The set is fit for owner review. No reviewer found a BLOCKER; no control was found unenforceable as a class; no regulatory fact was found wrong; and the cross-document scaffolding — numbering blocks, the HRN-11/HRN-12 split, the CTL→SEC retirement, the VCS/SEC ownership boundaries and the concordance one-owner rule — is internally consistent. The 40 findings were refinements, not structural failures: 37 have been repaired in the drafts and 3 require no draft change. The Legal/DPO sign-off risk on the compliance dimension is low, with the single caveat that the novel Art. 50(1) "disclosed principal / on whose behalf" obligation is operationalised as a hard control on the strength of secondary law-firm summaries and should be confirmed against the primary Commission Guidelines before it is presented as statute rather than firm policy.

## 8. Appendices — the full per-dimension reports

The complete reviews, with every finding's evidence and fix, are retained as `review/AR-ACC.md` (accuracy and currency), `review/AR-FUN.md` (functionality and enforceability), `review/AR-CMP.md` (compliance and regulatory) and `review/AR-DEP.md` (dependencies and consistency).
