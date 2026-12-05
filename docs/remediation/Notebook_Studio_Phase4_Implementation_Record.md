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
| `tests/phase2-qa-strengthening.spec.js` (QA-S2-03 `.ipynb` row) | Cell-shape assertion updated: markdown cells have `cell_type, metadata, source`; code cells have the five schema keys with an actual outputs array. | The old expectation pinned the schema-invalid `outputs: []` on markdown cells; the transient-field bans are unchanged. |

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

## 2. Batch P4-B — Jupyter validation, outputs and polyglot metadata (N09, N12)

Status: **P4-B implemented; independent QA/QC and auditor decision pending.** Baseline: P4-A final
app blob `0286321b…` (commit `46ff10d`), P4-A approved by the independent auditor (`cf0bc00`). Gate
G4 remains undeclared.

### 2.1 Scope

Plan §7 bullets 1 and 2: emit schema-valid nbformat 4.4, validate it with a real schema validator,
preserve supported text/PNG outputs, mark polyglot semantics explicitly instead of claiming Python
equivalence, and make `.ipynb` import language-aware with supported output restoration. Rows
S5-07…S5-12 per handoff §6. No P4-C..P4-F behavior is claimed.

### 2.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `JUPYTER_NBFORMAT` / `JUPYTER_NBFORMAT_MINOR` / `JUPYTER_MAX_PNG_BYTES` | New constants `4` / `4` / `2 MiB` next to the document-format constants. |
| `jupyterSource` / `buildJupyterOutputs` / `buildJupyterNotebook` | New export builder: source arrays, committed `outputModel` only, per-cell `metadata.notebook_studio = {language, cellId}`, markdown cells without outputs/execution_count, code cells with a real outputs array, single-language `language_info`/`kernelspec` or an explicit polyglot declaration. |
| `exportIpynb` | Uses `buildJupyterNotebook`; the old `outputs: []` / always-Python export is gone. |
| `parseIpynbCells` / `normalizeImportLanguage` / `importJupyterOutputs` | Rewritten import: require nbformat 4, resolve per-cell metadata language then notebook `language_info`/`kernelspec` then Python, preserve our cell ids, map `raw` to markdown with a repair, import streams and `text/plain`, import only strictly valid size-bounded `image/png`, ignore HTML/markdown/JSON MIME payloads and errors with repairs. |

Output mapping: stdout/stderr lines → `stream`; return/formatted → `execute_result` text/plain;
tables → `display_data` TSV text/plain; plots → `display_data` image/png; code-cell markdown output →
text/plain source; HTML/CSS previews → an explicit text note. No raw preview HTML/CSS is emitted.

No change to `.nb`/JSON export, Markdown/HTML export, storage keys, `schemaVersion`, the P3 lifecycle,
or the Studio Bus.

### 2.3 Behavior notes

- A mixed-language notebook no longer claims Python: `metadata.language_info`/`kernelspec` are omitted
  and `metadata.notebook_studio = {polyglot:true, languages:[…]}` plus per-cell language are emitted.
  A single-language Python/JavaScript notebook still gets the matching language/kernel metadata.
- Markdown cells are schema-valid (no `outputs`/`execution_count`); the previous export was invalid
  here.
- Export uses committed `outputModel` only; a pending run exports no partial stream. AUD-P4A-03
  (failed-run count retained) is unchanged and still noted for P4-E.
- Import restores supported outputs into the transient `outputModel` (visible until reload, never
  persisted); unsupported/oversized/hostile payloads are ignored with a repair entry and never
  rendered. The PNG cap is enforced against the decoded 2 MiB limit.
- A `.ipynb` with `nbformat !== 4` is rejected atomically; a minor version below 4 is accepted for
  import (the existing 4.2 fixture), while export is 4.4.

### 2.4 Vendored schema and validator

- `tests/fixtures/nbformat-4.4.schema.json`: official Jupyter nbformat v4.4 schema from
  `jupyter/nbformat` tag `v5.10.4`, path `nbformat/v4/nbformat.v4.4.schema.json`; 15,703 bytes;
  SHA-256 `DDDF3BFF4C0BD42BD467117321D72BCEDDB8DE7361B0CC9581BD8318E9B4D3C8`.
- `tests/helpers/nbformat-validate.js`: offline draft-04 subset validator covering `$ref`, `type`,
  `enum`, `oneOf`/`anyOf`/`allOf`, `not`, `required`, `properties`, `additionalProperties`,
  `patternProperties`, `items`, `uniqueItems`, `minimum`, `maximum`, `pattern`. Test-only; no runtime
  dependency. S5-07 proves non-vacuity with invalid fixtures.

### 2.5 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P4-B (P4-A final) | `0286321bc7c0511a4fbd7c3a714ec0fa935a1a88` | `E0D6B02D956CCCBA104DB9AF376AEF81065045AEC0676FB148D3186063F0CBFF` | 213,241 | 5,338 | 5,339 |
| P4-B candidate | `6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2` | `CCA99E921A69EB7265F877C917F2100C160BCE2C29368124377AA2F50F1ED520` | 225,932 | 5,632 | 5,633 |

Negative-control app: the byte-exact P4-A file extracted from blob `0286321b…` to
`%TEMP%\opencode\notebook-studio-pre-p4b.html` (`git hash-object --no-filters` verified; 207,903 bytes
in LF form).

### 2.6 Tests added (`tests/phase4-b-jupyter.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed sleeps. Pyodide/SQL use the labeled
API-boundary doubles; schema validation is offline against the vendored file. Rows S5-07…S5-12 plus
the additive S5-08b mid-run snapshot row.

| Row | Assertion |
| --- | --- |
| S5-07 | Mixed export validates with zero errors; markdown cells have no outputs/execution_count; code cells do; invalid fixtures (nbformat 3/4.5/missing, bogus cell_type, markdown with outputs, code missing outputs, outputs object, bad output_type, missing language_info.name, inherited-key extras) are rejected. |
| S5-08 | JS stdout/stderr/return, Python stdout/return/plot, SQL table→TSV, and HTML **and CSS** preview→note are preserved; no `outputModel`/`lastExecutionTime`/data-URL leakage. |
| S5-08b | A pending run exports `execution_count: null` and `outputs: []` (never a stale count). |
| S5-09 | Mixed notebook omits language_info/kernelspec and declares polyglot/languages/per-cell language/cellId; Python-only, JS-only and markdown-only metadata are honest. |
| S5-10 | Our export re-imports with exact languages/cell ids/source; foreign language_info/kernelspec map JS/SQL; unknown notebook language → python + one repair; raw → markdown + one repair; fractional code counts and markdown counts import as null; a legacy `.nb` with a fractional count also normalizes to null in JSON and `.ipynb`; nbformat 3 and a missing nbformat are rejected atomically with no tab change. |
| S5-11 | Export→import→export validates; source/language/cellId/executionCount and normalized text/PNG outputs are equal; the second-generation export is byte-stable. |
| S5-12 | Hostile `text/html`, invalid and oversized (canonical base64 decoding to 2 MiB + 1) `image/png`, `application/javascript` and `error` outputs are ignored; only the valid PNG renders, no iframe is created, two PNG repairs are logged; no script executes. |

### 2.7 Authorized prior-test update

`tests/phase2-qa-strengthening.spec.js` (QA-S2-03 `.ipynb` row) pinned the old schema-invalid shape
(`outputs: []` and five keys on every cell). It now asserts markdown cells have exactly
`cell_type, metadata, source` and code cells have the five keys with a real outputs array; the
transient-field bans are unchanged. This is the handoff §12.3 item 2b contract update.

### 2.8 Evidence (P4-B)

| Check | Result |
| --- | --- |
| P4-B matrix, Chromium + Firefox, file + http | **28/28 passed** (14 Chromium, 14 Firefox; 14 file, 14 http) |
| Negative control, byte-exact P4-A app | **28/28 failed** — all seven rows fail on every combination (no schema validity/outputs/language metadata/round trip/hostile-output handling/mid-run count in the old export) |
| P1 import + persistence regression | **232/232 passed** |
| P2-A regression (incl. updated QA-S2-03) | **82/82 passed** |
| P3-F static guards | **6/6 passed** |
| P4-A regression | **36/36 passed** on the clean rerun (one chain attempt hit four Firefox 60 s boot timeouts; the full 580 matrix was green) |
| Stability (`--repeat-each=5`, P4-B) | **140/140 passed** at `--workers=4` (10-worker attempts hit Firefox font-CDN CORS console noise; no assertion failures) |
| Full committed matrix | **584/584 passed** at `--workers=4` |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **584 tests in 14 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 182,734 chars; spec/helper parse OK; diff check clean) |

### 2.9 Residuals and limits (P4-B)

- Output support is text/PNG only: tables flatten to TSV, code-cell markdown output flattens to text,
  HTML/CSS previews become a note; foreign `text/html`/`text/markdown`/JSON MIME payloads are ignored.
- Jupyter cell ids (nbformat 4.5) are not used; identity rides in `metadata.notebook_studio.cellId`.
- Single-language notebooks in languages other than Python/JavaScript omit `language_info`/`kernelspec`
  and rely on the explicit `metadata.notebook_studio` declaration.
- Foreign markdown attachments are not imported; they are reported as a repair entry.
- Import accepts `nbformat_minor` below 4; export is 4.4.
- Real Pyodide/matplotlib and real sql.js remain outside the matrix (labeled doubles).
- P4-A AUD-P4A-03 failed-run count semantics remain documented for P4-E.

### 2.10 QA remediation (QA-P4B-01..07)

Independent QA (`docs/audit/Notebook_Studio_Phase4B_QAQC.md`, `1d8cc59`) returned **PASS WITH
FINDINGS**; no application defect beyond the noted edge cases.

- **QA-P4B-01 (Low, counts):** `execution_count` is now accepted only for code cells and only as a
  non-negative integer; fractional counts and markdown/raw counts import as null. S5-10 covers both
  with a fixture and re-export assertion.
- **QA-P4B-02 (Low, PNG validation):** base64 is now canonical (length % 4) and decoded with `atob`;
  the decoded byte length must be ≤ 2 MiB. S5-12 includes an oversized fixture and asserts the repair.
- **QA-P4B-03 (Low, mid-run Jupyter):** a running cell exports `execution_count: null` and an empty
  outputs array. New S5-08b locks it.
- **QA-P4B-04/05 (Low, test strength):** S5-12 now asserts two `image/png ignored` repairs and that
  no output iframe exists, so the invalid-PNG-accept and hostile-HTML-iframe mutants are caught.
- **QA-P4B-06 (Low, validator):** `required`/`properties`/`additionalProperties` use own-property
  checks; S5-07 adds root- and cell-level `toString` extra-property fixtures.
- **QA-P4B-07 (Informational, message):** an unknown per-cell language repair now names the actual
  resolved fallback language, not always “python”.

Post-remediation evidence (final identity below): matrix **28/28**; control **28/28 failed**;
stability **140/140**; full matrix **584/584** at `--workers=4`; rollback **2/2**; `--list` **584 in
14 files**; inline **182,734**; spec/helper parse and `git diff --check` clean.

### 2.11 QA closure residuals (QA-P4B-08/09/10)

The QA closure found two new low test/edge residuals and one informational item.

- **QA-P4B-08 (Low, legacy counts) — CLOSED:** `normalizeCellRaw`, `toPersistedCell` and the
  Jupyter builder now require a non-negative integer `executionCount`. A legacy `.nb` with `1.5`
  imports as no count and exports as `null` in JSON/`.nb`/`.ipynb`; S5-10 covers it.
- **QA-P4B-09 (Low, test strength) — CLOSED:** the S5-12 oversized fixture is now canonical base64
  of length 2,796,204 decoding to 2,097,153 bytes (2 MiB + 1), so the decoded-size branch is
  exercised rather than the earlier length/format rejection.
- **QA-P4B-10 (Informational, import-only HTML) — NOTED:** the app ignores `text/html` entirely (no
  block); a weaker mutant that imports it as an `html` block would only reach the restore
  placeholder (no iframe, no execution), so the strict "ignored" behavior is the implemented one.

Post-residual evidence (final identity below): matrix **28/28**; control **28/28 failed**; stability
**140/140**; full matrix **584/584**; rollback **2/2**; `--list` **584 in 14 files**; inline **182,734**.

### 2.12 Auditor remediation (AUD-P4B-01..04)

The independent auditor (`docs/audit/Notebook_Studio_Phase4B_Auditor_Decision.md`, `8167247`)
returned **P4-B PASS** with non-blocking findings.

- **AUD-P4B-01 (Low, coverage) — CLOSED:** S5-08 now runs and validates a CSS cell as well as an HTML
  cell; both must produce the explicit `HTML/CSS preview omitted…` note, so a CSS-only branch drop is
  caught.
- **AUD-P4B-02 (Informational, failed-run count) — NOTED:** after a committed run and a later failed
  run, `.ipynb` exports the previous `execution_count` with the error text; schema-valid, and the
  documented P4-A AUD-P4A-03 semantics remain for P4-E.
- **AUD-P4B-03 (Informational, negative-set breadth) — CLOSED:** S5-07 now also rejects a missing
  `nbformat`, a code cell without `outputs`, a bad `output_type`, and a `language_info` missing
  `name`, in addition to the inherited-key fixtures. The helper was already independently
  non-vacuous.
- **AUD-P4B-04 (Informational, comparative round trip) — NOTED:** S5-11 compares exports; the normal
  output mapping is independently asserted by S5-08.

Post-auditor evidence (application unchanged, blob `6b8e5258…`): matrix **28/28**; control **28/28
failed**; full matrix **584/584** at `--workers=4`; stability **140/140** at `--workers=4`; rollback
**2/2**; `--list` **584 in 14 files**; inline **182,734**.

## 3. Batch P4-C — adaptive Markdown fences and exact text (N13)

Status: **P4-C implemented; independent QA/QC and auditor decision pending.** Baseline: P4-B final
app blob `6b8e5258…` (commit `e7b1383`), P4-B approved by the independent auditor (`8a01dfb`). Gate
G4 remains undeclared.

### 3.1 Scope

Plan §7 bullet 3: Markdown fences must adapt to user content (including embedded triple backticks)
and exact code/markdown text must survive the export. Rows S5-13…S5-16 per handoff §7. `.md` import
is unchanged (documented lossy interchange); no new runtime/build dependency.

### 3.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `longestBacktickRun` / `chooseMarkdownFence` | Fence length is `max(3, longest backtick run + 1)`, so an embedded ``` (or longer) run cannot close the block. |
| `normalizeFenceLanguage` | Info string is lowercased and restricted to `[a-z0-9_+.-]`, falling back to `text`. |
| `exportMarkdownDocument` | One builder: `# name\n\n`, Markdown cells verbatim + `\n\n`, code cells with the adaptive fence + info string + content + fence + `\n\n`. |
| `exportMarkdown` handler | Uses `exportMarkdownDocument`; the fixed 3-backtick construction is gone. |

No change to the `.nb`/JSON/Jupyter/HTML exports, import behavior, storage keys/`schemaVersion`, the
P3 lifecycle or the Studio Bus.

### 3.3 Behavior notes

- Code text is emitted byte-for-byte between the fence lines; Markdown cell source is emitted
  verbatim with no fence or escaping.
- `.md` import remains “any other text → one Markdown cell”, so Markdown is a documented lossy
  interchange format: fences preserve code text and language, not notebook/cell identity or metadata.
- The live editor normalizes CRLF to LF; the export snapshots the editor text. Exactness is therefore
  defined on the editor's LF text (blank lines, trailing newline, Unicode, backtick runs). CRLF
  preservation is not claimed (handoff Addendum C).

### 3.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P4-C (P4-B final) | `6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2` | `CCA99E921A69EB7265F877C917F2100C160BCE2C29368124377AA2F50F1ED520` | 225,932 | 5,632 | 5,633 |
| P4-C candidate | `4991bdc5844e6858b0eb875545e517f6e01d699d` | `16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D` | 227,227 | 5,668 | 5,669 |

Negative-control app: the byte-exact P4-B file extracted from blob `6b8e5258…` to
`%TEMP%\opencode\notebook-studio-pre-p4c.html` (`git hash-object --no-filters` verified; 220,300 bytes
in LF form).

### 3.5 Tests added (`tests/phase4-c-markdown.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage,
`trackErrors(...).expectNone()`, no `.skip`/`.only`, no fixed sleeps. The test-side fence reader is
not an app API.

| Row | Assertion |
| --- | --- |
| S5-13 | A cell containing a ``` run gets a 4-backtick fence and exact content; an inline 5-run gets a 6-backtick fence and exact content. |
| S5-14 | A Markdown cell (inline backticks, HTML-looking text, trailing spaces, Unicode and trailing newlines) is emitted byte-exactly with no fence added. |
| S5-15 | Canonical languages appear as the info strings for python/javascript/sql/yaml/json; fences are 3 for simple content; info strings match `[a-z0-9_+.-]`. The real language control is then driven to a synthetic `Weird Lang` option (→ `weirdlang`), to the empty value the DOM resolves for a non-option string (→ `text`), and to `C++ (legacy)` (→ `c++legacy`), so removing the normalizer or stripping only whitespace/punctuation fails. |
| S5-16 | Full fixture (5-run line, trailing newline, empty cell, blank line, Unicode, SQL, Markdown): every code cell extracts exactly and markdown appears verbatim. |

### 3.6 Evidence (P4-C)

| Check | Result |
| --- | --- |
| P4-C matrix, Chromium + Firefox, file + http | **16/16 passed** (8 Chromium, 8 Firefox; 8 file, 8 http) |
| Negative control, byte-exact P4-B app | **12 failed / 4 passed** — S5-13, S5-15 and S5-16 fail on every combination (fixed 3-backtick fence truncates/exposes runs; no info-string normalization); S5-14 passes as a documented lock (markdown was already verbatim). The pre-remediation control run was 8 failed / 8 passed because S5-15 only used canonical languages; the strengthened row is the non-vacuous discriminator. |
| P1 import + persistence regression | **232/232 passed** |
| P2-A regression | **82/82 passed** |
| P3-F static guards | **6/6 passed** |
| P4-A regression | **36/36 passed** |
| P4-B regression | **28/28 passed** |
| Stability (`--repeat-each=5`, P4-C) | **80/80 passed** at `--workers=1` (4- and 2-worker attempts hit Firefox font-CDN CORS console noise only; zero assertion failures) |
| Full committed matrix | **600/600 passed** at `--workers=4` |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **600 tests in 15 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 184,029 chars; spec parse OK; diff check clean) |

### 3.7 Residuals and limits (P4-C)

- `.md` import does not reconstruct cells; Markdown remains a lossy interchange format.
- CodeMirror normalizes CRLF to LF; no CRLF-preservation claim is made.
- The fence/info rules are for exported Markdown only; HTML/Jupyter are unchanged in this batch.
- The S5-15 non-canonical/empty probes drive the real language `<select>`; they exercise the export
  path, not a user-reachable language choice (load/import normalize to canonical languages). This is
  deliberate defense-in-depth coverage of the helper, documented in handoff Addendum D.
- The test-side fence reader does not skip fenced code blocks embedded inside Markdown cells
  (QA-P4C-03); fixtures avoid that shape and the reader is not part of the app.

### 3.8 QA remediation (QA-P4C-01..03)

Independent QA (`docs/audit/Notebook_Studio_Phase4C_QAQC.md`, `361a904`) returned **PASS WITH
FINDINGS**.

- **QA-P4C-01 (Low, test strength) — CLOSED:** S5-15 now drives the real language control to a
  synthetic `Weird Lang` option (asserting `weirdlang`) and to the empty value the DOM resolves for a
  non-option string (asserting `text`). Removing `normalizeFenceLanguage` now fails; the P4-B control
  fails S5-15 4/4. Handoff Addendum D pins the exact normalization rule. Independent mutant check: an
  app copy that emits `cell.language` instead of the normalized value fails S5-15 2/2 on Chromium
  (both origins); the repository blob stayed `4991bdc5…`.
- **QA-P4C-02 (Informational, coverage) — CLOSED:** S5-14 now uses Unicode, trailing spaces and
  trailing newlines and asserts the whole document byte-exactly
  (`header + source + newline`), not only `startsWith`.
- **QA-P4C-03 (Informational, test-side reader) — NOTED:** the extractor carries an explicit
  limitation comment; fixtures avoid embedded fenced Markdown blocks.

Post-remediation evidence (application unchanged, blob `4991bdc5…`): P4-C matrix 16/16; control
**12 failed / 4 passed**; stability **80/80**; full matrix **600/600** at `--workers=4`; rollback
**2/2**; `--list` **600 in 15 files**; inline **184,029**; spec parse and `git diff --check` clean.

- **Residual R-P4C-01 (Informational) — CLOSED by AUD-P4C-01 remediation:** S5-15 now also drives
  the language control to `C++ (legacy)` and asserts the info string `c++legacy`, which pins the
  allowed `+` class and the deletion of spaces/parentheses. A whitespace-only-strip mutant now fails
  (it would emit `c++(legacy)`), as would a stripper that deletes `+` (it would emit `clegacy`).

### 3.9 Auditor remediation (AUD-P4C-01/02)

The independent auditor (`docs/audit/Notebook_Studio_Phase4C_Auditor_Decision.md`, `d82835c`)
returned **P4-C PASS** with two informational findings.

- **AUD-P4C-01 (Informational, punctuation coverage) — CLOSED:** S5-15 adds the `C++ (legacy)` →
  `c++legacy` probe (above). The shipped normalizer was already correct; the probe makes the full
  character class load-bearing for `+`, spaces and parentheses.
- **AUD-P4C-02 (Informational, test-side reader) — NOTED:** an embedded fenced code block inside a
  Markdown cell would be misread by the extractor; the app emits Markdown verbatim and correct. The
  reader carries an explicit limitation comment and the fixtures avoid that shape.
- **R-P4C-02 (Informational, unusual punctuation) — NOTED:** the `C++ (legacy)` probe does not
  exercise the literal `.`, `-` or `_` of the allowed class. No canonical language uses them, the
  shipped normalizer keeps them, and this is coverage depth only; the handoff wording was corrected
  to say so.

Post-auditor evidence (application unchanged, blob `4991bdc5…`): S5-15 targeted 4/4; matrix
**16/16**; control **12 failed / 4 passed** (unchanged classification); stability **80/80**; full
matrix **600/600** at `--workers=4`; rollback **2/2**; `--list` **600 in 15 files**; inline
**184,029**; spec parse and `git diff --check` clean.

## 4. Batch P4-D — Studio Bus v2 and at-most-once delivery (N10)

Status: **P4-D implemented; independent QA/QC and auditor decision pending.** Baseline: P4-C final
app blob `4991bdc5…` (commit `9fd51c4`), with the pinned cross-studio comparison committed as
`49d24ec` (`docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md`) before any P4-D code.
Gate G4 remains undeclared.

### 4.1 Scope

Plan §7 bullets 5–7: a versioned Studio Bus payload (schema, unique id, sender/receiver, language
normalization, size limit, acknowledgement, de-duplication, expiry), truthful delivery status,
reconciliation with the released v1 peers, and the pinned protocol comparison. Rows S5-17…S5-22 per
handoff §8. No P4-E/P4-F behavior is claimed.

### 4.2 Change register (`scripts/notebook-studio.html`, bus section only)

| Area | Change |
| --- | --- |
| Constants | `BUS_SCHEMA_VERSION = 2`, `BUS_STATE_KEY = 'gemini_studio_bus_state_v2'` (the only new storage key), 100,000-char content limit, 10-min message TTL, 7-day processed/ack TTL, 3 s ack timeout, 60 ms claim settle, 5 s stale-claim retry, 10-item queue cap. `TRANSFER_QUEUE_KEY` and the channel are unchanged. |
| `readTransferQueue` / `writeTransferQueue` | Keep the JSON-array shape and the 10-item cap; expired `expiresAt` entries are filtered and pruned on read, and writes prune too. v1 entries (no `expiresAt`) are untouched. |
| `readBusState` / `writeBusState` / `pruneBusState` | New private key holding `{ processed, acks, claims }`; processed/ack records expire after 7 days, stale claims after 5 s. Written lazily on the first receive/ack. |
| `normalizeBusLanguage` | Transfers: `md/markdown → markdown`, `py/python3/python → python`, `js/node/nodejs → javascript`, `yml → yaml`, `html/css/json/sql` pass, and text/missing/unknown → `markdown` (prose is never mislabelled Python). Import keeps its own Python default. |
| `buildBusTransfer` / `sendToStudio` | Validate target/content/length before any write; build `{schemaVersion,id,senderApp,targetApp,title,language,content,contentLength,timestamp,expiresAt,ackRequested}`; queue, broadcast, show `Sending …`, and arm the ack watch. Over-limit or a failed queue write is an explicit error with no broadcast. |
| Ack watch / `handleBusAck` | `Delivered to <TARGET>` only after a live or durable ack; otherwise after 3 s the truthful `Queued for <TARGET> (not yet acknowledged)`. |
| `handleIncomingTransfer` | Ignores acks as transfers, requires `targetApp === 'notebook'`, normalizes v1 messages (missing `schemaVersion`, `timestamp`/`expiresAt` defaults), drops expired/oversized items, and leaves the item queued in recovery mode. |
| `deliverBusMessage` / `confirmBusDelivery` | Durable claim → 60 ms settle → confirm the claim → insert one cell → mark processed → remove the queue entry → ack. A processed id is removed without inserting and is never re-acked: the winner's ack is the only ack, so a replay in one or two tabs cannot add another. One in-tab in-flight guard prevents a boot+focus double confirm; malformed queued notebook entries are dropped after one log. A missing notebook releases the claim and retries later. |
| `ackBusMessage` | Writes `acks[id]` durably and broadcasts `{schemaVersion:2,type:'ack',id,receiverApp,timestamp}`; the ack has no `targetApp`, so every v1 receiver's guard ignores it. |

No change to run generations/commit gate, the Pyodide queue, run-all, teardown, SQL scope/timeouts,
exports, import, renderers, storage keys other than the one documented addition, or
`np_notebook_state.schemaVersion` (stays 1). No output persistence.

### 4.3 Behavior notes

- **At most once per origin**: the durable `processed` set and the claim settle are the authority; a
  duplicate broadcast, a focus replay, or a restart cannot insert the same id again. The claim is a
  best-effort single-winner protocol over localStorage (no CAS) and is guaranteed only within one
  origin/browser profile; this is documented, not implied.
- **Truthful status**: a queue write or broadcast is never "Delivered". A v1 peer that never acks is a
  valid receiver (it consumes the shared queue entry) and the sender stays `Queued…`.
- **Legacy acceptance**: a message with no `schemaVersion` is normalized and deduped like a v2 one; a
  v2 message is accepted by a v1 receiver because the six legacy fields remain and unknown fields are
  ignored (pinned peer excerpts in the protocol document).
- **Recovery mode**: the app has an in-memory workspace but cannot persist it, so a transfer is left
  queued (not claimed, acked, processed or removed) and retries after recovery is resolved. This is
  the S5-20 forced-failure path.
- **Oversized inbound**: a message over 100,000 chars is removed from the queue, logged, and never
  inserted; the outbound contract is the primary size gate.
- **Same-origin scope**: channel, queue and state are per origin; cross-app delivery requires a shared
  origin (loopback HTTP). `file://` documents are opaque origins in the tested Chromium, so the
  single-app store works but cross-file delivery is not guaranteed. Cross-browser profiles are out of
  scope.
- **Ack trust**: delivery status is only as truthful as the same-origin receiver that acks; the bus is
  a same-origin integration surface, not an authenticated channel.

### 4.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P4-D (P4-C final) | `4991bdc5844e6858b0eb875545e517f6e01d699d` | `16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D` | 227,227 | 5,668 | 5,669 |
| P4-D candidate (QA-reviewed) | `fffd580f19c28e1e768aceb97c3db26cb64663fd` | `AD2FA5692E5DEAA312531EF8DD59565797B4F7230875488FDA2C1BF5C7736D3D` | 237,826 | 5,939 | 5,940 |
| P4-D final (QA remediation) | `8fe4e8e4514c6712019001b5fae00ceb8d778ed2` | `3D2AF717CB5155D2450AD1B360C66F7D6CB1C755B5CCA8A6A69388376BDE88D2` | 238,242 | 5,945 | 5,946 |
| P4-D final (auditor remediation) | `69a5cfc4e5e90b14a899f91672e008809096cb66` | `C34CC2F85683D577AE3C91BB7BA6E8E0C51B70BA5B4B4B9875375E8619565F31` | 238,857 | 5,958 | 5,959 |

Negative-control app: the byte-exact P4-C file extracted from blob `4991bdc5…` to
`%TEMP%\opencode\notebook-studio-pre-p4d.html` (`git hash-object --no-filters` verified).

### 4.5 Tests added (`tests/phase4-d-studio-bus.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, `trackErrors(...).expectNone()`, no
`.skip`/`.only`, no fixed sleeps (the 3 s ack timeout is a real contract wait via `expect.poll`). The
BroadcastChannel probe is a labeled test-side peer, not an app hook.

| Row | Assertion |
| --- | --- |
| S5-17 | The broadcast has exactly the v2 fields (unique id, `senderApp: notebook`, target, normalized language, title, content, `contentLength`, timestamp, `expiresAt = timestamp + 10 min`, `ackRequested: true`); the queue holds the same object; a 100,001-char cell fails explicitly with no queue write and no broadcast. |
| S5-18 | Immediately after send the status is `Sending …` and never `Delivered`; an ack for that id gives `Delivered to NOTEPAD`; a send with no ack gives `Queued for NOTEPAD (not yet acknowledged)` after 3 s and stays queued. |
| S5-19 | One injected v2 message with two notebook tabs open inserts exactly one cell in the persisted workspace, one processed record, one ack, and an empty queue; focus replay in both tabs inserts nothing; a two-tab replay of the processed id with its queue entry restored neither inserts nor acks again. |
| S5-20 | In recovery mode the item stays queued, unacked and unprocessed with no insert; resolving recovery through the real palette action and focusing retries and delivers exactly once. |
| S5-21 | A queued message delivers on boot; the same id replayed after a restart is deduped/removed without a second insert or ack; an expired item is dropped on read; a fresh processed record blocks delivery and a record past the 7-day TTL no longer does; a foreign-target expired entry is pruned while a fresh one survives; malformed notebook entries are dropped once and logged; an inbound oversized item is removed/logged and never inserted. |
| S5-22 | A v1-shaped message is normalized, delivered once and acked; a v2 outbound message is accepted by the pinned v1 receiver handler shape (one insertion, fields preserved) and the ack is ignored by the v1 `targetApp` guard; the channel and queue key are unchanged. |

### 4.6 Evidence (P4-D)

| Check | Result |
| --- | --- |
| P4-D matrix, Chromium + Firefox, file + http | **24/24 passed** (12 Chromium, 12 Firefox; 12 file, 12 http) |
| Negative control, byte-exact P4-C app | **24/24 failed** (all six rows on all four combinations; the strongest control in Phase 4) |
| P1 import + persistence regression | **232/232 passed** (the full matrix re-ran them on the final build) |
| P2-A regression | **82/82 passed** (ditto) |
| P2-B isolation regression | **66/66 passed** (ditto) |
| P3-F static guards | **6/6 passed** (ditto) |
| P4-A regression | **36/36 passed** (ditto) |
| P4-B regression | **28/28 passed** (ditto) |
| P4-C regression | **16/16 passed** (ditto) |
| Stability (`--repeat-each=5`, P4-D) | **120/120 passed** at `--workers=4` |
| Full committed matrix | **624/624 passed** at `--workers=4` on the clean rerun (a first attempt was 603/624 with 21 Firefox font-CDN CORS console errors; no assertion executed) |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **624 tests in 16 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 195,044 chars; spec/probe parse OK; diff check clean) |

### 4.7 Residuals and limits (P4-D)

- The claim/settle single-winner protocol is best-effort over localStorage (no atomic CAS); the
  durable processed set makes duplicates extremely unlikely but cannot be a distributed guarantee.
  Scope is one origin/browser profile.
- A v1 peer is a valid receiver but cannot ack; its deliveries are intentionally shown as queued.
- Inbound messages over the size limit are dropped (logged) rather than delivered.
- The ack status is only as truthful as the same-origin peer that sends it.
- The real v1↔v2 browser probe result is recorded in the protocol document addendum (see §4.8).

### 4.8 Cross-studio live probe

`tests/tools/bus-peer-probe.mjs` serves the notebook app and a pinned peer app from one loopback
origin, sends one notebook cell, and asserts exactly one document plus the unacknowledged sender
status. Probe on the P4-D candidate with the pinned Notepad Studio file (blob `5c30b632…`): 3 tabs
before → 4 after, content `console.log("BUS-PROBE");` exact, focus replay stayed 4, shared queue
`[]`, sender `Queued for NOTEPAD (not yet acknowledged)`, probe exit 0. Recorded in the protocol
document Addendum A.

### 4.9 QA remediation (QA-P4D-01..06)

Independent QA (`docs/audit/Notebook_Studio_Phase4D_QAQC.md`, `806bf32`) returned **PASS WITH
FINDINGS**.

- **QA-P4D-01 (Medium, duplicate ack) — CLOSED:** the losing tab's scheduled confirm reached the
  `processed` branch and re-acked after the winner. `confirmBusDelivery` now never acks in that
  branch (the winner already did); a durable replay is re-acked only by the early processed path when
  a queue entry still exists (historical; superseded by §4.10, which removes the replay ack
  entirely). Insertion was already at most once. S5-19 stress **80/80**; stability
  **120/120**.
- **QA-P4D-02 (Low, real ack shape) — CLOSED:** S5-22 asserts the app's actual ack keys
  (`id,receiverApp,schemaVersion,timestamp,type`, no `targetApp`) and feeds that ack to the v1 guard,
  which ignores it.
- **QA-P4D-03 (Low, read-time pruning) — CLOSED:** S5-21 seeds an expired and a fresh foreign-target
  entry; only the expired one is pruned on read (the app never handles the foreign target), which
  distinguishes read-time pruning from the receive-time expiry check.
- **QA-P4D-04 (Informational, docs) — CLOSED:** the protocol §2.1 notebook excerpt is labeled
  condensed, and handoff Addendum E (also protocol Addendum B) documents the `claims` bucket.
- **QA-P4D-05 (Informational, font noise) — NOTED:** Firefox `fonts.gstatic.com` CORS errors can fail
  otherwise-green rows through `trackErrors`; clean reruns are recorded, and no timeout is counted as
  a pass.
- **QA-P4D-06 (Informational, coverage) — CLOSED:** S5-17 adds the `text → markdown` normalization and
  the 10-item cap; S5-21 adds inbound-oversize rejection (removed, logged, no insert).

Post-remediation evidence (final identity above): S5-19 stress **80/80**; matrix **24/24**; control
**24/24 failed**; stability **120/120**; full matrix **624/624** on the clean rerun; rollback **2/2**;
`--list` **624 in 16 files**; inline **195,044**; spec/probe parse and `git diff --check` clean.

### 4.10 Auditor remediation (AUD-P4D-01/02)

The independent auditor (`docs/audit/Notebook_Studio_Phase4D_Auditor_Decision.md`, `583249a`)
returned **P4-D PASS** with two findings.

- **AUD-P4D-01 (Low, replay-edge duplicate ack) — CLOSED:** two tabs replaying an already-processed
  id while its queue entry existed could both ack. The early processed path now removes the stale
  entry and never acks; the winner's delivery ack is the only ack. S5-19 restores the processed id's
  queue entry and focuses both tabs, asserting no insert and still exactly one ack; the Chromium
  stress is **80/80**. If the winner crashed before acking, the sender truthfully stays queued.
- **AUD-P4D-02 (Informational, malformed queued entries) — CLOSED:** `checkPendingTransfers` drops
  malformed notebook-target entries once (one log entry, queue rewrite) so a focus replay cannot log
  them again; a following valid entry still delivers. S5-21 covers a missing id and a non-string
  content.

Post-remediation evidence: S5-19 matrix 4/4 and Chromium stress **80/80** (both origins, repeat 40);
P4-D matrix **24/24**; control **24/24 failed**; stability **120/120**; full matrix **624/624** at
`--workers=4`; rollback **2/2**; `--list` **624 in 16 files**; inline **195,659**; spec parse and
`git diff --check` clean. Final app identity above (`69a5cfc4…`).

## 5. Batch P4-E — failure UX and export reopen safety (N17, N12)

Status: **P4-E implemented; independent QA/QC and auditor decision pending.** Baseline: P4-D final
app blob `69a5cfc4…` (commits `281f2aa` / auditor amendment `0bfb367`). Gate G4 remains undeclared.

### 5.1 Scope

Plan §7 bullet 4 (second half: snapshot-safe reopen evidence) and bullet 8 (accurate failure UX for
clipboard/download/pickers/incompatible formats). Rows S5-23…S5-27 per handoff §9, plus the
exported-HTML reopen evidence. No P4-F behavior is claimed.

### 5.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| `downloadFile` | Returns `{ ok, error }`; validates string inputs; wraps Blob/URL/anchor/click in try/catch/finally; revokes the object URL only after the click attempt; never shows a toast. Browser-level download blocking remains undetectable (documented). |
| `reportDownloadOutcome` | One export contract: success toast only on `ok`, otherwise `Export failed: <reason>` plus one error-log entry. Used by HTML, Jupyter, JSON and Markdown exports. |
| Recovery downloads | Only toast success when the download succeeded; otherwise `Recovery backup failed: <reason>` with a log entry. |
| `deliverSaveSnapshot` | One fallback for every native-save failure branch: success clears the unsaved flag only when the captured snapshot is still current and toasts the saved message; failure shows `Save failed: <reason>`, logs, and keeps the flag. `downloadNotebookBackup` and the no-native save path use the same outcome check. |
| `copyTextToClipboard` | Detects `navigator.clipboard.writeText`, catches synchronous throws and rejections (no unhandled rejection), shows success only on resolve; used by per-cell Copy and the error-log Copy. |
| Open picker | A non-cancel `showOpenFilePicker` failure is logged before the hidden-input fallback; cancel stays silent. |

Exports and formats are unchanged otherwise; no storage key/schema, P3 lifecycle, Studio Bus or
renderer change. No output is persisted.

### 5.3 Behavior notes

- Success is never claimed without a confirmed outcome. A blocked browser download that silently
  does nothing is not observable and is documented as a limit; a forced throw proves the error path.
- Clipboard: a denied write, an absent API, or success are distinct honest states; the editor/error
  text passed to `writeText` is exact.
- Picker cancel (open or save) is silent: no download, no toast, no state change. A non-cancel save
  error falls back to a download with an honest result; a non-cancel open error falls back to the
  hidden input. A read/parse error shows the explicit reason and mutates nothing.
- A native-save write failure falls back to a download; if that download also fails, the save
  reports `Save failed: …` and the unsaved-to-file flag stays set.
- HTML export remains script-free: source/title/language are escaped, HTML/CSS previews are replaced
  by notes, Markdown output is sanitized, and plots only accept validated `data:image/png;base64`.
  S5-23c reopens the exported file in a real browser and proves hostile content stays text.

### 5.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P4-E (P4-D final) | `69a5cfc4e5e90b14a899f91672e008809096cb66` | `C34CC2F85683D577AE3C91BB7BA6E8E0C51B70BA5B4B4B9875375E8619565F31` | 238,857 | 5,958 | 5,959 |
| P4-E candidate | `d08abd8aae0f8e5b6bfd589a96584fd4a47ef753` | `54619A66684AFF59994EA5EB31FF30D0B302B4CBE51FB4234DA11E71BF508426` | 241,879 | 6,047 | 6,048 |
| P4-E final (QA remediation) | `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` | 241,891 | 6,047 | 6,048 |

Negative-control app: the byte-exact P4-D file extracted from blob `69a5cfc4…` to
`%TEMP%\opencode\notebook-studio-pre-p4e.html` (`git hash-object --no-filters` verified).

### 5.5 Tests added (`tests/phase4-e-failure-ux.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, `trackErrors(...).expectNone()`, no
`.skip`/`.only`, no fixed sleeps. Download, clipboard and picker doubles are labeled test-side API
boundaries. Ten tests map to the five rows (plus sub-cases and the reopen evidence).

| Row | Assertion |
| --- | --- |
| S5-23 | A forced `URL.createObjectURL` throw makes all four exports report `Export failed: forced-object-url`, with one log entry each, no success toast and no anchor click. |
| S5-23b | On success, the object URL order is create → click → revoke, with exactly one of each and `Exported JSON`. |
| S5-23c | The exported HTML reopens from a temp `file://` path: title correct, zero scripts/iframes, `window.__pwned` unset, hostile `</pre><script>` and `onerror` text visible as text, and the HTML-preview note present. |
| S5-24a | A denied clipboard write reports `Copy failed: denied`, records the text, and leaves no unhandled rejection (no page error). |
| S5-24b | An absent clipboard API reports `Clipboard is unavailable in this browser` and logs once. |
| S5-24c | A deferred clipboard gets the exact cell text and the error-log message; success is never shown before the write resolves (QA-P4E-01), and then toasts on resolve. |
| S5-25 | Open and Save-As cancel are silent: no chooser fallback, no download, no toast change, no log entry, no state change. |
| S5-25b | A non-cancel open error logs and falls back to the hidden input; a non-cancel save error falls back to a download; a parse error is explicit with one log entry and no mutation. |
| S5-26 | A native write failure falls back to a downloaded snapshot; a write failure plus a download failure shows `Save failed: forced-object-url` and keeps the unsaved flag in storage **and in memory** (a later save attempt still persists it; QA-P4E-02). |
| S5-27 | nbformat 3, `formatVersion: 2`, wrong format, NUL/binary, >5 MB and a source-less cell each give one explicit error, one log entry, and no tab/cell change. |

### 5.6 Evidence (P4-E)

| Check | Result |
| --- | --- |
| P4-E matrix, Chromium + Firefox, file + http | **40/40 passed** (20 Chromium, 20 Firefox; 20 file, 20 http) |
| Negative control, byte-exact P4-D app | **20 failed / 20 passed** — S5-23, S5-24a, S5-24b, S5-25b and S5-26 fail on all four combinations; S5-23b/S5-23c/S5-24c/S5-25/S5-27 are documented pre-green locks (the old download order, escaping, success copy, picker cancel and explicit format errors already worked) |
| P1/P2/P3/P4-A..D regressions | Re-run by the full matrix on the final build |
| Stability (`--repeat-each=5`, P4-E) | **200/200 passed** at `--workers=4` |
| Full committed matrix | **664/664 passed** at `--workers=4` on the clean rerun (a first attempt was 656/664 with eight Firefox 60 s CodeMirror boot timeouts; no assertion executed) |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **664 tests in 17 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 198,685 chars; spec parse OK; diff check clean) |

### 5.7 Residuals and limits (P4-E)

- Browser-level download blocking (a download that is silently denied) cannot be detected; only a
  thrown URL/anchor operation is. Documented.
- The clipboard doubles exercise the app's contract; real Firefox permission prompts are outside the
  matrix.
- The HTML reopen uses a temp file on `file://`; remote hosting is the same static, script-free
  document.
- The P4-D control's five passing rows are locks, not weakened assertions; the five failing rows are
  the non-vacuous discriminators.

### 5.8 QA remediation (QA-P4E-01..03)

Independent QA (`docs/audit/Notebook_Studio_Phase4E_QAQC.md`, `9dfd0fe`) returned **PASS WITH
FINDINGS**.

- **QA-P4E-01 (Low, test depth) — CLOSED:** a clipboard mutant that shows success before the write
  resolves survived because S5-24c used an already-resolved promise. The test now installs a
  **deferred** write, asserts the toast is unchanged before resolution, then resolves and asserts the
  exact text plus the success toast, for both the per-cell and error-log copy. The early-success
  mutant now fails S5-24c 4/4.
- **QA-P4E-02 (Low, in-memory flag) — CLOSED:** S5-26 checked only persisted storage, so a mutant that
  cleared only the in-memory set survived. The test now performs a second save attempt after the
  double failure; the flag must still be persisted, which only holds if the in-memory set was not
  cleared. The in-memory-clear mutant now fails 4/4.
- **QA-P4E-03 (Informational, label escaping) — CLOSED:** the HTML export now escapes the language
  label (`escapeHtml(cell.language.toUpperCase())`); the P4-F guard asserts the escape. No reachable
  language was unsafe before, so this is defense in depth.

Post-remediation evidence (final identity above, `f14f598a…`): P4-E matrix **40/40**; control
**20 failed / 20 passed** (unchanged classification); stability **200/200**; spec parse and
`git diff --check` clean. The full 670-test package is re-run in §6.

### 5.9 Auditor findings (AUD-P4E-01/02) — informational

The independent auditor (`docs/audit/Notebook_Studio_Phase4E_Auditor_Decision.md`, `fea7359`) returned
**P4-E PASS** with two informational findings; no behavior change is claimed for either.

- **AUD-P4E-01 (native save + browser-persist failure) — NOTED:** a successful disk write whose
  subsequent `saveState()` fails still ends with `Saved directly to disk: …`; the disk write is
  truthful, and the browser-persist failure is logged (it may be overwritten by the success toast).
  This is not a false file-save success. The fallback/download path already surfaces its own persist
  failure honestly.
- **AUD-P4E-02 (throw-branch coverage) — NOTED:** S5-23 forces the `URL.createObjectURL` throw; the
  anchor-click/body-append throw branches and a synchronous clipboard throw are handled in code but
  not directly pinned. The forced-create path plus the clipboard rejection path exercise the same
  contract; this is coverage depth, not a defect.

## 6. Batch P4-F — static guards, documentation and final package (all Phase 4)

Status: **P4-F approved (PASS); Gate G4 DECLARED by the independent auditor** in
`docs/audit/Notebook_Studio_Phase4F_Auditor_Decision.md` (`3527595`). The shipped app is unchanged
from the P4-E final (blob `f14f598a…`); P4-F adds tests and documentation only. The coder does not
declare G4; the auditor did.

### 6.1 Scope

Plan §7 (all bullets), handoff §10 and §13: freeze the Phase 4 invariants in source/document guards,
document the Phase 4 boundaries and limits, re-run the complete package, and hand the Gate G4 decision
to the independent auditor. Rows S5-28…S5-30.

### 6.2 Change register

| Area | Change |
| --- | --- |
| `tests/phase4-f-static-guards.spec.js` | S5-28 source markers; S5-29 live app identity + protocol pins + trust-model §6 + unchanged plan + conditional Gate G4 status; S5-30 spec hygiene and row coverage. Origin-independent, no app open. |
| `docs/security/Notebook_Studio_Trust_Model.md` | New §6 (Phase 4 document format, Jupyter limits, Markdown exactness/lossiness, Studio Bus v2 scope/ack/dedupe, failure-UX limits, non-guarantees). |
| Record / cycle log | This section and one batch entry. |

**No application change**: the app remains blob `f14f598a…` (P4-E QA remediation). No storage key,
schema, renderer, export content or bus behavior changed in P4-F.

### 6.3 Rows

| Row | Assertion |
| --- | --- |
| S5-28 | The source contains the document-format constants/builder/validation, adaptive fence helpers, Jupyter 4.4 builder/importer/limits, the bus v2 constants/claim/ack/replay rules, the download/clipboard/save contracts, the documented storage keys, exactly one new key, one `new BroadcastChannel`, the v1-safe ack (no `targetApp`), and no app test hooks/skips. |
| S5-29 | The record contains the computed live app blob/SHA-256/bytes/CRLF/lines, §6 and every S5 row; the protocol document pins both peers (commits, blobs, SHA-256) and the additive-v2 rule; the trust model has the Phase 4 section and markers; the plan's SHA-256 is the frozen constant; Gate G4 is consistent with the presence/absence of the auditor decision (not declared before, declared after). |
| S5-30 | Every `tests/phase4-*.spec.js` is free of `.skip`, `.only`, `test.fixme` and `waitForTimeout`; every row S5-01…S5-30 is exercised. The guard scans itself with dynamically built literals. |

### 6.4 Final package identity

| | Blob (git) | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Shipped app (P4-E final, unchanged in P4-F) | `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` | 241,891 | 6,047 | 6,048 |
| Plan (frozen; git blob + LF form) | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` | `0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74` (LF) | 35,867 (LF) | — | — |

Pinned peers: Markdown Studio `92b635c2aa6499687e573b5f67ba7809d3d10007` (blob
`567402aac4d087dd1695309fd2a561c8d033de9d`), Notepad Studio
`690cfc8e8e032fe78044da5fcdbe961baffde3c4` (blob `5c30b6328d46e3fad07f3e67b6a10c8c61c29d66`),
with SHA-256 values in the protocol document.

### 6.5 Evidence (P4-F final package)

| Check | Result |
| --- | --- |
| Static guards (S5-28…30), Chromium + Firefox | **6/6 passed** (3 tests × 2 browsers) |
| Full committed matrix | **670/670 passed** at `--workers=4` |
| Stability (`--repeat-each=5`, P4-F) | **30/30 passed** |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **670 tests in 18 files** |
| Inline syntax / spec parse / `git diff --check` | OK (inline script 198,697 chars) |

Post-declaration alignment evidence (app unchanged): static guards **6/6** on the declared path;
full matrix **670/670** at `--workers=4` on the clean rerun (a first attempt was 662/670 with eight
Firefox 60 s CodeMirror boot timeouts; no assertion executed); stability **30/30**; rollback **2/2**;
`--list` **670 in 18 files**; inline **198,697**; spec parse and diff check clean.

### 6.6 Gate G4 map

| Gate G4 clause | Evidence |
| --- | --- |
| Format fixture round trips preserve all documented fields | S5-02 (JSON/`.nb` exact), S5-11 (Jupyter source/language/id/executionCount/text-PNG), S5-16 (Markdown code text), S5-09 (metadata) |
| Jupyter validation passes with documented polyglot limitations | S5-07 (vendored schema + negative fixtures), S5-09/S5-11 (no false Python equivalence; supported outputs only) |
| Cross-studio messages delivered at most once per receiver across focus/broadcast/restart | S5-19 (two tabs/focus/replay), S5-20 (ack/queue/retry), S5-21 (restart/expiry/TTL), S5-22 (v1/v2 compatibility), protocol Addendum A (live peer probe) |
| Fail/retry states accurate | S5-18 (no false delivered), S5-20 (retry), S5-23…S5-27 (download/clipboard/picker/format) |
| Export fidelity and safe snapshots | S5-01/S5-05 (committed-only), S5-08 (outputs), S5-23c (HTML reopen) |
| No regressions / frozen single file | full 670 matrix, P1/P2/P3 suites, rollback, S5-28 static guards |

### 6.7 Residuals and limits

- Static guards prove the presence/structure of the frozen markers, not runtime behavior; the runtime
  rows S5-01…S5-27 cover behavior, and the guard is falsified by temporary copies during review.
- The Gate G4 check is conditional so it stays valid before and after the auditor's declaration; only
  the independent auditor declares G4.
- The plan is pinned by SHA-256: any edit fails S5-29.
- All earlier limits still apply: browser-level download blocking, best-effort same-origin bus claims,
  real OS pickers/CDNs, real Pyodide/matplotlib/sql.js, WebKit, and no output persistence.

### 6.8 Gate G4 status

Gate G4 status: DECLARED.

The independent auditor declared Gate G4 in
`docs/audit/Notebook_Studio_Phase4F_Auditor_Decision.md` (`3527595`) for the exact scope below; the
coder aligned this marker after the decision (AUD-P4F-03). S5-29 accepts it only because the decision
document also declares it.

**Declared scope:** Chromium + Firefox on `file://` and loopback HTTP; all committed rows S5-01…S5-30;
the 670-test final matrix and final static guards; the pre-batch controls; stability, rollback, the
pinned peer comparison and the live v1-peer probe.

**Carried limitations:** same-origin best-effort Studio Bus (no CAS/distributed guarantee); v1 peers
never ack and leave the sender `Queued…`; silently blocked browser downloads are undetectable; real OS
pickers/Pyodide/matplotlib/sql.js, WebKit and cross-browser profiles are out of scope; Markdown is
lossy and CRLF is normalized by the editor; Jupyter preserves text/PNG only with the import-side 2 MiB
cap; no output persistence; P4-C/P4-E informational residuals and the P4-F guard-depth notes remain.

### 6.9 QA remediation (QA-P4F-01..05)

Independent QA (`docs/audit/Notebook_Studio_Phase4F_QAQC.md`, `ef2457d`) returned **PASS WITH
FINDINGS**; no app defect was found.

- **QA-P4F-01 (Low, G4 guard) — CLOSED:** the record-wide phrase check let a partial §6.8
  “Gate G4: DECLARED” survive behind §6.1's “not declared” sentence. The guard now reads one explicit
  `Gate G4 status:` marker and rejects a line-start coder-side `Gate G4: DECLARED` status claim until
  the auditor decision document declares it. QA-P4F-06 also fixed the decision read so
  `Gate G4: NOT DECLARED` is never treated as affirmative.
- **QA-P4F-02 (Low, identity/plan pinning) — CLOSED:** the app identity is now asserted inside the
  §6.4 table (not record-wide), and the plan is pinned by its line-ending-independent git blob
  `9941b6ba…` and LF SHA-256 `0ADF8954…`, so both CRLF and LF checkouts pass.
- **QA-P4F-03 (Informational, plot cap wording) — CLOSED:** the trust model now says the decoded
  2 MiB PNG cap is enforced on import; export validates the data-URL shape.
- **QA-P4F-04 (Informational, v1 peer wording) — CLOSED:** the trust model and record state that a
  non-acking v1 peer consumes the shared queue entry while the sender still reports `Queued…`.
- **QA-P4F-05 (Informational, row-summary precision) — CLOSED/NOTED:** S5-28 now asserts the exact
  `gemini_studio_*` key set and the picker markers; S5-29 pins both peer SHA-256 values. Row coverage
  in S5-30 remains a textual presence check by design (the runtime rows carry behavior).

Post-remediation evidence (app unchanged, blob `f14f598a…`): static guards **6/6**; the three QA
survivors (corrupt only the §6.4 identity, add a line-start coder-side `Gate G4: DECLARED`, corrupt a
peer SHA-256) each fail S5-29; full matrix **670/670** at `--workers=4`; stability **30/30**; rollback
**2/2**; `--list` **670 in 18 files**; inline **198,697**; `git diff --check` clean.
