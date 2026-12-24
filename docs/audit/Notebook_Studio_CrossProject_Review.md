# Notebook Studio — cross-project remediation review

Prepared December 1, 2026. Read-only review of the Markdown Studio migration and the
Notepad Studio remediation work, assessed against the Notebook Studio Phase 1 scope.
This document does not change application behavior; it records which sibling fixes
apply, which do not, and why.

Sources reviewed at their current local heads:

| Project | Reference | State |
| --- | --- | --- |
| Markdown Studio | `C:\Git\markdown_studio`, branch `wp/studio_migration`, head `92b635c` | Migration Phases 1–5 implemented and independently reviewed; remaining work is integration, PR CI, launch acceptance, and release/rollback. |
| Notepad Studio | `O:\Data\Programming\Github\notepad_studio`, branch `wp/phase2`, head `f9e0ded` | Phase 1 G1 accepted; Phase 2 G2 remediation and re-audit evidence recorded. |
| Notebook Studio | `C:\Git\notebook_studio`, branch `wp/phase1`, baseline `8321e8c` | Phase 1 implementation in progress. |

## 1. What applies to Notebook Studio Phase 1

| Sibling fix | Evidence there | Notebook analogue | Disposition |
| --- | --- | --- | --- |
| Honest fallback-save state (Notepad G1 / P01) | `tests/phase1-save-recovery.spec.js` P01: suppressed download leaves `dirty=true`, status `Unsaved changes`. | `downloadNotebookBackup` and `saveNotebookNativeOrFallback` toast “saved and downloaded” after a Blob click; `saveState` clears the dirty status before the download outcome is known. | **Apply.** Separate browser persistence, download initiation, and native disk write. Never claim disk save from a download click. |
| Async native-write snapshot (Notepad P02) | P02 keeps the written snapshot immutable and leaves newer editor text dirty; a Save-As pending across a tab switch writes the original tab. | `saveNotebookNativeOrFallback` (L2932) awaits the picker/writable and then uses `activeNotebookId` to bind the handle and rename the notebook. Switching tabs mid-save mis-binds the handle and renames the wrong notebook. | **Apply as D001.** Capture id/reference/snapshot/filename before any `await`; never resolve the target from the current active tab afterwards. |
| Corrupt-state recovery (Notepad P03) | Separate `npp_studio_state_v1_recovery` key with a durable recovery marker; autosave is blocked while recovery is unresolved. | `loadState` (L1733) swallows parse errors and silently creates a starter notebook; the next autosave would overwrite the recoverable payload. | **Apply.** Recovery mode + preserved raw payload + no writes to `np_notebook_state` until an explicit recovery action. |
| Persisted-model sanitization (Notepad P16) | Malformed tab entries are repaired or dropped with the raw payload preserved; bootstrap never runs on unvalidated shapes. | `loadState` accepts `parsed.notebooks` as-is; import accepts `parsed.cells` as-is (L1739, L2505, L2909). | **Apply.** Normalize/validate ids, types, languages, content strings; repair duplicate ids; reject non-object cells. |
| One serialization policy (Notepad P11) | Native and fallback paths share the same line-ending policy and text snapshot. | Native write uses `JSON.stringify(nb)`; the fallback path re-derives it via `downloadNotebookBackup`, so a tab switch or later edit can change what a failed save downloads. | **Apply.** Serialize once; pass the same bytes/filename to both paths. |
| Snapshot before export (Markdown R13/R14) | Export/copy/print wait for the settled render and serialize a clean snapshot, with bounded retry and honest failure. | Export handlers (L2537–L2596) read `cell.content` directly; `cell.content` is only synchronized by `saveState`, and exports do not call it. Edits made after the last state save are exported stale. | **Apply the principle:** synchronize live editors and export one snapshot. Do **not** port render-generation/retry machinery — Notebook has no async preview render to settle. |
| Evidence discipline (both) | Frozen candidate hash, per-browser/origin evidence, blocked ≠ passed, baseline negative control. | No committed remediation suite existed; only a stock Playwright template. | **Apply** to Phase 1 tests and records. |

## 2. Sibling work that does not apply

| Sibling work | Why not |
| --- | --- |
| Markdown R01–R05 diagram source preservation, fence-span mapping, D001 measurement-SVG cleanup | Tied to Mermaid fences and the Markdown preview; Notebook has no Mermaid pipeline. |
| Markdown R06–R09 layout fit, theme isolation, listener lifecycle | Notebook's theme is a single `data-theme` attribute and has no diagram lifecycle. Only a generic “teardown on rerender” idea remains, and it belongs to N18 (Phase 3). |
| Markdown R10–R12 editor insertions and the line-number gutter defect | Notebook uses CodeMirror 5 per cell; there is no gutter mirror or toolbar insertion model. Not transferable. |
| Markdown R13 print pagination, SVG/PNG export sanitization, clean rendered HTML | Notebook has no SVG/PNG export or print action; its export formats are JSON, Markdown, HTML, and ipynb. |
| Notepad P04/P05 diff engine, P06–P08 search/replace, P12–P13 macros/TextFX, P14 diff performance, P15 error-row handlers | Different editors and feature set. P15's inline-handler issue has a Notebook analogue at L1518/L1526, but it is N14 (Phase 2), not Phase 1. |
| Notepad P10/P21 Studio Bus dedupe/acknowledgement | Notebook has the same class of issue (N10/N21), but the protocol must be changed for all three apps together. Explicitly deferred to Phase 4. |
| Notepad P17 encoding/BOM policy | Notebook reads UTF-8 text and parses JSON. Phase 1 applies only the minimal pieces: strip a leading BOM before parse and bound input size. Full encoding/binary policy is N17 (Phase 4). |
| Notepad B02 print truncation | No Notebook print path in scope. |
| Unified-suite architecture work (AG0/MG1–MG7) | Planning-only and conditional; the sibling plans forbid starting it before the per-app remediation sequence is complete. |

## 3. Notebook-specific issues with no sibling fix to copy

- **No autosave at all.** Notepad and Markdown persist continuously or on explicit state changes; Notebook only marks the status dirty on edit and saves when some other action happens to call `saveState`. Phase 1 must add debounced autosave plus a `pagehide` flush. This is the root of the “fresh edits survive” part of G1.
- **Outputs are transient.** `saveState` deliberately omits `cell.output`; `renderCells` re-injects in-memory output HTML, and `exportHtml` embeds it. Persisting outputs would expand the stored-XSS surface before the Phase 2 sanitization decision, so Phase 1 keeps outputs transient and documents it.
- **Multiple notebooks per workspace.** Notepad's recovery marker is per-tab; Notebook needs notebook-level validation and a workspace-level recovery guard. The recovery backup format must be importable again (state-shaped `{activeId, notebooks}`), otherwise the backup is not actionable.
- **Duplicate handlers.** `#btnSaveNotebook` and `#btnOpenNotebook` are each bound twice (L2472/L2480 and L2980/L2976). Any save/open fix must consolidate the bindings rather than patch only the winning handler.

## 4. Phase 1 boundary decisions carried from this review

1. Honest three-way outcome: browser persistence vs download initiated vs native write completed.
2. Immutable save snapshot captured before any async boundary; handle bound to the captured notebook id.
3. Recovery mode that preserves the exact raw payload and blocks destructive autosave.
4. One import parser shared by the file input and the native-open path, validating before mutating state.
5. Editor-to-model synchronization before every serialization consumer, including all four exports.
6. No Phase 2 security change, no output persistence, no Studio Bus change, no dependency addition.

The binding implementation requirements and fixture matrix are in
[`docs/Notebook_Studio_Phase1_Coder_Handoff.md`](../Notebook_Studio_Phase1_Coder_Handoff.md).
