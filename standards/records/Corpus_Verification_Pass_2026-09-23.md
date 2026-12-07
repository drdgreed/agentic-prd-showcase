# Corpus verification pass — 2026-09-23

Run after the delivery of Harness Specification v1.2 completed the set of four current governing drafts
(Standard v3.10, CRISP-AG v3.0 Draft 5, SDD v1.0.3, Harness v1.2) alongside the two Draft 1 specifications
(VCS, SEC), and after Standard v3.10, Workflow v1.10 and concordance 2.0 were landed in the governed
repository.

## What was checked

1. **Concordance integrity.** `lint_concordance.py` against `concordance.yaml` 2.0 alone, and against all
   seven documents' Markdown.
2. **Glossary reproducibility.** All seven glossaries regenerated from the register with
   `generate_glossary.py`.
3. **Workflow regeneration.** `generate.py` against `workflow.yaml` 1.10, diffed against the landed document.
4. **Stale-edition sweep.** Every document scanned for references to superseded editions — Standard
   v3.6–v3.9, Harness v1.1 and "ten controls", "Roles (ten)", CRISP-AG Draft 3 and Draft 4, SDD v1.0.2,
   Workflow v1.8/v1.9, concordance 1.0, OWASP LLM Top 10 2025 — and every hit read in place to separate a
   defect from a legitimate historical reference or change-log row.
5. **Version blocks and front matter** of all seven documents.
6. **Delivered-file integrity** of the Harness v1.2 `.docx`.

## Result: clean

| Check | Result |
|---|---|
| Concordance lint, register only | OK — no term with two owners, no empty definition, no unknown owner code |
| Concordance lint, all seven documents | OK — no document defines a term it does not own |
| Glossary regeneration, all seven | Byte-identical to the checked-in files (STD 87, WF 38, CRISPAG 44, SDD 30, HS 50, VCS 33, SEC 39 lines) |
| Workflow v1.10 regeneration from `workflow.yaml` 1.10 | Byte-identical (11,368 words) |
| Standard v3.10 stale-edition sweep | Clean — the five hits are change-log rows and the cited CRISP-AG "Draft 4 qualifier" |
| CRISP-AG Draft 5 sweep | Clean — Draft 3/4 hits are its own change history; OWASP "2025: LLMxx" hits are the deliberate cross-edition annotation |
| SDD v1.0.3 sweep | Clean — the three v1.0.2 hits are historical |
| Version blocks | All seven carry their current edition |

## Findings

**F-1 — Workflow v1.10 carries v1.9 front matter. High. Open.**
`workflow_body_template.md`, from which the document is generated, was not updated when `workflow.yaml` went
to 1.10. The generated §2 and §5 are correct v1.10; the prose around them is not. Affected lines in
`Agentic_Delivery_Workflow_v1.10.md`: L3 version block (**"v1.9 — review draft"**, dated 2026-09-13); L6
Home line (Standard v3.6, Harness v1.1); L48 §1.3 ("Agentic PRD Standard v3.9"); L50 §1.3 ("Harness
Specification v1.1 — the ten mandatory controls HRN-01 to HRN-10"); L586 the Mermaid node
`HS[Harness Specification v1.1]`; L719 footer ("v1.9 … 2026-09-13"). The v1.10 change-log row, the roles
table (Roles (eleven)) and Appendix G are correct, so the document contradicts itself on its own face.
*Fix:* edit `workflow_body_template.md` — never the generated sections — regenerate, rebuild the `.docx`.

**F-2 — Workflow conflicts 7 and 8 record remediation that Harness v1.2 has delivered. Medium. Open.**
Conflict 7 ("Harness Specification v1.1 to correct §6.3") and conflict 8 ("Harness Specification v1.1 to
update" for the OWASP edition) both name a trigger that HS-8 and HS-30 discharged in v1.2. Both should move
to resolved, citing v1.2 §6.3 and §6.1.

**F-3 — Harness v1.2 §2 still cites OWASP LLM Top 10 (2025). Medium. Open.**
The AI Security Reviewer role in §2 reads "applies OWASP LLM Top 10 (2025)" and links the undated
`genai.owasp.org/llm-top-10/`, while §6.1 is now the 2026 edition and the two other stray 2025 tags (HRN-04,
HRN-05) were updated with a parenthetical 2025 number. This one was missed by that pass.

**F-4 — VCS and SEC Draft 1 cite the editions current on 19 September. Medium. Expected; schedule.**
Both drafts' source lists name CRISP-AG Draft 3 + the Draft 4 change, Harness v1.1 and the *v1.2 Change Draft
rev. 1*, Standard v3.9, SDD v1.0.2 and Workflow v1.9. All six now have later editions, and the Harness was
delivered from change-draft revision 2, not revision 1. This is correct for documents dated 19 September and
becomes a defect if they are reissued without a currency pass. *Fix at their next revision, not now.*

**F-5 — Four documents have no glossary section. Low. Open.**
`glossary_CRISPAG.md`, `glossary_SDD.md`, `glossary_SEC.md` and `glossary_VCS.md` are generated and current
but are not embedded in, or referenced by, their documents. Standard §11 and Workflow Appendix G are wired;
Harness v1.2 carries a prose glossary that names `glossary_HS.md` as the rendering of record. The remaining
four need the same treatment — a decision on form (full generated list, as the Standard and Workflow do, or
the Harness's prose-plus-pointer).

**F-6 — `origin` points at a personal repository. Medium. Decision needed.**
`Repo/agentic-governance` has `origin` = `https://github.com/drdgreed/agentic-prd-showcase.git`. `PUSH.md` assumes
`<org>/agentic-governance`, and the branch-protection, CODEOWNERS and Registrar path rules it prescribes
assume an organization repository. Settle the governed home before the first push.

**F-7 — Stale git lock files in `Repo/agentic-governance/.git`. Low. Needs your hand.**
The landing commit succeeded, but git could not remove its temporary objects: 32 `tmp_obj_*` files plus
`HEAD.lock` and `index.lock` remain. Git still operates normally. Deletion from this session was refused, so
clear them with `rm -f .git/*.lock && find .git -name 'tmp_obj_*' -delete` when convenient.

**F-8 — Harness v1.2 front matter line break. Was open; fixed in this pass.**
The Version line and the Prepared-for line had run together in both the `.md` and the delivered `.docx`
("… 2026-09-23)**Prepared for:** …"). A line break was inserted in the Markdown and, in the `.docx`, as a
`<w:br/>` at the end of the Version run — a surgical edit to `word/document.xml`, no rebuild, nothing else
in the file touched. Verified: the paragraph now breaks, and LibreOffice opens the file and renders the
table of contents unchanged.

**F-9 — `drdgreed/claude-harness`. Low. Query.**
The reference-implementation handle appears as `drdgreed/claude-harness` in both the Harness Specification
and `CLAUDE.md`. If the intended handle is `drdreed`, it is wrong in both places and in the repository.
Not changed — confirm first.

## Changes made in this pass

- Harness v1.2 `.md` and `.docx`: the F-8 line break.
- `~/the firm/CLAUDE.md`: rewritten for the v1.2 corpus — v1.2 named as governing with HS-10 noted as reserved and
  undrafted; "ten controls" → twelve, with HRN-11 and HRN-12 written out and each stated honestly against a
  workspace that enforces neither; HRN-03 fail-closed and layered, HRN-04 `dontAsk` and monotonic privilege,
  HRN-05 Stop-hook override, HRN-06's immutability claim replaced by the three-layer rule; the "Known
  contradiction in v1.1" section replaced by the resolved §6.3 timeline; the corpus section updated to
  Workflow 1.10, concordance 2.0 (90 terms, seven owners), Roles (eleven), and VCS/SEC named as non-governing
  drafts. Backup of the previous file was taken before editing.
- `Repo/agentic-governance/PUSH.md`: State, Remote and Credentials paragraphs brought to current.

## Evidence Ledger

- **Implemented** — yes, for the checks and the three changes listed above.
- **Compiled & ran** —
  `python3 lint_concordance.py concordance.yaml` → `concordance lint: OK`;
  the same with all seven documents' `.md` appended → `concordance lint: OK`, exit 0;
  `python3 generate_glossary.py concordance.yaml <CODE>` for STD, WF, CRISPAG, SDD, HS, VCS, SEC → all seven
  `same` against the checked-in files;
  `python3 generate.py` in `workflow/` → `generated Agentic_Delivery_Workflow_v1.10.md 11368 words`, `diff`
  against the landed copy → byte-identical;
  `soffice --headless --convert-to txt` on the edited Harness `.docx` → opens, front matter and TOC intact;
  `git ls-remote origin` with prompts disabled → reaches github.com, stops for want of a username.
- **Scenarios tested** — concordance integrity; glossary reproducibility; Workflow regeneration; stale-edition
  sweep across seven documents with every hit read in place; version blocks; `.docx` integrity after a
  targeted XML edit.
- **Not tested** — the nine gates, the eight Assembler suites and the Registrar suite were **not** re-run
  after the landing commit; the Harness `.docx` was not re-rendered and was not opened in Microsoft Word,
  only LibreOffice; no `.docx` was regenerated from any changed `.md`, so the Harness `.md` and `.docx` were
  brought into line by parallel edits rather than by a rebuild; the `.docx` files of every other document
  were not inspected; the substantive correctness of any document's content was not reviewed here — this
  pass is consistency and currency only.
- **Domain validity** — ILLUSTRATIVE pending David Reed's review. No external reviewer has seen this pass.
- **Production ready** — no. F-1 alone means the current Workflow document contradicts itself on its cover;
  F-6 is an open decision; the repository is unpushed and `main` is unprotected; the AIGB has ratified none
  of the four current editions.

---

## Disposition — later the same day

David's decisions on the three findings that needed them, and what was done.

**F-1 and F-2 — closed.** `workflow_body_template.md` corrected, never the generated sections: version block to
**v1.10 / 2026-09-19**; Home line to Standard v3.10 and Harness v1.2; §1.3 to "Agentic PRD Standard v3.10" and
"Enterprise Agentic AI Harness Specification v1.2 — the twelve mandatory controls HRN-01 to HRN-12"; the
Mermaid node to v1.2; the footer to v1.10 / 2026-09-19. Conflicts 7 and 8 moved to **Closed 2026-09-23**,
citing HS-8 (§6.3 rewritten on the Omnibus schedule, with Art. 5(1)(ba)/(bb) and Art. 111(2)) and the v1.2
§6.1 OWASP 2026 + ASI01–ASI10 mapping with the new §6.6 framework map; conflict 8's entry carries forward the
one stray 2025 tag that F-3 still records. Appendix E's decision log was annotated rather than rewritten, in
the style Q6 already used: Q16 gains "(twelve from v1.10 — HRN-11 and HRN-12 added by Harness Specification
v1.2)" and Q21 "(twelve metrics from v1.10 — Harness Specification v1.2 §5)", so the 2026-09-10 decisions
stand as recorded and the current position is visible beside them.

Regenerated with `generate.py` (11,433 words, up from 11,368) and rebuilt to `.docx` with `md2docx.js`, the
pipeline that produced the previous edition — same house style, footer "Agentic Delivery Workflow v1.10 — Page ". Both files copied into the repository, where `generate.py` reproduces
the landed `.md` byte-identically. Concordance lint clean after the change.

**F-3 remains open.** The Harness §2 stray 2025 OWASP tag was not touched; it belongs in the Harness's next
change set, not in a Workflow rebuild.

**F-6 — decided.** `origin` stays `https://github.com/drdgreed/agentic-prd-showcase.git` as the **interim** home; the move to
a firm organization repository is deferred, not cancelled. `PUSH.md` was rewritten accordingly: the push
commands now work against the live repository rather than a bundle restore, and the protection section
separates what a personal repository can enforce (a ruleset requiring a pull request, blocking force pushes
and deletions, and requiring the `agentic-governance-ci / suites-and-gates` check — subject to plan) from the
four controls the design assumes and the interim home cannot provide: CODEOWNERS enforcement, per-identity
path rules for the Registrar under `registry/` and H0 gate sections, remote-enforced Assembler branch naming,
and the two-reviewer rule on the Workflow and the Standard. **Those four need one written exception under
Harness §2.1** — clause, justification, named owner, expiry not more than 90 days out, compensating controls.
It has not been drafted. A section of `PUSH.md` lists what changes when the repository moves to the org.

**F-9 — closed.** `drdgreed/claude-harness` is the correct handle. Nothing changed.

**F-10 — new. Low. Open.** The rebuilt Workflow `.docx` carries its table of contents as a field marked
`w:dirty`, so Word refreshes the page numbers when the file is opened; the previous edition had them baked in
by a LibreOffice index refresh. That refresh could not be repeated here — LibreOffice starts in this workspace
for a one-shot conversion but its UNO listener does not come up, so the bake step was dropped rather than
faked. The page numbers a reader sees will be correct; they are computed on open rather than stored.

### Evidence Ledger — disposition

- **Implemented** — yes: nine template edits, regeneration, `.docx` rebuild, repository copies, `PUSH.md`
  rewrite.
- **Compiled & ran** — `python3 generate.py` → `generated Agentic_Delivery_Workflow_v1.10.md 11433 words`;
  grep of the regenerated document for `Standard v3.9`, `Harness Specification v1.1`, `HRN-01 to HRN-10` and
  `v1.9 — review` outside the change log → no hits; `python3 lint_concordance.py` against the regenerated
  document and Standard v3.10 → `concordance lint: OK`; `node md2docx.js …` → `wrote
  Agentic_Delivery_Workflow_v1.10.docx 769221 bytes`; `generate.py` re-run inside the repository copy, diffed
  against the working-folder copy → identical.
- **Scenarios tested** — front matter, §1.3, the Mermaid node and the footer after regeneration; conflicts 7
  and 8 present as closed; concordance lint; regeneration determinism of the repository copy.
- **Not tested** — the rebuilt `.docx` was **not opened**, in Word or LibreOffice; its six figures, tables,
  hyperlinks and the table of contents were not visually checked, and the file differs in size from the
  previous edition (769,221 vs 773,431 bytes) for reasons not investigated. The TOC page numbers are not baked
  (F-10). The gates and suites were not run. No AIGB review of conflicts 7 and 8 moving to closed.
- **Domain validity** — ILLUSTRATIVE pending David Reed's review. **The rebuilt `.docx` needs your eyes before
  it goes to anyone.**
- **Production ready** — no. The §2.1 exception for the four unenforceable controls is undrafted, F-3 and F-5
  are open, the repository is unpushed and `main` unprotected, and the AIGB has ratified none of the four
  current editions.

---

## F-3 — closed

Harness v1.2 §2, AI Security Reviewer, now reads: "applies the OWASP LLM Top 10 2026 and the OWASP Top 10 for
Agentic Applications 2026 ([OWASP GenAI LLM Top 10 2026]; mapping in §6.1) and MITRE ATLAS … threat models
before launch." The link moved from the undated `genai.owasp.org/llm-top-10/` to the 2026 resource page the
rest of the document cites. Both catalogs are named because Workflow conflict 8 applies both at W2 and W6.
Treated like F-8: a correction to the delivered review draft, no version change. Made in the `.md` and, in
the `.docx`, as three run-text edits in that one paragraph plus a retarget of its hyperlink relationship
(`rId19`, used only there). No other paragraph or relationship touched.

A sweep of the Harness for OWASP 2025 references now finds only the two deliberate parenthetical
annotations (HRN-04, HRN-05) and the §6.1 sources line stating that 2026 supersedes 2025.

Workflow conflict 8's closing note, which pointed at this stray tag, was removed from
`workflow_body_template.md`; the Workflow was regenerated (11,422 words) and the `.docx` rebuilt with
`md2docx.js`.

### Evidence Ledger — F-3

- **Implemented** — yes.
- **Compiled & ran** — assertion-guarded replacements (each anchor present exactly once) in the Harness `.md`
  and `.docx`; post-edit extraction of the `.docx` text → the new sentence, `2025 tag left: False`, `old URL
  left: False`; `soffice --headless --convert-to txt` → opens, 356 non-empty lines, the bullet renders as
  written; `lint_concordance.py` against the Harness → `concordance lint: OK`; `generate.py` → 11,422 words,
  repository copy regenerates identically; `md2docx.js` → `wrote … 769187 bytes`.
- **Scenarios tested** — the edited paragraph's text and link target; the rest of the Harness for other
  OWASP 2025 references; lint; Workflow regeneration determinism.
- **Not tested** — neither `.docx` opened in Word; the rebuilt Workflow `.docx` not visually checked (F-10
  still applies); no reviewer has seen the Harness change.
- **Domain validity** — ILLUSTRATIVE pending David Reed's review.
- **Production ready** — no; unchanged from the disposition above apart from F-3.

---

## F-5 — closed (glossary appendices), with new findings from the rendering check

**Correction to F-5 as first written.** The original finding said four documents had no glossary. That overstated it. SEC already had §2.1 (owned terms) and §2.2 (cited terms). VCS had its owned-terms table in §2. SDD had a front table, "Terms used throughout". Only CRISP-AG had nothing. What was actually missing everywhere except the Standard and the Workflow was the **generated** glossary.

**Decision (David):** a generated glossary appendix in every specification. The Standard §11 and Workflow Appendix G already had one and were left alone.

| Document | New appendix | Placement |
|---|---|---|
| CRISP-AG v3.0 Draft 5 | Appendix C. Glossary (concordance 2.0) | after Appendix B, before References |
| SDD v1.0.3 | Appendix — Glossary (concordance 2.0) | before References; the front table stays for document-local terms |
| Harness v1.2 | Appendix D — Glossary (concordance 2.0) | replaces the prose "Glossary (concordance 2.0)" section, same place |
| SEC v1.0 Draft 1 | Appendix E — Glossary (concordance 2.0) | after Appendix D, before the colophon |
| VCS v1.0 Draft 1 | Appendix F — Glossary (concordance 2.0) | after Appendix E, before the colophon |

Each appendix is the output of `generate_glossary.py <CODE>`, copied verbatim into the `.md`. In each `.docx` the same text was inserted using that document's own heading, body and bullet formatting (cloned from existing paragraphs). Nothing else in the document was touched. The appendix letters were checked first: CRISP-AG's only other "Appendix C" is a citation of *VCS* Appendix C, and no document already used the letter assigned to it.

**Lint extended.** `lint_concordance.py` now also checks definitions tables anywhere in a document (a table whose first column is "Term" and that has a "Meaning" or "Definition" column), not only sections headed "Glossary". It takes the document's owner from the file name or an explicit `path:CODE`, and a row that cites its owner ("owned by …", "defined in …") passes. A planted-defect test fails as it should. The repository CI invocation is unchanged and still passes. Run against all seven documents, the new lint finds three rows in SDD's front table, all pre-existing and **not fixed — for decision**:

- `Human of record` — defines a Standard-owned term (H8) without citing the owner.
- `Change gate` — defines a Workflow-owned term (§7) without citing the owner.
- `HRN controls` *(cited)* — marked as cited, but names no owner (Harness §4).

In the same table, the "Vocabulary register" row says "the terms in this glossary are generated from concordance.yaml". The table is hand-written, so that claim is false. It was not changed either.

A minor register point: the concordance keeps **Ten principles** as the term, with "eleven principles" as an alias ("retained for continuity"). SDD §A4 says the opposite: *Eleven principles*, with "Ten principles" retired. The generated glossary follows the register.

### DOCX rendering validation (per David's instruction of 2026-09-23)

Every page of all six delivered `.docx` files was rendered through LibreOffice to PDF and inspected as images. That covers the tables of contents, tables, figures, and the new appendices. On top of that, programmatic checks:

- **TOC accuracy.** Each rendered TOC entry's page number was compared with the page its heading actually starts on, taken from the PDF outline. CRISP-AG 60/60, SDD 112/112, Harness 30/30, Workflow 34/34, SEC 19/19, VCS 20/20 correct. The two unmatched lines were the wrapped second lines of long entries.
- **Pagination unchanged elsewhere.** CRISP-AG, SDD and Harness pages up to the new appendix are text-identical to the originals at the same page index (76, 93 and 35 pages). Only the TOC pages and the pages after the insertion differ.
- **Schema.** The skill's XSD validator against each original reports no new errors. SEC and VCS have pre-existing numbering-schema warnings, unchanged.

**Pre-existing defects found by the rendering check and fixed:**

1. **Workflow v1.10 table of contents was empty** in any renderer that does not refresh fields (F-10 had understated this). It is now populated and page-numbered by a LibreOffice index refresh, the pipeline that built the earlier edition. F-10 is closed.
2. **SEC and VCS tables of contents were empty** — pandoc TOC fields marked dirty, never populated. They were populated in place, without a LibreOffice round trip: hyperlinked entries to each heading's existing bookmark, with page numbers from the rendered outline, in two passes until stable. A LibreOffice round trip was tried first and rejected, because it restyled about 1,300 paragraphs (Compact → Heading 3) in SEC.
3. **SEC and VCS tables rendered with one cell per line** (22 and 25 tables) instead of in columns. Cause: the reference `.docx` behind both documents defines none of the pandoc styles their content uses — `Compact`, `Table`, `FirstParagraph`, `VerbatimChar`, `Hyperlink`. Those five styles were added (copied from Harness v1.2), and every auto-width table was given a full-text-width grid with per-cell widths. Column minimums come from the longest word; the rest is shared by text volume. The widest tables were set in 7–8 pt: two in SEC (including the nine-column threat model) and five in VCS. SEC dropped from 95 to 63 pages and VCS from 83 to 62, from layout alone.
4. **A SEC paragraph rendered as a Heading 2.** "Closes. C-09, A-04. Evidence for demonstrated. …" (§5, SEC-12) was followed directly by a `---` line in the Markdown source. Pandoc read that as a setext heading, so the paragraph showed as a heading and in the TOC. It was restyled as body text in the `.docx`, and a blank line was inserted in the `.md` so it will not recur on regeneration.

**Found, not fixed — for decision:**

5. **SDD traceability matrix (B5, pp. 58–75).** The REQ-ID, Src and control_state columns are so narrow that identifiers break mid-word ("spe/cifie/d"). Pre-existing. It is the same class of fix as (3), but in a LibreOffice-authored document with explicit widths, so it needs a decision on column widths rather than an automatic rule.
6. **Workflow figures carry stale version labels in the images.** Figure 3 reads "Harness Spec v1.0" and "PRD Standard v3". The Mermaid sources in Appendix D (updated to v1.2) are not what the PNGs were rendered from. Pre-existing.

**Delivered.** All six `.docx` files were written back in place to `~/the firm` with an mtime guard, and md5 matches between cloud and device copies. The pre-change originals are in `~/the firm/_backup_2026-09-23_pre-F5/`. The Workflow `.docx` and the extended lint are also in the repository.

### Evidence Ledger — F-5

- **Implemented** — yes: five appendices (`.md` and `.docx`), lint extension, fixes (1)–(4) above.
- **Compiled & ran** — `lint_concordance.py` on seven documents → the three SDD rows above and nothing else; repository CI lint → `concordance lint: OK`; planted-defect test → both planted definitions caught, exit 1. `validate.py --original` on all six → `All validations PASSED!`. LibreOffice → PDF for all six; PyMuPDF outline-vs-TOC comparison as tabulated; text-identity comparison as stated. Every page rendered and viewed: CRISP-AG 86, SDD 102, Harness 39, Workflow 32, SEC 63, VCS 62. md5 cloud = device for all six.
- **Scenarios tested** — TOC entry/page agreement; body pagination unchanged before each insertion point; tables in columns (SEC/VCS); figures present (CRISP-AG 11, Workflow 6, SDD logo); glossary appendices formatted like their host documents; TOC includes each new appendix.
- **Not tested** — **none of the six files has been opened in Microsoft Word.** Every visual check was in LibreOffice. The SEC/VCS table widths were written so Word lays them out the same way, but that is unverified. SEC/VCS TOC page numbers are LibreOffice pagination and Word may differ by a page; Word refreshes them when fields are updated. The Standard v3.10 `.docx` was not re-rendered this session.
- **Domain validity** — ILLUSTRATIVE pending David Reed's review.
- **Production ready** — no. Open: the three SDD lint rows and the false "generated" claim, the SDD traceability-matrix widths, the stale Workflow figure labels, F-4, and the §2.1 exception for the interim repository home.
