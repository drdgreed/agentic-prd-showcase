"""Load the agents' own code, read only, under namespaced module names (D5: wrap, never copy or edit).

sys.dont_write_bytecode is set before any load so no __pycache__ lands in skills/ or registrar/.
"""
import importlib.util
import sys

from paths import REPO_ROOT

FILES = {
    'asm_interview': 'skills/assembler/scripts/interview.py',
    'asm_ingest': 'skills/assembler/scripts/ingest.py',
    'asm_orchestrator': 'skills/assembler/scripts/orchestrator.py',
    'asm_reader_test': 'skills/assembler/scripts/reader_test.py',
    'asm_registrar': 'registrar/scripts/registrar.py',
    # The information threshold's rules and its review (change sufficiency-threshold). Loaded under the name the
    # Assembler's own interview.py and sufficiency.py give it when they load it by path, so there is one copy of it.
    'assembler_sufficiency': 'skills/assembler/scripts/sufficiency.py',
}
SCRIPTS = {
    'interview': 'skills/assembler/scripts/interview.py',
    'ingest': 'skills/assembler/scripts/ingest.py',
    'orchestrator': 'skills/assembler/scripts/orchestrator.py',
    'gates': 'skills/assembler/scripts/gates.py',
    'reader_test': 'skills/assembler/scripts/reader_test.py',
    'views': 'skills/assembler/scripts/views.py',
    'stage_runner': 'skills/assembler/scripts/stage_runner.py',
    'registrar': 'registrar/scripts/registrar.py',
    'workflow': 'workflow/workflow.yaml',
    'sufficiency': 'skills/assembler/scripts/sufficiency.py',
    'rubric': 'skills/assembler/rubric/sufficiency.yaml',
}


def script_path(key):
    return REPO_ROOT / SCRIPTS[key]


def load(modname):
    if modname in sys.modules:
        return sys.modules[modname]
    sys.dont_write_bytecode = True
    path = REPO_ROOT / FILES[modname]
    spec = importlib.util.spec_from_file_location(modname, str(path))
    mod = importlib.util.module_from_spec(spec)
    sys.modules[modname] = mod
    try:
        spec.loader.exec_module(mod)
    except BaseException:
        del sys.modules[modname]
        raise
    return mod


def interview():
    return load('asm_interview')


def ingest():
    return load('asm_ingest')


def orchestrator():
    return load('asm_orchestrator')


def reader_test():
    return load('asm_reader_test')


def registrar():
    return load('asm_registrar')


def sufficiency():
    """The Assembler's sufficiency.py: check() (the rules, which alone decide pass or hold), material(), settle(), and the
    constants the screens show (CORE, CORE_WHY, SECTION_QUESTIONS, ALWAYS_ASKED). PRD Builder never copies its rules."""
    return load('assembler_sufficiency')
