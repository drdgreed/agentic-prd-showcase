#!/usr/bin/env python3
"""Build the rehearsal replay fixture (PRD Builder, D12) from sets/Registrar. No model, no network, no cost.

The Registrar set passes all nine gates. This copies its Markdown, CSV and YAML files, replaces the REG_ prefix with
the token {{P}} in file names and inside the files (link targets included), replaces real people's names with
placeholders (PEOPLE), opens every Markdown file with the visible rehearsal line (MARK), adds the authored W0 packet for the
document door and the canned reader answers, and writes manifest.json: which files each stage writes. The replay stub
(claude_replay.py) puts the run's product prefix back in place of the token.

Usage: build_fixture.py [--out DIR]        (default: apps/prd-builder/fixtures/replay)
Deterministic: sorted, no timestamps. Re-running it yields no diff.
"""
import argparse, importlib.util, json, os, re, sys

sys.dont_write_bytecode = True  # loading orchestrator.py and reader_test.py must leave no .pyc in skills/
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, '..', '..'))
REPO = os.path.abspath(os.path.join(APP, '..', '..'))
SCRIPTS = os.path.join(REPO, 'skills', 'assembler', 'scripts')
SOURCE = os.path.join(REPO, 'sets', 'Registrar')
TOKEN = '{{P}}'
PREFIX = re.compile(r'\bREG_')
KEEP = ('.md', '.csv', '.yaml')
SKIP = {'README.md'}  # the set-root README describes the repository folder; a produced set has none
# The first line of every Markdown file: visible, so no reader takes the canned set for a real one (A15). Italic with
# a tag, so the gates read it as tagged (gates.py provenance) and never as a restatement.
MARK = ('*Practice run: canned content from a replay; no model wrote it, and it describes no real product.* '
        '[source: PRD Builder rehearsal fixture]\n\n')
# Real people named in sets/Registrar, and the placeholder each becomes. The build fails if any survives.
PEOPLE = {'David Reed': 'A. Placeholder'}
W0_SOURCE = os.path.join(HERE, 'authored_w0_packet.md')


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def read(path):
    with open(path, encoding='utf-8', newline='') as f:
        return f.read()


def set_files():
    """{fixture path: content} for every kept file of the source set, prefix replaced."""
    out = {}
    for root, dirs, files in os.walk(SOURCE):
        dirs.sort()
        for f in sorted(files):
            rel = os.path.relpath(os.path.join(root, f), SOURCE).replace(os.sep, '/')
            if rel in SKIP or not f.endswith(KEEP):
                continue
            text = placeholders(PREFIX.sub(TOKEN + '_', read(os.path.join(root, f))))
            out[PREFIX.sub(TOKEN + '_', rel)] = (MARK + text) if f.endswith('.md') else text
    return out


def placeholders(text):
    for name, placeholder in PEOPLE.items():
        text = text.replace(name, placeholder)
    return text


def reader_answers(questions):
    lines = [f"Answer {n}: Rehearsal answer: canned text, no model read the set. In a live run a fresh reader "
             f"answers this from {sec}." for _role, n, _q, sec in questions]
    tail = ['', 'AMBIGUOUS', '- none (rehearsal)', '', 'ASSUMED KNOWLEDGE', '- none (rehearsal)', '',
            'CONTRADICTIONS', '- none (rehearsal)', '']
    return '\n'.join(lines + tail)


def stage_map(stages, names):
    """Each fixture file to the stage that writes it. Files no stage requires (the index, specs/**, das.yaml) are
    written by the stage that writes the M folder, so the gates find them."""
    owner, m_stage = {}, None
    for sid, _file, outs in stages:
        for o in outs:
            t = o.format(P=TOKEN)
            if t not in names:
                raise SystemExit(f'fixture lacks {t}, which stage {sid} must write')
            owner[t] = sid
            if t == TOKEN + '_M/README.md':
                m_stage = sid
    out = {sid: [] for sid, _f, _o in stages}
    for n in sorted(names):
        out[owner.get(n, m_stage)].append(n)
    return out


def build():
    stages = load('asm_orchestrator', os.path.join(SCRIPTS, 'orchestrator.py')).STAGES
    questions = load('asm_reader_test', os.path.join(SCRIPTS, 'reader_test.py')).QUESTIONS
    files = {'set/' + k: v for k, v in set_files().items()}
    files['set/' + TOKEN + '_W0_Packet.md'] = MARK + placeholders(read(W0_SOURCE))
    files['reader_answers.md'] = MARK + reader_answers(questions)
    names = {k[len('set/'):] for k in files if k.startswith('set/')}
    manifest = {'token': TOKEN, 'source': 'sets/Registrar', 'generator': 'apps/prd-builder/service/rehearsal/build_fixture.py',
                'reader_answers': 'reader_answers.md', 'stages': stage_map(stages, names)}
    files['manifest.json'] = json.dumps(manifest, indent=2, sort_keys=True, ensure_ascii=False) + '\n'
    left = [k for k, v in files.items() if 'REG_' in k or 'REG_' in v]
    if left:
        raise SystemExit(f'REG_ survives in {left}')
    named = [k for k, v in files.items() if any(n in v for n in PEOPLE)]
    if named:
        raise SystemExit(f'a real name survives in {named}')
    return files


def write(files, out):
    if os.path.isdir(out) and os.listdir(out) and not os.path.exists(os.path.join(out, 'manifest.json')):
        raise SystemExit(f'{out} is not empty and holds no manifest.json; refusing to write into it')
    for rel, text in sorted(files.items()):
        p = os.path.join(out, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8', newline='') as f:
            f.write(text)
    for root, dirs, fs in os.walk(out, topdown=False):  # remove what an earlier build wrote and this one did not
        for f in fs:
            if os.path.relpath(os.path.join(root, f), out).replace(os.sep, '/') not in files:
                os.remove(os.path.join(root, f))
        if root != out and not os.listdir(root):
            os.rmdir(root)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--out', default=os.path.join(APP, 'fixtures', 'replay'))
    a = ap.parse_args()
    files = build()
    write(files, os.path.abspath(a.out))
    print(f'fixture: {len(files)} files -> {os.path.abspath(a.out)}')


if __name__ == '__main__':
    main()
