# Notebook Studio — Phase 3 P3-C independent auditor decision (N06/N07; Gate G3 evidence status)

Auditor: independent (spawned reviewer; not the P3-C coder and not QA/QC). Date: 2026-12-03.
Branch `wp/phase1`, repository `C:\Git\notebook_studio`. Chain reviewed:
`9b1e28c` (Phase 2 complete, `origin/wp/phase1`, Gate G2) → Phase 3 handoff → `bdf1d13` (P3-A) →
`5b9e7a5` (P3-A auditor) → `2613749` (P3-B addendum) → `e76840c` (P3-B) → `e4a697d` (P3-B
AUD-P3B-01 remediation) → `3403f82` (P3-C binding addendum) → `4911f34` (QA P3-B closure) →
`af70cd3` (P3-B auditor amendment) → `97d8753` (P3-C implementation) → `17f48cf` (QA report) →
`583a63e` (QA-P3C-01/02/03 remediation) → `d0d022a` (QA closure) → `6c62816` (QA-P3C-03 test
follow-up) → HEAD `7910599` (QA closure). Governing documents:
`notebook_studio_remediation_plan.md` §6 and Gate G3 (blob `9941b6ba…`, unchanged from `9b1e28c`);
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` §14 (blob `8dabaa0e…`, unchanged from
`3403f82`); `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` §3 including §3.8
(blob `0b3a94c6…`); `docs/audit/Notebook_Studio_Phase3C_QAQC.md` including its §16/§17 addenda (blob
`dfa6e1ff…`); prior format `docs/audit/Notebook_Studio_Phase3B_Auditor_Decision.md`.

Application under review: `scripts/notebook-studio.html`, git blob
`1ac6fd30a37f003dc9231433c1147ec84534436d`, SHA-256
`5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`, 205,218 bytes, 5,152 CRLF
pairs, 5,153 lines — independently re-derived before and after every run (§3, §13).

**P3-C decision: APPROVE WITH FINDINGS.** The run-all snapshot, truthful failure/cancel summaries,
Stop/Shift+F5 policy and JSON/YAML/Markdown failure propagation implement handoff §14. No
application defect was found by source review, the required matrix, the byte-exact pre-P3-C
negative control, or my own mutants. Two findings are test/documentation-side and non-blocking:
AUD-P3C-01 (Low, the Error Log call count is not asserted; a double-log mutant survives S4-18) and
AUD-P3C-02 (Informational, the Error Log text/source-case change is not reflected in the record's
"visible error text unchanged" wording). QA-P3C-01/02/03 are independently confirmed closed.

**Gate G3 status: NOT DECLARED.** P3-C supplies the run-all policy clause. Gate G3 additionally
requires 50 render cycles and retained-listener measurement (P3-D), SQL scope/timeouts and
Python/JS timeouts (P3-E), and the static-guard/documentation package (P3-F); all remain
unimplemented and unverified. Neither the coder, QA, nor this report declares G3.

---

## 1. Decisions

### 1.1 P3-C (N06/N07): APPROVE WITH FINDINGS

The change implements handoff §14 correctly and completely for its scope:

- `runAllCells()` captures `notebookId = nb.id` and `const snapshot = nb.cells.slice()` after
  `syncActiveEditorsToModel()`; the loop bound is `snapshot.length`, the cell is `snapshot[i]`, and
  the live array is never the iteration source (lines 3950–3969). A cell deleted or whose live
  instance/cellData changed before its turn is counted `skipped`; a `runCell` outcome with
  `stale` is also `skipped`; no later cell shifts or repeats.
- The notebook-change guard runs before each cell (`getActiveNotebook()` missing or id differs →
  `stopped='notebook-changed'`, break). Failures continue: after `runCell`, `completed++` and
  `outcome.ok === false` increments `failed` without a break.
- The five summary strings and their precedence are exactly the addendum: notebook changed,
  cancelled, failed, skipped, success. A failure or cancellation can never produce an
  "All T cells executed!" toast; the legacy uncounted string is gone.
- `runAllState` is set before the loop, checked at entry, and cleared in `finally`; the button
  click cancels first and otherwise starts the batch, so a second invocation cannot nest.
- While active, `#btnRunAll` becomes `Stop` with title `Stop after the current cell`; the document
  `keydown` handler consumes `Shift+F5` only while `runAllState` is set and calls `cancelRunAll()`.
  Cancellation is observed only at the top of the next iteration; the current `runCell` is awaited
  to completion. Outside a batch the handler does nothing and does not call `preventDefault`.
- `executeJson`, `executeYaml` and `executeMarkdown` keep their rendered error block/raw source,
  then throw an error marked `__rendered = true`. `commitRun` sets `[!]`, the time badge and the
  output model, appends the visible message only when it was not already rendered, and calls
  `logError` exactly once. Successful-cell formatting is untouched.
- The app delta is confined to `runAllCells`/Stop/keydown, the three executor error catches and
  `commitRun`'s failure branch (106 insertions / 12 deletions, four hunks). No storage key,
  `schemaVersion`, persistence/export, Studio Bus, P2-B runner, P3-A generation guard, P3-B
  Pyodide queue, persisted field or test-only hook changed.

Independently measured evidence (all commands in §2): P3-C **28/28**; byte-exact pre-P3-C negative
control **28/28 failed**; P3-A **28/28**; P3-B **24/24**; P2-B **66/66**; P2-A **82/82**; full
committed matrix **462/462** at `--workers=4` (clean first attempt, 8.4 min, no retry/timeout);
stability `--repeat-each=5` **140/140**; rollback **2/2**; `--list` **462 tests in 9 files**; inline
script **162,038 chars**; spec parse and `git diff --check` exit 0. My own mutants isolate the
snapshot (`S4-15` 4/4 fail), the notebook stop guard (`S4-16` 4/4 fail), false success
(`S4-14`/`S4-18` 8/8 fail), cancellation (`S4-17`/`S4-19` 8/8 fail), duplicate visible error
(`S4-18` 4/4 fail) and idle `Shift+F5` (`S4-19` 4/4 fail). A re-added executor `logError` survives
S4-18 4/4; that survivor is AUD-P3C-01, a test-completeness gap, not an application defect.

### 1.2 Gate G3: NOT DECLARED

Gate G3 (plan §6, verbatim): *"rapid run/re-run, concurrent Python, tab switches, cell deletion and
50 render cycles cannot misattribute outputs or grow retained detached listeners unboundedly. Pass
exact execution traces and retention checks."*

P3-C now supplies the **run-all policy** clause (snapshot, truthful failure/cancel summaries,
between-cell stop/Shift+F5) with exact traces, a falsifying control and row-specific mutants. The
G3 clauses for 50 render cycles/retained resources (P3-D), SQL scope/timeouts and Python/JS
timeouts (P3-E) and static guards/docs (P3-F) are still unimplemented. §11 gives the
clause-by-clause status. G3 is therefore **NOT DECLARED**.

---

## 2. Method and commands (independently re-derived, not trusted)

1. Read plan §6/G3, handoff §14 in full, record §3 including §3.8, the QA report including its
   §16/§17 addenda, and the prior auditor format (P3-B). Verified the plan blob at HEAD equals its
   governing `9b1e28c` blob (`9941b6ba…`) and the handoff blob at HEAD equals `3403f82`
   (`8dabaa0e…`), so neither governing document was modified by P3-C.
2. Re-derived the application identity from the working tree and git object database; reconstructed
   the pre-P3-C identity from the byte-exact LF blob and the `%TEMP%` control copy (§3).
3. Read the complete app delta `cbccf97a2c905f1416f4690f27a118935d64edd3` →
   `1ac6fd30a37f003dc9231433c1147ec84534436d` hunk by hunk (106/12, four hunks), then re-read
   `runCell`, `commitRun`, `renderCells`, `deleteCell`, `syncActiveEditorsToModel`, the executor
   error paths, `createOutputContext`, `logError`, `saveState`, and the run-all/keydown/summary
   block adversarially.
4. Read `tests/phase3-c-run-all.spec.js` line by line (seven rows, 47 `expect` calls), checked
   `.skip`/`.only`/`fixme`/retry/fixed sleeps, assertion exactness, the labeled DOMPurify removal,
   the synthetic active/idle keydown assertions and the `NB_APP_PATH` control path; checked the QA
   remediation test deltas for assertion removal or weakening.
5. Ran every required command in fresh Playwright contexts on this machine, sequentially in a
   background PowerShell shell (no other browser suite concurrent), `--reporter=list`, and
   **`--workers=4` throughout** to avoid the CodeMirror CDN boot-timeout class at default
   parallelism. No timeout, retry, socket/CDN console error or flake occurred; none is counted as
   a pass.
6. Ran the whole negative control once on the byte-exact pre-P3-C app, then seven independent
   mutants on `%TEMP%` copies via `NB_APP_PATH` (the repository app was never modified). Identity
   and repository state were re-derived after all runs.
7. No app, test, handoff, record, cycle-log, QA-report, prior-report or rollback-fixture file was
   modified. Mutant copies and logs live only under `%TEMP%`; `test-results/` is gitignored. The
   only committed addition is this report.

Commands (verbatim, from `C:\Git\notebook_studio`; each scoped-spec command used
`--project=chromium --project=firefox --workers=4 --reporter=list`):

```text
npx playwright test tests/phase3-c-run-all.spec.js
$env:NB_APP_PATH='C:\Users\jmc53\AppData\Local\Temp\opencode\notebook-studio-pre-p3c.html'
npx playwright test tests/phase3-c-run-all.spec.js                                  # negative control
Remove-Item Env:NB_APP_PATH
npx playwright test tests/phase3-determinism.spec.js
npx playwright test tests/phase3-b-pyodide-queue.spec.js
npx playwright test tests/phase2b-js-isolation.spec.js
npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js
npx playwright test                                                                 # full matrix
npx playwright test tests/phase3-c-run-all.spec.js --repeat-each=5                  # stability
npx playwright test tests/phase1-rollback.spec.js
npx playwright test --list
node tests/check-inline-syntax.mjs
node --check tests/phase3-c-run-all.spec.js
git diff --check
```

Mutants (each with `NB_APP_PATH` set to its `%TEMP%` copy; targeted rows only):

```text
npx playwright test tests/phase3-c-run-all.spec.js -g "S4-15|S4-16"   # live-array loop
npx playwright test tests/phase3-c-run-all.spec.js -g "S4-16"         # stop-guard disabled
npx playwright test tests/phase3-c-run-all.spec.js -g "S4-14|S4-18"   # always success toast
npx playwright test tests/phase3-c-run-all.spec.js -g "S4-17|S4-19"   # cancel removed
npx playwright test tests/phase3-c-run-all.spec.js -g "S4-18"         # duplicate error append
npx playwright test tests/phase3-c-run-all.spec.js -g "S4-19"         # idle Shift+F5 preventDefault
npx playwright test tests/phase3-c-run-all.spec.js -g "S4-18"         # executor logError re-added
```

### 2.1 Exact counts

All rows are fresh contexts, Chromium + Firefox, `file://` + loopback HTTP where the spec defines
it. "file/HTTP" are origin-parameterised counts; unsuffixed tests are not origin-parameterised
(static guards, rollback). No timeout or retry is included as a pass.

| # | Check | Total | Chromium | Firefox | file | HTTP | Non-origin | Result |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| A | P3-C run-all spec | 28 | 14 pass | 14 pass | 14 pass | 14 pass | 0 | **28 passed** (29.1 s) |
| B | Negative control (pre-P3-C app) | 28 | 14 fail | 14 fail | 14 fail | 14 fail | 0 | **28 failed** (6 m 46 s) |
| C | P3-A determinism | 28 | 14 pass | 14 pass | 14 pass | 14 pass | 0 | **28 passed** (46.8 s) |
| D | P3-B Pyodide queue | 24 | 12 pass | 12 pass | 12 pass | 12 pass | 0 | **24 passed** (44.6 s) |
| E | P2-B JS isolation | 66 | 33 pass | 33 pass | 32 pass | 32 pass | 2 (S3-12) | **66 passed** (1.0 m) |
| F | P2-A security + QA strengthening | 82 | 41 pass | 41 pass | 40 pass | 40 pass | 2 (S2-12) | **82 passed** (1.5 m) |
| G | Full committed matrix | 462 | 231 pass | 231 pass | 228 pass | 228 pass | 6 | **462 passed** (8.4 m) |
| H | P3-C stability `--repeat-each=5` | 140 | 70 pass | 70 pass | 70 pass | 70 pass | 0 | **140 passed** (2.2 m) |
| I | Rollback compatibility | 2 | 1 pass | 1 pass | — | — | 2 (HTTP only) | **2 passed** (5.9 s) |
| J | `--list` | 462 | — | — | — | — | — | **462 tests in 9 files** |
| K | Inline syntax / spec parse / `git diff --check` | — | — | — | — | — | — | OK — 162,038 chars; exit 0; clean |

- The six non-origin full-matrix tests are 2 rollback + 2 `S3-12` + 2 `S2-12`. P2-B's two
  non-origin tests are `S3-12`; P2-A's two are `S2-12`.
- Stability is 35 tests per project/origin combination (7 rows × 5 repeats), 140 total.
- The negative-control row-by-row classification is in §7; the total is 28 failed with no boot
  timeout, missing test or page error.
- Logs: `%TEMP%\opencode\p3c-auditor\logs\*.log` and
  `%TEMP%\opencode\p3c-auditor\mutant-logs\*.log`.

---

## 3. Identity

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3-C (P3-B approved), LF control | `cbccf97a2c905f1416f4690f27a118935d64edd3` | `C03FF84006377162E9B4A6B6B86424BB64A935885C13A0CCDBB3705CF0918563` | 196,406 (LF) | 0 | 5,059 |
| Pre-P3-C reconstructed as CRLF | `cbccf97a…` (filtered) | `A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF` | 201,464 | 5,058 | 5,059 |
| **P3-C candidate (HEAD `7910599`)** | **`1ac6fd30a37f003dc9231433c1147ec84534436d`** | **`5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`** | **205,218** | **5,152** | **5,153** |

- `git rev-parse HEAD:scripts/notebook-studio.html` and `git hash-object scripts/notebook-studio.html`
  both return `1ac6fd30…`. `git hash-object --no-filters scripts/notebook-studio.html` returns
  `2e69d55e…` (the raw CRLF working bytes), so the tracked identity is the filtered blob and the
  SHA-256/byte/CRLF/line row above describes the checked-out working copy.
- The `%TEMP%` control is the byte-exact LF blob: `git hash-object --no-filters` =
  `cbccf97a…`, SHA `C03FF840…`, 196,406 bytes, 5,059 lines. Converting that LF content to CRLF in
  memory gives 201,464 bytes / 5,058 CRLF pairs / 5,059 lines / `A0CFB4C6…`, independently
  reproducing record §3.4 and the P3-B auditor's P3-B identity row.
- Final re-check after all suites and mutants: same candidate blob/SHA/bytes/pairs/lines; control
  blob unchanged; `NB_APP_PATH` unset; tracked tree clean; `git diff --check` exit 0.
- Rollback fixture unchanged: `git rev-parse HEAD:tests/fixtures/rollback-baseline.html` =
  `d0dddc013c760e3047907d3c7948cede9be85a5a`.
- Governing blobs at HEAD: plan `9941b6ba…` (equal to `9b1e28c`), handoff `8dabaa0e…` (equal to
  `3403f82`), record `0b3a94c6…`, P3-C spec `7f66a2c6…`, QA report `dfa6e1ff…`.

---

## 4. Contract and diff review

### 4.1 Diff confinement

`git diff --numstat cbccf97a 1ac6fd30` is `106 12`; the diff has exactly four hunks:

1. `commitRun` failure branch: the visible append is guarded by
   `if (!error || error.__rendered !== true)` (line 3232); `[!]`, the time badge, the output model
   and the single `logError` call remain.
2. `executeJson` catch: render `JSON Parse Error: …`, then throw an `Error` with `__rendered = true`
   (lines 3866–3873).
3. `executeYaml` catch: same for YAML (lines 3882–3887).
4. `executeMarkdown` catch: keep the withheld note/raw source, throw the marked error, then the
   entire run-all block (`runAllState`, `setRunAllButton`, `cancelRunAll`, `runAllCells`, the button
   handler and the document keydown handler) (lines 3911–4010).

`git diff 97d8753 HEAD -- scripts/notebook-studio.html` is empty: the QA remediation and closure
commits changed only tests/record/cycle log/reports, not the app.

### 4.2 Persistence, export, Bus, queue, guards, hooks

The diff contains no `localStorage`, `sessionStorage`, `schemaVersion`, `toPersisted`,
`BroadcastChannel`, Studio Bus, `pyodide`/`runPyodide`, `window.` addition, export, queue or
test-hook change. `__rendered` is a marker on the thrown `Error` object only; it is never written
to a cell, `outputModel`, storage or an export. P3-A's generation/identity guard and P3-B's
serialized queue/sink are unchanged. `toPersistedCell` is untouched.

### 4.3 Scope and successful-output formatting

The diff touches only the run-all/keydown block and the three executor failure branches; no
success path changed. S4-13 asserts exact `RUN-A`/`Out: A`, `RUN-B`/`Out: B`, `RUN-C`/`Out: C` and
prompts `[1],[2],[3]`; P3-A/P3-B/P2-A/P2-B remain green, including the exact-output and
structured-render assertions. The existing button markup already had `<span>Run All</span>` and
title `Run all code cells (Shift+F5)`; `finally` restores both exactly.

---

## 5. Run-all and executor semantics (adversarial source review)

### 5.1 Snapshot, deleted/vanished cells, insertions

- `const snapshot = nb.cells.slice()` (line 3952) is taken after `syncActiveEditorsToModel()`. The
  loop is `for (let i = 0; i < snapshot.length; i++)` and the cell is `snapshot[i]` (lines
  3962/3969); the live array is never the loop source and `snapshot.length` is fixed.
- Before a turn: `nb.cells.indexOf(cellData) === -1` → `skipped++`; a missing live instance or
  `inst.cellData !== cellData` → `skipped++`; a `runCell` outcome with `stale` → `skipped++`
  (lines 3972–3976). `deleteCell` replaces `nb.cells` with a filtered array, so the indexOf test
  detects a deletion even though the snapshot still holds the object.
- Insertions during a batch are not visited; a deletion cannot shift or repeat a later cell. This
  is G3-09 and is falsified by the live-array mutant (§8): S4-15 fails 4/4 while the correct
  snapshot passes 4/4.

### 5.2 Notebook change, failures, summaries, re-entrancy

- The notebook guard runs before each cell and before the cell is read/run: missing
  `getActiveNotebook()` or a different id sets `stopped='notebook-changed'` and breaks
  (lines 3964–3968). It fires before the snapshot cell is inspected, so a switch always stops
  before the next cell rather than no-oping the rest.
- `runCell` catches executor throws; after it returns, `completed++` and `ok === false` increments
  `failed` with no break (lines 3975–3978). JSON/YAML/Markdown throws are caught by `runCell` and
  become `[!]` failures; the later cells still run (S4-14/S4-18).
- Summary precedence is exactly the addendum: notebook changed → cancelled → failed → skipped →
  success (lines 3986–3996). `T` is the snapshot length; `C` counts attempted non-stale cells;
  `S` counts deleted/vanished/stale cells. A failure or cancellation never falls through to
  "All T cells executed!".
- `runAllState` is set before the loop and checked at entry (`if (!nb || runAllState) return`,
  line 3948); the click handler calls `cancelRunAll()` first and otherwise calls `runAllCells()`
  (lines 3999–4002), so a second click while active stops rather than starting a nested batch.
  `finally` clears the state and restores the button (lines 3980–3984).

### 5.3 Stop and Shift+F5

- `setRunAllButton(true)` changes the span to `Stop` and the title to `Stop after the current cell`;
  `finally` restores `Run All` and the original title (lines 3931–3937/3983). S4-17 asserts the
  active label/title and the post-summary restore.
- `cancelRunAll()` returns false when `runAllState` is null; otherwise it sets `cancelled` and
  toasts `Stopping after the current cell...` (lines 3939–3943). The loop checks `cancelled` only
  at the top of the next iteration (line 3963); the running `runCell` is awaited to completion.
  No mid-cell termination is claimed (P3-E).
- The document `keydown` handler checks `e.key === 'F5' && e.shiftKey && runAllState`; only then
  does it call `preventDefault()` and `cancelRunAll()` (lines 4005–4010). Outside a batch the
  handler does nothing and does not consume the shortcut. S4-19 dispatches synthetic keydowns and
  asserts `defaultPrevented === true` while active and `false` when idle, with unchanged prompts.

### 5.4 Executors, one visible error, one log call, Markdown visibility

- `executeJson`/`executeYaml` render the user-facing parse error, then throw a marked error; the
  success paths are untouched. `executeMarkdown` renders the withheld note plus raw source, then
  throws the marked error; it does not hide the editor on failure. The success-only editor hide
  (lines 3906–3910) is unchanged by P3-C.
- `commitRun` sets `cellData.__runState = 'failed'`, the time badge and `promptEl = '[!]'`, appends
  the message only when `__rendered !== true`, stores `outputModel = { blocks: ctx.blocks }`, and
  calls `logError` once (lines 3225–3234). The executors no longer call `logError`, so the legacy
  double-log path is gone. A per-cell invalid JSON/YAML/Markdown run now shows `[!]` as well as the
  same visible error text; run-all counts it.
- The Error Log coalesces consecutive identical source/message entries by incrementing `count`
  (lines 1469–1477); the status badge sums those counts (line 1542). The current app calls
  `logError` once per failure, but no P3-C row reads the Error Log; see AUD-P3C-01.
- Markdown visibility is not changed by P3-C: a successful render hides the editor only after the
  sanitizer succeeds; a fail-closed render leaves the editor and raw source visible. S4-18 exercises
  the failure path; no P3-C row claims a visibility change.

---

## 6. Test integrity

- Seven rows (S4-13…S4-19) × two origins × two projects = 28 tests. There is no `.skip`, `.only`,
  `test.fixme`, retry or `waitForTimeout` in `tests/phase3-c-run-all.spec.js`; the only timers are
  the in-cell 2 s `setTimeout` used as app code and `test.setTimeout(120000)` (the addendum's
  allowed per-test budget). S4-16 calls the pre-existing `h.switchToTab` helper, whose 120 ms
  editor-rebuild wait is inherited and is not a new determinism device.
- S4-13 is correctly a baseline success lock: it asserts order, prompts, exact outputs and the new
  counted toast. It still fails the pre-P3-C app because the legacy toast lacks the count.
- S4-18 removes `window.DOMPurify` after boot with an explicit label ("Labeled API-boundary
  manipulation", lines 224–226 and the header comment); no app hook is used. The JSON/YAML arms
  need no double. The row asserts one `.output-line.output-error` in each failing cell (lines
  241–243) in addition to the message text.
- S4-19 uses synthetic `KeyboardEvent('keydown', { key:'F5', shiftKey:true, bubbles:true,
  cancelable:true })` dispatches and asserts both the active `defaultPrevented === true` (lines
  261–268) and the idle `defaultPrevented === false` (lines 276–283), plus unchanged prompts.
- Assertions are exact where the addendum requires them: order `A,B,C`; prompts `[1],[2],[3]`,
  `[1],[!],[2]`, `[1],[!],[!],[!],[2]`; outputs; the five summary strings; nbB untouched; later
  cells still run. The spec has 47 `expect` calls across the seven rows.
- The QA remediation deltas add assertions and do not remove or relax any. `583a63e` adds the
  Stop label/title/restore and the one-error-line counts. `6c62816` replaces a real
  `page.keyboard.press('Shift+F5')` with synthetic active/idle dispatches and stronger
  `defaultPrevented` assertions; the prompt assertions remain. No fixed sleep or skip was added.
- The negative control is categorical at the summary for most rows, so it does not by itself
  isolate the snapshot/stop/cancel/swallow mechanisms; the independent mutants in §8 close that
  gap row by row.

---

## 7. Negative control (byte-exact pre-P3-C app)

`$env:NB_APP_PATH = %TEMP%\opencode\notebook-studio-pre-p3c.html` (blob `cbccf97a…`, LF SHA
`C03FF840…`, 196,406 bytes), whole spec, both browsers/origins: **28 failed, 0 passed**. No boot
timeout, page error or missing test; every failure is at a P3-C contract.

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Observed failure |
| --- | --- | --- | --- | --- | --- |
| S4-13 | fail | fail | fail | fail | expected `All 3 cells executed!`, received legacy `All cells executed!` |
| S4-14 | fail | fail | fail | fail | expected `1 of 3 cells failed`, received legacy success toast |
| S4-15 | fail | fail | fail | fail | expected `2 of 3 cells executed (1 skipped)`, received legacy success toast |
| S4-16 | fail | fail | fail | fail | expected `Run all stopped: notebook changed`, received legacy success toast |
| S4-17 | fail | fail | fail | fail | expected active `Stop` label, received `Run All` (line 195) |
| S4-18 | fail | fail | fail | fail | expected `3 of 5 cells failed`, received legacy success toast |
| S4-19 | fail | fail | fail | fail | active `defaultPrevented` expected `true`, received `false` |

All four occurrences of each row failure are present in the log (4 × 7 = 28). The legacy app's
`for (let cell of nb.cells)` / unconditional `All cells executed!` / absent keydown handler and
Stop label are exactly the pre-P3-C behavior the control must expose. S4-13's failure is the
predicted legacy uncounted success toast, so it is not pre-green despite being a baseline lock.

---

## 8. Independent mutants (non-vacuity)

Each mutant is a `%TEMP%` copy of the candidate with a single deliberate regression, verified to
differ from the candidate (`git diff --no-index --numstat`) and identified by
`git hash-object --no-filters`. No mutant was written into the repository. All mutant runs used
Chromium + Firefox × `file`/`http`; `n/4` means all four combinations.

| ID | Mutation | Hash | Rows run | Result | Interpretation |
| --- | --- | --- | --- | --- | --- |
| a | live-array loop (`nb.cells.length`/`nb.cells[i]` instead of the snapshot) | `dc3506f6…` | S4-15, S4-16 | **4 failed / 4 passed** | S4-15 **4/4 fail** (`All 3 cells executed!` after a deletion); S4-16 4/4 pass because the notebook-change guard fires before iteration. |
| a3 | disable the `stopped='notebook-changed'` break | `bec1b726…` | S4-16 | **4/4 failed** | S4-16 is non-vacuous for the switch guard (`0 of 2 cells executed (2 skipped)`). |
| b | always toast `All T cells executed!` | `6a0821dd…` | S4-14, S4-18 | **8/8 failed** | Both failure-summary rows catch the false success. |
| c | `cancelRunAll()` always returns false (no cancel) | `9ba7e0e8…` | S4-17, S4-19 | **8/8 failed** | Both cancellation rows catch the absent cancel (`All 2 cells executed!`). |
| d | always append the error (remove the `__rendered` guard) | `77b85d91…` | S4-18 | **4/4 failed** | `Expected: 1 / Received: 2` one-error-line assertion in all four combinations. |
| e | remove `&& runAllState` from the keydown guard | `bccbcc32…` | S4-19 | **4/4 failed** | Idle `Expected: false / Received: true`; the active path still cancels. |
| f | re-add the pre-P3-C executor `logError` call | `80748e7d…` | S4-18 | **4/4 passed** | Survivor: the suite never reads the Error Log count. See AUD-P3C-01. |

The corrected live-array mutant fails S4-15, not S4-16; S4-16 is meaningful for the switch guard
(a3), not the iteration source. This matches the addendum and QA's corrected analysis. The
cancel, false-success, duplicate-line and idle-hijack mutants are all killed.

---

## 9. QA finding closure (independently verified)

| QA finding | Claimed closure | Independent verification | Status |
| --- | --- | --- | --- |
| QA-P3C-01 — S4-18 did not assert each rendered error appears once (Low, test completeness) | `583a63e`: assert exactly one `.output-line.output-error` per failing JSON/YAML/Markdown cell | Spec lines 241–243 are exactly that; the candidate passes 28/28; my duplicate-append mutant (d, `77b85d91…`) fails S4-18 **4/4** with `Expected 1 / Received 2`. The visible error text assertions remain. | **CLOSED** |
| QA-P3C-02 — intermittent CDN socket errors fail otherwise-passing rows (Low, evidence/environment) | `583a63e`: record §3.8 and cycle log record attempt-level 27/28 history, the `ERR_SOCKET_NOT_CONNECTED`/`ERR_CONNECTION_CLOSED` class and the rule that noise/timeouts are never passes | Record §3.8 and cycle log lines 420–421 say exactly that; my P3-C, P2-B, P3-A, P3-B, P2-A, matrix and stability runs were all clean at `--workers=4` with no socket/CDN failure. No failure was counted as a pass. | **CLOSED** |
| QA-P3C-03 — Stop affordance and idle Shift+F5 verified only by probe (Informational, test completeness) | `583a63e` label/title/restore; `6c62816` synthetic active/idle `defaultPrevented` | S4-17 lines 195–203 assert `Stop`/`Stop after the current cell` and the restored `Run All`/original title; S4-19 lines 261–283 assert active `true` and idle `false`. My guard-removed mutant (e, `bccbcc32…`) fails S4-19 **4/4** on the idle assertion. | **CLOSED** |

The QA report's amended verdict (PASS; all three closed) is consistent with the app identity and
the test content at HEAD. The app is byte-identical from `97d8753` through HEAD; the QA/test
commits changed only the spec, record, cycle log and reports.

---

## 10. Findings (AUD-P3C-*)

### AUD-P3C-01 — The P3-C suite does not lock the Error Log's one-entry-per-failure claim — **Low** (test completeness, non-blocking)

**Evidence.** Handoff §14.2 C and record §3.3 say `commitRun` records "exactly one error-log entry"
per failure. The app does: the executors no longer call `logError`, and `commitRun` calls it once
at line 3234. No P3-C row reads `#errorLogList`, the error-count badge or the status count for the
JSON/YAML/Markdown failures; S4-18 only counts visible `.output-line.output-error` lines. I
re-added the pre-P3-C executor `logError('JSON', …)` call (mutant f, blob `80748e7d…`) while
leaving `commitRun`'s call in place. The executor renders the error once, `commitRun` suppresses the
duplicate visible line, so S4-18 still passes **4/4**. The two log calls are consecutive and
identical, so `logError` coalesces them into one entry with `count = 2` and the status badge shows
two errors for one failure (lines 1469–1477/1542). No other spec asserts this executor's log count
for parse/sanitize failures, so the regression would survive the committed matrix.

**Impact.** A future double-log regression is invisible to the suite even though the record claims
the log is written once; the user-visible error count would be wrong. The current application is
correct. This is the same class as QA-P3C-01, but for the Error Log rather than the output pane.

**Recommendation (test-only).** In S4-18 (or a sibling row), assert the Error Log row count/status
count for the three failing cells (for example, `#errorLogList .error-log-row` count 3 with distinct
sources, or the status error count 3) in addition to the visible-line count. No application change.

### AUD-P3C-02 — The Error Log text/source-case change is not reflected in the record's "visible error text unchanged" wording — **Informational** (documentation)

**Evidence.** Before P3-C, `executeJson`/`executeYaml` logged the bare parse message and
`executeMarkdown` logged the bare sanitizer message with source `Markdown`; after P3-C the log
messages include the `JSON Parse Error:`/`YAML Parse Error:`/`Markdown output withheld:` prefix and
the Markdown source is uppercased to `MARKDOWN` (via `lang.toUpperCase()` in `commitRun`). The cell
output text is unchanged, which is what record §3.3's sentence is about, but the Error Log is also
user-visible. QA §6 already noted this as a documentation nit.

**Impact.** Documentation precision only; no functional defect, no persisted/exported change and no
test failure. The error log is a diagnostic surface, not a P3-C contract change.

**Recommendation (documentation-only).** Add one sentence to record §3.3 if the Error Log is
considered part of the user-visible contract. No application or test change is required.

### Non-findings checked and cleared

- **Summary wording/precedence:** source lines 3986–3996 match the addendum order exactly; S4-13,
  S4-14, S4-15, S4-16, S4-17 and S4-18 each exercise one outcome. Mixed failure+skip precedence
  reports the failure count without a skip count, and an empty notebook reports
  `All 0 cells executed!`; both are the specified strings, not defects. They are not separately
  exercised (residual).
- **Stale outcomes:** `outcome.stale` is skipped and not completed; P3-A's generation/identity
  guard is intact; S4-15/S4-16 and the live-array/stop mutants confirm the behavior.
- **Deletion during the batch:** snapshot + `nb.cells.indexOf(cellData)` + live-instance check;
  S4-15 passes on the candidate and fails 4/4 on the live-array mutant without shifting/repeating
  a later cell.
- **Stop re-entrancy:** `runAllState` is the guard and the click handler cancels first; no nested
  batch is possible through the button. The suite does not stress a rapid double Stop or a restart
  after the summary; the behavior is source-guarded and was probed through S4-17, not stress-tested
  (residual).
- **Error-log count:** the app calls `logError` once per failure; the test gap is AUD-P3C-01.
- **Markdown visibility:** success hides the editor only after sanitization; the fail-closed catch
  leaves it visible and shows the withheld note + raw source; P3-C changed only the throw, not the
  hide/visibility logic. S4-18 exercises the failure path.
- **Successful-output formatting:** diff touches only error branches; S4-13 exact outputs and the
  P2-A/P2-B/P3-A suites are green.
- **Storage/schema/export/Bus/queue/P3-A guard/persisted fields/test hooks:** no diff hit for any of
  these; `97d8753..HEAD` app delta is empty.

---

## 11. Gate G3 status — NOT DECLARED

Gate G3 is **not declared** by this report. Clause-by-clause:

| G3 clause | Evidence status |
| --- | --- |
| Rapid run/re-run cannot misattribute outputs | **Supplied by P3-A**; 28/28 green, generation/identity guard unchanged. |
| Concurrent Python cannot misattribute outputs | **Supplied by P3-B**; 24/24 green, serialized queue/sink/inspector unchanged. |
| Tab switches and cell deletion cannot misattribute outputs | P3-A rows plus P3-C S4-15/S4-16 and my live-array/stop mutants; run-all snapshot is correct. |
| Run-all deterministic failure continuation/stop/cancel and truthful completion | **Supplied by P3-C**; 28/28, 28/28 negative control, row-specific mutants; the two findings are test/documentation-side. |
| 50 render cycles and retained detached-listener measurement | **Not implemented** (P3-D); no retention evidence. |
| SQL scope, Python/JS timeouts and cooperative-vs-termination distinction | **Not implemented** (P3-E). |
| Static guards/documentation package | **Not implemented** (P3-F). |

P3-C contributes the run-all policy evidence only. The 50-cycle/retention half of G3 still has no
evidence, so G3 remains undeclared.

---

## 12. Residuals and explicit non-coverage

- No mid-cell cancellation or hard timeout; Stop/Shift+F5 wait for the current cell to finish, and
  a hung cell blocks the batch (P3-E).
- Run-all does not persist its state or survive a reload; no per-notebook policy is claimed.
- A switch away and back before the running cell completes is not observed by the between-cell
  notebook check; output can commit into the same cell object after returning. This is the
  addendum's between-cell design and P3-A's same-cell policy, but it is not tested; P3-D owns the
  switch-epoch/stress decision.
- If a non-executor exception escapes the loop (for example from `syncActiveEditorsToModel` or a
  pre-try `runCell` read), `finally` clears the state and restores the button but the summary toast
  is skipped because it is after the `finally`, not in a `catch`. `saveState` catches its own
  storage/editor failures, and no normal executor input reaches this path; no false completion is
  reported. This is a robustness residual, not an observed defect.
- A Stop request during the final cell produces `Run all cancelled after T of T cells` (truthful
  and the specified string shape) rather than a success toast; not separately exercised.
- Summary precedence with both failures and skips reports the failure count without the skip
  count; empty-notebook `All 0 cells executed!` is untested. Both are the specified strings.
- Insertions during a batch are not visited by design but are not a test row; deletion is covered.
  Re-entrancy is source-guarded but not stress-tested.
- S4-16 reuses the pre-existing `switchToTab` 120 ms editor-rebuild wait; no new fixed test sleep
  was added.
- The Error Log coalesces consecutive identical messages (pre-existing), so two identical
  failures can share one row with `count = 2`; the status count still reflects both. This is not a
  P3-C regression and is not the AUD-P3C-01 double-*call* gap.
- Real CDN outage behavior, WebKit, real Pyodide/matplotlib/sql.js edge cases and pixel-level UI
  polish remain outside the Chromium + Firefox matrix, as in Phases 1–2 and P3-A/P3-B.
- 50 render cycles/retained-resource measurement (P3-D), SQL scope/timeouts and Python/JS timeouts
  (P3-E), and the static-guard/documentation package (P3-F) remain unimplemented. G3 is not
  declared.

---

## 13. Repository state after this audit

- HEAD `79105998339e6b09b705e63ad5c1b391053fbdb3`; branch `wp/phase1`; `origin/wp/phase1`
  `9b1e28cd159b90678c85aa166c7423e95d79dabf` (unchanged). No push, merge, reset, clean, stash or
  branch switch.
- Tracked tree clean before and after (`git status --porcelain` empty); `NB_APP_PATH` unset;
  `git diff --check` exit 0.
- App after all runs: blob `1ac6fd30a37f003dc9231433c1147ec84534436d`, SHA-256
  `5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`, 205,218 bytes, 5,152 CRLF
  pairs, 5,153 lines.
- Negative-control temp copy unchanged: blob `cbccf97a…`, SHA `C03FF840…`, 196,406 LF bytes.
  Rollback fixture `d0dddc01…`; plan `9941b6ba…`; handoff `8dabaa0e…`.
- No app, test, handoff, record, cycle-log, QA-report, prior-report or rollback-fixture file was
  modified. Mutants and logs live only under `%TEMP%`; `test-results/` is gitignored.
- The only committed addition is this report.

---

## 14. Sign-off

**P3-C (N06/N07): APPROVE WITH FINDINGS.** The application implements handoff §14: a fixed cell
snapshot, explicit deletion/vanished/stale skips, a between-cell notebook-change stop, truthful
failure continuation and exact summaries, a re-entrancy guard, a Stop control and Shift+F5 that
cancel only between cells, and JSON/YAML/Markdown failures that propagate as one rendered error
and one `logError` call per failure without changing successful-output formatting. The required
matrix is green on the committed Chromium + Firefox × `file://` + loopback-HTTP combinations
(28/28), the byte-exact pre-P3-C control fails 28/28 for the intended reasons, P3-A/P3-B/P2-A/P2-B
do not regress, the full matrix is 462/462 at `--workers=4`, stability is 140/140, rollback is
2/2, and my own mutants isolate the snapshot, stop guard, false-success, cancellation,
duplicate-line and idle-key behaviors. The two findings are non-blocking test/documentation
observations; no application defect was found.

**Gate G3: NOT DECLARED.** P3-C supplies the run-all policy evidence. P3-D (50 render
cycles/retention), P3-E (SQL scope/timeouts and Python/JS timeouts) and P3-F (static guards/docs)
remain unimplemented; the retention half of G3 still has no evidence.

---

## 15. Addendum — AUD-P3C-01/02 remediation re-verification (`e5c1b2a`, December 3, 2026)

**Amended P3-C decision: APPROVE.** AUD-P3C-01 and AUD-P3C-02 are **CLOSED** by independent
source, test and mutant evidence. The application remains byte-identical and correct. The
historical decision text above (P3-C APPROVE WITH FINDINGS; Gate G3 NOT DECLARED) is retained
unchanged as the record of the original decision. **Gate G3 remains NOT DECLARED.**

### 15.1 Change reviewed

`e5c1b2a` ("Phase 3 P3-C auditor remediation: Error Log count assertion and wording
(AUD-P3C-01/02)") on `f215900`, with QA closure `6b3c051` on top. It changes only:

| File | Diff |
| --- | --- |
| `tests/phase3-c-run-all.spec.js` | +5 / −0 (one hunk) |
| `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` | +14 / −4 (§3.3, §3.8 and evidence) |
| `docs/remediation/Notebook_Studio_Cycle_Log.md` | +3 lines (one section) |
| `docs/audit/Notebook_Studio_Phase3C_QAQC.md` (`6b3c051`) | +81 lines (§18 addendum) |

`git diff 97d8753..HEAD -- scripts/notebook-studio.html` is empty. The app is byte-identical:
blob `1ac6fd30a37f003dc9231433c1147ec84534436d`, SHA-256
`5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8`, 205,218 bytes, 5,152 CRLF
pairs, 5,153 lines. Control copy unchanged (`cbccf97a…`, 196,406 LF bytes, `C03FF840…`); rollback
fixture `d0dddc01…`; `NB_APP_PATH` unset; tree clean; `git diff --check` exit 0.

The new test code is exactly:

```js
const errBefore = await h.errorCount(page);
...
expect(await h.errorCount(page)).toBe(errBefore + 3);
```

`h.errorCount` reads the status error total from `#statusErrorText` (the sum of the Error Log
entries' coalesced counts). No existing assertion was removed, relaxed or reordered; the spec
still has seven rows, now 48 `expect` calls, with no `.skip`/`.only`/`fixme`/retry/`waitForTimeout`.

### 15.2 Evidence (fresh, `--workers=4`, background, no concurrent suites)

| Check | Result |
| --- | --- |
| S4-18 on the fixed app | **4/4 passed** (9.4 s): Chromium/Firefox × `file`/`http` |
| Independently rebuilt double-log mutant, S4-18 | **4/4 failed** — `Expected: 3 / Received: 4` at spec line 234 |
| P3-C matrix, Chromium + Firefox, file + http | **28/28 passed** (1.0 m): 14 Chromium, 14 Firefox; 14 file, 14 http |
| Negative control, byte-exact pre-P3-C app | **28/28 failed** (7 m 09 s); 4 failures per row for all seven rows |
| Stability, P3-C `--repeat-each=5` | **140/140 passed** (4.8 m): 35 per project/origin combination |
| `npx playwright test --list` | **462 tests in 9 files** |
| Inline syntax / spec parse / `git diff --check` | OK (162,038 chars) / exit 0 / clean |

The mutant was rebuilt independently from the unchanged app by adding exactly
`logError('JSON', message, code.slice(0, 100));` to `executeJson` in a `%TEMP%` copy:
`git hash-object --no-filters` = `80748e7d85af916947b0121df0f1267c41380302`, identical to the
mutant f in §8. `git diff --no-index --numstat` against the candidate is `1 0`. The fixed app
passes S4-18 4/4 and the mutant fails 4/4 at the new Error Log assertion, with the exact
expected/observed counts 3/4 in all four combinations.

The negative control's per-row classification is unchanged: S4-13…S4-16/S4-18 fail at the legacy
summary toast (4 each), S4-17 at the missing `Stop` label (4), S4-19 at the active
`defaultPrevented` assertion (4). No boot timeout, socket/CDN failure, retry or flake occurred in
this pass; the fixed matrix, mutant and stability runs were clean first attempts. QA §18.2 records
a stability attempt-1 `ERR_SOCKET_NOT_CONNECTED` at S4-13's `expectNone` (139/140) and a clean
attempt 2; that is the already-documented QA-P3C-02 environment class, recorded attempt-level and
never counted as a pass. My clean 140/140 is consistent with QA's attempt 2.

The full 462-test matrix was not repeated in this focused pass: the app blob is unchanged, the only
test delta is S4-18, and the prior independent full run at `f215900` was 462/462 (§2.1). The
P3-C matrix, control, stability, `--list`, inline parse and diff checks above cover the amended
surface.

### 15.3 AUD-P3C-01 — CLOSED

The finding was that no P3-C row read the Error Log, so a mutant that re-added the pre-P3-C
executor `logError` call passed S4-18 while logging each JSON failure twice (status total +4 for
three failures). S4-18 now captures `errBefore = h.errorCount(page)` before run-all and asserts
`errBefore + 3` after the JSON/YAML/Markdown failures. The visible-line assertion remains, so both
the rendered error and the log-call count are locked.

Independent confirmation: my rebuilt mutant (hash `80748e7d…`, the same one-line change as §8's
mutant f) fails S4-18 **4/4** at the new assertion with `Expected: 3 / Received: 4`; the fixed app
passes **4/4**. `logError` coalesces the identical consecutive JSON entry into `count = 2`, so the
status total moves by 4 (JSON 2 + YAML 1 + Markdown 1) rather than 6; the count assertion exposes
it even though the Error Log still renders one row. The assertion also fails if a future regression
logs fewer than once per failure. No application change was needed or made; the current app logs
exactly once per failure. **CLOSED.**

### 15.4 AUD-P3C-02 — CLOSED

Record §3.3 now says explicitly that the **cell-output** error text is unchanged and is rendered
once, while the Error Log entry carries the executor prefix (for example `JSON Parse Error: …`) and
the `MARKDOWN` source case; it names AUD-P3C-02 and states that the log text, not the cell output,
changed. Record §3.8 and the cycle log record the double-log mutant result (4/4,
`Expected 3 / Received 4`) and the coalescing note. These statements match the source behavior and
the independent runs; no documentation ambiguity remains on the output-vs-log distinction. No
application change. **CLOSED.**

### 15.5 QA addendum and Gate G3

`6b3c051` adds QA §18 (AUD-P3C-01/02 closure) to the P3-C QA report. Its claims are consistent with
my independent results: S4-18 4/4 on the fixed app, the double-log mutant 4/4 at 3/4, the P3-C
matrix 28/28, the control 28/28 failed, stability attempt-level (one documented socket flake then
140/140), `--list` 462/9 and a clean inline/parse/diff pass. The QA verdict remains PASS; the app is
byte-identical and no application change was requested.

**Gate G3 is still NOT DECLARED.** P3-C supplies the run-all policy evidence only. P3-D (50 render
cycles/retention), P3-E (SQL scope/timeouts and Python/JS timeouts) and P3-F (static guards/docs)
remain unimplemented and unverified; the retention half of G3 still has no evidence. Neither the
coder, QA, nor this amended decision declares G3.

### 15.6 Repository state after this amendment

- HEAD `6b3c0511a315586dae9cac69761f498b5cf7e60e`; branch `wp/phase1`; `origin/wp/phase1`
  `9b1e28cd159b90678c85aa166c7423e95d79dabf` (unchanged). No push, merge, reset, clean, stash or
  branch switch.
- App after all runs: blob `1ac6fd30…`, SHA-256 `5D0CAC7C…`, 205,218 bytes, 5,152 CRLF pairs,
  5,153 lines. Control `cbccf97a…`/`C03FF840…`; rollback fixture `d0dddc01…`; plan `9941b6ba…`;
  handoff `8dabaa0e…`.
- Tracked tree clean before and after (`git status --porcelain` empty); `NB_APP_PATH` unset;
  `git diff --check` exit 0.
- No app, test, handoff, record, cycle-log, QA-report, prior-report or fixture file was modified in
  this amendment. Mutants and logs live only under `%TEMP%`; `test-results/` is gitignored. The
  only committed addition is this addendum to the auditor decision.

### 15.7 Amended sign-off

**P3-C (N06/N07): APPROVE.** The run-all policy and executor-failure behavior are implemented as
handoff §14 specifies, the app is byte-identical, the required P3-C matrix and negative control are
green at the committed browsers/origins, stability is 140/140, and the two auditor findings are
closed by a falsifying double-log mutant and precise documentation. The historical APPROVE WITH
FINDINGS text above remains as the original decision record.

**Gate G3: NOT DECLARED.** P3-D/E/F remain outstanding.
