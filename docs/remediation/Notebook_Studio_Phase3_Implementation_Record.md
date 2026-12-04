# Notebook Studio — Phase 3 implementation record

Status: **P3-A implemented; independent QA/QC and auditor decision pending.** This record is
append-only per batch. The binding specification is
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` (committed as `b3a6d79` on `wp/phase1`).

Baseline for P3-A: `9b1e28c` (Phase 2 complete, Gate G2 declared). Governing plan:
`notebook_studio_remediation_plan.md` §6 and Gate G3. This record does not modify the plan.

## 1. Batch P3-A — per-cell identity and run generations (N06)

### 1.1 Scope

Plan §6 bullet 1: introduce per-cell run generations and stable notebook/cell identity checks;
prevent old results from overwriting newer output after edits, switches, rerenders or deletes.
The handoff §4 design is implemented as specified; no P3-B..P3-F behavior is claimed here.

### 1.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `createCell` | Adds transient `__runGen`, `__runState`, `__runNotebookId`, `__runSource`. `toPersistedCell` still copies an allowlist, so none of these fields reach storage or exports. |
| `promptTextFor` | New helper deriving `[*]` / `[!]` / `[n]` / `[ ]` from transient state, so a rerender cannot resurrect an old count over a running/failed cell. |
| `createOutputContext` | Optional `isLive` ownership predicate. Blocks are still collected, but a run that no longer owns the cell cannot paint into it. Exposes `outputEl` so `commitRun` can distinguish a real rerender from the normal case. |
| `runCell` | Allocates a monotonic per-cell generation, records notebook/source, sets durable running state, captures the outcome instead of writing unconditionally, and returns `{ ok, stale, reason, error }`. |
| `commitRun` | New commit gate: drops superseded, view-changed (notebook/instance/cell membership) and edited-source completions; increments the global counter only for a committed current success; writes failure as durable `[!]`; replays blocks into the live output element after a mid-run rerender; saves/refreshes the inspector only for a committed current run. |
| `renderCells` | Explicit teardown of the previous render (CodeMirror `off('change')` + wrapper removal) before clearing; durable running/failed prompt and button state; no stale time badge while running; restores `outputModel` only when the cell is not running. |
| Cell Clear Output | Invalidates any in-flight run (`__runGen++`, state null), clears output/count/badge/running class; the global counter is unchanged. |
| Clear All Outputs | Same invalidation for every cell in the active notebook. |

No change to output formatting, Markdown sanitization, HTML/CSS preview builders, exports, storage
keys/schema, Studio Bus, or the single P2-B JS runner frame.

### 1.3 Behavior and compatibility notes

- A run that is re-run, edited, switched away from, deleted or cleared is stale. It writes no
  output, prompt, count, error-log entry, save or inspector refresh. If the live cell is still the
  same instance (the edit case), output painted before ownership was lost is cleared at settle time.
- `[*]` and `[!]` now survive a rerender; a failed cell no longer displays its previous `[n]`.
- The global execution counter advances only for a committed current success. A discarded run
  consumes no count; per-cell Run ignores `runCell`'s return value, while run-all will consume it in
  P3-C.
- A structural rerender during a run keeps the run alive and replays the committed blocks into the
  new output element (the cell object and source are unchanged).
- Clear Output/All invalidates in-flight runs instead of letting them repopulate cleared cells.
- `lastExecutionTime` remains a transient legacy field; Clear still clears the visible badge without
  rewriting that field.

#### 1.3.1 Pre-QA regression found by the required P2-A/P2-B matrix (fixed)

The first post-change regression run (P2-B 62/66, P2-A 62/82, full 386/410) failed every row that
asserts a **live HTML preview iframe** (`.html-preview-frame` count 0; output showed the restore
placeholder text "HTML preview not restored"). Root cause: `commitRun`'s rerender detection compared
`currentInst.outputEl !== ctx.outputEl`, but `createOutputContext` did not expose `outputEl`, so the
comparison was always true and every committed run replayed its blocks through
`renderOutputBlocks(..., false)` — where the `html` block type renders the not-restored placeholder.
All other block types ignore `live`, and the P3-A rows use JavaScript cells, so neither the new spec
nor the JS assertions could catch it.

Fix: expose the captured element as `ctx.outputEl` (one field on the internal context object); no
other behavior change. The replay now runs only when a structural rerender really replaced the
output host. The full evidence chain is re-run after the fix; the regression is recorded here rather
than hidden.

### 1.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3 baseline (`9b1e28c`) | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` | `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` | 192,430 | 4,872 | 4,873 |
| P3-A candidate | `2c130ab9264c6435bb6a6bbec12960d636d62e7e` | `EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285` | 199,845 | 5,024 | 5,025 |

The pre-P3 negative-control file was extracted byte-exactly from the baseline blob (verified with
`git hash-object --no-filters` = `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`, 187,558 UTF-8 bytes in
LF form, 4,872 LFs, no trailing newline) to `%TEMP%\opencode\notebook-studio-pre-p3.html`. Re-expanding
it to CRLF reproduces the baseline working-tree identity exactly (192,430 bytes / SHA-256
`A5CE0B98…`).

### 1.5 Tests added

`tests/phase3-determinism.spec.js` — S4-01..S4-06, seven rows (S4-04 split into delete and clear),
each on `file://` and loopback HTTP, Chromium and Firefox, fresh context, synthetic storage,
`trackErrors(...).expectNone()`. S4-01 uses a forced real click for the deliberate same-cell overlap
because the running button's pulse animation otherwise makes Playwright wait for stability; a second
barrier cell returns only after both sandbox executions finished, so the count assertion cannot
sample the gap between two pre-fix commits.

#### 1.5.1 Determinism of the mid-run interactions (stability pass)

The first stability attempt (`--repeat-each=5`) produced two Firefox failures where a counter read
`[2]` instead of `[1]`. Diagnosis: with an 800 ms slow cell, a switch/delete/clear issued under
parallel load could arrive *after* the run had legitimately completed, so the run correctly
committed, consumed `[1]`, and the follow-up run became `[2]`. The app was right; the fixture
assumed the interaction always beat the clock.

Fix (tests only, no assertion changed):

- S4-03/S4-04a/S4-04b/S4-06 use a **release-gated** cell (`GATED`): it stays pending until a
  follow-up cell sets `nbVars.__p3aRelease`, then records `nbVars.__p3aDone` and returns. The
  follow-up cell (`release(...)`) sets the flag, waits for `__p3aDone`, and only then returns, so
  the host processes the stale completion strictly before the follow-up result — deterministic
  ordering with no fixed sleeps and no counter change.
- S4-01/S4-02/S4-05, which must overlap a run with no follow-up, use a 4 s cell instead of 800 ms;
  the interaction is still issued immediately after the `[*]` poll, now with a wide margin inside
  the 120 s budget.

| Row | Assertion |
| --- | --- |
| S4-01 | Same-cell re-run: only the newest generation's `SLOW` / `Out: SLOW-RESULT` and `[1]`; an ordered barrier cell returns only after both executions and commits `[2]`. |
| S4-02 | Rerender mid-run via the between-cell adder: result lands once on the live cell, `[1]`. |
| S4-03 | Tab switch mid-run: pending run discarded; nbB's cell untouched; switching back shows `[ ]` and no output. |
| S4-04a | Delete the running cell: no output, and the next run gets `[1]` (no leaked count). |
| S4-04b | Clear Output mid-run: no repopulation; the ordered follow-up run gets `[1]`. |
| S4-05 | Edit mid-run: stale `OLD` discarded (`[ ]`), then the edited cell commits `NEW` / `[1]`. |
| S4-06 | Duplicate `dup` ids across notebooks: pending nbA run cannot write nbB or consume its count; nbB gets `[1]`, nbA later `[2]`. |

### 1.6 Evidence (P3-A)

| Check | Result |
| --- | --- |
| P3-A matrix, Chromium + Firefox, file + http | **28/28 passed** (14 Chromium, 14 Firefox) |
| Negative control, byte-exact pre-P3 app | **28/28 failed as required** (see §1.6.1) |
| P2-B regression (`phase2b-js-isolation`) | **66/66 passed** (33 Chromium, 33 Firefox) |
| P2-A regression (`phase2-security`, `phase2-qa-strengthening`) | **82/82 passed** (41 + 41) |
| Full committed matrix | **410/410 passed** on the final post-remediation spec (also 410/410 on the pre-remediation spec's third attempt). Earlier attempts: 401/410 (9 Firefox 60 s `waitForSelector` boot timeouts) and 400/410 (10 of the same class); no assertion failure in any attempt, and timeouts were never counted as passes. |
| Stability (`--repeat-each=5`, P3-A) | **140/140** on the final post-remediation run (70 Chromium + 70 Firefox); the pre-remediation spec also reached 140/140 on its clean rerun. Attempt 1: 124/140, all Firefox — 10 QA-P2A-04 60 s boot timeouts and 6 QA-P2B-03 font-CDN `expectNone` noise; zero assertion/counter failures. |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **410 tests in 7 files** |
| `node tests/check-inline-syntax.mjs` / spec parse / `git diff --check` | OK (inline script 156,663 chars; spec parse OK; diff check clean) |

#### 1.6.1 Negative control (required, §8 of the handoff)

Command: `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p3.html npx playwright test
tests/phase3-determinism.spec.js --project=chromium --project=firefox --reporter=list`.
The helper printed the override banner in every worker, confirming every row targeted the pre-P3
file (blob `df4aeb87…`, 187,558 LF bytes, extracted byte-exactly from `9b1e28c`).

Result (post-remediation spec): **28/28 failed** — all seven rows failed on both browsers and both
origins, with S4-01 failing 4/4 at `[1]` expected / `[2]` observed. The pre-remediation spec produced
**27/28**: Chromium `file://` S4-01 sampled the gap between the two pre-fix commits and false-passed
once (QA-P3A-01); the completion barrier in §1.9 removes that window. Exact classification per row
(identical across `file://`/HTTP and Chromium/Firefox):

| Row | Pre-fix failure | Observed symptom |
| --- | --- | --- |
| S4-01 | both generations commit | prompt `[2]`, duplicate output/count |
| S4-02 | result lost with the detached DOM | re-rendered prompt stays `[ ]`; 60 s prompt poll times out (no fixed sleep added) |
| S4-03 | stale run leaks a counter increment | nbB release run shows `[2]` instead of `[1]` |
| S4-04a | deleted run still consumes a count | remaining cell shows `[2]` instead of `[1]` |
| S4-04b | cleared run still consumes a count | follow-up cell shows `[2]` instead of `[1]` |
| S4-05 | stale result commits under edited source | prompt `[1]` with `OLD` output |
| S4-06 | duplicate id cross-write/count leak | nbB shows `[2]` instead of `[1]` |

Every row is therefore non-vacuous. The control run did not modify the app file (it is a read-only
copy in `%TEMP%`). After the S4-01 completion barrier (§1.9) the control was re-run against the same
byte-exact pre-P3 file: **28/28 failed** with the identical per-row classification (counter leaks
`[2]`, the edit case committing `[1]`, and the 60 s S4-02 prompt-poll timeout).

### 1.7 Residuals and limits (carried)

- P3-B (Pyodide serialization/stream attribution/inspector), P3-C (run-all policy/keyboard),
  P3-D (full lifecycle/retention measurement), P3-E (SQL scope/timeouts) and P3-F (static
  guards/docs package) remain unimplemented.
- Python stdout/stderr still uses one global sink; concurrent Python attribution is not claimed.
- Run-all still iterates the live array and reports unconditional success until P3-C.
- No execution timeout/cancellation yet; Python/SQL output remains unbounded.
- P3-F static-guard candidate: pin the live-HTML-preview commit path (the §1.3.1 regression) so a
  future change to the commit/replay logic cannot silently degrade previews to the restore
  placeholder. The P2-A/P2-B HTML rows are the current guard; P3-D/P3-F will re-measure preview
  iframe churn.
- WebKit, real Pyodide/matplotlib, real sql.js edges, native pickers and true CDN-outage behavior
  remain outside the verified matrix, as recorded for Phase 2.

### 1.8 Report authorship

The coder authored this record. Independent QA owns
`docs/audit/Notebook_Studio_Phase3_QAQC.md`; the independent auditor owns
`docs/audit/Notebook_Studio_Phase3_Auditor_Decision.md`. Neither report is created or edited here.

### 1.9 QA remediation (QA-P3A-01, QA-P3A-02, QA-P3A-03)

Independent QA (`docs/audit/Notebook_Studio_Phase3_QAQC.md`) reviewed `bdf1d13` and returned
**PASS WITH FINDINGS** with no application defect. This remediation is test/documentation only; the
app blob is unchanged (`2c130ab9…`).

- **QA-P3A-01 (Medium, test-side):** the pre-remediation S4-01 could false-pass the parallel
  negative control. Pre-fix the first generation commits `[1]` before the second commits `[2]`, and
  `waitPromptLeaveRunning` could return in that ~0.8 s window. QA observed 27/28 (Chromium `file://`
  S4-01 passed; a targeted repeat failed 6/6). Fix: S4-01 now seeds a second barrier cell
  (`TWO_RUNS_BARRIER`) that returns only after both sandbox executions have finished
  (`nbVars.__p3aRuns` reaches 2); its result is posted after both run results, so the host has
  processed both completions before the assertion reads the counter. The original assertions are
  unchanged; the barrier cell additionally asserts the next count (`[2]`). Post-fix: S4-01 4/4,
  matrix 28/28, control 28/28 failed.
- **QA-P3A-02 (Low, docs):** the baseline line count is corrected to 4,873 (4,872 CRLF pairs plus the
  unterminated final line); the LF-form size is 187,558 UTF-8 bytes, and re-expanding the blob to
  CRLF reproduces the recorded 192,430 bytes / SHA-256 `A5CE0B98…`. The pre-remediation 27/28
  control observation and the post-fix 28/28 are both recorded in §1.6.1.
- **QA-P3A-03 (Informational):** the stability figure is recorded as attempt-level: attempt 1
  124/140 (10 Firefox 60 s boot timeouts, 6 Firefox font-CDN `expectNone` noise, zero
  assertion/counter failures); attempt 2 (pre-remediation) and the final post-remediation run were
  both 140/140.

Post-remediation evidence (same app blob): S4-01 4/4; matrix 28/28; negative control 28/28 failed;
stability 140/140; full matrix 410/410; rollback 2/2; `--list` 410 tests in 7 files; inline syntax
156,663 chars; spec parse and `git diff --check` clean.

## 2. Batch P3-B — one serialized Pyodide queue, sink ownership, inspector sequence (N06/N07)

Status: **P3-B implemented; independent QA PASS; independent auditor APPROVED WITH FINDINGS
(`c5b3f51`, G3 not declared); the single actionable finding (AUD-P3B-01) is remediated and awaiting
focused re-verification.** Binding addendum: `docs/remediation/Notebook_Studio_Phase3_Handoff.md`
§13 (committed `2613749`). P3-A is approved by the independent auditor (`5b9e7a5`).

### 2.1 Scope

Plan §6 bullets 2 and 4: serialize every Pyodide operation so concurrent Python cannot misattribute
output, and so the inspector and micropip installer cannot race a running cell. No new runtime,
worker, dependency or persisted field. Rows S4-07…S4-11 are per the addendum; S4-12 is additive
installer coverage (same queue, matching the addendum's stated installer scope).

### 2.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `runPyodideExclusive` / `pyodideQueue` | One promise chain for every Pyodide operation. The next task is attached to both fulfilment and rejection, so a failed run/loader does not wedge the queue, while the caller still receives the rejection. |
| `executePython` | The whole sequence (`getPyodide`, optional matplotlib load + AGG bootstrap, user code, figure capture) is one queued task. The sink is assigned only after the loader resolves and is cleared in `finally`; serialization makes the single global sink unambiguous. |
| `updateVariableInspector` | Snapshot call is queued; a monotonic `inspectorSeq` is captured before any await and the render is skipped when a newer refresh started, the drawer closed, or the body is detached. |
| `installPyPackage` | `getPyodide` + `loadPackage('micropip')` + `pyimport` + `install` are one queued task, so installs cannot interleave with runs or snapshots. |

No change to `runCell`/`commitRun`, storage keys or `schemaVersion`, exports, Studio Bus, the P2-B
runner, output formatting, or the P3-A generation/identity guard.

### 2.3 Behavior notes

- A second Python run waits for the first; its output is not interleaved. The shared `__main__`
  namespace is therefore ordered (a later cell sees an earlier assignment once queued).
- Redirected stdout/stderr always belong to the task that owns the sink. The inspector and installer
  never assign a sink; with no active run their Python stdout is dropped.
- A loader failure rejects before the sink is assigned; the next run starts clean.
- Inspector refreshes are newest-wins; a late older snapshot cannot repaint the drawer, and closing
  the drawer discards pending renders.
- Side effects of code that already executed are not undone (shared `__main__`, sql.js, JS sandbox
  state) — the queue removes the concurrent sink/race class only (audit AUD-P3A-02).
- The P3-A identity policy for switch-away-and-back is unchanged (audit AUD-P3A-01; P3-D owns the
  switch-epoch/stress decision).

### 2.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3-B (P3-A approved) | `2c130ab9264c6435bb6a6bbec12960d636d62e7e` | `EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285` | 199,845 | 5,024 | 5,025 |
| P3-B candidate | `cbccf97a2c905f1416f4690f27a118935d64edd3` | `A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF` | 201,464 | 5,058 | 5,059 |

Negative-control app: the byte-exact P3-A file extracted from blob
`2c130ab9264c6435bb6a6bbec12960d636d62e7e` to `%TEMP%\opencode\notebook-studio-pre-p3b.html`
(`git hash-object --no-filters` verified; 194,821 UTF-8 bytes in LF form).

### 2.5 Tests added (`tests/phase3-b-pyodide-queue.spec.js`)

All rows: `file://` + loopback HTTP, Chromium + Firefox, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed test sleeps. They use the labeled
`installPyodideQueueDouble` + `pyQueueLog` helpers (existing `installPyodideDouble` unchanged),
which record ordered START/END markers and delay per code tag. The double is an API-boundary fixture
only; every row drives the real Run/Refresh/Install buttons and asserts real DOM output.

| Row | Assertion |
| --- | --- |
| S4-07 | Two overlapping Python runs serialize (`START A, END A, START B, END B`); each cell shows only its own stdout and `Out:`; prompts `[1]`, `[2]`. |
| S4-08 | A refresh during a slow run cannot write its marker into the run's output; the inspector still refreshes. |
| S4-09 | Shared-namespace ordering: the second cell sees the first cell's assignment (runs serialized) and prints `42`. |
| S4-10 | A failed first loader leaves no sink; the second run renders only its own output at `[1]` (regression lock; pre-green). |
| S4-11 | Only the newest inspector snapshot renders; the render log after the last completion is the barrier snapshot, never `OLDVAR` (MutationObserver + completion timestamps, no fixed sleep). |
| S4-12 | Additive: a package install queued during a run cannot interleave (`START A, END A, loadPackage, install`), the run output stays pure, and the install toast appears. |

### 2.6 Evidence (P3-B)

| Check | Result |
| --- | --- |
| P3-B matrix, Chromium + Firefox, file + http | **24/24 passed** (12 Chromium, 12 Firefox; 12 file, 12 http) |
| Negative control, byte-exact P3-A app | Attempt-level history: **19/5** once (pre-hardening S4-07 false pass when the 700 ms overlap was missed), **20/4** otherwise, and targeted S4-07 repeats 20/20 failed. After the 3 s overlap windows + click-timestamp assertions: **20 failed / 4 passed on two consecutive runs**, the only passes being S4-10 (documented regression lock). |
| P3-A regression | **28/28 passed** |
| P2-B regression | **66/66 passed** |
| P2-A regression | **82/82 passed** |
| Stability (`--repeat-each=5`, P3-B) | **120/120 passed** (60 per browser, 60 per origin) |
| Full committed matrix | **434/434 passed** at `--workers=4`. Two default-parallelism attempts in this environment hit a mass CodeMirror boot-timeout stall (96/434 and 103/434; no P3-B assertion failure, every affected row timed out before app boot); see §2.6.2. |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **434 tests in 8 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 158,284 chars; spec parse OK; diff check clean) |

#### 2.6.1 Test determinism hardening during the batch (no assertion weakened)

- S4-07: the first stability attempt was 119/120; one Firefox run timed out in `waitForRuns` with
  only one run logged, and a targeted 30-repeat run was clean. The row now waits for A's `[*]`
  before clicking B (settling the prompt layout) and asserts B left `[ ]` (registration proof), so a
  lost click fails immediately and clearly. The deliberate overlap is unchanged (A is delayed 3 s).
- S4-09: the second-run `[*]` observation could legitimately sample after B had already committed
  (`[2]`); it now asserts B left `[ ]`. The ordering/output/count assertions are unchanged.
- S4-08: added a completion-count guard (open + manual + post-commit auto = three snapshots), so a
  lost refresh click cannot make the "run output is pure" assertion vacuously true.
- S4-11: uses a MutationObserver render log plus snapshot completion timestamps to identify the
  causally final render (no fixed sleep), instead of relying on final text alone.
- QA-P3B-01 (Medium, test-side): the negative control was not a deterministic S4-07 falsifier —
  one Firefox HTTP control run false-passed because the second click missed the 700 ms overlap
  window (a 900 ms late-click probe reproduced sequential execution with exact outputs). S4-07/08/09/12
  now use 3 s first-run delays and record the click time, asserting it precedes the first run's
  `END`; a missed overlap fails instead of passing, and the fixed-app assertions are unchanged.
- QA-P3B-02 (Low, docs): the control figure is recorded as attempt-level (19/5 once, 20/4
  otherwise, targeted S4-07 20/20 failed).
- QA-P3B-03 (Low, test completeness): S4-11 asserts the exact rendered row set
  (`['BARRIERVAR']`) and that `OLDVAR`/`NEWVAR` never appear in any render, so the
  `inspectorSeq` guard is exercised (a queue-only implementation would still render them
  transiently). QA-P3B-04 (docs): the first remediation landed the exact-row assertion on
  S4-08 by mistake; it is now on S4-11 (S4-08 keeps its own equivalent assertion).
  QA-P3B-05 (test sensitivity): the never-rendered assertions close the queue-only-mutant gap.

#### 2.6.2 Non-vacuity probes (P3-B)

- Removing the `inspectorSeq` guard from a temporary app copy (`NB_APP_PATH`, repo blob untouched)
  makes S4-11 fail 2/2 at the "OLDVAR/NEWVAR never rendered" assertions: the queue alone would
  render the older snapshots transiently. The repo app blob stayed `cbccf97a…`.
- QA independently added a duplicate-row mutant and observed S4-08 fail 4/4 on its exact-row
  assertion (the same assertion is now on S4-11 as well).
- Two default-parallelism full-matrix attempts in this environment hit a mass CodeMirror
  boot-timeout stall (103/434 and 96/434; every affected row timed out before app boot, no P3-B
  assertion failure). A health check (S4-11 2/2) passed immediately after; the matrix then passed
  **434/434 at `--workers=4`** (6.5 min). Timeouts are never counted as passes; the reduced-worker
  run is recorded as the clean committed-matrix figure.

### 2.7 Residuals and limits (P3-B)

- Python cannot be cancelled or hard-timed-out; a hung run blocks the queue behind it (P3-E).
- A queued install can wait behind a long run; the button stays disabled (no cancellation).
- Code that already executed keeps its side effects in the shared `__main__`/sql.js/JS sandbox
  (AUD-P3A-02); the queue only removes the concurrent sink/race class.
- Real Pyodide, matplotlib and micropip are not downloaded anywhere in this batch; rows use the
  labeled double. Real-runtime behavior remains outside the verified matrix.
- P3-A's identity-based switch-back policy is unchanged (AUD-P3A-01); P3-D owns the stress/epoch
  decision.

### 2.8 Independent decisions and AUD-P3B-01 remediation

- Independent QA (`docs/audit/Notebook_Studio_Phase3B_QAQC.md`) reached **PASS** after three
  rounds; QA-P3B-01…05 are closed (the last round independently reproduced the no-seq-guard and
  duplicate-row mutants).
- Independent auditor (`docs/audit/Notebook_Studio_Phase3B_Auditor_Decision.md`, `c5b3f51`):
  **P3-B APPROVED WITH FINDINGS; Gate G3 not declared.** Independently reproduced: P3-B 24/24;
  control 20/4 on two runs; P3-A 28/28; P2-B 66/66; P2-A 82/82; full 434/434 (4 workers);
  stability 120/120; rollback 2/2; list 434/8; inline 158,284; de-queued mutant fails S4-07/S4-12
  8/8; no-seq-guard mutant fails S4-11 4/4; duplicate-row mutant fails S4-11 4/4.
- **AUD-P3B-01 (Low, test-side):** S4-08's click barrier only required the click before the run's
  `END`, while the manual snapshot emits its marker 200 ms after the click; a click in the final
  200 ms could satisfy the barrier but miss the pre-fix sink window. Fix: the barrier now requires
  `refreshAt + 250 < endRun.t`, so the marker emission would fall inside the run window on the
  pre-P3-B app. Post-remediation evidence: S4-08 **4/4**; matrix **24/24**; control **20 failed /
  4 passed**; stability **120/120**; full matrix **434/434** at `--workers=4`.
- **AUD-P3B-02/03 (Informational):** the labeled double does not exercise real
  Pyodide/matplotlib/micropip, and there is no cancellation/timeout (a hung task blocks the queue).
  These are declared non-coverage/residuals (§2.7; P3-E owns timeouts), not P3-B defects.

## 3. Batch P3-C — run-all snapshot, truthful failure/cancel policy, Shift+F5 (N06/N07)

Status: **P3-C implemented; independent QA PASS WITH FINDINGS; QA-P3C-01/02/03 remediation in
progress; auditor decision pending.** Binding addendum:
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` §14 (committed `3403f82`). P3-A and P3-B are
approved by the independent auditor (`5b9e7a5`, `af70cd3`); Gate G3 remains undeclared.

### 3.1 Scope

Plan §6 bullet 3: run-all must use a fixed snapshot, continue-on-failure with a truthful summary,
stop when the notebook changes or the user cancels between cells, honour the advertised `Shift+F5`,
and count JSON/YAML/Markdown parse/sanitize failures instead of swallowing them. Rows S4-13…S4-19
(S4-12 is the additive P3-B installer row).

### 3.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `runAllCells` / `runAllState` | Captures `notebookId` and `nb.cells.slice()`; iterates the snapshot only. A deleted/vanished cell is counted `skipped`; a live instance mismatch is skipped; a stale `runCell` outcome is skipped; a notebook switch sets `stopped='notebook-changed'` and breaks; failures continue the batch. Re-entrancy-guarded. |
| Summary toasts | Exact truthful strings: `All T cells executed!`, `F of T cells failed`, `Run all cancelled after C of T cells`, `Run all stopped: notebook changed`, `C of T cells executed (S skipped)`. |
| Stop control / `Shift+F5` | While active, `#btnRunAll` becomes `Stop` (title "Stop after the current cell") and sets `cancelled`; the document `keydown` handler cancels on `Shift+F5` only while a batch is active and calls `preventDefault`. The button label/title are restored in `finally`. |
| `executeJson` / `executeYaml` / `executeMarkdown` | Keep their rendered error block/raw source, then throw an error marked `__rendered = true` instead of swallowing it. The executors no longer log; `commitRun` logs exactly once. |
| `commitRun` failure branch | Appends the thrown message only when `__rendered` is not true (no duplicate line); still sets `[!]`, the time badge and the output model. |

No change to the P3-A generation guard, the P3-B Pyodide queue, storage keys/`schemaVersion`,
exports, Studio Bus, the P2-B runner, or successful-cell output formatting.

### 3.3 Behavior notes

- Run-all is snapshot-based: cells inserted during a batch are not visited; cells deleted before
  their turn are skipped and reported; a switch stops before the next cell rather than no-oping.
- Failure truth: a throwing cell continues the batch and is counted; the summary never says all
  cells executed unless every snapshot cell completed successfully.
- Invalid JSON/YAML and fail-closed Markdown now show `[!]` for a per-cell Run as well (previously a
  numeric count with a swallowed error). The **cell-output** error text is unchanged and is rendered
  once; the Error Log has exactly one entry per failure, now carrying the executor prefix (e.g.
  `JSON Parse Error: …`) and the `MARKDOWN` source case (AUD-P3C-02 — the log text, not the cell
  output, changed).
- `Shift+F5` cancels between cells; it does nothing when no batch is active. The command-palette
  "Run All Cells" action clicks the same button, so it also acts as Stop while a batch is active.
- No mid-cell cancellation or timeout is claimed (P3-E).

### 3.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3-C (P3-B approved) | `cbccf97a2c905f1416f4690f27a118935d64edd3` | `A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF` | 201,464 | 5,058 | 5,059 |
| P3-C candidate | `1ac6fd30a37f003dc9231433c1147ec84534436d` | `5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8` | 205,218 | 5,152 | 5,153 |

Negative-control app: the byte-exact P3-B file extracted from blob `cbccf97a…` to
`%TEMP%\opencode\notebook-studio-pre-p3c.html` (`git hash-object --no-filters` verified; 196,406
UTF-8 bytes in LF form).

### 3.5 Tests added (`tests/phase3-c-run-all.spec.js`)

All rows: `file://` + loopback HTTP, Chromium + Firefox, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed test sleeps. Slow cells use a 2 s
`setTimeout`; interactions are locator/poll based. S4-18 removes the CDN `DOMPurify` global in the
page (labeled API-boundary manipulation) to exercise the Markdown fail-closed path.

| Row | Assertion |
| --- | --- |
| S4-13 | Three cells run in order; prompts `[1],[2],[3]`; outputs exact; toast `All 3 cells executed!`. |
| S4-14 | A failing middle cell continues the batch; prompts `[1],[!],[2]`; toast `1 of 3 cells failed`. |
| S4-15 | Deleting a pending cell skips it without shifting the batch; toast `2 of 3 cells executed (1 skipped)`; the remaining cells run. |
| S4-16 | Switching notebooks stops the batch; nbB untouched; toast `Run all stopped: notebook changed`; nbA's pending cell never runs. |
| S4-17 | The Stop control cancels after the current cell; the next cell never runs; toast `Run all cancelled after 1 of 2 cells`. |
| S4-18 | Invalid JSON/YAML and fail-closed Markdown are `[!]` and counted; toast `3 of 5 cells failed`; a later cell still runs. |
| S4-19 | `Shift+F5` cancels an active batch; the next cell never runs; toast `Run all cancelled after 1 of 2 cells`. |

### 3.6 Evidence (P3-C)

| Check | Result |
| --- | --- |
| P3-C matrix, Chromium + Firefox, file + http | **28/28 passed** (14 Chromium, 14 Firefox; 14 file, 14 http) |
| Negative control, byte-exact P3-B app | **28/28 failed** (S4-13 also fails because the legacy success toast lacks the count; no pre-green rows) |
| P3-A regression | **28/28 passed** |
| P3-B regression | **24/24 passed** |
| P2-B regression | **66/66 passed** |
| P2-A regression | **82/82 passed** |
| Stability (`--repeat-each=5`, P3-C) | **140/140 passed** on the clean rerun (attempt 1: 139/140, one Firefox `page.goto` 60 s boot timeout under concurrent agent load) |
| Full committed matrix | **462/462 passed** at `--workers=4` (attempt 3). Attempt 1: 461/462, one Playwright download-artifact `ENOENT` in Phase 1; attempt 2: 460/462, two Phase 1 persistence timing flakes (N1-18/N1-37) while QA/auditor browser suites ran concurrently — both pass in isolation and in the quiet rerun. No P3-C failure in any attempt. |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **462 tests in 9 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 162,038 chars; spec parse OK; diff check clean) |

### 3.7 Residuals and limits (P3-C)

- No mid-cell cancellation or timeout; a hung cell stops the batch until it resolves (P3-E).
- The summary strings are new user-visible wording (documented in §3.3); the legacy
  `All cells executed!` string is gone.
- S4-18's Markdown arm manipulates the CDN global; real sanitizer behavior is covered by P2-A's
  doubles, not re-fetched here.
- Run-all does not persist its state or survive a reload; no per-notebook policy is claimed.
- G3 still requires P3-D retention/50-cycle evidence, P3-E SQL/timeouts, and P3-F static guards.

### 3.8 QA remediation (QA-P3C-01, QA-P3C-02, QA-P3C-03)

Independent QA (`docs/audit/Notebook_Studio_Phase3C_QAQC.md`) reviewed `97d8753` and returned
**PASS WITH FINDINGS**; there was no application defect. Remediation is test/documentation only; the
app blob is unchanged (`1ac6fd30…`).

- **QA-P3C-01 (Low, test completeness):** S4-18 used `toContain` only, so a mutant that appends the
  error a second time still passed. S4-18 now asserts exactly one `.output-line.output-error` per
  failing JSON/YAML/Markdown cell (in addition to the message text), which fails the duplicate-append
  mutant.
- **QA-P3C-02 (Low, environment/evidence):** intermittent CDN socket errors
  (`ERR_SOCKET_NOT_CONNECTED`/`ERR_CONNECTION_CLOSED`) caused 27/28 attempts while all behavioral
  assertions passed; clean reruns and the full matrix were green. The evidence is recorded
  attempt-level; timeouts/socket noise are never counted as passes.
- **QA-P3C-03 (Informational, test completeness):** S4-17 now asserts the Stop label/title while
  active and the restored `Run All` label/title after the summary; S4-19 dispatches synthetic
  `Shift+F5` keydowns and asserts `defaultPrevented === true` while a batch is active and `false`
  when idle (the idle handler must not consume the shortcut), plus unchanged prompts.
- **AUD-P3C-01 (Low, test completeness):** S4-18 now asserts the Error Log count increases by
  exactly 3 (one per failing cell); a mutant that re-adds an executor `logError` (double logging) is
  caught by the count. Post-fix the double-log mutant fails S4-18 4/4 (`Expected 3 / Received 4`;
  `logError` coalesces the duplicate but the count still exposes it).
- **AUD-P3C-02 (Informational, docs):** §3.3 now states precisely that the **cell-output** error
  text is unchanged while the Error Log entries now carry the executor prefix and the `MARKDOWN`
  source case.

Post-remediation evidence (same app blob `1ac6fd30…`): matrix **28/28**; control **28/28 failed**;
duplicate-append mutant fails S4-18 **4/4** (`Expected 1 / Received 2`); double-log mutant fails
S4-18 **4/4** (`Expected 3 / Received 4`); idle-guard-removed mutant fails S4-19 **4/4**
(`defaultPrevented` expected `false` / received `true`); stability **140/140**;
full matrix **462/462** at `--workers=4`; rollback **2/2**; `--list` **462 in 9 files**; inline
syntax **162,038 chars**; spec parse and `git diff --check` clean.

## 4. Batch P3-D — teardown and 50-cycle retention (N18/N19)

Status: **P3-D implemented; independent QA/QC and auditor decision pending.** Binding addendum:
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` §15 (committed `9d6b6ec`). P3-A/B/C are
approved by the independent auditor (`5b9e7a5`, `af70cd3`, `188075b`); Gate G3 remains undeclared.

### 4.1 Scope

Plan §6 bullet 5: dispose CodeMirror instances fully, tear down preview documents, measure 50 render
cycles for retained editors/listeners/iframes, keep exactly one JS runner frame and one
BroadcastChannel, and honour Markdown editing visibility across rerenders. Rows S4-20…S4-25
(S4-13…S4-19 are P3-C).

### 4.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `disposeCellInstance` | New single disposal path: `off('change')`, wrapper removal, `disposeOutput`, and all instance refs nulled. `renderCells` uses it for every instance before clearing the map. (CodeMirror 5 has no usable `toTextArea`/`destroy` for div-created editors; the effective teardown is handler detach + wrapper removal + reference nulling.) |
| `disposeOutput` | New helper: blanks every preview `iframe.srcdoc` (so pending frame work stops) and clears the output host. Used on run start, per-cell Clear Output, Clear All, and instance disposal. |
| Markdown visibility | `executeMarkdown` sets `isEditingMd = false` on a successful render; the rendered view's dblclick sets it `true`; `renderCells` hides `.cell-editor-wrap` for a restored Markdown output when `isEditingMd !== true`. Transient only. |

No change to the P3-A guard, P3-B queue, P3-C run-all policy, storage/schema/exports/Studio Bus, the
single runner frame/BroadcastChannel, or successful output formatting.

### 4.3 Behavior notes

- A rerender no longer retains the previous CodeMirror instances: their change handler is detached,
  the wrapper is removed and every reference is nulled, so their handlers cannot fire for removed
  cells and the instances are collectable. (Reference nulling is code-reviewed, not directly
  observable; the tests measure wrapper connectivity, detached-editor handler counts, the global
  listener balance and the DOM editor/frame counts.)
- Preview iframes are blanked before removal; a 50-cycle HTML run/clear loop keeps at most one frame
  and none after clear.
- The runner iframe and Studio Bus BroadcastChannel remain process-lifetime; they are measured at
  exactly one each across cycles and tab switches, not recreated.
- A successfully rendered Markdown cell keeps its editor hidden through structural rerenders; a
  double-click reveals it and further rerenders keep it visible until the next successful run.
- Disposal happens before the new render; an in-flight run is discarded by the P3-A generation guard,
  not by teardown.

### 4.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3-D (P3-C approved) | `1ac6fd30a37f003dc9231433c1147ec84534436d` | `5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8` | 205,218 | 5,152 | 5,153 |
| P3-D implementation (pre-QA) | `fb6a3610690c3a1a384378d1e52066f524542676` | `2D1D95DEEF3F81286B0F979178AAA4BEE6F04C49663C3172A60B6D307D437637` | 206,797 | 5,193 | 5,194 |
| P3-D approved (auditor-reviewed) | `43b84e3a53026fa7c7b598312a590eae3b2038a0` | `7203EFD123E64E9E0C2B47DE994EF5244ED63B4C6D9AEA86DCC6C3D7510909D1` | 206,967 | 5,195 | 5,196 |
| Branch final (P3-E + empty-source fix; see §5.4/§6) | `511778be5308db66320b0b2dc98784a6daf71412` | `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6` | 210,242 | 5,270 | 5,271 |

Negative-control app: the byte-exact P3-C file extracted from blob `1ac6fd30…` to
`%TEMP%\opencode\notebook-studio-pre-p3d.html` (`git hash-object --no-filters` verified).

### 4.5 Tests added (`tests/phase3-d-retention.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed test sleeps. Harness instrumentation
only: init-script listener/BroadcastChannel counters, a pre-boot CodeMirror constructor/`on`/`off`
hook, and DOM frame counts. 50 cycles are real UI operations (adder, action buttons, tabs).

| Row | Assertion |
| --- | --- |
| S4-20 | 50 add/delete cycles: one cell, one `.CodeMirror`, only the live wrapper connected, no change handler on a detached editor, global listener growth ≤ 2. |
| S4-21 | 50 HTML run/clear cycles: at most one preview frame while rendered, zero after clear, zero at the end. |
| S4-22 | 50 delete/add cycles: global window/document/body listener net growth ≤ 2; editor DOM count equals cell count; connected wrappers equal cell count; no detached-editor handler. |
| S4-23 | 50 tab switches plus add/delete cycles: exactly one runner frame and one BroadcastChannel. |
| S4-24 | Deleting a cell disconnects the old editors' wrappers and detaches their change handlers; one live editor remains and the remaining cell still accepts edits. |
| S4-25 | Markdown editor hidden after render and after rerenders; dblclick shows it; another rerender keeps it shown; a re-run hides it. |
| S4-25b | A failed Markdown output (no rendered view) keeps the editor visible across a rerender (AUD-P3D-01). |
| S4-25c | An empty Markdown source (empty rendered view) keeps the editor visible across a rerender (AUD-P3D-01 residual). |

### 4.6 Evidence (P3-D)

| Check | Result |
| --- | --- |
| P3-D matrix, Chromium + Firefox, file + http | **32/32 passed** (16 Chromium, 16 Firefox; 16 file, 16 http) |
| Negative control, byte-exact P3-C app | **4 failed / 28 passed** — S4-25 fails on every combo; S4-25b/S4-25c are pre-green (the P3-C app never hides the editor); S4-20/21/22/23/24 are pre-green bounds/locks |
| P3-A regression | **28/28 passed** |
| P3-B regression | **24/24 passed** |
| P3-C regression | **28/28 passed** |
| P2-B regression | **66/66 passed** |
| P2-A regression | **82/82 passed** |
| Stability (`--repeat-each=5`, P3-D) | **160/160 passed** |
| Full committed matrix | **514/514 passed** at `--workers=4` |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **514 tests in 11 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 167,058 chars; spec parse OK; diff check clean) |

### 4.7 Residuals and limits (P3-D)

- Retention is measured by live instance/listener/frame counts, not by heap snapshots or GC proof.
- The explicit wrapper-removal line is defensive: `renderCells` also clears the container, which
  disconnects every wrapper, so a mutant removing only that line survives; reference nulling is
  code-reviewed and not directly observable.
- S4-20/S4-21/S4-22/S4-23/S4-24 are bounds/locks (P3-A already detached handlers/removed
  wrappers and the iframe/frame/channel invariants hold); S4-25 (Markdown visibility) is the
  observable discriminator over the pre-P3-D app.
- No granular/diff render was added (not required for the bound).
- WebKit, real Pyodide/matplotlib and real sql.js remain outside the matrix.
- G3 still requires P3-E (SQL/timeouts) and P3-F (static guards/docs).

### 4.8 QA remediation (QA-P3D-01..05)

Independent QA (`docs/audit/Notebook_Studio_Phase3D_QAQC.md`) reviewed `51065de` and returned
**PASS WITH FINDINGS**; there was no application defect. Remediation is test/documentation only.

- **QA-P3D-01 (Low, test validity):** the `toTextArea` counter was harness-created — CodeMirror 5 has
  no usable `toTextArea` for div-created editors, so the call was a caught TypeError and a mutant
  removing it was behaviorally identical yet failed 8 rows. Fix: removed the call from the app and
  the counter from the harness. The harness now wraps the CodeMirror constructor and `on/off`
  change handlers, and the rows assert wrapper connectivity plus stale-handler counts. The negative
  control is corrected to **4 failed / 20 passed** (S4-25 only; the other rows are bounds that P3-A's
  seed already satisfies). The pre-remediation P3-D build (blob `fb6a3610…`, the version QA reviewed)
  included that call; the candidate at that QA pass was `408e1113…` (the later P3-D fixes produced
  `43b84e3a…`, and the branch final after P3-E is `511778be…`).
- **QA-P3D-02 (Low, test completeness):** S4-24 now asserts the deleted editors' wrappers are
  disconnected and their change handlers detached (via the tracker), not a disposal-call count.
- **QA-P3D-03 (Low, evidence limits):** the 50-cycle retention result is DOM/wrapper/handler/global
  listener accounting, not heap/GC proof; reference nulling is code-reviewed and not directly
  observable. Mutants removing `off('change')` are caught by S4-20/S4-22/S4-24 (150/150/2
  stale handlers); removing the Markdown hide is caught by S4-25; making `disposeOutput` a no-op is
  caught (S4-21). Removing only the explicit wrapper-removal line **survives** because
  `renderCells` clears the container, which disconnects every wrapper — that line is defensive and
  the container clear is the effective removal (documented residual). Removing only the reference
  nulling is likewise not observable.
- **QA-P3D-04/05 (Informational):** the helper's 120 ms tab settle is pre-existing; the
  stale-completion clear path has no frame to tear down; listener instrumentation is global-only.
  No action beyond documentation.

Post-remediation evidence (final app blob `408e1113…`): matrix **24/24**; control **4 failed / 20
passed** (S4-25 only); stability **120/120**; full matrix **486/486** at `--workers=4`; rollback
**2/2**; `--list` **486 in 10 files**; inline syntax **163,523 chars**; spec/helpers parse and
`git diff --check` clean. Mutants: removing `off('change')` is caught by S4-20/S4-22/S4-24
(150/150/2 stale handlers); removing the Markdown hide is caught (S4-25); making `disposeOutput` a
no-op is caught (S4-21). Removing the explicit wrapper-removal line **survives** because
`renderCells` clears the container, which disconnects every wrapper — that line is defensive and the
container clear is the effective removal (documented residual). Removing only the reference nulling
is likewise not observable.

### 4.9 Auditor remediation (AUD-P3D-01, AUD-P3D-02)

The independent auditor (`docs/audit/Notebook_Studio_Phase3D_Auditor_Decision.md`, `343d04c`)
approved P3-D with two findings.

- **AUD-P3D-01 (Low, application edge):** the Markdown-hide condition fired for any `outputModel`,
  including a failed/empty output that has no `.markdown-rendered-view` (or an empty view), leaving
  the cell with no visible editor. Fix: hide the editor only when the output model contains a
  `markdown` block **and the source is non-empty**; S4-25b covers the failed path and S4-25c the
  empty-source path; the over-broad-hide mutant fails S4-25b **4/4** and the no-source-gate mutant
  fails S4-25c **4/4**.
- **AUD-P3D-02 (Informational, docs):** corrected the G3-21/S4-20/S4-24 wording in the handoff,
  record §4.5/§4.7 and the spec header; the historical cycle-log P3-D entry's
  `toTextArea`/post-boot wording is superseded by the QA-remediation entry.

Post-auditor-remediation evidence (final app blob `511778be…`, which includes the empty-source
residual fix; the auditor-reviewed build was `43b84e3a…`, earlier `408e1113…`/`fb6a3610…`): matrix
**32/32**; control **4 failed / 28 passed** (S4-25 only; S4-25b/25c pre-green); stability **160/160**;
full matrix **514/514** at `--workers=4`; rollback **2/2**; `--list` **514 in 11 files**; inline
syntax **167,058 chars**; spec parse and `git diff --check` clean.

## 5. Batch P3-E — SQL scope/reset/row cap, runtime timeouts, documented limits (N19)

Status: **P3-E implemented; independent QA PASS WITH FINDINGS (informational); auditor decision
pending.** Binding addendum: `docs/remediation/Notebook_Studio_Phase3_Handoff.md` §16 (committed
`5d98caa`). P3-A/B/C are approved; P3-D is approved with findings (`343d04c`) with its remediation
committed (`7bbcf12`) and awaiting the auditor amendment. Gate G3 remains undeclared.

### 5.1 Scope

Plan §6 bullets 6 and 7: document the app-wide sql.js scope, add a reset command and a render row
cap; bound the JS pending-run and Pyodide loader waits; document what cannot be cancelled. Rows
S4-26…S4-30 (S4-20…S4-25b are P3-D).

### 5.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `SQL_ROW_LIMIT` / `executeSql` | Each result renders at most 500 rows; when truncated, append `… N more rows not shown (limit 500)`; the query still executes fully (`db.exec` stays synchronous). |
| `resetSqlDatabase` + palette | Closes the shared DB (`close()`), nulls `sqlJsDb`/`sqlJsInitPromise`, toasts `SQL database reset`; added as the **Reset SQL Database** command in the Run category. |
| `JS_RUN_TIMEOUT_MS` / `runInJsSandbox` / `markJsRunnerDead(reason)` | Host timer per run (10 s). On timeout: remove the pending entry, reject with `JavaScript execution timed out; reload the page`, and mark the realm dead so later runs get `JavaScript sandbox was terminated; reload the page` until reload. The single frame is not recreated. |
| `PYODIDE_LOAD_TIMEOUT_MS` / `getPyodide` | Loader wait bounded at 30 s; on timeout hide the banner, record the timeout once in the Python log (the failed run adds its normal cell error entry), clear `pyodideLoadingPromise` (retry possible), reject with `Pyodide load timed out; reload the page`. A late load success may still set the instance. |

No new persisted field, storage key, schema, export, Studio Bus, worker, dependency or test hook.
P3-A/B/C/D semantics and successful output formatting are unchanged; the SQL cap only truncates
rendered rows with a note.

### 5.3 Behavior notes

- SQL is one app-wide database shared by every notebook/cell; schema persists until reload or the
  palette reset. `db.exec` is synchronous and cannot be interrupted; only rendering is capped.
- A never-settling JS run no longer stays `[*]` forever: it fails with a timeout and the sandbox is
  marked dead fail-closed. A **synchronous** infinite loop blocks the shared renderer thread, so the
  timer cannot fire — documented as a limit (a worker would be required).
- A hanging Pyodide loader fails after 30 s and the next run can retry cleanly (no sink is assigned
  by the loader). A late loader success may make a subsequent run work.
- A pending Python cell is not cancellable: it keeps `[*]` and blocks later Pyodide work through the
  P3-B queue, but JS cells still run; reload clears the transient state. No hard Python/SQL timeout
  is claimed.

### 5.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3-E (P3-D approved) | `43b84e3a53026fa7c7b598312a590eae3b2038a0` | `7203EFD123E64E9E0C2B47DE994EF5244ED63B4C6D9AEA86DCC6C3D7510909D1` | 206,967 | 5,195 | 5,196 |
| P3-E candidate (committed) | `e65a6cc6b22c76dbf66ed1653b799cf4a6688202` | `11340BA739B8DA9D43A7A6878EE699EBDE65AA848DF5775AFE046F1AFA35C3F3` | 210,152 | 5,269 | 5,270 |
| Final candidate (P3-E + P3-D empty-source fix) | `511778be5308db66320b0b2dc98784a6daf71412` | `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6` | 210,242 | 5,270 | 5,271 |

Negative-control app: the byte-exact P3-D file extracted from blob `43b84e3a…` to
`%TEMP%\opencode\notebook-studio-pre-p3e.html` (`git hash-object --no-filters` verified).

### 5.5 Tests added (`tests/phase3-e-runtime-limits.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`. SQL uses the labeled sql.js double extended with
`scope`/`rows` and `close()` (backward compatible); the Pyodide double gained `hangFirstLoad`/`hang`.
Timeout rows use Playwright's page clock to fast-forward host timers (no 30 s waits, no fixed
sleeps).

| Row | Assertion |
| --- | --- |
| S4-26 | nbB sees nbA's table (app-wide scope); the palette reset closes the DB (`closed=1`); the next select is `[!]` `no such table`. The execution prompt is `[2]` because the counter is app-global. |
| S4-27 | 600 rows render exactly 500 table rows plus `… 100 more rows not shown (limit 500)`. |
| S4-28 | A never-settling JS run times out (`[!]`, exact message) with one runner frame; the next run is `[!]` terminated (fail-closed). |
| S4-29 | A hanging first Pyodide load times out (`[!]`, exact message); the retry loads and renders its own output at `[1]`. |
| S4-30 | A pending Python run stays `[*]` (non-cancellable), a JS cell still commits, and reload shows `[ ]` (no persistence). |

### 5.6 Evidence (P3-E)

| Check | Result |
| --- | --- |
| P3-E matrix, Chromium + Firefox, file + http | **20/20 passed** (10 Chromium, 10 Firefox; 10 file, 10 http) |
| Negative control, byte-exact P3-D app | **16 failed / 4 passed** — S4-26/27/28/29 fail on every combo; S4-30 is the documented lock |
| P3-A regression | **28/28 passed** |
| P3-B regression | **24/24 passed** |
| P3-C regression | **28/28 passed** |
| P3-D regression | **32/32 passed** |
| P2-B regression | **66/66 passed** |
| P2-A regression | **82/82 passed** |
| Stability (`--repeat-each=5`, P3-E) | **100/100 passed** |
| Full committed matrix | **514/514 passed** at `--workers=4` (final candidate) |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **514 tests in 11 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 166,968 chars; spec parse OK; diff check clean) |

### 5.7 Residuals and limits (P3-E)

- No Python hard timeout or cancellation; a pending Python op blocks later Pyodide work (P3-B queue)
  but JS cells stay responsive.
- A synchronous JS infinite loop blocks the shared renderer thread and cannot be interrupted without
  a worker; only pending/never-settling runs are closed by the host timeout.
- `db.exec` is synchronous and cannot be interrupted; the row cap bounds only rendered rows.
- Real sql.js is not exercised in the committed matrix (labeled double); real Pyodide/matplotlib,
  WebKit and native pickers remain outside.
- G3 still requires P3-F (static guards/docs) and the final audit.

### 5.8 QA remediation (QA-P3E-01, QA-P3E-02)

Independent QA (`docs/audit/Notebook_Studio_Phase3E_QAQC.md`) returned **PASS WITH FINDINGS**
(informational only).

- **QA-P3E-01 (Informational, logging):** a timeout records a log entry (Python for the loader,
  System for the JS deadline) and the failed run adds its normal cell entry; the functional
  contract is met; the addendum/record wording now says "records the timeout once in the Python log
  (the failed run adds its normal cell error entry)" instead of "logs once".
- **QA-P3E-02 (Informational, docs):** handoff §16.3 named the stale pre-remediation blob
  `408e1113…`; corrected to the actual P3-E parent `43b84e3a…`.

Post-QA evidence on the final candidate (`511778be…`, P3-E plus the P3-D empty-source fix): P3-E
matrix **20/20**; control **16/4**; P3-A 28/28; P3-B 24/24; P3-C 28/28; P3-D 32/32; P2-B 66/66;
P2-A 82/82; stability **100/100**; full matrix **514/514**; rollback 2/2; list 514/11; inline 167,058;
diff check clean.

## 6. Batch P3-F — static guards, documentation, final evidence package

Status: **P3-F implemented; independent QA PASS; independent auditor decision APPROVE WITH FINDINGS
and **Gate G3 DECLARED** (`7399ffe`) for the committed Chromium + Firefox matrix, with that decision's
scope limits.** Binding addendum:
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` §17 (committed `007f7f0`). This batch does not
change the app.

### 6.1 Scope

Static source guards for the Phase 3 invariants, test-suite hygiene, documentation/identity
consistency, and the final full-matrix/stability/rollback package for the auditor. Rows
S4-31…S4-33.

### 6.2 Change register

| Area | Change |
| --- | --- |
| `tests/phase3-f-static-guards.spec.js` | Origin-independent source guards (S4-31), Phase 3 spec hygiene (S4-32) and record/trust-model identity consistency (S4-33). |
| `docs/security/Notebook_Studio_Trust_Model.md` | Phase 3 status/title and a new §5 covering ownership, queue, run-all, teardown/retention, SQL scope/reset/cap, timeouts and documented limits; P2-B pending-vector bullets updated to the P3-E bounds. |
| Record/cycle log | This section and the final evidence; no app or test behavior change. |

No application change: the final app identity is frozen at the P3-E + P3-D-residual build.

### 6.3 Static guards

- Disposal before clear; `disposeOutput` on every clear path.
- Commit gate markers (generation, view/instance, edited source, `__rendered`).
- `runCell` returns `commitRun`; run-all uses `nb.cells.slice()` with the exact summary strings.
- One Pyodide queue; 10 s JS / 30 s Pyodide timeouts; 500-row SQL cap; Reset SQL Database; Markdown
  source gate.
- One runner frame and one BroadcastChannel; no `window.__nb*` hooks; no `.skip(`/`.only(` in the app.
- Phase 3 specs: no `.skip`/`.only`/`fixme`/`waitForTimeout(`.
- Record contains the computed app SHA-256 and git blob hash plus the final byte count; the trust
  model documents the Phase 3 boundaries/limits and the G3 status.
- Evidence-addendum markers: `createOutputContext(..., isLive)`, all five run-all summary strings,
  and function-window-scoped commit/render checks; the record is also checked for the CRLF/line
  identity, the trust model for each Phase 3 coverage marker, and both for the undeclared G3
  status. The spec-hygiene scan includes the guard spec itself by building its forbidden literals
  dynamically.

### 6.4 Final evidence

| Check | Result |
| --- | --- |
| P3-F static guards | **6/6 passed** (3 rows × Chromium + Firefox) |
| P3-A..E regressions | P3-A **28/28**, P3-B **24/24**, P3-C **28/28**, P3-D **32/32**, P3-E **20/20** (in the full matrix and standalone) |
| P2-B / P2-A | **66/66** / **82/82** |
| Full committed matrix | **520/520 passed** at `--workers=4` |
| Stability (`--repeat-each=5`, P3-F) | **30/30 passed** |
| Rollback / `--list` | **2/2** / **520 tests in 12 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 167,058 chars; spec parse OK; diff check clean) |

### 6.5 G3 evidence map

- **Rapid run/re-run, tab switches, deletion, clear:** P3-A S4-01…S4-06 (byte-exact pre-P3
  negative control), P3-C S4-15/S4-16.
- **Concurrent Python / unambiguous sinks / inspector / installer:** P3-B S4-07…S4-12 (pre-P3-B
  control; de-queued/no-seq mutants caught).
- **50 render cycles / retained listeners, instances, iframes:** P3-D S4-20…S4-24 with harness
  wrappers/handlers and global-listener bounds; one runner frame and one BroadcastChannel (S4-23).
- **Cell lifecycle truth:** P3-C S4-13/S4-14/S4-17/S4-18/S4-19; P3-D S4-25/S4-25b/S4-25c.
- **Runtime limits:** P3-E S4-26…S4-30 (SQL scope/reset/cap; JS/Pyodide timeouts; documented
  Python/sync limits).
- **Frozen invariants:** P3-F S4-31…S4-33.

### 6.6 Residuals

- Retention is bounded DOM/wrapper/handler/listener accounting, not heap/GC proof; reference
  nulling and the explicit wrapper removal are code-reviewed/defensive.
- No CPU/memory cap; a synchronous JS loop blocks the renderer; Python/SQL are not cancellable; a
  pending Python run blocks later Pyodide work (JS stays responsive).
- Real Pyodide/matplotlib/sql.js, WebKit and native pickers remain outside the matrix (labeled
  doubles).
- G3 is declared only by the independent auditor after this package is verified.

### 6.7 QA remediation (QA-P3F-01..03)

Independent QA (`docs/audit/Notebook_Studio_Phase3F_QAQC.md`) returned **PASS WITH FINDINGS**; no
app change was involved.

- **QA-P3F-01 (Low, guard strength):** S4-31 now asserts `createOutputContext(outputEl, inst, isLive)`
  and the call-site `createOutputContext(inst.outputEl, inst, isLive)`, all five run-all summary
  strings, and checks the commit/disposal markers inside function windows instead of only as global
  substrings.
- **QA-P3F-02 (Low, docs identity):** S4-33 now pins the CRLF-pair and line counts, each trust-model
  Phase 3 coverage marker, and the undeclared-G3 status in the record/trust model; it also rejects a
  premature gate-declaration claim.
- **QA-P3F-03 (Informational, hygiene):** the spec-hygiene scan now includes the guard spec itself
  by building the forbidden literals dynamically, so the static spec no longer excludes itself.

Post-remediation evidence (no app change; blob `511778be…`): static guards **6/6**; full matrix
**520/520** at `--workers=4`; stability **30/30**; rollback **2/2**; `--list` **520 in 12 files**;
inline **167,058**; spec parse and `git diff --check` clean. The guard mutant checks (removed
`disposeOutput`, `hasMarkdownSource`, runner marker; `.only`; fixed sleep; altered record identity)
fail in a temporary repo copy, not the working tree.

### 6.8 Gate G3 declaration (independent auditor)

The independent auditor declared **Gate G3** for the committed Chromium + Firefox (`file://` +
loopback HTTP) matrix in `docs/audit/Notebook_Studio_Phase3F_Auditor_Decision.md` (commit `7399ffe`),
on the frozen app blob `511778be…`. The declaration covers the plan's §6 clause (rapid run/re-run,
concurrent Python, tab switches, cell deletion, 50 render cycles; no misattribution, bounded retained
detached listeners/instances/iframes; exact traces and retention checks). Its scope limits are
authoritative: no heap/GC-level retention proof, no CPU/memory cap, no interruption of a synchronous
JS loop, no Python/SQL cancellation or hard timeout, no per-notebook Python/SQL isolation, real
Pyodide/matplotlib/sql.js and WebKit outside (labeled doubles), native pickers/CDN-denied operation
outside; shared app-wide Python `__main__`/sql.js/JS state and stale side effects remain documented,
switch-away-and-back is identity-based, and a late Pyodide loader success may still set the instance.

The decision also records three informational P3-F findings (the historical `G3 remains undeclared`
anchor, the `.slice()` behavioral scope, and the self-inclusive `test.only` caveat); all are test/docs
residuals, not application defects. This record and the trust model now reflect the declaration.
