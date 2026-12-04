# Notebook Studio — Phase 4 handoff (import/export and cross-studio compatibility)

Status: **binding specification for Phase 4 / Gate G4.** Written December 3, 2026 on `wp/phase1`
after Phase 3 closed and was pushed. Phase 3 is complete: independent auditor decision `7399ffe`
declared **Gate G3** for the committed Chromium + Firefox (`file://` + loopback HTTP) matrix on app
blob `511778be5308db66320b0b2dc98784a6daf71412`; documentation alignment `b2883f5` is the Phase 4
baseline.

Governing plan: `notebook_studio_remediation_plan.md` §7 (Phase 4) and Gate G4, §2 findings N05,
N08, N09, N10, N12, N13, N17. This handoff does not modify the plan, the rollback fixture, any QA or
audit report, or any earlier phase record. Later batches append dated addenda here; rows are never
renumbered.

## 1. Scope, non-negotiables and definitions

Phase 4 covers: a versioned `.nb` document format, exact and loss-aware export fidelity across JSON,
Markdown, HTML and Jupyter, real Jupyter schema validation with explicit polyglot limits, adaptive
Markdown fences, snapshot-safe exports, a versioned Studio Bus contract with at-most-once delivery,
a pinned cross-studio protocol comparison, and accurate failure UX for clipboard/download/pickers/
incompatible formats.

Non-negotiables (carried from Phases 1–3):

- One self-contained `scripts/notebook-studio.html`; **no new runtime dependency, CDN, framework or
  build step**. Test-only fixtures/helpers are allowed and stay outside the shipped file.
- Storage keys `np_notebook_state`, `np_notebook_state_recovery`, `np_theme`, `np_layout_width`,
  `gemini_studio_transfer_queue_v1`, and channel `gemini_studio_bus` keep their names and semantics.
  The workspace payload `schemaVersion` stays `1`. Phase 4 adds **one** documented key,
  `gemini_studio_bus_state_v2` (§5.4), written lazily only by the v2 bus path.
- The Studio Bus channel name and queue key stay unchanged so the released Markdown Studio and
  Notepad Studio peers keep interoperating (§11). v2 is an additive superset of v1.
- Output state stays transient: exports read only the last **committed** `outputModel`; nothing new
  is persisted, and no output is restored on reload.
- No new `window.__nb*` test hooks anywhere in the app. Tests instrument the page only through
  labeled API-boundary fixtures (CDN globals, pickers, clipboard, BroadcastChannel peers).
- Never weaken, skip, delete or relax a test; blocked is not passed; timeouts and environment noise
  are never counted as passes.

Definitions used below:

- **Document format**: the exported `.nb`/`.json` file schema in §3.1 (distinct from the workspace
  storage envelope).
- **Legacy document**: a JSON document with a `cells` array and no `format`/`formatVersion`.
- **Committed state**: `cell.content` after `syncActiveEditorsToModel()`, and `cell.outputModel`
  after `commitRun`; a pending run's stream is not committed state.
- **Receiver**: the Notebook Studio app for one origin (all its tabs share one workspace); "at most
  once" means one inserted cell per message id per origin.

## 2. Source-confirmed current state (gap register)

| Finding | Current source behavior (confirmed in `scripts/notebook-studio.html`) | Phase 4 target |
| --- | --- | --- |
| N05 | Every export handler calls `syncActiveEditorsToModel()` before serializing, so live text is included; but there is no export-time consistency rule for a running cell, and no test covers a mid-run export | committed-only snapshot; export never includes uncommitted stream text; storage untouched |
| N08 | `parseNotebookDocument` / `normalizeNotebookRaw` / `normalizeCellRaw` validate and repair imports; `.nb`/`.json` accept any object with a `cells` array; duplicate cell ids regenerate; no document format/version exists | versioned `.nb` format v1 with explicit accept/reject rules and exact JSON round trip |
| N09 | `exportIpynb` writes `outputs: []` on every cell (including markdown cells, which the nbformat schema forbids), always sets `language_info.name = 'python'`, `nbformat_minor: 2`; import defaults every code cell to Python and ignores notebook language metadata and outputs | schema-valid nbformat 4.4; text/PNG outputs preserved; per-cell language metadata; explicit polyglot declaration; language-aware import; documented limits |
| N10 | `sendToStudio` queues a 10-item array, broadcasts, then toasts "Sent" unconditionally; `handleIncomingTransfer` removes the queue item on receipt, inserts a cell, and toasts; no `schemaVersion`, ack, dedupe, expiry, size limit or durable processed set; a duplicate broadcast or focus replay inserts duplicate cells | versioned message, size limit, ack-gated status, durable at-most-once claim/dedupe, queue expiry, truthful retry/failure states |
| N12 | `exportHtml` escapes source and marks HTML/CSS previews omitted; markdown output is sanitized; plots are embedded data URLs; there is no reopen-in-browser security test and `exportOutputBlockHtml` returns unknown blocks as empty | script-free, escaped export; reopened in a real browser; hostile content fixture cannot execute |
| N13 | Markdown export uses a fixed 3-backtick fence built with `String.fromCharCode(96,96,96)` and does not adapt to embedded backticks; `.md` import remains "one markdown cell" | fence length `max(3, longest backtick run + 1)`; exact code-text extraction; documented Markdown lossiness |
| N17 | Per-cell Copy calls `navigator.clipboard.writeText(...).then(success)` with no `.catch` and no API check; `downloadFile` always succeeds functionally and callers toast success unconditionally; native save/open fallbacks are partially honest but fallback-download failure is not surfaced | explicit unavailable/denied/cancel/failed states; success toast only on confirmed outcome; incompatible-format errors with no partial import |

## 3. Locked contract decisions

### 3.1 `.nb` / JSON document format v1

Export shape (key order is fixed; 2-space indent; no transient fields):

```json
{
  "format": "notebook-studio",
  "formatVersion": 1,
  "id": "<notebook id>",
  "name": "<notebook name>",
  "cells": [
    {
      "id": "<cell id>",
      "type": "code" | "markdown",
      "language": "python" | "javascript" | "html" | "css" | "json" | "yaml" | "markdown" | "sql",
      "content": "<string>",
      "executionCount": 0 | null
    }
  ]
}
```

- `persistedNotebookJson` (native save and `.nb` fallback) and `exportJson` both emit this shape, so
  `.nb` and `.json` are the same document format.
- Import rules for `.nb`/`.json`:
  - No `format` and no `formatVersion`: legacy document, accepted as v1-equivalent (with a repair
    note only if cells are dropped).
  - `format === 'notebook-studio'` and `formatVersion === 1`: accepted.
  - `format` present and not `'notebook-studio'`: explicit error `Unsupported notebook format: …`.
  - `formatVersion` present and not the integer `1`: explicit error
    `Unsupported notebook formatVersion: …` (strings, floats, `0`, `2` all rejected).
  - Missing/non-array `cells`, non-object root, unreadable cells: existing explicit errors.
  - Unknown top-level fields are ignored (forward compatible); exports write only the documented
    fields.
  - Notebook `id` is preserved when it is a non-empty string and does not collide with an already
    open notebook; on collision the import regenerates the notebook id and records a repair. Cell
    ids preserve the existing unique/regenerate rule.
- Exact JSON round trip: export → import into a fresh context (no id collision) → export produces
  identical `id`, `name` and `cells` (field order included) for the documented fields.
- Workspace-shaped `{ activeId, notebooks: [...] }` import behavior is unchanged (tabs, dropped
  invalid entries reported).

### 3.2 Jupyter nbformat 4.4 mapping

Export emits `nbformat: 4`, `nbformat_minor: 4` and validates against the vendored official
nbformat 4.4 JSON schema.

- Markdown cells: `{ cell_type: 'markdown', metadata, source }` — **no** `outputs` and **no**
  `execution_count` (the current export is schema-invalid here).
- Code cells: `{ cell_type: 'code', metadata, source, execution_count, outputs }`.
- `source` is the existing split-on-newline array; content is otherwise exact.
- Cell metadata carries `metadata.notebook_studio = { language, cellId }` so our language and cell
  identity survive a round trip without Jupyter cell ids (minor 4 has none).
- Notebook metadata:
  - Single-language code notebooks: `language_info = { name: <jupyter kernel name>, version: ... }`
    and `kernelspec = { name, display_name, language }` for `python` (python3 / Python 3) or
    `javascript` (javascript / JavaScript).
  - Mixed-language (polyglot) notebooks: **omit** `language_info` and `kernelspec`; set
    `metadata.notebook_studio = { format: 'notebook-studio', formatVersion: 1, polyglot: true,
    languages: [...] }`. This is the explicit declaration that Python equivalence is not claimed.
  - No code cells: treat as markdown-only; omit `language_info`/`kernelspec`.
- Outputs map from the committed `outputModel` only:
  - consecutive `stdout`/`stderr` lines → one `stream` each (`name`, `text` joined with `\n` plus a
    trailing `\n`);
  - `return`, `formatted`, `markdown`-output and error text → `execute_result`/`display_data` with
    `data: { 'text/plain': <text> }` (markdown output is flattened to its source text; tables are
    flattened to tab-separated plain text; documented);
  - `plot` (`data:image/png;base64,…`) → `display_data` with `data: { 'image/png': <base64> }`;
  - `html`/`css` preview blocks → `display_data` `text/plain` note
    `HTML/CSS preview omitted from .ipynb export (not portable)`; raw preview HTML/CSS is never
    emitted.
- Import:
  - `code` language precedence: `metadata.notebook_studio.language` → notebook
    `metadata.language_info.name` → `metadata.kernelspec.language` → `python` (with a repair note
    for an unknown value); `markdown` → markdown; `raw` → markdown with a repair note; other cell
    types rejected atomically.
  - `metadata.notebook_studio.cellId` is preserved when it is a valid unique id; otherwise a new id
    is generated.
  - `execution_count` finite ≥ 0 is kept (existing rule); `maxExec` still raises the counter.
  - Supported outputs imported into the transient `outputModel`: `stream` (stdout/stderr lines),
    `text/plain` (a `formatted` block), `image/png` (strict base64, ≤ 2 MiB decoded, `plot`).
    `text/html`, `text/markdown`, `application/javascript`, unknown MIME types, `error` outputs and
    `display_data` without a supported MIME are ignored with one repair note; nothing is executed.
  - `.ipynb` documents with `nbformat !== 4`, non-integer `nbformat`, or `cells` non-array are
    rejected atomically with an explicit error (nbformat 3 is incompatible).
- Round trip: export → import → export validates and preserves source, language, cell ids,
  execution counts and supported text/PNG output values. Block-type normalization is idempotent
  after the first import (a `return` line becomes a `formatted` block, then stays `text/plain`).

### 3.3 Markdown export

- Header: `# <name>\n\n`.
- Markdown cell: the source verbatim, then exactly `\n\n`.
- Code cell: a fence of `max(3, longestRunOfBackticks(content) + 1)` backticks, an info string
  normalized to `[A-Za-z0-9_+.-]+` (empty/unknown → `text`), `\n`, the content verbatim, `\n`, the
  same fence, `\n\n`.
- Exactness: a test parser removes exactly the structural newline after the info string and the one
  before the closing fence; the extracted text must equal `cell.content` byte-for-byte, including
  embedded backtick runs, trailing newlines, CRLF and Unicode. Markdown cell text must appear
  verbatim.
- `.md` import behavior is unchanged (any other text becomes one markdown cell). Markdown is
  therefore a **documented lossy interchange format**: fences preserve code text and language, not
  notebook/cell identity or metadata. Gate G4's Markdown requirement is exact code-text and
  markdown-source preservation, not a Markdown→notebook cell reconstruction.

### 3.4 Studio Bus v2

Wire message (same channel `gemini_studio_bus`, same queue key):

```json
{
  "schemaVersion": 2,
  "id": "<unique>",
  "senderApp": "notebook" | "markdown" | "notepad",
  "targetApp": "<receiver>",
  "title": "<string>",
  "language": "<normalized canonical or text→markdown>",
  "content": "<string>",
  "contentLength": 1234,
  "timestamp": 1700000000000,
  "expiresAt": 1700000600000,
  "ackRequested": true
}
```

- Constants: `BUS_SCHEMA_VERSION = 2`, `BUS_MAX_CONTENT_CHARS = 100000`,
  `BUS_MESSAGE_TTL_MS = 600000` (10 min undelivered), `BUS_PROCESSED_TTL_MS = 604800000` (7 days),
  `BUS_ACK_TIMEOUT_MS = 3000`, `BUS_CLAIM_SETTLE_MS = 60`.
- Language normalization: `md|markdown→markdown`, `py|python3→python`, `js|node|nodejs→javascript`,
  `yml→yaml`, `html|css|json|sql` pass, `text`/missing/unknown → `markdown` for transfers (a plain
  prose snippet must not be mislabelled Python). Import normalization keeps its existing default
  (`python`).
- Outbound: validate target/title/content/length before any write; over-limit or invalid input →
  explicit error, no queue write, no broadcast. The queue keeps its 10-item cap; expired items are
  pruned on read/write.
- Delivery: on receipt (broadcast, focus replay, restart), a tab writes a claim for the message id
  into `gemini_studio_bus_state_v2`, waits `BUS_CLAIM_SETTLE_MS`, re-reads the claim, and only the
  confirmed owner inserts the cell once, marks the id processed (TTL-pruned), removes the queue
  entry and posts an ack. A failed insert does not mark/ack/remove (retryable). Ack messages carry
  `{ schemaVersion: 2, type: 'ack', id, receiverApp, timestamp }` and are never treated as transfers.
- Sender status: `Sending …` → `Delivered to <target>` only after ack (broadcast ack or the durable
  ack record). Without an ack, after `BUS_ACK_TIMEOUT_MS` show `Queued for <target> (not yet
  acknowledged)`; never claim delivery from a local queue write. A v1 peer that does not ack is a
  valid receiver but its delivery stays unconfirmed.
- Legacy v1: messages without `schemaVersion` are accepted, normalized to v2 fields, and deduped by
  their id; v1 receivers ignore the extra v2 fields and still deliver (verified against the actual
  peer code in §11). Same-origin semantics are explicit: one channel + two localStorage keys per
  origin; `file://` and HTTP origins do not share, and cross-browser profiles are out of scope.
- `gemini_studio_bus_state_v2` stores `{ processed: { id: { at, by } }, acks: { id: { at, by } } }`
  and is the only new storage key. It is written lazily (first transfer), never on boot.
- The claim is a best-effort single-winner protocol over localStorage, guaranteed only within one
  origin/browser profile (the documented scope); it is not a cross-origin or distributed guarantee.

### 3.5 Failure UX

- `downloadFile` validates inputs, wraps URL/anchor operations, returns `{ ok, error }`, and never
  shows success itself. Callers toast success only when `ok`; otherwise
  `Export failed: <reason>` (and log it). Browser-level download blocking is not detectable and is
  documented as a limit; the test forces a throw to prove the error path.
- Clipboard: check `navigator.clipboard.writeText`; success toast only on resolve; rejection/absence
  → `Copy failed: …` / `Clipboard is unavailable in this browser`; always attach `.catch` (no
  unhandled rejection). Applies to per-cell Copy and the error-log Copy.
- Pickers: cancel (`AbortError` or empty selection) is silent with no state change; a permission/
  non-cancel save error falls back to download with an honest toast; a file-read or parse error
  shows the explicit parse error and mutates nothing. A fallback-download failure in the native-save
  path is surfaced and leaves the unsaved flag set.
- Incompatible formats: unsupported `.nb` `format`/`formatVersion`, nbformat ≠ 4, binary/NUL,
  oversize, unreadable cells → one clear error, one error-log entry, no partial import.

### 3.6 What does not change

Run generations/commit gate (P3-A), the Pyodide queue (P3-B), run-all policy (P3-C), teardown/
retention and Markdown visibility (P3-D), SQL scope/reset/cap and timeouts (P3-E), the P2-B runner
boundary, output rendering and the `.nb` autosave/recovery behavior. No output persistence, no
per-notebook Python/SQL isolation, no worker.

## 4. Batch plan

| Batch | Plan §7 bullets | Scope | Rows | Gate evidence |
| --- | --- | --- | --- | --- |
| **P4-A** | 1, 4 (first half) | `.nb` document format v1, JSON/`.nb` exact round trip, version-guarded import, committed-only export snapshot | S5-01…S5-06 | JSON round-trip fixture + pre-P4 control |
| **P4-B** | 1, 2 | nbformat 4.4 output, vendored-schema validation, text/PNG outputs, polyglot metadata, language-aware import | S5-07…S5-12 | validation fixture + round trip + hostile output |
| **P4-C** | 1, 3 | adaptive Markdown fences, verbatim source, exact code-text extraction | S5-13…S5-16 | fence fixture + exact-text round trip |
| **P4-D** | 5, 6, 7 | Studio Bus v2 (schema, ids, size, ack, dedupe, expiry), cross-studio compatibility, protocol comparison | S5-17…S5-22 | duplicate/focus/restart/expiry fixtures + pinned peer comparison |
| **P4-E** | 4 (second half), 8 | clipboard/download/picker failure states, incompatible-format errors, HTML reopen safety | S5-23…S5-27 | forced-failure fixtures + exported-file reopen |
| **P4-F** | all | static guards, protocol/identity docs, final evidence package | S5-28…S5-30 | source guards + final matrix |

Order is binding: A → B → C → D → E → F. B depends on A's document ids; D's protocol comparison
(§11) must be completed and recorded before P4-D code is accepted; E's download contract is used by
every export, so E may land last but must not be skipped for a green matrix.

## 5. Batch P4-A — `.nb` document format v1 and JSON exact round trips (N05, N08)

### 5.1 Design

- Add `NB_FORMAT = 'notebook-studio'` and `NB_FORMAT_VERSION = 1` constants next to the persistence
  code. `persistedNotebookJson` and `exportJson` build the §3.1 document through one helper
  (`buildNotebookDocument(nb)`) so both paths cannot drift.
- `normalizeNotebookRaw`/`parseNotebookDocument` validate `format`/`formatVersion` per §3.1 before
  cells are normalized; the validation happens before any workspace mutation.
- Imported notebook identity: `result.notebooks` may carry a preserved `id`; `applyImportedNotebooks`
  must dedupe against existing notebook ids (regenerate + repair note) before pushing.
- Export snapshot: keep `syncActiveEditorsToModel()` at the top of every handler. Exports read
  `cell.outputModel` (committed only) and `executionCount` (committed only); they never read the
  live output DOM, `__runState`, or pending stream text. No `saveState()` call is added to export.
- `.nb` and `.json` remain the same format; `downloadNotebookBackup`, `saveNotebookNativeOrFallback`
  (fallback snapshot) and `exportJson` all use `buildNotebookDocument`.

### 5.2 Rows (both browsers, `file://` + loopback HTTP, fresh contexts)

| Row | Scenario | Assertions |
| --- | --- | --- |
| S5-01 | Export JSON and `.nb` for a fixture | `format`, `formatVersion: 1`, `id`, `name`; each cell has exactly `id,type,language,content,executionCount` in that order; no `outputModel`/`lastExecutionTime`/`isEditingMd`/`__run*`; `.nb` and `.json` payloads are identical |
| S5-02 | JSON round trip into a fresh context | export → import via `#fileInput` → re-export; deep-equal `id`, `name`, `cells` (order/fields); executionCounts preserved; no repair notes |
| S5-03 | Legacy document without format/version; workspace-shaped state | legacy imports with identical cells and no format error; `{activeId,notebooks}` still imports tabs, drops invalid entries with a repair, activeId honored |
| S5-04 | Version/format guards and repairs | `formatVersion: 2`, `'1'`, `0`; `format: 'other'`; non-array `cells` → explicit error toast/log, notebook count unchanged; duplicate cell ids regenerate; `py`/`md` aliases map; unknown language → canonical `python` |
| S5-04b | Import the same document twice | both tabs exist, the second notebook id is regenerated (never merged/overwritten), and one collision-repair log entry is recorded |
| S5-04c | Import a workspace whose `activeId` points at a collision-repaired notebook | the repaired notebook stays active (activeId follows the regenerated id), not the last imported tab |
| S5-05 | Export snapshot consistency | edit without running → exported text is the edit in all four formats; start a slow run on a cell that already has a committed output → export JSON/HTML mid-run; exported content has only the committed output, no stream text, no `[*]`, and storage `np_notebook_state` is byte-identical before/after each export |
| S5-06 | Import limits | NUL byte, >5 MB, >5000 cells, invalid JSON → explicit errors, notebook count and active tab unchanged |

### 5.3 Evidence and definition of done

```text
npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2b-js-isolation.spec.js tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase3-determinism.spec.js tests/phase3-b-pyodide-queue.spec.js tests/phase3-c-run-all.spec.js tests/phase3-d-retention.spec.js tests/phase3-e-runtime-limits.spec.js tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list
npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
```

DoD: S5-01…S5-06 green on all four combinations; byte-exact pre-P4-A control (app blob
`511778be…`) classified with every failing row explained; P1/P2/P3 regressions green; full matrix
green at `--workers=4`; stability green or environment-only retries recorded; rollback 2/2; identity
recorded; implementation record appended; one cycle-log section; QA then auditor decide P4-A. Gate
G4 is not declared per batch.

## 6. Batch P4-B — Jupyter validation, outputs and polyglot metadata (N09, N12)

### 6.1 Design

- Vendor the official nbformat 4.4 JSON schema into `tests/fixtures/nbformat-4.4.schema.json` with
  its source URL and version pinned and its SHA-256 recorded in the implementation record. Validate
  exports offline. Prefer `ajv` **as a test-only devDependency** for real JSON-Schema validation; if
  installing it is blocked, add `tests/helpers/nbformat-validate.js` implementing the keywords the
  vendored schema uses (`$ref`, `type`, `required`, `properties`, `additionalProperties`, `items`,
  `enum`, `oneOf`, `anyOf`, `allOf`, `minItems`, `minimum`, `pattern`) and record the exact keyword
  coverage. In both cases the test must prove the validator rejects invalid fixtures (non-vacuous).
- Rewrite `exportIpynb` per §3.2: per-cell metadata, markdown cells without outputs/execution_count,
  `nbformat 4 / nbformat_minor 4`, outputs from the committed `outputModel`, honest
  `language_info`/`kernelspec` only for single-language code notebooks.
- Rewrite `parseIpynbCells` per §3.2: language precedence, cellId preservation, supported output
  import, atomic rejection, repair notes.
- Tests read the downloaded `.ipynb` bytes in memory (no temp file needed for validation/round trip)
  and use `#fileInput` for import.

### 6.2 Rows

| Row | Scenario | Assertions |
| --- | --- | --- |
| S5-07 | Mixed fixture export validated | vendored 4.4 schema validation passes with zero errors; negative fixtures (nbformat 3, missing `nbformat`, `cell_type: 'bogus'`, `outputs: {}`) fail; markdown cells have no outputs/execution_count |
| S5-08 | Output preservation | stdout/stderr streams exact; return/formatted/markdown → `text/plain` execute_result/display_data; table → TSV `text/plain`; plot → exact `image/png` base64; html/css preview → explicit text note; no data URL, `outputModel`, `lastExecutionTime` |
| S5-09 | Polyglot metadata | mixed notebook: no `language_info`/`kernelspec`, `metadata.notebook_studio.polyglot === true`, language list exact, each cell has `metadata.notebook_studio.language` and `cellId`; all-Python: python3 language_info/kernelspec; all-JS: javascript; markdown-only: omitted |
| S5-10 | Language-aware import | our export re-imports with exact per-cell languages; foreign `language_info.name`/`kernelspec.language` maps javascript/sql/markdown; unknown → python + repair; `raw` → markdown + repair; source string/array exact |
| S5-11 | Jupyter round trip | export → import → export; both validate; source, language, cell ids, execution counts and supported text/PNG output values preserved; second-generation export is stable |
| S5-12 | Hostile/unsupported outputs | `text/html` with `<script>`, `text/markdown`, `application/javascript`, invalid/oversized `image/png`, `error` outputs → ignored with one repair note; no script executes, no plot renders, no page error |

### 6.3 Evidence and definition of done

Same command set as §5.3 with `tests/phase4-b-jupyter.spec.js`, plus the validator negative-fixture
run and, if used, the `ajv` dependency note. DoD additionally requires: the vendored schema hash and
source pin recorded; the validator's non-vacuity proven; documented limits (text/PNG only, tables
flattened, markdown output flattened, no Jupyter cell id at minor 4, no Python equivalence for
polyglot) written in the record.

## 7. Batch P4-C — adaptive Markdown fences and exact text (N13)

### 7.1 Design

- Add `chooseMarkdownFence(content)` returning `` ` `` repeated `max(3, longestBacktickRun(content)+1)`
  and `normalizeFenceLanguage(language)` returning `[A-Za-z0-9_+.-]+` or `text`.
- `exportMarkdown` uses one `exportMarkdownDocument(nb)` helper so the header/fence rules are
  testable in isolation (the helper stays inside the app; tests exercise it through the real export
  button and a test-side extractor).
- Markdown cell sources are emitted verbatim (no escaping, no added fence).
- `.md` import behavior is unchanged.

### 7.2 Rows

| Row | Scenario | Assertions |
| --- | --- | --- |
| S5-13 | Embedded backticks | content with ``` and ```` runs gets a fence longer than the longest run (≥4/≥5); test extractor returns the exact content; a line exactly equal to a 5-backtick run also round-trips |
| S5-14 | Markdown source verbatim | markdown cell with trailing spaces/newlines, Unicode, `<div>`-looking text appears byte-exact; no fence or escaping added |
| S5-15 | Info string | canonical language appears; empty/unknown → `text`; info string contains no backtick/space/newline |
| S5-16 | Full exact-text fixture | multiple code cells (empty, no trailing newline, CRLF, leading/trailing backticks, Unicode) + markdown cells: extractor round-trips every code cell exactly and every markdown cell verbatim |

### 7.3 Evidence and definition of done

Same command set with `tests/phase4-c-markdown.spec.js`. DoD additionally requires the documented
Markdown lossiness statement (no cell identity/metadata reconstruction) in the record and trust
model.

## 8. Batch P4-D — Studio Bus v2 and at-most-once delivery (N10)

### 8.1 Design

- Keep `gemini_studio_bus`, `gemini_studio_transfer_queue_v1`, `STUDIO_APP = 'notebook'` and the
  10-item cap. Add `gemini_studio_bus_state_v2` (§3.4), written lazily.
- `sendToStudio` builds the v2 message, validates size/language/target, queues, broadcasts, and
  starts an ack watch. `settleSendStatus(id, status)` updates the toast/state; never a local
  "Delivered".
- `handleIncomingTransfer` rejects acks and non-matching targets, normalizes v1 messages, performs
  the claim/settle/dedupe sequence, inserts one cell, marks processed, removes the queue entry, and
  posts the ack. `checkPendingTransfers` filters expired items and applies the same path.
- The claim key is `gemini_studio_bus_state_v2`; the claim record is `{ id, by, at }` in a temporary
  field, confirmed after the settle and then folded into `processed`. `processed` and `acks` are
  pruned on every read/write by their TTLs.
- `handleIncomingTransfer` must sync live editors before the structural insert (existing behavior)
  and must not run when the app is in storage-recovery mode without a mutable notebook (existing
  guard: no active notebook → no insert, no ack, item stays queued).

### 8.2 Rows

| Row | Scenario | Assertions |
| --- | --- | --- |
| S5-17 | Outbound v2 shape and size limit | captured broadcast has `schemaVersion:2`, unique id, `senderApp:'notebook'`, target, normalized language, title, content, `contentLength`, timestamp, `expiresAt`, `ackRequested:true`; over 100,000 chars → explicit error, queue unchanged, no broadcast |
| S5-18 | Ack-gated status | no "Delivered" before ack; ack fixture → `Delivered`; no ack after `BUS_ACK_TIMEOUT_MS` (clock) → `Queued … not yet acknowledged`; queue entry remains |
| S5-19 | At-most-once (broadcast + focus + two tabs) | one injected v2 message for notebook with two open tabs → exactly one new cell per persisted workspace; one processed record; one ack; a second focus/broadcast inserts nothing |
| S5-20 | Ack and queue removal | successful insert removes the queue entry and writes the ack; a forced insert failure (no active notebook/recovery) leaves the item queued, unacked, unprocessed; retry later delivers once |
| S5-21 | Restart and expiry | queue survives reload and delivers once on boot; duplicate replay after restart is deduped; an expired item (clock past `expiresAt`) is dropped with no delivery; processed TTL expiry allows a genuinely new message with a new id but never the old id during its TTL |
| S5-22 | Legacy v1 compatibility | a v1-shaped message (no schemaVersion) is accepted/normalized/delivered once/acked; a v2 message is accepted by a v1 receiver double that reads only `targetApp/title/language/content` (the actual peer handler shape in §11) and inserts once; no channel/key change |

### 8.3 Evidence and definition of done

Same command set with `tests/phase4-d-studio-bus.spec.js`, plus the §11 comparison document. DoD
additionally requires: the cross-studio comparison committed before acceptance; the new key
documented as the only addition; same-origin scope stated; every status string asserted; no
duplicate insert in any focus/broadcast/restart combination; QA and auditor independent.

## 9. Batch P4-E — failure UX and export reopen safety (N17, N12)

### 9.1 Design

- Change `downloadFile(content, filename, mimeType)` to `{ ok, error }` per §3.5; update all call
  sites (`exportHtml`, `exportIpynb`, `exportJson`, `exportMarkdown`, `downloadNotebookBackup`,
  native-save fallbacks, recovery download) so success is conditional and failures are logged and
  shown. Do not revoke the object URL before the click.
- Add `copyTextToClipboard(text, successMessage)` with API detection and `.catch`; use it for the
  per-cell Copy and the error-log Copy. Success only on resolve.
- Harden `openNotebookNativeOrFallback`/`saveNotebookNativeOrFallback` and the `#fileInput` handler:
  silent cancel, explicit read/parse errors, fallback-download failure surfaced, unsaved flag only
  cleared on a delivered snapshot (existing F1 rule).
- Export HTML: keep the existing escaping; add a reopen test. Ensure unknown output blocks are
  omitted with no raw HTML/CSS. Source, title, language label and table/formatted text are escaped;
  plots only from validated `data:image/png;base64`.

### 9.2 Rows

| Row | Scenario | Assertions |
| --- | --- | --- |
| S5-23 | Download failure | forced `URL.createObjectURL` (or anchor/click) throw → `Export failed: …` toast + log, no success toast; every export button goes through the same contract; object URL revoked only after a successful click attempt |
| S5-24 | Clipboard states | denied rejection → `Copy failed: …`, no success, no unhandled rejection; API missing → unavailable message; success → success toast and exact text passed to `writeText`; both per-cell and error-log copy covered |
| S5-25 | Picker states | open cancel and save cancel are silent (no download/toast/state change); save non-cancel error → fallback download + honest toast; open non-cancel error → fallback input (or explicit error); file read/parse error → explicit error, no partial import |
| S5-26 | Native-save failure | handle write rejects → fallback download; if download also fails → `Save failed: …`, unsaved flag remains; success clears the flag only when the snapshot is still current |
| S5-27 | Incompatible formats | nbformat 3 `.ipynb`, `formatVersion: 2`, format mismatch, binary/NUL, oversize, cell without source → one explicit error and one log entry each, notebook count/active tab unchanged |

### 9.3 HTML reopen safety (part of S5-23/S5-27 evidence)

Write the exported HTML to a temp file and `page.goto('file:///…')`: assert the page loads, no
dialog/console error, cell text is visible, and a hostile fixture whose cell content/output includes
`</pre><script>…</script>`, `<img onerror=…>` and a CSS breakout cannot create a script element or
set a marker global. This is a security evidence row, not a new rendering feature.

### 9.4 Evidence and definition of done

Same command set with `tests/phase4-e-failure-ux.spec.js`, plus the HTML reopen probe. DoD
additionally requires: no false success toast in any forced-failure case; every failure path leaves
state unchanged; documented limit that browser-level download blocking is not detectable.

## 10. Batch P4-F — static guards, documentation, final package

### 10.1 Design

- `tests/phase4-f-static-guards.spec.js` (origin-independent):
  - document format constants/keys (`format`, `formatVersion`, `buildNotebookDocument`), no
    transient fields in the document helper;
  - adaptive fence helper and info-string normalizer;
  - bus constants and markers (`schemaVersion: 2`, `BUS_MAX_CONTENT_CHARS`, ack type, processed/
    claim/expiry code, the exact new key), queue key/channel unchanged;
  - clipboard `.catch`, download `{ ok }` contract, picker cancel/fallback markers;
  - existing storage literals still present and exactly one new documented key;
  - no `window.__nb*` hooks and no `.skip(`/`.only(` in the app.
- Test hygiene: every `tests/phase4-*.spec.js` free of `.skip`/`.only`/`test.fixme`/`waitForTimeout`,
  built with dynamically constructed literals so the guard scans itself.
- Documentation: a Phase 4 section in the trust model (format/validation limits, bus dedupe/ack/
  expiry/status truthfulness, failure UX limits, no output persistence), a Phase 4 implementation
  record with per-batch evidence and the Gate G4 map, and the protocol comparison artifact (§11).
  The static row checks the record's computed blob/SHA/bytes identity.
- Final package: full matrix, stability, rollback, `--list`, inline syntax, diff check; the auditor
  decides P4-F and Gate G4.

### 10.2 Rows

| Row | Assertion |
| --- | --- |
| S5-28 | All Phase 4 source markers/constants/keys above are present; the channel and existing keys are unchanged; exactly one new key; no hooks/skip/only. |
| S5-29 | The record contains the computed app blob/SHA/bytes; the protocol comparison pins both peer repos/commits and states the compatibility rule; the trust model documents Phase 4 boundaries/limits; the plan file is unchanged; Gate G4 is recorded as pending until the auditor. |
| S5-30 | Every Phase 4 spec is free of skip/only/fixme/fixed sleeps, including this guard. |

### 10.3 Final evidence package

```text
npx playwright test tests/phase4-f-static-guards.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list
npx playwright test tests/phase4-f-static-guards.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
```

DoD: S5-28…S5-30 green both browsers; P4-A…E suites green; P1/P2/P3 green; full matrix green at
`--workers=4`; stability green or environment-only retries recorded; rollback 2/2; identity
recorded; record/protocol/trust model updated; one cycle-log section. QA then the independent
auditor decide P4-F and Gate G4. Only the auditor declares G4.

## 11. Cross-studio protocol comparison (binding pre-step for P4-D)

Before P4-D code is accepted, record `docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md`
containing:

1. **Pinned peers**: Markdown Studio `C:\Git\markdown_studio` at commit `92b635c2aa6499687e573b5f67ba7809d3d10007`
   (`scripts/markdown-studio.html`) and Notepad Studio `C:\Git\notepad_studio` at commit
   `690cfc8e8e032fe78044da5fcdbe961baffde3c4` (`scripts/notepad-studio.html`). Record the file hashes.
2. **Current wire contract (all three peers identical)**: channel `gemini_studio_bus`, key
   `gemini_studio_transfer_queue_v1`, array capped at 10, message
   `{ id, targetApp, title, language, content, timestamp }`, default language `python`/`markdown`/
   `text` per sender, receiver removes by id, inserts, toasts; sender toasts "Sent" before any
   acknowledgement; no dedupe/expiry/ack/size limit.
3. **Diff table**: Notebook vs Markdown vs Notepad for channel/key/cap, fields, defaults, removal
   timing, toast timing, dedupe, error handling.
4. **Compatibility decision**: v2 is additive on the same channel/key; v1 receivers ignore unknown
   fields and still insert once; v1 messages are accepted and normalized by a v2 receiver; v2
   senders must not claim delivery without an ack, so a v1 peer stays "queued/awaiting". The queue
   stays an array (never an object) so v1 readers keep working. The new state key is read only by
   v2 peers.
5. **Evidence**: the actual peer handler code excerpts (send and receive), and a recorded manual or
   scripted compatibility probe (open the real peer page on `file://` in a browser and send one
   notebook-authored message; confirm one insertion, and that the sender shows awaiting/queued, not
   delivered). If the sibling repo/browser probe is unavailable, mark it **blocked** with the exact
   reason; the shipped protocol-level fixtures still run, but the comparison document must state
   the blocked item. Never claim a peer behavior that was not read or observed.
6. **Drift rule**: any future change to the message shape must be additive or coordinated in both
   peer repos; the channel/key and array queue shape are frozen for Phase 4.

This step is required evidence, not a Phase 4 row; S5-29 checks the artifact exists and is pinned.

## 12. Evidence commands, fixtures and negative controls

### 12.1 Per-batch commands

Each batch runs, at minimum:

```text
npx playwright test tests/phase4-<batch>.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase4-<batch>.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list
npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test --list
node tests/check-inline-syntax.mjs
```

Use `--workers=4` for the full matrix when the environment's CodeMirror CDN boot stall appears; record
it as configuration, never as a pass for a timeout. Run suites sequentially; do not overlap QA/auditor
browser runs with the committed matrix.

### 12.2 Negative controls

- **P4-A** control: the Phase 3 final app, blob
  `511778be5308db66320b0b2dc98784a6daf71412`, extracted byte-exactly with
  `git cat-file blob … > %TEMP%\opencode\notebook-studio-pre-p4.html` and verified with
  `git hash-object --no-filters` (`511778be…`). Expect S5-01/04/04b/04c/05 to fail (no format/version,
  version ignored, no collision repair or activeId remap, stale count). S5-02 is a pre-green
  round-trip lock (the legacy importer already preserved id/name/cells); S5-03a/S5-03b and S5-06 are
  documented locks. Observed: 20 failed / 16 passed (Addendum B).
- **P4-B** control: the P4-A candidate blob recorded in the P4-A record. Expect S5-08/09/11 to fail
  (no outputs/language metadata/round trip); S5-07 also fails on the pre-P4 export because markdown
  cells carry `outputs`/`execution_count`; S5-10 fails (Python default); S5-12 is a pre-green lock.
- **P4-C** control: the P4-B candidate blob. Expect S5-13 to fail (fixed 3-backtick fence); S5-14/15/16
  partially pre-green (markdown verbatim/language already work); document exactly which.
- **P4-D** control: the P4-C candidate blob. Expect S5-18/19/20/21 to fail (no ack/dedupe/expiry,
  toast before delivery); S5-17/22 partially pre-green (v1 fields work, no schemaVersion).
- **P4-E** control: the P4-D candidate blob. Expect S5-23/24/25/26 to fail (unconditional success,
  missing catch/unavailable API, fallback failure not surfaced); S5-27 partially pre-green (some
  format errors already explicit).
- **P4-F** has no runtime negative control; its guards are falsified by temporary copies (remove a
  marker/key, add `.only`, alter the record identity) as in Phase 3.

Every control run records: the exact blob/SHA before and after, the per-row classification, and the
reason each pre-green row is a lock. A control row may never be weakened to pass.

### 12.3 Existing-test contract updates (authorized; must be reviewed, never silent)

Phase 4 changes the exported document shape, so a few prior-phase assertions that pin the old shape
must be updated. These are **contract updates**, not weakened assertions; QA and the auditor must see
them in the diff and confirm each one is exactly scoped:

1. **Phase 3 guard S4-33 re-anchor.** `tests/phase3-f-static-guards.spec.js` currently computes the
   live app SHA-256/git blob/byte count and asserts the Phase 3 record contains them. Phase 4 changes
   the app, while the Phase 3 record is append-only and must keep describing the Phase 3 freeze.
   Replace the live-app computation with the frozen Phase 3 constants already recorded in the Phase 3
   record: blob `511778be5308db66320b0b2dc98784a6daf71412`, SHA-256
   `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`, `210,242` bytes, `5,270`
   CRLF pairs, `5,271` lines. Keep every record/trust/decision/G3 anchor. Live-app identity moves to
   the Phase 4 guard S5-29. This still pins the exact frozen identity; it does not loosen the check.
2. **Top-level JSON/`.nb` key set.** `tests/phase2-security.spec.js` (`S2-07`) and
   `tests/phase2-qa-strengthening.spec.js` assert `Object.keys(parsed)` equals `['cells','id','name']`.
   Update those three assertions to `['cells','format','formatVersion','id','name']`. The per-cell
   key assertions (`content,executionCount,id,language,type`) and the transient-field absence checks
   are unchanged. This is the documented §3.1 document schema, with no new cell field.
2b. **`.ipynb` cell shape** (`phase2-qa-strengthening.spec.js`, QA-S2-03). The old assertion pinned
   the schema-invalid shape (`outputs: []` and the five code-cell keys on every cell). Update it to
   the valid nbformat 4.4 shape: markdown cells have exactly `cell_type, metadata, source`; code cells
   have `cell_type, execution_count, metadata, outputs, source` with an actual outputs array. The
   transient-field bans (`outputModel`, `lastExecutionTime`, `isEditingMd`) stay unchanged.
3. **Studio Bus receive fixtures.** Existing tests seed v1-shaped messages into
   `gemini_studio_transfer_queue_v1` and expect one inserted cell on boot/focus. The v2 receiver must
   keep delivering them exactly once (S5-22); those tests remain unchanged. Any assertion that pins
   the old unconditional `Sent …` toast (none is committed today) may be updated only to the truthful
   §3.4 status strings, with the change called out in the record.
4. **No other prior-phase test may change.** If another test conflicts with a Phase 4 contract, stop
   and report the conflict instead of editing it.

The new bus state key is additive and written only on transfer; existing tests that assert `np_`
keys or the three persisted keys are unaffected. Any test that asserts an exact *global* storage-key
set must be audited and, if present, updated only with a documented note that the v2 state key is
the one approved addition.

### 12.4 Fixtures

Add `tests/fixtures/phase4/` files (small, synthetic): `format-mixed.nb.json`, `legacy.json`,
`workspace.json`, `jupyter-mixed.ipynb`, `jupyter-hostile.ipynb`, `markdown-backticks.md`,
`export-hostile-output.json`. Keep them byte-stable and reference them from the specs; large/oversize
inputs are generated in-test, not committed.

## 13. Gate G4 map and definition of done

| Gate G4 clause | Evidence |
| --- | --- |
| Format fixture round trips preserve all documented fields | S5-02 (JSON/`.nb` exact), S5-11 (Jupyter source/language/id/executionCount/text-PNG), S5-16 (Markdown code text), S5-09 (metadata) |
| Jupyter validation passes with documented polyglot limitations | S5-07 (vendored schema + negative fixtures), S5-09/S5-11 (no false Python equivalence; supported outputs only) |
| Cross-studio messages delivered at most once per receiver across focus/broadcast/restart | S5-19 (two tabs/focus/broadcast), S5-20 (ack/queue), S5-21 (restart/expiry), S5-22 (v1/v2 compatibility), §11 comparison |
| Fail/retry states accurate | S5-18 (no false delivered), S5-20 (retry), S5-23…S5-27 (download/clipboard/picker/format) |
| Export fidelity and safe snapshots | S5-01/S5-05 (committed-only), S5-08 (outputs), S5-23/§9.3 (HTML reopen) |
| No regressions / frozen single file | full matrix, P1/P2/P3 suites, rollback, static guards |

Phase-level DoD: all 30 rows green on Chromium + Firefox, `file://` + loopback HTTP; pre-batch
controls classified; P1/P2/P3 regressions green; full matrix green at `--workers=4`; stability green
or environment-only retries recorded; rollback 2/2; `--list` count recorded; inline syntax; app
identity recorded; record/trust model/protocol doc updated; QA then auditor decide. **G4 is declared
only by the independent auditor**, with exact scope and limitations.

## 14. Stop conditions

Stop and report (do not weaken or skip) if:

- a requirement needs a runtime dependency, a new CDN, a worker, a build step, or a second HTML file;
- the nbformat validator cannot run offline and schema-driven without a new runtime dependency, and a
  hand-written structural check would ignore the vendored schema (report; choose a test-only `ajv`
  or block);
- Markdown exactness would require changing `.md` import semantics (out of scope) or adding a
  Markdown→cells reconstruction feature;
- Studio Bus at-most-once would require changing the channel name, the queue key, or the array queue
  shape, breaking v1 peers;
- delivery status cannot be made truthful for a non-acking peer (then it must remain "queued", never
  "delivered");
- HTML export cannot be made script-free with escaping and validated image sources;
- a row can only pass by relaxing an assertion, adding a fixed test sleep, or skipping;
- the sibling peer repos or the pinned commits are unavailable for the comparison (mark that item
  blocked; do not invent peer behavior);
- the 120 s per-test budget is exceeded by a row (report; local `test.setTimeout` only).

## 15. Documentation deliverables

- `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` (append-only per batch):
  change register, identity table, rows, exact evidence counts, controls, mutants, residuals.
- `docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md` (§11).
- `docs/security/Notebook_Studio_Trust_Model.md`: Phase 4 section (format validation limits,
  polyglot limits, bus dedupe/ack/expiry and same-origin scope, failure-UX limits, no output
  persistence).
- `docs/remediation/Notebook_Studio_Cycle_Log.md`: one section per batch.
- Independent `docs/audit/Notebook_Studio_Phase4*_QAQC.md` and
  `docs/audit/Notebook_Studio_Phase4*_Auditor_Decision.md` are authored only by QA/auditor.
- Addenda to this file only (dated); never rewrite earlier sections or renumber rows.

## 16. Row index

| Row | Batch | Subject |
| --- | --- | --- |
| S5-01 | P4-A | `.nb`/JSON document shape |
| S5-02 | P4-A | JSON exact round trip |
| S5-03 | P4-A | Legacy/workspace import |
| S5-04 | P4-A | Format/version guards and repairs |
| S5-04b | P4-A | Notebook-id collision repair |
| S5-04c | P4-A | Repaired active notebook follows activeId |
| S5-05 | P4-A | Committed-only export snapshot |
| S5-06 | P4-A | Import limits |
| S5-07 | P4-B | nbformat 4.4 schema validation |
| S5-08 | P4-B | Text/PNG output preservation |
| S5-09 | P4-B | Polyglot language metadata |
| S5-10 | P4-B | Language-aware `.ipynb` import |
| S5-11 | P4-B | Jupyter round trip |
| S5-12 | P4-B | Hostile/unsupported outputs |
| S5-13 | P4-C | Adaptive fence length |
| S5-14 | P4-C | Markdown source verbatim |
| S5-15 | P4-C | Info-string normalization |
| S5-16 | P4-C | Full exact-text Markdown |
| S5-17 | P4-D | v2 shape and size limit |
| S5-18 | P4-D | Ack-gated status |
| S5-19 | P4-D | At-most-once across tabs/focus/broadcast |
| S5-20 | P4-D | Ack and queue removal/retry |
| S5-21 | P4-D | Restart and expiry |
| S5-22 | P4-D | Legacy v1 compatibility |
| S5-23 | P4-E | Download failure |
| S5-24 | P4-E | Clipboard states |
| S5-25 | P4-E | Picker states |
| S5-26 | P4-E | Native-save failure/fallback |
| S5-27 | P4-E | Incompatible formats |
| S5-28 | P4-F | Static source guards |
| S5-29 | P4-F | Docs/protocol identity |
| S5-30 | P4-F | Spec hygiene |

## 17. Addendum A — P4-A snapshot clarification (2026-12-03)

`runCell` clears `cell.outputModel` and the output DOM at run start (P3-A). An export issued while a
run is pending therefore has **no output for that running cell** — by design, so a partial stream or
a stale prior output can never be exported. The Phase 4 document builder also withholds that cell's
`executionCount` (`null`) until `commitRun`, because a count without its committed output would be a
stale snapshot. Other cells keep their last committed output and count. S5-05 asserts exactly this:
no `[*]`, no partial stream, `executionCount: null` for the running cell, committed outputs of other
cells preserved, and exports never write the document envelope into workspace storage.

## 18. Addendum B — P4-A control classification (2026-12-03)

Observed on the byte-exact Phase 3 app (`511778be…`), both browsers and both origins: **20 failed /
16 passed**. S5-01, S5-04, S5-04b, S5-04c and S5-05 fail on all four combinations; S5-02 passes on all
four as a **pre-green lock** because the pre-P4 importer already preserved `id`/`name`/`cells` and the
legacy shape round-trips (the new document envelope is what S5-01/S5-04 test); S5-03a/S5-03b and
S5-06 pass as locks of existing behavior. The non-vacuous discriminators are S5-01, S5-04, S5-04b,
S5-04c and S5-05; no row was weakened or skipped.

## 19. Addendum C — P4-C CRLF clarification (2026-12-03)

The live editor (CodeMirror) normalizes CRLF line endings to LF, and every export snapshots the
editor text. S5-16 therefore verifies exactness on the editor's LF text (backtick runs, blank lines,
trailing newline, Unicode) and the record documents CRLF normalization as existing input behavior.
No CRLF-preservation claim is made for the Markdown (or any other) export.

## 20. Addendum D — P4-C fence info-string rule, pinned (2026-12-03)

`normalizeFenceLanguage` is exactly: trim, lowercase, delete every character outside
`[a-z0-9_+.-]`, and return `text` **only if the result is empty**. "Unknown → text" in §3.3 is
therefore precise only for values that sanitize to empty; a non-empty unrecognized value keeps its
sanitized characters (for example `Weird Lang` → `weirdlang`). The cell model normally holds a
canonical language because storage and `.ipynb` import normalize, so the helper is defense in depth.
To keep it load-bearing and testable, S5-15 drives the real language `<select>` to (a) a synthetic
non-canonical option (`Weird Lang`), (b) the empty value the DOM resolves for a non-option string, and
(c) `C++ (legacy)`, asserting `weirdlang`, `text` and `c++legacy` respectively. The last probe pins
the allowed `+` and the deletion of spaces and parentheses, so a whitespace-only-strip normalizer
fails; `.`, `-` and `_` are not exercised by this synthetic value (app class unchanged, documented as
R-P4C-02). No app test hook is used.

The strengthened S5-15 also changes the **control classification** for P4-C: the byte-exact P4-B app
now fails S5-13, S5-15 and S5-16 (S5-14 remains a verbatim-markdown lock), i.e. 12 failed / 4 passed
across Chromium + Firefox and `file://` + HTTP. This is expected and desirable: the row is now a
non-vacuous discriminator for the info-string normalizer rather than a canonical-language lock.

## 21. Addendum E — v2 bus state bucket clarification (2026-12-03)

The §3.4 state value is `{ processed: { id: { at, by } }, acks: { id: { at, by } },
claims: { id: { at, by } } }`. `claims` is the transient claim bucket used by the claim/settle step
(pruned after 5 s); `processed` and `acks` expire after 7 days. `gemini_studio_bus_state_v2` remains
the only new storage key and is written lazily on the first receive/ack.
