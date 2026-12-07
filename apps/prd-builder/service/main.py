#!/usr/bin/env python3
"""PRD Builder sidecar: NDJSON requests on stdin, responses and events on stdout (protocol.py). No network port.
stdout carries the protocol only; logs, and anything the agents' code prints, go to stderr.

Method modules plug in by themselves: every service/*.py that defines register(registry, ctx) is imported at start,
in name order, and adds its methods. A new module (runs, exports) needs no edit here.

Usage: /usr/bin/python3 apps/prd-builder/service/main.py      (data root: $PRD_BUILDER_HOME or oscompat.default_data_root():
       py -3 apps/prd-builder/service/main.py on Windows        ~/Library/Application Support/PRD Builder, %APPDATA%/PRD Builder)
"""
import sys

sys.dont_write_bytecode = True

import importlib  # noqa: E402
from pathlib import Path  # noqa: E402

SERVICE = Path(__file__).resolve().parent
if str(SERVICE) not in sys.path:
    sys.path.insert(0, str(SERVICE))

import protocol  # noqa: E402

PROTOCOL_VERSION = 1
NOT_MODULES = ('main', 'protocol')


def build_registry(ctx):
    registry = protocol.Registry()
    registry.add('app.methods', registry.names)
    for path in sorted(SERVICE.glob('*.py')):
        if path.stem in NOT_MODULES:
            continue
        register = getattr(importlib.import_module(path.stem), 'register', None)
        if callable(register):
            register(registry, ctx)
    return registry


def main():
    out = sys.stdout.buffer
    sys.stderr = protocol.TildeStream(sys.stderr)  # the log: the home folder as ~
    sys.stdout = sys.stderr
    protocol.setup_logging()
    protocol.set_output(out)
    try:
        import context
        ctx = context.Context()
        registry = build_registry(ctx)
    except Exception as e:
        protocol.log.exception('sidecar failed to start')
        protocol.emit('sidecar.failed', {'message': 'PRD Builder\'s service could not start (%s). The details are in the log.'
                                                    % type(e).__name__})
        return 1
    protocol.log.info('ready: %d methods; data root %s; Python %s', len(registry.names()), ctx.home, sys.executable)
    protocol.emit('sidecar.ready', {'protocol': PROTOCOL_VERSION, 'methods': registry.names()})
    try:
        protocol.serve(registry, sys.stdin.buffer, out)
    finally:
        ctx.close()
    return 0


if __name__ == '__main__':
    sys.exit(main())
