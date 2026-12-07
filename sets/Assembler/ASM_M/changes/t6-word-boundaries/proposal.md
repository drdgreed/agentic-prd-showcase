# Change: t6-word-boundaries

**Status:** applied to `skills/assembler/scripts/interview.py` · **Date:** 2026-10-04 · **Decided by:** the AI Product Owner (David Reed), 2026-10-04: "Put the people decisions fix in." · Revised the same day after the review of PR #38.

## Why
The T6 screen (decisions about people: hiring, housing, credit, insurance, benefits, health, legal status) decides whether an intake routes to Legal and the DPO with a person in the loop. Its pattern matched parts of words, so a word that merely contains a term tripped it: "calendar" (lend), "advisable" (visa), "determination" (termination), "accreditation" (credit), "blend" (lend), "promotional" (promotion), "underscore people" (score people). Found while rewriting PRD Studio's live-run guide on 2026-10-03: any of these in an answer or a follow-up answer would route an unrelated agent to Legal and the DPO.

The first version of this change matched whole words (`\b`). The review of PR #38 found that it went too far the other way: it missed ordinary people-decision wording the old screen caught, such as "_hiring_", "credit_score", "loan_status", "Hirings", "rehousing", "medicals", "diagnostic", "undiagnosed", "underemployment", "mortgagee", "insurability", "tenant screenings", "loanee", "eligibles", "日本のloan" and "employeeʼs" (with a modifier-letter apostrophe). This is a safety screen, so losing matches is the wrong direction. This version fixes those misses.

## What is changing
- `T6_RX` matches a term only where no ASCII letter (A–Z, a–z) touches it on either side: `(?<![A-Za-z])(?:…)(?![A-Za-z])`. A word that only contains a term no longer trips it ("calendar", "advisable", "determination", "accreditation", "blend", "promotional", "underscore people"). Anything else beside a term still lets it match: a space, punctuation, a digit, an underscore, an accented or non-Latin letter, or an apostrophe of any kind. So "_hiring_", "credit_score", "loan_status", "hiring2", "éhiring", "日本のloan" and "employeeʼs" all trip it.
- Each term lists its own word family's prefixes and endings, and every earlier term is kept. The review's missing forms are added, along with the rarer forms main's substring screen caught, so those do not regress (the few exceptions are under Predicted risk):
  - hirings
  - recruitable
  - rehousing, cohousing, housings, overhousing
  - medicals, medicalised/medicalized, medicalisation/medicalization
  - diagnostic(s), undiagnosed, misdiagnose(d), misdiagnosis, diagnosable, diagnostician(s), prediagnosis
  - unhealthy, healthtech
  - remortgage(s), remortgaged, remortgaging, mortgagee(s)
  - the un-, under-, re-, non- and co- prefixes on employ (underemployment, reemployment, nonemployee, coemployment)
  - insurability, insurant, insuree(s), coinsurance
  - tenant screenings
  - loaning, loaner(s), loanee(s)
  - moneylender(s), lendable
  - eligibles
  - immigrations
  - rescore(s), rescored, rescoring people, persons, tenants or applicants
- A term still trips the screen whatever it means in context ("credit notes", "health check", "benefit", "car hire"). Routing too much to Legal and the DPO is the safe side. Narrowing the terms is a separate decision for the AI Product Owner.
- Some forms trip it now that did not on main: "hire", "hired", "tenant-screening", "tenants screening", "rental-application", "scores tenants", "profiling people", and "legal  status" with any spacing.
- The pattern is written so that the browser mock's JavaScript RegExp (`new RegExp(pattern, 'i')`, `src/bridge/mockCheck.ts`) reads it the same way. PRD Studio's mock fixture (`src/bridge/fixtures/script.json`) carries the new pattern.
- One list holds the cases: `skills/assembler/tests/t6_screen_cases.json`, one form per case. It has every earlier term, the forms that must trip the screen, the words that must not, the known camelCase gap, and the four letters only Python folds (see below).
  - `test_interview_adversarial.py` checks each case in Python.
  - PRD Studio's `scripts/make_mock_fixtures.py` records Python's verdict on each case in `tests/fixtures/t6_screen.json`, and `service/tests/test_mock_fixtures.py` checks that file is up to date.
  - `tests/t6-screen.test.ts` checks that the mock's RegExp gives the same verdict as Python on each case.
  - PRD Studio's CI also runs when the cases file changes.
- The copy of the skill under `sets/Assembler/skills/` is not changed (known gap T11).

## Predicted fix
Words that only contain a T6 term no longer route a session to Legal and the DPO. Every earlier term, and each listed form of its family, still routes, including inside snake_case identifiers and next to digits or non-English letters.

**Repo-wide scan, 2026-10-04.**
- **Method.** The scan covered every file git tracks under `sets/` or under any `fixtures/`, `tests/` or `e2e/` folder, plus this branch's new files: 286 files. It left out this change's own proposal and cases, because they quote the words under test. From each file it took:
  - Python string literals (read with `ast`)
  - JavaScript/TypeScript string literals
  - JSON and YAML string values
  - Word paragraphs
  - every non-empty line of any other text file

  That gave 14,118 distinct strings. Each was screened with main's pattern (substring), this change's first version (`\b`) and this version.
- **Result.** Main routes 169 of the strings, the first version 100 and this version 104.
  - **Main to this version, no longer routes (66 strings):**
    - 65 have "lend" inside "calendar", "CalendarEntry" or "CalendarEntries". They come from the PCE specification and its copies, and one Registrar test.
    - 1 has "lend" inside "blend" (the sufficiency-threshold proposal).
  - **Main to this version, now routes (1 string):** the test label "tenant-screening description trips the T6 screen". Main lacked the hyphenated form.
  - **First version to this version, now routes (4 strings):** each contains "test_termination", a test name in the PCE specification and its trace tables. This is an identifier with an underscore beside the term. No string stopped routing.

  No string in the scan that describes a decision about people stopped routing.

## Predicted risk
- **Ordinary-word gaps.** Those found by the review are fixed, and so are the rarer forms main's substring screen caught (housings, overhousing, immigrations, diagnostician(s), prediagnosis, recruitable, lendable, "rescore people"). Of the review's 312 probes, the only ones main routed and this version does not are:
  - the camelCase identifiers below
  - "healthy", left out on purpose ("a healthy backlog")
  - words that only contain a term ("calendar", "blended", "advisable", "Divisa", "determination", "accreditation", "promotional", "insurgent", "Shiring", "underscore people")
  - "creditable", "discredited" and "lended", which do not describe decisions about people ("lended" is not standard English)

  The q6 question and the follow-ups still ask about decisions on people directly.
- **camelCase gap.** A term run into a capital does not trip the screen ("employeeId", "creditScore", "loanAmount", "HealthData"). This is a known gap. The cases file lists these examples, so a fix must update them. snake_case and other separators do trip the screen.
- **Over-routing, accepted as the safe side.**
  - "car hire" and "hire purchase" are new against main, which had only "hiring".
  - "unhealthy backlog", "system diagnostics" and a term inside an identifier ("test_termination") were routed by main, stopped by the first version, and are routed again now.
  - Terms used in another sense still route, for example "vendor credit notes" and "health check".
- **Python and JavaScript.** They agree on every case, on all 312 of the review's probes and on all 235,976 words of `/usr/share/dict/words`, except four Unicode case-folding oddities. Python's `re.I` folds "ſ", "İ" and "ı" to ASCII letters, so "viſa", "VİSA", "vısa" and "hırıng" trip the sidecar's screen but not the browser mock's. A RegExp with flag `i` and no `u` does not fold them. A sweep of every code point placed beside a term, or between the two words of a two-word term, found only related edge cases:
  - Next to a term, those letters and "K" (the Kelvin sign) count as letters in Python but not in JavaScript, so the mock matches where Python does not.
  - Between "legal" and "status", or "tenant" and "screening", U+001C–U+001F and U+0085 count as spaces only in Python, and U+FEFF only in JavaScript.

  The sidecar's screen is the one that routes a real intake. The mock is the browser demo.

## Verdict (recorded at next iteration)
_pending_
