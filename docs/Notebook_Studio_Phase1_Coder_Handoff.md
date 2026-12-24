# Notebook Studio — Phase 1 coder handoff

Prepared December 1, 2026.
Status: implementation handoff. **Phase 1 is not implemented, reproduced, or accepted by this document.**
Governing plan: [`notebook_studio_remediation_plan.md`](../notebook_studio_remediation_plan.md) §4 (Phase 1 / Gate G1), N04, N05, N08, N11.

## 1. Start here

Implement **Phase 1 — data integrity and persistence safeguards** for Notebook Studio: close/switch safety, editor-to-model synchronization, import validation, and honest browser persistence. Preserve the single-HTML-file distribution and every existing feature.

Work on the existing branch `wp/phase1` (created from `main`). Do not merge, push, or open a PR. Do not modify `notebook_studio_remediation_plan.md`.

This batch is also the **Phase 0 evidence pass**: reproduce each defect on the untouched baseline before changing code, record the failing result, then make the same scenarios pass. A finding that does not reproduce must be recorded as not-reproduced with the exact scenario tried — do not implement a speculative fix for it.

## 2. Pinned baseline

| Item | Pinned identity |
| --- | --- |
| Repository | `KupipiKuki/notebook_studio` |
| Branch / baseline commit | `main` / `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Planning branch | `vibe/remediation-plan` / `3c841a2abb8fa519e278f2d9ced2b5e8e87409d1` |
| Application | `scripts/notebook-studio.html` |
| Exact Git blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` |
| Canonical Git bytes (LF) / SHA-256 | 111,401 / `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944` |
| Windows checkout bytes (CRLF) / SHA-256 | 114,612 / `7e50e310d274064ccc68a8401013251b4f4a88114da32e98293d245fc5c0b06c` |
| Working tree line endings | 3,211 CRLF; LF-normalizing reproduces the Git blob exactly |
| Node / npm | v24.20.0 / 11.19.0 |
| Playwright | 1.65.1; Chromium 159 and Firefox 159 installed; Chrome and Edge installed system channels |
| Local launch | `file:///C:/Git/notebook_studio/scripts/notebook-studio.html` and a loopback HTTP server |

Re-verify the blob and both hashes before your first edit and record them in your implementation record. If the checkout has moved, stop and report the divergence instead of silently changing the baseline.

## 3. Scope and boundaries

In scope: **N04, N05, N08, N11**, plus the native-save wrong-tab race exposed while reviewing them (call it D001 unless the repository already assigns that ID).

Out of scope (do not change):
- N01/N02/N03/N12/N14 trust-boundary work — JS execution realm, CSS host injection, saved-output sanitization, HTML-export active content, inline error-handler strings. These are Phase 2.
- N10 Studio Bus protocol/dedupe/acknowledgement — Phase 4. Do not change `gemini_studio_bus`, `gemini_studio_transfer_queue_v1`, or message shape.
- N06/N07/N18/N19 execution generations, Python routing, render performance, SQL scope — Phase 3.
- N09 Jupyter language/output fidelity and Markdown/Mermaid parity — Phase 4.
- N15 dependency/CDN policy, N16 beyond the Phase 1 harness, N17 clipboard/picker UX beyond the save honesty below.
- Output persistence: `output` is intentionally **not** written to `np_notebook_state` today. Keep it transient in Phase 1. Do not add output persistence; that decision belongs with Phase 2 sanitization.
- Do not add dependencies (no diff/editor libraries). Playwright is already present.
- Do not clear, migrate, or rename the storage keys listed in §6.

## 4. Cross-project fixes to apply (and what not to port)

Reviewed from the completed sibling work; apply only where the Notebook source actually exhibits the analogue.

| Source | Applies here | Requirement |
| --- | --- | --- |
| Notepad G1 / P01 (fallback download must not mark file saved) | Yes | Browser persistence, download initiation, and native disk write are distinct outcomes. A suppressed or failed download must never show a disk-saved claim or clear the browser dirty state. |
| Notepad P02 (async native write races) | Yes | Capture notebook identity, snapshot, and filename before any `await`. Bind the file handle to the captured notebook, never to `activeNotebookId` after the await. Edits made while a write is pending must not be reported as saved. |
| Notepad P03 (corrupt workspace recovery) | Yes | Corrupt persisted state enters recovery mode; raw bytes survive; autosave must not overwrite the recoverable payload. |
| Notepad P16 (persisted-model sanitization) | Yes | Validate/normalize notebooks and cells on load and import; never bootstrap on unvalidated shapes. |
| Notepad P11 (one serialization policy) | Yes | Serialize once per save/snapshot; the native write and the fallback download must receive the same bytes and filename. |
| Markdown R13/R14 (snapshot before export) | Yes | Synchronize the live editor into the model before every export/save and export that exact snapshot. |
| Markdown/Notepad G0–G6 evidence discipline | Yes | Reproduce first, exact bytes, per-browser/origin records, no claims from syntax checks. |
| Markdown gutter (Phase 3), Mermaid, print/PDF, SVG/PNG export | No | Not applicable to this app. |
| Notepad diff/search/TextFX/macros, split pane | No | CodeMirror model differs; no porting. |
| Studio Bus dedupe/ack (N10) | Later | Out of Phase 1. |
| Sanitizer fail-closed (N13/N03) | Later | Phase 2; do not change the Markdown renderer here. |

## 5. Source map at the pinned baseline

Line numbers are navigation aids only; resolve by function name after edits.

| Area | Baseline location |
| --- | --- |
| Persistence read/write | `saveState` L1695, `loadState` L1733, `setSaveStatus` L1752 |
| Tabs | `renderTabs` L1767, `switchNotebook` L1813, `closeNotebook` L1821, add-tab handler L1835 |
| Cell rendering / instances | `renderCells` L1847, change handler L1935, `cellInstances` map L1939 |
| Cell operations | `addCellBelow` L2026, `moveCell` L2044, `deleteCell` L2063, quick-add L2075 |
| Export/save/open | Save button L2472, file input L2484, export handlers L2537–L2596, `downloadFile` L2598 |
| Native disk I/O | `openNotebookNativeOrFallback` L2869, `importNotebookText` L2896, `downloadNotebookBackup` L2924, `saveNotebookNativeOrFallback` L2932, duplicate open/save bindings L2976–L2982 |
| Bootstrap | L3198–L3207 |
| Palette commands | `COMMANDS` L3062 |

Known baseline facts to verify, not assume:

- `saveState` synchronizes only the active notebook's visible editors; `cell.output` is not persisted.
- Editor `change` only calls `setSaveStatus(true)`; there is no autosave timer and no `beforeunload`/`pagehide` flush.
- Export handlers read `cell.content` without synchronizing editors, and do not call `saveState`.
- `closeNotebook` removes the notebook before `saveState` and has no dirty confirmation.
- `loadState` swallows parse errors and creates a starter notebook; the raw payload is not preserved.
- `.ipynb` and `.nb` import logic is duplicated between the file-input and native-open paths, and `parsed.cells` is accepted without shape/type checks.
- `saveNotebookNativeOrFallback` awaits the picker/writable while using `activeNotebookId` afterwards.
- `#btnSaveNotebook` and `#btnOpenNotebook` each receive two `onclick` assignments; the later ones win.

## 6. Required behavior

### A. One editor-to-model synchronization path

- Add a single `syncActiveEditorsToModel()` (name is yours) that copies every live active-notebook editor value into `cell.content`. `saveState` uses it; call it before close, switch, render, every export, every save, and any transfer/serialization that reads notebook content.
- No consumer may read `cell.content` while a live editor for that cell has a newer value. Structural operations that rebuild DOM must sync first.
- Keep the model as the single source for serialization. Do not introduce per-notebook dirty copies of every cell.

### B. Honest persistence, autosave, and failure handling

- `saveState()` must return success/failure. On success it writes the complete payload and only then reports saved. On any failure it returns failure, leaves the status not-saved, records an actionable error, and leaves the last good stored payload intact.
- Add debounced autosave (about 500–800 ms) triggered by live edits and structural changes, plus a synchronous flush on `pagehide` (and `beforeunload` if it does not hurt). Do not autosave while in recovery mode (§C).
- On a storage/quota failure: stay in the dirty state, keep the previous stored payload, surface the error, and direct the user to Save/Export. No unhandled rejection. Do not clear the dirty indicator.
- Status text remains `Unsaved changes` / `Saved to browser` for the normal states. Add an explicit recovery state text (§C). Do not claim a disk save when only a browser save or download initiation occurred.
- Keep the existing payload key `np_notebook_state`. A documented `schemaVersion: 1` field may be added; loading must accept legacy payloads without it.

### C. Corrupt-storage recovery mode (N11)

- Trigger recovery mode when the stored payload cannot be parsed, has no usable notebook, or declares an unsupported future schema version.
- On entry: preserve the exact raw stored string under a documented recovery key (e.g. `np_notebook_state_recovery`, envelope with capture time and reason), log the reason, load a fresh starter workspace, and show a truthful recovery status/toast.
- **In recovery mode, do not write `np_notebook_state`.** Reloading must re-enter recovery with the raw payload still intact. Browser edits remain in memory and are not silently persisted over the recoverable payload.
- Provide two discoverable actions (command palette is acceptable; a header/status control is also acceptable):
  1. **Download storage recovery backup** — downloads the exact preserved raw bytes, no state change.
  2. **Discard recovered storage and start fresh** — requires explicit confirmation; clears the recovery payload and starts normal persistence with the current workspace.
- If the recovery key cannot be written (quota/denied), keep the raw payload in memory for download and say so; never claim it is preserved.
- Partially valid payloads (at least one valid notebook) must load the valid notebooks, drop only the invalid entries, preserve the raw payload in the recovery key, log the repair, and continue normally. Do not enter full recovery mode for a repairable payload.

### D. Close and switch behavior (N04)

- `closeNotebook` synchronizes the active notebook first and confirms before discarding a notebook with unsaved changes. Cancel must leave the notebook, its content, the active selection, and stored state unchanged.
- Closing an inactive notebook must not disturb the active notebook's edits; it should not prompt when nothing is unsaved.
- Keep the existing "cannot close the last notebook" guard.
- `switchNotebook` must persist the outgoing notebook's live text before replacing the DOM. After returning to either tab, rendered text equals the latest edit.
- Reopening/reloading must not resurrect an older snapshot over newer text.

### E. Import validation and atomicity (N08)

- One shared `parseNotebookDocument(fileName, text)` (name is yours) used by **both** the hidden file input and the native-open path. Remove the duplicated transformation logic.
- Strip a leading UTF-8 BOM. Enforce documented limits before parse: maximum input size and maximum cell count (choose reasonable constants, document them). Reject unsupported binary/oversized input with a clear message.
- Accept:
  - `.ipynb`: object with a `cells` array; `source` string or string[]; `cell_type` `markdown` → markdown, otherwise code. Keep the current language behavior (Python default) — N09 fidelity is Phase 4.
  - `.nb` / `.json` single notebook: object with a `cells` array.
  - State-shaped JSON `{ activeId, notebooks: [...] }`: import the valid notebooks atomically as tabs. This is the recovery path for a downloaded storage backup.
  - Other text: one markdown cell (existing behavior).
- Normalize every cell: unique non-empty string `id` (regenerate missing/duplicate ids), `type` `code|markdown`, supported `language` from the canonical set (`python, javascript, html, css, json, yaml, markdown, sql`) with documented aliases, string `content`, numeric-or-null `executionCount`. Drop transient `output`/`lastExecutionTime`/`isEditingMd` on import.
- Build and validate the entire result before mutating `notebooks`, `activeNotebookId`, or storage. Any parse/validation failure must leave current notebooks, active tab, content, and storage byte-identical; report the failing reason (file, cell index).
- `executionCount` for imported cells must not collide with the running counter in a way that mislabels new runs; repair or null it.
- Do not reinterpret imported code, execute it, or convert languages silently beyond the documented normalization.

### F. Export/save snapshot (N05)

- Before `exportHtml`, `exportIpynb`, `exportJson`, `exportMarkdown`, toolbar Save, native save, and backup download, synchronize editors and serialize **once** from that snapshot.
- The snapshot used for the native write and the download fallback must be identical, including the captured filename. A tab switch during an async write must not change which notebook is written or downloaded.
- Preserve current export formats and field semantics except where normalization requires it. Markdown fence adaptation (embedded backticks) remains Phase 4 — do not expand scope.
- HTML export may still contain current in-memory outputs; do not add new active-content handling here.

### G. Native save races (D001)

- In `saveNotebookNativeOrFallback`, capture the notebook reference, id, suggested filename, and serialized snapshot before any `await`.
- After the await: bind the handle to the captured id; rename only the captured notebook if it still exists; re-render tabs; persist state against the current workspace without re-syncing the wrong notebook. Never read `activeNotebookId` to infer which notebook the pending save belongs to.
- If a write fails after a tab switch, the fallback download uses the captured snapshot and filename, not the newly active notebook.
- Picker cancellation (`AbortError`) is silent: no download, no toast claiming success, no state change.

## 7. Required fixture / regression matrix

All app-side fixtures are synthetic. Every test must also assert no unexpected `pageerror`/console error. Run relevant cases on `file://` and loopback HTTP; use HTTP for real download/export bytes and recovery downloads. Use fresh contexts and seed storage once (the app owns the key after first load; a reload must not re-seed it).

| ID | Fixture / operation | Required assertion |
| --- | --- | --- |
| N1-01 | Edit a cell without running/switching; Export JSON | Downloaded JSON `cells[i].content` equals the edited text exactly. |
| N1-02 | Same edit; Export Markdown | Exact edited text inside the fence (no stale text). |
| N1-03 | Same edit; Export HTML | Escaped source contains the edited text exactly; no stale text. |
| N1-04 | Same edit; Export Jupyter | `source` joins to the edited text exactly. |
| N1-05 | Same edit; toolbar Save (fallback download) | Written `.nb` JSON content equals the edited text; filename preserved. |
| N1-06 | Edit tab B, switch to A, edit A, export A; switch to B and export B | Each export contains only its notebook's latest text; no cross-tab contamination. |
| N1-07 | Edit, export, export again | Both exports byte-identical for content. |
| N1-08 | Edit and wait past autosave debounce | `np_notebook_state` contains the edit; status `Saved to browser`; unseeded reload shows the edit. |
| N1-09 | Edit and reload immediately (before debounce) | `pagehide` flush persists; reload shows the edit. |
| N1-10 | Force `localStorage.setItem` to throw quota; edit | Status stays `Unsaved changes`; error/toast actionable; previously stored payload unchanged; export still works; no unhandled rejection. |
| N1-11 | Corrupt `np_notebook_state` JSON at seed | App boots; recovery status shown; exact raw preserved under recovery key; `np_notebook_state` not overwritten; unseeded reload re-enters recovery with raw intact. |
| N1-12 | Recovery: download backup, then discard/start fresh | Backup download bytes equal the original raw; discard requires confirmation; afterwards normal saves write `np_notebook_state` and clear recovery state. |
| N1-13 | Partially invalid state (valid + invalid notebook/cell) | Valid notebook loads; invalid entries dropped with a logged repair; raw preserved in recovery key; no crash; normal saving continues. |
| N1-14 | Legacy valid state without `schemaVersion` | Loads unchanged; content and active notebook preserved. |
| N1-15 | Close active notebook with unsaved edits → cancel | Notebook, edits, active selection, and storage unchanged. |
| N1-16 | Close active notebook with unsaved edits → accept | Notebook removed; remaining notebook intact; state persisted. |
| N1-17 | Close inactive notebook | No prompt; active edits retained; no data loss. |
| N1-18 | Tab switch with edits in both tabs | Both texts persist and render correctly after switching back/reload. |
| N1-19 | Valid `.nb` single notebook | Imports with normalized cells; content/types exact; becomes active. |
| N1-20 | Valid `.ipynb` with markdown + code, `source` string and string[] | Imports both forms; content exact; markdown/code types correct. |
| N1-21 | Malformed JSON / missing `cells` / non-array cells | Clear error; no new tab; notebooks, active tab, content, and storage byte-identical. |
| N1-22 | Cell is not an object / `content` non-string | Atomic rejection with cell index; no partial mutation. |
| N1-23 | Input over size cap / over cell-count cap | Rejected before parse with a clear message; no mutation. |
| N1-24 | Duplicate and missing cell ids; unknown language/type | Ids repaired unique; language/type normalized to the documented set; cells render and run without crash. |
| N1-25 | UTF-8 BOM-prefixed `.nb` JSON | Imports successfully. |
| N1-26 | State-shaped `{activeId, notebooks}` JSON | Imports the valid notebooks atomically as tabs; content exact. |
| N1-27 | Save As pending → switch tab → finish | Handle bound to the original notebook id; original name updated; new active notebook untouched; write contains original snapshot. |
| N1-28 | Edit during pending native write; finish | Browser dirty status remains honest for newer text; no false saved claim; browser state holds the newer text after autosave. |
| N1-29 | Picker/writable `AbortError`; write failure after tab switch | Cancel: no download, no state change. Failure: fallback download is the captured notebook snapshot/filename, never the new active one. |
| N1-30 | Regression smoke: run JS cell, render Markdown, add/delete/move cell, palette open/execute, theme/layout persistence, transfer send/receive | Existing behavior unchanged; no new page errors; storage keys unchanged. |

Note for N1-11/N1-12: `loadState` runs at bootstrap before the command palette is built. The recovery actions must therefore be available after bootstrap; if the palette is used, the commands may be conditional on recovery data.

## 8. Compatibility that must remain

- Storage keys and formats: `np_notebook_state` (workspace), `np_theme`, `np_layout_width`, `gemini_studio_transfer_queue_v1`, channel `gemini_studio_bus`. Add only the documented recovery key(s).
- `notebooks[]` / `cells[]` model: `id`, `name`; cell `id`, `type`, `language`, `content`, `executionCount` (plus transient `output`, `lastExecutionTime`, `isEditingMd` in memory). Do not persist `output` in this batch.
- Transfer message shape: `{ id, targetApp, title, language, content, timestamp }`; target app `notebook`; queue capped at 10; incoming cells still append and scroll into view.
- Command palette entries and existing shortcut behavior (Ctrl+S, Shift+Enter, F1/Ctrl+K/Ctrl+Shift+P).
- Single-file distribution: the released app remains `scripts/notebook-studio.html`. Tests/fixtures live outside it.
- Native File System Access API paths and the download fallback both remain functional; `file://` must still boot.

## 9. Tests, CI, and evidence

- Add `tests/phase1-persistence.spec.js` and `tests/phase1-import.spec.js` (or an equivalent clear split). Convert the matrix above into real browser tests using the actual editors/handlers/downloads. No app-function mocks where a real browser path exists; API-boundary doubles are allowed only for picker/write/quota/denial, and must be labeled.
- Resolve the app path relative to the spec (`pathToFileURL`) — never hardcode `C:/Git/...`.
- Update `playwright.config.js` to the validated matrix: Chromium and Firefox only (remove WebKit unless you actually install and run it). Keep trace/report settings.
- Delete or replace the stock `tests/example.spec.js` (it targets playwright.dev). CI must not depend on external sites.
- Update `.github/workflows/playwright.yml`: trigger on `wp/phase1`, install only chromium + firefox, run only the Phase 1 specs.
- Run Chrome and Edge locally for the same specs as supplementary evidence if available; report them separately and do not claim them as CI-covered.
- Record the baseline negative control: run the new specs against an untouched `8321e8c` checkout (a temporary `git worktree` is fine, copying only the specs/config) and retain which IDs failed before the fix. Do not commit the baseline worktree.
- Required commands and results to record:
  - `npx playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox`
  - the same specs on `file://` and HTTP where the spec parameterizes origin
  - `node --check` / inline-script syntax validation used by the project (document the exact command)
  - `git diff --stat 8321e8c..HEAD`

## 10. Deliverables and review sequence

Coder delivers focused source commits, committed specs/fixtures, CI update, and `docs/remediation/Notebook_Studio_Phase1_Implementation_Record.md` containing:

- exact parent/candidate commits and application blob; raw and LF-normalized SHA-256; commands and versions;
- a change register mapping N04/N05/N08/N11/D001 to functions and regression IDs;
- the Phase 0 reproduction table: finding, scenario, baseline result, candidate result, evidence path;
- chosen limits, normalization mappings, recovery-key schema, autosave timing, and any behavior you had to define;
- before/after exact bytes or DOM assertions, browser/origin matrix, retained artifacts, and every failed/blocked/unrun result;
- storage-key/schema changes or an explicit "none"; dependency changes or an explicit "none";
- rollback note: restoring the baseline app must still read candidate-saved workspaces without clearing them (test in an isolated context).

Then QA/QC independently reruns the frozen candidate and writes `docs/audit/Notebook_Studio_Phase1_QAQC_Evidence.md`. The independent auditor makes the G1 decision. A coder completion report, green tests, or CI does not self-declare G1.

## 11. G1 exit criteria

The plan's G1 gate: **fresh edits survive every save/export/switch path; close behavior is predictable; corrupted/quota-limited storage does not destroy recoverable notebooks; import errors never partially mutate active state.**

For acceptance:

- N04/N05/N08/N11 (and D001) are fixed or disproved with evidence; every N1 matrix row passes on the frozen candidate in Chromium and Firefox, on the origins where its scenario is valid.
- Storage keys/transfer contract unchanged; no output persistence added; no Phase 2 security behavior changed.
- No severe unexplained regression; existing features smoke-tested.
- Any blocked required scenario stays unverified with a named reason and residual risk — never converted to a pass by omission.
- Rollback compatibility is demonstrated with candidate-written synthetic data.
