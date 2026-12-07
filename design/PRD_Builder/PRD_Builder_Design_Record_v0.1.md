# PRD Builder — design record

**Version:** 0.1 · **Date:** 2026-10-25 · **Owner:** David Reed · **Decisions:** [`PRD_Builder_Decision_Log_v0.1.md`](PRD_Builder_Decision_Log_v0.1.md)

PRD Builder is built to PRD Studio's design record ([`PRD_Studio_Design_Record_v0.1.md`](../PRD_Studio/PRD_Studio_Design_Record_v0.1.md)). This record lists only what differs. Each section is filled in as its screen is signed off (B4).

## 1. Who it is for

People who want to build a PRD and its documents for real, and the senior executives and operations managers who will judge whether to adopt it. The personas stay PRD Studio's (§1 there); the operator is assumed new to the app and gets as much support as possible on every screen.

## 2. The journey: seven stops

Set up, then PRD Studio's six: Start, Tell us, Brief, Decision, Draft, Files. Set up is done once; it shows as done afterwards and can be reopened from the progress bar.

## 3. What changes

| Area | PRD Studio | PRD Builder | Decision |
|---|---|---|---|
| Settings | A screen reached from the home page's footer | **Set up**, the first step: the app opens there until the operator is named, Start a session comes back to it until then; a bubble on each choice; a Live drafts row with Check again; no density row | B7, B11 |
| Help on controls | Field hints under some inputs | An information bubble beside every clickable control: what it does, the options, what happens when you choose it; a control in a bubble's region names that bubble, and a test checks it; the button's "About …" description is not read as page text | B7, B12, B14 |
| Progress | A route line with times, "after this" lines and a phone sheet (D7), on a session's screens | The same route line on every page, Sessions and Settings included, with seven steps, Set up first | B7, B8 |
| Header | Logo, "PRD Studio", the Details switch in Working density | Logo, "PRD Builder", the Details switch and Help in the top right, always shown, each with its bubble | B3, B7, B8 |
| Density | Sharing / Working (D18) | One density | B3 |
| Rehearsal | "Rehearsal" | "Practice run" on the screens' own words, screen by screen: so far every screen through the Session record; and on a practice run's saved copies, whose names start PRACTICE_RUN_; the sidecar's messages keep "rehearsal" | B2, B9, B12, B27, B28 |
| Questions on Tell us | The question alone | An information bubble after each of the ten: what it asks, how to answer, what the answer does; question 4 asks for a rule with "must", question 6 for Yes or No first | B10, B11 |
| The rest of Tell us | Buttons and lists with no explanation | A bubble beside every other control on the three ways in, and beside the information threshold and Answers so far; each says which steps use no AI model | B17 |
| The Brief | The check and its follow-ups explained by the page's own paragraph | A bubble beside every control: the intake record's fold, the threshold, the check for missing information, going on without it, each follow-up, the earlier follow-ups, and Record the decision; each says what the check costs and decides, and what the gate waits for | B19 |
| Decision | The form, the preview and the receipt, explained by the page's own lines | A bubble beside every control in every state: who decided, on whose instruction, the outcome, the conditions or reason, preview, record, change, skip in a practice run, and each way on after the receipt; what is recorded, where, and that it is never changed | B22 |
| Draft | Start, stop and the files a stopped draft left, explained by the page's own lines | A bubble beside every control in every state: start, the live question, stop and its question, open your files, start again, the check results and the files left; the watermark says Practice run | B24 |
| Files | The directory board, Save, the shared copy and its list, explained by the page's own lines | A bubble beside every control: the list (after the heading, named by each file's Open and Save), Save all files and its switch, the shared folder's buttons, the copy's list with its switch, Copy and Cancel, Start another PRD, Back to sessions, and an opened file's Back and Save | B26 |
| Session record | The timeline, answers, receipt and delete, explained by the page's own lines | A bubble beside every control: Continue the session, Delete this session, and in the delete question the working name, Delete this session and Keep the session; the timeline says practice run; the answers' note says the AI models read them in a live session (B20) | B28 |
| Help | No Help panel: the "What is a PRD?" panel, and four guides sent separately as HTML | What a PRD is, the seven steps, every bubble's words, and two guides that open inside Help in plain words, with a bubble on the list and on Back to Help | B7, B32, B33 |
| Differences of substance | None | Decided by David: the note under question 10, Start's recording notice and the record's answers say the AI models read the text in a live session; Make the brief saves every changed answer first; I don't know resets its box; the live question says the stage that passes the cost ceiling finishes and is charged; a practice run's saved copies are named and marked as one; Files shows a shared folder the picker refuses; the record's delete lines say what deleting removes and leaves; the record words a skipped decision, a returned decision's reason and an interrupted draft for what happened; Tell us says which questions need a real answer; a practice run's documents open with a practice-run line; the sidecar's messages name Set up and say the computer; the conditions words say where conditions show | B20, B27, B31, B35 |
| Live | Offered in Working density when ready | Offered when Set up shows it ready | B3 |
| Start | The way in and the mode, explained by the table and the choices | A bubble on every control; the practice-run bubble says a practice run's check and full draft are a replayed example, not the idea; the Operator hint says Set up | B15 |

## 4. Screens signed off

| # | Screen | Signed off | Entry |
|---|---|---|---|
| 0 | Shell: header, progress bar, information bubble, brand | 2026-10-25 | B8 |
| 1 | Set up | 2026-10-25 | B11 |
| 2 | Sessions (home) | 2026-10-25 | B13 |
| 3 | Start | 2026-10-25 | B15 |
| 4 | Tell us | 2026-10-25: the question bubbles, then the rest | B10, B11, B17 |
| 5 | Brief | 2026-10-26 | B19 |
| 6 | Decision | 2026-10-26 | B22 |
| 7 | Draft | 2026-10-26 | B24 |
| 8 | Files | 2026-10-26 | B26 |
| 9 | Session record | 2026-10-26 | B28 |
| 10 | Help panel and "What is a PRD?" | 2026-10-26 | B33 |
| — | Installer checkpoint (B5): the review fixes, Read me first, How to install PRD Builder, the EX-03 note | 2026-10-26 | B34, B35, B36 |
