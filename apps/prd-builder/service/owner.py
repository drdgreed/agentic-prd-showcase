"""The owner passphrase (B70): only the owner may delete a session.

The passphrase is kept as a salted PBKDF2-SHA256 hash in the `settings` table under OWNER_KEY. That key is not a
registered setting, so settings.get never returns it and settings.set cannot write it. The passphrase and the hash are
never logged and never sent back by any method.

Whether the owner has unlocked lives only in this process (Context.owner): it is never written down, it ends when the
sidecar ends, and Lock clears it. sessions.delete asks require_unlocked() first, so a call straight to the sidecar fails
the same way the screen does.

Wrong guesses are slowed: after every 5 wrong ones in a row, further tries are refused for a growing wait. The count is
in memory too, so restarting the app clears it. This is a guard against casual or accidental deletion by other users of
the app. It is not protection against someone who can read or edit this computer's data folder."""
import functools
import hashlib
import hmac
import secrets
import time

from protocol import ServiceError
from store import now

OWNER_KEY = 'owner_passphrase'
MIN_LEN, MAX_LEN = 8, 200
ITERATIONS = 600_000
MAX_ITERATIONS = 10_000_000          # a stored count above this is a damaged record, not a slow one
STRIKES = 5                          # wrong tries in a row before the first wait
WAITS = (30, 120, 600, 1800, 3600)   # seconds; the last one repeats
_clock = time.monotonic


class OwnerState:
    """What one sidecar process knows about the owner. Nothing here is persisted."""

    def __init__(self):
        self.unlocked = False
        self.failures = 0
        self.blocked_until = 0.0


def _hash(passphrase, salt, iterations):
    return hashlib.pbkdf2_hmac('sha256', passphrase.encode('utf-8'), salt, iterations)


def _stored(ctx):
    try:
        return ctx.store.get_setting(OWNER_KEY)
    except ValueError:  # the row's JSON was edited into something unreadable: a record that exists but can't be parsed
        return 'unreadable'


def _parse(rec):
    """(salt, hash, iterations) from a stored record, or None when it cannot be read (edited, damaged)."""
    try:
        if not isinstance(rec, dict) or rec.get('alg') != 'pbkdf2-sha256':
            return None
        salt, want, n = bytes.fromhex(rec['salt']), bytes.fromhex(rec['hash']), rec['iterations']
        if not salt or len(want) != 32 or type(n) is not int or not 0 < n <= MAX_ITERATIONS:
            return None
        return salt, want, n
    except (KeyError, TypeError, ValueError):
        return None


def _damaged(ctx):
    rec = _stored(ctx)
    return rec is not None and _parse(rec) is None


def _check_text(passphrase):
    if not isinstance(passphrase, str):
        raise ServiceError('bad_passphrase', 'The passphrase must be text.')
    if len(passphrase) < MIN_LEN:
        raise ServiceError('bad_passphrase', 'The passphrase must be at least %d characters.' % MIN_LEN)
    if len(passphrase) > MAX_LEN:
        raise ServiceError('bad_passphrase', 'The passphrase can be at most %d characters.' % MAX_LEN)
    if '\x00' in passphrase:  # HMAC pads its key with zeros, so 'x' and 'x\x00' would hash alike
        raise ServiceError('bad_passphrase', 'The passphrase can’t contain a null character.')
    return passphrase


def retry_after(ctx):
    """Whole seconds until another try is allowed; 0 when one is."""
    left = ctx.owner.blocked_until - _clock()
    return int(left) + 1 if left > 0 else 0


def _plain(seconds):
    return '%d seconds' % seconds if seconds < 90 else '%d minutes' % round(seconds / 60)


def _refuse_while_waiting(ctx):
    wait = retry_after(ctx)
    if wait:
        raise ServiceError('owner_wait', 'Too many wrong passphrases in a row. Try again in %s.' % _plain(wait), retry_after=wait)


def _verify(ctx, passphrase):
    """True when the passphrase matches. Counts a wrong try, and starts a wait on every STRIKES-th one in a row."""
    parsed = _parse(_stored(ctx))
    ok = False
    if parsed and isinstance(passphrase, str) and len(passphrase) <= MAX_LEN and '\x00' not in passphrase:
        salt, want, n = parsed
        ok = hmac.compare_digest(_hash(passphrase, salt, n), want)
    st = ctx.owner
    if ok:
        st.failures, st.blocked_until = 0, 0.0
        return True
    st.failures += 1  # a damaged record counts like a wrong try
    if st.failures % STRIKES == 0:
        st.blocked_until = _clock() + WAITS[min(st.failures // STRIKES - 1, len(WAITS) - 1)]
    if parsed is None:
        raise ServiceError('owner_corrupt', DAMAGED)
    return False


DAMAGED = ('The owner passphrase record is damaged and can’t be checked. To start again, close PRD Builder, then remove the '
           'owner_passphrase row from the settings table of prd-builder.db in PRD Builder’s data folder (a database tool is needed). '
           'Until then nobody can delete a session.')


def _wrong(ctx):
    wait = retry_after(ctx)
    if wait:
        return ServiceError('owner_wait', 'That passphrase is not right, and that was wrong try number %d in a row. Try again in %s.'
                            % (ctx.owner.failures, _plain(wait)), retry_after=wait)
    return ServiceError('wrong_passphrase', 'That passphrase is not right.')


def _require_current(ctx, current):
    """Changing or removing needs the current passphrase; a wrong one is counted as a wrong unlock is."""
    _refuse_while_waiting(ctx)
    if not _verify(ctx, current):
        raise _wrong(ctx)


def status(ctx):
    has, damaged = _stored(ctx) is not None, _damaged(ctx)
    out = {'has_passphrase': has, 'unlocked': ctx.owner.unlocked and has and not damaged, 'retry_after': retry_after(ctx)}
    if damaged:
        out['damaged'] = True  # only when true: the record can't be read, so nothing can unlock until it is reset
    return out


def set_passphrase(ctx, passphrase, current=None):
    """Sets the passphrase. The first one needs nothing (the app is one person's, on one machine); a change needs the
    current one. The owner is unlocked afterwards, having just shown the passphrase."""
    _check_text(passphrase)
    if _stored(ctx) is not None:
        _require_current(ctx, current)
    salt = secrets.token_bytes(16)
    ctx.store.set_setting(OWNER_KEY, {'alg': 'pbkdf2-sha256', 'iterations': ITERATIONS, 'salt': salt.hex(),
                                      'hash': _hash(passphrase, salt, ITERATIONS).hex(), 'set_at': now()})
    ctx.owner.unlocked = True
    return status(ctx)


def remove_passphrase(ctx, current=None):
    if _stored(ctx) is None:
        raise ServiceError('no_passphrase', 'There is no owner passphrase to remove.')
    _require_current(ctx, current)
    with ctx.store.tx() as db:
        db.execute('DELETE FROM settings WHERE key = ?', (OWNER_KEY,))
    ctx.owner.unlocked = False
    return status(ctx)


def unlock(ctx, passphrase=None):
    if _stored(ctx) is None:
        raise ServiceError('no_passphrase', 'No owner passphrase is set yet. Set one in Set up, under Owner.')
    _refuse_while_waiting(ctx)
    if not _verify(ctx, passphrase):
        raise _wrong(ctx)
    ctx.owner.unlocked = True
    return status(ctx)


def lock(ctx):
    ctx.owner.unlocked = False
    return status(ctx)


def require_unlocked(ctx):
    """The guard sessions.delete runs first. Fails closed: with no passphrase set, nobody can delete."""
    if _stored(ctx) is None:
        raise ServiceError('owner_only', 'Only the owner can delete sessions, and no owner passphrase is set yet. '
                                         'Set one in Set up, under Owner.')
    if not ctx.owner.unlocked or _damaged(ctx):  # a record edited after unlocking closes it again
        raise ServiceError('owner_only', 'Only the owner can delete sessions. Unlock with the owner passphrase first.')


def register(registry, ctx):
    for name, fn in (('owner.status', status), ('owner.setPassphrase', set_passphrase), ('owner.removePassphrase', remove_passphrase),
                     ('owner.unlock', unlock), ('owner.lock', lock)):
        registry.add(name, functools.partial(fn, ctx))
