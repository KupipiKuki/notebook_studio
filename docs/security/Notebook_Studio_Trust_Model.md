# Notebook Studio — trust model (Phase 2, P2-A + P2-B baseline)

Status: **P2-B implemented; independent QA PASS; independent auditor decision recorded and Gate G2
declared for the committed Chromium + Firefox matrix**
(`docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md`; coder batch of December 2, 2026; branch
`wp/phase1`; implementation record:
`docs/remediation/Notebook_Studio_Phase2B_Implementation_Record.md`). P2-A (N02, N03, N12, N14,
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
  - No CPU/time/memory limit: a runaway cell can still block the main thread (Phase 3).
  - The runner realm is shared with user code; user code can interfere with its own protocol
    messages. It cannot reach the host. **A cell can also sabotage its own realm (e.g. patch
    `Promise.prototype.then`) so its own and later runs never post a result and the prompts stay
    `[*]` until reload (AUD-P2B-04)** — inside this same residual: the host stays responsive, no
    host fallback, other cell languages work, reload restores; a Phase 3 lifecycle/timeout item
    distinct from the host-side detach row below. No fix is claimed.
  - **A host-side detach of the runner during an in-flight run leaves that run pending until
    reload (QA-P2B-07)**: it is not reachable from cell code (opaque origin) and is a lifecycle/
    timeout item for Phase 3.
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
  - No WebKit coverage (outside the committed matrix); real Pyodide/matplotlib remain blocked as in
    P2-A.
- A sandboxed HTML iframe can still make network requests and consume CPU/memory; P2-A does not add
  resource limits or a network-denying CSP to HTML previews.
- The native OS file pickers and the CDN-hosted dependencies are outside automated control.
- No claim is made about browsers or origins outside the committed Chromium + Firefox matrix.
- Security is established by the Phase 2 runtime fixtures, not by this document.
