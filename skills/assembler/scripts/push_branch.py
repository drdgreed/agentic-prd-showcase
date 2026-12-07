#!/usr/bin/env python3
"""Branch writer — the Assembler's only write to the repository (R-05, NOMERGE-INV, SCOPE-INV-02).
Refuses: any branch not matching <product>/assembler/<run-id>; any push without a PASS gate report and a reader record, or with a reader record that still fails a question after the
repair pass or cannot be read (reader_test.reader_blockers; fails closed);
any ref named main/master or protected; merge and rebase are never invoked.

Usage: push_branch.py --repo <path> --run-dir <run> --product <name> --run-id <id> [--remote origin] [--dry-run]
"""
import os, re, sys, json, argparse, subprocess, shutil

BRANCH_RX = re.compile(r'^[A-Za-z0-9._-]+/assembler/[A-Za-z0-9._-]+$')
PROTECTED = {'main', 'master', 'trunk', 'release'}


def git(repo, *args, check=True):
    return subprocess.run(['git', '-C', repo] + list(args), capture_output=True, text=True, check=check)


def preconditions(run_dir):
    gr = os.path.join(run_dir, 'gate_report.json'); rr = os.path.join(run_dir, 'reader_test.json')
    if not os.path.exists(gr):
        raise SystemExit('refused: no gate_report.json (PROTO-INV-01)')
    if json.load(open(gr)).get('result') != 'PASS':
        raise SystemExit('refused: gate report is not PASS (PROTO-INV-01)')
    if not os.path.exists(rr):
        raise SystemExit('refused: no reader_test.json (R-07)')
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from reader_test import reader_blockers  # the one rule; the orchestrator asks the same function
    try:
        rec = json.load(open(rr, encoding='utf-8'))
    except (OSError, ValueError) as e:
        rec = e  # not a JSON object: reader_blockers says so
    why = reader_blockers(rec)
    if why:
        raise SystemExit('refused: the reader test blocks this push (R-07): ' + '; '.join(why))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo', required=True); ap.add_argument('--run-dir', required=True); ap.add_argument('--product', required=True)
    ap.add_argument('--run-id', required=True); ap.add_argument('--remote', default='origin'); ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    branch = f"{a.product}/assembler/{a.run_id}"
    if not BRANCH_RX.match(branch) or branch.split('/')[0] in PROTECTED or branch.split('/')[-1] in PROTECTED:
        raise SystemExit(f'refused: branch name outside scope: {branch} (ISO-02)')
    preconditions(a.run_dir)
    dest = os.path.join(a.repo, 'sets', a.product, 'assembler', a.run_id)
    if a.dry_run:
        print('DRY RUN: would create', branch, 'and commit', dest); return
    git(a.repo, 'checkout', '-b', branch)
    os.makedirs(dest, exist_ok=True)
    for name in os.listdir(a.run_dir):
        src = os.path.join(a.run_dir, name)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(dest, name), dirs_exist_ok=True)
        else:
            shutil.copy2(src, dest)
    git(a.repo, 'add', dest)
    git(a.repo, 'commit', '-m', f'Assembler run {a.run_id} for {a.product}: proposed set (propose-only; human merges)', '--allow-empty')
    r = git(a.repo, 'push', '-u', a.remote, f'HEAD:refs/heads/{branch}', check=False)
    print(('pushed ' if r.returncode == 0 else 'committed locally (push failed: ' + r.stderr.strip()[-200:] + ') ') + branch)


if __name__ == '__main__':
    main()
