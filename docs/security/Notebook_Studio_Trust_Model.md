# Notebook Studio — trust model (Phase 3 baseline on Phase 2)

Status: **Phase 3 implemented through P3-F (static guards and documentation); P3-A/B/C/D/E and
P3-F approved by the independent auditor; Gate G3 DECLARED by that independent audit
(`docs/audit/Notebook_Studio_Phase3F_Auditor_Decision.md`, commit `7399ffe`) for the committed
Chromium + Firefox (`file://` + loopback HTTP) matrix, with the scope limits in that decision.**
(`docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md`; branch `wp/phase1`, December 3,
2026). Phase 2 remains the security baseline below (P2-B implemented; independent QA PASS;
independent auditor decision recorded and Gate G2 declared for the committed Chromium + Firefox
matrix — `docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md`). P2-A (N02, N03, N12, N14,
resize bounds) was approved by the independent auditor (decision amendment, commit `36865c9` /
`c971427`); the boundaries below are implemented and covered by `tests/phase2-security.spec.js`
(S2-01..S2-12), `tests/phase2-qa-strengthening.spec.js` and — for JavaScript execution isolation —
`tests/phase2b-js-isolation.spec.js` (S3-01..S3-17; 66 tests — 33 per browser) on Chromium +
Firefox, `file://` + loopback HTTP. QA passed and the independent auditor declared Gate G2 for the
committed Chromium + Firefox matrix (`file://` + loopback HTTP); no security claim is made outside
that matrix.

P2-B (N01) JavaScript execution isolation, in one paragraph: JavaScript cells execute ONLY inside a
long-lived, opaque-origin runner iframe (`sandbox="allow-scripts"` — same-origin is never granted;
`aria-hidden`; offscreen 1px; created at boot at `document.body` level; `data-nb-js-runner="1"`;
`referrerpolicy="no-referrer"` — QA-P2B-01 hardening) whose static bootstrap document carries the
CSP meta tag `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'`. Subresource egress —
`fetch`, XHR, WebSocket, `EventSource`, `sendBeacon`, image/`import()`/external scripts/workers/
iframes — is blocked by the CSP; **the one disclosed exception is self-navigation: A JS cell can
navigate its own sandbox frame. When the navigation replaces the frame document (the normal case
for a real target) it issues one outbound request per realm and the load counter then marks the
runner dead. A response that does not replace the document (e.g. 204) still issues the request but
leaves the realm alive, so the request can be repeated by a later run — one request per navigation
attempt, each requiring an explicit user Run. The request can carry only data the cell created or
the user placed in `nbVars`; the opaque origin cannot read host DOM/storage/cookies/app globals;
`referrerpolicy=no-referrer` suppresses the Referer (verified: the harness records the
Referer when a policy does not suppress it, and records none from the runner frame on both
browsers). `navigate-to` is not implemented, so no CSP-only fix exists.** The host and the frame
communicate over a private `MessageChannel` port: the frame posts a one-time `hello` to
`window.parent`, the host validates `e.source === jsRunnerFrame.contentWindow` before sending `init`
with the transferred `port2`, and all run/vars/result/runtime-error traffic flows on that private
port with per-run ids, field validation, caps and truncation notes. Malformed messages are rejected,
duplicates/stale ids are ignored, boot failure (10 s timeout) and frame navigation/reload fail
closed — there is no host-realm `new Function`/`eval` path and no fallback. The host has no
`window.nbVars`: the sandbox owns the `nbVars` object (persists across runs and notebooks in the
session, resets on reload), and the inspector renders a validated parent-side snapshot
(`jsVarSnapshot`) refreshed after each run and on demand (1 s fallback). Floating async errors from
the sandbox keep the legacy error-log text (`Unhandled Promise: ` prefix for rejections; the legacy
`filename:lineno` snippet is NOT carried — the sandbox document is `about:srcdoc`, so host line
numbers would be meaningless). JS cells show a visible `sandboxed` badge and an isolated-run
tooltip; no confirmation dialog — Run / Run All / Shift+Enter is the explicit authorization, and
loading/importing/restoring/transferring never executes a cell. Explicit compatibility changes and
residuals are recorded in the implementation record §2/§9.

Engine-path honesty for the committed matrix: the SQL and Python renderer paths are validated with
**labeled engine doubles** (`window.initSqlJs` / `window.loadPyodide` fakes) — the real sql.js path
was separately probed green end-to-end by the independent auditor (decision §9), while the real
Pyodide/matplotlib runtime (~12 MB CDN download) remains **blocked** (never exercised by the
committed matrix). Neither engine path is covered by a real-runtime automated row.

Transient-field and HTML-restore compatibility notes (P2-A): rendered output lives only in the
in-memory `cell.outputModel = { blocks: Block[] }` — it is never persisted, imported or exported
(`toPersistedCell` is the single persisted-cell mapping for browser storage, JSON export and the
`.nb` save paths). HTML previews are not re-created automatically on tab switch or reopen; the
cell shows `HTML preview not restored. Run the cell to preview.` and the user runs it again. CSS
previews are re-created inside their isolated, scriptless, CSP-restricted iframe because they
contain no scripts.

## 1. Assets

- Browser storage: `np_notebook_state`, `np_notebook_state_recovery`, `np_theme`, `np_layout_width`,
  `gemini_studio_bus`, `gemini_studio_transfer_queue_v1`.
- The application document (toolbar, tabs, status, command palette, error log) and its DOM.
- Notebook source and rendered output held in memory.
- Files the user opens or saves through the native pickers / download fallback.
- Anything reachable from the page origin (same-origin storage, DOM, application globals).

## 2. Trust levels

| Content | Origin | Trust |
| --- | --- | --- |
| Cell source typed by the user in the editor | local editor | trusted to run **only** on an explicit Run / Run All action |
| Notebook imported from `.nb`, `.json`, `.ipynb` | file / other studio | **untrusted data** |
| Notebook received over the Studio Bus transfer queue | another tab / studio | **untrusted data** |
| Rendered output restored from memory | produced by this app in this session | semi-trusted; must still pass the safe renderer |
| Exported standalone HTML | written by this app | must be **static and non-executable by default** |

Import, transfer and reopen are **data** operations. They must never execute JavaScript, install
stylesheet rules in the host document, or inject raw HTML into the host page.

## 3. Execution and rendering boundaries

| Cell language | When it runs | Where it runs | Host-page access |
| --- | --- | --- | --- |
| JavaScript | explicit Run only | P2-B: isolated sandboxed runtime (opaque origin) with a narrow message API | P2-B: none beyond the message API; today: full |
| HTML | explicit Run only | sandboxed iframe (`allow-scripts`, no `allow-same-origin`) | none (opaque origin) |
| CSS | explicit Run only | isolated preview iframe with no scripts and a restrictive CSP | none |
| Markdown | explicit Run only; restore re-sanitizes | host document, through a **fail-closed** sanitizer | sanitized HTML only |
| JSON / YAML | explicit Run only | host document, escaped text | none |
| Python / SQL | explicit Run only | existing engines; output built with DOM text APIs and data-URI images | output only |

Rules:

1. **CSS never reaches the host document.** A CSS cell's `<style>` lives only inside its preview
    iframe: the preview `<head>` carries the cell CSS as a real `<style>` element (applied inside
    the sandboxed, CSP-restricted iframe so the sample target reflects the stylesheet — QA-P2A-01
    remediation), and the CSS text can never become preview markup or body text. HTML cells may
    receive companion CSS, but only inside their own sandboxed iframe.
2. **Markdown fails closed.** If `marked` or `DOMPurify` is missing or throws, the cell shows escaped
   text and an actionable error; it never inserts unsanitized HTML.
3. **Output restoration is typed.** Rendered output is stored as a structured, allowlisted record
   (text/table/plot nodes, sanitized Markdown, HTML/CSS source descriptors) and rebuilt with DOM APIs.
   HTML previews are not re-created automatically; the user must run the cell again. CSS previews may be
   re-created because they contain no scripts.
4. **HTML previews stay sandboxed.** The iframe keeps `sandbox="allow-scripts allow-modals allow-forms"`
   and never gains `allow-same-origin`. Resize messages are accepted only from a matching iframe source,
   with a finite height in `[0, 20000]`, clamped for display.
5. **Exports are static.** Standalone HTML embeds escaped source and only sanitized/allowlisted output.
   Scripts, iframes, stylesheet rules and event-handler attributes from output are omitted. If a
   sanitizer is unavailable, output is omitted with an explicit warning. JSON export contains persisted
   notebook fields only (no rendered output or other transient fields).
6. **The error log is data, not markup.** Rows are built with `textContent`; copy/dismiss use delegated
   events and `data-*` attributes. No inline `onclick` strings and no message interpolation into
   JavaScript.

## 4. Explicit non-guarantees

- ~~P2-A does **not** isolate JavaScript execution; that is P2-B.~~ **Closed by P2-B**: JavaScript
  execution is isolated in an opaque-origin sandboxed runner realm with a private MessagePort and a
  restrictive CSP. Residual limits (each disclosed, none reachable from cell code to host data):
  - **Self-navigation egress (QA-P2B-01, disclosed)**: A JS cell can navigate its own sandbox
    frame. When the navigation replaces the frame document (the normal case for a real target) it
    issues one outbound request per realm and the load counter then marks the runner dead. A
    response that does not replace the document (e.g. 204) still issues the request but leaves the
    realm alive, so the request can be repeated by a later run — one request per navigation
    attempt, each requiring an explicit user Run. The request can carry only data the cell created
    or the user placed in `nbVars`; the opaque origin cannot read host DOM/storage/cookies/app
    globals; `referrerpolicy=no-referrer` suppresses the Referer. `navigate-to` is not implemented,
    so no CSP-only fix exists. Every other egress mechanism (fetch/XHR/WebSocket/EventSource/beacon/
    image/import()/external scripts/workers/iframes) is CSP-blocked.
  - No CPU/time/memory limit: a runaway cell can still block the main thread. Phase 3 (P3-E) bounds
    only pending JS runs (10 s) and the Pyodide loader (30 s); it adds no CPU/memory cap.
  - The runner realm is shared with user code; user code can interfere with its own protocol
    messages. It cannot reach the host. **A cell can also sabotage its own realm (e.g. patch
    `Promise.prototype.then`) so its own and later runs never post a result** — this pending-run
    vector is now bounded by the P3-E 10 s host timeout: the run fails, the realm is marked dead
    fail-closed, later runs are rejected until reload, the host stays responsive and reload
    restores. No fallback exists.
  - **A host-side detach of the runner during an in-flight run** is likewise bounded by the P3-E
    10 s pending-run timeout (run fails, realm dead until reload); it remains unreachable from cell
    code (opaque origin).
  - Sandbox runtime errors drive O(messages) host-side error-log DOM work (rows capped at 50 by
    `MAX_LOG_ENTRIES`); pre-existing and identical on the pre-P2-B app — Phase 3 availability item
    (QA-P2B-06, informational).
  - Browser-level CSP gaps (WebRTC, DNS prefetch) are not covered by this design.
  - **WebKit is outside the committed matrix.** A supplementary WebKit 27.2 run (auditor
    AUD-P2B-05) passed every isolation boundary but did NOT honor `referrerpolicy` for a sandbox
    frame's self-navigation (the app URL appeared as Referer) and degraded a sandbox-document
    floating `throw` to `Script error.`. These are entry prerequisites if WebKit is ever added to
    the matrix, not claims of coverage; the `referrerpolicy=no-referrer` no-Referer guarantee above
    is scoped to the committed Chromium + Firefox matrix (verified by S3-16 there).
  - Real Pyodide/matplotlib remain blocked as in P2-A.
- A sandboxed HTML iframe can still make network requests and consume CPU/memory; P2-A does not add
  resource limits or a network-denying CSP to HTML previews.
- The native OS file pickers and the CDN-hosted dependencies are outside automated control.
- No claim is made about browsers or origins outside the committed Chromium + Firefox matrix.
- Security is established by the Phase 2 runtime fixtures, not by this document.

## 5. Phase 3 execution and lifecycle boundaries (N06/N07/N18/N19)

Implemented and covered by the Phase 3 specs on Chromium + Firefox, `file://` + loopback HTTP
(fresh contexts, synthetic storage):

- **Run ownership (P3-A, S4-01..S4-06):** every run owns a monotonic per-cell generation plus the
  notebook id, live instance and source snapshot. A superseded, edited, switched, deleted or cleared
  run commits nothing (no output, prompt, counter, log, save or inspector refresh). `[*]`/`[!]` are
  durable transient state across rerenders; Clear invalidates in-flight runs. No new persisted field.
- **Serialized Pyodide work (P3-B, S4-07..S4-12):** cell runs, inspector snapshots and micropip
  installs share one queue, so the single stdout/stderr sink has one owner; the inspector is
  newest-wins; a loader failure leaves no sink; the installer cannot interleave.
- **Run-all policy (P3-C, S4-13..S4-19):** a fixed cell snapshot; deleted cells skipped explicitly;
  a notebook switch stops the batch; failures continue with a truthful `X of Y failed` summary; Stop
  and `Shift+F5` cancel between cells; JSON/YAML/Markdown failures surface as `[!]` with one visible
  error line and one log entry.
- **Teardown and retention (P3-D, S4-20..S4-25c):** one disposal path (change handler off, wrapper
  removal, references nulled), preview iframe documents blanked on clear/rerender, Markdown editing
  visibility preserved (failed/empty outputs keep the editor). 50-cycle bounds: one live editor per
  cell, no change handler on a detached editor, bounded global listeners, one runner frame and one
  BroadcastChannel. Retention is DOM/wrapper/handler/listener accounting, not heap/GC proof.
- **SQL (P3-E, S4-26..S4-27):** one app-wide sql.js database shared by every notebook/cell; the
  palette **Reset SQL Database** closes it; each result renders at most 500 rows with a truncation
  note. `db.exec` is synchronous and not cancellable.
- **Timeouts (P3-E, S4-28..S4-29):** a pending JS run fails after 10 s and the realm is marked dead
  fail-closed (later runs rejected until reload; the single frame is not recreated); the Pyodide
  loader is bounded at 30 s and a retry can load cleanly. A **synchronous** JS loop still blocks the
  shared renderer thread; Python/SQL have no hard timeout or cancellation.
- **Static guards (P3-F, S4-31..S4-33):** source guards freeze the above invariants (ownership gate,
  disposal order, run-all snapshot, queue, timeouts, SQL cap/reset, Markdown gate, single
  frame/channel, no test hooks), the Phase 3 specs are checked for `.skip`/`.only`/fixed sleeps, and
  the record identity is checked against the computed app hash.

Real Pyodide/matplotlib and real sql.js remain outside the committed matrix (labeled doubles);
WebKit and native OS pickers remain outside, as in Phase 2. Gate G3 was declared by the independent
auditor (`7399ffe`) for the committed Chromium + Firefox (`file://` + loopback HTTP) matrix; the
scope limits in that decision (no heap/GC proof, no CPU/memory cap, no synchronous-JS interruption,
no Python/SQL cancellation or hard timeout, real runtimes and WebKit outside) apply.

## 6. Phase 4 import/export and cross-studio boundaries (N05/N08/N09/N10/N12/N13/N17)

This section records the Phase 4 boundaries and limits; §1–§5 remain the earlier baselines.

### 6.1 Document format v1 (`.nb` / JSON)

- The exported document adds `format: "notebook-studio"` and `formatVersion: 1`; the workspace
  storage envelope keeps `schemaVersion: 1` and every storage key is unchanged.
- Imports accept legacy documents (no `format`/`formatVersion`), reject an unknown format or version
  atomically before any mutation, ignore unknown top-level fields, preserve a non-colliding notebook
  id (collisions are repaired and logged), and keep cell ids unique.
- Exports are a committed-only snapshot: source is synchronized from the editor; a running cell
  exports `executionCount: null` and no output; the document carries no output fields. Exports never
  write storage, and no output is persisted or restored on reload.

### 6.2 Jupyter (nbformat 4.4)

- Exports are validated offline against the vendored official nbformat 4.4 schema with a test-only
  draft-04 subset validator (no runtime dependency). Markdown cells have no `outputs` or
  `execution_count`; code cells always carry an outputs array.
- Only committed `outputModel` blocks are exported: stdout/stderr streams, `text/plain`, tables as
  TSV text, HTML/CSS previews as an explicit note, and plots as a strictly validated PNG data URL
  (the decoded 2 MiB cap is enforced on import, not on export). No raw preview HTML/CSS is emitted.
- A polyglot notebook omits `language_info`/`kernelspec` and declares its languages explicitly; a
  single Python/JavaScript notebook gets matching metadata. Language and cell identity ride in cell
  metadata (nbformat 4.4 has no cell id).
- Imports require nbformat 4 (3 or missing is rejected atomically), honor per-cell then notebook
  language with repair notes, preserve cell ids, restore supported text/PNG into the transient output
  model, and ignore HTML/Markdown/JSON MIME payloads, error outputs and invalid/oversized PNGs with a
  repair note. Import never executes anything.

### 6.3 Markdown

- Fence length is `max(3, longest backtick run + 1)`; the info string is lowercased and restricted to
  `[a-z0-9_+.-]` (empty → `text`); Markdown cells are emitted verbatim; code and Markdown text survive
  byte-exactly between the structural newlines.
- `.md` import remains lossy (other text becomes one Markdown cell): fences preserve code text and
  language, not notebook/cell identity or metadata.
- The editor normalizes CRLF to LF; exports snapshot the editor text. No CRLF-preservation claim is
  made.

### 6.4 Studio Bus v2

- The channel `gemini_studio_bus`, the queue key `gemini_studio_transfer_queue_v1`, and the JSON-array
  queue shape are unchanged, so released v1 peers interoperate. v2 adds `schemaVersion`,
  `senderApp`, `contentLength`, `expiresAt` and `ackRequested`; unknown fields are ignored by v1.
- Limits: 100,000 characters; 10-minute message TTL; 7-day processed/ack TTL; 3-second
  acknowledgement timeout; 60 ms claim settle. The one new key is
  `gemini_studio_bus_state_v2` (`{ processed, acks, claims }`), written lazily, never on boot.
- Delivery is at most once per origin: a durable claim/settle and processed set; a processed id is
  removed without inserting and is never re-acked (the delivery winner's ack is the only ack);
  malformed queued entries are dropped once with a log. Recovery mode leaves a transfer queued
  (no insert, ack or processed record) so a later retry delivers it.
- Status is acknowledgement-gated: `Sending …` only until an ack, `Delivered to <TARGET>` only after a
  live or durable ack, otherwise `Queued for <TARGET> (not yet acknowledged)`. A queue write or
  broadcast is never a delivery claim. A v1 peer never acks: it consumes the shared queue entry,
  while the sender still truthfully reports `Queued… (not yet acknowledged)`.
- Scope is one origin/browser profile: cross-app delivery requires a shared origin (loopback HTTP);
  `file://` documents are opaque origins in the tested Chromium, so cross-file delivery is not
  guaranteed. The claim is a best-effort single-winner protocol over localStorage (no CAS), not a
  distributed guarantee.

### 6.5 Failure UX and export reopen safety

- Downloads return `{ ok, error }`; success is reported only after the click was attempted, and a
  forced URL/anchor failure surfaces `Export failed: …` or `Save failed: …` with one log entry. A
  browser-level download that is silently blocked is not detectable and is an explicit limit.
- Clipboard success is reported only on a resolved write; an absent API is "unavailable" and a
  rejection is `Copy failed: …`, never an unhandled rejection. Per-cell and error-log copy share the
  contract.
- Picker cancel (open or save) is silent; a non-cancel open error falls back to the hidden input; a
  non-cancel save error falls back to a download. If the fallback download also fails, the save
  reports `Save failed: …` and the unsaved-to-file flag stays set.
- Incompatible documents (unknown format/version, nbformat 3, binary/NUL, oversize, unreadable cell)
  give one explicit error, one log entry, and no partial import.
- HTML export is script-free by construction: source/title/language are escaped, HTML/CSS previews
  are replaced by notes, Markdown output is sanitized, and plots only accept validated PNG data URLs.
  The exported file is reopened in a real browser with zero scripts/iframes and hostile text kept as
  text.

### 6.6 Phase 4 non-guarantees

- Silently blocked downloads; real OS picker/permission UX; real Pyodide/matplotlib/sql.js; WebKit and
  cross-browser profiles; CDN-denied operation.
- The bus is a same-origin integration surface and trusts the receiver's ack; it is not an
  authenticated channel and does not provide distributed at-most-once delivery.
- Markdown is lossy and does not preserve CRLF; Jupyter is text/PNG only with documented polyglot
  limits.
- No output is persisted or restored.

### 6.7 Gate G4 declaration

Gate G4 was declared by the independent auditor (`docs/audit/Notebook_Studio_Phase4F_Auditor_Decision.md`,
commit `3527595`) for the committed Chromium + Firefox (`file://` + loopback HTTP) matrix, all rows
S5-01…S5-30, the 670-test final package and its controls, with the scope limits in that decision and
§6.6. The auditor, not the coder, declares the gate.

## 7. Phase 5 accessibility, UI-state and dependency boundaries

### 7.1 Accessibility subset (tested, not a conformance claim)

Phase 5 verifies a tested accessibility subset with DOM/Playwright assertions and no new dependency
(no axe): accessible names/roles for toolbar, tabs, palette, drawers, cell actions and dialog
controls; the tablist keyboard model; the command-palette focus trap/restore; drawer focus restore;
live regions; AA contrast for a fixed selector set and the rendered syntax-token classes; and 360/768
layouts. This is not a full WCAG 2.2 conformance claim, and announcement quality with a real
assistive technology is not tested. The detailed evidence and non-claims are in
`docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` §1–§2.

### 7.2 UI state and containment

Theme switching, Markdown render/edit, the inspector, the package installer, HTML/CSS preview
sizing, long output and large plots are exercised with synthetic storage and labeled API-boundary
doubles. CSS/HTML previews remain sandboxed without same-origin; hostile styles/scripts cannot change
host controls, and static export stays script-free. Task-list checkboxes are intentionally stripped by
the fail-closed Markdown sanitizer; task text remains. Mermaid/MathJax rendering is not implemented or
claimed.

### 7.3 Dependency inventory (exact pinned versions)

| Dependency | Pinned version | Source | Role / failure mode |
| --- | --- | --- | --- |
| CodeMirror | 5.65.16 | cdnjs | Essential editor. Boot guard shows the dependency panel and stops before storage if missing. |
| CodeMirror modes/addons | 5.65.16 | cdnjs | python/javascript/xml/css/htmlmixed/yaml/sql/markdown, closebrackets, matchbrackets, comment. |
| js-yaml | 4.1.0 | cdnjs | YAML validation; missing → explicit validation failure, no host fallback. |
| marked | 12.0.2 | cdnjs | Markdown rendering; missing → escaped source + explicit error (fail closed). |
| DOMPurify | 3.5.1 | cdnjs | HTML sanitization; missing → output withheld (fail closed). |
| Pyodide | 0.25.1 | jsDelivr | Lazy Python runtime; load failure/timeout is explicit and unbounded work is not retried silently. |
| sql.js | 1.10.3 | cdnjs | Lazy SQL engine; explicit lazy-load error. |
| Inter / JetBrains Mono | Google Fonts CSS | fonts.googleapis.com | UI typography only; a font failure degrades to system fonts and never blocks the app. |

No pinned version is upgraded in this phase and no unpinned/floating dependency is introduced.
The pinned set is CodeMirror 5.65.16, js-yaml 4.1.0, marked 12.0.2, DOMPurify 3.5.1, Pyodide 0.25.1,
sql.js 1.10.3, plus the Google Fonts stylesheet.

### 7.4 Missing-CDN behavior and no offline-execution claim

If CodeMirror is absent at boot, the app checks `window.CodeMirror` before `loadState()`/editor
creation, shows a single `role=alert` panel explaining that network access is required on first load,
initializes no editors or notebook UI, and leaves `localStorage` untouched. A reload with the
dependency restored boots normally. This is **not** an offline-execution feature and the app makes
**no offline-execution claim**: optional dependencies keep their fail-closed/lazy errors. True
CDN-denied operation is outside the verified matrix; S6-15 uses a labeled route-abort boot fixture.
A partial failure where only the core CodeMirror file is missing while modes/addons still load also
shows the panel, inerts the background and leaves storage untouched; the mode scripts themselves throw
`CodeMirror is not defined` before the inline guard runs, which is third-party script noise, not an
app error.

### 7.5 SRI and CSP decision (this phase)

Subresource Integrity and a strict Content-Security-Policy are **evaluated but not adopted** in this
phase. SRI would require maintaining per-file hashes and correct CORS for every cross-origin asset;
a single wrong hash would silently brick boot, and the current pinned CDN URLs already provide
version stability. A top-level CSP would need an allow-list plus `unsafe-inline`/`unsafe-eval` for the
single-file inline application and its sandboxed runner, and its interaction with `file://` would need
its own portability proof; adopting it as part of defect remediation would risk the required single-file
`file://` matrix. The dependency panel, pinned versions and existing fail-closed checks remain the
control. Any SRI/CSP adoption is separate, separately tested work, not a blanket dependency upgrade.

### 7.6 Phase 5 non-guarantees

- No full WCAG conformance, real screen-reader quality, or accessibility-tree exposure proof beyond DOM
  semantics.
- No offline execution; CDN availability is required on first load.
- WebKit, real OS pickers, real Pyodide/matplotlib/sql.js, and real network-denial behavior remain
  outside the matrix.
- Mermaid/MathJax are not rendering features in this remediation.

## 8. Phase 5 control inventory, permissions and rendering-feature decision

### 8.1 Control inventory (S6-17)

The S6-17 scan is DOM-based and runs on Chromium + Firefox on `file://` and loopback HTTP. Every
interactive control that participates in the Tab order below has a non-empty accessible name, a role
and a non-negative tab index (a real Tab stop); roving tab items (only the active tab is `0`) and
listbox options (selected through `aria-activedescendant`) are intentional exceptions. Container,
label and live rows are asserted for their role/label semantics. Dynamic groups are asserted after
the UI creates them. Status/live elements are listed for completeness even though they are not focus
targets.

| Group | Selector / id | Accessible name source | Role | Keyboard path |
| --- | --- | --- | --- | --- |
| Toolbar | `#btnNewNotebook` | visible text | button | Tab / Enter |
| Toolbar | `#btnLoadExamples` | visible text | button | Tab / Enter |
| Toolbar | `#btnOpenNotebook` | visible text | button | Tab / Enter |
| Toolbar | `#btnSaveNotebook` | visible text | button | Tab / Enter |
| Toolbar | `#btnExportMenu` | visible text + `aria-haspopup` | button | Tab / Enter / ArrowDown |
| Toolbar | `#btnRunAll` | visible text | button | Tab / Enter |
| Toolbar | `#btnClearAllOutputs` | visible text | button | Tab / Enter |
| Toolbar | `#btnToggleWidth` | visible text + `aria-pressed` | button | Tab / Enter |
| Toolbar | `#btnToggleVarInspector` | visible text + `aria-expanded` | button | Tab / Enter |
| Toolbar | `#btnCommandPalette` | `aria-label` | button | Tab / Enter |
| Toolbar | `#btnThemeToggle` | `aria-label` (updates with theme) | button | Tab / Enter |
| Toolbar | `#fileInput` | `aria-label` | button (file) | picker path |
| Tabs | `#tabsList` | `aria-label` | tablist | Tab enters the roving tab |
| Tabs | `#btnAddTab` | `aria-label` | button | Tab / Enter |
| Tabs | `.tab-item` | `aria-label` (notebook name) | tab, roving `tabindex` | Arrow / Home / End / Enter / Space |
| Tabs | `.tab-close` | `aria-label` (per notebook) | button | Tab / Enter |
| Quick add | `.quick-add-btn[data-lang]` | visible text (8 languages) | button | Tab / Enter |
| Installer | `#pkgInstallInput` | `aria-label` | textbox | Tab / type / Enter |
| Installer | `#btnInstallPkg` | visible text | button | Tab / Enter |
| Cell | `.cell-run-btn` | `aria-label` (cell number) | button | Tab / Enter |
| Cell | `.cell-lang-select` | `aria-label` (cell number) | combobox | Tab / Arrow / type |
| Cell | `.cell-action-btn` | `aria-label` (action + cell number) | button | Tab / Enter |
| Export menu | `#exportDropdown [role="menuitem"]` | visible text | menuitem | Arrow / Home / End / Enter / Space / Esc |
| Export menu | `#exportHtml` / `#exportIpynb` / `#exportJson` / `#exportMarkdown` | visible text | menuitem (`tabindex=0`) | Arrow / Enter / Space / Esc |
| Inspector | `#varInspectorDrawer` | `aria-label` region | region | toggle from toolbar |
| Inspector | `#btnRefreshVars` | visible text | button | Tab / Enter |
| Inspector | `#btnCloseVarInspector` | `aria-label` | button | Tab / Enter / Esc |
| Error log | `#errorLogDrawer` | `aria-label` region | region | toggle from status |
| Error log | `#btnClearErrorLog` | visible text | button | Tab / Enter |
| Error log | `#btnCloseErrorLog` | `aria-label` | button | Tab / Enter / Esc |
| Error rows | `[data-error-action]` (copy/dismiss) | `aria-label` | button | Tab / Enter |
| Status | `#saveStatusItem` | visible text + live | status | announcement only |
| Status | `#statusErrorIndicator` | `aria-label` | button | Tab / Enter |
| Status | `#statusErrorText` | visible text + live | status | announcement only |
| Status | `#statusPythonRuntime` | visible text + live | status | announcement only |
| Status | `#pyodideBanner` | visible text + live | status | announcement only |
| Status | `#toastMessage` | visible text + live | status | announcement only |
| Palette | `#commandPaletteModal` | none (overlay) | presentation | F1 / Ctrl+K / Ctrl+Shift+P |
| Palette | `.cmd-palette` | `aria-labelledby="cmdPaletteLabel"` | dialog (`aria-modal="true"`) | focus lands in the combobox |
| Palette | `#cmdPaletteLabel` | visible text (“Command palette”, visually hidden) | label | names the dialog |
| Palette | `#cmdPaletteInput` | `aria-label` | combobox | type / Arrow / Enter / Esc |
| Palette | `#cmdPaletteList` | `aria-label` | listbox; options `[role="option"]` | `aria-activedescendant` from the input |

### 8.2 Permission and denial inventory (S6-18)

No new browser permission is requested in Phase 5. The app uses only the surfaces below, and each
denial path is explicit (no false success), per the Phase 1 and Phase 4 contracts.

| Surface | API / trigger | Denial/fallback behavior | Evidence |
| --- | --- | --- | --- |
| Browser storage | `localStorage` on every save | Quota/denial keeps the dirty state, reports failure honestly, keeps edits in memory and offers recovery; no false “saved”. | Phase 1 N1-10 (quota) and FAIL-9 (recovery-key write denied) |
| Clipboard | `navigator.clipboard.writeText` via per-cell/error Copy | Missing API reports unavailable; rejection reports `Copy failed: …`; success only after the promise resolves. | Phase 4 S5-24a/b/c |
| Open file picker | `showOpenFilePicker` | Cancel is silent; a non-cancel error is logged and falls back to the hidden file input; no partial import. | Phase 4 S5-25/25b |
| Save file picker | `showSaveFilePicker` | Cancel is silent; a non-cancel error falls back to a download; if that fails, `Save failed: …` and the unsaved flag stays set. | Phase 4 S5-26 |
| Downloads | Blob/object URL/anchor | Success only after the click attempt; forced failures show `Export failed: …`/`Save failed: …`; the object URL is revoked. | Phase 4 S5-23/23b/23c |
| Essential CDN | CodeMirror at boot | Missing core shows the non-destructive dependency panel and stops before storage; a partial core-only failure still fails closed (documented page-error noise). | Phase 5 S6-15 |
| Optional CDN | js-yaml/marked/DOMPurify/Pyodide/sql.js | Lazy/fail-closed errors; no host fallback and no unsanitized render. | Phase 2/3 rows |
| Not requested | notifications, geolocation, camera/mic, display capture, persistent storage, directory picker, Permissions API | The source contains no call to these APIs; the S6-18 guard asserts their absence. | Phase 5 S6-18 |

### 8.3 Mermaid/MathJax decision (S6-20)

Mermaid and MathJax are **not implemented** and are **not** part of this remediation. A fence whose
info string is `mermaid` (or any other language) is rendered as ordinary code inside `<pre><code>`;
no Mermaid/MathJax dependency, script, global or stylesheet is loaded, and their absence introduces no
console error. Rendering parity is a separate feature milestone that requires explicit approval, a
pinned dependency and its own trust/threat analysis before it is added. The current behavior is
covered by S6-09 and S6-20.
