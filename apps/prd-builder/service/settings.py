"""Settings. Other modules add their own keys with register_key(). The operator's default name is personal data,
so it is kept in the `personal` table (kind operator_default), not in `settings`; so is the AI Governance Board member
who usually instructs this operator's decisions (B46, kind instructor_default), filled in at the Decision. So is the approver
list (B81, kind approver_listed, one row per entry): names the Decision checks who decided against."""
import datetime
import functools
import json
import os
import unicodedata

import paths
import validate
from protocol import ServiceError
from store import now

KEYS = {}  # name -> (default(ctx), validate(ctx, value) -> stored value)


def register_key(name, default, check):
    if name in KEYS:
        raise ValueError('setting already registered: ' + name)
    KEYS[name] = (default, check)


IN_REPO = "The Registrar store can't be a folder inside the repository. PRD Builder keeps its own store for its decisions (D23)."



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


# The settings that are personal data (B46): each its own `personal` kind, with no session.
PERSONAL = {'operator': ('operator_default', "operator's name"),
            'board_member': ('instructor_default', "AI Governance Board member's identifier")}


def _personal_default(ctx, kind):
    r = ctx.store.one("SELECT name FROM personal WHERE session_id IS NULL AND kind = ? ORDER BY id DESC LIMIT 1", (kind,))
    return r['name'] if r else None


def operator_default(ctx):
    return _personal_default(ctx, 'operator_default')


# B81 (David Reed, 2026-11-17): the authorised approvers. An entry is a name, a role and the identifier the AI Governance
# Board uses for that person (what the Decision records as "On the instruction of"). Kept in `personal` (session_id NULL,
# kind approver_listed): name = the name, answer = the rest as JSON. `set_up` is the date the entry was added or last
# changed; the app assigns it, never the caller. The list is local and anyone with the app can edit it: it marks, it does
# not verify (the Decision says so).
MAX_APPROVERS = 25  # the screens hold the same number (src/screens/Settings.tsx; tests/bubble-facts.test.ts)
APPROVER_FIELDS = (('name', "approver's name"), ('role', "approver's role"), ('board_id', "approver's Board identifier"))


def _fold(name):
    return unicodedata.normalize('NFC', name.strip()).casefold()


def _same(a, b):
    """Whether two entries are the same person as the Decision matches them: the name by trimmed, case-folded text, the
    role and the identifier as typed (trimmed)."""
    return _fold(a['name']) == _fold(b['name']) and a['role'] == b['role'] and a['board_id'] == b['board_id']


def approvers(ctx):
    rows = ctx.store.query("SELECT name, answer FROM personal WHERE session_id IS NULL AND kind = 'approver_listed' ORDER BY id")
    return [dict(name=r['name'], **json.loads(r['answer'])) for r in rows]


def _bad(message):
    return ServiceError('bad_setting', message + ' Nothing was saved.')


def _approvers(ctx, value):
    """The list as it will be kept: every entry whole and on one line, none twice, at most MAX_APPROVERS."""
    if not isinstance(value, list):
        raise _bad('The approvers must be a list of people, each with a name, a role and a Board identifier.')
    if len(value) > MAX_APPROVERS:
        raise _bad('The approver list holds up to %d people. Remove one before adding another.' % MAX_APPROVERS)
    before, today, out = approvers(ctx), datetime.date.today().isoformat(), []
    for i, e in enumerate(value, 1):
        if not isinstance(e, dict):
            raise _bad('Approver %d must have a name, a role and a Board identifier.' % i)
        entry = {}
        for field, what in APPROVER_FIELDS:
            v = e.get(field)
            try:
                if not isinstance(v, str):
                    raise ServiceError('missing', 'Please give the %s.' % what)
                entry[field] = validate.one_line(v, what)
            except ServiceError as err:
                raise _bad('Approver %d: %s' % (i, err.message))
        if any(_same(entry, o) for o in out):
            raise _bad('%s is on the list twice, with the same role and Board identifier.' % entry['name'])
        old = next((b for b in before if _same(entry, b)), None)
        out.append(dict(entry, set_up=old['set_up'] if old else today))
    return out


def approver_status(ctx, approver, instructor):
    """B81: whether who decided is on the approver list, as the Decision marks it. approver is "Name, Role" as the form
    sends it (a comma in the name is allowed: every comma is tried as the split), instructor the Board identifier.
    {'on_list': 'no_list'} when nothing is listed; 'listed' (with 'list_set_up', the date that entry was set up) or 'unlisted'."""
    entries = approvers(ctx)
    if not entries:
        return {'on_list': 'no_list'}
    text, who = (approver or '').strip(), (instructor or '').strip()
    splits = [(text[:i], text[i + 2:].strip()) for i in range(len(text)) if text[i:i + 2] == ', ']
    for e in entries:
        if e['board_id'] == who and any(_fold(n) == _fold(e['name']) and r == e['role'] for n, r in splits):
            return {'on_list': 'listed', 'list_set_up': e['set_up']}
    return {'on_list': 'unlisted'}


def get_value(ctx, key):
    if key == 'approvers':
        return approvers(ctx)
    if key in PERSONAL:
        return _personal_default(ctx, PERSONAL[key][0])
    if key not in KEYS:
        raise ServiceError('bad_setting', 'There is no setting called "%s".' % key)
    return ctx.store.get_setting(key, KEYS[key][0](ctx))


def get(ctx, key=None):
    if key is not None:
        return {key: get_value(ctx, key)}
    return {k: get_value(ctx, k) for k in list(PERSONAL) + ['approvers'] + sorted(KEYS)}


def set_value(ctx, key, value):
    if key == 'approvers':
        entries = _approvers(ctx, value)
        with ctx.store.tx() as db:  # the whole list is replaced at once, or not at all
            db.execute("DELETE FROM personal WHERE session_id IS NULL AND kind = 'approver_listed'")
            for e in entries:
                db.execute("INSERT INTO personal (session_id, kind, name, answer, created_at) VALUES (NULL, 'approver_listed', ?, ?, ?)",
                           (e['name'], json.dumps({k: e[k] for k in ('role', 'board_id', 'set_up')}, ensure_ascii=False), now()))
        return {key: entries}
    if key in PERSONAL:
        kind, what = PERSONAL[key]
        name = validate.one_line(value, what, required=False)
        with ctx.store.tx() as db:
            db.execute("DELETE FROM personal WHERE session_id IS NULL AND kind = ?", (kind,))
            if name:
                db.execute("INSERT INTO personal (session_id, kind, name, created_at) VALUES (NULL, ?, ?, ?)", (kind, name, now()))
        return {key: name}
    if key not in KEYS:
        raise ServiceError('bad_setting', 'There is no setting called "%s".' % key)
    stored = KEYS[key][1](ctx, value)
    ctx.store.set_setting(key, stored)
    return {key: stored}


def register(registry, ctx):
    registry.add('settings.get', functools.partial(get, ctx))
    registry.add('settings.set', functools.partial(set_value, ctx))
