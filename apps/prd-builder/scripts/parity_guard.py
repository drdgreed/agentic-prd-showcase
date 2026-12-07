#!/usr/bin/env python3
"""PRD Builder's parity guard (decision B5; EX-03 Amendment 1 (g)c).

PRD Builder is a copy of PRD Studio that must do the same things, deterministic and AI-enabled. The guard maps PRD
Studio's names to PRD Builder's (BRAND), then compares the two apps file by file. Strict files (the sidecar and its
tests, the bridge contract, the main process, the build, its scripts and fixtures) must be byte-identical apart from
the allowlist's exact replacements; so are the screens' rules, the .ts files without layout under src/screens and
src/components (review A-01). Watched files (the screens' layout, guides, README, TODO and the app's tests) may differ
and are listed; an app test that checks less than PRD Studio's, or is dropped, fails unless the allowlist says why; and
every call the screens make to the sidecar (bridge invoke, method and arguments) must match PRD Studio's (review A-01).
The allowlist, scripts/parity_allowlist.yaml, gives a reason for every entry; an entry that matches nothing fails.

Usage: parity_guard.py [--quiet] [--unchanged-since REF]   (REF: also fail if apps/prd-studio changed, (g)d)
Exit: 0 pass, 1 a difference that is not allowed, 2 the allowlist is malformed.
"""
from __future__ import annotations

import argparse
import difflib
from collections import Counter
import re
import subprocess
import sys
from pathlib import Path

import yaml

APP = Path(__file__).resolve().parents[1]
REPO = APP.parents[1]
STUDIO = REPO / 'apps' / 'prd-studio'
ALLOWLIST = APP / 'scripts' / 'parity_allowlist.yaml'

# PRD Studio's names, and PRD Builder's (B1). No name contains another, so the order does not matter.
BRAND = (
    ('PRD Studio', 'PRD Builder'),
    ('PRD-Studio', 'PRD-Builder'),
    ('PRD_STUDIO', 'PRD_BUILDER'),
    ('prd-studio', 'prd-builder'),
    ('prd_studio', 'prd_builder'),
    ('prdStudio', 'prdBuilder'),
    ('PrdStudio', 'PrdBuilder'),
    ('prdstudio', 'prdbuilder'),
)
BRAND_RX = (
    # The IPC channels' prefix: 'prd:invoke', 'prd:event:<name>', 'prd:print:job', 'prd:print:rendered'.
    (re.compile(r"(?<![\w.-])prd:(?=invoke|event|print)"), 'prdb:'),
    # The name split over two lines, in a comment or in a string joined across lines.
    (re.compile(r"PRD( ?['\"]?\n[ \t]*(?:# |// )?['\"]?)Studio\b"), r'PRD\1Builder'),
)

WATCHED_DIRS = ('src/', 'tests/', 'e2e/', 'docs/')
WATCHED_FILES = ('README.md', 'TODO.md')
TEST_DIRS = ('tests/', 'e2e/')
# covered() is the bubble tests' own assertion, four expects in one (review Q-05).
CHECK_RX = re.compile(r'\b(?:(?:expect|assert)\s*(?:\.\w+\s*)?|covered\s*)\(')
# A test switched off or singled out: vitest's and Playwright's skip, only, fixme, todo, skipIf, runIf (review G-11).
SKIP_RX = re.compile(r'\b(?:it|test|describe)\s*\.\s*(?:skip|only|fixme|todo|skipIf|runIf)\b')
KEYS = ('replace', 'differ', 'builder_only', 'studio_only', 'fewer_checks', 'min_checks', 'calls')
# The screens' rules: logic without layout, held strict so a later screen cannot change one unseen (review A-01).
STRICT_LOGIC = re.compile(r'^src/(?:screens|components)/.+\.ts$|^src/app/kept\.ts$')
INVOKE_RX = re.compile(r'\.invoke\(')


def to_builder(text: str) -> str:
    """PRD Studio's text with PRD Builder's names."""
    for old, new in BRAND:
        text = text.replace(old, new)
    for rx, new in BRAND_RX:
        text = rx.sub(new, text)
    return text


def zone(rel: str) -> str:
    """'watched' for the screens, the guides and the app's tests; 'strict' for everything else, new files included."""
    watched = rel.startswith(WATCHED_DIRS) or rel in WATCHED_FILES
    # The tests' fixtures (captured sidecar replies, cases) are held strict: a test's data cannot drift unseen (G-11).
    held = rel.startswith(('src/bridge/', 'tests/fixtures/')) or STRICT_LOGIC.match(rel)
    return 'watched' if watched and not held else 'strict'


def call_sites(text: str) -> list:
    """Each call to the sidecar in the text, its arguments as written without spaces: "'sessions.get',{id}"."""
    out = []
    for m in INVOKE_RX.finditer(text):
        i, depth, quote = m.end(), 1, None
        while i < len(text) and depth:
            c = text[i]
            if quote:
                if c == '\\':
                    i += 1
                elif c == quote:
                    quote = None
            elif c in '\'"`':
                quote = c
            elif c in '()':
                depth += 1 if c == '(' else -1
            i += 1
        args = re.sub(r'\s+', '', text[m.end():i - 1])
        if args[:1] in ('\'', '"'):  # a call that names a bridge method
            out.append(args)
    return out


def calls(root: Path, rels: set, mapped: bool) -> Counter:
    """The calls to the sidecar in an app's watched screens (src/bridge is strict already), counted."""
    found = Counter()
    for rel in rels:
        if rel.startswith('src/') and rel.endswith(('.ts', '.tsx')) and zone(rel) == 'watched':
            text = read(root / rel)
            if isinstance(text, str):
                found.update(call_sites(to_builder(text) if mapped else text))
    return found


def files(root: Path) -> set:
    """The files git tracks under root, and new ones it does not ignore, as paths relative to root."""
    out = subprocess.run(['git', '-C', str(root), 'ls-files', '-z', '--cached', '--others', '--exclude-standard',
                          '--', '.'], check=True, capture_output=True).stdout.decode('utf-8')
    return {p for p in out.split('\0') if p and (root / p).is_file()}


def read(path: Path):
    data = path.read_bytes()
    try:
        return data.decode('utf-8')
    except UnicodeDecodeError:
        return data


def diff(a: str, b: str) -> list:
    """The removed (-) and added (+) lines from a to b."""
    lines = list(difflib.unified_diff(a.splitlines(), b.splitlines(), lineterm='', n=0))[2:]
    return [line for line in lines if not line.startswith('@@')]


def load_allowlist() -> tuple:
    data = yaml.safe_load(ALLOWLIST.read_text(encoding='utf-8')) or {}
    problems = [f'unknown section {k!r}; the sections are {", ".join(KEYS)}' for k in data if k not in KEYS + ('version',)]
    # A replacement made in several files at once names them all (files:); it stands for one entry per file, each of
    # which must match (B35: the practice run's sixteen documents share one first line).
    expanded = []
    for e in data.get('replace') or []:
        if isinstance(e, dict) and isinstance(e.get('files'), list) and 'file' not in e:
            expanded += [{**{k: v for k, v in e.items() if k != 'files'}, 'file': f} for f in e['files']]
        else:
            expanded.append(e)
    if data.get('replace'):
        data['replace'] = expanded
    for key in KEYS:
        for e in data.get(key) or []:
            name = 'call' if key == 'calls' else 'file'
            if not isinstance(e, dict) or not e.get(name) or not str(e.get('why') or '').strip():
                problems.append(f'{key}: every entry needs a {name} and a why: {e!r}')
            elif key == 'calls' and e.get('change', 'added') not in ('added', 'removed'):
                problems.append(f'calls: {e[name]} needs change: added or removed')
            elif key == 'replace' and not (isinstance(e.get('studio'), str) and isinstance(e.get('builder'), str)):
                problems.append(f'replace: {e["file"]} needs the studio text and the builder text')
            elif key == 'min_checks' and not (isinstance(e.get('checks'), int) and e['checks'] > 0):
                problems.append(f'min_checks: {e["file"]} needs the number of checks it must keep')
    return data, problems


# EX-03 Amendment 2 (standards/records/EX-03_Amendment_2_PRD_Studio_Rehearsal_Fixture.md): the one file in
# apps/prd-studio that may differ from main, and only by added lines (the regenerated rehearsal fixture's S3.7).
AMENDED = 'apps/prd-studio/fixtures/replay/set/{{P}}_S3_Identity_Access_Security.md'
# EX-03 Amendments 4 and 5 (standards/records/EX-03_Amendment_4_*.md, _5_*.md): two PRD Studio test files
# that may differ from main in exactly this many lines, each differing from its old form only in digits (the expected
# version of the sufficiency rubric: 1 to 2, then 2 to 3).
AMENDED_TESTS = {'apps/prd-studio/service/tests/test_rehearsal.py': 1, 'apps/prd-studio/service/tests/test_threshold.py': 3}


# EX-03 Amendment 6 (standards/records/EX-03_Amendment_6_PRD_Studio_Audit_Exception.md): PRD Studio's CI audit script may
# gain one more advisory exception, as added lines only, at most this many (the entry GHSA-fc5q-39xc-vjpf, picomatch).
AUDIT_SCRIPT = 'apps/prd-studio/scripts/audit.mjs'
AUDIT_SCRIPT_MAX_ADDED = 6


def unchanged_since(ref: str) -> list:
    """EX-03 (g)d: apps/prd-studio is as it was at ref, with no new files. Amendment 2 allows AMENDED to gain lines;
    Amendments 4 and 5 allow AMENDED_TESTS to change a few digits."""
    fails = []
    allowed = [f':(exclude,literal){p}' for p in (AMENDED, AUDIT_SCRIPT, *AMENDED_TESTS)]
    if subprocess.run(['git', '-C', str(REPO), 'diff', '--quiet', ref, '--', 'apps/prd-studio', *allowed]).returncode != 0:
        fails.append(f'apps/prd-studio differs from {ref}; PRD Studio is not to be changed (EX-03 (g)d)')
    for rel, n in AMENDED_TESTS.items():  # Amendments 4 and 5: exactly n lines, changed only in digits
        diff = subprocess.run(['git', '-C', str(REPO), 'diff', '-U0', ref, '--', rel], check=True, capture_output=True, text=True).stdout.splitlines()
        old = [l[1:] for l in diff if l.startswith('-') and not l.startswith('---')]
        new = [l[1:] for l in diff if l.startswith('+') and not l.startswith('+++')]
        if not (len(old) == len(new) <= n and all(re.sub(r'\d', '', o) == re.sub(r'\d', '', w) for o, w in zip(old, new))):
            fails.append(f'{rel} differs from {ref} by more than the {n} digit change(s) EX-03 Amendments 4 and 5 allow')
    audit = subprocess.run(['git', '-C', str(REPO), 'diff', '--numstat', ref, '--', AUDIT_SCRIPT],
                           check=True, capture_output=True, text=True).stdout.split()
    if audit and not (audit[1] == '0' and int(audit[0]) <= AUDIT_SCRIPT_MAX_ADDED):  # Amendment 6: added lines only, a few
        fails.append(f'{AUDIT_SCRIPT} differs from {ref} by more than the {AUDIT_SCRIPT_MAX_ADDED} added line(s) EX-03 Amendment 6 allows')
    numstat = subprocess.run(['git', '-C', str(REPO), 'diff', '--numstat', ref, '--', AMENDED],
                             check=True, capture_output=True, text=True).stdout.split()
    if numstat and numstat[1] != '0':
        fails.append(f'{AMENDED} loses lines against {ref}; EX-03 Amendment 2 allows added lines only')
    new = subprocess.run(['git', '-C', str(REPO), 'ls-files', '--others', '--exclude-standard', '--', 'apps/prd-studio'],
                         check=True, capture_output=True, text=True).stdout.split()
    if new:
        fails.append(f'apps/prd-studio has new files: {", ".join(new[:5])}')
    return fails


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--quiet', action='store_true')
    ap.add_argument('--unchanged-since', metavar='REF')
    args = ap.parse_args(argv)

    allow, problems = load_allowlist()
    if problems:
        print('\n'.join(f'allowlist: {p}' for p in problems))
        return 2
    by_file = {key: {e['file']: e for e in allow.get(key) or []} for key in KEYS if key not in ('replace', 'calls')}
    replace = {}
    for e in allow.get('replace') or []:
        replace.setdefault(e['file'], []).append(e)
    used, fails, notes = set(), [], []
    counts = {'strict': 0, 'watched': 0}

    def allowed(key: str, rel: str, what: str) -> bool:
        if rel not in by_file[key]:
            return False
        used.add((key, rel))
        notes.append(f'{rel}: {what} (allowed: {by_file[key][rel]["why"]})')
        return True

    studio_files, builder_files = files(STUDIO), files(APP)
    for rel in sorted(studio_files | builder_files):
        z = zone(rel)
        if rel not in builder_files:
            if not allowed('studio_only', rel, 'only in PRD Studio'):
                if z == 'watched' and not rel.startswith(TEST_DIRS):
                    notes.append(f'{rel}: only in PRD Studio')
                else:
                    fails.append(f'{rel}: in PRD Studio, missing from PRD Builder')
            continue
        if rel not in studio_files:
            # A test only PRD Builder has keeps at least the checks the allowlist records (review Q-05): the guard has no
            # PRD Studio file to hold it to, so without this a test such as the bubble coverage test could shrink unseen.
            m = by_file['min_checks'].get(rel)
            if m:
                used.add(('min_checks', rel))
                n = len(CHECK_RX.findall(read(APP / rel)))
                if n < m['checks']:
                    fails.append(f'{rel}: {n} checks where the allowlist keeps {m["checks"]} ({m["why"]})')
            if not allowed('builder_only', rel, 'only in PRD Builder'):
                if z == 'watched':
                    notes.append(f'{rel}: new in PRD Builder')
                else:
                    fails.append(f'{rel}: only in PRD Builder, and not on the allowlist')
            continue
        counts[z] += 1
        studio, builder = read(STUDIO / rel), read(APP / rel)
        texts = isinstance(studio, str) and isinstance(builder, str)
        want = to_builder(studio) if texts else studio
        for e in replace.get(rel, []) if texts else []:
            n = want.count(e['studio'])
            if n == 0 or ('count' in e and n != e['count']):
                fails.append(f'{rel}: the allowlist replaces {e["studio"]!r}, found {n} time(s) in PRD Studio\'s file')
                continue
            used.add(('replace', rel, e['studio']))
            want = want.replace(e['studio'], e['builder'])
        if want == builder:
            continue
        if z == 'strict':
            if not allowed('differ', rel, 'differs'):
                fails.append(f'{rel}: differs from PRD Studio\'s' + ('' if texts else ' (binary)'))
                fails.extend(f'    {line}' for line in (diff(want, builder)[:8] if texts else []))
            continue
        if not texts:
            notes.append(f'{rel}: changed (binary)')
            continue
        lines = diff(want, builder)
        notes.append(f'{rel}: changed, -{sum(l[0] == "-" for l in lines)} +{sum(l[0] == "+" for l in lines)} lines')
        before, after = len(CHECK_RX.findall(want)), len(CHECK_RX.findall(builder))
        skips_before, skips_after = len(SKIP_RX.findall(want)), len(SKIP_RX.findall(builder))
        if rel.startswith(TEST_DIRS) and (after < before or skips_after > skips_before):
            what = f'{after} checks where PRD Studio has {before}, {skips_after} skipped or singled out where it has {skips_before}'
            if not allowed('fewer_checks', rel, what):
                fails.append(f'{rel}: {what}; a test may check less, or be skipped, only with a reason on the allowlist')

    # Every call to the sidecar, by method and arguments, against PRD Studio's (review A-01).
    allowed_calls = {(e['call'], e.get('change', 'added')): e for e in allow.get('calls') or []}
    studio_calls, builder_calls = calls(STUDIO, studio_files, True), calls(APP, builder_files, False)
    moved = [(c, 'added', builder_calls[c] - studio_calls[c]) for c in builder_calls if builder_calls[c] > studio_calls[c]]
    moved += [(c, 'removed', studio_calls[c] - builder_calls[c]) for c in studio_calls if studio_calls[c] > builder_calls[c]]
    for call, change, n in sorted(moved):
        e = allowed_calls.get((call, change))
        if e and e.get('count', 1) == n:
            used.add(('calls', call, change))
            notes.append(f'call {change}: invoke({call}) x{n} (allowed: {e["why"]})')
        else:
            fails.append(f'a call to the sidecar was {change}: invoke({call}) x{n}; calls change only with a reason on the allowlist')

    for key in KEYS:
        for e in allow.get(key) or []:
            if key == 'calls':
                if ('calls', e['call'], e.get('change', 'added')) not in used:
                    fails.append(f'allowlist calls: {e["call"]} no longer matches anything; remove the entry')
                continue
            mark = (key, e['file'], e['studio']) if key == 'replace' else (key, e['file'])
            if mark not in used and not any(f.startswith(f'{e["file"]}: the allowlist replaces') for f in fails):
                fails.append(f'allowlist {key}: {e["file"]} no longer matches anything; remove the entry')
    if args.unchanged_since:
        fails.extend(unchanged_since(args.unchanged_since))

    if not args.quiet:
        print('\n'.join(notes + [f'allowlist ({ALLOWLIST.relative_to(REPO)}):']))
        for key in KEYS:
            for e in allow.get(key) or []:
                extra = f' {e["studio"]!r} -> {e["builder"]!r}' if key == 'replace' else ''
                print(f'  {key}: {e.get("file") or e.get("call")}{extra}: {e["why"]}')
    for line in fails:
        print(line if line.startswith('    ') else f'FAIL {line}')
    failed = sum(1 for f in fails if not f.startswith('    '))
    print(f'parity {"FAIL" if failed else "PASS"}: {counts["strict"]} strict and {counts["watched"]} watched files '
          f'compared, {failed} failure(s)')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
