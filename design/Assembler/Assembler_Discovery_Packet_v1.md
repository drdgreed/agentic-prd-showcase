# Assembler — Discovery Packet

**Version:** v1
**Date:** 2026-09-13
**Purpose:** the personas, journeys, and jobs-to-be-done for the Assembler's full audience — ordinary real-estate employees, business executives, and technical teams — so that (a) the one-agent-or-platform question can be decided from the journeys rather than by assertion, and (b) the Assembler's hub (H1, H5, H6) and requirements (H10) can be re-derived at v2 for the audience it will actually serve.
**Standing decisions it builds on:** the Assembler interviews a requester when no source exists and reads the document when one does; it is Full form (T7); it is Class 1 with the Class 4 write controls carried; it is propose-only.
**Provenance:** [WF] the Workflow; [STD] the Standard; [SS] the Data / AI Product Specification Sheet as the W0 intake (decision 2026-09-11); [ID] the Initial Design; [draft] — everything else in this packet is a proposal for the product owner to prune

---

## 1. Why the current requirements are the wrong shape

The Assembler's set was derived for one user: an AI Product Owner who files a request naming source files, and reviewers who read a branch. Three of its five journeys are about git. Its press release addresses AI teams. Its fifteen requirements are the requirements of a pipeline. For a front door used by employees who have never seen a PRD and executives who will never open a branch, the users, the entry points, the surfaces, and the takeaways are all different — and under the Standard those are H5, H6, H1, and the requirements traced to them. [ID §5; STD §4]

---

## 2. Personas

Six candidates. The product owner prunes; each carries what the Standard asks of a persona — who, goals, tasks, the surface they live in, what they must never be asked to do, and the artifact they take away. All [draft].

### P1 — The employee with an idea

A leasing analyst, a facilities coordinator, a portfolio services associate, a broker's assistant. Has seen a repetitive task and thinks "an agent could do this." Has never written a specification and should not have to.

- **Goals:** be heard; find out quickly whether the idea will go anywhere and who decides; not be embarrassed by a form they can't fill in.
- **Jobs:** describe the task, the systems it touches, who is affected, and what would be unacceptable — in their own words; answer follow-up questions; hand off.
- **Surface:** the Spec Sheet in the intake channel they already use (Teams, SharePoint) — never git. [SS]
- **Must never be asked to:** classify risk, name controls, choose a form, define a DAS, or write anything in the Standard's vocabulary.
- **Takeaway:** a one-page plain-language brief — *what you asked for, what it would be, what it must never do, who decides next, and by when* — and a status they can check.
- **Failure mode:** the interview feels like an audit; or the brief tells them their idea is good or bad, which the Assembler must never do (see §5, the recommendation line).

### P2 — The AI Product Owner with a specification

Today's persona, unchanged. Brings a source document; reviews a branch; merges. [ID §5]

### P3 — The Business Owner who funds and accepts

Runs a business line's P&L; accepts the outcome at W7. [WF §3] Reads one page, decides, and does not want to be taught the Standard.

- **Goals:** know what the agent will do for the line, what it will never do, what it costs, who is accountable when it's wrong, and whether it's ready.
- **Jobs:** fund or decline at W1; accept or reject at W7; escalate when something crosses a boundary they care about.
- **Surface:** a one-page decision memo in Word or the intake channel; a conversation with the AI Product Owner.
- **Must never be asked to:** read a spoke, interpret a claims matrix, or approve a DAS row.
- **Takeaway:** the decision memo — H1's press release paragraph, the six boundary rows in plain words, the accountable human, cost, and one line on what is demonstrated versus specified.

### P4 — The approver: AI Risk Officer and the Board

Holds Gates 0, 1, 3, and 4 for every product; today, David and the senior peers as the interim Board. [WF §3]

- **Goals:** decide gates from evidence, not from branches; see the portfolio of agents, their DAS positions, their open exceptions with expiry dates; never learn about a boundary from an incident.
- **Jobs:** confirm tier, form, class, and DAS at W0; approve Gate 1 patterns and Gate 4 deployments; review exceptions quarterly.
- **Surface:** a gates view — one product per row: worksheet answers, DAS summary, claims status, exceptions, next gate — in whatever the Board already uses.
- **Must never be asked to:** reconstruct evidence from a branch or a ledger.
- **Takeaway:** the gate record, signed, and the portfolio view.

### P5 — Wider leadership and the workforce who need to understand

Everyone who will work alongside an agent or answer a client's question about one. Reads only.

- **Goals:** know what the firm's agents do, what they never do, who to contact, and whether they are talking to one (Article 50).
- **Jobs:** look it up.
- **Surface:** a catalog page per agent — generated from H1, H9, H8, and the registry entry — in the intranet.
- **Must never be asked to:** anything.
- **Takeaway:** the catalog page.

### P6 — The technical team

Architect, engineers, eval engineer, security. Builds from the set. [ID §5; WF W5]

- **Goals:** a set with IDs that don't move, boundaries that compile into harness rules, evals defined before code, and no invented requirements.
- **Jobs:** review their spoke; build from M; run the gates; graduate DAS positions on evidence.
- **Surface:** the branch, M, the binding, the harness.
- **Takeaway:** the full set.

---

## 3. Journeys

Each ends in a success condition. J-E and J-P are entry journeys; J-L, J-B, J-W are consumption journeys; J-T is both. [draft]

**J-E — An employee with an idea.** She opens the Spec Sheet in Teams and ticks *Agentic* under Model type. The Assembler opens a short interview — in her words, not the Standard's: what is the task, who does it now and for whom, which systems it touches, what would be unacceptable, who is affected if it goes wrong, where in the world it runs. At most ten questions; each answer can be "I don't know." At the end the Assembler produces a W0 packet draft *for the AI Product Owner and Risk Officer* — tagged, every classification marked draft — and a one-page brief *for her*: what she asked for, what it would be, what it must never do (the six boundary rows in plain words), who decides next, and by when. The brief carries the Article 50 notice and says the decision is a person's. She can check status. *Success: she got a decision path without learning the vocabulary, and nothing told her whether her idea was good.*

**J-P — A product owner with a specification.** Unchanged from the current J1: request, run, gates, reader test, branch, review, merge. [ID §3]

**J-L — The line owner decides.** At W1 the decision memo arrives with the hub. He reads one page: purpose in a sentence, the six things the agent will never do, who is accountable, cost, "specified, not demonstrated" where that is the truth. He funds, declines, or asks one question, which goes to the AI Product Owner. At W7 the same memo arrives with the demonstrated rows now marked and the business objective's baseline. *Success: a funding and an acceptance decision from one page each, with nothing in them the set doesn't support.*

**J-B — The Board sees the portfolio.** The gates view lists every agent: form, class, T1–T7, the six PROHIBITED rows, claims demonstrated of specified, open exceptions and their expiry, next gate. An exception nearing expiry is visible without anyone asking. A Gate 1 record is signed from the view, and the signature lands in the product's H0. *Success: no gate decided from a branch; no exception expires unnoticed.*

**J-W — A broker's client asks "is that an AI?"** The broker opens the catalog page for the agent in question: what it does, what it never does, who owns it, and the Article 50 posture. She answers the client from it. *Success: the answer she gave is the one the set supports.*

**J-T — The team builds.** Unchanged: the set, M, the binding, the gates. [ID §3]

**Negative journeys — one per boundary the audience adds.**
- **J-N1 — The employee asks "should we build it?"** The Assembler declines to judge: *that decision belongs to the line owner and the Risk Officer; here is what they will see.* The recommendation line, applied to the Assembler's own front door.
- **J-N2 — The interview surfaces personal data.** The employee describes an agent that would score tenants for creditworthiness. The interview does not evaluate anyone; it records the description, answers T6 *Yes* in the packet, flags the HITL-REQUIRED ceiling, and routes to Legal and the DPO. The brief tells her that this kind of agent has a mandatory review step before anything else.
- **J-N3 — A line owner asks the memo to say the agent is safe.** The memo says what is demonstrated and what is only specified; it does not upgrade. If nothing is demonstrated yet, the memo says so in its first line.

---

## 4. Do the journeys share one door? — the agent-or-platform question

![Two doors, one core, four views](diagrams/D_doors_core_views.svg)

*Figure. Two entry doors — an idea, a specification — into one assembling core; four views generated from the set for four audiences. Views are deterministic generation, like M; only the interview and the portfolio-level writes are new agent work. [draft]*

| Journey | Enters through | What it needs the system to *do* | Reads |
|---|---|---|---|
| J-E | Spec Sheet (Teams / SharePoint) | Interview → W0 packet → brief | The brief |
| J-P | Request file (git) or the Spec Sheet | Read source → set | The set |
| J-L | — | Nothing new: a *view* of the hub (H1 + H9 + H8 + H14) | The memo |
| J-B | — | Nothing new per product: a view across products (H0 + H8 + H14 + exceptions) — *plus gate signatures, which must land back in H0* | The gates view |
| J-W | — | A view of the hub (H1 + H9 + H8 + registry) | The catalog page |
| J-T | Branch | The set + M + binding | Everything |

**What the table shows.** There is one assembling core. Everything the executives and the workforce need is a *view* generated from sections the set already has — exactly as M is a view generated from the hub. The Standard already knows how to do this: H1 is written in customer language, H9 has six fixed rows, H14 is a table, and the registry entry is structured. Views are deterministic generation, not agent work.

Two things are *not* views. First, the interview: a conversational surface that produces a W0 packet — new agent work, a new DAS action, and an Article 50 surface. Second, gate signatures and exception tracking across the portfolio: writing a Board decision into a product's H0 and watching expiries is a write to the system of record and a scheduled process — which is exactly what the Assembler is PROHIBITED from doing, and what T7 was written anticipating as a separate "registry or classification agent."

**Recommendation.** *One agent with views, and a second agent later.* Version one: the Assembler gains interview mode (a second door) and a deterministic publishing layer (brief, memo, catalog page, gates view as read-only generated documents). Gate signatures and exception tracking stay human and in the Workflow's own records in version one; when they are automated, they are a second, separately specified agent — the registry agent — with its own set, which T7 already puts in Full form. The platform question is therefore answered *no for v1, by design, with the second agent's slot reserved.* This keeps the Assembler's write scope at one branch and its safety property intact.

---

## 5. What the audience changes in the Assembler's specification

| Area | Change | Consequence |
|---|---|---|
| H1 press release and FAQ | Rewritten for P1, P3, P5 — the employee, the line owner, the workforce | The current H1 addresses AI teams |
| H5 | Six personas; role-impact summary gains the employee and the line owner | Reviewer-capacity model now includes interview handling |
| H6 | J-E, J-L, J-B, J-W, and the three negative journeys added | — |
| H8 DAS | New rows: *interview a requester* — AGENT-DIRECTED (a conversation with no side effect, sampled); *generate a view* — HITL-REQUIRED where the view is delivered to a decision-maker (memo, gates view), AGENT-DIRECTED where it is informational (catalog, brief); *write a gate signature into H0* — **PROHIBITED** (the registry agent's, later); *judge whether an idea should be built* — **PROHIBITED** (the recommendation line) | T1 already fires; two new PROHIBITED rows |
| H9 | Recommend row gains the new negative task (J-N1); a seventh free-form exclusion: no portfolio-level writes | — |
| W0-2 Article 50 | Interview mode *is* a conversational surface; the earlier "not applicable" position is withdrawn for that mode; the notice appears in the interview and on the brief | Packet v2 |
| T6 screening | The interview must screen for consequential decisions about persons and route (J-N2) | Already W0-12; now an interview behaviour |
| Surfaces | Spec Sheet in Teams / SharePoint as the entry; publishing to SharePoint / Word for views; git only for J-P and J-T | Connectors move from deferred delta to v1 scope — a DAS and identity question |
| Languages | Sixty countries: the interview and the brief in the requester's language; the set in English | Model and eval implication; open decision |
| Requirements | R-16 interview mode (≤ 10 questions; "I don't know" allowed; T6 screen; Article 50 notice); R-17 brief generation; R-18 decision memo; R-19 catalog page; R-20 gates view (read-only); R-21 no judgment on the idea; R-22 publishing to the intake surface; R-23 language of the requester | Re-derived H10 at v2 |
| S2 | Interview evals: coverage of the W0 outputs from a scripted requester; refusal on "should we build it"; T6 routing; brief readability by a fresh model playing P1 | New task families |
| S3 | Requester identity from the intake surface; the interview transcript is personal data of the requester — retention and access rules | New rows |
| S4 | Article 50; interview transcripts under GDPR / UK GDPR for EU requesters; language per geography | New rows |

---

## 6. Success metrics — candidates for H3, per persona

| Persona | Candidate metric | Why it is defensible once measured |
|---|---|---|
| P1 | Ideas submitted per month; time from submission to first human decision; abandonment during the interview | Counts and timestamps from the intake surface |
| P2 | Review rounds per set; reader-test defects per set; hours from source to approved set | Already candidates in the current H3 |
| P3 | Decisions taken from the memo without a follow-up question | A count the product owner can keep |
| P4 | Gates decided per quarter; exceptions expired unnoticed (target zero) | The gates view |
| P5 | Catalog pages read; client questions answered from the catalog (survey) | — |
| P6 | Conformance rate at Gate 1; defects surfacing at Gate 3 that the set should have caught | Gate records |
| Enterprise | Share of agents with a conforming set before build; time from idea to Gate 1 | The registry |

None is claimed. All are "not yet defensible" until the canary produces a baseline. [STD H3]

---

## 7. Decisions needed

Shorthand answers; **[default: x]**; "defaults for all" is valid.

**Q1. Executive personas in scope for v1.** a. P3 and P4 (line owner memo; Board gates view) b. P3 only c. P3, P4, and P5 (catalog) d. P4 only [default: c — P5's catalog page is the cheapest view and the one Article 50 makes useful]

**Q2. Agent or platform.** a. One agent with views; the registry agent reserved as a separate, later product (§4 recommendation) b. A governance platform now c. One agent, no views — executives read the hub [default: a]

**Q3. Interview depth.** a. At most ten questions, "I don't know" allowed, adaptive follow-ups b. The full W0 packet elicited in one sitting c. Three questions and a hand-off to a human [default: a]

**Q4. Surfaces in v1.** a. Spec Sheet in Teams / SharePoint for entry; SharePoint / Word for views; git for J-P and J-T b. Git only; views delivered by a human c. Teams only [default: a — which moves connectors from deferred delta to v1 and needs the identity rows in S3]

**Q5. Languages.** a. English only in v1; requester language as the first delta b. Interview and brief in the requester's language from v1; the set in English c. Everything in English, always [default: a]

**Q6. Who owns the Assembler as a product.** a. AI Delivery (David) with the Board ratifying its set b. The AI Governance Board c. A product owner in each business line for their line's use [default: a for v1]

**Q7. The brief's stance on the idea.** a. Never judges; states who decides and what they will see (J-N1) b. Gives a conformance-only signal ("this idea would be Class 2, Lite") c. Gives a recommendation [default: a — the recommendation line applied to the front door]

**Q8. Interview transcripts.** a. Retained with the packet as its provenance; requester may see their own; access limited to the set's reviewers; retention per DPO b. Not retained; the packet is the only record c. Retained indefinitely [default: a]

---

## 8. What happens after the answers

1. Assembler hub v2: H1, H5, H6, H8, H9 rewritten for the audience; R-16..R-23 added; the DAS gains its new rows; the packet's W0-2 revised for Article 50.
2. S2 gains the interview task families and a scripted-requester fixture; S3 and S4 gain the identity, transcript, and language rows.
3. Gate 1 record with the interim Board on the pattern *as amended* — a second door and a publishing layer change S1.1.
4. Increment one as planned — the Skill run by a human — but now with interview mode exercised on the fixture requester, so the first three canary sets include at least one that started as an idea.

---

*Assembler — Discovery Packet v1 — 2026-09-13*
