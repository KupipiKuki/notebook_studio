# Notebook Studio — Phase 3 P3-B independent QA/QC report (serialized Pyodide queue, sink ownership, inspector sequence)

Reviewer: independent QA/QC (spawned reviewer; not the P3-B coder and not the P3-A auditor).
Date: 2026-12-03. Branch `wp/phase1`, repository `C:\Git\notebook_studio`.
Reviewed chain: `9b1e28c` (origin/`wp/phase1`, Phase 2 complete, Gate G2) → `b3a6d79` (Phase 3
handoff) → `bdf1d13` (P3-A implementation) → `a4ea19e` (P3-A QA remediation) → `5b9e7a5`
(P3-A auditor decision) → `2613749` (P3-B binding addendum) → HEAD `e76840c` (P3-B implementation).
Governing documents: `notebook_studio_remediation_plan.md` §6 bullets 2 and 4 and Gate G3
(byte-unmodified); `docs/remediation/Notebook_Studio_Phase3_Handoff.md` §13 (binding addendum,
including §13.6); `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` §2;
`docs/audit/Notebook_Studio_Phase3_Auditor_Decision.md`; prior QA format
`docs/audit/Notebook_Studio_Phase3_QAQC.md`.

---

## 1. Verdict

**P3-B QA verdict: PASS WITH FINDINGS.**

The application change does what handoff §13 specifies. One global `pyodideQueue`/`runPyodideExclusive`
chain serializes every Pyodide operation; `executePython` runs the loader, the optional matplotlib load
and AGG bootstrap, the user code and `captureMatplotlibFigures` as one queued task, assigns
`activeOutputSink` only after `getPyodide()` resolves and clears it in `finally`; a rejected task cannot
wedge the chain while the caller still receives the rejection; the inspector queues its snapshot,
never assigns a sink, and drops older renders with a monotonic `inspectorSeq` plus drawer/body guards;
`installPyPackage` queues `getPyodide` + `loadPackage('micropip')` + `pyimport` + `install`. The app diff
is confined to those areas; no storage key, `schemaVersion`, export, Studio Bus, P2-B runner, output
formatting or persisted cell field changed, and no test hook was added to the app.

Independently measured candidate evidence: P3-B **24/24**, P3-A **28/28**, P2-B **66/66**, P2-A
**82/82**, full committed matrix **434/434**, P3-B stability `--repeat-each=5` **120/120**, rollback
**2/2**, `--list` **434 tests in 8 files**, inline script **158,284 chars**, spec parse OK,
`git diff --check` clean. A deliberately de-queued mutant fails S4-07 **4/4** with
`START A, START B, END B, END A`, isolating the queue as the serializer rather than the test double.

Three findings remain, all test/evidence-side and non-blocking for the app:

- **QA-P3B-01 (Medium, test-side):** the required negative control is not a deterministic S4-07
  falsifier. On one full control run it returned **19 failed / 5 passed**, with S4-07 passing on
  Firefox/`@http` against the byte-exact pre-P3-B app; the second full run returned the expected
  **20 failed / 4 passed** and a targeted S4-07 repeat failed 20/20. The row has no barrier proving
  the second click landed inside the 700 ms overlap window. §8–§10.
- **QA-P3B-02 (Low, documentation):** record §2.6 / cycle log line 400 state the control as
  categorical 20/4; QA measured 19/5 on one of two full runs. The figure should be attempt-level and
  qualified by QA-P3B-01. §8.
- **QA-P3B-03 (Low, test completeness):** S4-11 omits the addendum's explicit "row count exact"
  assertion; it asserts the final rendered text only. §6/§10.

**Gate G3 is not declared by this report** (or by the coder). P3-B contributes real
concurrent-Python/inspector/installer serialization evidence, but run-all policy, 50-cycle retention,
SQL scope/timeouts and the static guards remain P3-C..P3-F. §12.

---

## 2. Scope and method

Independently reviewed, not taken from the record:

1. Plan §6/Gate G3, handoff §13 in full (including §13.6 AUD-P3A-01/-02), record §2, the P3-A auditor
   decision, and the prior QA report format.
2. The complete app diff `5b9e7a5..HEAD -- scripts/notebook-studio.html` hunk by hunk (61 insertions /
   27 deletions), and `a4ea19e..HEAD -- scripts/notebook-studio.html` (same patch-id, i.e. P3-B delta
   only). Also read `getPyodide`/loader caching, `captureMatplotlibFigures`, the P3-A `runCell`/ctx
   guard, and every `runPythonAsync`/`loadPackage`/`pyimport` call site.
3. The `tests/helpers.js` diff (append-only: `installPyodideQueueDouble` + `pyQueueLog`; the existing
   `installPyodideDouble` is untouched) and `tests/phase3-b-pyodide-queue.spec.js` line by line,
   including `.skip`/`.only`/retry/fixed-sleep checks, assertion exactness, and the negative-control
   path (`NB_APP_PATH` affects both `file://` and the loopback HTTP server via `APP_PATH`).
4. Every required command, in fresh Playwright contexts on this machine (background shell; list logs
   in `%TEMP%\opencode\p3b-*`): P3-B matrix; whole negative control (twice), a targeted S4-07
   control repeat; P3-A; P2-B; P2-A; full matrix; stability; rollback; `--list`; inline-syntax; spec
   parse; `git diff --check`.
5. Adversarial probes beyond the suite: (a) a single-hunk de-queued mutant of the candidate; (b) a
   standalone late-second-click probe on the pre-P3-B app; (c) source + behavioural verification of
   the loader-failure/sink path; (d) the control's installer-before-`END A` evidence. §9.
6. Identity and repository state re-derived before and after every run. No app, test, handoff,
   record, cycle-log, prior-report or rollback-fixture file was modified. The only repository addition
   is this report (committed). Probe scripts/mutants live only under `%TEMP%` and a gitignored
   `test-results/` file that was removed.

The negative-control temp copy was never written to; `git hash-object --no-filters` returned
`2c130ab9264c6435bb6a6bbec12960d636d62e7e` before and after all control runs.

---

## 3. Application identity (independently re-derived)

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| P3-A approved / pre-P3-B blob | `2c130ab9264c6435bb6a6bbec12960d636d62e7e` | `EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285` | 199,845 | 5,024 | 5,025 |
| **P3-B candidate (HEAD `e76840c`)** | **`cbccf97a2c905f1416f4690f27a118935d64edd3`** | **`A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF`** | **201,464** | **5,058** | **5,059** |
| Negative-control temp copy (LF, `%TEMP%`) | `2c130ab9264c6435bb6a6bbec12960d636d62e7e` | `4D6643C36A6ECE339021E08665A558655BB30FBB24986497D082331C80493540` | 194,821 | 0 (5,024 LFs) | 5,025 |

- `git rev-parse HEAD:scripts/notebook-studio.html` and `git hash-object scripts/notebook-studio.html`
  both return `cbccf97a…` (the repository applies `core.autocrlf=true`; `--no-filters` on the CRLF
  working tree returns `c419956b…`, the LF-normalized form, and is not the tracked identity).
- `Get-FileHash -Algorithm SHA256`, the byte length, the physical CRLF-pair count and the line count
  match the claimed 201,464 / 5,058 / 5,059 exactly before and after all runs.
- The temp control is the byte-exact LF blob (194,821 bytes, 5,024 LFs, 5,025 lines, SHA
  `4D6643C3…`); the pre-P3-B CRLF identity above is `2c130ab…` / `EFF125…` as recorded.
- Final re-check after all suites: same candidate blob/SHA/bytes/pairs/lines; temp blob
  `2c130ab…`; rollback fixture `d0dddc013c760e3047907d3c7948cede9be85a5a` (unchanged);
  `NB_APP_PATH` unset; `git diff --check` exit 0.

---

## 4. Diff scope and contract review

`git diff --numstat 5b9e7a5..HEAD -- scripts/notebook-studio.html` is `61 27`, and the patch-id of
`a4ea19e..HEAD` is identical to `5b9e7a5..HEAD` — the app delta is exactly the P3-B change. The hunks
are only:

1. `pyodideQueue` + `runPyodideExclusive` (one chain; next task attached to both fulfilment and
   rejection; caller receives the rejection).
2. `executePython`: the whole sequence moved inside one queued task; sink assigned after
   `getPyodide()` and cleared in `finally`.
3. `inspectorSeq` + queued snapshot + three render guards (sequence, drawer open, body connected).
4. `installPyPackage`: `getPyodide`/`loadPackage`/`pyimport`/`install` moved inside one queued task.

No change to: `runCell`/`commitRun` and the P3-A generation/identity guard; storage keys or
`schemaVersion`; exports; Studio Bus; the P2-B sandbox runner/message boundary; output formatting;
dependencies/build. No new persisted/transient cell field. No `window.__nb*` hook: the only `__nb`
token in the app is the pre-existing `__nb_content__` export-iframe id, untouched by this diff.
`tests/helpers.js` is append-only; `installPyodideDouble` is byte-for-byte unchanged. The handoff is
unchanged since `2613749`, the plan since `9b1e28c`, and the P3-A QA report is unchanged since
`a07db62`.

---

## 5. Queue correctness (adversarial source review)

- **Failure containment.** `const result = pyodideQueue.then(task, task)` runs the next task after
  either outcome; `pyodideQueue = result.then(noop, noop)` keeps the tail alive; `return result`
  preserves the rejection for the caller. `executePython` is awaited inside `runCell`'s `try/catch`,
  the inspector await is inside its own `try/catch`, and the installer await is inside its
  `try/catch`. No unhandled-rejection path was found (the loader promise is consumed by the two
  queued `getPyodide` callers; the inspector uses the already-loaded instance, and the stdout/stderr
  callbacks are read-only consumers of the sink).
- **Sink lifetime.** Inside the run task: `await getPyodide()` first, then `activeOutputSink = ctx`,
  then a `try { ... } finally { activeOutputSink = null; }`. A loader rejection happens before the
  assignment, so no sink survives a failed load; a code/package/plot error still runs `finally`.
  Because the whole operation is serialized, no other task can replace the sink mid-run. The
  inspector and installer never assign it, so their Python stdout (if any) is dropped, never
  cross-routed.
- **No nested queue.** `captureMatplotlibFigures` calls `py.runPythonAsync` directly and is invoked
  inside the already-running task; it does **not** call `runPyodideExclusive`, so the deadlock hazard
  in §13.2 is avoided. The AGG bootstrap likewise runs inside the task.
- **Loader caching.** `getPyodide` keeps `pyodideLoadingPromise` and resets it to `null` before
  rejecting; the queue does not cache or swallow the rejection. Because both `getPyodide` callers
  (run and install) are queued, concurrent first loads cannot occur.
- **Inspector.** `mySeq = ++inspectorSeq` is captured before any await; after the Python snapshot and
  `requestJsVarsSnapshot()` the function returns without rendering if a newer refresh started, the
  drawer closed, or the captured body was detached by a rerender. An older snapshot therefore cannot
  overwrite a newer one, and a closed drawer discards a pending render. A queued snapshot already in
  flight still executes (it cannot be cancelled once queued); its only effect is a discarded render.
- **Installer.** It queues the entire load/import/install sequence and disables the button around it;
  a long run delays it (documented residual), but it cannot interleave.
- **Residual failure modes (documented, not defects).** A hung task blocks the queue behind it (no
  cancellation/timeout, P3-E); code that already executed keeps shared `__main__`/sql.js/`nbVars`
  side effects (AUD-P3A-02); stdout emitted after a run's `finally` is dropped rather than misrouted
  (a conservative failure). The P3-A switch-back identity policy is unchanged (AUD-P3A-01; P3-D).

No application defect was found in the queue/sink/inspector/installer change.

---

## 6. Test-quality inspection

| Handoff §13.3 row | Independent check | Result |
| --- | --- | --- |
| S4-07 | Real Run buttons; A delayed 700 ms, B 150 ms; exact double order; exact per-cell stdout/`Out:`; prompts `[1]`/`[2]`; `expectNone` | present; genuine overlap is timing-based (finding QA-P3B-01) |
| S4-08 | Slow run + manual refresh; run output exact and marker-free; inspector eventually shows the variable; 3 `INTROSPECT_END` guard | present; the 3-completion guard makes the purity assertion non-vacuous |
| S4-09 | Shared-namespace ordering; exact order; B prints exactly `42`; prompts; `expectNone` | present; same timing-window caveat as S4-07 |
| S4-10 | Loader failure `[!]` with the loader error and no stdout; second run only its own output at `[1]` | present; explicitly the pre-green regression lock |
| S4-11 | Older delayed snapshot never wins; newest snapshot renders; MutationObserver + completion timestamps | present and causally sound; **row-count assertion missing** (QA-P3B-03) |
| S4-12 (additive) | Installer queued behind a run; exact `START A, END A, loadPackage, install`; pure run output; toast | present; control proves it fails on the pre-P3-B interleave |

- The spec has no `.skip`, `.only`, `test.fixme`, retry or `waitForTimeout`; the only timer is
  `test.setTimeout(120000)` (permitted by §13.5). Every row drives real app buttons and asserts real
  DOM text; `pyQueueLog` is harness instrumentation used as a completion barrier, not an app API.
- The double is explicitly labeled (`installPyodideQueueDouble`): it replaces `window.loadPyodide`,
  records ordered `START/END`, delays per code tag, can fail the first load and can answer the real
  introspection snippet with configurable snapshots. The real runtime is not downloaded (declared
  residual). Note the Python fixtures use a top-level `return`, which real Pyodide would reject; this
  is a fixture/API-boundary convention, not queue semantics, and is covered by the declared
  real-runtime non-coverage.
- "Second prompt left `[ ]`" in S4-07/S4-09 is **registration proof** (the click reached the cell and
  changed its state), not an assertion weakening. It does not prove the click landed *inside* the
  first run's delay window; that is precisely the gap exercised by QA-P3B-01.
- S4-10 is correctly described as a pre-green regression lock: the sink was already assigned after the
  loader before P3-B (`AUD-P2A-04`), so the row can pass on the pre-P3-B app. Its value is the
  observable user contract (failed `[!]`, then a clean `[1]`), not falsifying the sink-unset property
  in isolation; §9(c) verifies that property from the source placement.

---

## 7. Evidence runs (exact counts, re-run by QA)

All runs from `C:\Git\notebook_studio`, fresh contexts, Chromium + Firefox, `file://` + loopback HTTP
where the spec defines both. Logs: `%TEMP%\opencode\p3b-*.log`.

| Check | Total | Chromium | Firefox | `file://` | HTTP | Result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| P3-B matrix (`phase3-b-pyodide-queue`) | 24 | 12 | 12 | 12 | 12 | **24 passed** (15.5 s) |
| P3-A (`phase3-determinism`) | 28 | 14 | 14 | 14 | 14 | **28 passed** (21.9 s) |
| P2-B (`phase2b-js-isolation`) | 66 | 33 | 33 | 32 | 32 | **66 passed** (33.0 s; +2 origin-independent static guards) |
| P2-A (`phase2-security` + `phase2-qa-strengthening`) | 82 | 41 | 41 | 40 | 40 | **82 passed** (29.2 s; +2 origin-independent static guards) |
| Full committed matrix | 434 | 217 | 217 | 214 | 214 | **434 passed** (2.6 m; +6 origin-independent: 2 rollback + 4 static) |
| P3-B stability (`--repeat-each=5`) | 120 | 60 | 60 | 60 | 60 | **120 passed** (1.0 m) |
| Rollback compatibility | 2 | 1 | 1 | — | — | **2 passed** (6.7 s) |
| Negative control, run 1 (pre-P3-B) | 24 | 12 | 12 | 12 | 12 | **19 failed / 5 passed** |
| Negative control, run 2 (pre-P3-B) | 24 | 12 | 12 | 12 | 12 | **20 failed / 4 passed** |
| Negative control, S4-07 targeted `--repeat-each=10` (Firefox) | 20 | — | 20 | 10 | 10 | **20 failed** |
| De-queued mutant, S4-07 | 4 | 2 | 2 | 2 | 2 | **4 failed** (expected) |

- No Firefox 60 s `waitForSelector` boot timeout and no font-CDN `expectNone` noise occurred in these
  runs; the full matrix and stability were clean on the first attempt. Nothing is counted as a pass
  from a timeout.
- `npx playwright test --list`: **434 tests in 8 files**. `node tests/check-inline-syntax.mjs`:
  `inline script 1: OK (158284 chars)`, exit 0. `node --check tests/phase3-b-pyodide-queue.spec.js`:
  exit 0. `git diff --check`: exit 0.

---

## 8. Negative control (required, pre-P3-B app)

Fixture: byte-exact P3-A app from blob `2c130ab9264c6435bb6a6bbec12960d636d62e7e`, extracted to
`%TEMP%\opencode\notebook-studio-pre-p3b.html` (194,821 LF bytes, SHA-256 `4D6643C3…`), run through
`NB_APP_PATH` (both origins). `git hash-object --no-filters` was `2c130ab…` before and after; the
file was not modified.

### 8.1 Per-row classification

| Row | Chromium `file` | Chromium `http` | Firefox `file` | Firefox `http` | Pre-P3-B classification |
| --- | --- | --- | --- | --- | --- |
| S4-07 | fail | fail | fail | **pass (run 1)** / fail (run 2) | timing-dependent falsifier (**QA-P3B-01**, observed) |
| S4-08 | fail | fail | fail | fail | falsified 4/4 in both runs (late-refresh caveat, not observed) |
| S4-09 | fail | fail | fail | fail | falsified 4/4 in both runs (same click-window caveat, not observed) |
| S4-10 | pass | pass | pass | pass | pre-green regression lock (expected) |
| S4-11 | fail | fail | fail | fail | falsified 4/4 in both runs (stale `OLDVAR` render) |
| S4-12 | fail | fail | fail | fail | falsified 4/4 in both runs (install before `END A`; same caveat) |

Run 1: **19 failed / 5 passed** (Chromium 2 pass, Firefox 3 pass; `file` 2 pass, HTTP 3 pass). The
extra pass is `ok 10 [firefox] … S4-07 … @http (4.4s)`. Run 2: **20 failed / 4 passed** (the four
S4-10 combinations). The targeted S4-07 repeat (Firefox, both origins, 10×) was **20/20 failed**.

### 8.2 Failure modes observed (all assertion failures, no timeouts)

| Row | Observed on the pre-P3-B app |
| --- | --- |
| S4-07 / S4-09 | `START A, START B, END B, END A` (two overlapping `runPythonAsync` calls; B runs before A) |
| S4-08 | run cell output `[INSPECT-STDOUT, RUN-STDOUT, Out: RUN-RESULT]` — the manual snapshot's stdout was routed into the running cell |
| S4-11 | final post-barrier render text `OLDVARpythonint1` — the 900 ms older snapshot rendered last |
| S4-12 | `START A, loadPackage, install, END A` — micropip interleaved with the running cell |

These are the intended P3-B symptoms, and they are the strongest evidence that the four queue
properties are real (see §9).

---

## 9. Adversarial probes beyond the suite

**(a) The queue, not the double, enforces order (mutant).** Copied the candidate to `%TEMP%` and
changed **only** the body of `runPyodideExclusive` to
`return Promise.resolve().then(task);` (verified 1 insertion / 3 deletions, one hunk; everything else
byte-identical). S4-07 then failed **4/4** with `START A, START B, END B, END A`, and the run-output
assertions also fail (the double's stdout follows the app's live `activeOutputSink`, which the second
run overwrites). Restoring the queue (the candidate) is 24/24. The double itself does not force
order: it logs `START` at invocation and `END` after its own sleep, so interleaving is observable.

**(b) S4-07's false pass is a timing sample (late-click probe).** A standalone probe on the pre-P3-B
app waits for A's `[*]`, then deliberately waits 900 ms (> the double's 700 ms) before clicking B. It
observed `START A, END A, START B, END B` and exactly `[A-STDOUT, Out: A-RESULT]` /
`[B-STDOUT, Out: B-RESULT]` — i.e. every S4-07 assertion would pass on the pre-P3-B app once the
second click misses the window. This reproduces the mechanism of the run-1 false pass; the suite's
`not.toBe('[ ]')` proves registration, not overlap.

**(c) Loader failure leaves no sink; next run clean.** Source: `activeOutputSink = ctx` is inside the
task **after** `await getPyodide()`; `getPyodide` resets `pyodideLoadingPromise` and rejects; the
assignment is therefore never executed, and `finally` only clears assignments that actually happened.
Behaviour (S4-10, all four combinations): first run `[!]` with `PY-LOAD-FAILED (double)` and no
`AFTER-LOAD`; second run `[1]` with exactly `[AFTER-LOAD, Out: OK]`. The row is pre-green by design
and is a user-contract lock, not an isolated sink falsifier.

**(d) The installer test would fail if install ran before `END A`.** The pre-P3-B control's S4-12
failure is exactly `START A, loadPackage, install, END A`; the candidate's exact sequence is
`START A, END A, loadPackage, install`. If the install were not queued, the row's first assertion
would fail — as the control demonstrates on all four combinations.

---

## 10. Findings

### QA-P3B-01 — The negative control is not a deterministic S4-07 falsifier (a late second click passes the pre-P3-B app) — **Medium** (test-side, non-blocking)

**Evidence.** Full control run 1: **19 failed / 5 passed**; the extra pass is S4-07 on Firefox
`@http` (`ok 10`, 4.4 s). Control run 2: **20 failed / 4 passed** (only the four S4-10 rows). S4-07
targeted repeat (Firefox, both origins, `--repeat-each=10`): **20/20 failed**. The 900 ms late-click
probe reproduces a full S4-07 pass on the pre-P3-B app.

**Mechanism.** S4-07 waits for A's `[*]` (set synchronously at run start) and for B to leave `[ ]`
(registration). Neither proves B's click landed before A's 700 ms double delay ended. Under 10-worker
control load, the Playwright click can be delayed past 700 ms; on the pre-P3-B app B then starts after
A, the log is `START A, END A, START B, END B`, and every S4-07 assertion passes. S4-08 (manual
refresh must land during the 700 ms run), S4-09 (500 ms) and S4-12 (700 ms) share the same structural
risk, though it was not observed for them in these runs.

**Impact.** The required "S4-07 fails on all four combinations" is not guaranteed; a future regression
that removed serialization could false-pass the control occasionally. It does not affect the candidate
result: the fixed matrix is 24/24, and the de-queued mutant fails S4-07 4/4.

**Recommendation (test-only).** Widen A's delay (e.g. 2,000–3,000 ms) and/or poll the double log for
`START A` and require it still unmatched immediately before clicking B, then keep all existing
assertions. Re-run the control and record attempt-level results. Do not weaken the order/output
assertions.

### QA-P3B-02 — The record/cycle-log "20/4" control figure is attempt-level, not categorical — **Low** (documentation)

**Evidence.** Record §2.6 and cycle log line 400 state `20 failed / 4 passed` with
"S4-07/08/09/11/12 fail on every combo". QA measured 19/5 on one of two full runs (S4-07 Firefox
`@http` passed), 20/4 on the other, and 20/20 failed in the targeted S4-07 repeat. All other
classifications match.

**Recommendation.** State the control as attempt-level, or record both observations with the
QA-P3B-01 timing caveat; correct the categorical wording. No app change.

### QA-P3B-03 — S4-11 omits the addendum's "row count exact" assertion — **Low** (test completeness)

**Evidence.** Handoff §13.3 specifies for S4-11: "after settle the inspector shows only the newer
variable set; the older snapshot never renders; **row count exact**." The spec asserts the causally
final render's text contains `BARRIERVAR` and not `OLDVAR`, but never counts
`#varInspectorBody .var-item` (nor asserts that only `BARRIERVAR` is present). A regression that
duplicated the newest row, or accumulated a slightly older row alongside it, would still pass.

**Recommendation (test-only).** Add an exact row count (`toHaveCount(1)`) and/or an exact-name
assertion on the final render; keep the existing text assertions. (The test's use of a 900 ms old
snapshot versus the addendum's 600 ms is stronger, not a weakening.)

---

## 11. Residuals and explicit non-coverage

- Real Pyodide, matplotlib and micropip are not downloaded or exercised; every P3-B row uses the
  labeled API-boundary double. Real-runtime throughput/behavior remains outside the verified matrix.
  The Python fixtures' top-level `return` is a fixture convention (real Pyodide would reject it); the
  queue properties do not depend on the code's Python validity.
- No Python cancellation/hard timeout: a hung task blocks the queue behind it (P3-E). A queued install
  waits behind a long run with the button disabled.
- Shared `__main__`/sql.js/`nbVars` side effects of already-executed code are not undone (AUD-P3A-02);
  the queue removes only the concurrent sink/race class.
- P3-A's identity-based switch-away-and-back policy is unchanged (AUD-P3A-01); P3-D owns the
  switch-epoch/stress decision.
- A superseded inspector snapshot that is already queued still executes; only its render is discarded.
- S4-10 is pre-green by design (user-contract lock); the sink-unset property is guaranteed by source
  placement, not by that row alone.
- Run-all policy, 50-cycle retention, SQL scope/timeouts, static guards, full listener/iframe teardown
  and the wider Phase 4/5/6 scope are P3-C..P3-F (and later).
- Findings QA-P3B-01..03 remain open on the test/evidence side; none blocks the application behavior.

---

## 12. Gate G3 statement

**Gate G3 is not declared.** Plan §6 G3 requires that rapid run/re-run, concurrent Python, tab
switches, cell deletion and 50 render cycles cannot misattribute outputs or grow retained detached
listeners unboundedly, with exact traces and retention checks.

- First clause (rapid run/re-run): P3-A evidence + P3-B queue; strong.
- Concurrent Python: P3-B now supplies real, independently falsified serialization evidence (24/24,
  mutation and control proof).
- Tab switches / cell deletion: P3-A rows; unchanged by P3-B.
- 50 render cycles and retained-resource measurement: **not implemented** (P3-D).
- Run-all policy and deterministic failure continuation/stop: **not implemented** (P3-C).
- SQL scope/timeouts and Python/JS timeouts: **not implemented** (P3-E).
- Static guards/docs package: **not implemented** (P3-F).

P3-B therefore contributes the concurrent-Python clause only; G3 remains undeclared by the coder, QA
and the auditor.

---

## 13. Repository state after this review

- HEAD `e76840c`; `origin/wp/phase1` `9b1e28c`; branch `wp/phase1`; no push, merge, reset, clean,
  stash or branch switch.
- Tracked tree clean before and after the review; `git diff --check` exit 0; `NB_APP_PATH` unset.
- App after all runs: blob `cbccf97a2c905f1416f4690f27a118935d64edd3`, SHA-256
  `A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF`, 201,464 bytes, 5,058 CRLF
  pairs, 5,059 lines.
- Negative-control temp copy unchanged: `2c130ab9264c6435bb6a6bbec12960d636d62e7e`. Rollback fixture
  unchanged: `d0dddc013c760e3047907d3c7948cede9be85a5a`.
- No app, test, handoff, record, cycle-log, prior-report or rollback-fixture file was modified. The
  only committed addition is this report; the mutant and probe scripts live only under `%TEMP%` (the
  gitignored `test-results/` probe file was removed). `test-results/` is gitignored.

---

## 14. Addendum — remediation re-verification (`057b1db`, December 3, 2026)

**Amended P3-B QA verdict: PASS WITH FINDINGS.** QA-P3B-01 and QA-P3B-02 are closed by independent
evidence. **QA-P3B-03 is not remediated as claimed:** the exact inspector row-set assertion was added
to S4-08, not S4-11, and S4-11 still passes a duplicate-row mutant. The record/cycle-log statement
that S4-11 asserts `['BARRIERVAR']` is inaccurate (QA-P3B-04). A further test-sensitivity observation
(QA-P3B-05) is recorded. The application remains byte-identical and correct; no app change is implied
by any finding.

### 14.1 Remediation commit and identity

`057b1db` ("Phase 3 P3-B QA remediation: deterministic overlap windows; S4-11 row count
(QA-P3B-01/02/03)") touches only:

| File | Diff |
| --- | --- |
| `tests/phase3-b-pyodide-queue.spec.js` | +35 / −5 |
| `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` | +11 / −2 |
| `docs/remediation/Notebook_Studio_Cycle_Log.md` | +3 / −0 |
| `scripts/notebook-studio.html` | **empty** (`git diff e76840c..057b1db` is empty) |

App identity is unchanged from §3 and was re-derived after every run: blob
`cbccf97a2c905f1416f4690f27a118935d64edd3`, SHA-256
`A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF`, 201,464 bytes, 5,058 CRLF
pairs, 5,059 lines. Negative-control temp blob `2c130ab…` and rollback fixture `d0dddc01…` are
unchanged; `NB_APP_PATH` unset; `git diff --check` exit 0.

### 14.2 Test-diff inspection

- S4-07 / S4-08 / S4-09 / S4-12 first-run delays widened from 700 ms to **3,000 ms**.
- Each of those rows captures the triggering click time in the page (`Date.now()`) immediately after
  the click and asserts `clickAt < END(first run).t` (`refreshAt`/`installAt` in S4-08/S4-12); a missed
  overlap therefore fails the row instead of passing it.
- S4-07/S4-09 still assert the second prompt left `[ ]` (registration), not that it is still `[*]`.
- **S4-08 gained a new exact row-set assertion**:
  `#varInspectorBody .var-item-name` must equal `['inspected']` (line 188). This is a useful extra,
  but it is not the row QA-P3B-03 named.
- **S4-11 is unchanged**: it still asserts only the final post-barrier *text* contains
  `BARRIERVAR` and not `OLDVAR` (lines 326–327). It contains no `['BARRIERVAR']` row-set assertion.
- No `.skip`/`.only`/`waitForTimeout` was introduced; the fixed-app assertions are otherwise unchanged.

### 14.3 Closure evidence (fresh runs)

| Check | Result |
| --- | --- |
| Fixed app, P3-B matrix | **24/24 passed** (19.0 s): Chromium 12, Firefox 12; file 12, HTTP 12 |
| Negative control, run 1 (pre-P3-B) | **20 failed / 4 passed** (23.9 s); the only passes are S4-10 on all four combinations |
| Negative control, run 2 (pre-P3-B) | **20 failed / 4 passed** (23.3 s); only S4-10 |
| Negative control, S4-07 targeted (Firefox, both origins, `--repeat-each=10`) | **20/20 failed**, every one at the order assertion (line 124) |
| Stability `--repeat-each=5` | **120/120 passed** (1.4 m): 60 Chromium/Firefox; 60 file/HTTP |
| Full committed matrix | **434/434 passed** (2.8 m): 217 per browser; 214 file/HTTP + 6 origin-independent |
| `npx playwright test --list` | **434 tests in 8 files** |
| Inline syntax / spec parse / `git diff --check` | OK (158,284 chars; exit 0; clean) |

The control's failure lines are exactly the intended assertions — S4-07/S4-09 order (line 124),
S4-08 run-output purity (185), S4-11 final render (326), S4-12 installer sequence (362) — and never
the new click-time barrier. The 3 s windows therefore produce the intended interleave/cross-route
symptoms, not a "missed overlap" failure.

### 14.4 Are the click-time assertions meaningful?

Yes, and the direction is conservative. The double records `START/END` with page-clock `Date.now()`;
the spec records `clickAt` in the same page after `locator.click()` resolves. The click event itself
is dispatched at or before `clickAt`, so `clickAt < END A` proves the click preceded A's end (it is a
sufficient, not necessary, barrier). Independent timestamp probe on the pre-P3-B app with the 3 s A:

- Normal click: `clickMinusStartA = 52 ms`, `endAminusClick = 2953 ms` (click before END A), and the
  pre-fix app interleaves `START A, START B, END B, END A`.
- Deliberate 3500 ms click: `clickMinusStartA = 3556 ms`, `endAminusClick = −549 ms` (click after END
  A), and the pre-fix app runs sequentially `START A, END A, START B, END B` — the exact old
  false-pass shape. Under the remediated spec this now fails `clickAt < END A` instead of passing.

The control's 20/4 results on both runs confirm the barrier passes while the intended assertions fail.

### 14.5 S4-11 sensitivity probes

- **Duplicate-row mutant** (temp app, one line added: `body.appendChild(item.cloneNode(true))`).
  The rendered row names become `['BARRIERVAR','BARRIERVAR']`, but S4-11 still **passes 4/4**
  because it only inspects the final text. The same mutant **fails S4-08 4/4** at the new exact
  row-set line 188, proving the mutation is real and that a row-set assertion would catch it. This is
  direct evidence that QA-P3B-03 is not closed in S4-11.
- **Stale-guard mutant** (temp app: `if (mySeq !== inspectorSeq) return;` → `if (false) return;`).
  S4-11 still **passes 4/4**: with the queue, the snapshots execute old → new → barrier, so the final
  render is `BARRIERVAR` even without the sequence guard. The row falsifies the pre-P3-B (no-queue)
  app, but it does not isolate the `inspectorSeq` guard or assert that `OLDVAR` never rendered
  transiently. See QA-P3B-05.

### 14.6 Per-finding status

- **QA-P3B-01 (Medium, test-side) — CLOSED.** Two consecutive post-remediation controls are 20/4 with
  only S4-10 passing; targeted S4-07 is 20/20 failed; the click-time barrier is meaningful and a
  3500 ms missed-overlap probe now fails instead of false-passing. The 3 s windows preserve the fixed
  app's 24/24 and 120/120 stability.
- **QA-P3B-02 (Low, documentation) — CLOSED.** Record §2.6 and the cycle log now state the
  attempt-level history (19/5 once, 20/4 otherwise; targeted 20/20) and the post-remediation 20/4 on
  two consecutive runs. These figures match QA's measurements.
- **QA-P3B-03 (Low, test completeness) — OPEN.** The claimed S4-11 row-set assertion is absent. The
  new `['inspected']` assertion is in S4-08 (line 188); the S4-11 block has no hunk in the
  remediation diff and still asserts only the final text (lines 326–327). The duplicate-row mutant
  passes S4-11 4/4. The addendum's "row count exact" requirement remains unmet
  for S4-11.
- **QA-P3B-04 (Low, documentation/evidence) — NEW.** Record §2.6.1 and the cycle log state that S4-11
  "now also asserts the exact rendered row set (`['BARRIERVAR']`)". That is not true of the committed
  spec; the assertion is in S4-08 for `['inspected']`. Correct the claim or add the S4-11 assertion.
- **QA-P3B-05 (Low/Informational, test sensitivity) — NEW (pre-existing).** S4-11 does not isolate the
  `inspectorSeq` guard: removing the guard (`if (false) return;`) still passes 4/4 because the queue
  orders the snapshots and the final render is the barrier. The row also checks only the final
  post-barrier render, not the observer log's transient renders, so "the older snapshot never
  renders" is not fully asserted. The guard is correct in source. A strengthened row would delay the
  JS-vars snapshot for the older refresh (or otherwise force an older render after a newer one) and
  assert that no `OLDVAR` render appears at all.

### 14.7 Amended verdict and G3

**P3-B QA verdict: PASS WITH FINDINGS.** The application is unchanged and correct; QA-P3B-01/02 are
closed. QA-P3B-03 remains open because the remediation was applied to the wrong row, with QA-P3B-04
(documentation) and QA-P3B-05 (S4-11 guard sensitivity) as additional non-blocking test/evidence
findings. This is not a blocker for the application, but it is not a full closure of the three
original findings.

**Gate G3 remains not declared.** The P3-B concurrent-Python evidence is now stronger (deterministic
control and timestamp barrier), but run-all policy, 50-cycle retention, SQL scope/timeouts and static
guards remain P3-C..P3-F.

### 14.8 Repository state after this addendum

- Reviewed HEAD `057b1db` (on `b518099` and `e76840c`); `origin/wp/phase1` `9b1e28c`; branch
  `wp/phase1`; no push, merge, reset, clean, stash or switch.
- App unchanged: blob `cbccf97a…`, SHA-256 `A0CFB4C6…`, 201,464 bytes, 5,058 CRLF pairs, 5,059 lines.
  Temp control `2c130ab…`; fixture `d0dddc01…`; `NB_APP_PATH` unset; `git diff --check` clean.
- No app, test, handoff, record, cycle-log, prior-report or fixture file was modified. Mutant/probe
  scripts live only under `%TEMP%` and a removed gitignored `test-results/` file. The only committed
  addition is this addendum to the QA report.

---

## 15. Addendum — QA-P3B-03/04/05 closure (`7b5b1c7`, December 3, 2026)

**Amended P3-B QA verdict: PASS.** QA-P3B-03, QA-P3B-04 and QA-P3B-05 are closed by independent
source inspection and mutation evidence; QA-P3B-01/02 remain closed from §14. The application is
byte-identical and no finding implies an app defect. Gate G3 remains not declared.

### 15.1 Commit and identity

`7b5b1c7` touches only `tests/phase3-b-pyodide-queue.spec.js` (+10), the implementation record
(+20/−3) and the cycle log (+4); the app diff `e76840c..7b5b1c7` is empty. After all runs: blob
`cbccf97a…`, SHA-256 `A0CFB4C6…`, 201,464 bytes, 5,058 CRLF pairs, 5,059 lines; temp control
`2c130ab…`; fixture `d0dddc01…`; `NB_APP_PATH` unset; `git diff --check` exit 0; `--list` 434 tests in
8 files; inline script 158,284 chars; spec parse OK.

### 15.2 Exact counts (this focused pass)

All runs with `--workers=4` (the record documents a mass CodeMirror boot-timeout stall at default
parallelism in this environment; the reduced-worker configuration is recorded here).

| Check | Result |
| --- | --- |
| Fixed app, S4-11 (both browsers, both origins) | **4/4 passed** (12.8 s) |
| No-seq-guard mutant, S4-11 | **4/4 failed** at line 332 (`OLDVAR` never-rendered assertion; Expected false / Received true) |
| Duplicate-row mutant, S4-11 | **4/4 failed** at line 337 (expected `['BARRIERVAR']`; received an extra row) |
| Fixed app, full P3-B spec | **24/24 passed** (36.2 s): 12 Chromium/Firefox; 12 file/HTTP |
| Negative control, P3-B spec | **20 failed / 4 passed** (43.4 s); S4-10 only; failures at the intended lines 124/185/226/326/372 |
| Stability `--repeat-each=5` | **120/120 passed** (2.7 m): 60 per browser, 60 per origin |

The full 434-test matrix was **not re-run** in this focused pass. The prior round verified 434/434 on
the same app blob; only the S4-11 row changed, and it is 4/4 here at both browsers/origins. The
coder's 434/434 at `--workers=4` remains unverified this round and is not counted as QA evidence.

### 15.3 Finding closure

- **QA-P3B-03 (Low, test completeness) — CLOSED.** S4-11 now asserts the exact rendered row set
  `['BARRIERVAR']` (`#varInspectorBody .var-item-name`, line 337). The duplicate-row mutant (one line
  duplicating each rendered item) fails S4-11 4/4 at that assertion, so the row-count requirement is
  now non-vacuously exercised; S4-08 keeps its own `['inspected']` assertion.
- **QA-P3B-04 (Low, documentation) — CLOSED.** The record §2.6.1/§2.6.2 and the cycle log now state
  that the first remediation misplaced the assertion on S4-08, that it is now on S4-11, and that S4-08
  keeps its equivalent. The wording matches the committed diff and my measurements. (The record's
  "no-seq-guard mutant fails 2/2" is a narrower one-browser figure; QA measured 4/4 across both
  browsers and origins — consistent, and the 4/4 result is recorded here.)
- **QA-P3B-05 (Low/Informational, test sensitivity) — CLOSED.** S4-11 now asserts that `OLDVAR` and
  `NEWVAR` never appear in **any** MutationObserver-recorded render (lines 331–333). Removing the
  `inspectorSeq` guard from a temp app copy makes S4-11 fail 4/4 at line 332 (the queue-only app
  renders the older snapshot transiently), while the clean app passes 4/4. This isolates the guard,
  not just the queue.
- **QA-P3B-01/02 — remain CLOSED** per §14; this pass's 20/4 control and 120/120 stability are
  consistent.

### 15.4 Residuals

- The 3 s overlap windows make the P3-B spec slower (24 tests ≈ 36 s at 4 workers; stability ≈ 2.7 m).
  This is intentional and inside the 120 s per-test budget.
- The S4-11 `allRenders` assertion depends on the in-test MutationObserver; the stale-guard and
  duplicate-row mutants demonstrate it is non-vacuous.
- No cancellation/timeout, shared-side-effect and P3-A switch-back residuals are unchanged (§11/§14);
  G3 remains undeclared pending P3-C..P3-F.

### 15.5 Repository state

Reviewed HEAD `7b5b1c7` (on `bc3ced2`, `057b1db`, `e76840c`); `origin/wp/phase1` `9b1e28c`; branch
`wp/phase1`; no push, merge, reset, clean, stash or switch. Only this addendum to the QA report is
committed; no app, test, handoff, record, cycle-log, prior-report or fixture file was modified.

---

## 16. Addendum — AUD-P3B-01 closure (`e4a697d`, December 3, 2026)

**Amended P3-B QA verdict: PASS (unchanged).** AUD-P3B-01 is closed from QA's side: the S4-08
control barrier now includes the 200 ms marker-emission window, and an independent late-refresh probe
reproduces the former false-pass shape and fails the new barrier. No application change is involved;
Gate G3 remains not declared.

### 16.1 Commit, app identity and a concurrent-work note

`e4a697d` changes only `tests/phase3-b-pyodide-queue.spec.js` (+4/−3: the S4-08 barrier becomes
`refreshAt + 250 < endRun.t`), record §2.8 (+24/−3) and the cycle log (+3). The app diff
`e76840c..e4a697d -- scripts/notebook-studio.html` is empty; the e4a697d app blob is
`cbccf97a2c905f1416f4690f27a118935d64edd3` (CRLF SHA-256 `A0CFB4C6…` from the prior rounds).

**Concurrent-work note.** During this focused pass another session advanced HEAD to `3403f82`
(docs-only P3-C addendum, +122 handoff lines) and left uncommitted P3-C app edits
(`+106/−12`), an uncommitted P3-C implementation-record edit, and an untracked
`tests/phase3-c-run-all.spec.js` in the working tree. QA did not touch that work. Because the working tree is no longer byte-identical to e4a697d, all P3-B checks below
were re-run against the **byte-exact e4a697d app blob** extracted to `%TEMP%`
(`git show e4a697d:scripts/notebook-studio.html`; `git hash-object --no-filters` =
`cbccf97a…`) via `NB_APP_PATH`, not against the dirty tree. The P3-B spec hash is
`34b3aba8218786d6270044f540ff40eb5e349899`, matching `e4a697d:tests/phase3-b-pyodide-queue.spec.js`.
The report commit is made on top of `3403f82`; only this report is staged/committed, and the P3-C
work remains uncommitted and untouched.

### 16.2 Barrier arithmetic and independent probe

The S4-08 manual snapshot is `delay: 200, stdout: 'INSPECT-STDOUT'`; on the pre-P3-B app its
`runPythonAsync` starts synchronously in the refresh click handler, so the marker is emitted about
200 ms after the click. The old barrier (`refreshAt < END`) admitted a click in the final 200 ms: the
marker then landed after the run's `finally` cleared the sink, was dropped, and the row could pass.
The new barrier (`refreshAt + 250 < END`) requires at least 250 ms of margin, i.e. at least 50 ms
between the due marker and END. `refreshAt` is sampled after the Playwright click resolves, so the
actual click is at or before `refreshAt`; the check is therefore conservative.

Independent probe on the pre-P3-B app (script in `%TEMP%`, not the repo; run via `NB_APP_PATH`):

| Refresh timing | refresh − RUN start | END − refresh | Old barrier | New barrier | Run output |
| --- | ---: | ---: | --- | --- | --- |
| Immediate | 35 ms | 2,973 ms | pass | **pass** | `[INSPECT-STDOUT, RUN-STDOUT, Out: RUN-RESULT]` (marker cross-routed) |
| Deliberate 2,900 ms delay | 2,955 ms | **52 ms** | **pass** | **fail** | `[RUN-STDOUT, Out: RUN-RESULT]` (marker dropped) |

The late row is exactly the AUD-P3B-01 false-pass shape: the old barrier passes and the output is
pure because the marker missed the sink window; the new margin assertion fails instead. The immediate
row confirms the intended control failure still occurs (marker in the run cell).

### 16.3 Evidence (this focused pass)

| Check | Result |
| --- | --- |
| Fixed app, S4-08 (both browsers, both origins) | **4/4 passed** (8.7 s) |
| e4a697d app blob, P3-B matrix, attempt 1 | 23/24 — one Chromium `@http` S4-07 `net::ERR_SOCKET_NOT_CONNECTED` at the final `expectNone` (all functional assertions passed); **environmental, not counted** |
| e4a697d app blob, P3-B matrix, attempt 2 | **24/24 passed** (54.1 s): 12 Chromium/Firefox; 12 file/HTTP |
| Negative control, pre-P3-B app | **20 failed / 4 passed** (1.1 m); only S4-10; intended failure lines 124/186/227/327/373 |
| Margin probe (normal / late) | as §16.2; late new-barrier failure at 52 ms remaining |
| P3-B spec / inline syntax (e4a697d blob) | 24 tests; inline script OK (154,654 chars in the LF blob) |

The coder's record §2.8 and cycle log state the verified figures (S4-08 4/4, matrix 24/24, control
20/4) and also stability 120/120 and full 434/434 at `--workers=4`. Stability and the full matrix
were **not re-run** in this focused pass; the same app blob was verified at those counts in the prior
round, and this change only tightens one S4-08 assertion. They are not counted as this round's QA
evidence. The record/cycle-log wording for AUD-P3B-01 and the barrier arithmetic matches the
committed diff and the probe.

### 16.4 Finding status

- **AUD-P3B-01 (Low, test-side) — CLOSED from QA's side.** The barrier now guarantees the 200 ms
  marker would land inside the run's pre-P3-B sink window; the late-refresh probe at 52 ms remaining
  fails `refreshAt + 250 < endRun.t` while the old barrier passed. No other assertion changed.
- **QA-P3B-01..05 — remain closed** (§14/§15); this pass's control 20/4 and S4-08 4/4 are
  consistent.
- **AUD-P3B-02/03** remain the auditor's declared non-coverage/residuals (labeled double; no
  cancellation/timeout); no new finding.
- **P3-B QA verdict remains PASS.** G3 is not declared.

### 16.5 Repository state after this addendum

- P3-B commit reviewed: `e4a697d` (on `c5b3f51`, `95bb856`, `7b5b1c7`, `057b1db`, `e76840c`);
  `origin/wp/phase1` `9b1e28c`; branch `wp/phase1`; no push, merge, reset, clean, stash or switch.
- HEAD before this report commit: `3403f82` (docs-only P3-C addendum), with the other session's
  uncommitted P3-C app/record edits and untracked P3-C spec present and untouched; this report is
  committed on top and stages nothing else. The e4a697d app blob `cbccf97a…` was verified from the
  object database; the working tree is not e4a697d and is outside this P3-B scope.
- Temp pre-P3-B control `2c130ab…`; fixture `d0dddc01…`; `git diff --check` clean; only this report
  is committed.
