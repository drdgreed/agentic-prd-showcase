"""NDJSON protocol for the PRD Builder sidecar (D10): one JSON object per line on stdin/stdout, no network port.

Request   {"id": n, "method": "x.y", "params": {...}}
Response  {"id": n, "result": ...}   or   {"id": n, "error": {"code": "...", "message": "plain English"}}
Event     {"event": "name", "data": {...}}   (pushed by the sidecar at any time, e.g. run progress)

stdout carries the protocol only; logs go to stderr. A malformed or oversized line is answered with an error,
never a crash. Methods live in a Registry (name -> callable) so each module registers its own.
"""
import inspect
import json
import logging
import os
import sys
import threading

MAX_LINE = 1024 * 1024  # bytes of JSON per line, newline excluded
HOME = os.path.expanduser('~')
log = logging.getLogger('prd-builder')

_out = None
_out_lock = threading.Lock()


class ServiceError(Exception):
    """An error the operator can read: `message` says what happened and how to fix it."""

    def __init__(self, code, message, **detail):
        Exception.__init__(self, message)
        self.code, self.message, self.detail = code, message, detail

    def as_dict(self):
        d = {'code': self.code, 'message': self.message}
        if self.detail:
            d['detail'] = self.detail
        return d


class Registry:
    """Method name -> callable. Handlers take keyword params and return JSON-serialisable data."""

    def __init__(self):
        self._methods = {}

    def add(self, name, fn):
        if name in self._methods:
            raise ValueError('method already registered: ' + name)
        self._methods[name] = fn
        return fn

    def method(self, name):
        return lambda fn: self.add(name, fn)

    def names(self):
        return sorted(self._methods)

    def call(self, name, params):
        fn = self._methods.get(name)
        if fn is None:
            raise ServiceError('unknown_method', 'PRD Builder does not know the request "%s".' % name)
        try:
            inspect.signature(fn).bind(**params)
        except TypeError as e:
            raise ServiceError('bad_params', 'The request "%s" had the wrong details: %s.' % (name, e))
        return fn(**params)


def _dump(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'), default=str)


def set_output(stream):
    """Point responses and events at a binary stream (the real stdout, or a buffer in tests)."""
    global _out
    _out = stream


def write(obj):
    data = (_dump(obj) + '\n').encode('utf-8')
    with _out_lock:
        if _out is None:
            log.warning('protocol output not set; dropped %s', obj.get('event') or obj.get('id'))
            return
        _out.write(data)
        _out.flush()


def emit(event, data=None):
    """Push an event to the app. Safe to call from any thread."""
    write({'event': event, 'data': data if data is not None else {}})


def handle_line(registry, raw):
    """Answer one raw line (bytes, newline stripped). Returns the response dict, or None for a blank line."""
    if not raw.strip():
        return None
    rid = None
    try:
        try:
            req = json.loads(raw.decode('utf-8'))
        except (UnicodeDecodeError, ValueError):
            raise ServiceError('bad_request', 'The request was not valid JSON, so it was ignored.')
        if not isinstance(req, dict):
            raise ServiceError('bad_request', 'Each request must be a JSON object with an id and a method.')
        rid = req.get('id')
        if not isinstance(rid, (int, str)) or isinstance(rid, bool):
            rid = None
            raise ServiceError('bad_request', 'Each request needs an id (a number or a string).')
        method, params = req.get('method'), req.get('params', {})
        if not isinstance(method, str) or not method:
            raise ServiceError('bad_request', 'Each request needs a method name.')
        if params is None:
            params = {}
        if not isinstance(params, dict):
            raise ServiceError('bad_params', 'The details of a request must be a JSON object.')
        result = registry.call(method, params)
        _dump(result)  # fail here, not half-way through writing
        return {'id': rid, 'result': result}
    except ServiceError as e:
        return {'id': rid, 'error': e.as_dict()}
    except Exception as e:  # never crash the sidecar
        log.exception('request %s failed', rid)
        return {'id': rid, 'error': {'code': 'internal', 'message': 'Something went wrong inside PRD Builder (%s). The details are in the log.' % type(e).__name__}}


def _read_line(stream):
    """Return (line_bytes, too_long). A line longer than MAX_LINE is consumed and reported, not kept."""
    line = stream.readline(MAX_LINE + 1)
    if len(line) <= MAX_LINE or line.endswith(b'\n'):
        return line, False
    while line and not line.endswith(b'\n'):
        line = stream.readline(65536)
    return b'', True


def serve(registry, stdin, stdout):
    """Read requests until EOF. stdin/stdout are binary streams."""
    set_output(stdout)
    while True:
        line, too_long = _read_line(stdin)
        if too_long:
            write({'id': None, 'error': {'code': 'line_too_long', 'message': 'The request was larger than 1 MB, so it was ignored.'}})
            continue
        if not line:
            return
        resp = handle_line(registry, line.rstrip(b'\r\n'))
        if resp is not None:
            write(resp)


def tilde(text):
    """The home folder written as ~, so a log line does not carry the user's folder name."""
    return text.replace(HOME, '~') if len(HOME) > 1 else text


class TildeFormatter(logging.Formatter):
    def format(self, record):
        return tilde(logging.Formatter.format(self, record))


class TildeStream:
    """A text stream that writes the home folder as ~. main.py puts it over sys.stderr (sidecar.log), so what the agents'
    own code prints is written the same way."""

    def __init__(self, stream):
        self._stream = stream

    def write(self, text):
        return self._stream.write(tilde(text))

    def __getattr__(self, name):
        return getattr(self._stream, name)


def setup_logging(level=logging.INFO, stream=None):
    h = logging.StreamHandler(stream or sys.stderr)
    h.setFormatter(TildeFormatter('%(asctime)s %(levelname)s %(name)s: %(message)s'))
    log.addHandler(h)
    log.setLevel(level)
    return h
