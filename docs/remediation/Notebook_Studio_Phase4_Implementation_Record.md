# Notebook Studio — Phase 4 implementation record

Status: **P4-A implemented; independent QA/QC and auditor decision pending.** This record is
append-only per batch. The binding specification is
`docs/remediation/Notebook_Studio_Phase4_Handoff.md` (committed as `34e355d` on `wp/phase1`, with
Addendum A for the P4-A snapshot clarification).

Baseline for P4-A: `b2883f5` (Phase 3 complete, Gate G3 declared, pushed). Governing plan:
`notebook_studio_remediation_plan.md` §7 and Gate G4. This record does not modify the plan, the
rollback fixture, earlier-phase records, or any QA/audit report.

## 1. Batch P4-A — `.nb` document format v1 and JSON exact round trips (N05, N08)

### 1.1 Scope

Plan §7 bullets 1 and 4 (first half): define a versioned `.nb` document format, preserve source and
metadata across JSON/`.nb`, keep legacy import working, and make exports a committed-only snapshot.
Rows S5-01…S5-06 per handoff §5. No P4-B..P4-F behavior is claimed here.

### 1.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `NB_FORMAT` / `NB_FORMAT_VERSION` | New constants `'notebook-studio'` / `1` next to the persistence constants. The workspace storage envelope (`SCHEMA_VERSION = 1`) and every storage key are unchanged. |
| `buildNotebookDocument` | One document builder for `.nb` and `.json`: fixed key order `format, formatVersion, id, name, cells`; cells via `toPersistedCell` (allowlist `id,type,language,content,executionCount`). A running cell's `executionCount` is exported as `null` (run start clears its committed output, so a count would be stale). |
| `persistedNotebookJson` / `exportJson` | Both use `buildNotebookDocument`, so the native/fallback `.nb` save and the JSON export cannot drift. |
| `notebookDocumentError` / `parseNotebookDocument` | `.nb`/`.json` envelopes are validated before cells: no `format`/`formatVersion` = legacy accepted; `format !== 'notebook-studio'`, a missing `format` with a version, a missing version with a format, or any `formatVersion` other than the integer `1` is rejected atomically with an explicit message. |
| `applyImportedNotebooks` | A preserved notebook `id` is kept unless it collides with an already open notebook; a collision regenerates the id, records a repair, and remaps the document's `activeId` to the regenerated id (the repaired tab stays active). Cell ids keep the existing unique/regenerate rule. |

No change to export HTML/Markdown/Jupyter in this batch, the P3-A generation guard, the P3-B queue,
run-all, teardown, SQL/timeouts, storage keys, `schemaVersion`, output persistence, or the Studio Bus.

### 1.3 Behavior notes

- `.nb` and `.json` are now the same document format. Documents without the new envelope fields still
  import as legacy v1-equivalent (existing files keep working).
- A JSON round trip preserves `id`, `name` and every cell field/order when the imported notebook id
  does not collide; a collision is an explicit, repaired condition.
- Exports read the committed output model and never the live output DOM. A pending run exports no
  output and a `null` count for that cell; other cells keep their last committed output/count. The
  document builder reads `cell.__runState` **only** to withhold a running cell's `executionCount`
  (Addendum A); it is transient and never persisted. Exports never call `saveState` and never write
  the document envelope into `np_notebook_state`.
- The import limits (BOM, 5 MB, 5000 cells, NUL/binary, invalid JSON) are unchanged and still fail
  before any workspace mutation.

### 1.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P4-A (Phase 3 final, Gate G3) | `511778be5308db66320b0b2dc98784a6daf71412` | `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6` | 210,242 | 5,270 | 5,271 |
| P4-A candidate | `0286321bc7c0511a4fbd7c3a714ec0fa935a1a88` | `E0D6B02D956CCCBA104DB9AF376AEF81065045AEC0676FB148D3186063F0CBFF` | 213,241 | 5,338 | 5,339 |

Negative-control app: the byte-exact Phase 3 final file extracted from blob `511778be…` to
`%TEMP%\opencode\notebook-studio-pre-p4.html` (`git hash-object --no-filters` verified; 204,972 bytes
in LF form).

### 1.5 Tests added (`tests/phase4-a-format.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed test sleeps. S5-02 imports into a fresh
browser context (empty storage) so the preserved notebook id cannot collide with a flushed prior
workspace. S5-03 is split into S5-03a (legacy document) and S5-03b (workspace state) so each starts
from a clean context instead of reloading over seeded storage; S5-04 is split into S5-04 (guards and
cell repairs), S5-04b (notebook-id collision repair) and S5-04c (a repaired `activeId` stays active).

| Row | Assertion |
| --- | --- |
| S5-01 | JSON and `.nb` are byte-identical documents; top-level keys exactly `format, formatVersion, id, name, cells`; each cell exactly `id,type,language,content,executionCount`; no transient tokens. |
| S5-02 | Export → import into a fresh context → re-export is deep-equal (`id`, `name`, `cells`/order/counts) with the notebook id preserved. |
| S5-03a | A legacy document (no format/version) imports unchanged; aliases normalize. |
| S5-03b | Workspace-shaped `{activeId,notebooks}` imports valid tabs, drops the invalid one, honors `activeId`. |
| S5-04 | `formatVersion` 2/`'1'`/0, wrong `format`, and non-array `cells` are rejected atomically with the exact message and no tab/cell change; duplicate cell ids regenerate, aliases/unknown language normalize. |
| S5-04b | Importing the same document twice keeps both tabs, regenerates the second notebook id, and records one collision-repair log entry. |
| S5-04c | A workspace import whose `activeId` points at a collision-repaired notebook keeps the repaired notebook active, not the last imported tab. |
| S5-05 | Mid-run export: running cell count `null`, no output, no `[*]`; the other cell's committed output is present; storage keeps `schemaVersion` and no document envelope. |
| S5-06 | Literal NUL/binary, >5 MB, >5000 cells and invalid JSON are rejected with explicit errors and no mutation. |

### 1.6 Existing-test contract updates (authorized by handoff §12.3)

| File | Change | Reason |
| --- | --- | --- |
| `tests/phase3-f-static-guards.spec.js` (S4-33) | Live-app SHA-256/blob/bytes computation replaced with the frozen Phase 3 constants (`511778be…`, `1976EFE2…`, `210,242`, `5,270`, `5,271`); all record/trust/decision/G3 anchors kept. | Phase 4 changes the app; the Phase 3 record is append-only and describes the Phase 3 freeze. Live identity moves to Phase 4 S5-29. This still pins the exact frozen identity. |
| `tests/phase2-security.spec.js` (S2-07) | Top-level JSON key set now `['cells','format','formatVersion','id','name']`. | The documented Phase 4 document schema; per-cell keys and transient absence are unchanged. |
| `tests/phase2-qa-strengthening.spec.js` (`.json` and `.nb` rows) | Same top-level key-set update in both places. | Same contract; no cell field was added. |

No other prior-phase test changed.

### 1.7 Evidence (P4-A)

| Check | Result |
| --- | --- |
| P4-A matrix, Chromium + Firefox, file + http | **36/36 passed** (18 Chromium, 18 Firefox; 18 file, 18 http) |
| Negative control, byte-exact Phase 3 app | **20 failed / 16 passed** — S5-01/S5-04/S5-04b/S5-04c/S5-05 fail on all four combinations; S5-02 passes on all four as a pre-green round-trip lock (the legacy importer already preserved id/name/cells; the new envelope is S5-01/S5-04); S5-03a/S5-03b/S5-06 pass as locks of existing behavior |
| P1 import + persistence regression | **232/232 passed** |
| P2-A regression | **82/82 passed** |
| P3-F static guards (incl. re-anchored S4-33) | **6/6 passed** |
| Stability (`--repeat-each=5`, P4-A) | **180/180 passed** |
| Full committed matrix | **556/556 passed** at `--workers=4` |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **556 tests in 13 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 170,052 chars; spec parse OK; diff check clean) |

### 1.8 Residuals and limits (P4-A)

- `.ipynb`, Markdown and HTML fidelity are P4-B/P4-C/P4-E; nothing is claimed here.
- Import still defaults unknown/missing languages to `python` (documented existing behavior); only a
  document-format/version mismatch is new.
- A running cell exports with no output and a null count by design (handoff Addendum A); the
  last-committed output is not retained separately.
- Notebook-id preservation is intentional only for a non-colliding id; a collision is repaired and
  logged, and the file's `activeId` follows the regenerated id.
- The Phase 4 storage addition (`gemini_studio_bus_state_v2`) is P4-D; no storage key changed here.

### 1.9 QA remediation (QA-P4A-01..04)

Independent QA (`docs/audit/Notebook_Studio_Phase4A_QAQC.md`, `4936c74`) returned **PASS WITH
FINDINGS**; no application defect was reported beyond one informational edge.

- **QA-P4A-01 (Low, test strength):** S5-05 only checked envelope absence, not the handoff's
  byte-identical storage promise. S5-05 now polls until the edit's autosave settles, captures
  `np_notebook_state`, runs both exports, and asserts the storage string is unchanged (the run is
  6 s so it cannot commit/save inside the export window).
- **QA-P4A-02 (Low, test strength):** S5-02 now asserts no repair entries are logged; S5-04b asserts
  **exactly one** collision-repair entry (`errBefore + 1`).
- **QA-P4A-03 (Informational, wording):** the record now states precisely that exports never read the
  live output DOM, and the document builder reads transient `__runState` only to withhold a running
  cell's `executionCount` (Addendum A).
- **QA-P4A-04 (Informational, application edge):** a workspace `activeId` that pointed at a
  collision-repaired notebook fell back to the last imported tab. Fix: `applyImportedNotebooks`
  records an old→new id map and remaps `result.activeId`; S5-04c covers it (repaired tab stays
  active). This is the only application change in the remediation.

Post-remediation evidence (final app identity below; the QA-reviewed build was `9587dafb…`, 212,909
bytes): matrix **36/36**; control **20 failed / 16 passed**; stability **180/180**; full matrix
**556/556** at `--workers=4`; rollback **2/2**; `--list` **556 in 13 files**; inline **170,052**;
spec parse and `git diff --check` clean. P1 232/232, P2-A 82/82 and P3-F 6/6 remain green on the same
app; the full matrix re-runs them.

### 1.10 Auditor remediation (AUD-P4A-01..04)

The independent auditor (`docs/audit/Notebook_Studio_Phase4A_Auditor_Decision.md`, `c863676`)
returned **P4-A PASS** with non-blocking findings.

- **AUD-P4A-01 (Low, coverage) — CLOSED:** S5-04 now also imports a document with `format` but no
  `formatVersion`, a `formatVersion` but no `format`, and `formatVersion` `1.5`, `null` and `true`;
  each is rejected atomically with the exact message.
- **AUD-P4A-02 (Informational, byte exactness) — CLOSED:** S5-01 now asserts `nb.bytes` is
  byte-identical to `json.bytes` in addition to the structural deep equality.
- **AUD-P4A-03 (Informational, failed-run count) — NOTED:** after a committed run, a later failed run
  leaves the previous `executionCount` in place while the exported `.nb`/JSON document has no output
  fields (the internal transient `outputModel` may hold the error block, but the document format never
  carries output). This is a documented semantic for P4-B/P4-E to settle; it is not a P4-A defect.
- **AUD-P4A-04 (Informational, duplicate ids in a workspace) — NOTED:** if two notebooks inside one
  imported workspace share an id, both tabs survive; the collision repair regenerates each and
  `activeId` resolves last-wins. No notebook is merged or overwritten.

Post-auditor evidence (app unchanged, blob `0286321b…`): matrix **36/36**; control **20 failed / 16
passed**; stability **180/180**; full matrix **556/556** at `--workers=4`; rollback **2/2**;
`--list` **556 in 13 files**; inline **170,052**; spec parse and `git diff --check` clean.
