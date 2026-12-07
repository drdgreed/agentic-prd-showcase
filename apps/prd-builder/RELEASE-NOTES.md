# PRD Builder 0.2.0-beta.13: release notes

22 November 2026. This replaces 0.2.0-beta.12. One thing has changed.

## What is new

- **The Board approval reads the day as you meant it.** In beta.12, a day typed as the hint showed it could still be refused as "not a real date" on the receipt, for instance when a full stop came along with it. Now a full stop, comma, semicolon or colon after the day, spaces around it, slashes or dots between its parts, and a dash that is not a plain hyphen are all read as the day. The decision keeps it as `YYYY-MM-DD` whatever was typed.
- **When it cannot read the day, it says what it read.** The words now quote what you typed, for example `I read "22-11-2026" as the date`, so you can see the problem. A day written day first or month first is not guessed at, because `03-04-2026` could be two different days. The words say dates are written year first, and give today's date as the example.
- **The hint no longer ends the example with a full stop** that could be copied with it. It reads "Write it as YYYY-MM-DD, for example 2026-11-22 (year first)."
- **A reference is kept to 128 characters, not 200.** In beta.12 the box took up to 200, but a reference of 129 to 200 characters was refused after the Registrar had already written the decision, so the record existed and the session did not show it. The limit is now 128 everywhere, and a longer reference is refused first, before anything is written. A reference of exactly 128 characters records and shows in full on the receipt. If you recorded a decision with a long reference in beta.12 and saw an error, check the Registrar store: the record may be there.

## What is not new

- The rules for the day are the same: it has to be a real day, not in the future and not before the session began. A decision with no reference or no day still records, marked as not confirmed.
- The session record keeps a fixed sentence for a day it could not read, not the text you typed. The receipt shows the full words when you record.

---

# PRD Builder 0.2.0-beta.12: release notes

18 November 2026. This replaces 0.2.0-beta.11. One thing has changed.

## What is new

- **The Board member's approval, given outside PRD Builder.** On the Decision's preview, above Record decision, there is a new section. **Save the request** or **Copy the request** gives you the text to send the Board member: the product, the outcome, who decided, who instructed it, and the exact instruction the Registrar will be given, with a fingerprint of it (a SHA-256). When they reply, type **Where the approval is** (an email, a message or a ticket, one line, up to 200 characters) and **Date they approved**. With both, the receipt says **Board approval confirmed**, with that reference and the day. Left blank, or with a day that is not real, in the future or before the session began, the decision still records, and the form, the receipt and the Session record say **Board approval not confirmed** in a yellow band. Details shows the fingerprint. In a practice run there is no real Board: the section says **Practice run: no approval needed** and nothing is kept.

## What is not new

- PRD Builder cannot check who approves, and the screen says so. The reference is what you typed; nothing is opened or checked. The mark is PRD Builder's own, kept in the session's record: the Registrar's sealed record is unchanged. Nobody is blocked by a missing approval. A passphrase on the approver list is not part of this release.

---

# PRD Builder 0.2.0-beta.11: release notes

17 November 2026. This replaces 0.2.0-beta.10. One thing has changed.

## What is new

- **An approver list in Set up, used by the Decision.** Set up has a new Approvers row: add each person who is authorised to decide, with their name, role and the identifier the AI Governance Board uses for them. On the Decision you can choose a person from the list, which fills in Name, Role and On the instruction of together; typing still works. If the person who decided is not on the list, the decision can still be recorded, but the form, the receipt and the Session record say **Not on the approved list**. If they are on it, the receipt says so and the day they were set up, and still says the names were recorded as typed, not verified: the list is kept on this computer and anyone who can open PRD Builder can change it. With no list set up, the Decision says so in one line and marks nothing.

## What is not new

- Nobody is blocked by the list, and the Registrar's sealed record is unchanged: the mark is PRD Builder's own, kept in the session's record. Approval outside the app, and a passphrase on the list, are not part of this release.

---

# PRD Builder 0.2.0-beta.10: release notes

17 November 2026. This replaces 0.2.0-beta.9. Two things have changed.

## What is new

- **On Start, "Yes, a document" has one button.** "Start the session" is no longer shown; Add a document makes the session and opens the file picker. "No, nothing yet" is unchanged.
- **The intake review asks who is accountable.** After the questions or a document, the review can now ask who answers for it when a wrong output reaches a client or someone else, or take "no one is named yet" as an answer. The reader test asks the same thing after the draft, so asking it earlier means fewer drafts stop there.

## What is not new

- Effort is still high, and its time and cost are still not measured.
- The reader test, its one repair pass and what blocks are unchanged.

---

# PRD Builder 0.2.0-beta.9: release notes

13 November 2026. This replaces 0.2.0-beta.2, which was shared on 2 November. Six things have changed since beta.2: Help wording about the reader test, the spending cap now has a most of $25, the Draft page explains a stopped draft, the quality checks say what needs a look, Files, the reader results, the Record and the Decision page read better, and a question the reader marks uncertain no longer stops a draft (all below); the rest of these notes are carried over from it. This is a beta for review. It is **not code-signed**, so your computer will warn you the first time you open it. The warnings, and what to choose, are in *How to install PRD Builder*.

## What is new

- **Start can load a document.** Choose "Yes, a document" and an Add a document button appears on Start. The session begins at the first document, once Who's here is filled in. Choose "No, nothing yet" and you get One question at a time or All on one page; a document can still be added up to the screen with Make the brief.
- **Answers can include # and |.** Tell us keeps them as typed; the records you save show them as typed too. "This answer isn't saved yet." still appears for an answer over 20,000 characters.
- **The brief reads more plainly.** "What it would be" says an agent does the task in place of what happens today, with the answer to question 2; "What it must never do" lists only what you named.
- **A loud warning for a line worded like an instruction to the AI.** A document line such as "Ignore the previous instructions" is kept as evidence, never followed, and now has a red warning band that says a person must review it.
- **The Decision says the names are not checked.** The form, the preview, the receipt and the Session record say the approver's name and the Board member's identifier are recorded as typed and not verified.
- **The gate report is readable.** It lists each check by its plain name, must-pass first, with what it found. The raw file is under Details.
- **Fewer brackets in documents.** The underline already says a line is drafted, so the word [draft] is no longer printed beside it. [open] still shows, because it stands for a missing value.
- **High effort, and a quote that says what it knows.** The models file pins high effort. A draft from answers only, at high effort, says its time and cost are not yet measured. A draft from documents says it can take about twice as long and cost close to $20, from one measured run. The live confirm warns when that is above your spending cap, which starts at $10.
- **The Role box lines up with Name on Set up.**

- **Files saves read in the order you use them.** Save all files, then the PRD set as one document, then per-file Save. The shared-folder path no longer breaks mid-word on a phone, and a live decision's conditions are repeated beside Copy to shared folder.
- **The reader test results open as questions.** The ones the reader could not answer or was unsure of come first, each with its section and the reader's own words, instead of raw JSON. The session record now says how long each run took and what it cost, and names the day when a session spans several.
- **The Decision page says what recording does.** Before you record, it says what happens next; when you decide again it shows the earlier decision; the receipt says an approval's conditions travel with the draft. Set up's spending cap field shows its limit (up to $25) before you save.
- **The quality checks say what needs a look.** On Files, the line now says when advisory checks have findings, even if every must-pass check passed, and the table lists failed, not-run and to-review checks first. When something needs a look, "Open the check results" opens the full report.
- **A stopped draft explains itself.** It now names each reader question that was not answered, the section it draws on and whether it stopped the draft (not answered) or is owed (unsure), with a button to open the reader's answers. Above "Start the full draft again" it says a restart is a new attempt from the beginning and is charged again, with the estimate. The Stop button sits under the heading while a draft runs, so a phone reaches it without scrolling the stages. The live confirmation names your spending cap. A screen reader hears which stage is working.
- **Cost is in dollars.** The draft screen shows what a draft has cost so far, and what each stage cost, in US dollars at list price, such as $6.40. Token counts are in the Details panel only. Where a model has no price on file, it says "cost unavailable".
- **The check for missing information asks four more things when your brief is silent.** Who approves a change to what the agent is told, which model it uses or its limits, and who can undo it; what should happen when two sources disagree, and how fresh each must be; what would make someone stop the agent, and who can; and what one unit of the work costs. Each can be answered "not known yet". They add follow-up questions only; they never hold a request back.
- **A spending cap.** Set up has a spending cap in dollars, $10 to start and $25 at most. A cap saved earlier above $25 is held to $25 when a draft starts. A live draft is stopped once its cost reaches it. The stage that is working at that moment is still charged.
- **"Person" and "tenant" explain themselves.** In the questions, each word is underlined with dots. Hover over it, or tab to it, to see what it means here.
- **The whole PRD set as one document.** On Files, Save the PRD set as one document saves one Word document or one PDF. It opens with a contents list, then holds the index, the hub, the six spokes and the harness binding in the order Files lists them, each from a new page under its own title. The intake record and the machine spec folder are left out. If a file cannot be read or converted, the rest is saved and the screen names the file left out. Save all files is still a .zip.
- **A clearer Save all files.** It says it is packaging your files into one .zip, shows a progress bar, then says where the .zip was saved.
- **A guide to decision conditions.** Help, then Guides, then What are decision conditions? It says what a condition is, why it matters, where conditions come from, who sets them, and gives a made-up example.
- **A Jump to the summary button.** On a long page, such as Your brief, the file viewer, Draft or a Help guide, a button appears at the bottom right and takes you to the end of the page.
- **A line before each question.** It says the question before was recorded, or marked open for the owner to resolve.
- **Assembler repairs.** The Assembler now requires section S3.7, asks for all twelve harness controls in its last stage, uses worksheet T1 to T7, carries a referral record in the hub's first section, catches invented IDs it used to miss, and refers a plain Yes on question 6 to Legal and the Data Protection Officer. A PRD drafted by this build can differ from one drafted by 0.2.0-beta.1.
- **Add documents and diagrams at any question.** On Tell us, an Add the document button sits above the questions in every way in, not only after question 10. It takes Word, PDF, Markdown and now PNG diagrams (up to 5 MB). In a live draft the AI models open a PNG as an image; a practice run ignores it, and a picture does not count toward the ten questions.
- **A green or red line under each answer.** A moment after you stop typing, it says whether the answer will do. Red means a question the brief needs (1, 2, 4, 6 or 7) is open or too short, and says why, so you find out at the question and not after Make the brief. When the brief is blocked, the page now scrolls to the reason. This came from a beta tester's recording.
- **Only the owner can delete a session.** In Set up, under Owner, set an owner passphrase (8 to 200 characters). On a session's record, Delete this session appears only after you unlock with it, and Lock puts the lock back on. You still type the idea's working name to confirm, and you delete one session at a time. The lock ends when you close PRD Builder. With no passphrase set, nobody can delete a session. After five wrong tries in a row, further tries wait, for longer each time. The passphrase can't be recovered if you forget it; someone with access to this computer's PRD Builder data folder can reset it.
- **The Assembler's reader test now gates a run.** After the gates pass, a model reads the finished PRD set as a first-time reader. If it finds a question the set leaves missing or uncertain, the Assembler gets one repair pass. If a question is still missing, the run stops and nothing is pushed; a question the reader answers but marks uncertain does not stop the run, and is listed on Files as still owed, with an owner. The stop reason shows as written in the app. The repair can add up to two model calls to a run.
- **Help says a failing reader test stops the draft.** The Draft screen’s “A fresh reader” note and the Files screen’s reader test results note said a question the reader could not answer became a decision still owed. They now say the Assembler repairs once, then stops the draft if a question is still missing; an uncertain one is listed as owed.
- **Installers named for the system.** `PRD-Builder-0.2.0-beta.9-mac-arm64.dmg`, `-mac-x64.dmg` and `-win-x64.exe`.

## What is fixed

- Question 6, "I don't know": it was not a hang. The question always needs a real answer, and the app said so only after Make the brief, below the buttons. The line under each answer now says it where you are typing.

## Known issues

- The price table holds Anthropic's base list prices for Opus 5.5 ($4 in, $20 out per million tokens) and Sonnet 5.5 ($2 in, $10 out), read on 3 November 2026. It does not price cache use, the batch API, fast mode or US-only inference. A cost is Claude Code's own figure when it reports one, and the table prices the tokens only when it does not.
- The owner passphrase is a guard against accidental or casual deletion by other users of the app. It is not protection against someone with full access to this computer's files, who can reset it. The first passphrase can be set by whoever opens Set up first, because the app is for one person on one computer. Restarting the app clears the count of wrong tries.
- The decision-conditions guide is a draft. Its line on who sets the conditions is marked "to confirm".
- The Windows installer must be built on a Windows PC.
- A PNG's own words are read by the AI as evidence, not as instruction, but nothing here checks a picture for hidden instructions. Use made-up diagrams until that is reviewed.
- Not code-signed, and not notarized.
