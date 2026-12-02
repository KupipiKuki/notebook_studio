# Notebook Studio — Phase 1 Implementation Record

Coder batch: **Phase 1 — data integrity and persistence safeguards** (N04, N05, N08, N11, D001).
Status: implementation complete, all Phase 1 specs green on the frozen candidate; awaiting independent QA/QC and auditor G1 decision.
Prepared December 1, 2026.

## 1. Commits, versions, and application identity

| Item | Value |
| --- | --- |
| Repository | `KupipiKuki/notebook_studio` (local checkout `C:\Git\notebook_studio`) |
| Working branch | `wp/phase1` (created from `main`) |
| Pinned baseline commit | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Baseline application blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` |
| Baseline canonical bytes (LF) / SHA-256 | 111,401 / `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944` |
| Baseline checkout bytes (CRLF) / SHA-256 | 114,612 / `7e50e310d274064ccc68a8401013251b4f4a88114da32e98293d245fc5c0b06c` |
| Candidate application (working tree, verified after code edits) | 138,190 bytes CRLF / SHA-256 `89f8f77783c2d16e646ceab41934fd8a172833d2c2ad73573922cf82060d39cf`; 134,471 bytes LF / SHA-256 `ce04424f09b09fa7787392714cb3a0396f2b06ca0527dfe8a7c57e847a55a902`; 3,718 CRLF lines |
| Final application blob and hashes | see §7 (computed at the final commit; identical to the working-tree values above unless later commits touched the app) |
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
- Baseline negative control (temporary worktree of `8321e8c`, only specs/config copied, nothing committed):
  same command, run in `%TEMP%\opencode\nb-baseline-8321e8c`
- Supplementary system channels (not CI-covered):
  `npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --config=playwright.supplementary.config.js`
- Rollback compatibility: `npx playwright test tests/phase1-rollback.spec.js`
- Inline-script syntax validation (project's static check): `node tests/check-inline-syntax.mjs` (extracts each inline `<script>` and compiles it with `new Function`); self-check `node --check tests/check-inline-syntax.mjs`
- Diff stat: `git diff --stat 8321e8c..HEAD`

### Results

| Suite | Origin(s) | Chromium | Firefox | Chrome (supplementary) | Edge (supplementary) |
| --- | --- | --- | --- | --- | --- |
| `tests/phase1-persistence.spec.js` (24 tests × 2 origins) | file:// + http://127.0.0.1 | 48/48 passed | 48/48 passed | 48/48 passed | 48/48 passed |
| `tests/phase1-import.spec.js` (10 tests × 2 origins) | file:// + http://127.0.0.1 | 20/20 passed | 20/20 passed | 20/20 passed | 20/20 passed |
| `tests/phase1-rollback.spec.js` (1 test) | http://127.0.0.1 | 1/1 passed | 1/1 passed | — | — |

- Baseline negative control (frozen final specs, `8321e8c`, Chromium+Firefox, both origins): **104 failed / 32 passed of 136** — every Phase 1 finding except the baseline-pass cases listed in §3 reproduces; see §3 for the per-ID table.
- Candidate full matrix: **136/136 passed** (Chromium 68/68, Firefox 68/68), plus the accidental first candidate run of the frozen specs (also 136/136) — two consecutive clean candidate runs.
- Supplementary channels: **136/136 passed** (Chrome 68/68, Edge 68/68). These are recorded as supplementary evidence only and are not claimed as CI-covered.
- Inline-script syntax check: `inline script 1: OK (95980 chars)` after the final edits.

### Environment notes

- CDN dependencies (CodeMirror 5.65.16, js-yaml 4.1.0, marked 12.0.2, DOMPurify 3.0.9, Pyodide 0.25.1 lazy, sql.js 1.10.3 lazy, Google Fonts) were reachable during all runs; `jsdelivr:200`, `cdnjs:200` verified. No dependency was added, removed, pinned or vendored.
- `file://` boot is preserved: all suites ran the full matrix against `file:///.../scripts/notebook-studio.html` (except the rollback test, which needs a shared HTTP origin between candidate and baseline fixture).

## 6. Storage, schema, and dependency changes

- Storage keys: unchanged — `np_notebook_state`, `np_theme`, `np_layout_width`, `gemini_studio_transfer_queue_v1`; channel `gemini_studio_bus`. **Added (documented): `np_notebook_state_recovery`.**
- Payload schema: `schemaVersion: 1` added to the saved workspace payload; loading accepts legacy payloads without it (N1-14 tests this). No other shape change; `output` remains unpersisted.
- Transfer message contract: unchanged (`{ id, targetApp, title, language, content, timestamp }`, target `notebook`, queue cap 10).
- Dependencies: **none added, removed, or updated.** `package.json` only changed `"type": "commonjs"` → `"type": "module"` so the committed ESM specs resolve `@playwright/test` and `import.meta.url` natively; no runtime dependency is affected. Playwright itself was already a devDependency.
- Out-of-scope behavior untouched: JS execution realm, CSS host injection, saved-output rendering, HTML export active content, inline error-handler strings, Studio Bus protocol, execution engines, Markdown rendering, output persistence.

## 7. Final application identity

Computed from the final `scripts/notebook-studio.html` at the code commit `def8b4a` on `wp/phase1` (worktree hashes match the committed blob content):

- Git blob: `6e83f5a0cdf4309a70c3737e0b0cf5cde79d307f`
- Raw CRLF SHA-256: `89f8f77783c2d16e646ceab41934fd8a172833d2c2ad73573922cf82060d39cf` (138,190 bytes)
- LF-normalized SHA-256: `ce04424f09b09fa7787392714cb3a0396f2b06ca0527dfe8a7c57e847a55a902` (134,471 bytes)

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
