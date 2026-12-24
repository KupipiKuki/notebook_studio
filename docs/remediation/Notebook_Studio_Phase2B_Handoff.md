# Notebook Studio — Phase 2 P2-B handoff (N01 JavaScript execution isolation)

Prepared December 2, 2026 (orchestrator → coder).
Repository: `C:\Git\notebook_studio`, branch `wp/phase1`, starting HEAD
`36865c9` (P2-A approved by the independent auditor; **G2 not declared**).
Governing plan: `notebook_studio_remediation_plan.md` §5 Phase 2 / G2 and §12. Trust contract:
`docs/security/Notebook_Studio_Trust_Model.md`.

This is **P2-B only**: N01, the JavaScript execution realm. P2-A (N02, N03, N12, N14, resize
bounds) is closed and must not regress. This batch **intentionally changes** the JavaScript cell
compatibility contract; the changes are enumerated in §7 and must be documented, not hidden.

## 0. Binding constraints

- Single-file HTML distribution; no new runtime dependencies; no build step; keep the IIFE closed
  (no new `window.*` test hooks). `MessageChannel`/`MessagePort` are web platform APIs, not a
  dependency.
- Do **not** modify `notebook_studio_remediation_plan.md`, `tests/fixtures/rollback-baseline.html`,
  prior audit reports, or any prior QA/QC report.
- Do **not** change storage key names, the Studio Bus transfer contract, `schemaVersion`, the
  structured `outputModel` contract, the Python/SQL engines, the native save/open flows, or add
  output persistence.
- Do **not** weaken, skip, delete or relax an existing assertion. Every existing test (Phase 1,
  P2-A security, QA strengthening, rollback) must keep passing unchanged. If a fixed-sleep test is
  flaky only because of the extra message hop, report it and propose a test-only wait increase; do
  not change the assertion.
- Tests use fresh browser contexts and synthetic fixtures only; never clear real browser storage.
- Do **not** push, merge, open a PR, reset, clean, stash, or switch branches.
- The coder does not self-approve. QA/QC and an independent auditor must issue decisions before G2.

## 1. Current vulnerable path (source-confirmed on the starting HEAD)

| Finding | Current path | Required outcome |
| --- | --- | --- |
| N01 | `executeJavaScript` (~3170) builds `new Function('console', 'nbVars', 'return (async () => {…})();')` and calls it with `window.nbVars` (~3201-3202). User/imported/transferred JS runs in the app's page realm: it can read/write host `localStorage`, cookies, the DOM, app globals, and the network. | JavaScript runs only in a sandboxed, opaque-origin iframe with a restrictive CSP and a narrow `MessagePort` protocol. No host-realm execution path remains. |
| Inspector | `updateVariableInspector` (~3583) reads `window.nbVars` directly. | The inspector reads a parent-side snapshot of the sandbox `nbVars`; the host has no `window.nbVars`. |
| Trust cue | JS cells look identical to Python/SQL cells; the Run button is the only signal. | JS cells carry a visible `sandboxed` badge and an isolated-run tooltip. Clicking Run (or Run All/Shift+Enter) is the explicit authorization; nothing auto-runs. |

## 2. Security goal and non-goals

**Goal:** a hostile JavaScript cell — whether typed, imported from `.nb`/`.ipynb`, or delivered by
the Studio Bus — cannot read or mutate the host document, host storage/cookies, app globals, or the
host network when the user deliberately runs it. It still produces console output, an `Out:`
value, errors, and persistent `nbVars` visible to the inspector.

**Non-goals (documented residuals, not silently claimed):**

- No CPU/time/memory limit. A runaway JS cell can still block the main thread (Phase 3 covers
  timeouts/cancellation). Isolation is about data reach, not availability.
- No protection against the user deliberately running malicious code that only harms its own
  output; the cell shares its realm with the runner bootstrap and can interfere with its own
  protocol messages. It cannot reach the host.
- No guarantee against browser-level CSP gaps (for example WebRTC, DNS prefetch). The cell has no
  host secrets to exfiltrate; it can only exfiltrate data it created or that the user placed in
  `nbVars`.
- No WebKit coverage (outside the committed matrix); real Pyodide/matplotlib remain blocked as in
  P2-A.

## 3. Design: sandboxed runner realm (iframe, not worker)

**Why an iframe, not a Web Worker:** JavaScript cells are a DOM-capable scratchpad (`document`,
`window`, `setTimeout`, `Promise`). A worker has no DOM and would break ordinary cells. A worker
also cannot carry a per-document CSP meta tag, so network blocking would be weaker. The sandboxed
iframe gives an opaque origin (no host DOM/storage access), a real `document` for the cell, and a
CSP meta tag that blocks network egress.

**Realm lifetime:** one long-lived runner iframe per app page, created at boot (pre-warm) and kept
at `document.body` level (never inside `#cellsList`, never removed by `renderCells`). It is shared
by all notebooks in the session, matching today's app-wide `window.nbVars`. A reload creates a new
realm and resets `nbVars` (today's behavior).

**Frame construction:**

```js
iframe.setAttribute('data-nb-js-runner', '1');
iframe.setAttribute('sandbox', 'allow-scripts');   // never allow-same-origin
iframe.setAttribute('aria-hidden', 'true');
iframe.tabIndex = -1;
iframe.style.cssText =
  'position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0;';
iframe.srcdoc = buildJsRunnerSrcdoc();
document.body.appendChild(iframe);
```

`buildJsRunnerSrcdoc()` returns a static bootstrap document (no user code interpolated). It must
include, before the bootstrap script:

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'">
```

`'unsafe-inline'` is required for the bootstrap; `'unsafe-eval'` is required for `new Function`.
No host source is allowed, so external scripts, `import()`, fetch/XHR/WebSocket/beacon, images,
fonts, media, frames and workers are blocked by the CSP. If a target browser does not enforce the
CSP meta in `srcdoc` (S3-04 will show it), switch the runner document to a `blob:` URL with the
same meta tag and `sandbox="allow-scripts"`; **do not** remove the CSP or fall back to host
execution. Report the browser and evidence.

**Boot handshake (private port, no shared window channel):**

1. The bootstrap runs, sets `window.nbVars = {}` (inside the sandbox), and posts
   `{ channel: 'nb-js-runner', type: 'hello' }` to `window.parent` with target origin `'*'`.
2. The host listener accepts the hello only when
   `e.source === jsRunnerFrame.contentWindow`. It creates a `MessageChannel`, keeps `port1`, and
   posts `{ channel, type: 'init' }` to the frame with `[port2]` in the transfer list.
3. The frame validates `e.source === window.parent`, `e.data.channel`, `e.data.type === 'init'`
   and `e.ports[0]`; it removes its window listener, adopts `port2`, binds
   `post = port.postMessage.bind(port)` **before any user code runs**, and posts
   `{ channel, type: 'ready' }` on the port.
4. The host resolves the ready promise when `ready` arrives on `port1`, and clears the boot timer.
   Boot timeout: **10 seconds**, then reject with
   `JavaScript sandbox failed to start (isolated execution unavailable)`.
5. All later host→frame and frame→host messages use the private port. The host ignores window
   `message` events that are not the validated `hello`; a sibling HTML preview cannot inject a
   result, and user code cannot observe run ids or forge results on the window channel.

**Frame-side hardening:** capture `JSON.stringify`, `String`, `Object.keys`, `Array.isArray`,
`Promise.resolve`, `Array.prototype.join` and the bound port `post` before user code runs; use the
captured references in the harness. Initialize `window.nbVars = {}` once. Do not expose the port or
the harness on `window`.

**Realm death:** after `ready`, attach an iframe `load` listener. A later `load` means the cell
navigated/reloaded the frame; mark the runner dead, reject all pending runs with
`JavaScript sandbox was terminated; reload the page`, and reject future runs (no host fallback, no
silent recreate that would lose `nbVars`). The initial `srcdoc` load is not a death.

## 4. Narrow message protocol

All messages carry `channel: 'nb-js-runner'` and are sent over the private port (except the
one-time window `hello`/`init`).

| Direction | Message | Shape |
| --- | --- | --- |
| frame → host | hello | `{ channel, type: 'hello' }` |
| host → frame | init | `{ channel, type: 'init' }` + transferred `MessagePort` |
| frame → host | ready | `{ channel, type: 'ready' }` |
| host → frame | run | `{ channel, type: 'run', id: string, code: string }` |
| host → frame | vars | `{ channel, type: 'vars', id: string }` |
| frame → host | result | `{ channel, type: 'result', id, logs, logsTruncated, hasResult, resultText, resultTruncated, error, vars, varsTruncated }` |
| frame → host | vars | `{ channel, type: 'vars', id, vars, varsTruncated }` |
| frame → host | runtime-error | `{ channel, type: 'runtime-error', message: string }` |

**Frame execution (`run`):**

```js
var logs = [];
var consoleObj = {
  log:   function() { push('stdout', joinArgs(arguments)); },
  warn:  function() { push('stdout', '⚠️ ' + joinArgs(arguments)); },
  info:  function() { push('stdout', 'ℹ️ ' + joinArgs(arguments)); },
  error: function() { push('stderr', '❌ ' + joinArgs(arguments)); },
  table: function(arg) { push('stdout', String(_JSON_stringify(arg, null, 2))); }
};
var runner = new Function('console', 'nbVars', 'return (async () => {\n' + code + '\n})();');
var p = runner(consoleObj, window.nbVars);
_Promise_resolve(p).then(function(result) {
  var hasResult = result !== undefined;
  postResult({ logs: logs, hasResult: hasResult,
              resultText: hasResult ? formatJsArg(result) : '',
              error: null });
}, function(err) {
  postResult({ logs: logs, error: { message: errMsg(err) } });
});
```

- `formatJsArg` and `joinArgs` must reproduce today's formatting exactly:
  objects → `JSON.stringify(arg, null, 2)` (fall back to `String(arg)` on throw), everything else
  → `String(arg)`, multiple console args joined with a single space.
- `errMsg(err)` → `err && err.message ? String(err.message) : String(err)`, guarded by try/catch.
- On success, the host appends every log in order, then `Out: <resultText>` when `hasResult`.
- On error, the host updates the vars snapshot and throws `new Error(message)`, so `runCell`'s
  existing catch appends the error and logs it. **Logs are only appended on success**, matching
  current behavior; do not add new behavior in this batch.
- `new Function` construction errors (syntax errors) and synchronous throws are returned as
  `error` exactly like rejected promises.
- Add `window.addEventListener('error', …)` and `('unhandledrejection', …)` in the frame; post
  `runtime-error` with a bounded message. The host logs it as `logError('System', message, '')`,
  preserving today's visibility for floating async errors without host execution.

**Host validation:** accept a `result` only when the `id` is pending; validate every field:
`logs` is an array of `{ tone: 'stdout'|'stderr', text: string }` (drop invalid entries, coerce
text, cap 2000 entries / 200,000 chars total), `hasResult` is boolean, `resultText` is a string
(cap 100,000 chars), `error.message` is a string (cap 10,000 chars), `vars` is an array of
`{ name: string, type: string, preview: string }` (cap 500 entries / 64,000 chars total, strings
capped at 200 chars). A malformed result for a pending id rejects that run with
`JavaScript sandbox returned an invalid result` (fail closed). Ignore duplicate/stale ids (first
response wins). Truncation flags append a single muted note
(`… output truncated (sandbox limit) …`) and, for vars, one synthetic inspector row
(`{ name: '…', lang: 'js', type: 'truncated', preview: 'variable snapshot truncated' }`).

**`nbVars` snapshot:** the frame reads `window.nbVars` at call time. If it is `null`/`undefined`,
return an empty snapshot (do not throw). For each `Object.keys` entry, produce
`{ name, type: typeof value, preview }` using today's preview logic:

```js
function previewOf(v) {
  var p;
  try { p = _JSON_stringify(v).slice(0, 80); }
  catch (e) { p = _String(v).slice(0, 80); }
  return p === undefined ? _String(v).slice(0, 80) : p;
}
```

The host maps each entry to `{ name, lang: 'js', type, preview }` and stores it in
`jsVarSnapshot`. The inspector reads that snapshot; the host never reads a live `window.nbVars`.

**Inspector refresh:** `updateVariableInspector` (already async) awaits
`requestJsVarsSnapshot()` before rendering. If the runner is not booted, or the port does not
answer within 1000 ms, it falls back to the last `jsVarSnapshot`. This keeps the inspector honest
for asynchronous `nbVars` mutations (for example `setTimeout(() => nbVars.x = 1, 50)`) after a
refresh, without hanging the drawer.

## 5. Host integration

### 5.1 `executeJavaScript`

Replace the host `new Function` path entirely:

```js
async function executeJavaScript(code, ctx) {
  const res = await runInJsSandbox(code);
  if (res.vars) {
    jsVarSnapshot = res.vars;
    jsVarSnapshotTruncated = !!res.varsTruncated;
  }
  if (res.error) {
    throw new Error(res.error.message);
  }
  res.logs.forEach(function(l) { ctx.append(l.text, l.tone); });
  if (res.logsTruncated) ctx.append('… output truncated (sandbox limit) …', 'stdout');
  if (res.hasResult) {
    ctx.append('Out: ' + res.resultText, 'return');
  }
}
```

`runInJsSandbox(code)` awaits `ensureJsRunner()`, allocates a unique id, registers the pending
resolver, and posts `{ channel, type: 'run', id, code }` over `jsRunnerPort`. It rejects if the
runner is dead, detached, or failed to boot. **There must be no host-realm `new Function`,
`eval`, or `Function` fallback anywhere.**

### 5.2 Runner lifecycle

- Pre-warm at boot: `ensureJsRunner().catch(function() {})` after the app bindings are installed.
  A boot failure is silent at boot and surfaces as a clear error on the first JS run.
- `ensureJsRunner()` is idempotent (one promise, one frame, one port). Do not retry after a
  rejection (fail closed).
- The frame lives at `document.body` level with the offscreen inline style above; `renderCells`,
  tab switches, imports, and output clears must not remove it.
- Do not create a second frame for concurrent runs. One realm, per-run ids, concurrent dispatch
  (the frame runs each async IIFE independently), first response per id wins.

### 5.3 Inspector and trust UI

- Remove `window.nbVars = window.nbVars || {}` from the host and every **host-realm** read of
  `window.nbVars` (the bootstrap's `window.nbVars` is sandbox code inside the srcdoc string and
  must stay). Keep the Python introspection block unchanged.
- JS cell header: add
  `<span class="cell-sandbox-badge" title="Runs in an isolated sandbox: no access to this page DOM, storage, or network">sandboxed</span>`
  inside `.cell-header-left` for `language === 'javascript'` only. Add a small CSS rule using the
  existing `--text-muted`/`--border` variables. Keep the title attribute free of apostrophes so it
  can be inserted in the existing header string without escaping.
- JS run button title: `Run Cell in isolated sandbox (Shift+Enter)`.
- No confirmation dialog. Clicking Run, Run All, or Shift+Enter is the explicit authorization;
  loading, importing, restoring, or transferring a notebook must never execute a JS cell. The
  badge plus the isolated realm makes the trust boundary visible without a per-run modal.

### 5.4 What must not change

`createOutputContext`, `renderOutputBlock(s)`, the `outputModel` block union, `saveState`,
`toPersistedCell`, `exportHtml`, `exportJson`, the Markdown sanitizer, the CSS/HTML preview
builders, the error log, the resize handler, the Studio Bus, and the storage schema. The runner
frame is a third iframe with its own data attribute; it must not be picked up by the
`.html-preview-frame` / `.css-preview-frame` selectors or the resize handler.

## 6. `nbVars` contract

| Behavior | Before | After |
| --- | --- | --- |
| Storage | host `window.nbVars` object | sandbox `window.nbVars` object; no host global |
| Cross-cell persistence | yes, app-wide | yes, app-wide (same realm across notebooks) |
| Functions/classes/instances | persist by reference | persist by reference inside the sandbox |
| Reload | resets | resets (new realm) |
| Inspector | live host object | sandbox snapshot after each run + on-demand refresh (1 s fallback) |
| Host code access | any host script could read it | impossible; only the inspector snapshot crosses the boundary |
| Export/persistence | never persisted | never persisted |

## 7. Explicit compatibility changes (must be documented)

1. JS cells run in an opaque-origin sandbox; they cannot read or write the host DOM,
   `localStorage`, `sessionStorage`, cookies, IndexedDB, caches, or app globals.
2. The host `window.nbVars` no longer exists. Inside a cell, `nbVars` and `window.nbVars` are the
   sandbox object; it persists across runs and notebooks in the session and resets on reload.
3. Network access from JS cells is blocked by CSP: `fetch`, XHR, WebSocket, `EventSource`,
   `sendBeacon`, `import()`, images/fonts/media, workers and external scripts fail. This is
   stricter than before.
4. Modal dialogs (`alert`/`confirm`/`prompt`), popups (`window.open`), downloads, and top-level
   navigation are unavailable (sandbox without those permissions).
5. `document` inside a cell is the sandbox document, not the app document; elements created there
   are not host nodes.
6. The inspector reflects the sandbox state at the end of the last run and on refresh (with a 1 s
   fallback); asynchronous mutations after a run are visible after the next refresh/run.
7. Console formatting, `Out:` formatting, error messages, and the drop-logs-on-error behavior are
   unchanged.
8. A runaway/infinite-loop cell can still block the main thread (no timeout in this batch); this
   is a Phase 3 item.
9. The sandbox realm is shared with user code; user code can interfere with its own run protocol
   (for example by patching prototypes). It cannot reach the host. Do not claim more than this.

## 8. Failure modes (fail closed)

| Failure | Required behavior |
| --- | --- |
| CSP/browser blocks the bootstrap or the port handshake | 10 s boot timeout → every JS run shows `JavaScript sandbox failed to start (isolated execution unavailable)`, logs the error, and **never** runs in the host. |
| `new Function`/eval blocked by CSP | the frame returns an error; the cell shows it and the error log records it; no host fallback. |
| Malformed/duplicate/stale port message | malformed → reject that run; duplicate/stale → ignore; never crash the app. |
| Runner frame navigated/reloaded by cell code | mark dead, reject pending/future runs with `JavaScript sandbox was terminated; reload the page`; no host fallback. |
| Frame detached | reject with `JavaScript sandbox is unavailable`; no host fallback. |
| Oversized logs/result/vars | truncate with the documented note; do not freeze or throw. |

## 9. Required tests — `tests/phase2b-js-isolation.spec.js`

Run every origin-dependent row on both `file://` and loopback HTTP, Chromium and Firefox, in fresh
contexts with synthetic storage. `trackErrors(page, origin, extraAllow).expectNone()` at the end
of each page test; the only permitted `extraAllow` entries are the CSP-refusal strings caused by
S3-04's deliberate probes (`'Content Security Policy'`, `'Content-Security-Policy'`,
`'Refused to connect'`, `'Refused to load'`). If another row produces an expected browser refusal
console line that cannot be caught (for example an opaque-origin IndexedDB message), use a narrow,
documented, row-scoped allowance for that exact string — never a broad allowlist that could hide
an app error. No `.skip`/`.only`; blocked ≠ passed.

| ID | Required coverage |
| --- | --- |
| S3-01 | Host realm isolation. Seed a JS cell that attempts `parent.__pwned = 1`, `parent.document`, `top.document`, `document.cookie`, `localStorage.setItem('nb_pwned','1')`, `localStorage.getItem('np_notebook_state')`, and counts host `.notebook-cell`s. Assert each attempt is caught/blocked, `window.__pwned` is undefined, the host DOM/cell count is unchanged, `nb_pwned` is absent, `np_notebook_state` is byte-identical, and `parent !== window` inside the sandbox. Set a synthetic host cookie first (HTTP) and assert the cell cannot read it. |
| S3-02 | Storage isolation. Seed `np_notebook_state` plus `np_p2b_sentinel: 'keep'`. The cell probes `localStorage`, `sessionStorage`, `document.cookie`, `indexedDB.open` and `caches` (guarded). Assert every probe is blocked (no success marker), the sentinel and notebook state are unchanged, and no new `np_` keys exist. |
| S3-03 | DOM isolation. The cell creates a marker with `document.createElement('div'); marker.id = 'sandbox-dom'; document.body.appendChild(marker);` (do **not** assign `document.body.innerHTML`, which would destroy the app on the pre-fix control), then returns host `.notebook-cell` count, `typeof showToast`, and whether `#cellsList` exists. Assert the sandbox sees 0 cells, `undefined` app globals and no `#cellsList`; the host still has its cells/app and no `#sandbox-dom`; the host title/body is unchanged. |
| S3-04 | Network egress blocked. Reset the harness egress counter. The cell probes `fetch`, `XMLHttpRequest`, `navigator.sendBeacon`, `new Image().src`, and `import()` against the loopback harness URL. Assert none resolved successfully and the harness recorded **zero** hits (fetch/XHR/beacon/image/import). This row is the CSP proof; it fails on the pre-P2-B app. |
| S3-05 | Console/result/error compatibility. Run `console.log('A', 1, {x:1}); console.warn('W'); console.info('I'); console.error('E'); console.table([{a:1}]); return {ok:true};` and assert the exact lines/prefixes, `Out: {\n  "ok": true\n}`, the `output-stdout`/`output-stderr`/`output-return` classes, an async `return 5` → `Out: 5`, `throw new Error('boom')` → `boom` + `[!]` + an error-log entry, `throw 'plain'` → `plain`, and a syntax error → a reported error. Assert no host effects and no pageerror. |
| S3-06 | `nbVars` persistence/isolation. Cell 1 sets `nbVars.count`, `nbVars.obj`, `nbVars.fn` and returns `1,true` (via `window.nbVars === nbVars`); cell 2 returns `2,1,42`; re-running cell 1 returns `3,true`. Assert host `window.nbVars`/`window.count`/`window.fn` are undefined. Switch notebooks and assert the same `nbVars` is shared. Reload and assert `typeof nbVars.count` is `undefined`. |
| S3-07 | Inspector. Open the drawer, run a cell setting `nbVars.alpha = 1`, `nbVars.beta = {b:2}`, `nbVars.gamma = function(){}` and a key named `<img src=x onerror=window.__ix=1>`; assert rows for each with lang `js`, correct types/previews, no `<img>` and no `__ix`. Assert the host `window.nbVars` is undefined. Schedule `setTimeout(() => nbVars.late = 7, 50)`, click Refresh, and assert `late` appears (the 1 s snapshot query). Close/reopen and assert the rows persist. |
| S3-08 | Protocol/source validation. An HTML preview script posts forged `nb-js-runner` `hello`/`result`/`vars` messages to the parent. Assert the app ignores them (no output corruption, no new error-log row), the runner frame count stays 1, the runner frame is at body level with `sandbox="allow-scripts"` (no `allow-same-origin`), `aria-hidden="true"`, offscreen, and a subsequent JS run still works. |
| S3-09 | Fail-closed boot. With `HTMLIFrameElement.prototype.srcdoc` set to a no-op via `addInitScript`, run a JS cell whose code is `try { parent.__pwned = 1; } catch (e) {} return 'RAN';` (it would set a host marker if executed in the host realm). Assert the output shows `JavaScript sandbox failed to start`, the prompt is `[!]`, the error log has an entry, and `window.__pwned` is undefined (no fallback). This is the slow row (boot timeout). |
| S3-10 | Import/transfer never auto-run. Seed a notebook containing `try { parent.__importRun = 1; } catch (e) {} return 'IMPORTED';` and a Studio Bus transfer queue with the same pattern using `__transferRun`. Load the app; assert the cells appear, no output exists, and neither host marker is set. Run the imported cell explicitly; assert it returns `IMPORTED` and the host markers remain undefined (the sandbox catches the writes; on the pre-fix app the writes succeed and the row fails). |
| S3-11 | Concurrent attribution. Two JS cells: A waits 150 ms then logs `A-DONE`/returns `A`; B logs `B-DONE`/returns `B`. Click both run buttons without awaiting; wait for both prompts to leave `[*]`; assert each cell has only its own logs and `Out:` value (no cross-attribution). |
| S3-12 | Source guard (static, origin-independent). Read `scripts/notebook-studio.html` and assert: the `executeJavaScript` body contains `runInJsSandbox` and no `new Function`; `window.nbVars = window.nbVars || {}`, `Object.keys(window.nbVars)` and `runner(customConsole, window.nbVars)` are absent; `data-nb-js-runner`, `MessageChannel`, `port1`/`port2`, `default-src 'none'`, `'unsafe-eval'`, and `jsVarSnapshot` are present; the runner builder's sandbox value is exactly `allow-scripts` and no `sandbox` attribute value anywhere includes `allow-same-origin` (comments may mention it); the window `message` handler validates `e.source === jsRunnerFrame.contentWindow` for the hello. `window.nbVars` may remain only inside `buildJsRunnerSrcdoc` (assert by extracting that builder). QA/auditor still inspect the source manually. |

### 9.1 Fixtures and helpers

- Reuse the P2-A `cell()`/`workspace()` fixture pattern; seed with `h.seedStorage` before
  `page.goto`; use `h.waitForApp`, `h.switchToTab`, `h.readStorage`.
- Add a spec-local `runCellAndWait(page, index)` that clicks the real run button and waits for the
  cell prompt to leave `[*]` (use `expect.poll`, no fixed sleeps).
- Add to `tests/helpers.js` (test infrastructure, labeled):
  - `/__egress` and `/egress.js` routes in `startHttpServer`, incrementing a per-worker counter,
    returning `204`/JS with `Access-Control-Allow-Origin: *` and `Cache-Control: no-store`;
  - `egressHits()` and `resetEgressHits()`.
  The routes must be checked before the default app response. This is not an app dependency.
- Do not add app test hooks. The `data-nb-js-runner` attribute is a stable DOM marker, not a
  functional hook.

### 9.2 Negative control (required)

Extract `36865c9`'s app byte-exactly (the pre-P2-B app) and run the new spec with `NB_APP_PATH`:

```powershell
cmd /c "git show 36865c9:scripts/notebook-studio.html > %TEMP%\nb-p2b-prefix.html"
git hash-object %TEMP%\nb-p2b-prefix.html   # must equal git rev-parse 36865c9:scripts/notebook-studio.html
$env:NB_APP_PATH = "$env:TEMP\nb-p2b-prefix.html"
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
```

Expected pre-fix failures: S3-01, S3-02, S3-03, S3-04, S3-06, S3-07, S3-08, S3-09, S3-10, and
S3-12. S3-05 (console semantics) and S3-11 (concurrent attribution) are expected pre-green
regression guards. Record the actual classification; do not alter tests to make the pre-fix run
green. The app must boot (zero boot timeouts); the `NB_APP_PATH` banner must be visible.

## 10. Documentation and reporting

Create/update:

1. `docs/security/Notebook_Studio_Trust_Model.md` — after the code lands, mark N01
   “P2-B implemented, pending QA/audit”; describe the sandbox, the private port, the CSP, the
   `nbVars` snapshot, the explicit compatibility changes, and the residuals (availability,
   in-realm interference, WebRTC/DNS, WebKit, Pyodide blocked).
2. `docs/remediation/Notebook_Studio_Phase2B_Implementation_Record.md` — change register
   (finding → file/function → behavior), compatibility changes, app identity (blob, CRLF/LF bytes,
   SHA-256, line count), test inventory, per-browser/per-origin matrix results, stability,
   negative control, inline-syntax result, residuals.
3. `docs/audit/Notebook_Studio_Phase2B_QAQC.md` — QA/QC report (created by QA, not the coder).
4. `docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md` — independent auditor decision
   (created by the auditor, not the coder).
5. `docs/remediation/Notebook_Studio_Cycle_Log.md` — one line for this batch.

Do not modify the pinned plan, the rollback fixture, or the P2-A records/reports. G2 is not
declared by the coder; it follows the auditor's P2-B decision.

## 11. Evidence commands

Run from `C:\Git\notebook_studio`:

```powershell
# P2-B spec (both origins are inside the spec; both browsers):
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list

# P2-A regression specs:
npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list
npx playwright test tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list

# Full regression matrix:
npx playwright test --project=chromium --project=firefox --reporter=list

# Stability (P2-B rows; no skips):
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list

# Rollback compatibility:
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list

# Test inventory:
npx playwright test --list

# Inline script syntax:
node tests/check-inline-syntax.mjs
node --check tests/check-inline-syntax.mjs
```

Record exact pass/fail counts per browser and origin, not just a total. For the app identity:

```powershell
git rev-parse HEAD
git rev-parse HEAD:scripts/notebook-studio.html
(Get-FileHash scripts/notebook-studio.html -Algorithm SHA256).Hash
(Get-Item scripts/notebook-studio.html).Length
(Get-Content scripts/notebook-studio.html | Measure-Object -Line).Lines
```

Also record the LF-normalized hash/byte count and scoped `git diff --check` (app/tests/config/CI;
the pinned plan and rollback fixture must be unchanged).

## 12. Definition of done (P2-B)

- No host-realm JavaScript execution path remains; `executeJavaScript` goes only through the
  sandbox. The host has no `window.nbVars`.
- Host DOM, storage, cookies, IndexedDB, app globals, and the network are unreachable from a JS
  cell (validated by S3-01…S3-04 and independent probes).
- Console output, `Out:`, error messages, `[!]`, execution counters/timing, and `nbVars`
  persistence (in-session, app-wide, resets on reload) are preserved; the inspector works from the
  sandbox snapshot and refresh.
- The sandbox is fail-closed on boot/port/eval failure; there is no fallback to the host.
- JS cells show the `sandboxed` badge and isolated-run tooltip; loading/importing/transferring
  never auto-runs them; Run/Run All/Shift+Enter is the explicit authorization.
- All S3 rows pass on Chromium + Firefox, `file://` + HTTP; the P2-A and Phase 1 matrices stay
  green; the pre-P2-B negative control shows the targeted failures; no test is skipped/weakened.
- No new dependency, no storage-key/schema/Studio-Bus/output-persistence change, no P2-A
  regression, no pinned-plan/rollback-fixture change.
- The implementation record and trust model are updated; QA and auditor reports exist before G2.

## 13. Stop conditions

Stop and report (do not improvise) if:

- the sandbox/CSP behavior differs between Chromium and Firefox on `file://` such that the
  contract cannot hold (report the exact combination and error; do not weaken the CSP or fall back
  to host execution);
- `new Function`/eval cannot run inside the sandbox under the required CSP in a target browser
  (report; a `blob:` runner document is the only permitted fallback, with the same CSP);
- the private `MessagePort` handshake is unavailable in a target browser (report; a token-validated
  window channel is a fallback only if the source check is proven, and must be documented);
- `nbVars` persistence cannot be preserved without host access (report; negotiate a compatibility
  change rather than silently dropping it);
- an existing test must be weakened or skipped (report; do not);
- a new dependency, build step, or single-file-distribution change would be required (stop);
- any P2-B change would require changing the Studio Bus contract, storage keys/schema, or output
  persistence (stop);
- the boot timeout makes the S3-09 row exceed the global 120 s budget (report; use a local
  `test.setTimeout`, do not weaken the assertion).

## 14. Post-QA addendum (December 2, 2026)

Appended by the coder after the independent QA/QC review of `6df165b`
(`docs/audit/Notebook_Studio_Phase2B_QAQC.md`, PASS WITH FINDINGS, QA-P2B-01…07). §1–§13 above are
unchanged; this addendum records the QA remediation batch resolved on top of it.

**QA-P2B-01 (Medium) — self-navigation egress channel: disclosed + bounded.** The handoff §7 item 3
wording ("network access from JS cells is blocked by CSP") is hereby made precise: the CSP blocks
every enumerated SUBRESOURCE mechanism (`fetch`, XHR, WebSocket, `EventSource`, `sendBeacon`,
`import()`, images/fonts/media, workers, external scripts, iframes), but it does not cover the
runner document's own navigation, and no sandbox flag forbids self-navigation (`navigate-to` is
unimplemented in Chromium and Firefox — no CSP-only fix exists). **Disclosure:** "A JS cell can
navigate its own sandbox frame. When the navigation replaces the frame document (the normal case
for a real target) it issues one outbound request per realm and the load counter then marks the
runner dead. A response that does not replace the document (e.g. 204) still issues the request but
leaves the realm alive, so the request can be repeated by a later run — one request per navigation
attempt, each requiring an explicit user Run. The request can carry only data the cell created or
the user placed in `nbVars`; the opaque origin cannot read host DOM/storage/cookies/app globals;
`referrerpolicy=no-referrer` suppresses the Referer. `navigate-to` is not implemented, so no
CSP-only fix exists." **Hardening:** the runner frame now carries
`referrerpolicy="no-referrer"` (the only frame-attribute change; runtime-verified on all four
browser×origin combinations by the new S3-16 row — the harness records the navigation hit with an
EMPTY Referer header). The trust model and the implementation record use the same wording; S3-16
documents the boundary without endorsing it.

**QA-P2B-02 (Low) — floating async error text restored.** The frame's `runtime-error` messages now
carry a `kind` (`'error'` from the window error listener, `'rejection'` from `unhandledrejection`);
the host logs `Unhandled Promise: <message>` for rejections and the bare message otherwise
(backward-compatible when `kind` is absent). This restores the legacy error-log TEXT; the legacy
`filename:lineno` snippet is NOT carried — the sandbox document is `about:srcdoc`, so host-realm
line numbers would be meaningless. Covered by the new S3-17 row (legacy-faithful; pre-green on the
`36865c9` control).

**Added rows (beyond the §9 minimum):** S3-16 (self-navigation residual boundary for the COMMITTING
case — a document-replacing navigation: one harness hit per realm, empty Referer, fail-closed death,
sticky dead state, no additional hit on a second run,
exactly one runner frame; on the `36865c9` control the `parent === window` guard makes it fail fast
and non-destructively) and S3-17 (floating-error log text). S3-12 was also strengthened (QA-P2B-04):
exactly one `new Function(` call form in the whole app, inside the `buildJsRunnerSrcdoc` slice; no
`eval(` call form; no string-form timers; the complete CSP meta string asserted.

**Addendum amendment:** this §14 was amended by the doc-only correction batch of December 2, 2026
per **QA-P2B-08** (QA re-verification of `c6b1936`): the disclosed request-count bound was corrected
to the committing-vs-non-committing navigation distinction above (§1–§13 untouched).

**QA-P2B-03/05/06/07:** record counts corrected/labelled (QA-P2B-03); the stability flake stands as
environmental with per-attempt figures recorded (QA-P2B-05); the O(messages) error-log DOM work with
the 50-row cap is pre-existing and identical on the pre-P2-B app — Phase 3 availability item
(QA-P2B-06); "a host-side detach of the runner during an in-flight run leaves that run pending
until reload; it is not reachable from cell code (opaque origin) and is a lifecycle/timeout item
for Phase 3" (QA-P2B-07, documentation only).
