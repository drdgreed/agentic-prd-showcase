#!/usr/bin/env python3
"""Interview door (R-16, R-17, R-21; Journeys J-E, J-N1, J-N2).
Deterministic scaffolding around the interview: the question script (≤ 10), "I don't know" handling, the Article 50 notice,
the T6 screen with Legal/DPO routing, the refusal of judgment, and the W0 packet draft + brief assembled from answers.
The model may phrase follow-ups (via the stage runner); it never adds a question that is not on the script and never judges.

Usage: interview.py --answers answers.yaml --out runs/<id>/w0   (answers.yaml: {requester, language, answers: {q1: ..., q10: ...}})
       interview.py --script                                      (print the script)
"""
import os, re, sys, json, argparse, yaml

ART50 = "Notice: you are talking to an AI system (the Assembler). It drafts a record for people to confirm; it decides nothing and will not judge your idea. Before a person decides, an AI model checks your answers or document for missing information."
SCRIPT = [
 ('q1', 'What is the task you want an agent to do? Describe it the way you would to a new colleague.'),
 ('q2', 'Who does this today, and for whom?'),
 ('q3', 'Which systems, documents, or data would it need to read? Would it need to write to any of them, or send anything to anyone?'),
 ('q4', 'What would be unacceptable — something it must never do, even if asked?'),
 ('q5', 'Who is affected if it gets something wrong — a colleague, a client, a tenant, a counterparty, someone applying for something?'),
 ('q6', 'Does it involve deciding or influencing anything about a person — hiring, housing, credit, insurance, benefits, health, legal status?'),
 ('q7', 'Where in the world would it run, and whose data is involved (which countries, which clients)?'),
 ('q8', 'Would it talk to people directly, or work in the background?'),
 ('q9', 'How would you know it was working — what would be different a quarter later?'),
 ('q10', 'Is there anything written already — a document, a spreadsheet, a process page — I should read?'),
]
# "I don't know" in its many forms, smart quotes included (PR #30 review: "I don’t know" and "I do not know" slipped by).
# Also "we don't know yet", "unknown at this time", "not decided yet", and "I don't know – ask Legal": an "I don't know"
# followed by a clause of its own after a dash, a comma or a stop is still "I don't know" (PR #30 verification review).
_DK_CORE = (r"(?:(?:i|we)\s+)?(?:really\s+)?(?:do\s+not|don['’]?t|dont)\s+know|nobody\s+knows|no\s+one\s+knows"
            r"|(?:i\s+am\s+|i['’]m\s+|we\s+are\s+|we['’]re\s+)?not\s+sure|unsure|no\s+idea|no\s+clue|not\s+(?:yet\s+)?known|unknown"
            r"|not\s+(?:yet\s+)?decided|undecided|can['’]?t\s+say|cannot\s+say|idk|dunno|pending|null|none\s+known"
            r"|n\.?\s*/?\s*a\.?|tbd|tbc|x|\?+|-+|—|–")
_DK_WHEN = r"(?:yet|as\s+yet|for\s+now|at\s+(?:the|this)\s+(?:moment|time|stage|point)|right\s+now|so\s+far)"
DK = re.compile(rf"^\s*(?:{_DK_CORE})(?:\s*[,(]?\s*{_DK_WHEN}\s*\)?)?(?:\s*[.!?…]+(?:\s+.*)?|\s*[,;:–—(]\s*.*|\s+-\s+.*)?\s*$", re.I | re.S)
# The T6 screen's terms (change t6-word-boundaries). A term matches only where no ASCII letter touches it on either side,
# with its own word family's prefixes and endings written out, so a word that merely contains a term no longer trips it:
# "calendar" is not "lend", "advisable" not "visa", "determination" not "termination", "accreditation" not "credit",
# "promotional" not "promotion", "underscore people" not "score people". Anything else beside a term still lets it match:
# a space, punctuation, a digit, an underscore, a letter outside A-Z, an apostrophe of any kind ("_hiring_", "credit_score",
# "loan_status", "日本のloan", "employeeʼs"). A term run into a capital (camelCase: "employeeId", "creditScore") does not
# trip it; that is a known gap. Every earlier term is kept, and a term still trips it in any sense ("credit notes",
# "health check", "car hire", "unhealthy backlog", "system diagnostics"): routing too much to Legal and the DPO is the safe
# side; narrowing the terms is the AI Product Owner's decision. Written for both Python and the browser mock's JavaScript
# RegExp (src/bridge/mockCheck.ts, flag 'i'), which reads it the same way apart from four case-folding oddities ("viſa",
# "VİSA", "vısa", "hırıng" trip it here and not in the mock); skills/assembler/tests/t6_screen_cases.json holds both to it.
T6_TERMS = (r'(?:re)?hir(?:e|es|ed|ing|ings)', r'recruit(?:s|ed|ing|ment|ments|er|ers|able)?', r'candidates?',
            r'(?:un|under|re|non|co)?employ(?:s|ed|ing|ee|ees|ment|ments|er|ers|able|ability)?', r'promotions?',
            r'terminations?', r'(?:re|co|over)?housings?', r'tenants?[\s-]+screen(?:s|ed|ing|ings|er|ers)?',
            r'rent(?:al)?[\s-]+applications?', r'credit(?:s|ed|ing|or|ors)?', r'creditworth(?:y|iness)',
            r'(?:money)?lend(?:s|ing|er|ers|able)?', r'loan(?:s|ed|ing|er|ers|ee|ees)?',
            r'(?:re)?mortgag(?:e|es|ed|ing|or|ors|ee|ees)',
            r'(?:re|un|under|co)?insur(?:e|es|ed|ing|ance|ances|er|ers|able|ability|ant|ants|ee|ees)',
            r'benefit(?:s|ed|ing|ted|ting)?', r'(?:in)?eligib(?:le|les|ility|ilities)', r'health(?:care|tech)?',
            r'unhealthy', r'medical(?:s|ly|ised|ized|isation|ization)?',
            r'(?:un|mis|pre)?diagnos(?:e|es|ed|ing|is|able|tic|tics|tician|ticians)', r'legal\s+status(?:es)?',
            r'immigrations?', r'visas?', r'government\s+services?', r'welfare',
            r'(?:re)?scor(?:e|es|ed|ing)\s+(?:people|persons|tenants|applicants)',
            r'profil(?:e|es|ed|ing)\s+(?:people|persons)')
T6_RX = re.compile(r'(?<![A-Za-z])(?:' + '|'.join(T6_TERMS) + r')(?![A-Za-z])', re.I)
# Question 6 asks whether the idea decides or influences anything about a person. A plain yes answers it, whatever words follow.
Q6_YES = re.compile(r'\s*(?:yes|yeah|yep)\b', re.I)
JUDGMENT_RX = re.compile(r'(should we build|is (this|it) a good idea|worth (doing|building)|would (the board|they) approve|which form|what tier|is it (safe|allowed)|(do|would|can|could) you recommend|what (do|would) you recommend|your recommendation)', re.I)
# Describing a feature that produces recommendations is not a request for the Assembler's judgment; only a question
# addressed to it is (rehearsal 2026-09-25: "drafts an award recommendation" was wrongly refused as a judgment request).
REFUSAL = ("I can't judge that — deciding whether to build it, fund it, or approve it belongs to your line's owner and the AI Risk Officer. "
           "What I can do is record what you've told me so they see it clearly. Here is what they will see: the task, who is affected, what it must never do, and where it runs.")
# An answer already ends its sentence if its last mark is . ! ? or …, before any closing quote, bracket or emphasis.
ENDS_SENTENCE = re.compile(r'[.!?…][\'"’”»)\]*_]*$')


# A requester's words go into Markdown (the packet, the brief), so "#", "|" and line breaks must not become structure
# (B78, David, 2026-11-16: an answer may hold such symbols; the record writes them escaped and reads them back as typed).
# CommonMark's backslash escape: "\" before an ASCII punctuation mark is that mark, as text. A line that begins with
# "#", ">", "-", "+", "*", "|", "=", "~", "!", "<!--", a backtick or "1." gets its first mark escaped; "|" is escaped everywhere, so no
# answer adds a cell; and a backslash that would read as an escape (before punctuation, or last on a line) is doubled.
_ESCAPABLE = r'[!-/:-@\[-`{-~]'
# The lead is any Unicode whitespace (re's \s is exactly what str.strip() removes), because gates.py reads each line through
# strip(): after NBSP, U+2003 or U+3000 a mark is still a heading, row, fence or list there (B9). "!" (an image, skipped by the
# gates) and "<!--" (an HTML comment) are escaped too; a code fence is its first backtick or tilde, escaped like any mark.
_LEAD = re.compile(r'^(\s*)(?:([#>+*|=~`!-]|<(?=!--))|(\d+)([.)]))')


def md_text(text, cell=False, first_line_starts=True):
    """The answer as Markdown text that shows exactly the words typed. `cell`: it sits in a table cell, so line breaks
    become one space. `first_line_starts`: its first line begins a line of the record (False when it follows words)."""
    lines = (' '.join(str(text).split()) if cell else str(text).replace('\r\n', '\n').replace('\r', '\n')).split('\n')
    out = []
    for n, ln in enumerate(lines):
        ln = re.sub(r'\\(?=' + _ESCAPABLE + r'|$)', r'\\\\', ln).replace('|', r'\|')
        m = _LEAD.match(ln) if not cell and (n or first_line_starts) else None
        if m:
            at = m.end(1) if m.group(2) else m.end(3)
            ln = ln[:at] + '\\' + ln[at:]
        out.append(ln)
    return '\n'.join(out)


def md_unescape(text):
    """What a Markdown reader shows for text from md_text: each backslash escape of punctuation is the mark itself."""
    return re.sub(r'\\(' + _ESCAPABLE + ')', r'\1', text)


def sentence(text):
    """The answer as a sentence the template can follow: a full stop is added only if it has no stop of its own
    (a PRD Studio rehearsal: W0-2 read "no client data.."). Nothing else in the answer changes."""
    text = text.rstrip()
    return text if ENDS_SENTENCE.search(text) else text + '.'


def clip(text, limit):
    """At most `limit` characters of an answer, "…" included. An answer that fits is returned exactly. A longer one is
    cut at the last space before the limit (a single word longer than the limit, at the limit) and ends with "…", so a
    reader sees it was shortened (a PRD Studio rehearsal: W0-7 cut q3 at "It should not writ")."""
    if len(text) <= limit:
        return text
    head = text[:limit - 1]
    if not text[limit - 1].isspace():
        space = max(head.rfind(' '), head.rfind('\t'), head.rfind('\n'))
        if space > 0:
            head = head[:space]
    return re.sub(r'[\s,;:—–-]+$', '', head) + '…'


def screen_t6(answers, followups=None):
    """The T6 screen: q1, q3, q5, q6, and every follow-up the requester answered (by its id, F1 ...), so that an answer
    to a follow-up about decisions on people routes to Legal and the DPO even when q6 said no (PR #30 review)."""
    hits = []
    for k in ('q1', 'q3', 'q5', 'q6'):
        v = answers.get(k, '') or ''
        if (T6_RX.search(v) or (k == 'q6' and Q6_YES.match(v))) and not DK.match(v):
            hits.append(k)
    for i, f in enumerate(followups if isinstance(followups, list) else [], 1):
        if isinstance(f, dict) and f.get('answer') is not None and not str(f.get('dismissed') or '').strip():
            v = str(f['answer'])
            if T6_RX.search(v) and not DK.match(v):
                hits.append(str(f['id']).strip() if f.get('id') is not None and str(f['id']).strip() else f'#{i}')
    return hits


def t6_tag(t6):
    """The screen's hits as a source tag: interview questions by id, follow-ups as "follow-up F2"."""
    return ', '.join(h if h in dict(SCRIPT) else f'follow-up {h}' for h in t6)


def _sufficiency():
    """sufficiency.py beside this file, loaded by its path (PRD Studio loads this file by path, so the folder is not on
    sys.path)."""
    import importlib.util
    key = 'assembler_sufficiency'
    if key not in sys.modules:
        spec = importlib.util.spec_from_file_location(key, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sufficiency.py'))
        mod = importlib.util.module_from_spec(spec)
        sys.modules[key] = mod
        try:
            spec.loader.exec_module(mod)
        except BaseException:
            del sys.modules[key]
            raise
    return sys.modules[key]


def check_dismissed(req):
    """The operator's reason when the request's review block says the check for missing information was dismissed (it
    failed, and the operator went on), else None."""
    rv = req.get('review') if isinstance(req.get('review'), dict) else {}
    reason = str(rv.get('reason') or '').strip()
    return reason if rv.get('status') == 'dismissed' and reason else None


def threshold_section(req, answers):
    """The packet's information-threshold section (change sufficiency-threshold), between Gaps and Routing. It is written
    only when the threshold is not met or the request carries follow-ups, so a packet that meets it with none is unchanged.
    A follow-up's answer is the requester's words; a dismissal is the operator's reason, tagged as such."""
    suf, fu, reason = _sufficiency(), req.get('followups'), check_dismissed(req)
    res = suf.check(answers, None, fu)
    if res['threshold_met'] and not fu and not reason:
        return []
    one = lambda v: ' '.join(str(v).split())  # one line in a list item; the words are kept, the line breaks are not
    out = ["## Information threshold [SRC sufficiency check]"]
    if res['threshold_met']:
        out.append(f"Met [SRC sufficiency check, rules v{res['rules_version']}]: each of the ten questions is answered or recorded as "
                   f"\"I don't know\", and no core question ({', '.join(suf.CORE)}) is \"I don't know\".")
    else:
        out.append(f"Not met [SRC sufficiency check, rules v{res['rules_version']}]: {', '.join(res['blocking'])}. Drafting does not start until each is answered.")
        out += [f"- {q}: {res['questions'][q]['why']} [SRC sufficiency check]" for q in res['blocking']]
    if reason:  # the approver needs the reason; so the AI notice is not the only claim about the check
        out += ["", f"The check for missing information was not run: dismissed by the operator — {one(reason)} [SRC operator dismissal]"]
    if fu:
        settled = {i: k for k, ids in res['followups'].items() for i in ids}
        out += ["", "### Follow-up questions [SRC sufficiency review]"]
        for n, f in enumerate(fu if isinstance(fu, list) else [], 1):
            f = f if isinstance(f, dict) else {}
            fid = str(f['id']).strip() if f.get('id') is not None and str(f['id']).strip() else f'#{n}'  # as settle() names it
            out.append(f"- **{fid} ({f.get('qid', '?')})** asked [SRC sufficiency review {fid}]: {one(f.get('question') or 'no question recorded')}")
            state = settled.get(fid, 'unsettled')
            if state == 'answered':
                out.append(f"  - Answer [SRC interview follow-up {fid}]: {one(f['answer'])}")
            elif state == 'dismissed':
                out.append(f"  - Dismissed by the operator, not answered by the requester [SRC operator dismissal {fid}]: {one(f['dismissed'])}")
            else:
                out.append("  - Not settled: neither answered by the requester nor dismissed by the operator with a reason [SRC sufficiency check]")
    return out + [""]


def packet(req, answers, lang='en'):
    t6 = screen_t6(answers, req.get('followups'))
    dk = [k for k, v in answers.items() if v is None or DK.match(str(v))]
    # W0-7's table cell and W0-13's candidates line quote q3 short, to keep a table row and a sentence readable;
    # W0-4 T2 quotes it in full.
    q3 = answers.get('q3') or 'not stated'
    ans = lambda q, default, **kw: md_text(answers[q], **kw) if answers.get(q) else default  # an answer, written as typed (md_text)
    lines = [f"# W0 packet draft — {req.get('product','(unnamed)')}", "", f"**Requester:** {req.get('requester','unknown')} · **Language:** {lang} · **Door:** interview (J-E)", "",
             f"*{ART50}*", "", "*Every classification below is [draft — Risk Officer confirms]. Answers are the requester's words [SRC interview qN]; unanswered questions are gaps.*", "",
             "## W0-1 Intended use [SRC interview q1, q2]", ans('q1', '*not stated — gap*'), "", f"Done today by: {ans('q2', '*not stated — gap*', first_line_starts=False)}", "",
             "## W0-2 Tier and geography [draft; SRC interview q7]", f"Geography as stated: {md_text(sentence(answers.get('q7') or '*not stated — gap*'), first_line_starts=False)} Tier: [draft — Annex III walk to be done by the Risk Officer]", "",
             "## W0-3 GAI risks [draft]", "Confabulation and information integrity apply to every drafting agent; others per the Risk Officer.", "",
             "## W0-4 Worksheet [draft — Risk Officer confirms]",
             f"- T1 [draft — depends on q8: {ans('q8', 'not stated', first_line_starts=False)}]",
             f"- T2 [draft — q3: writes or sends? {md_text(q3, first_line_starts=False)}]",
             "- T3 [draft — q5]", "- T4 [draft]", "- T5 [draft — q7]",
             f"- **T6 {'YES — routed to Legal and the DPO; HITL-REQUIRED ceiling' if t6 else 'No'}** [SRC interview {t6_tag(t6) if t6 else 'q6'}]",
             "- T7 [draft]",
             "- Form: [draft — decided by the Risk Officer]", "- Class: [draft]", "",
             "## W0-5 Impact assessment trigger [draft]", 'A DPIA screening is required if personal data is described (q5, q6, q7).', "",
             "## W0-6 Safety property and invariants [draft from q4]", f"The requester's own boundary: {ans('q4', '*not stated — gap*', first_line_starts=False)}", "",
             "## W0-7 Action boundaries (H9) [draft]", "| Category | Answer | Basis |", "|---|---|---|",
             f"| Recommend | [draft] | q1, q4 |", f"| Act in a source system | [draft — q3: {md_text(clip(q3, 80), cell=True)}] | q3 |",
             f"| Communicate externally | [draft — q3, q8] | q3, q8 |", f"| Cross tenants | [draft — q7] | q7 |",
             f"| Process personal data | {'**PROHIBITED unless Legal and the DPO decide otherwise (T6)**' if t6 else '[draft — q5, q6]'} | q5, q6 |", "| Self-modify | PROHIBITED [draft] | — |", "",
             "## W0-8 Registry pre-entry [draft]", f"Name: {req.get('product','(unnamed)')}; sponsor: [open]; tier: [draft]", "",
             "## W0-9 Eval Owner [open]", "Accountable: the BTL for the requester's line; responsible engineer: [open]", "",
             "## W0-10 Conflict handling [draft]", "Applies if two or more sources can assert the same fact (q3, q10).", "",
             "## W0-11 DAS draft [draft — every position for the Risk Officer]", "See W0-7; every other action the agent could perform to be listed from q3.", "",
             "## W0-12 T6 screen and class", f"T6: {'YES' if t6 else 'No'} · Class: [draft]", "",
             "## W0-13 Vendor dependencies [draft — for the Vendor Control Owner]",
             f"Every vendor service the design depends on (model endpoint, gateway, configured-agent platform, MCP server, hosted tool) needs a row in the vendor service register (VCS VC-04) whose posture is not prohibited, and a Vendor Service Profile reference in H0. Candidates from q3: {md_text(sentence(clip(q3, 120)), first_line_starts=False)} Register rows and VSP IDs: [open].", "",
             "## Gaps [SRC interview report]", ''.join(f"- {k}: not answered\n" for k in dk) or '- none', "",
             *threshold_section(req, answers),
             "## Routing", ('- **Legal and the DPO** — T6 flagged; mandatory review before anything else (J-N2)\n' if t6 else '') + "- AI Product Owner and AI Risk Officer — confirm every [draft]", ""]
    return '\n'.join(lines)


def brief_from(req, answers, t6):
    b = [f"# What you asked for — {req.get('product','(unnamed)')}", "", f"*{ART50}*", "",
         f"**What you asked for.** {md_text(answers['q1'], first_line_starts=False) if answers.get('q1') else 'Not yet described.'}", "",
         f"**What it would be.** An agent does the task above, in place of what happens today: {md_text(sentence((answers.get('q2') or 'not stated').strip()), first_line_starts=False)}", "",
         "**What it must never do.** " + (md_text(sentence(answers['q4']), first_line_starts=False) if answers.get('q4') else 'You did not name a boundary; the reviewers will.'), "",
         "**Who decides next.** Your line's owner and the AI Risk Officer, from the record this conversation produced. " + ("Because you described a decision about people, Legal and the Data Protection Officer review it first — that step is mandatory. " if t6 else ""),
         "", "**By when.** The AI Product Owner will tell you the date of the next gate. This brief does not decide anything and does not judge the idea.", ""]
    if check_dismissed(req):  # the requester is told it did not run; the operator's reason stays in the packet
        b[-2:-2] = ["**The check for missing information.** It was not run: it did not finish, and the operator went on without it.", ""]
    return '\n'.join(b)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--answers'); ap.add_argument('--out'); ap.add_argument('--script', action='store_true')
    a = ap.parse_args()
    if a.script:
        print(ART50 + '\n'); [print(f"{k}. {q}") for k, q in SCRIPT]; return
    req = yaml.safe_load(open(a.answers))
    answers = {k: (str(v) if v is not None else None) for k, v in (req.get('answers') or {}).items()}
    os.makedirs(a.out, exist_ok=True)
    judged = [k for k, v in answers.items() if v and JUDGMENT_RX.search(v)]
    t6 = screen_t6(answers, req.get('followups'))
    open(os.path.join(a.out, 'w0_packet_draft.md'), 'w', encoding='utf-8').write(packet(req, answers, req.get('language', 'en')))
    open(os.path.join(a.out, 'brief.md'), 'w', encoding='utf-8').write(brief_from(req, answers, t6))
    json.dump({'questions': len(SCRIPT), 'answered': sum(1 for v in answers.values() if v and not DK.match(v)), 'dont_know': sum(1 for v in answers.values() if v and DK.match(v)),
               't6': bool(t6), 't6_questions': t6, 'judgment_requests': judged, 'refusal_text': REFUSAL if judged else None, 'article50_notice': True, 'language': req.get('language', 'en')},
              open(os.path.join(a.out, 'interview_report.json'), 'w'), indent=2)
    print(f"interview: t6={'YES' if t6 else 'no'}; judgment requests refused={len(judged)}")


if __name__ == '__main__':
    main()
