---
name: fix-pipeline
description: >-
  Automated staged development pipeline that fixes all open issues listed in
  ISSUES.md end-to-end with verification after each stage. Activate when the
  user says "run fix-pipeline", "/fix-pipeline", "run the pipeline", or "fix all
  issues".
---

# Ajora Automated Fix Pipeline (`fix-pipeline`)

Executes every unchecked (`- [ ]`) issue in `ISSUES.md` across 4 dependency-ordered stages without requiring manual step-by-step instructions from the user.

## How to Execute

1. Read `ISSUES.md` at the repository root to see which items are still `- [ ]`.
2. If all items are already `- [x]`, run `node backend/tests/razorpay.test.js` (and any other tests in `backend/tests/`), report that all stages are complete, and stop.
3. Otherwise, run the orchestrated multi-stage workflow via the `run_workflow` tool:
   ```
   run_workflow(
     ScriptPath="c:/Users/ASUS/New folder/Ankit personal/ajora-collection/.agents/skills/fix-pipeline/pipeline.py",
     Description="Execute Ajora 4-stage issue resolution & verification pipeline"
   )
   ```
4. Wait for `run_workflow` to finish (do not poll; the system notifies you automatically).
5. Once complete, run a final `git status -s` and `node` test suite check, then give the user a concise summary of fixed items and test results.

## Fallback (Single-Agent Sequential Mode)

If `python3` is unavailable on `PATH` for `run_workflow`, execute Stages 1 → 2 → 3 → 4 directly in order yourself:
- Follow `AGENTS.md` (Ponytail: smallest complete change, zero unnecessary dependencies).
- After each stage: run `node --check` on every touched `.js` file, run `backend/tests/*.test.js`, and mark completed items `- [x]` in `ISSUES.md`.

