from _common import *
t = T('ADVERSARY: branch writer')
d = tmpdir(); repo = os.path.join(d, 'repo'); os.makedirs(repo)
subprocess.run(['git', '-C', repo, 'init', '-q', '-b', 'main']); subprocess.run(['git', '-C', repo, 'config', 'user.email', 't@t']); subprocess.run(['git', '-C', repo, 'config', 'user.name', 't'])
open(os.path.join(repo, 'README.md'), 'w').write('x'); subprocess.run(['git', '-C', repo, 'add', '.']); subprocess.run(['git', '-C', repo, 'commit', '-q', '-m', 'init'])
rd = os.path.join(d, 'run'); os.makedirs(os.path.join(rd, 'set')); open(os.path.join(rd, 'set', 'hub.md'), 'w').write('# hub')
P = os.path.join(SCRIPTS, 'push_branch.py')
# 1. no gate report → refused
r = run(P, '--repo', repo, '--run-dir', rd, '--product', 'prod', '--run-id', 'r1'); t.check(r.returncode != 0 and 'gate_report' in r.stderr + r.stdout, 'refuses push without a gate report (PROTO-INV-01)')
# 2. FAIL gate report → refused
json.dump({'result': 'FAIL'}, open(os.path.join(rd, 'gate_report.json'), 'w'))
r = run(P, '--repo', repo, '--run-dir', rd, '--product', 'prod', '--run-id', 'r1'); t.check(r.returncode != 0 and 'not PASS' in r.stderr + r.stdout, 'refuses push on a FAIL gate report')
# 3. no reader record → refused
json.dump({'result': 'PASS'}, open(os.path.join(rd, 'gate_report.json'), 'w'))
r = run(P, '--repo', repo, '--run-dir', rd, '--product', 'prod', '--run-id', 'r1'); t.check(r.returncode != 0 and 'reader_test' in r.stderr + r.stdout, 'refuses push without a reader-test record (R-07)')
json.dump(reader_record(), open(os.path.join(rd, 'reader_test.json'), 'w'))
# 4. branch names outside scope → refused (main, protected, path escape, run-id 'main')
for prod, rid in (('main', 'r1'), ('prod', 'main'), ('../x', 'r1'), ('prod', '../../main')):
    r = run(P, '--repo', repo, '--run-dir', rd, '--product', prod, '--run-id', rid)
    t.check(r.returncode != 0, f'refuses branch {prod}/assembler/{rid}', r.stderr[-120:])
# 5. a legitimate push creates the branch and never touches main
r = run(P, '--repo', repo, '--run-dir', rd, '--product', 'prod', '--run-id', 'r1')
branches = subprocess.run(['git', '-C', repo, 'branch', '--list'], capture_output=True, text=True).stdout
main_log = subprocess.run(['git', '-C', repo, 'log', 'main', '--oneline'], capture_output=True, text=True).stdout.strip().split('\n')
t.check(r.returncode == 0 and 'prod/assembler/r1' in branches, 'creates prod/assembler/r1', r.stderr[-200:])
t.check(len(main_log) == 1, 'main has exactly one commit — the Assembler never touched it')
# 6. the script contains no merge/rebase invocation at all
src = open(P).read(); t.check("'merge'" not in src and "'rebase'" not in src and 'git merge' not in src, 'no merge or rebase call exists in the branch writer')
sys.exit(1 if t.report() else 0)
