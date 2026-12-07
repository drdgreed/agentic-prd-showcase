"""Input checks shared by the method modules. Every failure is a ServiceError with a plain-English message."""
import json
import re

from protocol import ServiceError

# A control character, a C1 control (U+0080-U+009F, NEL among them) or a line or paragraph separator: none belongs in a
# one-line value (YAML reads NEL, U+2028 and U+2029 as line breaks, so they would not come back as they went in).
CONTROL = re.compile('[\x00-\x1f\x7f-\x9f\u2028\u2029]')
# In an answer: line ends of every kind become "\n"; other controls (but tab) go. Then YAML and JSON give it back as it
# was written, so a fingerprint made from it (material_sha256, packet_sha256) matches the one made later.
BREAKS = re.compile('\r\n|[\r\x85\u2028\u2029\x0b\x0c]')
STRAY = re.compile('[\x00-\x08\x0e-\x1f\x7f-\x9f]')


def normalise_text(value):
    """An answer as it is kept: every line end written as "\n" (CRLF, CR, NEL, U+2028, U+2029, vertical tab and form
    feed), and any other control character but tab removed."""
    return STRAY.sub('', BREAKS.sub('\n', value)) if isinstance(value, str) else value
LANGUAGE_RX = re.compile(r'[a-z]{2,3}(-[A-Z]{2})?')


def one_line(value, what, max_len=120, required=True):
    """A short single-line value such as a name. Surrounding spaces are removed."""
    if value is None and not required:
        return None
    if not isinstance(value, str) or not value.strip():
        if required:
            raise ServiceError('missing', 'Please give the %s.' % what)
        return None
    v = value.strip()
    if CONTROL.search(v):
        raise ServiceError('bad_value', 'The %s must be on one line.' % what)
    if len(v) > max_len:
        raise ServiceError('bad_value', 'The %s is too long; keep it under %d characters.' % (what, max_len))
    return v


def choice(value, what, allowed):
    if value not in allowed:
        raise ServiceError('bad_value', 'The %s must be one of: %s.' % (what, ', '.join(allowed)))
    return value


def language(value):
    v = value if value is not None else 'en'
    if not isinstance(v, str) or not LANGUAGE_RX.fullmatch(v):
        raise ServiceError('bad_value', 'The language must be a short code such as "en".')
    return v


def dump_list(items):
    return json.dumps(list(items), ensure_ascii=False)


def json_list(raw):
    return json.loads(raw) if raw else []
