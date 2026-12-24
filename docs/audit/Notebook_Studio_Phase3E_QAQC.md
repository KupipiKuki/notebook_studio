# Notebook Studio — Phase 3 P3-E independent QA/QC report (SQL scope/reset/row cap, runtime timeouts, documented limits)

Reviewer: independent QA/QC (spawned reviewer; not the P3-E coder and not the Phase 3 auditor).
Date: 2026-12-03. Repository `C:\Git\notebook_studio`, branch `wp/phase1`. The reviewed candidate is
HEAD **`68d0841c41bb9f22b252d20a5728b512207b0489`** ("Phase 3 P3-E: SQL scope/reset/row cap, runtime
timeouts, documented limits") on top of `5d98caa` (P3-E addendum), `7bbcf12` (P3-D auditor
remediation), `343d04c`, `51065de`. At the start of the review the working tree was clean and the
checked-out app was blob `e65a6cc…`, SHA-256 `11340BA7…`, 210,152 bytes (verified before any run).

**Moving-tree disclosure.** During the review the parent workflow committed the P3-D QA/QC closure
(`bf2b91d`) and left unrelated P3-D follow-up edits uncommitted in the shared working tree (a
Markdown empty-source gate in the app, a new S4-25c row, and handoff/record wording). None of that is
part of P3-E. To avoid testing a moving application, all candidate evidence below was produced in a
pristine `git archive HEAD` snapshot of `68d0841` at `%TEMP%\nb-head-68d0841` (app SHA-256
`11340BA7…`, 210,152 bytes, 5,269 CRLF pairs; the snapshot produced 510 tests, i.e. the HEAD test
set, not the dirty tree's 514). The repository's `68d0841:scripts/notebook-studio.html` blob is still
`e65a6cc…`. The negative-control app was the byte-exact pre-P3-E blob `43b84e3a…` at
`%TEMP%\opencode\notebook-studio-pre-p3e.html`.

Governing documents (read, not modified): `notebook_studio_remediation_plan.md` §6 and Gate G3;
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` §16 (P3-E addendum, committed `5d98caa`);
`docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` §5; prior QA format in
`docs/audit/Notebook_Studio_Phase3D_QAQC.md`.

---

## 1. Verdict

**P3-E QA/QC verdict: PASS WITH FINDINGS.**

The application implements the P3-E design and the binding rows discriminate it from the pre-P3-E
app. `SQL_ROW_LIMIT = 500` caps rendered rows per result (the query still runs fully) and appends the
exact note `… N more rows not shown (limit 500)`; `resetSqlDatabase` closes the app-wide DB, nulls
`sqlJsDb`/`sqlJsInitPromise`, and is exposed as the palette command **Reset SQL Database**; a 10 s
host timer per JS run deletes the pending entry, rejects with `JavaScript execution timed out; reload
the page`, marks the realm dead through `markJsRunnerDead(reason)`, and leaves the single runner frame
in place so later runs get `JavaScript sandbox was terminated; reload the page`; the Pyodide loader
is bounded at 30 s with banner/status/log, `pyodideLoadingPromise` cleared so a retry can start, and
no sink assigned by the loader. The app diff is confined to SQL and the two runtime timeouts: no
storage key, schema, export, Studio Bus, worker, dependency, persisted field, app test hook, or
P3-A/B/C/D semantic change.

Independently measured evidence (pristine HEAD snapshot, background shell, no concurrent browser
suite, `--workers=4` where stated): P3-E **20/20**; negative control on the byte-exact pre-P3-E app
**16 failed / 4 passed** (S4-26/27/28/29 fail on all four combinations; S4-30 is the documented
pre-green lock); P3-A **28/28**, P3-B **24/24**, P3-C **28/28**, P3-D **28/28**, P2-B **66/66**, P2-A
**82/82**; full matrix **510/510** at 4 workers; stability P3-E `--repeat-each=5` **100/100** (clean
rerun; one earlier attempt was 90/100 solely from Firefox `fonts.gstatic.com` CORS console noise);
rollback **2/2**; `--list` **510 tests in 11 files**; inline script **166,968 chars**; spec/helpers
parse OK; `git diff --check` clean. Five independent mutants were each caught by the intended row.

Two non-blocking findings remain:

- **QA-P3E-01 (Informational — timeout logging):** each timeout appears twice in the Error Log (a
  System/loader entry plus the failing cell's language entry). The addendum's Pyodide wording "logs
  once" is true of the timer callback only; the functional contract (banner, promise cleared, retry,
  no sink, fail-closed) is met.
- **QA-P3E-02 (Informational — documentation accuracy):** handoff §16.3 still names pre-P3-E blob
  `408e1113…` (the pre-`7bbcf12` P3-D build) as the negative-control target. The actual P3-E parent
  is `43b84e3a…`, which the record §5.4 and this review used. Documentation only.

**Gate G3 is not declared by this report (or by the coder).** P3-E contributes the SQL scope/reset/row
cap and the JS/Pyodide timeout limits with documented non-cancellable/synchronous limits; P3-F
(static guards/docs and the final full-matrix/stability/rollback package) remains, and the auditor
decision is still required.

---

## 2. Scope and method

Independently reviewed, not taken from the record:

1. Plan §6 (bullets 6 and 7) and Gate G3, handoff §16 in full, record §5, and the prior P3-D QA
   report.
2. The complete app delta `43b84e3a…` (pre-P3-E blob) -> `e65a6cc…` (candidate) hunk by hunk:
   **+116/−42 in 8 hunks** (Pyodide loader, SQL cap, reset command, JS timeout, `markJsRunnerDead`
   reason, palette entry).
3. `tests/phase3-e-runtime-limits.spec.js` and the P3-E additions to `tests/helpers.js` line by line:
   row coverage, exact assertions, `.skip`/`.only`/`fixme`, fixed sleeps, the page clock, and the
   `NB_APP_PATH` control path.
4. Every required command in fresh Playwright contexts, sequentially (no concurrent browser suite):
   P3-E matrix; negative control; P3-A/B/C/D/P2-B/P2-A regressions; full matrix at 4 workers;
   stability; rollback; `--list`; inline syntax; spec/helper parse; scoped `git diff --check`.
5. Independent mutants on `%TEMP%` app copies through `NB_APP_PATH` (repository app never changed):
   (a) remove the SQL row cap; (b) remove the reset palette command; (c) remove the JS run timer;
   (d) reject on timeout without marking the realm dead; (e) remove the Pyodide loader timer.
6. Read-only probes: the exact Error Log rows after each timeout, and the candidate's exact output
   messages.
7. Identity and repository state re-derived before and after. No app, test, handoff, record, cycle
   log, prior report or fixture was modified. The only repository addition is this report; probes,
   mutants and the pristine snapshot live under `%TEMP%`; `test-results/` is gitignored.

---

## 3. Application identity (independently re-derived)

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| **P3-E candidate (`68d0841`, working tree at review start)** | **`e65a6cc6b22c76dbf66ed1653b799cf4a6688202`** | **`11340BA739B8DA9D43A7A6878EE699EBDE65AA848DF5775AFE046F1AFA35C3F3`** | **210,152** | **5,269** | **5,270** |
| Pre-P3-E (`68d0841^`, P3-D approved), CRLF reconstruction from blob | `43b84e3a53026fa7c7b598312a590eae3b2038a0` | `7203EFD123E64E9E0C2B47DE994EF5244ED63B4C6D9AEA86DCC6C3D7510909D1` | 206,967 | 5,195 | 5,196 |

Git blobs are LF-normalised (`e65a6cc…` is 204,883 bytes; `43b84e3a…` is 201,772 bytes). The
negative-control file `%TEMP%\opencode\notebook-studio-pre-p3e.html` is the blob-exact LF copy:
`git hash-object --no-filters` = `43b84e3a53026fa7c7b598312a590eae3b2038a0`, 201,772 bytes, 0 CRLF
pairs, SHA-256 `3E9021137AA42D3438BED7AF7B694C889C69B1936F02503B04B7035280A87266`. It re-hashed to
`43b84e3a…` before and after the control run. The pristine snapshot's app has the candidate SHA-256
`11340BA7…` and 210,152 bytes; `git diff 43b84e3a e65a6cc` is exactly **+116/−42 in 8 hunks**.

---

## 4. Diff scope and contract review

| Hunk | Area | Change |
| ---: | --- | --- |
| 1661 | Pyodide loader | Adds `PYODIDE_LOAD_TIMEOUT_MS = 30000` and `PYODIDE_LOAD_TIMEOUT_ERROR`. |
| 1673 | `getPyodide` | Wraps the script load + `loadPyodide` in a 30 s timer; timeout hides the banner, sets the status, logs once, nulls `pyodideLoadingPromise`, rejects. Success/error clear the timer and are guarded by `settled`. |
| 3391 | SQL | Adds `SQL_ROW_LIMIT = 500`. |
| 3399 | `executeSql` | Slices each `result.values` to 500 rendered rows (query still runs fully) and appends the exact note when longer. |
| 3426 | SQL reset | Adds `resetSqlDatabase()` (close, null both caches, toast) with the app-wide-scope comment. |
| 3605 | JS realm | `markJsRunnerDead(reason)` accepts a reason (default unchanged), logs `err.message`. |
| 3818 | `runInJsSandbox` | Per-run 10 s timer; on fire deletes the pending entry, rejects with the timeout error, calls `markJsRunnerDead(JS_RUN_TIMEOUT_ERROR)`; settle wrappers clear the timer. |
| 4990 | Palette | Adds **Reset SQL Database** (category Run). |

No hunk touches storage/`schemaVersion`, save/load/import/export shapes, the Studio Bus, the P3-B
Pyodide queue, P3-C run-all policy, the P3-A generation/ownership guard, the single runner frame, or
the BroadcastChannel construction. No new persisted field and no app test hook (the SQL/Pyodide
doubles are routed test fixtures, not app references). The `markJsRunnerDead` signature change is
within the timeout contract; the no-argument default preserves the pre-existing P2-B behavior, and
P2-B is 66/66.

---

## 5. Semantics (adversarial source review)

### 5.1 SQL scope, reset, row cap

- One app-wide `SQL.Database` is created lazily by `initSqlJsEngine` and shared by every notebook and
  cell; it is in-memory and persists until reload or reset. This matches the documented scope.
- `resetSqlDatabase` calls `close()` on the current DB (best-effort `try/catch`), sets `sqlJsDb = null`
  and `sqlJsInitPromise = null`, then toasts `SQL database reset`. The next run creates a fresh empty
  DB through the normal init path. If reset is invoked while the very first CDN init is still pending,
  that pending load can still create an empty DB; this is benign (no data exists) and is not a
  persistence path.
- `executeSql` calls `db.exec(code)` first, then caps each result's rendered `values` with
  `slice(0, 500)` and appends `… N more rows not shown (limit 500)` when `values.length > 500`. The
  note uses U+2026 and the `VALUES.length − 500` remainder, per result. `db.exec` remains synchronous
  and is not interrupted; the cap is rendering-only, as documented.

### 5.2 JavaScript pending-run timeout

- The timer is armed in `runInJsSandbox` before `postMessage`, one per run. On fire it checks
  `settled`, deletes the run's `jsPendingRuns` entry, rejects with
  `JavaScript execution timed out; reload the page`, then calls `markJsRunnerDead` with that reason.
- `markJsRunnerDead` is idempotent, closes and nulls the port, rejects every other pending run through
  its settle-guarded `record.reject` (which also clears that run's timer), clears the pending maps and
  logs the reason. The frame is not removed or recreated.
- Later runs hit `if (jsRunnerDead) throw new Error(JS_SANDBOX_DEAD_ERROR)` before `ensureJsRunner`, so
  they never create a second frame and get the exact dead message.
- The record's `resolve`/`reject` wrappers set `settled` and `clearTimeout`; a result arriving after
  the timeout finds no pending entry and is ignored. The timeout's own run was deleted before
  `markJsRunnerDead`, so it is not double-rejected. A synchronous infinite loop still blocks the
  renderer thread and the timer cannot fire; that is documented as a limit, not claimed.

### 5.3 Pyodide loader timeout

- `getPyodide` returns the existing instance or loading promise; otherwise it arms a 30 s timer and
  starts the script load + `loadPyodide` in an async body. On timeout it hides the banner, sets
  `Python: Load timed out`, logs the exact error once, nulls `pyodideLoadingPromise` (so the next call
  starts a fresh load) and rejects. Success/error clear the timer; `settled` prevents a late body from
  resolving/rejecting the already-settled promise.
- `activeOutputSink` is assigned only **after** `await getPyodide()` in the Python task, so the loader
  itself is not given a sink and cannot route stdout/stderr to a cell. A late first-load success can
  still set `pyodideInstance` (documented); a retry can then succeed, and the test proves a clean
  retry with exactly the retry's output. A late success can leave the status badge at "Load timed
  out" while the instance is usable; this is a cosmetic residual, not a correctness failure.
- The P3-B queue is attached to both outcomes, so a timed-out load does not wedge later Pyodide work.

### 5.4 Documented limits

The record §5.3 and handoff §16.2 D are accurate: Python is not cancellable (a pending Python cell
keeps `[*]`, blocks later Pyodide work, but JS cells still run; reload clears the transient state);
`db.exec` is synchronous and cannot be interrupted; the SQL cap bounds only rendering; a synchronous
JS loop cannot be interrupted without a worker. S4-30 verifies the pending-Python/host-responsiveness
claim and the reload-clears-state claim.

---

## 6. Test-quality inspection

- Five rows (`S4-26…S4-30`) × two browsers × two origins = **20 tests**, fresh contexts, synthetic
  storage, `trackErrors(...).expectNone()`.
- No `.skip`, `.only`, `fixme`, retry or fixed sleep in `phase3-e-runtime-limits.spec.js`. The only
  reachable fixed sleep is the pre-existing `h.switchToTab` 120 ms settle in S4-26 (also noted in the
  prior P3-D review); no assertion depends on elapsed time.
- The timeout rows install Playwright's page clock **after boot and before the run**, so the 10 s/30 s
  timers are created under the fake clock; the test fast-forwards exactly the timeout and polls the
  Node side. There is no test-side sleep. Mutants (c) and (e) show the rows stall when the app timer is
  removed, so the timeout fires only via the app's timer.
- Assertions are exact and non-vacuous: S4-26 checks `[2]`, the table content, `closed = 1`, `[!]` and
  `no such table`; S4-27 checks exactly 500 body rows and the exact U+2026 note; S4-28 checks the
  exact timeout text, one runner frame, and the exact dead text on the next run; S4-29 checks the
  exact timeout text, then `[1]` and `['PY-OK', 'Out: OK']` on retry; S4-30 checks `[*]`, a
  successful JS run while Python is pending, and `[ ]`/empty output after reload.
- The SQL double is the labeled API-boundary renderer-path double, extended backward-compatibly with
  `scope`/`rows` and `close()`; its default result is unchanged (P2-A's SQL restore row still passes).
  The Pyodide queue double gains opt-in `hangFirstLoad`/`hang`; the existing P3-B rows still pass
  24/24. The app contains no reference to either double.
- `trackErrors` has only the pre-existing `favicon` allowance. One stability attempt was 90/100
  because Firefox logged `fonts.gstatic.com` CORS/font failures; a clean rerun was 100/100. This is
  the known external-font flake class, not an app assertion failure, and the handoff permits
  environment-only retries.

---

## 7. Evidence runs (exact counts)

All candidate runs were sequential in a background shell, no other browser suite concurrent, against
the pristine HEAD snapshot. `--workers=4` only where stated.

| Check | Result |
| --- | --- |
| P3-E matrix | **20/20 passed** (16–19 s): 10 Chromium (5 `file`, 5 HTTP), 10 Firefox (5 `file`, 5 HTTP); 5 per browser/origin combination. |
| Negative control, byte-exact pre-P3-E app `43b84e3a…` | **16 failed / 4 passed** (1.3 m): 4 fail + 1 pass per combination; S4-26/27/28/29 fail, S4-30 passes on all four. |
| P3-A `phase3-determinism.spec.js` | **28/28 passed** (22 s): 14 per browser, 14 per origin, 7 per combination. |
| P3-B `phase3-b-pyodide-queue.spec.js` | **24/24 passed** (20 s): 12 per browser, 12 per origin, 6 per combination. |
| P3-C `phase3-c-run-all.spec.js` | **28/28 passed** (20 s): 14 per browser, 7 per combination. |
| P3-D `phase3-d-retention.spec.js` (HEAD set, 7 rows) | **28/28 passed** (45 s): 14 per browser, 7 per combination. |
| P2-B `phase2b-js-isolation.spec.js` | **66/66 passed** (33 s): 33 per browser (16 per origin + 1 static guard per browser). |
| P2-A `phase2-security` + `phase2-qa-strengthening` | **82/82 passed** (31 s): 41 per browser (20 per origin + 1 static guard per browser; security 13/origin + static, QA 7/origin). |
| Full committed matrix, 4 workers | **510/510 passed** (5.8 m): 255 per browser; 252 `file`, 252 HTTP, 6 origin-neutral (rollback 2, S3-12 2, S2-12 2). |
| Stability P3-E `--repeat-each=5` | **100/100 passed** (1.1 m): 50 per browser, 50 per origin, 25 per combination (5 rows × 5 repeats). A prior attempt was 90/100 with only Firefox font-CDN console errors. |
| Rollback compatibility | **2/2 passed** (5.1 s). |
| `npx playwright test --list` | **510 tests in 11 files**. |
| Inline syntax (`node tests/check-inline-syntax.mjs`) | OK (**166,968 chars**). |
| Spec/helpers parse (`node --check` on `.mjs` copies) | OK / OK. |
| Scoped `git diff --check` | exit 0. |

The full-matrix runs made in the shared repository while the unrelated follow-up was being written
showed `ENOENT` download-artifact failures and Firefox font/boot noise; those were caused by
concurrent activity in the same tree, not by P3-E. The pristine snapshot at 4 workers passed 510/510
with no retries.

---

## 8. Negative control (required, byte-exact pre-P3-E app)

| Row | Chromium `file` | Chromium `http` | Firefox `file` | Firefox `http` | Observed failure on the pre-P3-E app |
| --- | --- | --- | --- | --- | --- |
| S4-26 | fail | fail | fail | fail | `__sqlDouble.closed` = 0 vs 1 (no reset command); the next select still succeeds. |
| S4-27 | fail | fail | fail | fail | 600 body rows vs exactly 500 (no cap/note). |
| S4-28 | fail | fail | fail | fail | stays `[*]` after 10 s (no host timeout). |
| S4-29 | fail | fail | fail | fail | stays `[*]` after 30 s (no loader timeout). |
| S4-30 | **pass** | **pass** | **pass** | **pass** | Documented pre-green lock: pending Python already stays `[*]`, JS already runs, reload already clears. |

This exactly matches the addendum: the four new behaviors are discriminated on every combination,
and S4-30 is a lock on pre-existing behavior.

---

## 9. Independent mutants (`%TEMP%` copies, `NB_APP_PATH`)

Each mutant changed exactly one hunk of the candidate; the repository app was never modified. Mutants
were run on Chromium, `file` + loopback HTTP (2 tests each) to isolate the row; the app logic is
browser-agnostic and the full candidate matrix is green on both browsers.

| Mutant | Change | Result | Row(s) that caught it |
| --- | --- | --- | --- |
| (a) | `SQL_ROW_LIMIT` 500 -> 10000 (cap removed) | **2 failed** | **S4-27** both origins: 600 rows vs expected 500 (and no note). |
| (b) | Delete the **Reset SQL Database** palette entry | **2 failed** | **S4-26** both origins: `closed` 0 vs 1. |
| (c) | Replace the JS run `setTimeout(...)` with `const timer = null` | **2 failed** (~1 min) | **S4-28** both origins: after `fastForward(10000)` it stays `[*]`; the line-147 poll times out. |
| (d) | Keep the timeout rejection but remove `markJsRunnerDead(JS_RUN_TIMEOUT_ERROR)` | **2 failed** | **S4-28** both origins: the second run returns `[1]` instead of `[!]` (line 154). |
| (e) | Replace the Pyodide loader `setTimeout(...)` with `const timer = null` | **2 failed** (~1 min) | **S4-29** both origins: after `fastForward(30000)` it stays `[*]`; the line-179 poll times out. |

No required mutant survived. This also proves the clock rows are meaningful: with the app timer
removed the timeout never fires, so the tests are not passing because of a test-side sleep or a
real-time wait.

---

## 10. Exact-message and log probes

- App source constants are exactly `JavaScript execution timed out; reload the page` and `Pyodide load
  timed out; reload the page`; the SQL note is exactly `… N more rows not shown (limit 500)` with
  U+2026 (verified by code point).
- Read-only probe of the Error Log after each timeout (Chromium, `file`):

```text
JS_ROWS  [{"tag":"System","msg":"JavaScript execution timed out; reload the page"},
          {"tag":"JAVASCRIPT","msg":"JavaScript execution timed out; reload the page<source>"}]
PY_ROWS  [{"tag":"Python","msg":"Pyodide load timed out; reload the page"},
          {"tag":"PYTHON","msg":"Pyodide load timed out; reload the page<source>"}]
```

The cell output line carries the exact message, and the realm-death/system entry is the existing
fail-closed log. The duplicate is QA-P3E-01. No page/console error was produced by either timeout.

---

## 11. Findings

### QA-P3E-01 (Informational — timeout logging): each timeout produces two Error Log entries

**Evidence.** The timeout callback logs the exact message once (`logError('Python', …)` for the
loader, `markJsRunnerDead(reason)` -> `logError('System', …)` for JS), but `commitRun` then logs the
same failure under the cell language tag (`PYTHON`/`JAVASCRIPT`) with the source snippet. The probe
above shows two rows per timeout. `logError` de-duplicates only an immediately repeated
same-source/same-message entry, and these sources differ (`System`/`Python` vs
`JAVASCRIPT`/`PYTHON`), so both remain.

**Impact.** None on the contract: the timeout fires, the pending entry is removed, the realm is dead
for later JS runs, the Pyodide promise is cleared for a clean retry, and no sink is assigned. The
addendum's "logs once" (§16.2 C) is true of the timer callback but not of the user-visible Error Log.
Recommendation: either accept the system + cell entries as intentional (they have distinct tags) or
reword "logs once" and/or suppress the cell-level duplicate if a single row is desired. Blocking:
no.

### QA-P3E-02 (Informational — documentation accuracy): stale negative-control blob in handoff §16.3

**Evidence.** Handoff §16.3 names the negative-control app as blob
`408e111399ee7709903c1a80013f4a22540bfe49`. That is the pre-`7bbcf12` P3-D build (201,511 LF bytes);
`git log --find-object` shows it at `a224076`, and `7bbcf12` replaced it. The actual P3-E parent is
`43b84e3a53026fa7c7b598312a590eae3b2038a0` (201,772 LF bytes), which record §5.4 and this review
used. The addendum was committed at `5d98caa`, before `7bbcf12`, so the reference is simply stale; it
does not affect the control result (both pre-P3-E builds lack the four new behaviors).

**Impact.** Documentation only. Recommendation: correct §16.3 to `43b84e3a…` before the G3
documentation freeze. Blocking: no.

---

## 12. Residuals and Gate G3 status

- Python has no hard timeout/cancellation: a pending Python cell keeps `[*]` and blocks later Pyodide
  work through the P3-B queue, while JS cells stay responsive; reload clears the transient state
  (S4-30, documented).
- A **synchronous** JS infinite loop blocks the shared renderer thread; the host timer cannot fire.
  P3-E closes only the pending/never-settling vectors; a worker would be required for the sync case.
- `db.exec` is synchronous and cannot be interrupted; `SQL_ROW_LIMIT` bounds rendered rows only.
- Real sql.js is not exercised in the committed matrix (labeled API-boundary double). Real
  Pyodide/matplotlib, WebKit and native pickers remain outside, as before.
- A late first Pyodide load success after the 30 s timeout may still set the instance; a retry may
  create a second instance and the status badge can stay "Load timed out" while Python is usable. This
  is accepted/documented, not a correctness failure.
- The timeout duplicate Error Log entry is QA-P3E-01; the stale §16.3 blob is QA-P3E-02.
- The pre-existing `switchToTab` 120 ms settle is reachable from S4-26; the P3-E spec itself has no
  fixed sleep.
- A stability attempt can be failed by Firefox `fonts.gstatic.com` CORS console errors under load;
  the clean rerun is 100/100. This is environmental, not a P3-E assertion weakness.

**Gate G3:** **not declared.** P3-E contributes the SQL scope/reset/row-cap limits and the JS/Pyodide
runtime timeouts, with the documented Python/synchronous/db.exec limits. P3-F (static guards/docs and
the final full-matrix/stability/rollback package) remains, and the independent auditor decision is
still required. This report neither declares nor closes G3.

---

## 13. P3-E QA/QC decision

**P3-E QA/QC verdict: PASS WITH FINDINGS.**

The application change is behaviorally correct, confined to SQL and the two runtime timeouts, and
regression-free in this environment. The five binding rows pass on all four combinations; the
byte-exact pre-P3-E negative control fails exactly S4-26/27/28/29 and passes only the documented
S4-30 lock; the independent mutants a–e are all caught by the intended assertions; the full matrix is
510/510 at 4 workers; stability, rollback and identity checks are clean. The two findings are
informational (timeout Log duplication and one stale handoff blob reference); neither is a blocking
application defect. The only repository change from this review is this report.
