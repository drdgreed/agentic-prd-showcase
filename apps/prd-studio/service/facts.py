"""Facts: the counts the explainer shows, read live from the agents' own code (never typed into the app)."""
import ast

import yaml

import agents


def _tree(key):
    return ast.parse(agents.script_path(key).read_text(encoding='utf-8'))


def _function(tree, name):
    return next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == name)


def _assigned(fn, name):
    return next(n.value for n in ast.walk(fn) if isinstance(n, ast.Assign)
                and any(isinstance(t, ast.Name) and t.id == name for t in n.targets))


def gates():
    """The gates gates.py runs (its main() list) and which are blocking (the literal in each gate's result)."""
    tree = _tree('gates')
    run = [c.func.id for c in _assigned(_function(tree, 'main'), 'gates').elts]
    names, blocking = [], []
    for fname in run:
        name = block = None
        for d in ast.walk(_function(tree, fname)):
            if isinstance(d, ast.Dict):
                kv = {k.value: v for k, v in zip(d.keys, d.values) if isinstance(k, ast.Constant)}
                if isinstance(kv.get('name'), ast.Constant) and isinstance(kv.get('blocking'), ast.Constant):
                    name, block = kv['name'].value, kv['blocking'].value
        names.append(name)
        if block:
            blocking.append(name)
    return {'names': names, 'blocking': blocking}


def standard_sections():
    """The sections ingest.py measures coverage against (local to its main(); subtask T14 would expose it)."""
    return ast.literal_eval(_assigned(_function(_tree('ingest'), 'main'), 'required'))


def intake_checks():
    with open(str(agents.script_path('workflow')), encoding='utf-8') as f:
        wf = yaml.safe_load(f)
    w0 = next(s for s in wf['stages'] if s['id'] == 'W0')
    return [c['id'] for c in w0['exit_checks']]


def facts():
    g = gates()
    return {'questions': len(agents.interview().SCRIPT), 'reader_questions': len(agents.reader_test().QUESTIONS),
            'gates': len(g['names']), 'blocking_gates': len(g['blocking']), 'gate_names': g['names'],
            'blocking_gate_names': g['blocking'], 'intake_checks': len(intake_checks()),
            'standard_sections': len(standard_sections())}


def register(registry, ctx):
    registry.add('app.facts', facts)
