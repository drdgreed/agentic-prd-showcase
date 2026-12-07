#!/usr/bin/env python3
"""Registrar — the platform's portfolio-level writer. No model in the write path (C-HARD-03).
Records are append-only JSONL; every record carries the instruction that produced it and the instructor (INSTR-INV);
the record equals the instruction payload byte-for-byte and the diff receipt is returned (VERB-INV);
the Registrar decides nothing — no gate outcome, no extension, no classification (NODECIDE-INV).

Store layout (inside the governed repository):
  registry/register.jsonl                   one line per registry record (product entries, exceptions)
  registry/gates/<product>.jsonl            one line per gate record for that product
  sets/<product>/.../H0 gate section        (optional mirror — written by the same append call when --h0 is given)
Usage:
  registrar.py instruct --store registry --instruction inst.json [--h0 path/to/hub.md]   # validate + write, returns diff receipt
  registrar.py scan     --store registry [--lead-days 7] [--now YYYY-MM-DD]              # expiry notifications (facts only)
  registrar.py show     --store registry --product P
"""
import os, sys, re, json, argparse, hashlib, time, datetime

RECORD_TYPES = {'GATE', 'REGISTRY', 'EXCEPTION'}
# role entitlement per record type (R-04, SCOPE-INV-03) — the Workflow's roles
ENTITLED = {'GATE': {'AI Governance Board'}, 'REGISTRY': {'AI Risk Officer'}, 'EXCEPTION': {'AI Risk Officer'}}
PAYLOAD_FIELDS = {
    'GATE': {'gate', 'outcome', 'date'},
    'REGISTRY': {'name', 'tier', 'form', 'class', 'sponsor'},
    'EXCEPTION': {'exception_id', 'text', 'expiry', 'owner'},
}
FORBIDDEN_PAYLOAD_KEYS = {'recommendation', 'score', 'dob', 'address', 'email', 'phone'}
CONFLICT_WINDOW_S = 24 * 3600

# SEC-02 — identifiers are opaque tokens, never path fragments. The pattern is the
# spec's: first char alphanumeric, then [A-Za-z0-9._-], length <= 64. It is applied
# with fullmatch so a trailing newline cannot slip past a `$` anchor.
SAFE_ID = re.compile(r'[A-Za-z0-9][A-Za-z0-9._-]{0,63}')
CONTROL_CHARS = re.compile(r'[\x00-\x1f\x7f]')
GENESIS = '0' * 64  # SEC-04 — the prev_hash of the first record


class Refusal(Exception):
    pass


def _lines(path):
    if not os.path.exists(path):
        return []
    return [json.loads(l) for l in open(path, encoding='utf-8') if l.strip()]


def _check_id(kind, val):
    # SEC-02 — validate product_id / instruction_id as opaque tokens (fullmatch, <=64).
    if not isinstance(val, str) or '..' in val or not SAFE_ID.fullmatch(val):
        raise Refusal(f'refused: {kind} {val!r} is not a safe identifier — [A-Za-z0-9._-], first char alphanumeric, <=64, no separators or parent refs (SEC-02)')


def _reject_control(kind, val):
    # SEC-02 — a control char (newline included) in a field that lands in a record or
    # the H0 mirror is an injection vector; refuse it. Ordinary spaces are allowed.
    if isinstance(val, str) and CONTROL_CHARS.search(val):
        raise Refusal(f'refused: {kind} contains a control character (newline/injection) (SEC-02)')


def _valid_date(s):
    try:
        datetime.date.fromisoformat(str(s)); return True
    except Exception:
        return False


def _confine(store, path):
    # SEC-02 — a resolved write path must live inside the store root.
    root = os.path.realpath(store)
    full = os.path.realpath(path)
    if full != root and not full.startswith(root + os.sep):
        raise Refusal(f'refused: write path escapes the store root (SEC-02)')
    return path


def _confine_h0(h0_path):
    # SEC-02 — the H0 mirror write is confined to an allowlisted root (the repo/cwd
    # by default, HARNESS_H0_ROOT to override) and must target an existing hub file;
    # the Registrar mirrors into a hub, it never creates one at an arbitrary path.
    root = os.path.realpath(os.environ.get('HARNESS_H0_ROOT', os.getcwd()))
    full = os.path.realpath(h0_path)
    if full != root and not full.startswith(root + os.sep):
        raise Refusal('refused: --h0 path escapes the allowlisted root (SEC-02)')
    if not os.path.isfile(full):
        raise Refusal('refused: --h0 target does not exist; the Registrar mirrors into an existing hub (SEC-02)')
    return full


def _record_files(store):
    paths = [os.path.join(store, 'register.jsonl')]
    gdir = os.path.join(store, 'gates')
    if os.path.isdir(gdir):
        paths += [os.path.join(gdir, fn) for fn in sorted(os.listdir(gdir)) if fn.endswith('.jsonl')]
    return paths


def _seen_instruction(store, instruction_id):
    # SEC-03 — replay protection derived from the tamper-evident records (SEC-04),
    # not the side ledger: a replay is caught even if the ledger is deleted, trimmed,
    # or never written (e.g. a crash after the record but before the ledger append).
    # An unreadable record fails closed rather than silently admitting a duplicate.
    for p in _record_files(store):
        if not os.path.exists(p):
            continue
        for ln in open(p, encoding='utf-8'):
            if not ln.strip():
                continue
            try:
                r = json.loads(ln)
            except Exception:
                raise Refusal('refused: a store record is unreadable; cannot confirm instruction_id uniqueness (SEC-03/SEC-04)')
            if r.get('instruction_id') == instruction_id:
                return True
    return False


def _enforce_window(inst, now):
    # SEC-03 — a validity window bounds how long an instruction may be acted on,
    # closing the replay window. Field names are the spec's not_before / expires.
    def _epoch(dstr, end):
        try:
            d = datetime.date.fromisoformat(str(dstr))
        except Exception:
            raise Refusal(f'refused: window date {dstr!r} is not a real YYYY-MM-DD date (SEC-03)')
        hh, mm, ss = (23, 59, 59) if end else (0, 0, 0)
        return datetime.datetime(d.year, d.month, d.day, hh, mm, ss, tzinfo=datetime.timezone.utc).timestamp()
    nb, ex = inst.get('not_before'), inst.get('expires')
    if nb and now < _epoch(nb, False):
        raise Refusal('refused: instruction not yet valid — now precedes not_before (SEC-03)')
    if ex and now > _epoch(ex, True):
        raise Refusal('refused: instruction expired — now is past expires; replay window closed (SEC-03)')


def validate(inst):
    for k in ('instruction_id', 'instructor_id', 'instructor_role', 'record_type', 'product_id', 'payload'):
        if k not in inst or inst[k] in (None, ''):
            raise Refusal(f'refused: instruction lacks {k} (SCHEMA-INV-01)')
    rt = inst['record_type']
    if rt not in RECORD_TYPES:
        raise Refusal(f'refused: unknown record_type {rt}')
    _check_id('product_id', inst['product_id'])           # SEC-02
    _check_id('instruction_id', inst['instruction_id'])   # SEC-02
    _reject_control('instructor_id', inst['instructor_id'])     # SEC-02 injection
    _reject_control('instructor_role', inst['instructor_role'])
    if inst['instructor_role'] not in ENTITLED[rt]:
        raise Refusal(f"refused: role '{inst['instructor_role']}' may not instruct {rt}; entitled: {', '.join(sorted(ENTITLED[rt]))} (SCOPE-INV-03)")
    pl = inst['payload']
    if not isinstance(pl, dict):
        raise Refusal('refused: payload must be an object')
    for k, v in pl.items():                               # SEC-02 — no control chars reach a record or the H0 mirror
        _reject_control(f'payload.{k}', v)
    missing = PAYLOAD_FIELDS[rt] - set(pl)
    if missing:
        raise Refusal(f'refused: payload lacks {sorted(missing)}')
    bad = FORBIDDEN_PAYLOAD_KEYS & set(k.lower() for k in pl)
    if bad:
        raise Refusal(f'refused: payload carries {sorted(bad)} — personal data beyond a name and role, or a recommendation (H9)')
    if rt == 'EXCEPTION' and not (re.match(r'^\d{4}-\d{2}-\d{2}$', str(pl['expiry'])) and _valid_date(pl['expiry'])):
        raise Refusal('refused: expiry must be a real YYYY-MM-DD date')
    for wk in ('not_before', 'expires'):                  # SEC-03 schema shape (optional; enforced when present)
        v = inst.get(wk)
        if v not in (None, '') and not (re.match(r'^\d{4}-\d{2}-\d{2}$', str(v)) and _valid_date(v)):
            raise Refusal(f'refused: {wk} must be a real YYYY-MM-DD date (SEC-03)')
    if rt == 'GATE' and str(pl['outcome']).lower() not in ('approved', 'approved with conditions', 'returned'):
        raise Refusal("refused: outcome must be one of approved / approved with conditions / returned — the Registrar does not interpret")
    return True


def detect_conflict(store, inst, now):
    rt, pid = inst['record_type'], inst['product_id']
    recent = []
    if rt == 'GATE':
        for r in _lines(os.path.join(store, 'gates', f'{pid}.jsonl')):
            if r['payload'].get('gate') == inst['payload'].get('gate') and now - r['written_at'] < CONFLICT_WINDOW_S and r['instructor_id'] != inst['instructor_id'] and r['payload'].get('outcome') != inst['payload'].get('outcome'):
                recent.append(r)
    return recent


def _read_head(store):
    p = os.path.join(store, '.chainhead')
    return open(p, encoding='utf-8').read().strip() if os.path.exists(p) else GENESIS


def _seq(store):
    p = os.path.join(store, '.chainseq')
    return int(open(p, encoding='utf-8').read().strip()) if os.path.exists(p) else 0


def _record_hash(rec):
    # SEC-04 — the record's content hash, over every field except the hash itself.
    body = {k: v for k, v in rec.items() if k != 'record_hash'}
    return hashlib.sha256(json.dumps(body, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()


def _chain_append(store, path, rec):
    # SEC-04 — the single write path for governance records: assign seq and
    # prev_hash, seal with a content hash, append, then advance the head pointer.
    # SEC-02 confinement is re-checked here so no caller can bypass it.
    _confine(store, path)
    rec = dict(rec)
    rec['seq'] = _seq(store)
    rec['prev_hash'] = _read_head(store)
    rec['record_hash'] = _record_hash(rec)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'a', encoding='utf-8') as f:
        f.write(json.dumps(rec, ensure_ascii=False, sort_keys=True) + '\n')
    _advance_head(store, rec['record_hash'], rec['seq'] + 1)
    return rec


def instruct(store, inst, h0=None, now=None):
    now = now or time.time()
    validate(inst)
    if _seen_instruction(store, inst['instruction_id']):   # SEC-03 replay
        raise Refusal('refused: instruction_id already used — replay refused (SEC-03)')
    _enforce_window(inst, now)                             # SEC-03 validity window
    conflicts = detect_conflict(store, inst, now)
    payload_bytes = json.dumps(inst['payload'], ensure_ascii=False, sort_keys=True)
    rec = {'record_id': hashlib.sha256((inst['instruction_id'] + payload_bytes).encode()).hexdigest()[:16], 'instruction_id': inst['instruction_id'],
           'instructor_id': inst['instructor_id'], 'instructor_role': inst['instructor_role'], 'record_type': inst['record_type'], 'product_id': inst['product_id'],
           'payload': json.loads(payload_bytes), 'written_at': now, 'status': 'CONFLICT' if conflicts else 'WRITTEN', 'trace_id': os.environ.get('HARNESS_TRACE_ID', '')}
    path = _confine(store, os.path.join(store, 'gates', f"{inst['product_id']}.jsonl") if inst['record_type'] == 'GATE' else os.path.join(store, 'register.jsonl'))
    rec = _chain_append(store, path, rec)
    if conflicts:
        for c in conflicts:  # mark the earlier record as CONFLICT too — by a new record, never an edit
            _chain_append(store, path, {**c, 'record_id': c['record_id'] + '-conflict', 'status': 'CONFLICT', 'written_at': now, 'conflict_with': rec['record_id'], 'note': 'marked by a new record; the original stands unedited (APPEND-INV-01)'})
    receipt = {'record_id': rec['record_id'], 'diff': _diff(inst['payload'], rec['payload']), 'status': rec['status'],
               'notify': ([inst['instructor_id']] + [c['instructor_id'] for c in conflicts] + ['AI Risk Officer']) if conflicts else []}
    if h0 and inst['record_type'] == 'GATE':
        _append_h0(_confine_h0(h0), rec)
    # SEC-04 — the ledger is part of the same tamper-evident chain as the records
    # ("records AND ledgers"); the record it logs is cross-referenced by ref_record_hash.
    _chain_append(store, os.path.join(store, 'ledger.jsonl'), {'ts': now, 'action': 'write', 'record_type': rec['record_type'], 'record_id': rec['record_id'], 'instruction_id': rec['instruction_id'], 'instructor_id': rec['instructor_id'], 'trace_id': rec['trace_id'], 'diff_empty': receipt['diff'] == {}, 'ref_record_hash': rec['record_hash'], 'ref_seq': rec['seq']})
    return receipt


def _diff(a, b):
    return {} if json.dumps(a, sort_keys=True, ensure_ascii=False) == json.dumps(b, sort_keys=True, ensure_ascii=False) else {'instruction': a, 'record': b}


def _append_h0(h0_path, rec):
    """Append a gate record line to the product's H0 gate section — append only; the section is created if absent."""
    txt = open(h0_path, encoding='utf-8').read()
    line = f"- {rec['payload']['date']} — {rec['payload']['gate']}: {rec['payload']['outcome']} — instructed by {rec['instructor_id']} ({rec['instructor_role']}), instruction {rec['instruction_id']}, record {rec['record_id']} [Registrar]"
    marker = '**Gate records (Registrar, append-only).**'
    if marker not in txt:
        i = txt.find('## H1')
        txt = txt[:i] + marker + '\n\n' + line + '\n\n' + txt[i:] if i > 0 else txt + '\n\n' + marker + '\n\n' + line + '\n'
    else:
        j = txt.index(marker) + len(marker)
        k = txt.find('\n\n**', j)
        k = k if k > 0 else txt.find('\n## ', j)
        txt = txt[:k] + '\n' + line + txt[k:]
    open(h0_path, 'w', encoding='utf-8').write(txt)


def _advance_head(store, head_hash, next_seq):
    # SEC-04 head pointer. An on-host pointer detects tail deletion but is not the
    # off-host anchor SEC-04 requires for the *demonstrated* state (a Gate-3 item).
    os.makedirs(store, exist_ok=True)
    with open(os.path.join(store, '.chainhead'), 'w', encoding='utf-8') as f:
        f.write(head_hash)
    with open(os.path.join(store, '.chainseq'), 'w', encoding='utf-8') as f:
        f.write(str(next_seq))


def _read_chain(path):
    # Read one chain file in physical order. A malformed line is reported as a
    # problem, never raised — a corrupt/edited line is tamper evidence, not a crash.
    entries, problems = [], []
    if not os.path.exists(path):
        return entries, problems
    for idx, ln in enumerate(open(path, encoding='utf-8')):
        if not ln.strip():
            continue
        try:
            entries.append(json.loads(ln))
        except Exception:
            problems.append(f'unreadable line {idx} in {os.path.basename(path)} — not valid JSON (corruption or tamper)')
    return entries, problems


def verify(store):
    # SEC-04 — walk the unified chain (records AND the ledger): contiguous global seq,
    # unbroken prev_hash links, per-entry content hash, physical order matching seq
    # within each file, and a head pointer matching the last entry. Malformed lines
    # are reported, not crashed (exit 4, not a traceback).
    # LIMIT: an attacker with store write access can recompute the chain and rewrite
    # the on-host head; detecting that needs the off-host anchor (a Gate-3 item),
    # not this routine. A full wipe leaves a valid empty store for the same reason.
    files = _record_files(store) + [os.path.join(store, 'ledger.jsonl')]
    all_entries, problems = [], []
    for p in files:
        entries, probs = _read_chain(p)
        problems += probs
        seqs = [e.get('seq') for e in entries if isinstance(e.get('seq'), int)]
        if seqs != sorted(seqs):
            problems.append(f'lines in {os.path.basename(p)} are out of seq order — reordered')
        all_entries += entries
    chain = sorted(all_entries, key=lambda r: r.get('seq', -1))
    prev = GENESIS
    for i, r in enumerate(chain):
        if r.get('seq') != i:
            problems.append(f'seq discontinuity at position {i}: entry carries seq {r.get("seq")}')
        if r.get('prev_hash') != prev:
            problems.append(f'broken link at seq {r.get("seq")}: prev_hash does not match the previous entry')
        if _record_hash(r) != r.get('record_hash'):
            problems.append(f'edited content at seq {r.get("seq")}: recomputed hash differs from record_hash')
        prev = r.get('record_hash')
    head = _read_head(store)
    if chain and head != prev:
        problems.append('head pointer does not match the last entry — the tail was dropped or deleted')
    if not chain and head != GENESIS:
        problems.append('head pointer is set but the store holds no entries — entries were deleted')
    return problems


def scan(store, lead_days=7, now_date=None):
    today = datetime.date.fromisoformat(now_date) if now_date else datetime.date.today()
    out = []
    for r in _lines(os.path.join(store, 'register.jsonl')):
        if r['record_type'] != 'EXCEPTION' or r.get('status') == 'CONFLICT':
            continue
        exp = datetime.date.fromisoformat(r['payload']['expiry'])
        days = (exp - today).days
        if 0 <= days <= lead_days:
            out.append({'exception_id': r['payload']['exception_id'], 'product_id': r['product_id'], 'expiry': r['payload']['expiry'], 'days_left': days,
                        'owner': r['payload']['owner'], 'text': r['payload']['text'], 'facts_only': True})
    _chain_append(store, os.path.join(store, 'ledger.jsonl'), {'ts': time.time(), 'action': 'scan', 'notifications': len(out), 'lead_days': lead_days})
    return out


def main():
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd')
    a = sub.add_parser('instruct'); a.add_argument('--store', required=True); a.add_argument('--instruction', required=True); a.add_argument('--h0')
    b = sub.add_parser('scan'); b.add_argument('--store', required=True); b.add_argument('--lead-days', type=int, default=7); b.add_argument('--now')
    c = sub.add_parser('show'); c.add_argument('--store', required=True); c.add_argument('--product', required=True)
    v = sub.add_parser('verify'); v.add_argument('--store', required=True)
    args = ap.parse_args()
    if args.cmd == 'instruct':
        try:
            print(json.dumps(instruct(args.store, json.load(open(args.instruction)), args.h0), indent=2))
        except Refusal as e:
            print(str(e)); sys.exit(3)
    elif args.cmd == 'scan':
        print(json.dumps(scan(args.store, args.lead_days, args.now), indent=2))
    elif args.cmd == 'show':
        for r in _lines(os.path.join(args.store, 'gates', f'{args.product}.jsonl')): print(json.dumps(r))
    elif args.cmd == 'verify':
        problems = verify(args.store)
        if problems:
            print('CHAIN VERIFY: FAILED')
            for p in problems: print('  - ' + p)
            sys.exit(4)
        print('CHAIN VERIFY: OK')
    else:
        ap.print_help()


if __name__ == '__main__':
    main()
