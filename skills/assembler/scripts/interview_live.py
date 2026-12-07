#!/usr/bin/env python3
"""Live interview — the interview door asked in a terminal (J-E), for a person answering in the room.

Asks the ten script questions from interview.py, one at a time, after the AI notice. An empty answer is recorded as
"I don't know". A core question (sufficiency.CORE) answered "I don't know" is asked once more, with one sentence saying
why it is needed; a second "I don't know" is recorded, and is never pressed further — the information threshold is then
not met, and the closing lines say so. With --prefill, each prepared answer is shown and Return accepts it, or typing
replaces it — so a rehearsed answer can be used without retyping, and a changed answer is taken as said.
Writes answers.yaml into --out, then runs interview.py on it and prints the brief. With --models, and the threshold met,
it then runs the check for missing information (sufficiency.ask: one call to the review model, then each follow-up put to
the requester, or dismissed by the operator with a reason), writes the follow-ups and the review block into answers.yaml,
and writes the packet again. Without --models it says how to run that check: the orchestrator drafts only on one.

Usage: interview_live.py --product "Project Meridian" --requester "OCS VP, Services" --out runs/live [--prefill answers.yaml] [--models models.yaml]
"""
import os, sys, argparse, subprocess, yaml

HERE = os.path.dirname(os.path.abspath(__file__))


def ask(prompt, prepared):
    if prepared:
        print(f"   prepared: {prepared}")
        print("   (Return to use it, or type the answer as given)")
    try:
        line = input('   > ').strip()
    except EOFError:
        line = ''
    if line:
        return line
    return prepared or "I don't know"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--product', required=True); ap.add_argument('--requester', required=True)
    ap.add_argument('--out', required=True); ap.add_argument('--prefill'); ap.add_argument('--language', default='en'); ap.add_argument('--models')
    a = ap.parse_args()
    sys.path.insert(0, HERE)
    from interview import SCRIPT, ART50  # the one script; this file adds no question
    import sufficiency as suf  # the threshold's rules; asking a core question again adds no question
    pre = (yaml.safe_load(open(a.prefill)) or {}).get('answers', {}) if a.prefill else {}
    os.makedirs(a.out, exist_ok=True)
    print('\n' + ART50 + '\n')
    answers = {}
    for i, (k, q) in enumerate(SCRIPT, 1):
        print(f"{i}. {q}")
        answers[k] = ask(q, (str(pre.get(k)).strip() if pre.get(k) else ''))
        if k in suf.CORE and suf.answer_status(k, answers[k])[0] == 'dont_know':
            print(f"   This one is needed before anyone can decide: {suf.CORE_WHY[k]}. Say whatever you know, even roughly, "
                  "or press Return to leave it as \"I don't know\".")
            answers[k] = ask(q, '')
        print()
    req = {'product': a.product, 'requester': a.requester, 'language': a.language, 'answers': answers}
    path = os.path.join(a.out, 'answers.yaml')
    yaml.safe_dump(req, open(path, 'w'), sort_keys=False, allow_unicode=True, width=120)
    r = subprocess.run([sys.executable, os.path.join(HERE, 'interview.py'), '--answers', path, '--out', a.out], capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit('interview failed: ' + r.stderr[-300:])
    rep = yaml.safe_load(open(os.path.join(a.out, 'interview_report.json')))
    if rep.get('refusal_text'):
        print(rep['refusal_text'] + '\n')
    print(open(os.path.join(a.out, 'brief.md'), encoding='utf-8').read())
    print(f"Recorded: {path}\nPacket:   {os.path.join(a.out, 'w0_packet_draft.md')}\nT6: {'YES — Legal and the DPO review first' if rep.get('t6') else 'no'}")
    res = suf.check(answers)
    print('Information threshold: met.' if res['threshold_met'] else
          f"Information threshold: not met — {', '.join(res['blocking'])}. The Assembler will not start drafting until "
          "each is answered (see the packet's Information threshold section).")
    if not res['threshold_met']:
        return
    if not a.models:  # the orchestrator drafts only on a recorded check (the AI Product Owner, 2026-10-02)
        print(f"Before drafting, run the check for missing information: sufficiency.py ask --request {path} --models <models.yaml>")
        return
    print('\nThe check for missing information:')
    if suf.ask(path, a.models) == 0:  # the follow-ups and the review block are now in answers.yaml; the packet shows them
        r = subprocess.run([sys.executable, os.path.join(HERE, 'interview.py'), '--answers', path, '--out', a.out], capture_output=True, text=True)
        if r.returncode != 0:
            sys.exit('interview failed: ' + r.stderr[-300:])


if __name__ == '__main__':
    main()
