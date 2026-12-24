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

---

## 13. P3-B addendum — one serialized Pyodide queue, unambiguous per-run sinks, inspector sequence (N06/N07)

Status: **binding addendum for batch P3-B**, dated December 3, 2026, written on `wp/phase1` after
P3-A (implementation `bdf1d13`, QA remediation `a4ea19e`, independent QA report `a07db62`, independent
auditor decision `5b9e7a5`: P3-A APPROVED WITH FINDINGS, Gate G3 not declared). It adds batch P3-B
detail to §3/§11 without rewriting earlier sections. Governing plan: §6 bullets 2 and 4 (concurrent
Python must not misattribute output; inspector/installer must not race runs). Gate G3 remains
undeclared.

### 13.1 Gaps addressed

| Gap | Current behavior | Required outcome |
| --- | --- | --- |
| G3-03 | `activeOutputSink` is one global slot; two concurrent Python runs overwrite it and stdout/stderr can be cross-routed or dropped | only one Pyodide operation owns the sink at a time |
| G3-14 | `updateVariableInspector` calls `runPythonAsync` fire-and-forget; an older snapshot can render after a newer one and can interleave with a run | inspector work is queued and stale snapshots are discarded |
| G3-15 | `installPyPackage` loads/imports/installs micropip with no coordination | installer work is queued with runs and the inspector |
| G3-18 (partial) | a loader failure is logged by the loader and surfaced by the run, with no sink assigned | failure leaves no sink and no partial ownership |

### 13.2 Design

**A. One queue for every Pyodide operation.** Add a single promise chain and a helper:

```js
let pyodideQueue = Promise.resolve();
function runPyodideExclusive(task) {
  const result = pyodideQueue.then(task, task); // a failed op must not wedge the queue
  pyodideQueue = result.then(function() {}, function() {});
  return result;
}
```

- `executePython` runs its **whole** sequence inside one task: `getPyodide()`, optional
  `loadPackage('matplotlib')` + AGG bootstrap, the user code, and `captureMatplotlibFigures`.
  `captureMatplotlibFigures` must **not** call `runPyodideExclusive` (nested queue = deadlock).
- `updateVariableInspector` runs its `PY_INTROSPECT_SNIPPET` call inside one task.
- `installPyPackage` runs `getPyodide()` + `loadPackage('micropip')` + `pyimport` + `install`
  inside one task.
- `getPyodide()` keeps its own cached promise and its failure reset (`pyodideLoadingPromise = null`);
  the queue must not cache or mask a loader rejection.

**B. Sink ownership is unambiguous.** Inside the run task only:
`activeOutputSink = ctx` immediately before execution and `activeOutputSink = null` in `finally`.
Because operations are serialized, no other task can replace the sink mid-run. A loader rejection
happens before the assignment, so no sink survives. The inspector and installer never assign a
sink; with no active run their stdout/stderr callbacks see `null` and drop the text.

**C. Inspector snapshot sequence.** Add a monotonic `inspectorSeq`. `updateVariableInspector`
captures `mySeq = ++inspectorSeq` before awaiting the queued snapshot; after the await it returns
without rendering when `mySeq !== inspectorSeq`, when the drawer is closed, or when the body element
is gone. A newer refresh therefore always wins, and a late older snapshot cannot overwrite it.

**D. Persistent state and contracts unchanged.** No new cell/workspace field, storage key, schema
version, export, Studio Bus, worker, dependency, or build step. `runCell` remains the only execution
entry point; P3-A's generation/identity guard is unchanged.

**E. Non-goals.** No real Python cancellation or hard timeout (P3-E documents the limit); no worker
migration; no per-notebook namespace; no change to Python/JS/SQL output formatting.

### 13.3 Tests — S4-07..S4-11 (new spec `tests/phase3-b-pyodide-queue.spec.js`)

All rows: both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed test sleeps. They use a labeled,
queue-aware Pyodide **API-boundary double** added to `tests/helpers.js` in a backward-compatible
way (the existing `installPyodideDouble` stays). The double records `START/END` markers and per-code
timestamps on `window`, emits deterministic stdout markers, can delay per code tag, can throw on
demand, and answers the introspection snippet with a configurable variable set.

| Row | Scenario | Assertions |
| --- | --- | --- |
| S4-07 | two Python cells started back-to-back (A delayed 700 ms, B 150 ms) | double log is `START A, END A, START B, END B` (no interleave); cell A output exactly `A-STDOUT` + `Out: A-RESULT`; cell B exactly `B-STDOUT` + `Out: B-RESULT`; prompts `[1]` then `[2]`; no page error |
| S4-08 | inspector refresh while a slow Python cell runs | the run's output contains only its own stdout/result, never the inspector marker; the inspector eventually shows the snapshot variable; no error |
| S4-09 | two cells relying on the shared `__main__` namespace (`x = 41` then `print(x + 1)`) started back-to-back | B runs after A (double log order); B prints exactly `42`; prompts `[1]`, `[2]`; no `NameError` |
| S4-10 | first loader call rejects, second succeeds | first run is `[!]` with the loader error and no stdout; second run renders only its own output and count; no stale sink text (regression lock; may be pre-green) |
| S4-11 | two inspector refreshes with delayed snapshots (older 600 ms, newer 50 ms) | after settle the inspector shows only the newer variable set; the older snapshot never renders; row count exact |

Mid-run interactions use locator clicks and poll-based waits. The negative control is the byte-exact
P3-A app (`2c130ab9264c6435bb6a6bbec12960d636d62e7e`, extracted to `%TEMP%`, hash-verified with
`git hash-object --no-filters`, run via `NB_APP_PATH`); S4-07/S4-08/S4-09/S4-11 must fail there for
the concurrency/sink/sequence reasons, S4-10 may pass and is explained as a lock.

### 13.4 Evidence and definition of done (P3-B)

```text
npx playwright test tests/phase3-b-pyodide-queue.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase3-determinism.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase3-b-pyodide-queue.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
```

DoD: S4-07..S4-11 green on all four combinations; negative control classified (with any pre-green
row explained and, if possible, strengthened); P2-A/P2-B/P3-A regressions green; full matrix green;
stability green or environment-only retries recorded; rollback 2/2; app identity recorded;
implementation record appended; one cycle-log section; QA then auditor decide P3-B. G3 is not
declared by the coder or QA.

### 13.5 Stop conditions (P3-B)

- a change would require a worker, a new dependency, or persisting anything new;
- the JS runner or P2-A/P2-B boundaries would have to change;
- a test can only pass by relaxing an assertion, adding a fixed test sleep, or skipping;
- the queue would deadlock (nested `runPyodideExclusive`) or mask a loader failure;
- real Pyodide throughput makes a row exceed the 120 s budget (report; local `test.setTimeout` only).

### 13.6 Incorporation of the P3-A audit findings (AUD-P3A-01, AUD-P3A-02)

- **AUD-P3A-01 (switch away and back before a run settles can commit):** the handoff §4.3 guard is
  identity-based, and that is intentional. Policy for P3-B: a run that is pending across a
  switch-away-and-back may commit only if the same notebook, cell object, live instance and source
  are current again at completion (the existing guard); the output then still belongs to that cell.
  P3-B does not change the guard. P3-D adds the switch-epoch/stress coverage (including the
  switch-back ordering) and decides whether a stricter epoch is required for lifecycle guarantees.
- **AUD-P3A-02 (stale runs can leave execution side effects):** P3-B serializes Python execution and
  makes output attribution unambiguous, but it cannot un-run Python code that already executed.
  Shared `__main__` state, sql.js state and the JS sandbox `nbVars` remain app-wide by design; the
  inspector reports live state. The Pyodide queue removes the *concurrent* sink/race class only.
  SQL scope/reset and non-cancellable Python are documented in P3-E; no per-notebook isolation is
  claimed.

---

## 14. P3-C addendum — run-all snapshot, truthful failure/cancel policy, Shift+F5 (N06/N07)

Status: **binding addendum for batch P3-C**, dated December 3, 2026, written on `wp/phase1` after
P3-B (implementation `e76840c`; QA remediation `057b1db` + `7b5b1c7`; independent auditor decision
`c5b3f51` APPROVED WITH FINDINGS, G3 not declared; AUD-P3B-01 remediated `e4a697d`, amendment
pending). It adds batch P3-C detail to §3/§11 without rewriting earlier sections. Rows are numbered
**S4-13…S4-19** because S4-12 is the additive P3-B installer row. Governing plan: §6 bullet 3. Gate
G3 remains undeclared.

### 14.1 Gaps addressed

| Gap | Current behavior | Required outcome |
| --- | --- | --- |
| G3-09 | Run-all iterates the live `nb.cells` array; deletions skip, insertions are visited, a switch silently no-ops the rest | fixed snapshot of cell objects captured at start; skip vanished cells explicitly |
| G3-10 | Always toasts "All cells executed!" | truthful summary (success / partial failure / cancelled / notebook changed / skipped) |
| G3-11 | JSON/YAML/Markdown swallow parse/sanitize failures | failure propagates as `[!]` and is counted by run-all |
| G3-13 | `Shift+F5` advertised but dead | cancels an active run-all between cells |
| G3-25 (partial) | `saveState()` at each completion may sync whichever notebook is active | run-all stops when the active notebook changes |

### 14.2 Design

**A. Snapshot and outcomes.** Replace the inline handler with `runAllCells()`:

1. `syncActiveEditorsToModel()`; capture `notebookId = nb.id` and `snapshot = nb.cells.slice()`.
2. State: `{ active, cancelled, total, completed, failed, skipped, stopped }`; a module-level
   `runAllState` makes the batch re-entrancy-safe and exposes the stop control.
3. For each cell object in the snapshot, before running:
   - if `cancelled` → break;
   - if `getActiveNotebook()` is missing or its id differs from `notebookId` → `stopped =
     'notebook-changed'`, break;
   - if the cell object is no longer in `nb.cells` → `skipped++`, continue;
   - if the live instance is absent or its `cellData` is a different object → `skipped++`,
     continue;
   - `const outcome = await runCell(cell.id)`;
   - if `outcome.stale` → `skipped++` (deleted/edited/view-changed while pending), continue;
   - `completed++`; if `outcome.ok === false` → `failed++`.
4. Summary toast (exact strings, asserted):
   - notebook changed → `Run all stopped: notebook changed`
   - cancelled → `Run all cancelled after C of T cells`
   - failed > 0 → `F of T cells failed`
   - skipped > 0 → `C of T cells executed (S skipped)`
   - otherwise → `All T cells executed!`
5. `runAllState` is cleared and the button label restored in `finally`.

**B. Stop control and keyboard.** While active, `#btnRunAll` becomes a Stop control (span text
`Stop`, title "Stop after the current cell"); clicking it sets `cancelled` instead of starting a
second batch. A document `keydown` handler cancels on `Shift+F5` only while a batch is active and
calls `preventDefault` in that case; outside a batch it does nothing. The existing command-palette
"Run All Cells" action still clicks the button (so it can also stop a running batch, by design).

**C. Failure propagation without duplicate output.** `executeJson`, `executeYaml` and
`executeMarkdown` keep their current user-facing error block (JSON/YAML parse message; Markdown
withheld note + raw source), but instead of swallowing the error they throw an error marked
`__rendered = true`. `commitRun`'s failure branch appends the message only when `__rendered` is not
true; it always sets `[!]`, the output model, the time badge and exactly one error-log entry. This
makes per-cell Run truthful and lets run-all count the failure. Existing successful formatting is
unchanged.

**D. Contracts unchanged.** No new persisted field, storage key, schema version, export, Studio
Bus, worker or dependency. `runCell` remains the single execution entry point; P3-A's generation
guard and P3-B's Pyodide queue are unchanged. Output text for successful cells is unchanged.

**E. Non-goals.** No mid-cell cancellation (runCell is awaited to completion; P3-E owns hard
timeouts), no run-all persistence, no change to per-cell Run, no new keyboard shortcuts.

### 14.3 Tests — S4-13…S4-19 (new spec `tests/phase3-c-run-all.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed test sleeps. Slow cells use a 2 s
`setTimeout`; interactions use locator clicks and poll-based waits. Cells record order in the
sandbox-owned `nbVars` contract.

| Row | Scenario | Assertions |
| --- | --- | --- |
| S4-13 | three JS cells append to `nbVars.__order` and return | run-all runs in snapshot order; prompts `[1],[2],[3]`; order `A,B,C`; toast `All 3 cells executed!` (baseline lock; may be pre-green) |
| S4-14 | A ok, B throws `BOOM`, C ok | all three attempted; prompts `[1],[!],[2]`; C output present; toast `1 of 3 cells failed` |
| S4-15 | A slow (2 s); delete pending B during A | B skipped, C runs; prompts/counts exact; toast `2 of 3 cells executed (1 skipped)` |
| S4-16 | A slow (2 s); switch to nbB during A | run-all stops before nbA's B; nbB untouched; toast `Run all stopped: notebook changed`; back on nbA, B is `[ ]` with no output |
| S4-17 | A slow (2 s); click the Stop control during A | nbA's B never runs; prompts unchanged; toast `Run all cancelled after 1 of 2 cells` |
| S4-18 | valid JS, invalid JSON, invalid YAML, Markdown with `DOMPurify` removed, valid JS | prompts `[1],[!],[!],[!],[2]`; each failing cell shows its error once; toast `3 of 5 cells failed`; the final JS runs (labeled CDN-global removal is test-only) |
| S4-19 | A slow (2 s); press `Shift+F5` during A | B never runs; toast `Run all cancelled after 1 of 2 cells` |

S4-18's `DOMPurify` removal uses `page.evaluate(() => { window.DOMPurify = undefined; })` after boot;
it is a labeled API-boundary manipulation, not an app hook. The JSON/YAML failures need no double.

### 14.4 Negative control

Byte-exact P3-B app (`cbccf97a2c905f1416f4690f27a118935d64edd3`, extracted to `%TEMP%`,
hash-verified) with `NB_APP_PATH`: S4-13 is expected pre-green (legacy order); S4-14…S4-19 must fail
for the intended reasons (false "All cells executed!", live-array skip/no stop, no cancel, swallowed
JSON/YAML/Markdown failures). Any additional pass must be explained and strengthened if possible.

### 14.5 Evidence and definition of done (P3-C)

```text
npx playwright test tests/phase3-c-run-all.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase3-determinism.spec.js tests/phase3-b-pyodide-queue.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase3-c-run-all.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
```

DoD: S4-13…S4-19 green on all four combinations; negative control classified; P3-A/P3-B/P2-A/P2-B
regressions green; full matrix green (use `--workers=4` if the CodeMirror CDN stalls at default
parallelism, recorded as configuration); stability green or environment-only retries recorded;
rollback 2/2; identity recorded; implementation record appended; one cycle-log section; QA then
auditor decide P3-C. G3 is not declared by the coder or QA.

### 14.6 Stop conditions (P3-C)

- a change would require persisting new state, a worker or a dependency;
- mid-cell cancellation would be claimed without real termination (P3-E owns that);
- a row can only pass by relaxing an assertion, adding a fixed test sleep, or skipping;
- the run-all snapshot would need to mutate the notebook model to make a test pass;
- the 120 s per-test budget is exceeded by a row (report; local `test.setTimeout` only).

---

## 15. P3-D addendum — teardown and 50-cycle retention (N06/N07/N18/N19)

Status: **binding addendum for batch P3-D**, dated December 3, 2026, written on `wp/phase1` after
P3-C (implementation `97d8753`; QA remediation `583a63e` + `6c62816` + `e5c1b2a`; independent auditor
decision `188075b` APPROVE, G3 not declared). Rows are numbered **S4-20…S4-25** because
S4-13…S4-19 are P3-C. Governing plan: §6 bullet 5 and Gate G3 (retained detached
listeners/instances must not grow unboundedly across 50 render cycles). G3 remains undeclared.

### 15.1 Gaps addressed

| Gap | Current behavior | Required outcome |
| --- | --- | --- |
| G3-21 | P3-A detaches the CodeMirror change handler and wrapper, but never calls `toTextArea()` and keeps instance references | full disposal: handler off, wrapper removal, refs nulled (CodeMirror 5 has no usable `toTextArea` for div-created editors) |
| G3-22 | preview iframes are dropped by `innerHTML=''`; no explicit frame-document teardown and no count bound | explicit preview teardown on clear/rerender; 50-cycle iframe bound asserted |
| G3-23 | runner iframe and BroadcastChannel are process-lifetime by design | measured, not removed: exactly one of each across 50 cycles/tab switches |
| G3-26 | a rerender re-shows the Markdown editor even after a successful render | transient editing visibility honoured across rerenders |

### 15.2 Design

**A. Full CodeMirror disposal.** Add `disposeCellInstance(inst)`:

1. `editor.off('change', changeHandler)`;
2. remove the wrapper element if it is still attached;
3. `disposeOutput(inst.outputEl)` (preview teardown);
4. null `editor/card/outputEl/headerEl/cellData/changeHandler`.

**Implementation note:** this app constructs editors on a `div` (`CodeMirror(wrap, opts)`), and CodeMirror 5 has no
`destroy()`/usable `toTextArea()` for that construction. The effective teardown is the handler detach,
the wrapper removal and the reference nulling; P3-A already detached the handler and removed the
wrapper in `renderCells`, so P3-D makes that the single disposal path, adds the output teardown and
reference nulling, and the 50-cycle rows lock the resulting invariants. Reference nulling itself is
not directly observable; the observable checks are wrapper connectivity, detached-editor handler
counts, the global listener balance, and the DOM editor/frame counts.

`renderCells` calls it for every instance before `cellInstances.clear()`. The function is the only
teardown path (no second dispose route).

**B. Preview teardown.** Add `disposeOutput(outputEl)`: blank each `iframe.srcdoc` in a `try/catch`,
then remove the output children. Use it in run start, per-cell Clear Output, Clear All, and in
`disposeCellInstance`. The single global `message` resize listener stays global (never per-iframe).

**C. Markdown visibility.** On a successful `executeMarkdown`, set `cell.isEditingMd = false`; the
view's dblclick sets it true. `renderCells` hides `.cell-editor-wrap` after restoring a Markdown
`outputModel` when `isEditingMd` is false. This is transient state only (never persisted/exported).

**D. Contracts unchanged.** No new persisted field, storage key, schema, export, Studio Bus, worker,
dependency or test hook. The single JS runner frame and BroadcastChannel are deliberately not
recreated. Output formatting and all P2-A/P2-B/P3-A/P3-B/P3-C semantics are unchanged.

**E. Non-goals.** No granular/diff render (the handoff says "only where safe"; not required for the
retention bound), no worker migration, no change to preview sandbox attributes.

### 15.3 Tests — S4-20…S4-25 (`tests/phase3-d-retention.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed test sleeps. Harness instrumentation
(init scripts / post-boot wrappers, not app hooks) tracks CodeMirror instances and their `on/off`
change handlers, global `EventTarget.addEventListener/removeEventListener` balance,
`BroadcastChannel` constructions, runner frames and preview iframes. Cycles use real UI operations
(between-cell adder, action buttons, tabs).

| Row | Scenario | Assertions |
| --- | --- | --- |
| S4-20 | 50 × (add a JS cell below, delete it), instrumentation installed before page scripts | after the loop one `.notebook-cell` and one `.CodeMirror`; only the live wrapper connected; no change handler left on a detached editor; global listener net growth ≤ 2; no page error (retention bound: P3-A already detached/removed, this locks it) |
| S4-21 | 50 × (run an HTML cell, clear its output) | at most one `.html-preview-frame` while rendered and zero after clear; zero preview iframes in `#cellsList` at the end; placeholder on restore (no accumulation) |
| S4-22 | 50 delete/add cycles with the listener counter | net `add - remove` growth ≤ 2 versus the post-boot baseline; no detached `.CodeMirror` wrappers in the document |
| S4-23 | 50 cycles + several tab switches | exactly one `[data-nb-js-runner]` frame and one `BroadcastChannel` constructed in total; the channel is not recreated per render |
| S4-24 | delete a cell whose editor was created after boot | the deleted editors' wrappers are disconnected and their change handlers detached; one live editor remains and the remaining cell still accepts edits |
| S4-25 | Markdown cell rendered, then rerendered/edited | editor hidden after render and after a rerender; dblclick shows it; a further rerender keeps it shown while editing; a re-run hides it again |

Expected negative control (byte-exact P3-C app, blob `1ac6fd30…`): **S4-25 fails** (Markdown
visibility is not modelled); S4-20/21/22/23/24 are pre-green bounds/locks because P3-A already
detached handlers/removed wrappers and the iframe/frame/channel invariants already hold. The
observable P3-D delta is the Markdown fix, the explicit preview-document blanking and the
code-reviewed reference nulling; the 50-cycle rows prove the bounds hold after 50 cycles.

### 15.4 Evidence and definition of done (P3-D)

```text
npx playwright test tests/phase3-d-retention.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase3-c-run-all.spec.js tests/phase3-b-pyodide-queue.spec.js tests/phase3-determinism.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list
npx playwright test tests/phase3-d-retention.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
```

DoD: S4-20…S4-25 green on all four combinations; negative control classified with pre-green locks
explained; P3-A/B/C/P2-A/P2-B regressions green; full matrix green at `--workers=4` if the CDN
stalls; stability green or environment-only retries recorded; rollback 2/2; identity recorded;
implementation record appended; one cycle-log section; QA then auditor decide P3-D. G3 is not
declared by the coder or QA.

### 15.5 Stop conditions (P3-D)

- a change would require persisting new state, a worker, a dependency, or recreating the single
  runner frame/BroadcastChannel;
- the 50-cycle rows exceed the 120 s per-test budget at 50 cycles (report; local `test.setTimeout`
  only, never reduce the cycle count);
- a row can only pass by relaxing an assertion, adding a fixed test sleep, or skipping;
- a teardown would break CodeMirror input, Markdown editing, or preview rendering for the visible
  cell.

---

## 16. P3-E addendum — SQL scope/reset/row cap, runtime timeouts, documented limits (N19)

Status: **binding addendum for batch P3-E**, dated December 3, 2026, written on `wp/phase1` after
P3-D (implementation `51065de`, QA remediation `a224076` + `7bbcf12`, independent auditor
`343d04c` APPROVED WITH FINDINGS, G3 not declared). Rows are numbered **S4-26…S4-30** because
S4-20…S4-25b are P3-D. Governing plan: §6 bullets 6 and 7 and Gate G3. G3 remains undeclared.

### 16.1 Gaps addressed

| Gap | Current behavior | Required outcome |
| --- | --- | --- |
| G3-19 | one app-wide sql.js DB, never closed/reset; synchronous `db.exec`; unbounded rows | documented scope, a reset command, and a rendered-row cap |
| G3-17 | a pending JS run (never-resolving promise, host-detach, `Promise.then` sabotage) stays `[*]` forever | host-side per-run timeout that marks the realm dead fail-closed; documented sync-loop limit |
| G3-18 (loader) | Pyodide CDN/loader can hang indefinitely | bounded loader wait with a clear failure and a clean retry |
| G3-20 | Python/SQL output is unbounded | SQL render cap; Python limits documented (no cancellation claimed) |

### 16.2 Design

**A. SQL scope, reset and row cap.**

- Documented scope: one app-wide sql.js database is shared by every notebook/cell until reload or
  reset; schema/data are not per-notebook. There is no per-notebook isolation.
- `resetSqlDatabase()`: `close()` the current `sqlJsDb` if present, set `sqlJsDb = null` and
  `sqlJsInitPromise = null`, and toast `SQL database reset`. Exposed as the command-palette entry
  **Reset SQL Database** (category Run). The next SQL run creates a fresh empty database.
- `SQL_ROW_LIMIT = 500`: each result renders at most 500 rows; when truncated, append exactly
  `… N more rows not shown (limit 500)` after the table. The query still executes fully; only the
  rendered rows are capped. `db.exec` remains synchronous (no cancellation claimed).

**B. JS pending-run timeout (fail-closed).**

- `JS_RUN_TIMEOUT_MS = 10000`; `JS_RUN_TIMEOUT_ERROR = 'JavaScript execution timed out; reload the
  page'`.
- `runInJsSandbox` arms a host timer per run. On timeout it removes the pending entry, rejects that
  run with the timeout error and calls the existing fail-closed death path with the timeout reason,
  so any other pending run is rejected and every later run gets
  `JavaScript sandbox was terminated; reload the page` until reload. The single runner frame is
  never recreated.
- A **synchronous** infinite loop in the sandbox blocks the shared renderer thread, so the host
  timer cannot fire. That is documented as a limit (a worker would be required); P3-E only closes
  the pending/never-settling vectors named in the plan.

**C. Pyodide loader timeout.** `PYODIDE_LOAD_TIMEOUT_MS = 30000`;
`PYODIDE_LOAD_TIMEOUT_ERROR = 'Pyodide load timed out; reload the page'`. `getPyodide` arms a timer
around the script load + `loadPyodide`; on timeout it hides the banner, records the timeout once in
the Python log (the failed run adds its normal cell error entry), clears
`pyodideLoadingPromise` (so a retry is possible) and rejects. A late loader success may still set the
instance; a subsequent run may then succeed. No sink is assigned by the loader.

**D. Documented limits.** Python runs cannot be cancelled (a pending Python run keeps its `[*]` and
blocks later Pyodide work through the P3-B queue, but JS cells still run); `db.exec` is synchronous
and cannot be interrupted; the SQL row cap bounds only rendering; no Python hard timeout is claimed.

**E. Contracts unchanged.** No new persisted field, storage key, schema, export, Studio Bus, worker,
dependency or test hook. P3-A/B/C/D semantics are unchanged; successful output formatting is
unchanged (the SQL cap only truncates rendered rows with a note).

### 16.3 Tests — S4-26…S4-30 (`tests/phase3-e-runtime-limits.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`. SQL rows use the labeled sql.js double
(extended backward-compatibly with `scope` and `rows` options; real sql.js remains outside the
matrix). Timeout rows use Playwright's page clock to fast-forward the host timers instead of waiting
30 s. The Pyodide double gains `hangFirstLoad`.

| Row | Scenario | Assertions |
| --- | --- | --- |
| S4-26 | nbA creates a table; nbB selects it; palette Reset SQL Database; nbB selects again | nbB sees the table before reset (app-wide scope); after reset the select fails `[!]` with `no such table`; the double records one `close()` |
| S4-27 | SQL returning 600 rows | exactly 500 rendered body rows; note `… 100 more rows not shown (limit 500)`; no page error |
| S4-28 | JS cell awaiting a never-settling promise; clock fast-forward 10 s | `[!]` with `JavaScript execution timed out; reload the page`; one runner frame; the next JS run is `[!]` with `JavaScript sandbox was terminated; reload the page` |
| S4-29 | Pyodide `hangFirstLoad`; clock fast-forward 30 s; then retry | first run `[!]` with `Pyodide load timed out; reload the page`; second run succeeds with its own output at `[1]`; no sink leak |
| S4-30 | Pyodide run that never resolves; a JS cell then runs; reload | the Python cell stays `[*]` (no cancellation claimed); the JS cell commits; after reload the Python cell is `[ ]` (no persistence) |

Negative control: byte-exact P3-D app (`43b84e3a53026fa7c7b598312a590eae3b2038a0`, `%TEMP%`,
hash-verified): S4-26/27/28/29 must fail (no reset, no cap, no timeouts); S4-30 is a documented lock
(the pending behavior already exists).

### 16.4 Evidence and definition of done (P3-E)

```text
npx playwright test tests/phase3-e-runtime-limits.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase3-d-retention.spec.js tests/phase3-c-run-all.spec.js tests/phase3-b-pyodide-queue.spec.js tests/phase3-determinism.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list
npx playwright test tests/phase3-e-runtime-limits.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
```

DoD: S4-26…S4-30 green on all four combinations; negative control classified (S4-30 lock explained);
P3-A/B/C/D/P2-A/P2-B regressions green; full matrix green at `--workers=4`; stability green or
environment-only retries recorded; rollback 2/2; identity recorded; implementation record appended;
one cycle-log section; QA then auditor decide P3-E. G3 is not declared by the coder or QA.

### 16.5 Stop conditions (P3-E)

- a change would require a worker, a new dependency, or persisting anything new;
- the JS runner frame would have to be recreated to satisfy a timeout (the contract marks it dead);
- a timeout would need to interrupt a synchronous loop (document, do not claim);
- a row can only pass by relaxing an assertion, adding a fixed test sleep, or skipping;
- the 120 s per-test budget is exceeded (report; local `test.setTimeout` only).

---

## 17. P3-F addendum — static guards, documentation, final evidence package (G3)

Status: **binding addendum for batch P3-F**, dated December 3, 2026, written on `wp/phase1` after
P3-E (implementation `68d0841`, QA `3416c4c` PASS WITH FINDINGS, independent auditor `e96c7af`
APPROVE WITH FINDINGS; G3 not declared). Rows are numbered **S4-31…S4-33** (S4-26…S4-30 are P3-E).
This is the final Phase 3 batch: it adds source guards, documentation and the final evidence package;
it must not change the app.

### 17.1 Scope

Plan §6 and Gate G3 evidence package: static guards for the Phase 3 invariants (ownership/commit
gate, disposal before clear, run-all policy, serialized Pyodide queue, timeouts, SQL cap/reset,
Markdown gate, single runner frame/BroadcastChannel, no test hooks), test-suite hygiene, and
documentation/identity consistency. Full matrix, stability, rollback and `--list` are re-run on the
final candidate for the auditor package.

### 17.2 Design

**A. Static source guards (`tests/phase3-f-static-guards.spec.js`, origin-independent).** The spec
reads the repository app source and asserts:

1. `disposeCellInstance`/`disposeOutput` exist; `renderCells` calls `disposeCellInstance(inst)`
   before `cellInstances.clear()`; per-cell Clear Output and Clear All call `disposeOutput`.
2. `runCell` returns `commitRun(...)`; `commitRun` contains the generation check, the
   view-changed/edited checks and the `__rendered` duplicate-log guard.
3. `runAllCells` captures `nb.cells.slice()` and awaits `runCell(...)`; the five summary strings are
   present; the Stop/`Shift+F5` path exists.
4. `createOutputContext` takes the `isLive` guard; `runPyodideExclusive` exists.
5. The single runner frame (`data-nb-js-runner`) and the single `new BroadcastChannel(` appear
   exactly once.
6. `JS_RUN_TIMEOUT_MS = 10000`, `PYODIDE_LOAD_TIMEOUT_MS = 30000`, `SQL_ROW_LIMIT = 500`,
   `Reset SQL Database`, and the Markdown `hasMarkdownSource` gate are present.
7. No `window.__nb*` test hooks and no `.skip(`/`.only(` in the app.

No UI interaction: this is a source guard, run once per browser project (like the P2-B static row).

**B. Test-suite hygiene (`S4-32`).** Read every `tests/phase3-*.spec.js` and assert no `.skip(`,
`.only(`, `test.fixme(`, or `page.waitForTimeout(`. The pre-existing helper `switchToTab` 120 ms
settle is outside the Phase 3 specs and stays as documented harness behavior.

**C. Documentation and identity (`S4-33`).** Compute the app's CRLF SHA-256 and git blob hash (SHA-1
over `blob <LF-length>\0<LF-content>`) at test time and assert the implementation record contains
both, plus the final byte/CRLF/line identity. Assert the trust model carries a Phase 3 section
covering run ownership/generation, the Pyodide queue, run-all policy, teardown/retention, SQL
scope/reset/cap, and the JS/Pyodide timeouts and documented limits, and that the record keeps the
"Gate G3 ... undeclared" status until the auditor declares it.

**D. Documentation update.** Extend `docs/security/Notebook_Studio_Trust_Model.md` with a Phase 3
section and status (implemented through P3-E; P3-F guards; G3 pending the final audit), and update
the non-guarantees list to the Phase 3 limits (no CPU/time limit; pending Python; synchronous JS
loop; synchronous `db.exec`; labeled doubles). Record §6 holds the final evidence table and the G3
evidence map.

**E. No application change.** P3-F must not change `scripts/notebook-studio.html`; the final app
identity is frozen at the P3-E + P3-D-residual build.

### 17.3 Rows

| Row | Assertion |
| --- | --- |
| S4-31 | All source markers/order above are present, the runner frame and BroadcastChannel are single, the constants/strings exist, and there are no app test hooks or kill-switches. |
| S4-32 | Every Phase 3 spec is free of `.skip`/`.only`/`fixme` and fixed test sleeps. |
| S4-33 | The record contains the computed app SHA-256 and git blob hash plus the final identity, and the trust model documents the Phase 3 boundaries and limits; G3 is still recorded as undeclared. |

These are static locks: they do not need a `NB_APP_PATH` negative control (the runtime negative
controls for P3-A…E are already recorded). If a marker is removed, the row fails with the exact
missing invariant.

### 17.4 Final evidence package

```text
npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list
npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
```

DoD: S4-31…S4-33 green on both browsers; P3-A…E suites green (P3-A 28, P3-B 24, P3-C 28, P3-D 32,
P3-E 20); P2-A/P2-B green; full matrix green at `--workers=4` (use it if the CDN stalls); stability
green or environment-only retries recorded; rollback 2/2; `--list` count recorded; app identity
unchanged from P3-E (no app edit); record §6 and the trust model updated; one cycle-log section. QA
then the independent auditor decide P3-F and **G3**. G3 is declared only by the auditor.

### 17.5 Stop conditions (P3-F)

- any P3-F change would modify the app (the final identity must stay frozen);
- a static guard can only pass by weakening its assertion or by test-only app hooks;
- a documentation/identity check cannot be made exact (report, do not hardcode a stale figure);
- the final full matrix cannot be reproduced without counting a timeout/flake as a pass.
