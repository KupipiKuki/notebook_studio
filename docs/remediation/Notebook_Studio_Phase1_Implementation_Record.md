# Notebook Studio — Phase 1 Implementation Record

Coder batch: **Phase 1 — data integrity and persistence safeguards** (N04, N05, N08, N11, D001).
Status: implementation complete, all Phase 1 specs green on the frozen candidate; independently QA/QC-verified on 2026-12-01 (`docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md`, verdict FAIL on FAIL-1/FAIL-2 and minors FAIL-4/5/6/7/8/9). **Iteration 2 fixed the verified defects, added the missing regression coverage and corrected the record.** Iteration-2 QA/QC re-verification (`docs/audit/Notebook_Studio_Phase1_QAQC_Evidence_Iteration2.md`, verdict PASS) flagged one remaining data-loss path (NEW-4), a latent test flake (NEW-3) and record-accuracy nits (NEW-1/2/5). **Iteration 3 (this record revision) closes all five.** The independent G1 auditor **rejected** the frozen candidate (`098790b`) with one blocking silent-data-loss path (AUD-1: recovery-mode rebuild paths destroyed unsynced live edits) and one evidence-accuracy defect (§5 of `docs/audit/Notebook_Studio_Phase1_Auditor_Decision.md`). **Iteration 4 (this record revision) fixes AUD-1 at all three rebuild sites, adds the regression coverage, pins the auditor's N1-15 follow-up, and corrects §2, §9 and §13.**
Prepared December 1, 2026; revised December 1, 2026 (iterations 2, 3 and 4); **follow-up batch added December 2, 2026 (§15 — closes the auditor's non-blocking follow-ups in §6 of `Notebook_Studio_Phase1_Auditor_Decision_AUD1.md` plus the user-approved per-notebook unsaved-to-file behavior change).**

### Follow-up batch commits (December 2, 2026)

| Commit | Content |
| --- | --- |
| `472b58c` | App + tests + CI: F1 per-notebook unsaved-to-file tracking (persisted additively), F2 preserved-recovery palette actions, F3 recovery-mode import toast, F4 sync-throw honest failure, F5 close-during-pending-write guard, F6 rollback spec in CI; 10 new tests N1-31a/b, N1-32..N1-38, N1-39 |
| (this commit) | Record update: new §15 (register, identity, evidence), §11 supersession note, §10 user-visible changes, §9 unrun items; cycle-log entry |
| `8e51a3e` | Remediation (QA/QC I5-1): `Clear preserved storage backup` is now a durable overwrite path (app), N1-37 rewritten for overwrite + reload durability (tests); see §15.7 |
| (record-only) | Handoff §2 dated correction note; §10 wording, §15 annotations, new §15.7 correction/evidence/identity; cycle-log line |
| `dbbb8c1` | Test-only coverage addition: N1-40 — the §15.7 failure branch (save failure keeps the envelope, honest toast); no app change, identity unchanged; see §15.8 |
| (record-only) | Record §15.3/§15.8 evidence update; cycle-log line |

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

### Iteration 4 commits (auditor G1 remediation)

| Commit | Content |
| --- | --- |
| `3c54ecb` | App fix: AUD-1 — the editor→model sync now runs above the recovery guard in `saveState()`, and the three DOM-rebuilding sites (`switchNotebook`, `closeNotebook` inactive-target branch, `loadStarterNotebook`) sync directly before rebuilding; `moveCell` routed through the single sync path (`scripts/notebook-studio.html` only) |
| `4090f84` | Tests: 3 recovery-mode rebuild regressions (AUD-1) + in-task N1-15 cancel-no-write pin (auditor follow-up 1) (`tests/phase1-persistence.spec.js` only) |
| (this commit) | Record update: AUD-1 in the change register, §2/§9/§13 corrections, final identity/hashes/counts, AUD-1 negative controls |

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
| Application (iteration 3, commit `27f1c48`; superseded by iteration 4, see §7) | 139,789 bytes CRLF / SHA-256 `b7fadf943ae4c15b55aff140f80da8d8c22cd504baf7396aea3fd82576cfef88`; 136,044 bytes LF / SHA-256 `3f2a160d631e37a87f89421a85c56e19803a638e345e70cb6fbd720af7907965`; 3,745 CRLF lines; blob `aa41c0618c25a065f033e91d6a2a670d3809c00b` |
| Final application (iteration 4, commit `3c54ecb`; see §7) | 140,716 bytes CRLF / SHA-256 `be504467247a1aa70950f4ecbd43d4464741aa071a16cd2f64c63a359808aa26`; 136,959 bytes LF / SHA-256 `f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502` (corrected per QA/QC I4-1; recomputed from the committed app bytes); 3,757 CRLF lines; blob `f0dae4680f4706fa756a49918dbd411053728418` |
| Node / npm | v24.20.0 / 11.19.0 (Windows) |
| Playwright | 1.65.1; Chromium 159 and Firefox 159 (bundled); Chrome and Edge system channels |

Baseline identity re-verified before the first edit: blob, both SHA-256 values and byte counts matched §2 of the handoff exactly. No divergence.

## 2. Change register (finding → functions → regression IDs)

Single-file app `scripts/notebook-studio.html` retained; all changes are inside it plus the test harness outside it.

| Finding | Root cause (baseline) | Fix (functions added/changed) | Regression IDs |
| --- | --- | --- | --- |
| **N05** exports read stale editor content | CodeMirror `change` only set a dirty flag; export handlers read `cell.content` directly | `syncActiveEditorsToModel()` added and invoked at the top of `exportHtml`, `exportIpynb`, `exportJson`, `exportMarkdown`, `downloadNotebookBackup` and `saveNotebookNativeOrFallback`; serialization always happens after that sync | N1-01..N1-07 |
| **N04** close/switch data loss | `closeNotebook` removed the notebook before any sync/confirm; no autosave existed so switch-time persistence was the only guard | `closeNotebook` now syncs the active notebook first, confirms via `window.confirm` only when the *active* notebook is dirty, and cancels leave everything unchanged; `switchNotebook` persists the outgoing notebook before the DOM is replaced. **Scope correction (iteration 4, AUD-1):** the original `switchNotebook` persistence went through `saveState()`, which returned at the recovery guard *before* syncing — the promise did not hold in recovery mode, the state this same batch introduced. Since iteration 4 every rebuild site syncs directly (§ "Iteration 4 change register") and `saveState()` syncs above the guard | N1-15, N1-16, N1-17, N1-18; AUD-1 recovery switch/close tests |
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

### Iteration 4 change register (auditor G1 rejection — AUD-1, see `docs/audit/Notebook_Studio_Phase1_Auditor_Decision.md` §5)

| Finding | Root cause | Fix (commit `3c54ecb`) | Regression IDs |
| --- | --- | --- | --- |
| **AUD-1** (silent, unrecoverable data loss; G1-blocking; third occurrence of the FAIL-1/NEW-4 defect class) | `saveState()` returned at the `recoveryInfo` guard **before** `syncActiveEditorsToModel()`, and three DOM-rebuilding consumers relied on `saveState()` for the sync: `switchNotebook` (saved, then `renderCells()`), `closeNotebook`'s inactive-target branch (the sync was guarded by `if (isActive)`, and the branch still re-rendered the active tab), and `loadStarterNotebook` (saved **after** `activeNotebookId` had already been switched to the demo notebook). In recovery mode each site rebuilt the editors from stale `cell.content` and silently destroyed unsynced live text — no log, toast or error; the corrupt raw in storage was untouched, so the loss was purely in-memory and invisible | (1) `syncActiveEditorsToModel()` moved **above** the `recoveryInfo` guard in `saveState()` as defense in depth — model-only sync now happens even when storage writes are forbidden; the guard is unchanged: `np_notebook_state` is never written in recovery mode and `saveState()` still returns `false`. (2) The three structural sites now sync **directly** (handoff §6.A): `switchNotebook` before `activeNotebookId` changes; `closeNotebook` unconditionally before the confirm/removal path (not only when the target is active); `loadStarterNotebook` before pushing/switching to the demo notebook. No duplicate storage writes were added. (3) `moveCell` now calls the shared sync path instead of its inline loop (one policy, behavior unchanged) | 3 new tests in `tests/phase1-persistence.spec.js`: AUD-1 recovery edit + tab switch + switch back; AUD-1 recovery edit + close inactive tab; AUD-1 recovery edit + Load Polyglot Demo + switch back (each: chromium/firefox × file/http) |

Auditor follow-up 1 (I3-1) is also closed in the suite: N1-15 now reads `localStorage['np_notebook_state']` **in the same task as the close click** and asserts it is byte-identical to the pre-edit payload — the cancel branch performs no storage write at all. The deterministic one-task edit+close semantics (NEW-3) and the close-prompt semantics (§11) are unchanged; no autosave race was reintroduced.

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
| `tests/phase1-persistence.spec.js` (35 tests × 2 origins; 32 until iteration 4) | file:// + http://127.0.0.1 | 70/70 passed | 70/70 passed |
| `tests/phase1-import.spec.js` (12 tests × 2 origins) | file:// + http://127.0.0.1 | 24/24 passed | 24/24 passed |
| `tests/phase1-rollback.spec.js` (1 test) | http://127.0.0.1 | 1/1 passed | 1/1 passed |

Iteration-3 matrix (commits `27f1c48` + `afed4b0`; historical): **176/176 passed** (Chromium 88/88, Firefox 88/88), `npx playwright test --list` → **Total: 178 tests in 3 files**, `tests/phase1-rollback.spec.js` → 2/2 passed. N1-15/N1-16 were additionally run with `--repeat-each=5` on both browsers and both origins: **40/40 passed** (NEW-3 stabilization verified). (The iteration-2 matrix was 172/172 with 31 persistence tests; the iteration-3 additions are 1 persistence test × 4 = 4 executions.)

Iteration-4 matrix (commits `3c54ecb` + `4090f84`): **188/188 passed** (Chromium 94/94, Firefox 94/94), `npx playwright test --list` → **Total: 190 tests in 3 files**, `tests/phase1-rollback.spec.js` → 2/2 passed (`git diff --check 8321e8c..HEAD` unchanged: only the two documented exceptions of §5.1). The 3 new AUD-1 recovery tests plus N1-15/N1-16 were run with `--repeat-each=5` on both browsers and both origins: **100/100 passed**. The inline-script syntax check reads `inline script 1: OK (98487 chars)` (iteration 3 was 97572).

Negative controls (isolated temporary `git worktree`s of the historical revisions, only specs/helpers/fixture/config/package files copied in — never the app — worktrees removed after the runs):

- Iteration-1 baseline control (iteration-1 specs, `8321e8c`, Chromium+Firefox, both origins): **104 failed / 32 passed of 136**.
- Pre-fix candidate negative control, iteration-2 tests against the unfixed candidate `172dbca`: **28 failed / 8 passed of the 36 FAIL-\* executions** (corrected here from the earlier "26/10", which was too weak and did not reproduce — QA/QC NEW-1). All 4 FAIL-1 structural tests fail on both browsers and both origins (the data-loss defect), both FAIL-4 tests fail (including the "persists browser state" test, which fails deterministically — 12/12 failed with `--repeat-each=3`), FAIL-5 fails; the 2 FAIL-9 tests pass pre-fix because the implemented behavior was already correct (they close a coverage gap).
- Pre-fix candidate negative control, iteration-3 tests against `172dbca`: `--grep "FAIL-"` → **32 failed / 8 passed of the 40 FAIL-\* executions** (the 36 above plus the new FAIL-1 new-notebook-tab test, which fails 4/4 pre-fix); full matrix → **32 failed / 144 passed of 176**.
- Iteration-3 baseline control (iteration-3 specs, `8321e8c`, Chromium+Firefox, both origins, temporary worktree, removed after the run): full matrix → **124 failed / 52 passed of 176** (the headline 120/52 of 172 from iteration 2 was correct; the new FAIL-1 new-notebook-tab test adds 4 baseline failures). `--grep "FAIL-"` decomposition → **20 failed / 20 passed of 40**: on the baseline the 4 original FAIL-1 tests **pass** (the baseline synced via `saveState()` at those sites, so the FAIL-1 regression was introduced by iteration 1) and FAIL-4 "persists browser state" **passes** (the baseline's Save called `saveState()`), while the new FAIL-1 new-tab test, FAIL-4 "failing browser write", FAIL-5 and both FAIL-9 tests **fail** (the baseline has no recovery mode at all: status `Saved to browser`). This corrects the iteration-2 prose attribution, which was inverted (QA/QC NEW-2). The earlier iteration-2 control measured 20 passed / 16 failed of 36 with the same decomposition.
- Inline-script syntax check: `inline script 1: OK (97572 chars)` after the iteration-3 edits (`node tests/check-inline-syntax.mjs`; exit 0; iteration 2 was 97208 chars). Iteration 4: `inline script 1: OK (98487 chars)`.

AUD-1 negative controls (iteration 4; isolated temporary `git worktree`s of the historical revisions, only specs/helpers/fixture/config/package files copied in — never the app — worktrees removed after the runs):

- Pre-fix candidate control, iteration-4 AUD-1 tests against the frozen rejected candidate `098790b`: `--grep "AUD-1"` → **12 failed / 0 passed of 12** (chromium+firefox, file+http). Every failure is the exact AUD-1 signature: after the structural rebuild the editor reverts to the starter text instead of the edit (`AUD-EDIT-*`), matching the auditor's own six-cell reproduction matrix.
- Iteration-4 baseline control, the same AUD-1 tests against `8321e8c`: **12 failed / 0 passed of 12**, each failing at the first recovery assertion (`Saved to browser` instead of `Recovery mode`) because the baseline has no recovery mode at all — consistent with the Phase-0 decomposition (§5, iteration-3 baseline control).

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

Computed from the final `scripts/notebook-studio.html` at the iteration-4 app-fix commit `3c54ecb` on `wp/phase1` (worktree hashes match the committed blob content):

- Git blob: `f0dae4680f4706fa756a49918dbd411053728418`
- Raw CRLF SHA-256: `be504467247a1aa70950f4ecbd43d4464741aa071a16cd2f64c63a359808aa26` (140,716 bytes; 3,757 CRLF lines)
- LF-normalized SHA-256: `f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502` (136,959 bytes; corrected per QA/QC I4-1 — recomputed from the committed app bytes, byte-identical to `git cat-file blob HEAD:scripts/notebook-studio.html`)

Iteration-3 candidate identity (superseded, kept for traceability; commit `27f1c48`): blob `aa41c0618c25a065f033e91d6a2a670d3809c00b`; CRLF `b7fadf943ae4c15b55aff140f80da8d8c22cd504baf7396aea3fd82576cfef88` (139,789 bytes; 3,745 CRLF lines); LF `3f2a160d631e37a87f89421a85c56e19803a638e345e70cb6fbd720af7907965` (136,044 bytes).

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
| WebKit | Supplementary pass run by the independent G1 auditor on the frozen candidate `098790b` | **Correction (iteration 4):** WebKit **is** installed and runnable in this environment (`webkit-2388`, matching `playwright-core@1.65.1`); the earlier "not installed" claim was wrong. The auditor ran the full 89-execution WebKit supplementary pass with a scratch config (`auditor.webkit.config.mjs`; 88 passed + 1 excluded harness-artifact collision, see the auditor decision §3 E6/E7), which additionally reproduced AUD-1 on WebKit. The committed acceptance matrix remains Chromium + Firefox per handoff §9; WebKit is not part of the committed config and was not re-run on the iteration-4 fix. |
| CI run on GitHub Actions | Not run locally | Workflow updated to `wp/phase1` with chromium+firefox install and the Phase 1 specs only; the gate depends on the repository's CI, not on this local report. **Follow-up batch (§15):** the workflow's Playwright command now also executes `tests/phase1-rollback.spec.js`, and the deliberate matrix decision is recorded in the workflow (committed acceptance matrix Chromium + Firefox; WebKit installed/runnable but supplementary, not part of CI). A CI run itself has still never been executed (not locally, not on the runner). |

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

Iteration 4 additions:

- In recovery mode, switching tabs, closing another tab and loading the Polyglot Demo Notebook no longer discard text typed into the active notebook but not yet rendered from the model — the live editors are synced into the model even though storage writes remain forbidden (AUD-1). Recovery mode still never writes `np_notebook_state`; the status line stays truthful (`Recovery mode — storage not written`).

Follow-up batch additions (§15):

- **Closing a notebook now prompts whenever that notebook has session changes never saved to a `.nb` file — active or inactive — even after the browser autosave already wrote the text to `np_notebook_state`.** The prompt wording changed accordingly: it says the changes are **not saved to a file** and that closing **removes the notebook from the workspace and from browser storage** (it still contains `unsaved changes`, so N1-15 passes unchanged). Only a delivered notebook save (toolbar Save/Save As to disk or the `.nb` download) clears the flag; Markdown/HTML/`.ipynb` exports do not (they are not a restorable notebook). The flag survives reload (persisted additively in the workspace payload as `unsavedNotebookIds`; `schemaVersion` stays 1). Closing an unedited notebook is still silent.
- Two new command-palette actions for a preserved (`reason: 'repaired'`) recovery envelope: `Download preserved storage backup` (exact raw bytes) and `Clear preserved storage backup` (explicit `window.confirm`; **overwrite path, corrected per QA/QC I5-1 / §15.7:** the current repaired workspace is saved **over** the stored browser payload and the preserved original raw is discarded — download first if needed; on a browser-save failure the envelope is kept and the failure is reported honestly). The recovery commands are removed from the palette after a successful clear/discard instead of advertising dead actions. An unparseable/garbage recovery-key value is treated as absent (devtools only).
- Importing a notebook in recovery mode now toasts `Opened "<file>" — storage not written (recovery mode)` instead of the misleading `browser save failed` (a plain failure keeps the original wording).
- If reading the live editor contents fails during a browser save, the app now says `Editor contents could not be read — nothing was saved` (error log + toast) instead of attempting a partial write; direct user actions (switch/close/export/native save) still abort visibly.

## 11. Documented semantics: close confirmation and the global dirty flag (QA/QC FAIL-10, observation — intentionally unchanged)

> **Superseded by the follow-up batch (December 2, 2026, §15):** the close prompt is no longer tied to the
> global `stateDirty` flag. `closeNotebook` now prompts on the per-notebook unsaved-to-file flag
> (`unsavedNotebookIds`, persisted additively in the workspace payload), which the autosave never clears —
> active OR inactive notebooks prompt, and the prompt wording says the changes are not saved to a file and
> that closing removes the notebook from the workspace and browser storage. The text below is kept as the
> historical record of the Phase 1 (iteration 1–4) semantics; N1-15/16/17 and AUD-1 still pass unchanged
> under the new semantics.

The close-confirmation prompt in `closeNotebook` is tied to the **global** `stateDirty` flag (`if (isActive && stateDirty)`), which the 650 ms autosave clears. Measured behavior (independently confirmed by QA/QC): closing immediately after an edit prompts; closing ~1.2 s after an edit (after the autosave wrote the text to `np_notebook_state`) does not prompt and removes the notebook together with its already-saved text. This iteration keeps those semantics deliberately: "unsaved changes" means *not yet in browser storage*, the autosave closes that window quickly, and per-notebook dirty tracking would add new state and risk new races in a phase where it is not required. The semantics are recorded here (and were flagged by QA/QC as an undocumented choice in iteration 1 — they are now documented). No regression was introduced: N1-15/16/17 still pass on both browsers and both origins. In iteration 3 the N1-15/N1-16 tests were made deterministic with respect to this autosave window (NEW-3): the dirty edit and the close click run in one task, so the prompt decision no longer races the 650 ms debounce; the semantics themselves are unchanged.

## 12. Iteration 2 residual notes

- The FAIL-1 fix uses the single `syncActiveEditorsToModel()` path; `moveCell` already synced and is unchanged.
- `handleIncomingTransfer` is now covered by a real-path test (queue + the app's own `window` focus handler); no app-function mocks were added.
- The QA/QC FAIL-11 observation (transfer receive shares the FAIL-1 pattern) is fixed by the same edit and is now covered by the FAIL-1 transfer test.
- No test was weakened, skipped, or deleted to reach green; the only new API-boundary double is the labeled recovery-key write denial (`RECOVERY_QUOTA_DOUBLE_SCRIPT`), a permitted storage-denial double.

## 13. Iteration 3 residual notes (QA/QC iteration-2 findings NEW-1..NEW-5)

- **NEW-4 fixed** (`27f1c48`): the `#btnAddTab` handler now calls `syncActiveEditorsToModel()` before `activeNotebookId` is switched, closing the last known stale-read path in front of `renderCells()`. **Correction (iteration 4, AUD-1; clause deleted per QA/QC I4-2): the QA/QC iteration-2 call-site audit was wrong — it did not follow `saveState()`'s early return.** In recovery mode three rebuild sites (`switchNotebook` at its `saveState()`, `closeNotebook`'s inactive-target branch, and `loadStarterNotebook`) rebuilt from stale `cell.content` and destroyed unsynced live edits; the gap is fixed in iteration 4 (see §14). Covered by the new FAIL-1 "edit + new notebook tab" test, which fails on `172dbca` (4/4) and on the pinned baseline `8321e8c` (4/4) and passes on the fix — the suite now has 32 persistence tests / 176 matrix executions / 178 listed (iteration 4: 35 / 188 / 190).
- **NEW-3 fixed** (`afed4b0`): N1-15/N1-16 no longer race the 650 ms autosave; 40/40 executions with `--repeat-each=5` on chromium+firefox across both origins. The racy byte-exact pre-edit storage comparison in N1-15 was replaced by deterministic unchanged-invariant assertions (notebook set, active selection, cell ids, beta content) plus the kept edit in editor, model and storage after the autosave settles — a strengthening, not a weakening; no `.skip`/`.only`/timing-tolerant placeholder was introduced and no app test hook was added.
- **NEW-1 corrected**: the pre-fix candidate control is recorded as measured — 28 failed / 8 passed of 36 FAIL-\* executions on `172dbca` (the FAIL-4 "persists browser state" test fails deterministically, 12/12 with `--repeat-each=3`); the earlier "26/10" was too weak and did not reproduce. With the iteration-3 suite the same control is 32 failed / 8 passed of 40.
- **NEW-2 corrected**: the baseline-control decomposition now reflects the measurements — FAIL-1 tests and FAIL-4 "persists browser state" pass on the baseline; the new-tab test, FAIL-4 "failing browser write", FAIL-5 and FAIL-9 fail (the baseline has no recovery mode and its toasts are dishonest). Headline totals (120/52 of 172 then; 124/52 of 176 now) were and remain exact.
- **NEW-5 corrected**: `package.json` declares no `dependencies` key at all (the record no longer writes `dependencies: {}`).
- All counts/hashes/CRLF values in §1, §5, §6 and §7 were recomputed on the iteration-3 HEAD. *(Iteration 4 note: they were recomputed again on the iteration-4 HEAD; see §14.)*

## 14. Iteration 4 residual notes (auditor G1 remediation — AUD-1 and evidence corrections)

- **AUD-1 fixed** (`3c54ecb`): the editor→model sync runs above the `recoveryInfo` guard in `saveState()` (defense in depth) **and** the three rebuild sites sync directly per handoff §6.A — `switchNotebook` before the active id changes (`:2138`), `closeNotebook` unconditionally before the confirm/removal path (`:2159`), `loadStarterNotebook` before pushing/switching to the demo notebook (`:1712`). The recovery guard itself is unchanged: `np_notebook_state` is never written while recovery mode is active, `saveState()` still returns `false` there, and the corrupt raw stays byte-identical (asserted by every new AUD-1 test). No duplicate storage writes were added.
- **Evidence corrections (auditor reason 2):** §2 (N04 row) and §13 no longer claim that `switchNotebook`/all `renderCells()` call sites sync in every state — the recovery-mode gap is stated and the fix recorded; §9 no longer claims WebKit is "not installed" (it is installed, runnable, and the auditor ran an 89-execution supplementary pass on the frozen candidate).
- **Auditor follow-up 1 (I3-1) closed in the suite** (`4090f84`): N1-15 reads `localStorage['np_notebook_state']` synchronously in the same `page.evaluate` task as the close click and asserts byte-identity with the pre-edit payload — the cancel branch performs no storage write at all. The one-task edit+close determinism (NEW-3) and the close semantics (§11) are unchanged; no autosave race was reintroduced.
- **Auditor follow-up 2 applied**: `moveCell` now calls `syncActiveEditorsToModel()` instead of its inline loop — one sync policy; behavior unchanged (N1-30 and the structural coverage still pass). The iteration-2 residual note "`moveCell` already synced and is unchanged" described the then-current code; the shared-path routing is new in iteration 4.
- **Negative controls (measured):** AUD-1 tests on `098790b` → 12 failed / 0 passed of 12 (the defect reproduced on every browser×origin cell); on `8321e8c` → 12 failed / 0 passed of 12, each at the recovery-status assertion (the baseline has no recovery mode). No scenario was converted to a pass by omission — every pre-fix failure is behavioral.
- **Not reproduced / not re-run:** none — the auditor's blocking finding reproduced immediately on the frozen candidate. The WebKit supplementary pass was the auditor's run on `098790b` and was **not** re-run on the iteration-4 fix (WebKit is outside the Chromium+Firefox acceptance matrix); this is stated rather than claimed.
- **Still open (auditor non-blocking follow-ups 3–7, unchanged, for Phase 2 or a follow-up batch):** no UI route clears a `reason: 'repaired'` envelope; `applyImportedNotebooks` says "browser save failed" (rather than "not written (recovery mode)") in recovery mode; disk-aware/per-notebook close-dirty semantics; CI workflow review and a deliberate WebKit matrix decision if Safari support matters; offline capability/CDN dependency. Real OS picker behavior remains automation-unverifiable (labeled doubles only); Pyodide/SQL engines unchanged and unexercised (out of scope).
- Scope of this iteration: `scripts/notebook-studio.html` (sync policy only — storage keys, transfer contract, output persistence, Phase 2 security and execution engines untouched), `tests/phase1-persistence.spec.js`, and this record. The pinned plan, the rollback fixture, the prior QA/QC reports and the auditor decision are unmodified.

## 15. Follow-up batch (December 2, 2026): auditor AUD1 §6 non-blocking follow-ups + the user-approved F1 behavior change

Batch on `wp/phase1` starting from `54f6c1f` (clean tree, G1 approved on `c5554e2`), per
`docs/remediation/Notebook_Studio_Phase1_Followup_Handoff.md` (the "Still open" list above). Commits:
`472b58c` (app + tests + CI), then this record/cycle-log commit. Nothing pushed or merged.

### 15.1 Change register (follow-up batch)

| Item | Source | Change (functions added/changed) | Regression IDs |
| --- | --- | --- | --- |
| **F1** per-notebook unsaved-to-file tracking (behavior change, **user-approved**) | auditor AUD1 §6.3; record §11 | `unsavedNotebookIds` (Set) added beside the other state vars. `recordChange()` adds `activeNotebookId`. `saveState()` persists an additive top-level `unsavedNotebookIds` array (ids of notebooks still in the workspace that are in the set; `schemaVersion` stays 1, no version bump). `restoreUnsavedNotebookIds()` (new) restores the set in `loadState()` for BOTH the clean load and the repair path — only string ids that exist in the loaded notebooks; non-array/garbage ignored. `loadFreshWorkspace()` clears the set (first run and recovery mode). `closeNotebook()` prompts when `unsavedNotebookIds.has(id)` — active OR inactive, regardless of the global `stateDirty` (the `isActive && stateDirty` condition was removed); the new message contains `unsaved changes`, says the changes are **not saved to a file** and that closing **removes the notebook from the workspace and from browser storage**; on removal the id is deleted from the set BEFORE `saveState()`. Flags clear only on delivered notebook saves: `downloadNotebookBackup()` (active id after the download is initiated), `saveNotebookNativeOrFallback()` (captured id on a successful native write and on the download-fallback paths, only when `editSerial === serialAtSnapshot`; the no-native synchronous download path always clears), `reportNativeSaveOutcome(serialAtSnapshot, handleName, notebookId)` (signature extended; clears only when `editSerial === serialAtSnapshot`). `exportHtml` / `exportIpynb` / `exportMarkdown` deliberately do NOT clear (not restorable notebook files). `stateDirty`, status texts and the autosave/flush behavior are unchanged. | N1-31a, N1-31b, N1-32, N1-33, N1-34, N1-35 (F4 interplay), N1-38 (F5 interplay) |
| **F2** UI route for a `reason: 'repaired'` envelope | auditor AUD1 §6.1 | `readPreservedRecoveryEnvelope()` (validates `type`, string `raw`/`capturedAt`/`reason`; garbage counts as absent), `downloadPreservedRecoveryBackup()` (exact `raw` bytes as `notebook-studio-storage-recovery-<stamp>.json`), `clearPreservedRecoveryBackup()` (explicit `window.confirm`; **corrected in §15.7 — the clear is an overwrite path**: the repaired workspace is saved over `np_notebook_state` first, and the envelope is removed only after a successful save). `registerRecoveryCommands()` keeps the two recovery-mode commands when `recoveryInfo` is set and otherwise registers `Download preserved storage backup` / `Clear preserved storage backup` when a valid preserved envelope exists; all are marked via `recoveryCommandRefs` and removed by `removeRecoveryCommands()` after a successful clear or after `discardRecoveryAndStartFresh()`. | N1-36, N1-37 |
| **F3** honest import toast in recovery mode | auditor AUD1 §6.2 | `applyImportedNotebooks()`: persisted → `Opened notebook: <fileName>` (unchanged); `recoveryInfo` set → `Opened "<fileName>" — storage not written (recovery mode)`; otherwise → `Opened "<fileName>" in memory — browser save failed` (unchanged). | N1-39 |
| **F4** honest failure when the editor→model sync throws | auditor AUD1 §6.6 | `saveState()` wraps `syncActiveEditorsToModel()` in its own `try/catch`: keeps `stateDirty = true`, dirty status, app-error log + toast `Editor contents could not be read — nothing was saved` (no browser-save-failure claim, no success claim), returns `false` without touching `np_notebook_state`. The direct call sites (`switchNotebook`, `closeNotebook`, `loadStarterNotebook`, exports, native save) still propagate deliberately — a comment at both places states why (aborting the user action visibly beats a silent stale write). | N1-35 |
| **F5** close during a pending native write | auditor AUD1 §6.7 | The force-save-as success path binds the handle and applies the chosen name ONLY if `notebooks.find(notebookId)` still exists; otherwise `fileHandles.delete(notebookId)`. Write snapshot, truthful toast and browser persist unchanged. | N1-38 |
| **F6** CI | auditor AUD1 §6.4 | `.github/workflows/playwright.yml`: `tests/phase1-rollback.spec.js` added to the Playwright run; a comment records the deliberate matrix decision (committed acceptance matrix Chromium + Firefox; WebKit installed/runnable, supplementary, not part of CI). Triggers, Node setup, browser install list and artifact upload unchanged. | workflow only |

Documented F1 notes:

- New, imported and demo notebooks are clean (no set entry); `createNotebook`/import never add to the set.
- **Id collision on a state-shaped import is accepted:** an imported notebook reusing an id that is still in the set inherits the unsaved-to-file flag. Harmless (a spurious close prompt at worst), documented here.
- Minor asymmetry (documented): the write-failure download fallbacks inside the bound-handle branch and the Save As picker branch clear the flag in memory but, matching the pre-existing behavior of those branches, add no extra `saveState()`; the cleared set is persisted by the next `saveState()` (autosave, switch, close, later save). The no-native synchronous fallback path always clears AND persists in the same action.
- The status may legitimately say `Saved to browser` while the close flag is set; the prompt wording explains the difference (global `stateDirty` vs. unsaved-to-file).

### 15.2 Behavior change (user-approved)

The Phase 1 close semantics documented in §11 (global `stateDirty` — superseded above, history kept) are
replaced by the per-notebook unsaved-to-file flag. Consequences visible to users:

- Closing a tab ~1.2 s after an edit (after the autosave already wrote the text to browser storage) now **prompts** instead of silently dropping the notebook and its already-autosaved text from browser storage.
- Closing an edited **inactive** tab also prompts (the flag is per notebook, not per active tab).
- The prompt fires once per close; cancel keeps everything (including the flag), accept removes the notebook, its storage state and its flag entry.
- The flag survives reload; only a delivered `.nb` save clears it.

### 15.3 Test additions (all real-UI; existing rows untouched)

| ID | Suite | Scenario |
| --- | --- | --- |
| N1-31a / N1-31b | persistence | Close an edited tab after the autosave settled (status `Saved to browser`): prompt exactly once (message contains `unsaved changes`, `not saved to a file`, `browser storage`); dismiss keeps notebook/edit/selection/storage (`unsavedNotebookIds: ['nbA']`); accept removes the notebook and persists `unsavedNotebookIds: []`. |
| N1-32 | persistence | Edit, autosave, explicit toolbar Save (labeled no-picker double → download fallback): download carries the edit, the persisted flag set is cleared, and closing the saved notebook afterwards does not prompt. |
| N1-33 | persistence | Edit A, switch to B, close inactive A: prompt exactly once; dismiss keeps both; accept removes A and leaves B intact. |
| N1-34 | persistence | Edit, autosave (payload gains `unsavedNotebookIds`), reload: closing still prompts; the seeded legacy payload without the field loads clean. |
| N1-35 | persistence | Editor-read failure: real edit, the reachable editor instance's `getValue` patched to throw, autosave fires → status `Unsaved changes`, `np_notebook_state` byte-identical to the seeded payload, toast says nothing was saved, error count > 0, no pageerror; `getValue` restored afterwards and the next autosave recovers. |
| N1-36 | persistence | Repaired envelope seeded (one invalid notebook dropped): recovery key exists with `reason: 'repaired'`, `np_notebook_state` unchanged, `Download preserved storage backup` delivers exactly the seeded raw bytes. |
| N1-37 | persistence | Same seed: `Clear preserved storage backup` with explicit confirm → **overwrite path (corrected in §15.7):** the repaired workspace is saved over `np_notebook_state` (1 notebook, `good.nb`, `bad1` gone, `unsavedNotebookIds: []`), the recovery key is removed, the palette no longer offers the command, and across a reload the envelope is NOT re-created (no repair log entry, content intact, commands stay absent). |
| N1-38 | persistence | Save As pending (labeled hold double) → close the active notebook → release: no resurrection, no `chosen.nb` tab, storage holds only the remaining notebook with an empty flag set, the toast still reports the disk save truthfully, no pageerror. |
| N1-40 | persistence | *(added in the §15.8 coverage pass)* Same repairable seed as N1-36/37 plus the labeled `np_notebook_state` quota double: boot shows the `reason: 'repaired'` envelope and the seeded raw; `Clear preserved storage backup` with an accepting confirm → exactly one dialog, envelope kept (same `raw`), `np_notebook_state` byte-identical, status `Unsaved changes`, app error count > 0, final toast `Could not overwrite browser storage — preserved backup kept`, the preserved-backup palette commands still offered, no pageerror. Covers the §15.7 failure branch of `clearPreservedRecoveryBackup()`. |
| N1-39 | import | Recovery mode (corrupt `np_notebook_state`) + valid `.nb` through the labeled open double: toast contains `recovery mode`/`storage not written` and does not contain `browser save failed`; recovery key and corrupt raw intact; imported notebook active. |

Only the pre-existing labeled API-boundary doubles were used (no-picker for N1-32; save-picker + hold for
N1-38; open-picker for N1-39). No new `window.*` hooks; the app IIFE stays closed. No existing test was
weakened, skipped, deleted or relaxed; the close-prompt wording assertions in N1-15/31a/33 keep passing
because the new message still contains `unsaved changes`.

### 15.4 Verification commands and exact results (measured on commit `472b58c`)

```
npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox
  → 228 passed (2.1m)  [persistence 44 tests × 2 origins = 88 per browser (176 total); import 13 × 2 = 26 per browser (52 total)]
npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox
  → 2 passed (5.3s)
npx --no-install playwright test --list
  → Total: 230 tests in 3 files
npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-31|N1-32|N1-33|N1-34|N1-35|N1-38" --repeat-each=5
  → 140 passed (1.5m)  [7 tests × 2 origins × 2 browsers × 5 repeats, both origins included]
node tests/check-inline-syntax.mjs
  → inline script 1: OK (109389 chars)
git hash-object scripts/notebook-studio.html
  → 950098db288ace5ee28699a3d1a457bc60c889c6
```

Every pre-existing row (including N1-15/16/17 and the three AUD-1 rows) is green inside the 228; the
stability run re-executed the seven new/changed close-and-save rows 5× each without a single failure.

### 15.5 Final application identity (measured from the working file at `472b58c`)

> **Superseded by §15.7** after the QA/QC I5-1 overwrite correction (commit `8e51a3e`); kept for traceability.

- Git blob: `950098db288ace5ee28699a3d1a457bc60c889c6`
- Raw CRLF SHA-256: `58fc63990cb802f862daf1ed1e2915e3127879de2e75ed21b67266f670212cb0` (151,657 bytes; 3,960 CRLF lines)
- LF-normalized SHA-256: `0f39262653ca41d86221cd77fa5d3d77a84a36ffc5cb09044b4dc0306cfe6704` (147,698 bytes; byte-identical to `git cat-file blob HEAD:scripts/notebook-studio.html`)
- Inline script 1: 109,389 chars

### 15.6 Negative / regression notes and boundaries

- Storage keys unchanged: `np_notebook_state`, `np_theme`, `np_layout_width`, `gemini_studio_transfer_queue_v1`, channel `gemini_studio_bus`, recovery key `np_notebook_state_recovery` (existing). No new key. N1-30's key assertion is unchanged and green.
- Payload schema: additive optional top-level `unsavedNotebookIds` only; `schemaVersion` stays 1; legacy payloads without the field load clean (N1-34, N1-14).
- Rollback compatibility unchanged: the baseline `8321e8c` ignores the new additive field (`tests/phase1-rollback.spec.js` 2/2 green).
- Transfer contract, output persistence, Phase 2 security/execution-engine work: untouched.
- The pinned plan, `tests/fixtures/rollback-baseline.html`, prior audit/QC docs and the handoff document are unmodified *(at the original batch commits; the §15.7 correction later added a dated note to handoff §2 without rewriting it)*. Real OS pickers remain automation-unverifiable (labeled doubles only); Pyodide/SQL/CDN behavior unchanged and unexercised (§9).
- No QA/QC or auditor verdict is claimed here; independent QA/QC and auditor review follow this batch.

### 15.7 Correction (remediation pass, December 2, 2026 — QA/QC I5-1, durable clear of the repaired envelope)

Defect (found by orchestrator verification, QA/QC I5-1): the F2 `Clear preserved storage backup` action
was not durable. It removed `np_notebook_state_recovery` but left the still-repairable `np_notebook_state`
untouched, so the next reload repaired the same payload again and `preserveRecoveryPayload()` re-created
the envelope with `reason: 'repaired'` (reproduced directly: before = envelope, after clear = null,
after reload = re-created `reason: 'repaired'`).

Fix (commit `8e51a3e`, `clearPreservedRecoveryBackup()` only):

- Envelope validation and the explicit `window.confirm` are kept; the confirm text now says the current
  repaired workspace will be saved **over** the stored browser payload and that the preserved original
  raw will be discarded (download first if needed).
- Order: `saveState()` runs FIRST; if it returns `false` the envelope is kept and the honest toast
  `Could not overwrite browser storage — preserved backup kept` is shown.
- Only after a successful save is `RECOVERY_KEY` removed; if that removal throws, the honest
  partial-success toast is shown (workspace saved, backup could not be removed) and the palette commands
  are kept (the envelope still exists).
- On full success the marked commands are removed and the toast reports the repaired workspace saved and
  the backup cleared. A defensive `recoveryInfo` guard was added (the path only exists while full
  recovery mode is inactive). This makes the repaired path consistent with the full-recovery action
  `discardRecoveryAndStartFresh()`, which already overwrote `np_notebook_state` after confirmation.

Test change: N1-37 (real UI) rewritten — after the clear it asserts the confirm wording (`saved OVER the
stored browser payload`, `original raw will be discarded`), the overwrite of `np_notebook_state` (1
notebook `good.nb`, `bad1` gone, content intact, `unsavedNotebookIds: []`), the removed palette command,
and durability: after `page.reload()` the recovery key is still null, the preserved-backup palette
commands are absent, `good.nb` content is intact, the repair log did not re-create the envelope
(error count 0), and no page errors occurred. No other test changed; nothing was weakened or skipped.

Corrected documents: `docs/remediation/Notebook_Studio_Phase1_Followup_Handoff.md` §2 carries a dated
correction note (original clause not rewritten); §10 wording above was corrected in place.

Verification (exact, measured on commit `8e51a3e` plus the record-only docs commit):

```
npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox
  → 228 passed (1.6m)  [unchanged totals: persistence 176, import 52]
npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox
  → 2 passed (5.1s)
npx --no-install playwright test --list
  → Total: 230 tests in 3 files
npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-36|N1-37" --repeat-each=5
  → 40 passed (45.3s)  [2 tests × 2 origins × 2 browsers × 5 repeats]
node tests/check-inline-syntax.mjs
  → inline script 1: OK (110461 chars)
git hash-object scripts/notebook-studio.html
  → 6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8
```

Final application identity after the correction (measured from the working file at `8e51a3e`):

- Git blob: `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8`
- Raw CRLF SHA-256: `55a212aa6eb525d0527a9d745e09b39e3e71b1525bbf4000dcbf878eba28fa55` (152,737 bytes; 3,977 CRLF lines)
- LF-normalized SHA-256: `32394a7e14c9b4ef7784735cb08986dd4fc14de2a76b9194d4198ea6a9045573` (148,761 bytes; byte-identical to `git cat-file blob HEAD:scripts/notebook-studio.html`)
- Inline script 1: 110,461 chars

Boundaries unchanged: no storage-key, transfer-contract, output-persistence, dependency or
Phase 2/execution-engine change; the pinned plan, the rollback fixture, the prior audit/QA docs and the
original handoff clauses are unmodified. No acceptance is declared; QA/QC re-verification and auditor
review follow.

### 15.8 Coverage addition (December 2, 2026 — N1-40 for the §15.7 failure branch)

Commit `dbbb8c1`: one real-UI test, **N1-40** `clear preserved backup with a failing browser write —
envelope kept, honest failure` (`tests/phase1-persistence.spec.js`). It closes the coverage gap found by
orchestrator verification: the §15.7 failure branch of `clearPreservedRecoveryBackup()` (saveState
returns false → envelope kept, honest toast) had no committed row. Scenario: the same repairable seed
as N1-36/37, then (order matters, as in FAIL-4) the labeled `np_notebook_state` quota double; boot
asserts the `reason: 'repaired'` envelope and the byte-identical seeded raw; the accepting confirm on
`Clear preserved storage backup` yields exactly one dialog, the envelope kept with the same `raw`,
`np_notebook_state` byte-identical to the seeded raw, status `Unsaved changes`, app error count > 0,
the final toast `Could not overwrite browser storage — preserved backup kept`, the preserved-backup
palette commands still offered (F1, filter `preserved`, ≥ 1 item), and no pageerror. N1-36/N1-37 are
untouched; no app change was needed (the implemented branch already behaved as specified).

Verification (exact, measured on commit `dbbb8c1`; **application identity unchanged** — no app edit;
blob still `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8`, CRLF 152,737 / `55a212aa…`, LF 148,761 /
`32394a7e…`, inline script 1 OK with 110,461 chars):

```
npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox
  → 232 passed (1.6m)  [persistence 45 tests × 2 origins = 90 per browser (180 total); import 52; per browser 116/116]
npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox
  → 2 passed (5.1s)
npx --no-install playwright test --list
  → Total: 234 tests in 3 files
npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-37|N1-40" --repeat-each=5
  → 40 passed (48.5s)  [2 tests × 2 origins × 2 browsers × 5 repeats]
node tests/check-inline-syntax.mjs
  → inline script 1: OK (110461 chars)
git status --short
  → clean (after the docs commit below)
git hash-object scripts/notebook-studio.html
  → 6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8
```

Environment note: one `node` invocation failed to spawn with `STATUS_DLL_INIT_FAILED`
(exit `3221225794`) during this pass; an immediate retry succeeded and all recorded outputs were
produced by successful runs — environmental noise, not a test or app failure.
