#!/usr/bin/env bash
# Runs every adversarial suite in parallel; exit non-zero if any fails.
cd "$(dirname "$0")"; pids=(); names=()
for f in test_*.py; do python3 "$f" > "/tmp/${f%.py}.log" 2>&1 & pids+=($!); names+=("$f"); done
fail=0; for i in "${!pids[@]}"; do wait "${pids[$i]}" || fail=1; echo "=== ${names[$i]}"; cat "/tmp/${names[$i]%.py}.log"; done
exit $fail
