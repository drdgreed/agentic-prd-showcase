# Setup on macOS

```bash
# Python 3.12 and the two libraries the code imports
brew install python@3.12 git gh
python3 -m pip install --upgrade pyyaml python-docx
# Optional — only for PDF sources (ingest.py uses pdftotext) and for regenerating Word files / diagrams
brew install poppler pandoc node
cd workflow && npm install docx sharp     # md2docx.js (Word) and the diagram renderer
# The model runner (increment two): the Anthropic SDK, plus your key in the runner's environment — never in git
python3 -m pip install anthropic
export ANTHROPIC_API_KEY=...            # or use the Claude Code runner under the harness
```

Verify: `bash skills/assembler/tests/run_all.sh && python3 registrar/tests/test_registrar_adversarial.py && for d in sets/*/; do python3 skills/assembler/scripts/gates.py "$d" --report /tmp/g.json; done`
