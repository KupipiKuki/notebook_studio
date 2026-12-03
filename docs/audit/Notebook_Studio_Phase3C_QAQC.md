# Notebook Studio - Phase 3 P3-C independent QA/QC report (run-all snapshot, truthful failure/cancel policy, Shift+F5)

Reviewer: independent QA/QC (spawned reviewer; not the P3-C coder and not the Phase 3 auditor).
Date: 2026-12-03. Branch `wp/phase1`, repository `C:\Git\notebook_studio`.
Reviewed chain: `9b1e28c` (origin/`wp/phase1`, Phase 2 complete, Gate G2) -> Phase 3 handoff ->
`bdf1d13` (P3-A) -> `5b9e7a5` (P3-A auditor) -> `2613749` (P3-B addendum) -> `e76840c` (P3-B) ->
`3403f82` (P3-C binding addendum) -> `e4a697d` (P3-B AUD-P3B-01 remediation) -> `4911f34` (QA
P3-B closure) -> `af70cd3` (P3-B auditor amendment/APPROVE) -> HEAD `97d8753` (P3-C implementation).
Governing documents: `notebook_studio_remediation_plan.md` section 6 and Gate G3 (not modified);
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` section 14 (P3-C addendum) and section 13;
`docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` section 3;
`docs/audit/Notebook_Studio_Phase3B_Auditor_Decision.md`; prior QA format
`docs/audit/Notebook_Studio_Phase3B_QAQC.md`.

---

## 1. Verdict

**P3-C QA/QC verdict: PASS WITH FINDINGS.**

The application change implements handoff section 14. `runAllCells()` captures
`notebookId` and `nb.cells.slice()` at start and iterates only that snapshot; it skips cells that were
deleted or whose rendered instance changed before their turn, stops with
`stopped='notebook-changed'` when the active notebook changes, continues after failures and counts
them, and emits the five exact summary strings. A module-level `runAllState` is the re-entrancy guard.
While active, `#btnRunAll` becomes a Stop control; `cancelRunAll()` and the document `keydown`
handler cancel only between cells and only while a batch is active. `executeJson`, `executeYaml` and
`executeMarkdown` keep their rendered error block/raw source and then throw an error marked
`__rendered = true`; `commitRun` sets `[!]`, records the time badge, appends the visible error only
when it was not already rendered, and logs exactly one entry. The app diff is confined to
run-all/executors/`commitRun`; no storage key, `schemaVersion`, export, Studio Bus, P2-B runner,
P3-A generation guard, P3-B queue, persisted field or test hook changed. Successful-cell output
formatting is untouched.

Independently measured evidence: P3-C matrix **28/28** on the clean run (14 Chromium, 14 Firefox;
14 `file://`, 14 loopback HTTP); required negative control **28/28 failed** on the byte-exact P3-B
app (`cbccf97a...`, S4-13 fails on the legacy `All cells executed!` toast); P3-A **28/28**; P3-B
**24/24**; P2-B **66/66** (clean rerun; one earlier attempt was 65/66 on a CDN console error); P2-A
**82/82**; full matrix **462/462** at `--workers=4` (first attempt, 14.9 min); stability
`--repeat-each=5` **140/140**; rollback **2/2**; `--list` **462 tests in 9 files**; inline syntax
**162,038 chars** OK; spec parse OK; `git diff --check` clean.

Three findings remain, all test/evidence-side and non-blocking for the app:

- **QA-P3C-01 (Low, test completeness):** S4-18 asserts that each JSON/YAML/Markdown error is
  *present* but not that it appears *once*, although handoff section 14.3 requires "each failing cell
  shows its error once". A duplicate-append mutant (remove the `__rendered` guard in `commitRun`)
  passes the whole P3-C matrix 14/14 while rendering every error twice.
- **QA-P3C-02 (Low, evidence/environment):** under parallel load this environment intermittently
  emits `console.error: Failed to load resource: net::ERR_SOCKET_NOT_CONNECTED` /
  `ERR_CONNECTION_CLOSED` for CDN resources. Two P3-C attempts were 27/28 and one P2-B attempt was
  65/66 solely because of that console error at `trackErrors(...).expectNone()`; all behavioural
  assertions in those tests had already passed. Quiet-load probes (one file load and eight HTTP
  loads) produced zero failed requests, and the clean reruns/full matrix passed.
- **QA-P3C-03 (Informational, test completeness):** S4-17 clicks the Stop control by id but never
  asserts the Stop label/title, and no row exercises Shift+F5 while idle. Source and an independent
  probe confirm both behaviours; the UI contract is not locked by a test.

**Gate G3 is not declared by this report** (or by the coder). P3-C contributes the run-all policy
clause. P3-D (50 render cycles/retention), P3-E (SQL scope/timeouts and Python/JS timeouts) and P3-F
(static guards/docs) remain unimplemented and unverified.

---

## 2. Scope and method

Independently reviewed, not taken from the record:

1. Plan section 6 / Gate G3 and handoff section 14 in full, plus record section 3 and the P3-B
   auditor decision (APPROVE, G3 not declared).
2. The complete app delta `cbccf97a2c905f1416f4690f27a118935d64edd3` ->
   `1ac6fd30a37f003dc9231433c1147ec84534436d` hunk by hunk (106 insertions / 12 deletions, four
   hunks); `runCell`, `commitRun`, `renderCells`, `deleteCell`, the executor error paths and the
   run-all/keydown/summary block.
3. `tests/phase3-c-run-all.spec.js` line by line: row coverage, exact assertions, `.skip`/`.only`/
   `fixme`/retry/fixed sleeps, the labeled DOMPurify removal, and the `NB_APP_PATH` control path.
4. Every required command in fresh Playwright contexts on this machine, in a background shell,
   sequentially (no other browser suite concurrently), at `--workers=4`:
   P3-C matrix (three attempts), negative control, P3-A, P3-B, P2-B, P2-A, full matrix, stability,
   rollback, `--list`, inline syntax, spec parse, `git diff --check`.
5. Independent mutants on `%TEMP%` app copies via `NB_APP_PATH` (repository blob never changed):
   live-array iteration, false-success summary, cancellation removal, JSON swallow, duplicate
   append; plus a targeted notebook-change-guard mutant.
6. A read-only browser probe against the candidate and the duplicate-append mutant for per-cell
   `[!]`, visible error-line count, error-log row/badge count, Stop label/title restore, and an idle
   synthetic Shift+F5.
7. Identity and repository state re-derived before and after the runs. No app, test, handoff,
   record, cycle-log, prior report or rollback fixture was modified. The only repository addition is
   this report. Probes/mutants live only under `%TEMP%`; `test-results/` is gitignored.

Attempts are reported at attempt level. No timeout or flake is counted as a pass; every clean count
below is from a run whose reporter exited 0 with no failed/retried test.

---

## 3. Application identity (independently re-derived)

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3-C app (P3-B approved), temp LF control | `cbccf97a2c905f1416f4690f27a118935d64edd3` | `C03FF84006377162E9B4A6B6B86424BB64A935885C13A0CCDBB3705CF0918563` (LF copy) | 196,406 (LF) | 0 | 5,059 |
| **P3-C candidate (HEAD `97d8753`)** | **`1ac6fd30a37f003dc9231433c1147ec84534436d`** | **`5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`** | **205,218** | **5,152** | **5,153** |

- `git rev-parse HEAD:scripts/notebook-studio.html` and `git hash-object scripts/notebook-studio.html`
  both return `1ac6fd30...`; `core.autocrlf=true` stores the LF blob while the checked-out file is
  CRLF. `git hash-object --no-filters` on the CRLF working file returns `2e69d55e...` (not the
  tracked identity), so the SHA-256/byte/CRLF/line measurements above were used for the working
  copy.
- The control file `%TEMP%\opencode\notebook-studio-pre-p3c.html` is the byte-exact LF blob
  (`git hash-object --no-filters` = `cbccf97a2c905f1416f4690f27a118935d64edd3`, 196,406 bytes,
  SHA `C03FF840...`), matching record section 3.4. The unrelated `2c130ab...` blob is the pre-P3-B
  control and was not used.
- Rollback fixture unchanged: `git rev-parse HEAD:tests/fixtures/rollback-baseline.html` =
  `d0dddc013c760e3047907d3c7948cede9be85a5a`.
- Final re-check after all suites: same candidate blob/SHA/bytes/pairs/lines; control blob
  unchanged; `NB_APP_PATH` unset; tracked tree clean; `git diff --check` exit 0.

---

## 4. Diff scope and contract review

`git diff --numstat cbccf97a 1ac6fd30...` is `106 12`, four hunks only:

1. `commitRun` failure branch: append the thrown message only when `error.__rendered !== true`
   (line 3232).
2. `executeJson` catch: render the JSON error, then throw a `__rendered` error (lines 3866-3873).
3. `executeYaml` catch: same for YAML (lines 3880-3887).
4. `executeMarkdown` catch plus the whole run-all block: keep the withheld note/raw source, throw a
   `__rendered` error, then `runAllState`/`setRunAllButton`/`cancelRunAll`/`runAllCells` and the
   document `keydown` handler (lines 3909-4010).

No change to: storage keys, `schemaVersion`, persistence/export, Studio Bus, the P2-B sandbox/runner,
P3-A's generation/identity guard, P3-B's `pyodideQueue`/sink/inspector sequence, successful JSON/YAML/
Markdown formatting, or any global/test hook. The `__rendered` marker lives only on the thrown
`Error` object; no cell field is persisted (`toPersistedCell` is untouched). `git diff` contains no
`localStorage`, `schemaVersion`, `toPersisted`, `BroadcastChannel`, `pyodide`, `runPyodide`, `window.`
addition or export change.

The initial button markup already contains `<span>Run All</span>` and title
`Run all code cells (Shift+F5)`; `finally` restores both exactly. The command palette's "Run All
Cells" item still clicks the same button, so while a batch is active it acts as Stop, as documented.

---

## 5. Run-all and executor semantics (adversarial source review)

### 5.1 Snapshot, deleted/vanished cells, insertions

- `const snapshot = nb.cells.slice()` (line 3952) is taken after `syncActiveEditorsToModel()`; the
  loop bound is `snapshot.length` and the cell is `snapshot[i]`. The live array is never the loop
  source.
- Before each cell: `nb.cells.indexOf(cellData) === -1` -> `skipped++`; missing live instance or
  `inst.cellData !== cellData` -> `skipped++`. A `runCell` outcome with `stale` -> `skipped++`.
  `deleteCell` replaces `nb.cells` with a filtered array, so the indexOf test correctly detects a
  deletion even though the snapshot still holds the object.
- Insertions during a batch are not visited (snapshot order), and a deletion cannot shift or repeat
  a later cell. This is exactly G3-09.
- The mutant evidence in section 10 confirms that a true live-array loop fails S4-15, whereas the
  correct snapshot does not.

### 5.2 Notebook change, stop, re-entrancy, summaries

- At each iteration, `getActiveNotebook()` must be non-null and have the captured `notebookId`;
  otherwise `stopped='notebook-changed'` and break. The check happens before the cell is read/run.
- `runAllState` is set before the loop and cleared in `finally`; a second `runAllCells()` call returns
  immediately. The button's onclick calls `cancelRunAll()` first, so while active it stops rather
  than starting a nested batch.
- Failures continue: after `runCell` returns, `completed++` and `outcome.ok === false` increments
  `failed`; there is no break. `runCell` catches executor throws and `commitRun` returns
  `{ ok: false }`; S4-14/S4-18 exercise this.
- Summary precedence is exactly the addendum: notebook-changed, cancelled, failed, skipped, success.
  Counts are initialized from the snapshot length; `completed` counts attempted non-stale cells,
  `failed` counts attempted failures, `skipped` counts deleted/vanished/stale cells.
- An unexpected exception outside `runCell` (for example from `commitRun`'s `saveState`) would skip
  the summary toast because only the button/state reset is in `finally`; no normal executor input
  reaches that path. This is a residual, not an observed defect.

### 5.3 Stop and Shift+F5

- `setRunAllButton(true)` changes the span to `Stop` and the title to `Stop after the current cell`;
  `finally` restores `Run All` and the original title. The probe confirms both transitions.
- `cancelRunAll()` returns false when `runAllState` is null and otherwise sets `cancelled` and shows
  `Stopping after the current cell...`. Cancellation is checked only at the top of the next
  iteration; the current `runCell` is awaited to completion. No mid-cell termination is claimed
  (P3-E).
- The document `keydown` handler calls `preventDefault()` and `cancelRunAll()` only when
  `e.key === 'F5' && e.shiftKey && runAllState`. Outside a batch it does nothing; an idle synthetic
  Shift+F5 has `defaultPrevented === false` in the probe. Real keyboard Shift+F5 is exercised by
  S4-19.

### 5.4 Executor failure and one log entry

- `executeJson`/`executeYaml`: parse error -> `ctx.append(message, 'error')`, throw `Error` with
  `__rendered = true`. `executeMarkdown`: withheld note + raw source, same throw. The success paths
  are untouched.
- `runCell` catches the throw, and `commitRun` (line 3232) skips a second visible append for a
  `__rendered` error, sets `[!]`, the time badge and `outputModel`, and calls `logError` once. The
  executors no longer call `logError`, so the legacy double-log path is gone.
- Candidate probe: per-cell invalid JSON -> prompt `[!]`, exactly one `JSON Parse Error` output line,
  error-log badge `1`, one log row. Run-all over invalid JSON/YAML/Markdown + one good JS cell ->
  each error appears exactly once, badge `3`, three log rows, and the final JS cell runs (`Out: OK`).
- The duplicate-append mutant renders each error twice while the test matrix still passes; this is
  QA-P3C-01 (test gap, not an app defect).

---

## 6. User-visible changes and documentation check

| Change | Documented? | Independent check |
| --- | --- | --- |
| New run-all summaries (`All T cells executed!`, `F of T cells failed`, `Run all cancelled after C of T cells`, `Run all stopped: notebook changed`, `C of T cells executed (S skipped)`) | Record 3.3, handoff 14.2 A; all five strings asserted by S4-13..S4-19 | Yes; legacy `All cells executed!` is gone (negative control receives it) |
| Invalid JSON/YAML/Markdown now show `[!]` for a per-cell Run and are counted by run-all | Record 3.3, handoff 14.2 C | Probe: per-cell JSON `[!]`; run-all 3 of 5 (S4-18) / 3 of 4 (probe) failures |
| Exactly one visible error line and one error-log entry per failure | Record 3.3, handoff 14.2 C | Candidate probe: 1 line, badge 1, one log row per failure; mutant e doubles the line and is not caught (QA-P3C-01) |
| Successful-cell output formatting unchanged | Record 3.3, handoff 14.2 D | Diff only touches error branches/run-all; S4-13 exact `RUN-A`/`Out: A`; P3-A/P2-B/P2-A green |
| Error-log message text/source case | Not explicitly stated in the record | JSON/YAML log messages now include the `JSON Parse Error:`/`YAML Parse Error:` prefix; Markdown source is `MARKDOWN` instead of `Markdown`. Cell output text is unchanged. Documentation nit (residual) |

The record's claim that "the visible error text is unchanged" holds for the output pane; the Error
Log entry text is a small consequential change and should be mentioned if the log is considered part
of the user-visible contract.

---

## 7. Test-quality inspection

- Seven rows (S4-13..S4-19) x two origins x two projects = 28 tests. No `.skip`, `.only`,
  `test.fixme`, retry, or `waitForTimeout` in the spec; the only timers are the in-cell 2 s
  `setTimeout` used as app code and `test.setTimeout(120000)` (the addendum's allowed per-test
  budget). S4-16 calls the pre-existing `h.switchToTab` helper, whose 120 ms editor-rebuild wait is
  inherited and not a new determinism device.
- S4-13 is correctly a baseline lock: it asserts order, prompts, outputs and the new counted success
  toast. It still fails the pre-P3-C app because the legacy toast lacks the count.
- S4-18's `page.evaluate(() => { window.DOMPurify = undefined; })` is labeled as a test-only
  API-boundary manipulation; no app hook is used. The JSON/YAML arms need no double.
- Assertions are exact where the addendum requires them: order `A,B,C`; prompts `[1],[2],[3]`,
  `[1],[!],[2]`, `[1],[!],[!],[!],[2]`; outputs; exact summary strings; nbB untouched; later cells
  still run. 36 `expect(...)` calls across the seven rows.
- Gap QA-P3C-01: S4-18 lines 230-232 use `join('\n')` + `toContain`, so a duplicated error line is
  invisible. Gap QA-P3C-03: S4-17 clicks by `#btnRunAll` id without asserting the Stop label/title;
  no idle Shift+F5 row exists.

---

## 8. Evidence runs (exact counts)

All runs used `--workers=4`, Chromium + Firefox, `--reporter=list`, sequentially in a background
shell. `NB_APP_PATH` was unset for candidate runs.

| Check | Result |
| --- | --- |
| P3-C matrix, clean run (attempt 3) | **28/28 passed** (56.5 s): Chromium 14 (7 `file`, 7 `http`), Firefox 14 (7/7) |
| P3-C attempt 1 | 27/28; S4-17 `@http` Chromium failed only at `expectNone()` on `net::ERR_SOCKET_NOT_CONNECTED` |
| P3-C attempt 2 | 27/28; S4-15 `@http` Chromium failed only at `expectNone()` on `net::ERR_SOCKET_NOT_CONNECTED` |
| Negative control, byte-exact pre-P3-C app | **28/28 failed**, all four combinations; all at the `waitToast` summary assertion |
| P3-A regression | **28/28 passed** (1.3 min) |
| P3-B regression | **24/24 passed** (39.3 s) |
| P2-B regression, attempt 2 | **66/66 passed** (55.5 s) |
| P2-B attempt 1 | 65/66; S3-02 `@file` Chromium failed only at `expectNone()` on `net::ERR_SOCKET_NOT_CONNECTED` |
| P2-A regression (security + strengthening) | **82/82 passed** (2.6 min) |
| Full committed matrix | **462/462 passed** (14.9 min, first attempt): Chromium 231, Firefox 231; 228 `file`, 228 `http`, 6 origin-neutral static/rollback tests |
| Stability, P3-C `--repeat-each=5` | **140/140 passed** (4.3 min): 35 per project/origin combination |
| Rollback compatibility | **2/2 passed** (5.7 s) |
| `npx playwright test --list` | **462 tests in 9 files** |
| Inline syntax (`node tests/check-inline-syntax.mjs`) | OK (162,038 chars) |
| Spec parse (`node --check tests/phase3-c-run-all.spec.js`) | OK |
| `git diff --check` | exit 0 |

The P3-C and P2-B non-clean attempts are not counted as passes. The failing assertions were the
unexpected-console-error check, after every behavioural assertion in those tests had passed; the
clean reruns and the full matrix are the declared evidence. See QA-P3C-02.

---

## 9. Negative control (required, byte-exact pre-P3-C app)

`$env:NB_APP_PATH = %TEMP%\opencode\notebook-studio-pre-p3c.html` (blob `cbccf97a...`, LF SHA
`C03FF840...`), whole spec, both browsers/origins: **28 failed, 0 passed**.

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Observed failure |
| --- | --- | --- | --- | --- | --- |
| S4-13 | fail | fail | fail | fail | expected `All 3 cells executed!`, received `All cells executed!` |
| S4-14 | fail | fail | fail | fail | expected `1 of 3 cells failed`, received `All cells executed!` |
| S4-15 | fail | fail | fail | fail | expected `2 of 3 cells executed (1 skipped)`, received `All cells executed!` |
| S4-16 | fail | fail | fail | fail | expected `Run all stopped: notebook changed`, received `All cells executed!` |
| S4-17 | fail | fail | fail | fail | expected `Run all cancelled after 1 of 2 cells`, received `All cells executed!` |
| S4-18 | fail | fail | fail | fail | expected `3 of 5 cells failed`, received `All cells executed!` |
| S4-19 | fail | fail | fail | fail | expected `Run all cancelled after 1 of 2 cells`, received `All cells executed!` |

All 28 failures were `expect(received).toContain(expected)` timeouts (60 s poll) at the summary
assertion; none was a boot timeout, page error or missing test. S4-13's failure is exactly the
predicted legacy success toast without a count.

Because every row asserts the summary before its row-specific behaviour, the control is categorical
at the first P3-C contract and does not by itself isolate the skip/stop/cancel/swallow mechanisms.
The mutants in section 10 close that gap row by row.

---

## 10. Independent mutants (non-vacuity)

Temp app copies under `%TEMP%\opencode\p3c-mutants\`, each verified to differ from the candidate
and never written into the repository. All mutant runs used Chromium, both origins (14 tests), so
each row has a `file://` and an HTTP result; failures shown as `n/2` mean both origins.

| Mutant | Change | Result | Rows caught |
| --- | --- | --- | --- |
| a (rejected) | `const snapshot = nb.cells` (frozen array reference) | 14/14 passed | None; not equivalent to the legacy bug because `deleteCell` replaces `nb.cells` with a new array, freezing the reference. Discarded. |
| a2 (valid) | loop/index use `nb.cells.length` / `nb.cells[i]` (true live-array iteration) | 12/14; 2 failed | **S4-15 2/2**; S4-16 passed because its notebook-change check runs before iteration and is independent of the iteration source. |
| a3 (targeted) | disable the `stopped='notebook-changed'` break | 12/14; 2 failed | **S4-16 2/2**, proving S4-16 is non-vacuous for the switch guard. |
| b | failed branch always toasts success (`All T cells executed!`) | 10/14; 4 failed | **S4-14 2/2, S4-18 2/2** |
| c | `cancelRunAll()` always returns false (no cancel; keydown still calls it) | 10/14; 4 failed | **S4-17 2/2, S4-19 2/2** |
| d | JSON catch swallows (no throw after rendering) | 11/14 observed (3 failed); 12/14 without the flake | **S4-18 2/2**; S4-19 `@http` also failed once on `ERR_CONNECTION_CLOSED` at `expectNone()`, and passed 1/1 when rerun in isolation. |
| e | `commitRun` always appends the error message (remove the `__rendered` guard) | **14/14 passed** | None: survivor. Direct probe shows 2 identical lines per JSON/YAML/Markdown failure, while badge/log rows remain 1/1 (candidate: 1 line). This is QA-P3C-01. |

Mutant blobs: a2 `dc3506f639d19acb917c02ceade908387ad6c7ec`; a3
`bec1b726388ee5a356fd2310644c305f44cb13b6`; b `8d0a191ad1885cd38ededf16f1e6eb2ab77088c3`; c
`4475b93a88e690e41b984943616c663a44aeafa5`; d `7db9bf30b39f9d3aef93103df44bc95001afc064`; e
`77b85d91d265e205f40d5fa5cd17175132472c82`.

The reviewer brief predicted that a live-array mutant would fail S4-15 and S4-16. The corrected
mutant shows S4-15 only; S4-16 cannot observe the iteration source because the notebook-change
guard fires first. A separate stop-guard mutant (a3) fails S4-16 on both origins, so the row is
meaningful for its actual purpose.

---

## 11. Findings

### QA-P3C-01 - S4-18 does not assert that each rendered error appears once - **Low** (test completeness, non-blocking)

**Evidence.** S4-18 asserts `join('\n')).toContain('JSON Parse Error')` (and YAML/Markdown
equivalents) at `tests/phase3-c-run-all.spec.js:230-232`; it never counts occurrences or output
lines. Mutant e removes the duplicate-suppression guard in `commitRun`, so
`executeJson`/`executeYaml`/`executeMarkdown` append their message and `commitRun` appends it again.
The mutant passes the whole P3-C matrix **14/14** (both origins), including S4-18 2/2. The read-only
probe on mutant e reports 2 identical `JSON Parse Error` lines for a per-cell Run (candidate: 1),
2/2/2 for the run-all JSON/YAML/Markdown cells (candidate: 1/1/1), while the error-log badge/rows
stay 1/1 and 3/3 because logging still occurs once.

**Impact.** A future regression that duplicated the visible error line would pass the required
matrix; it would not make the run-all counts untruthful, but it violates handoff section 14.3's
"shows its error once" and the P3-C duplicate-suppression purpose. The current app is correct.

**Recommendation (test-only).** Count output lines containing each message (or assert the exact line
set) for the three failing cells in S4-18; keep all existing content/prompt/toast assertions. No app
change.

### QA-P3C-02 - CDN resource-load console errors intermittently fail otherwise-passing rows - **Low** (evidence/environment, non-blocking)

**Evidence.** P3-C attempt 1: S4-17 `@http` Chromium, 27/28, failed only at
`trackErrors(...).expectNone()` with `console.error: Failed to load resource:
net::ERR_SOCKET_NOT_CONNECTED`; all row assertions before it passed. P3-C attempt 2: S4-15 `@http`
Chromium, same failure. P2-B attempt 1: S3-02 `@file` Chromium, 65/66, same error. Mutant d S4-19
`@http` also hit `ERR_CONNECTION_CLOSED` once and passed on isolated rerun. One quiet file load and
eight quiet HTTP loads (standalone probes) produced zero failed requests. Clean reruns: P3-C
28/28, P2-B 66/66, full matrix 462/462.

**Impact.** A single full-suite run can be 27/28 or 65/66 for reasons unrelated to P3-C. The helper
allows `favicon` on HTTP but the Chromium console message carries no URL, so it cannot classify
these CDN failures. This does not indicate an app regression; it affects reproducibility of the
evidence if attempts are reported categorically.

**Recommendation (test/evidence-side).** Record attempt-level counts and the resource-error class,
or capture `requestfailed` URLs in a probe and allow only confirmed external resource failures in the
helper. Do not relax the app's error tracking or count a flake as a pass. No app change.

### QA-P3C-03 - The Stop affordance and idle Shift+F5 are verified by source/probe but not asserted by a test - **Informational** (test completeness, non-blocking)

**Evidence.** Handoff section 14.2 B specifies the Stop span/title and that Shift+F5 outside a batch
does nothing. S4-17 clicks `#btnRunAll` by id and never reads the label/title; no row presses
Shift+F5 while idle. The probe confirms the candidate sets `Stop` / `Stop after the current cell`
during a batch, restores `Run All` / `Run all code cells (Shift+F5)` afterwards, and an idle
synthetic Shift+F5 has `defaultPrevented === false` and adds no new cancellation toast. S4-19
verifies the active real-key path.

**Impact.** A regression that stopped changing the button label/title, or that started hijacking
Shift+F5 outside a batch, would not fail the matrix. The current app is correct.

**Recommendation (test-only).** Assert the span/title while active and after restore in S4-17, and
add an idle Shift+F5 no-op assertion (synthetic keydown is sufficient). No app change.

---

## 12. Residuals and explicit non-coverage

- No mid-cell cancellation or hard timeout; Stop/Shift+F5 wait for the current cell to finish, and a
  hung cell blocks the batch (P3-E).
- Run-all does not persist its state or survive a reload; no per-notebook policy is claimed.
- A switch away and back before the running cell completes is not observed by the between-cell
  notebook check; output can commit into the same cell/object after returning. This matches the
  addendum's between-cell design and P3-A's same-cell policy, but it is not tested; P3-D owns the
  switch-epoch/stress decision.
- Summary precedence is specified: a batch with both failures and skips reports the failure count
  without the skip count; an empty notebook reports `All 0 cells executed!`. Both are truthful to the
  specified strings but are not separately exercised.
- Insertions during a batch are not visited by design but are not a test row; deletion is covered.
  Re-entrancy is source-guarded but not stress-tested.
- Error-log text for JSON/YAML now includes the parse prefix and Markdown's source tag is uppercase;
  the record does not call this out (documentation nit, not a functional defect).
- S4-16 reuses the pre-existing `switchToTab` 120 ms editor-rebuild wait; no new fixed test sleep was
  added.
- Real CDN outage behavior, WebKit, real Pyodide/matplotlib/sql.js edge cases and pixel-level UI
  polish remain outside the Chromium + Firefox matrix, as in Phases 1-2 and P3-A/P3-B.
- 50 render cycles/retained-resource measurement (P3-D), SQL scope/timeouts and Python/JS timeouts
  (P3-E), and the static-guard/documentation package (P3-F) remain unimplemented. G3 is not declared.
- Findings QA-P3C-01..03 are test/evidence-side; none blocks the application behavior. No app change
  is requested by this report.

---

## 13. Gate G3 statement

**Gate G3 is not declared.** Plan section 6 G3 requires rapid run/re-run, concurrent Python, tab
switches, cell deletion and 50 render cycles to avoid output misattribution and unbounded retained
detached listeners, with exact traces and retention checks.

- Rapid run/re-run: P3-A evidence (28/28) remains green.
- Concurrent Python/sink/inspector/installer: P3-B evidence (24/24) remains green.
- Tab switches / cell deletion: P3-A rows plus P3-C S4-15/S4-16 and the mutants above; strong for the
  run-all policy.
- Run-all policy, deterministic failure continuation/stop/cancel and truthful summaries: **P3-C now
  supplies this clause**, with 28/28, the 28/28 negative control and row-specific mutants. QA-P3C-01
  is a test-completeness gap for duplicate error rendering, not a missing policy.
- 50 render cycles and retained-resource measurement: **not implemented** (P3-D).
- SQL scope/timeouts and Python/JS timeouts: **not implemented** (P3-E).
- Static guards/docs package: **not implemented** (P3-F).

P3-C therefore contributes the run-all policy evidence only. Neither the coder, this QA report nor
the independent auditor declares G3.

---

## 14. Repository state after this review

- HEAD `97d8753ed4623042f5e986492f3435edd9b0e3ec`; `origin/wp/phase1`
  `9b1e28cd159b90678c85aa166c7423e95d79dabf`; branch `wp/phase1`; no push, merge, reset, clean,
  stash or branch switch.
- Tracked tree clean before and after; `git diff --check` exit 0; `NB_APP_PATH` unset.
- App after all runs: blob `1ac6fd30a37f003dc9231433c1147ec84534436d`, SHA-256
  `5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`, 205,218 bytes, 5,152 CRLF
  pairs, 5,153 lines.
- Negative-control temp copy unchanged: `cbccf97a2c905f1416f4690f27a118935d64edd3` (196,406 LF
  bytes). Rollback fixture unchanged: `d0dddc013c760e3047907d3c7948cede9be85a5a`.
- No app, test, handoff, record, cycle-log, prior-report or rollback-fixture file was modified. The
  only committed addition is this report. Probe and mutant scripts/copies live only under
  `%TEMP%`; `test-results/` is gitignored and not committed.

---

## 15. Sign-off

Independent P3-C QA/QC: **PASS WITH FINDINGS**. The run-all snapshot, truthful failure/cancel
summaries, Stop/Shift+F5 policy and JSON/YAML/Markdown failure propagation are implemented as
specified and are independently falsified where the suite is sensitive. QA-P3C-01 (duplicate error
line not asserted), QA-P3C-02 (CDN console-error evidence flake) and QA-P3C-03 (Stop affordance/idle
key not asserted) are non-blocking test/evidence items; no application defect was found. Gate G3
remains undeclared.

---

## 16. Addendum - QA-P3C-01/02/03 remediation re-verification (`583a63e`, December 3, 2026)

**Amended verdict: PASS WITH FINDINGS.** QA-P3C-01 and QA-P3C-02 are closed by independent evidence.
QA-P3C-03 is **partially closed**: the Stop label/title assertions are meaningful and catch a
static-label regression, but the new idle Shift+F5 assertion checks only prompt text and still passes
when the `&& runAllState` guard is removed from the keydown handler. The application remains
byte-identical and has no defect; the remaining item is test sensitivity. Gate G3 remains
undeclared.

### 16.1 Commit, scope and identity

`583a63e` ("Phase 3 P3-C QA remediation: single error line, Stop label, idle Shift+F5
(QA-P3C-01/02/03)") changes only:

- `tests/phase3-c-run-all.spec.js` (+16 lines, 9 new `expect` calls: S4-17 4, S4-18 3, S4-19 2);
- `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` (§3.8 and status wording);
- `docs/remediation/Notebook_Studio_Cycle_Log.md` (one remediation section).

`git diff 17f48cf..583a63e -- scripts/notebook-studio.html` is empty; `git diff
97d8753..583a63e -- scripts/notebook-studio.html` is empty. The app is byte-identical:
blob `1ac6fd30a37f003dc9231433c1147ec84534436d`, SHA-256
`5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`, 205,218 bytes, 5,152 CRLF
pairs, 5,153 lines. Control copy unchanged (`cbccf97a...`, 196,406 LF bytes); rollback fixture
unchanged (`d0dddc01...`); `NB_APP_PATH` unset; tracked tree clean; `git diff --check` exit 0.

The new assertions are at `tests/phase3-c-run-all.spec.js:195-203` (Stop label/title, then restore),
`:241-243` (exactly one `.output-line.output-error` per failing JSON/YAML/Markdown cell) and
`:267-269` (idle Shift+F5, prompts unchanged). No `.skip`, `.only`, `test.fixme`, retry or
`waitForTimeout` was added; the spec still has seven rows and 45 `expect` calls.

### 16.2 Evidence (fresh, `--workers=4`)

| Check | Result |
| --- | --- |
| Fixed app P3-C matrix | **28/28 passed** (30.7 s): Chromium 14, Firefox 14; 14 `file`, 14 `http` |
| Duplicate-append mutant, S4-18 | **4/4 failed** (`Expected: 1`, `Received: 2`) on Chromium/Firefox x `file`/`http` |
| S4-17 on fixed app | **4/4 passed** |
| Static-label mutant, S4-17 | **4/4 failed** (`Expected: "Stop"`, `Received: "Run All"`) |
| S4-19 on fixed app | **4/4 passed** |
| Idle-hijack mutant (guard removed), S4-19 | **4/4 passed** (survivor) |
| Idle-toast mutant (unguarded keydown), S4-19 | **4/4 passed** (survivor) |
| Negative control, byte-exact pre-P3-C app | **28/28 failed**; S4-17 4/4 fails earlier at the Stop label, the other 24 at the summary toast |
| Stability, P3-C `--repeat-each=5` | **140/140 passed** (5.2 min) |
| Rollback | **2/2 passed** |
| `--list` | **462 tests in 9 files** |
| Inline syntax / spec parse / `git diff --check` | OK (162,038 chars) / OK / clean |

The full 462-test matrix was **not repeated in this focused pass**. The application blob is
unchanged and the prior full run in section 8 was 462/462; the only changed tests are the P3-C rows,
now covered by 28/28 and 140/140. The coder's record claims 462/462; that claim is consistent with
the prior independent run.

### 16.3 QA-P3C-01 - CLOSED

S4-18 now counts exactly one `.output-line.output-error` in each of the three failing cells in
addition to the existing message text. My previously used duplicate-append mutant (blob
`77b85d91d265e205f40d5fa5cd17175132472c82`, unchanged candidate with the `__rendered` guard
removed) now fails **4/4** with the exact expected/observed counts `1 / 2`. The fixed candidate
passes 4/4 with counts 1/1/1 (and the prior probe remains valid: candidate 1 line, mutant 2). This
closes the missing "shows its error once" assertion.

### 16.4 QA-P3C-02 - CLOSED

The record section 3.8 and the cycle-log remediation section now name the finding, the CDN socket
error class (`ERR_SOCKET_NOT_CONNECTED`/`ERR_CONNECTION_CLOSED`), the 27/28 attempt history with all
behavioural assertions passing, and the rule that noise/timeouts are never counted as passes. That
matches the finding's recommendation at the attempt/error-class level; the exact per-row history
remains in sections 8-11 of this report. The fixed matrix was clean this pass (28/28) and stability
was 140/140; no new flake is being counted as a pass. This closes the documentation/evidence
finding.

### 16.5 QA-P3C-03 - PARTIALLY CLOSED (idle assertion remains open; Informational)

The Stop label/title half is closed. S4-17 passes 4/4 on the candidate and a static-label mutant
(blob `2d49b1bcaaf0631171ef54ecb3d9addfd04fa3df`; `setRunAllButton` always leaves `Run All` and the
original title) fails 4/4 with `Expected: "Stop" / Received: "Run All"`. The restore assertions
also run after the summary.

The idle half is **not** locked. S4-19 presses Shift+F5 after the cancelled batch and asserts only
that the two prompts are unchanged. That is true even when the keydown handler no longer checks
`runAllState`. A minimal mutant with `&& runAllState` removed (blob
`bccbcc3237cdbc52687fea091cf29591570538b9`; no other change) passes S4-19 **4/4**. A direct probe on
that mutant shows the idle synthetic keydown has `defaultPrevented: true` and dispatch returns
false, while the candidate has `defaultPrevented: false`. A more explicit idle-toast mutant (blob
`8607997e446fc30dcf635ff9917eaa3179b0bbf3`) also passes S4-19 4/4. The candidate's real idle
Shift+F5 probe shows one page load, a surviving in-page marker, unchanged prompts/toast and
`defaultPrevented: false`, so the app is correct; the test would not catch the guard removal that
the original finding named ("started hijacking Shift+F5 outside a batch").

**Recommendation (test-only):** in addition to the prompt assertions, dispatch a synthetic idle
`keydown` and assert `defaultPrevented === false` (or assert that no idle toast appears), as
originally suggested. The existing active-path assertions should remain. No application change is
required.

### 16.6 Record/cycle-log wording and repository state

The record and cycle log accurately state the duplicate-mutant result (`4/4`, `Expected 1 /
Received 2`), the attempt-level CDN noise and the label/restore assertions. Their "idle Shift+F5 is a
no-op" wording matches the prompt-only assertion; it should not be read as proof of
`defaultPrevented === false`, which the new test does not check.

After this pass: HEAD `583a63e627e09289eb9597bdf6820aa6c5a89f0d`, `origin/wp/phase1`
`9b1e28cd159b90678c85aa166c7423e95d79dabf`, branch `wp/phase1`; app identity above; working tree
clean; nothing pushed, merged, reset, cleaned, stashed or switched. The only repository addition in
this pass is this addendum; app, tests, handoff, record, cycle log, prior reports and rollback
fixture are unmodified.

---

## 17. Addendum - QA-P3C-03 closure (`6c62816`, December 3, 2026)

**Amended P3-C QA verdict: PASS.** All three findings are now closed. The application remains
byte-identical and correct; the last change is the test sensitivity needed to lock the idle
Shift+F5 handler. Gate G3 remains undeclared.

### 17.1 Commit, scope and identity

`6c62816` ("Phase 3 P3-C QA follow-up: idle Shift+F5 preventDefault lock (QA-P3C-03)") changes only
the P3-C spec, record and cycle log (28 insertions / 8 deletions); the app path has no delta.

`git diff 97d8753..HEAD -- scripts/notebook-studio.html` is empty. The app is byte-identical:
blob `1ac6fd30a37f003dc9231433c1147ec84534436d`, SHA-256
`5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`, 205,218 bytes, 5,152 CRLF
pairs, 5,153 lines. Control copy unchanged (`cbccf97a...`, 196,406 LF bytes); rollback fixture
unchanged (`d0dddc01...`); `NB_APP_PATH` unset; tree clean; `git diff --check` exit 0.

S4-19 now replaces the real `page.keyboard.press('Shift+F5')` calls with synthetic
`KeyboardEvent('keydown', { key: 'F5', shiftKey: true, bubbles: true, cancelable: true })`
dispatches on `document.body`: the active handler must return `defaultPrevented === true`, and the
idle handler must return `false`; the existing prompt assertions remain. No `.skip`, `.only`,
`test.fixme`, retry or `waitForTimeout` was added; the spec still has seven rows and 47 `expect`
calls.

### 17.2 Evidence (fresh, `--workers=4`)

| Check | Result |
| --- | --- |
| S4-19 on fixed app | **4/4 passed** (7.7 s): Chromium/Firefox x `file`/`http` |
| Guard-removed mutant, S4-19 | **4/4 failed** — idle `Expected: false`, `Received: true` |
| preventDefault-removed mutant, S4-19 | **4/4 failed** — active `Expected: true`, `Received: false` |
| Fixed P3-C matrix | **28/28 passed** (32.8 s) |
| Negative control, byte-exact pre-P3-C app | **28/28 failed**; S4-17 4/4 at the Stop label, S4-19 4/4 at the active `defaultPrevented` assertion, the other 20 at the summary toast |
| Stability, `--repeat-each=5` | **140/140 passed** (3.2 min) |
| Rollback | **2/2 passed** (14.1 s) |
| `--list` | **462 tests in 9 files** |
| Inline syntax / spec parse / `git diff --check` | OK (162,038 chars) / OK / clean |

The full 462-test matrix was not repeated in this focused pass; the app blob is unchanged and the
prior independent full run was 462/462. The only test delta is P3-C, covered here by 28/28 and
140/140. The coder's 462/462 claim remains consistent with that prior run.

### 17.3 QA-P3C-03 - CLOSED

The Stop label/title half was already closed by the static-label mutant (fails S4-17 4/4). The idle
half is now closed in both directions:

- The candidate passes S4-19 4/4: active synthetic keydown is consumed (`true`), idle synthetic
  keydown is not consumed (`false`), and the prompts remain `[1]`/`[ ]`.
- The exact previously surviving mutant, with `&& runAllState` removed from the keydown guard (blob
  `bccbcc3237cdbc52687fea091cf29591570538b9`), now fails S4-19 **4/4** at the idle assertion with
  `Expected: false / Received: true`. This is the guard-removal regression the earlier prompt-only
  assertion missed.
- A preventDefault-removed mutant (blob `0c9ea82673cf5f03d68fdfb6d60d2db8e058d52c`; active handler
  still cancels but no longer calls `preventDefault`) fails S4-19 **4/4** at the active assertion
  with `Expected: true / Received: false`, confirming the active side is meaningful too.

The record and cycle log now describe exactly this contract: synthetic active/idle keydowns,
`defaultPrevented` true/false, unchanged prompts, and the guard-removed mutant failing 4/4. The
wording matches the implementation; no app change was made.

### 17.4 Amended verdict and Gate G3

**P3-C QA verdict: PASS.** QA-P3C-01 (single rendered error line) was closed at `583a63e`;
QA-P3C-02 (attempt-level CDN noise documentation) was closed at `583a63e`; QA-P3C-03 (Stop
affordance plus idle Shift+F5 no-op) is closed here with falsifiable active and idle assertions. The
historical findings remain in sections 11 and 16 for traceability, marked closed by this addendum.
No application defect was found.

Gate G3 is still **not declared**. P3-C supplies the run-all policy evidence only; P3-D (50 render
cycles/retention), P3-E (SQL scope/timeouts and Python/JS timeouts) and P3-F (static guards/docs)
remain unimplemented and unverified.

### 17.5 Repository state

HEAD `6c62816924cae9d1e30c9e8027cbdd89784d08fe`; `origin/wp/phase1`
`9b1e28cd159b90678c85aa166c7423e95d79dabf`; branch `wp/phase1`; app identity above; working tree
clean; `NB_APP_PATH` unset; `git diff --check` clean. Nothing pushed, merged, reset, cleaned, stashed
or switched. The only repository addition in this pass is this addendum; app, tests, handoff,
record, cycle log, prior reports and rollback fixture are unmodified.

---

## 18. Addendum - AUD-P3C-01/02 closure (`e5c1b2a`, December 3, 2026)

**P3-C QA verdict remains PASS.** The auditor's AUD-P3C-01 and AUD-P3C-02 are closed from QA's
side. The application is still byte-identical; the changes are a test assertion and documentation
precision. Gate G3 remains undeclared.

### 18.1 Commit, scope and identity

`e5c1b2a` ("Phase 3 P3-C auditor remediation: Error Log count assertion and wording
(AUD-P3C-01/02)") changes only the P3-C spec, record and cycle log (22 insertions / 4 deletions).
`git diff 97d8753..HEAD -- scripts/notebook-studio.html` is empty.

The app is byte-identical: blob `1ac6fd30a37f003dc9231433c1147ec84534436d`, SHA-256
`5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`, 205,218 bytes, 5,152 CRLF
pairs, 5,153 lines. Control copy unchanged (`cbccf97a...`, 196,406 LF bytes); rollback fixture
unchanged (`d0dddc01...`); `NB_APP_PATH` unset; tree clean; `git diff --check` exit 0.

S4-18 now captures `h.errorCount(page)` before run-all and asserts `errBefore + 3` after the
JSON/YAML/Markdown failures. `errorCount` reads the status error total from `#statusErrorText`. No
`.skip`, `.only`, `test.fixme`, retry or `waitForTimeout` was added; the spec has seven rows and 48
`expect` calls.

### 18.2 Evidence (fresh, `--workers=4`)

| Check | Result |
| --- | --- |
| S4-18 on fixed app | **4/4 passed** (5.0 s) |
| Double-log mutant, S4-18 | **4/4 failed** — `Expected: 3`, `Received: 4` |
| Fixed P3-C matrix | **28/28 passed** (32.1 s) |
| Negative control, byte-exact pre-P3-C app | **28/28 failed**; S4-17 4/4 at the Stop label, S4-19 4/4 at the active `defaultPrevented` assertion, the other 20 at the summary toast |
| Stability, `--repeat-each=5` | attempt 1: 139/140 (S4-13 `ERR_SOCKET_NOT_CONNECTED` at `expectNone`, behavior passed); attempt 2: **140/140 passed** (4.7 min) |
| Rollback | **2/2 passed** (11.2 s) |
| `--list` | **462 tests in 9 files** |
| Inline syntax / spec parse / `git diff --check` | OK (162,038 chars) / OK / clean |

The full 462-test matrix was not repeated in this focused pass. The app blob is unchanged, the prior
independent full run was 462/462, and the only test delta is S4-18. The coder's 462/462 claim is
consistent with that prior run. The stability attempt-1 socket error is the already-documented
QA-P3C-02 environment class; it is recorded, not counted as a pass.

### 18.3 AUD-P3C-01 - CLOSED

The auditor's surviving double-log mutant re-added the pre-P3-C executor
`logError('JSON', message, code.slice(0, 100));` while leaving `commitRun`'s call in place. I rebuilt
the same mutant independently from the unchanged app (adding exactly that call to `executeJson`);
`git hash-object --no-filters` returns `80748e7d85af916947b0121df0f1267c41380302`, matching the
auditor's mutant f. It renders the error once, suppresses the duplicate visible line, but logs twice.
`logError` coalesces the identical consecutive JSON entry into `count = 2`, so the status total moves
by 4 rather than 6 (JSON 2 + YAML 1 + Markdown 1). S4-18 now fails **4/4** at the Error Log assertion
with `Expected: 3 / Received: 4`; the candidate passes 4/4. This locks the one-call-per-failure claim
at the count level while keeping the existing visible-line assertion.

### 18.4 AUD-P3C-02 - CLOSED

Record section 3.3 now says explicitly that the **cell-output** error text is unchanged, while the
Error Log entry carries the executor prefix (for example `JSON Parse Error: ...`) and the
`MARKDOWN` source case; it names AUD-P3C-02 and states that the log text, not the cell output,
changed. Record section 3.8 and the cycle log record the double-log mutant result (`4/4`,
`Expected 3 / Received 4`, coalescing note). These statements match the source behavior and the
independent run; no further documentation ambiguity was found.

### 18.5 Amended status and Gate G3

**P3-C QA verdict: PASS (unchanged).** QA-P3C-01/02/03 were closed in sections 16-17; AUD-P3C-01/02
are closed here from QA's side. The application remains correct and byte-identical. No application
change is requested.

Gate G3 is still **not declared**. P3-C supplies the run-all policy evidence only; P3-D (50 render
cycles/retention), P3-E (SQL scope/timeouts and Python/JS timeouts) and P3-F (static guards/docs)
remain unimplemented and unverified.

### 18.6 Repository state

HEAD `e5c1b2a2a76e2b7d32d7c02f46f5a6f99b4e3b3a`; `origin/wp/phase1`
`9b1e28cd159b90678c85aa166c7423e95d79dabf`; branch `wp/phase1`; app identity above; working tree
clean; `NB_APP_PATH` unset; `git diff --check` clean. Nothing pushed, merged, reset, cleaned, stashed
or switched. The only repository addition in this pass is this addendum; app, tests, handoff,
record, cycle log, auditor decision, prior reports and rollback fixture are unmodified.
