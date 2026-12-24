# Notebook Studio — Phase 3 P3-E independent auditor decision (SQL scope/reset/row cap, runtime timeouts, documented limits; Gate G3 evidence status)

Auditor: independent (spawned reviewer; not the P3-E coder and not QA/QC). Date: 2026-12-03.
Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD `31d07ae` ("Phase 3 P3-D residual +
P3-E QA docs: empty-source Markdown keeps editor; wording fixes"), working tree clean at the start
of the review. Chain reviewed: `9b1e28c` (`origin/wp/phase1`, Phase 2 complete, Gate G2) → P3-A →
P3-B → P3-C (`97d8753`) → P3-D (`51065de`) → P3-D QA/remediation (`a224076`, `7bbcf12`, `bf2b91d`)
→ P3-E implementation `68d0841` → P3-E QA report `3416c4c` → P3-D residual + P3-E QA-doc commit
`31d07ae`.

Governing documents (read, not modified): `notebook_studio_remediation_plan.md` §6 and Gate G3;
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` §16 (P3-E addendum);
`docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` §5;
`docs/audit/Notebook_Studio_Phase3E_QAQC.md` (PASS WITH FINDINGS); prior format
`docs/audit/Notebook_Studio_Phase3D_Auditor_Decision.md`.

Application under review: `scripts/notebook-studio.html`, final branch blob
`511778be5308db66320b0b2dc98784a6daf71412`, SHA-256
`1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`, 210,242 bytes, 5,270 CRLF
pairs, 5,271 lines. The P3-E implementation commit `68d0841` app is blob
`e65a6cc6b22c76dbf66ed1653b799cf4a6688202`, SHA-256
`11340BA739B8DA9D43A7A6878EE699EBDE65AA848DF5775AFE046F1AFA35C3F3`, 210,152 bytes, 5,269 CRLF
pairs, 5,270 lines. The pre-P3-E app (parent, P3-D approved) is blob
`43b84e3a53026fa7c7b598312a590eae3b2038a0`, SHA-256
`7203EFD123E64E9E0C2B47DE994EF5244ED63B4C6D9AEA86DCC6C3D7510909D1`, 206,967 bytes, 5,195 CRLF
pairs, 5,196 lines. All identities were independently re-derived from the Git blobs before and after
the evidence runs.

**P3-E decision: APPROVE WITH FINDINGS.**

> The P3-E change is accepted for its scope. `SQL_ROW_LIMIT = 500` caps only the rows rendered for
> each result, appends the exact `… N more rows not shown (limit 500)` note, and leaves the query
> fully executed through the synchronous `db.exec`; `resetSqlDatabase()` closes the app-wide DB,
> nulls `sqlJsDb`/`sqlJsInitPromise`, and is exposed as the **Reset SQL Database** palette command; a
> 10 s host timer per JS run removes the pending entry, rejects with the exact timeout message and
> marks the realm dead, so later runs are rejected fail-closed while the single runner frame is kept;
> the 30 s Pyodide loader timer hides the banner, records the failure, clears the loading promise for
> a clean retry, assigns no sink, and rejects. The documented synchronous-JS/`db.exec`/Python limits
> are honest and conservative. No storage, schema, export, Studio Bus, worker, dependency,
> persisted-field, app test-hook or successful-output-formatting change is present. P3-E is **20/20**,
> the byte-exact pre-P3-E control is **16 failed / 4 passed** (`S4-30` only), all required regressions
> and the full **514/514** matrix are green, stability is **100/100**, and every required mutant is
> caught by its intended row. Two documentation-only findings are non-blocking.

**Gate G3 status: NOT DECLARED.** P3-E supplies the SQL scope/reset/row-cap and JS/Pyodide timeout
evidence. P3-F (static guards/docs, final full-matrix/stability/rollback package) and the final G3
audit remain. Neither the coder, QA, nor this report declares G3.

---

## 1. Decision and findings summary

### 1.1 P3-E (G3-17..G3-20): APPROVE WITH FINDINGS

The implementation matches handoff §16.2 and record §5.2:

- **SQL row cap.** `executeSql` calls `db.exec(code)` first and then slices each result's
  `values` to `SQL_ROW_LIMIT` (500) for the table block. When a result has more rows it appends
  exactly `… N more rows not shown (limit 500)` (U+2026, `N = values.length - 500`) through the
  output context. The cap is per result and rendering-only; the query is not rewritten or limited.
- **SQL scope and reset.** One app-wide `SQL.Database` remains the documented scope. The palette
  command **Reset SQL Database** calls `resetSqlDatabase()`, which best-effort `close()`s the
  current DB, sets `sqlJsDb = null` and `sqlJsInitPromise = null`, and toasts `SQL database reset`.
  The next SQL run goes through the normal init path and creates a fresh empty DB.
- **JS pending-run timeout.** `runInJsSandbox` arms a per-run 10 s host timer. On expiry it sets
  the run's `settled` flag, deletes its `jsPendingRuns` entry, rejects with
  `JavaScript execution timed out; reload the page`, and calls `markJsRunnerDead(reason)`. That
  fail-closed path is idempotent, closes/nulls the port, rejects every other pending run through
  its settle-guarded wrapper, releases pending var snapshots, and logs the reason. Later runs hit
  the existing `if (jsRunnerDead) throw` path and get
  `JavaScript sandbox was terminated; reload the page`; the frame is never removed or recreated.
  The per-run `record`'s `resolve`/`reject` wrappers set `settled` and `clearTimeout(timer)`, so
  success, ordinary error, port-error and realm-death paths all clear their timer.
- **Pyodide loader timeout.** `getPyodide` arms a 30 s timer around the script load and
  `loadPyodide`. On expiry it hides the banner, sets the status, logs the timeout, nulls
  `pyodideLoadingPromise` (a retry can start a fresh load), and rejects with
  `Pyodide load timed out; reload the page`. Success/error clear the timer and are guarded by
  `settled`; a late body cannot clear a newer retry's promise. `activeOutputSink` is assigned only
  after `await getPyodide()` in the Python task, so the loader itself is never given a sink.
- **Documented limits.** Python has no hard run timeout or cancellation; a pending Python operation
  keeps `[*]` and (through the P3-B queue) blocks later Pyodide work while JS cells remain
  responsive; reload clears the transient state. `db.exec` is synchronous and cannot be
  interrupted; the SQL cap bounds rendering only. A synchronous JS infinite loop blocks the shared
  renderer thread, so the host timer cannot fire; that is documented, not claimed. S4-30 verifies
  the pending-Python/host-responsiveness/reload behaviour.

### 1.2 Findings

- **AUD-P3E-01 (Informational, documentation):** the P3-D section of the record is internally
  inconsistent after the P3-E QA-doc commit. §4.4 still labels the *P3-D candidate* with the final
  P3-E blob `511778be…` (210,242 bytes, 5,270 CRLF), although that build contains the P3-E
  SQL/timeout changes plus the P3-D empty-source fix; §4.5 lists S4-25b but omits the newly added
  S4-25c; and §4.8's QA-P3D-01 bullet says "the final candidate is `408e1113…`" without a
  historical qualifier. §5.4
  correctly labels `43b84e3a…` as "Pre-P3-E (P3-D approved)" and `511778be…` as the final candidate.
  See §10.1.
- **AUD-P3E-02 (Informational, documentation):** the QA-P3E-01 rewording still calls the Pyodide
  loader timeout entry "the System log" (handoff §16.2 C; record §5.2/§5.8). The app logs it with
  source `Python` (`logError('Python', …)`); the JS timeout is the one whose source is `System` via
  `markJsRunnerDead`. The duplicate-entry disclosure itself is correct; only the tag name is
  imprecise. See §10.2.

Both findings are documentation-only and non-blocking; no application or test change is required
for this decision.

### 1.3 Scope of this decision

This report decides P3-E only. It does not close G3, does not review P3-F, and does not re-open
P3-A/B/C or P3-D. It verifies the P3-D residual fix only because it is part of the final P3-E
branch and the QA-doc commit under review.

---

## 2. Method and commands (independently re-derived, not trusted from the record)

Read in full: plan §6/G3; handoff §16; record §5; the P3-E QA report; the prior P3-D auditor
decision. Then:

1. Re-derived the app identity, byte/CRLF/line counts and all diffs. Reconstructed the CRLF working
   form of blobs `43b84e3a`, `e65a6cc6` and `511778be` by replacing each LF byte with CRLF and
   hashed the result; the final reconstruction equals the working-tree file. Inspected the complete
   `43b84e3a…` → `511778be…` delta hunk by hunk, plus `68d0841`'s own commit delta.
2. Read `tests/phase3-e-runtime-limits.spec.js`, the P3-E additions to `tests/helpers.js`, and the
   P3-D `S4-25c` row line by line: row coverage, exact assertions, `.skip`/`.only`/`fixme`, fixed
   sleeps, the page clock, the `NB_APP_PATH` control path, and double compatibility.
3. Ran the required commands sequentially in a background PowerShell shell, no concurrent browser
   suite, `--workers=4` where stated:
   - P3-E spec, both projects;
   - the same spec with `$env:NB_APP_PATH='C:\Users\jmc53\AppData\Local\Temp\opencode\notebook-studio-pre-p3e.html'`, then removed the variable;
   - P3-A, P3-B, P3-C, P3-D, P2-B, P2-A regressions;
   - full matrix at 4 workers; P3-E stability `--repeat-each=5`; rollback;
   - `npx playwright test --list`; `node tests/check-inline-syntax.mjs`; `node --check` on the
     spec/helpers; scoped `git diff --check`.

   One earlier full/stability/rollback attempt in this shared workspace overlapped an unrelated
   parent-session suite; those artifacts were discarded. The full, stability and rollback counts
   below are from a clean sequential rerun in a quiet window (verified no other Playwright process
   running); the P3-E, control and regression counts were produced before that overlap.
4. Built six `%TEMP%` app copies (repository app never changed), each differing by one hunk, and
   ran the relevant rows through `NB_APP_PATH`: (a) SQL cap removed; (b) palette reset removed;
   (c) JS host timer removed; (d) timeout rejects without dead marking; (e) Pyodide timer removed;
   (f) the P3-D non-empty-source gate removed.
5. Re-hashed the app, the temp control and the repository before/after; verified the working tree
   contains only this report.

### 2.1 Exact counts

| Check | Result |
| --- | --- |
| P3-E spec (5 rows × 2 origins × 2 browsers) | **20/20 passed** (14.8 s): 10 Chromium, 10 Firefox; 10 `file://`, 10 HTTP; 5 per combination |
| Negative control, byte-exact pre-P3-E app (blob `43b84e3a…`) | **16 failed / 4 passed** (3.3 m): S4-26/27/28/29 fail on all four combinations; S4-30 passes on all four |
| P3-A regression (`phase3-determinism.spec.js`) | **28/28 passed** (26.4 s) |
| P3-B regression (`phase3-b-pyodide-queue.spec.js`) | **24/24 passed** (31.3 s) |
| P3-C regression (`phase3-c-run-all.spec.js`) | **28/28 passed** (26.4 s) |
| P3-D regression (`phase3-d-retention.spec.js`, 8 rows incl. S4-25c) | **32/32 passed** (1.3 m) |
| P2-B regression (`phase2b-js-isolation.spec.js`) | **66/66 passed** (45.9 s) |
| P2-A regression (`phase2-security` + `phase2-qa-strengthening`) | **82/82 passed** (38.1 s) |
| Full committed matrix, 4 workers | **514/514 passed** (5.8 m): 257 Chromium, 257 Firefox; 254 `file://`, 254 HTTP, 6 origin-neutral |
| Stability, P3-E `--repeat-each=5` | **100/100 passed** (1.3 m): 50 per browser, 50 per origin, 25 per combination |
| Rollback compatibility | **2/2 passed** (4.8 s) |
| `npx playwright test --list` | **514 tests in 11 files** |
| Inline syntax (`node tests/check-inline-syntax.mjs`) | OK (**167,058 chars**) |
| Spec/helpers parse and scoped `git diff --check` | OK / exit 0 |

No retries occurred (`retries` is 0 outside CI), and the candidate, regression and full logs contain
no `retry #`, `ERR_SOCKET`/`ERR_CONNECTION` or unexpected console/page error line. The control's
60 s poll timeouts are the expected S4-28/S4-29 failures, and the mutant stalls are the expected
detection result.

---

## 3. Identity (independently re-derived)

| Artifact | Git blob | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3-E (parent, P3-D approved) | `43b84e3a53026fa7c7b598312a590eae3b2038a0` | `7203EFD123E64E9E0C2B47DE994EF5244ED63B4C6D9AEA86DCC6C3D7510909D1` | 206,967 | 5,195 | 5,196 |
| P3-E implementation (`68d0841`) | `e65a6cc6b22c76dbf66ed1653b799cf4a6688202` | `11340BA739B8DA9D43A7A6878EE699EBDE65AA848DF5775AFE046F1AFA35C3F3` | 210,152 | 5,269 | 5,270 |
| **Final branch (`31d07ae`, working tree)** | **`511778be5308db66320b0b2dc98784a6daf71412`** | **`1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`** | **210,242** | **5,270** | **5,271** |

The blobs are LF-normalised (201,772 / 204,883 / 204,972 bytes). Replacing each LF byte with CRLF
reproduces exactly the bytes/SHA above; the final reconstruction is byte-identical to
`scripts/notebook-studio.html`. The final file ends at `…</html>` without a trailing newline, so
5,270 CRLF pairs give 5,271 lines.

The negative-control file `%TEMP%\opencode\notebook-studio-pre-p3e.html` is the blob-exact LF copy:
`git hash-object --no-filters` = `43b84e3a53026fa7c7b598312a590eae3b2038a0`, 201,772 bytes, 0 CRLF
pairs, SHA-256 `3E9021137AA42D3438BED7AF7B694C889C69B1936F02503B04B7035280A87266`. It re-hashed
unchanged before and after the control run.

---

## 4. Contract and diff review

### 4.1 Diff confinement

`git diff 43b84e3a 511778be` (both are blobs) is **+121/−46 in 9 hunks**; the equivalent commit
range `5d98caa..HEAD -- scripts/notebook-studio.html` is the same. The P3-E implementation commit
alone (`5d98caa..68d0841`) is **+116/−42 in 8 hunks**; `68d0841..511778be` adds exactly the
Markdown empty-source fix (**+5/−4, 1 hunk**). The hunks are confined to:

| Area | Change |
| --- | --- |
| Pyodide loader (~1661/1673) | Adds the 30 s constants; wraps the load in a timer/`settled` body; timeout hides banner, logs, clears `pyodideLoadingPromise`, rejects; success/error clear the timer; a late success may still set the instance. |
| Markdown restore (~2984) | P3-D residual: the hide predicate additionally requires non-empty source (`hasMarkdownSource`). |
| SQL (~3416/3426) | Adds `SQL_ROW_LIMIT = 500`; slices each result's rendered values and appends the exact U+2026 note; adds `resetSqlDatabase()` (close, null both caches, toast). |
| JS realm (~3471/3655/3868) | Adds the 10 s constants; `markJsRunnerDead(reason)` logs the reason; arms a per-run timer that deletes the entry, rejects the exact message, and marks the realm dead; settle wrappers clear the timer. |
| Palette (~5064) | Adds **Reset SQL Database** (category Run). |

No hunk touches storage keys, `schemaVersion`, save/load/import/export shapes, recovery, autosave,
`toPersistedCell`, the Studio Bus, the transfer queue, the P3-B Pyodide queue/sinks, the P3-C
run-all policy, the P3-A generation/ownership guard, the single runner frame, the BroadcastChannel,
dependencies, or a persisted field. The app contains no `window.__*`, `data-test`, `NB_APP_PATH` or
other test hook. The `markJsRunnerDead(reason)` signature change is within the timeout contract; the
no-argument default preserves the pre-existing P2-B behaviour (P2-B 66/66).

The P3-E QA report's candidate was `e65a6cc6…` (P3-E only); the final branch additionally contains
the P3-D AUD-P3D-01 residual fix (non-empty-source Markdown gate), which is the only non-P3-E app
hunk. It was committed with the P3-E QA docs (`31d07ae`) and is covered here as part of the branch
under review, not as part of the P3-E change itself.

### 4.2 Storage, schema, export, Bus, queue, run-all, P3-A guard

No hunk touches them. P3-A/B/C/D/P2-A/P2-B are green. The only P3-A-area change is the Markdown
predicate in `renderCells` (P3-D), which does not alter the guard, and the SQL/JS code paths, which
are separate from `runCell`'s generation/ownership logic.

### 4.3 Persistence, hooks, formatting

`toPersistedCell` still emits only `id`, `type`, `language`, `content`, `executionCount`. The SQL
table/note and timeout state are transient output/state; no new persisted field was added. No output
formatter/renderer changed; the SQL cap only truncates rendered rows with a note. P2-B's formatting
rows and P2-A's suites remain green.

---

## 5. Semantics (adversarial source review)

### 5.1 SQL cap and full execution

`executeSql` runs `db.exec(code)` without modification, then per result takes
`values = Array.isArray(result.values) ? result.values : []`, renders `values.slice(0, 500)`, and
when `values.length > 500` appends `… (values.length - 500) more rows not shown (limit 500)`. The
note is a separate stdout line after the table (`ctx.add` then `ctx.append`, both synchronous). A
multi-result `exec` gets a cap/note per result. The 600-row test observes exactly 500 body rows and
`… 100 more rows not shown (limit 500)`, which also proves the app received all 600 rows (a
query-level `LIMIT` would suppress the note). No integer/format ambiguity; the ellipsis is U+2026.

### 5.2 Reset closes the DB and clears the caches

`resetSqlDatabase()` does `try { if (sqlJsDb) sqlJsDb.close(); } catch (e) {}`, then
`sqlJsDb = null`, `sqlJsInitPromise = null`, `showToast('SQL database reset')`. The next
`initSqlJsEngine` call has no cached DB/promise and creates a new `SQL.Database()`. If reset is
invoked while the very first CDN init is pending, that pending load can still assign a new empty DB;
this is benign (no data exists) and is not a persistence path. The reset is exposed only through
the palette entry; there is no new storage or export effect.

### 5.3 JS timeout: no leak, no double rejection, fail-closed

- The timer is armed once per run, before `postMessage`, and is cleared by the record's
  `resolve`/`reject` wrappers on every settle path (result, validated-invalid result, port error,
  realm death). The timeout callback itself has already fired when it runs.
- On timeout: `settled` is set, the run's map entry is deleted, the promise is rejected with the
  exact message, then `markJsRunnerDead(reason)` runs. Because the entry was deleted first, the
  dead path cannot reject the same run twice.
- `markJsRunnerDead` is idempotent and rejects all *other* pending runs through their own
  settle-guarded wrappers (which clear their timers), then clears the maps and logs. This means a
  second pending run receives the timeout reason rather than the dead message; the contract only
  requires that other pending runs are rejected, and later runs are the ones that get the dead
  message.
- Later runs hit `if (jsRunnerDead) throw new Error(JS_SANDBOX_DEAD_ERROR)` before
  `ensureJsRunner`, so a second frame cannot be created. S4-28 observes exactly one
  `iframe[data-nb-js-runner]` after the timeout and the exact dead message on the next run.
- `runInJsSandbox` re-checks `jsRunnerDead` after `await ensureJsRunner()`; the map/record/timer
  setup contains no `await`, so no realm-death interleaving is possible between the check and the
  send. A result for a deleted/stale id is ignored. Timer leaks, double rejections and dead-path
  races were searched for and not found.

### 5.4 Pyodide timeout: clean retry, no sink

- The promise executor arms the timer, then starts the load in an async IIFE. `settled` guards
  success, error and timeout exactly once; success/error `clearTimeout(timer)`.
- On timeout the code hides the banner, sets `Python: Load timed out`, logs the exact error once in
  the timer callback, nulls `pyodideLoadingPromise`, and rejects. A retry sees no instance and no
  loading promise and starts a fresh load. The `settled` check in the old body prevents a late
  failure from clearing the *retry's* promise; a late success can still set the instance (and may
  overwrite a newer instance), which is documented.
- `activeOutputSink` is set in `executePython` only after `await getPyodide()` succeeds, and cleared
  in its `finally`; the loader's stdout/stderr closures read the current sink but the loader never
  sets it. S4-29's retry produces exactly `['PY-OK', 'Out: OK']`, so no stale loader output leaks
  into the retry.
- The P3-B queue is attached to both outcomes, so a timed-out load does not wedge later Pyodide
  work.

### 5.5 Documented limits are honest

- Python runs are not cancellable: a pending run keeps `[*]`, blocks later Pyodide work through the
  P3-B queue, while JS cells still run; reload clears the transient state. S4-30 checks exactly
  that (Python stays `[*]`, JS commits `['Out: B']`, reload shows `[ ]`/empty).
- `db.exec` is synchronous and cannot be interrupted; the 500-row cap bounds only the rendered
  rows.
- A synchronous JS loop blocks the shared renderer thread, so the host timer cannot fire; P3-E
  closes only pending/never-settling vectors. This is conservative for browsers that site-isolate
  the sandbox; no stronger claim is made.
- No Python hard timeout, no worker, no new dependency is claimed or added.

### 5.6 Observable vs code-reviewed

| Guarantee | Evidence class |
| --- | --- |
| 500 rendered rows and the exact note | **Observable**: S4-27 count/text; the double returns 600. |
| App-wide SQL scope and reset effect | **Observable**: S4-26 cross-notebook table, `closed = 1`, `no such table`, prompt `[2]`. Fresh-DB construction and init-promise clearing are **code-reviewed** (the double does not count `Database` constructions). |
| JS timeout message, dead realm, single frame | **Observable**: S4-28 exact message, frame count 1, exact dead message on the next run. |
| Timer clearing / no double reject | **Code-reviewed**: `settled`/`clearTimeout` wrappers; not directly observable without app hooks. |
| Pyodide retry and exact retry output | **Observable**: S4-29 `[1]`, `['PY-OK','Out: OK']`. |
| No sink assigned by the loader | **Code-reviewed** plus the clean retry output. |
| Pending Python not cancellable, host responsive, reload clears | **Observable**: S4-30. |
| Blocking later Pyodide work while Python is pending | **Code-reviewed** (P3-B queue); S4-30 checks JS responsiveness, not a second Python run. |

---

## 6. Test integrity

- Five rows (`S4-26`…`S4-30`) × two origins × two browsers = **20 tests**, fresh contexts,
  synthetic storage, `trackErrors(...).expectNone()`.
- There is no `.skip`, `.only`, `test.fixme`, retry or fixed sleep in
  `tests/phase3-e-runtime-limits.spec.js`. The only `test.setTimeout(120000)` is the handoff's
  per-test budget. The pre-existing helper waits (`switchToTab` 120 ms, `runPaletteCommand` 80 ms)
  are reachable from S4-26; no assertion depends on elapsed time (results are polled).
- The timeout rows install Playwright's page clock **after boot and before the run**, so the 10 s /
  30 s host timers are created under the fake clock; `fastForward` advances exactly the timeout and
  the Node-side poll observes the result in ~1.2 s. The clock is not a test-side sleep: with the
  app timer removed (mutants c and e) the rows stall/fail, so the timeout fires only through the
  app's timer.
- Assertions are exact and non-vacuous: S4-26 checks the cross-notebook table, `closed = 1`, `[!]`
  and `no such table`; S4-27 exactly 500 body rows and the exact U+2026 note; S4-28 the exact
  timeout text, one runner frame, and the exact dead text on the next run; S4-29 the exact timeout
  text then `[1]`/`['PY-OK','Out: OK']`; S4-30 `[*]`, a successful JS run while Python is pending,
  and `[ ]`/empty after reload. `toContain` is used for the SQL note and for messages where the
  cell output also carries the source snippet; exact equality is used for the structured retry
  output.
- The sql.js double is the labeled API-boundary renderer-path double, extended backward-compatibly
  with `scope`/`rows`/`close()`; its default result is unchanged (P2-A's SQL rows pass). The
  Pyodide queue double gains opt-in `hangFirstLoad`/`hang`; its default behaviour is unchanged
  (P3-B 24/24). The app contains no reference to either double.
- S4-25c is a real empty-source Markdown run, not a synthetic flag: it runs the cell, observes the
  empty rendered view and `[1]`, adds a JS cell, and asserts the editor stays `display: block`.

---

## 7. Negative control (byte-exact pre-P3-E app)

`$env:NB_APP_PATH='C:\Users\jmc53\AppData\Local\Temp\opencode\notebook-studio-pre-p3e.html'`
(blob `43b84e3a…`), whole spec, both browsers/origins:

| Row | Chromium `file` | Chromium `http` | Firefox `file` | Firefox `http` | Observation on the pre-P3-E app |
| --- | --- | --- | --- | --- | --- |
| S4-26 | fail | fail | fail | fail | `__sqlDouble.closed = 0` (the reset command is absent; the assertion fails before the follow-up select). |
| S4-27 | fail | fail | fail | fail | 600 body rows vs exactly 500 (no cap/note). |
| S4-28 | fail | fail | fail | fail | Stays `[*]` after 10 s (no host timeout). |
| S4-29 | fail | fail | fail | fail | Stays `[*]` after 30 s (no loader timeout). |
| S4-30 | **pass** | **pass** | **pass** | **pass** | Documented pre-green lock: pending Python already stays `[*]`, JS already runs, reload already clears. |

Total **16 failed / 4 passed** (3.3 m). The temp copy remained blob `43b84e3a…` / SHA `3E902113…` before and after.

---

## 8. Independent mutants (`%TEMP%` copies, `NB_APP_PATH`)

Each mutant changed exactly one hunk of the final app; the repository app was never modified.
Mutants a–e were isolated to Chromium (`file` + HTTP, 2 tests each); mutant f ran on both browsers
and both origins (4 tests). The Numstat column is the single-hunk `git diff --no-index --numstat`.

| ID | Mutation | Numstat | Result | Row(s) that caught it |
| --- | --- | --- | --- | --- |
| a | `SQL_ROW_LIMIT` 500 → 10000 | 1/1 | **2 failed** | **S4-27** both origins: 600 rows vs 500 (and no note). |
| b | Delete the **Reset SQL Database** palette entry | 0/1 | **2 failed** | **S4-26** both origins: `closed` 0 vs 1 (the reset entry is absent). |
| c | Replace the JS per-run `setTimeout` with `const timer = null` | 1/9 | **2 failed** (~60 s) | **S4-28** both origins: stays `[*]` after `fastForward(10000)`; the poll times out. |
| d | Keep the timeout rejection but remove `markJsRunnerDead(JS_RUN_TIMEOUT_ERROR)` | 1/1 | **2 failed** | **S4-28** both origins: the second run returns `[1]` instead of `[!]`/dead. |
| e | Replace the Pyodide loader `setTimeout` with `const timer = null` | 1/11 | **2 failed** (~60 s) | **S4-29** both origins: stays `[*]` after `fastForward(30000)`; the poll times out. |
| f | Remove `&& hasMarkdownSource` from the Markdown hide predicate | 1/1 | **4 failed** | **S4-25c** all four combinations: editor `display: none` after the rerender. |

No required mutant survived. The c/e stalls also prove the clock rows depend on the app timers, not
on a test-side wait. As in the P3-D review, reference nulling and timer clearing are code-reviewed
only; the P3-D wrapper-removal mutant survivor is unrelated and unchanged.

---

## 9. QA finding closure (independently verified)

| Finding | Claimed closure | Independent verification | Status |
| --- | --- | --- | --- |
| QA-P3E-01 — duplicate timeout log entries (Informational) | Wording changed to disclose the System/timer entry plus the failed run's normal cell entry | Code logs once in the timer (`logError('Python'…)` for the loader; `markJsRunnerDead`/`System` for JS) and the run also logs the cell error; the addendum/record now disclose the duplicate. Functional contract met. Tag-name wording is AUD-P3E-02. | **CLOSED (functional); wording nit → AUD-P3E-02** |
| QA-P3E-02 — stale negative-control blob in handoff §16.3 (Informational) | Corrected to `43b84e3a…` | Handoff §16.3 now names `43b84e3a…`; record §5.4 and this review use it; the temp file hashes to `43b84e3a…`/`3E902113…`. | **CLOSED** |
| AUD-P3D-01 — Markdown editor hidden with no affordance on a failed/empty output (Low) | Gate the hide on a rendered block and non-empty source; add S4-25c | `hasMarkdownSource` is required; S4-25b (failed) and S4-25c (empty) pass; mutant f fails S4-25c 4/4. | **CLOSED** |
| AUD-P3D-02 / QA-P3D-06 — stale P3-D wording | Correct handoff §15.1/§15.3 and record §4.5/§4.7/spec header | Handoff S4-20 now says instrumentation before page scripts; record §4.5 says a pre-boot hook and §4.7 names S4-25 as the observable discriminator (S4-20..24 as bounds/locks); the spec header describes the pre-boot hook; the 150/150/2 mutant rows are in §4.8. The historical cycle-log entry is superseded. | **CLOSED for the named items; new §4.4/§4.5 issue → AUD-P3E-01** |

The P3-E QA report's PASS WITH FINDINGS is consistent with the app identity and the independently
measured counts; its findings were informational, and the remediation did not weaken any assertion.

---

## 10. Findings (AUD-P3E-*)

### AUD-P3E-01 — record P3-D identity/test table is inconsistent with the final branch — **Informational** (documentation)

**Evidence.** `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` §4.4 (line 534)
has:

```text
| P3-D candidate | `511778be5308db66320b0b2dc98784a6daf71412` | `1976EFE2…` | 210,242 | 5,270 | 5,271 |
```

`511778be…` is the final P3-E branch app: it contains the P3-E SQL/timeout hunks *and* the P3-D
empty-source fix. The P3-D batch app (post-auditor remediation) was `43b84e3a…` (206,967 bytes,
5,195 CRLF), which §5.4 correctly calls "Pre-P3-E (P3-D approved)" (line 687) while giving
`511778be…` as the "Final candidate (P3-E + P3-D empty-source fix)" (line 689). Two smaller
inconsistencies in the same P3-D section: §4.5's test table lists S4-25b but not the added S4-25c,
although §4.6/§4.9 cite S4-25c; and §4.8's QA-P3D-01 bullet's historical sentence
"the final candidate is `408e1113…`" (line 598) was true at P3-D QA time but is now an unqualified
stale reference.

**Impact.** Documentation only. The binding record currently presents the P3-D batch identity as a
build that includes P3-E, omits one of the two AUD-P3D-01 residual rows, and carries an unqualified
"final" identity from an earlier build. A reader cannot reconstruct the P3-D identity/test set from
§4.4/§4.5, and the record contradicts §5.4 and the P3-D auditor decision. No app behaviour,
persisted data or test result changes.

**Recommendation (documentation-only).** Restore the §4.4 row to the P3-D candidate `43b84e3a…`
(or `408e1113…` with a "pre-remediation" note), add S4-25c to the §4.5 table, qualify the §4.8
"final candidate" sentence as "the then-final P3-D candidate", and keep `511778be…` in §4.9/§5.4 as
the final P3-E/residual build.

### AUD-P3E-02 — Pyodide loader timeout is logged under source `Python`, not `System` — **Informational** (documentation)

**Evidence.** Handoff §16.2 C (lines 728–729) and record §5.2/§5.8 say the loader timeout "records
the timeout once in the System log". The app's loader callback calls
`logError('Python', PYODIDE_LOAD_TIMEOUT_ERROR)` (line 1689); the Error Log source tag is `Python`
(the QA probe's `PY_ROWS` shows `"tag":"Python"`). The JS timeout instead reaches
`markJsRunnerDead(reason)` → `logError('System', err.message, '')` (line 3668), which is the only
timeout that uses `System`. The substantive QA-P3E-01 disclosure (a timer entry plus the failed
run's cell entry, two Error Log rows with distinct tags) is correct.

**Impact.** Documentation only. An implementer reading "System log" could look for a `System`-tagged
loader row that does not exist. No functional or test impact.

**Recommendation (documentation-only).** Say "records the timeout once in the application Error Log
with source `Python`" for the loader, and keep `System` for the JS realm-death entry, in handoff
§16.2 C and record §5.2/§5.8.

### Non-findings checked and cleared

- **SQL cap/full execution/reset:** code and S4-26/S4-27 agree; no storage/schema effect.
- **JS timer leaks/double rejections/dead races:** `settled`/`clearTimeout` guards on every settle
  path; the timed-out entry is deleted before `markJsRunnerDead`; later runs are rejected before
  `ensureJsRunner`. None found.
- **Pyodide retry/duplicate rejection/late body:** `settled` guards the promise; the retry starts
  cleanly; a late body cannot clear the retry's promise; the late-success instance overwrite is
  documented.
- **Persistence and hooks:** `toPersistedCell` unchanged; no app test hook; doubles are harness-only.
- **Successful formatting:** no formatter change; P2-B/P2-A green.
- **P3-D residual:** S4-25c is real and the no-source-gate mutant fails 4/4.
- **Negative control:** 16/4 with S4-30 as the documented pre-green lock; it is not a whole-spec
  failure and not a 20/20 control.

---

## 11. Gate G3 status — NOT DECLARED

Gate G3 is **not declared** by this report. Clause-by-clause:

| G3 clause | Evidence status |
| --- | --- |
| Rapid run/re-run cannot misattribute outputs | Supplied by P3-A; 28/28 green; guard unchanged. |
| Concurrent Python cannot misattribute outputs | Supplied by P3-B; 24/24 green; queue/sink/inspector unchanged. |
| Tab switches and deletion cannot misattribute outputs | P3-A/B/C rows green; P3-D S4-23 exercises 50 tab switches/add-delete cycles. |
| Run-all deterministic failure/stop/cancel and truthful completion | Supplied by P3-C; 28/28 green. |
| 50 render cycles / retained detached listeners bounded | Supplied by P3-D; 32/32 incl. the S4-25c residual; the P3-D reviewer's P3-C control (4/28) is recorded evidence; this is DOM/wrapper/handler/listener accounting, not heap/GC proof. |
| SQL scope, JS/Python timeouts, cooperative-vs-termination distinction | **P3-E contributes** this decision: 20/20, control 16/4, mutants a–e caught; Python/sync-JS/`db.exec` limits documented, not claimed. |
| Static guards/documentation package and final matrix/stability/rollback | **P3-F remains** (static guards, docs, final package); this report is a batch decision, not the final G3 audit. |

P3-E supplies SQL/timeout limits. P3-F and the final G3 audit remain; G3 stays open.

---

## 12. Residuals and explicit non-coverage

- No Python hard timeout or cancellation; a pending Python run keeps `[*]` and blocks later Pyodide
  work through the P3-B queue while JS cells stay responsive; reload clears the transient state.
- A synchronous JS infinite loop blocks the shared renderer thread and cannot be interrupted without
  a worker; only pending/never-settling runs are closed by the host timer.
- `db.exec` is synchronous and cannot be interrupted; the cap bounds only rendered rows.
- A late Pyodide loader success after the 30 s timeout may still set the instance (and, with a
  retry, a second instance); the status badge can remain "Load timed out" while Python is usable.
  Documented, not a correctness failure.
- The sql.js double does not count `Database` constructions, so "fresh DB" and init-promise clearing
  are code-reviewed; the observable reset evidence is `close()`, the lost table and `no such table`.
  The JS timer clearing, reference nulling and per-element listeners are likewise code-reviewed.
- Real sql.js and real Pyodide/matplotlib remain outside the committed matrix; WebKit, native
  pickers and real CDN-denied modes remain outside, as before.
- The timeout produces two Error Log rows by design (timer + cell); that is QA-P3E-01, disclosed.
  The "System log" tag wording is AUD-P3E-02. The 120 ms `switchToTab` and 80 ms palette helper
  waits are pre-existing.
- G3 is not declared; P3-F and the final audit remain.

---

## 13. Repository state

This review was read-only apart from this report. The app blob was `511778be…` before and after
every run; the temp control was `43b84e3a…`/`3E902113…` before and after; `git status` showed only
this report as untracked before the commit. No app, test, handoff, record, cycle log, QA report,
prior report or fixture was modified. Nothing was pushed, merged, reset, cleaned, stashed or
switched. The only commit is this file:

```text
git add docs/audit/Notebook_Studio_Phase3E_Auditor_Decision.md
git commit -m 'Audit (independent): Phase 3 P3-E decision and G3 evidence status'
```
