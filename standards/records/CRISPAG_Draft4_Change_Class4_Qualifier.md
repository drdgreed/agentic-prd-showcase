# CRISP-AG v3.0 — Draft 4 change: Class 4 qualifier (resolution of Standard O8)

**Date:** 2026-09-13 · **Decided by:** the CRISP-AG owner (David Reed), R1 · **Applies to:** CRISP-AG v3.0 Draft 3, §4 (agent classes) and the §4 decision logic

## Change to §4, Class 4 definition

*Current:* "The agent generates or executes code, modifies files, writes records, or changes system state."

*Draft 4:* "The agent generates or executes code, or can alter **production state** — a system of record, deployed configuration, or anything a human or downstream system acts on without further review. Writes confined to a sandbox or staging area under deny-by-default production-write restrictions and human promotion do **not** make an agent Class 4; such an agent is classified by the remaining tests but **carries the Class 4 write controls** (sandboxing, production-write restrictions, qualified red-team review of the write path)."

## Change to the §4 decision logic

*Current second test:* "If it can execute code or alter system state directly, classify as Class 4."

*Draft 4:* "If it can execute code or alter production state directly, classify as Class 4. If its writes are confined to staging under the Class 4 write controls, continue to the next test and record 'Class 4 write controls carried' in the AIR."

## Consequential edits

- §5.5 agent identity record: add a field "Class 4 write controls carried: yes / no" so the carried controls are visible without the class.
- §6 phase tracks: the Class 4 track's sandboxing and production-write restrictions apply to any agent that carries the controls, whatever its class.
- Provenance paragraph: unchanged — "one that writes to a production system of record is a Class 4 agent" already states the rule.

## Why

The framework's own gloss and its Class 4 minimum controls (production-write restrictions, deny-by-default production writes) are about production state; the definition said "modifies files." Read literally it made every drafting and coding agent Class 4, which collapsed the Standard's proportionality rule (Class 4 ⇒ T2 ⇒ Full) and contradicted the Harness Specification's HRN-04 profile for file-editing agents. The qualifier keeps Class 4 meaning "can change what people rely on" and keeps the controls where the risk is.

## Effect on the Standard and the worked examples

Standard §9.4 "Class 4 always fires T2" stays true without contradiction. The Assembler is Class 1 with Class 4 write controls carried; T2 No; its form returns to the T7 decision. PCE stays Class 3. Standard O8 closes.
