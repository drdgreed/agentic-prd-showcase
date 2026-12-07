"""Progress: the rows the Draft stop shows, read from a run's ledger (harness-actions.jsonl) and state.json.

ROWS, PLAIN and the reading of the ledger are ported, as data, from the demo's watch_board.py (work/Demo_2026-10-09/, outside this repository)
(the progress board for the live Assembler run of the 2026-10-09 demo), without its terminal colours. Its INTAKE row is
W0 here: on the interview door the intake record is copied from the interview, not drafted; on the document door a
reading row comes first and W0 is drafted. Counts in the labels are read from the agents' code (facts.py).
"""
import json
import os
import re
import threading

import agents
import facts
import oscompat
import pricing

ROWS = [('W0', 'Intake record from the interview'), ('W1', 'The PRD hub (H0–H14)'), ('W2', 'Design, security, risk'),
        ('W3', 'Evaluation, operations, machine spec'), ('W4', 'Harness binding'), ('GATES', 'Quality gates ({gates} checks)'),
        ('READER', 'Reader test ({questions} questions)'), ('VIEWS', 'Decision memo and brief')]
DOCUMENT_ROWS = [('INGEST', 'Reading the documents'), ('W0', 'Intake record, drafted from the documents')]
PLAIN = [('gates failed after two repair passes', 'the quality gates still found problems after two self-repairs'),
         ('not pinned', 'no model has been approved for this stage'), ('cost ceiling', 'the run reached its spending limit'),
         ('did not produce', 'a stage did not produce its document'), ('reader test did not record', 'the reader test could not be completed'),
         ('push refused', 'the review branch was refused'),
         # PRD Builder's own additions
         ('ingest failed', 'the documents could not be read'), ('interview failed', 'the interview answers could not be read'),
         ('repair:', 'a self-repair could not be run')]
WORDS = dict(enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen '
                       'sixteen seventeen eighteen nineteen twenty'.split()))
PATH_RX = re.compile(r"(?<![\w.])(?:~|/)[^\s'\",\])]*" + (r"|(?<![\w.])(?:[A-Za-z]:[\\/]|\\\\)[^\s'\",\])]*" if oscompat.WINDOWS else ''))
_counts, _counts_lock = {}, threading.Lock()  # agents.load() is not safe to race from two threads


def counts():
    with _counts_lock:
        if not _counts:
            _counts.update(gates=len(facts.gates()['names']), questions=len(agents.reader_test().QUESTIONS))
        return _counts


def rows_for(door_arg):
    c = counts()
    rows = DOCUMENT_ROWS + ROWS[1:] if door_arg == 'spec' else ROWS
    return [(k, label.format(gates=WORDS.get(c['gates'], c['gates']), questions=WORDS.get(c['questions'], c['questions'])))
            for k, label in rows]


def scrub(text):
    """No absolute path and no user name in text meant for the screen."""
    out = PATH_RX.sub('…', text)
    for name in {oscompat.user_name(), os.path.basename(os.path.expanduser('~'))} - {'', 'root'}:
        out = re.sub(r'\b%s\b' % re.escape(name), '…', out)
    return out


def plain(raw):
    """watch_board.plain(), worded for the app: which rule stopped it, never a path."""
    what = next((v for k, v in PLAIN if k in raw), None)
    refs = re.findall(r'\bstage (W\d)\b', raw)[:1] + re.findall(r'\b(?:R|TERM)-\d{2}\b', raw)
    if what is None:
        return 'The draft stopped: %s.' % scrub(raw.strip().rstrip('.'))[:300]
    return 'The draft stopped: %s%s.' % (what, ' (%s)' % '; '.join(('stage ' + r) if r.startswith('W') else r for r in refs) if refs else '')


def board(ledger, state, door_arg, ended_status=None, end_ts=None, now=None, start_ts=None):
    """rows, elapsed_s, cost_usd, tokens. ended_status is None while the run is going, else complete|stopped|interrupted.
    The stage working when the run ended is marked failed here; runwatch.stop_notes makes it stopped when a person, the
    watchdog or an interruption ended the run, not the Assembler (D46)."""
    interview, n_q = door_arg != 'spec', counts()['questions']
    t0 = ledger[0]['ts'] if ledger else (start_ts or now or 0)
    start, done, note, cost, tokens = {}, {}, {}, 0.0, 0
    stage_cost, unpriced = {}, False  # dollars by row; unpriced: a step with tokens but no price (C-0088)
    table = pricing.load()
    for e in ledger:
        a, s, ts = e.get('action'), e.get('stage'), e.get('ts', t0)
        if a in ('stage_result', 'repair_result'):
            tin, tout = e.get('tokens_in') or 0, e.get('tokens_out') or 0
            dollars = e.get('cost_usd')
            if dollars is None and (tin or tout):
                dollars = pricing.cost(e.get('model_id'), tin, tout, table)
                unpriced = unpriced or dollars is None
            cost += dollars or 0
            tokens += tin + tout
            if dollars is not None:
                key = 'GATES' if a == 'repair_result' else s  # a self-repair is part of the quality checks' row
                stage_cost[key] = round(stage_cost.get(key, 0) + dollars, 4)
        if a == 'stage_started':
            start.setdefault('W0' if s == 'INGEST' and interview else s, ts)
        elif a == 'stage_completed':
            done['W0' if s == 'INGEST' and interview else s] = ts
            if s == 'W0' and interview:
                note['W0'] = 'Copied from the interview, not drafted'
        elif a == 'gates_run':
            start.setdefault('GATES', ts)
            if e.get('result') == 'PASS':
                done['GATES'] = ts
                n = e.get('pass_no') or 0
                note['GATES'] = 'Passed' + (' after %d self-repair%s' % (n, '' if n == 1 else 's') if n else '')
            elif (e.get('pass_no') or 0) >= 2:  # watch_board.py:51 says "repairing (3 of 2)" here; the run stops instead
                note['GATES'] = 'Still found problems after two self-repairs'
            else:
                note['GATES'] = 'Found problems — repairing (%d of 2)' % ((e.get('pass_no') or 0) + 1)
        elif a == 'repair_result':
            note['GATES'] = 'Repair %s done — checking again' % (s or '')[-1:]
        elif a == 'reader_test':
            start.setdefault('READER', done.get('GATES', ts))
            done['READER'] = ts
            m = re.search(r'defects = (\d+)', e.get('out', ''))
            if m:
                note['READER'] = '%d of %d answered' % (n_q - int(m.group(1)), n_q)
        elif a == 'views_generated':
            start.setdefault('VIEWS', ts)
            done['VIEWS'] = ts
    order = rows_for(door_arg)
    if ended_status in ('stopped', 'interrupted'):
        between(order, start, done, ledger)
    prev_end = t0
    for k, _ in order:  # a row without its own start starts when the one before it finished
        if k in done or k in start:
            start.setdefault(k, prev_end)
        prev_end = done.get(k, prev_end)
    clock = end_ts if ended_status else now
    clock = clock if clock is not None else (ledger[-1]['ts'] if ledger else t0)
    rows, marked = [], False
    for k, label in order:
        r = {'key': k, 'label': label}
        if k in done:
            r.update(state='done', seconds=round(done[k] - start[k], 1))
        elif k in start and not marked:
            r.update(state='running' if not ended_status else 'failed', seconds=round(max(0, clock - start[k]), 1))
            marked = True
        else:
            r['state'] = 'skipped' if ended_status else 'waiting'
        if note.get(k):
            r['note'] = note[k]
        if k in stage_cost:
            r['cost_usd'] = stage_cost[k]
        rows.append(r)
    c = (state or {}).get('cost') or {}
    return {'rows': rows, 'elapsed_s': round(max(0, clock - t0), 1),
            'cost_usd': c.get('cost_usd') if c.get('cost_usd') is not None else round(cost, 4),
            'cost_known': c.get('cost_usd') is not None or not unpriced,
            'tokens': (c.get('tokens_in', 0) + c.get('tokens_out', 0)) if c else tokens}


def between(order, start, done, ledger):
    """A draft that ended between two steps, with no step started and unfinished (review of D46). If the Assembler stopped
    it (its run_stopped line), the step that had just ended stopped it, as the reader test does when it records no
    result, or when its cost passes the ceiling: that step is not done. Otherwise (a person, the watchdog, an
    interruption, an exit) the next step was working: the summaries after the reader test have no line of their own
    until they end."""
    keys = [k for k, _ in order]
    if any(k in start and k not in done for k in keys):
        return
    finished = [k for k in keys if k in done]
    if not finished or len(finished) == len(keys):
        return
    last = finished[-1]
    if any(e.get('action') == 'run_stopped' for e in ledger):
        done.pop(last)
    else:
        nxt = keys[keys.index(last) + 1]
        start.setdefault(nxt, done[last])


def read_state(path, last_good=None):
    """state.json, or the last good copy while the orchestrator is half-way through rewriting it."""
    try:
        with open(path, encoding='utf-8') as f:
            st = json.load(f)
        return st if isinstance(st, dict) else last_good
    except (OSError, ValueError):
        return last_good


class LedgerTail:
    """Reads harness-actions.jsonl by byte offset, up to the last complete line."""

    def __init__(self, path):
        self.path, self.offset, self.records = path, 0, []

    def poll(self):
        """Read what is new; returns the number of new records."""
        try:
            with open(self.path, 'rb') as f:
                f.seek(self.offset)
                data = f.read()
        except OSError:
            return 0
        end = data.rfind(b'\n')
        if end < 0:
            return 0
        self.offset += end + 1
        new = 0
        for line in data[:end].split(b'\n'):
            try:
                rec = json.loads(line.decode('utf-8'))
            except (UnicodeDecodeError, ValueError):
                continue
            if isinstance(rec, dict):
                self.records.append(rec)
                new += 1
        return new
