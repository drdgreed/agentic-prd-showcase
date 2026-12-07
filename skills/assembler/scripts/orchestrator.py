#!/usr/bin/env python3
"""Orchestrator — the deterministic core (S1.1; run state machine A.7; PROTO-INV-01..04, TERM-01, R-04, R-12).
Reads workflow.yaml; runs INGEST → W0 → W1 → W2 → W3 → W4 → GATES → READER → VIEWS → PUSH; at most two repair passes at GATES,
at most MAX_REPAIRS_READER (one) at READER, after which any reader question left missing (reader_test.BLOCKING_VERDICTS)
stops the run before VIEWS and PUSH, and push_branch.py refuses the same record; a question the reader marked uncertain
does not stop it, and travels as an owed item (reader_test.reader_owed, in the ledger and state; 2026-11-12); stops with a report otherwise; every stage start/complete ledgered with the trace id; cost ledger with a ceiling.
The model is called only through stage_runner; the orchestrator never edits specs/, never merges, never writes outside the run dir.
models.yaml pins a model per stage (W0..W4, reader) and may pin `effort:` (low|medium|high|xhigh|max) for the whole run;
a value outside that list is refused before a run folder is made.
After INGEST the information threshold is checked and a recorded check for missing information on the request's current
material is required (sufficiency.py; its review block); otherwise the run stops before any drafting stage.
Every stage and repair bundle opens with the Assembler's boundaries (stage_runner.BOUNDARIES_FILE) and the scope block that
says how they apply in a run. state.json records that file's repository path and sha256 once, at the start (or on a resume,
if it was missing then); each stage_started and repair record carries boundaries_sha256. With any runner but the manual
one and the file missing or empty, the run stops before the first drafting stage and before a repair (which is then not
counted), and no model is called (change boundaries-path).

Usage: orchestrator.py run --request request.yaml --workflow ../../../Agentic_Delivery_Workflow/workflow.yaml --runs-dir runs
                          [--runner manual|api|claude-code] [--models models.yaml] [--repo <path>] [--cost-ceiling <tokens>] [--door spec|interview]
       orchestrator.py resume --run-dir runs/<id>   (manual runner: after the human places a stage output)
"""
import os, sys, re, json, uuid, time, argparse, subprocess, shutil
import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.abspath(os.path.join(HERE, '..'))
# Each stage writes real set files into set/ (P = product slug). 'done' = every required path exists.
STAGES = [('W0', '01_w0.md', ['{P}_W0_Packet.md']),
          ('W1', '02_w1.md', ['{P}_H_Hub.md']),
          ('W2', '03_w2.md', ['{P}_S1_Design_Record.md', '{P}_S3_Identity_Access_Security.md', '{P}_S4_Risk_Jurisdiction_Compliance.md']),
          ('W3', '04_w3.md', ['{P}_S2_Evaluation_Specification.md', '{P}_S5_Operations.md', '{P}_S6_Iteration_Change_Record.md', '{P}_M/README.md', '{P}_M/AGENTS.md', '{P}_M/traceability.csv']),
          ('W4', '05_w4.md', ['{P}_Harness_Binding/binding.md'])]


def slug(name):
    return re.sub(r'[^A-Za-z0-9]+', '_', name).strip('_')[:40] or 'PRODUCT'


def required(stage_outputs, set_dir, P):
    return [os.path.join(set_dir, o.format(P=P)) for o in stage_outputs]
MAX_REPAIRS_GATES = 2  # the reader's limit, MAX_REPAIRS_READER (one pass, then the reader test runs again and gates the push), lives in reader_test.py
FOLLOWUPS = 'followups.md'  # the request's settled follow-ups, an input to every drafting stage
REQUESTER_ANSWERS = 'requester_answers.md'  # on the spec door, the request's own answers and the T6 screen, an input to every stage
REVIEW_STOPS = {
    'missing': 'no check for missing information is recorded: run sufficiency.py ask on the request (after two failed checks the '
               'operator may go on by recording a reason)',
    'stale': 'the recorded check for missing information was made on other material (an answer or a document changed since): run it again',
    'invalid': "the request's review block cannot be read: it needs status ran or dismissed, the material's sha256, and a reason for a dismissal",
}


UI_REFERENCE = 'UI_REFERENCE.md'  # fixed; copied unchanged into every M folder before the gates (change ui-reference)


def place_ui_reference(set_dir, P):
    """Copy templates/UI_REFERENCE.md into set/<P>_M/, replacing any copy a stage wrote, so the file is always the
    fixed reference and AGENTS.md's link to it resolves. Returns the path, or None when there is no M folder.
    Raises FileNotFoundError when the template is missing."""
    m_dir = os.path.join(set_dir, f'{P}_M')
    if not os.path.isdir(m_dir):
        return None
    dest = os.path.join(m_dir, UI_REFERENCE)
    shutil.copyfile(os.path.join(SKILL, 'templates', UI_REFERENCE), dest)
    return dest


def boundaries_sha256(r):
    """The sha256 of the Assembler's boundaries file now, or None when it is missing or empty. With any runner but the
    manual one a missing or empty file stops the run here, before any model call (change boundaries-path). A run that
    started without the file (state.json sha256 null, or a run from before the change) records it once it is there."""
    from stage_runner import boundaries, BOUNDARIES_FILE  # here, not at the top: PRD Studio loads this file by path
    sha = boundaries(SKILL)[2]
    if sha and not (r.state.get('boundaries') or {}).get('sha256'):
        r.state['boundaries'] = {'path': BOUNDARIES_FILE, 'sha256': sha}; r.save()
    if sha is None and r.state.get('runner') != 'manual':
        r.stop(f"the Assembler's boundaries ({BOUNDARIES_FILE}) are missing or empty, so no model is called: restore the file, "
               'then run again')
    return sha


class Run:
    def __init__(self, run_dir):
        self.dir = run_dir
        self.state_path = os.path.join(run_dir, 'state.json')
        self.state = json.load(open(self.state_path)) if os.path.exists(self.state_path) else {}

    def save(self):
        json.dump(self.state, open(self.state_path, 'w'), indent=2)

    def ledger(self, action, **kw):
        rec = {'ts': time.time(), 'trace_id': self.state.get('trace_id'), 'run_id': self.state.get('run_id'), 'action': action, **kw}
        with open(os.path.join(self.dir, 'harness-actions.jsonl'), 'a') as f:
            f.write(json.dumps(rec, ensure_ascii=False) + '\n')

    def cost(self, stage, tokens_in=0, tokens_out=0, seconds=0, cache_read=0, cost_usd=None):
        self.state.setdefault('cost', {'tokens_in': 0, 'tokens_out': 0, 'seconds': 0})
        c = self.state['cost']; c['tokens_in'] += tokens_in; c['tokens_out'] += tokens_out; c['seconds'] += seconds
        c['cache_read'] = c.get('cache_read', 0) + cache_read  # ledgered, not counted toward the ceiling
        if cost_usd is not None:  # the runner's own estimate at list price (Claude Code reports it)
            c['cost_usd'] = round(c.get('cost_usd', 0) + float(cost_usd), 4)
        with open(os.path.join(self.dir, 'cost-ledger.jsonl'), 'a') as f:
            f.write(json.dumps({'stage': stage, 'tokens_in': tokens_in, 'tokens_out': tokens_out, 'cache_read': cache_read, 'seconds': seconds, 'cost_usd': cost_usd}) + '\n')
        if self.state.get('cost_ceiling') and c['tokens_in'] + c['tokens_out'] > self.state['cost_ceiling']:
            self.stop('cost ceiling reached (R-12)')

    def stop(self, reason):
        self.state['status'] = 'STOPPED'; self.state['stop_reason'] = reason; self.save()
        self.ledger('run_stopped', reason=reason)
        open(os.path.join(self.dir, 'run_summary.md'), 'w').write(f"# Run {self.state.get('run_id')} — STOPPED\n\nReason: {reason}\n\nTrace id: {self.state.get('trace_id')}\n")
        raise SystemExit(f'STOPPED: {reason}')


def read_json(path):
    """A JSON file's content, or None when it is missing, unreadable or not JSON (the reader record may be any of these)."""
    try:
        return json.load(open(path, encoding='utf-8'))
    except (OSError, ValueError):
        return None


def load_workflow(path):
    wf = yaml.safe_load(open(path))
    stages = [s['id'] for s in wf['stages']]
    for req in ('W0', 'W1', 'W2', 'W3', 'W4'):
        if req not in stages:
            raise SystemExit(f'workflow.yaml lacks stage {req}')
    return wf


def start(args):
    wf = load_workflow(args.workflow)
    req = yaml.safe_load(open(args.request))
    for k in ('product', 'requester'):
        if not req.get(k):
            raise SystemExit(f'request lacks {k}')
    door = args.door or ('interview' if not req.get('sources') else 'spec')
    if door == 'spec' and not req.get('sources'):
        raise SystemExit('request names no sources and door is spec (R-13)')
    models = yaml.safe_load(open(args.models)) if args.models and os.path.exists(args.models) else {}
    effort = models.get('effort') if isinstance(models, dict) else None  # one level for every stage, repair and the reader
    from stage_runner import effort_flag, BadEffort, boundaries, BOUNDARIES_FILE  # here, not at the top: PRD Studio loads this file by path
    try:
        if isinstance(models, dict) and 'effort' in models and effort is None:  # `effort:` left blank is a mistake, not "no pin"
            raise BadEffort('effort is empty; set one of low, medium, high, xhigh, max, or remove the line')
        effort_flag(effort)
    except BadEffort as e:
        raise SystemExit(f'{args.models}: {e}')
    run_id = time.strftime('%Y%m%d-%H%M%S') + '-' + uuid.uuid4().hex[:6]
    run_dir = os.path.join(args.runs_dir, run_id); os.makedirs(run_dir)
    shutil.copy(args.request, os.path.join(run_dir, 'request.yaml'))
    r = Run(run_dir)
    r.state = {'run_id': run_id, 'trace_id': os.environ.get('HARNESS_TRACE_ID') or uuid.uuid4().hex, 'product': req['product'], 'door': door,
               'runner': args.runner, 'workflow_version': str(wf['workflow']['version']), 'models': models, 'effort': effort, 'cost_ceiling': args.cost_ceiling,
               'status': 'REQUESTED', 'stage': None, 'repairs_gates': 0, 'repairs_reader': 0, 'unattended': os.environ.get('HARNESS_UNATTENDED') == '1',
               'boundaries': {'path': BOUNDARIES_FILE, 'sha256': boundaries(SKILL)[2]}}  # once; None when missing or empty
    r.save(); r.ledger('run_started', product=req['product'], door=door, workflow=r.state['workflow_version'], effort=effort)
    return advance(r, args)


def threshold(r):
    """The information threshold (change sufficiency-threshold), right after INGEST: the deterministic check on the
    request's answers and, on the spec door, the ingest report. Recorded in sufficiency.json and the ledger (ids only).
    Below it, with a follow-up neither answered nor dismissed, or without a recorded check for missing information on the
    request's current material (its `review` block: ran, or dismissed by the operator with a reason; the AI Product
    Owner, 2026-10-02: "Terminal runs the check too"), the run stops here: no drafting stage, no model call.
    Settled follow-ups reach every drafting stage as followups.md, the requester's words labelled as evidence; on the spec
    door the request's own answers do too, as requester_answers.md with the T6 screen (unless a source holds them already:
    answers_source). sufficiency.json and the ledger record the T6 screen's hits (ids) on both doors."""
    from sufficiency import check_request, followups_markdown, request_problems, review_status, t6_screen, answers_markdown  # loaded by path in PRD Studio
    req = yaml.safe_load(open(os.path.join(r.dir, 'request.yaml'))) or {}
    ing = os.path.join(r.dir, 'ingest')
    spec = r.state['door'] == 'spec' and os.path.exists(os.path.join(ing, 'ingest_report.json'))
    res = check_request(req, json.load(open(os.path.join(ing, 'ingest_report.json'))) if spec else None)
    review = review_status(req, ing if spec else None)
    t6 = t6_screen(req)  # the T6 screen over the answers and the settled follow-up answers, on both doors (ids only)
    json.dump(dict(res, review=review, t6=t6), open(os.path.join(r.dir, 'sufficiency.json'), 'w'), indent=2, ensure_ascii=False)
    unsettled = res['followups']['unsettled']
    r.ledger('sufficiency_checked', threshold_met=res['threshold_met'], blocking=res['blocking'], followups_unsettled=unsettled, review=review, t6=t6)
    for p in request_problems(req):
        r.stop(f'the request cannot be checked: {p}')
    if not res['threshold_met']:
        r.stop(f"information threshold not met: {', '.join(res['blocking'])} must be answered before drafting starts (sufficiency.json)")
    if unsettled:
        r.stop(f"follow-up questions not settled: {', '.join(unsettled)} — each needs the requester's answer or the operator's reason for dismissing it")
    if review not in ('ran', 'dismissed'):
        r.stop(REVIEW_STOPS[review])
    md = followups_markdown(req.get('followups'))
    if md:
        open(os.path.join(r.dir, FOLLOWUPS), 'w', encoding='utf-8').write(md)
    md = answers_markdown(req) if r.state['door'] == 'spec' else ''  # the interview door's W0 packet carries them already
    if md:
        open(os.path.join(r.dir, REQUESTER_ANSWERS), 'w', encoding='utf-8').write(md)


def advance(r, args):
    s = r.state
    # INGEST
    if s['status'] in ('REQUESTED',):
        r.ledger('stage_started', stage='INGEST')
        if s['door'] == 'spec':
            out = subprocess.run([sys.executable, os.path.join(HERE, 'ingest.py'), '--request', os.path.join(r.dir, 'request.yaml'), '--out', os.path.join(r.dir, 'ingest')], capture_output=True, text=True)
            if out.returncode != 0:
                r.stop('ingest failed: ' + out.stderr.strip()[-300:])
        else:
            ans = os.path.join(r.dir, 'request.yaml')
            out = subprocess.run([sys.executable, os.path.join(HERE, 'interview.py'), '--answers', ans, '--out', os.path.join(r.dir, 'w0')], capture_output=True, text=True)
            if out.returncode != 0:
                r.stop('interview failed: ' + out.stderr.strip()[-300:])
        r.ledger('stage_completed', stage='INGEST')
        threshold(r)
        s['status'] = 'ASSEMBLE'; s['stage_index'] = 0; r.save()
    # W0..W4 — each stage writes into set/
    if s['status'] == 'ASSEMBLE':
        from stage_runner import make_runner
        boundaries_sha256(r)  # with a model-backed runner, stops here when the boundaries are missing or empty
        set_dir = os.path.join(r.dir, 'set'); os.makedirs(set_dir, exist_ok=True); P = slug(s['product'])
        for i in range(s['stage_index'], len(STAGES)):
            sid, sfile, outs = STAGES[i]
            req_paths = required(outs, set_dir, P)
            if sid == 'W0' and s['door'] == 'interview' and os.path.exists(os.path.join(r.dir, 'w0', 'w0_packet_draft.md')) and not os.path.exists(req_paths[0]):
                shutil.copy(os.path.join(r.dir, 'w0', 'w0_packet_draft.md'), req_paths[0])
                r.ledger('stage_completed', stage=sid, note='W0 packet assembled from the interview'); s['stage_index'] = i + 1; r.save(); continue
            if all(os.path.exists(p) for p in req_paths):
                s['stage_index'] = i + 1; r.save(); continue
            model = (s.get('models') or {}).get(sid, 'model-pinned-at-gate-2')
            runner = make_runner(s['runner'], model, SKILL, r.dir, s.get('effort'))
            inputs = {}
            ing = os.path.join(r.dir, 'ingest')
            if os.path.isdir(ing):
                for f in ('section_map.yaml', 'id_inventory.csv', 'gap_list.md'):
                    if os.path.exists(os.path.join(ing, f)): inputs[f] = os.path.join(ing, f)
                for f in os.listdir(os.path.join(ing, 'sources')):
                    if f.endswith('.md'): inputs['source:' + f] = os.path.join(ing, 'sources', f)
            for extra in (REQUESTER_ANSWERS, FOLLOWUPS):
                if os.path.exists(os.path.join(r.dir, extra)): inputs[extra] = os.path.join(r.dir, extra)
            for prev in STAGES[:i]:
                for pth in required(prev[2], set_dir, P):
                    if os.path.exists(pth) and pth.endswith('.md'): inputs[os.path.relpath(pth, set_dir)] = pth
            r.ledger('stage_started', stage=sid, model_id=model, effort=s.get('effort'), boundaries_sha256=boundaries_sha256(r),
                     required=[os.path.relpath(p, r.dir) for p in req_paths])
            try:
                res = runner.run(sid, sfile, inputs, req_paths[0] if len(req_paths) == 1 else set_dir, required=req_paths)
            except RuntimeError as e:
                r.stop(f'stage {sid}: {e}')
            r.ledger('stage_result', **{k: v for k, v in res.items() if k not in ('note',)})
            if res.get('warning'):  # the manual runner wrote a bundle without boundaries
                print(res['warning'])
            r.cost(sid, res.get('tokens_in', 0), res.get('tokens_out', 0), res.get('seconds', 0), res.get('cache_read', 0), res.get('cost_usd'))
            missing = [p for p in req_paths if not os.path.exists(p)]
            if res.get('mode') == 'manual' and missing:
                s['status'] = 'ASSEMBLE'; s['stage_index'] = i; s['waiting_for'] = [os.path.relpath(p, r.dir) for p in missing]; r.save()
                print(f"waiting: run the skill with {res['prompt_bundle']} and write {', '.join(s['waiting_for'])}, then `orchestrator.py resume --run-dir {r.dir}`")
                return
            if missing:
                s['retry'] = s.get('retry', 0) + 1; r.save()
                if s['retry'] > 1: r.stop(f'stage {sid} did not produce {missing} after retry (TERM-01)')
                return advance(r, args)
            r.ledger('stage_completed', stage=sid); s['stage_index'] = i + 1; s.pop('waiting_for', None); r.save()
        try:
            ref = place_ui_reference(set_dir, P)
        except FileNotFoundError:
            r.stop(f"the Assembler's UI reference (templates/{UI_REFERENCE}) is missing: restore the file, then run again")
        r.ledger('ui_reference_placed', path=os.path.relpath(ref, r.dir) if ref else None)
        s['status'] = 'GATES'; r.save()
    # GATES
    if s['status'] == 'GATES':
        set_dir = os.path.join(r.dir, 'set')
        rep = os.path.join(r.dir, 'gate_report.json')
        out = subprocess.run([sys.executable, os.path.join(HERE, 'gates.py'), set_dir, '--report', rep], capture_output=True, text=True)
        r.ledger('gates_run', result=('PASS' if out.returncode == 0 else 'FAIL'), pass_no=s['repairs_gates'])
        if out.returncode != 0:
            if s['repairs_gates'] >= MAX_REPAIRS_GATES:
                r.stop('gates failed after two repair passes (R-04)')
            if s['runner'] == 'claude-code':
                boundaries_sha256(r)  # stops before the repair, which is then not counted, when the boundaries are missing or empty
            s['repairs_gates'] += 1; s['status'] = 'REPAIR'; r.save()
            if s['runner'] == 'claude-code':
                from stage_runner import make_runner
                runner = make_runner('claude-code', (s.get('models') or {}).get('W4', 'model-pinned-at-gate-2'), SKILL, r.dir, s.get('effort'))
                try:
                    res = runner.repair(set_dir, rep, s['repairs_gates'])
                except RuntimeError as e:
                    r.stop(f'repair: {e}')
                r.ledger('repair_result', **{k: v for k, v in res.items() if k not in ('note',)})
                r.cost(res['stage'], res.get('tokens_in', 0), res.get('tokens_out', 0), res.get('seconds', 0), res.get('cache_read', 0), res.get('cost_usd'))
                s['status'] = 'GATES'; r.save()
                return advance(r, args)
            print('gates failed; repair pass', s['repairs_gates'], '— a repair stage output is expected before resume (manual) or re-run (api)')
            s['status'] = 'GATES'; r.save()
            return
        s['status'] = 'READER'; r.save()
    # READER
    if s['status'] == 'READER':
        from reader_test import MAX_REPAIRS_READER, reader_blockers, reader_owed  # here, not at the top: PRD Studio loads this file by path
        mode = s['runner'] if s['runner'] in ('api', 'claude-code') else 'manual'
        rj, set_dir, n_rep = os.path.join(r.dir, 'reader_test.json'), os.path.join(r.dir, 'set'), s.get('repairs_reader', 0)
        if not os.path.exists(rj):  # first reader test, or the one after the repair pass (the old record was set aside)
            if n_rep and not s.get('reader_gates_rechecked'):  # the repair edited the set: the gate report must describe what is pushed
                g = subprocess.run([sys.executable, os.path.join(HERE, 'gates.py'), set_dir, '--report', os.path.join(r.dir, 'gate_report.json')], capture_output=True, text=True)
                r.ledger('gates_run', result=('PASS' if g.returncode == 0 else 'FAIL'), pass_no=s['repairs_gates'], after='reader_repair')
                if g.returncode != 0:
                    r.stop('the reader repair pass broke the quality gates (gate_report.json), so the push is blocked')
                s['reader_gates_rechecked'] = True; r.save()
            out = subprocess.run([sys.executable, os.path.join(HERE, 'reader_test.py'), set_dir, '--out', r.dir, '--mode', mode, '--model', (s.get('models') or {}).get('reader', 'reviewer-model')]
                                 + (['--effort', s['effort']] if s.get('effort') else []), capture_output=True, text=True)
            r.ledger('reader_test', mode=mode, out=out.stdout.strip()[-200:], after_repair=bool(n_rep))
            if not os.path.exists(rj):
                if mode == 'manual':
                    print('waiting: reader_prompt.md written; score it with reader_test.py --mode score, then resume'); r.save(); return
                r.stop('reader test did not record a result: ' + (out.stderr.strip() or out.stdout.strip())[-200:])
            u = (read_json(rj) or {}).get('usage') if isinstance(read_json(rj), dict) else None
            if isinstance(u, dict) and u:  # a reader call costs the same whether it is the first or the one after the repair
                r.cost('READER', u.get('tokens_in', 0), u.get('tokens_out', 0), u.get('seconds', 0), u.get('cache_read', 0), u.get('cost_usd'))
        rec = read_json(rj)
        defects = rec.get('defects') if isinstance(rec, dict) and 'repairs_used' not in rec else None
        if isinstance(defects, list) and defects and n_rep < MAX_REPAIRS_READER:
            # THE reader repair pass: at most MAX_REPAIRS_READER, counted before the call as the gate repairs are
            if s['runner'] == 'claude-code':
                boundaries_sha256(r)  # stops before the repair, which is then not counted, when the boundaries are missing or empty
            s['repairs_reader'] = n_rep + 1; s['reader_before'] = defects; r.save()
            from stage_runner import make_runner
            runner = make_runner(s['runner'], (s.get('models') or {}).get('W4', 'model-pinned-at-gate-2'), SKILL, r.dir, s.get('effort'))
            try:
                res = runner.repair_reader(set_dir, rec, s['repairs_reader'])
            except RuntimeError as e:
                r.stop(f'reader repair: {e}')
            r.ledger('repair_result', **{k: v for k, v in res.items() if k not in ('note',)})
            for old, new in (('reader_test.json', 'reader_test_before.json'), ('reader_answers.md', 'reader_answers_before.md')):
                if os.path.exists(os.path.join(r.dir, old)): os.replace(os.path.join(r.dir, old), os.path.join(r.dir, new))
            r.cost(res['stage'], res.get('tokens_in', 0), res.get('tokens_out', 0), res.get('seconds', 0), res.get('cache_read', 0), res.get('cost_usd'))
            r.save()
            if res.get('mode') in ('manual', 'unsupported'):
                if res.get('warning'): print(res['warning'])
                print('reader repair pass 1:', ('run the skill with ' + res['prompt_bundle'] + ' and edit the set') if res.get('prompt_bundle') else 'edit the set by hand',
                      '; then resume, and the reader test is run again')
                return
            return advance(r, args)  # the reader test again, on the repaired set
        if n_rep and not os.path.exists(os.path.join(r.dir, 'reader_test_before.json')) and isinstance(rec, dict) and 'repairs_used' not in rec:
            # the old record is set aside only once the repair call has returned: it is still here, so the repair did not finish
            r.stop('the reader repair pass was started but did not finish, and no reader test was run on a repaired set; this run cannot be resumed: start it again')
        if isinstance(rec, dict) and 'repairs_used' not in rec and isinstance(rec.get('defects'), list):
            rec.update(repairs_used=n_rep, defects_before=s['reader_before'] if n_rep and isinstance(s.get('reader_before'), list) else rec['defects'], defects_after=rec['defects'])
            json.dump(rec, open(rj, 'w'), indent=2, ensure_ascii=False)
        # the push gate's own rule, applied here so a blocked run does not look finished
        why = reader_blockers(rec)
        owed = reader_owed(rec) if not why else []  # an 'uncertain' answer travels as an owed item (2026-11-12); a blocked run has none to carry
        r.ledger('reader_gate', blocked=bool(why), repairs_used=n_rep, reasons=why, owed=owed)
        if why:
            r.stop('the reader test blocks the push (R-07): ' + '; '.join(why))
        s['reader_owed'] = owed
        s['status'] = 'VIEWS'; r.save()
    # VIEWS
    if s['status'] == 'VIEWS':
        c = s.get('cost', {})
        ac = (f"${c['cost_usd']:.2f} at list price, {round(c.get('seconds', 0) / 60)} minutes of model time" if c.get('cost_usd') else '')
        out = subprocess.run([sys.executable, os.path.join(HERE, 'views.py'), os.path.join(r.dir, 'set'), '--out', os.path.join(r.dir, 'views'), '--product', s['product']]
                             + (['--assembly-cost', ac] if ac else []), capture_output=True, text=True)
        r.ledger('views_generated', ok=out.returncode == 0, err=out.stderr.strip()[-200:])
        s['status'] = 'PUSH'; r.save()
    # PUSH
    if s['status'] == 'PUSH':
        if args.repo:
            out = subprocess.run([sys.executable, os.path.join(HERE, 'push_branch.py'), '--repo', args.repo, '--run-dir', r.dir, '--product', slug(s['product']), '--run-id', s['run_id']] + (['--dry-run'] if args.dry_run else []), capture_output=True, text=True)
            r.ledger('push', ok=out.returncode == 0, out=(out.stdout + out.stderr).strip()[-300:])
            if out.returncode != 0: r.stop('push refused: ' + (out.stdout + out.stderr).strip()[-200:])
        s['status'] = 'PUSHED'; r.save(); r.ledger('run_completed')
        c = s.get('cost', {})
        dry = bool(getattr(args, 'dry_run', False)) or not args.repo
        head = 'COMPLETE — dry run, nothing pushed' if dry else 'PUSHED'
        open(os.path.join(r.dir, 'run_summary.md'), 'w').write(f"# Run {s['run_id']} — {head}\n\nProduct: {s['product']} · Door: {s['door']} · Trace id: {s['trace_id']}\n\nGates: PASS after {s['repairs_gates']} repair pass(es) · Reader test: recorded · Views: 4\n\nCost: {c}\n\nThe branch is a proposal. A human merges.\n")
        print(head, s['run_id'])


def main():
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd')
    a = sub.add_parser('run'); a.add_argument('--request', required=True); a.add_argument('--workflow', required=True); a.add_argument('--runs-dir', default='runs')
    a.add_argument('--runner', default='manual', choices=['manual', 'api', 'claude-code']); a.add_argument('--models'); a.add_argument('--repo'); a.add_argument('--cost-ceiling', type=int)
    a.add_argument('--door', choices=['spec', 'interview']); a.add_argument('--dry-run', action='store_true')
    b = sub.add_parser('resume'); b.add_argument('--run-dir', required=True); b.add_argument('--repo'); b.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    if args.cmd == 'run': start(args)
    elif args.cmd == 'resume':
        r = Run(args.run_dir); args.workflow = None
        if r.state.get('status') == 'STOPPED':  # terminal: say so, instead of doing nothing in silence
            raise SystemExit(f"run {r.state.get('run_id')} is STOPPED and cannot be resumed. Reason: {r.state.get('stop_reason')}. Start a new run.")
        advance(r, args)
    else: ap.print_help()


if __name__ == '__main__':
    main()
