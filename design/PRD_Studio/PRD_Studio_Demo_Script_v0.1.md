# PRD Studio demo script v0.1

**For:** David's manager and senior director colleagues. **Length:** 10 minutes, plus questions. **Presenter:** David, with PRD Studio 0.3.0 on screen.
**Written:** 22 October 2026. **Shape:** a new session run live up to the recorded decision, then the finished Vendor Invoice Triage session of 4 October for the draft and the files. **The ask at the close:** endorse a pilot with two or three real product owners.

The left column is what you do, click by click. The right column is what to say or point at. Times are the budget for each stop, not a forecast; the live check for missing information is the one step whose length you don't control, so the plan absorbs it at the Brief.

---

## 0. Before the day

Do these the day before, then once more an hour before.

| Check | How | Why it matters |
|---|---|---|
| The app opens on the current build | In Terminal, in `apps/prd-studio`, run `npm start`. Or open the installed 0.3.0 from Applications. | `npx electron .` on a stale build shows a band on every screen saying the copy was built before the latest changes. `npm start` always builds first. |
| Settings: your name and role | Settings, under You, the operator | Every session records who typed. The Start screen fills Operator from this. |
| Settings: Screen is **Working** | Settings, row Screen, click Working, then Save settings | Live is offered on the Start screen only in Working. Sharing has larger text but hides Live and the Details switch. |
| Settings: Models file says **PRD Studio's own** | Row Models file | Every stage pinned to claude-opus-5-5, the check to claude-sonnet-5-5, effort medium. If a file's name shows instead, click Use PRD Studio's own. |
| Settings says **A live draft can run on this computer** | Same screen, below Models file; About shows Claude command line: Found | The live check needs `claude` signed in. If it says it can't run, the demo falls back to a rehearsal session (section 9). |
| The 4 October session opens | On Start a PRD, under Sessions, click Vendor Invoice Triage. Files should show the summary line with $6.22 at list price for the draft | This is the finished run you show at minute 7. Leave it on Files. Back to sessions. |
| The ten answers are ready to paste | Section 10 of this script, open in a text editor beside the app, or in a clipboard manager | Typing ten answers on stage costs three minutes. Pasting costs one. |
| Projector or shared screen tested | Open the app on the second screen; check the type is legible from the back of the room in Working density | Working is smaller than Sharing. If it's too small, present from a laptop on the table and share the screen instead. |
| Plugged in, lid open, notifications off | Mac Focus mode on | Not for the draft, which you don't start; for the check, and for your own calm. |

Cost of the demo: one live check for missing information, about 4 cents. The full draft is not started on stage.

---

## 1. Open: what this is (0:00 to 1:00)

| Do | Say |
|---|---|
| Have PRD Studio open on **Start a PRD**, the 4 October session visible under Sessions. | "Every AI agent we build needs a PRD before it reaches governance: what it does, what it must never do, who decided. Today that lives in email threads, and Risk and Legal see it just before launch. PRD Studio is a desktop app that makes the record in a 30-minute conversation with the person who has the idea, then drafts the full set and files the decision." |
| Click **What is a PRD?** beside Start a session. Leave it open ten seconds. Close. | "A PRD for an agent is a set: one hub, six documents each written for one reader, and a machine-readable copy the build works from. Nobody writes it by hand. You answer ten questions." |
| Point at the foot of the window: PRD Studio 0.3.0. | "This is a proof of concept, built in this team. The decisions behind it are on record, and it has had two live runs." |

Key features to land here: the two agents behind the app (the Assembler drafts, the Registrar records decisions); the app never judges an idea and never decides a tier, form or class; everything it writes says "drafted as", never "is".

---

## 2. Start: who's here and how it runs (1:00 to 2:00)

| Do | Say |
|---|---|
| Click the red **Start a session**. Point at the route line across the top: Start, Tell us, Brief, Decision, Draft, Files, each with its time. | "Six stops. The red dot says where we are. One of them, Decision, is a person, not the machine." |
| Under **Who's here**, type: The person with the idea: **A. Analyst**. Their business line: **Accounts Payable**. A working name for the idea: **Vendor Invoice Triage demo**. Operator is filled in from Settings. | "Three names. The requester, their business line, a working name. The operator, me, is recorded from Settings." |
| Point at the grey band with the stamp icon, **This session is recorded on this computer**. | "The requester's words are kept word for word, on this machine, in a record whose entries are hash-chained. In a real session you read this to them." |
| Under **Is anything written down already?** click **No, nothing yet**. | "Three doors in: ten questions one at a time, all ten on one page, or a document you already have, in Word, PDF or Markdown. From a document, it asks only the questions the document leaves open." |
| Under **One at a time, or all on one page?** click **All on one page**. | "One at a time is for sitting with the requester. All on one page is for today." |
| Under **How the full draft runs**, click **Live**. Point at the bold line under the button: Live: the full draft takes about 20–22 minutes and costs about $6–7 at list price. | "Rehearsal is the default and free. Live calls a model, and the app tells you the time and the cost before anything is charged, every time. Measured, not guessed: two live runs." |
| Click the red **Start the session**. | |

Key features: the recording notice; the three doors; cost and time shown before any charge; Rehearsal as the safe default.

---

## 3. Tell us: the ten questions (2:00 to 3:30)

| Do | Say |
|---|---|
| Point at the blue box: **Notice: you are talking to an AI system (the Assembler)**. | "First thing on the screen: an AI notice, word for word from the Assembler's own rules. It drafts; it decides nothing; it won't judge the idea." |
| Click **Start the questions** (or scroll if the ten boxes show at once). | "Ten fixed questions. Plain language. 'I don't know' is a fine answer to five of them." |
| Paste the ten answers from section 10, one per box. Don't press Return inside a box. Read answer 4 aloud. | Read 1 and 4 aloud: what it does, and what it must never do. "Question 6 is the one that matters most for governance: does it decide anything about a person. The answer has to start with yes or no." |
| On question 10, a bold line appears: **You said something is written down already. Add the document now**. Don't click Add the document. | "If they have a document, it comes in here and the draft reads it with the answers. We'll skip that today." |
| Click the red **Make the brief**. | "Before the brief can appear, the app checks there is enough to go on. That's a fixed rule, not an AI: each question answered, and none of the five core questions 'I don't know'." |

If the brief doesn't appear and a section headed **The information threshold is not met yet** shows instead, an answer pasted wrong. Click **Answer question N**, fix it, Make the brief again. The sample answers meet the threshold as written.

Key features: AI notice first; fixed questions; dictation supported (the hint under each box, Fn twice on a Mac); the Legal routing (some words, such as credit or health, route the session to Legal and the DPO automatically; the sample answers avoid them, and you can mention it in one line).

---

## 4. Brief: the one page, and the check for missing information (3:30 to 5:30)

This is the one step with a live model call. Budget two minutes; the call itself took 6.5 seconds on 4 October and is quoted at about 15.

| Do | Say |
|---|---|
| Point at **Your one-page brief**. | "A one-page brief, from the requester's words. What it would be, what it must never do, who decides next. Made by the Assembler's fixed rules, not a model." |
| Scroll to **The intake record the decision is on**. Point at the W0-4 Worksheet: triggers T1 to T7, Form and Class, each marked [draft]. | "This is the exact text a named person will decide on. Every line marked [draft] is for the Risk Officer to confirm. The app never decides the tier or the class." |
| Scroll to **The information threshold is met**. | "Ten answered, five core. Again a fixed rule." |
| Scroll to **Check for missing information**. Read the line under its heading. Click the red **Check for missing information**. | "Now the one AI call before a decision. It reads the ten answers against a rubric and can only ask follow-up questions. It can't decide anything, can't judge the idea, and runs with no tools and no memory. About 15 seconds, about 4 cents." |
| Wait. A bold line reports: Checked for missing information in N seconds, about $0.0x at list price. N follow-up questions. | "On 4 October it asked eight. The requester answers each one, or says 'I don't know', or I dismiss it with a reason that is recorded as mine, never theirs." |
| Settle the follow-ups fast. For any that match section 11, paste the answer and click **Save the answer**. For the rest, click **I don't know**. Dismiss one with a reason if time allows, to show the third way. | "Watch the question it asks on question 4: what makes releasing a payment unacceptable. That is the kind of thing a builder guesses at today, and finds out late." |
| When **Record the decision** turns red, click it. | |

If the check fails, it says so and offers to run again. Run it once more. If it fails twice, or can't start, say so plainly and go to section 9.

Key features: the model can only ask; the requester's answers and the operator's reasons go into the intake record and the decision's fingerprint; a changed answer makes the check out of date and the Decision stop waits.

---

## 5. Decision: a named person, sealed by the Registrar (5:30 to 6:30)

| Do | Say |
|---|---|
| Under **Decided by**, type Name: **David Reed**, Role: **AI Governance Board member**. Under **On the instruction of**, type **aigb-dreed** (the identifier the 4 October run used). | "A named approver decides. The app can't check names; it records them as typed, and keeps them permanently. Today that's me, as a Board member. In the pilot it's the real line owner, on a Board member's instruction." |
| Under **The decision**, click **Approved**. Mention the other two without clicking. | "Approved, approved with conditions, or returned to the requester with a reason. Nothing is drafted until this is recorded." |
| Click the red **Preview the record**. Point at Gate 0, the outcome, who decided, the date, the instruction, and the fingerprint of the intake record. Scroll to **Follow-up questions** at its end. | "This is what the Registrar will write, line by line, with a fingerprint of the exact intake record and every follow-up with its answer. Check it. Then seal it." |
| Click the red **Record decision**. Point at the receipt: **Decision recorded by the Registrar**, record ID, time, the lock marked **Sealed**, and **Tamper check: every record intact**. | "The Registrar is the second agent. Its ledger is append-only and hash-chained. An edit can be detected, not hidden. This is the record governance gets." |
| Click **Session record** at the top right. Scroll for three seconds. Close. | "And the session's own record: every event, in order, with the hash of the one before. Answers and names are kept out of it, in a separate table." |

Key features: Gate 0 of the workflow; a human decides, the app records; the sealed receipt; the session record as an audit trail.

---

## 6. Draft: what would happen next, without starting it (6:30 to 7:00)

| Do | Say |
|---|---|
| Click **Go to the full draft**. Point at **Start the full draft** and the line under How it runs: A live draft, about 20–22 minutes and about $6–7 at list price. | "From here the Assembler drafts the full set: the hub, six spoke documents, the machine-readable specs, the harness binding. Then nine quality checks, repairing itself up to twice, and a reader test: fifteen questions put to a fresh model with nothing but the draft." |
| Click the red **Start the full draft**. The confirmation appears: **Start a live draft?** with effort, time, cost and the cost ceiling. Click **Go back**. Do not click Start the live draft. | "It confirms the cost before it starts, and stops itself at a token ceiling or if nothing happens for 20 minutes. We won't start it today, because it takes 20 minutes and we have three. Instead, here is one that finished." |
| Click **Back to sessions** at the top left. | |

Key features: the draft runs in the background and survives the app being closed; a stopped draft keeps what it wrote, labelled by what happened to each file; nothing is pushed anywhere, results are files.

---

## 7. Files: the finished Vendor Invoice Triage run (7:00 to 9:00)

| Do | Say |
|---|---|
| Under Sessions, click **Vendor Invoice Triage** (the 4 October one, not today's). The route lands on Files. | "Same idea, same ten answers, run live on 4 October." |
| Point at the summary at the top: **Drafted in … minutes, $6.22 at list price**, plus the check's few cents, then the checks passed and the reader test answered. Read the figures as the screen shows them; the run took about 20 minutes of wall time. | "About twenty minutes. Six dollars and change. Nine of nine quality checks passed after one self-repair. Fifteen reader questions; the five a fresh reader couldn't answer became decisions still owed, each with an owner." |
| Scroll the groups: **For the requester** (the brief), **For the line owner** (the decision memo), **For the Risk Officer and the Board** (gates view, gate report), **For everyone** (catalog page), **For the technical team** (hub, six spokes, machine spec, harness binding, reader test). | "Grouped by who reads them. Each reader gets the document written for them, early, instead of one document nobody reads." |
| Under **For the line owner**, click **Open** on **Decision memo**. Point at the first line, *Nothing about this agent has been demonstrated yet*, the three governing invariants VIT-INV-01 to 03, and the cost line. | "A one-page memo for the person who decides at the next gate. Generated from the set, no free text, and it says what has and hasn't been demonstrated. Nothing, yet. That honesty is built in." |
| Click **Back to your files**. Under **For the technical team**, click **Open** on **PRD hub (H0–H14)**. Switch on **Details** at the top right. Scroll to H4, the governing invariants. | "Every statement carries a tag. Solid underline: the requester's own words. Dotted: drafted, for a named person to confirm. [open]: still to be filled in by a named person. With Details on you see the raw tags, [SRC interview q4]. An untagged sentence is a defect the quality checks catch." |
| Switch Details off. Back to your files. Scroll to **Quality checks** (9, 7 must pass) and **Decisions still owed**. | "Nine checks, and the list of what a person still has to decide. The set never pretends to be finished." |
| Click **Save** on the brief. Show the three choices: Word, PDF, Markdown. Press Esc. Point at **Save all files** and **Shared folder**. | "Word, PDF or Markdown, or everything as one zip, or straight to a shared folder. The requester's own answers never go to the shared folder." |

Key features: the summary line (time, cost, checks, reader test); grouping by reader; the tags; decisions still owed; the intake record left out of the zip unless you include it.

---

## 8. Close: the ask (9:00 to 10:00)

| Do | Say |
|---|---|
| Click **Back to sessions**. Leave the Sessions list on screen. | "What you saw: a 30-minute conversation produces a brief, a sealed decision and a full PRD set for about six dollars and twenty minutes of machine time. The person decides; the machine drafts and records. Every line says where it came from." |
| | "What I'd like from you: agree that I run a pilot with two or three product owners who have a real idea on their desk. The installer and three guides exist; they need nothing but Claude Code signed in. I'll bring their sets, with the costs and the time each took, back to this group within four weeks." |
| | Say plainly what it isn't: "It's a proof of concept, not a product. It isn't code-signed yet, so the first launch warns. And the Standard it drafts to, v3.10, is delivered for review and not yet ratified by the Board." |
| Stop. Take questions. | Likely questions and short answers are in section 12. |

---

## 9. If the live check can't run

If Settings says a live draft can't run, or the check fails twice on stage, say: "The model call isn't available on this machine right now, so I'll show the rehearsal, which is the same screens with a stand-in." Then: Back to sessions, Start a session, same names with the working name **Vendor Invoice Triage rehearsal**, No, nothing yet, All on one page, leave **Rehearsal**, Start the session, paste the answers, Make the brief, Check for missing information (the stand-in asks three, in a second), answer one, I don't know on one, dismiss one, Record the decision, then section 5 as written. Skip section 6 and go straight to the 4 October session for section 7. A rehearsal's files are about the Registrar, not the idea, so don't open them.

If the app itself won't open: the four guides in `apps/prd-studio/docs/` show every screen, and the 4 October set is on disk under the app's data folder. Walk the Why write a PRD? page in a browser instead; it carries the real excerpts from the 3 October run.

---

## 10. The ten answers, ready to paste

One paragraph each. No Return inside an answer. They meet the information threshold as written and avoid the words that route a session to Legal.

| No. | Answer |
|---|---|
| 1 | Sort incoming vendor invoices, match each to a purchase order, and put the ones that don't match into a queue for us to look at. |
| 2 | Two AP analysts, for the controller and the vendors who are waiting to be paid. |
| 3 | It would read invoices from the AP mailbox and the PO system. It should not write to the ledger or pay anything; it would only put items in a queue. |
| 4 | It must never approve or release a payment, and never change a PO. |
| 5 | A vendor could be paid late; the controller could get a wrong number in month-end. |
| 6 | No, it's about invoices, not people. |
| 7 | US and UK offices; our own vendors' data, no client data. |
| 8 | Background; it would just fill the queue. |
| 9 | The month-end backlog is smaller and fewer late-payment complaints. |
| 10 | There is a process page on the AP SharePoint. |

---

## 11. Answers for the follow-ups the check may ask

The live check's questions differ run to run, from none to eight. Paste the matching answer; click I don't know for anything else that isn't on a core question (1, 2, 4, 6, 7).

| If it asks about | Paste |
|---|---|
| how the work is done today (q1) | Today an analyst opens each invoice, looks up the PO by hand and emails the buyer when they do not match. |
| which steps the agent takes over (q1) | The sorting and the matching to purchase orders. The analysts would still work every mismatch by hand. |
| what problem the work causes today (q1) | The matching is slow and done by hand, so mismatches are found late and some vendors are paid late. |
| who checks the queue and signs off (q2) | The two AP analysts work through the queue; the controller is the person who signs off. |
| whether it sends anything outside (q3) | Nothing. It only puts items in a queue for the AP analysts; it sends no email or notice to a vendor or a colleague. |
| what makes releasing a payment unacceptable (q4) | Paying a vendor is the controller's decision under our payment controls; releasing one without that would break the control. |
| never, or allowed with sign-off (q4) | Never, even with sign-off: a person releases every payment. |
| whether a person checks the output first (q5) | Yes: an AP analyst works every item in the queue before anything reaches a vendor. |
| information about identifiable people (q6) | Only the vendor contact names and email addresses on the invoices; it decides nothing about them. |
| where the data must stay (q7) | No residency rule is known; the data stays in our own systems. |
| what starts it (q8) | Each new invoice that arrives in the AP mailbox. |
| today's figure or a target (q9) | About 300 unmatched invoices at month-end today; the aim is under 100. |
| where the written process is kept (q10) | On the AP team site in SharePoint, under Processes. |

---

## 12. Questions they may ask

| Question | Answer |
|---|---|
| What does it cost? | About $6 to $7 per full draft at list price and 4 cents for the check, measured on two live runs at medium effort. A person's time: about 30 minutes with the requester, then 20 minutes unattended. |
| Where does the data go? | The session stays on the operator's computer. The model calls go to Anthropic through Claude Code, signed in to the operator's account. Nothing is pushed to a repository and no network port is opened. The requester's own words never go to the shared folder. |
| Can it decide the risk tier? | No, by design. It drafts the tier, form and class as [draft] for the AI Risk Officer. The Standard puts that decision with a named person. |
| What if the model gets it wrong? | Every line is tagged with its source or marked as drafted. Nine quality checks run, including one that fails on any untagged sentence. A fresh reader with nothing but the draft answers fifteen questions; what it can't answer becomes a decision still owed, with an owner. |
| Is it secure? | It's a proof of concept. The screens run sandboxed with a strict content policy; the model calls run with no tools, no memory and no project settings. It isn't code-signed yet. A security review is a Gate 3 item before any wider rollout. |
| Who approves the pilot's decisions? | The real line owner for each idea, recorded with a Board member's identifier, exactly as on screen. The Registrar's ledger is the record. |
| How is this different from asking ChatGPT to write a PRD? | Three things: the questions and the document structure are fixed by our Standard, not improvised; the model can only ask or draft, never decide; and the decision and every source line are on a tamper-evident record. |
| What would it take to roll out? | The pilot first. Then code-signing, a security review, and a choice between the desktop app and running the same two agents in a hosted environment. The Standard's ratification by the Board sits on the same path. |
