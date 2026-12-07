"""Effort (D41): how hard Claude Code thinks at each stage of a draft, and what a live draft at that level is expected to
take. The one table of expected time and cost, and of the watchdog's total limit by effort, is here; the screens read it
through the sidecar (preflight live.models.effort, the status object's effort) and the browser mock through
src/bridge/fixtures/effort.json, which scripts/make_mock_fixtures.py writes from this module.

A models file may set a top-level `effort:` (one of LEVELS). The Assembler passes it as `--effort <level>`, and as
CLAUDE_CODE_EFFORT_LEVEL in the environment, to every stage, repair and the reader (branch fix/assembler-effort-pin); it
refuses an `effort:` line with no value, and so does PRD Builder. Without the line each call uses Claude Code's own
setting, which is read here, read-only, in Claude Code's order: CLAUDE_CODE_EFFORT_LEVEL in this process's environment
(the stages inherit it, and it outranks the settings), else <config>/settings.json: `modelSettings.<model
id>.effortLevel`, else the top-level `effortLevel` (<config> as purge.config_dir: $CLAUDE_CONFIG_DIR, else ~/.claude).
Managed settings, which can override the settings file, are not read (TODO.md lists what else is not read). A level
Claude Code chose for itself is not pinned, so the watchdog gives such a run at least the limits for an effort not known.

An Assembler from before its effort pin (no stage_runner.EFFORTS) passes no effort at all, whatever the models file says:
then the effort is Claude Code's own, and `ignored` names the level the file set (assembler_passes_effort).
"""
import ast
import json
import os

ENV = 'CLAUDE_CODE_EFFORT_LEVEL'  # Claude Code reads it before its settings

LEVELS = ('low', 'medium', 'high', 'xhigh', 'max')
# What Claude Code 2.1.286 saves as its own setting: it never saves max, and reads a saved max as no setting.
SETTINGS_LEVELS = ('low', 'medium', 'high', 'xhigh')
# What a live draft took, or is expected to take, at a level; a level without a row is "not measured yet". `estimated`:
# the figures are not a measured run's. `minutes_to`: the top of a range ("about 20–22 minutes"). Medium (D58): 27
# September, about 20 minutes and $6–7; 3 October, David's first live run from PRD Studio, 1,241.5 s of stages (W1
# 210 s, W2 290 s, W3 540 s, W4 178 s, one self-repair 23 s; a little over 22 minutes end to end) and $6.43 with the
# reader test, from its cost ledger. `cost_usd`: the top of the cost in dollars, which the confirm screen compares with
# the spending cap. High (B78, the level PRD Builder's models file pins): no row, nothing was measured at it.
EXPECTED = {
    'medium': {'minutes': 20, 'minutes_to': 22, 'cost': 'about $6–7', 'cost_usd': 7,
               'basis': 'measured twice on the interview door, 27 September and 3 October', 'estimated': False},
    'xhigh': {'minutes': 70, 'cost': 'about $19', 'cost_usd': 19, 'basis': 'estimated from one run on the interview door, 1 October',
              'estimated': True},
}
# What a draft from uploaded documents (the document and combined doors) takes (B78, David, 2026-11-16): the one run
# there is, the Project Harbor run, at medium effort: 45.5 minutes and $17.31, stopped at the reader test before it
# finished. `quote`: David's words for it, about twice the interview figure and $20 or more (the run stopped before the repair, the
# final stage and the reader finished, so its figure is a floor); `quote_usd`: that floor, in dollars, for the spending cap. It is said of every level, as one run at medium is all there is; nothing is measured at
# high, and a draft at high is not expected to take less.
DOCUMENTS = {'level': 'medium', 'minutes': 45.5, 'cost_usd': 17.31, 'finished': False,
             'quote': 'can take about twice as long and cost $20 or more', 'quote_usd': 20,
             'basis': 'one measured run: 45.5 minutes and $17.31 at medium effort, which stopped before it finished; not measured at high effort'}
# What the check for missing information took live at a level (D58): one call to the models file's review model
# (Sonnet 5.5), measured once on the interview door on 3 October, from the session's review record: 15.5 s and
# $0.036, 8 follow-up questions. A level without a row is "not measured yet".
CHECK = {
    'medium': {'seconds': 15, 'cost': 'about 4 cents', 'basis': 'measured once on the interview door, 3 October', 'estimated': False},
}
# The watchdog's limits by level (D42): the longest a draft may run, and the longest it may go with nothing new (a long
# thinking block writes nothing: up to 512 s of silence at xhigh on 1 October). UNKNOWN_*: a level not known or not pinned.
TOTAL_LIMIT_S = {'low': 45 * 60, 'medium': 60 * 60, 'high': 90 * 60, 'xhigh': 150 * 60, 'max': 180 * 60}
UNKNOWN_LIMIT_S = 150 * 60
IDLE_LIMIT_S = {'low': 20 * 60, 'medium': 20 * 60, 'high': 25 * 60, 'xhigh': 30 * 60, 'max': 40 * 60}
UNKNOWN_IDLE_S = 30 * 60


class BadEffort(ValueError):
    """The models file's effort is not one Claude Code knows; the message is plain words for the operator."""


def of_models(models):
    """The level a models file sets, or None when it has no `effort:` line. A line with no value (`effort:`, `~`, blank)
    is refused, as the Assembler refuses it."""
    if not isinstance(models, dict) or 'effort' not in models:
        return None
    value = models['effort']
    if value is None or (isinstance(value, str) and not value.strip()):
        raise BadEffort('The models file has an effort line with no level. Set it to low, medium, high, xhigh or max, '
                        'or remove the line.')
    if isinstance(value, str) and value in LEVELS:
        return value
    shown = ('“%s”' % value) if isinstance(value, str) and len(value) <= 20 and value.isprintable() else 'a value'
    raise BadEffort('The models file sets effort to %s, which Claude Code does not know. Set it to low, medium, high, '
                    'xhigh or max, or leave it out.' % shown)


def claude_code_level(model_ids):
    """The effort Claude Code uses on its own for these models: CLAUDE_CODE_EFFORT_LEVEL if this process has it (a value
    Claude Code does not know: not known), else its settings file; None when that cannot be read or a model has no known
    level. Where the models differ, the highest (it decides the watchdog's limit)."""
    env = os.environ.get(ENV, '').strip()
    if env:
        return env if env in LEVELS else None  # the variable may name max, as the Assembler's pin does
    import purge  # purge -> sessions -> preflight -> runsettings -> effort: imported here, not at the top
    try:
        with open(os.path.join(purge.config_dir(), 'settings.json'), encoding='utf-8') as f:
            data = json.load(f)
    except (OSError, ValueError):
        return None
    if not isinstance(data, dict) or not model_ids:
        return None
    per = data.get('modelSettings') if isinstance(data.get('modelSettings'), dict) else {}
    found = []
    for m in model_ids:
        own = per.get(m) if isinstance(per.get(m), dict) else {}
        level = own.get('effortLevel', data.get('effortLevel'))
        if level not in SETTINGS_LEVELS:
            return None
        found.append(level)
    return max(found, key=LEVELS.index)


def assembler_passes_effort():
    """Whether the Assembler here passes a pinned effort on: its stage_runner.py defines EFFORTS (read from its source,
    not imported). One from before the pin passes none."""
    import agents  # agents -> paths; imported here so this module stays light
    try:
        tree = ast.parse(agents.script_path('stage_runner').read_text(encoding='utf-8'))
    except (OSError, SyntaxError, ValueError):
        return False
    return any(isinstance(n, ast.Assign) and any(getattr(t, 'id', None) == 'EFFORTS' for t in n.targets) for n in tree.body)


def for_models(models, model_ids):
    """{level, from, expected[, ignored]}: `from` is models (the file pins it), claude_code (it pins none; Claude Code's
    own setting is known) or unknown. `ignored`: the level the file sets that this Assembler cannot pass on. Raises
    BadEffort for a level Claude Code does not know."""
    level = of_models(models)
    ignored = level if level and not assembler_passes_effort() else None
    if level and not ignored:
        return describe(level, 'models')
    own = claude_code_level(model_ids)
    return describe(own, 'claude_code' if own else 'unknown', ignored)


def describe(level, source, ignored=None):
    out = {'level': level, 'from': source, 'expected': dict(EXPECTED[level]) if level in EXPECTED else None,
           'check': dict(CHECK[level]) if level in CHECK else None}
    if level:
        out['documents'] = dict(DOCUMENTS)
    if ignored:
        out['ignored'] = ignored
    return out


def total_limit_s(level, source='models'):
    """The longest a draft at this effort may run; at least UNKNOWN_LIMIT_S when the level is not pinned."""
    own = TOTAL_LIMIT_S.get(level, UNKNOWN_LIMIT_S)
    return own if source == 'models' else max(own, UNKNOWN_LIMIT_S)


def idle_limit_s(level, source='models'):
    """The longest a draft at this effort may go with nothing new; at least UNKNOWN_IDLE_S when the level is not pinned."""
    own = IDLE_LIMIT_S.get(level, UNKNOWN_IDLE_S)
    return own if source == 'models' else max(own, UNKNOWN_IDLE_S)


def table():
    """What the browser mock carries (src/bridge/fixtures/effort.json)."""
    return {'levels': list(LEVELS), 'expected': EXPECTED, 'check': CHECK, 'documents': DOCUMENTS,
            'total_limit_minutes': {k: v // 60 for k, v in TOTAL_LIMIT_S.items()}, 'unknown_limit_minutes': UNKNOWN_LIMIT_S // 60,
            'idle_limit_minutes': {k: v // 60 for k, v in IDLE_LIMIT_S.items()}, 'unknown_idle_minutes': UNKNOWN_IDLE_S // 60}
