# Change: enable-pull-requests

**Status:** proposed — deferred delta (Q26a) · **Date:** 2026-09-11

## Why
In v1 the Assembler pushes a branch and writes a run summary into the request; a human opens the pull request. Opening it automatically saves a step and puts the review on the platform's review surface.

## What is changing
- SCOPE-INV-02 modified: the agent may open a pull request from its run branch to the default branch, with the run summary as the description. It still cannot merge, approve, or comment after opening.
- H9 "Communicate externally" changes from No to "Yes — pull-request creation only", with the negative task updated.

## Predicted fix
Reviews start without a human copying a branch name; the run summary becomes the pull-request description.

## Predicted risk
- A pull-request creation tool is an outbound action; a misconfigured rule could allow comments or approvals — mitigated by a deny on every pull-request verb except `create`, and by the scope suite.
- Platform dependence — the rule syntax differs per git host; mitigated by writing the rule once the platform is known (WQ22e).

## Verdict (recorded at next iteration)
_pending_
