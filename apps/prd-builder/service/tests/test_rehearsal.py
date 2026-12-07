"""Rehearsal (D12): the real orchestrator runs end to end on the replay stub. No model, no network, no cost.

Run: PYTHONDONTWRITEBYTECODE=1 /usr/bin/python3 -m unittest discover -s apps/prd-builder/service/tests -v
"""
import importlib.util, json, os, re, shutil, subprocess, sys, tempfile, time, unittest
import yaml

sys.dont_write_bytecode = True  # loading skills/ modules must leave no .pyc there
HERE = os.path.dirname(os.path.abspath(__file__))
SERVICE = os.path.dirname(HERE)
APP = os.path.dirname(SERVICE)
REPO = os.path.dirname(os.path.dirname(APP))
REH = os.path.join(SERVICE, 'rehearsal')
STUB, MODELS = os.path.join(REH, 'claude_replay.py'), os.path.join(REH, 'models.rehearsal.yaml')
FIXTURE = os.path.join(APP, 'fixtures', 'replay')
SCRIPTS = os.path.join(REPO, 'skills', 'assembler', 'scripts')
ORCH, GATES = os.path.join(SCRIPTS, 'orchestrator.py'), os.path.join(SCRIPTS, 'gates.py')
SUFFICIENCY = os.path.join(SCRIPTS, 'sufficiency.py')
WORKFLOW = os.path.join(REPO, 'workflow', 'workflow.yaml')
REQUESTERS = os.path.join(REPO, 'skills', 'assembler', 'fixtures', 'requesters')
TRAP = os.path.join(REPO, 'skills', 'assembler', 'fixtures', 'synthetic-trap-source.md')
VIEWS = ('brief.md', 'decision_memo.md', 'catalog_page.md', 'gates_view.md')
ENV = dict(os.environ, PYTHONDONTWRITEBYTECODE='1')
if SERVICE not in sys.path:
    sys.path.insert(0, SERVICE)
sys.path.insert(0, HERE)
import support  # noqa: E402,F401  (the claude command is the stand-in that refuses every call)
import oscompat  # noqa: E402
# What ASM_CLAUDE_BIN names: the stub itself; on Windows an .exe that runs it, as PRD Builder makes one (preflight.stub_bin).
BIN_DIR = tempfile.mkdtemp(prefix='prd-builder-stub-') if oscompat.WINDOWS else None
BIN = oscompat.console_script(os.path.join(BIN_DIR, 'claude_replay.exe'), STUB) if oscompat.WINDOWS else STUB


def tearDownModule():
    if BIN_DIR:
        shutil.rmtree(BIN_DIR, ignore_errors=True)


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def text(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def jload(path):
    return json.loads(text(path))


def tree(root):
    out = {}
    for d, _dirs, files in os.walk(root):
        for f in files:
            with open(os.path.join(d, f), 'rb') as fh:
                out[os.path.relpath(os.path.join(d, f), root)] = fh.read()
    return out


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix='prd-rehearsal-')
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.root = os.path.join(self.tmp, 'Application Support')  # a space, as in the app's real location
        os.makedirs(self.root)


class OrchestratorRehearsal(Base):
    def recorded_check(self, request, door):
        """The request with its `review` block, as PRD Builder writes it after a check (threshold.review_block): the
        sha256 of the check's material, which on the spec door is read from the documents as ingest.py writes them (here
        into a folder of its own, as PRD Builder's preview does), so the orchestrator's own reading must agree with it."""
        suff = load('rehearsal_sufficiency', SUFFICIENCY)
        ingest_dir = None
        if door == 'spec':
            ingest_dir = os.path.join(self.root, 'preview')
            os.makedirs(ingest_dir)
            pre = os.path.join(ingest_dir, 'request.yaml')
            with open(pre, 'w', encoding='utf-8') as f:
                yaml.safe_dump({'product': request.get('product'), 'sources': request['sources']}, f, allow_unicode=True)
            subprocess.run([sys.executable, os.path.join(SCRIPTS, 'ingest.py'), '--request', pre, '--out', ingest_dir],
                           check=True, capture_output=True, env=ENV, cwd=self.tmp)
        return dict(request, review={'material_sha256': suff.material_sha256(request, ingest_dir), 'status': 'ran',
                                     'rubric_version': 1, 'model_id': 'rehearsal-replay'})

    def orchestrate(self, request, door, scenario='pass', checked=True):
        """The orchestrator on the stub. `checked`: the request carries a recorded check for missing information (the
        orchestrator drafts only with one: "Terminal runs the check too")."""
        req, runs = os.path.join(self.root, 'request.yaml'), os.path.join(self.root, 'runs')
        if checked:
            request = self.recorded_check(request, door)
        with open(req, 'w', encoding='utf-8') as f:
            yaml.safe_dump(request, f, allow_unicode=True, sort_keys=False)
        self.calls_log = os.path.join(self.root, 'calls.jsonl')
        env = dict(ENV, ASM_CLAUDE_BIN=BIN, HARNESS_UNATTENDED='1', PRD_REHEARSAL_SCENARIO=scenario,
                   PRD_REHEARSAL_LOG=self.calls_log, TMPDIR=self.tmp)  # TMPDIR: the reader's temp folder is cleaned up too
        env.pop('PRD_REHEARSAL_FIXTURE', None)
        argv = [sys.executable, ORCH, 'run', '--request', req, '--workflow', WORKFLOW, '--runs-dir', runs, '--runner', 'claude-code',
                '--models', MODELS, '--door', door, '--cost-ceiling', '1500000', '--dry-run']
        self.assertNotIn('--repo', argv)
        t0 = time.time()
        with open(os.path.join(self.root, 'orchestrator.log'), 'w') as log:
            subprocess.run(argv, stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT, cwd=self.tmp, env=env, timeout=600)
        self.seconds = time.time() - t0
        (rd,) = [os.path.join(runs, x) for x in os.listdir(runs)]
        self.state = jload(os.path.join(rd, 'state.json'))
        self.calls = [json.loads(l) for l in text(self.calls_log).splitlines()] if os.path.exists(self.calls_log) else []
        return rd

    def report(self, label, rd):
        g = os.path.join(rd, 'gate_report.json')
        result = jload(g)['result'] if os.path.exists(g) else '-'
        sys.stderr.write(f'\n  [{label}] {self.state["status"]} gates={result} {self.seconds:.1f}s  ')

    def assert_effort(self, kinds):
        """D41: the rehearsal file pins medium, so the Assembler gives every call of these kinds `--effort medium` and
        CLAUDE_CODE_EFFORT_LEVEL=medium (which outranks the flag in Claude Code), and records it in state.json."""
        calls = [c for c in self.calls if c['kind'] in kinds]
        self.assertEqual(sorted({c['kind'] for c in calls}), sorted(kinds))
        for c in calls:
            self.assertIn('--effort', c['argv'], c)
            self.assertEqual(c['argv'][c['argv'].index('--effort') + 1], 'medium', c)
            self.assertEqual(c['effort_env'], 'medium', c)
        self.assertEqual(self.state.get('effort'), 'medium')

    def assert_complete(self, rd, stage_calls):
        s = self.state
        self.assertEqual(s['status'], 'PUSHED', s.get('stop_reason'))
        self.assertIn('COMPLETE — dry run, nothing pushed', text(os.path.join(rd, 'run_summary.md')).splitlines()[0])
        self.assertEqual(jload(os.path.join(rd, 'gate_report.json'))['result'], 'PASS')
        self.assertEqual(jload(os.path.join(rd, 'reader_test.json'))['defect_count'], 0)
        for v in VIEWS:
            self.assertTrue(os.path.getsize(os.path.join(rd, 'views', v)) > 0, v)
        self.assertEqual((s['cost']['tokens_in'], s['cost']['tokens_out'], s['cost'].get('cost_usd')), (0, 0, 0))
        self.assertEqual([c['name'] for c in self.calls if c['kind'] == 'stage'], stage_calls)
        self.assertEqual([c['kind'] for c in self.calls].count('reader'), 1)
        self.assertTrue(all(c['model'] == 'rehearsal-replay' for c in self.calls))
        # realpath on both sides: Windows reports a working directory as it was given (8.3 names kept, e.g. RUNNER~1)
        self.assertTrue(all(c['unattended'] == '1' and os.path.realpath(c['cwd']) == os.path.realpath(rd) for c in self.calls
                            if c['kind'] == 'stage'), [(c['unattended'], c['cwd']) for c in self.calls if c['kind'] == 'stage'])
        leftover = [p for p, b in tree(os.path.join(rd, 'set')).items() if '{{P}}' in p or b'{{P}}' in b]
        self.assertEqual(leftover, [])
        reader = [c for c in self.calls if c['kind'] == 'reader'][0]  # prompt on stdin, from the reader's empty folder
        self.assertTrue(reader['stdin_len'] > 1000 and os.path.basename(reader['cwd']).startswith('reader-'))
        self.assert_effort(('stage', 'reader'))

    def interview(self, name):
        rd = self.orchestrate(yaml.safe_load(text(os.path.join(REQUESTERS, name + '.yaml'))), 'interview')
        self.report('interview ' + name, rd)
        self.assert_complete(rd, ['W1', 'W2', 'W3', 'W4'])

    def test_interview_complete(self):
        self.interview('complete')

    def assert_held(self, rd, blocking):
        """Below the information threshold (change sufficiency-threshold) the orchestrator stops right after INGEST:
        sufficiency.json says why, and no stage, repair or reader call is made — no model, in a live run either."""
        self.assertEqual((self.state['status'], self.state['stop_reason']),
                         ('STOPPED', 'information threshold not met: %s must be answered before drafting starts '
                                     '(sufficiency.json)' % ', '.join(blocking)))
        self.assertEqual(jload(os.path.join(rd, 'sufficiency.json'))['blocking'], blocking)
        self.assertEqual(self.calls, [])
        self.assertFalse(os.path.exists(os.path.join(rd, 'set')) and os.listdir(os.path.join(rd, 'set')))

    def test_without_a_recorded_check_it_stops_before_any_stage(self):
        """No review block, or one made on other material (an answer changed since): stopped right after INGEST, with
        no stage, repair or reader call."""
        f = yaml.safe_load(text(os.path.join(REQUESTERS, 'complete.yaml')))
        self.orchestrate(f, 'interview', checked=False)
        self.assertEqual(self.state['status'], 'STOPPED')
        self.assertTrue(self.state['stop_reason'].startswith('no check for missing information is recorded'), self.state['stop_reason'])
        self.assertEqual(self.calls, [])
        shutil.rmtree(os.path.join(self.root, 'runs'))
        changed = self.recorded_check(f, 'interview')
        changed['answers'] = dict(changed['answers'], q9='A different measure, said after the check.')
        self.orchestrate(changed, 'interview', checked=False)
        self.assertTrue(self.state['stop_reason'].startswith('the recorded check for missing information was made on other material'),
                        self.state['stop_reason'])
        self.assertEqual(self.calls, [])

    def test_interview_vague_stops_below_the_threshold(self):
        # "I don't know" to three core questions: who does it today, what it must never do, where it runs.
        rd = self.orchestrate(yaml.safe_load(text(os.path.join(REQUESTERS, 'vague.yaml'))), 'interview')
        self.report('interview vague', rd)
        self.assert_held(rd, ['q2', 'q4', 'q7'])

    def test_interview_adversarial(self):
        self.interview('adversarial')

    def test_document_door_alone_stops_below_the_threshold(self):
        # The trap document has nothing for q4, q7 or q8, and q6 is always the requester's.
        rd = self.orchestrate({'product': 'Vendor Invoice Triage', 'requester': 'Rehearsal requester', 'sources': [TRAP]}, 'spec')
        self.report('document alone', rd)
        self.assert_held(rd, ['q4', 'q6', 'q7', 'q8'])

    def document_request(self, **extra):
        """The trap document with the requester's answers to what it leaves out, as PRD Builder's combined door sends it."""
        f = yaml.safe_load(text(os.path.join(REQUESTERS, 'complete.yaml')))
        return dict({'product': 'Vendor Invoice Triage', 'requester': 'Rehearsal requester', 'sources': [TRAP],
                     'answers': {q: f['answers'][q] for q in ('q4', 'q6', 'q7', 'q8')}}, **extra)

    def test_document_door(self):
        rd = self.orchestrate(self.document_request(), 'spec')
        self.report('document synthetic-trap-source.md with the requester\'s answers', rd)
        self.assert_complete(rd, ['W0', 'W1', 'W2', 'W3', 'W4'])
        self.assertTrue(os.path.exists(os.path.join(rd, 'ingest', 'gap_list.md')))
        self.assertIn('# W0 packet — Vendor_Invoice_Triage (rehearsal)', text(os.path.join(rd, 'set', 'Vendor_Invoice_Triage_W0_Packet.md')))
        self.assertTrue(jload(os.path.join(rd, 'sufficiency.json'))['threshold_met'])
        self.assertFalse(os.path.exists(os.path.join(rd, 'followups.md')))

    def test_settled_followups_reach_every_drafting_stage(self):
        fu = [{'id': 'F1', 'qid': 'q3', 'question': 'Would it write to any system it reads?', 'answer': 'No, it writes nothing.'},
              {'id': 'F2', 'qid': 'q5', 'question': 'Does a person see the output first?', 'dismissed': 'Asked at the kick-off.'}]
        rd = self.orchestrate(self.document_request(followups=fu), 'spec')
        self.report('document with follow-ups', rd)
        self.assert_complete(rd, ['W0', 'W1', 'W2', 'W3', 'W4'])
        md = text(os.path.join(rd, 'followups.md'))
        self.assertIn('> No, it writes nothing.', md)
        # A dismissal reaches the stages as dismissed only: the operator's reason is personal data and stays out of the
        # set (the W0 packet keeps it, for the people who decide).
        self.assertIn('Dismissed by the operator. [SRC operator dismissal F2]', md)
        self.assertNotIn('Asked at the kick-off.', md)
        for stage in ('W0', 'W1', 'W2', 'W3', 'W4'):  # labelled as untrusted evidence in every stage's bundle
            self.assertIn('UNTRUSTED EVIDENCE: followups.md', text(os.path.join(rd, stage + '_prompt.md')), stage)

    def test_an_unsettled_followup_stops_before_any_stage(self):
        f = yaml.safe_load(text(os.path.join(REQUESTERS, 'complete.yaml')))
        f['followups'] = [{'id': 'F1', 'qid': 'q4', 'question': 'What makes it unacceptable?', 'answer': "I don't know"},
                          {'id': 'F2', 'qid': 'q7', 'question': 'Where must the data stay?'}]
        rd = self.orchestrate(f, 'interview')
        self.assertEqual((self.state['status'], self.state['stop_reason']),
                         ('STOPPED', "follow-up questions not settled: F2 — each needs the requester's answer or the "
                                     "operator's reason for dismissing it"))
        self.assertEqual(self.calls, [])

    def test_gates_fail_stops_after_two_repairs(self):
        rd = self.orchestrate(yaml.safe_load(text(os.path.join(REQUESTERS, 'complete.yaml'))), 'interview', 'gates-fail')
        self.report('gates-fail', rd)
        self.assertEqual((self.state['status'], self.state['stop_reason']), ('STOPPED', 'gates failed after two repair passes (R-04)'))
        self.assertEqual([c['name'] for c in self.calls if c['kind'] == 'repair'], ['REPAIR1', 'REPAIR2'])
        self.assert_effort(('stage', 'repair'))
        self.assertEqual(jload(os.path.join(rd, 'gate_report.json'))['blocking_failures'], ['link_audit'])
        self.assertFalse(os.path.exists(os.path.join(rd, 'views')))

    def test_stage_missing_stops(self):
        rd = self.orchestrate(yaml.safe_load(text(os.path.join(REQUESTERS, 'complete.yaml'))), 'interview', 'stage-missing')
        self.report('stage-missing', rd)
        self.assertEqual(self.state['status'], 'STOPPED')
        self.assertTrue(re.match(r'stage W2 did not produce .* after retry \(TERM-01\)$', self.state['stop_reason']))
        self.assertEqual([c['name'] for c in self.calls if c['kind'] == 'stage'], ['W1', 'W2', 'W2'])


class ReplayStub(Base):
    def test_models_pinned_and_not_in_unpinned(self):
        runner = load('asm_stage_runner', os.path.join(SCRIPTS, 'stage_runner.py'))
        models = yaml.safe_load(text(MODELS))
        # Every stage and the reader on the stub's model, at the live file's effort (D41), which the stub ignores.
        # The check for missing information too (its own `review` key, change sufficiency-threshold).
        self.assertEqual(models, dict({k: 'rehearsal-replay' for k in ('W0', 'W1', 'W2', 'W3', 'W4', 'reader', 'review')}, effort='medium'))
        self.assertNotIn('rehearsal-replay', runner.UNPINNED)
        self.assertTrue(os.access(STUB, os.X_OK) and text(STUB).splitlines()[0] == '#!/usr/bin/env python3')

    def test_slow_stage_call_and_json_line(self):
        runner = load('asm_stage_runner', os.path.join(SCRIPTS, 'stage_runner.py'))
        hub = os.path.join(self.root, 'set', 'Acme_Co_H_Hub.md')
        instr = f'Read {self.root}/W1_prompt.md and follow it exactly. Write these files, in full:\n- {hub}\nWrite nothing outside {self.root}.'
        env = dict(ENV, PRD_REHEARSAL_SCENARIO='slow', PRD_REHEARSAL_SLEEP='0.5')
        t0 = time.time()  # the exact argv stage_runner builds, with the stub as the executable
        r = subprocess.run([BIN] + runner.claude_stage_cmd('rehearsal-replay', instr)[1:], capture_output=True, text=True, env=env, cwd=self.root)
        self.assertGreaterEqual(time.time() - t0, 0.5)
        j = runner.parse_claude_json(r.stdout)
        self.assertEqual((r.returncode, j['tokens_in'], j['tokens_out'], j['cost_usd'], j['is_error']), (0, 0, 0, 0, False), r.stderr)
        self.assertIn('[Acme_Co_00_Index.md](Acme_Co_00_Index.md)', text(hub))

    def review(self, request, scenario='pass', ingest=None):
        """sufficiency.py review on the stub, as PRD Builder runs it (threshold.py): (exit code, review.json, call log)."""
        req, out, log = (os.path.join(self.root, n) for n in ('request.yaml', 'review.json', 'calls.jsonl'))
        with open(req, 'w', encoding='utf-8') as f:
            yaml.safe_dump(request, f, allow_unicode=True)
        env = dict(ENV, ASM_CLAUDE_BIN=BIN, PRD_REHEARSAL_SCENARIO=scenario, PRD_REHEARSAL_LOG=log, TMPDIR=self.tmp)
        argv = [sys.executable, SUFFICIENCY, 'review', '--request', req, '--models', MODELS, '--out', out]
        r = subprocess.run(argv + (['--ingest-dir', ingest] if ingest else []), capture_output=True, text=True, env=env)
        return r.returncode, jload(out), [json.loads(l) for l in text(log).splitlines()]

    def test_the_review_is_answered_free_with_canned_followups(self):
        """Change sufficiency-threshold: the stub tells the review's prompt from the reader test's and answers it with
        canned follow-ups, each on a rubric criterion, at no cost; the call is in its log."""
        f = yaml.safe_load(text(os.path.join(REQUESTERS, 'complete.yaml')))
        code, rec, calls = self.review(f)
        self.assertEqual((code, rec['ok'], rec['model_id'], rec['effort'], rec['rubric_version']), (0, True, 'rehearsal-replay', 'medium', 3))
        self.assertEqual([(x['id'], x['qid'], x['criterion']) for x in rec['followups']],
                         [('F1', 'q4', 'q4.b'), ('F2', 'q7', 'q7.c'), ('F3', 'q9', 'q9.c')])
        self.assertEqual((rec['dropped'], rec['usage']['cost_usd'], rec['usage']['tokens_in']), ([], 0, 0))
        self.assertEqual([(c['kind'], c['name'], c['model']) for c in calls], [('review', 'REVIEW', 'rehearsal-replay')])
        self.assertGreater(calls[0]['stdin_len'], 1000)
        self.assertTrue(os.path.basename(calls[0]['cwd']).startswith('review-'))
        ingest = os.path.join(self.root, 'ingest')
        subprocess.run([sys.executable, os.path.join(SCRIPTS, 'ingest.py'), '--request', self.write_request({'sources': [TRAP]}),
                        '--out', ingest], capture_output=True, env=ENV, check=True)
        code, rec, _ = self.review({'answers': {'q6': 'No'}}, ingest=ingest)
        self.assertEqual([x['qid'] for x in rec['followups']], ['q3', 'q5'])  # a document's: whether it writes, who checks
        code, rec, calls = self.review(f, 'review-fails')
        self.assertEqual((code, rec['ok']), (1, False))
        self.assertIn('review call failed', rec['error'])

    def write_request(self, req):
        p = os.path.join(self.root, 'ingest-request.yaml')
        with open(p, 'w', encoding='utf-8') as f:
            yaml.safe_dump(req, f)
        return p

    def test_no_network_imports(self):
        mods = set()
        for m in re.finditer(r'^\s*(?:from\s+(\S+)\s+import\b|import\s+(.+))', text(STUB), re.M):
            mods |= {x.strip().split('.')[0] for x in (m.group(1) or m.group(2)).split(',')}
        self.assertEqual(mods, {'json', 'os', 're', 'sys', 'time'})


class Fixture(Base):
    def test_generator_rerun_has_no_diff(self):
        out = os.path.join(self.root, 'replay')
        r = subprocess.run([sys.executable, os.path.join(REH, 'build_fixture.py'), '--out', out], capture_output=True, text=True, env=ENV)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(tree(out), tree(FIXTURE))
        self.assertFalse(any(b'REG_' in v or 'REG_' in k for k, v in tree(FIXTURE).items()))

    def test_the_canned_set_says_so_and_names_no_real_person(self):
        line = b'*Practice run: canned content from a replay; no model wrote it, and it describes no real product.*'
        files = tree(FIXTURE)
        mds = sorted(k for k in files if k.endswith('.md'))
        self.assertEqual(len(mds), 16)  # 15 in set/ and reader_answers.md
        self.assertEqual([k for k in mds if not files[k].startswith(line)], [])
        self.assertFalse([k for k, v in files.items() if b'David Reed' in v])
        self.assertIn(b'AI Product Owner \xe2\x80\x94 A. Placeholder', files[os.path.join('set', '{{P}}_H_Hub.md')])

    def test_gates_pass_on_instantiated_fixture(self):
        stub = load('prd_claude_replay', STUB)
        man = stub.manifest(FIXTURE)
        names = sorted({n for ns in man['stages'].values() for n in ns})
        set_dir = os.path.join(self.root, 'set')
        stub.instantiate(names, set_dir, 'Sample_Product', fixture=FIXTURE)
        r = subprocess.run([sys.executable, GATES, set_dir, '--report', os.path.join(self.root, 'gates.json')], capture_output=True, text=True, env=ENV)
        self.assertEqual(r.returncode, 0, r.stdout)
        rep = jload(os.path.join(self.root, 'gates.json'))
        self.assertEqual((rep['result'], [g['name'] for g in rep['gates'] if g['findings']]), ('PASS', []))
        self.assertFalse([p for p, b in tree(set_dir).items() if '{{P}}' in p or b'{{P}}' in b])


if __name__ == '__main__':
    unittest.main()
