# Notebook Studio — Phase 2 P2-B implementation record (N01 JavaScript execution isolation)

Coder batch of December 2, 2026 (branch `wp/phase1`, starting HEAD `c971427`, the binding handoff
commit, on top of `36865c9` — P2-A approved). Spec:
`docs/remediation/Notebook_Studio_Phase2B_Handoff.md`. Governing plan:
`notebook_studio_remediation_plan.md` §5 Phase 2 / G2. **The coder does not declare G2 and does not
self-approve; QA/QC and the independent auditor decide.**

## 1. Change register (finding → file/function → behavior)

| Finding | File / function | Change |
| --- | --- | --- |
| N01 | `scripts/notebook-studio.html` — `executeJavaScript` | Rewritten: the host no longer builds or calls `new Function`. It calls `runInJsSandbox(code)`, awaits a validated `result` message from the sandbox realm, updates the `jsVarSnapshot`, appends logs / the `Out:` line (success) or throws `new Error(res.error.message)` (error, so `runCell`'s existing catch renders `[!]`, the error line and the error-log entry unchanged). No host-realm `new Function`/`eval`/`Function` fallback exists anywhere. |
| N01 | `scripts/notebook-studio.html` — new sandbox machinery section (`buildJsRunnerSrcdoc`, `ensureJsRunner`, `runInJsSandbox`, `handleJsRunnerPortMessage`, `validateJsResult`, `sanitizeJsVarRows`, `requestJsVarsSnapshot`, `markJsRunnerDead`) | Long-lived runner iframe at `document.body` level, pre-warmed at boot (`ensureJsRunner().catch(function() {})` after app bindings), `data-nb-js-runner="1"`, `sandbox="allow-scripts"` (same-origin never granted), `aria-hidden="true"`, `tabIndex = -1`, offscreen 1px (`position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0;`), static `srcdoc` bootstrap carrying `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'">`. |
| N01 | handshake | Frame posts `{channel:'nb-js-runner', type:'hello'}` to `window.parent` (target origin `'*'`); the host accepts it only when `e.source === jsRunnerFrame.contentWindow`, creates a `MessageChannel`, keeps `port1` (its `onmessage` is `handleJsRunnerPortMessage`) and posts `{channel, type:'init'}` with `port2` transferred. The frame validates `e.source === window.parent`, channel/type and `e.ports[0]`, removes its window listener, adopts `port2`, binds `post = port.postMessage.bind(port)` before any user code exists, and posts `ready`. All later run/vars/result/runtime-error traffic uses the private port. Boot timeout 10 s → reject with `JavaScript sandbox failed to start (isolated execution unavailable)`. |
| N01 | frame bootstrap | Static string inside `buildJsRunnerSrcdoc` (no user code interpolated). Captures `JSON.stringify`, `String`, `Object.keys`, `Array.isArray`, `Promise.resolve` (bound), `Array.prototype.join` and the bound `post` before user code can run; initializes `window.nbVars = {}` once; does not expose the port or the harness on `window`. Per-run execution: exact `console` object (log/warn `⚠️ `/info `ℹ️ ` prefixes stdout, error `❌ ` stderr, `table` = `JSON.stringify(arg, null, 2)`), async IIFE wrapper `return (async () => {\n<code>\n})();`, `Out:` formatting (`formatJsArg`: objects → `JSON.stringify(arg, null, 2)` with `String(arg)` fallback, else `String(arg)`, console args joined by single space), `errMsg` = `err && err.message ? String(err.message) : String(err)` guarded, syntax errors and sync throws returned like rejections. `window.addEventListener('error'/'unhandledrejection')` post bounded `runtime-error` messages. |
| N01 | host validation (`validateJsResult` / `sanitizeJsVarRows`) | `result` accepted only for a pending id (first response wins; duplicates/stale ignored). Field validation: `logs` array of `{tone:'stdout'\|'stderr', text:string}` (invalid entries dropped, text coerced, caps 2000 entries / 200,000 chars → `logsTruncated`), `hasResult` boolean, `resultText` string (cap 100,000 → `resultTruncated`), `error` null or `{message:string}` (cap 10,000), `vars` array of `{name,type,preview}` mapped to `{name, lang:'js', type, preview}` (cap 500 entries / 64,000 chars, strings capped at 200 → `varsTruncated`). A malformed result for a pending id rejects with `JavaScript sandbox returned an invalid result`. Truncation appends the muted note `… output truncated (sandbox limit) …` and, for vars, the synthetic inspector row `{name:'…', lang:'js', type:'truncated', preview:'variable snapshot truncated'}`. |
| N01 | realm death / detachment | `load` listener on the runner frame counts loads: the first load is always the bootstrap's own `srcdoc` load (never a death); any later load (cell navigated/reloaded the frame) marks the runner dead, rejects all pending runs with `JavaScript sandbox was terminated; reload the page`, closes the port, logs to the error log, and rejects future runs. No silent recreate, no host fallback. Detached frame → `JavaScript sandbox is unavailable`. |
| Inspector | `updateVariableInspector` | The host `window.nbVars` global is removed (`window.nbVars = window.nbVars \|\| {}` deleted; no host-realm read remains — all `window.nbVars` occurrences live inside the `buildJsRunnerSrcdoc` bootstrap string). The inspector reads the parent-side `jsVarSnapshot`, refreshed after every run (from the run's `result`) and on demand via `requestJsVarsSnapshot()` (1 s timeout, falls back to the last snapshot). Python introspection block unchanged. The synthetic truncated row is appended when flagged. |
| Trust UI | `renderCells` header + CSS | JS cells get `<span class="cell-sandbox-badge" title="Runs in an isolated sandbox: no access to this page DOM, storage, or network">sandboxed</span>` inside `.cell-header-left` (title deliberately free of apostrophes); the JS run button title is `Run Cell in isolated sandbox (Shift+Enter)`. New CSS rule `.cell-sandbox-badge` uses `--text-muted`/`--border`. `langSelect.onchange` keeps the badge and tooltip honest when a cell's language changes. No confirmation dialog — Run / Run All / Shift+Enter is the authorization; loading/importing/restoring/transferring never executes a JS cell. |
| Test infra | `tests/helpers.js` | Added labeled egress-probe routes `/__egress` (204) and `/egress.js` (200, JS) in `startHttpServer`, checked BEFORE the default app response, per-worker counter, `Access-Control-Allow-Origin: *` + `Cache-Control: no-store`; plus `egressHits()` / `resetEgressHits()`. Test infrastructure only — not an app dependency. |
| Tests | `tests/phase2b-js-isolation.spec.js` (new) | Rows S3-01..S3-12 per handoff §9 (the batch's required minimum; the current inventory is S3-01..S3-17 — see §5 — after the pre-QA strengthening batch and the QA/auditor remediation batches); both origins and both browsers, fresh contexts, synthetic storage, no `.skip`/`.only`. Spec-local `runCellAndWait` (prompt reaches running/done via `expect.poll`, then leaves `[*]`; no fixed sleeps). |

Latent bug fixed in P2-B scope: `updateVariableInspector` re-fetched
`document.getElementById('varInspectorEmpty')` on every render, but that element is detached by the
function's own `body.innerHTML = ''` — so any SECOND render of the drawer threw
`Cannot read properties of null (reading 'style')` as an unhandled rejection and left the drawer
empty (pre-existing defect, exposed by S3-07's repeated renders; S3-07 requires repeated renders to
work). Fixed by capturing the static empty-state element once (`varInspectorEmptyEl`).

### 1.1 Pre-QA review fixes (source: pre-QA review of `1eefb88`, December 2, 2026)

| Finding | File / function | Fix |
| --- | --- | --- |
| Blocking: hung run when `JSON.stringify` yields `undefined` | `scripts/notebook-studio.html` — bootstrap `finish()` inside `buildJsRunnerSrcdoc` | `formatJsArg` returns `_JSON_stringify(arg, null, 2)` for non-null objects, and `JSON.stringify` RETURNS `undefined` (does not throw) when an object's `toJSON` returns `undefined` (e.g. `return { toJSON: function() { return undefined; } };`). The unfixed code then evaluated `rt.length` on `undefined` → TypeError inside the promise fulfillment → no `result` message → the host run hung forever with the prompt stuck `[*]` (legacy rendered `Out: undefined`). Fix: `if (typeof rt !== "string") rt = safeString(rt);` before the 100,000-char truncation (`safeString(undefined)` is `"undefined"`, matching legacy `'Out: ' + undefined`). Nothing else changed. |
| Compatibility fidelity: `console.table` matches handoff §4 verbatim | `scripts/notebook-studio.html` — bootstrap `consoleObj.table` | Correction of THIS row's own earlier claim (per QA-P2B-08 review pass and record §7.1): the original `safeString(_JSON_stringify(arg, null, 2))` could **never** swallow a stringify throw — the `TypeError` is raised while EVALUATING the argument `_JSON_stringify(arg, null, 2)`, outside `safeString`'s try/catch — so `console.table(circularObject)` already failed the run on `1eefb88`, identically to legacy. For a `toJSON → undefined` object both variants render `"undefined"`. The `bf4753c` change to the handoff-§4-literal `push("stdout", _String(_JSON_stringify(arg, null, 2)))` is therefore **spec-conformant but behaviourally a no-op**. S3-05's cell 7 is a REGRESSION LOCK (it catches a future implementation that wraps the stringify call in a swallowing handler), not a discriminator against `1eefb88`; the sole discriminating guard for the pre-QA fixes is cell 6 (verified on the byte-exact `1eefb88` app, §7.1). |
| Regression coverage | `tests/phase2b-js-isolation.spec.js` — S3-05 | Two seeded cells appended after cell 5 (no new test row): cell 6 `return { toJSON: function() { return undefined; } };` must render exactly `Out: undefined` with a numeric prompt (`[n]`, not `[!]`, not stuck `[*]` — this cell hangs the unfixed build, no timeout/retry workaround added); cell 7 `var c = {}; c.self = c; console.table(c); return 'AFTER-TABLE';` must fail with `[!]`, an error line, output NOT containing `AFTER-TABLE` (throw propagates), and the cumulative error-log expectation is now exactly `errBefore + 4` (cells 3, 4, 5, 7 — recounted, not loosened). Both cells are legacy-faithful, so S3-05 stays pre-green on the negative control (verified, §7). |
| Stability: test-only wait widening (flake class, no assertion change) | `tests/helpers.js` — `waitForApp`; `tests/phase2b-js-isolation.spec.js` — `waitPromptLeaveRunning` | The first post-fix `--repeat-each=5` run showed 5 Firefox rows timing out: `waitForApp`'s fixed 30 s selector wait (5 rows) and the S3-05 prompt poll (1 row, prompt still `[ ]` after 30 s under a saturated event loop) — the documented QA-P2A-04 CDN boot-budget flake class (page.goto already allows 60 s; identical phase1-persistence timeouts occur on the unchanged Phase 1 code under maximum parallel load). Remedy per the Phase 2 handoff ("test-only wait increase; do not change the assertion"): `waitForApp` 30 s → 60 s (matches the goto budget) and the prompt poll 30 s → 60 s. Pure wait widening; every assertion intact. After the widening: stability 230/230 and a fresh full matrix 362/362 **(figures for the earlier 46-test spec, QA-P2B-03; the current 66-test spec's figures are in §6)**. |

### 1.2 QA remediation batch (source: QA/QC review of `6df165b`, QA-P2B-01…07; December 2, 2026)

| Finding | File / function | Change |
| --- | --- | --- |
| QA-P2B-01 (Medium): self-navigation egress channel — hardening | `scripts/notebook-studio.html` — `ensureJsRunner()` | Added `frame.setAttribute('referrerpolicy', 'no-referrer')` before `appendChild` (the only frame-attribute change). EVERY outbound navigation the frame makes (a cell can navigate the frame more than once when a non-document-replacing response leaves the realm alive — QA-P2B-08) can no longer carry the app URL/local path in a `Referer` header. Runtime-verified by S3-16 on all four browser×origin combos: the harness records the hit with an EMPTY `Referer`; a plumbing diagnostic (temporary, uncommitted, deleted) confirmed the harness DOES record the Referer (`http://127.0.0.1:…/scripts/notebook-studio.html`) when no policy suppresses it — the assertion is not vacuous. **The meta-tag contingency was NOT needed: the iframe `referrerpolicy` attribute alone suppresses the header on both Chromium and Firefox.** |
| QA-P2B-01: disclosure | `docs/security/Notebook_Studio_Trust_Model.md`; this record §2/§8/§9 | The blanket "network egress is blocked" wording is replaced by the accurate enumeration (fetch/XHR/WebSocket/EventSource/beacon/image/import()/external scripts/workers/iframes are CSP-blocked) plus the precise self-navigation disclosure: "A JS cell can navigate its own sandbox frame. When the navigation replaces the frame document (the normal case for a real target) it issues one outbound request per realm and the load counter then marks the runner dead. A response that does not replace the document (e.g. 204) still issues the request but leaves the realm alive, so the request can be repeated by a later run — one request per navigation attempt, each requiring an explicit user Run. The request can carry only data the cell created or the user placed in `nbVars`; the opaque origin cannot read host DOM/storage/cookies/app globals; `referrerpolicy=no-referrer` suppresses the Referer. `navigate-to` is not implemented, so no CSP-only fix exists." Handoff §14 records the same. |
| QA-P2B-01: residual-boundary test | `tests/phase2b-js-isolation.spec.js` — S3-16 (new, per-origin loop) | Navigates the sandbox frame to the harness `/__egress?nav=1` and asserts the exact boundary: run rejected with `JavaScript sandbox was terminated; reload the page` (asserted BEFORE any long poll, so the byte-exact legacy control fails fast via its `parent === window → 'HOST-REALM'` guard, non-destructively), no `Out:`, prompt `[!]`, `window.__navRun` undefined, EXACTLY one harness hit (`expect.poll` then `toBe(1)`), the hit's `Referer` empty, the second run gives the same terminated error with NO additional hit, and exactly one runner frame remains. This row documents the disclosed residual boundary; it is not an endorsement of the channel. Harness note: the `/__egress?nav=1` variant returns a navigable 200 HTML document (a 204 never replaces the frame document, so no `load` event — and therefore no realm-death detection — could fire on a 204); S3-04's plain `/__egress` probes keep their 204 semantics, unchanged. |
| QA-P2B-02 (Low): floating async error text restored | `scripts/notebook-studio.html` — frame `postRuntimeError(kind, message)` + host `handleJsRunnerPortMessage` | The frame now posts `{channel, type:'runtime-error', kind:'error'\|'rejection', message}` (`'error'` from the window error listener, `'rejection'` from `unhandledrejection`). The host logs `logError('System', 'Unhandled Promise: ' + msg, '')` for `kind === 'rejection'` and `logError('System', msg, '')` otherwise (bounded as before; backward-compatible when `kind` is absent). The legacy `Unhandled Promise: ` prefix is restored; the legacy `filename:lineno` snippet is NOT carried (the sandbox document is `about:srcdoc`; host line numbers would be meaningless) — documented here and in handoff §14. |
| QA-P2B-02: regression row | `tests/phase2b-js-isolation.spec.js` — S3-17 (new, per-origin loop) | Two cells whose floating errors surface asynchronously (`setTimeout(throw new Error('float-sync'), 0)` / `setTimeout(Promise.reject(new Error('float-reject')), 0)`): each run returns its `Out:` immediately, then the error log is polled: contains `float-sync` and NOT `Unhandled Promise: float-sync`; contains `Unhandled Promise: float-reject`. `trackErrors(page, origin, ['float-sync', 'float-reject'])` — a row-scoped allowance for the two deliberate floating-error console lines this row's own cells produce (the legacy app surfaces them identically), never a broad allowlist. Legacy-faithful: pre-green on the `36865c9` control (verified §7). |
| QA-P2B-03 (Low): stale record counts | this record §1.1/§6.1 | The `230/230` and `362/362` figures in §1.1/§6.1 belonged to the earlier 46-test spec; both places now label them explicitly as such and point to §6 for the current figures. |
| QA-P2B-04 (Low): S3-12 static-guard strengthening | `tests/phase2b-js-isolation.spec.js` — S3-12 (no new row) | Now asserts: exactly ONE `new Function(` call form in the whole app and its index inside the `buildJsRunnerSrcdoc` slice; no `eval(` call form anywhere; no string-form `setTimeout('…')`/`setInterval('…')` (regex `set(?:Timeout|Interval)\s*\(\s*['"]`); the COMPLETE CSP meta policy string (not just fragments). Existing checks kept. Comments that mention the words without call parens do not trip the call-form assertions. |
| QA-P2B-07 (Low): host-side mid-run detach — documentation only | this record §9; trust model residuals | Documented: "a host-side detach of the runner during an in-flight run leaves that run pending until reload; it is not reachable from cell code (opaque origin) and is a lifecycle/timeout item for Phase 3." No code change. |
| QA-P2B-05/06 (informational) | this record §6.1/§9 | No code change. QA-P2B-05: the stability flake is environmental (CDN stall under parallel load; QA measured the identical class on unchanged Phase 1 code); per-attempt results recorded in §6.1. QA-P2B-06: sandbox runtime errors drive O(messages) host-side error-log DOM work with the row count capped at 50 (`MAX_LOG_ENTRIES`) — pre-existing, identical on the pre-P2-B app, a Phase 3 availability item. |

### 1.3 Post-QA wording correction (source: QA re-verification of `c6b1936`, QA-P2B-08, December 2, 2026)

**Finding (QA-P2B-08, Low).** The disclosure sentence shared by handoff §14, the trust model and
this record — "issues at most one outbound request per realm before the load counter marks the
runner dead (no flood, no host execution)" — is exact only for a navigation whose response REPLACES
the frame document (2xx/3xx — the realistic case, and the one S3-16's 200 target exercises). A
response that ABORTS the navigation (204/205/abort) still issues the request but does not replace
the document and fires no `load`, so the realm stays alive and a later cell can navigate again —
one request per navigation attempt (QA observed 2 hits across two cells on both browsers, with an
empty Referer on each).

**Wording change.** The disclosure was replaced everywhere by the committing-vs-non-committing
distinction (verbatim, this batch):

> "A JS cell can navigate its own sandbox frame. When the navigation replaces the frame document
> (the normal case for a real target) it issues one outbound request per realm and the load counter
> then marks the runner dead. A response that does not replace the document (e.g. 204) still issues
> the request but leaves the realm alive, so the request can be repeated by a later run — one
> request per navigation attempt, each requiring an explicit user Run. The request can carry only
> data the cell created or the user placed in `nbVars`; the opaque origin cannot read host DOM/
> storage/cookies/app globals; `referrerpolicy=no-referrer` suppresses the Referer. `navigate-to`
> is not implemented, so no CSP-only fix exists."

Locations: handoff §14 (QA-P2B-01 block, plus the S3-16 row description now says "COMMITTING
case"), trust model "P2-B (N01)" paragraph and §4 residual bullet, this record §1.2 (disclosure row
and the hardening row's "single disclosed outbound navigation" → "EVERY outbound navigation the
frame makes" — the `referrerpolicy` applies to each), §2 item 3, §5 S3-16 line, §8, §9, and the
cycle log's QA-remediation entry (corrected in place). No security statement was weakened: opaque
origin, no host DOM/storage/cookies/app globals, no host execution and no CSP-only fix are all
kept; only the over-broad request-count bound was replaced. No claim of a fix was added — this
remains a disclosed residual.

**Scope of the change: documentation and test wording only.** The application is byte-identical
(blob still `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`) and no test assertion changed — S3-16
remains valid because it exercises the COMMITTING (document-replacing 200) navigation, where "one
request per realm" holds exactly; for non-committing responses (204/205/abort) the request can be
repeated per explicit user Run. The S3-16 title/comment now name the committing case and point at
QA-P2B-08; the `--list` total is unchanged (382 tests in 6 files).

### 1.4 Auditor-findings remediation (source: independent auditor decision `a61ee02`, AUD-P2B-01…06, December 2, 2026)

| Finding | Resolution |
| --- | --- |
| AUD-P2B-01 (Low, docs): stale trust-model status/coverage | `docs/security/Notebook_Studio_Trust_Model.md` line 3 now reads: "Status: **P2-B implemented; independent QA PASS; independent auditor decision recorded and Gate G2 declared for the committed Chromium + Firefox matrix** (`docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md`)." The P2-B coverage string is now `(S3-01..S3-17; 66 tests — 33 per browser)` and the "No security guarantee is declared until … G2 is not declared" sentence is replaced by the accurate scoped statement (QA passed; G2 declared for the committed Chromium + Firefox matrix, `file://` + loopback HTTP; no claim outside it). This record's §1 register line notes the current inventory is S3-01..S3-17 (see §5) while keeping the historical "per handoff §9" context. The cycle log's historical original-batch entry is not rewritten. |
| AUD-P2B-02 (Low, test): S3-12 must ban the bare `Function(...)` form | One call-form assertion added to S3-12 after the existing `new Function(`/`eval(`/string-timer checks: every `Function(` occurrence must be part of a `new Function(` (`fnCallCount === newFnCallCount`), and there is exactly one (`fnCallCount === 1` — the sandbox bootstrap). All existing assertions kept, nothing weakened. **Non-vacuity proven on TEMP COPIES (never the repo), each run via `NB_APP_PATH` with the repo blob re-verified `df4aeb87…` after every run:** (a) a bare `Function('return 1')()` inserted into a host path → S3-12 FAILS on the NEW assertion (`fnCallCount` 2 ≠ 1); (b) a second `new Function(` → S3-12 FAILS on the existing `nfIndices.length === 1` assertion; (c) `eval('1')` inserted → S3-12 FAILS on the existing `eval(` ban. Green on the real app (S3-12 passes on both browsers). |
| AUD-P2B-03 (Info, docs): `expectNone` noise sub-class recorded | Record §6.1 now records the auditor's sub-class: under a CDN stall at high parallelism, `trackErrors().expectNone()` can fire on Firefox browser network-noise strings ("Cross-Origin Request Blocked", "downloadable font: download failed") AFTER the row's isolation assertions have passed; zero value mismatches; no assertion or allowlist change (QA-P2A-07 discipline); a CDN-health preflight is a future harness improvement. The §6 stability table row is now labeled a clean-run figure (attempts 1–2 were 329/330 and 320/330 wait/noise-only; attempt 3 was 330/330), consistent with the per-attempt record in §6.1. |
| AUD-P2B-04 (Info, docs): second cell-reachable pending-run vector | Record §9 and trust model §4 now name it: a cell can sabotage its own realm (e.g. patch `Promise.prototype.then`) so its own and later runs never post a result and prompts stay `[*]` until reload — inside the already-disclosed in-realm interference residual (handoff §7 item 9); host stays responsive, no host fallback, other cell languages work, reload restores; a Phase 3 lifecycle/timeout item DISTINCT from the host-side detach row (QA-P2B-07). No fix is claimed. |
| AUD-P2B-05 (Info, docs): `referrerpolicy` claim scoped to the committed matrix | Trust model §4 and record §9 now state: WebKit is outside the committed matrix; a supplementary WebKit 27.2 run (auditor AUD-P2B-05) passed every isolation boundary but did NOT honor `referrerpolicy` for a sandbox frame's self-navigation (the app URL appeared as Referer) and degraded a sandbox-document floating `throw` to `Script error.` — entry PREREQUISITES if WebKit is ever added to the matrix, not claims of coverage. The Chromium + Firefox no-Referer claim is unchanged and explicitly scoped (verified by S3-16 there). |
| AUD-P2B-06 (Info, cosmetic): QA report duplicate §15.1 heading | **QA-owned** — the coder does not edit the QA report; QA will renumber its duplicate `### 15.1` heading and append §16. No action in this batch (recorded here so the register is complete). |

Application identity is UNCHANGED by this batch (docs + one test-only assertion): the app blob
remains `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` — verified after every mutation-proof run.

## 2. Explicit compatibility changes (handoff §7, all documented)

1. JS cells run in an opaque-origin sandbox; they cannot read or write the host DOM,
   `localStorage`, `sessionStorage`, cookies, IndexedDB, caches, or app globals.
2. The host `window.nbVars` no longer exists. Inside a cell, `nbVars` and `window.nbVars` are the
   sandbox object; it persists across runs and notebooks in the session and resets on reload.
3. Subresource network access from JS cells is blocked by CSP: `fetch`, XHR, WebSocket,
   `EventSource`, `sendBeacon`, `import()`, images/fonts/media, workers, external scripts and
   iframes all fail. **Disclosed exception (QA-P2B-01): a cell can navigate its own sandbox frame.
   When the navigation replaces the frame document (the normal case for a real target) it issues
   one outbound request per realm and the runner then fails closed; a response that does not
   replace the document (e.g. 204) still issues the request but leaves the realm alive, so the
   request can be repeated by a later run — one request per navigation attempt, each requiring an
   explicit user Run** — the request carries only cell-owned data, `referrerpolicy=no-referrer`
   suppresses the Referer, and `navigate-to` is unimplemented so no CSP-only fix exists. Stricter
   than before for every enumerated mechanism.
4. Modal dialogs (`alert`/`confirm`/`prompt`), popups (`window.open`), downloads and top-level
   navigation are unavailable (sandbox without those permissions).
5. `document` inside a cell is the sandbox document, not the app document; elements created there
   are not host nodes.
6. The inspector reflects the sandbox state at the end of the last run and on refresh (1 s
   fallback); asynchronous mutations after a run are visible after the next refresh/run.
7. Console formatting, `Out:` formatting and the drop-logs-on-error behavior are unchanged (S3-05
   asserts the exact bytes). Floating async errors keep the legacy error-log TEXT (`Unhandled
   Promise: ` prefix restored for rejections, QA-P2B-02) but the legacy `filename:lineno` snippet
   is NOT carried: the sandbox document is `about:srcdoc`, so host-realm line numbers would be
   meaningless; the message text, the `System` source and the visibility are preserved.
8. A runaway/infinite-loop cell can still block the main thread (no timeout in this batch);
   Phase 3 item.
9. The sandbox realm is shared with user code; user code can interfere with its own run protocol
   (for example by patching prototypes). It cannot reach the host.

## 3. What did NOT change

`createOutputContext`, `renderOutputBlock(s)`, the `outputModel` block union, `saveState`,
`toPersistedCell`, `exportHtml`/`exportJson`/`exportIpynb`/`exportMarkdown`, the Markdown
sanitizer, the CSS/HTML preview builders, the error log, the resize handler (still selects only
`iframe.html-preview-frame`), the Studio Bus (`gemini_studio_bus`,
`gemini_studio_transfer_queue_v1`), the storage keys/schema (`np_notebook_state`,
`np_notebook_state_recovery`, `schemaVersion`), the Python/SQL engines, and the native save/open
flows. The runner frame carries its own `data-nb-js-runner` attribute and is invisible to the
`.html-preview-frame`/`.css-preview-frame` selectors. No new runtime dependency, no build step, the
IIFE stays closed (no new `window.*` hooks). Untouched: `notebook_studio_remediation_plan.md`,
`tests/fixtures/rollback-baseline.html`, all prior records/reports.

## 4. Application identity (at this commit)

| Value | Value |
| --- | --- |
| Working-tree app blob (`git hash-object scripts/notebook-studio.html`) | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` (pre-QA-remediation state: `c52df8de7aeee8b115af1a909deb19eee0de6ad2`; pre-QA-fix state: `42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58`) |
| SHA-256 (as committed, CRLF) | `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` |
| Bytes as committed | 192,430 (4,872 CRLF pairs; pure CRLF — every LF is a CRLF pair) |
| LF-normalized SHA-256 / bytes | `57c28954cf5e9577dffe3e7691b1e8137ed3d630496f2c657366219cff191941` / 187,558 |
| Lines | 4,547 (`Measure-Object -Line`), 4,546 non-blank |
| `git diff --check` (app/tests/config/CI) | clean (exit 0); pinned plan and rollback fixture unchanged |

## 5. Test inventory

- `tests/phase2b-js-isolation.spec.js` — S3-01 (host realm isolation, incl. HTTP host-cookie probe),
  S3-02 (storage isolation incl. IndexedDB/caches probes), S3-03 (DOM isolation with appended
  marker — not `document.body.innerHTML`, so the pre-fix control fails cleanly), S3-04 (CSP egress
  block vs the harness `/__egress` + `/egress.js` routes, zero-hit assertion), S3-05 (console /
  `Out:` / error compatibility, regression guard; extended after the pre-QA review of `1eefb88`
  with the `toJSON → undefined` cell and the `console.table(circular)` cell — §1.1), S3-06
  (`nbVars` persistence/isolation/reload; extended with an assertion that the runner frame count
  stays exactly 1 across tab switches — coverage beyond the handoff minimum), S3-07 (inspector
  snapshot rows incl. a `<img src=x onerror=…>`-named key, on-demand refresh, close/reopen
  persistence), S3-08 (forged window-channel messages ignored; exactly one runner frame,
  body-level, `sandbox="allow-scripts"`, `aria-hidden`, offscreen, `tabIndex=-1`), S3-09
  (fail-closed boot via a `srcdoc` no-op patch — slow row, consumes the 10 s boot timeout), S3-10
  (import/transfer never auto-run; explicit run stays sandboxed), S3-11 (concurrent attribution,
  regression guard), S3-12 (static source guard, reads the app under test so the negative control
  fails it; strengthened per QA-P2B-04: exactly one `new Function(` call form, inside the builder
  slice; no `eval(`; no string-form timers; complete CSP meta string).
- **Coverage beyond the handoff's required minimum (same per-origin loop):**
  - **S3-13** — realm death is fail-closed: a cell that reloads the runner frame mid-run gets the
    pending run rejected with `JavaScript sandbox was terminated; reload the page` (no `Out:` line,
    prompt `[!]`, no host marker), the dead state is sticky on a second run, and exactly one
    runner frame remains (no second frame, no silent recreate, no host execution).
  - **S3-14** — a detached runner is fail-closed: after a host-side DOM detach of the runner frame,
    runs report `JavaScript sandbox is unavailable` (`[!]`, no `Out: RAN`, host marker unset),
    the frame count stays 0 (no recreation), and a second run behaves identically.
  - **S3-15** — bounded logs/result/vars: a 200,001-char log line is dropped with the exact
    `… output truncated (sandbox limit) …` note (`Out: 1` still rendered, output < 2000 chars); a
    100,001-char result renders exactly 100,000 `y` characters plus the note (counted exactly); 501
    `nbVars` keys render exactly 500 real inspector rows plus the single synthetic truncated row
    (`…` / `truncated` / `variable snapshot truncated`), with a refresh re-rendering exactly 501
    rows (no freeze).
  - **S3-16** (QA-P2B-01) — the disclosed self-navigation residual boundary, for the COMMITTING
    case (a document-replacing navigation to the harness 200 target): one harness hit per
    realm, empty `Referer`, fail-closed death, sticky dead state, no additional hit on a second
    run, exactly one runner frame. (A non-committing response — 204/205/abort — issues the request
    without replacing the document, leaving the realm alive; QA-P2B-08.) Boundary documentation,
    not an endorsement.
  - **S3-17** (QA-P2B-02) — floating async errors keep the legacy error-log text (`Unhandled
    Promise: ` prefix for rejections; no prefix for plain errors; snippet not carried).
- `trackErrors(...).expectNone()` at the end of every page test. The ONLY `extraAllow` entries are
  the documented CSP-refusal strings for S3-04's deliberate probes (`'Content Security Policy'`,
  `'Content-Security-Policy'`, `'Refused to connect'`, `'Refused to load'`) and the row-scoped
  floating-error strings of S3-17 (`'float-sync'`, `'float-reject'`). No broad allowlist.
- No app test hooks were added; `data-nb-js-runner` is a stable DOM marker only.

## 6. Results (exact counts per browser and origin)

All runs from `C:\Git\notebook_studio`, `--reporter=list`, after the QA remediation batch (§1.2).
Application identity changed in this batch (§4); the app blob/SHA-256/bytes there are current.

| Run | Chromium | Firefox | Result |
| --- | --- | --- | --- |
| `phase2b-js-isolation.spec.js` (S3 rows) | 33/33 (16 `@file` + 16 `@http` + S3-12) | 33/33 (16 `@file` + 16 `@http` + S3-12) | 66 passed, 0 failed |
| `phase2-security.spec.js` + `phase2-qa-strengthening.spec.js` (P2-A regression) | 41/41 (20 `@file` + 20 `@http` + S2-12) | 41/41 (20 `@file` + 20 `@http` + S2-12) | 82 passed, 0 failed |
| Full matrix `npx playwright test` | 191/191 | 191/191 | 382 passed, 0 failed |
| Stability `phase2b… --repeat-each=5` | 165/165 | 165/165 | 330 passed, 0 failed (clean-run figure; attempts 1–2 were 329/330 and 320/330 wait/noise-only — see §6.1) |
| `phase1-rollback.spec.js` | 1/1 | 1/1 | 2 passed, 0 failed |
| `npx playwright test --list` | — | — | `Total: 382 tests in 6 files` |
| `node tests/check-inline-syntax.mjs` | — | — | `inline script 1: OK (149,248 chars)` |
| `node --check tests/check-inline-syntax.mjs` | — | — | OK (exit 0) |

(Stability per-attempt detail in §6.1; the first stability attempt of the test-strengthening batch
had 8 Firefox `waitForApp` timeouts — the environmental QA-P2B-05 class.)

### 6.1 Stability note (documented, fixed)

The FIRST `--repeat-each=5` attempt showed 5 failures (one `S3-11`, firefox `@file`), and one
earlier full-matrix run showed 4–10 phase1-persistence flakes under maximum parallel load. Root
cause of the S3-11 flake: `expect.poll(...).not.toBe('[*]')` could observe the pre-click `[ ]`
prompt state on a busy browser and pass before the run started. Fixed in the spec (not the app):
`runCellAndWait`/S3-11 now first wait for the prompt to reach running-or-finished
(`/^\[\*\]$|^\[\d+\]$|^\[!\]$/`) and then to leave `[*]`. After the fix, `--repeat-each=5` passed
230/230 and a fresh full matrix passed 362/362 **(figures for the earlier 46-test spec — S3-01..
S3-12 only; the current 66-test spec's figures are in §6)**. No assertion was weakened; the P2-A
specs were not modified at all.

Post pre-QA-fix re-run: the first `--repeat-each=5` attempt after the §1.1 code fixes showed 5
Firefox rows failing on WAIT timeouts only (`waitForApp`'s fixed 30 s boot wait ×5, and one S3-05
prompt poll still `[ ]` at 30 s under a saturated event loop) — the documented QA-P2A-04 CDN
boot-budget flake class; the same class hits UNCHANGED phase1-persistence rows (one full-matrix run
in this batch had 10 such Firefox boot timeouts at the 60 s wait, all green on the immediate
re-run). Remedy per the handoff ("test-only wait increase; do not change the assertion"):
`waitForApp` 30 s → 60 s and the prompt poll 30 s → 60 s. With the widening: `--repeat-each=5`
passed 230/230 and a fresh full matrix passed 362/362 **(QA-P2B-03: figures for the earlier
46-test spec; the current figures are in §6)**. No assertion was weakened.

Post test-strengthening batch (S3-13/14/15): attempt 1 = 329/330 and attempt 2 = 329/330 — the same
single row (`S3-11`, firefox `@http`) stalled on the prompt wait; the captured page snapshot showed
cell 0 completed (`[1]`, `A-DONE`, `Out: A`) while cell 1's bound click never registered (prompt
`[ ]`) under ~20 concurrent browser instances — the QA-P2B-05 environmental class (QA measured the
identical signature 10/290 on this spec and 10/450 on unchanged Phase 1 code). S3-11 passed 10/10
Firefox in isolation and the full spec passed 198/198 at `--repeat-each=3` between the attempts.
Attempt 3: **330/330**.

**AUD-P2B-03 (auditor sub-class): `expectNone` noise under CDN stall.** Under a CDN stall at high
parallelism, `trackErrors().expectNone()` can fire on Firefox browser network-noise strings
("Cross-Origin Request Blocked", "downloadable font: download failed") AFTER the row's isolation
assertions have already passed; zero value mismatches occurred anywhere. The substring allowlists
intentionally do not cover these browser noise strings (QA-P2A-07 discipline) — no assertion or
allowlist change; a CDN-health preflight is a future harness improvement. The §6 stability table is
a clean-run figure: attempts 1–2 of the auditor's own x5 run were 329/330 and 320/330 (wait/noise
only), attempt 3 was 330/330 — consistent with the per-attempt record above.

## 7. Negative control (byte-exact pre-P2-B app)

```text
cmd /c "git show 36865c9:scripts/notebook-studio.html > %TEMP%\nb-p2b-prefix.html"
git hash-object %TEMP%\nb-p2b-prefix.html  → 70c1af89a2164a1ae6ea693cbfdf07a02c301481
git rev-parse 36865c9:scripts/notebook-studio.html → 70c1af89a2164a1ae6ea693cbfdf07a02c301481 (EQUAL — byte-exact)
NB_APP_PATH=%TEMP%\nb-p2b-prefix.html  npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
```

Result (re-verified with the current 66-test spec after the QA remediation §1.2): **54 failed /
12 passed (66 run)**. Classification per browser and origin:

| Row | Chromium `@file` | Chromium `@http` | Firefox `@file` | Firefox `@http` | Expected |
| --- | --- | --- | --- | --- | --- |
| S3-01 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-02 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-03 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-04 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-05 | pass | pass | pass | pass | pre-green ✓ |
| S3-06 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-07 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-08 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-09 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-10 | FAIL | FAIL | FAIL | FAIL | fail ✓ |
| S3-11 | pass | pass | pass | pass | pre-green ✓ |
| S3-12 | FAIL | — | FAIL | — | fail ✓ |
| S3-13 (beyond minimum) | FAIL | FAIL | FAIL | FAIL | fail (no sandbox at all) ✓ |
| S3-14 (beyond minimum) | FAIL | FAIL | FAIL | FAIL | fail (no sandbox at all) ✓ |
| S3-15 (beyond minimum) | FAIL | FAIL | FAIL | FAIL | fail (no sandbox at all) ✓ |
| S3-16 (QA-P2B-01) | FAIL | FAIL | FAIL | FAIL | fail fast, non-destructive ✓ |
| S3-17 (QA-P2B-02) | pass | pass | pass | pass | pre-green ✓ |

**Pre-green rows: S3-05, S3-11 and S3-17** (4 + 4 + 4 = 12 passes); every other row, including the
beyond-minimum rows, fails on the pre-sandbox app. S3-16 fails FAST and non-destructively on the
legacy control: its `parent === window` guard makes the cell return `HOST-REALM` before any
navigation, so the terminated-error assertion fails in ~1.3 s and the host page is never navigated
away (zero suite-level timeouts; the whole negative control completed in ~1.7 m). The `NB_APP_PATH`
banner was visible in the run output; the app booted on every row. The two new S3-05 cells (§1.1)
and the S3-17 row pass on the legacy app (verified: legacy renders `Out: undefined`, legacy
`console.table` throws, and legacy already logs `Unhandled Promise: float-reject`), so they stay
pre-green. Tests were not altered to make the pre-fix run green.

## 7.1 Targeted fix guard against byte-exact `1eefb88` (both pre-QA defects)

```text
cmd /c "git show 1eefb88:scripts/notebook-studio.html > %TEMP%\nb-p2b-1eefb88.html"
git hash-object %TEMP%\nb-p2b-1eefb88.html → 42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58
git rev-parse 1eefb88:scripts/notebook-studio.html → 42cfb3c0… (EQUAL — byte-exact)
NB_APP_PATH=%TEMP%\nb-p2b-1eefb88.html  npx playwright test tests/phase2b-js-isolation.spec.js --grep "S3-05" --project=chromium --project=firefox
```

Result: **S3-05 fails 4/4 (both browsers × both origins) at the cell-6 `runCellAndWait` — the
prompt is stuck `[*]` and the 60 s `expect.poll` times out** (defect 1 reproduced: the run never
posts a result). This is a clean test failure, NOT a suite hang — the poll budget bounds the row.

Cell 7 could not be reached in the same run (the test aborts at cell 6), so its behavior on
`1eefb88` was recorded with a temporary, uncommitted diagnostic spec (deleted after the run):
on `1eefb88`, `console.table(circular)` **already fails the run** — prompt `[!]`, output
`Converting circular structure to JSON …`, no `AFTER-TABLE`. **Honest correction of the defect-2
premise:** `safeString(_JSON_stringify(arg, null, 2))` (the `1eefb88` code) could never swallow a
stringify throw — the TypeError is raised while EVALUATING the argument, outside `safeString`'s
try/catch — and for `undefined` results both variants render `"undefined"`. The two expressions are
semantically equivalent in every case; the `bf4753c` change to the handoff-literal
`_String(_JSON_stringify(arg, null, 2))` is correct and kept (it matches §4 verbatim) but is NOT a
behavioral fix. S3-05's cell 7 therefore acts as a REGRESSION LOCK (it would catch a future
regression that wraps the call), not as a discriminator against `1eefb88`; the only discriminating
guard for the pre-QA fixes is cell 6. No test was altered to manufacture a failure.

## 8. CSP enforcement (S3-04 evidence)

S3-04 passed on BOTH browsers and BOTH origins with the harness egress counter at exactly 0 after
`fetch`, `XMLHttpRequest`, `navigator.sendBeacon`, `new Image().src` and `import()` probes against
the loopback harness — the CSP meta tag IS enforced for subresource loads inside the sandboxed
`srcdoc` document on Chromium and Firefox. **No `blob:` runner fallback was needed**; the required
CSP stays as specified. **The CSP does NOT cover the runner document's own navigation — that is the
disclosed self-navigation residual (QA-P2B-01), bounded and tested by S3-16**: for a
document-replacing navigation (the S3-16 200 target), one outbound request per realm and then
fail-closed death; a non-document-replacing response (204/205/abort) issues the request but leaves
the realm alive (one request per navigation attempt — QA-P2B-08); every request carries an empty
`Referer` (`referrerpolicy=no-referrer`) and no host execution ever happens. Note (documented, not
a weakness of the fix): Chromium's `sendBeacon` returns `true`
when the beacon is merely queued and then blocks the actual dispatch on the CSP violation, so the
authoritative zero-delivery criterion is the harness hit counter (the row's cell waits 150 ms so a
delivered beacon would have been counted).

## 9. Residuals (not silently claimed)

- **Self-navigation egress (QA-P2B-01, disclosed and bounded)**: A JS cell can navigate its own
  sandbox frame. When the navigation replaces the frame document (the normal case for a real
  target) it issues one outbound request per realm and the load counter then marks the runner
  dead. A response that does not replace the document (e.g. 204) still issues the request but
  leaves the realm alive, so the request can be repeated by a later run — one request per
  navigation attempt, each requiring an explicit user Run. The request can carry only data the
  cell created or the user placed in `nbVars`; the opaque origin cannot read host DOM/storage/
  cookies/app globals; `referrerpolicy=no-referrer` suppresses the Referer. `navigate-to` is not
  implemented, so no CSP-only fix exists. Every enumerated subresource mechanism (fetch/XHR/
  WebSocket/EventSource/beacon/image/import()/external scripts/workers/iframes) is CSP-blocked
  (S3-04).
- No CPU/time/memory limit: a runaway cell can still block the main thread (Phase 3).
- The runner realm is shared with user code; user code can interfere with its own protocol
  messages. It cannot reach the host. **Second, cell-reachable "run pending until reload" vector
  (AUD-P2B-04, informational): a cell can sabotage its own realm — for example by patching
  `Promise.prototype.then` — so its own and later runs never post a result and the prompts stay
  `[*]` until reload.** This is inside the already-disclosed in-realm interference residual
  (handoff §7 item 9): the host stays responsive, there is no host fallback, other cell languages
  work, and a reload restores a clean realm; it is a Phase 3 lifecycle/timeout item DISTINCT from
  the host-side detach row below. No fix is claimed.
- **A host-side detach of the runner during an in-flight run leaves that run pending until reload
  (QA-P2B-07)**: it is not reachable from cell code (opaque origin) and is a lifecycle/timeout item
  for Phase 3.
- Sandbox runtime errors drive O(messages) host-side error-log DOM rebuilds; the row count is
  capped at 50 (`MAX_LOG_ENTRIES`) and the badge is bounded — pre-existing and identical on the
  pre-P2-B app (QA-P2B-06, informational); Phase 3 availability item.
- Browser-level CSP gaps (WebRTC, DNS prefetch) are not covered by this design; the cell has no
  host secrets to exfiltrate.
- No WebKit coverage (outside the committed matrix); real Pyodide/matplotlib remain blocked as in
  P2-A. **WebKit 27.2 supplementary-run prerequisites (AUD-P2B-05, informational):** the auditor's
  supplementary WebKit run passed every isolation boundary but did NOT honor `referrerpolicy` for a
  sandbox frame's self-navigation (the app URL appeared as Referer) and degraded a sandbox-document
  floating `throw` to `Script error.`. These are entry PREREQUISITES if WebKit is ever added to the
  matrix (a navigation-interception or blob-runner mitigation, and an S3-17 expectation split) —
  not claims of coverage; the committed-matrix `referrerpolicy=no-referrer` no-Referer claim is
  scoped to Chromium + Firefox, where S3-16 verifies it.
- The 10 s boot-timeout failure mode is fail-closed (no host fallback) by design; availability on a
  broken-boot browser is degraded by intent, with a clear per-run error and an error-log entry.
- Handoff §13 stop conditions: none hit (CSP enforced on both browsers on both origins; the
  private MessagePort handshake worked everywhere; `nbVars` persistence preserved without host
  access; no existing test weakened or skipped; no new dependency/build step; no Studio Bus,
  storage-key/schema or output-persistence change).

## 10. Deliverable status

- Implementation committed on `wp/phase1` (no push, no merge, no PR, no reset/clean/stash/branch
  switch).
- Trust model updated to “P2-B implemented, pending QA/audit” AFTER the code landed (its status line
  now reflects the completed QA/audit state — see AUD-P2B-01 in §1.4).
- QA/QC report and independent auditor decision: authored by the independent QA/QC reviewer and the
  independent auditor respectively (`docs/audit/Notebook_Studio_Phase2B_QAQC.md`,
  `docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md`); the coder does not edit them.
- G2 was NOT declared by the coder; the independent auditor declared Gate G2 for the committed
  Chromium + Firefox matrix with the P2-B decision (`a61ee02`).
