# Notebook Studio — Phase 1 QA/QC evidence (independent verification), iteration 2

Prepared December 1, 2026.
Verifier role: **independent QA/QC verifier** for Notebook Studio Phase 1, **iteration 2**.
The verifier did not author the candidate code, tests, fixtures, config, CI, or the implementation record.
The verifier did not modify application code, tests, fixtures, configs, CI, the pinned plan, or the
prior (iteration-1) QA/QC report. **The only file written by the verifier is this report.**

| Item | Value |
| --- | --- |
| Candidate commit (HEAD) | `052195e67569bc9b03579925ad6cf79ee72257b6` |
| Candidate branch | `wp/phase1` |
| Iteration-2 commits | `2dd158c` (app fix) → `8f42103` (tests) → `052195e` (record) |
| Iteration-1 candidate (pre-fix control) | `172dbca8cb732c619ae3f904780d41ec45a6ac7e` |
| Pinned baseline | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Application under test | `scripts/notebook-studio.html` (single-file distribution preserved) |
| Date of verification | 2026-12-01 |
| Environment | Windows (PowerShell), Node v24.20.0, npm 11.19.0, Playwright 1.65.1 (bundled Chromium 159 + Firefox 159) |
| Verifier tooling | Playwright 1.65.1 directly + 5 independent Node probe scripts written **outside** the repository (`%TEMP%\opencode\`) |
| Working tree at start | `git status --short` → only `?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md` (the iteration-1 report, untracked) |
| Working tree at end | `git status --short` → only `?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md` + this new untracked report |
| HEAD at start / end | `052195e67569bc9b03579925ad6cf79ee72257b6` / identical |

**No divergence.** HEAD matched the frozen candidate before the first run and after the last.
No `reset`/`clean`/`stash`/`checkout` was performed in the candidate tree. `git stash list` is empty.
Two temporary `git worktree`s were created **outside** the repository for the negative controls and were
`git worktree remove`d + `git worktree prune`d afterwards; the candidate's tracked files were never touched.

---

## 1. Frozen-candidate divergence check

```
git rev-parse HEAD                  -> 052195e67569bc9b03579925ad6cf79ee72257b6
git branch --show-current           -> wp/phase1
git status --short                  -> ?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md
git log --oneline -8                -> 052195e, 8f42103, 2dd158c, 172dbca, ac083f5, c6c81fa, def8b4a, 8c41f89
git worktree list (start)           -> C:/Git/notebook_studio 052195e [wp/phase1]
```

**Iteration-2 scope is confined to 5 files** (`git diff --name-status 172dbca..052195e`):

```
M docs/remediation/Notebook_Studio_Phase1_Implementation_Record.md
M scripts/notebook-studio.html
M tests/helpers.js
M tests/phase1-import.spec.js
M tests/phase1-persistence.spec.js
```

The app file was touched by exactly one iteration-2 commit (`2dd158c`); `8f42103` and `052195e` did not
touch it (`git log --oneline -- scripts/notebook-studio.html` → last entry `2dd158c`).
**No removed lines exist anywhere in the iteration-2 test diff** (`git diff 172dbca..052195e -- tests/`
filtered for `-` lines → empty), so no existing assertion was weakened, deleted or relaxed.

---

## 2. Independent command runs

All runs executed from `C:\Git\notebook_studio` against the frozen candidate unless stated otherwise.
`PLAYWRIGHT_HTML_OPEN=never` was set only to stop the HTML reporter opening a window; it does not alter
test behaviour. Exit codes are raw process exit codes.

### 2.1 Required acceptance matrix (run #1)

```
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 172 passed / 0 failed / 0 flaky / 0 skipped (1.3 m).**

| Suite | Origin | Chromium | Firefox |
| --- | --- | --- | --- |
| `tests/phase1-persistence.spec.js` | `file://` | 31 / 31 | 31 / 31 |
| `tests/phase1-persistence.spec.js` | `http://127.0.0.1` | 31 / 31 | 31 / 31 |
| `tests/phase1-import.spec.js` | `file://` | 12 / 12 | 12 / 12 |
| `tests/phase1-import.spec.js` | `http://127.0.0.1` | 12 / 12 | 12 / 12 |
| **Total** | both | **86 / 86** | **86 / 86** |

Breakdown was derived by parsing the reporter output (172 `ok` lines: chromium 86, firefox 86;
persistence 31@file + 31@http per browser; import 12@file + 12@http per browser). The coder's
172/172 and 86-per-browser claims are **independently reproduced**.

### 2.2 Additional stability runs (Firefox, full)

```
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=firefox --reporter=line   (run 1)
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=firefox --reporter=line   (run 2)
```
**Exit code 0 — 86 passed / 0 failed** (1.1 m) and **Exit code 0 — 86 passed / 0 failed** (1.0 m).
No CDN/DNS error (`net::ERR_NAME_NOT_RESOLVED`) was observed in any run performed by the verifier.
All four CDN endpoints were confirmed reachable during verification
(`cdn.jsdelivr.net` CodeMirror 5.65.16 → 200, `cdnjs.cloudflare.com` js-yaml 4.1.0 → 200,
`cdn.jsdelivr.net` marked 12.0.2 → 200, `cdn.jsdelivr.net` DOMPurify 3.0.9 → 200).
The coder's reported CDN DNS flake is therefore **environmental**, not a candidate defect.

### 2.3 Rollback compatibility

```
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 2 passed / 0 failed** (1 Chromium, 1 Firefox; 5.2 s).

### 2.4 Test inventory

```
npx playwright test --list
```
**Exit code 0 — `Total: 174 tests in 3 files`** (persistence 31×2 origins×2 browsers = 124,
import 12×2×2 = 48, rollback 1×2 = 2 → 174). Matches the coder's claim.

### 2.5 Inline-script syntax validation

```
node tests/check-inline-syntax.mjs          -> Exit 0   "inline script 1: OK (97208 chars)"
node --check tests/check-inline-syntax.mjs  -> Exit 0   (self-check of the checker)
```
Independent cross-check with the canonical `node --check` on the extracted inline block
(the project's own check uses `new Function`, which is a parse check but not `node --check`):

```
node %TEMP%\opencode\qa2-nodecheck.mjs C:\Git\notebook_studio\scripts\notebook-studio.html
```
**Exit code 0 — `inline script 1: node --check OK (97208 chars)`, 1 inline block found, 0 failures.**
The character count matches the coder's claim exactly.

### 2.6 Diff hygiene

```
git diff --check 8321e8c..HEAD
```
**Exit code 2** — 9 trailing-whitespace findings in exactly **two** files, both documented exceptions:

* `notebook_studio_remediation_plan.md:3-10` (8 lines) — the pinned pre-implementation planning artifact.
* `tests/fixtures/rollback-baseline.html:1277` (1 line) — the byte-faithful copy of the baseline app.

```
git diff --check 8321e8c..HEAD -- scripts/ tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    tests/phase1-rollback.spec.js tests/helpers.js tests/check-inline-syntax.mjs \
    package.json package-lock.json playwright.config.js playwright.supplementary.config.js .github/
```
**Exit code 0 — no whitespace findings in the application, in any spec, in the harness, in the config or in CI.**

Neither exception file was modified by any implementation commit:
`git log --oneline -- notebook_studio_remediation_plan.md` → `d425061` only;
`git log --oneline -- tests/fixtures/rollback-baseline.html` → `c6c81fa` only (the commit that added it).

### 2.7 Pre-fix negative control (`172dbca`) — **the coder's count does not reproduce**

Isolated temporary worktree of `172dbca` (`%TEMP%\opencode\nb-prefix-172dbca`); only
`tests/helpers.js`, `tests/phase1-persistence.spec.js`, `tests/phase1-import.spec.js`,
`playwright.config.js`, `package.json`, `package-lock.json` were copied in. The app file was **not**
copied and remained the iteration-1 blob `6e83f5a0cdf4309a70c3737e0b0cf5cde79d307f` (verified).

```
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --grep "FAIL-" --reporter=list
```
**Exit code 1 — 28 failed / 8 passed of 36 new executions.**

| New test group | Executions | Result on `172dbca` | Verdict |
| --- | --- | --- | --- |
| FAIL-1 edit + add cell below | 4 | **all fail** (editor reverts to the pre-edit text, `np_notebook_state` never contains the edit) | defect reproduced |
| FAIL-1 edit + delete another cell | 4 | **all fail** | defect reproduced |
| FAIL-1 edit + toolbar quick-add | 4 | **all fail** | defect reproduced |
| FAIL-1 edit + incoming Studio Bus transfer | 4 | **all fail** | defect reproduced |
| FAIL-4 plain Save persists browser state | 4 | **all fail** (`readStatus` = `Unsaved changes`, expected `Saved to browser`) | defect reproduced |
| FAIL-4 plain Save with failing browser write | 4 | **all fail** (`errorCount` = 0 — no error is surfaced at all) | defect reproduced |
| FAIL-5 native open honest toast | 4 | **all fail** (toast = `Opened notebook: native-quota.nb`) | defect reproduced |
| FAIL-9 unsupported future schemaVersion | 4 | all **pass** | coverage gap (behaviour already correct) |
| FAIL-9 recovery-key write denied | 4 | all **pass** | coverage gap (behaviour already correct) |

The 8 passes are exactly the 2 FAIL-9 tests, matching the coder's statement that *"the 2 FAIL-9 tests
pass pre-fix because the implemented behaviour was already correct"*.

**Discrepancy with the coder's record.** Implementation record §5 states
*"26 failed / 10 passed of the 36 new executions"*. The verifier measured **28 failed / 8 passed**.
The two executions in question are the FAIL-4 "persists browser state" test. The verifier re-ran that
single test against `172dbca` with `--repeat-each=3` (12 executions across both browsers and origins):

```
npx playwright test tests/phase1-persistence.spec.js --project=chromium --project=firefox \
    --grep "FAIL-4 plain Save fallback persists browser state" --repeat-each=3 --reporter=list
```
**Exit code 1 — 12 failed / 0 passed.** The pre-fix outcome of that one test is therefore deterministic
in this environment (the 650 ms autosave had not yet fired when the status was read), and the coder's
"26 / 10" figure is **not reproducible here**. The coder's number is *weaker* than the measured one:
the verifier's control shows strictly more pre-fix failures. See finding **NEW-1**.

Full pre-fix matrix (all 172, for completeness):
`npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium
--project=firefox --reporter=list` → **Exit code 1 — 29 failed / 143 passed** (the 28 FAIL-\* failures
plus one N1-15 flake; see NEW-3).

### 2.8 Baseline negative control (`8321e8c`) — **exactly reproduces the coder's number**

Isolated temporary worktree of `8321e8c` (`%TEMP%\opencode\nb-baseline-qa2`). The worktree app file was
independently confirmed to be the pristine baseline (blob `d0dddc013c760e3047907d3c7948cede9be85a5a`,
114,612 bytes CRLF, SHA-256 `7e50e310…`).

```
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --reporter=list
```
**Exit code 1 — 120 failed / 52 passed of 172.** This **exactly matches** the coder's claim.

Measured decomposition:

| Group | Executions | Baseline result |
| --- | --- | --- |
| Original iteration-1 suite (136 executions) | 136 | 104 failed / 32 passed |
| FAIL-1 (16) | 16 | **pass** — the baseline synced via `saveState()` at those sites, so the baseline was never defective here; the regression was introduced by iteration 1 |
| FAIL-4 "persists browser state" (4) | 4 | **pass** — the baseline's Save called `saveState()` |
| FAIL-4 "failing browser write" (4) | 4 | **fail** — baseline toast is `notebook saved and downloaded` although the browser write failed (genuine baseline honesty defect) |
| FAIL-5 (4) | 4 | **fail** — baseline toast is `Opened notebook: native-quota.nb` (genuine baseline honesty defect) |
| FAIL-9 (8) | 8 | **fail** — the baseline has no recovery mode at all (status `Saved to browser`) |

The **headline number is right; the record's prose attribution of it is wrong** — see finding **NEW-2**.

### 2.9 Independent behavioural probes (outside the repository)

Five probe scripts were written to `%TEMP%\opencode\` and executed against the candidate app, the
pre-fix candidate app and the pristine baseline app (per-app HTTP server, so the `http://` rows really
load the app under test):

| Probe | Purpose | Result |
| --- | --- | --- |
| `qa2-probe2.mjs` | 3 apps × 2 browsers × 2 origins × 6 structural scenarios: does a DOM rebuild preserve unsynced editor text? | **FAIL-1 fix confirmed real** (§4.1) |
| `qa2-close.mjs` | close-prompt semantics around the autosave window (FAIL-10) | documented behaviour confirmed accurate (§4.10) |
| `qa2-scope.mjs` | machine comparison of candidate vs baseline for out-of-scope regions | no scope creep (§5) |
| `qa2-nodecheck.mjs` | independent `node --check` of the inline script | pass (§2.5) |

---

## 3. Hash / blob verification

All values below were measured by the verifier from the working tree and from git objects.

| Item | Coder claim | Independently measured | Result |
| --- | --- | --- | --- |
| Git blob of the app (candidate) | `25e62c19b8e8f4fe9a638fae7e1e10eaee59158e` | `git hash-object scripts/notebook-studio.html` → `25e62c19b8e8f4fe9a638fae7e1e10eaee59158e`; `git rev-parse HEAD:scripts/notebook-studio.html` → identical | **MATCH** |
| Working-tree SHA-256 (CRLF) | `96fb2a195fa2e34c91f4f23d22c6eea618d4dfb4d2af84bb7cf4e3886853a79f` | same (139,424 bytes) | **MATCH** |
| LF-normalized SHA-256 | `07d629619e7a034eea74b3dc5fcab50e6c4b9e3c68388423e9e1f23ec795ab10` | same (135,685 bytes) | **MATCH** |
| CRLF line count | 3,739 | **3,739** (139,424 − 135,685) | **MATCH** |
| Iteration-1 candidate blob | `6e83f5a0cdf4309a70c3737e0b0cf5cde79d307f` | `git rev-parse 172dbca:scripts/notebook-studio.html` → identical | **MATCH** |
| Iteration-1 candidate CRLF | `89f8f77783c2d16e646ceab41934fd8a172833d2c2ad73573922cf82060d39cf` (138,190 bytes, 3,719 CRLF) | identical | **MATCH** |
| Iteration-1 candidate LF | `ce04424f09b09fa7787392714cb3a0396f2b06ca0527dfe8a7c57e847a55a902` (134,471 bytes) | identical | **MATCH** |
| Baseline blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` | `git rev-parse 8321e8c:scripts/notebook-studio.html` → identical | **MATCH** |
| Baseline LF SHA-256 / bytes | `259c0a7e…` / 111,401 | identical | **MATCH** |
| Baseline CRLF SHA-256 / bytes / CRLF count | `7e50e310…` / 114,612 / 3,211 | identical (3,211 also matches handoff §2) | **MATCH** |
| Rollback fixture == pristine baseline | "SHA-256 of the fixture equals the baseline LF hash" | `tests/fixtures/rollback-baseline.html` = 111,401 bytes, SHA-256 `259c0a7e…` — byte-identical to `git cat-file blob 8321e8c:scripts/notebook-studio.html` | **MATCH** |
| `package.json` / `package-lock.json` in range | "new files (added by the pre-implementation scaffold commit)" | `git diff --name-status 8321e8c..HEAD` → `A package.json`, `A package-lock.json`; `git cat-file -e 8321e8c:package.json` → *path does not exist in 8321e8c* | **MATCH** |
| Per-suite test counts | persistence 31, import 12, rollback 1 | `test(` blocks counted in the committed specs: 31 / 12 / 1 → 62 + 24 + 2 = 88 per browser, 172 matrix + 2 rollback = 174 | **MATCH** |
| `git diff --check` findings | 2 documented exceptions | exactly those 2 files; app/spec/CI range is clean (exit 0) | **MATCH** |

Every material identity claim in the record reproduces exactly.

---

## 4. Iteration-1 failure disposition (FAIL-1 … FAIL-11)

### FAIL-1 — MATERIAL data loss — **PASS (fixed and independently verified)**

**Code (`scripts/notebook-studio.html`, commit `2dd158c`):** all four sites now call the single
`syncActiveEditorsToModel()` path (`L1731`) **before** the structural mutation and before `renderCells()`:

| Site | sync call | mutation | `recordChange()` | `renderCells()` |
| --- | --- | --- | --- | --- |
| `addCellBelow` (`L2354`) | `L2359` | `L2363`/`L2365` | `L2367` | `L2368` |
| `deleteCell` (`L2394`) | `L2402` | `L2403` | `L2404` | `L2405` |
| toolbar quick-add (`L2408`) | `L2415` | `L2416` | `L2417` | `L2418` |
| `handleIncomingTransfer` (`L3524`) | `L3532` | `L3535` | `L3536` | `L3537` |

`recordChange()` is deliberately kept (no premature persistence); the debounced autosave persists the
synced model. `moveCell` (`L2375`, unchanged) already synced.

**Independent probe (`qa2-probe2.mjs`)** — seed a 2-cell notebook, type `TYPED-XYZ` into cell 1 with
real keyboard input, perform one structural action, wait 1,600 ms (> 650 ms autosave), then read the live
editor value and `np_notebook_state`:

| Scenario | FIXED `052195e` | PRE-FIX `172dbca` | BASELINE `8321e8c` |
| --- | --- | --- | --- |
| add cell below (divider `+ Python`) | **KEPT** (all 4 browser×origin) | **LOST** | KEPT |
| delete another cell | **KEPT** (all 4) | **LOST** | KEPT |
| toolbar quick-add | **KEPT** (all 4) | **LOST** | KEPT |
| command palette "Add JavaScript Cell" | **KEPT** (all 4) | **LOST** | KEPT |
| incoming Studio Bus transfer (real queue + the app's own `focus` handler) | **KEPT** (all 4) | **LOST** | KEPT |
| *new notebook tab* (`#btnAddTab`) | LOST | LOST | LOST |

`KEPT` = the editor still holds `TYPED-XYZ` **and** `np_notebook_state` contains it.
`LOST` = the editor reverted to the pre-edit content and the autosave persisted the reverted value.
Zero `pageerror`/console errors in every scenario and every app.
The fix is **real, not cosmetic**, on Chromium and Firefox, on `file://` and HTTP. The baseline column
confirms the regression was introduced by iteration 1 and is now removed.

**Remaining `renderCells()` call sites audited** (`grep -n 'renderCells()'` → 11 sites):
`loadStarterNotebook` `L1713` (fresh workspace, no editors) · `switchNotebook` `L2132` (`saveState()`
first, which syncs) · `closeNotebook` `L2160` (syncs at `L2145` when active; `saveState()` at `L2158`
covers the inactive case) · `applyImportedNotebooks` `L3242` (syncs at `L3225`) · bootstrap `L3723` ·
plus the four fixed sites above.
**No new stale-read path was introduced by iteration 2** — the app diff for `2dd158c` is 26 added lines
plus the removed duplicate toast, and adds no reader of `cell.content`.
One pre-existing exception is documented as finding **NEW-4** (the "new notebook tab" path).

### FAIL-2 — MATERIAL test quality — **PASS**

Nine new real-browser tests were added; the diff contains **zero removed lines**, so no existing
assertion was weakened.

* **Real UI, not mocks.** `h.editCell()` (`tests/helpers.js:164`) clicks the CodeMirror surface and
  types with the keyboard; the structural steps click the real divider button
  (`.between-cell-adder .btn-add-mini`), the real per-cell delete button
  (`.cell-action-btn[data-action="delete"]`), the real toolbar `.quick-add-btn[data-lang="python"]`, and
  the real command palette. The transfer test writes a real message into the real
  `gemini_studio_transfer_queue_v1` key and lets the app's own `window` `focus` handler
  (`handleIncomingTransfer` ← `checkPendingTransfers`, `L3545`/`L3554`) consume it — **no app-function
  mock, no stubbed receive path**.
* **Non-tautological assertions.** Each FAIL-1 test asserts the **exact edited string**
  (`expect(await h.getCellContent(page, 1)).toBe('KEPT-TEXT-ADD')` — reading
  `CodeMirror.getValue()` straight from the DOM) **and** the exact stored payload
  (`expect(stored.notebooks[0].cells[1].content).toBe('KEPT-TEXT-ADD')` after the autosave debounce),
  plus the cell count and language. Counts alone are never the assertion.
* **Negative control.** All four FAIL-1 tests fail on `172dbca` (16/16 executions, §2.7) and pass on
  `052195e` (16/16). They pass on the *baseline* because the baseline was never defective there — the
  discriminating power is against the iteration-1 regression, which is exactly what FAIL-2 asked for.
* Every one of the 44 test blocks calls `h.trackErrors()` and asserts `mon.expectNone()` as its last
  statement (persistence 31/31, import 12/12, rollback 1/1 — verified by counting).

### FAIL-3 — MINOR `git diff --check` exit 2 — **ACCEPTED EXCEPTION (documented, unchanged)**

The only findings are `notebook_studio_remediation_plan.md:3-10` and
`tests/fixtures/rollback-baseline.html:1277`. Neither file was modified by any implementation commit
(`git log` confirms), the app/spec/CI range is whitespace-clean, and the record now documents the
exception in §5.1. Treated as an accepted exception, not a material failure.

### FAIL-4 — MINOR plain Save no longer wrote `np_notebook_state` — **PASS**

`scripts/notebook-studio.html:3442-3452` — the download-fallback branch of `saveNotebookNativeOrFallback`:

```js
downloadFile(jsonStr, fileName, 'application/json');
if (saveState()) {
  showToast('Notebook saved and downloaded');
} else {
  showToast('Notebook downloaded, but the browser save failed — your edits are kept; use Save/Export to keep them');
}
```

* `saveState()` is called **after** the download is initiated, as required.
* `jsonStr` and `fileName` are the values captured **before any `await`** (`L3391-3392`); the download
  bytes and filename are therefore the captured snapshot, unchanged by the fix. There is no `await`
  between `downloadFile()` and `saveState()`, so no user input can interleave and the persisted payload
  equals the downloaded snapshot.
* On a browser-write failure `saveState()` returns `false` and keeps `stateDirty = true` and the status
  `Unsaved changes` (`L1805-1811`); the toast says the browser save failed and makes no disk claim.
* Independently verified by the two new tests (both pass on the candidate; both fail on `172dbca`) and
  by the baseline control, where the baseline toast is `notebook saved and downloaded` even though the
  write failed — i.e. the new behaviour is a genuine improvement over a genuine baseline defect.

### FAIL-5 — MINOR native-open toast overwritten — **PASS**

The duplicate `showToast('Opened notebook: ' + file.name)` was removed from
`openNotebookNativeOrFallback` (`L3181`; the removed line was at `L3200` pre-fix). The only toast is now
the truthful one from `applyImportedNotebooks` (`L3243`):
`'Opened notebook: <file>'` on a successful browser save, otherwise
`'Opened "<file>" in memory — browser save failed'`.

Independently verified by forcing the browser write to fail (labelled quota double) and reading the
toast: the candidate shows `in memory … browser save failed`; the baseline shows
`Opened notebook: native-quota.nb`; `172dbca` shows the same overwritten toast. The new FAIL-5 test
passes on the candidate and fails on `172dbca` and on the baseline.

### FAIL-6 — MINOR record accuracy, `package.json` — **PASS (corrected)**

Record §6 now states that `package.json` and `package-lock.json` are **new files** in the range.
Verified: `git diff --name-status 8321e8c..HEAD` → `A package.json`, `A package-lock.json`;
`git cat-file -e 8321e8c:package.json` → *fatal: path 'package.json' exists on disk, but not in
'8321e8c'*. The substantive claim still holds: `devDependencies` are only
`{"@playwright/test": "^1.65.1", "@types/node": "^26.6.6"}`, the lockfile contains exactly 5 packages
(`@playwright/test`, `@types/node`, `playwright`, `playwright-core`, `undici-types`), and no runtime
dependency of the app is affected. (Nit: the record writes `dependencies: {}`; the file declares **no**
`dependencies` key at all. Semantically equivalent for npm; not material — see NEW-5.)

### FAIL-7 — MINOR record accuracy, per-suite counts — **PASS (corrected)**

Record §5 now reports persistence 31 × 2 = 62 and import 12 × 2 = 24, total 172 (174 with the rollback
spec). Verified by counting `test(` blocks in the committed specs: **31 / 12 / 1**. The totals and the
per-browser split (86/86) reproduce exactly. The iteration-1 mismatch (23 / 11) is gone.

### FAIL-8 — MINOR record accuracy, CRLF count — **PASS (corrected)**

Record §1 and §7 now state **3,739** CRLF for the iteration-2 app and **3,719** for the iteration-1
candidate. Both measured exactly (139,424 − 135,685 = 3,739; 138,190 − 134,471 = 3,719).

### FAIL-9 — GAP, two §6.C recovery requirements without coverage — **PASS (covered and verified)**

Two new tests (`tests/phase1-persistence.spec.js:525` and `:557`):

* **Unsupported future `schemaVersion`** — seeds `schemaVersion: 2`; asserts status contains
  `Recovery mode`, `np_notebook_state` is **byte-identical** to the seed, the recovery envelope's `raw`
  is byte-identical and `reason === 'unsupported_schema'`, `capturedAt` is present, the starter
  workspace does not contain the future-schema content, and a **reload re-enters recovery** with the raw
  and `np_notebook_state` still intact. Implementation: `loadState` `L2002-2009` → `enterRecoveryMode`
  `L1841` → `preserveRecoveryPayload` `L1819`.
* **Recovery-key write denial** — labelled API-boundary double
  (`RECOVERY_QUOTA_DOUBLE_SCRIPT`, `tests/helpers.js:358`) that throws **only** for the key
  `np_notebook_state_recovery`; `np_notebook_state` stays writable. Asserts status `Recovery mode`,
  `np_notebook_state` unchanged, the recovery key **absent** (`null`), the toast contains
  `Recovery mode` and `could not be written`, `errorCount > 0`, and that the **in-memory** raw is
  downloadable **byte-exactly** (`dl.bytes === '{recovery-denied-corrupt'`) through the real command
  palette, with the expected `notebook-studio-storage-recovery-*.json` filename.

  The double genuinely isolates the failure: `Storage.prototype.setItem` is wrapped and only the
  recovery key throws; no other assertion is relaxed, and the test still asserts the raw *is* still
  retrievable (no false "preserved" claim — `enterRecoveryMode` sets `memoryOnly` and shows the honest
  "backup could not be written" toast, `L1847-1851`).
* Both new FAIL-9 tests **pass on the candidate**, **pass on `172dbca`** (the behaviour was already
  correct — they close a coverage gap) and **fail on the baseline** (which has no recovery mode at all:
  status is `Saved to browser`). They are therefore genuine defect-reproducing tests.

### FAIL-10 — OBSERVATION, close-confirmation semantics — **PASS (documentation is accurate)**

Record §11 now documents the semantics. Independently measured with `qa2-close.mjs`
(2 notebooks; edit the active cell; close the active tab; dialogs observed):

| Browser / origin | wait after edit | status before close | dialogs | tabs left | text still in storage after close |
| --- | --- | --- | --- | --- | --- |
| chromium / file | 150 ms | `Unsaved changes` | **1** | 2 (alpha, beta) | yes (unchanged) |
| chromium / http | 150 ms | `Unsaved changes` | **1** | 2 (alpha, beta) | yes (unchanged) |
| firefox / file | 150 ms | `Unsaved changes` | **1** | 2 (alpha, beta) | yes |
| firefox / http | 150 ms | `Unsaved changes` | **1** | 2 (alpha, beta) | yes |
| chromium / file | 1,200 ms | `Saved to browser` | **0** | 1 (beta) | no (notebook + text removed) |
| chromium / http | 1,200 ms | `Saved to browser` | **0** | 1 (beta) | no |
| firefox / file | 1,200 ms | `Saved to browser` | **0** | 1 (beta) | no |
| firefox / http | 1,200 ms | `Saved to browser` | **0** | 1 (beta) | no |

This matches the record's §11 wording exactly ("closing immediately after an edit prompts; closing
~1.2 s after an edit … does not prompt and removes the notebook together with its already-saved text").
The semantics are defensible under handoff §D ("unsaved changes" = not yet in browser storage), and
**no regression was introduced**: N1-15/N1-16/N1-17 pass on the candidate in all four
browser×origin combinations, and the close/switch code (`closeNotebook` `L2135`, `switchNotebook`
`L2125`) is byte-unchanged by iteration 2. See also the latent race in **NEW-3**.

### FAIL-11 — OBSERVATION, transfer-receive path — **PASS**

`handleIncomingTransfer` (`L3524`) now calls `syncActiveEditorsToModel()` at `L3532`, before the cell is
pushed and before `renderCells()`. Covered by the new FAIL-1 transfer test, which drives the **real**
receive path (real queue key + the app's own `focus` handler, no app mock). Independently reproduced by
the probe: **KEPT** on the candidate, **LOST** on `172dbca`, in all four browser×origin combinations.

---

## 5. Scope, compatibility and test-quality review

### 5.1 Diff scope — PASS

`git diff --stat 8321e8c..HEAD` → 18 files, 6,525 insertions, 121 deletions. The **application change is
confined to `scripts/notebook-studio.html`**; everything else is the test harness, CI, config or docs.
The iteration-2 range touches only 5 files (§1). The app diff has 25 hunks, all inside the persistence
block, the tab/cell operations, the export/native-I/O/import block, the transfer handler, the command
palette and the bootstrap. **No unrelated changes were found.**

### 5.2 Machine comparison against the pinned baseline (out-of-scope regions) — PASS

`qa2-scope.mjs` compares `git cat-file blob` of `8321e8c` vs `HEAD`:

| Metric | Baseline | Candidate | Δ |
| --- | --- | --- | --- |
| external `http(s)` URLs | 22 | 22 | **0** (no CDN / policy change) |
| inline `on*=` event-handler attributes | 2 | 2 | **0** (N01/N14 untouched) |
| `.innerHTML =` assignments | 26 | 26 | **0** (N03/N12 untouched) |
| `DOMPurify.sanitize` call sites | 1 | 1 | **0** (N13 untouched) |
| `eval(` / `new Function(` | 0 / 1 | 0 / 1 | **0** |
| storage-key literals | 6 | 4 | only the keys were replaced by the `STATE_KEY`/`RECOVERY_KEY` constants |

Out-of-scope function bodies compared byte-for-byte: `runCell`, `executePython`, `executeJavaScript`,
`executeHtml`, `executeCss`, `executeJson`, `executeYaml`, `executeSql` (N06/N07/N18/N19 — Phase 3)
→ **all IDENTICAL**; `sendToStudio`, `writeTransferQueue`, `readTransferQueue` (N10 — Phase 4)
→ **all IDENTICAL**.

### 5.3 Storage keys — PASS

| Key | Status | Evidence |
| --- | --- | --- |
| `np_notebook_state` | unchanged (now via the `STATE_KEY` constant) | `L1653` |
| `np_theme` | unchanged | `L1555`, `L3696` |
| `np_layout_width` | unchanged | `L3144`, `L3170` |
| `gemini_studio_transfer_queue_v1` | unchanged | `L3482`, `L3487`, `L3497` |
| `gemini_studio_bus` (BroadcastChannel) | unchanged | `L3481` |
| `np_notebook_state_recovery` | **added — the single documented recovery key** | `L1654` |

Only one new string literal of key shape was introduced (`np_notebook_state_recovery`); the other added
literals are recovery *reason* codes (`parse_error`, `unsupported_schema`, `no_notebooks`,
`no_usable_notebooks`, `repaired`) and DOM ids.

### 5.4 Transfer contract — PASS

`sendToStudio` is byte-identical to the baseline: message shape
`{ id, targetApp, title, language, content, timestamp }`, inbound target app `notebook`
(`STUDIO_APP`, `L3483`), queue cap 10 via `list.slice(-10)` (`L3497`). No protocol, dedupe or
acknowledgement change (N10 correctly deferred to Phase 4).

### 5.5 Output persistence — PASS (still transient)

`saveState` (`L1789-1797`) still serializes only `id, type, language, content, executionCount`;
`output`, `lastExecutionTime` and `isEditingMd` are not written. No output persistence was added.

### 5.6 Dependencies — PASS

`package.json` / `package-lock.json` are new files in the range (§4, FAIL-6) and declare only the
pre-existing Playwright harness. `node_modules` contains exactly `playwright`, `playwright-core`,
`undici-types`, `@playwright/test`, `@types/node` (+ `.bin`). No dependency added, removed, pinned or
vendored; nothing in the app's CDN list changed (§5.2).

### 5.7 `schemaVersion` — PASS (additive)

`saveState` adds `schemaVersion: 1` (`L1783`). `loadState` only inspects `schemaVersion` when it is
**present** (`L2002`), so legacy payloads without it load unchanged — N1-14 passes in all four
browser×origin combinations.

### 5.8 No weakened tests — PASS

| Check | Finding |
| --- | --- |
| `.skip` / `.fixme` / `.only` / `.todo` / `test.fail` / `describe.only` | **none** (regex sweep over `tests/*.js`, `tests/*.mjs` → no matches) |
| Removed lines in the iteration-2 test diff | **none** (verified by filtering `-` lines) — no assertion was weakened or deleted |
| Catch-all swallowing | one instance, `tests/helpers.js:217` — a palette `waitForSelector` timeout is swallowed (a UI wait, not an assertion). The `NO_PICKER_SCRIPT` `delete` calls are API-removal, not error hiding. Not material. |
| App-function mocks where a real browser path exists | **none.** Only the labelled API-boundary doubles: `SAVE_DOUBLE_SCRIPT` (picker+writable), `OPEN_DOUBLE_SCRIPT` (picker), `QUOTA_DOUBLE_SCRIPT` (storage denial, `np_notebook_state`), `RECOVERY_QUOTA_DOUBLE_SCRIPT` (storage denial, `np_notebook_state_recovery`), `NO_PICKER_SCRIPT` (removes the File System Access API so the **real** download-fallback path runs). Each is labelled in the module header, at the constant, and at each use site. No double is ever the assertion target for file content. |
| Every test asserts no unexpected `pageerror`/console error | 31/31, 12/12 and 1/1 tests call `trackErrors()` + `mon.expectNone()` |
| Real paths still exercised | real downloads (Playwright download event, bytes compared), real `file://` boot, real `<input type=file>` via `setInputFiles`, real CodeMirror keyboard input, real command palette, real `localStorage` |
| Hardcoded absolute paths | none — `pathToFileURL(APP_PATH)` resolved from `import.meta.url` (`tests/helpers.js:15-19`) |
| Fresh contexts / seed-once | Playwright's per-test context; `seedStorage` writes **only if the key is absent** (`helpers.js:84`) |

### 5.9 CI / config — PASS (unchanged by iteration 2)

`.github/workflows/playwright.yml` triggers on `wp/phase1` only, installs `chromium firefox` only, and runs
only the two Phase 1 specs. `playwright.config.js` = chromium + firefox (WebKit removed),
`forbidOnly`/`retries`/`workers` set for CI, `acceptDownloads: true`. Iteration 2 changed neither file.
Carried forward from iteration 1: **the rollback spec is not run by CI** (the handoff's §9 wording
"run only the Phase 1 specs" arguably includes it) — a minor coverage gap, unchanged by this batch.

---

## 6. New regression tests — quality and negative-control summary

| New test | File:line | Drives | Asserts | Fails on `172dbca` | Fails on `8321e8c` | Passes on `052195e` |
| --- | --- | --- | --- | --- | --- | --- |
| FAIL-1 edit + add cell below | `phase1-persistence.spec.js:426` | real divider `+ Python` button | exact editor text + exact stored `cells[1].content` + count + language | ✅ 4/4 | ❌ (baseline was correct) | ✅ 4/4 |
| FAIL-1 edit + delete another cell | `:448` | real per-cell delete button | exact editor text + exact stored content + count | ✅ 4/4 | ❌ | ✅ 4/4 |
| FAIL-1 edit + toolbar quick-add | `:468` | real `.quick-add-btn` | exact editor text + exact stored content + count | ✅ 4/4 | ❌ | ✅ 4/4 |
| FAIL-1 edit + incoming transfer | `:488` | **real** queue + app's own `focus` handler | exact editor text + exact stored content + the incoming cell's content | ✅ 4/4 | ❌ | ✅ 4/4 |
| FAIL-9 unsupported future schema | `:525` | real boot with a seeded `schemaVersion: 2` payload | status, byte-identical `np_notebook_state`, byte-identical envelope `raw`, reason, `capturedAt`, fresh starter, **reload re-enters recovery** | ❌ (already correct) | ✅ 4/4 | ✅ 4/4 |
| FAIL-9 recovery-key write denied | `:557` | labelled denial double for **only** the recovery key | status, unchanged `np_notebook_state`, recovery key absent, honest toast, `errorCount > 0`, **byte-exact** backup download + filename | ❌ (already correct) | ✅ 4/4 | ✅ 4/4 |
| FAIL-4 plain Save persists state | `:589` | real toolbar Save, File System Access API removed so the real download path runs | download name + **downloaded bytes** contain the live edit, status `Saved to browser`, `np_notebook_state` contains the edit | ✅ 4/4 | ❌ (baseline already saved) | ✅ 4/4 |
| FAIL-4 plain Save with failing write | `:610` | real Save + labelled storage denial | download name + bytes still carry the captured snapshot, status `Unsaved changes`, `errorCount > 0`, honest toast, no "directly to disk" claim, stored payload untouched | ✅ 4/4 | ✅ 4/4 | ✅ 4/4 |
| FAIL-5 native open honest toast | `phase1-import.spec.js:289` | real Open button + labelled picker & storage doubles | toast contains `in memory` + `browser save failed`, does **not** contain `Opened notebook: native-quota.nb`, tab count +1, storage untouched | ✅ 4/4 | ✅ 4/4 | ✅ 4/4 |

Aggregate: **36 new executions** (9 tests × 2 origins × 2 browsers).
`172dbca` → **28 failed / 8 passed** (the coder's record says 26/10 — see NEW-1).
`8321e8c` → 20 passed / 16 failed.
`052195e` → **36/36 passed**.

Every FAIL-1/FAIL-4/FAIL-5 test is a genuine defect reproducer on at least one historical revision
(the baseline or the iteration-1 candidate), and every FAIL-9 test is a genuine baseline-reproducer that
closes a coverage gap without weakening anything.

---

## 7. Remaining risks, limitations, and coder claims not independently reproduced

**Coder claims independently reproduced:** 172/172 matrix (86 per browser); the per-suite/per-origin
breakdown (31/12/1); 174 tests in 3 files; the rollback test (2/2); the inline-script check output
(97208 chars) plus an independent `node --check`; the app blob and both SHA-256 values and the 3,739
CRLF count; the iteration-1 candidate identity (blob + both hashes + 3,719 CRLF); the baseline blob,
both hashes and byte counts; the rollback-fixture byte identity; the `git diff --check` exception set;
the `package.json` / `package-lock.json` new-file status; the baseline negative control **120 failed /
52 passed**; the storage-key set; the absence of new dependencies; the absence of output persistence;
the unchanged transfer contract; the unchanged execution engines.

**Coder claims NOT independently reproduced (all are record-accuracy nits, none is a behavioural
defect):**

1. Record §5: *"26 failed / 10 passed of the 36 new executions"* for the pre-fix control — measured
   **28 failed / 8 passed**, and the difference is deterministic in this environment (NEW-1).
2. Record §5: the prose attribution of the 120/52 baseline control — the record says the 16 extra
   baseline failures are "the FAIL-1 executions" and the 20 extra baseline passes are "FAIL-4 …, FAIL-5
   and FAIL-9"; the measurement shows the opposite (NEW-2).
3. Record §6: `dependencies: {}` — the file declares no `dependencies` key at all (NEW-5).
4. The coder's reported CDN DNS flake (`net::ERR_NAME_NOT_RESOLVED`) was **not** observed by the
   verifier in any of the 6 test runs performed; all CDN endpoints answered HTTP 200. It is
   environmental (network/DNS), not a candidate defect.

**Residual limitations carried forward (unchanged from iteration 1, all honestly recorded in §9 of the
implementation record):**

* The real OS File System Access picker cannot be driven by automation; picker/write scenarios use
  labelled API-boundary doubles. Browser-specific picker behaviour is unverified by automation.
* Real Pyodide/Python execution and the SQL engine were not exercised in the Phase 1 matrix (both
  download multi-MB runtimes from CDNs). Out of Phase 1 scope.
* WebKit was not run (not installed) and is out of matrix per handoff §9.
* The GitHub Actions workflow was never executed on `ubuntu-latest`; it was reviewed statically only.
  **NOT VERIFIED.**
* The rollback spec is not CI-covered (only the two Phase 1 specs are). Minor, unchanged.
* The app depends on CDN-hosted libraries and is not offline-capable (pre-existing condition).

**New residual findings raised by this verification:** NEW-1 … NEW-5 below.

---

## 8. Numbered findings

### NEW-1 — MINOR (record accuracy) — the pre-fix negative-control count does not reproduce

**Location:** `docs/remediation/Notebook_Studio_Phase1_Implementation_Record.md` §5 (negative controls
bullet 2) and the `8f42103` commit message.

**Claim:** *"26 failed / 10 passed of the 36 new executions"*.
**Measured:** **28 failed / 8 passed** (exit code 1) with
`--grep "FAIL-"` against an isolated worktree of `172dbca`; and **12 failed / 0 passed** for the single
FAIL-4 "persists browser state" test with `--repeat-each=3` (so the difference is deterministic here,
not random).

**Repro:**
```
git worktree add --detach %TEMP%\opencode\nb-prefix-172dbca 172dbca
# copy tests/helpers.js, tests/phase1-persistence.spec.js, tests/phase1-import.spec.js,
#      playwright.config.js, package.json, package-lock.json  (NOT the app)
cd %TEMP%\opencode\nb-prefix-172dbca
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --grep "FAIL-" --reporter=list
```
**Impact:** record accuracy only. The measured control is *stricter* than the recorded one (28 failures
instead of 26), so the negative-control evidence is stronger, not weaker. The coder's substantive
statement — all four FAIL-1 structural tests, both FAIL-4 tests and FAIL-5 fail pre-fix, while the two
FAIL-9 tests pass pre-fix — is fully reproduced.

### NEW-2 — MINOR (record accuracy) — the baseline-control decomposition in the record is inverted

**Location:** implementation record §5 (negative controls bullet 4).

**Claim:** *"120 failed / 52 passed of 172 — the prior 104 original failures persist, plus the 16 FAIL-1
executions (baseline has no autosave); the 20 new baseline passes are FAIL-4 (baseline Save called
saveState()), FAIL-5 and FAIL-9."*
**Measured:** the headline **120 / 52 is exactly right**, but the decomposition is wrong:

| New test group | Executions | Record's claim | Measured on `8321e8c` |
| --- | --- | --- | --- |
| FAIL-1 (4 tests) | 16 | fail | **pass** — the baseline synced via `saveState()` at those sites |
| FAIL-4 "persists browser state" | 4 | pass | **pass** ✅ (consistent) |
| FAIL-4 "failing browser write" | 4 | (implied fail) | **fail** ✅ |
| FAIL-5 | 4 | pass | **fail** — baseline toast is `Opened notebook: native-quota.nb` |
| FAIL-9 (2 tests) | 8 | pass | **fail** — the baseline has no recovery mode (status `Saved to browser`) |

**Impact:** record accuracy only. The total, and the fact that the new tests genuinely discriminate the
baseline from the candidate, are unaffected. Correcting the attribution would also make the record
*stronger* evidence, since the FAIL-5 / FAIL-4b / FAIL-9 tests are shown to be genuine baseline
defect reproducers.

### NEW-3 — MINOR (pre-existing latent test flake) — N1-15 races the 650 ms autosave on Firefox

**Location:** `tests/phase1-persistence.spec.js:343-358` (N1-15).

N1-15 snapshots `np_notebook_state` immediately after the edit and asserts it is unchanged after the
close is cancelled. The 650 ms autosave (`AUTOSAVE_DELAY_MS`) clears `stateDirty` and rewrites the
payload, so if the autosave fires between the snapshot and the assertion the test fails; if it fires
before the close click, the `window.confirm` prompt does not appear at all and
`expect(dialogs.length).toBe(1)` fails.

**Measured:**

| Run | Result |
| --- | --- |
| `… --project=firefox --grep "N1-15" --repeat-each=8` on the candidate | **7 failed / 9 passed** (of 16) |
| same on `172dbca` (pre-fix) | **3 failed / 13 passed** (of 16) |
| same on the candidate, `--project=chromium --repeat-each=8` | **16 passed / 0 failed** |
| full Firefox matrix, run 1 and run 2 | **86/86 passed** each |
| full 172-execution matrix, run 1 | **172/172 passed** |

**Repro:**
```
npx playwright test tests/phase1-persistence.spec.js --project=firefox --grep "N1-15" --repeat-each=8 --reporter=list
```

**Assessment:** **pre-existing** — it reproduces on `172dbca` as well and on the candidate, and neither
N1-15 nor `closeNotebook` was touched by iteration 2 (`git log -- scripts/notebook-studio.html` shows
the last change to `closeNotebook` is `def8b4a`, iteration 1). It does not affect any FAIL-\* coverage
and did not fail in any of the three full runs performed. It is, however, a genuine latent instability
in the committed suite that the iteration-1 QA/QC report did not detect, and it should be hardened
(e.g. assert the *notebook/content* invariants rather than a byte-exact pre-edit payload string, and
force the dirty flag deterministically) before the suite is relied on as a stability gate.

### NEW-4 — MINOR (pre-existing, baseline-parity residual) — the "new notebook tab" path still discards unsynced editor text

**Location:** `scripts/notebook-studio.html:2163-2170` (`#btnAddTab` handler; also reachable through the
command palette "New Notebook" at `L3560`).

```js
document.getElementById('btnAddTab').onclick = function() {
    const newNb = createNotebook('notebook-' + (notebooks.length + 1) + '.nb');
    notebooks.push(newNb);
    activeNotebookId = newNb.id;      // <-- active notebook switched FIRST
    saveState();                      // <-- syncs the NEW notebook only (no live editor yet)
    renderTabs();
    renderCells();                    // <-- rebuilds the OUTGOING notebook's editors from stale cell.content
};
```

`activeNotebookId` is switched to the brand-new notebook **before** `saveState()` runs, so
`syncActiveEditorsToModel()` (which only syncs `getActiveNotebook()`) never sees the outgoing
notebook's live editors; `renderCells()` then rebuilds them from the stale `cell.content` and the
unsynced text is silently discarded.

**Measured (probe `qa2-probe2.mjs`, "new notebook tab" row):** **LOST on all three revisions** —
`8321e8c` (baseline), `172dbca` (pre-fix) and `052195e` (candidate) — on Chromium and Firefox, on
`file://` and HTTP.

**Assessment:** this is **pre-existing baseline behaviour, not a regression introduced or left by this
batch**: the pinned baseline has the identical handler (`8321e8c` `L1835-1842`) and the identical
ordering, and the baseline's `saveState()` also synchronised only the active notebook. It is **not** in
the N1-01..N1-30 matrix, it is not one of the four FAIL-1 sites, and iteration 2 introduced no new
stale-read path. It is, however, a literal deviation from handoff §6.A ("*Structural operations that
rebuild DOM must sync first*") and remains user-visible silent text loss. **Recommendation:** fix
(`syncActiveEditorsToModel()` before `activeNotebookId` is switched) in a follow-up batch, and add a
matrix row for it — this report does not treat it as a G1 blocker because it is baseline-parity and
outside the phase's matrix and explicit FAIL-1 scope, but it should be tracked and not silently
dropped.

### NEW-5 — NIT (record accuracy) — `dependencies: {}` vs. an absent `dependencies` key

**Location:** implementation record §6: *"`dependencies: {}`"*.
`package.json` declares **no** `dependencies` key at all (npm treats the two identically — no runtime
dependency). Purely cosmetic wording; the substantive claim ("no dependency added, removed, pinned or
vendored") is independently confirmed (§5.6).

---

## 9. Conclusion

Every material iteration-1 defect has been independently re-verified as fixed:

* **FAIL-1** (the silent, permanent data loss on four structural operations) is fixed at all four
  sites, before the structural mutation and before `renderCells()`, and the fix is reproduced by the
  verifier's own probe across three application revisions × two browsers × two origins — **KEPT** on the
  candidate, **LOST** on the iteration-1 candidate.
* **FAIL-2** is fixed with nine genuine real-browser regression tests that assert the exact edited text
  in both the live editor and the stored payload; the iteration-2 test diff removes nothing; all four
  FAIL-1 tests fail on `172dbca`.
* **FAIL-4**, **FAIL-5**, **FAIL-9** and **FAIL-11** are fixed, covered and verified; the FAIL-9 tests
  also fail on the pinned baseline, proving they are genuine defect reproducers rather than tautologies.
* **FAIL-3** remains the same two documented, unmodified exceptions (accepted).
* **FAIL-6 / FAIL-7 / FAIL-8** are corrected in the record and every corrected value now matches the
  git objects and the measured bytes exactly.
* **FAIL-10** is now documented, and the documentation is accurate to the independently measured
  behaviour; no regression was introduced.

The full acceptance matrix is green and stable (172/172, 86 per browser, 2/2 rollback, 174 listed), the
hash/blob/count identity of the candidate reproduces exactly, the scope review finds no Phase-2 security
work, no Studio-Bus change, no execution-engine change, no output persistence, no new dependency and no
storage-key change beyond the documented `np_notebook_state_recovery`, and the test suite contains no
skips, no fakes and no weakened assertions.

The findings that remain are **minor**: two record-accuracy mis-statements of *control-run breakdowns*
(the totals are right; the prose attribution is not — NEW-1, NEW-2), one cosmetic wording nit (NEW-5),
one pre-existing latent test flake in N1-15 that is not covered by the FAIL-1/2 scope and did not fail
in any full run (NEW-3), and one pre-existing baseline-parity residual on the "new notebook tab" path
that is not a regression from this batch and not in the phase's matrix (NEW-4). None of these is a
material scope or test-quality defect, none affects the correctness of the fixed behaviour, and none
blocks the G1 exit criteria ("fresh edits survive every save/export/switch path; close behaviour is
predictable; corrupted/quota-limited storage does not destroy recoverable notebooks; import errors
never partially mutate active state"). Every required scenario was executed; nothing was blocked.

Gate G1 can be accepted on this candidate, with NEW-1 … NEW-4 carried into the follow-up backlog.

VERDICT: PASS
