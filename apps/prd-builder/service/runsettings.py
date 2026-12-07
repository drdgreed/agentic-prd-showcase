"""Settings keys for runs, sharing and the screens. Registered when the sidecar builds its methods (register()), so
importing this module changes nothing.

  shared_folder        ''        where exports.share copies a finished live run (<folder>/PRD Builder/<slug>/<run-id>/)
  models_file          ''        the pinned models for a live run (W0-W4 and reader); '' means PRD Builder's own
                                 models.live.yaml (D37: every stage on claude-opus-5-5, effort medium, D41); rehearsal
                                 uses its own file. A file whose effort Claude Code does not know is refused (effort.py)
  cost_cap_usd         10        the spending cap in US dollars, at list price (C-0088), up to 25 (B71): the draft is stopped once
                                 its cost reaches it. A value saved above 25 before B71 is held to 25 when a draft starts
  cost_ceiling_tokens  1500000   --cost-ceiling for the orchestrator (input + output tokens; R-12), kept as a backstop to the cap
  density              sharing   sharing | working
  details              false     show the Details panels
"""
import os

import yaml

import effort
import paths
import settings
from protocol import ServiceError

MAX_CEILING = 100000000
MAX_CAP_USD = 25  # B71 (was 1000, B54)
DEFAULT_MODELS = paths.SERVICE_DIR / 'models.live.yaml'  # D37


def models_file(ctx):
    """(the models file a live draft uses, whether it is PRD Builder's default): the one chosen in Settings, else
    models.live.yaml beside this module."""
    chosen = ctx.store.get_setting('models_file', '')
    return (chosen, False) if chosen else (str(DEFAULT_MODELS), True)


def _folder(ctx, value):
    if value == '':
        return ''
    if not isinstance(value, str) or not os.path.isabs(value):
        raise ServiceError('bad_setting', 'The shared folder must be a full folder path, or empty.')
    p = os.path.realpath(value)
    if not os.path.isdir(p):
        raise ServiceError('bad_setting', 'That shared folder does not exist, or it is not a folder.')
    if paths.within(ctx.repo, p) or paths.within(ctx.home, p):
        raise ServiceError('bad_setting', "The shared folder cannot be inside the repository or inside PRD Builder's own folder.")
    return p


def read_models(path):
    """The models file as a mapping, or a ServiceError saying what is wrong with it."""
    try:
        with open(path, encoding='utf-8') as f:
            models = yaml.safe_load(f)
    except (OSError, yaml.YAMLError) as e:
        raise ServiceError('bad_setting', 'PRD Builder could not read the models file (%s).' % type(e).__name__)
    if not isinstance(models, dict):
        raise ServiceError('bad_setting', 'The models file must list a model for each stage, such as "W1: <model id>".')
    return models


def _models_file(ctx, value):
    if value == '':
        return ''
    if not isinstance(value, str) or not os.path.isabs(value):
        raise ServiceError('bad_setting', 'The models file must be a full file path, or empty.')
    p = os.path.realpath(value)
    if not os.path.isfile(p):
        raise ServiceError('bad_setting', 'That models file does not exist.')
    try:
        effort.of_models(read_models(p))  # D41: a level Claude Code does not know is refused when the file is chosen
    except effort.BadEffort as e:
        raise ServiceError('bad_setting', '%s Nothing was saved.' % e)
    return p


def _ceiling(ctx, value):
    if isinstance(value, bool) or not isinstance(value, int) or not 0 < value <= MAX_CEILING:
        raise ServiceError('bad_setting', 'The spending limit must be a whole number of tokens, up to %d.' % MAX_CEILING)
    return value


def _cap(ctx, value):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not 0 < value <= MAX_CAP_USD:
        raise ServiceError('bad_setting', 'The spending cap must be an amount in dollars, more than 0 and up to %d.' % MAX_CAP_USD)
    return round(float(value), 2)


def _density(ctx, value):
    if value not in ('sharing', 'working'):
        raise ServiceError('bad_setting', 'The density must be "sharing" or "working".')
    return value


def _details(ctx, value):
    if not isinstance(value, bool):
        raise ServiceError('bad_setting', 'Details must be true or false.')
    return value


KEYS = (('shared_folder', lambda ctx: '', _folder), ('models_file', lambda ctx: '', _models_file),
        ('cost_cap_usd', lambda ctx: 10.0, _cap), ('cost_ceiling_tokens', lambda ctx: 1500000, _ceiling), ('density', lambda ctx: 'sharing', _density),
        ('details', lambda ctx: False, _details))


def ensure_keys():
    for name, default, check in KEYS:
        if name not in settings.KEYS:
            settings.register_key(name, default, check)


def register(registry, ctx):
    ensure_keys()
