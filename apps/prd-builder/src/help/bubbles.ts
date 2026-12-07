// The words of every information bubble (B7): for each control, or group of controls that make one choice, what it
// does, the options, and what happens when you choose it. One entry per bubble, so the Help panel can list them all and
// tests/bubbles.test.tsx can check that no control on a finished screen is without one. Plain words and short sentences,
// for someone new to PRDs and to AI; each sentence says what the app really does (the screens' code and decisions D1–D60).

export interface Bubble {
  /** The control's name, as the screen says it. */
  title: string
  /** Where it is, for the Help panel's list. */
  where: string
  /** What it does. */
  does: string
  /** The options it gives. */
  options: string
  /** What happens when you choose it, and what that means for you. */
  then: string
  /** The three parts' own headings, where the usual ones do not fit (a question is answered, not chosen). */
  labels?: { does: string; options: string; then: string }
}

/** The headings of a question's bubble on Tell us. */
const QUESTION = { does: 'What it asks', options: 'How to answer', then: 'What your answer does' }
// The Assembler's own reasons a core question can't be left as "I don't know" (sufficiency.py CORE_WHY), and the line
// every open, non-core question shares.
const WAITS = '“I don’t know” is recorded, but the one-page brief waits for a real answer here, unless a document you add ' +
  'covers it: '
const OPEN = 'If you don’t know yet, say so; the draft marks it open.'
// The information threshold's rules, the Assembler's (sufficiency.py: CORE, ALWAYS_ASKED, CLOSED, MIN_ANSWER_WORDS,
// closed_answer, _question: a document section carries a question answered "I don't know", but never q6), said the same
// way on Tell us and on the Brief (review U-01).
const THRESHOLD_RULES = 'Each question needs an answer of at least two words, or a document that covers it; questions 8 ' +
  'and 10 can be answered in a word, such as “Background” or “No”. Question 6 is answered by the requester alone, ' +
  'starting with Yes or No. Questions 1, 2, 4 and 7 can’t be left as “I don’t know” unless a document covers them, and ' +
  'question 6 never can. A placeholder such as “TBD” counts as “I don’t know”. '

// What the intake record holds (interview.py packet; on a document way in, the W0 stage drafts it: review Y-05).
const INTAKE_HOLDS = 'The intake record names the requester and quotes their answers word for word. When the idea came ' +
  'in through the questions, it also lists the follow-up questions with their answers and your reasons for dismissing any.'

export const BUBBLES = {
  'help.guides': {
    title: 'Guides',
    where: 'Help',
    does: 'Lists the guides you can read here, in plain words: why a PRD is worth writing, and your first PRD, step by step.',
    options: 'Press a guide’s name to open it in this panel. Back to Help returns to this list.',
    then: 'Reading changes nothing. Read me first and How to install PRD Builder are separate documents, being rewritten.'
  },
  'help.back': {
    title: 'Back to Help',
    where: 'Help',
    does: 'Closes the guide and goes back to Help’s contents.',
    options: 'Use it when you have finished reading. Close shuts Help altogether.',
    then: 'Nothing changes.'
  },
  'header.help': {
    title: 'Help',
    where: 'Every screen, top right',
    does: 'Opens the help panel: what a PRD is, the seven steps and how long each takes, and what the buttons do, in the ' +
      'words of their information buttons.',
    options: 'Open it from any screen. Close it with Close or the Esc key.',
    then: 'Nothing on the screen behind it changes, and nothing you have typed is lost.'
  },
  'header.details': {
    title: 'Details',
    where: 'Every screen, top right',
    does: 'Shows or hides technical detail: the raw tags beside each statement in a document, section and check names, ' +
      'record fingerprints, the event log, model names, and where files are kept.',
    options: 'On: the technical detail shows on every screen. Off: it is hidden, so the screens are simpler to read with someone else.',
    then: 'Only what the screens show changes. Your sessions, answers and files stay the same. The choice is kept on this computer.'
  },
  route: {
    title: 'The steps',
    where: 'Every screen, under the header',
    does: 'Shows the seven steps to a finished PRD and where you are: Set up, Start, Tell us, Brief, Decision, Draft and ' +
      'Files. Each step says how long it takes. In a narrow window, Route opens the full list.',
    options: 'Click a step marked done to open it again. Steps still to come open in turn, as the one before them finishes.',
    then: 'You can look back at an earlier step; in Tell us you can also change an answer, while Start shows what was ' +
      'recorded. The step where you are stays one click away, from Set up too. If you change an answer after the decision, ' +
      'the decision has to be made again before the full draft. On Start, leaving before you start the session does not keep it.'
  },
  back: {
    title: 'Back to sessions',
    where: 'Every screen but Sessions, top left',
    does: 'Takes you to the list of your sessions.',
    options: 'Use it from any screen. To carry on, open the session again from the list: it opens at the step it has reached.',
    then: 'What you have typed is saved first. An answer over 20,000 characters, which can’t be saved, or a decision not yet recorded, is kept only ' +
      'until you quit PRD Builder. On Start, a session you have not started yet is not kept.'
  },
  'session.record': {
    title: 'Session record',
    where: 'Start looked back at, Decision, Draft and Files, beside the heading',
    does: 'Opens the session’s record: what happened, in order, with a tamper check; the answers word for word; and the ' +
      'decision’s receipt once there is one.',
    options: 'Open it from those steps; Continue the session takes you to the step the session is at. The record is ' +
      'also where you delete the session: you type its working name to confirm.',
    then: 'Opening it changes nothing. Deleting removes the requester’s answers and name, PRD Builder’s copies of your ' +
      'documents and the drafted files from this computer; the Registrar’s record of a decision, any shared copy and any ' +
      'copy you saved stay.'
  },
  'setup.operator': {
    title: 'You, the operator',
    where: 'Set up',
    does: 'Records who is at the keyboard. Each session notes who typed it in; the person who approves is named separately ' +
      'at each decision.',
    options: 'Type your name, and your role if you like, such as AI Product Owner. Your name is needed before your first session.',
    then: 'Start fills in your name for each new session, and you can change it there. Sessions already recorded keep the ' +
      'name they were recorded with.'
  },
  'setup.sharedFolder': {
    title: 'Shared folder',
    where: 'Set up',
    does: 'Chooses a folder where you can copy the files of a finished live draft for others to open, such as a team ' +
      'OneDrive or SharePoint folder on this computer.',
    options: 'Choose a folder, or leave it unset: your files stay on this computer until you copy them from the Files step. ' +
      'It can’t be inside PRD Builder’s own folder.',
    then: 'Nothing is copied until you ask. A copy holds the drafted documents and their checks, and the intake record only ' +
      'if you include it; never the requester’s own answers or the transcript. Each copy goes into a folder named PRD ' +
      'Builder inside it, with a folder for each working name and run. It never replaces a copy already there, and a ' +
      'practice run is never copied. Anyone who can open the folder can read the copy.'
  },
  'setup.modelsFile': {
    title: 'Models file',
    where: 'Set up',
    does: 'Chooses which AI models a live draft uses, and at what effort. PRD Builder’s own file uses Claude Opus 5.5 for ' +
      'the draft and Claude Sonnet 5.5 for the check for missing information, at high effort.',
    options: 'Keep PRD Builder’s own, or choose a models file someone has prepared for you; Use PRD Builder’s own goes back ' +
      'to it. A file PRD Builder can’t read, or whose effort it doesn’t know, is refused and nothing changes.',
    then: 'The models and the effort set how long a live draft takes and what it costs. Nothing is measured yet at high ' +
      'effort, so expect more than at medium effort, where an interview draft took about 20–22 minutes and $6–7 at list ' +
      'price. With documents a draft can take about twice as long and cost $20 or more, from one measured run. A ' +
      'practice run uses stand-in models whatever this says, and costs nothing.'
  },
  'setup.live': {
    title: 'Live drafts',
    where: 'Set up',
    does: 'Shows whether a live draft can run on this computer: the claude command is installed, and the models file ' +
      'names a model, at an effort Claude Code knows, for every stage and for the check for missing information.',
    options: 'Check again after installing Claude Code, or after choosing another models file.',
    then: 'When a live draft can run, Start offers Live as well as Practice run. A live draft calls AI models, which costs ' +
      'money; a practice run calls none and costs nothing. PRD Builder can’t tell whether Claude Code is signed in: if it ' +
      'isn’t, the first live step fails and says so, and nothing is charged.'
  },
  'setup.ceiling': {
    title: 'Spending cap',
    where: 'Set up',
    does: 'Sets the most a live draft may cost, in US dollars at list price. The draft is watched as it runs, and stops by ' +
      'itself once its cost reaches this amount.',
    options: 'Type an amount in dollars, more than 0 and up to 25. PRD Builder starts at $10.',
    then: 'A lower cap limits what a draft can cost, though the step that is working when it is stopped is still charged. ' +
      'A draft stopped this way is unfinished and has to be started again. A practice run calls no model, so the cap ' +
      'doesn’t come into it.'
  },
  'setup.boardMember': {
    title: 'AI Governance Board member',
    where: 'Set up',
    does: 'Keeps the identifier of the Board member who usually authorizes your decisions, such as aigb-dreed.',
    options: 'Optional. Type it as the Board uses it, on one line, then save. Leave it empty if it differs every time.',
    then: 'It is filled in at each decision, where you can change it. It is kept on this computer with your own name, not ' +
      'in any session, and the Registrar records only what the decision says.'
  },
  'setup.approvers': {
    title: 'Approvers',
    where: 'Set up',
    does: 'Keeps the list of people who are authorised to decide, each with a name, a role and the identifier the AI Governance ' +
      'Board uses for them.',
    options: 'Type the three, then choose Add approver. Choose Edit to change an entry or Remove to take it off the list. Each ' +
      'change is saved at once. The list holds up to 25 people.',
    then: 'The Decision lets you choose a person from the list, which fills in their name, role and identifier together. A ' +
      'decision by someone who is not on the list can still be recorded, but the receipt and the Session record say so. The ' +
      'list is kept on this computer and anyone who can open PRD Builder can change it, so it does not prove who decided.'
  },
  'setup.owner': {
    title: 'Owner passphrase',
    where: 'Set up',
    does: 'Keeps the passphrase that lets only the owner delete sessions. PRD Builder stores a scrambled form of it on ' +
      'this computer, never the passphrase itself.',
    options: 'Type a passphrase of 8 to 200 characters and choose Set passphrase. To change it, type the current one too; ' +
      'to remove it, type the current one and choose Remove passphrase. Lock puts the lock back on at once.',
    then: 'With no passphrase set, nobody can delete a session. The first passphrase needs no check, because PRD Builder is ' +
      'for one person on one computer. A forgotten passphrase can’t be recovered: someone with access to this computer’s ' +
      'PRD Builder data folder can reset it. After five wrong tries in a row, further tries wait, for longer each time. This ' +
      'guards against accidental or casual deletion by other people using the app. It does not protect against someone ' +
      'who can open the files on this computer.'
  },
  'setup.save': {
    title: 'Save',
    where: 'Set up',
    does: 'Saves your name, your role and the cost ceiling. The shared folder and the models file are saved as soon as you ' +
      'choose them.',
    options: 'Save after any change here. The first time, the button reads Save and continue.',
    then: 'The settings apply from now on, to every session on this computer. The first time, it takes you to Sessions, ' +
      'where you start your first PRD.'
  },
  'home.start': {
    title: 'Start a session',
    where: 'Sessions',
    does: 'Opens Start, where you say who is here and how the idea will be told: ten plain questions, or a document.',
    options: 'Start one with the person who has the idea beside you. Until Set up is done it is dimmed, and pressing it ' +
      'takes you to Open Set up, just above; once you have saved there, you come back here and it lights up.',
    then: 'Nothing is saved until you press Start the session on the next screen. From then on the session keeps its ' +
      'place, so you can stop and come back to it from this list.'
  },
  'home.whatIsPrd': {
    title: 'What is a PRD?',
    where: 'Sessions',
    does: 'Opens a short explanation of what a PRD is, and of what PRD Builder checks.',
    options: 'Open it whenever you like; Close or the Esc key shuts it. Help, top right, has the same and more.',
    then: 'Nothing changes: it only explains.'
  },
  'home.sessions': {
    title: 'Sessions',
    where: 'Sessions',
    does: 'Lists every PRD Builder session on this computer, with where each stands on the seven steps and the step it ' +
      'is at now.',
    options: 'Click a session’s name to open it at the step it has reached. A practice run is marked as one.',
    then: 'Opening a session changes none of its answers, documents or decisions. A session stays in this list until you ' +
      'delete it from its session record.'
  },
  'home.setup': {
    title: 'Set up',
    where: 'Sessions, above Start a session',
    does: 'Opens Set up, where you give your name and role, choose the shared folder and the models file, set the cost ' +
      'ceiling, and see whether a live draft can run here.',
    options: 'Until Set up is done this reads Open Set up, and Start a session waits for it. Afterwards it reads Change ' +
      'Set up: open it whenever something about this computer changes. Once Set up is done, the Set up step on the route ' +
      'opens the same page too.',
    then: 'Changes apply from then on, to every session on this computer; sessions already recorded keep what they recorded.'
  },
  // Start (Start.tsx). Who is here, and whether the session is a practice run, are recorded when it starts and never
  // changed: no sidecar call changes them. A practice run's check and draft are canned (service/rehearsal/README.md).
  'start.decider': {
    title: 'Who will decide',
    where: 'Start',
    does: 'Names the person expected to make the decision on this idea, and their role, if you know already.',
    options: 'Optional. Often the owner of the requester’s business line. Leave it empty if you don’t know yet.',
    then: 'It is filled in at the Decision, where you can change it; the decision records only what is confirmed there. ' +
      'It is kept with this session, and deleting the session removes it.'
  },
  'start.whatIsPrd': {
    title: 'What is a PRD?',
    where: 'Start',
    does: 'Opens a short explanation of what a PRD is, and of what PRD Builder checks.',
    options: 'Open it whenever you like; Close or the Esc key shuts it. Help, top right, has the same and more.',
    then: 'Nothing changes: it only explains. What you have typed on Start stays as it is.'
  },
  'start.requester': {
    title: 'The person with the idea',
    where: 'Start',
    does: 'Names the person whose idea this is. The questions are theirs to answer; you type what they say.',
    options: 'Type their name as it should appear on the record. It is needed to start the session.',
    then: 'The recording notice below names them. The session keeps their name, and what they say word for word, as ' +
      'their personal data on this computer. In a live session the AI models also read what they say, for the check ' +
      'and the draft, and the draft’s models read their name too, from the intake record. Deleting the session removes ' +
      'both from this computer; a copy already in the shared folder stays.'
  },
  'start.businessLine': {
    title: 'Their business line',
    where: 'Start',
    does: 'Records the part of the firm the idea is for, as the person with the idea puts it.',
    options: 'A few words are enough. It is needed to start the session.',
    then: 'It is kept with the session and shown when you look back at Start. It doesn’t change the questions, the checks ' +
      'or the draft.'
  },
  'start.product': {
    title: 'A working name for the idea',
    where: 'Start',
    does: 'Gives the idea a short name, so you can tell this session from the others.',
    options: 'Short is fine, like Project Meridian. Use letters and numbers: the files are named from it.',
    then: 'It names the session on Sessions. The drafted files, their shared copies and the decision record are named ' +
      'from it too. It stays as typed once the session starts.'
  },
  'start.operator': {
    title: 'Operator',
    where: 'Start',
    does: 'Records who is at the keyboard for this session: usually you, typing in what the person with the idea says.',
    options: 'It is filled in from Set up. Change it if someone else is typing this time. It is needed to start the session.',
    then: 'The session keeps this name. A change here is for this session only: Set up keeps your name for the next one. ' +
      'The person who approves the request is named separately, at the decision.'
  },
  'start.written': {
    title: 'Is anything written down already?',
    where: 'Start',
    does: 'Chooses how the idea comes in: from a document someone has already written, or from the person’s answers to ' +
      'ten plain questions.',
    options: 'Yes, a document: an Add a document button appears on this page. PRD Builder reads it on this computer, without AI, shows what it ' +
      'covers, then asks only the questions it leaves open. No, nothing yet: the ten questions, one at a time or all on ' +
      'one page. Either way, you can add a document later, up to the screen where you make the brief.',
    then: 'A document means fewer questions, though question 6, about decisions about people, is always asked. The ' +
      'document is copied into the session on this computer; in a live session its text also goes to the AI models, ' +
      'for the check and the draft. If you choose No and a document turns up, you can still add it on Tell us, at any question.'
  },
  'start.pace': {
    title: 'One at a time, or all on one page?',
    where: 'Start',
    does: 'Chooses how the ten questions are shown.',
    options: 'One at a time: the AI notice on its own screen, then each question in turn, best with the person beside ' +
      'you. All on one page: the notice at the top and all ten questions together, for answers already known or an ' +
      'earlier conversation typed up.',
    then: 'The questions, and what is made from the answers, are the same either way. On one page, a question left blank ' +
      'is recorded as “I don’t know”. On Tell us you can switch between the two until a document is added. A document can be added at any question; the questions it leaves open are then asked from the document’s list, with no switch.'
  },
  'start.mode': {
    title: 'How the full draft runs',
    where: 'Start',
    does: 'Says whether this session is a practice run or live, for the check for missing information and the full ' +
      'draft. Where Live can’t run on this computer, every session is a practice run.',
    options: 'Practice run: no AI model runs and nothing is charged. Stand-ins replay a finished example, so the check’s ' +
      'questions are pre-written and the drafted documents describe an example product, not your idea. When the idea ' +
      'comes in through the ten questions, the intake record is made from your answers. Use it to learn the steps, or ' +
      'to show them. Live: the models in Set up’s models file do the work for real; it is offered only when Set up ' +
      'shows a live draft can run here.',
    then: 'The choice is kept, so a practice run can’t become live later; start a new session for that. Live costs money: ' +
      'each check for missing information about 4 cents at medium effort (not yet measured at high), measured on ten answers and more with a ' +
      'long document, and the full draft what the Live choice shows, once a named person approves and you confirm. A ' +
      'practice run’s files are never copied to the shared folder.'
  },
  'start.addDocument': {
    title: 'Add a document',
    where: 'Start',
    does: 'Starts the session, then opens a window to choose the file the idea is written in, and copies it into the session.',
    options: 'Fill in the four boxes under Who’s here first; if one is missing, it says which and nothing is started. ' +
      'Choose one or more files in the window. If you close the window without choosing, the session is still started.',
    then: 'Tell us opens next: with a document added, you read it and see what it covers, then answer only the questions ' +
      'it leaves open. With none added, Tell us has its own Add a document button. The copy is kept with the session on ' +
      'this computer, and your own file is untouched; in a live session its text also goes to the AI models.'
  },
  'start.start': {
    title: 'Start the session',
    where: 'Start',
    does: 'Starts the session with what this page records, then opens Tell us.',
    options: 'Fill in the four boxes under Who’s here and choose a way in first. If something is missing, it says what, ' +
      'and nothing is saved.',
    then: 'The session is saved on this computer and listed on Sessions, so you can stop and come back to it. Who is here, ' +
      'and whether it is a practice run, can’t be changed afterwards. Leave Start without pressing it and nothing is kept. (With “Yes, a document”, Add a document starts the session instead.)'
  },
  'start.return': {
    title: 'Return to the current step',
    where: 'Start',
    does: 'Takes you back to the step this session is at now.',
    options: 'Use it when you have finished looking at what was recorded at the start. The route above does the same.',
    then: 'It only takes you there. What was recorded at the start, and the session’s answers, documents and decisions, ' +
      'stay as they are.'
  },
  // Tell us: one bubble after each of the Assembler's ten questions (interview.py SCRIPT). How to answer follows the
  // Assembler's rules (sufficiency.py: core questions, q6 a plain yes or no first, hedges refused) and its rubric
  // (rubric/sufficiency.yaml); what the answer does names the PRD sections it feeds (SECTION_QUESTIONS, SECTION_NAMES).
  'tell.q1': {
    title: 'Question 1: the task', where: 'Tell us', labels: QUESTION,
    does: 'What you want the agent to do, described the way you would to a new colleague.',
    options: 'In a few plain sentences, say what comes in, what the agent does with it, and what it hands back, and to ' +
      'whom. ' + WAITS + 'the people who decide need to know what the agent would do.',
    then: 'It opens the one-page brief, and the draft builds the PRD’s problem statement, purpose and requirements on it.'
  },
  'tell.q2': {
    title: 'Question 2: who does it today', where: 'Tell us', labels: QUESTION,
    does: 'Who does this work now, and for whom.',
    options: 'Name the team or role that does it and the people it is for, such as “the lease administration team, for ' +
      'occupier clients”. ' + WAITS + 'who does the work today, and for whom, shows who owns it and who it reaches.',
    then: 'It goes into the one-page brief, and into the PRD’s problem statement, its users and stakeholders, and its user journeys.'
  },
  'tell.q3': {
    title: 'Question 3: systems and data', where: 'Tell us', labels: QUESTION,
    does: 'Which systems, documents or data the agent would read, and whether it would change any of them or send anything to anyone.',
    options: 'List what it reads, such as the lease database or the invoices folder, then say plainly what it would write, ' +
      'change or send, and to whom. ' + OPEN,
    then: 'It sets what the agent may touch. The draft builds the PRD’s delegation of authority, architecture, agent roster ' +
      'and agent identity on it.'
  },
  'tell.q4': {
    title: 'Question 4: what it must never do', where: 'Tell us', labels: QUESTION,
    does: 'The one thing the agent must never do, even if someone asks it to.',
    options: 'Say it as a rule, using the word must, such as “It must never approve a payment” or “It must not email a ' +
      'client”. Name a specific action, not a quality such as “be accurate”. Say why it would be unacceptable, and whether ' +
      'it is never allowed or allowed only when a named person approves it each time. ' + WAITS +
      'what it must never do is the first boundary every reviewer works from.',
    then: 'It goes into the one-page brief and becomes the PRD’s governing invariants and action boundaries, and part of its threat model.'
  },
  'tell.q5': {
    title: 'Question 5: who is affected', where: 'Tell us', labels: QUESTION,
    does: 'Who would be affected if the agent got something wrong.',
    options: 'Name them, such as a colleague, a client, a tenant, a counterparty or someone applying for something, and say ' +
      'how they would be affected. ' + OPEN,
    then: 'It goes into the PRD’s users and stakeholders, its user journeys and its threat model, so reviewers can weigh the harm.'
  },
  'tell.q6': {
    title: 'Question 6: decisions about people', where: 'Tell us', labels: QUESTION,
    does: 'Whether the agent would decide, or influence a decision, about a person: hiring, housing, credit, insurance, ' +
      'benefits, health or legal status.',
    options: 'Start with a plain Yes or No, then say what kind of decision it is and who it is about, such as “Yes, it ' +
      'screens rental applications from tenants”, and whether it handles information about identifiable people. An answer ' +
      'that starts with “maybe” or “it depends” doesn’t count. It is always asked, even when you bring a document, and the ' +
      'brief waits for a real answer.',
    then: 'Your words decide whether Legal and the Data Protection Officer review the request first. The Assembler reads ' +
      'this answer, your answers to questions 1, 3 and 5, and any follow-up answers for decisions about people, such as ' +
      'hiring, housing, tenant screening, credit, insurance, benefits, health or legal status; a plain “Yes” on its own ' +
      'names none, so say which. The answer goes into the PRD’s regulatory and professional frame.'
  },
  'tell.q7': {
    title: 'Question 7: where, and whose data', where: 'Tell us', labels: QUESTION,
    does: 'Where in the world the agent would run, and whose data it would use.',
    options: 'Name the countries or regions and the clients or groups whose data is involved, such as “UK and Ireland, for ' +
      'one occupier client”. ' + WAITS + 'where it runs and whose data it uses decide which laws and client terms apply.',
    then: 'It goes into the PRD’s constraints and open questions, its regulatory frame, and where each rule applies.'
  },
  'tell.q8': {
    title: 'Question 8: directly or in the background', where: 'Tell us', labels: QUESTION,
    does: 'Whether the agent would talk to people directly or work out of sight.',
    options: 'Say directly or in the background, and with whom or where, such as “in the background; results go into a ' +
      'weekly report”. A single word such as “Background” is enough. ' + OPEN,
    then: 'It goes into the PRD’s user journeys, its delegation of authority and its runtime controls.'
  },
  'tell.q9': {
    title: 'Question 9: how you would know it works', where: 'Tell us', labels: QUESTION,
    does: 'What would be different a quarter later if the agent worked.',
    options: 'Give something you could check, such as “invoices coded in a day, not a week” or “fewer than 2 in 100 sent ' +
      'back”. ' + OPEN,
    then: 'It becomes the PRD’s purpose and objectives, its success and release criteria, and its evaluation plan: how a ' +
      'reviewer will know the agent is right.'
  },
  'tell.q10': {
    title: 'Question 10: anything written already', where: 'Tell us', labels: QUESTION,
    does: 'Whether a document, spreadsheet or process page already describes the work.',
    options: 'Say yes or no, and what and where it is, such as “Yes, the coding guide on the Finance SharePoint”. If you say ' +
      'yes, you can add the document here.',
    then: 'A document you add is read with your answers, and the brief shows what it covers. One you only name is recorded ' +
      'in your answer.'
  },
  // Tell us, beyond the questions themselves (Questions.tsx, OneAtATime.tsx, OnePage.tsx, FromDocument.tsx, Tell.tsx). The
  // checks on an answer are the Assembler's fixed patterns (adapter.check); the brief is made from the answers without a
  // model; the information threshold is the Assembler's sufficiency.check, read before the brief (useAnswers.ts makeBrief).
  'tell.begin': {
    title: 'Start the questions',
    where: 'Tell us',
    does: 'Shows question 1. The notice above it tells the person with the idea that they are talking to an AI system, ' +
      'which drafts a record for people to confirm and decides nothing.',
    options: 'Read the notice together first. It stays at the top of every question and can’t be hidden.',
    then: 'The questions begin, one at a time. Nothing is recorded until you give an answer.'
  },
  'tell.view': {
    title: 'Show all on one page, or one at a time',
    where: 'Tell us',
    does: 'Switches how the ten questions are shown.',
    options: 'One at a time: one question on screen, with Back, Next question and I don’t know. All on one page: every ' +
      'question at once, each answer checked and saved as you leave its box.',
    then: 'What you have typed stays as it is, saved or not. The questions, and the brief made from them, are the same ' +
      'either way.'
  },
  'tell.back': {
    title: 'Back',
    where: 'Tell us',
    does: 'Shows the question before this one.',
    options: 'Use it to look at or change an earlier answer. Answers so far takes you to any question already answered.',
    then: 'What you typed here stays on screen, not saved yet. It is saved when you press Next question on it, or when ' +
      'you leave Tell us; an answer over 20,000 characters is kept, unsaved, until you quit PRD Builder.'
  },
  'tell.next': {
    title: 'Next question',
    where: 'Tell us',
    does: 'Checks this answer, saves it word for word, and shows the next question.',
    options: 'Press it once the answer is in the box. If the checks add a note, such as the review by Legal and the Data ' +
      'Protection Officer for decisions about people, it stops so you can read it; press it again to go on.',
    then: 'The checks are the Assembler’s fixed rules, not an AI model, and they never judge the idea. Words that can’t ' +
      'be saved, such as an answer over 20,000 characters, stay on screen with what to change.'
  },
  'tell.dontKnow': {
    title: 'I don’t know',
    where: 'Tell us',
    does: 'Records “I don’t know” for this question, whatever is in the box, and goes on to the next one. On the last ' +
      'question, and on a question you came back from the Brief to fix, it stays there, so making the brief is your own ' +
      'step: press Make the brief.',
    options: 'Use it when nobody knows yet: it is a fine answer.',
    then: 'For questions 1, 2, 4, 6 and 7 the brief waits for a real answer, unless a document you add covers the ' +
      'question; question 6 always needs the requester’s. For any other question, the draft marks it open for someone ' +
      'to answer later.'
  },
  'tell.makeBrief': {
    title: 'Make the brief',
    where: 'Tell us',
    does: 'Saves every answer you changed, on any question, then makes the brief from them, in seconds and without an ' +
      'AI model.',
    options: 'Press it after the last question, or on the page of all ten, where a blank is recorded as “I don’t know”. ' +
      'If an answer can’t be saved, or a new note needs reading, it stops at that question first.',
    then: 'At Tell us, it reads the information threshold first: if a question blocks it, the session stays here and the ' +
      'screen shows which, and why; otherwise the session moves to the Brief. From a later step it only makes the ' +
      'brief again.'
  },
  'tell.soFar': {
    title: 'Answers so far',
    where: 'Tell us',
    does: 'Lists the questions with what is recorded for each, and marks the one on screen.',
    options: 'Click a question already answered to go back to it. In a narrow window, the list folds out under the buttons.',
    then: 'Going back changes nothing saved. What you typed on the question you leave stays on screen, and is saved ' +
      'when you press Next question on it, or when you leave Tell us; an answer over 20,000 characters is kept, unsaved, until you quit PRD Builder.'
  },
  'tell.threshold': {
    title: 'The information threshold',
    where: 'Tell us',
    does: 'Shows whether the answers are enough to make the brief, by the Assembler’s fixed rules. No AI model decides it.',
    options: THRESHOLD_RULES + 'Where it shows Answer question N, that takes you to the first question that blocks.',
    then: 'At Tell us, until it is met, Make the brief stops here and the session stays at Tell us. Once it is met, ' +
      'Make the brief makes the brief and moves the session to the Brief.'
  },
  'tell.document': {
    title: 'Your document',
    where: 'Tell us',
    does: 'Lists the documents added to this session, with their sizes.',
    options: 'Remove takes a document out again before the Draft step, as long as no full draft has been started from ' +
      'the session.',
    then: 'A document taken out is no longer read with the session; your own file is untouched. If any remain, read ' +
      'them again. If a decision was already recorded, the change means a new decision before the next full draft.'
  },
  'tell.add': {
    title: 'Add a document',
    where: 'Tell us',
    does: 'Opens a window to choose the file the idea is written in, and copies it into the session.',
    options: 'Choose the file in the window that opens. Add another document if the idea is spread across more than ' +
      'one: they are read together.',
    then: 'The copy is kept with the session on this computer, and your own file is untouched. In a live session its ' +
      'text also goes to the AI models, for the check and the draft. If a decision was already recorded, adding a ' +
      'document means a new decision before the next full draft.'
  },
  'tell.read': {
    title: 'Read document',
    where: 'Tell us',
    does: 'Reads the documents on this computer and shows what they cover, in seconds and without an AI model.',
    options: 'Read them once every document is added. After adding or removing one, read them again.',
    then: 'You see which sections of a PRD the documents cover, and which of the ten questions still need an answer. ' +
      'Only those are asked, and question 6, about decisions about people, always is.'
  },
  'tell.missing': {
    title: 'Answer the missing questions',
    where: 'Tell us',
    does: 'Asks, one at a time, only the questions the documents leave open, and any the information threshold still needs.',
    options: 'Answer them with the person who has the idea. Question 6, about decisions about people, is always asked.',
    then: 'The answers are read with the documents. After the last one, Make the brief takes you to the Brief: what the ' +
      'documents cover, and a one-page brief once questions 1, 2 and 4 are answered.'
  },
  'tell.addAtQ10': {
    title: 'Add the document',
    where: 'Tell us',
    does: 'Adds the document you said is written down, so the draft reads it with these answers. A window opens to ' +
      'choose the file.',
    options: 'Add it now, and another if there is more than one. Remove takes one out again before the Draft step, as ' +
      'long as no full draft has been started.',
    then: 'On the question ways in, the first document changes how the session starts: from the document and your ' +
      'answers together, so the brief also shows what it covers. Take the last one out and it starts from the answers ' +
      'alone again. The copy is kept with the session on this computer; in a live session its text also goes to the AI ' +
      'models, for the check and the draft.'
  },
  'tell.return': {
    title: 'Return to the current step',
    where: 'Tell us',
    does: 'Takes you back to the step this session is at now.',
    options: 'Use it when you have finished looking at or changing the answers. The route above does the same.',
    then: 'Answers you changed are saved as you leave, through the same checks; an answer over 20,000 characters is kept, unsaved, until you quit PRD Builder. If a decision was ' +
      'already recorded, a changed answer or document means a new decision before the next full draft.'
  },
  // The Brief (Brief.tsx; intake/Review.tsx, the check for missing information; results/DecidedOn.tsx). The check is the
  // Assembler's review: one model call live, a stand-in in a practice run (threshold.py _setup), at most MAX_PER_MATERIAL
  // calls on the same material, and after FAILS_BEFORE_DISMISS failures it may be gone on without, with a reason.
  'brief.intake': {
    title: 'View the intake record',
    where: 'Brief',
    does: 'Opens the intake record, word for word: exactly what the approver decides on. It opens again, in full, at the ' +
      'Decision when you preview the record, before anything is recorded.',
    options: 'It starts folded, to keep the page short; open it to read the record, and fold it away again. Details shows ' +
      'its fingerprint.',
    then: 'Nothing changes. Its fingerprint goes into the decision record, and if an answer changes afterwards, the ' +
      'decision has to be recorded again.'
  },
  'brief.threshold': {
    title: 'Whether your answers are enough',
    where: 'Brief, straight after the brief',
    does: 'Says whether the answers are enough to go on to the check and the decision: the information threshold, by the ' +
      'Assembler’s fixed rules. No AI model decides it. When they are not, it lists only the questions still short.',
    options: THRESHOLD_RULES + 'Before the decision, when it isn’t met, Answer question N takes you back to Tell us to ' +
      'answer it.',
    then: 'Until it is met, the check for missing information can’t run and the decision can’t be recorded.'
  },
  'brief.check': {
    title: 'Check for missing information',
    where: 'Brief',
    does: 'Runs the Assembler’s review: an AI model reads the answers, and any document, against a fixed list of what ' +
      'each question should cover, and asks follow-up questions where something is missing or vague. It decides ' +
      'nothing and does not judge the idea.',
    options: 'Run it once the information threshold is met. It runs in the background, so you can leave the Brief and ' +
      'come back to its result. It makes at most three calls on the same answers and documents; if its call to the AI ' +
      'model fails twice, you may go on without it by recording why.',
    then: 'In a practice run a stand-in answers, so nothing is charged and the questions are pre-written. Live, it costs ' +
      'about 4 cents at medium effort (not yet measured at high), more with a long document. Each follow-up question it asks must be answered or ' +
      'dismissed before the decision.'
  },
  'brief.goOn': {
    title: 'Go on without the check',
    where: 'Brief',
    does: 'Lets the session go on to the decision without the check, once its call to the AI model has failed twice on ' +
      'the answers and documents as they are now.',
    options: 'Type why on one line, then press Go on without the check. Try the check again stays open until the check ' +
      'has made three calls on the same answers and documents.',
    then: 'Your reason is kept with the session and goes into the request the draft is made from; the session record ' +
      'notes that you went on without the check. The decision opens once nothing else holds it.'
  },
  'brief.followup': {
    title: 'Follow-up question',
    where: 'Brief',
    does: 'A question the check for missing information asks, with why it asks it.',
    options: 'Type the requester’s answer and save it, or press I don’t know, which settles it too. Or dismiss it, with ' +
      'a one-line reason of your own. Change this opens a settled one again.',
    then: 'An answer is recorded as the requester’s words, a reason as yours; both go into the intake record or, on a ' +
      'document way in, into what the go-ahead covers. The Assembler reads answered follow-ups for decisions about ' +
      'people, as it reads questions 1, 3, 5 and 6. Each must be settled before the decision.'
  },
  'brief.earlier': {
    title: 'Earlier follow-up questions',
    where: 'Brief',
    does: 'Lists follow-up questions from earlier checks, and how each was settled, if it was.',
    options: 'Open the fold to read them. They can’t be changed here.',
    then: 'Those answered or dismissed go into the intake record, or what the go-ahead covers. If a later check asks one ' +
      'again in the same words, its answer or reason is kept.'
  },
  'brief.decide': {
    title: 'Record the decision',
    where: 'Brief',
    does: 'Takes the session to the Decision step, where the approver’s decision is recorded. Nothing is decided here.',
    options: 'It opens once the information threshold is met, the check has run on the answers and documents as they ' +
      'are now or you went on without it, and each follow-up question is settled. Pressed before then, it takes you to what is still ' +
      'to do and says what.',
    then: 'The session moves to Decision, which shows what the approver decides on. From the Decision step, it takes ' +
      'you back there.'
  },
  'brief.return': {
    title: 'Return to the current step',
    where: 'Brief',
    does: 'Takes you back to the step this session is at now.',
    options: 'Use it when you have finished looking at the brief. The route above does the same.',
    then: 'It only takes you there. Looked at from a later step, the check and its follow-up questions can’t be changed here.'
  },
  // Decision (Decision.tsx; results/decision.ts; service/decision.py). The operator records, on a named approver's
  // instruction, one of the Registrar's three outcomes; the Registrar writes it, seals it and never writes it twice; the
  // app decides nothing (D16). A practice run may skip it (stops.skip_block).
  'decision.fix': {
    title: 'Go to the Brief, or to Tell us',
    where: 'Decision',
    does: 'Takes you to where the decision is held up: Tell us when an answer falls short of the information threshold, ' +
      'otherwise the Brief, for the check for missing information and its follow-up questions.',
    options: 'Settle what the line above says, then come back to record the decision. If it asks for a document, add it ' +
      'on Tell us.',
    then: 'Nothing is recorded. If the session is at the Draft step with no draft running, it comes back to the Decision ' +
      'step first.'
  },
  'decision.approver': {
    title: 'Decided by',
    where: 'Decision',
    does: 'Names the person who made the decision, and their role, and the Board member who authorized recording it. ' +
      'You record it on their instruction.',
    options: 'When Start named who will decide and Set up names your Board member, they show as one line: check them, or ' +
      'choose Change who decided to type them. Otherwise type the name and role, each on one line, for example Business ' +
      'Line Owner. PRD Builder does not check them: anyone at this keyboard can type any name. The receipt and the Session ' +
      'record say they were recorded as typed, not verified. If Set up lists approvers, you can choose one from the approved ' +
      'list, which fills in all three together; a name that is not on the list is marked as such, and can still be recorded.',
    then: 'They go into the Registrar’s record as the approver. The Registrar keeps its records permanently: deleting ' +
      'the session doesn’t remove them.'
  },
  'decision.approvers': {
    title: 'Go to Set up',
    where: 'Decision',
    does: 'Takes you to Set up, where the approver list is kept, because no approvers are listed yet.',
    options: 'Add each person who is authorised to decide, with their name, role and Board identifier, then come back to ' +
      'the Decision. Nothing you have typed here is lost.',
    then: 'Once approvers are listed, you can choose one from the approved list, and a decider who is not on it is marked ' +
      'so on the receipt and the Session record. The decision can still be recorded either way.'
  },
  'decision.instructor': {
    title: 'On the instruction of',
    where: 'Decision',
    does: 'Names the AI Governance Board member who gave the instruction to record this decision.',
    options: 'Type their identifier, as the Board uses it, on one line. Set up’s Board member fills it in; change it when ' +
      'someone else authorized this one. Choosing a person from the approved list fills it in too.',
    then: 'The Registrar records it, with the Board as the role, and keeps it permanently. PRD Builder does not check ' +
      'that this person gave the instruction; it is recorded as typed, not verified.'
  },
  'decision.outcome': {
    title: 'The decision',
    where: 'Decision',
    does: 'Records which of the Registrar’s three outcomes the approver gave.',
    options: 'Approved: the full draft can start. Approved with conditions: it can start, and the conditions are shown ' +
      'with it on Draft and Files. Returned: the draft is returned with the reason, so the answers can be revised. None is ' +
      'chosen for you.',
    then: 'Once the record is written, approved, with or without conditions, opens the full draft, unless the Registrar ' +
      'records it as a conflict with another Board member’s. Returned sends the session back to Tell us; after ' +
      'revising, a new decision is recorded.'
  },
  'decision.note': {
    title: 'Conditions, or the reason',
    where: 'Decision',
    does: 'Records the approver’s conditions, or their reason for returning it, in their words.',
    options: 'One line, as the approver gave it. Don’t name other people: the Registrar keeps its records permanently.',
    then: 'Conditions are shown with the full draft, on Draft and Files; they aren’t written into its documents. A ' +
      'reason is shown on Tell us when the requester revises. Both go into the Registrar’s record.'
  },
  'decision.preview': {
    title: 'Preview the record',
    where: 'Decision',
    does: 'Shows the exact record the Registrar will write, before anything goes to it.',
    options: 'Fill in every box above first; anything missing is named, and the cursor goes to it.',
    then: 'Nothing goes to the Registrar yet; the session record notes the preview. Read the record to the approver, ' +
      'then record it or change it. If the session is at the Draft step with no draft running, it comes back to the ' +
      'Decision step first.'
  },
  'decision.skip': {
    title: 'Skip in a practice run',
    where: 'Decision',
    does: 'Goes on to the full draft without a decision, which only a practice run may do.',
    options: 'Use it to walk through the steps without an approver. A live session can’t skip.',
    then: 'No decision is recorded, and the draft is watermarked and can only be a practice run. If an answer or a ' +
      'document changes afterwards, the skip no longer covers it: check again on the Brief, then skip again.'
  },
  'decision.intake': {
    title: 'The intake record the decision is on',
    where: 'Decision',
    does: 'Shows the intake record, word for word: exactly what the approver decides on.',
    options: 'It starts open; fold it away to shorten the page, or open it again. Details shows its fingerprint.',
    then: 'Its fingerprint goes into the record above, and if an answer changes afterwards, the decision has to be ' +
      'recorded again.'
  },
  'decision.board': {
    title: 'Board approval, given outside PRD Builder',
    where: 'Decision',
    does: 'Gives you the request to send the Board member, and keeps where their approval is.',
    options: 'Save the request or copy it, and send it to them. When they reply, type where their approval is (an email, a ' +
      'message or a ticket, in 128 characters or fewer) and the day they gave it, year first, like 2026-11-22. PRD Builder cannot check who approves, and opens nothing you type.',
    then: 'With both, the receipt says the approval is confirmed, with that reference and day. Without them the decision ' +
      'still records, and the receipt and the Session record say the approval was not confirmed. A practice run asks for nothing.'
  },
  'decision.record': {
    title: 'Record decision',
    where: 'Decision',
    does: 'Hands the record to the Registrar, which writes it and returns a sealed receipt.',
    options: 'Press it once the approver has heard the record read back. To change anything first, use Change the decision.',
    then: 'Once written, the record is sealed: never changed, and never written twice. Approved opens the full draft; ' +
      'returned sends the session back to Tell us; an approval recorded as a conflict with another Board member’s ' +
      'waits here for the Board to settle it.'
  },
  'decision.change': {
    title: 'Change the decision',
    where: 'Decision',
    does: 'Goes back to the form, as you left it, without writing anything.',
    options: 'Use it if the approver wants anything different.',
    then: 'Nothing is written. Preview the record again when the form is right.'
  },
  'decision.toDraft': {
    title: 'Go to the full draft',
    where: 'Decision',
    does: 'Takes you to the Draft step.',
    options: 'Use it once the decision is recorded, or a practice run has skipped it.',
    then: 'Nothing starts yet. If no full draft has started, the Draft step says how long it takes and what it costs, ' +
      'and you start it there.'
  },
  'decision.revise': {
    title: 'Revise the answers',
    where: 'Decision',
    does: 'Takes you back to Tell us, where the approver’s reason is shown after the AI notice.',
    options: 'Revise the answers with the requester, make the brief again, then record a new decision.',
    then: 'The returned decision stays in the Registrar’s record. The new one is recorded on the revised intake record ' +
      'or, on a document way in, on the documents and answers as they are then.'
  },
  'decision.again': {
    title: 'Record the settled decision',
    where: 'Decision',
    does: 'Opens the form again, to record the decision the Board settled after a conflict.',
    options: 'Use it once the Board has agreed the outcome. The form lists who the Registrar says should be told.',
    then: 'Nothing is written until you record the decision again. For a day after the conflicting records, the ' +
      'Registrar records another conflict unless the instruction comes from the Board member whose outcome differs ' +
      'from the settled one.'
  },
  'decision.return': {
    title: 'Return to the current step',
    where: 'Decision',
    does: 'Takes you back to the step this session is at now.',
    options: 'Use it when you have finished looking at the decision. The route above does the same.',
    then: 'It only takes you there. Nothing changes.'
  },
  // Draft (Draft.tsx; results/DraftParts.tsx; service/runs.py, runwatch.py). The run is the session's own mode: a practice
  // run replays a recorded run on stand-ins; a live one drafts for real after a second confirmation of time and cost.
  'draft.record': {
    title: 'Record the decision',
    where: 'Draft',
    does: 'Takes you to the Decision step, to record the decision that opens the full draft: an approval or, in a ' +
      'practice run, skipping the decision.',
    options: 'The line above says why the draft is closed: no decision yet; two Board members recorded different ' +
      'outcomes; or the decision no longer covers the session, because an answer or a document changed, the intake ' +
      'record is worded differently, or it was recorded before the check for missing information.',
    then: 'Nothing is recorded by this button. Once a decision opens the draft, come back here to start it.'
  },
  'draft.see': {
    title: 'See the decision',
    where: 'Draft',
    does: 'Takes you to the Decision step, where the returned decision and the approver’s reason are shown.',
    options: 'From there, revise the answers with the requester on Tell us, then ask for the decision again.',
    then: 'Nothing is recorded by this button. The full draft stays closed until a new decision opens it.'
  },
  'draft.toDecision': {
    title: 'Go to the Decision stop',
    where: 'Draft',
    does: 'Takes you to Decision. The decision was skipped in this practice run, but something has changed since, so ' +
      'the skip no longer covers the full draft.',
    options: 'The line above says what changed. Check again on the Brief, then skip the decision again.',
    then: 'Nothing is recorded by this button. Once the skip covers the draft again, come back here to start it.'
  },
  // B48: the two terms in the Draft's opening line. The checks are skills/assembler/scripts/gates.py, plain code; the
  // reader test is a separate model given the finished set alone (the PRD Studio demo script's words, line 203).
  'draft.checks': {
    title: 'Quality checks',
    where: 'Draft',
    does: 'Fixed rules, written in code, that the Assembler runs on the finished draft. For example: every line says ' +
      'where it came from, every “never” has a test, every link opens, and every section the Standard requires is there. ' +
      'No AI model decides them, and they never judge the idea.',
    options: 'Most of them must pass; the rest are advisory and never block the draft. They run on every draft, so there ' +
      'is nothing to choose.',
    then: 'If a check that must pass fails, the Assembler repairs the draft itself, up to twice, and checks again; if it ' +
      'still fails, the draft stops rather than guess. Files lists every check with what it found.'
  },
  'draft.reader': {
    title: 'A fresh reader',
    where: 'Draft',
    does: 'A separate AI model that sees nothing but the finished draft: not the answers, the documents or how it was ' +
      'drafted. It answers a fixed set of questions from the draft alone, to test whether the PRD stands on its own.',
    options: 'It runs after the quality checks on every draft, so there is nothing to choose. In a practice run its ' +
      'answers are part of the recorded example, so no model runs.',
    then: 'If it can’t answer a question from the draft, the Assembler repairs the draft once and the reader tries again. ' +
      'If a question is still unanswered, the draft stops and the decision memo and brief are not made; starting ' +
      'again is a new attempt and, live, is charged again. A question it answers but marks uncertain does not stop ' +
      'the draft: Files lists it as still owed, with an owner. Files says how many questions it answered.'
  },
  // B49: the folds on Files, and the brief's own button.
  'files.openBrief': {
    title: 'Open the brief',
    where: 'Files',
    does: 'Opens the Brief for the requester: the business side of the idea on one page, in plain words.',
    options: 'Read it first, and share it with business stakeholders. It is also under For the requester.',
    then: 'It opens here, with a way back to your files and Save beside it.'
  },
  'files.group': {
    title: 'View the files',
    where: 'Files, beside each reader',
    does: 'Shows the files for that reader, each with Open and Save, and an information button saying what it is.',
    options: 'Choose it again to hide them. The groups start folded to keep the page short.',
    then: 'Nothing changes: it only shows or hides the list.'
  },
  'checks.view': {
    title: 'View the quality checks',
    where: 'Files and Draft',
    does: 'Shows every quality check the draft ran: whether it must pass, its result and how many findings it made.',
    options: 'Choose it again to hide them. It opens by itself when a check that must pass failed or a check did not run.',
    then: 'Nothing changes: it only shows or hides the table. The Gate report has every finding in full.'
  },
  // B49 (David, 2026-10-27): what each file of a set is, by the sidecar's names (files.py), from the Assembler's own
  // descriptions (views.py, reader_test.py, gates.py, the set's own headings).
  'file.brief': {
    title: 'Brief for the requester',
    where: 'Files',
    does: 'One page on the business side of the idea, in plain words: what was asked for, what it would be, what it must never do, who decides next and by when. Made by fixed rules from the PRD hub, so every sentence is the hub’s own or a fixed phrase; no AI model writes it.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word. Read it first, and share it with the requester and other business stakeholders.',
    then: 'Nothing changes: it is a view of the set. It decides nothing and does not judge the idea.'
  },
  'file.memo': {
    title: 'Decision memo',
    where: 'Files',
    does: 'One page for the business line’s owner: what has been shown and what is only specified so far, the purpose, the safety property, the rules it must never break, the boundaries, who is accountable, its form and class, and its cost. Made by fixed rules from the hub; it does not recommend.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. The decision it supports is the owner’s, and is recorded by a named person.'
  },
  'file.gatesView': {
    title: 'Gates view',
    where: 'Files',
    does: 'A one-row table for the AI Risk Officer and the AI Governance Board: this agent’s form, class and risk triggers, its prohibited actions, what is shown and what is only specified, open exceptions and the next gate. Made by fixed rules from the hub.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes: it is read-only, and nothing in PRD Builder writes to what it reads.'
  },
  'file.gateReport': {
    title: 'Gate report (every check in full)',
    where: 'Files',
    does: 'The quality checks in full, as the Assembler ran them: each check, whether it must pass, its result and every finding, with where in the set each finding is.',
    options: 'Open it to read it here; Save it as JSON for a technical reviewer.',
    then: 'Nothing changes. The quality checks table on this screen is its summary.'
  },
  'file.catalog': {
    title: 'Catalog page',
    where: 'Files',
    does: 'A short page for anyone in the firm: what the agent does, what it must never do, who owns it, and that it is an AI. Made by fixed rules from the hub.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. It is the page a catalog of the firm’s agents would show.'
  },
  'file.index': {
    title: 'Index of the set',
    where: 'Files',
    does: 'The list of every document in the PRD set, with the order to read them in.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. Start here when you read the set in full.'
  },
  'file.hub': {
    title: 'PRD hub (H0–H14)',
    where: 'Files',
    does: 'The PRD itself, in the fifteen sections the Standard sets: the problem and business context, purpose and measurable objectives, the rules it must never break, its users and their journeys, who is accountable, what it must never do, its requirements, success and release criteria, scope, and the claims it makes with the evidence for each.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. The reviewers start with it: the AI Product Owner, the Eval Owner and the AI Risk Officer review it first.'
  },
  'file.s1': {
    title: 'Design record (S1)',
    where: 'Files',
    does: 'How the agent is built: its architecture, the agents and what each may do, guardrails and routing, tools, knowledge, prompts, message formats, the key design decisions and the technology it uses.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. With S3 and S4 it is the design the AI Governance Board approves at Gate 1.'
  },
  'file.s2': {
    title: 'Evaluation specification (S2)',
    where: 'Files',
    does: 'How everyone will know it works: the tasks it must pass as acceptance criteria, the test suites, how consistent it must be, how answers are graded, what data is enough, its cost, drift, and the plan for measuring it.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. The Eval Owner accepts it before the agent is built.'
  },
  'file.s3': {
    title: 'Identity, access and security (S3)',
    where: 'Files',
    does: 'Who and what the agent is allowed to be and to reach: its identity, its trust level and sponsor, who may do what, how it is kept apart from other systems, its threat model, audit and logging, and application security.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. It is part of the design the AI Governance Board approves at Gate 1.'
  },
  'file.s4': {
    title: 'Risk, jurisdiction and compliance (S4)',
    where: 'Files',
    does: 'The rules it must follow: the regulatory frame, the places it runs and their laws, its risks, any impact assessment, data protection and where the data lives, the controls of its field, and standards to watch.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. Legal and the AI Risk Officer read it; it is part of the design approved at Gate 1.'
  },
  'file.s5': {
    title: 'Operations (S5)',
    where: 'Files',
    does: 'How it is run once live: what is monitored, the controls at run time, when a person must step in, the runbook, its cost and capacity, and its effect on the work people do.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. The team that runs the agent works from it.'
  },
  'file.s6': {
    title: 'Iteration and change record (S6)',
    where: 'Files',
    does: 'How it changes over time: what may be edited, how a change is approved, the record of changes to the specification, and its release history.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. Every later change to the agent is recorded against it.'
  },
  'file.m': {
    title: 'Machine spec folder (M)',
    where: 'Files',
    does: 'The same PRD in machine-readable form, for the people and AI agents who build it: a README, AGENTS.md (the instructions for an AI agent building it), the traceability table, and the specifications.',
    options: 'Open it to see its files; Save it as one .zip.',
    then: 'Nothing changes. Engineering builds the alpha from it, once the reviews are signed.'
  },
  'file.harness': {
    title: 'Harness binding',
    where: 'Files',
    does: 'The agent’s boundaries turned into concrete permission rules and controls that the harness enforces while it runs, so a rule in the PRD becomes a rule the system keeps.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. The AI Security Reviewer approves it at Gate 2, before anything is built.'
  },
  'file.readerResults': {
    title: 'Reader test results',
    where: 'Files',
    does: 'How the fresh reader did: a separate AI model that saw only the finished set answered fifteen fixed questions from it; an answer it marked as uncertain counts against the section the question maps to.',
    options: 'Open it to read it here; Save it as JSON.',
    then: 'Nothing changes. A draft reaches Files only when the reader gave an answer to every question, after one repair at most. A question it marked as uncertain is listed on Files as still owed, with an owner. The AI Product Owner accepts the reader test.'
  },
  'file.readerAnswers': {
    title: 'Reader’s answers',
    where: 'Files',
    does: 'The fresh reader’s own answers to the fifteen questions, word for word, so you can see what the set made clear and what it did not.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. Read it beside the reader test results.'
  },
  'file.runSummary': {
    title: 'Run summary',
    where: 'Files',
    does: 'What the draft did: each stage and how long it took, the self-repairs, the checks and the reader test, and for a live draft its tokens and cost at list price.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word.',
    then: 'Nothing changes. It is the record of how this set was made.'
  },
  'file.intake': {
    title: 'Intake record (W0 packet)',
    where: 'Files',
    does: 'The intake record the decision was made on: the requester’s answers word for word, the follow-up questions with their answers and any reasons for dismissing them, and the first checks the AI Risk Officer confirms.',
    options: 'Open it to read it here; Save it as Markdown, PDF or Word. It is personal data: it names the requester.',
    then: 'Nothing changes. It is left out of Save all files and the shared copy unless you include it.'
  },
  'draft.start': {
    title: 'Start the full draft',
    where: 'Draft',
    does: 'Starts the full draft: the Assembler drafts the PRD and its documents from what was said, runs its quality ' +
      'checks, then has a fresh reader answer questions from it.',
    options: 'In a practice run it starts at once and replays a recorded example: under a minute, and nothing is ' +
      'charged. Its documents describe an example agent, the Registrar, not this idea; only the intake record is made ' +
      'from the answers, when they came through the questions. In a live session it first shows the time and cost, ' +
      'where they are measured, and asks you to confirm.',
    then: 'The draft runs in the background, so you can leave this screen and come back to its progress. If a check ' +
      'fails, it repairs itself up to twice, or stops rather than guess. The reader gets one repair, and a question ' +
      'it is unsure of goes to Files as owed.'
  },
  'draft.startLive': {
    title: 'Start the live draft',
    where: 'Draft',
    does: 'Starts the live draft, once you have read its time and cost.',
    options: 'Start it, or Go back. The time and cost come from PRD Builder’s effort table, at the effort this draft ' +
      'will use: the models file’s, or this computer’s Claude Code setting where it isn’t pinned. Where that effort ' +
      'isn’t measured, the question says so. With documents it quotes one measured run, and it warns when the quote is ' +
      'above the spending cap.',
    then: 'The AI models draft it for real, which costs money. It stops by itself after the stage that takes it past ' +
      'the cost ceiling set in Set up; that stage finishes and is charged. You can stop it yourself while it runs.'
  },
  'draft.goBack': {
    title: 'Go back',
    where: 'Draft',
    does: 'Closes the question without starting anything.',
    options: 'Use it if this isn’t the moment for a live draft.',
    then: 'Nothing starts, and nothing is charged.'
  },
  'draft.stop': {
    title: 'Stop the draft',
    where: 'Draft',
    does: 'Asks you to confirm before it stops the draft that is running.',
    options: 'Press it, then Stop the draft now, or Keep drafting.',
    then: 'Pressing it stops nothing. The question says what stopping now keeps, by the stage that is working.'
  },
  'draft.stopNow': {
    title: 'Stop the draft now',
    where: 'Draft',
    does: 'Stops the draft that is running.',
    options: 'Stop it if it is taking too long or costing more than you expected. Keep drafting closes the question instead.',
    then: 'The stages still waiting won’t run, and what has been written is kept, marked as cut off where a stage was ' +
      'working. A stopped draft is never picked up again: Start the full draft again makes a new attempt. Live, what ' +
      'it has used so far is charged.'
  },
  'draft.keep': {
    title: 'Keep drafting',
    where: 'Draft',
    does: 'Closes the question and lets the draft go on.',
    options: 'Use it if you pressed Stop the draft by mistake.',
    then: 'Nothing changes: the draft carries on.'
  },
  'draft.files': {
    title: 'Open your files',
    where: 'Draft',
    does: 'Takes you to Files, where the finished PRD and its documents are listed by who they are for.',
    options: 'It opens once the draft has finished.',
    then: 'At Draft, the session moves on to the Files step. Looked back at from Files, it only takes you there.'
  },
  'draft.again': {
    title: 'Start the full draft again',
    where: 'Draft',
    does: 'Shows Start the full draft again, for a new attempt.',
    options: 'Use it after a stop, once what stopped it is put right.',
    then: 'Nothing starts until you press Start the full draft. A new attempt runs from the beginning and, live, is ' +
      'charged again. The stopped attempt’s files stay in the session’s folder, but once the new attempt ends, PRD ' +
      'Builder shows only its files.'
  },
  'draft.report': {
    title: 'Open the check results',
    where: 'Draft',
    does: 'Opens the quality checks’ report from the draft that stopped: which checks failed, and what they found.',
    options: 'Open it to see what to put right before you start again.',
    then: 'Nothing changes. Back to the draft returns here.'
  },
  'files.checkResults': {
    title: 'Open the check results',
    where: 'Files',
    does: 'Opens the quality checks’ report for this draft: every check, and what the ones with findings found.',
    options: 'Open it when the line above says a check failed, did not run or has findings to review.',
    then: 'Nothing changes. Back returns to Files.'
  },
  'draft.left': {
    title: 'What the stopped draft left',
    where: 'Draft',
    does: 'Lists the files the stopped draft wrote, grouped by what happened to each: drafted, checked, or cut off by the ' +
      'stop.',
    options: 'Open the fold, then Open a file to read it. Files opens only when a draft finishes.',
    then: 'Nothing changes. A file opened here can be saved to this computer. In a practice run the copy’s name starts ' +
      'with PRACTICE_RUN_, and a Word or PDF copy says “PRACTICE RUN — not a real draft” at the top of each page.'
  },
  'draft.viewBack': {
    title: 'Back to the draft',
    where: 'Draft',
    does: 'Closes the file and takes you back to the stopped draft.',
    options: 'Use it when you have finished reading.',
    then: 'Nothing changes.'
  },
  'draft.viewSave': {
    title: 'Save',
    where: 'Draft',
    does: 'Saves a copy of this file, as the stopped draft left it, where you choose.',
    options: 'A document can be saved as Word, PDF or Markdown, a .json file as it is, and a folder of files as one .zip.',
    then: 'The session keeps its own file. In a practice run the copy’s name starts with PRACTICE_RUN_, and a Word or PDF ' +
      'copy says “PRACTICE RUN — not a real draft” at the top of each page.'
  },
  // Files (Files.tsx; results/Viewer.tsx, SaveMenu.tsx, ShareDialog.tsx; service/files.py, exports.py; electron/main/
  // main-methods.ts, export-names.ts, docx.ts). Save writes a copy where you choose; only a live draft is shared.
  'files.list': {
    title: 'Your files',
    where: 'Files',
    does: 'Lists the PRD and its documents from the full draft, grouped by who reads each one: the requester, the line ' +
      'owner, the Risk Officer and the Board, everyone, and the technical team.',
    options: 'Open a file to read it here. Save keeps a copy where you choose: a document as Word, PDF or Markdown, a ' +
      '.json file as it is, and a folder of files as one .zip.',
    then: 'Opening or saving a file changes nothing in the session. In a practice run the files are examples, apart from ' +
      'the intake record when the idea came in through the questions. A practice run’s copy has a name that starts ' +
      'with PRACTICE_RUN_, and a Word or PDF copy says “PRACTICE RUN — not a real draft” at the top of each page.'
  },
  'files.saveAll': {
    title: 'Save all files',
    where: 'Files',
    does: 'Saves every file of the latest finished draft in one .zip, where you choose.',
    options: 'Include the intake record, below, says whether the .zip holds the intake record too. It is left out unless ' +
      'you switch it on.',
    then: 'Each file goes in as it was written, without conversion. PRD Builder makes the .zip in the session and notes ' +
      'it in the session record, then asks where to save a copy. In a practice run its name starts with PRACTICE_RUN_, and ' +
      'a note inside says it is not a real draft.'
  },
  'files.saveSet': {
    title: 'Save the PRD set as one document',
    where: 'Files',
    does: 'Saves the PRD set as one Word document or one PDF, where you choose.',
    options: 'Word or PDF. The document starts with a contents list, then holds the index, the hub, the six spokes and the ' +
      'harness binding in that order, each from a new page under its own title.',
    then: 'The intake record and the machine spec folder are left out. If a file cannot be read or converted, the rest is ' +
      'still saved and the screen names the file left out. In a practice run the name starts with PRACTICE_RUN_.'
  },
  'files.withIntake': {
    title: 'Include the intake record',
    where: 'Files',
    does: 'Says whether Save all files puts the intake record in the .zip.',
    options: 'Off, as it starts each time you come to Files: the .zip holds every other file. On: the intake record goes ' +
      'in too.',
    then: `${INTAKE_HOLDS} Switch it on only when everyone who will open the .zip may read that. The copy to the ` +
      'shared folder has its own switch.'
  },
  'files.copy': {
    title: 'Copy to shared folder',
    where: 'Files',
    does: 'Opens a list of what a copy to the shared folder would hold and leave out, and what to know first. Nothing is ' +
      'copied yet.',
    options: 'It is offered for a live draft once a shared folder is chosen. A practice run is never copied.',
    then: 'You copy from the list, or cancel. A copy holds the drafted documents and their checks; never the transcript, ' +
      'your documents or the requester’s own answers, and the intake record only if you include it.'
  },
  'files.choose': {
    title: 'Choose a shared folder',
    where: 'Files',
    does: 'Opens your computer’s folder picker, to choose the shared folder: the same setting as Shared folder in Set up.',
    options: 'Choose a folder others can open, such as a team OneDrive or SharePoint folder on this computer, or cancel. ' +
      'It can’t be inside PRD Builder’s own folder.',
    then: 'A folder PRD Builder accepts is saved at once, and Copy to shared folder takes this button’s place. One it ' +
      'refuses changes nothing, and the line under Shared folder says why. Nothing is copied yet.'
  },
  'files.copyNow': {
    title: 'Copy to shared folder',
    where: 'Files, copying to the shared folder',
    does: 'Copies the files listed under Included into the shared folder, with a list of every file copied and its ' +
      'fingerprint (MANIFEST.json).',
    options: 'Read the list and what to know first. Switch on Include the intake record only if everyone who can open the ' +
      'folder may read it.',
    then: 'The copy goes into the shared folder: a folder named PRD Builder, then one for the working name, then one for ' +
      'this run. The session record notes it. PRD Builder never replaces a copy already there, so copying this draft to ' +
      'the same folder again is refused. The line under Shared folder then says how many files were copied, where, and ' +
      'what was left out.'
  },
  'files.cancel': {
    title: 'Cancel',
    where: 'Files, copying to the shared folder',
    does: 'Closes the list without copying anything.',
    options: 'Use it if the list holds something that shouldn’t be shared, or the folder is the wrong one: change it in ' +
      'Set up.',
    then: 'Nothing is copied. Copy to shared folder opens the list again.'
  },
  'files.shareIntake': {
    title: 'Include the intake record',
    where: 'Files, copying to the shared folder',
    does: 'Says whether the copy to the shared folder includes the intake record.',
    options: 'Off, as it starts: the intake record is left out. On: it is copied with the rest, and the list says so.',
    then: `${INTAKE_HOLDS} Anyone who can open the shared folder can read it.`
  },
  'files.another': {
    title: 'Start another PRD',
    where: 'Files',
    does: 'Opens Start, to begin a new session for the next idea.',
    options: 'Use it when you are done with this PRD. This session stays under Sessions, with its files.',
    then: 'The new session has its own questions, decision and draft. Nothing from this one is carried into it.'
  },
  'files.sessions': {
    title: 'Back to sessions',
    where: 'Files',
    does: 'Takes you to the list of sessions.',
    options: 'Use it to open another session. This one stays in the list, at the Files step.',
    then: 'Nothing changes. Open this session from the list to come back to its files.'
  },
  'files.viewBack': {
    title: 'Back to your files',
    where: 'Files',
    does: 'Closes the file and takes you back to the list of files.',
    options: 'Use it when you have finished reading.',
    then: 'Nothing changes.'
  },
  'files.viewSave': {
    title: 'Save',
    where: 'Files',
    does: 'Saves a copy of the file you are reading, where you choose.',
    options: 'A document can be saved as Word, PDF or Markdown, a .json file as it is, and a folder of files as one .zip.',
    then: 'The session keeps its own file. In a practice run the copy’s name starts with PRACTICE_RUN_, and a Word or PDF ' +
      'copy says “PRACTICE RUN — not a real draft” at the top of each page.'
  },
  // The session record (Record.tsx; service/sessions.py delete, purge.py; electron/main/adapt.ts). Deleting asks for the
  // working name, is refused while a draft runs, and leaves a tombstone so the record's chain stays whole.
  'record.continue': {
    title: 'Continue the session',
    where: 'Session record',
    does: 'Takes you back to the session, at the step it has reached.',
    options: 'Use it when you have finished with the record.',
    then: 'Continuing changes none of the session’s answers, documents or decisions.'
  },
  'record.delete': {
    title: 'Delete this session',
    where: 'Session record',
    does: 'Opens a question that says what deleting removes and what stays. Nothing is deleted yet.',
    options: 'Use it when the session is no longer needed, for example once its files are saved or shared.',
    then: 'To delete, you type the idea’s working name and confirm. Keep the session closes the question instead.'
  },
  'record.ownerPassphrase': {
    title: 'Owner passphrase',
    where: 'Session record',
    does: 'Checks that you are the owner before the Delete button appears.',
    options: 'Type the passphrase set in Set up, under Owner. It is shown as dots.',
    then: 'A wrong passphrase unlocks nothing. After five wrong tries in a row, you have to wait before trying again.'
  },
  'record.unlock': {
    title: 'Unlock',
    where: 'Session record',
    does: 'Unlocks deleting sessions for the owner, until you lock again or close PRD Builder.',
    options: 'It needs the passphrase typed in the box before it.',
    then: 'The Delete this session button appears. Nothing is deleted yet: deleting still asks you to type the idea’s working name.'
  },
  'record.lock': {
    title: 'Lock',
    where: 'Session record',
    does: 'Puts the owner lock back on, so sessions can’t be deleted until the passphrase is typed again.',
    options: 'Use it when you are done deleting, or before you leave the computer.',
    then: 'The Delete this session button goes away. Closing PRD Builder locks it too.'
  },
  'record.ownerSetUp': {
    title: 'Go to Set up',
    where: 'Session record',
    does: 'Opens Set up, where the owner passphrase is set.',
    options: 'Choose a passphrase of 8 to 200 characters, under Owner.',
    then: 'Until a passphrase is set, nobody can delete a session. Setting one unlocks deleting for this run of the app.'
  },
  'record.confirmName': {
    title: 'Type the idea’s working name to confirm',
    where: 'Session record, deleting it',
    does: 'Checks that you mean to delete this session and not another.',
    options: 'Type the working name exactly as it is shown, with the same capitals. Spaces at either end don’t count.',
    then: 'Delete this session becomes available once the name matches. Nothing is deleted until you press it.'
  },
  'record.deleteNow': {
    title: 'Delete this session',
    where: 'Session record, deleting it',
    does: 'Deletes the session from this computer: the requester’s answers and name, its copies of the documents you ' +
      'added, the drafted files and the .zips kept with the session, and the transcripts Claude Code kept of its calls for it.',
    options: 'It is refused while a draft is running: stop the draft first.',
    then: 'It can’t be undone, and the session leaves the list of sessions. What stays: the session record’s chain of ' +
      'events, ending in one line that says the session was deleted; the session’s working name, business line, way ' +
      'in and dates, marked as deleted; the Registrar’s record of any decision; any copy in the shared folder; and any ' +
      'copy you saved elsewhere, and your own documents.'
  },
  'record.keep': {
    title: 'Keep the session',
    where: 'Session record, deleting it',
    does: 'Closes the question without deleting anything.',
    options: 'Use it if you opened the question by mistake, or want to save or share the files first.',
    then: 'Nothing is deleted.'
  }
} as const satisfies Record<string, Bubble>

/** The bubble after a question on Tell us, or none for a question the Assembler has added since (interview.py SCRIPT). */
export const questionBubble = (qid: string): BubbleId | undefined => (`tell.${qid}` in BUBBLES ? (`tell.${qid}` as BubbleId) : undefined)

export type BubbleId = keyof typeof BUBBLES
