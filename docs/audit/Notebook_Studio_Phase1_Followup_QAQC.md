# Notebook Studio — Phase 1 follow-up batch: independent QA/QC report

Reviewer role: **QA/QC** (independent of the coder). Reviewer did not write any app or test code.
Date: December 2, 2026. Repository: `C:\Git\notebook_studio`, branch `wp/phase1`.

Candidate under review: `HEAD = 67acdbb` (app+tests `472b58c`, docs `67acdbb`), prior closed baseline `54f6c1f`.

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
