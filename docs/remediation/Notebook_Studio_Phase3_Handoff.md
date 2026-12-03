# Notebook Studio — Phase 3 handoff (deterministic runtimes and cell lifecycle)

Status: **binding spec for Phase 3** (N06, N07, N18, N19), written December 2, 2026 on
`wp/phase1` at HEAD `9b1e28c` (Phase 2 complete: P2-A + P2-B approved, Gate G2 declared for the
committed Chromium + Firefox matrix). Governing plan: `notebook_studio_remediation_plan.md` §6
(Phase 3) and Gate G3. This document is the specification the coder implements and QA/audit verify;
it does not modify the pinned plan.

Gate G3 (plan §6, verbatim): *"rapid run/re-run, concurrent Python, tab switches, cell deletion and
50 render cycles cannot misattribute outputs or grow retained detached listeners unboundedly. Pass
exact execution traces and retention checks."*

## 0. Binding constraints

1. Single-file distribution: `scripts/notebook-studio.html` only. No new dependency, build step,
   bundler, worker, or network service. sql.js/Pyodide/CDN loading is unchanged except where this
   spec explicitly adds a timeout or coordination.
2. Storage contract unchanged: `np_notebook_state`, `np_notebook_state_recovery`,
   `gemini_studio_bus`, `gemini_studio_transfer_queue_v1`; `schemaVersion` stays 1. No new persisted
   field. `outputModel` remains transient (never stored/exported). Reload still loses outputs.
3. Studio Bus payload/transfer contract unchanged. Cross-studio behavior is out of scope.
4. P2-A and P2-B contracts must not regress: passive render/reopen never executes; CSS previews stay
   in the sandboxed scriptless iframe; HTML previews are not auto-restored; JS executes only in the
   single opaque-origin `data-nb-js-runner` frame; no host `eval`/`Function`/`nbVars`.
5. Tests are additive and exact. No `.skip`/`.only`/conditional passes, no fixed sleeps, no weakened
   assertions. Fresh browser contexts and synthetic storage only. The acceptance matrix is Chromium +
   Firefox on `file://` and loopback HTTP; Chrome/Edge remain supplementary.
6. Do not modify the pinned plan, the rollback fixture, prior QA/audit reports, or P2-A/P2-B records.
7. `runCell` becomes the single execution entry point that returns an outcome; per-cell Run ignores
   it, run-all consumes it. No second execution path.
8. No test-only hooks in the app (`window.__nb*`). Tests observe prompts, outputs, DOM counts, and
   real UI behavior. Harness instrumentation (listener/instance counters) lives in test init scripts.

## 1. Current state (source-confirmed on `9b1e28c`)

The full Phase 3 code map is in the exploration record used to write this handoff. The gaps that
matter for the batch plan:

| # | Gap | Consequence |
| --- | --- | --- |
| G3-01 | `runCell` has no per-cell run generation or identity guard; it writes prompt/output/count unconditionally after each `await` | stale completions overwrite newer output |
| G3-02 | Same-cell re-entrancy is unrestricted; both runs stream into the same `outputEl` | interleaved output; last writer wins |
| G3-03 | `activeOutputSink` is one global slot read by Pyodide stdout/stderr callbacks | concurrent Python output is cross-routed/dropped |
| G3-04 | `renderCells` destroys all cell DOM/instances while a run holds the old instance; `[*]` is DOM-only and `outputModel` is written only at completion | a rerender mid-run loses visible output and shows an enabled Run button |
| G3-05 | Delete/close/switch do not invalidate a run | results land on detached/orphan cells; the global counter still increments |
| G3-06 | Cell identity is a bare `id`; workspace import can duplicate an id across notebooks | a run can resolve the wrong notebook's cell after a switch |
| G3-07 | Source is snapshotted at start but never compared at completion | an old result appears under edited text |
| G3-08 | `outputModel` is not cleared at run start | a hung run restores the previous output on rerender |
| G3-09 | Run-all iterates the live `nb.cells` array, has no snapshot, no stop/cancel, no summary | deletions skip, insertions are visited, a switch silently no-ops the rest |
| G3-10 | Run-all always toasts "All cells executed!" | false completion |
| G3-11 | JSON/YAML/Markdown catch their own parse/sanitize errors and return normally | failures are counted as successes |
| G3-12 | `[!]` is DOM-only; a rerender derives the prompt from `executionCount` | a failed cell can display its previous `[n]` |
| G3-13 | `Shift+F5` is advertised but has no handler | dead shortcut |
| G3-14 | Inspector runs `runPythonAsync` directly, fire-and-forget, with no lock or generation | races a running cell; older refresh can overwrite newer |
| G3-15 | Package installer shares Pyodide with runs, uncoordinated | interleaved load/exec |
| G3-16 | Python globals are app-wide (one `__main__`) | documented scope; run order affects results |
| G3-17 | No execution timeout/cancellation (only JS boot 10 s and JS vars 1 s) | hung runs stay `[*]`; host-detach and `Promise.then` sabotage vectors persist |
| G3-18 | Failure surfacing is inconsistent (loader logged twice; no toast) | ambiguous state |
| G3-19 | One app-wide sql.js DB, never closed/reset; synchronous `db.exec`; unbounded rows | scope undocumented; UI can block; output unbounded |
| G3-20 | Python/SQL output unbounded (JS is capped) | memory/DOM growth |
| G3-21 | CodeMirror instances are never disposed; only host DOM and the map are dropped | retained instances/handlers |
| G3-22 | Preview iframes are recreated per restore with no explicit teardown | create/destroy churn; no count bound asserted |
| G3-23 | JS runner frame and BroadcastChannel are process-lifetime (by design) | must be measured, not removed |
| G3-24 | Clear-output does not cancel a run and leaves `lastExecutionTime`/`.running` | the run repopulates cleared output |
| G3-25 | `saveState()` in `runCell`'s `finally` syncs whichever notebook is active at completion | wrong-notebook sync after a switch |
| G3-26 | Markdown editor visibility is not modeled | rerender un-hides the editor |

## 2. Goals and non-goals

**Goals (G3):** deterministic attribution of outputs to the cell/generation that produced them;
coherent running/failed state across rerenders, tab switches and deletes; serialized Python streams
and inspector; a documented run-all policy with truthful completion; bounded retained resources
across 50 render cycles; documented SQL scope; timeouts where the runtime permits real termination.

**Non-goals (carried, documented):** per-notebook Python namespaces (app-wide `__main__` remains,
documented); Web Worker migration; a Python hard timeout (Pyodide is main-thread; only a watchdog
between awaits is feasible — document, do not claim); SQL execution timeout without a worker;
pixel-level UI polish; Phase 4 export/schema work; Phase 5 accessibility/architecture.

## 3. Batch plan

| Batch | Plan bullets | Scope | Gate evidence |
| --- | --- | --- | --- |
| **P3-A** | §6 bullet 1 | per-cell run generation + notebook/cell identity; durable running/failed state; stale-source discard; rerender/switch/delete/clear safety; `runCell` returns an outcome | S4-01…S4-06 + negative control |
| **P3-B** | §6 bullets 2, 4 | serialize all Pyodide work (runs, inspector, installer) through one queue; per-run sink is unambiguous; inspector snapshot sequence | S4-07…S4-11 |
| **P3-C** | §6 bullet 3 | run-all snapshot, continue-on-failure policy, truthful summary, stop/cancel between cells, `Shift+F5`; JSON/YAML/Markdown failures propagate | S4-12…S4-17 |
| **P3-D** | §6 bullet 5 | CodeMirror/iframe/listener teardown; 50-cycle retention checks; frame/BroadcastChannel invariants; granular render where safe | S4-18…S4-23 |
| **P3-E** | §6 bullets 6, 7 | sql.js scope decision + reset command + row cap; JS execution timeout/termination; Pyodide loader timeout; documented Python/SQL limits; pending-run closure | S4-24…S4-28 |
| **P3-F** | evidence | static guards (generation checks, teardown calls, no per-render global listeners), docs, full matrix, stability, rollback, auditor package | S4-29…S4-31 |

P3-A is specified in full below. Each later batch gets an addendum to this handoff **before**
implementation; the batch plan above fixes the order and the intent, not the final design details.

## 4. P3-A design — identity + run generation

### 4.1 Transient per-cell run state (never persisted/exported)

Add to every cell object (created by `createCell`, tolerated as `undefined` on load/import):

- `__runGen` — integer, monotonic per cell, starts `0`/undefined.
- `__runState` — `'running' | 'failed' | null` (transient).
- `__runNotebookId` — the notebook id captured at run start (diagnostic; the guard also re-resolves).
- `__runSource` — the exact source string captured at run start (for the edit guard).

These fields must be stripped by the existing persistence path (`toPersistedCell`) automatically
because it copies an allowlist; verify no new field reaches storage or exports.

### 4.2 `runCell(cellId)` — capture, generation, start state

1. Resolve `inst = cellInstances.get(cellId)`; if absent, return `{ ok:false, reason:'no-instance' }`.
2. Capture `cellData = inst.cellData`, `notebookId = getActiveNotebook().id`, `editor`, `outputEl`,
   `headerEl`, `code = editor.getValue()`, `lang`.
3. `const myGen = (cellData.__runGen || 0) + 1; cellData.__runGen = myGen;`
   `cellData.__runNotebookId = notebookId; cellData.__runSource = code;`
   `cellData.__runState = 'running'; cellData.outputModel = null;`
4. Clear `outputEl`, set prompt `[*]`, add `.running`, set `card.dataset.runState = 'running'`.
5. Create `ctx = createOutputContext(outputEl, inst)`; dispatch exactly as today.
6. On success/failure, call `commitRun(...)` (§4.3) and return its outcome.
7. Remove `.running` only for the current generation (commit does it); do not remove it in a
   `finally` that can run for a superseded generation.

### 4.3 `commitRun(cellData, myGen, notebookId, ctx, sourceAtStart, startTime, error)`

Resolve the current target:

```
const nb = getActiveNotebook();
const currentInst = cellInstances.get(cellData.id);
const sameNotebook = !!nb && nb.id === notebookId;
const stillPresent = sameNotebook && nb.cells.indexOf(cellData) !== -1;
const sameInstance = !!currentInst && currentInst.cellData === cellData;
const currentSource = currentInst && currentInst.editor
  ? currentInst.editor.getValue()
  : (cellData.content || '');
```

Stale/discard rules, in order:

1. **Superseded:** `cellData.__runGen !== myGen` → drop everything (no output, prompt, count, error
   log, save, inspector). Return `{ ok:false, stale:true, reason:'superseded' }`.
2. **View/identity changed** (`!stillPresent || !sameInstance`): if `cellData.__runGen === myGen`,
   set `__runState = null` and, if `currentInst` exists, remove `.running` and render the settled
   prompt from `executionCount`/`__runState`; leave `outputModel` as `null`. Do not increment the
   counter, do not log, do not save. Return `{ ok:false, stale:true, reason:'view-changed' }`.
3. **Source edited during the run** (`currentSource !== sourceAtStart`): same as (2), reason
   `'edited'`; the stale result is discarded rather than shown under new text.
4. **Current:** write to `currentInst` (not the captured `inst`):
   - success: `cellExecCounter++`, `executionCount = counter`, `lastExecutionTime`, `__runState = null`,
     `outputModel = { blocks: ctx.blocks }`, prompt `[counter]`, time badge.
   - failure: `__runState = 'failed'`, `outputModel = { blocks: ctx.blocks }`, prompt `[!]`, time
     badge, `logError(lang.toUpperCase(), message, code.slice(0,100))` exactly once.
   - If `currentInst.outputEl !== ctx.outputEl`, re-render `ctx.blocks` into
     `currentInst.outputEl` (`renderOutputBlocks(..., false)`) so a mid-run rerender shows the result;
     otherwise keep the streamed DOM.
   - Remove `.running`, set `card.dataset.runState` to `'failed'` or `'idle'`.
   - `saveState()` and `updateVariableInspector()` only here (never for stale runs).

Return `{ ok: !error, stale:false, error }`.

### 4.4 `renderCells` — durable transient state and teardown

- Before `container.innerHTML = ''` / `cellInstances.clear()`, dispose every existing instance:
  `inst.editor.off('change')`; `inst.editor.getWrapperElement().remove()`; null the refs. This is the
  P3-D seed, limited to what is needed for safe rerenders; full retention measurement is P3-D.
- Prompt derivation: `__runState === 'running'` → `[*]`; `'failed'` → `[!]`; else
  `executionCount != null` → `[n]`; else `[ ]`.
- If `__runState === 'running'`, add `.running` to the run button and set
  `card.dataset.runState = 'running'`; if `'failed'`, `'failed'`; else `'idle'`.
- If `outputModel` exists and the cell is not running, restore it as today. A running cell has
  `outputModel = null`, so a rerender shows an empty running cell, not stale output.
- The JS runner frame is not touched (it is outside `#cellsList`); S3-08/S3-06 must stay green.

### 4.5 Structural/lifecycle invalidation

- `deleteCell`, `closeNotebook`, `switchNotebook`, `addCellBelow`, `moveCell`, import/transfer
  rerenders: no explicit cancellation. The generation/notebook/instance guard makes completions
  stale. Deleting/clearing must not increment the counter or write output.
- Per-cell **Clear Output** and **Clear All Outputs** must invalidate in-flight runs:
  increment `__runGen` for each affected cell, set `__runState = null`, `outputModel = null`,
  `executionCount = null`, prompt `[ ]`, clear the time badge and `.running`. A later completion of
  the invalidated run is dropped by rule 1. Keep the global `cellExecCounter` unchanged (documented).
- Do not change `lastExecutionTime` on clear (documented legacy), except where the cell is
  invalidated: the visible time badge is cleared; the transient field may remain.

### 4.6 What must not change

- Output rendering/formatting (`Out:`, console prefixes, error blocks, truncation notes), Markdown
  sanitization, CSS/HTML preview builders, export bytes, storage/schema, Studio Bus, Python/JS/SQL
  engines and their compatibility behavior. P3-A changes attribution/state, not formatting.
- JS runner protocol, single frame, `nbVars` semantics, `sandboxed` badge/tooltip.
- The global `cellExecCounter` increments only for a committed current success (failures and stale
  runs do not increment), preserving the legacy prompt sequence for ordinary runs.

## 5. P3-A required tests — `tests/phase3-determinism.spec.js`

New spec, per-origin loop (`file://` + loopback HTTP), both browsers, fresh context, synthetic
storage, `trackErrors(page, origin).expectNone()`. Titles: `S4-0x N06: ...`. Spec-local helpers
(`runCellAndWait`, `waitPromptLeaveRunning`) may be copied from `phase2b`; do not modify the P2-B
spec. Use JavaScript cells with a slow await so overlap is deterministic; P3-A does not depend on
Pyodide.

Common slow cell: `await new Promise(function(r) { setTimeout(r, 800); }); console.log('SLOW'); return 'SLOW-RESULT';`
(800 ms gives a reliable second click/edit window; the prompt poll budget is 60 s).

- **S4-01 same-cell re-run** — click Run, then click Run again within the 800 ms window. Wait for
  the prompt to settle. Assert: exactly one `Out: SLOW-RESULT`; no duplicate `SLOW` line; prompt
  `[1]` (only the newest generation committed); no error. Pre-fix this produces two `Out:` lines
  and/or `[2]`.
- **S4-02 structural rerender mid-run** — run the slow cell; after ~200 ms click the cell's
  between-cell `+ JS` adder (triggers `renderCells`); wait. Assert the original cell (index 0) shows
  exactly one `Out: SLOW-RESULT`, prompt `[1]`, the new cell is empty, and there is no duplicate
  output. Pre-fix the result is lost (detached DOM) or duplicated.
- **S4-03 tab switch mid-run** — two-notebook fixture; run a slow JS cell in nbA; switch to nbB after
  ~200 ms; wait > 1 s; switch back. Assert: nbA's cell has no `Out:` from the run, is not `[*]`
  (settled `[ ]`), nbB's cell is untouched, and no output appears in nbB. Pre-fix nbA is stuck or the
  output is lost with `[*]`; document the exact pre-fix symptom.
- **S4-04 delete/clear invalidates** — (a) seed two cells; run cell 0 slow; delete it after ~200 ms;
  wait; assert one cell remains and no `Out: SLOW` anywhere. Run the remaining cell with
  `return 'NEXT';` and assert prompt `[1]` (the deleted run did not increment the counter). (b) in a
  fresh context, run the slow cell, click Clear Output after ~200 ms, wait; assert no output, prompt
  `[ ]`, and the run does not repopulate.
- **S4-05 edit mid-run** — run a slow cell returning `'OLD'`; after ~200 ms edit the cell to
  `return 'NEW';` (do not run); wait. Assert no `Out: OLD`, prompt is not `[*]` and not `[1]` (the
  stale run did not commit). Then run the edited cell; assert `Out: NEW`, prompt `[1]`.
- **S4-06 duplicate ids across notebooks** — two notebooks each containing a cell with id `dup`.
  nbA's `dup` is slow and returns `'A'`; nbB's `dup` returns `'B'`. Run nbA's `dup`, switch to nbB
  after ~200 ms, wait > 1 s, then assert nbB's `dup` has no output and prompt `[ ]` (the pending
  nbA run did not leak into nbB). Run nbB's `dup`; assert `Out: B` and prompt `[1]` — the stale
  nbA run must not have incremented the shared counter. Switch back to nbA; assert nbA's `dup` has
  no output and prompt `[ ]` (the stale run was discarded, not restored). Run nbA's `dup`; assert
  `Out: A` and prompt `[2]`. Pre-fix the stale nbA run completes on its detached instance, leaks a
  counter increment, and its `outputModel` is restored as `Out: A`/`[1]` when switching back, so
  nbB shows `[2]` and the switched-back cell shows stale output.

Each row must be non-vacuous: it must fail on the byte-exact pre-P3 app (see §8) or the coder must
report and strengthen it. Do not add timeouts/retries to paper over a race; fix the app.

## 6. Harness prerequisites

- Spec-local `runCellAndWait(page, index)` and `waitPromptLeaveRunning(prompt)` (60 s poll; assert the
  prompt reaches `[*]` or a settled state, then leaves `[*]`). Do not change `tests/helpers.js` for
  P3-A unless a helper is reused by P3-B/C; if added, keep it backward-compatible.
- Mid-run interactions use direct locator clicks (tab, adder, delete, clear) with poll-based waits,
  not fixed sleeps.
- No Pyodide/SQL doubles are needed for P3-A. Do not change the P2-B sandbox spec or helpers.

## 7. Evidence commands

```text
npx playwright test tests/phase3-determinism.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase3-determinism.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
node --check tests/check-inline-syntax.mjs
```

Record exact per-browser and per-origin counts. Run a second stability repetition if any timeout
appears; never convert a timeout into a pass.

## 8. Negative control (required)

Extract the byte-exact pre-P3 app from `9b1e28c:scripts/notebook-studio.html` (blob
`df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`; verify with `git hash-object`) to `%TEMP%`, and run
`tests/phase3-determinism.spec.js` with `NB_APP_PATH` on both browsers. Record the exact
failed/passed classification. Expected: the stale-attribution rows fail (duplicate output, lost
output, stuck `[*]`, counter leak, `OLD` under new text, cross-notebook write). At least four of the
six rows must fail; any row that passes must be explained and, if possible, strengthened without
weakening the fixed-app assertion. The app must not be destroyed by the control run.

## 9. Definition of done (P3-A)

- App changes limited to run-state/attribution and safe teardown; no formatting/contract changes.
- S4-01…S4-06 green on all four browser×origin combinations; negative control classification
  recorded; P2-B 66/66, P2-A 82/82, full matrix (382 + new rows) green; stability green; rollback
  2/2; `--list` and inline syntax clean.
- New app identity recorded (blob, SHA-256, CRLF/LF bytes, line count); `git diff --check` clean.
- `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` created with the change
  register, identity, tests, results, negative control, and residuals; one cycle-log section.
- No QA/auditor report created by the coder. QA re-verifies, then the independent auditor decides
  P3-A and whether G3 evidence is accumulating correctly. G3 is not declared by the coder or QA.

## 10. Stop conditions

Stop and report (do not improvise) if:

- a change would require persisting new cell fields, changing storage/schema, or altering exports;
- the JS runner frame must be removed/recreated to satisfy a lifecycle test (P2-B fail-closed
  contract);
- a test can only pass by relaxing an assertion, adding a fixed sleep, or skipping;
- the negative control cannot be made to fail non-destructively;
- the 120 s per-test budget is exceeded by a row (report; use a local `test.setTimeout`, do not
  weaken the assertion);
- an app change would alter console/output formatting or P2-A/P2-B boundaries.

## 11. Later batches (outline; detailed addenda before implementation)

- **P3-B:** one Pyodide queue (runs, inspector, installer); per-run sink is unambiguous because only
  one operation owns it; inspector snapshot sequence; loader failure leaves no sink. Tests S4-07…S4-11.
- **P3-C:** run-all snapshots `nb.cells.slice()`, captures the notebook id, continues on failure but
  reports `X of Y failed`, stops if the notebook changes or the user cancels between cells, never
  says "All cells executed" unless all succeeded; `Shift+F5`; JSON/YAML/Markdown throw on parse
  failure. Tests S4-12…S4-17.
- **P3-D:** explicit CodeMirror teardown, iframe/object-URL teardown, per-render listener balance,
  50-cycle retention checks (CM instances, iframes, listeners, frame count = 1, BroadcastChannel = 1),
  granular render only where safe. Tests S4-18…S4-23.
- **P3-E:** documented app-wide SQL DB scope + a reset command + row cap; JS per-run timeout that
  terminates the realm fail-closed (closing the host-detach and `Promise.then` pending vectors);
  Pyodide loader timeout; documented Python/SQL non-cancellable limits. Tests S4-24…S4-28.
- **P3-F:** static guards (every output write guarded; teardown called before clear; no per-render
  global listeners), documentation, full matrix, stability, rollback, auditor package. Tests
  S4-29…S4-31.

## 12. Documentation and reporting

- Implementation record: `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md`
  (created in P3-A; append per batch).
- Cycle log: one section per batch.
- Do not modify this handoff after P3-A starts except by a dated addendum for a later batch; do not
  rewrite earlier sections.
- QA owns `docs/audit/Notebook_Studio_Phase3_QAQC.md`; the independent auditor owns
  `docs/audit/Notebook_Studio_Phase3_Auditor_Decision.md`. The coder does not create or edit them.
