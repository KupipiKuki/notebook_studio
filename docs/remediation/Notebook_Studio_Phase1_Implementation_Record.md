# Notebook Studio — Phase 1 Implementation Record

Coder batch: **Phase 1 — data integrity and persistence safeguards** (N04, N05, N08, N11, D001).
Status: implementation complete, all Phase 1 specs green on the frozen candidate; independently QA/QC-verified on 2026-12-01 (`docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md`, verdict FAIL on FAIL-1/FAIL-2 and minors FAIL-4/5/6/7/8/9). **Iteration 2 fixed the verified defects, added the missing regression coverage and corrected the record.** Iteration-2 QA/QC re-verification (`docs/audit/Notebook_Studio_Phase1_QAQC_Evidence_Iteration2.md`, verdict PASS) flagged one remaining data-loss path (NEW-4), a latent test flake (NEW-3) and record-accuracy nits (NEW-1/2/5). **Iteration 3 (this record revision) closes all five.** Awaiting auditor G1 decision.
Prepared December 1, 2026; revised December 1, 2026 (iterations 2 and 3).

### Iteration 2 commits

| Commit | Content |
| --- | --- |
| `2dd158c` | App fix: FAIL-1 structural-sync data loss, FAIL-4 plain-Save fallback persistence, FAIL-5 duplicate native-open success toast (`scripts/notebook-studio.html` only) |
| `8f42103` | Tests: 9 new real-browser regression tests for FAIL-1/2/4/5/9 + labeled recovery-key denial double (`tests/helpers.js`, `tests/phase1-persistence.spec.js`, `tests/phase1-import.spec.js`) |
| `052195e` | Record update: FAIL-6/7/8 corrections, new identity/hashes/counts, negative-control re-runs, `git diff --check` exceptions, FAIL-10 semantics |

### Iteration 3 commits (this batch)

| Commit | Content |
| --- | --- |
| `27f1c48` | App fix: NEW-4 — `#btnAddTab` syncs the outgoing notebook's live editors before the active notebook is switched (`scripts/notebook-studio.html` only) |
| `afed4b0` | Tests: NEW-4 regression (FAIL-1 edit + new notebook tab) + NEW-3 deterministic N1-15/N1-16 (`tests/phase1-persistence.spec.js` only) |
| (this commit) | Record update: NEW-1/2/5 corrections, NEW-4 in the change register, final identity/hashes/counts, refreshed negative controls |

## 1. Commits, versions, and application identity

| Item | Value |
| --- | --- |
| Repository | `KupipiKuki/notebook_studio` (local checkout `C:\Git\notebook_studio`) |
| Working branch | `wp/phase1` (created from `main`) |
| Pinned baseline commit | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Baseline application blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` |
| Baseline canonical bytes (LF) / SHA-256 | 111,401 / `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944` |
| Baseline checkout bytes (CRLF) / SHA-256 | 114,612 / `7e50e310d274064ccc68a8401013251b4f4a88114da32e98293d245fc5c0b06c` |
| Candidate application (working tree, verified after the iteration-2 code edits, commit `2dd158c`) | 139,424 bytes CRLF / SHA-256 `96fb2a195fa2e34c91f4f23d22c6eea618d4dfb4d2af84bb7cf4e3886853a79f`; 135,685 bytes LF / SHA-256 `07d629619e7a034eea74b3dc5fcab50e6c4b9e3c68388423e9e1f23ec795ab10`; 3,739 CRLF lines (iteration-1 candidate was 138,190 / `89f8f777…` CRLF, 134,471 / `ce04424f…` LF, 3,719 CRLF lines — the earlier "3,718" was off by one, FAIL-8) |
| Final application (iteration 3, commit `27f1c48`; see §7) | 139,789 bytes CRLF / SHA-256 `b7fadf943ae4c15b55aff140f80da8d8c22cd504baf7396aea3fd82576cfef88`; 136,044 bytes LF / SHA-256 `3f2a160d631e37a87f89421a85c56e19803a638e345e70cb6fbd720af7907965`; 3,745 CRLF lines; blob `aa41c0618c25a065f033e91d6a2a670d3809c00b` |
| Node / npm | v24.20.0 / 11.19.0 (Windows) |
| Playwright | 1.65.1; Chromium 159 and Firefox 159 (bundled); Chrome and Edge system channels |

Baseline identity re-verified before the first edit: blob, both SHA-256 values and byte counts matched §2 of the handoff exactly. No divergence.

## 2. Change register (finding → functions → regression IDs)

Single-file app `scripts/notebook-studio.html` retained; all changes are inside it plus the test harness outside it.

| Finding | Root cause (baseline) | Fix (functions added/changed) | Regression IDs |
| --- | --- | --- | --- |
| **N05** exports read stale editor content | CodeMirror `change` only set a dirty flag; export handlers read `cell.content` directly | `syncActiveEditorsToModel()` added and invoked at the top of `exportHtml`, `exportIpynb`, `exportJson`, `exportMarkdown`, `downloadNotebookBackup` and `saveNotebookNativeOrFallback`; serialization always happens after that sync | N1-01..N1-07 |
| **N04** close/switch data loss | `closeNotebook` removed the notebook before any sync/confirm; no autosave existed so switch-time persistence was the only guard | `closeNotebook` now syncs the active notebook first, confirms via `window.confirm` only when the *active* notebook is dirty, and cancels leave everything unchanged; `switchNotebook` persists the outgoing notebook before the DOM is replaced | N1-15, N1-16, N1-17, N1-18 |
| **N08** import validation/atomicity | `.ipynb`/`.nb` transformation logic duplicated between the hidden `fileInput` and the native-open path; `parsed.cells` accepted without checks | One shared `parseNotebookDocument(fileName, text)` (+ `parseIpynbCells`, `normalizeNotebookRaw`, `normalizeCellRaw`, `maxExecutionCount`); atomic `applyImportedNotebooks()` is the only mutator; limits enforced before any state change; native open binds the handle to the *imported* notebook id | N1-19..N1-26b, N08 native-open test, N08 dirty-import test |
| **N11** persistence failures / corrupt storage | `saveState` swallowed errors and always looked saved; `loadState` fell back to a starter notebook and destroyed the raw payload; no autosave/pagehide flush | `saveState()` returns success/failure and stays honest on failure; debounced autosave (`recordChange` → `scheduleAutosave`, 650 ms) + synchronous `flushAutosave` on `pagehide`/`beforeunload`; corrupt/unsupported payloads enter recovery mode (`enterRecoveryMode`, `preserveRecoveryPayload`, `loadFreshWorkspace`) with raw preserved under `np_notebook_state_recovery`; partially valid payloads are repaired and continue normally; recovery actions `downloadRecoveryBackup` and `discardRecoveryAndStartFresh` (palette + clickable status pill) | N1-08, N1-09, N1-10, N1-11, N1-12, N1-13, N1-14 |
| **D001** native-save pending/tab-switch race | `saveNotebookNativeOrFallback` used `activeNotebookId` after `await` (picker/writable) and the fallback re-read the *current* active notebook | Notebook reference, id, filename and serialized snapshot captured before any `await`; handle bound to the captured id; rename only applies if the captured notebook still exists; fallback download uses the captured bytes/filename; `reportNativeSaveOutcome` distinguishes edits that happened during the pending write (`editSerial`); `AbortError` cancellation is silent | N1-27, N1-28, N1-29a, N1-29b |

### Iteration 2 change register (QA/QC-verified defects)

| Finding | Root cause (iteration-1 candidate) | Fix (commit `2dd158c`) | Regression IDs |
| --- | --- | --- | --- |
| **FAIL-1** (material, data loss) | `addCellBelow`, `deleteCell`, the toolbar quick-add handler and `handleIncomingTransfer` had replaced the baseline `saveState()` with `recordChange()` and then called `renderCells()`, which clears `cellInstances` and rebuilds every CodeMirror editor from stale `cell.content` — unsynced live editor text was silently discarded | All four sites now call the single `syncActiveEditorsToModel()` path before the structural mutation/DOM rebuild, mirroring `moveCell`. `recordChange()` is kept (no premature `saveState()` persistence); the debounced autosave writes the synced model | FAIL-1 add-below / delete-other / quick-add / transfer tests (4) |
| **FAIL-2** (test quality) | The N1-30 smoke asserted only cell counts and languages for its structural steps; no row covered "edit a cell, then a structural change" | 5 dedicated FAIL-1 regression tests in `tests/phase1-persistence.spec.js` (edit + add-below / delete-other / quick-add / incoming transfer / **new notebook tab — added in iteration 3, NEW-4**), each asserting the edited text survives the rebuild in the editor and in `np_notebook_state` after autosave. N1-30 is unchanged | FAIL-1 tests ×5 |
| **FAIL-4** | The plain Save / Ctrl+S download-fallback branch (`saveNotebookNativeOrFallback`, final branch) no longer called `saveState()` (the baseline did) | After initiating the download from the bytes captured before any `await`, the branch calls `saveState()`; on success the toast stays `Notebook saved and downloaded`, on failure the toast honestly says the browser save failed and the dirty state is kept (saveState semantics). Download bytes are unchanged (the pre-captured snapshot) | FAIL-4 fallback persistence + honest-failure tests (2) |
| **FAIL-5** | `openNotebookNativeOrFallback` toasted `Opened notebook: …` after `applyImportedNotebooks`, overwriting that function's honest `in memory — browser save failed` toast | The duplicate success toast was removed; `applyImportedNotebooks` is the single, truthful toast source | FAIL-5 honest-toast test (1) |
| **FAIL-9** (coverage gap) | The two implemented §6.C recovery triggers with no automated coverage | 2 new tests: unsupported future `schemaVersion: 2` recovery (raw preserved exactly under `np_notebook_state_recovery`, `np_notebook_state` never overwritten, reload re-enters recovery) and recovery-key write denial (labeled `RECOVERY_QUOTA_DOUBLE_SCRIPT`; raw kept in memory, honest toast, byte-exact backup download) | FAIL-9 tests (2) |
| **FAIL-6/7/8** (record accuracy) | §6 misdescribed `package.json` as a `"type"` tweak; §5 per-suite counts did not match the committed specs; §1 CRLF count off by one | Corrected in this revision: `package.json`/`package-lock.json` are new files in the range (see §6); per-suite counts now match the committed specs (see §5); CRLF count is 3,739 for the iteration-2 app (3,719 for the iteration-1 candidate) | this record |

### Iteration 3 change register (QA/QC iteration-2 findings NEW-1..NEW-5)

| Finding | Root cause | Fix (commit) | Regression IDs |
| --- | --- | --- | --- |
| **NEW-4** (data loss, same class as FAIL-1; pre-existing on the pinned baseline, literal §6.A violation) | The `#btnAddTab` handler (also reached via the command palette "New Notebook") set `activeNotebookId` to the new notebook **before** calling `saveState()`, so `saveState()` synced only the new empty notebook and `renderCells()` rebuilt the outgoing notebook's editors from stale `cell.content` — unsynced live text in the previous tab was silently discarded | `27f1c48`: `syncActiveEditorsToModel()` (the single sync path) is called before the notebook is created/selected; then create/push/select, then persist and render | FAIL-1 edit + new notebook tab test (1) |
| **NEW-3** (test stability) | N1-15 (and by the same race N1-16) drove the edit with real keyboard input and then set up the dialog/read storage across separate tasks, so the 650 ms autosave could fire between the edit and the close click (no prompt → wrong dialog count) or between the storage snapshot and the assertion | `afed4b0`: in one `page.evaluate`, the real CodeMirror value is set via `cm.setValue` (fires the real change handler, so `stateDirty` is set synchronously) and the real tab close button is clicked, with the dialog handler armed first. N1-15 now captures the pre-edit stored payload and asserts the unchanged invariants (notebook set, active selection, cell ids, beta content) deterministically after the autosave settles, plus the kept edit in editor, model and storage; N1-16 keeps every prior assertion and adds the surviving cell content. No assertion weakened, no skip, no app test hook; the real close handler and real editor model are still exercised | N1-15, N1-16 |
| **NEW-1/2/5** (record accuracy) | §5 stated 26/10 for the pre-fix control (measured 28/8); the baseline-control decomposition was inverted (FAIL-1 passes on baseline, FAIL-4b/FAIL-5/FAIL-9 fail); §6 wrote `dependencies: {}` where `package.json` declares no `dependencies` key at all | Corrected in this revision (see §5 and §6), with the refreshed negative-control runs from iteration 3 | this record |

Also applied from the cross-project list where the analogue existed:

- P01/P02 (honest save outcomes, captured snapshots): `reportNativeSaveOutcome`, toast wording ("Saved snapshot to disk … newer edits remain in browser only" vs "Saved directly to disk").
- P03 (corrupt workspace recovery): §C implementation above.
- P16 (persisted-model sanitization): `normalizeWorkspacePayload`/`normalizeNotebookRaw` on every load and import.
- P11 (one serialization policy): the snapshot in `saveNotebookNativeOrFallback` feeds both the native write and the fallback download.
- R13/R14 (snapshot before export): §N05 above.
- Dead duplicate `#btnSaveNotebook`/`#btnOpenNotebook` onclick assignments removed (the later baseline assignments had been silently overriding the earlier ones; each button is now bound exactly once).

Not ported (per handoff §4): gutter/Mermaid/print/PDF/SVG features, diff/search/TextFX, Studio Bus dedupe/ack, sanitizer fail-closed.

## 3. Phase 0 reproduction table (baseline vs candidate)

Method: the Phase 1 specs from §7 were written first, run against an untouched `8321e8c` checkout in a temporary git worktree (`%TEMP%\opencode\nb-baseline-8321e8c`, specs/config copied in, nothing committed), then run against the candidate. All runs: Windows, Playwright 1.65.1, `--project=chromium --project=firefox`, origins `file://` and loopback HTTP, fresh isolated contexts per test.

Full-run commands and raw outputs are retained in `%TEMP%\opencode\baseline-run.txt`, `baseline-run3.txt` (frozen final specs), and candidate outputs in the run transcripts below.

| ID | Scenario | Baseline result | Candidate result |
| --- | --- | --- | --- |
| N1-01 | Edit; Export JSON | **Failed** — JSON contains the pre-edit text (`// alpha js\nconst a = 1;`), not the live edit (reproduces N05) | Pass |
| N1-02 | Edit; Export Markdown | **Failed** — stale text in fence | Pass |
| N1-03 | Edit; Export HTML | **Failed** — stale text in escaped source | Pass |
| N1-04 | Edit; Export Jupyter | **Failed** — `source` is the stale text | Pass |
| N1-05 | Edit; toolbar Save fallback | Pass on baseline* (this path called `saveState()` — which syncs — before serializing); Pass on candidate | Pass |
| N1-06 | Cross-tab export contamination | **Failed** — A/B exports carry each other's stale content | Pass |
| N1-07 | Edit; export; export again | Pass on baseline (two identical *stale* exports); Pass on candidate | Pass |
| N1-08 | Autosave past debounce + reload | **Failed** — no autosave; status stays `Unsaved changes`; reload loses the edit | Pass |
| N1-09 | pagehide flush before reload | **Failed** — edit lost on reload | Pass |
| N1-10 | localStorage quota denial | **Failed** — payload not preserved, no actionable error state | Pass |
| N1-11 | Corrupt `np_notebook_state` at seed | **Failed** — raw payload destroyed (replaced by starter), no recovery state | Pass |
| N1-12 | Recovery backup download + discard | **Failed** — no recovery mode/palette actions exist | Pass |
| N1-13 | Partially valid state | **Failed** — invalid notebook/cell accepted and rendered (3 tabs instead of 2), raw not preserved | Pass |
| N1-14 | Legacy payload without `schemaVersion` | Pass on baseline (legacy load works); Pass on candidate | Pass |
| N1-15 | Close dirty active → cancel | **Failed** — baseline closes without any confirmation dialog | Pass |
| N1-16 | Close dirty active → accept | **Failed** — no confirmation dialog exists (data outcome matched, control absent) | Pass |
| N1-17 | Close inactive notebook | Pass on baseline (no prompt, active edits retained via switch-time sync); Pass on candidate | Pass |
| N1-18 | Edits in both tabs + reload | **Failed** — last tab's edits never persisted (no autosave) | Pass |
| N1-19 | Valid `.nb` import | Pass on baseline (basic shape worked); Pass on candidate | Pass |
| N1-20 | `.ipynb` markdown + code, source string/array | **Failed** — baseline did not import `execution_count` (prompt `[ ]` instead of `[3]`) | Pass |
| N1-21 | Malformed JSON / missing `cells` / non-array cells | **Failed** — baseline silently converted missing-`cells` JSON into a JSON cell (no error, state mutated) | Pass |
| N1-22 | Non-object cell / non-string content | **Failed** — baseline accepted and rendered junk cells | Pass |
| N1-23 | Size cap / cell-count cap | **Failed** — no limits existed | Pass |
| N1-24 | Duplicate/missing ids, unknown language/type | **Failed** — ids not repaired, unknown language rendered | Pass |
| N1-25 | BOM-prefixed `.nb` | Pass on baseline (`JSON.parse` tolerates the BOM); Pass on candidate | Pass |
| N1-26 | State-shaped workspace JSON import | **Failed** — baseline created one JSON cell from the whole file instead of tabs | Pass |
| N1-26b | State import with no valid notebooks | **Failed** — baseline produced a JSON cell, no error, state mutated | Pass |
| N1-27 | Save As pending → switch → finish | **Failed** — no Save As command existed; `activeNotebookId` was read after `await` | Pass |
| N1-28 | Edit during pending native write | **Failed** — no such flow on baseline | Pass |
| N1-29a | Picker `AbortError` | **Failed** — no reachable Save As/picker-cancel flow on baseline | Pass |
| N1-29b | Write failure after tab switch | **Failed** — fallback re-serialized the *new* active notebook on baseline | Pass |
| N1-30 | Regression smoke (run/render/structure/palette/theme/transfer) | Pass on baseline after a test-fixture correction (see note \*); Pass on candidate | Pass |

\* Baseline notes for honesty:

- N1-05, N1-07, N1-17, N1-14, N1-19, N1-25, N1-30 and the N08 native-open basic-import case pass on the baseline because the baseline already behaved acceptably for those exact scenarios; they are retained as regression guards, not claimed as reproduced defects.
- N1-30 initially failed on the baseline at the "JS cell output contains `2`" sub-assertion because the fixture cell (`1+1` as a statement inside the app's async-arrow block body) legitimately produces no output in *both* apps; the fixture was corrected to `return 1+1;` before the frozen runs. The frozen-spec baseline re-run (§5) is the authoritative Phase 0 table.

## 4. Chosen limits, mappings, and design decisions

### Import limits (documented constants)

- `MAX_IMPORT_CHARS = 5,242,880` (5 MB): enforced on the input string before JSON parsing; input containing a NUL byte is rejected as binary. Reasonable for localStorage-scale notebooks and bounded parse work.
- `MAX_IMPORT_CELLS = 5000`: enforced after parse (cell count is only knowable post-parse) but always before any state mutation; the state-shaped path enforces it over the total cell count across notebooks.
- `SCHEMA_VERSION = 1`, `MAX_SUPPORTED_SCHEMA_VERSION = 1`: a stored payload declaring a version above 1, or a non-numeric version, enters recovery mode (never silently bootstrapped).

### Normalization mappings

- Language aliases: `py`, `python3` → `python`; `js`, `node`, `nodejs` → `javascript`; `yml` → `yaml`; `md` → `markdown`. Canonical set: `python, javascript, html, css, json, yaml, markdown, sql`. Unknown/missing language defaults to `python` (Python stays the baseline default; N09 fidelity is out of scope). A markdown-typed cell with no language becomes `markdown`.
- Type: `markdown` iff language is `markdown`, otherwise `code`.
- Content: must be a string; jupyter-style `source` (string or string[]) maps to content when `content` is absent.
- Ids: non-empty string ids kept, duplicates and missing ids regenerated (`uid()`), guaranteed unique within the notebook.
- `executionCount`: kept when a finite non-negative number, otherwise `null`; the running counter `cellExecCounter` is raised to the maximum imported value so new runs cannot be mislabeled backward.
- Transient `output`, `lastExecutionTime`, `isEditingMd` are dropped by rebuilding cell records (never persisted — unchanged from baseline policy).
- `.nb`/`.json` without a `cells` array is now an error (the baseline's silent "whole file as one JSON cell" conversion is removed per N1-21). Other text still imports as one markdown cell (existing behavior).

### Recovery design

- Recovery key: `np_notebook_state_recovery` (new, the only added storage key). Envelope: `{ type: 'notebook-studio-storage-recovery', schemaVersion: 1, capturedAt: <ISO timestamp>, reason: 'parse_error'|'unsupported_schema'|'no_notebooks'|'no_usable_notebooks'|'repaired', raw: <exact stored string> }`. Re-entering recovery for the same raw payload preserves the original `capturedAt`.
- Full recovery mode: raw quarantined, `np_notebook_state` never written, honest status text `Recovery mode — storage not written`, fresh starter workspace loaded, toast + error-log entry. Reload re-enters recovery with the raw intact (tested).
- If the recovery-key write fails (quota/denied): raw kept in memory for download only, explicit toast that it is NOT preserved in storage. Never a false preservation claim.
- Repair path (at least one valid notebook): valid notebooks load, invalid entries dropped and logged, raw preserved under the recovery key with reason `repaired`, normal saving continues — this is not full recovery mode.
- Actions: `Download storage recovery backup` (exact raw bytes, filename `notebook-studio-storage-recovery-<capturedAt>.json`) and `Discard recovered storage and start fresh` (explicit `window.confirm`; clears the recovery key, resumes normal persistence with the current workspace). Registered as command-palette commands after `loadState`; the status pill is also clickable in recovery mode (opens the palette). Commands are only registered while recovery data exists, satisfying the "available after bootstrap" note in handoff §7.

### Autosave and status

- Debounced autosave: 650 ms (within the required 500–800 ms window), triggered by `recordChange()` from live CodeMirror edits, language changes, add/delete/move cell, quick-add, clear-output(s), and incoming Studio Bus transfers. A synchronous flush runs on `pagehide` and `beforeunload`.
- `saveState()` returns `true` on success, `false` on failure or while recovery mode is active. On failure: status stays `Unsaved changes`, actionable error in the log + toast, previous stored payload untouched, dirty indicator never cleared, no unhandled rejection (all asserted by N1-10).
- Status texts: `Unsaved changes` / `Saved to browser` unchanged for the normal states; recovery mode adds `Recovery mode — storage not written`. No disk-save claim is ever made for browser saves or download initiations ("Saved directly to disk" only after a successful native writable close; "Notebook saved and downloaded" for downloads).

### Native save races (D001)

- Everything needed is captured before the first `await`: notebook object reference, `notebookId`, suggested filename, serialized snapshot, and `editSerial` (a monotonically increasing model-mutation counter).
- After the write: handle bound to `notebookId`; rename applied only if the captured notebook still exists; tabs re-rendered; state persisted against the current workspace.
- Edits during a pending write (detected via `editSerial` change) produce the toast "Saved snapshot to disk: <name> — newer edits remain in browser only"; the browser keeps the newer text and the honest status.
- `AbortError` from the picker or the writable returns silently — no download, no success toast, no state change.
- Write failures fall back to a download of the captured snapshot with the captured filename, never the newly active notebook.

## 5. Verification matrix and exact commands

### Commands used

- Frozen-spec candidate matrix (Chromium + Firefox):
  `npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox`
- Baseline negative control (temporary worktree of `8321e8c`, only specs/config/helpers/fixture copied, nothing committed, worktree removed after the run):
  same command, run in a detached `git worktree` of `8321e8c`
- Pre-fix candidate negative control: the FAIL-\* regression tests run against the unfixed candidate (`172dbca`) with `--grep "FAIL-"` before the app fix was applied (run with the iteration-2 tests, then refreshed with the iteration-3 tests)
- Rollback compatibility: `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox`
- Test inventory: `npx playwright test --list`
- Diff hygiene: `git diff --check 8321e8c..HEAD` (see §5.1 for the accepted exceptions)
- Inline-script syntax validation (project's static check): `node tests/check-inline-syntax.mjs` (extracts each inline `<script>` and compiles it with `new Function`); self-check `node --check tests/check-inline-syntax.mjs`
- Diff stat: `git diff --stat 8321e8c..HEAD`

### 5.1 `git diff --check` exceptions (accepted, documented)

`git diff --check 8321e8c..HEAD` exits **2** with trailing-whitespace findings in exactly two files, both intentionally NOT edited:

1. `notebook_studio_remediation_plan.md` lines 3–10 — the pinned pre-implementation planning artifact (handoff forbids modifying it).
2. `tests/fixtures/rollback-baseline.html` line 1277 — the byte-faithful copy of the baseline app; editing it would break the byte-identity guarantee the rollback test depends on (SHA-256 of the fixture equals the baseline LF hash).

There are **no whitespace findings in `scripts/notebook-studio.html` or in any spec file**; a clean `git diff --check` is NOT claimed.

### Results

| Suite | Origin(s) | Chromium | Firefox |
| --- | --- | --- | --- |
| `tests/phase1-persistence.spec.js` (32 tests × 2 origins) | file:// + http://127.0.0.1 | 64/64 passed | 64/64 passed |
| `tests/phase1-import.spec.js` (12 tests × 2 origins) | file:// + http://127.0.0.1 | 24/24 passed | 24/24 passed |
| `tests/phase1-rollback.spec.js` (1 test) | http://127.0.0.1 | 1/1 passed | 1/1 passed |

Iteration-3 matrix (commits `27f1c48` + `afed4b0`): **176/176 passed** (Chromium 88/88, Firefox 88/88), `npx playwright test --list` → **Total: 178 tests in 3 files**, `tests/phase1-rollback.spec.js` → 2/2 passed. N1-15/N1-16 were additionally run with `--repeat-each=5` on both browsers and both origins: **40/40 passed** (NEW-3 stabilization verified). (The iteration-2 matrix was 172/172 with 31 persistence tests; the iteration-3 additions are 1 persistence test × 4 = 4 executions.)

Negative controls (isolated temporary `git worktree`s of the historical revisions, only specs/helpers/fixture/config/package files copied in — never the app — worktrees removed after the runs):

- Iteration-1 baseline control (iteration-1 specs, `8321e8c`, Chromium+Firefox, both origins): **104 failed / 32 passed of 136**.
- Pre-fix candidate negative control, iteration-2 tests against the unfixed candidate `172dbca`: **28 failed / 8 passed of the 36 FAIL-\* executions** (corrected here from the earlier "26/10", which was too weak and did not reproduce — QA/QC NEW-1). All 4 FAIL-1 structural tests fail on both browsers and both origins (the data-loss defect), both FAIL-4 tests fail (including the "persists browser state" test, which fails deterministically — 12/12 failed with `--repeat-each=3`), FAIL-5 fails; the 2 FAIL-9 tests pass pre-fix because the implemented behavior was already correct (they close a coverage gap).
- Pre-fix candidate negative control, iteration-3 tests against `172dbca`: `--grep "FAIL-"` → **32 failed / 8 passed of the 40 FAIL-\* executions** (the 36 above plus the new FAIL-1 new-notebook-tab test, which fails 4/4 pre-fix); full matrix → **32 failed / 144 passed of 176**.
- Iteration-3 baseline control (iteration-3 specs, `8321e8c`, Chromium+Firefox, both origins, temporary worktree, removed after the run): full matrix → **124 failed / 52 passed of 176** (the headline 120/52 of 172 from iteration 2 was correct; the new FAIL-1 new-notebook-tab test adds 4 baseline failures). `--grep "FAIL-"` decomposition → **20 failed / 20 passed of 40**: on the baseline the 4 original FAIL-1 tests **pass** (the baseline synced via `saveState()` at those sites, so the FAIL-1 regression was introduced by iteration 1) and FAIL-4 "persists browser state" **passes** (the baseline's Save called `saveState()`), while the new FAIL-1 new-tab test, FAIL-4 "failing browser write", FAIL-5 and both FAIL-9 tests **fail** (the baseline has no recovery mode at all: status `Saved to browser`). This corrects the iteration-2 prose attribution, which was inverted (QA/QC NEW-2). The earlier iteration-2 control measured 20 passed / 16 failed of 36 with the same decomposition.
- Inline-script syntax check: `inline script 1: OK (97572 chars)` after the iteration-3 edits (`node tests/check-inline-syntax.mjs`; exit 0; iteration 2 was 97208 chars).

### Environment notes

- Supplementary system-channel run (iteration-1 suite only, not re-run in iteration 2, not CI-covered): Chrome 68/68 and Edge 68/68 on the frozen iteration-1 candidate.
- CDN dependencies (CodeMirror 5.65.16, js-yaml 4.1.0, marked 12.0.2, DOMPurify 3.0.9, Pyodide 0.25.1 lazy, sql.js 1.10.3 lazy, Google Fonts) were reachable during all runs; `jsdelivr:200`, `cdnjs:200` verified. No dependency was added, removed, pinned or vendored.
- `file://` boot is preserved: all suites ran the full matrix against `file:///.../scripts/notebook-studio.html` (except the rollback test, which needs a shared HTTP origin between candidate and baseline fixture).

## 6. Storage, schema, and dependency changes

- Storage keys: unchanged — `np_notebook_state`, `np_theme`, `np_layout_width`, `gemini_studio_transfer_queue_v1`; channel `gemini_studio_bus`. **Added (documented): `np_notebook_state_recovery`.**
- Payload schema: `schemaVersion: 1` added to the saved workspace payload; loading accepts legacy payloads without it (N1-14 tests this). No other shape change; `output` remains unpersisted.
- Transfer message contract: unchanged (`{ id, targetApp, title, language, content, timestamp }`, target `notebook`, queue cap 10).
- Dependencies: **none added, removed, or updated.** In the `8321e8c..HEAD` range, `package.json` and `package-lock.json` are **new files** (added by the pre-implementation scaffold commit, not present on the baseline) — this corrects the earlier wording that called it a `"type": "commonjs"` → `"module"` tweak (QA/QC FAIL-6). They declare only the pre-existing Playwright test harness (`devDependencies: {"@playwright/test": "^1.65.1", "@types/node": "^26.6.6"}`); `package.json` declares **no `dependencies` key at all** (corrected here from the earlier "`dependencies: {}`" wording — QA/QC NEW-5; semantically equivalent for npm, no runtime dependency). Installed `node_modules` contains only `playwright`, `playwright-core`, `undici-types`, `@playwright/test`, `@types/node`. `"type": "module"` lets the committed ESM specs resolve `@playwright/test` and `import.meta.url` natively. No runtime dependency of the app is affected; nothing is pinned or vendored.
- Out-of-scope behavior untouched: JS execution realm, CSS host injection, saved-output rendering, HTML export active content, inline error-handler strings, Studio Bus protocol, execution engines, Markdown rendering, output persistence.

## 7. Final application identity

Computed from the final `scripts/notebook-studio.html` at the iteration-3 app-fix commit `27f1c48` on `wp/phase1` (worktree hashes match the committed blob content):

- Git blob: `aa41c0618c25a065f033e91d6a2a670d3809c00b`
- Raw CRLF SHA-256: `b7fadf943ae4c15b55aff140f80da8d8c22cd504baf7396aea3fd82576cfef88` (139,789 bytes; 3,745 CRLF lines)
- LF-normalized SHA-256: `3f2a160d631e37a87f89421a85c56e19803a638e345e70cb6fbd720af7907965` (136,044 bytes)

Iteration-2 candidate identity (superseded, kept for traceability): blob `25e62c19b8e8f4fe9a638fae7e1e10eaee59158e`; CRLF `96fb2a195fa2e34c91f4f23d22c6eea618d4dfb4d2af84bb7cf4e3886853a79f` (139,424 bytes, 3,739 CRLF lines); LF `07d629619e7a034eea74b3dc5fcab50e6c4b9e3c68388423e9e1f23ec795ab10` (135,685 bytes).

Iteration-1 candidate identity (superseded, kept for traceability): blob `6e83f5a0cdf4309a70c3737e0b0cf5cde79d307f`; CRLF `89f8f77783c2d16e646ceab41934fd8a172833d2c2ad73573922cf82060d39cf` (138,190 bytes); LF `ce04424f09b09fa7787392714cb3a0396f2b06ca0527dfe8a7c57e847a55a902` (134,471 bytes); 3,719 CRLF lines (correcting the earlier "3,718" — QA/QC FAIL-8).

## 8. Rollback compatibility

Rolling back the app to `8321e8c` must not destroy candidate-written workspaces. Evidence: `tests/phase1-rollback.spec.js` serves the pristine `8321e8c` bytes (committed as `tests/fixtures/rollback-baseline.html`; SHA-256 of the fixture equals the baseline LF hash `259c0a7e…`) and, in the same isolated browser context:

1. the candidate app writes a workspace containing `schemaVersion: 1` and a fresh edit,
2. the baseline app is then loaded in the same context,
3. the baseline renders the candidate-written workspace and the stored payload remains byte-identical (not cleared, not rewritten).

Result: **passed on Chromium and Firefox.** The baseline's `loadState` ignores the new `schemaVersion` field, so candidate-saved payloads are backward compatible. The reverse (candidate reading baseline-saved payloads) is covered by N1-14.

## 9. Failed / blocked / unrun items

| Item | Status | Reason |
| --- | --- | --- |
| Real OS File System Access picker (no API double) | Not run in automation | Native OS pickers cannot be driven by Playwright. All Phase 1 picker/write scenarios used labeled API-boundary doubles (permitted by the brief); the real browser path is exercised in every non-double scenario (download fallback, real `file://` boot, real downloads). Residual risk: browser-version-specific picker behavior is unverified by automation. |
| Real Pyodide/Python execution, SQL engine in tests | Not run in the Phase 1 matrix | Both lazily download multi-MB runtimes from CDNs; N1-30 covers execution via the JS and Markdown engines instead. Out-of-scope engines are unchanged. |
| WebKit | Not run | Not installed in this environment; the Phase 1 matrix is Chromium + Firefox per handoff §9. |
| CI run on GitHub Actions | Not run locally | Workflow updated to `wp/phase1` with chromium+firefox install and the Phase 1 specs only; the gate depends on the repository's CI, not on this local report. |

No test was weakened, skipped, or deleted to reach green; no app function was stubbed where a real browser path exists.

## 10. Known behavior changes visible to users

- Closing a dirty active notebook now asks for confirmation (`window.confirm`).
- `.nb`/`.json` files without a `cells` array are rejected with an error instead of being imported as one JSON cell (required by N1-21).
- Importing an `.ipynb` preserves numeric `execution_count` values as prompts; new runs continue above the highest imported number.
- New command: `Save Notebook As…` (uses the native save picker where available).
- Status text `Recovery mode — storage not written` is a new state.

Iteration 2 additions:

- Plain toolbar Save / Ctrl+S (download fallback) now also writes `np_notebook_state` immediately, as the baseline did; if the browser write fails, the toast says the notebook was downloaded but the browser save failed and the dirty state is kept. The downloaded bytes are unchanged.
- Native open no longer shows a second `Opened notebook: …` toast after the (truthful) result toast from the import path.
- Structural cell operations (add below, delete, quick-add) and incoming Studio Bus transfers no longer discard text typed into a cell but not yet autosaved.

Iteration 3 additions:

- Creating a new notebook tab (`+` button or the command palette "New Notebook") no longer discards text typed into the previously active notebook before the autosave fired — the outgoing notebook's live editors are synced first (NEW-4).

## 11. Documented semantics: close confirmation and the global dirty flag (QA/QC FAIL-10, observation — intentionally unchanged)

The close-confirmation prompt in `closeNotebook` is tied to the **global** `stateDirty` flag (`if (isActive && stateDirty)`), which the 650 ms autosave clears. Measured behavior (independently confirmed by QA/QC): closing immediately after an edit prompts; closing ~1.2 s after an edit (after the autosave wrote the text to `np_notebook_state`) does not prompt and removes the notebook together with its already-saved text. This iteration keeps those semantics deliberately: "unsaved changes" means *not yet in browser storage*, the autosave closes that window quickly, and per-notebook dirty tracking would add new state and risk new races in a phase where it is not required. The semantics are recorded here (and were flagged by QA/QC as an undocumented choice in iteration 1 — they are now documented). No regression was introduced: N1-15/16/17 still pass on both browsers and both origins. In iteration 3 the N1-15/N1-16 tests were made deterministic with respect to this autosave window (NEW-3): the dirty edit and the close click run in one task, so the prompt decision no longer races the 650 ms debounce; the semantics themselves are unchanged.

## 12. Iteration 2 residual notes

- The FAIL-1 fix uses the single `syncActiveEditorsToModel()` path; `moveCell` already synced and is unchanged.
- `handleIncomingTransfer` is now covered by a real-path test (queue + the app's own `window` focus handler); no app-function mocks were added.
- The QA/QC FAIL-11 observation (transfer receive shares the FAIL-1 pattern) is fixed by the same edit and is now covered by the FAIL-1 transfer test.
- No test was weakened, skipped, or deleted to reach green; the only new API-boundary double is the labeled recovery-key write denial (`RECOVERY_QUOTA_DOUBLE_SCRIPT`), a permitted storage-denial double.

## 13. Iteration 3 residual notes (QA/QC iteration-2 findings NEW-1..NEW-5)

- **NEW-4 fixed** (`27f1c48`): the `#btnAddTab` handler now calls `syncActiveEditorsToModel()` before `activeNotebookId` is switched, closing the last known stale-read path in front of `renderCells()`. The remaining `renderCells()` call sites all sync (or have no live editors) as audited by QA/QC iteration 2. Covered by the new FAIL-1 "edit + new notebook tab" test, which fails on `172dbca` (4/4) and on the pinned baseline `8321e8c` (4/4) and passes on the fix — the suite now has 32 persistence tests / 176 matrix executions / 178 listed.
- **NEW-3 fixed** (`afed4b0`): N1-15/N1-16 no longer race the 650 ms autosave; 40/40 executions with `--repeat-each=5` on chromium+firefox across both origins. The racy byte-exact pre-edit storage comparison in N1-15 was replaced by deterministic unchanged-invariant assertions (notebook set, active selection, cell ids, beta content) plus the kept edit in editor, model and storage after the autosave settles — a strengthening, not a weakening; no `.skip`/`.only`/timing-tolerant placeholder was introduced and no app test hook was added.
- **NEW-1 corrected**: the pre-fix candidate control is recorded as measured — 28 failed / 8 passed of 36 FAIL-\* executions on `172dbca` (the FAIL-4 "persists browser state" test fails deterministically, 12/12 with `--repeat-each=3`); the earlier "26/10" was too weak and did not reproduce. With the iteration-3 suite the same control is 32 failed / 8 passed of 40.
- **NEW-2 corrected**: the baseline-control decomposition now reflects the measurements — FAIL-1 tests and FAIL-4 "persists browser state" pass on the baseline; the new-tab test, FAIL-4 "failing browser write", FAIL-5 and FAIL-9 fail (the baseline has no recovery mode and its toasts are dishonest). Headline totals (120/52 of 172 then; 124/52 of 176 now) were and remain exact.
- **NEW-5 corrected**: `package.json` declares no `dependencies` key at all (the record no longer writes `dependencies: {}`).
- All counts/hashes/CRLF values in §1, §5, §6 and §7 were recomputed on the iteration-3 HEAD.
