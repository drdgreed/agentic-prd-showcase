"""Preflight: what this computer has — Python, PyYAML, the claude command, the repository layout, document extractors."""
import ast
import importlib.util
import os
import shutil
import subprocess
import sys

import agents
import effort
import oscompat
import paths
import pdftext
import runsettings

EXTRA_PATH = oscompat.EXTRA_PATH  # ~/.local/bin, and on a Mac the Homebrew and system folders


def search_path():
    """PATH plus the usual tool folders (an app opened from the Finder starts with a short PATH)."""
    parts = [p for p in os.environ.get('PATH', '').split(os.pathsep) if p]
    return os.pathsep.join(parts + [p for p in EXTRA_PATH if p not in parts])


# A corporate proxy and its certificates must reach the claude command and the agents' children (a live run on a
# managed network). child_env() starts from the whole environment, so these pass through; a test holds it to that.
PASS_THROUGH = ('HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY', 'ALL_PROXY', 'https_proxy', 'http_proxy', 'no_proxy', 'all_proxy',
                'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'REQUESTS_CA_BUNDLE')


def child_env(**extra):
    """Every child's environment. PYTHONUTF8=1: the agents' code opens files without an encoding, which on Windows
    would mean the ANSI code page; UTF-8 mode makes it UTF-8 there too (and changes nothing on a UTF-8 Mac)."""
    env = dict(os.environ, PATH=search_path(), PYTHONDONTWRITEBYTECODE='1', PYTHONUTF8='1')
    env.update(extra)
    return env


def claude_bin():
    return os.environ.get('ASM_CLAUDE_BIN') or oscompat.default_claude(search_path())


def extractors():
    """What PRD Builder can read here: .docx through ingest.py, with python-docx or pandoc (its fallback); .pdf with
    pypdf, which PRD Builder runs itself and hands ingest the text (pdftext.py, D39), so pdftotext is never used."""
    docx = importlib.util.find_spec('docx') is not None
    pandoc = shutil.which('pandoc', path=search_path())
    pypdf = pdftext.version()
    return {'python_docx': docx, 'pandoc': pandoc, 'pypdf': pypdf,
            'reads': {'.md': True, '.docx': bool(docx or pandoc), '.pdf': bool(pypdf), '.png': True}}


def claude():
    path = claude_bin()
    if not (os.path.isfile(path) and os.access(path, os.X_OK)):
        return {'ok': False, 'path': path, 'version': None, 'message': 'The claude command was not found at %s.' % path}
    try:
        r = subprocess.run([path, '--version'], stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=20, env=child_env())
    except (OSError, subprocess.SubprocessError) as e:
        return {'ok': False, 'path': path, 'version': None, 'message': 'The claude command did not start (%s).' % type(e).__name__}
    v = (r.stdout or '').strip().splitlines()
    return {'ok': r.returncode == 0 and bool(v), 'path': path, 'version': v[0] if v else None,
            'message': None if r.returncode == 0 else 'claude --version exited with code %d.' % r.returncode}


STUB = paths.SERVICE_DIR / 'rehearsal' / 'claude_replay.py'
STUB_EXE = 'claude_replay.exe'  # Windows: made under <data root>/rehearsal/ by stub_bin


def stub_bin(ctx):
    """ASM_CLAUDE_BIN for a rehearsal: the stub itself; on Windows an .exe that runs it, since stage_runner needs one
    executable and a .cmd would cut its multi-line instruction (oscompat.console_script)."""
    if not oscompat.WINDOWS:
        return str(STUB)
    return oscompat.console_script(paths.make_private_dir(ctx.home / 'rehearsal') / STUB_EXE, STUB)


MODEL_KEYS = ('W0', 'W1', 'W2', 'W3', 'W4', 'reader')
# The check for missing information before a decision (change sufficiency-threshold): its own pin, checked as the stages'
# are, since every session runs it (sufficiency.review refuses an unpinned one). Not one of the draft's models.
REVIEW_KEY = 'review'
REHEARSAL_MODEL = 'rehearsal-replay'


def runner_value(name):
    """A constant of stage_runner.py, read from its source (not imported); None when it has no such constant."""
    tree = ast.parse(agents.script_path('stage_runner').read_text(encoding='utf-8'))
    node = next((n for n in tree.body if isinstance(n, ast.Assign) and any(getattr(t, 'id', None) == name for t in n.targets)), None)
    return None if node is None else ast.literal_eval(node.value)


def unpinned_values():
    """stage_runner.UNPINNED, read from its source (not imported)."""
    return tuple(runner_value('UNPINNED'))


def has_boundaries(ctx, rel):
    """Whether the Assembler's boundaries file (stage_runner.BOUNDARIES_FILE, change boundaries-path) holds text here,
    as the Assembler reads it: not missing, readable, UTF-8, and more than whitespace and byte order marks."""
    try:
        return isinstance(rel, str) and bool((ctx.repo / rel).read_bytes().decode('utf-8').replace('\ufeff', '').strip())
    except (OSError, UnicodeDecodeError):
        return False


def draft_checks(ctx):
    """What stops any draft here, live or rehearsal, as [(code, plain words, detail)]: the Assembler's boundaries file.
    Without it the Assembler drafts nothing (its stage runner refuses before the first drafting stage, the rehearsal
    stub included). The check for missing information does not use the file, so it is not stopped by it."""
    rel = runner_value('BOUNDARIES_FILE')
    if has_boundaries(ctx, rel):
        return []
    return [('no_boundaries', 'The Assembler\'s boundaries, the rules for what it must never do (%s), are missing or empty '
                              'here, so no draft can start, live or rehearsal: the Assembler drafts nothing without them. '
                              'Install PRD Builder again, or restore that file.' % (rel or 'AGENTS.md'), {})]


def live_checks(ctx):
    """What stops a live draft on this Mac, as [(code, plain words, detail)]; [] when one can run. A live draft needs
    a models file with every stage and the reader pinned (not a stage_runner.UNPINNED value, not the rehearsal model):
    the one chosen in Set up, else PRD Builder's own (runsettings.models_file, D37); the real claude command (not
    the rehearsal stub). The check for missing information uses these too (threshold._setup); a live draft also needs
    draft_checks (live())."""
    out, (path, default) = [], runsettings.models_file(ctx)
    if default and not os.path.isfile(path):
        out.append(('no_models', 'A live draft needs the file of approved models. Choose it in Set up, under Models file.', {}))
    else:
        try:
            models = runsettings.read_models(path)
        except Exception as e:  # ServiceError: unreadable, or not a mapping
            out.append(('bad_models', '%s Choose it again in Set up, under Models file.' % getattr(e, 'message', type(e).__name__), {}))
        else:
            bad = [k for k in MODEL_KEYS if not pinned(models, k)]
            if bad:
                out.append(('models_unpinned', 'The models file has no approved model for %s. A live draft needs every stage '
                                               'pinned (Gate 2). Choose another file in Set up, under Models file.'
                            % ', '.join(bad), {'stages': bad}))
            if not pinned(models, REVIEW_KEY):
                out.append(('review_unpinned', 'The models file has no model for the check for missing information (a '
                                               '"review:" line; PRD Builder’s own file pins claude-sonnet-5-5). A live '
                                               'session runs that check before every decision. Choose another file in '
                                               'Set up, under Models file.', {}))
            try:
                effort.of_models(models)
            except effort.BadEffort as e:  # D41: refused before the run starts, as the Assembler refuses it
                out.append(('bad_effort', '%s Choose the file again in Set up, under Models file.' % e, {}))
    claude = claude_bin()
    stubs = {os.path.realpath(str(p)) for p in (STUB, ctx.home / 'rehearsal' / STUB_EXE)}
    if not (os.path.isfile(claude) and os.access(claude, os.X_OK)):
        out.append(('no_claude', 'The claude command was not found on this Mac, so a live draft cannot start. Install '
                                 'Claude Code and sign in, then open PRD Builder again.', {}))
    elif os.path.realpath(claude) in stubs:
        out.append(('stub_for_live', 'The claude command is set to the rehearsal stub, so a live draft cannot start.', {}))
    elif oscompat.is_cmd_wrapper(claude):
        out.append(('claude_wrapper', 'The claude command found is a .cmd wrapper (an npm install), which cuts a stage\'s '
                                      'instructions short on Windows. Install Claude Code with its own installer '
                                      '(claude.exe), then open PRD Builder again.', {}))
    return out


def pinned(models, key):
    """A real model id for `key`: not a stage_runner.UNPINNED value and not the rehearsal stub's."""
    return isinstance(models.get(key), str) and models[key] not in unpinned_values() + (REHEARSAL_MODEL,)


def model_ids(models):
    return sorted({v for k, v in models.items() if k in MODEL_KEYS and isinstance(v, str)})


def run_effort(models):
    """effort.for_models for a models mapping; {level: None, from: unknown} when its effort is not one Claude Code knows
    (live_checks refuses that file)."""
    try:
        return effort.for_models(models, model_ids(models))
    except effort.BadEffort:
        return effort.describe(None, 'unknown')


def live(ctx):
    """Whether a live draft can run (live_checks, then draft_checks), why not, and the models file it would use: its
    path, whether it is PRD Builder's default (D37), the model ids it names, and its effort (D41)."""
    checks, (path, default) = live_checks(ctx) + draft_checks(ctx), runsettings.models_file(ctx)
    try:
        models = runsettings.read_models(path)
    except Exception:  # ServiceError; the reason is already in the checks
        models = {}
    review = models.get(REVIEW_KEY)
    return {'ready': not checks, 'problems': [m for _, m, _ in checks],
            'models': {'file': path, 'default': default, 'ids': model_ids(models), 'effort': run_effort(models),
                       'review': review if isinstance(review, str) else None}}


def repo_layout(ctx):
    missing = [rel for rel in agents.SCRIPTS.values() if not (ctx.repo / rel).is_file()]
    return {'ok': not missing, 'root': str(ctx.repo), 'missing': missing}


def preflight(ctx):
    try:
        import yaml
        y = {'ok': True, 'version': getattr(yaml, '__version__', None)}
    except ImportError:
        y = {'ok': False, 'version': None}
    py = {'ok': sys.version_info >= (3, 9), 'version': '%d.%d.%d' % sys.version_info[:3], 'executable': sys.executable}
    repo, cl, lv, dr = repo_layout(ctx), claude(), live(ctx), draft_checks(ctx)
    base = py['ok'] and y['ok'] and repo['ok']
    return {'python': py, 'yaml': y, 'claude': cl, 'repo': repo, 'extractors': extractors(),
            'data_root': {'path': str(ctx.home), 'private': paths.is_private(ctx.home)}, 'live': lv,
            'draft': {'ready': not dr, 'problems': [m for _, m, _ in dr]},  # any draft, live or rehearsal
            'ready': {'interview': base, 'live_run': base and cl['ok'] and lv['ready']}}


def register(registry, ctx):
    registry.add('app.preflight', lambda: preflight(ctx))
