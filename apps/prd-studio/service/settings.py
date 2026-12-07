"""Settings. Other modules add their own keys with register_key(). The operator's default name is personal data,
so it is kept in the `personal` table (kind operator_default), not in `settings`."""
import functools
import os

import paths
import validate
from protocol import ServiceError
from store import now

KEYS = {}  # name -> (default(ctx), validate(ctx, value) -> stored value)


def register_key(name, default, check):
    if name in KEYS:
        raise ValueError('setting already registered: ' + name)
    KEYS[name] = (default, check)


IN_REPO = "The Registrar store can't be a folder inside the repository. PRD Studio keeps its own store for its decisions (D23)."



def _registrar_store(ctx, value):
    if not isinstance(value, str) or not os.path.isabs(value):
        raise ServiceError('bad_setting', 'The Registrar store must be a full folder path.')
    p = os.path.realpath(value)
    if paths.within(ctx.repo, p) or paths.in_protected_repo_area(p):
        raise ServiceError('bad_setting', IN_REPO)
    return p


def _operator_role(ctx, value):
    if not isinstance(value, str):
        raise ServiceError('bad_setting', "The operator's role must be text, such as AI Product Owner.")
    return validate.one_line(value, "operator's role", required=False) or ''


register_key('registrar_store', lambda ctx: str(ctx.home / 'registrar'), _registrar_store)
register_key('view_mode', lambda ctx: 'sharing', lambda ctx, v: validate.choice(v, 'view', ('sharing', 'working')))
register_key('operator_role', lambda ctx: '', _operator_role)  # a role such as "AI Product Owner", not a name


def operator_default(ctx):
    r = ctx.store.one("SELECT name FROM personal WHERE session_id IS NULL AND kind = 'operator_default' ORDER BY id DESC LIMIT 1")
    return r['name'] if r else None


def get_value(ctx, key):
    if key == 'operator':
        return operator_default(ctx)
    if key not in KEYS:
        raise ServiceError('bad_setting', 'There is no setting called "%s".' % key)
    return ctx.store.get_setting(key, KEYS[key][0](ctx))


def get(ctx, key=None):
    if key is not None:
        return {key: get_value(ctx, key)}
    return {k: get_value(ctx, k) for k in ['operator'] + sorted(KEYS)}


def set_value(ctx, key, value):
    if key == 'operator':
        name = validate.one_line(value, "operator's name", required=False)
        with ctx.store.tx() as db:
            db.execute("DELETE FROM personal WHERE session_id IS NULL AND kind = 'operator_default'")
            if name:
                db.execute("INSERT INTO personal (session_id, kind, name, created_at) VALUES (NULL, 'operator_default', ?, ?)", (name, now()))
        return {key: name}
    if key not in KEYS:
        raise ServiceError('bad_setting', 'There is no setting called "%s".' % key)
    stored = KEYS[key][1](ctx, value)
    ctx.store.set_setting(key, stored)
    return {key: stored}


def register(registry, ctx):
    registry.add('settings.get', functools.partial(get, ctx))
    registry.add('settings.set', functools.partial(set_value, ctx))
