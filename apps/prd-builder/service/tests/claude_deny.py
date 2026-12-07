#!/usr/bin/env python3
"""The `claude` command in PRD Builder's checks: a stand-in that refuses every call, so no check can ever reach a model.

The checks point ASM_CLAUDE_BIN at it (service/tests/support.py for the sidecar suite, e2e/env.ts for the Electron
journeys, scripts/capture_sidecar_replies.py for the recorded replies), so a live path that a check takes by mistake
calls this instead of the real claude. `--version` answers, so preflight counts a claude command as installed; every
other call is logged — one JSON line to $PRD_DENY_LOG, else to claude-deny.log in $CLAUDE_CONFIG_DIR — and fails
(exit 1, an error result). The checks then require the log to be empty unless a test means to call it.
Standard library only.
"""
import json
import os
import sys
import time


def log_path():
    if os.environ.get('PRD_DENY_LOG'):
        return os.environ['PRD_DENY_LOG']
    if os.environ.get('CLAUDE_CONFIG_DIR'):
        return os.path.join(os.environ['CLAUDE_CONFIG_DIR'], 'claude-deny.log')
    return None


def main(argv):
    if argv == ['--version']:
        print('claude-deny (PRD Builder checks: a stand-in that refuses every call)')
        return 0
    stdin = '' if sys.stdin is None or sys.stdin.isatty() else sys.stdin.read()
    entry = {'argv': argv, 'stdin_len': len(stdin), 'cwd': os.getcwd(), 'ts': time.time()}
    path = log_path()
    if path:
        with open(path, 'a', encoding='utf-8') as f:
            f.write(json.dumps(entry) + '\n')
    sys.stderr.write('claude-deny: refused; PRD Builder checks never call a model\n')
    print(json.dumps({'type': 'result', 'subtype': 'error_during_execution', 'is_error': True,
                      'result': 'refused: PRD Builder checks never call a model', 'total_cost_usd': 0,
                      'usage': {'input_tokens': 0, 'output_tokens': 0}}))
    return 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
