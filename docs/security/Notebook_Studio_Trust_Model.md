# Notebook Studio — trust model (Phase 2, P2-A baseline)

Status: **P2-A implemented, pending QA/audit** (coder batch of December 2, 2026; branch
`wp/phase1`; implementation record:
`docs/remediation/Notebook_Studio_Phase2A_Implementation_Record.md`). Remediated after the QA/QC
review (`PASS WITH FINDINGS`, commit `5024106`) and remediated after the independent auditor
decision (`APPROVE WITH FINDINGS`, commit `5f6a51a`; AUD-P2A-01/-02/-03/-04 remediated here).
Current application blob (AUD-P2A-01/-04 remediation): `70c1af89a2164a1ae6ea693cbfdf07a02c301481`.
The boundaries below are implemented for N02 (CSS host injection), N03 (output snapshot/restore/
export), N12 (Markdown fail-closed), N14 (error-log injection) and the resize-message bounds, and
are covered by `tests/phase2-security.spec.js` (S2-01..S2-12) on Chromium + Firefox, `file://` +
loopback HTTP. No security guarantee is declared until the independent QA/QC re-run and auditor
decision; for JavaScript execution, the P2-B batch remains open.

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
| JavaScript | explicit Run only | P2-B: isolated sandboxed runtime (opaque origin) with a narrow message API; today: host realm — **P2-B must close this** | P2-B: none beyond the message API; today: full |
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

- P2-A does **not** isolate JavaScript execution; that is P2-B. Until then, running a JavaScript cell is
  equivalent to running code in the page realm.
- A sandboxed HTML iframe can still make network requests and consume CPU/memory; P2-A does not add
  resource limits or a network-denying CSP to HTML previews.
- The native OS file pickers and the CDN-hosted dependencies are outside automated control.
- No claim is made about browsers or origins outside the committed Chromium + Firefox matrix.
- Security is established by the Phase 2 runtime fixtures, not by this document.
