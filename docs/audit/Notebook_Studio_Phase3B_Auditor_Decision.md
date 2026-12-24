# Notebook Studio — Phase 3 P3-B independent auditor decision (N06/N07; Gate G3 evidence status)

Auditor: independent (spawned reviewer; not the P3-B coder and not QA/QC). Date: 2026-12-03.
Branch `wp/phase1`, repository `C:\Git\notebook_studio`. Chain reviewed:
`9b1e28c` (Phase 2 complete, `origin/wp/phase1`, Gate G2) → `b3a6d79` (Phase 3 handoff) →
`bdf1d13` (P3-A implementation) → `a4ea19e` (P3-A QA remediation) → `5b9e7a5` (P3-A auditor
decision) → `2613749` (P3-B binding addendum) → `e76840c` (P3-B implementation) → `b518099`
(QA report) → `057b1db` (QA-P3B-01/02/03 remediation) → `bc3ced2` (QA re-verification) →
`7b5b1c7` (QA-P3B-03/04/05 follow-up) → HEAD `95bb856` (QA closure). Governing documents:
`notebook_studio_remediation_plan.md` §6 and Gate G3 (blob `9941b6ba…`, byte-unmodified);
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` §13 (blob `75837c04…`, including §13.6);
`docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` §2 (including §2.6.1/§2.6.2);
`docs/audit/Notebook_Studio_Phase3B_QAQC.md`; prior format
`docs/audit/Notebook_Studio_Phase3_Auditor_Decision.md`.

Application under review: `scripts/notebook-studio.html`, git blob
`cbccf97a2c905f1416f4690f27a118935d64edd3`, SHA-256
`A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF`, 201,464 bytes, 5,058 CRLF
pairs, 5,059 lines — all independently re-derived before and after every run (§3, §13).

**P3-B decision: APPROVE WITH FINDINGS.** The queue/sink/inspector/installer change implements
handoff §13 and contains no application defect found by source review, the required matrix, the
negative control, or my own mutants. Three findings (AUD-P3B-01..03) are test-window
robustness/fixture non-coverage/documented limits, all non-blocking. QA-P3B-01..05 are
independently confirmed closed.

**Gate G3 status: NOT DECLARED.** P3-B supplies the concurrent-Python/sink/inspector/installer
clause. Run-all policy (P3-C), 50 render cycles and retained-resource measurement (P3-D), SQL
scope/timeouts and Python/JS timeouts (P3-E), and the static-guard/documentation package (P3-F)
remain unimplemented and unverified. Neither the coder, QA nor this report declares G3.

---

## 1. Decisions

### 1.1 P3-B (N06/N07): APPROVE WITH FINDINGS

The change implements handoff §13 correctly and completely for its scope:

- `runPyodideExclusive` attaches the next task to **both** fulfilment and rejection
  (`pyodideQueue.then(task, task)`), keeps the tail alive
  (`pyodideQueue = result.then(noop, noop)`) and returns the original `result` to the caller, so a
  rejected loader/run does not wedge the queue while the caller still sees the rejection.
- `executePython` executes its **whole** sequence (`getPyodide`, optional matplotlib load + AGG
  bootstrap, user code, `captureMatplotlibFigures`) inside one queued task; `activeOutputSink` is
  assigned only after `getPyodide()` resolves and cleared in `finally`. `captureMatplotlibFigures`
  calls `py.runPythonAsync` directly and never re-enters the queue (no nested-queue deadlock).
- `updateVariableInspector` queues its Python snapshot, captures a monotonic `inspectorSeq` before
  any await, never assigns the sink, and drops a render when a newer refresh started, the drawer
  closed, or the captured body is detached. A newer refresh wins; a late older snapshot cannot
  repaint.
- `installPyPackage` queues `getPyodide` + `loadPackage('micropip')` + `pyimport` + `install`, so
  installs cannot interleave with runs or snapshots.
- The app diff (`5b9e7a5..HEAD`, 61 insertions / 27 deletions, six hunks) is confined to the queue,
  the Python sink, the inspector sequence and the installer. No storage key, `schemaVersion`,
  export, Studio Bus, P2-B runner, output formatting, persisted field or test-only hook changed.

Independently measured evidence (all commands in §2): P3-B **24/24**; negative control **20 failed /
4 passed on two consecutive runs** (only S4-10 passes); P3-A **28/28**; P2-B **66/66**; P2-A
**82/82**; full committed matrix **434/434** at `--workers=4`; P3-B stability
(`--repeat-each=5`) **120/120**; rollback **2/2**; `--list` **434 tests in 8 files**; inline script
**158,284 chars**; spec/helpers parse; `git diff --check` clean. My own de-queued mutant fails
S4-07/S4-12 **8/8**; the `inspectorSeq`-guard mutant fails S4-11 **4/4**; a duplicate-row mutant
fails S4-11 **4/4**. The application is correct.

### 1.2 Gate G3: NOT DECLARED

Gate G3 (plan §6, verbatim): *"rapid run/re-run, concurrent Python, tab switches, cell deletion and
50 render cycles cannot misattribute outputs or grow retained detached listeners unboundedly. Pass
exact execution traces and retention checks."*

P3-B now supplies the **concurrent Python** clause (plus sink, inspector and installer
serialization) with exact START/END traces and falsified controls. The G3 clauses for run-all,
50 render cycles/retained resources, SQL scope/timeouts and the static-guard package are still
unimplemented. §11 gives the clause-by-clause status. G3 is therefore **NOT DECLARED**.

---

## 2. Method and commands (independently re-derived, not trusted)

1. Read plan §6/G3, handoff §13 in full (including §13.6), record §2 (including §2.6.1/§2.6.2), the
   QA report (including its §14/§15 addenda), and the prior auditor format. Verified the plan and
   handoff blobs at HEAD equal their governing commits (`9941b6ba…` at `9b1e28c`, `75837c04…` at
   `2613749`).
2. Re-derived the application identity from the working tree and git object database; reconstructed
   the pre-P3-B identity from the byte-exact blob and the `%TEMP%` control copy.
3. Read the complete app delta `5b9e7a5..HEAD -- scripts/notebook-studio.html` hunk by hunk (six
   hunks, 61/27), plus `getPyodide` caching/failure reset, `captureMatplotlibFigures`, the P3-A
   `runCell`/`commitRun` guard, every `runPythonAsync`/`loadPackage`/`pyimport` call site, the
   variable-inspector render/empty-state path, and the installer input/button path.
4. Read the `tests/helpers.js` delta (append-only, +76/−0; the existing `installPyodideDouble` is
   untouched) and `tests/phase3-b-pyodide-queue.spec.js` line by line, including
   `.skip`/`.only`/retry/fixed-sleep checks, assertion exactness, the click-time barriers, and the
   `NB_APP_PATH` override for both `file://` and the loopback HTTP server.
5. Ran every required command in fresh Playwright contexts on this machine, background shell only,
   `--reporter=list`, **`--workers=4` throughout**. The coder recorded a mass CodeMirror
   boot-timeout class at default parallelism in this environment (96/434 and 103/434; every affected
   row timed out before app boot, no P3-B assertion failure). I used the reduced-worker
   configuration pre-emptively; **no timeout occurred in any of my runs and none was counted as a
   pass**.
6. Ran the whole negative control twice and three independent mutants of my own (§7/§8); the fixed
   app and all regressions were run before the mutants (the mutants only ever consume `%TEMP%`
   copies); identity and repository state were re-derived after all runs.
7. No app, test, handoff, record, cycle-log, QA-report, prior-report or fixture file was modified.
   Mutants and logs live only under `%TEMP%`; the only committed addition is this report.

Commands (verbatim, from `C:\Git\notebook_studio`; each scoped-spec command used
`--project=chromium --project=firefox`):

```text
npx playwright test tests/phase3-b-pyodide-queue.spec.js --reporter=list --workers=4
$env:NB_APP_PATH='C:\Users\jmc53\AppData\Local\Temp\opencode\notebook-studio-pre-p3b.html'
npx playwright test tests/phase3-b-pyodide-queue.spec.js --reporter=list --workers=4   # control x2
npx playwright test tests/phase3-determinism.spec.js --reporter=list --workers=4
npx playwright test tests/phase2b-js-isolation.spec.js --reporter=list --workers=4
npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --reporter=list --workers=4
npx playwright test --reporter=list --workers=4                                       # full matrix
npx playwright test tests/phase3-b-pyodide-queue.spec.js --repeat-each=5 --reporter=list --workers=4
npx playwright test tests/phase1-rollback.spec.js --reporter=list --workers=4
npx playwright test --list
node tests/check-inline-syntax.mjs
node --check tests/phase3-b-pyodide-queue.spec.js
git diff --check
```

### 2.1 Exact counts

All rows are fresh contexts, Chromium + Firefox, `file://` + loopback HTTP where the spec defines
it. "file/HTTP" are origin-parameterised counts; unsuffixed tests are not origin-parameterised
(static guards, rollback). No timeout is included as a pass.

| # | Check | Total | Chromium | Firefox | file | HTTP | Non-origin | Result |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| A | P3-B queue spec | 24 | 12 pass | 12 pass | 12 pass | 12 pass | 0 | **24 passed** (38.3 s) |
| B | Negative control #1 (pre-P3-B app) | 24 | 10 fail / 2 pass | 10 fail / 2 pass | 10 fail / 2 pass | 10 fail / 2 pass | 0 | **20 failed / 4 passed** (39.8 s) |
| C | Negative control #2 (pre-P3-B app) | 24 | 10 fail / 2 pass | 10 fail / 2 pass | 10 fail / 2 pass | 10 fail / 2 pass | 0 | **20 failed / 4 passed** (45.5 s) |
| D | P3-A determinism | 28 | 14 pass | 14 pass | 14 pass | 14 pass | 0 | **28 passed** (31.2 s) |
| E | P2-B JS isolation | 66 | 33 pass | 33 pass | 32 pass | 32 pass | 2 (S3-12) | **66 passed** (50.8 s) |
| F | P2-A security + QA strengthening | 82 | 41 pass | 41 pass | 40 pass | 40 pass | 2 (S2-12) | **82 passed** (49.5 s) |
| G | Full committed matrix | 434 | 217 pass | 217 pass | 214 pass | 214 pass | 6 (2 rollback + 4 static) | **434 passed** (7.0 m) |
| H | P3-B stability `--repeat-each=5` | 120 | 60 pass | 60 pass | 60 pass | 60 pass | 0 | **120 passed** (3.0 m) |
| I | Rollback compatibility | 2 | 1 pass | 1 pass | — | — | 2 (HTTP only) | **2 passed** (5.3 s) |
| J | `--list` | 434 | — | — | — | — | — | **434 tests in 8 files** |
| K | Inline syntax / spec parse / `git diff --check` | — | — | — | — | — | — | OK — 158,284 chars; exit 0; exit 0; clean |

- Control pass detail: the only four passes in each run are **S4-10** on all four combinations
  (`chromium/file`, `chromium/http`, `firefox/file`, `firefox/http`); every other row failed on every
  combination (§7). This is the expected classification.
- Rollback is a single HTTP test per browser and is not origin-parameterised; the six non-origin
  tests in the full matrix are 2 rollback + 2 `S3-12` + 2 `S2-12`.
- Logs: `%TEMP%\opencode\p3b-audit\*.log`.

---

## 3. Identity

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3-B / P3-A approved blob | `2c130ab9264c6435bb6a6bbec12960d636d62e7e` | `EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285` | 199,845 | 5,024 | 5,025 |
| **P3-B candidate (HEAD `95bb856`)** | **`cbccf97a2c905f1416f4690f27a118935d64edd3`** | **`A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF`** | **201,464** | **5,058** | **5,059** |
| Negative-control temp copy (LF, `%TEMP%`) | `2c130ab9264c6435bb6a6bbec12960d636d62e7e` | `4D6643C36A6ECE339021E08665A558655BB30FBB24986497D082331C80493540` | 194,821 | 0 (5,024 LFs) | 5,025 |

- `git rev-parse HEAD:scripts/notebook-studio.html` and `git hash-object scripts/notebook-studio.html`
  both return `cbccf97a…`; `Get-FileHash -Algorithm SHA256`, byte length, physical CRLF-pair count
  and `Get-Content` line count match exactly, before and after every run.
- `git hash-object --no-filters scripts/notebook-studio.html` returns `c419956b…` (the raw CRLF
  working-tree bytes); the tracked identity is the filtered `cbccf97a…` blob. The temp control is
  the byte-exact LF blob (`git hash-object --no-filters` = `2c130ab…`, SHA `4D6643C3…`), unchanged
  before and after both control runs. Converting that LF control back to CRLF in memory gives
  199,845 bytes / 5,024 CRLF pairs / 5,025 lines / `EFF125B6…`, independently matching the P3-A
  identity row above.
- Rollback fixture `d0dddc01…`, plan `9941b6ba…`, handoff `75837c04…`, P3-A QA report `9ff0c554…`
  are unchanged at HEAD.

---

## 4. Contract and diff review

### 4.1 Diff confinement

`git diff --numstat 5b9e7a5..HEAD -- scripts/notebook-studio.html` is `61 27`; the only commit that
touched the app in this range is `e76840c` (`git log 5b9e7a5..HEAD -- scripts/notebook-studio.html`),
and `git diff e76840c..7b5b1c7 -- scripts/` is empty. The six hunks are exactly:

1. `pyodideQueue` + `runPyodideExclusive` (one chain; next task on both outcomes; caller keeps the
   rejection).
2. `executePython` whole sequence in one queued task; sink after the loader; `finally` clear.
3. `inspectorSeq` declaration.
4. `updateVariableInspector` queued snapshot + pre-await sequence capture.
5. `updateVariableInspector` render guards (sequence, drawer open, `body.isConnected`).
6. `installPyPackage` load/import/install in one queued task.

No hunk touches `toPersistedCell`, storage keys, `schemaVersion`, exports, Studio Bus, the P2-B
runner/message boundary, output formatting, or any persisted/transient cell field. The queue,
`sink` and `inspectorSeq` are module-level runtime variables; nothing new can reach storage or an
export. No `window.__nb*` hook was added; the only `__nb` token remains the pre-existing
`__nb_content__` export-iframe id. `tests/helpers.js` is append-only (+76/−0) and
`tests/fixtures/` is unchanged (`d0dddc01…`); the existing `installPyodideDouble` body is untouched.

### 4.2 Persistence / export / bus / runner

The five-field persistence allowlist, `schemaVersion: 1`, JSON/Markdown/HTML/Jupyter export paths,
Studio Bus keys and the P2-B sandbox runner are byte-unchanged. Passive restore still executes
nothing; JS still runs only in the opaque-origin runner frame. The P2-B `S3-12` and P2-A `S2-12`
static guards and the P2-B behavioural rows are green in my runs (§2). The change is confined to
Pyodide orchestration.

### 4.3 Scope

P3-B claims only the concurrent-Python/sink/inspector/installer serialization class. It does not
claim a switch epoch for P3-A's identity policy, run-all policy, 50-cycle retention, SQL scope, or
Python/JS timeouts. Those remain P3-C..P3-F; §11 records the G3 gaps.

---

## 5. Queue semantics — adversarial source review

- **Failure containment.** `const result = pyodideQueue.then(task, task)` runs the next task after
  either outcome; `pyodideQueue = result.then(function(){}, function(){})` keeps the tail fulfilled;
  `return result` preserves the rejection for the caller. `executePython` is awaited inside
  `runCell`'s `try/catch`; the inspector await and installer await each have their own `try/catch`.
  No unhandled-rejection path was found. S4-10 verifies a first-loader rejection followed by a
  successful retry with `trackErrors(...).expectNone()`.
- **Sink lifetime.** Inside the run task: `await getPyodide()` first, then `activeOutputSink = ctx`,
  then `try { … } finally { activeOutputSink = null; }`. A loader rejection happens before the
  assignment, so no sink survives; a code/package/plot error still runs `finally`. Because every
  operation is serialized, no other task can replace the sink mid-run. The inspector and installer
  never assign it, so their Python stdout (if any) is dropped, never cross-routed. This is the
  intended conservative failure and is covered by the control's S4-08 symptom
  (`INSPECT-STDOUT` routed on the pre-P3-B app) versus the fixed app's purity assertion.
- **No nested queue.** `captureMatplotlibFigures` calls `py.runPythonAsync` directly and is invoked
  inside the already-running task; the AGG bootstrap likewise. Neither calls
  `runPyodideExclusive`, so the §13 deadlock hazard is absent. The mutants and 24/24 fixed run
  complete inside budget; no deadlock was observed.
- **Loader caching.** `getPyodide` keeps `pyodideLoadingPromise`, resets it to `null` **before**
  rejecting, and both callers (run and install) are queued, so concurrent first loads cannot occur
  and the queue neither caches nor masks a loader rejection. S4-10 exercises exactly this path.
- **Inspector early-return when `pyodideInstance` is null.** If the drawer is not open or the body
  is absent the function returns before doing anything; with a loaded drawer and no Pyodide instance
  it skips the Python branch, still increments `inspectorSeq`, awaits `requestJsVarsSnapshot()` and renders JS-only rows
  after the guards. It does not queue, does not assign a sink and cannot race a run; a later run's
  commit refresh increments the sequence and supersedes it. No defect.
- **Inspector sequence.** `mySeq = ++inspectorSeq` is captured before any await; after the Python
  snapshot and the JS snapshot the function returns without rendering when `mySeq !== inspectorSeq`,
  the drawer closed, or the captured body is detached. A queued superseded snapshot still executes
  (it cannot be cancelled once queued), but its only effect is a discarded render. No stale repaint.
- **Installer ordering.** The entire load/import/install sequence is one queued task and the button
  is disabled around it. S4-12's exact sequence `START A, END A, loadPackage, install` and the
  de-queued mutant's `START A, loadPackage, install, END A` isolate the queue as the serializer. A
  long run delays a queued install (documented residual), but cannot interleave.
- **Residual failure modes (documented, not defects).** A hung task blocks the queue behind it (no
  cancellation/timeout; P3-E); code that already executed keeps shared `__main__`/sql.js/`nbVars`
  side effects (AUD-P3A-02); stdout emitted after a run's `finally` is dropped rather than
  misrouted. P3-A's identity-based switch-back policy is unchanged (AUD-P3A-01; P3-D owns the
  epoch/stress decision).

No application defect was found in the queue/sink/inspector/installer change.

---

## 6. Test integrity

| Row | Requirement (handoff §13.3) | Independent check | Result |
| --- | --- | --- | --- |
| S4-07 | Two back-to-back Python runs do not interleave; each cell exact output; prompts; no error | Real Run buttons; A 3 s, B 150 ms; `START A, END A, START B, END B`; exact `['A-STDOUT','Out: A-RESULT']` / `['B-STDOUT','Out: B-RESULT']`; prompts `[1]`/`[2]`; `clickAt < END A`; `expectNone` | present; overlap is causal |
| S4-08 | Inspector refresh during a run cannot write into the run output; inspector still refreshes | Slow run 3 s; manual refresh; output exactly `['RUN-STDOUT','Out: RUN-RESULT']`, no marker; three `INTROSPECT_END` completions (open + manual + post-commit auto); row set `['inspected']`; `refreshAt < END RUN` | present; the three-completion guard is non-vacuous; see AUD-P3B-01 for the narrow 200 ms emission caveat |
| S4-09 | Shared `__main__` ordering; later cell sees the earlier assignment | A 3 s sets `x=41`; B `print(x+1)`; exact order; B output exactly `['42']`; prompts `[1]`/`[2]`; `clickAt < END A`; `expectNone` | present; causal |
| S4-10 | Loader failure leaves no sink; next run clean | First run `[!]` with `PY-LOAD-FAILED (double)` and no `AFTER-LOAD`; second run `[1]` with exactly `['AFTER-LOAD','Out: OK']`; `expectNone` | present; explicitly the pre-green regression lock (it passes on the control, as intended) |
| S4-11 | Older delayed snapshot never wins; newest renders; row count exact | MutationObserver render log + snapshot completion timestamps; final render at/after the last `INTROSPECT_END` contains `BARRIERVAR`, not `OLDVAR`; `OLDVAR`/`NEWVAR` never appear in **any** render; exact row set `['BARRIERVAR']` | present; guard-isolating (mutants §8) |
| S4-12 (additive) | Installer shares the queue; no interleave | Exact `START A, END A, loadPackage, install`; pure run output; install toast; `installAt < END A` | present; control and de-queued mutant fail it when not queued |

- No `.skip`, `.only`, `test.fixme`, retry or `waitForTimeout` exists in the P3-B spec; the only
  timer is `test.setTimeout(120000)` (permitted by §13.5). Every row drives real app buttons and
  asserts real DOM text; `pyQueueLog` is harness instrumentation used as a completion barrier, not
  an app API. Local retries are 0 (`playwright.config.js`).
- The labeled double replaces only `window.loadPyodide`, presents the API surface the app uses
  (`loadPackage`, `pyimport`, `runPythonAsync`, stdout/stderr options), records ordered `START/END`
  with page-clock timestamps, delays per code tag, can fail the first load, and answers the real
  introspection snippet with configurable snapshots. It does **not** force ordering: the de-queued
  mutant reproduces interleaving and cross-routing (§8). It is an API-boundary fixture, not an app
  hook; the existing `installPyodideDouble` is byte-identical.
- The 3 s windows and click-time barriers are meaningful: `clickAt`/`refreshAt`/`installAt` are
  recorded in the page immediately after the triggering click, so a value `< END A` proves the click
  was dispatched before A's end. On the pre-P3-B app the triggered operation starts in the click
  handler's microtasks, so a missed overlap now fails instead of passing (verified by both controls'
  intended assertion failures, not barrier failures). S4-07/S4-09 still assert registration
  (`not.toBe('[ ]')`) in addition to the barrier, not as a substitute.
- S4-11's observer records settled body text after each synchronous rebuild; the final render is
  selected causally (`r.t >= lastEnd`), not by a fixed sleep. The never-rendered assertions make the
  `inspectorSeq` guard falsifiable, not just the queue.
- Remediation only widened delays and added assertions; no assertion was removed or weakened
  (`057b1db` +40/−5 and `7b5b1c7` +10 in the spec are delay values, comments and new assertions).

## 7. Negative control (required, byte-exact pre-P3-B app)

Fixture: the byte-exact P3-A app from blob `2c130ab9264c6435bb6a6bbec12960d636d62e7e`, extracted to
`%TEMP%\opencode\notebook-studio-pre-p3b.html` (LF, 194,821 bytes, SHA-256 `4D6643C3…`), run through
`NB_APP_PATH` (both `file://` and the loopback HTTP server). The temp blob was `2c130ab…` before and
after both runs; it is only read. `NB_APP_PATH` was removed after each run.

CF = Chromium `file://`, CH = Chromium HTTP, FF = Firefox `file://`, FH = Firefox HTTP. Each cell is
the observed outcome (failure line in parentheses).

| Row | CF | CH | FF | FH |
| --- | --- | --- | --- | --- |
| S4-07 | fail (124) | fail (124) | fail (124) | fail (124) |
| S4-08 | fail (185) | fail (185) | fail (185) | fail (185) |
| S4-09 | fail (226) | fail (226) | fail (226) | fail (226) |
| S4-10 | **pass** | **pass** | **pass** | **pass** |
| S4-11 | fail (326) | fail (326) | fail (326) | fail (326) |
| S4-12 | fail (372) | fail (372) | fail (372) | fail (372) |

Totals: **20 failed / 4 passed on each of two runs** (Chromium 10F/2P, Firefox 10F/2P; `file`
10F/2P, HTTP 10F/2P). The four passes are S4-10 only, the documented pre-green regression lock. All
failures are assertion failures at the intended lines; there were **zero timeouts**.

Observed pre-P3-B symptoms (both runs):

| Row | Symptom |
| --- | --- |
| S4-07 / S4-09 | `START A, START B, END B, END A` — two overlapping `runPythonAsync` calls; B runs before A |
| S4-08 | run output `[INSPECT-STDOUT, RUN-STDOUT, Out: RUN-RESULT]` — the inspector's stdout was routed into the running cell |
| S4-11 | final post-barrier render `OLDVARpythonint1` — the 900 ms older snapshot rendered last |
| S4-12 | `START A, loadPackage, install, END A` — micropip interleaved with the running cell |

These are the intended P3-B symptoms and the strongest evidence that the queue, the sink ownership
and the inspector sequence are real. The barrier assertions (`clickAt`/`refreshAt`/`installAt < END
A`) passed on both control runs; the failures are the order/purity/render assertions, not a missed
overlap.

## 8. Independent mutants (non-vacuity)

All mutants are temp copies under `%TEMP%`; the repository app blob stayed `cbccf97a…`. Each is a
single-hunk edit relative to the candidate.

| Mutant | Change | Rows | Result |
| --- | --- | --- | --- |
| de-queued | `runPyodideExclusive` body replaced by `return Promise.resolve().then(task);` (+1/−3) | S4-07 + S4-12 | **8/8 failed**: S4-07 `START A, START B, END B, END A` (line 124); S4-12 `START A, loadPackage, install, END A` (line 372) |
| no-seq-guard | `if (mySeq !== inspectorSeq) return;` → `if (false) return;` (1/1) | S4-11 | **4/4 failed** at line 332: `OLDVAR` rendered transiently; the queue alone is insufficient |
| duplicate-row | extra `body.appendChild(item.cloneNode(true));` (+1/0) | S4-11 | **4/4 failed** at line 337: `['BARRIERVAR','BARRIERVAR']` |

The de-queued mutant shows the double does not enforce order by itself; the queue is the serializer.
The no-seq-guard and duplicate-row mutants show S4-11 isolates the `inspectorSeq` guard and the
exact row count, closing QA-P3B-03/05 non-vacuously.

---

## 9. QA finding closure (independently verified)

| Finding | QA status | Independent evidence | Auditor status |
| --- | --- | --- | --- |
| **QA-P3B-01** — negative control not a deterministic S4-07 falsifier (Medium, test-side) | Closed (§14) | S4-07/08/09/12 use 3 s first-run delays and record `clickAt`/`refreshAt`/`installAt`, asserting it precedes the first run's `END`; both my controls are **20/4** with S4-07/08/09/11/12 failing 4/4 each and no barrier failure; targeted S4-07 is deterministic at 20/20 in QA's record; fixed app 24/24 and stability 120/120 | **CLOSED** |
| **QA-P3B-02** — "20/4" was categorical, not attempt-level (Low, docs) | Closed (§14) | Record §2.6 and cycle log now state 19/5 once (pre-hardening), 20/4 otherwise, targeted S4-07 20/20, and post-remediation 20/4 on two consecutive runs; my two controls are 20/4 | **CLOSED** |
| **QA-P3B-03** — S4-11 missing "row count exact" (Low, tests) | Closed (§15) | S4-11 line 337 `expect(names).toEqual(['BARRIERVAR'])`; duplicate-row mutant fails 4/4 at line 337 | **CLOSED** |
| **QA-P3B-04** — record claimed a row-set assertion that was on S4-08, not S4-11 (Low, docs) | Closed (§15) | Record §2.6.1 states the first remediation misplaced it on S4-08 and it is now on S4-11; S4-08 keeps its own `['inspected']` (line 188); committed diff matches | **CLOSED** |
| **QA-P3B-05** — S4-11 did not isolate the `inspectorSeq` guard (Low/Informational, tests) | Closed (§15) | S4-11 lines 331–333 assert `OLDVAR`/`NEWVAR` never appear in **any** render; my guard-removal mutant fails 4/4 at line 332; clean app 4/4 | **CLOSED** |

No QA finding was softened; the pre-remediation 19/5 observation remains in the record as history,
and the closed state is backed by my own two control runs, the fixed matrix, stability and mutants.

---

## 10. Findings (AUD-P3B-*)

### AUD-P3B-01 — S4-08's control barrier is click-time only while the injected marker is emitted 200 ms later — **Low** (test-side, non-blocking)

**Evidence.** S4-08's manual snapshot is configured with `delay: 200` and `stdout: 'INSPECT-STDOUT'`
(`tests/phase3-b-pyodide-queue.spec.js` 145–149). On the pre-P3-B app the inspector's
`runPythonAsync` starts concurrently with the run; the double emits `INSPECT-STDOUT` 200 ms after the
snapshot starts, and the app's stdout callback routes it only while `activeOutputSink` is non-null.
The row's barrier is `expect(refreshAt).toBeLessThan(endRun.t)` (line 183). A click that lands less
than 200 ms before `END RUN` satisfies the barrier, but the marker is emitted after the run's
`finally` clears the sink and is dropped, so every S4-08 assertion could pass on the pre-P3-B app.
This is a theoretical false-pass window, not observed: both my control runs failed S4-08 on all four
combinations at line 185, and QA's two runs did the same.

**Assessment.** The fixed app and the queue properties are not in question. This is a control
robustness gap narrower than QA-P3B-01 (which was observed; this one was not). The other overlap
rows are sufficient as written: S4-07's second run, S4-09's second execution and S4-12's install all
begin promptly in the click handler's microtasks (before A's 3 s timer can fire once `clickAt < END
A` is established), so their click-time barrier is effectively sufficient; S4-08 alone has the
200 ms inner emission.

**Recommendation (test-only, not required for P3-B).** Either make the manual snapshot emit its
marker immediately (`delay: 0`) so the click-time barrier is sufficient, or assert a margin
(`refreshAt + 250 < endRun.t`) while keeping every existing assertion. Re-run the control and record
the attempt-level result. Do not weaken the purity or row-set assertions.

### AUD-P3B-02 — The labeled API-boundary double does not exercise the real Python runtime — **Informational** (declared non-coverage)

**Evidence.** Every P3-B row replaces `window.loadPyodide` with `installPyodideQueueDouble`; no real
Pyodide, matplotlib or micropip is downloaded. The double models the API surface the app uses and
the shared-namespace ordering with a per-code `state` object, but it does not execute Python: the
fixtures use a top-level `return` (e.g. `return 'A-RESULT'`), which real Pyodide would reject, and
the "later cell sees `x`" property is simulated rather than interpreted. The double also does not
model real scheduling/throughput inside `runPythonAsync`.

**Assessment.** This is an appropriately labeled API-boundary fixture, not an app hook, and the
queue/sink/inspector/installer logic is runtime-independent; the de-queued mutant proves the double
does not force order. But real-runtime semantics, matplotlib figure capture, micropip network
behavior and Python throughput remain outside the verified matrix, as the record and QA already
declare. No action for P3-B; P3-E/P3-F (or a manual real-runtime pass) should state the limit
explicitly. This is the same class as the Phase 2 real-runtime non-coverage.

### AUD-P3B-03 — A hung Pyodide task blocks all later Python work; there is no cancellation or timeout — **Informational** (documented P3-E limit)

**Evidence.** `runPyodideExclusive` serializes every operation on one promise chain; there is no
race between a timeout and the chain, and no cancel path. If user code, `loadPackage` or an install
never settles, every subsequent run, inspector refresh and install waits behind it; a queued install
keeps its button disabled. Python code that already executed keeps its shared `__main__`/sql.js/
`nbVars` side effects (AUD-P3A-02). This is explicitly a non-goal in handoff §13.2E and a documented
P3-B residual in the record (§2.7) and QA (§11).

**Assessment.** Not a P3-B defect and not an N06 attribution issue: the queue removes the
*concurrent* race class only. P3-E owns cooperative cancellation vs runtime termination, timeouts
and SQL scope. The auditor records it so the limit is not lost when G3 is assessed.

### Non-findings checked and cleared

- **Queue rejection/wedge:** the next task is attached to both outcomes; the caller receives the
  rejection; `runCell` catches it as `[!]`; S4-10 retries successfully. No unhandled rejection.
- **Sink leak / misrouting:** only `executePython` assigns the sink, after the loader, and clears it
  in `finally`; the inspector and installer never assign it. S4-08's control symptom and S4-10's
  clean retry confirm both sides.
- **Nested queue:** `captureMatplotlibFigures` and the AGG bootstrap run inside the task without
  re-entering `runPyodideExclusive`; no deadlock.
- **Loader-cache masking:** `pyodideLoadingPromise` is reset before reject; the queue does not cache
  or swallow it; both loader callers are queued.
- **Inspector early-return with `pyodideInstance === null`:** it skips only the Python branch, still
  increments the sequence, assigns no sink and cannot race a run; a later commit refresh supersedes
  it. No defect.
- **Install/queue ordering:** exact sequence verified by S4-12 and the de-queued mutant; the button
  is disabled around the queued task.
- **S4-10 pre-green:** correctly declared as a user-contract regression lock, not an isolated
  sink-unset falsifier; the source placement is verified independently.
- **S4-11 causality:** the MutationObserver + last-completion selection is not a fixed sleep; the
  no-seq and duplicate-row mutants fail on the intended assertions.
- **Inspector JS-snapshot concurrency:** `requestJsVarsSnapshot` requests are individually tagged and
  the sequence guard protects the render; a late stale response can overwrite the shared snapshot
  value but cannot repaint an older render, and the next refresh re-queries. No visible defect; not
  a P3-B change area.

---

## 11. Gate G3 status — NOT DECLARED

| G3 clause (plan §6) | Status | Evidence / gap |
| --- | --- | --- |
| rapid run/re-run cannot misattribute outputs | **Evidence exists (P3-A, reinforced)** | S4-01/S4-02 exact traces; P3-B serializes the Python path; 24/24 and two 20/4 controls |
| **concurrent Python** | **Evidence exists (P3-B)** | S4-07 exact `START/END` and per-cell output 4/4; S4-08 inspector purity; S4-09 shared-namespace order; S4-12 installer; de-queued mutant 8/8; control 20/4 twice |
| tab switches | **Evidence exists (P3-A)** | S4-03/S4-06; unchanged by P3-B |
| cell deletion | **Evidence exists (P3-A)** | S4-04a/S4-04b; unchanged by P3-B |
| 50 render cycles / retained detached listeners bounded | **NOT covered** | No 50-cycle retention measurement, no CodeMirror/iframe/object-URL/listener/instance bound (P3-D) |
| exact execution traces | **Partial** | Per-row prompt/output and START/END traces are exact; no consolidated trace artifact/static package (P3-F) |
| retention checks | **NOT covered** | None implemented (P3-D/P3-F) |
| run-all policy / failure continuation / stop | **NOT covered** | P3-C |
| SQL scope, JS/Python timeouts, cancellation limits | **NOT covered** | P3-E |

G3 is a Phase 3 gate, not an N06/N07 gate. P3-B contributes the concurrent-Python/sink/inspector/
installer clause and nothing beyond it. **G3 remains NOT DECLARED** by the coder, QA and this
auditor.

---

## 12. Residuals, limits and non-coverage

- Real Pyodide, matplotlib and micropip are not downloaded; every P3-B row uses the labeled
  API-boundary double (AUD-P3B-02). The fixtures' top-level `return` is a fixture convention, not
  real Python validity.
- No Python cancellation/hard timeout: a hung task blocks the queue (AUD-P3B-03). A queued install
  stays disabled behind a long run.
- Shared `__main__`/sql.js/`nbVars` side effects of already-executed code are not undone
  (AUD-P3A-02); the queue removes only the concurrent sink/race class.
- P3-A's identity-based switch-away-and-back policy is unchanged (AUD-P3A-01); P3-D owns the
  switch-epoch/stress decision.
- A superseded inspector snapshot that is already queued still executes; only its render is
  discarded.
- S4-10 is pre-green by design; the sink-unset property is guaranteed by source placement, not by
  that row alone.
- Run-all, 50-cycle retention, SQL scope/timeouts, static guards, full listener/iframe teardown and
  the wider Phase 4/5/6 scope remain P3-C..P3-F (and later).
- AUD-P3B-01..03 are test/evidence or documented-limit observations; none blocks the application or
  the P3-B decision.

## 13. Repository state after this audit

- HEAD `95bb856`; branch `wp/phase1`; `origin/wp/phase1` = `9b1e28c` (unchanged). No push, merge,
  reset, clean, stash or branch switch.
- Tracked tree clean before and after (`git status --porcelain` empty); `git diff --check` exit 0;
  `NB_APP_PATH` unset.
- App after all runs: blob `cbccf97a2c905f1416f4690f27a118935d64edd3`, SHA-256
  `A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF`, 201,464 bytes, 5,058 CRLF
  pairs, 5,059 lines.
- Temp control unchanged: blob `2c130ab…`, SHA `4D6643C3…`, 194,821 bytes. Rollback fixture
  `d0dddc01…`; plan `9941b6ba…`; handoff `75837c04…`; P3-A QA report `9ff0c554…`.
- No app, test, handoff, record, cycle-log, QA-report, prior-report or fixture file was modified.
  Mutants/probes live only under `%TEMP%`; `test-results/` is gitignored.
- The only committed addition is this report.

---

## 14. Sign-off

**P3-B (N06/N07): APPROVE WITH FINDINGS.** The application implements handoff §13: one serialized
Pyodide queue with rejection-safe continuation; a per-run sink assigned after the loader and cleared
in `finally`; whole-sequence run/matplotlib/figure capture in one task; a queued, sink-free inspector
with a monotonic newest-wins sequence; and a queued installer. The required matrix is green on the
committed Chromium + Firefox × `file://` + loopback-HTTP combinations (24/24), the byte-exact
pre-P3-B control fails 20/4 twice with only the declared S4-10 lock passing, P2-A/P2-B/P3-A do not
regress, the full matrix is 434/434 at `--workers=4`, stability is 120/120, rollback is 2/2, and my
own mutants isolate the queue/sequence/row-count behaviors. QA-P3B-01..05 are closed by independent
evidence. AUD-P3B-01..03 are non-blocking test/evidence/documentation observations; no application
defect was found.

**Gate G3: NOT DECLARED.** P3-B supplies the concurrent-Python/sink/inspector/installer evidence.
Run-all policy (P3-C), 50 render cycles and retained-resource measurement (P3-D), SQL scope and
timeouts (P3-E) and the static-guard/documentation package (P3-F) remain unimplemented; the
retention half of G3 still has no evidence.

---

## 15. Addendum — AUD-P3B-01 remediation re-verification (`e4a697d`, December 3, 2026)

**Amended P3-B decision: APPROVE.** AUD-P3B-01 is **CLOSED** by independent source, matrix, control
and late-click probe evidence. The historical decision text above (P3-B APPROVE WITH FINDINGS,
Gate G3 NOT DECLARED) is retained unchanged as the record of the original decision. AUD-P3B-02/03
remain the declared informational non-coverage/residuals; neither is actionable for P3-B. Gate G3
remains **NOT DECLARED** (§15.5).

### 15.1 Change reviewed

`e4a697d` ("Phase 3 P3-B auditor remediation: S4-08 marker-window margin (AUD-P3B-01)") on
`c5b3f51`. The commit touches only:

| File | Diff |
| --- | --- |
| `tests/phase3-b-pyodide-queue.spec.js` | +4 / −3 (one hunk) |
| `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` | +24 / −3 (§2.8 plus status) |
| `docs/remediation/Notebook_Studio_Cycle_Log.md` | +3 lines |

The test hunk is exactly the described change: `expect(refreshAt).toBeLessThan(endRun.t)` becomes
`expect(refreshAt + 250).toBeLessThan(endRun.t)`, with the explanatory comment. No other assertion
was added, removed, relaxed or reordered; the fixed-app purity, row-set, completion-count and
`expectNone` assertions are unchanged. The record/cycle log record the finding, the fix and the
post-remediation evidence. `git diff e76840c..HEAD -- scripts/notebook-studio.html` is empty.

### 15.2 Identity (independently re-derived)

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| **P3-B app (committed blob; HEAD at verification `4911f34`)** | **`cbccf97a2c905f1416f4690f27a118935d64edd3`** | **`A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF`** | **201,464** | **5,058** | **5,059** |

- The blob was extracted from the object database to `%TEMP%` (`git hash-object --no-filters` =
  `cbccf97a…`, 196,406 LF bytes, 5,058 LFs); converting that committed LF blob back to CRLF gives
  exactly 201,464 bytes / 5,058 CRLF pairs / 5,059 lines / `A0CFB4C6…`, the audited identity.
  The committed inline script is 158,284 chars and parses OK.
- The P3-B spec at HEAD is `34b3aba8218786d6270044f540ff40eb5e349899`, identical to the working-tree
  spec (`git diff HEAD -- tests/phase3-b-pyodide-queue.spec.js` empty).
- **Concurrent-activity note.** At the start of this re-verification the tree was clean at
  `e4a697d`, as briefed. During the audit another actor advanced the branch by two docs-only commits
  (`3403f82` P3-C addendum, `4911f34` QA P3-B closure) and left uncommitted P3-C work in the tree
  (`scripts/notebook-studio.html` +106/−12, the record, an untracked `tests/phase3-c-run-all.spec.js`).
  I did not author, modify or revert any of those changes. All P3-B evidence below was taken from
  the committed P3-B blob via a hash-verified `%TEMP%` extraction (`NB_APP_PATH`), so it is not
  contaminated by the in-progress P3-C edit. The app/spec are unchanged across `e4a697d..HEAD`.
- `git diff --check` exit 0; no push/merge/reset/clean/stash/switch.

### 15.3 Fixed app, matrix, control and stability

All runs: fresh contexts, Chromium + Firefox, `file://` + loopback HTTP, `--workers=4`,
`--reporter=list`; the committed P3-B blob was served through `NB_APP_PATH`.

| Check | Result |
| --- | --- |
| Fixed app, S4-08 (both browsers × both origins) | **4/4 passed** (32.5 s) |
| Fixed app, full P3-B spec | **24/24 passed** (42.4 s; 12 Chromium / 12 Firefox; 12 `file` / 12 HTTP) |
| Negative control, pre-P3-B app | **20 failed / 4 passed** (58.4 s); only S4-10 passes on all four combinations |
| Stability `--repeat-each=5` | **120/120 passed** (2.8 m; 60 per browser, 60 per origin) |

- Control failure lines moved by the added line: S4-07 line 124, S4-08 line 186, S4-09 line 227,
  S4-11 line 327, S4-12 line 373. The S4-08 failure is the run-output purity assertion (the
  pre-P3-B inspector marker was routed into the cell); the **margin assertion (line 184) passed**,
  so the new barrier does not suppress the intended cross-route on a normal early click.
- One preliminary 24-test matrix attempt was **23/24**, failing only S4-10/Chromium`@http` on
  `trackErrors` network noise (`net::ERR_SOCKET_NOT_CONNECTED`, 20.7 s page boot) under the
  concurrent P3-C load. That is an environment resource error, not a P3-B assertion and not a
  timeout; it is recorded here and was **not counted as a pass**. The clean rerun was 24/24.
- The full 434-test matrix was not re-run in this focused pass: the app is byte-identical to the
  previously audited P3-B app, the only change is the S4-08 barrier, and the P3-B matrix (24/24) and
  stability (120/120, including 20 S4-08 executions) are green. The coder's post-remediation
  434/434 at 4 workers is consistent with this evidence and is not contradicted.

### 15.4 Late-click probe (the finding's exact failure mode)

A **temp copy of the S4-08 row outside the repository** (`%TEMP%\opencode\p3b-audit2\
s408-late-dyn.spec.js`) scheduled the inspector-refresh click at ~2850 ms after the run's `START`
instead of clicking immediately, i.e. in the final ~150 ms of the 3 s run. The click time is recorded
in-page; the rest of the row is unchanged. Run against the byte-exact **pre-P3-B** app:

| Probe variant | Result |
| --- | --- |
| New margin (`refreshAt + 250 < endRun.t`), late click | **4/4 failed at the margin assertion** (`s408-late-dyn.spec.js:199`): `Expected: < endRun.t`, `Received: refreshAt + 250` greater than `endRun.t` (observed delta ≈150 ms) |
| Old barrier (`refreshAt < endRun.t`), same late click | **4/4 passed** — reproduces the exact false-pass AUD-P3B-01 warned about |

An independent standalone probe (`probe-late.mjs`, also `%TEMP%`) reproduced the mechanism on both
Chromium and Firefox: click-to-END deltas of **152 ms and 154 ms**; `oldBarrier = true`,
`newBarrier = false`; run output pure (`RUN-STDOUT`, `Out: RUN-RESULT`); inspector rows
`['inspected']`; three introspection completions; no page errors; `oldSpecWouldPass = true`,
`newSpecWouldPass = false`. The margin therefore forces the 200 ms-delayed marker emission to land
at least ~50 ms inside the pre-P3-B sink window, and a late click can no longer pass the control.
On the fixed committed app, normal early clicks satisfy the margin: S4-08 is 4/4 and the matrix and
stability are green.

### 15.5 AUD-P3B-01 status and amended decision

- **AUD-P3B-01 (Low, test-side) — CLOSED.** The assertion is exactly the recommended margin
  (`+250 ms` vs the 200 ms emission); the temp-spec probe fails at that assertion on a late click
  while the old barrier false-passes; the fixed app, control, matrix and stability are green; no
  application defect and no assertion weakening.
- **Amended P3-B decision: APPROVE.** The historical P3-B decision text above (APPROVE WITH
  FINDINGS, §14) is retained unchanged. AUD-P3B-02 (labeled double/real-runtime non-coverage) and
  AUD-P3B-03 (no cancellation/timeout; P3-E) remain declared informational items, not defects.
- **Gate G3: NOT DECLARED (unchanged).** The remediation is test-only; it adds no run-all,
  retention, SQL/timeout or static-guard evidence. P3-C..P3-F remain the G3 gaps.

### 15.6 Repository state after this addendum

- Reviewed remediation `e4a697d`; HEAD during verification `4911f34` (advanced by docs-only commits
  `3403f82`/`4911f34` during the audit). P3-B app blob `cbccf97a…` / CRLF `A0CFB4…`; P3-B spec
  `34b3aba…`; both unchanged across `e4a697d..HEAD`.
- The working tree still contains the other actor's uncommitted P3-C implementation (app, record,
  untracked P3-C spec); this audit did not modify, stage, commit or revert it. Only this addendum is
  committed.
- Branch `wp/phase1`; no push, merge, reset, clean, stash or branch switch; `git diff --check`
  exit 0; `NB_APP_PATH` unset; no app/test/handoff/record/cycle-log/QA-report/prior-report/fixture
  file was modified by this audit.
