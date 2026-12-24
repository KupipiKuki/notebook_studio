# Notebook Studio — Phase 1 QA/QC evidence (independent verification), iteration 3

Prepared December 1, 2026.
Verifier role: **independent QA/QC verifier** for Notebook Studio Phase 1, **iteration 3** (final coder iteration).
The verifier did not author the candidate code, tests, fixtures, config, CI, or the implementation record.
The verifier did not modify application code, tests, fixtures, configs, CI, the pinned plan, or the
prior (iteration-1 / iteration-2) QA/QC reports. **The only file written inside the repository is this
report.** All control and mutation harnesses were built **outside** the repository, under
`%TEMP%\opencode\`, and were deleted afterwards.

| Item | Value |
| --- | --- |
| Repository / checkout | `KupipiKuki/notebook_studio` (local `C:\Git\notebook_studio`) |
| Candidate branch | `wp/phase1` |
| Candidate commit (HEAD) | `098790bc12644c385ab9bcc21aeed0fc7abe1b97` |
| Iteration-3 commits | `27f1c48` (app NEW-4 fix) → `afed4b0` (tests NEW-4 + deterministic N1-15/16) → `098790b` (record) |
| Iteration-2 candidate (prior PASS) | `052195e67569bc9b03579925ad6cf79ee72257b6` |
| Iteration-1 candidate (prior FAIL) | `172dbca8cb732c619ae3f904780d41ec45a6ac7e` |
| Pinned baseline | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Application under test | `scripts/notebook-studio.html` (single-file distribution preserved) |
| Date of verification | 2026-12-01 |
| Environment | Windows 11 (PowerShell 5.1), Node **v24.20.0**, npm **11.19.0**, Playwright **1.65.1** (bundled Chromium 159 + Firefox 159) |
| Verifier tooling | Playwright 1.65.1 directly + 5 independent Node probe/mutation scripts written **outside** the repository (`%TEMP%\opencode\`) |
| Working tree at **start** | `git status --short` → `?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md`, `?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence_Iteration2.md` (the two prior reports, untracked) — **exactly as specified, nothing else** |
| Working tree at **end** | the same two untracked reports **plus** this new untracked report; no tracked file modified |
| HEAD at start / end | `098790bc12644c385ab9bcc21aeed0fc7abe1b97` / identical |
| `git stash list` | empty (start and end) |
| `git worktree list` | `C:/Git/notebook_studio 098790b [wp/phase1]` only (start and end) |

**No divergence.** HEAD matched the frozen candidate before the first run and after the last.
No `reset` / `clean` / `stash` / `checkout` / `commit` / `push` was performed in the candidate tree.
No `git worktree` was left behind (controls were built as plain out-of-tree copies of the spec/config
plus the historical app blob, so the candidate tree was never touched at all).

---

## 1. Frozen-candidate divergence check

```
git rev-parse HEAD                -> 098790bc12644c385ab9bcc21aeed0fc7abe1b97
git rev-parse --abbrev-ref HEAD   -> wp/phase1
git status --short                -> ?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md
                                     ?? docs/audit/Notebook_Studio_Phase1_QAQC_Evidence_Iteration2.md
git log --oneline -12             -> 098790b, afed4b0, 27f1c48, 052195e, 8f42103, 2dd158c,
                                     172dbca, ac083f5, c6c81fa, def8b4a, 8c41f89, d425061
```

**Iteration-3 scope is confined to 3 files** (`git diff --name-status 052195e..HEAD`):

```
M docs/remediation/Notebook_Studio_Phase1_Implementation_Record.md
M scripts/notebook-studio.html
M tests/phase1-persistence.spec.js
```

The application file was touched by exactly one iteration-3 commit (`27f1c48`); `afed4b0` and `098790b`
did not touch it (`git log --oneline -- scripts/notebook-studio.html` → last entry `27f1c48`).
The complete iteration-3 application diff is **6 added lines** (5 comment lines + 1 statement):

```js
document.getElementById('btnAddTab').onclick = function() {
+   // Sync the OUTGOING notebook's live editors BEFORE the active id is
+   // switched: saveState() below only syncs getActiveNotebook(), so
+   // switching first would discard unsynced text when renderCells()
+   // rebuilds the outgoing editors from stale cell.content (§6.A:
+   // structural rebuilds must sync first).
+   syncActiveEditorsToModel();
    const newNb = createNotebook('notebook-' + (notebooks.length + 1) + '.nb');
    notebooks.push(newNb);
    activeNotebookId = newNb.id;
    saveState();
    renderTabs();
    renderCells();
};
```

**Removed lines in the iteration-3 test diff** (`git diff 052195e..afed4b0 -- tests/`, `-` lines only)
— exactly **7**, all mechanical, listed in §7.2. One *assertion* was removed (the N1-15 byte-exact
storage equality); it was replaced by a decomposed, deterministic set — analysed in full in §6.

---

## 2. Independent command runs

All runs executed from `C:\Git\notebook_studio` against the frozen candidate unless stated otherwise.
`PLAYWRIGHT_HTML_OPEN=never` was set only to stop the HTML reporter opening a window; it does not alter
test behaviour. Exit codes are raw process exit codes.

> **Environmental note on `npx`.** Plain `npx playwright …` **hung indefinitely** in this environment
> (npx tries to reach `https://registry.npmjs.org/` before running a local binary; the registry was
> not reachable). `npx --no-install playwright …` resolves the same local
> `node_modules/@playwright/test@1.65.1` binary without contacting the registry and completes in
> ~1.5 s. All runs below therefore use `npx --no-install playwright …`, which is byte-for-byte the
> same Playwright CLI the coder invoked. This is an environment/tooling artefact, **not** a candidate
> defect.

### 2.1 Required acceptance matrix (run #1)

```
npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 176 passed / 0 failed / 0 flaky / 0 skipped (1.4 m).**

| Suite | Origin | Chromium | Firefox |
| --- | --- | --- | --- |
| `tests/phase1-persistence.spec.js` (32 tests × 2 origins) | `file://` | 32 / 32 | 32 / 32 |
| `tests/phase1-persistence.spec.js` (32 tests × 2 origins) | `http://127.0.0.1` | 32 / 32 | 32 / 32 |
| `tests/phase1-import.spec.js` (12 tests × 2 origins) | `file://` | 12 / 12 | 12 / 12 |
| `tests/phase1-import.spec.js` (12 tests × 2 origins) | `http://127.0.0.1` | 12 / 12 | 12 / 12 |
| **Total** | both | **88 / 88** | **88 / 88** |

Breakdown was derived by parsing the reporter output (176 `ok` lines; chromium 88, firefox 88;
persistence 64 per browser, import 24 per browser). The coder's **176/176** and **88-per-browser**
claims are **independently reproduced**.

### 2.2 Stability re-run (identical command)

**Exit code 0 — 176 passed / 0 failed (1.4 m).** Two consecutive green full-matrix runs, no flake.

### 2.3 Rollback compatibility

```
npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 2 passed / 0 failed (1 Chromium, 1 Firefox; 4.8 s).**

### 2.4 Test inventory

```
npx --no-install playwright test --list
```
**Exit code 0 — `Total: 178 tests in 3 files`** (persistence 32 × 2 origins × 2 browsers = 128,
import 12 × 2 × 2 = 48, rollback 1 × 2 = 2 → 178). Static cross-check by counting `test(` blocks in
the committed specs: **32 / 12 / 1**. Matches the coder's claim.

### 2.5 Inline-script syntax validation

```
node tests/check-inline-syntax.mjs                     -> Exit 0   "inline script 1: OK (97572 chars)"
node --check tests/check-inline-syntax.mjs             -> Exit 0   (self-check of the checker)
```
Independent cross-check with the canonical `node --check` on the extracted inline block
(the project's own check uses `new Function`, which is a parse check but not `node --check`):

```
node %TEMP%\opencode\qa3-nodecheck.mjs C:\Git\notebook_studio\scripts\notebook-studio.html
```
**Exit code 0 — `inline script 1: node --check OK (97572 chars)`, blocks=1, failures=0.**
The character count matches the coder's claim exactly. For traceability, the same measurement on the
**iteration-2** app blob converted back to CRLF gives **97,208 chars**, matching the record's
"iteration 2 was 97208 chars" (the LF blob form measures 94,866 chars — the difference is the 2,342
CRLF pairs inside the script block).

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
`git log --oneline -- notebook_studio_remediation_plan.md` → `d425061` only (the commit that added it);
`git log --oneline -- tests/fixtures/rollback-baseline.html` → `c6c81fa` only (the commit that added it).

### 2.7 CDN reachability (the previously reported DNS flake)

```
https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/codemirror.min.js  -> 200
https://cdnjs.cloudflare.com/ajax/libs/js-yaml/4.1.0/js-yaml.min.js           -> 200
https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js                     -> 200
https://cdn.jsdelivr.net/npm/dompurify@3.0.9/dist/purify.min.js               -> 200
```
No `net::ERR_NAME_NOT_RESOLVED` was observed in any of the 8 full/partial test runs performed by the
verifier. The coder's reported CDN DNS flake is **environmental**, not a candidate defect.

---

## 3. Hash / blob verification

All values below were measured by the verifier from the working tree and from git objects.

| Item | Coder claim | Independently measured | Result |
| --- | --- | --- | --- |
| Git blob of the app (candidate) | `aa41c0618c25a065f033e91d6a2a670d3809c00b` | `git hash-object scripts/notebook-studio.html` → `aa41c0618c25a065f033e91d6a2a670d3809c00b`; `git rev-parse HEAD:scripts/notebook-studio.html` → identical | **MATCH** |
| Working-tree SHA-256 (CRLF) | `b7fadf943ae4c15b55aff140f80da8d8c22cd504baf7396aea3fd82576cfef88` | identical, **139,789 bytes** | **MATCH** |
| LF-normalized SHA-256 | `3f2a160d631e37a87f89421a85c56e19803a638e345e70cb6fbd720af7907965` | identical, **136,044 bytes** | **MATCH** |
| CRLF line count | 3,745 | **3,745** (139,789 − 136,044); 0 lone-LF bytes | **MATCH** |
| Baseline blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` | `git rev-parse 8321e8c:scripts/notebook-studio.html` → identical | **MATCH** |
| Baseline LF SHA-256 / bytes | `259c0a7e…` / 111,401 | identical (3,211 LF lines, matching handoff §2) | **MATCH** |
| Rollback fixture == pristine baseline | "SHA-256 of the fixture equals the baseline LF hash" | `tests/fixtures/rollback-baseline.html` = 111,401 bytes, SHA-256 `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944` — byte-identical to `git cat-file blob 8321e8c:scripts/notebook-studio.html` | **MATCH** |
| Iteration-1 candidate blob | `6e83f5a0cdf4309a70c3737e0b0cf5cde79d307f` | `git rev-parse 172dbca:scripts/notebook-studio.html` → identical | **MATCH** |
| Iteration-1 candidate LF SHA-256 / bytes | `ce04424f…` / 134,471 | identical | **MATCH** |
| Iteration-2 candidate blob | `25e62c19b8e8f4fe9a638fae7e1e10eaee59158e` | `git rev-parse 052195e:scripts/notebook-studio.html` → identical | **MATCH** |
| `package.json` / `package-lock.json` in range | "new files (added by the pre-implementation scaffold commit)" | `git diff --name-status 8321e8c..HEAD` → `A package.json`, `A package-lock.json`; `git cat-file -e 8321e8c:package.json` → *path does not exist in 8321e8c* | **MATCH** |
| `package.json` dependency keys | "declares **no** `dependencies` key at all" | `node -e "'dependencies' in require('./package.json')"` → **NO dependencies KEY**; `devDependencies` = `{"@playwright/test":"^1.65.1","@types/node":"^26.6.6"}`; lockfile contains exactly 5 packages | **MATCH** |
| Per-suite test counts | persistence 32, import 12, rollback 1 | 32 / 12 / 1 → 88 per browser, 176 matrix + 2 rollback = 178 | **MATCH** |
| `git diff --check` findings | 2 documented exceptions | exactly those 2 files; app/spec/CI range clean (exit 0) | **MATCH** |
| Pinned plan unmodified | — | `git log --oneline -- notebook_studio_remediation_plan.md` → `d425061` only | **MATCH** |
| Baseline fixture unmodified | — | `git log --oneline -- tests/fixtures/rollback-baseline.html` → `c6c81fa` only | **MATCH** |

Every material identity claim in the record reproduces exactly.

---

## 4. Negative controls (isolated, out-of-tree)

All controls were built as plain directories under `%TEMP%\opencode\` containing the committed
spec/config/package files **plus the historical application blob extracted raw from the git object
store** (`git cat-file blob <rev>:scripts/notebook-studio.html`). The app bytes of every control were
re-verified by SHA-256 and by `git hash-object` before the run (see §3). The candidate tree was never
touched.

### 4.1 Pre-fix candidate `172dbca` (iteration-1 candidate, NEW-4 not yet fixed)

```
npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --project=chromium --project=firefox --grep "FAIL-" --reporter=list
```
**Exit code 1 — 32 failed / 8 passed of the 40 FAIL-\* executions.**

| New test group | Executions | Result on `172dbca` | Verdict |
| --- | --- | --- | --- |
| FAIL-1 edit + add cell below | 4 | **all fail** | defect reproduced |
| FAIL-1 edit + delete another cell | 4 | **all fail** | defect reproduced |
| FAIL-1 edit + toolbar quick-add | 4 | **all fail** | defect reproduced |
| FAIL-1 edit + incoming Studio Bus transfer | 4 | **all fail** | defect reproduced |
| **FAIL-1 edit + new notebook tab (NEW-4)** | 4 | **all fail** | defect reproduced (NEW-4) |
| FAIL-4 plain Save persists browser state | 4 | **all fail** | defect reproduced |
| FAIL-4 plain Save with failing browser write | 4 | **all fail** | defect reproduced |
| FAIL-5 native open honest toast | 4 | **all fail** | defect reproduced |
| FAIL-9 unsupported future schemaVersion | 4 | all **pass** | coverage gap (behaviour already correct) |
| FAIL-9 recovery-key write denied | 4 | all **pass** | coverage gap (behaviour already correct) |

The 8 passes are exactly the 2 FAIL-9 tests. **Matches the record's iteration-3 figure
(32 failed / 8 passed of 40) exactly.**

Full pre-fix matrix (iteration-3 specs): **32 failed / 144 passed of 176** (the run also executed the
2 rollback executions, which pass on this app — 178 executions total, 32 failed / 146 passed).
**Matches the record exactly.**

Determinism of the FAIL-4a failure (record's NEW-1 correction):

```
npx --no-install playwright test tests/phase1-persistence.spec.js --project=chromium --project=firefox \
    --grep "FAIL-4 plain Save fallback persists browser state" --repeat-each=3 --reporter=list
```
**Exit code 1 — 12 failed / 0 passed of 12.** The pre-fix outcome is deterministic, **matching the
record's "12/12 failed with `--repeat-each=3`" exactly.**

### 4.2 Pre-fix candidate `172dbca` with the **iteration-2** spec files (`052195e`)

```
npx --no-install playwright test --project=chromium --project=firefox --reporter=list
```
(iteration-2 spec files, 31 persistence + 12 import + 1 rollback = 174 executions)

**Exit code 1 — 28 failed / 8 passed of the 36 FAIL-\* executions.**
This **exactly reproduces** the record's NEW-1 correction (28 / 8 of 36) and the iteration-2 QA/QC
measurement (28 / 8 of 36). The coder's original "26 / 10" figure is indeed *not* reproducible — the
record's correction is right.

### 4.3 Baseline `8321e8c` (iteration-3 specs)

```
npx --no-install playwright test --project=chromium --project=firefox --reporter=list
```
**Exit code 1 — 124 failed / 52 passed of 176** (the run also executed the 2 rollback executions,
which fail on the baseline because the baseline app never writes `"schemaVersion":1` — 178
executions total, 126 failed / 52 passed). **Exactly matches the record's "124 failed / 52 passed of 176".**

`FAIL-*` decomposition on the baseline (40 executions) — **exactly matches the record's NEW-2
correction**:

| New test group | Executions | Baseline result | Record's claim |
| --- | --- | --- | --- |
| FAIL-1 add-below / delete-other / quick-add / transfer | 16 | **pass** (the baseline synced via `saveState()` at those sites) | ✅ consistent |
| **FAIL-1 edit + new notebook tab (NEW-4)** | 4 | **fail** | ✅ consistent |
| FAIL-4 "persists browser state" | 4 | **pass** (the baseline's Save called `saveState()`) | ✅ consistent |
| FAIL-4 "failing browser write" | 4 | **fail** | ✅ consistent |
| FAIL-5 | 4 | **fail** | ✅ consistent |
| FAIL-9 (2 tests) | 8 | **fail** (the baseline has no recovery mode; status is `Saved to browser`) | ✅ consistent |
| **Total** | 40 | **20 failed / 20 passed** | ✅ exact match |

### 4.4 Baseline `8321e8c` with the **iteration-1** spec files (`c6c81fa`)

**Exit code 1 — 104 failed / 32 passed of 136.**
**Exactly matches** the record's historical claim "104 failed / 32 passed of 136".

### 4.5 Baseline passing set vs. the record's Phase-0 table

The 52 baseline passes decompose to exactly: `N1-05`, `N1-07`, `N1-14`, `N1-17`, `N1-19`, `N1-25`,
`N1-30` (7 × 4 = 28) + the N08 native-open basic-import case (4) + FAIL-1 original 4 tests (16) +
FAIL-4 "persists browser state" (4). This is **precisely** the set the record's §3 footnote lists as
passing on the baseline. The record's Phase-0 reproduction table is accurate.

### 4.6 NEW-4 regression test — dedicated 4-execution runs

```
npx --no-install playwright test tests/phase1-persistence.spec.js \
    --project=chromium --project=firefox --grep "new notebook tab" --reporter=list
```

| Revision | Result | Exit code |
| --- | --- | --- |
| `098790b` (candidate) | **4 / 4 pass** | 0 |
| `172dbca` (pre-fix candidate) | **4 / 4 FAIL** | 1 |
| `8321e8c` (pinned baseline) | **4 / 4 FAIL** | 1 |

The failure reason on both historical revisions is the intended one, not an incidental error:

```
Error: expect(received).toBe(expected) // Object.is equality
> 569 |       expect(await h.getCellContent(page, 1)).toBe('KEPT-TEXT-NEWTAB');
```

i.e. the outgoing notebook's editor reverted to the pre-edit text — the exact silent data loss that
NEW-4 describes.

### 4.7 NEW-3 stability — N1-15 / N1-16 × 5 repeats × 2 browsers × 2 origins

```
npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-15|N1-16" \
    --repeat-each=5 --project=chromium --project=firefox --reporter=list
```
**Exit code 0 — 40 passed / 0 failed (29.2 s).** Matches the coder's "40/40" claim exactly, and is
corroborated by two green full-matrix runs (§2.1/§2.2) in which N1-15/N1-16 also passed 16/16.

**No test was flaky in any run performed by the verifier. No run was blocked.**

---

## 5. NEW-1 … NEW-5 disposition

| Finding | Severity | Disposition | Evidence |
| --- | --- | --- | --- |
| **NEW-1** — record accuracy: pre-fix control count | minor (record) | **CLOSED / PASS** | Record §5 now says "28 failed / 8 passed of the 36 FAIL-\* executions" (iteration-2 specs) and "32 failed / 8 passed of the 40" (iteration-3 specs), and "12/12 failed with `--repeat-each=3`" for FAIL-4a. All three numbers **measured exactly**: §4.1, §4.2. |
| **NEW-2** — record accuracy: baseline-control decomposition | minor (record) | **CLOSED / PASS** | Record §5 now states that FAIL-1 (original 4 tests) and FAIL-4 "persists browser state" **pass** on the baseline while the new-tab test, FAIL-4 "failing browser write", FAIL-5 and FAIL-9 **fail**. Measured decomposition is **exactly** 20 failed / 20 passed of 40, and the headline **124 / 52 of 176** reproduces exactly (§4.3). The record's own prose now matches the measurement. |
| **NEW-3** — test stability of N1-15/N1-16 | minor | **CLOSED / PASS** | The edit and the close click now run in **one `page.evaluate` task** with the dialog armed first (`tests/phase1-persistence.spec.js:357-361`, `:391-395`), so the 650 ms autosave can no longer fire between the edit and the close. The real CodeMirror `setValue` fires the real `cm.on('change')` handler (`scripts/notebook-studio.html:2269-2271` → `recordChange()`), so `stateDirty` is set synchronously — **no app test hook, no mock**. Measured: **40/40** with `--repeat-each=5` on both browsers and both origins (§4.7); **16/16** inside two full-matrix runs; the iteration-2 flake (7 failed / 9 passed of 16 on Firefox) is gone. |
| **NEW-4** — data loss on "new notebook tab" | **material** | **CLOSED / PASS** | `27f1c48` adds `syncActiveEditorsToModel()` **before** `activeNotebookId` is switched (`scripts/notebook-studio.html:2169`), i.e. before `saveState()` (which only syncs `getActiveNotebook()`) and before `renderCells()` rebuilds the outgoing notebook's editors from stale `cell.content`. All three entry points (`#btnAddTab`, `#btnNewNotebook` at `:3134-3140`, palette "New Notebook" at `:3566`) funnel through this handler. A **real** regression test exists (`tests/phase1-persistence.spec.js:550-577`): it fails 4/4 on `172dbca` **and** 4/4 on `8321e8c`, and passes 4/4 on the candidate (§4.6). The `renderCells()` call-site audit (11 sites) shows **no remaining stale-read path** (§7.4). |
| **NEW-5** — record accuracy: `package.json` | nit | **CLOSED / PASS** | Record §6 now says "`package.json` declares **no** `dependencies` key at all". Verified mechanically: `'dependencies' in require('./package.json') === false`; lockfile has exactly 5 packages; `node_modules` contains only `playwright`, `playwright-core`, `undici-types`, `@playwright/test`, `@types/node`. **No dependency added, removed, pinned or vendored.** |

---

## 6. N1-15 weakening analysis (explicit)

**Question put to the verifier:** the iteration-3 rewrite of N1-15 removed the assertion
`expect(await h.readStorage(page, 'np_notebook_state')).toBe(before)` (a byte-exact comparison of the
stored payload against a snapshot taken **after** the edit) and replaced it with a decomposed set of
invariants asserted **after the 650 ms autosave has settled**, one of which asserts that the edit
**is** now stored. Handoff §6.D says *"Cancel must leave the notebook, its content, the active
selection, and stored state unchanged."* Is this a legitimate adaptation to the autosave race, or an
unacceptable weakening?

### 6.1 What exactly changed

`git diff 052195e..afed4b0 -- tests/` — **7 removed lines**, all in N1-15/N1-16:

| Removed | Replaced by | Nature |
| --- | --- | --- |
| `await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });` | `const seededPayload = …; await h.seedStorage(page, { np_notebook_state: seededPayload });` | mechanical (same value) |
| `await h.editCell(page, 1, 'KEPT-EDIT');` | `cm.setValue('KEPT-EDIT')` inside the same task | mechanical (identical effect, deterministic) |
| `const before = await h.readStorage(page, 'np_notebook_state');` | `const before = JSON.parse(await h.readStorage(page, 'np_notebook_state'));` captured **before** the edit | mechanical (snapshot moved earlier so it can serve as the *invariant* baseline) |
| `await h.closeTab(page, 0);` | `document.querySelectorAll('.tab-item')[0].querySelector('.tab-close').click();` inside the same task | mechanical (same real button) |
| **`expect(await h.readStorage(page, 'np_notebook_state')).toBe(before);`** | 6 decomposed assertions (see below) | **the one removed assertion** |
| `await h.editCell(page, 1, 'DISCARDED-EDIT');` (N1-16) | `cm.setValue('DISCARDED-EDIT')` inside the same task | mechanical |
| `await h.closeTab(page, 0);` (N1-16) | real close-button click inside the same task | mechanical |

**N1-16 keeps every prior assertion** and adds one
(`stored.notebooks[0].cells[0].content === '# beta py\nprint("hi")'`). The record's statement about
N1-16 is accurate.

### 6.2 The removed assertion was not a product invariant

The removed comparison asserted *"the stored payload string is byte-identical to the snapshot taken
N milliseconds after the edit"*. Because handoff §6.B **mandates** a 500–800 ms debounced autosave
triggered by live edits, the edit is *required* to reach `np_notebook_state` shortly after it is typed.
Whether the byte-exact comparison held therefore depended entirely on whether a 650 ms timer fired
between two `await`s — i.e. it asserted a **timing accident**, not a property of the product.

This is exactly what iteration-2 QA/QC NEW-3 measured on this very candidate: **7 failed / 9 passed
of 16** with `--grep "N1-15" --repeat-each=8 --project=firefox`. The old assertion was a
non-invariant and therefore a defective gate.

### 6.3 The replacement covers every property §6.D enumerates — deterministically

| §6.D / N1-15 requirement | Old assertion | New assertion | Verdict |
| --- | --- | --- | --- |
| "the notebook" (not discarded) | `tabCount === 2` | `tabCount === 2` **+** `stored.notebooks` length === `before.notebooks.length` **+** stored notebook names === `before` names | **equal or stronger** |
| "its content" (the edit survives) | editor content `=== 'KEPT-EDIT'` | editor content `=== 'KEPT-EDIT'` **+** `stored.notebooks[0].cells[1].content === 'KEPT-EDIT'` **+** `stored.notebooks[1].cells[0].content === '# beta py\nprint("hi")'` (sibling intact) | **stronger** |
| "the active selection" | `activeTabName === 'alpha.nb'` | `activeTabName === 'alpha.nb'` **+** `stored.activeId === before.activeId` | **stronger** |
| a confirmation was actually requested | `dialogs.length === 1` | `dialogs.length === 1` **+** `dialogs[0]` contains `"unsaved changes"` | **stronger** (new) |
| notebook structure intact | (only via the byte-equality) | `stored.notebooks[0].cells.map(c => c.id)` === `before` cell ids | **explicit** (was implicit) |
| "stored state unchanged" | byte-exact payload equality | — (see §6.5) | **narrowed** |

The new test additionally asserts a **positive** user-visible guarantee the old one did not: after a
cancel, the kept edit **is** in browser storage (and is therefore safe), not merely "storage was not
touched".

### 6.4 The product behaviour §6.D requires is intact (independently verified)

The verifier wrote an independent probe (`%TEMP%\opencode\qa3-n115-probe.mjs`, outside the repo) that
snapshots `localStorage['np_notebook_state']` **before** the edit and **again synchronously inside the
same task as the close click**, then waits past the autosave. Result on the candidate
**098790b**, all four browser × origin combinations:

| App | Browser | Origin | dialogs | stored payload byte-identical **at the cancel instant** | editor after cancel | tabs after | settled payload |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 098790b | chromium | file | 1 (`"… has unsaved changes …"`) | **yes** | `KEPT-EDIT` | 2 | contains `KEPT-EDIT`, 2 notebooks, `activeId = nbA` |
| 098790b | chromium | http | 1 | **yes** | `KEPT-EDIT` | 2 | contains `KEPT-EDIT`, 2 notebooks, `activeId = nbA` |
| 098790b | firefox | file | 1 | **yes** | `KEPT-EDIT` | 2 | contains `KEPT-EDIT`, 2 notebooks, `activeId = nbA` |
| 098790b | firefox | http | 1 | **yes** | `KEPT-EDIT` | 2 | contains `KEPT-EDIT`, 2 notebooks, `activeId = nbA` |

**The candidate's cancel path performs no storage write at all** (`closeNotebook` returns at
`scripts/notebook-studio.html:2150` before any `saveState()`), so the literal §6.D clause
"stored state unchanged" **holds at the moment of cancel**. The rewrite did not weaken the product;
it changed *when* the test observes storage (after the mandatory autosave) instead of *what the app
does*.

### 6.5 Mutation experiment — what discriminating power was actually lost

The verifier built **two out-of-tree mutants** of the candidate app (scratch copies only; the
repository app was never modified) and ran the old and the new N1-15 against each:

| Mutant | Old N1-15 (`052195e`) | New N1-15 (`098790b`) |
| --- | --- | --- |
| **M1** — the cancel branch calls `saveState()` (i.e. the cancel itself writes `np_notebook_state`; a literal §6.D deviation with **no** data-integrity consequence) | **4 / 4 FAIL** (detected at `expect(await h.readStorage(page,'np_notebook_state')).toBe(before)`) | **4 / 4 PASS** — *not detected* |
| **M2** — the cancel branch deletes the edited cell from the model and saves (real data destruction on cancel) | **4 / 4 FAIL** | **4 / 4 FAIL** (detected at `expect(stored.notebooks[0].cells.map(c => c.id)).toEqual(before…)`) |

**Interpretation.** The rewrite is **not** a pure strengthening: it does give up the ability to detect
M1, a cancel that performs a storage write. But:

* M1 has **no user-visible or data-integrity consequence** — the payload it writes is the same synced
  model the mandatory autosave writes 650 ms later; nothing is lost, destroyed, mis-selected or
  mis-persisted.
* The candidate **does not exhibit M1** (§6.4: 4/4 browser×origin, stored payload byte-identical at
  the cancel instant), so no defect is being hidden.
* The rewrite **retains** full detection of real cancel-path defects (M2).
* All the properties §6.D/N1-15 name in its own words remain asserted, and two of them are asserted
  **more** strongly than before, deterministically, in all four browser×origin combinations and in
  40/40 repeated executions.

**Verdict on the N1-15 rewrite: a legitimate adaptation to the autosave race, NOT an unacceptable
weakening.** The one assertion that was removed asserted a non-invariant that handoff §6.B makes
impossible to hold over any unbounded window, and the product behaviour it stood for is intact and
independently verified.

**Residual (minor, documented — see finding I3-1):** the committed suite no longer *pins* the literal
"the cancel performs no storage write" property. A supplementary assertion reading
`localStorage.getItem('np_notebook_state')` inside the same `page.evaluate` as the close click (as the
verifier's probe does) would restore that pin deterministically. This is a **recommended addition**, not
a material defect.

---

## 7. Scope and quality review

### 7.1 Diff scope — PASS

`git diff --stat 8321e8c..HEAD` → 18 files, 6,621 insertions, 121 deletions. The **application change
is confined to `scripts/notebook-studio.html`**; everything else is the test harness, CI, config or
docs. The iteration-3 range touches exactly 3 files (§1). The iteration-3 application diff is 6 added
lines (§1). **No unrelated changes were found.**

### 7.2 No weakened tests — PASS (with one documented narrowing, §6)

| Check | Finding |
| --- | --- |
| `.skip(` / `.fixme(` / `.only(` / `.todo(` / `test.fail(` / `describe.only(` / `describe.skip(` / `\bxit(` / `\bxdescribe(` over `tests/*.js`, `tests/*.mjs` | **none** (sweep performed) |
| Removed lines in the iteration-3 test diff | **7**, all enumerated in §6.1; exactly **one** was an assertion, analysed in §6 |
| Removed lines in the iteration-2 test diff (carried forward) | **none** |
| Catch-all swallowing | one instance, `tests/helpers.js:217` — a command-palette `waitForSelector` **UI wait** (not an assertion). `NO_PICKER_SCRIPT`'s `try { delete … } catch (e) {}` is API removal, not error hiding. Not material. |
| App-function mocks where a real browser path exists | **none.** Only labelled API-boundary doubles: `SAVE_DOUBLE_SCRIPT` (picker + writable), `OPEN_DOUBLE_SCRIPT` (picker), `QUOTA_DOUBLE_SCRIPT` (storage denial for `np_notebook_state`), `RECOVERY_QUOTA_DOUBLE_SCRIPT` (storage denial for `np_notebook_state_recovery`), `NO_PICKER_SCRIPT` (removes the File System Access API so the **real** download-fallback path runs). Each is labelled in the module header, at the constant and at each use site. No double is ever the assertion target for file content. |
| Every test asserts no unexpected `pageerror` / console error | **45 / 45** test blocks call `h.trackErrors()` and end with `mon.expectNone()` (persistence 32, import 12, rollback 1) — verified by inspection and by the fact that all 176 + 2 executions pass with the assertion armed. |
| Real paths still exercised | real downloads (Playwright `download` event, bytes compared), real `file://` boot, real `<input type=file>` via `setInputFiles`, real CodeMirror keyboard input, real command palette, real `localStorage`, real `window.confirm` dialogs |
| Hardcoded absolute paths | none — `pathToFileURL(APP_PATH)` resolved from `import.meta.url` (`tests/helpers.js:15-19`) |
| Fresh contexts / seed-once | Playwright per-test context; `seedStorage` writes **only if the key is absent** (`tests/helpers.js:84`) |

### 7.3 The NEW-4 regression test is not tautological — PASS

`tests/phase1-persistence.spec.js:550-577`:

* Drives the **real** `#btnAddTab` button (`document.getElementById('btnAddTab').click()`) → the real
  `onclick` handler; **no app-function mock, no test hook** (the whole iteration-3 app diff is 6 lines
  and contains no test-only code).
* Uses the **real** CodeMirror instance (`cm.setValue`), which fires the **real** `cm.on('change')`
  handler → `recordChange()` → `stateDirty = true`.
* Asserts **exact strings**, not counts: `tabCount === 3`;
  `getCellContent(page, 1) === 'KEPT-TEXT-NEWTAB'` **after switching back to tab 0**;
  `stored.notebooks` length 3; `stored.notebooks[0].cells[1].content === 'KEPT-TEXT-NEWTAB'`.
* **Negative control:** 4/4 fail on `172dbca` and 4/4 fail on `8321e8c`, for the *right* reason (the
  editor reverted to the pre-edit text). It is a genuine defect reproducer, not a tautology.

### 7.4 `renderCells()` call-site audit — no remaining stale-read path

All 11 call sites of `renderCells()` in the candidate were inspected:

| Line | Context | Sync before the rebuild? |
| --- | --- | --- |
| 1713 | `loadStarterNotebook` (fresh workspace) | `saveState()` immediately before; no live editors |
| 2132 | `switchNotebook` | `saveState()` at 2129 (syncs the outgoing notebook) |
| 2160 | `closeNotebook` | `syncActiveEditorsToModel()` at 2145 (active case) + `saveState()` at 2158 |
| **2175** | **`#btnAddTab`** | **`syncActiveEditorsToModel()` at 2169 — NEW in `27f1c48`** |
| 2374 | `addCellBelow` | `syncActiveEditorsToModel()` at 2365 |
| 2397 | `moveCell` | inline editor→model copy (pre-existing, unchanged) |
| 2411 | `deleteCell` | `syncActiveEditorsToModel()` at 2408 |
| 2424 | toolbar quick-add | `syncActiveEditorsToModel()` at 2415 |
| 3248 | `applyImportedNotebooks` | `saveState()` at 3246 (syncs) |
| 3543 | `handleIncomingTransfer` | `syncActiveEditorsToModel()` at 3538 |
| 3729 | bootstrap | `loadState()` first; no live editors |

### 7.5 Machine comparison against the pinned baseline (out-of-scope regions) — PASS

Independent scope probe (`%TEMP%\opencode\qa3-scope.mjs`) comparing the baseline blob with the
candidate blob:

| Metric | Baseline | Candidate | Δ |
| --- | --- | --- | --- |
| external `http(s)` URLs | 22 | 22 | **0** (no CDN / policy change) |
| CDN URL list (jsdelivr / cdnjs) | identical set, 22 entries | identical set | **0** |
| inline `on*=` event-handler attributes | 2 | 2 | **0** (N14 untouched) |
| `.innerHTML =` assignments | 26 | 26 | **0** (N03/N12 untouched) |
| `insertAdjacentHTML` / `document.write` | 0 / 0 | 0 / 0 | **0** |
| `DOMPurify.sanitize` call sites | 1 | 1 | **0** (N13 untouched) |
| `eval(` / `new Function(` | 0 / 1 | 0 / 1 | **0** |
| `postMessage` / `BroadcastChannel` | 2 / 3 | 2 / 3 | **0** (N10 untouched) |
| storage-key literals | `np_notebook_state`, `np_theme`, `np_layout_width`, `gemini_studio_bus` | the same **+ `np_notebook_state_recovery`** | one documented key added |

Out-of-scope function bodies compared byte-for-byte:
`runCell`, `executePython`, `executeJavaScript`, `executeHtml`, `executeCss`, `executeJson`,
`executeYaml`, `executeSql` (N06/N07/N18/N19 — Phase 3) → **all IDENTICAL**;
`sendToStudio`, `writeTransferQueue`, `readTransferQueue` (N10 — Phase 4) → **all IDENTICAL**.
`handleIncomingTransfer` is the only changed out-of-scope-adjacent function, and the change is exactly
the in-scope N04 editor→model sync plus `saveState()` → `recordChange()` (the FAIL-1/FAIL-11 fix); the
Studio Bus protocol, message shape, queue and dedupe semantics are untouched.

Transfer message shape, baseline vs candidate, byte-identical:
`{ id: uid(), targetApp: targetApp, title: payload.title, language: payload.language || 'python', content: payload.content, timestamp: Date.now() }`.

### 7.6 Storage keys, schema, output persistence, dependencies — PASS

| Item | Status | Evidence |
| --- | --- | --- |
| `np_notebook_state` | unchanged (now via the `STATE_KEY` constant) | `scripts/notebook-studio.html:1653` |
| `np_theme` / `np_layout_width` / `gemini_studio_transfer_queue_v1` / channel `gemini_studio_bus` | unchanged | §7.5 |
| `np_notebook_state_recovery` | **added — the single documented recovery key** | `scripts/notebook-studio.html:1654` |
| `schemaVersion: 1` | **additive**; `loadState` inspects it only when present, so legacy payloads load unchanged | `saveState` `:1783`; N1-14 passes in all four browser×origin combinations |
| Output persistence | **none added** — `saveState` serialises only `id, type, language, content, executionCount` (`:1789-1796`); `output`, `lastExecutionTime`, `isEditingMd` remain transient | §7.5, code inspection |
| Dependencies | **none added, removed, pinned or vendored**; `package.json` has **no** `dependencies` key; lockfile = 5 packages | §3 |
| Transfer contract | unchanged (shape, target app `notebook`, queue cap 10) | §7.5 |
| Phase 2 security work (N01/N02/N03/N12/N14) | **none** | §7.5 |
| Execution-engine work (N06/N07/N18/N19) | **none** | §7.5 |

### 7.7 CI / config — PASS (unchanged by iteration 3)

`.github/workflows/playwright.yml` triggers on `wp/phase1` only, installs `chromium firefox` only, and
runs only the two Phase 1 specs. `playwright.config.js` = chromium + firefox (WebKit removed),
`forbidOnly`/`retries`/`workers` set for CI, `acceptDownloads: true`. Iteration 3 changed neither file
(`git diff --name-status 052195e..HEAD` → 3 files, no config). Carried forward unchanged from
iteration 1: **the rollback spec is not run by CI** (the handoff §9 wording "run only the Phase 1 specs"
arguably includes it) — a minor coverage gap, unchanged by this batch and already documented by the
iteration-1/2 QA/QC.

---

## 8. Iteration-1 finding disposition (FAIL-1 … FAIL-11) — re-verified

| Finding | Status on this candidate | Independent evidence |
| --- | --- | --- |
| **FAIL-1** — material data loss on structural DOM rebuilds | **PASS (fixed, re-verified)** | The 5 FAIL-1 tests (add-below, delete-other, quick-add, incoming transfer, **new notebook tab**) fail 4/4 each on `172dbca` (§4.1) and pass 4/4 on the candidate (§2.1). All 5 rebuild sites sync before the mutation (§7.4). |
| **FAIL-2** — test quality | **PASS** | Real-UI tests only, exact-text assertions, no removed assertions in the iteration-2 diff, zero app-function mocks (§7.2, §7.3). |
| **FAIL-3** — `git diff --check` exit 2 | **ACCEPTED EXCEPTION (unchanged)** | Exactly the two documented, unmodified files (§2.6). The app/spec/CI range is whitespace-clean. |
| **FAIL-4** — plain Save no longer wrote `np_notebook_state` | **PASS** | FAIL-4a/FAIL-4b fail 4/4 on `172dbca` (§4.1) and pass on the candidate; FAIL-4a is deterministic pre-fix (12/12 with `--repeat-each=3`, §4.1). |
| **FAIL-5** — duplicate native-open toast | **PASS** | FAIL-5 fails 4/4 on `172dbca` and 4/4 on `8321e8c` (§4.1/§4.3) and passes on the candidate. |
| **FAIL-6 / FAIL-7 / FAIL-8** — record accuracy (`package.json`, per-suite counts, CRLF count) | **PASS (corrected)** | Verified against git objects and measured bytes (§3). |
| **FAIL-9** — two §6.C recovery requirements without coverage | **PASS (covered)** | FAIL-9 × 2 fail 4/4 on the baseline (the baseline has no recovery mode) and pass on the candidate — genuine baseline reproducers. |
| **FAIL-10** — close-confirmation semantics observation | **PASS (documentation accurate)** | The candidate's cancel path performs **no** storage write and the confirm appears with "unsaved changes" in 4/4 browser×origin (§6.4). The 650 ms autosave window semantics documented in record §11 are confirmed by the same probe (the settled payload contains the edit). |
| **FAIL-11** — transfer-receive path | **PASS** | `handleIncomingTransfer` syncs at `:3538` before the push and the rebuild; the FAIL-1 transfer test drives the real queue + the app's own `focus` handler and fails 4/4 pre-fix (§4.1). |

**No iteration-2 fix regressed.** The iteration-3 application diff is 6 lines, all inside
`#btnAddTab`; no previously fixed site was touched.

---

## 9. Numbered findings

| # | Severity | Finding |
| --- | --- | --- |
| **I3-1** | **MINOR (test coverage residual, accepted)** | The committed N1-15 no longer pins the literal handoff §6.D clause *"Cancel must leave … stored state unchanged"* in its byte-exact form. A mutation that makes the cancel branch call `saveState()` passes the new N1-15 (4/4) although it fails the old one (4/4) — see §6.5, M1. **Impact:** none on this candidate — the cancel path provably performs no storage write (4/4 browser × origin, §6.4), the mutation has no data-integrity consequence, and the replacement still detects real cancel-path defects (M2, 4/4). **Recommendation:** add one assertion inside the existing `page.evaluate` that reads `localStorage.getItem('np_notebook_state')` synchronously right after the close click and compares it to the pre-edit snapshot (the verifier's probe does exactly this and it is deterministic). **Not a material failure.** |
| **I3-2** | **NIT (record accuracy)** | Implementation record §13 describes the N1-15 rewrite as *"a strengthening, not a weakening"*. Measured, the replacement **is** stronger on the properties it now asserts (notebook set, active selection, cell-id structure, sibling content, prompt text, positive persistence of the edit) but **narrower** on one property (the byte-exact payload identity), i.e. it is not strictly a strengthening. §6.5 quantifies the difference. **Impact:** wording only; the record's *numbers* and *control results* are all exact (§4). **Recommendation:** reword §13 to "a deterministic replacement that preserves every §6.D data-preservation invariant, at the cost of no longer pinning byte-exact payload identity". |
| **I3-3** | **NIT (tooling, environmental)** | Plain `npx playwright …` hangs in this environment because npx contacts `https://registry.npmjs.org/` before running the local binary. `npx --no-install playwright …` (identical local binary, Playwright 1.65.1) works. All verifier runs used the latter. Not a candidate defect and not present in CI (`npm ci` + `npx playwright install` then `npx playwright test`, where npx resolves the local binary from `node_modules/.bin`). |

**No material failures were found.** No test was weakened in a way that hides a defect; no scope
creep; no blocked required scenario.

---

## 10. Remaining risks, limitations, and coder claims not independently reproduced

**Coder claims independently reproduced in this iteration:**

* 176/176 matrix, 88 per browser, 176/176 on a second stability run (§2.1, §2.2).
* 2/2 rollback compatibility (§2.3).
* 178 tests in 3 files; per-suite counts 32 / 12 / 1 (§2.4).
* `node tests/check-inline-syntax.mjs` → `inline script 1: OK (97572 chars)`, plus an **independent**
  `node --check` of the extracted inline block (§2.5).
* `git diff --check 8321e8c..HEAD` → exit 2 with exactly the two documented exceptions; app/spec/CI
  range clean (§2.6).
* App blob `aa41c061…`, CRLF `b7fadf94…` / 139,789 bytes / 3,745 CRLF, LF `3f2a160d…` / 136,044 bytes
  (§3).
* Pre-fix control `172dbca`: **32 failed / 8 passed of 40** (iteration-3 specs) and **28 failed /
  8 passed of 36** (iteration-2 specs), plus FAIL-4a **12/12** with `--repeat-each=3` (§4.1, §4.2).
* Baseline control `8321e8c`: **124 failed / 52 passed of 176** and **20 failed / 20 passed of 40**
  for the `FAIL-*` decomposition, with the exact per-test attribution (§4.3).
* Iteration-1 baseline control: **104 failed / 32 passed of 136** (§4.4).
* Baseline passing set matches the record's Phase-0 table exactly (§4.5).
* NEW-4 regression test fails 4/4 on `172dbca` and 4/4 on `8321e8c`, passes 4/4 on the candidate (§4.6).
* N1-15/N1-16 `--repeat-each=5` on both browsers and both origins → **40/40** (§4.7).
* `package.json` declares no `dependencies` key; no new dependency (§3).
* No output persistence, no storage-key change beyond `np_notebook_state_recovery`, additive
  `schemaVersion: 1`, legacy payloads load (§7.6).
* No Phase-2 security work, no Studio-Bus change, no execution-engine change (§7.5).
* The pinned plan and the baseline fixture are unmodified / byte-identical (§3).

**Coder claims NOT independently reproduced (all non-material):**

1. The record's §5 wording *"the record's 26/10 figure was too weak and did not reproduce"* is a
   historical statement about a superseded run; the verifier reproduced the **corrected** figures
   (28/8 of 36, 32/8 of 40, 12/12) and confirms the old 26/10 is not the reproducible value.
2. The record's §5 mention that "the earlier iteration-2 control measured 20 passed / 16 failed of 36
   with the same decomposition" (iteration-2 specs against the baseline) was **not** re-run; it is a
   superseded historical figure superseded by the iteration-3 decomposition, which was reproduced.
3. The record's §5 supplementary "Chrome 68/68 and Edge 68/68" run (iteration-1 suite, system
   channels) was **not** reproduced — out of the required matrix, and the record itself states it was
   not re-run in iteration 2 and is not CI-covered.

**Residual limitations carried forward (unchanged from iterations 1 and 2, all honestly recorded in
§9 of the implementation record):**

* The real OS File System Access picker cannot be driven by automation; picker/write scenarios use
  labelled API-boundary doubles. Browser-specific picker behaviour is unverified by automation.
* Real Pyodide/Python execution and the SQL engine were not exercised in the Phase 1 matrix (both
  download multi-MB runtimes from CDNs). Out of Phase 1 scope.
* WebKit was not run (not installed) and is out of matrix per handoff §9.
* The GitHub Actions workflow was never executed on `ubuntu-latest`; it was reviewed statically only.
  **NOT VERIFIED.**
* The rollback spec is not CI-covered (only the two Phase 1 specs are). Minor, unchanged.
* The app depends on CDN-hosted libraries and is not offline-capable (pre-existing condition).
* The `npx` registry-contact hang (§I3-3) is environmental and specific to this workstation.

---

## 11. Conclusion

All five iteration-2 findings are closed and independently reproduced:

* **NEW-4** (silent, permanent data loss when a new notebook tab was created) is fixed at the only
  remaining stale-read site, and the new regression test is a genuine defect reproducer — it fails
  4/4 on the pre-fix candidate **and** 4/4 on the pinned baseline, and passes 4/4 on the candidate.
* **NEW-3** (latent autosave race in N1-15/N1-16) is fixed; the two tests are deterministic across
  40/40 repeated executions on both browsers and both origins, and across two full green matrices.
* **NEW-1 / NEW-2 / NEW-5** (record accuracy) are corrected, and every corrected figure —
  28/8 of 36, 32/8 of 40, 12/12, 124/52 of 176, 20/20 of 40, 104/32 of 136 — reproduces **exactly**.
* The **N1-15 rewrite is a legitimate adaptation to the autosave race, not an unacceptable
  weakening**: the removed assertion encoded a non-invariant that handoff §6.B makes impossible to
  hold over any unbounded window (the iteration-2 QA/QC measured it as 7/16 failures), every
  data-preservation property §6.D enumerates is still asserted deterministically, two of them more
  strongly than before, and the product behaviour the assertion stood for is intact and was verified
  independently (the candidate's cancel performs no storage write — 4/4 browser × origin).
* All iteration-1 findings **FAIL-1 … FAIL-11** remain fixed (or accepted, for FAIL-3), the
  iteration-3 application diff is 6 lines confined to `#btnAddTab`, and no scope creep, no new
  dependency, no output persistence and no out-of-scope behaviour change was found.

The full acceptance matrix is green and stable (176/176 twice, 88 per browser, 2/2 rollback,
178 listed), the hash/blob/count identity of the candidate reproduces exactly, the suite contains no
skips, no fakes and no weakened assertions, and every required scenario was executed — **nothing was
blocked**. The two open findings (I3-1, I3-2) are a minor coverage residual and a wording nit in the
implementation record; neither affects the correctness of the fixed behaviour, and I3-1 is
documented here with the exact evidence and a concrete recommendation.

Gate G1 can be accepted on this candidate.

VERDICT: PASS
