# Notebook Studio — Phase 1 auditor decision (Gate G1)

Prepared December 1, 2026.
Auditor role: **independent G1 decision-maker** for Notebook Studio Phase 1 (N04, N05, N08, N11, D001, NEW-4).

**Independence statement.** I did not author the candidate code, the tests, the fixtures, the configs, the
CI workflow, the implementation record, or any of the three QA/QC reports. I made this decision from my own
commands and my own browser probes, and I reached a conclusion that differs from the QA/QC recommendation.
I modified **no** repository file other than this document. I performed no `commit`, `push`, `merge`, `PR`,
`reset`, `clean`, `stash`, `checkout`, or worktree change. All auditor harnesses were created **outside** the
repository, under `C:\Users\jmc53\AppData\Local\Temp\opencode\` (`auditor_probe.mjs`, `auditor_probe2.mjs`,
`auditor_repro.mjs`, `auditor.webkit.config.mjs`), and were read-only against the repo sources. Playwright
runs wrote only into the gitignored `test-results/` directory.

| Item | Value |
| --- | --- |
| Repository / branch | `C:\Git\notebook_studio` (local) — `wp/phase1` |
| Frozen candidate HEAD | `098790bc12644c385ab9bcc21aeed0fc7abe1b97` — **MATCH** |
| Pinned baseline | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Candidate app blob | `aa41c0618c25a065f033e91d6a2a670d3809c00b` — **MATCH** |
| Environment | Windows, Node v24.20.0, Playwright 1.65.1 (`npx --no-install`, local binary) |
| **Decision** | **G1 NOT accepted — REJECT** (one silent data-loss path, §5 reason 1; one evidence defect, §5 reason 2) |

---

## 1. Candidate identity and tree state — verified

| Check | Command | Result |
| --- | --- | --- |
| HEAD | `git rev-parse HEAD` | `098790bc12644c385ab9bcc21aeed0fc7abe1b97` (expected) |
| Branch | `git rev-parse --abbrev-ref HEAD` | `wp/phase1` |
| Tree | `git status --short` | only the three untracked QA/QC reports — **as specified** |
| History | `git log --oneline -14` | `098790b`, `afed4b0`, `27f1c48`, `052195e`, `8f42103`, `2dd158c`, `172dbca`, `ac083f5`, `c6c81fa`, `def8b4a`, `8c41f89`, `d425061`, `8321e8c` — the stated candidate chain |
| App hash | `git hash-object scripts/notebook-studio.html` | `aa41c0618c25a065f033e91d6a2a670d3809c00b` — **equals the pinned hash** |
| App hash vs HEAD | `git rev-parse HEAD:scripts/notebook-studio.html` | identical (working tree == committed blob) |
| Pinned plan | `git log --oneline -3 -- notebook_studio_remediation_plan.md` | last touch `d425061` (the baseline commit that added it) — **never modified by any implementation commit** |
| Handoff | `git log --oneline -3 -- docs/Notebook_Studio_Phase1_Coder_Handoff.md` | last touch `d425061` |
| Rollback fixture | `git log --oneline -3 -- tests/fixtures/rollback-baseline.html` | last touch `c6c81fa` (added) |
| **Fixture fidelity** | `git hash-object tests/fixtures/rollback-baseline.html` vs `git rev-parse 8321e8c:scripts/notebook-studio.html` | both `d0dddc013c760e3047907d3c7948cede9be85a5a` — **byte-identical at the git-object level** |
| Stashes / worktrees | `git stash list`, `git worktree list` | empty; only `C:/Git/notebook_studio 098790b [wp/phase1]` |

**No divergence.** HEAD and the tree were re-checked after the last run and were unchanged.

## 2. Scope assessment — no scope creep

`git diff --stat 8321e8c..HEAD` → 18 files, +6,621 / −121. The **entire application change is inside
`scripts/notebook-studio.html`** (+655 / −121, three commits: `def8b4a`, `2dd158c`, `27f1c48`). Everything else
is harness (`tests/`, `playwright*.config.js`, `package*.json`), CI (`.github/workflows/playwright.yml`), or
docs (`docs/`, and the pinned plan added at the baseline commit).

Independent scope probes I ran myself:

- Grep of every `+`/`−` line in the app diff for `function runCell|executePython|executeJavaScript|executeHtml|executeCss|executeJson|executeYaml|executeSql|renderMarkdown|sanitize|writeTransferQueue|readTransferQueue|sendToStudio|setupBus|DOMPurify|innerHTML|eval(|new Function|BroadcastChannel|postMessage` → **zero hits**. Phase 2 (N01/N02/N03/N12/N14), Phase 3 (N06/N07/N18/N19), Studio Bus (N10) and the Markdown/sanitizer paths are untouched by this batch.
- Storage-key literal sweep of the candidate app → `np_notebook_state`, `np_theme`, `np_layout_width`, `gemini_studio_bus`, `gemini_studio_transfer_queue_v1`, **plus exactly one addition**: `np_notebook_state_recovery` (the documented recovery key). No key was renamed, cleared or migrated.
- No new dependency: `package.json` has no `dependencies` key; `node_modules` contains only Playwright and `@types/node`/`undici-types`. The single-file distribution (`scripts/notebook-studio.html`) is preserved; no test-only hook was added to the app (iteration-3 app diff is 6 lines, all inside `#btnAddTab`).
- `git diff --check 8321e8c..HEAD` → exit 1, findings in **exactly the two documented exception files** (`notebook_studio_remediation_plan.md:3-10`, `tests/fixtures/rollback-baseline.html:1277`). Scoped check over `scripts/`, all three specs, `tests/helpers.js`, `tests/check-inline-syntax.mjs`, `package*.json`, both configs and `.github/` → **exit 0**. The two exceptions are accepted: the plan must not be modified, and editing the fixture would break the byte-identity the rollback test depends on.

## 3. Evidence I independently reran (not restated from QA/QC)

| # | Command (run by me, from the repo root) | Exit | Result |
| --- | --- | --- | --- |
| E1 | `npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox` | 0 | **176 passed / 0 failed / 0 skipped** (1.4 m); 88 per browser |
| E2 | `npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox` | 0 | **2 passed** (5.2 s) |
| E3 | `npx --no-install playwright test --list` | 0 | **Total: 178 tests in 3 files** |
| E4 | `node tests/check-inline-syntax.mjs` | 0 | `inline script 1: OK (97572 chars)` |
| E5 | `npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-15\|N1-16\|FAIL-1" --repeat-each=3` (chromium+firefox, both origins) | 0 | **84 passed / 0 failed** — N1-15/N1-16 and all five FAIL-1 rows are deterministic, not flake-greens |
| E6 | `npx --no-install playwright test --config=%TEMP%\opencode\auditor.webkit.config.mjs` (my scratch config, repo config untouched) | 1 | **88 passed / 1 failed of 89** — see E7 |
| E7 | same config, `--grep "N1-06"` | 0 | **2 passed** — the E6 failure was `ENOENT …\test-results\.playwright-artifacts-0\<guid>` while two of my runs shared that artifact dir; it is **my harness collision, not a candidate defect** |
| E8 | static suite audit: grep `.skip`/`.only`/`.fixme`/`.fail(` over `tests/*.spec.js` | — | **none**; 32 + 12 + 1 test blocks, each with `trackErrors()` + `mon.expectNone()` |
| E9 | app diff + key sweep | — | §2 |
| E10 | auditor browser probes | — | §4 |

**Controls I did *not* rerun.** I did not re-execute the pre-fix `172dbca` or baseline `8321e8c` negative
controls; I rely on QA/QC iteration 3 for the reproduction history (32/8 of 40, 28/8 of 36, 12/12, 124/52
of 176, 20/20 of 40, 104/32 of 136) and on my own reading of the record's Phase-0 table, which is internally
consistent and candidly marks the baseline-passing rows (N1-05/07/14/17/19/25/30) as guards rather than
reproduced defects. **Residual uncertainty:** if those historical-control numbers were wrong, the
"defect was really reproduced at Phase 0" claim would weaken — but the candidate-side evidence (E1–E7) and my
own probes do not depend on them, and my blocking finding is established on the frozen candidate alone.

## 4. Code, test and behavior review (my own reading)

Confirmed correct:

- **Single sync path exists and is broad.** `syncActiveEditorsToModel()` (`scripts/notebook-studio.html:1731-1739`) is called directly at every export (`:2849`, `:2870`, `:2894`, `:2902`), at `downloadNotebookBackup` (`:3377`), at `saveNotebookNativeOrFallback` (`:3393`), at `applyImportedNotebooks` (`:3231`), at `handleIncomingTransfer` (`:3538`), at `addCellBelow` (`:2365`), `deleteCell` (`:2408`), quick-add (`:2421`), the active branch of `closeNotebook` (`:2145`) and — the NEW-4 fix — `#btnAddTab` (`:2169`). `#btnNewNotebook` (`:3136-3139`) delegates to `#btnAddTab.click()`, so the fix covers both entries.
- **No stale `cell.content` consumer.** Every read of `cell.content` in export/save/switch/close/transfer sits behind a sync; the two remaining read sites that could see a live editor prefer the editor (`:2667` `inst ? inst.editor.getValue() : c.content`, `:3526` same pattern in the send path).
- **`saveState()` honesty** (`:1778-1812`): returns `true`/`false`; on failure keeps `stateDirty`, leaves the previous payload untouched, logs an actionable error and toasts; `pagehide`/`beforeunload` flush (`:3723-3724`); 650 ms debounce inside the required 500–800 ms window.
- **Recovery mode** (`:1815-1890`, `:2045-2085`): raw bytes preserved verbatim under `np_notebook_state_recovery` with `capturedAt`/`reason`; re-entry keeps the original capture time; `np_notebook_state` is never written while `recoveryInfo` is set; quota-denied recovery key degrades to in-memory + explicit "not preserved" toast; repairable payloads keep normal saving and are *not* put into full recovery; two palette actions + clickable status pill; `discardRecoveryAndStartFresh` requires `window.confirm`.
- **Import atomicity** (`:3230-3370`): one shared `parseNotebookDocument` used by both the `fileInput` and native-open paths (the duplicated baseline transformation is gone); BOM stripped; 5 MB / NUL / 5,000-cell limits enforced before mutation; `.ipynb`, `.nb`/`.json`, state-shaped and plain-text branches; ids/`type`/`language`/`executionCount` normalized, transient fields dropped; nothing touches `notebooks`, `activeNotebookId` or storage unless the whole result validated.
- **D001 capture-before-await** (`:3393-3475`): notebook reference, id, filename, serialized snapshot and `editSerial` are all captured before the first `await`; the handle binds to the captured id; rename applies only if that notebook still exists; the fallback download uses the captured bytes/name; `AbortError` is silent.
- **Test quality.** Real editors, real downloads, real palette, real `file://` boot, real `<input type=file>`, real `window.confirm`; the only doubles are labeled API-boundaries (`SAVE_DOUBLE_SCRIPT`, `OPEN_DOUBLE_SCRIPT`, `QUOTA_DOUBLE_SCRIPT`, `RECOVERY_QUOTA_DOUBLE_SCRIPT`, `NO_PICKER_SCRIPT` in `tests/helpers.js:263-383`) and no double is the subject of a file-content assertion. App path is resolved with `pathToFileURL`, never hardcoded.
- **N1-15 rewrite is not a weakening.** The removed byte-exact storage equality asserted a timing accident that §6.B's mandatory autosave makes unreachable over an unbounded window (iteration-2 measured 7/16 Firefox failures). Every §6.D property remains asserted, and four are asserted more strongly (prompt text, stored notebook set, `activeId`, cell-id structure, sibling content, plus the positive "the kept edit *is* stored"). **I independently closed QA finding I3-1**: my probe reads `localStorage['np_notebook_state']` synchronously *in the same task as the close click* — chromium and firefox, `file://` and HTTP: **byte-identical to the pre-edit payload, i.e. the cancel branch performs no storage write at all**. The product satisfies the literal §6.D clause; only the committed suite does not pin it.

Confirmed defect — see §5 reason 1.

## 5. Blocking reasons

### Reason 1 — Silent, unrecoverable loss of a fresh edit on the switch path while in recovery mode (AUD-1)

**Gate clause violated.** Plan §4 Gate G1: *"fresh edits survive every save/export/switch path."*
Handoff §6.D: *"`switchNotebook` must persist the outgoing notebook's live text before replacing the DOM.
After returning to either tab, rendered text equals the latest edit."* Handoff §6.A: *"No consumer may read
`cell.content` while a live editor for that cell has a newer value. Structural operations that rebuild DOM
must sync first."* Handoff §6.C: *"Browser edits remain in memory."*

**Root cause.** `scripts/notebook-studio.html:1778-1781` — the editor→model sync lives *inside* the storage
write, *after* the recovery guard:

```js
function saveState() {
  if (recoveryInfo) return false;   // :1779  returns BEFORE the sync
  try {
    syncActiveEditorsToModel();     // :1781  never reached in recovery mode
```

Three DOM-rebuilding consumers do not call the sync path themselves and rely on `saveState()` to do it, so in
recovery mode they rebuild editors from stale `cell.content` and destroy the live CodeMirror content:

| Site | Lines | Loss mechanism |
| --- | --- | --- |
| `switchNotebook` | `:2129` (`saveState`) → `:2132` (`renderCells`) | tab switch in recovery mode |
| `closeNotebook`, inactive-target branch | `:2145` sync is guarded by `if (isActive)` → `:2158` → `:2160` | closing *another* tab destroys the active tab's unsynced edit |
| `loadStarterNotebook` | `:1711` → `:1713` | "Load Polyglot Demo Notebook" (`#btnLoadExamples` `:3144`, palette `:3568`) |

`renderCells()` (`:2181-2184`) does `container.innerHTML = ''` + `cellInstances.clear()`, so the unsynced
editor object is garbage — the text is unrecoverable, and nothing is written to any log, toast or error
counter. The status line keeps saying `Recovery mode — storage not written`, so the user has no signal.

**Reproduction (auditor-authored, outside the repo).** `C:\Users\jmc53\AppData\Local\Temp\opencode\auditor_repro.mjs`:
seed `np_notebook_state` with unparseable text, let the app enter recovery mode, add a tab, select tab A, set a
real CodeMirror value to `AUD-EDIT-SWITCH`, click tab B, return to tab A and read the editor.

| Matrix cell | Result |
| --- | --- |
| chromium · `file://` | **LOST** — editor reverts to the starter text |
| chromium · loopback HTTP | **LOST** |
| firefox · `file://` | **LOST** |
| firefox · loopback HTTP | **LOST** |
| webkit · `file://` | **LOST** |
| webkit · loopback HTTP | **LOST** |

`pageerror` count 0 in every case. Same outcome for **close-inactive-tab** (chromium + firefox) and for
**Load Polyglot Demo** (chromium + firefox), both in `auditor_probe2.mjs`. Normal-mode controls **pass**
(switch keeps the edit; close-inactive keeps the edit), which isolates the failure to the recovery guard.
The stored corrupt raw is *not* damaged by this path — the defect is loss of in-memory work, not of storage.

**Why the green suite misses it.** Every recovery test (N1-11, N1-12, N1-13, N1-14, FAIL-9) enters recovery
and then asserts storage/raw/status/reload; none of them types an edit and then performs a structural rebuild.
Every FAIL-1 structural test seeds a **valid** workspace, i.e. non-recovery mode, where `saveState()` does sync.
So the §6.A rule was verified only in the state where the rule was implemented (an explicit sync call) and was
never verified in the state where the implementation delegates to `saveState()`.

**Not a baseline regression, but an incomplete fix.** The baseline had no recovery mode (and destroyed the
raw payload outright). Recovery mode is new in this batch, so the defect is introduced by Phase 1 code and is
in Phase 1 scope (N04 × N11 interaction). It is also the **third occurrence of the same defect class** that
QA/QC caught in iterations 1 (FAIL-1) and 2 (NEW-4): a rebuild site whose sync is implicit rather than direct.

**Minimal fix (auditor suggestion, not a prescription).** Move `syncActiveEditorsToModel()` *above* the
`recoveryInfo` guard in `saveState()` (model-only sync is safe and writes nothing), or call it explicitly at
`:2129`, `:2145` (drop the `isActive` condition) and `:1711`. Then add regression rows that, while in recovery
mode, edit and then (a) switch tabs, (b) close an inactive tab, (c) load the demo notebook, asserting the
exact edited text survives **and** that `np_notebook_state` still equals the corrupt raw byte-for-byte.

### Reason 2 — The evidence packet asserts the opposite of the measured behaviour

- `docs/remediation/Notebook_Studio_Phase1_Implementation_Record.md` §13: NEW-4 *"closing the last known
  stale-read path in front of `renderCells()`. The remaining `renderCells()` call sites all sync (or have no
  live editors)"* — **false** at `:2132`, `:2160` and `:1713` in recovery mode.
- Same record §2 (N04 row): *"`switchNotebook` persists the outgoing notebook's live text before replacing the
  DOM"* — **false** in recovery mode, the state this same batch introduced.
- `docs/audit/Notebook_Studio_Phase1_QAQC_Evidence_Iteration3.md` §7.4 row `2132`: "`saveState()` at 2129
  (syncs the outgoing notebook)" — the call-site audit that §13 relies on did not follow `saveState`'s early
  return. Row `1713` ("no live editors") is also wrong: `loadStarterNotebook` is user-invocable at any time.
- Same record §9 / QA §10: *"WebKit — not installed in this environment."* **False.** `webkit-2388` is present
  in the Playwright cache and matches `playwright-core@1.65.1`; I ran the full 89-execution WebKit pass with a
  scratch config (E6/E7). The claim is not a candidate defect, but a "not run: not installed" limitation that
  was in fact runnable weakens the packet's honesty about what was and was not covered.

The G1 packet cannot be accepted while it records the sync audit as complete. Correct §2, §9, §13 (and the
QA §7.4 row is theirs to leave; my correction stands in this document) once reason 1 is fixed.

## 6. Disposition by finding

| Finding | Disposition | Basis |
| --- | --- | --- |
| **N05** stale exports | **ACCEPTED (fixed)** | Direct sync at all four export handlers + backup download + native save (`:2849/2870/2894/2902/3377/3393`); N1-01..N1-07 green in E1; my recovery-mode export probe kept the live edit in the downloaded JSON on 6/6 browser×origin cells |
| **N08** import validation/atomicity | **ACCEPTED (fixed)** | Shared `parseNotebookDocument`, strict `.ipynb` path, limits before mutation, single mutator `applyImportedNotebooks`; N1-19..N1-26b green with byte-exact "storage unchanged" assertions on rejects (E1); code read at `:3230-3370` |
| **N11** persistence / corrupt recovery | **PARTIALLY ACCEPTED** | Storage protection, recovery key, honest status/toasts, repair path, two actions, quota-denial degradation: correct and tested. **Not accepted:** recovery mode destroys in-memory edits on the rebuild paths (reason 1) |
| **N04** close / switch data loss | **NOT ACCEPTED** | Close (active, cancel/accept, inactive) and normal-mode switch behave per §6.D and are green. The switch promise is conditional on non-recovery state (reason 1) |
| **D001** native-save wrong-tab race | **ACCEPTED (fixed)** | Capture-before-await verified by reading `:3393-3475`; N1-27/28/29a/29b green in E1; `AbortError` silent; fallback uses the captured snapshot/filename |
| **NEW-4** new-tab sync | **ACCEPTED (fixed)** | `:2169` syncs before `activeNotebookId` is switched; `#btnNewNotebook` and the palette reach the same handler; the FAIL-1 new-tab row is green and, per E5, stable at 3 repeats × 2 browsers × 2 origins |
| **I3-1** (QA) N1-15 does not pin the cancel write | **CLOSED by me as behavior-correct, test-unpinned** | §4 last bullet: in-task read shows byte-identical storage at the cancel instant, chromium+firefox, file+HTTP |
| **I3-2** (QA) record wording "strengthening" | **NON-BLOCKING**, my reading agrees with QA: stronger on §6.D properties, narrower on byte-exactness |
| **I3-3** (QA) plain `npx` hangs | **CONFIRMED environmental**; all my runs used `npx --no-install` against the same local 1.65.1 binary |

## 7. G1 exit-criteria checklist

| Criterion (plan §4 / handoff §11) | Verdict | Evidence |
| --- | --- | --- |
| Fresh edits survive every **save** path (browser, native, fallback download) | **PASS** | E1 N1-05, FAIL-4a/b, N1-27..29b; `:3393-3475`; D001 capture-before-await |
| Fresh edits survive every **export** path | **PASS** | E1 N1-01..N1-07; §4 sync sites; my recovery-mode export probe 6/6 |
| Fresh edits survive every **switch** path | **FAIL** | Reason 1 (AUD-1): 6/6 browser×origin failures in recovery mode; normal-mode control passes |
| Close behavior is predictable | **PASS with documented residual** | N1-15/16/17 green, E5 84/84 stable; prompt is tied to global `stateDirty` (record §11) — predictable, documented, accepted non-blocking |
| Corrupted / quota-limited storage does not destroy recoverable notebooks | **PASS for stored data / FAIL for in-memory work** | Raw preserved and re-enterable (N1-11/12/13, FAIL-9), N1-10 quota honesty green; but recovery mode destroys live edits (reason 1) |
| Import errors never partially mutate active state | **PASS** | N1-21..N1-26b with byte-exact storage equality; validation completes before any mutation (`:3230-3370`) |
| Every N1 row passes on the frozen candidate in Chromium and Firefox on valid origins | **PASS as executed** | E1 176/176, E2 2/2, E3 178 listed; supplementary WebKit 89/89 effective (E6/E7) |
| …and no required scenario converted to a pass by omission | **FAIL** | The recovery-mode rebuild scenarios were never executed by any row; the packet records them as audited-complete (reasons 1, 2) |
| Storage keys / transfer contract unchanged | **PASS** | §2 key sweep; only the documented `np_notebook_state_recovery`; message shape and queue untouched (no diff hits) |
| No output persistence added | **PASS** | `saveState` serializes `id, type, language, content, executionCount` only (`:1790-1796`); transient fields dropped on import/load |
| No Phase 2 security change | **PASS** | Zero diff hits on execution/sanitizer/Bus/innerHTML/CDN lines (§2) |
| No severe unexplained regression; existing features smoke-tested | **PASS** | N1-30 green (E1); the only severe issue found (AUD-1) is explained and reproduced |
| Rollback compatibility demonstrated with candidate-written synthetic data | **PASS** | E2 2/2; fixture blob == baseline blob (§1) |

## 8. Residual risks and follow-ups

**Blocking:** §5 reasons 1 and 2.

**Non-blocking — should ride into Phase 2 or a follow-up batch:**

1. Pin the cancel-no-write property in N1-15 (move the existing `expect(...).toBe(before)` read *into* the same `page.evaluate` as the close click, as my probe does). Closes I3-1 in the suite.
2. `moveCell` (`:2389-2392`) still duplicates the sync inline instead of calling `syncActiveEditorsToModel()`; behaviourally equivalent today, but it is a second copy of the rule that can drift.
3. Repair path leaves a `reason: 'repaired'` envelope in `np_notebook_state_recovery` permanently: `registerRecoveryCommands()` returns early when `recoveryInfo` is null, so there is no UI action to clear it. Harmless, but add a discard/clear route or overwrite semantics.
4. In recovery mode, `applyImportedNotebooks` reports *"browser save failed"* (`:3249`) because `saveState()` returns `false` by design. Honest enough, but "storage not written (recovery mode)" would be clearer than "failed".
5. Close-prompt semantics: after the 650 ms autosave clears `stateDirty`, closing a tab no longer prompts even though nothing was ever written to disk, and the next save removes that notebook from storage. Documented in record §11 and accepted for G1; revisit disk-aware or per-notebook dirty semantics in Phase 2.
6. CI never executed (`.github/workflows/playwright.yml` reviewed statically only) and does not run `tests/phase1-rollback.spec.js`. WebKit is now known to be runnable locally; if Safari support matters, add it deliberately rather than claiming it is unavailable.
7. Real OS File System Access picker behaviour remains automation-unverifiable (labeled doubles only); Pyodide/Python and SQL engines were not exercised (out of scope, unchanged code); the app still depends on CDN assets and is not offline-capable; the plain-`npx` registry hang is environmental.

## 9. What the candidate has going for it

The engineering is otherwise strong and the iteration discipline is real: the change is confined to one file,
the sync/atomic-import/recovery design matches handoff §6 closely, the harness drives genuine browser paths
with exact-byte assertions and labeled boundary doubles only, the record's Phase-0 table marks its own
baseline-passing rows honestly, and the full required matrix plus rollback is green and stable under my own
runs (176/176, 2/2, 84/84 repeats, 178 listed, blob and fixture hashes matching). Reason 1 is a narrow,
mechanically fixable gap — one guard ordering plus three regression rows — not a design failure. It is
blocking because it is silent user data loss on a path the gate names explicitly, and because the packet
currently states that path is clean.

**Required for G1 in the next iteration:** fix AUD-1 at all three rebuild sites; add recovery-mode
edit→switch / edit→close-inactive / edit→load-demo regression rows asserting both text survival and byte-exact
preservation of the corrupt raw; correct record §2/§9/§13; re-freeze the candidate blob hash; rerun the matrix
and this document's probe set.

DECISION: REJECT
