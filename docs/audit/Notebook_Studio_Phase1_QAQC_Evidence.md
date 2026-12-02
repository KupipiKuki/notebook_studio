# Notebook Studio — Phase 1 QA/QC evidence (independent verification)

Prepared December 1, 2026.
Verifier role: **independent QA/QC verifier** for Notebook Studio Phase 1, iteration 1.
The verifier did not author the candidate code, tests, fixtures, config, or CI.
The verifier did not modify application code, tests, fixtures, configs, or CI. The only file
written by the verifier is this report.

| Item | Value |
| --- | --- |
| Candidate commit (HEAD) | `172dbca8cb732c619ae3f904780d41ec45a6ac7e` |
| Candidate branch | `wp/phase1` |
| Candidate commit chain | `8c41f89` → `d425061` (pinned handoff/plan/scaffold) → `def8b4a` (app) → `c6c81fa` (tests) → `ac083f5` (CI) → `172dbca` (record) |
| Baseline commit | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Baseline application blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` (independently re-derived from `git cat-file`) |
| Baseline application SHA-256 (LF / CRLF) | `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944` / `7e50e310d274064ccc68a8401013251b4f4a88114da32e98293d245fc5c0b06c` |
| Application under test | `scripts/notebook-studio.html` (single-file distribution preserved) |
| Date of verification | 2026-12-01 |
| Environment | Windows (PowerShell), Node v24.20.0, npm 11.19.0, Playwright 1.65.1 (bundled Chromium 159 + Firefox 159; system Chrome/Edge channels available) |
| Verifier tooling | Playwright 1.65.1 directly + independent Node probe scripts written outside the repository |
| Working tree at start | `git status --short` → **empty (clean)** |
| Working tree at end | `git status --short` → **empty (clean)** except this report (untracked `docs/audit/` file) |

---

## 1. Frozen-candidate divergence check

```
git status --short                 -> (no output)          clean
git rev-parse HEAD                 -> 172dbca8cb732c619ae3f904780d41ec45a6ac7e
git rev-parse --abbrev-ref HEAD    -> wp/phase1
git log --oneline -8                -> 172dbca, ac083f5, c6c81fa, def8b4a, 8c41f89, d425061, 8321e8c
```

**No divergence.** HEAD is the expected candidate commit; the working tree was clean before the
verification and no reset/clean/stash was performed at any point. `git stash list` is empty.
The acceptance sources (`docs/Notebook_Studio_Phase1_Coder_Handoff.md`,
`notebook_studio_remediation_plan.md`) were introduced by the pre-implementation commit
`d425061` and were **not modified** by any implementation commit
(`git log --oneline -- notebook_studio_remediation_plan.md` → `d425061` only), satisfying the
handoff's "do not modify `notebook_studio_remediation_plan.md`" constraint.

---

## 2. Independent command runs

All runs executed from `C:\Git\notebook_studio` on the frozen candidate. `PLAYWRIGHT_HTML_OPEN=never`
was set only to stop the HTML reporter from opening a server window; it does not alter test
behaviour. Exit codes are the raw process exit codes.

### 2.1 Required acceptance matrix

```
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 136 passed / 0 failed / 0 skipped / 0 flaky (1.2 m).**

| Suite | Origin | Chromium | Firefox |
| --- | --- | --- | --- |
| `tests/phase1-persistence.spec.js` | `file://` | 23 / 23 passed | 23 / 23 passed |
| `tests/phase1-persistence.spec.js` | `http://127.0.0.1` | 23 / 23 passed | 23 / 23 passed |
| `tests/phase1-import.spec.js` | `file://` | 11 / 11 passed | 11 / 11 passed |
| `tests/phase1-import.spec.js` | `http://127.0.0.1` | 11 / 11 passed | 11 / 11 passed |
| **Total** | both | **68 / 68** | **68 / 68** |

The coder's headline claim (136/136 across both origins and both browsers) is **independently
reproduced**.

### 2.2 Rollback compatibility

```
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 2 passed / 0 failed** (1 Chromium, 1 Firefox).

### 2.3 Test inventory

```
npx playwright test --list
```
**Exit code 0 — `Total: 138 tests in 3 files`** (136 in the two Phase 1 specs + 2 in the rollback spec).

### 2.4 Inline-script syntax validation

Project's documented method:

```
node tests/check-inline-syntax.mjs
```
**Exit code 0 — `inline script 1: OK (95980 chars)`**

Self-check of the checker: `node --check tests/check-inline-syntax.mjs` → **exit 0**.

Independent cross-check using the canonical `node --check` on the extracted inline block
(the project's own check uses `new Function`, which is a parse check but not `node --check`):

```
node %TEMP%\opencode\nodecheck-extract.mjs
```
**Exit code 0 — `inline script 1: node --check OK (95980 chars)`, 1 block found, 0 failures.**

A syntax check alone is not treated as behavioural evidence anywhere in this report.

### 2.5 Diff hygiene

```
git diff --check 8321e8c..HEAD
```
**Exit code 2** — trailing-whitespace warnings only, in two files:

* `notebook_studio_remediation_plan.md:3-10` (pinned planning artifact, authored pre-implementation)
* `tests/fixtures/rollback-baseline.html:1277` (byte-faithful copy of the baseline app)

**No whitespace findings in `scripts/notebook-studio.html` or in any spec file.** See FAIL-3.

### 2.6 Flake check

Every required command passed on its first execution with zero retries and zero skips, so no
flakiness was observed. A serialized confirmation run (`--workers=1`) and the optional
supplementary channel run were additionally executed — see §2.7 and §2.8.

### 2.7 Supplementary / extra runs (not counted toward the acceptance matrix)

```
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --workers=1 --reporter=list
```
**Exit code 0 — 136 passed / 0 failed** (5.9 m, serialized, single worker).

```
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --config=playwright.supplementary.config.js --reporter=list
```
**Exit code 0 — 136 passed / 0 failed** (1.2 m; system Chrome 68/68, system Edge 68/68).
Reported separately; **not** counted as CI-covered evidence.

### 2.8 Independent behavioural probes (outside the repository)

Four probe scripts were written outside the repository and executed with the `playwright` package
directly against both the candidate app and the pristine baseline app:

| Probe | Purpose | Result |
| --- | --- | --- |
| `probe-structural.mjs` | does a DOM rebuild preserve unsynced editor text? (candidate vs baseline) | **REGRESSION FOUND** |
| `probe-structural2.mjs` | scope + permanence of the loss, Chromium **and** Firefox, 7 scenarios | **REGRESSION CONFIRMED on 4 paths** |
| `probe-recovery.mjs` | required behaviours with no automated coverage (unsupported schema, recovery-key denial, output persistence, key inventory, close-last guard, declared `.json` behaviour change) | all correct |
| `probe-close.mjs` | `closeNotebook` dirty-prompt semantics around the autosave window | see FAIL-10 |

---

## 3. Hash / blob verification

| Item | Coder claim | Independently measured | Result |
| --- | --- | --- | --- |
| Git blob of the app | `6e83f5a0cdf4309a70c3737e0b0cf5cde79d307f` | `git hash-object scripts/notebook-studio.html` → `6e83f5a0cdf4309a70c3737e0b0cf5cde79d307f`; `git rev-parse HEAD:scripts/notebook-studio.html` → identical | **MATCH** |
| Working-tree SHA-256 (CRLF) | `89f8f77783c2d16e646ceab41934fd8a172833d2c2ad73573922cf82060d39cf` | `89f8f77783c2d16e646ceab41934fd8a172833d2c2ad73573922cf82060d39cf` (138,190 bytes) | **MATCH** |
| LF-normalized SHA-256 | `ce04424f09b09fa7787392714cb3a0396f2b06ca0527dfe8a7c57e847a55a902` | `ce04424f09b09fa7787392714cb3a0396f2b06ca0527dfe8a7c57e847a55a902` (134,471 bytes) | **MATCH** |
| Baseline blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` | `git rev-parse 8321e8c:scripts/notebook-studio.html` → `d0dddc013c760e3047907d3c7948cede9be85a5a` | **MATCH** |
| Baseline LF SHA-256 | `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944` | `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944` (111,401 bytes) | **MATCH** |
| Baseline CRLF SHA-256 | `7e50e310d274064ccc68a8401013251b4f4a88114da32e98293d245fc5c0b06c` | `7e50e310d274064ccc68a8401013251b4f4a88114da32e98293d245fc5c0b06c` (114,612 bytes) | **MATCH** |
| Rollback fixture == pristine baseline | "SHA-256 of the fixture equals the baseline LF hash" | `tests/fixtures/rollback-baseline.html` = 111,401 bytes, SHA-256 `259c0a7e…`, byte-identical to `git cat-file blob 8321e8c:scripts/notebook-studio.html` | **MATCH** |
| CRLF line count | "3,718 CRLF lines" | 3,719 CRLF sequences (138,190 − 134,471 = 3,719) | **MISMATCH (cosmetic, FAIL-8)** |

All hash claims material to candidate identity reproduce exactly. The candidate tree is the frozen
candidate the coder described.

---

## 4. Scope and compatibility review

`git diff --stat 8321e8c..HEAD` — 18 files, 6,179 insertions, 120 deletions:

| Path | Nature | In scope? |
| --- | --- | --- |
| `scripts/notebook-studio.html` | the single-file application | yes |
| `tests/helpers.js`, `tests/phase1-persistence.spec.js`, `tests/phase1-import.spec.js`, `tests/phase1-rollback.spec.js`, `tests/check-inline-syntax.mjs` | test harness outside the app | yes |
| `tests/fixtures/rollback-baseline.html` | byte-faithful baseline fixture outside the app | yes |
| `playwright.config.js`, `playwright.supplementary.config.js` | test config outside the app | yes |
| `.github/workflows/playwright.yml` | CI | yes |
| `package.json`, `package-lock.json`, `.gitignore` | harness plumbing | yes (see FAIL-6) |
| `docs/…`, `notebook_studio_remediation_plan.md` | docs | yes |

**The application change is confined to `scripts/notebook-studio.html`.** Diff hunks in the app
touch only: the status bar (`L1358`), the persistence block (`L1647-1830`), `setSaveStatus`
(`L1761`), `switchNotebook` (`L1812`), `closeNotebook` (`L1823`), the CodeMirror `change` handler
(`L1933`), the language-select handler (`L1958`), `clear-output` (`L1976`), `addCellBelow`
(`L2033`), `moveCell` (`L2056`), `deleteCell` (`L2068`), the quick-add handler (`L2079`), the
duplicated Save/Open button bindings (`L2469`), the file input (`L2487`), `exportHtml`
(`L2535`), `exportIpynb` (`L2554`), `exportJson` (`L2576`), the native disk I/O + import block
(`L2883-2977`), the transfer receive handler (`L3036`), the command palette list (`L3064`), and
bootstrap (`L3198-3206`). There are **no hunks** in the CSS, the execution engine
(`runCell`/`executePython`/`executeJavaScript`/`executeSql`), the Studio Bus protocol, or the
Markdown renderer.

### 4.1 Storage keys — PASS

| Key | Status | Evidence |
| --- | --- | --- |
| `np_notebook_state` | unchanged (now via the `STATE_KEY` constant) | `scripts/notebook-studio.html:1653`; probe key inventory |
| `np_theme` | unchanged | `L1555`, `L3676` |
| `np_layout_width` | unchanged | `L3137`, `L3163` |
| `gemini_studio_transfer_queue_v1` | unchanged | `L3465`, `L3480` |
| `gemini_studio_bus` (BroadcastChannel) | unchanged | `L3464` |
| `np_notebook_state_recovery` | **added — the single documented recovery key** | `L1654` |

Probe key inventory after a full session (edit + layout toggle): `["np_layout_width",
"np_notebook_state"]` plus `np_theme` when the theme is toggled. No other key is created, no key
is renamed, and no key is cleared. The committed N1-30 smoke test asserts the same set.

### 4.2 Transfer contract — PASS

`sendToStudio` (`L3484-3500`) is byte-unchanged: message shape `{ id, targetApp, title, language,
content, timestamp }`, inbound target app `notebook` (`STUDIO_APP`, `L3466`), queue cap 10 via
`writeTransferQueue` → `list.slice(-10)` (`L3480`). The only diff line in the Studio Bus region is
`saveState()` → `recordChange()` inside `handleIncomingTransfer` (`L3516`), which does not touch the
protocol, dedupe, or acknowledgement (N10 untouched, correctly deferred to Phase 4).

### 4.3 Output persistence — PASS (still transient)

`saveState` (`L1789-1797`) serializes cells with an explicit field list
(`id, type, language, content, executionCount`) — `output`, `lastExecutionTime`, `isEditingMd` are
not written. Probe: after running a JavaScript cell, the stored payload contains **no** `"output"`
key. `executionCount` remains persisted, matching the baseline model contract (handoff §8).

### 4.4 No Phase 2 security work — PASS

Machine-compared candidate vs baseline over the whole app file:

* external URLs: 22 in both, **0 added, 0 removed** (no CDN/policy change);
* inline `on*=` event-handler attributes: 2 in both (N14/N01 untouched);
* `innerHTML` occurrences: 27 in both (saved-output sanitization and HTML-export active-content
  handling untouched, N03/N12 untouched);
* `DOMPurify.sanitize` call sites: 1 in both (sanitizer not fail-closed, N13 untouched);
* CSS host injection and the JS execution realm are not touched by any diff hunk (N02/N01).

### 4.5 No execution-engine work — PASS

No hunk in `runCell` / `executePython` / `executeJavaScript` / `executeHtml` / `executeCss` /
`executeJson` / `executeYaml` / `executeSql` (N06/N07/N18/N19 correctly deferred to Phase 3).

### 4.6 Dependencies — PASS (no new dependency)

`package.json` declares `dependencies: {}` and `devDependencies: {"@playwright/test": "^1.65.1",
"@types/node": "^26.6.6"}`. Installed `node_modules` contains only `playwright`, `playwright-core`,
`undici-types`, `@playwright/test`, `@types/node` — the Playwright harness only, which was already
present in the environment. No diff/editor library was added. The claim "no dependency added,
removed, pinned or vendored" holds; see FAIL-6 for a wording inaccuracy.

### 4.7 Single-file distribution — PASS

The released app remains `scripts/notebook-studio.html`; every test, fixture, helper, and config
lives outside it. `file://` boot is exercised by the whole matrix.

### 4.8 `schemaVersion` — PASS (additive)

`saveState` adds `schemaVersion: 1` (`L1783`). `loadState` (`L2013-2019`) only inspects
`schemaVersion` when it is **present**, so legacy payloads without it load unchanged (N1-14
asserts content and active notebook are preserved). Independently probed: a legacy payload loads
with content and active tab intact.

### 4.9 Declared behaviour change (`.nb`/`.json` without a `cells` array) — PASS, consistent

The candidate rejects a `.nb`/`.json` document with no `cells` array
(`parseNotebookDocument`, `L3354`: `'No "cells" array found — not a notebook file'`) instead of
silently converting the whole file into one JSON cell. This is **required** by handoff §7 N1-21
("Malformed JSON / missing `cells` / non-array cells → Clear error; no new tab") and is documented
in the implementation record §10. Independently probed: the toast reads
`Error opening file: No "cells" array found — not a notebook file`, the tab count stays at 1, and
`np_notebook_state` is byte-identical. Non-JSON "other text" still imports as one markdown cell
(existing behaviour retained).

---

## 5. Test-quality review

| Check | Finding |
| --- | --- |
| `.skip` / `.fixme` / `test.fail` / `test.only` / `describe.only` / `.todo` / soft assertions | **none** (`Select-String` over `tests/*.js` and `tests/*.mjs` → no matches) |
| Catch-all swallowing | one instance: `tests/helpers.js:217` — `page.waitForSelector('#commandPaletteModal', {state:'visible'}).catch(() => {})` inside the palette helper. It swallows a UI-wait timeout, not an assertion. Acceptable, noted. |
| Fake app-function mocks where a real browser path exists | **none.** Every test drives the real DOM: real CodeMirror editors with real keyboard input (`h.editCell`), real export/save buttons, real `<input type=file>` via `page.setInputFiles('#fileInput', …)`, real downloads captured through the Playwright download event and compared byte-for-byte, real command palette, real `localStorage`. |
| API-boundary doubles | four, all explicitly labelled in `tests/helpers.js` (module header + per-constant comments) and re-labelled at each use site: `SAVE_DOUBLE_SCRIPT` / `OPEN_DOUBLE_SCRIPT` (File System Access picker+writable), `QUOTA_DOUBLE_SCRIPT` (localStorage quota denial), `NO_PICKER_SCRIPT` (removes the File System Access API so the real fallback path runs). These are exactly the permitted categories (native picker / writable / quota / denial). The non-double download-fallback, real `file://` boot and real download paths are still exercised. |
| Assertions that only check mocks | **no.** Every download/picker assertion is checked against bytes or observable app state. The `__nbTest` doubles are used only to *drive* the browser boundary, never as the assertion target for file content. |
| Weakened expectations | **one material weakness** — see FAIL-2. The N1-30 smoke test asserts only **cell counts and languages** for its add/delete/move structural operations and never cell **content**, which is precisely the axis on which the candidate regresses (FAIL-1). |
| Unexpected `pageerror` / console error assertion | every test calls `h.trackErrors(page, origin)` and `mon.expectNone()` as its last assertion. The tracker collects both `pageerror` and `console` messages of type `error`. The only allowance is a `favicon` console error on the HTTP origin (environmental, labelled in `tests/helpers.js:67-69`). Verified by independent probe: zero page errors in all recovery/import/key-inventory scenarios. |
| `pathToFileURL` / no hardcoded paths | **yes** — `tests/helpers.js:19` uses `pathToFileURL(APP_PATH)`; no `C:/Git/...` literal appears in any spec. |
| Fresh contexts | **yes** — Playwright's default per-test `page` fixture; no shared context or `storageState` reuse. |
| Storage seeded once | **yes** — `tests/helpers.js:81-87` `seedStorage` uses an init script that writes **only if the key is absent** (`if (localStorage.getItem(key) === null)`), so a reload does not re-seed. Verified by the N1-08/N1-11 reload assertions passing. |
| External network dependency in CI | **none** — `tests/example.spec.js` does not exist (the stock template was untracked and is gone); no spec references `playwright.dev`. CI runs only the two Phase 1 specs. |
| CI matrix | `.github/workflows/playwright.yml` triggers on `wp/phase1` only, installs `chromium firefox` only, and runs only the two Phase 1 specs. `playwright.config.js` projects = chromium + firefox (WebKit removed). Correct per handoff §9. |

---

## 6. Behaviour-by-behaviour findings (handoff §6 A–G)

### A. One editor-to-model synchronization path — **FAIL**

`syncActiveEditorsToModel()` (`L1731-1740`) exists and is the single sync routine; `saveState`
calls it first (`L1781`). All four exports, `downloadNotebookBackup`, `saveNotebookNativeOrFallback`,
`switchNotebook`, `closeNotebook` and `applyImportedNotebooks` call it before consuming
`cell.content`.

**However**, the handoff requires: *"Structural operations that rebuild DOM must sync first."*
Three structural operations that call `renderCells()` (which clears `cellInstances` at `L2178` and
rebuilds every CodeMirror editor from `cell.content` at `L2238`) **do not sync first**:

* `addCellBelow` — `recordChange()` at `L2364`, `renderCells()` at `L2365`;
* `deleteCell` — `recordChange()` at `L2399`, `renderCells()` at `L2400`;
* the toolbar quick-add handler — `recordChange()` at `L2410`, `renderCells()` at `L2411`.

`recordChange()` (`L1746-1751`) marks dirty and schedules the autosave but performs **no** sync.
In the baseline these same sites called `saveState()`, which synced before the rebuild.
`moveCell` (`L2380-2383`) does sync first and therefore does **not** regress — which is why the
defect is invisible to the existing suite.

**Measured impact (candidate vs pristine baseline, both browsers):** see FAIL-1.

### B. Honest persistence, autosave, failure handling — **PASS**

`saveState()` returns `true`/`false` (`L1804`/`L1810`); on failure it keeps `stateDirty = true`,
keeps the status at `Unsaved changes`, logs an actionable error
(`'Browser save failed: … — use Save/Export to keep your work'`) and toasts
`'Browser save failed (…) — your edits are kept; use Save/Export to keep them'`; the previous
stored payload is untouched (N1-10 asserts `np_notebook_state` byte-identical to the seed). No
unhandled rejection (zero `pageerror`s in the quota scenario). Debounced autosave = 650 ms
(inside the required 500–800 ms window) triggered from `recordChange`; synchronous
`flushAutosave` on `pagehide` and `beforeunload` (`L3691-3692`). Status texts are the unchanged
`Unsaved changes` / `Saved to browser` plus the new `Recovery mode — storage not written`. No disk
claim is made for a browser save or a download initiation ("Saved directly to disk" appears only
after a successful native `writable.close()`).

### C. Corrupt-storage recovery mode — **PASS**

Verified by N1-11/N1-12/N1-13 plus independent probes for the two paths the committed suite does
not cover:

* **Unsupported future schema** (handoff §6.C explicitly requires this trigger) — probed with
  `schemaVersion: 2`: status `Recovery mode — storage not written`, reason `unsupported_schema`,
  `np_notebook_state` byte-identical to the seed, recovery envelope `raw` byte-identical, and a
  reload re-enters recovery with the raw still intact. **Correct, but NOT covered by the committed
  suite** (FAIL-9).
* **Recovery key cannot be written** (quota/denied on `np_notebook_state_recovery`) — probed: the
  key is not stored, `np_notebook_state` is unchanged, the toast honestly says
  *"stored data unreadable AND backup could not be written — download the backup from the command
  palette (F1)"*, and the in-memory raw is still downloadable **byte-exactly** (`"{corrupt-json"`).
  No false preservation claim. **Correct, but NOT covered by the committed suite** (FAIL-9).
* Corrupt JSON (N1-11): raw preserved exactly, `np_notebook_state` never written, reload re-enters
  recovery. **PASS.**
* Recovery backup download = the exact original raw bytes; discard requires an explicit
  `window.confirm` and then resumes normal saving and clears the recovery key (N1-12). **PASS.**
* Partially valid payload (N1-13): valid notebooks load, invalid notebook and cell dropped, raw
  preserved under the recovery key with reason `repaired`, a repair error is logged, and normal
  saving continues (no full recovery mode). **PASS.**
* Autisave is blocked in recovery mode (`scheduleAutosave` `L1754`, `saveState` `L1779`,
  `flushAutosave` `L1768`). **PASS.**

### D. Close and switch behaviour (N04) — **PASS**

`closeNotebook` (`L2135-2172`) syncs the active notebook first (`L2145`), then confirms **only**
when the active notebook is dirty; cancel returns before any mutation, leaving the notebook,
its content, the active selection and the stored payload untouched (N1-15 asserts the storage
string is identical before/after). Accept removes the notebook, leaves the other notebook intact
and persists the result (N1-16). Closing an inactive notebook does not prompt and does not disturb
the active notebook's edits (N1-17). The "cannot close the last notebook" guard is preserved —
independently probed: 1 tab remains, toast `Cannot close the last notebook`.
`switchNotebook` (`L2125-2133`) persists the outgoing notebook before replacing the DOM, and
both tabs' edits survive a reload (N1-18). See FAIL-10 for a documented-semantics observation.

### E. Import validation and atomicity (N08) — **PASS**

One shared `parseNotebookDocument(fileName, text)` (`L3261`) is used by **both** the hidden file
input (`L2807`) and the native-open path (`L3191`); the duplicated baseline transformation logic
is gone. Limits are enforced before any mutation: `MAX_IMPORT_CHARS = 5,242,880` and a NUL-byte
binary check on the raw text, `MAX_IMPORT_CELLS = 5000` after parse but before any state change.
Normalization is applied per the documented mapping (unique non-empty ids, `code|markdown` type,
canonical language set with the documented aliases, string content, numeric-or-null
`executionCount`, transient `output`/`lastExecutionTime`/`isEditingMd` dropped). Failures are
atomic: N1-21/N1-22/N1-23/N1-26b assert the tab count, active tab, cell content **and the exact
`np_notebook_state` string** are unchanged after a rejected import, and the reason names the
failing cell index. Imported `execution_count` is preserved as the prompt (`[3]`, N1-20) and the
running counter is raised above the maximum imported value (`L3226`), so new runs cannot be
mislabeled backward. Imported code is never executed or reinterpreted beyond the documented
normalization.

### F. Export/save snapshot (N05) — **PASS**

`exportHtml`, `exportIpynb`, `exportJson`, `exportMarkdown`, `downloadNotebookBackup`,
`saveNotebookNativeOrFallback` and the toolbar Save all synchronize before serializing, and each
serializes exactly once. The snapshot and filename captured in `saveNotebookNativeOrFallback`
(`L3382`, `L3381`) are the same bytes used by the native write and by the download fallback
(`L3395`, `L3408`, `L3419`, `L3434`). Export formats and field semantics are otherwise unchanged;
no Markdown fence adaptation was added (Phase 4 preserved); HTML export still embeds in-memory
outputs (explicitly allowed by handoff §F).

### G. Native save races (D001) — **PASS**

Everything needed is captured **before** the first `await`: notebook reference, `notebookId`,
suggested filename, serialized snapshot and `editSerial` (`L3377-3383`). After the await the
handle is bound to `notebookId` (`L3423`), the rename applies only if the captured notebook still
exists (`L3424-3425`), and `activeNotebookId` is never read to infer the pending save's target.
A tab switch during the pending write cannot contaminate the snapshot (N1-27: the written bytes
contain alpha's content and not beta's, the renamed notebook is the captured one, the new active
notebook is untouched, and a later Ctrl+S reuses the handle without a second picker). Edits made
during a pending write stay honest (N1-28: disk holds the older snapshot, the browser holds the
newer text, the toast says *"newer edits remain in browser only"*). Picker `AbortError` is silent
— no download, no success toast, no state change (N1-29a). A write failure after a tab switch
falls back to a download of the **captured** snapshot and filename (N1-29b), and the failed save
does not rename the notebook.

---

## 7. N1-01..N1-30 matrix coverage

Every row of the handoff §7 matrix has a real-browser test that passes on the frozen candidate in
Chromium **and** Firefox, on `file://` **and** loopback HTTP where the scenario is origin-valid.

| ID | Test | Origin | Verdict |
| --- | --- | --- | --- |
| N1-01 | Export JSON contains the live edited text | file + http | PASS |
| N1-02 | Export Markdown contains the live edited text inside the fence | file + http | PASS |
| N1-03 | Export HTML escapes and contains the live edited text | file + http | PASS |
| N1-04 | Export Jupyter joins source to the live edited text | file + http | PASS |
| N1-05 | toolbar Save fallback writes the edited `.nb` with the same name | file + http | PASS |
| N1-06 | exports are per-notebook, no cross-tab contamination | file + http | PASS |
| N1-07 | repeated exports are byte-identical | file + http | PASS |
| N1-08 | autosave persists edits past the debounce and survives reload | file + http | PASS |
| N1-09 | `pagehide` flush persists edits made right before reload | file + http | PASS |
| N1-10 | quota failure keeps dirty status, payload and export path intact | file + http | PASS |
| N1-11 | corrupt state enters recovery, preserves raw, survives reload | file + http | PASS |
| N1-12 | recovery backup download = raw; discard clears and resumes saving | file + http | PASS |
| N1-13 | partially invalid state repairs, preserves raw, keeps saving | file + http | PASS |
| N1-14 | legacy payload without `schemaVersion` loads unchanged | file + http | PASS |
| N1-15 | close dirty active notebook — cancel keeps everything | file + http | PASS |
| N1-16 | close dirty active notebook — accept removes it and persists | file + http | PASS |
| N1-17 | close inactive notebook — no prompt, active edits retained | file + http | PASS |
| N1-18 | edits in both tabs persist across switching and reload | file + http | PASS |
| N1-19 | valid `.nb` single notebook imports normalized and becomes active | file + http | PASS |
| N1-20 | `.ipynb` imports `source` string and `source` array with correct types | file + http | PASS |
| N1-21 | malformed JSON / missing `cells` / non-array cells reject atomically | file + http | PASS |
| N1-22 | non-object cell / non-string content reject atomically with index | file + http | PASS |
| N1-23 | oversized and over-cell-count inputs rejected before mutation | file + http | PASS |
| N1-24 | duplicate/missing ids and unknown language/type normalized and run | file + http | PASS |
| N1-25 | UTF-8 BOM-prefixed `.nb` imports successfully | file + http | PASS |
| N1-26 | state-shaped workspace JSON imports all valid notebooks as tabs | file + http | PASS |
| N1-26b | state-shaped import with no valid notebooks rejects atomically (extra) | file + http | PASS |
| N1-27 | Save As pending → switch tab → finish: handle binds to the original notebook | file + http | PASS |
| N1-28 | edit during pending write — browser status stays honest | file + http | PASS |
| N1-29a | picker `AbortError` — silent cancel, no download, no state change | file + http | PASS |
| N1-29b | write failure after tab switch — fallback uses the captured snapshot | file + http | PASS |
| N1-30 | regression smoke: run/render/structure/palette/theme/transfer | file + http | PASS **but see FAIL-2** |

Extra coverage beyond the matrix: `N08 native-open path uses the shared parser and imports`
(labeled open-picker double) and `N08 import while the active notebook has unsaved edits keeps
those edits`.

---

## 8. Baseline negative control — independently reproduced

The control was reproduced from scratch in an isolated temporary worktree; the candidate tree was
not disturbed (it was verified clean before and after).

```
git worktree add --detach %TEMP%\opencode\nb-baseline-qa 8321e8c
# copy only the candidate specs/config into the worktree; node_modules junctioned
cd %TEMP%\opencode\nb-baseline-qa
npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --reporter=list
```

**Exit code 1 — 104 failed / 32 passed of 136.**

The worktree's app file was independently confirmed to be the pristine baseline
(114,612 bytes, SHA-256 `7e50e310d274064ccc68a8401013251b4f4a88114da32e98293d245fc5c0b06c`).

This **exactly matches** the coder's claim of "104 failed / 32 passed of 136". The failing set
covers every targeted defect class: stale exports (N1-01..N1-04, N1-06), no autosave
(N1-08), no `pagehide` flush (N1-09), no honest quota handling (N1-10), no recovery mode
(N1-11/N1-12), no repair (N1-13), no close confirmation (N1-15/N1-16), cross-tab loss
(N1-18), import validation and atomicity (N1-20..N1-24, N1-26, N1-26b), and the native-save
races (N1-27..N1-29b). The worktree was removed after the run.

---

## 9. Risks, residual limitations, and coder claims not independently reproduced

**Coder claims independently reproduced:** the 136/136 matrix result; the 104/32 baseline negative
control; all three application hashes and the blob; the baseline hash and blob; the
rollback-fixture identity; the inline-script syntax check output; the Chrome/Edge supplementary
result; the storage-key set; the absence of new dependencies; the absence of output persistence;
the `.nb`/`.json`-without-`cells` behaviour change.

**Coder claims NOT independently reproduced / not confirmed as stated:**

1. Implementation record §5 per-suite breakdown — the record states
   `phase1-persistence.spec.js` = 24 tests × 2 origins = 48/48 and `phase1-import.spec.js` =
   10 × 2 = 20/20. The committed specs actually contain **23** and **11** `test()` blocks, i.e.
   46 and 22 executions. The totals (136; 68/68 per browser) are correct. (FAIL-7)
2. Implementation record §6 wording on `package.json` — the file is **new** in the range, not a
   `"type"` tweak. (FAIL-6)
3. Implementation record §1 CRLF line count — 3,719, not 3,718. (FAIL-8)
4. Implementation record §9 "Real OS File System Access picker (no API double) — Not run in
   automation" is an honest and correct statement of a residual limitation. It is **not**
   independently verifiable in this environment and is carried forward as **NOT VERIFIED**.
5. Real Pyodide/Python execution and the SQL engine were not exercised (the coder states this
   honestly). Not independently verified; out of Phase 1 scope.
6. WebKit was not run (WebKit is not installed). Out of the Phase 1 matrix per handoff §9.
7. The GitHub Actions workflow was not executed. It was reviewed statically: it triggers on
   `wp/phase1` only, installs `chromium firefox` only, and runs only the two Phase 1 specs
   (`npx playwright install --with-deps chromium firefox` → correct). It has never been executed
   on `ubuntu-latest`; the local verification was Windows-only. **NOT VERIFIED.**
8. `tests/phase1-rollback.spec.js` is **not** run by the CI workflow (only the two Phase 1
   specs are). The rollback guarantee is therefore not CI-covered — a minor coverage gap relative
   to handoff §9's "run only the Phase 1 specs", which the rollback spec arguably is.

**Residual limitations carried forward:**

* The real OS file picker cannot be driven by automation; all picker/write scenarios use labelled
  API-boundary doubles. Browser-specific picker behaviour is unverified by automation.
* The baseline `8321e8c` app is loaded from the committed fixture over loopback HTTP in the
  rollback test; the fixture was independently verified byte-identical to the baseline blob.
* The candidate app depends on CDN-hosted CodeMirror / js-yaml / marked / DOMPurify / fonts; all
  were reachable during every run, but the app is not offline-capable (pre-existing condition).
* `closeNotebook` confirmation semantics: the prompt appears only while `stateDirty` is true, and
  the 650 ms autosave clears that flag. Measured: closing immediately after an edit prompts
  (1 dialog, notebook retained on cancel); closing 1,200 ms later does **not** prompt and the
  notebook is removed along with its text. This is a defensible reading of handoff §D ("unsaved
  changes" = not yet in browser storage) but it is an undocumented semantic choice (FAIL-10).
* The plain toolbar-Save / Ctrl+S **download** path (`L3432-3435`) no longer calls `saveState()`,
  so a manual Save no longer immediately writes `np_notebook_state` as the baseline did. The
  650 ms autosave covers the gap, so there is no loss, but it is an undocumented behaviour delta
  (FAIL-4).
* The transfer-receive path shares the FAIL-1 pattern (FAIL-11) but could not be reproduced
  end-to-end by the verifier's synthetic storage event; it is reported as a code-inspection
  finding only.

---

## 10. Numbered failures

### FAIL-1 — MATERIAL — Structural DOM rebuild discards unsynced live editor text (data loss)

**Location:** `scripts/notebook-studio.html:2364-2365` (`addCellBelow`),
`scripts/notebook-studio.html:2399-2400` (`deleteCell`),
`scripts/notebook-studio.html:2410-2411` (toolbar quick-add handler);
same pattern at `scripts/notebook-studio.html:3516-3517` (`handleIncomingTransfer`, code inspection only).
Contrast `scripts/notebook-studio.html:2380-2383` (`moveCell`), which syncs first and does not regress.

**Mechanism.** The candidate replaced the baseline's `saveState()` call at these structural sites
with `recordChange()` (`L1746-1751`), which marks the workspace dirty and schedules the autosave
but performs **no** editor→model synchronization. `renderCells()` (`L2175`) clears `cellInstances`
(`L2178`) and rebuilds every CodeMirror editor from `cell.content` (`L2238`). Any live editor
holding text newer than `cell.content` is therefore silently discarded, and the pending autosave
then persists the reverted content. This directly violates handoff §6.A
("*Structural operations that rebuild DOM must sync first*") and handoff §8 ("*Preserve … every
existing feature*"), and it breaks the G1 exit criterion "no severe unexplained regression".

**Reproduction** (independent probe; `scripts/notebook-studio.html` = candidate,
`.../nb-baseline-qa/scripts/notebook-studio.html` = pristine `8321e8c`):

```
node %TEMP%\opencode\probe-structural2.mjs
```
The probe seeds `np_notebook_state` with one notebook whose cell 0 contains `AAA`, types
`TYPED-XYZ` into cell 0 with real keyboard input, performs one structural action, then waits
1,600 ms (longer than the 650 ms autosave) and re-reads the editor value and `np_notebook_state`.

| Scenario | Chromium candidate | Chromium baseline | Firefox candidate | Firefox baseline |
| --- | --- | --- | --- | --- |
| add cell below (between-cell adder “+ Python”) | **LOST** (`"AAA"`, not stored) | kept | **LOST** | kept |
| delete another cell | **LOST** (`"AAA"`, not stored) | kept | **LOST** | kept |
| toolbar quick-add “🐍 Python” | **LOST** (`"AAA"`, not stored) | kept | **LOST** | kept |
| command palette “Add JavaScript Cell” | **LOST** (`"AAA"`, not stored) | kept | **LOST** | kept |
| *control:* move cell down (syncs first) | same as baseline | same | same | same |

`LOST` = the editor reverted to the pre-edit content **and** `np_notebook_state` never contained
`TYPED-XYZ` (the autosave had already written the reverted value). The defect is browser-
independent and origin-independent.

**Severity.** High. This is silent, permanent loss of the user's typing in a phase whose entire
purpose is data integrity, triggered by three of the most common notebook interactions.

**Minimal reproduction without the probe script** — in the running app, type into any cell, then
click the “+ Python” button on the divider under that cell: the typed text disappears.

**Suggested remediation.** Call `syncActiveEditorsToModel()` (or `saveState()`) before
`renderCells()` in `addCellBelow`, `deleteCell`, the quick-add handler, and
`handleIncomingTransfer` — mirroring what `moveCell` already does at `L2380-2383`.

### FAIL-2 — MATERIAL (test quality) — The suite cannot detect FAIL-1

**Location:** `tests/phase1-persistence.spec.js:571-586` (N1-30 regression smoke).

The N1-30 smoke test exercises exactly the three regressing operations (between-cell adder, move,
delete) but asserts only `cellCount` and `cellLanguage`; it never asserts cell **content**. No row
of the N1-01..N1-30 matrix covers "edit a cell, then perform a structural change". This is the
reason the regression in FAIL-1 shipped green on both browsers and both origins.

**Remediation.** Add content assertions to the N1-30 structural steps (e.g. edit cell 0, add a
cell below it, assert cell 0 still holds the edited text), or add a dedicated matrix row.

### FAIL-3 — MINOR — `git diff --check` reports trailing whitespace (exit 2)

**Location:** `notebook_studio_remediation_plan.md:3-10` (eight lines);
`tests/fixtures/rollback-baseline.html:1277`.

Both are cosmetic. The plan file is a pinned pre-implementation artifact; the fixture line is
inherited verbatim from the baseline app and must not be edited (editing it would break the
byte-identity guarantee that the rollback test depends on). No whitespace issue exists in the
application or in any spec. The coder's record does not report `git diff --check` at all.

### FAIL-4 — MINOR — Plain Save no longer writes `np_notebook_state` immediately

**Location:** `scripts/notebook-studio.html:3432-3435` (the "no native API / no bound handle"
download branch of `saveNotebookNativeOrFallback`).

The baseline's Save button called `saveState()` before downloading; the candidate's plain-Save
download path does not. The 650 ms autosave covers the gap so nothing is lost, but the manual Save
no longer produces an immediate browser-state write, and the status can briefly read
`Unsaved changes` after an explicit Save. Not listed in the implementation record's §10 behaviour
changes.

### FAIL-5 — MINOR — Native-open success overwrites its own honesty toast

**Location:** `scripts/notebook-studio.html:3200` (`showToast('Opened notebook: …')`) overwriting
`scripts/notebook-studio.html:3231` (`showToast(persisted ? 'Opened notebook: …' : 'Opened "…" in
memory — browser save failed')`).

When the browser save fails during a native open, the honest "in memory — browser save failed"
message is immediately replaced by "Opened notebook: …", so the user is not told that the import
is not persisted.

### FAIL-6 — MINOR (record accuracy) — `package.json` is a new file, not a `"type"` tweak

**Location:** implementation record §6.

The record states `package.json` "only changed `"type": "commonjs"` → `"type": "module"`". In
git, `package.json` and `package-lock.json` are **added** by the pre-implementation scaffold commit
`d425061`; the baseline `8321e8c` tracks no `package.json` at all
(`git show 8321e8c:package.json` → "path 'package.json' exists on disk, but not in '8321e8c'").
The substantive claim — no dependency added, removed, pinned or vendored — is independently
confirmed (§4.6). The wording is inaccurate.

### FAIL-7 — MINOR (record accuracy) — Per-suite test counts do not match the committed specs

**Location:** implementation record §5.

The record reports `phase1-persistence.spec.js` = 24 tests × 2 origins = 48/48 and
`phase1-import.spec.js` = 10 × 2 = 20/20. The committed specs contain 23 and 11 `test()` blocks
respectively, i.e. 46 and 22 executions (136 total, 68/68 per browser — those totals are correct).

### FAIL-8 — MINOR (record accuracy) — CRLF line count off by one

**Location:** implementation record §1 ("3,718 CRLF lines").

The candidate app contains 3,719 CRLF sequences (138,190 CRLF bytes − 134,471 LF bytes = 3,719).

### FAIL-9 — GAP — Two §6.C recovery requirements have no automated coverage

**Location:** handoff §6.C; `tests/phase1-persistence.spec.js` (N1-11..N1-14).

The committed suite does not cover (a) the **unsupported future schema version** trigger, and
(b) the **recovery-key write denied (quota/denied)** honesty path. Both are implemented and both
were verified correct by the verifier's direct probes (§6.C). They remain **NOT VERIFIED by the
committed suite** and should be added before G1 is reconsidered.

### FAIL-10 — OBSERVATION — Close confirmation is tied to a global dirty flag

**Location:** `scripts/notebook-studio.html:2146` (`if (isActive && stateDirty)`).

`stateDirty` is a single global flag that the autosave clears 650 ms after an edit, so a close
performed after the autosave removes the notebook (and its text) with no confirmation. Measured
behaviour: close 150 ms after an edit → 1 confirm dialog, cancel keeps 2 tabs and the text; close
1,200 ms after the edit → 0 dialogs, 1 tab remains, the text is gone from storage. Defensible
under §D but undocumented in the handoff or the implementation record.

### FAIL-11 — OBSERVATION — Transfer-receive shares the FAIL-1 pattern (code inspection)

**Location:** `scripts/notebook-studio.html:3516-3517`.

`handleIncomingTransfer` calls `recordChange()` and then `renderCells()` without syncing, so an
incoming Studio Bus transfer arriving while the user is typing would discard the unsynced text.
The verifier's synthetic `storage` event did not drive the app's transfer path, and N1-30's
transfer arrives at boot before any edit, so this is reported from code inspection rather than as
a reproduced failure. It should be fixed together with FAIL-1.

---

## 11. Conclusion

All mandatory acceptance evidence that the coder claimed was independently reproduced: the
136/136 Chromium+Firefox matrix on both origins, the rollback compatibility test, the complete
138-test inventory, the inline-script syntax check (plus an independent `node --check`), the
application blob and both SHA-256 values, the baseline blob and hashes, and the 104/32 baseline
negative control. Scope, storage-key, transfer-contract, dependency, output-persistence and
Phase-2-exclusion constraints are all satisfied, and the test suite is free of skips, fakes and
weakened expectations in every area except one.

However, the candidate introduces a **silent, permanent data-loss regression** in the very class of
behaviour this phase exists to repair: three common structural notebook operations discard the
user's unsynced live editor text, and the suite as written cannot detect it. This violates the
binding handoff requirement §6.A ("*Structural operations that rebuild DOM must sync first*"), the
compatibility requirement to preserve existing features, and the G1 exit criterion "no severe
unexplained regression". A blocked or missing required scenario also prevents PASS, and two §6.C
recovery requirements remain uncovered by the committed suite.

Gate G1 cannot be accepted on this candidate.

VERDICT: FAIL
