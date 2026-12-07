# Testing PRD Builder 0.2.0-beta.13 by hand

About 25 minutes. Use a practice run unless a step says live. Use made-up names and ideas only.

## 1. Install it unsigned

**On a Mac.** Open the `.dmg` for your chip (`-mac-arm64` for Apple silicon, `-mac-x64` for Intel). Drag PRD Builder to Applications and open it.
- macOS says it could not verify the app. Choose **Done**, then System Settings → Privacy & Security → **Open Anyway**. On macOS 14 and earlier, Control-click the app and choose **Open**.
- Pass: it opens on Set up, and the footer says `PRD Builder 0.2.0-beta.13`.

**On Windows.** Run `PRD-Builder-0.2.0-beta.13-win-x64.exe`.
- Windows says "Windows protected your PC". Choose **More info**, then **Run anyway**.
- Pass: it installs without asking for an administrator, and opens on Set up showing the same version.

## 2. Cost is in dollars
1. In Set up, find **Spending cap**. Pass: it says US dollars and starts at 10.
2. Type `0` and Save. Pass: it refuses and asks for an amount in dollars. Type `26` and Save. Pass: it refuses, saying "up to 25". Type `25` and Save. Pass: it saves. Put 10 back.
3. Start a practice run to the Draft stop. Pass: the cost reads in dollars (`$0.00`), never in tokens.
4. Turn on **Details**. Pass: tokens appear only there.
5. Live only: during a live draft, each stage shows its own dollar figure.

## 3. Decision conditions help
1. Open Help, then Guides, then **What are decision conditions?**
2. Pass: it says what a condition is, why it matters, where conditions come from, who sets them, and gives the made-up Maple example.

## 3a. Jump to the summary
1. Open a long page: Your brief, a file in the viewer, Draft, or a Help guide. Make the window short if the page fits.
2. Pass: a **Jump to the summary** button shows at the bottom right while the end is out of sight. Choose it: the page scrolls to the end and the button goes away. On a short page it never shows.

## 3b. Add documents and diagrams
1. On Tell us, at question 1, choose **Add the document**. Pass: the button is there before any answer, in one-at-a-time and on-one-page views.
2. Add a Word file, a PDF, a Markdown file and a PNG diagram together. Pass: each is listed; Remove takes one out.
3. Add a text file renamed to `.png`. Pass: it is refused in plain words and nothing is listed.
4. Live only: draft with a PNG added. Pass: the draft refers to what the diagram shows.

## 3c. The Board member's approval
1. In a practice run, go to the Decision and press **Preview the record**. Pass: under the record, **Board approval, given outside PRD Builder** says **Practice run: no approval needed**, with no buttons and no boxes. Record it. Pass: the receipt says the same, with no yellow band.
2. Live only: preview a decision in a live session. Pass: the section says PRD Builder cannot check who approves, and has **Save the request**, **Copy the request**, **Where the approval is** and **Date they approved**. A yellow band says **Board approval not confirmed**.
3. Choose **Save the request** and save it. Open the file. Pass: it names the product, the outcome, who decided and who instructed it, shows the exact instruction, and ends with a fingerprint. Choose **Copy the request** and paste it somewhere. Pass: the same text.
4. Type a reference and today's date as `YYYY-MM-DD`. Pass: the band goes and a line says the approval will be recorded as confirmed. Type a date in the future. Pass: the band comes back and says the date is in the future. Type 129 characters in the reference. Pass: it says the reference is too long (keep it under 128 characters) and Record decision stays off until it is shorter; 128 characters records, and the receipt shows all of them. Type today's date with a full stop after it (`2026-11-22.`). Pass: the band goes and the line says the approval will be recorded as confirmed. Type `22-11-2026`. Pass: the band says `I read “22-11-2026” as the date. Dates are written year first`, with today's date as the example.
5. Record it with a reference and today's date (try it once with a full stop after the date). Pass: the receipt says **Board approval confirmed**, with the reference and the day, the same either way. Open the Session record and turn on **Details**. Pass: it shows the request's fingerprint, the same as at the foot of the saved file.
6. Record another live decision with the boxes blank. Pass: it records, and the receipt and the Session record say **Board approval not confirmed**.

## 4. "Person" and "tenant"
1. On Tell us, reach a question that uses the word "tenant" or "people".
2. Hover over the dotted word. Pass: a short explanation appears. Tab to it. Pass: it appears too.

## 5. The green or red line, and question 6
1. Answer questions 1 to 5. On question 6, type `Maybe` and wait a second. Pass: a red line says the answer reads as "I don't know" and the brief can't be made until it has a real answer.
2. Replace it with `No, it never decides about people.` Pass: the line turns green.
3. On question 6 choose **I don't know**, go on to the end, and choose **Make the brief**. Pass: the page scrolls to the reason, and Answers so far marks question 6 red. Answer 6 from there and the brief is made.
4. On a question that may stay open (such as 9), type `I don't know`. Pass: a green "Fine to leave open".

## 6. Going back, and the line before each question
1. On question 4, choose **Back**. Pass: question 3 shows your earlier answer; change it and choose **Next question**.
2. Pass: each question says "Question n of 10", and a line before it says the last answer was recorded.

## 7. Saving
1. Open Files. Choose **Save all files**.
2. Pass: while it works it says it is packaging your files into one .zip, with a progress bar. Then it says "Done. Your files are packaged in …, saved to …".
3. Beside a single file, choose **Save**. Pass: Word is first in the list, then PDF. Save one as Word and one as PDF, and open both.
4. Still on Files, choose **Save the PRD set as one document**, then Word. Pass: it says it is putting the set into one Word document, then where it was saved. Open it: a contents list comes first, then the index, the hub, S1 to S6 and the harness binding in that order, each from a new page under its title. The intake record is not in it.
5. Choose **Save the PRD set as one document**, then PDF. Pass: the same order, a contents list first, each file from a new page, and page numbers in the footer.
6. In a practice run, Pass: both file names start with PRACTICE_RUN_ and each page says it is a practice run.

## 8. Only the owner deletes
1. Open Set up. Under Owner, type `short` and choose **Set passphrase**. Pass: it says the passphrase must be at least 8 characters.
2. Type `owner test passphrase` and choose **Set passphrase**. Pass: it says the passphrase is set and deleting is unlocked, and a Lock button appears.
3. Choose **Lock**. Open a session's record. Pass: there is no Delete this session button; there is "Owner only" and a box for the owner passphrase.
4. Type a wrong passphrase and choose **Unlock**. Pass: "That passphrase is not right." and still no Delete button. Do it five times in a row. Pass: the fifth says to try again in about 30 seconds, and even the right passphrase waits.
5. After the wait, type the right passphrase and choose **Unlock**. Pass: Delete this session and Lock appear. Delete asks for the working name as before.
6. Choose **Lock**, then quit and open PRD Builder again and look at the record. Pass: locked each time; closing the app also locks it.
7. In Set up, choose **Change passphrase** with a wrong current passphrase. Pass: refused. With the right one, it changes. Remove it with the current one. Pass: the record then says no passphrase is set and points to Set up.
8. If the owner record is ever damaged, Set up and the record say so, and delete stays closed. The only reset is to close PRD Builder and delete the `owner_passphrase` row from the `settings` table of `prd-builder.db` in the data folder, with a database tool.
9. The Playwright specs for this (`e2e/screens-results.spec.ts`, the delete and record tests) ran against the browser build at all four widths on 3 November 2026. They use the mock bridge, not Electron: still try steps 1 to 8 in the installed app.
