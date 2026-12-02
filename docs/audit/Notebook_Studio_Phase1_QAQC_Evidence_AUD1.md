# Notebook Studio — Phase 1 QA/QC evidence (independent verification), AUD-1 remediation

Prepared December 2, 2026.

Verifier role: **independent QA/QC verifier** for the Notebook Studio Phase 1 **AUD-1 remediation**
(iteration 4), following the G1 auditor rejection of the frozen candidate `098790b`
(`docs/audit/Notebook_Studio_Phase1_Auditor_Decision.md` §5, reason 1 = AUD-1, reason 2 = evidence).

**Independence statement.** The verifier did **not** author the candidate code, the tests, the
fixtures, the configs, the CI workflow, the implementation record, the auditor decision or any
prior QA/QC report. The verifier modified **no** repository file other than **this** report. All
probes, controls and harnesses were built **outside** the repository, under
`C:\Users\jmc53\AppData\Local\Temp\opencode\`, and were read-only against the repository sources.
No `commit`, `push`, `merge`, `PR`, `reset`, `clean`, `stash` or `checkout` was performed in the
candidate tree, and no `git worktree` was created or left behind. Playwright runs wrote only into
the gitignored `test-results/` directory.

| Item | Value |
| --- | --- |
| Repository / branch | `C:\Git\notebook_studio` (local) — `wp/phase1` |
| Frozen candidate HEAD | `53bc1afe4e8637b90cf236c7b200178bf16c6cf6` — **MATCH** (expected) |
| AUD-1 commits | `3c54ecb` (app), `4090f84` (tests), `53bc1af` (record) |
| Rejected candidate (pre-fix control) | `098790bc12644c385ab9bcc21aeed0fc7abe1b97` |
| Pinned baseline | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Application under test | `scripts/notebook-studio.html` (single-file distribution preserved) |
| Date of verification | 2026-12-02 |
| Environment | Windows 11 (PowerShell 5.1), Node **v24.20.0**, npm **11.19.0**, Playwright **1.65.1** (`npx --no-install`, local binary). Playwright cache: `chromium-1254/1255`, `firefox-1572`, `webkit-2388` |
| Verifier tooling | Playwright 1.65.1 directly + 3 independent Node probe/measurement scripts written **outside** the repository (`%TEMP%\opencode\probe\`) |
| Working tree at **start** | `git status --short` → `?? docs/audit/Notebook_Studio_Phase1_Auditor_Decision.md`, `?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md`, `?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence_Iteration2.md`, `?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence_Iteration3.md` — **exactly as specified, nothing else** |
| Working tree at **end** | the same four untracked reports **plus** this new untracked report; no tracked file modified, no staged change, no stash, no worktree added |
| `git stash list` / `git worktree list` | empty / `C:/Git/notebook_studio 53bc1af [wp/phase1]` only (start and end) |

**No divergence.** HEAD matched the frozen candidate before the first run and after the last.
`git diff --stat HEAD -- scripts/notebook-studio.html` was empty — the working tree app file is
byte-identical to the committed blob.

---

## 1. Candidate identity — verified

| Check | Command | Result |
| --- | --- | --- |
| HEAD | `git rev-parse HEAD` | `53bc1afe4e8637b90cf236c7b200178bf16c6cf6` — **MATCH** |
| Branch | `git branch --show-current` | `wp/phase1` — **MATCH** |
| History | `git log --oneline -12` | `53bc1af`, `4090f84`, `3c54ecb`, `098790b`, `afed4b0`, `27f1c48`, `052195e`, `8f42103`, `2dd158c`, `172dbca`, `ac083f5`, `c6c81fa` — the stated AUD-1 chain |
| App blob (working tree) | `git hash-object scripts/notebook-studio.html` | `f0dae4680f4706fa756a49918dbd411053728418` — **MATCH** (coder claim) |
| App blob (committed) | `git rev-parse HEAD:scripts/notebook-studio.html` | identical to the working tree — **MATCH** |
| App blob at the app-fix commit | `git rev-parse 3c54ecb:scripts/notebook-studio.html` | `f0dae4680f4706fa756a49918dbd411053728418` — identical (the app was not touched after `3c54ecb`) |
| Baseline blob | `git rev-parse 8321e8c:scripts/notebook-studio.html` | `d0dddc013c760e3047907d3c7948cede9be85a5a` — **MATCH** (handoff §2) |
| Rollback fixture fidelity | `git hash-object tests/fixtures/rollback-baseline.html` | `d0dddc013c760e3047907d3c7948cede9be85a5a` — **byte-identical to the baseline blob** |
| Pinned plan | `git log --oneline -- notebook_studio_remediation_plan.md` | last touch `d425061` (the baseline commit that added it) — **never modified by any implementation commit** |
| Coder handoff | `git log --oneline -- docs/Notebook_Studio_Phase1_Coder_Handoff.md` | last touch `d425061` — unmodified |
| Rollback fixture | `git log --oneline -- tests/fixtures/rollback-baseline.html` | last touch `c6c81fa` (added) — unmodified |
| Iteration-4 scope | `git diff --name-status 098790b..53bc1af` | `M docs/remediation/…Implementation_Record.md`, `M scripts/notebook-studio.html`, `M tests/phase1-persistence.spec.js` — **3 files; the app change is confined to `scripts/notebook-studio.html`** |
| Full-range scope | `git diff --stat 8321e8c..HEAD` | 18 files, +6,789 / −125: app (1), specs/harness (7), CI (1), config (3), docs (4), package files (2). No unrelated change |

---

## 2. Independent command runs

All runs executed from `C:\Git\notebook_studio` against the frozen candidate unless stated
otherwise. Exit codes are raw process exit codes. `PLAYWRIGHT_HTML_OPEN=never` was set only to
stop the HTML reporter opening a window; it does not alter test behaviour.

> **Environmental note on `npx`.** As recorded by the iteration-3 QA/QC and re-observed here, plain
> `npx playwright …` hangs in this environment because npx tries to reach
> `https://registry.npmjs.org/` before running the local binary (the registry was not reachable).
> `npx --no-install playwright …` resolves the same local `node_modules/@playwright/test@1.65.1`
> binary without contacting the registry. **All** runs below therefore use `npx --no-install
> playwright …`. This is an environment/tooling artefact, **not** a candidate defect, and is
> identical to the condition the auditor recorded (auditor decision §6, disposition of the QA/QC
> finding I3-3: "plain `npx` hangs — CONFIRMED environmental").

### 2.1 Required acceptance matrix (run #1)

```
npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 188 passed / 0 failed / 0 skipped / 0 flaky (1.5 m).**

| Suite | Origin | Chromium | Firefox |
| --- | --- | --- | --- |
| `tests/phase1-persistence.spec.js` (35 tests × 2 origins) | `file://` + `http://127.0.0.1` | 70 / 70 | 70 / 70 |
| `tests/phase1-import.spec.js` (12 tests × 2 origins) | `file://` + `http://127.0.0.1` | 24 / 24 | 24 / 24 |
| **Total** | both | **94 / 94** | **94 / 94** |

Breakdown derived by parsing the reporter output (188 `ok` lines; chromium 94, firefox 94;
persistence 70 per browser, import 24 per browser; 12 of the 188 lines are the AUD-1 rows).
The coder's **188/188**, **94 per browser**, **persistence 35 × 2 origins × 2 browsers = 140** and
**import 12 × 2 × 2 = 48** claims are **independently reproduced**.

### 2.2 Stability re-run (identical command)

**Exit code 0 — 188 passed / 0 failed (1.5 m).** Two consecutive green full-matrix runs; **no
flake was observed in any run performed by the verifier, and no run was blocked.**

### 2.3 Rollback compatibility

```
npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 2 passed / 0 failed (4.7 s; 1 Chromium, 1 Firefox).**

### 2.4 Test inventory

```
npx --no-install playwright test --list
```
**Exit code 0 — `Total: 190 tests in 3 files`** (persistence 140 = 35 × 2 origins × 2 browsers,
import 48 = 12 × 2 × 2, rollback 2 = 1 × 2; 12 of the 190 are the AUD-1 rows). Static cross-check
by counting `test(` blocks in the committed specs: **35 / 12 / 1** → matches the coder's claim and
record §5.

### 2.5 Inline-script syntax validation

```
node tests/check-inline-syntax.mjs            -> Exit 0   "inline script 1: OK (98487 chars)"
```
**Independent cross-check** with the canonical `node --check` on the extracted inline block (the
project's own check uses `new Function`, which is a parse check but not `node --check`):

```
node %TEMP%\opencode\aud1-nodecheck.mjs C:\Git\notebook_studio\scripts\notebook-studio.html
```
**Exit code 0 — `inline script 1: node --check OK (98487 chars)`, blocks=1, failures=0.**
The character count matches the record's iteration-4 claim (**98487**) exactly, and the
iteration-3 figure (97572) is consistent with the iteration-3 QA/QC measurement.

### 2.6 Diff hygiene

```
git diff --check 8321e8c..HEAD
```
**Exit code 2 — 9 trailing-whitespace findings in exactly the two documented exception files**:

* `notebook_studio_remediation_plan.md:3-10` (8 lines) — the pinned pre-implementation planning artifact (handoff §11 forbids modifying it).
* `tests/fixtures/rollback-baseline.html:1277` (1 line) — the byte-faithful copy of the baseline app (editing it would break the byte-identity the rollback test depends on).

```
git diff --check 8321e8c..HEAD -- scripts/ tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    tests/phase1-rollback.spec.js tests/helpers.js tests/check-inline-syntax.mjs \
    package.json package-lock.json playwright.config.js playwright.supplementary.config.js .github/
```
**Exit code 0 — no whitespace findings in the application, in any spec, in the harness, in the
config or in CI.** Neither exception file was modified by any implementation commit.

### 2.7 Stability of the AUD-1 / close-semantics rows

```
npx --no-install playwright test --grep "AUD-1|N1-15|N1-16" --repeat-each=5 \
    --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 100 passed / 0 failed (1.5 m).** Matches the coder's **100/100** claim exactly.
This run also confirms that the new in-task `localStorage` read in N1-15 is **deterministic**
(5 repeats × 2 browsers × 2 origins = 20 executions of N1-15 alone, all green).

---

## 3. Hash / blob verification table

All values were measured by the verifier from the working tree and from git objects.

| Item | Coder claim | Independently measured | Result |
| --- | --- | --- | --- |
| Git blob of the app (candidate) | `f0dae4680f4706fa756a49918dbd411053728418` | `git hash-object scripts/notebook-studio.html` → identical; `git rev-parse HEAD:scripts/notebook-studio.html` → identical | **MATCH** |
| Working-tree SHA-256 (CRLF) | `be504467247a1aa70950f4ecbd43d4464741aa071a16cd2f64c63a359808aa26` | identical | **MATCH** |
| Working-tree size (CRLF) | 140,716 bytes | 140,716 bytes | **MATCH** |
| CRLF line count | 3,757 | 3,757 (140,716 − 136,959); **0 lone-LF bytes** | **MATCH** |
| LF-normalized size | 136,959 bytes | 136,959 bytes | **MATCH** |
| **LF-normalized SHA-256** | **`c9e4c92e8ff98d69de2a2d8366b08d6b09b7c9c7deeb5c750934ae0ad64ea222`** | **`f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502`** | **MISMATCH — see finding I4-1** |
| Baseline blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` | `git rev-parse 8321e8c:scripts/notebook-studio.html` → identical | **MATCH** |
| Baseline LF SHA-256 / bytes | `259c0a7e…` / 111,401 | identical | **MATCH** |
| Rollback fixture == pristine baseline | "SHA-256 of the fixture equals the baseline LF hash" | fixture = 111,401 bytes, SHA-256 `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944`, git blob `d0dddc01…` — byte-identical to `git cat-file blob 8321e8c:scripts/notebook-studio.html` | **MATCH** |
| Iteration-1 candidate blob / LF SHA-256 / bytes | `6e83f5a0…` / `ce04424f…` / 134,471 | identical | **MATCH** |
| Iteration-2 candidate blob / LF SHA-256 / bytes | `25e62c19…` / `07d62961…` / 135,685 | identical | **MATCH** |
| Iteration-3 candidate blob / LF SHA-256 / bytes | `aa41c061…` / `3f2a160d…` / 136,044 | identical | **MATCH** |
| Inline-script length | 98,487 chars | 98,487 chars (project check **and** independent `node --check`) | **MATCH** |
| Per-suite test counts | persistence 35, import 12, rollback 1 | 35 / 12 / 1 → 94 per browser, 188 matrix + 2 rollback = 190 | **MATCH** |
| `git diff --check` findings | 2 documented exceptions | exactly those 2 files; app/spec/harness/config/CI range clean (exit 0) | **MATCH** |
| Pinned plan unmodified | — | last touch `d425061` only | **MATCH** |
| Baseline fixture unmodified | — | last touch `c6c81fa` only | **MATCH** |

**Method validation for the LF digest.** The verifier's LF-normalization was validated against the
three iteration identities that the iteration-3 QA/QC had already verified with the same method:
`172dbca` → `ce04424f09b09fa7787392714cb3a0396f2b06ca0527dfe8a7c57e847a55a902` / 134,471,
`052195e` → `07d629619e7a034eea74b3dc5fcab50e6c4b9e3c68388423e9e1f23ec795ab10` / 135,685,
`27f1c48`/`098790b` → `3f2a160d631e37a87f89421a85c56e19803a638e345e70cb6fbd720af7907965` / 136,044 —
**all three reproduced exactly**. For the frozen candidate the LF-normalized bytes are
byte-identical (`Buffer.compare === 0`) to `git cat-file blob HEAD:scripts/notebook-studio.html`,
whose SHA-256 is `f3c20e1b…`. Seven plausible normalization variants (LF, LF ± trailing newline,
LF with BOM prefix, LF with a lone-CR pass, LF trimmed, raw CRLF) were computed; **none** produces
`c9e4c92e…`.

---

## 4. AUD-1 disposition — FIXED

### 4.1 The fix in the application (`scripts/notebook-studio.html`)

The complete iteration-4 app diff is **28 changed lines**, all of them sync-policy lines:

| Site | Line | Change |
| --- | --- | --- |
| `saveState()` | 1787 / 1788 | `syncActiveEditorsToModel()` moved **above** the `if (recoveryInfo) return false;` guard. The guard itself is **unchanged**: in recovery mode `saveState()` still returns `false` and never reaches the `localStorage.setItem` inside the `try`. The sync is model-only and writes nothing. |
| `switchNotebook()` | 2138 | `syncActiveEditorsToModel()` called **directly** before `activeNotebookId` changes (2142) and before `renderCells()` (2144). The old reliance on `saveState()` for the sync is gone. |
| `closeNotebook()` | 2159 | The sync is now **unconditional** (the old `if (isActive)` guard is removed) — it runs before the `window.confirm` decision and before the removal / `renderCells()` (2174), so closing an **inactive** tab can no longer destroy the active tab's unsynced edit. |
| `loadStarterNotebook()` | 1712 | `syncActiveEditorsToModel()` called **directly** before the demo notebook is pushed/selected (1713–1715) and before `renderCells()` (1718). |
| `moveCell()` | 2404 | The inline `nb.cells.forEach(...)` copy loop is replaced by `syncActiveEditorsToModel()`. The inline loop iterated the **active** notebook's cells and did exactly what the shared helper does, so **behaviour is unchanged**; only the policy is now single-sourced. |

**All 11 `renderCells()` call sites** were re-audited independently:

| Line | Context | Direct sync before the rebuild? |
| --- | --- | --- |
| 1718 | `loadStarterNotebook` | **yes — 1712 (new in `3c54ecb`)** |
| 2144 | `switchNotebook` | **yes — 2138 (new in `3c54ecb`)** |
| 2174 | `closeNotebook` | **yes — 2159, unconditional (new in `3c54ecb`)** |
| 2189 | `#btnAddTab` | yes — 2183 (iteration-3 NEW-4 fix) |
| 2388 | `addCellBelow` | yes — 2379 |
| 2409 | `moveCell` | yes — 2404 (now the shared helper) |
| 2423 | `deleteCell` | yes — 2420 |
| 2436 | toolbar quick-add | yes — 2433 |
| 3260 | `applyImportedNotebooks` | yes — 3243 |
| 3555 | `handleIncomingTransfer` | yes — 3550 |
| 3741 | bootstrap | no live editors exist at bootstrap (`loadState()` runs first) |

**Remaining implicit-sync dependency: none.** Every rebuild site now syncs directly; in addition
`saveState()` itself syncs above the guard, so even a future site that relies on `saveState()` is
protected in recovery mode. `scheduleAutosave()` (1759) and `flushAutosave()` (1773) both refuse to
run in recovery mode, so the debounced autosave cannot write `np_notebook_state` either.

**No stale `cell.content` consumer.** All 15 `.content` reads in the app were re-audited: 1742 is
the sync itself; 1802 is inside `saveState()` after the sync at 1787; 1868 is import
normalization (no live editor); 2258 is the model→editor seed inside `renderCells` (correct
direction); 2868 / 2889 / 2919 / 2921 are the export handlers, each preceded by its own sync
(2861 / 2882 / 2906 / 2914); 2679 and 3538 prefer the live editor (`inst ? inst.editor.getValue()
: c.content`). **No new stale-read path was introduced.**

### 4.2 Independent probe — recovery-mode storage behaviour

The committed tests already assert the storage invariants. To verify them *independently* (and to
check the "no duplicate / premature storage write" clause, which no committed test asserts
directly), the verifier wrote a probe **outside the repository**
(`%TEMP%\opencode\probe\aud1-probe.mjs`, 196 assertions) that instruments
`Storage.prototype.setItem` in the page, counts **every** `localStorage` write, and drives the
real UI. Result across **chromium + firefox × `file://` + HTTP** (8 cells × ~24 checks):

| Probe assertion | Result |
| --- | --- |
| Recovery status truthful at boot and after the action (`Recovery mode`) | 8/8 |
| Recovery envelope written at entry | 8/8 |
| `np_notebook_state` **never written by the app** (only the pre-boot seed write) | 8/8 |
| **Zero `localStorage` writes at all after the structural action** | 8/8 |
| No write to any state key other than `np_notebook_state_recovery` | 8/8 |
| `np_notebook_state` byte-identical to the corrupt raw | 8/8 |
| Recovery envelope `raw` byte-identical to the corrupt raw; `reason = parse_error` | 8/8 |
| **Edited text survives** the structural action | 8/8 (3 scenarios × 8 cells) |
| No unexpected `pageerror` / console error | 8/8 |

**`checks: 196, failed: 0`.**

### 4.3 Normal-mode behaviour and prompt semantics — unchanged

The same probe verified the normal-mode paths in 8 cells:

| Normal-mode assertion | Result |
| --- | --- |
| Tab switch keeps the live edit | 8/8 |
| Closing an **inactive** tab raises **no** prompt and keeps the active edit | 8/8 |
| Closing the **dirty active** tab raises **exactly one** `window.confirm` containing "unsaved changes" | 8/8 |
| The **cancel branch performs no storage write at all** — the in-task `localStorage.getItem('np_notebook_state')` read is byte-identical to the pre-edit payload | 8/8 |
| Cancel keeps the edit and both tabs | 8/8 |
| No unexpected `pageerror` / console error | 8/8 |

The prompt is still gated on `isActive && stateDirty` (`:2160`) — the extra unconditional sync
does **not** set `stateDirty` (`syncActiveEditorsToModel()` only copies editor values into
`cell.content`), so the close prompt semantics are untouched. The documented global-`stateDirty`
window (record §11: after the 650 ms autosave clears the flag, closing a tab no longer prompts)
was re-observed and is unchanged.

### 4.4 The three new regression tests

`tests/phase1-persistence.spec.js:677`, `:702`, `:730` — one test per scenario, each executed
**4×** (chromium × firefox × `file://` × HTTP) = **12 executions**.

| Test | Scenario | Assertions |
| --- | --- | --- |
| AUD-1 recovery: edit + tab switch + switch back | seed unparseable `np_notebook_state` → recovery → `#btnAddTab` (real button) → edit a **real CodeMirror cell** with **real keyboard input** → switch to tab 1 and back (real tab clicks) | `tabCount === 2`; `getCellContent(page,1) === 'AUD-EDIT-SWITCH'` **exactly**; `np_notebook_state` byte-identical to the corrupt raw; envelope `type`/`schemaVersion`/`raw`/`reason`/`capturedAt` intact; status contains `Recovery mode`; `mon.expectNone()` |
| AUD-1 recovery: edit + close inactive tab | seed → recovery → `#btnAddTab` → back to tab 0 → real keyboard edit → close the **inactive** tab 1 via the real `.tab-close` button | `dialogs.length === 0` (no prompt for an inactive target); `tabCount === 1`; `activeTabName === 'welcome.nb'`; `getCellContent(page,1) === 'AUD-EDIT-CLOSE'` **exactly**; the same storage/envelope/status assertions |
| AUD-1 recovery: edit + Load Polyglot Demo | seed → recovery → real keyboard edit → **real `#btnLoadExamples` toolbar button** → switch back to tab 0 | `tabCount === 2`; `activeTabName === 'welcome-demo.nb'`; `getCellContent(page,1) === 'AUD-EDIT-DEMO'` **exactly**; the same storage/envelope/status assertions |

**Qualities verified:**

* **Not tautological.** The tests assert **exact edited strings**, not counts, and they fail on the
  pre-fix candidate for exactly the right reason (§4.5).
* **No app-function mocks.** The application's script is a strict-mode IIFE
  (`scripts/notebook-studio.html:1397-1398`), so `saveState`, `recoveryInfo`,
  `syncActiveEditorsToModel` and every other internal are **not reachable** from the page — the
  suite *cannot* mock them. The app diff contains no test hook (`window.` assignments are only
  `dismissError`, `copyErrorText` and the pre-existing baseline `window.nbVars`; the iteration-4
  app diff has **0** hits for `__nb`/`__test`/`mock`/`stub`). Every AUD-1 test drives the real
  buttons, the real CodeMirror editor (real `Control+a` + typing → the real `cm.on('change')`
  handler → `recordChange()`) and the real tab UI.
* **No weakened existing tests.** The iteration-4 test diff removes **3 lines, none of them an
  assertion** (one comment line, `const before = JSON.parse(await h.readStorage(...))` → replaced by
  the equivalent `beforeRaw` + `JSON.parse(beforeRaw)`, and `await page.evaluate(() => {` → now
  assigned to `storedAtCancel`). It **adds 23 assertions**. No assertion was removed, relaxed or
  skipped; there is no `.skip` / `.only` / `.fixme` / `.todo` / `test.fail` anywhere in `tests/`.
* **Every test asserts no unexpected `pageerror` / console error.** 48 test blocks (35 persistence
  + 12 import + 1 rollback) each call `h.trackErrors()` and end with `mon.expectNone()` — 33
  literal occurrences in the persistence spec (32 direct + 1 inside the shared
  `expectRecoveryIntact` helper, which the 3 AUD-1 tests call) account for all 35 blocks.
* **N1-15's in-task pin.** `tests/phase1-persistence.spec.js:357-368` now returns
  `localStorage.getItem('np_notebook_state')` **from the same `page.evaluate`** that sets the real
  editor value and clicks the real close button, and asserts it is byte-identical to the pre-edit
  payload. The probe confirms the product behaviour it pins, and the row is deterministic
  (20/20 executions inside the `--repeat-each=5` run). The pin is a **coverage pin of
  already-correct behaviour**, not a new requirement: the same test **passes 4/4 on the pre-fix
  candidate `098790b`**, exactly as the auditor's own probe predicted.

### 4.5 Negative controls — reproduced

Both controls were built as **plain out-of-tree directories** under `%TEMP%\opencode\` containing
the committed spec + helper + fixture + config + `package.json`, with the historical application
extracted **raw from the git object store** (`git cat-file blob <rev>:scripts/notebook-studio.html`).
The control app bytes were re-verified by SHA-256 before the run (prefix control
`3f2a160d…` / 136,044 bytes; baseline control `259c0a7e…` / 111,401 bytes — both identical to the
historical blobs). The candidate tree was never touched.

```
npx --no-install playwright test tests/phase1-persistence.spec.js \
    --project=chromium --project=firefox --grep "AUD-1" --reporter=list
```

| Control | Result | Exit | Failure reason |
| --- | --- | --- | --- |
| **Pre-fix candidate `098790b`** | **12 failed / 0 passed of 12** | 1 | **every** failure is at `expect(await h.getCellContent(page, 1)).toBe('AUD-EDIT-*')` with the starter text `# Python: Fibonacci Sequence Generator` replacing the edit — 4 each of `AUD-EDIT-SWITCH`, `AUD-EDIT-CLOSE`, `AUD-EDIT-DEMO`. This is the **exact AUD-1 signature** and matches the auditor's own six-cell reproduction matrix. |
| **Baseline `8321e8c`** | **12 failed / 0 passed of 12** | 1 | every failure is at the **first** recovery assertion: `Expected substring: "Recovery mode"` / `Received string: "Saved to browser"` — the baseline has no recovery mode at all. Consistent with the record's Phase-0 decomposition. |

Both figures reproduce the coder's claims **exactly** ("12 failed / 0 passed" for `098790b` and for
`8321e8c`). **No scenario was converted to a pass by omission.**

---

## 5. Scope, test-quality and evidence-correction review

### 5.1 Diff scope — PASS

* The **entire application change** is inside `scripts/notebook-studio.html`; the iteration-4 range
  touches exactly 3 files (§1) and the app diff is 28 changed lines, all sync-policy (§4.1).
* Out-of-scope marker sweep over every `+`/`−` line of the app diff for
  `function runCell|executePython|executeJavaScript|executeHtml|executeCss|executeJson|executeYaml|executeSql|renderMarkdown|sanitize|writeTransferQueue|readTransferQueue|sendToStudio|setupBus|DOMPurify|innerHTML|eval(|new Function|BroadcastChannel|postMessage`
  → **zero hits**. No Phase 2 security work (N01/N02/N03/N12/N14), no Studio Bus protocol work
  (N10), no execution-engine work (N06/N07/N18/N19), no Markdown/sanitizer change.
* **Storage keys:** baseline → candidate = `np_notebook_state`, `np_theme`, `np_layout_width`,
  `gemini_studio_bus`, `gemini_studio_transfer_queue_v1` **plus exactly one addition**,
  `np_notebook_state_recovery`. **No key renamed, cleared or migrated.**
* **No output persistence added.** `saveState()` serialises only `id`, `type`, `language`,
  `content`, `executionCount`; the two `output`-related lines in the app diff are comments only.
* **No new dependency.** `package.json` declares **no `dependencies` key at all**;
  `devDependencies` = `{"@playwright/test":"^1.65.1","@types/node":"^26.6.6"}`; installed
  `node_modules` = `playwright`, `playwright-core`, `@playwright/test`, `@types/node`,
  `undici-types` only. Nothing pinned, vendored or removed.
* **Transfer contract unchanged** (no diff hits on the message shape, `targetApp`, or the queue cap).
* **Pinned plan and rollback fixture unmodified / byte-identical** (§1).
* CI, both Playwright configs and both package files were **not touched** by iteration 4
  (`git diff --name-only 098790b..53bc1af -- .github/ playwright.config.js package*.json` → empty).

### 5.2 Test quality — PASS

* No skips, `.only`, `.fixme`, `.todo`, `test.fail` (sweep over `tests/` → no matches).
* No app-function mocks where a real browser path exists; the app exposes no internal test hook
  (§4.4). The only doubles are the **five labelled API-boundary** ones in `tests/helpers.js`
  (`SAVE_DOUBLE_SCRIPT` :263, `OPEN_DOUBLE_SCRIPT` :320, `QUOTA_DOUBLE_SCRIPT` :337,
  `RECOVERY_QUOTA_DOUBLE_SCRIPT` :358, `NO_PICKER_SCRIPT` :379), each labelled at the module
  header, at the constant and at its use site. No double is ever the subject of a file-content
  assertion.
* Real browser paths are exercised: real CodeMirror keyboard input, real `file://` boot, real
  `<input type=file>`, real downloads (Playwright `download` event with byte comparison), the real
  command palette, the real `window.confirm`, real `localStorage`.
* App path resolved with `pathToFileURL` from `import.meta.url` (`tests/helpers.js:15-19`) — no
  hardcoded `C:/Git/...`.
* Every test asserts no unexpected `pageerror` / console error (§4.4).

### 5.3 Evidence corrections (auditor reason 2) — PASS, with one residual (I4-1)

| Claim | Status | Evidence |
| --- | --- | --- |
| Record **§2** (N04 row) no longer claims `switchNotebook` persists the outgoing notebook's live text in every state | **CORRECTED** | The row now carries an explicit *"Scope correction (iteration 4, AUD-1): the original `switchNotebook` persistence went through `saveState()`, which returned at the recovery guard **before** syncing — the promise did not hold in recovery mode"* and points at the iteration-4 change register. (`docs/remediation/…Implementation_Record.md:56`) |
| Record **§13** no longer claims the `renderCells()` call-site audit was complete in all states | **CORRECTED** | *"**Correction (iteration 4, AUD-1): that audit was wrong — it did not follow `saveState()`'s early return.** In recovery mode three rebuild sites … rebuilt from stale `cell.content` and destroyed unsynced live edits; the sentence above is superseded"* (`:318`). |
| Record **§9** WebKit claim | **CORRECTED and accurate** | *"WebKit **is** installed and runnable in this environment (`webkit-2388`, matching `playwright-core@1.65.1`); the earlier 'not installed' claim was wrong. The auditor ran the full 89-execution WebKit supplementary pass with a scratch config (88 passed + 1 excluded harness-artifact collision) … The committed acceptance matrix remains Chromium + Firefox per handoff §9; WebKit is not part of the committed config and **was not re-run on the iteration-4 fix**."* (`:278`). **Independently verified:** `webkit-2388` is present in the Playwright cache and `playwright-core` is `1.65.1`. The wording is **not** an overclaim: the 89-execution pass belongs to the auditor's run on `098790b` and the record says so (`:332`). |
| Counts (188/188, 94 per browser, 190 listed, 2/2 rollback, 100/100 stability, 98487 chars, 35/12/1 per suite) | **all reproduced** | §2.1–§2.5, §3 |
| Blob, CRLF SHA-256, CRLF byte count, CRLF line count | **all reproduced** | §3 |
| **LF-normalized SHA-256** | **does not reproduce** | **finding I4-1** (§3, §6) |
| Negative controls (12/12 pre-fix, 12/12 baseline) | **reproduced exactly** | §4.5 |
| "no test was weakened, skipped, or deleted to reach green" | **verified** | §4.4, §5.2 |

---

## 6. Numbered findings

| # | Severity | Finding |
| --- | --- | --- |
| **I4-1** | **MINOR (record accuracy)** | The implementation record states the **LF-normalized SHA-256 of the frozen candidate app as `c9e4c92e8ff98d69de2a2d8366b08d6b09b7c9c7deeb5c750934ae0ad64ea222`** (`docs/remediation/Notebook_Studio_Phase1_Implementation_Record.md:43` and `:254`). The **measured** value is **`f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502`** (136,959 bytes — the byte count in the record is correct). The LF-normalized bytes are byte-identical to `git cat-file blob HEAD:scripts/notebook-studio.html`, whose SHA-256 is `f3c20e1b…`; the method was validated against the three previously verified iteration identities (`ce04424f…`/134,471, `07d62961…`/135,685, `3f2a160d…`/136,044 — all reproduced exactly) and seven plausible normalization variants were tried, none of which yields the recorded value. **Impact:** evidence value only — every other identity value in the same table is correct (git blob `f0dae468…`, CRLF SHA-256 `be504467…`, 140,716 bytes, 3,757 CRLF lines, 136,959 LF bytes); no behavioural claim, no scope change and no test-quality defect is involved, and the canonical git-object identity of the candidate is correct. **Recommendation:** replace the digest in the two locations with `f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502` (one-line change ×2). **Not material to AUD-1**; graded with the same severity as the prior record-accuracy findings (FAIL-6/7/8, NEW-1/2/5, I3-2). |
| **I4-2** | **NIT (record wording)** | Record §13 (`:318`) still *retains* the superseded sentence *"The remaining `renderCells()` call sites all sync (or have no live editors) as audited by QA/QC iteration 2"* immediately before the explicit correction that says the audit was wrong and that the sentence is superseded. The correction is present and unambiguous, so this is **not** an overclaim, but the stale sentence would be better deleted than annotated. **Impact:** wording only. **Recommendation:** delete the superseded clause. |
| **I4-3** | **NIT (CI coverage — carried forward, unchanged by this batch)** | `.github/workflows/playwright.yml` runs only `tests/phase1-persistence.spec.js` and `tests/phase1-import.spec.js`; `tests/phase1-rollback.spec.js` is **not** CI-covered (it is verified locally, 2/2). The workflow was **not** changed by iteration 4. Already recorded as an open follow-up in the auditor's §8 (item 6) and in the record §14. **Impact:** coverage gap only. |
| **I4-4** | **NIT (automation-unverifiable — carried forward)** | The real OS File System Access picker remains un-drivable by automation (labelled API-boundary doubles only); Pyodide/Python and the SQL engine remain unexercised in the matrix (both lazily fetch multi-MB runtimes from CDNs); the app still depends on CDN-hosted libraries and is not offline-capable; the GitHub Actions workflow has never been executed on `ubuntu-latest` (static review only). All are documented in record §9/§14 and unchanged by iteration 4. **Impact:** none on AUD-1. |
| **I4-5** | **NIT (documented semantics — carried forward)** | The close-confirmation prompt is tied to the **global** `stateDirty` flag, which the 650 ms autosave clears: closing ~1.2 s after an edit does not prompt. This is unchanged by iteration 4, is documented in record §11, and was re-observed independently (§4.3). **Impact:** documented design choice, not a defect. |

**No material failure was found.** No test was weakened in a way that hides a defect; no scope
creep; no blocked required scenario; AUD-1 is genuinely fixed and genuinely covered.

---

## 7. Remaining risks, limitations and coder claims not independently reproduced

### 7.1 Coder claims independently reproduced in this iteration

* **188/188** acceptance matrix, **94 per browser** (persistence 70 / import 24 per browser),
  **188/188** on a second identical stability run (§2.1, §2.2).
* **2/2** rollback compatibility (§2.3).
* **190 tests in 3 files**; per-suite counts **35 / 12 / 1**; 12 AUD-1 rows (§2.4).
* `node tests/check-inline-syntax.mjs` → `inline script 1: OK (98487 chars)`, plus an
  **independent `node --check`** of the extracted inline block (§2.5).
* `git diff --check 8321e8c..HEAD` → exit 2 with exactly the two documented exceptions; the
  app/spec/harness/config/CI range is whitespace-clean (§2.6).
* App blob `f0dae468…`, CRLF `be504467…` / 140,716 bytes / 3,757 CRLF, LF size 136,959 bytes (§3).
* **AUD-1 / N1-15 / N1-16** `--repeat-each=5` on both browsers and both origins → **100/100** (§2.7).
* Pre-fix control `098790b` → **12 failed / 0 passed of 12**, all with the exact AUD-1 signature;
  baseline control `8321e8c` → **12 failed / 0 passed of 12**, all at the first recovery assertion
  (§4.5).
* `package.json` declares no `dependencies` key; no new dependency; no output persistence; no
  storage-key change beyond `np_notebook_state_recovery`; additive `schemaVersion: 1`; legacy
  payloads load (§5.1).
* The pinned plan and the baseline fixture are unmodified / byte-identical (§1).
* The WebKit correction in record §9 is factually accurate (`webkit-2388` present,
  `playwright-core` 1.65.1) and the record does not claim WebKit was re-run on the fix (§5.3).

### 7.2 Coder claims **not** independently reproduced

1. **The WebKit supplementary 89-execution pass** — that was the **auditor's** run on the frozen
   candidate `098790b` (auditor decision §3 E6/E7). The verifier did **not** re-run WebKit: it is
   outside the committed acceptance matrix (handoff §9) and the record states it was not re-run on
   the fix. The verifier confirmed only that WebKit is installed and runnable, and that the
   record's characterisation of the auditor's run is accurate.
2. **The historical full negative-control matrix** (iteration-3 `172dbca`: 32 failed / 8 passed of
   40 and 124 failed / 52 passed of 176; the iteration-1/iteration-2 controls: 28/8 of 36,
   104/32 of 136) — the verifier re-ran **only the AUD-1 subset** of both controls (12/12 each),
   not the whole historical control matrix. Those historical figures remain carried from the
   iteration-3 QA/QC.
3. **The Chrome / Edge system-channel supplementary run** (iteration-1 suite, 68/68 each) — not
   re-run; out of the required matrix and not CI-covered.
4. **The iteration-3 inline-script length 97572** — carried from the iteration-3 QA/QC
   measurement (the iteration-4 value 98487 was measured directly).
5. **The GitHub Actions workflow** has never been executed on `ubuntu-latest` — reviewed statically
   only (unchanged by iteration 4).

### 7.3 Residual limitations carried forward

* Real OS File System Access picker behaviour is unverified by automation (labelled doubles only).
* Pyodide/Python and the SQL engine were not exercised in the Phase 1 matrix (out of scope,
  unchanged code).
* The rollback spec is not CI-covered (I4-3).
* The app depends on CDN-hosted libraries and is not offline-capable (pre-existing).
* The plain-`npx` registry hang is environmental and specific to this workstation.
* The `git worktree` route was **not** used for the controls: the verifier built plain out-of-tree
  copies and extracted the historical app blobs raw from the git object store, so the repository
  (including `.git/`) was never touched.

---

## 8. Conclusion

* **AUD-1 is genuinely fixed.** `saveState()` now syncs **above** the `recoveryInfo` guard while the
  guard itself is unchanged (`np_notebook_state` is still never written in recovery mode and
  `saveState()` still returns `false`); `switchNotebook`, `closeNotebook` (unconditionally,
  including the inactive-target branch) and `loadStarterNotebook` each sync **directly** before
  their DOM rebuild; `moveCell` was routed through the same shared helper with no behaviour change.
  All 11 `renderCells()` call sites now have a direct sync, and no stale `cell.content` consumer
  remains.
* **AUD-1 is genuinely covered.** Three new real-browser regression rows (12 executions across
  chromium + firefox × `file://` + HTTP) seed an unparseable `np_notebook_state`, enter recovery,
  edit a real CodeMirror cell, perform the real UI action, and assert exact text survival plus
  byte-exact preservation of the corrupt raw and the recovery envelope. They are **not tautological**
  (12/12 fail on `098790b` for the exact behavioural reason, 12/12 fail on `8321e8c` at the first
  recovery assertion) and use **no app-function mocks** (the application is an IIFE with no test
  hook).
* **An independent out-of-tree probe (196 assertions, 0 failures)** additionally confirms that
  recovery mode performs **zero `localStorage` writes** after the structural action, that the
  corrupt raw and the recovery envelope stay byte-identical, that the status stays truthful, and
  that normal-mode close/switch behaviour and prompt semantics — including the cancel branch
  performing **no** storage write — are unchanged.
* **Scope, test quality and evidence corrections are in order**, with one residual: the record's
  **LF-normalized SHA-256 is wrong** (finding **I4-1**, a two-line correction) and one superseded
  sentence remains annotated in §13 (finding **I4-2**, wording only). Neither touches the
  application, the tests, the scope or AUD-1.
* Every required run was executed independently and reproduced: **188/188** (twice), **94 per
  browser**, **2/2** rollback, **190 listed**, **100/100** stability, **12/12** pre-fix control,
  **12/12** baseline control, the blob, the CRLF SHA-256, the byte counts and the CRLF line count.
  **Nothing was blocked; no run flaked.**

The G1 packet can be accepted on this candidate, subject to the one-line record correction in
I4-1 being applied (the corrected digest is `f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502`).

VERDICT: PASS
