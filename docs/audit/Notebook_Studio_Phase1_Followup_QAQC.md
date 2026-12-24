# Notebook Studio — Phase 1 follow-up batch: independent QA/QC report

Reviewer role: **QA/QC** (independent of the coder). Reviewer did not write any app or test code.
Date: December 2, 2026. Repository: `C:\Git\notebook_studio`, branch `wp/phase1`.

Candidate under review: `HEAD = 67acdbb` (app+tests `472b58c`, docs `67acdbb`), prior closed baseline `54f6c1f`.

> **EDITORIAL NOTICE (added by the I5-1 re-verification pass, December 2, 2026 — commit `5af9536` was
> the candidate).** Sections **1–11 below are the original report exactly as committed in `83a9e7f`
> and are left unrewritten**. A later pass re-verified the batch after the orchestrator found a
> durability defect that this report had **missed**; that re-verification, the disclosure of the miss
> and the final verdict are in **§12**. Where §12 contradicts or supersedes §1–§11, **§12 governs**.
> In particular §4.2 (F2 verdict) and the §7 probe P8 row describe the *pre-remediation* behavior and
> are superseded by §12.2.

---

## 1. Verdict

**PASS** — with one disclosed coverage gap (N1-38 / F5) and three non-material observations.
No material defect was found. No blocking defect. Acceptance is **not** declared here; an independent
auditor reviews this report.

| Item | Result |
| --- | --- |
| F1 per-notebook unsaved-to-file tracking | **PASS** (implemented per handoff §1; covered) |
| F2 UI route to clear a `reason:'repaired'` envelope | **PASS** |
| F3 honest recovery-mode import toast | **PASS** (three-way wording; real-failure branch preserved) |
| F4 honest failure if the editor→model sync throws | **PASS** |
| F5 close during a pending native write | **PASS (code) / coverage gap disclosed in §8.2** |
| F6 CI | **PASS** |
| Identity & evidence reproducibility | **PASS** (every number in record §15 reproduced exactly) |
| Test anti-tautology (no weakened/removed assertion) | **PASS** (tests diff is 324 insertions / 0 deletions) |
| Negative-control (old app vs new rows) | **PASS** (10/10 new rows fail on `54f6c1f`) |
| Scope confinement | **PASS** |

---

## 2. Identity, tree state and scope of the review

### 2.1 Commands and exact output

```
> git status --short
(no output — clean tree; only gitignored node_modules/, playwright-report/, test-results/ present)

> git log --oneline -4
67acdbb Phase 1 follow-up record: new section 15 (register, identity, evidence, behavior change), supersession note in 11, user-visible changes in 10, unrun items in 9; cycle-log entry; track the follow-up handoff document (committed unmodified)
472b58c Phase 1 follow-up: per-notebook unsaved-to-file close tracking, preserved-recovery palette actions, honest recovery-mode import toast, sync-throw honest failure, close-during-pending-write guard, CI rollback spec (F1-F6)
54f6c1f docs: close Phase 1 evidence and G1 approval
c5554e2 Phase 1 record (QA/QC I4-1/I4-2): correct iteration-4 LF digest, delete superseded §13 clause
```

### 2.2 Application identity — independently measured, compared with record §15.5

| Quantity | Record §15.5 | Independently measured | Match |
| --- | --- | --- | --- |
| Git blob | `950098db288ace5ee28699a3d1a457bc60c889c6` | `950098db288ace5ee28699a3d1a457bc60c889c6` | yes |
| Raw (CRLF) bytes | 151,657 | 151,657 | yes |
| Raw (CRLF) SHA-256 | `58fc63990cb802f862daf1ed1e2915e3127879de2e75ed21b67266f670212cb0` | `58fc63990cb802f862daf1ed1e2915e3127879de2e75ed21b67266f670212cb0` | yes |
| CRLF line count | 3,960 | 3,960 lines (3,959 CRLF terminators, no lone LF, no lone CR) | yes |
| LF-normalized bytes | 147,698 | 147,698 | yes |
| LF-normalized SHA-256 | `0f39262653ca41d86221cd77fa5d3d77a84a36ffc5cb09044b4dc0306cfe6704` | `0f39262653ca41d86221cd77fa5d3d77a84a36ffc5cb09044b4dc0306cfe6704` | yes |
| Inline script 1 | 109,389 chars | 109,389 chars | yes |

Blob identity chain (all equal):
`git hash-object scripts/notebook-studio.html` = `git rev-parse HEAD:scripts/notebook-studio.html` =
`git hash-object` of the `git cat-file blob` bytes = `950098db288ace5ee28699a3d1a457bc60c889c6`.
The LF-normalized working file is byte-identical to the committed blob, so the working tree and the
commit agree exactly.

### 2.3 Branch hygiene

`git branch -vv` shows `wp/phase1` with **no upstream**; `git stash list` is empty; `git reflog -12`
contains only `commit:` entries — no reset / checkout / clean / push / merge. Nothing was pushed or merged.

### 2.4 Files touched by the batch

```
> git diff --name-status 54f6c1f..HEAD
M       .github/workflows/playwright.yml
M       docs/remediation/Notebook_Studio_Cycle_Log.md
A       docs/remediation/Notebook_Studio_Phase1_Followup_Handoff.md
M       docs/remediation/Notebook_Studio_Phase1_Implementation_Record.md
M       scripts/notebook-studio.html
M       tests/phase1-import.spec.js
M       tests/phase1-persistence.spec.js
```

Unchanged (verified by `git diff --numstat` returning zero lines and by blob equality):
`notebook_studio_remediation_plan.md` (pinned plan, blob `9941b6ba…` at both ends),
`tests/fixtures/rollback-baseline.html` (blob `d0dddc01…` at both ends), `package.json`,
`package-lock.json` (no new dependency), and every file under `docs/audit/` (prior QA/QC reports and
the auditor decision). The binding handoff document was committed unmodified — read in full by the
reviewer and found to match the spec (sections §0–§10).

---

## 3. Verification matrix — exact commands and exact results

All commands run from `C:\Git\notebook_studio` with the repo's own `playwright.config.js`
(Chromium + Firefox × `file://` + loopback HTTP).

| # | Command | Result |
| --- | --- | --- |
| V1 | `npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox` | **228 passed (1.7m)** — 0 failed, 0 skipped, 0 flaky |
| V2 | `npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox` | **2 passed (5.2s)** |
| V3 | `npx --no-install playwright test --list` | **Total: 230 tests in 3 files** (persistence 44 × 2 origins × 2 browsers = 176; import 13 × 2 × 2 = 52; rollback 1 × 2 = 2) |
| V4 | `npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-31\|N1-32\|N1-33\|N1-34\|N1-35\|N1-38" --repeat-each=5` | **140 passed (1.5m)** |
| V5 | `node tests/check-inline-syntax.mjs` | `inline script 1: OK (109389 chars)` |
| V6 | `git status --short` | empty (clean) |
| V7 | `git hash-object scripts/notebook-studio.html` | `950098db288ace5ee28699a3d1a457bc60c889c6` |

V1–V5 reproduce record §15.4 exactly (only the wall-clock durations differ from the coder's run, which
is a machine-speed difference, not a result difference). The per-file arithmetic quoted in record §15.4
(44 / 13 / 1 tests) was re-derived independently from `--list` and is correct.

**Pre-existing rows re-verified green inside V1** (not skipped, not relaxed): N1-01…N1-18, N1-19…N1-26b,
N1-27/28/29a/29b, N1-30, FAIL-1 ×5, FAIL-4 ×2, FAIL-5, FAIL-9 ×2, the three **AUD-1** rows
(`AUD-1 recovery: edit + tab switch + switch back…`, `…close inactive tab…`, `…Load Polyglot Demo…`),
and the specifically protected rows **N1-15 / N1-16 / N1-17**.

---

## 4. Code review of F1–F6 against the handoff

Reviewed line by line on `scripts/notebook-studio.html` at `HEAD` (blob `950098db…`).

### 4.1 F1 — per-notebook unsaved-to-file tracking (handoff §1)

| Requirement | Result | Evidence (file:line) |
| --- | --- | --- |
| `const unsavedNotebookIds = new Set()` beside the other state vars | PASS | `scripts/notebook-studio.html:1685` |
| `recordChange()` adds `activeNotebookId` **in addition to** setting `stateDirty` | PASS | `:1760-1769` — `editSerial++`, `stateDirty = true`, `unsavedNotebookIds.add(activeNotebookId)`, `setSaveStatus(true)`, `scheduleAutosave()` |
| Flag set only on **real** changes | PASS | `recordChange()` is called from exactly the 8 mutation sites (`:2418` CodeMirror `change`, `:2443` language change, `:2461` clear-output, `:2521` add-cell, `:2542` move-cell, `:2556` delete-cell, `:2569` quick-add, `:3732` incoming Studio Bus transfer). All are genuine model mutations; no read-only path calls it. |
| Additive top-level `unsavedNotebookIds` in the payload; **`schemaVersion` stays 1** | PASS | `:1818` `schemaVersion: SCHEMA_VERSION` (unchanged); `:1823-1825` `unsavedNotebookIds: notebooks.filter(n => unsavedNotebookIds.has(n.id)).map(n => n.id)` — top-level, sibling of `activeId`/`notebooks` |
| `loadState()` restores the set **after** notebooks/activeNotebookId are assigned; only **string** ids that exist in the loaded notebooks; garbage/non-arrays ignored | PASS | `:2074-2079` (restore call site) + `:2031-2039` `restoreUnsavedNotebookIds()`: `Array.isArray(parsed.unsavedNotebookIds)` gate, `typeof id === 'string' && notebooks.some(n => n.id === id)` filter |
| Repair path uses the same restore | PASS | `:2079` is executed **before** the `result.repairs.length` branch at `:2080`, so both the clean and the repaired load share it; an id belonging to a dropped notebook is correctly discarded (the dropped id is not in `notebooks`) |
| Recovery mode loads a fresh workspace with an empty set | PASS | `:2048-2050`, `:2056-2058`, `:2063-2065`, `:2069-2072` all call `loadFreshWorkspace()`, which clears the set at `:2022` |
| `closeNotebook(id)` prompts on `unsavedNotebookIds.has(id)`; `isActive && stateDirty` removed | PASS | `:2291` `if (unsavedNotebookIds.has(id)) {` — the old `if (isActive && stateDirty)` is gone (it is among the removed lines of the app diff, §5.1) |
| Prompt wording contains `unsaved changes` **and** says the changes are not saved to a file **and** that closing removes the notebook from the workspace and browser storage | PASS | `:2292` — `“… has unsaved changes that are not saved to a file.\n\nClosing it removes the notebook from the workspace and from browser storage. Save it to a .nb file first (Save / Save As) if you want to keep it.\n\nClose without saving?”` (contains `unsaved changes`, `not saved to a file`, `browser storage`, `removes the notebook from the workspace`) |
| On removal, the id is deleted from the set **before** `saveState()` | PASS | `:2302` `unsavedNotebookIds.delete(id)` precedes `:2306` `saveState()` |
| Clear only on a delivered `.nb` save: `downloadNotebookBackup()` | PASS | `:3541` `unsavedNotebookIds.delete(nb.id)` after `downloadFile(...)` |
| Clear only on a delivered `.nb` save: `saveNotebookNativeOrFallback()` — native success | PASS | `:3570` (bound-handle branch) and `:3623` (Save As branch), both guarded by `editSerial === serialAtSnapshot` |
| …on the download-fallback paths | PASS | `:3579`, `:3593`, `:3605` (all guarded by `editSerial === serialAtSnapshot`) |
| …the no-native synchronous download path always clears | PASS | `:3638` `unsavedNotebookIds.delete(notebookId)` (no await between capture and delivery) |
| …`reportNativeSaveOutcome(serialAtSnapshot, handleName, notebookId)` clears only when `editSerial === serialAtSnapshot` | PASS | `:3655-3657` — signature extended with `notebookId`; `if (!newerEditsExist && notebookId) unsavedNotebookIds.delete(notebookId)` |
| **No** clear on `exportHtml` / `exportIpynb` / `exportMarkdown` | PASS | `:2993-3012`, `:3014-3036`, `:3046-3060` contain no `unsavedNotebookIds` reference (verified by grep: the only `unsavedNotebookIds.delete` call sites are `:3541`, `:3570`, `:3579`, `:3593`, `:3605`, `:3623`, `:3638`, `:3657`) |
| **No** clear on a stale snapshot | PASS | every clear except `:3638` is guarded by `editSerial === serialAtSnapshot`; verified behaviourally by probe **P11** (a newer edit during a pending native write keeps the flag and still prompts) |
| New / imported / demo notebooks are clean | PASS | `createNotebook()` (`:1701`), `btnAddTab` (`:2311-2324`), `applyImportedNotebooks()` (`:3375-3406`) and `loadStarterNotebook()` (`:1716-1729`) never add to the set; verified by probe **P12** (persisted `unsavedNotebookIds === []` after new + import + demo) |
| `stateDirty`, status text, autosave/flush behaviour unchanged | PASS | `scheduleAutosave()` (`:1771-1778`), `flushAutosave()` (`:1780-1789`), `setSaveStatus()` (`:2089-2107`) are byte-identical to `54f6c1f` (not in the diff) |
| No output persistence | PASS | the persisted cell shape at `:1830-1838` still carries only `id/type/language/content/executionCount` — no `output` field |
| Storage keys unchanged | PASS | `STATE_KEY`, `RECOVERY_KEY`, `np_theme`, `np_layout_width`, `TRANSFER_QUEUE_KEY` — no new key; probe **P13** asserts the key set contains nothing outside the four pre-existing keys |

**F1 verdict: PASS.** Every clause of handoff §1 is implemented as specified.

### 4.2 F2 — UI route to clear a `reason:'repaired'` envelope (handoff §2)

| Requirement | Result | Evidence |
| --- | --- | --- |
| Helper to read a valid preserved envelope (`type`, string `raw`, string `capturedAt`, string `reason`) | PASS | `:2160-2175` `readPreservedRecoveryEnvelope()` — every field type-checked; `JSON.parse` failure caught |
| Download the exact `raw` bytes as `notebook-studio-storage-recovery-<stamp>.json` | PASS | `:2177-2187` — `downloadFile(envelope.raw, 'notebook-studio-storage-recovery-' + stamp + '.json', 'application/json')`, `stamp = envelope.capturedAt.replace(/[:.]/g,'-')`. Byte-exactness and filename shape verified by probe **P15** |
| Clear after an explicit `window.confirm`; removes **only** `RECOVERY_KEY`, never `np_notebook_state`; honest toast | PASS | `:2189-2208` — the confirm text (`:2196`) explicitly states the workspace is not affected; only `localStorage.removeItem(RECOVERY_KEY)` is called (`:2200`); toast `Preserved storage backup removed — np_notebook_state was not touched` (`:2207`). Verified by **N1-37** and probe **P8** (the workspace stays intact and still writable afterwards) |
| `registerRecoveryCommands()` keeps the two recovery-mode commands when `recoveryInfo` is set, and otherwise registers `Download preserved storage backup` / `Clear preserved storage backup` when a valid envelope exists | PASS | `:3901-3932` |
| Marked commands are removed from `COMMANDS` after a successful clear **or** after `discardRecoveryAndStartFresh()` | PASS | `:2115-2123` `recoveryCommandRefs` / `removeRecoveryCommands()`; called at `:2145` (after discard) and `:2206` (after clear). Verified by **N1-37** and probe **P14** (recovery-mode discard also removes the commands) |
| An unparseable/garbage `RECOVERY_KEY` value is treated as absent | PASS | `:2172-2174` catch → `null`; the value is *not* silently deleted (probe **P9**, four malformed shapes: not-JSON, wrong `type`, missing `reason`, non-string `raw` → no palette command offered, no pageerror, the raw value left in place for devtools inspection, as the handoff requires) |

**F2 verdict: PASS.**

### 4.3 F3 — honest recovery-mode import toast (handoff §3)

`:3392-3404` — three-way branch exactly as specified: `persisted` → `Opened notebook: <fileName>`;
`recoveryInfo` → `Opened "<fileName>" — storage not written (recovery mode)`;
otherwise → `Opened "<fileName>" in memory — browser save failed`.
The third (real-failure) branch is **not** damaged — the pre-existing row **FAIL-5** (native open with a
failing browser write → toast contains `in memory` and `browser save failed`) is unchanged and green.
**PASS** (covered by N1-39 and FAIL-5).

### 4.4 F4 — honest failure if the editor→model sync throws (handoff §4)

| Requirement | Result | Evidence |
| --- | --- | --- |
| `saveState()` wraps `syncActiveEditorsToModel()` in its own `try/catch` | PASS | `:1806-1814` |
| Keeps `stateDirty = true`, updates the status to dirty | PASS | `:1809-1810` `stateDirty = true; setSaveStatus(true);` → status text `Unsaved changes` |
| Logs an app error and shows a toast stating the editor contents could not be read and **nothing was saved**; no browser-save-failure claim, no success claim | PASS | `:1811-1812` — `logError('Storage', 'Editor contents could not be read: … — nothing was saved', '')` and `showToast('Editor contents could not be read — nothing was saved')`. The toast contains neither `save failed` nor a success claim (asserted by N1-35) |
| Returns `false` without touching `np_notebook_state` | PASS | `:1813 return false;` — the `localStorage.setItem(STATE_KEY, …)` at `:1842` is unreachable from the catch; N1-35 asserts `np_notebook_state` is byte-identical to the seeded payload |
| Direct call sites still propagate | PASS | `syncActiveEditorsToModel()` is called **directly** (not through `saveState()`) at `:1721` (loadStarterNotebook), `:2264` (switchNotebook), `:2287` (closeNotebook), `:2317` (new tab), `:2513`/`:2538`/`:2554`/`:2567` (cell ops), `:2995`/`:3016`/`:3040`/`:3048` (exports), `:3377` (import), `:3536` (downloadNotebookBackup), `:3553` (native save), `:3728` (incoming transfer). Probe **P10** confirms the visible abort: an uncaught `pageerror` is raised, the notebook is **not** closed and nothing is written |
| A short comment says so | PASS | `:1800-1805` inside `saveState()` and `:2284-2286` inside `closeNotebook()` |

**F4 verdict: PASS.** Note the catch is placed *before* the `if (recoveryInfo) return false;` guard
(`:1815`), so recovery mode still never writes `np_notebook_state` in the failure path either.

### 4.5 F5 — close during a pending native write (handoff §5)

`:3609-3619` — the handle is bound and the chosen name applied **only if** the notebook still exists:

```js
const savedNotebook = notebooks.find(function(n) { return n.id === notebookId; });
if (savedNotebook) {
  fileHandles.set(notebookId, handle);
  savedNotebook.name = handle.name;
} else {
  fileHandles.delete(notebookId);
}
```

This is exactly the handoff's prescription; the write snapshot (`:3558`), the truthful toast
(`reportNativeSaveOutcome` → `Saved directly to disk: chosen.nb`, `:3662`) and the browser persist
(`:3624 saveState()`) are unchanged. The previously unconditional `fileHandles.set(notebookId, handle)`
is gone. **PASS (code)**, with the coverage gap disclosed in §8.2.

### 4.6 F6 — CI (handoff §6)

| Requirement | Result | Evidence |
| --- | --- | --- |
| `tests/phase1-rollback.spec.js` added to the workflow's Playwright command | PASS | `.github/workflows/playwright.yml:26` — `npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js tests/phase1-rollback.spec.js` |
| Comment recording the deliberate matrix decision (Chromium+Firefox committed; WebKit installed/runnable but supplementary, not in CI) | PASS | `.github/workflows/playwright.yml:23-25` |
| Triggers, Node setup, browser install list, artifact upload unchanged | PASS | the workflow diff is `4 insertions / 1 deletion`, and the single deletion is the old `run:` line. `on:` (push/PR on `wp/phase1`), `setup-node@v4` (`lts/*`), `npm ci`, `npx playwright install --with-deps chromium firefox`, `upload-artifact@v4` are byte-identical |

**F6 verdict: PASS.** (The CI run itself has never been executed — see §10.)

---

## 5. Test quality / anti-tautology review

### 5.1 The tests diff is purely additive

```
> git diff --numstat 54f6c1f..HEAD -- tests/
35      0       tests/phase1-import.spec.js
289     0       tests/phase1-persistence.spec.js
```

**Zero deleted lines, zero modified lines** across the whole `tests/` tree. Therefore:

- no assertion was weakened, relaxed, skipped, deleted or reordered;
- N1-15 / N1-16 / N1-17 and the three AUD-1 rows are **byte-identical** to `54f6c1f`;
- `tests/helpers.js` and `tests/fixtures/rollback-baseline.html` are untouched (not in the diff), so
  the labeled API-boundary doubles are the pre-existing ones only.

For completeness, the **entire** set of removed lines in the app file (21 lines) was reviewed and every
one is accounted for by an F1–F6 change: the unwrapped `syncActiveEditorsToModel()` call, the
`isActive && stateDirty` condition and its old confirm text, the old two-way import toast, the
unconditional `fileHandles.set` / unconditional rename, the two un-extended
`reportNativeSaveOutcome(...)` call sites and its old signature, and the old
`registerRecoveryCommands()` body. No behaviour was silently dropped.

### 5.2 Skip / only / fixme / todo scan

```
> Select-String -Path tests/*.js -Pattern "\.skip|\.only|\.fixme|\.todo|test\.fail|test\.fixme|describe\.skip"
(no matches)
```
and the same scan over the **added** lines of the tests diff returns only the English words
"survives / Only / not resurrected" inside comments — no test modifier. `forbidOnly` is already
`!!process.env.CI` in `playwright.config.js`.

### 5.3 No new test hook in the app

```
> git diff 54f6c1f..HEAD -- scripts/notebook-studio.html | Select-String "^\+" | Select-String "window\."
+    if (!window.confirm('Remove the preserved storage backup …
+      const confirmed = window.confirm('“' + target.name + '” has unsaved changes …
```
The only new `window.*` usages are two `window.confirm` calls. The app's IIFE stays closed: no
`window.__*` test hook, no exported function, no `data-testid`. The pre-existing `window.dismissError`,
`window.copyErrorText` and `window.nbVars` are unrelated UI/legacy globals from before this batch.

### 5.4 Doubles used by the new rows are all pre-existing and labeled

`installNoPicker` (N1-32), `installSaveDouble` + `holdNativeClose`/`releaseNativeClose` (N1-38),
`installOpenDouble` (N1-39). All three exist in `tests/helpers.js` at `54f6c1f` unchanged and are
labeled as API-boundary doubles in their comments, which the handoff §0 permits (OS pickers, writable,
storage denial). No new double was introduced; `tests/helpers.js` is unmodified.

---

## 6. Negative control (out-of-tree, old app + new rows)

Built per instruction **without touching the branch** (no checkout / reset / worktree): a temp
directory `%TEMP%\opencode\nb-control-54f6c1f` containing

- `scripts/notebook-studio.html` = the `54f6c1f` blob (`f0dae4680f4706fa756a49918dbd411053728418`),
  converted to the repo's CRLF working-tree form — `git hash-object` on the control file reproduces the
  `54f6c1f` blob exactly, so the control app is byte-faithful;
- `tests/phase1-persistence.spec.js` + `tests/phase1-import.spec.js` = the **new** (HEAD) specs;
- `tests/helpers.js`, `tests/fixtures/rollback-baseline.html`, `playwright.config.js`, `package.json` copied;
- `node_modules` → **junction** to `C:\Git\notebook_studio\node_modules` (nothing installed).

### 6.1 Control result — all ten new rows fail on `54f6c1f`

```
> npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js \
    --grep "N1-31|N1-32|N1-33|N1-34|N1-35|N1-36|N1-37|N1-38|N1-39" --project=chromium --project=firefox
Total: 40 tests in 2 files
  40 failed
```
(10 rows × 2 origins × 2 browsers = 40 executions, 0 passed, 0 skipped.)

### 6.2 Negative-control matrix

| Row | Expected on `54f6c1f` | Observed on `54f6c1f` | Distinguishing evidence captured |
| --- | --- | --- | --- |
| N1-31a | fail (no prompt after autosave) | **FAIL** ✓ | `expect(dialogs.length).toBe(1)` → received `0` (`:1018`) |
| N1-31b | fail (no prompt after autosave) | **FAIL** ✓ | `expect(dialogs.length).toBe(1)` → received `0` (`:1045`) |
| N1-32 | fail (no flag field / flag behaviour) | **FAIL** ✓ | `expect(stored.unsavedNotebookIds).toEqual([])` → received `undefined` (`:1075`) |
| N1-33 | fail (inactive close does not prompt) | **FAIL** ✓ | `expect(dialogs.length).toBe(1)` → received `0` (`:1106`) |
| N1-34 | fail (no flag persisted) | **FAIL** ✓ | `expect(stored.unsavedNotebookIds).toEqual(['nbA'])` → received `undefined` (`:1139`) |
| N1-35 | fail (no honest failure) | **FAIL** ✓ | `expect(toast).toContain('nothing was saved')` → received `""` (`:1172`) — on the old app the sync throw escaped as an unhandled error, the app wrote nothing but also never said "nothing was saved" |
| N1-36 | fail (no repaired commands) | **FAIL** ✓ | `page.waitForEvent('download')` timed out after 15 s — the palette offered no `Download preserved storage backup` (`:1189`+ block) |
| N1-37 | fail (no repaired commands) | **FAIL** ✓ | `expect(dialogs.length).toBe(1)` → received `0` (`:1235`); the command did not exist |
| N1-38 | may pass (handle leak not observable through the UI) | **FAIL only on the F1 assertion** — see §8.2 | the F5-specific assertions all passed on the old app; the row failed solely at `expect(stored.unsavedNotebookIds).toEqual([])` (`:1277`) → received `undefined` |
| N1-39 | fail (old wording) | **FAIL** ✓ | `expect(toast).toContain('recovery mode')` → received `"Opened \"recovery-open.nb\" in memory — browser save failed"` (`:361`) |

**Conclusion of the control:** nine of the ten new rows are genuine behavioral reproducers — they fail
on the exact prior revision and pass on the candidate. N1-38 is the single exception and is reported
honestly in §8.2 rather than being counted as a defect reproducer.

---

## 7. Independent adversarial probes (written by the QA reviewer, outside the committed suite)

Location: `%TEMP%\opencode\nb-qa-probes` (own copy of the app, own copy of `helpers.js`, junction to
the repo's `node_modules`, own `playwright.config.js`). **No repo file was created or modified.**

```
> npx --no-install playwright test tests/qa-probes.spec.js --project=chromium
  46 passed (29.7s)
> npx --no-install playwright test tests/qa-probes.spec.js --project=firefox
  46 passed (35.4s)
```
23 probe scenarios × 2 origins = 46 executions per browser, **92/92 passed**, zero pageerrors.

| Probe | Scenario | Type | Result |
| --- | --- | --- | --- |
| P1 | Legacy payload **without** `unsavedNotebookIds` → loads 2 tabs, close is **silent**, persisted field materialises as `[]` | automation | PASS |
| P2a | `unsavedNotebookIds` = `"not-an-array"` → ignored, close silent | automation | PASS |
| P2b | `unsavedNotebookIds` = `[42, null, {id:'nbA'}, ['nbA'], 'does-not-exist']` → ignored, close silent, no pageerror | automation | PASS |
| P2c | `unsavedNotebookIds` = `['nbB','ghost-id']` → the **existing** id **does** force the prompt; the unknown id is ignored | automation | PASS |
| P3 | edit → autosave → **reload** → close still prompts, and the wording contains `unsaved changes`, `not saved to a file`, `browser storage`, `removes the notebook from the workspace` | automation | PASS |
| P4 | edit → **HTML** / **Markdown** / **ipynb** export (real dropdown, real download) → the flag survives (`unsavedNotebookIds === ['nbA']`) and the close **still prompts** (3 variants) | automation | PASS |
| P5 | edit → `.nb` **download** save → download carries the edit, flag cleared, close **silent** | automation | PASS |
| P6 | edit **A**, switch to B, close **inactive A** → prompt appears **exactly once**, both tabs kept, A's edit intact | automation | PASS |
| P7 | corrupt payload → recovery mode → edit → autosave → `np_notebook_state` **byte-identical** to the corrupt raw; recovery envelope intact with `reason:'parse_error'` | automation | PASS |
| P8 | repaired envelope → `Clear preserved storage backup` (confirm accepted) → recovery key gone, `np_notebook_state` byte-identical, **workspace intact and still writable** afterwards | automation | PASS |
| P9 | 4 malformed recovery-key shapes (not-JSON / wrong `type` / missing `reason` / non-string `raw`) → treated as **absent** (no palette command), value not silently deleted | automation | PASS |
| P10 | F4 direct call site: a throwing `getValue` + closing a tab → **uncaught `pageerror`**, the close is **aborted** (2 tabs remain), nothing written | automation | PASS |
| P11 | F1 stale-snapshot rule: newer edit **during** a pending native write → toast `newer edits remain in browser only`, the flag is **kept** (`['nbA']`), close still prompts | automation | PASS |
| P12 | new notebook (toolbar `+`), imported notebook (labeled open double) and demo notebook (real palette command) → all **clean**; persisted `unsavedNotebookIds === []`; closing the demo tab is silent | automation | PASS |
| P13 | storage key set after an edit → contains **no key** outside `np_layout_width / np_notebook_state / np_theme / np_notebook_state_recovery` | automation | PASS |
| P14 | recovery-mode **discard** → the two recovery-mode palette commands are gone afterwards | automation | PASS |
| P15 | preserved-backup download → **byte-exact** `raw` and filename `notebook-studio-storage-recovery-<stamp>.json` (no `:` in the name, no doubled `.json`) | automation | PASS |
| P16 | close during a pending write → no `chosen.nb` tab, the remaining notebook keeps its own name, storage holds only `beta.nb` | automation | PASS |

### 7.1 Items reasoned from code rather than automated

| Item | Why it is code-reasoned, not automated | Conclusion |
| --- | --- | --- |
| The F5 handle leak (`fileHandles.set` on a removed id) | `fileHandles` lives inside the app's IIFE and is not reachable from the page context; there is no observable UI difference (see §8.2) | The old code did leak (`fileHandles.set(notebookId, handle)` ran unconditionally); the new code does not. Verified by reading `:3609-3619`. |
| "The old code leaked" | Not observable — `fileHandles` is not exported | Verified by reading the `54f6c1f` blob (`git show 54f6c1f:scripts/notebook-studio.html`) |
| `unsavedNotebookIds` is in-memory only and never written to any other key | `localStorage.setItem` call sites enumerated by grep: `:1555` (theme), `:1842` (state), `:1873` (recovery), `:3322` (layout), `:3693` (transfer queue). The flag can only reach `:1842` | No secondary persistence path exists |
| `recordChange()` cannot mis-attribute an edit to the wrong notebook | The `cm.on('change')` handler is bound only to editors created by `renderCells()` for the **active** notebook; `renderCells()` clears `cellInstances` and rebuilds on every switch | No path exists for an inactive notebook's editor to fire `recordChange()` |
| `recordChange()` cannot add a `null`/bogus id | `activeNotebookId` is assigned only from real notebook ids (`:1724`, `:2021`, `:2075`, `:2268`, `:2304`, `:2320`, `:3385`); even a `null` would be filtered out by `notebooks.filter(...)` at `:1823` | Harmless by construction |
| The autosave cannot spam the F4 failure toast | `scheduleAutosave()` (`:1771-1778`) is a **one-shot** debounce, not an interval; a retry happens only on the next edit | Bounded |

---

## 8. Defects and observations

### 8.1 Material defects

**None found.** No file:line defect that violates the handoff, the binding constraints, or the
acceptance criteria of handoff §10.

### 8.2 Coverage gap (disclosed, not a defect) — N1-38 does not discriminate F5

**Finding.** On the `54f6c1f` control, N1-38 failed **only** at the F1 assertion
(`expect(stored.unsavedNotebookIds).toEqual([])` → `undefined`, `tests/phase1-persistence.spec.js:1277`).
Every F5-specific assertion in the row — "the notebook is not resurrected", "storage holds only the
remaining notebook", "no `chosen.nb` tab appears", "the toast still reports the disk save truthfully",
"no pageerror" — **passed on the old app**. To prove this cleanly I made an out-of-tree copy of the
control spec with only that one F1 assertion removed:

```
> npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-38" --project=chromium --project=firefox
  ok 1 [chromium] … @http  N1-38 … (7.2s)
  ok 2 [chromium] … @file  N1-38 … (7.2s)
  ok 3 [firefox] … @file  N1-38 … (8.5s)
  ok 4 [firefox] … @http  N1-38 … (8.5s)
  4 passed (11.5s)
```

**Why.** The F5 defect is a `fileHandles` entry bound to an id that no longer exists. `fileHandles` lives
inside the app's IIFE and is never read for an id that is not the active notebook, so the leak has no
user-visible symptom: it retains a `FileSystemFileHandle` for a removed notebook (a memory/lifetime
leak) and would only misdirect a later write if an id were ever reused. It is therefore **not
observable through the UI** and cannot be reproduced by a black-box row.

**Is the fix still justified?** Yes, on three grounds:
1. the old code was objectively wrong (`fileHandles.set(notebookId, handle)` ran for a notebook that had
   been closed, and the rename was applied to a non-existent notebook object);
2. the new code matches the handoff §5 prescription verbatim and is strictly safer (it also deletes a
   stale entry);
3. the `else` branch (`fileHandles.delete(notebookId)`) **is** executed by N1-38, so the corrected code
   path is exercised — but the row would still pass if the fix were reverted.

**Coverage status.** F5 is covered by **code review only**, not by a discriminating regression row. The
committed N1-38 is **regression coverage** (it pins the no-resurrection / truthful-toast / storage
behaviour so a future change cannot silently break it), not a defect reproducer. A discriminating test
would require exposing the internal handle map (forbidden: the app's IIFE must stay closed, handoff §0),
or a deterministic id-reuse scenario. The auditor may wish to note this as residual risk for Phase 2
native-I/O work. I do **not** consider this a defect in the candidate.

### 8.3 Minor observations (non-material, documented by the coder)

| # | Observation | Location | Assessment |
| --- | --- | --- | --- |
| OBS-1 | The three **download-fallback** branches of `saveNotebookNativeOrFallback()` clear the flag in memory but do **not** call `saveState()`, so the persisted payload may still list the id until the next save. A reload in that window restores the flag and produces a **spurious** close prompt. | `scripts/notebook-studio.html:3579`, `:3593`, `:3605` | Not a handoff violation (handoff §1.6 only requires clearing on the fallback paths). Conservative direction (a prompt where none is needed), self-healing on the next save, and **explicitly documented** in record §15.1 ("Minor asymmetry (documented)"). Recorded as an observation only. |
| OBS-2 | The F1 flag can be inherited by an imported notebook that reuses an id still present in the set. | `scripts/notebook-studio.html:3375-3406` | Accepted and documented in record §15.1. Worst case: one spurious prompt. |
| OBS-3 | The F4 catch fires before the `if (recoveryInfo) return false;` guard, so in recovery mode a throwing editor read yields the F4 toast instead of the recovery-mode silence. | `scripts/notebook-studio.html:1806-1815` | Honest and arguably better; storage is still never written. Not a defect. |
| OBS-4 | The record's §15.4 wall-clock durations (2.1 m / 1.5 m / 5.3 s) differ slightly from the reviewer's (1.7 m / 1.5 m / 5.2 s). | record §15.4 | Machine-speed difference only; the pass/fail totals, the test counts and the identity are identical. |

---

## 9. Scope compliance

| Constraint (handoff §0, §10.4) | Result | Evidence |
| --- | --- | --- |
| No Phase 2 security work (no sanitizer, no iframe isolation) | PASS | the app diff contains no `sanitiz`/`iframe`/`srcdoc` occurrences |
| No execution-engine change | PASS | `runCell` and the engines are not in the diff |
| No Studio Bus protocol change | PASS | the diff contains no `studioBus`/transfer occurrences; `handleIncomingTransfer` and `sendToStudio` untouched |
| No output persistence | PASS | persisted cell shape unchanged (no `output` field); no new storage write path |
| No new dependency | PASS | `package.json` / `package-lock.json` diff = 0 lines |
| Single-file HTML distribution preserved | PASS | one file, no new asset, no build step; `node tests/check-inline-syntax.mjs` → OK |
| Storage keys unchanged | PASS | probe **P13**; grep of `localStorage.*` call sites shows no new key |
| Transfer contract unchanged | PASS | not in the diff |
| Pinned plan untouched | PASS | blob `9941b6ba…` identical at `54f6c1f` and `HEAD` |
| Rollback fixture untouched | PASS | blob `d0dddc01…` identical at `54f6c1f` and `HEAD`; rollback spec 2/2 green |
| No existing assertion weakened/skipped/deleted | PASS | `tests/` diff = 324 insertions / **0 deletions** |
| No new `window.*` test hook; IIFE closed | PASS | §5.3 |
| No push / merge / reset / clean / checkout / stash | PASS | §2.3 |
| Records updated: record §15 (new), §11 (supersession note, history kept), §10 (user-visible), §9 (unrun items), cycle log | PASS | record §15 at `:358-445`; §11 supersession block at `:321-327` with the historical text retained; §10 additions at `:312-317`; §9 CI row at `:286`; cycle-log entry added |
| The two deleted lines in the record are supersessions that keep the original text | PASS | the header line and the §9 CI row were extended, not dropped |

---

## 10. Blocked / unverified items (blocked ≠ passed)

These are **blocked**, not passed. They are carried forward unchanged from record §9 and are stated here
so that no one reads this report as covering them.

| Item | Status | Reason |
| --- | --- | --- |
| GitHub Actions CI run on `ubuntu-latest` | **BLOCKED — never executed** (not locally, not on the runner) | The workflow is only statically reviewed here (triggers, Node setup, browser install list, artifact upload and the Playwright command verified by diff). The handoff §7/F6 requirement is satisfied in the file; the runner behaviour is unverified. |
| WebKit | **BLOCKED — supplementary, outside the committed matrix** | Not re-run by the reviewer on this candidate. The committed matrix is Chromium + Firefox per handoff §9, and that decision is now recorded in the workflow comment. |
| Real OS File System Access picker behaviour (no API double) | **BLOCKED — automation-unverifiable** | Only labeled API-boundary doubles (`installSaveDouble`, `installOpenDouble`, `installNoPicker`) can drive the pickers. Browser-version-specific picker behaviour remains unverified. |
| Pyodide / Python and SQL execution engines | **BLOCKED — out of scope, code untouched** | Both lazily download multi-MB runtimes from CDNs. Not exercised by this batch. |
| CDN dependency / offline capability | **BLOCKED — unchanged, not exercised** | No CDN behaviour is asserted by this batch. |
| The CI workflow's `npm ci` on a clean runner | **BLOCKED** | Needs the runner; the local `node_modules` is a pre-existing install. |

Nothing in this batch is claimed as verified in the "blocked" rows above.

---

## 11. Conclusion

- Every F1–F6 change is implemented as the binding handoff specifies, and every pre-existing row
  (including N1-15 / N1-16 / N1-17 and the three AUD-1 rows) is green and **byte-unchanged**.
- The identity, the test counts and every number in record §15 reproduce exactly from an independent
  measurement.
- The `tests/` diff is purely additive (324 / 0): nothing was weakened, skipped, relaxed or deleted.
- Nine of the ten new rows are genuine behavioral reproducers (they fail 40/40 on the exact prior
  revision); the tenth (N1-38) is honestly reported as **regression coverage** for F5 rather than a
  defect reproducer, with the residual risk stated.
- 92/92 of my own adversarial probes pass on both browsers and both origins.
- Scope is confined to one application file, two test files, one workflow file and the documentation;
  no new dependency, no storage-key change, no Phase 2/3/4 behavior.
- **Verdict: PASS.** Acceptance is not declared here — the independent auditor reviews this report.

**Reviewer's note for the auditor:** the only item I would draw attention to is §8.2 (N1-38 cannot
discriminate F5, so the F5 fix rests on code review plus a non-discriminating regression row) and the
minor documented asymmetry OBS-1.

---

*QA/QC reviewer, independent of the coder. This report is the only file this reviewer committed;
no application file, test file, workflow file or other document was modified, and nothing was pushed,
merged, reset, cleaned or checked out.*

---

# 12. I5-1 remediation re-verification (December 2, 2026)

**Pass:** I5-1, QA/QC re-verification of the Phase 1 follow-up batch after the durability defect that
the orchestrator found in my own `83a9e7f` review.
**Candidate re-verified:** `HEAD = 5af9536` (`8e51a3e` app+test, `e147f4d` docs, `dbbb8c1` test,
`5af9536` docs), app blob `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8`.
**Method:** every result below was produced by the reviewer; the coder's report was not used as
evidence.

## 12.0 Disclosure of the original miss (this report got it wrong)

My `83a9e7f` verdict of **PASS** was **wrong** for F2, and the defect the orchestrator found is real.

- What I certified. §4.2 recorded F2 as PASS with the row *"Clear after an explicit `window.confirm`;
  removes **only** `RECOVERY_KEY`, never `np_notebook_state`"*, and my own probe **P8** asserted that
  after the clear `np_notebook_state` was **byte-identical** to the seeded payload. Both statements
  were true *of the code as written on `67acdbb`* and both describe **defective behavior**.
- The defect. `clearPreservedRecoveryBackup()` on `67acdbb` removed only the recovery key and left the
  still-repairable payload in `np_notebook_state`. The next load therefore repaired the same payload
  again and `preserveRecoveryPayload()` **re-created** the envelope with `reason: 'repaired'` — so the
  clear was **not durable**, the preserved-backup palette commands **came back**, and the user could
  never get rid of the envelope through the UI.
- Why I missed it. I validated the clear against the **letter** of handoff §2 ("removes only
  `RECOVERY_KEY` (never `np_notebook_state`)") and never asked the durability question the clause
  implied. My probe P8 asserted only the *immediate* post-clear state; my probe suite had reload steps
  (P3, P7, P11) but **none for the clear path**. That is a review-method failure on my side, and the
  §4.2/§7-P8 statements above are therefore superseded by this section (the original text is kept for
  the record, not rewritten).
- What I did not miss. The F1 close-tracking, F3 import toast, F4 sync-throw handling, F5
  close-during-pending-write and F6 CI items are unaffected by this defect and were re-verified in
  §12.5 (all still green, all still scoped).

## 12.1 Independent reproduction of the defect on `67acdbb`

Out-of-tree control (no checkout/reset/worktree): `%TEMP%\opencode\nb-i5-1-old` = the `67acdbb`
app blob (`950098db…`, CRLF working form, `git hash-object` reproduces the blob exactly) + my own
probe spec + `node_modules` junction. Scenario: seed a payload with one valid notebook (`good.nb`)
and one invalid one (`bad1`, `cells: 'not-an-array'`) → the app repairs it on load and preserves the
envelope → run the real palette command **Clear preserved storage backup** and accept the real
`window.confirm` → **reload** → inspect storage.

```
> npx --no-install playwright test tests/i5-1-probes.spec.js --project=chromium --project=firefox --workers=4
  10 passed   (D1/D2 on 67acdbb; the probe reports, not the assertions, carry the evidence)
```

| Observation | `67acdbb` (defective) | `5af9536` (remediated) |
| --- | --- | --- |
| envelope right after the clear | `null` (removed) | `null` (removed) |
| `np_notebook_state` right after the clear | **the original raw, still containing `bad1`** | the **repaired workspace** (`bad1` gone, `unsavedNotebookIds: []`) |
| envelope after a reload | **RE-CREATED** (`reason: 'repaired'`, identical raw) | `null` — not re-created |
| repair log on reload | yes (error count 1 in the new page) | none (error count 0) |
| preserved-backup palette commands after reload | **both back** (`Download…`, `Clear…`) | **absent** |
| toast after the clear | `Preserved storage backup removed — np_notebook_state was not touched` | `Repaired workspace saved over browser storage — preserved backup cleared` |

Raw probe output on `67acdbb` (identical on Chromium and Firefox):
`envAfter: null, stateAfterIsOriginalRaw: true, payloadHasBad1: true, envReloadRecreated: true,
preservedCmdsAfterReload: ["Download preserved storage backup", "Clear preserved storage backup"]`.

**The defect is reproduced, on both browsers, from my own probe.**

## 12.2 The remediation verified on `5af9536`

Code (`scripts/notebook-studio.html:2189-2225`, `clearPreservedRecoveryBackup()`):

- `:2202` defensive guard — the path only exists while full recovery mode is inactive
  (`!envelope || recoveryInfo` → early return).
- `:2206` the confirm text now states the consequence: *"The current repaired workspace will be saved
  OVER the stored browser payload, and the preserved original raw will be discarded. Download a backup
  first if you still need the original raw payload."*
- `:2211-2215` **save first**: `const persisted = saveState(); if (!persisted) { showToast('Could not
  overwrite browser storage — preserved backup kept'); return; }` — the envelope is only removed after
  a successful save, so a failed save can never lose the raw.
- `:2216-2222` only then `localStorage.removeItem(RECOVERY_KEY)`; a throwing removal is an honest
  partial success (log + toast) and the palette commands are **kept**.
- `:2223-2224` on full success the marked commands are removed and the toast reports the outcome.

Independent verification (my probe, `5af9536`, Chromium + Firefox × `file://` + HTTP — **20/20
executions passed**, 5 scenarios × 2 origins × 2 browsers):

| Requirement (task §1) | Measured on `5af9536` | Verdict |
| --- | --- | --- |
| clear → `np_notebook_state` is **overwritten with the repaired workspace** | payload after the clear = `{"schemaVersion":1,"activeId":"ok1","unsavedNotebookIds":[],"notebooks":[{"id":"ok1","name":"good.nb",…}]}`; `bad1` gone; content `GOOD-CONTENT` intact | PASS |
| recovery key removed | `np_notebook_state_recovery === null` | PASS |
| reload → **no recovery key** | `null` after `page.reload()` (not re-created) | PASS |
| reload → **no repair log re-creation** | error count after reload = **0** (a repair would log 1) | PASS |
| reload → **preserved-backup commands absent** | palette filtered on `preserved` → **0 items** (both before and after reload) | PASS |
| content intact | cell 0 = `GOOD-CONTENT`; tab count 1; `good.nb`; `unsavedNotebookIds: []` | PASS |

## 12.3 The failure branch verified independently, and the new hole characterized

### 12.3.1 Save failure (`np_notebook_state` write denied) — no raw loss

Probe **F1** (labeled `installQuotaDouble` from the existing `tests/helpers.js`, seeded before the
double, exactly as FAIL-4 does), on `5af9536`, Chromium + Firefox × both origins:

| Assertion | Measured | Verdict |
| --- | --- | --- |
| envelope **kept** after the accepted confirm | `envelopeKept: true` | PASS |
| the kept envelope still carries the **identical raw** | `envelopeRawIdentical: true` | PASS |
| `np_notebook_state` **byte-identical** to the seeded raw | `payloadByteIdentical: true` | PASS |
| honest toast | `Could not overwrite browser storage — preserved backup kept` | PASS |
| honest status | `Unsaved changes` | PASS |
| app error logged | error count 2 (repair log + save-failure log) | PASS |
| preserved-backup commands **still offered** | both commands present in the palette | PASS |
| no pageerror | none | PASS |

**Save-first / remove-second ordering cannot lose the raw on a failed save** — confirmed
empirically: the write is attempted first and the envelope is only removed after it succeeds, so a
failed write leaves both the payload and the raw untouched.

Probe **F3** additionally exercises the F4 interaction inside the new clear path (a throwing
`getValue` on the live editor instance): the F4 catch swallows the throw, `saveState()` returns
`false`, and the result is the honest degraded state — `envelopeKept: true`,
`envelopeRawIdentical: true`, `payloadByteIdentical: true`, toast `Could not overwrite browser
storage — preserved backup kept`, commands still offered, **`pageerrors: []`**. PASS.

### 12.3.2 The new hole: the save succeeds but `removeItem` throws

Probe **F2** (QA-local labeled double: `Storage.prototype.removeItem` throws for
`np_notebook_state_recovery` only), on `5af9536`:

| Observation | Measured | Assessment |
| --- | --- | --- |
| envelope kept | `true` | as designed |
| original raw still available | `true` (the envelope still holds the identical raw) | **no data loss** |
| `np_notebook_state` overwritten | `true` | the workspace was persisted |
| toast | `Repaired workspace saved, but the preserved backup could not be removed (removeItem denied for np_notebook_state_recovery)` | honest partial success |
| preserved-backup commands | still offered (both) | the user can retry |
| envelope after a reload | **unchanged, not re-created** | the stored payload no longer repairs, so nothing recreates it |
| error count after reload | 0 | no repair, no spurious error |

**Residual finding RF-1 (low, not a blocker).** In this branch the envelope becomes a **stale
orphan**: the stored payload is now valid (so the envelope is never re-created) while
`removeItem` keeps failing (so it is never removed). It can therefore persist indefinitely in
`localStorage` if the storage denial is permanent. Consequences, all benign: it is inert (nothing
re-creates, consumes or mis-reads it — `readPreservedRecoveryEnvelope()` only gates the two palette
commands), the original raw stays downloadable through `Download preserved storage backup`, and the
`Clear preserved storage backup` command remains offered so the user can retry at any time. A later
`preserveRecoveryPayload()` with a *different* raw would simply replace it. The behavior is
explicitly documented by the coder in the code comment (`:2195-2196`) and in record §15.7 ("a failed
envelope removal after a successful save is an honest partial success that keeps the palette
commands"). Severity: **low**; no data loss, no misbehavior, a retry path exists. I do **not**
consider it a defect, and I did not change any code.

## 12.4 Totals on `5af9536` and final identity

| # | Command | Result |
| --- | --- | --- |
| T1 | `npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox` | **232 passed (4.4m)** — 0 failed, 0 skipped |
| T2 | `npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox` | **2 passed (11.9s)** |
| T3 | `npx --no-install playwright test --list` | **Total: 234 tests in 3 files** (persistence 180 + import 52 + rollback 2) |
| T4 | `npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-36\|N1-37\|N1-40" --repeat-each=5 --workers=4` | **60 passed (3.7m)** |
| T5 | `… --grep "N1-36\|N1-37" --repeat-each=5 --workers=4` (record §15.7 command) | **40 passed (2.6m)** |
| T6 | `… --grep "N1-37\|N1-40" --repeat-each=5 --workers=4` (record §15.8 command) | **40 passed (2.4m)** |
| T7 | `node tests/check-inline-syntax.mjs` | `inline script 1: OK (110461 chars)` |
| T8 | `git hash-object scripts/notebook-studio.html` | `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` |
| T9 | `git status --short` | empty (clean tree) |

T1/T2/T3/T5/T6/T7/T8 reproduce record §15.4/§15.7/§15.8 exactly (totals, counts and identity); the
wall-clock durations differ from the coder's (machine speed), and T4 is my own additional row set.

### Final application identity — independently measured, compared with record §15.7

| Quantity | Record §15.7 | Independently measured | Match |
| --- | --- | --- | --- |
| Git blob | `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` | `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` | yes |
| Raw (CRLF) bytes | 152,737 | 152,737 | yes |
| Raw (CRLF) SHA-256 | `55a212aa6eb525d0527a9d745e09b39e3e71b1525bbf4000dcbf878eba28fa55` | `55a212aa6eb525d0527a9d745e09b39e3e71b1525bbf4000dcbf878eba28fa55` | yes |
| CRLF line count | 3,977 | 3,977 lines (3,976 CRLF terminators, 0 lone LF, 0 lone CR) | yes |
| LF-normalized bytes | 148,761 | 148,761 | yes |
| LF-normalized SHA-256 | `32394a7e14c9b4ef7784735cb08986dd4fc14de2a76b9194d4198ea6a9045573` | `32394a7e14c9b4ef7784735cb08986dd4fc14de2a76b9194d4198ea6a9045573` | yes |
| Inline script 1 | 110,461 chars | 110,461 chars | yes |

`git hash-object` of the working file = `git hash-object` of the `git cat-file blob` bytes =
`git rev-parse HEAD:scripts/notebook-studio.html` = `6ab704b9…`; the LF-normalized working file is
byte-identical to the committed blob.

## 12.5 Anti-tautology and code review of `83a9e7f..HEAD`

```
> git diff --numstat 83a9e7f..HEAD
12      0       docs/remediation/Notebook_Studio_Cycle_Log.md
10      0       docs/remediation/Notebook_Studio_Phase1_Followup_Handoff.md
112     4       docs/remediation/Notebook_Studio_Implementation_Record.md
24      7       scripts/notebook-studio.html
74      3       tests/phase1-persistence.spec.js
```

**Every removed test line in the batch (3 lines, all inside N1-37), verbatim:**

```
-    test('N1-37 Clear preserved storage backup removes the recovery key after an explicit confirm', async ({ page }) => {
-      // Only the recovery key is removed; np_notebook_state is byte-identical.
-      expect(await h.readStorage(page, 'np_notebook_state')).toBe(payload);
```

The third line is the assertion that encoded the **defective** contract ("the stored payload is NOT
overwritten"). It was replaced because the specified behavior changed, and it was replaced by
**stronger** assertions, not by weaker ones: the new N1-37 keeps every other assertion of the old row
(`dialogs.length === 1`, the confirm contains `Remove the preserved storage backup`, the recovery key
is `null`, the palette no longer offers the command, `mon.expectNone()`) and **adds 11 assertions** —
the confirm contains `saved OVER the stored browser payload` and `original raw will be discarded`;
the overwritten payload has exactly one notebook `good.nb`, `bad1` gone, content `GOOD-CONTENT`,
`unsavedNotebookIds: []` — plus a **reload durability block** (recovery key still `null`, error count
`0` = no repair log, content intact, preserved commands still absent after the reload). Net effect:
N1-37 is **strengthened**, not weakened. The new row **N1-40** adds a further **10 assertions** (no
prior row touched). No other test row was touched.

| Check | Result |
| --- | --- |
| No test weakened / relaxed / skipped / deleted | PASS — the only 3 removed lines are the N1-37 title, its stale comment and the one assertion of the defective contract, all replaced by stronger assertions |
| **N1-36 unchanged** | PASS — byte-identical (the only `N1-36` occurrence in the diff is a *comment reference* inside the new N1-40) |
| N1-37 / N1-40 are genuine real-UI rows | PASS — both drive the real palette command and the real `window.confirm`; the only boundary double is the pre-existing labeled `installQuotaDouble` (storage denial) already in `tests/helpers.js`; **no new double** was added (`tests/helpers.js` blob `e99a8969…` unchanged) |
| N1-31…N1-39 (all previous rows) unchanged | PASS — not in the diff |
| `tests/phase1-import.spec.js` unchanged | PASS — blob `76707bad…` identical |
| `tests/phase1-rollback.spec.js` unchanged | PASS — blob `80743979…` identical |
| `.skip` / `.only` / `.fixme` / `.todo` / `test.fail` | PASS — none anywhere in `tests/` |
| No new `window.*` test hook in the app | PASS — the only new `window.*` is the `window.confirm` at `:2206`; the IIFE stays closed |
| `playwright.config.js` / workflow unchanged | PASS — blobs `68f0a897…` / `7bee246e…` identical |

### Independent re-verification of the untouched parts of the batch

My original 92-execution probe suite was re-run against the new app: **88 passed / 4 failed**, and the
**only** failure was probe **P8** — on exactly the assertion that encoded the old contract
(`np_notebook_state` byte-identical after the clear). I updated my own probe to the new contract
(overwrite + durability) and re-ran: **92/92 passed** on Chromium + Firefox × both origins. Every
other previously certified behaviour (F1 per-notebook close tracking, exports not clearing the flag,
legacy/garbage payload tolerance, recovery mode never writing, the F4 propagation at direct call
sites, the stale-snapshot rule, new/imported/demo notebooks clean, no new storage key, the palette
commands vanishing after a recovery-mode discard, byte-exact preserved-backup download) is
**unchanged**.

F1, F3, F4, F5 and F6 are untouched by this remediation: the app diff contains only
`clearPreservedRecoveryBackup()` and its comment (24 insertions / 7 deletions, all inside that
function and its doc comment).

## 12.6 Negative controls for the new rows

| Control | Result | Notes |
| --- | --- | --- |
| `54f6c1f` app + **new** specs, `--grep "N1-37\|N1-40"` | **both fail, 8/8 executions** | at `54f6c1f` the preserved-backup palette commands do not exist at all, so the confirm never appears (`expect(dialogs.length).toBe(1)` → received `0`); N1-40 fails identically. Both rows are genuine reproducers against the pre-batch baseline. |
| `67acdbb` app + **new** specs, `--grep "N1-37\|N1-40"` | **both fail, 8/8 executions** | N1-37 fails on the confirm wording (`'saved OVER the stored browser payload'` missing — the old confirm text) and would also fail the overwrite and reload-durability assertions; N1-40 fails with `TypeError: Cannot read properties of null (reading 'raw')` — on `67acdbb` the envelope was **removed anyway** even with the state write denied, i.e. the old code destroyed the only copy of the raw. |
| `67acdbb` app + my own probe (D1/D2) | defect reproduced on Chromium **and** Firefox | see §12.1 |
| `5af9536` app + my own probe (D1/D2/F1/F2/F3) | **20/20 pass** | see §12.2, §12.3 |

This is the control that actually discriminates the remediation: N1-37 and N1-40 fail 4/4 on the
immediate predecessor `67acdbb` and pass 4/4 on `5af9536`.

## 12.7 Scope still clean on `83a9e7f..HEAD`

| Constraint | Result | Evidence |
| --- | --- | --- |
| Pinned plan untouched | PASS | blob `9941b6ba…` identical at `83a9e7f` and `HEAD` |
| Rollback fixture untouched | PASS | blob `d0dddc01…` identical; rollback spec 2/2 green |
| `package.json` / `package-lock.json` untouched (no new dependency) | PASS | blobs `a24d145e…` / `f6a41410…` identical |
| Prior audit docs untouched (AUD-1, AUD1, QAQC Evidence ×4, CrossProject) | PASS | `git diff --numstat 83a9e7f..HEAD -- docs/audit/…` = empty |
| CI workflow untouched | PASS | blob `7bee246e…` identical (triggers, Node setup, browser install list, artifact upload and the Playwright command all as verified in §4.6) |
| Only the expected files changed | PASS | 5 files: cycle log, handoff (dated correction), record, app, persistence spec |
| No Phase 2/3/4 behavior (sanitizer, iframe, execution engine, Studio Bus protocol, output persistence) | PASS | the app diff contains **no** occurrence of `sanitiz`/`iframe`/`srcdoc`/`studioBus`/`transfer`/`pyodide`/`sql`/`output`; the whole change is one function |
| No new storage key, no schema change | PASS | the overwrite writes the existing payload shape (`schemaVersion: 1`, additive `unsavedNotebookIds`); `unsavedNotebookIds: []` measured |
| Nothing pushed / merged / reset / cleaned / checked out | PASS | `wp/phase1` has no upstream; `git stash list` empty; reflog shows only `commit:` entries |
| Blocked items still blocked | PASS | CI runner, WebKit, real OS pickers, Pyodide/SQL, CDN — unchanged and still unverified |

**Process observation RF-2 (low, disclosed).** The binding handoff document was **amended** by the
coder in `e147f4d` (a dated correction block appended to handoff §2; the original clause text is
preserved, not rewritten). The first batch's convention was "the handoff document is committed
unmodified" (handoff §0 and the `67acdbb` commit message). The amendment is transparent, dated,
attributed to QA/QC I5-1 and mirrored in record §15.7 and the cycle log, and it was presumably
directed by the orchestrator — but it does deviate from the earlier convention and is reported here
for the auditor's awareness. No functional impact.

## 12.8 Residual findings and one environmental caveat

| # | Finding | Severity | Location |
| --- | --- | --- | --- |
| RF-1 | The "save succeeds but `removeItem` throws" branch leaves a **stale orphan envelope** in storage that is never re-created and never removed while the denial persists. No data loss (the raw stays downloadable), the palette commands remain offered so the user can retry, and the state is inert. Documented by the coder. | low | `scripts/notebook-studio.html:2216-2222` |
| RF-2 | The binding handoff document was amended with a dated correction (original clause kept) — a deviation from the "handoff committed unmodified" convention of the first batch. | low / process | `docs/remediation/Notebook_Studio_Phase1_Followup_Handoff.md` §2 |
| RF-3 | N1-40's `expect(await h.errorCount(page)).toBeGreaterThan(0)` is already satisfied by the repair log emitted on load, so that single assertion does not by itself prove the *save-failure* log. The discriminating assertions in the row are the status (`Unsaved changes`), the honest toast, the byte-identity of the stored payload and the envelope being kept. The row still fails 4/4 on `67acdbb`, so it remains a genuine reproducer. | informational (test strength) | `tests/phase1-persistence.spec.js:1343` |
| RF-4 | §4.2 and §7-P8 of this report describe the pre-remediation F2 behavior and are **superseded** by §12.2. The original text is retained for the record. | informational | this report §4.2, §7 |
| ENV-1 | **Environmental, pre-existing — not a regression.** At the default worker count (10 on this 20-logical-core box) the `--repeat-each=5` stability runs intermittently fail with `page.goto` / `waitForSelector` **timeouts on the `file://` origin only** (e.g. 34/60, 46/60 in two of my runs; the HTTP origin never failed). I proved this is **pre-existing** by running the same load against the **previous** candidate `67acdbb` out-of-tree: **119 passed / 1 failed**, the single failure being an identical `page.goto: Test timeout of 30000ms exceeded` on `file://` (N1-35 @file, error-context captured). **No assertion failure was ever observed in any of these runs.** With `--workers=4` every run is green (60/60, 40/40, 40/40). Conclusion: workstation contention (file:// page loads under parallel Playwright workers), not an app or test defect and not caused by the I5-1 remediation. The committed suite's `--repeat-each=5` runs are sensitive to it on this machine; the auditor should use `--workers=4` (or a quieter machine) when reproducing the stability numbers. | informational | environment |

Unchanged from §8.3 and still open as observations (not re-litigated here, unaffected by this
remediation): **OBS-1** (the F1 download-fallback branches clear the flag in memory without an extra
`saveState()` → a stale persisted id can cause one spurious prompt after a reload until the next
save — documented in record §15.1), **OBS-2** (id-collision on a state-shaped import), **OBS-3** (the
F4 catch precedes the recovery guard), and the **§8.2 coverage gap** (N1-38 cannot discriminate F5;
F5 rests on code review plus a non-discriminating regression row — N1-38 is byte-identical in this
batch).

## 12.9 Final verdict for the batch

**PASS** — for the Phase 1 follow-up batch on `5af9536`, with the original review's miss disclosed
above (§12.0), the defect reproduced and the remediation verified independently (§12.1, §12.2), the
failure branch and the residual hole verified (§12.3), all totals and the final identity reproduced
(§12.4), the anti-tautology review clean with N1-37 **strengthened** and N1-36 unchanged (§12.5),
both new rows failing on `54f6c1f` and on the immediate predecessor `67acdbb` (§12.6), and the scope
still confined to one application file plus tests and documentation (§12.7).

Residual items are low or informational (RF-1…RF-4) or environmental (ENV-1); none is a blocker.
Acceptance is **not** declared here — the independent auditor reviews this report.

---

*I5-1 QA/QC re-verification, December 2, 2026. Sections 1–11 are the original report as committed in
`83a9e7f`, left unrewritten; this section supersedes them where it says so. The only file changed by
this pass is this QA report; no application, test, workflow or other documentation file was modified,
and nothing was pushed, merged, reset, cleaned or checked out.*

