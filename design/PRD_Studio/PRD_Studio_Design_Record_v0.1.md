# PRD Studio — design record

**Version:** 0.1 · **Date:** 2026-09-30 · **Owner:** David Reed · **Decisions:** [`PRD_Studio_Decision_Log_v0.1.md`](PRD_Studio_Decision_Log_v0.1.md)

This is the design PRD Studio is built to: who it is for, the journey it takes them on, the screens, the visual system (colours, type, spacing, lines), the components, icons, motion and words. The brand source is the brand system (2024); where it is silent the choice made is recorded here and in the decision log. The facts about the agents come from the code in `skills/assembler/scripts/` and `registrar/scripts/`, read on 2026-09-30.

---

## 1. Who it is for

The personas are the Assembler's own (Discovery Packet §2, carried into the Assembler hub H5).

| Persona | In PRD Studio | What it means for the design |
|---|---|---|
| P2 AI Product Owner | **At the keyboard** (D6). Brings documents, runs the agents, hands files on. | Full control, but technical detail sits behind **Details**, off by default. |
| P1 Employee with an idea (a leasing analyst, a facilities coordinator) | **Beside the operator**, reading the same screen. A commercial real estate expert, short of time, new to AI. "Has never written a specification and should not have to." | The question is the largest text on screen, readable from 1.5 m. Every stop says how long it takes and what happens next. "I don't know" is its own button. P1 is never asked to classify, choose a form, or use the Standard's vocabulary. |
| P3 Business Owner | Never opens the app; receives the decision memo. | The Files screen is a directory grouped by who reads each file. |
| P4 AI Risk Officer and Board | Never opens the app; receives the gates view. A Board member's instruction is recorded at the Decision stop. | The three outcomes look equal, so nothing nudges the approver. The Registrar's receipt is shown with its seal. |
| P5, P6 | Read the catalog page and the full set. | Files lists them with plain names. |

Two rules run through every screen: the app writes "drafted as…", never "is…", and it never says whether an idea is good. Leaders respond to four questions — who owns it, what must it never do, how do we know it's right, who said yes — so summaries follow them.

## 2. The journey: six stops

| Stop | Purpose | Time | Who acts | What's needed | After this |
|---|---|---|---|---|---|
| 1 Start | Say who's here, record the recording notice, pick a way in | About a minute | Operator, with the requester | Requester's name and business line, a working name for the idea, operator's name | The ten questions, or reading their document |
| 2 Tell us | Capture the idea in the requester's words | About 5 minutes; a document takes seconds, plus any missing questions | Requester answers; operator types what's said | Answers, or a document; the information threshold met (D50) | Interview: a one-page brief in seconds. Document: what it covers |
| 3 Brief | One page for the requester; the intake record for reviewers; the check for missing information and its follow-ups (D50) | The brief in seconds, by fixed rules; the check one AI model call in the background (a rehearsal's stand-in, free, under a minute; live, about 15 seconds and 4 cents at medium effort, measured once on the interview door, D58); then the follow-ups. The route says "Under a minute" (D51, D58; "Not measured yet" live only at an effort whose check is not measured) | The app; the operator runs the check; the requester answers each follow-up, or the operator dismisses it with a reason | What was said at stop 2 | A named person decides, once the gate passes |
| 4 Decision | A named person decides; the Registrar records it word for word | Same day or later | Operator, on the approver's instruction | Approver, instructing Board member, one of three outcomes, conditions or reason | Approved: the full draft opens, conditions carried forward. Returned: back to stop 2 with the reason |
| 5 Draft | Draft the full record, run nine checks and the reader test | About 20–22 minutes, about $6–7 at list price, at medium effort (measured twice, on the interview door, D58; larger documents take longer; other efforts take other times, D41) | The Assembler; the operator starts it | A recorded go-ahead | Your files, and the decisions still owed, each with an owner |
| 6 Files | Save, open and share | Now | Operator | — | Hand each file to its reader; copy to the shared folder if one is set |

**The Brief stop by door.** The interview doors show the one-page brief (`interview.brief_from`, from questions 1, 2 and 4) and the exact intake record (`interview.packet`). The document door shows what the document covers — how many of the Standard's 24 sections, which are missing, and any lines worded like instructions. Combined entry shows both when questions 1, 2 and 4 were asked.

**The information threshold and the check for missing information (D50).** At the end of Tell us, under "What your document covers" and on the Brief, the ten questions are listed with which are covered (answered, or by the document) and which block, each with the Assembler's own why, core questions (1, 2, 4, 6, 7) marked in words. The rules are the Assembler's (`sufficiency.check`) and alone decide it. Below it the brief is not made: one plain line says what is missing and where to start, and "Answer question N" goes there. On the Brief, "Check for missing information" runs the Assembler's review, one AI model call that only asks follow-up questions; each is answered by the requester ("I don't know" settles it) or dismissed by the operator with a reason. "Record the decision" waits, focusable and grey, until the gate passes: the threshold met, a check on the session as it is now (or, after it failed twice, the operator's reason), every follow-up settled. Pressed while it waits, it goes to what holds it — the first follow-up still open, "Answer question N", or the check — and says there what to do, naming words typed but not saved (D57). The intake record lists the follow-ups and how each was settled.

**What the full draft will need** appears at the Brief stop. It states facts first, each tied to what was said, then conditionals (D21):

- *Facts:* "Because you mentioned decisions about people, Legal and the Data Protection Officer review this first." (the decisions-about-people screen, `interview.screen_t6`) · "Two documents: where they disagree, both are kept side by side for a person to settle." · "You answered 'I don't know' to 3 questions. The draft marks those open."
- *Conditionals:* "If the Risk Officer finds any of the seven triggers, the draft is Full form: more depth and named owners." · personal data → a privacy screening · each place it runs → one compliance row · talks to clients or takes actions → a reliability target is declared.
- *Always:* names still needed — sponsor, Eval Owner, Legal contact, vendor services — shown as `[open]`. The app never fills them.

## 3. Screens

1. Sessions (home)
2. Start: who's here, the recording notice, choosing a way in
3. What is a PRD? — a side panel that opens from anywhere
4. Tell us: one question at a time
5. Tell us: all on one page
6. Tell us: from a document (and the missing questions)
7. Brief, with "What the full draft will need"
8. Decision: record, receipt, returned
9. Draft: confirm, progress, finished, stopped
10. Files
11. Document viewer
12. Session record
13. Settings: operator name and role, Registrar store (the app's own; D23), shared folder, models file, cost ceiling, Sharing / Working, about

## 4. Ways in, and mixing them

The chooser asks "Is anything written down already?" — "Yes, a document" or "No, nothing yet". With nothing written, it asks "One at a time, or all on one page?" A ruled comparison table under the question shows the operator all the options.

| Way in | What you'll need (shown before starting) | Flow |
|---|---|---|
| One question at a time | The person with the idea beside you. About 5 minutes. Nothing written. | The AI notice on its own screen → "Start the questions" → questions 1 to 10 → "Make the brief" |
| All on one page | The same ten questions, all visible. Good when answers are already known, or for typing up an earlier conversation. | Notice at the top; blanks are recorded as "I don't know"; "Make the brief" |
| From a document | A .md, .docx or .pdf file. Seconds to read. | Add the file → "Read document" → what it covers → "Answer the missing questions" (only those needed) → "Make the brief" |

- One-at-a-time and one-page are two views of the same answers; switching loses nothing.
- If question 10 ("existing documents") gets a yes, it says what adding the document does before it is done, and offers "Add the document" (D57): on the interview doors the session then starts from the document and the answers together (combined), the brief also shows what the document covers, and the questions carry on.
- From a document, each uncovered section points to the scripted question that fills it. This map is new logic, marked `[draft]` for David to confirm; since change `sufficiency-threshold` it is the Assembler's (`sufficiency.SECTION_QUESTIONS`), and the questions the information threshold still needs are asked too (D54):

| Missing section (of the 24 ingest checks, `ingest.py:116`) | Question asked |
|---|---|
| H1, H2, H10 | q1 (the task); H2 also q2 |
| H3, H11, S2 | q9 (how you'd know it works); H3 also q1 |
| H4, H9 | q4 (what it must never do) |
| H5, H6 | q2 (who does it today), q5 (who is affected); H6 also q8 |
| H8, S1.1, S1.2, S3.1 | q3 (systems it reads, writes or sends to); H8 also q8 |
| S3.4 | q4, q5 |
| H12, S4.1, S4.2 | q7 (where it runs, whose data); S4.1 also q6 |
| S5.2 | q8 (talks to people or works in the background) |
| H7, H13, H14, S1.7, S6.2 | No question fills these; the draft marks them open |

- Question 6 (decisions about people) is always asked on the document door: a missed route to Legal and the DPO is the costly error.
- The coverage map groups the 24 sections under the four leader questions: covered sections get a solid mark; missing ones a hollow mark and the question that will fill them.

## 5. Visual system

### Colour

Every value is from the palette (2024). Ratios are WCAG 2.x contrast, computed 2026-09-30.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `ink` | #2A2C2C Charcoal | Body text | 14.05 on white |
| `ink-quiet` | #545859 Grey | Captions, H3 | 7.20 on white; 6.24 on Blue 12% |
| `anchor` | #1D1740 Indigo | Headings, route line, rails, dark bands | 16.82 on white |
| `action` | #E4002B Red | The one primary button per screen; the "You are here" dot | White text on it 4.85 |
| `link` | #0093AD Blue | Underlines, focus ring, selected borders | 3.64 on white — **never for text**; link text is `anchor` with a `link` underline. 4.63 against Indigo, so the focus ring shows on dark bands |
| `success` | #007C58 Green | Pass icon and word, on white | 5.22 on white; **4.40 on Green 12%**, so on the pass band the word is `ink` and only the icon is green |
| `attention` | #F1B434 Yellow | Fills and icons only, `ink` on top | 1.86 as text on white (fails); `ink` on it 7.57 |
| `alert` | #8E1000 Dark Red | Error text, fail | 9.44 on white; 7.51 on Dark Red 12% |
| `surface` | #FFFFFF | Background | — |
| `surface-quiet` | #EAEBEB Grey 12% | Quiet band; a block on it carries a 4px `rule-strong` rail (D57) | 1.19 against white: never alone |
| `surface-quiet-strong` | #D4D5D6 Grey 25% | The recording notice on Start, with a 4px `rule-strong` rail (D57) | `ink` 9.56, `anchor` 11.44, `ink-quiet` 4.90 |
| `surface-info` | #E0F2F5 Blue 12% | AI notice, "After this" bands | `ink` 12.17, `anchor` 14.56 |
| `surface-info-strong` | #BFE4EB Blue 25% | Selected row | — |
| `surface-success` | #E0EFEB Green 12% | Pass band | — |
| `surface-attention` | #FCECCC Yellow 25% | Legal/DPO band | `ink` 12.05 |
| `surface-alert` | #F1E2E0 Dark Red 12% | Error band | — |
| `rule` | #D4D5D6 Grey 25% | Thin dividers (decorative, not a control edge) | 1.47 |
| `rule-strong` | #7F8283 Grey 75% | Input borders, upcoming stops | 3.87 (meets 3:1 for controls) |

Tints are never used for text. Indigo and Red have no tints, so they appear only at full strength, as lines, dots, buttons or dark bands.

### Type

One font setting: `--font-brand` and Tailwind's `--default-font-family` are both `Arial, sans-serif`, replacing Tailwind's stack so Helvetica never appears as a fallback. Later: `Gotham, Arial, sans-serif` (D9).

| Style | Size / line height | Weight and colour |
|---|---|---|
| caption | 14 / 20 | regular, `ink-quiet` |
| ui | 16 / 24 | regular, `ink` |
| body | 16 → 18 / 24 → 28 (Working → Sharing) | regular, `ink` |
| h3 | 21 / 28 | regular, `ink-quiet` |
| h2 | 24 / 32 | bold, `anchor` — Arial has no medium weight, so H2 separates by size and colour |
| h1 | 28 → 36 / 1.15 | bold, `anchor` |
| question | 28 → 36 / 1.25 | regular, `ink` |
| display (Start only) | 36 → 48 / 1.1 | bold, `anchor` |

Prose is capped at 66 characters a line. Time and cost use tabular numerals, so digits line up without a monospace face. No added letter-spacing; sentence case everywhere; no all-caps labels.

### Space, corners, lines

- **Spacing** on a 4px base, only these steps: 4, 8, 12, 16, 24, 32, 48, 64, 96. Sections 48–64 apart; items in a group 16–24 apart.
- **Corners** vary on purpose: 0 for bands, tables and panels (like signage); 2px for buttons, inputs and tags; 6px only for menus and the top edge of the phone route sheet; fully round only for stops, dots and initials.
- **Lines:** 1px `rule` dividers; 1px `rule-strong` control borders; a 4px `anchor` rail marks the AI's voice and "After this" bands; the route line is 6px (4px on phone); draft text carries a 1px dotted underline.
- **Focus ring:** 2px `link` outline with a 2px offset on every interactive element.
- **Shadows:** none. The Tailwind theme clears them (`--shadow-*: initial; --inset-shadow-*: initial; --drop-shadow-*: initial`), so `shadow-md` doesn't exist to reach for. Layers are separated by rules; overlays get a `rule-strong` border over a 50% Charcoal scrim.
- **Breakpoints** (reset in the theme): `sm` 480 · `md` 768, the full route line appears · `lg` 1080, the side column appears · `xl` 1360 · `2xl` 1680, projectors. Page padding scales from 16 to 48px.

### Theme sketch (Tailwind v4)

```css
@import "tailwindcss";
@theme {
  --color-*: initial; --shadow-*: initial; --inset-shadow-*: initial; --drop-shadow-*: initial;
  --breakpoint-*: initial;
  --breakpoint-sm: 30rem; --breakpoint-md: 48rem; --breakpoint-lg: 67.5rem;
  --breakpoint-xl: 85rem; --breakpoint-2xl: 105rem;
  --font-brand: Arial, sans-serif; --default-font-family: var(--font-brand);
  --color-ink: #2A2C2C; --color-ink-quiet: #545859; --color-anchor: #1D1740;
  --color-action: #E4002B; --color-link: #0093AD; --color-success: #007C58;
  --color-attention: #F1B434; --color-alert: #8E1000; --color-white: #FFFFFF;
  --color-surface-quiet: #EAEBEB; --color-surface-quiet-strong: #D4D5D6; --color-surface-info: #E0F2F5;
  --color-surface-info-strong: #BFE4EB; --color-surface-success: #E0EFEB;
  --color-surface-attention: #FCECCC; --color-surface-alert: #F1E2E0;
  --color-rule: #D4D5D6; --color-rule-strong: #7F8283;
  --radius-control: 2px; --radius-menu: 6px;
}
```

## 6. Layouts

**The route line on phone** is a strip map, never a horizontal scroll: six 12px dots on a 4px line (fits 320px), "Stop 2 of 6: Tell us" under it, and a Route button that opens the full route as a vertical sheet with each stop's time and what comes after.

**Interview — desktop (1080 and wider)**
```
[logo]  PRD Studio    Project Meridian, with the OCS VP        Details [ ]
(✓)━━━━━━━━━(●)━─────────(3)──────────(4)──────────(5)──────────(6)
Start        Tell us      Brief        Decision     Draft        Files
Done         About 5 min  Not measured A person     About 20 min When ready
             You are here              decides
▌Notice: you are talking to an AI system (the Assembler). It drafts a
▌record for people to confirm; it decides nothing and will not judge your idea.
▌Before a person decides, an AI model checks your answers or document for
▌missing information.

Tell us about the idea                          | Answers so far
About 5 minutes. The questions are fixed; an AI | 1 The task
model checks for missing information before the | 2 Who does it today
decision, and the full draft is written at the  |
end.                                            |
                               Question 3 of 10 | 3 Systems ....  (now)
Which systems, documents, or data would it      | 4 Must never do
need to read? Would it need to write to any     |   ...
of them, or send anything to anyone?            | 10 Anything written
[ answer box, 66 characters wide              ] |
"I don't know" is a fine answer.                |
Back      [I don't know]        [Next question] |
▌After this: a one-page brief and a check for missing information, then a
▌named approver decides.
```

(The Brief's time: "Under a minute", in a rehearsal and live, where the check took about 15 seconds at medium, measured once on the interview door, D51, D58.)

**Tablet (768–1079):** the full route line with times; "Answers so far (2 of 10)" folds out below the buttons.

**Phone (under 768)**
```
[logo]  Project Meridian          Route v
●━━●━━○──○──○──○
Stop 2 of 6: Tell us. About 5 minutes.
▌You're talking to an AI system. It decides nothing; an AI model checks for
▌missing information before anyone decides.
Question 3 of 10
Which systems, documents, or data
would it need to read? ...
[ answer box                     ]
"I don't know" is a fine answer.
[        Next question           ]
[        I don't know            ]
Back
▌After this: a one-page brief, then
▌a named approver decides.
```
The full notice has its own screen before question 1; on phone each question then carries a one-line reminder.

**Draft in progress — desktop** (tablet: the side column moves below; phone: time and cost in a sticky strip at the top)
```
Drafting the full record                        | Elapsed 12:40
About 20 minutes. You can leave this screen;    | Cost so far $3.10 of about
it keeps going.                                 | $6–7, estimate at list price
 ●  Intake record                     0:04      |
 ┃                                              | ▌Conditions from the decision:
 ●  The main record, 15 sections      3:12      | ▌"Legal confirms client-data
 ┃                                              | ▌terms before W1"
 ●  Design, security and risk         4:05      |
 ┃                                              | If a check fails, it repairs
 ◉  Testing, operations and the                 | itself up to twice, or stops
 ┆  machine-readable copy. Working, 5:23        | rather than guess.
 ○  Harness binding. About 3 min                |
 ○  Nine quality checks                         |
 ○  Reader test: 15 questions                   |
 ○  One-page summaries                          |
```
The stage list is a branch off the Draft stop, drawn like the main route; stage names come from the demo's watch board, reworded.

**Files — desktop** (a reader column one third wide; on phone each reader label becomes a small Indigo heading above its files, with Open and Save as 44px text buttons)
```
Your files                                          [Save all files]
Drafted in 21 minutes, $6.27 at list price. 9 of 9 checks passed after
1 self-repair. A fresh reader answered 10 of 15 questions.
════════════════════════════════════════════════════════════════ (Indigo 4px)
For the requester      One-page brief                       Open   Save
──────────────────────────────────────────────────────────────────────
For the line owner     Decision memo                        Open   Save
──────────────────────────────────────────────────────────────────────
For the Risk Officer   Gates view                           Open   Save
and the Board          Gate report                          Open   Save
──────────────────────────────────────────────────────────────────────
For everyone           Catalog page                         Open   Save
──────────────────────────────────────────────────────────────────────
For the technical      The full set: main record (15 sections),
team                   six supporting documents, machine copy Open Save
                       Reader-test results                  Open   Save
                       Run summary                          Open   Save
──────────────────────────────────────────────────────────────────────
Decisions still owed (5)
1  What is the measurable objective?  Closed by: the VP, then the AI PO
Shared folder  (not set)                         [Copy to shared folder]
                The copy leaves out the transcript and the intake record.
```

## 7. Components, and how each avoids the card look

- **Route line** — the one bold element. A numbered list with the current step marked: done stops filled Indigo with a check; the current stop a Red "You are here" dot; upcoming stops `rule-strong` rings; times printed like a timetable. Done stops are links back to them; while another stop is on screen, the current stop is a link back too. On phone the route sheet links the same stops and closes on choosing (D47).
- **Back to sessions** — every screen but Sessions has it at its top left, a tertiary button with `ChevronLeft`, in the app frame, outside the screen's main content, so the AI notice still opens the interview. A screen within a screen (the document viewer) shows its own way back, one level up, in its place. Start looked at again from inside a session shows what was recorded and "Return to <stop>"; Tell us looked at again from a later stop has "Return to <stop>" too, secondary beside Make the brief (D60). On every move, focus goes to the new screen's heading and the window's title names it. Leaving Tell us saves what was typed; what the checks refuse, and a half-made decision, are kept for the session while the app is open (D47).
- **Draft stages** — each stage's state is an icon and a word: done `CircleCheck` (Indigo) and its time; working the "You are here" dot and "Working, m:ss"; stopped by a person, the watchdog or an interruption `CircleStop` in `ink`, "Stopped, m:ss"; failed, only when the Assembler stopped it, `CircleX` filled Dark Red and "Failed"; waiting and skipped `CircleDashed` in Grey. The stopped draft's heading takes Dark Red only when the Assembler ended it (D46).
- **"After this" band** — Blue 12%, 4px Indigo rail, square corners, always a full sentence.
- **AI notice** — Blue 12% band, `Bot` icon, the exact text of `interview.ART50` (since change `sufficiency-threshold`: "Notice: you are talking to an AI system (the Assembler). It drafts a record for people to confirm; it decides nothing and will not judge your idea. Before a person decides, an AI model checks your answers or document for missing information."). Not dismissible during the interview. Each document view opens with the notice line `views.py` writes.
- **Information threshold** (D50) — a ruled list of the ten questions, blocking ones first: number, short name, "Core question" in words, the status as icon and word (`CircleCheck` Answered, `FileText` From the document, `CircleDashed` "I don't know": allowed here, `CircleAlert` in Dark Red for Not answered, Too short, or "I don't know" on a core question), and the Assembler's why under each. Heading "The information threshold is met" or "… is not met yet"; one line with what is missing and "Answer question N" as a secondary button.
- **Check for missing information** (D50) — a section, not a card: what the check is and decides (nothing), what it takes (a rehearsal's stand-in, free; live, one call, about 15 seconds and 4 cents at medium, measured once on the interview door, D58), the run button (the screen's primary while it is to run), then "Checked for missing information in … ." and the follow-ups as a ruled list under a 4px Indigo rule: "Follow-up F1, on question 4: …", the question at H3 size, "Why it is asked: …", the requester's answer box with Save the answer and I don't know (secondary), and Dismiss it instead (tertiary), which asks for one line of reason. A failed check is an error band with Try the check again; after two, "Go on without the check" with its reason. Out of date: an Indigo rail line says so, and the earlier questions fold away.
- **Assembler refusal** — Indigo rail and `Hand` icon, in the Assembler's voice (`interview.REFUSAL`), followed by "The questions continue." Not styled as an error.
- **Legal and DPO notice** — Yellow 25% band, Charcoal text, `Scale` icon: "Legal and the Data Protection Officer review this first. It's a required step for ideas involving decisions about people, not a judgment of the idea."
- **Worded like an instruction** — a neutral note, `TriangleAlert`: "Worded like an instruction; kept as written for a person to review." A requester's "it must never override…" can match, so it is never phrased as an attack.
- **Where each line came from ("ink and pencil")** — from a source: a solid `link` underline; drafted: a dotted `rule-strong` underline. On focus or hover: "From your answer to question 4" or "Drafted. The AI Risk Officer confirms." With Details on, a paragraph's or a heading's raw tags show beside it, stacked in one column in the margin (under it on a phone), and a table cell's in a ruled list under its words: never inline, never on top of each other (D57, D60). A tag shown as its own word ("[draft]" after another tag, a bold lead or a label) keeps the space the source had before it (D60). A tag only mentioned ("[SRC §x] = …") stays as written. A legend sits at the top of each document. No pills; colour is never the only signal.
- **Tables in a document** (D57) — ruled, no card. A table fits the reading width with no scroll box of its own: words wrap, a path, ID or file name breaks only after its separators (also after `|` and before an opening bracket inside it; in inline code, fenced blocks and the plain-text and JSON files too, D60), no column is narrower than 5rem or its longest word, so no word is split, and the last column keeps no right padding (D60). Only a table that cannot fit even so (most often on a phone) scrolls, sideways only, with a scroll bar that stays (Grey on Grey 25%) and "Scroll sideways to see the whole table." above it. Nothing inside a document scrolls up and down.
- **Recording notice** (D57) — on Start, a Grey 25% band with a 4px Grey 75% rail and `Stamp`: it is read with the requester before anything is said.
- **Quality checks** — a ruled table: plain name, "Must pass" or "Advisory", the result as icon plus word (D18 colours), number of findings.
- **Time and cost** — text first, tabular numerals, always "estimate at list price", shown against the expected range.
- **Decision form** — "Decided by" (name and role); "On the instruction of" (a Board member); three equal radio options with no colour and no default; conditions or reason; "Record decision". Before writing, the exact record is shown. The receipt shows the record ID, the time, `Lock` "Sealed", and "Tamper check: every record intact" from `verify`.
- **Sessions list** — a ruled table with a mini six-dot route in each row and the next action.
- **Session record** — a timeline down a thin rule: answers word for word, times, refusals, flags, the receipt, run and trace IDs (under Details). The transcript is the requester's personal data: it stays on this computer, retention is `[open]` for the DPO, and only finished files go to the shared folder — without the intake record unless the operator includes it (D22).
- **Errors** — Dark Red 12% band, Dark Red text, `CircleAlert`: what went wrong and how to fix it.
- **Status messages** — inline under the button that caused them, announced to screen readers; no floating toasts. The one exception is a held "Record the decision": its line goes where the press takes you, at the thing to fix (D57).
- **Buttons** — primary: Red fill, white bold 16px, 2px corners, 44px minimum height, one per screen. Secondary: 1px Indigo outline. Tertiary: underlined text. No arrows on any of them.

## 8. Icons (Lucide)

| Area | Concept → icon |
|---|---|
| Stops | Start `DoorOpen` · Tell us `MessageSquareText` · Brief `FileText` · Decision `UserCheck` · Draft `PenLine` · Files `FolderOpen` |
| Ways in | one at a time `MessageSquareText` · one page `ClipboardList` · document `FileUp` |
| Registrar | recording `Stamp` · sealed `Lock` |
| Notices | AI `Bot` · refusal `Hand` · Legal/DPO `Scale` · worded like an instruction `TriangleAlert` |
| What the draft will need | personal data `IdCard` · where it runs `Globe` · two sources `Columns2` · reliability `Target` · names needed `UserPlus` · Full form `Layers` |
| Checks | pass `CircleCheck` · fail `CircleX` · advisory `CircleAlert` · not run `CircleDashed` · running `CircleDot` · stopped (by a person, the watchdog or an interruption; neutral, `ink`) `CircleStop` (D46) |
| Time and cost | `Clock` · `Coins` · effort `Gauge` (D41) |
| Provenance | from a source `Quote` · drafted `PencilLine` |
| Files | add a document `Paperclip` · save `Download` · shared folder `FolderInput` |
| Navigation | reader test `BookOpenCheck` · explainer `CircleHelp` · Details `PanelRightOpen` · session record `History` · `Settings` · back, and Back to sessions, `ChevronLeft` (D47) · route sheet `ChevronDown` · start again `RotateCw` |

## 9. Motion

One orchestrated moment: on the Start screen the route draws itself left to right in about 0.9 seconds, and each stop's name and time appear as the line reaches it. It runs once per session and teaches the whole journey. Otherwise, motion only answers an action: a stop filling in (200 ms), the route sheet opening (150 ms). With reduced motion on, everything appears already drawn.

## 10. Words

**Stops:** Start, Tell us, Brief, Decision, Draft, Files.

**Headings:** "Start a PRD" · "Is anything written down already?" · "Tell us about the idea" · "What your document covers" · "Your one-page brief" · "What the full draft will need" · "Record the decision" · "Drafting the full record" · "Your files".

**Buttons and the results they produce** (the result uses the button's verb):

| Button | Result |
|---|---|
| Start a session | — |
| Next question · I don't know | — |
| Make the brief | "Brief made in 2 seconds"; below the threshold, which questions block and "Answer question N" (D50) |
| Check for missing information · Try the check again | "Checked for missing information in under a second, as a rehearsal, so nothing was charged. 3 follow-up questions." |
| Save the answer · I don't know · Dismiss with this reason (a follow-up) | "Answered by the requester: “…”" · "Dismissed by you: “…”" |
| Go on without the check (after two failures, with a reason) | "Gone on without it. The check did not finish twice, so you went on with this reason: “…”" |
| Read document | "Document read: covers 15 of 24 sections" |
| Record decision | "Decision recorded by the Registrar" |
| Start the full draft | "Full draft started" · "Full draft finished in 21 minutes" |
| Save · Save all files | "Saved to Downloads" |
| Copy to shared folder | "Copied to shared folder" |
| Choose a file · Use PRD Studio’s own (Settings → Models file) | "Models file chosen and saved." · "Using PRD Studio’s own models file." (D48) |

**What is a PRD?** "A PRD is the one written record that answers four questions about an AI tool before anyone builds it: who owns it, what it must never do, how we will know it's right, and who said yes. For an AI agent it also says what the agent may do on its own and which actions always need a person. You don't write any of it. You answer ten plain questions, and 'I don't know' is fine. The Assembler drafts from your words and marks every line as either from you or drafted for a named person to confirm. It never judges your idea." Counts in the panel (ten questions, nine checks, 15 reader questions, 13 intake checks) are read from the code at start-up, not typed in.

**After this, per stop**
- Start: "After this: ten plain questions, or your document."
- Tell us: "After this: a one-page brief and a check for missing information, then a named approver decides."
- Brief: "After this: a named person decides whether it goes further. That can take a day or more; your place is kept."
- Decision: "If approved, the full draft takes about 20 minutes. If returned, you'll see the reason and can revise." The time, here and on the route's timetable, follows the session: under a minute for a rehearsal, else what the live draft's effort takes (D41).
- Draft: "After this: your files, and the decisions still owed, each with an owner."

**Errors and empty states**
- Wrong file type: "This file is a .pptx. PRD Studio reads Word (.docx) and Markdown (.md) files. Save it as a Word document, then add it again." (PDF is added to the list only when the PDF reader, `pdftotext`, is installed; D25.)
- Stopped run: "The draft stopped. The quality checks still found problems after two self-repairs, and nothing was guessed. Open the check results, fix what they list, then start the full draft again."
- Registrar refused, already recorded: "The Registrar didn't record this: this decision was already recorded, and a record is never written twice. Open the session record to see its receipt." (The app always sends the Board's role, so the refusals it can meet are a reused instruction, a product name the Registrar can't use, and a damaged store; each gets its own sentence.)
- No sessions yet: "No sessions yet. Start one with the person who has the idea; a one-page brief takes about 5 minutes."

## 11. Where the brand system is silent

| Question | Chosen | Other options considered |
|---|---|---|
| Density | Sharing / Working switch (David) | One density; density by window width |
| Theme | Light only (David) | An Indigo presenting theme; follow the system |
| Check colours | Green pass, Dark Red fail, Yellow fill + Charcoal advisory, Grey not run (David) | All Indigo with red only for failures |
| Illustration | None: type and the route line carry it | Signage pictograms at the six stops; brand photography on Start |
| "You are here" | Red dot, the wayfinding convention | Blue ring; Indigo fill with a label |
| Header | White with the Indigo logo at 72px or wider, clear space kept | A reversed Indigo band (would compete with the route line) |

**Fonts.** The brand system says "Never use WOFF/WOFF2 files in desktop apps". Electron is a desktop app, so when Gotham arrives it loads the OTF files (Chromium renders OTF through `@font-face`); WOFF2 is only for the browser build used in development (D24). Confirm with the brand team that the Gotham licence covers an app before switching (D9).

## 12. What could have looked like a template, and what changed

- Three door cards side by side → a question-led chooser with a ruled comparison table.
- A grid of file cards → a directory board grouped by reader.
- A stock numbered stepper → a transit line with timetable times and a "You are here" dot; on phone a strip map and a vertical sheet.
- Status pills and a fake percentage bar → icon-plus-word lines and a stage list with real elapsed times.
- Dot-joined fragments like "5 min · no model" → full sentences.
- Red for the action, the "You are here" dot and errors → errors moved to Dark Red.
- "No AI runs yet" → "The questions are fixed; the AI model runs only at the full draft" (D17) → "The questions are fixed; an AI model checks for missing information before the decision, and the full draft is written at the end." (D51).
