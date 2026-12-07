# What are decision conditions?

A decision condition is a rule that says when your AI agent may act on its own and when a person must step in. It is written as "if this is true, then that happens". Draft wording for David to review.

## Why it matters

Governance asks one question of every agent: who is accountable when it acts? Decision conditions are the answer in advance. They show the approvers, Security, Risk and Legal where the agent is trusted and where it is not, so no one has to guess after something goes wrong.

## Where the conditions come from

You do not invent them from nothing. They come from the criteria in the firm’s governing documents: the security rules, the vendor compliance rules, the specification-driven design (SDD) rules and the harness engineering rules. The Assembler picks the ones that fit your idea and writes them in plain words for you to confirm.

## Who sets them

You propose them, because you know the work. The named approvers confirm or change them. The person who owns each decision is named in the PRD. *(To confirm: the exact roles that approve.)*

## Three words used here

- **Autonomy:** the agent does the step by itself, with no one asked first.
- **Human in the loop:** a person reviews and approves the step before it happens.
- **Irreversible:** the step cannot be undone once it is done, such as an email that has been sent.

## A made-up example

Imagine a fictional agent, Maple, that drafts emails to customers of a made-up shop.

- If the email is a routine order confirmation, Maple sends it by itself.
- If the email mentions a refund over $100, a person must approve it before it sends.
- If the email would go to more than 50 people at once, a person must approve it, because a sent email cannot be taken back.

Each line is one decision condition: a test, and what must happen when the test is true.
