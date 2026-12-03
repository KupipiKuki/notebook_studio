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
| Tests | `tests/phase2b-js-isolation.spec.js` (new) | Rows S3-01..S3-12 per handoff §9; both origins and both browsers, fresh contexts, synthetic storage, no `.skip`/`.only`. Spec-local `runCellAndWait` (prompt reaches running/done via `expect.poll`, then leaves `[*]`; no fixed sleeps). |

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
| Compatibility fidelity: `console.table` must not swallow stringify throws | `scripts/notebook-studio.html` — bootstrap `consoleObj.table` | The handoff §4 snippet is `String(_JSON_stringify(arg, null, 2))`; the first implementation wrapped it in `safeString(...)`, so `console.table(circularObject)` silently logged an empty line and the cell succeeded, while legacy (and the spec) let the TypeError propagate and fail the run. Fixed to `push("stdout", _String(_JSON_stringify(arg, null, 2)))` — `_String(undefined)` renders `"undefined"`, a stringify throw propagates to the cell. No try/catch. |
| Regression coverage | `tests/phase2b-js-isolation.spec.js` — S3-05 | Two seeded cells appended after cell 5 (no new test row): cell 6 `return { toJSON: function() { return undefined; } };` must render exactly `Out: undefined` with a numeric prompt (`[n]`, not `[!]`, not stuck `[*]` — this cell hangs the unfixed build, no timeout/retry workaround added); cell 7 `var c = {}; c.self = c; console.table(c); return 'AFTER-TABLE';` must fail with `[!]`, an error line, output NOT containing `AFTER-TABLE` (throw propagates), and the cumulative error-log expectation is now exactly `errBefore + 4` (cells 3, 4, 5, 7 — recounted, not loosened). Both cells are legacy-faithful, so S3-05 stays pre-green on the negative control (verified, §7). |
| Stability: test-only wait widening (flake class, no assertion change) | `tests/helpers.js` — `waitForApp`; `tests/phase2b-js-isolation.spec.js` — `waitPromptLeaveRunning` | The first post-fix `--repeat-each=5` run showed 5 Firefox rows timing out: `waitForApp`'s fixed 30 s selector wait (5 rows) and the S3-05 prompt poll (1 row, prompt still `[ ]` after 30 s under a saturated event loop) — the documented QA-P2A-04 CDN boot-budget flake class (page.goto already allows 60 s; identical phase1-persistence timeouts occur on the unchanged Phase 1 code under maximum parallel load). Remedy per the Phase 2 handoff ("test-only wait increase; do not change the assertion"): `waitForApp` 30 s → 60 s (matches the goto budget) and the prompt poll 30 s → 60 s. Pure wait widening; every assertion intact. After the widening: stability 230/230 and a fresh full matrix 362/362. |

## 2. Explicit compatibility changes (handoff §7, all documented)

1. JS cells run in an opaque-origin sandbox; they cannot read or write the host DOM,
   `localStorage`, `sessionStorage`, cookies, IndexedDB, caches, or app globals.
2. The host `window.nbVars` no longer exists. Inside a cell, `nbVars` and `window.nbVars` are the
   sandbox object; it persists across runs and notebooks in the session and resets on reload.
3. Network access from JS cells is blocked by CSP: `fetch`, XHR, WebSocket, `EventSource`,
   `sendBeacon`, `import()`, images/fonts/media, workers and external scripts fail. Stricter than
   before.
4. Modal dialogs (`alert`/`confirm`/`prompt`), popups (`window.open`), downloads and top-level
   navigation are unavailable (sandbox without those permissions).
5. `document` inside a cell is the sandbox document, not the app document; elements created there
   are not host nodes.
6. The inspector reflects the sandbox state at the end of the last run and on refresh (1 s
   fallback); asynchronous mutations after a run are visible after the next refresh/run.
7. Console formatting, `Out:` formatting, error messages and the drop-logs-on-error behavior are
   unchanged (S3-05 asserts the exact bytes).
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
| Working-tree app blob (`git hash-object scripts/notebook-studio.html`) | `c52df8de7aeee8b115af1a909deb19eee0de6ad2` (pre-QA-fix state: `42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58`) |
| SHA-256 (as committed, CRLF) | `F96EC27A3EE2007B61B5753563393D3FB2C8A92B14D83130A59848FB81DC75C5` |
| Bytes as committed | 191,514 (4,860 CRLF pairs; pure CRLF — every LF is a CRLF pair) |
| LF-normalized SHA-256 / bytes | `0d100b640512bd6e4f3a61351fec20386b50668a39f5b8c6a123e20ef493f90b` / 186,654 |
| Lines | 4,535 (`Measure-Object -Line`), 4,534 non-blank |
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
  fails it).
- **Coverage beyond the handoff's required minimum (this batch, same per-origin loop):**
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
- `trackErrors(...).expectNone()` at the end of every page test. The ONLY `extraAllow` entries are
  the documented CSP-refusal strings for S3-04's deliberate probes (`'Content Security Policy'`,
  `'Content-Security-Policy'`, `'Refused to connect'`, `'Refused to load'`). No broad allowlist.
- No app test hooks were added; `data-nb-js-runner` is a stable DOM marker only.

## 6. Results (exact counts per browser and origin)

All runs from `C:\Git\notebook_studio`, `--reporter=list`, after the pre-QA-review fixes (§1.1) and
the wait widening. Application identity is UNCHANGED by this batch (additive test coverage only;
the app blob/SHA-256/bytes in §4 are still current).

| Run | Chromium | Firefox | Result |
| --- | --- | --- | --- |
| `phase2b-js-isolation.spec.js` (S3 rows) | 29/29 (14 `@file` + 14 `@http` + S3-12) | 29/29 (14 `@file` + 14 `@http` + S3-12) | 58 passed, 0 failed |
| Full matrix `npx playwright test` | 187/187 | 187/187 | 374 passed, 0 failed |
| Stability `phase2b… --repeat-each=5` | 145/145 | 145/145 | 290 passed, 0 failed |
| `phase1-rollback.spec.js` | 1/1 | 1/1 | 2 passed, 0 failed |
| `npx playwright test --list` | — | — | `Total: 374 tests in 6 files` |
| `node tests/check-inline-syntax.mjs` | — | — | `inline script 1: OK (148,336 chars)` |
| `node --check tests/check-inline-syntax.mjs` | — | — | OK (exit 0) |

(The first stability attempt in this batch had 8 Firefox rows timing out on the 60 s `waitForApp`
boot wait under the saturated repeat-each load — the documented QA-P2A-04 environment flake class,
wait timeouts only, no assertion failures; the immediate re-run passed 290/290.)

### 6.1 Stability note (documented, fixed)

The FIRST `--repeat-each=5` attempt showed 5 failures (one `S3-11`, firefox `@file`), and one
earlier full-matrix run showed 4–10 phase1-persistence flakes under maximum parallel load. Root
cause of the S3-11 flake: `expect.poll(...).not.toBe('[*]')` could observe the pre-click `[ ]`
prompt state on a busy browser and pass before the run started. Fixed in the spec (not the app):
`runCellAndWait`/S3-11 now first wait for the prompt to reach running-or-finished
(`/^\[\*\]$|^\[\d+\]$|^\[!\]$/`) and then to leave `[*]`. After the fix, `--repeat-each=5` passed
230/230 and a fresh full matrix passed 362/362. No assertion was weakened; the P2-A specs were not
modified at all.

Post pre-QA-fix re-run: the first `--repeat-each=5` attempt after the §1.1 code fixes showed 5
Firefox rows failing on WAIT timeouts only (`waitForApp`'s fixed 30 s boot wait ×5, and one S3-05
prompt poll still `[ ]` at 30 s under a saturated event loop) — the documented QA-P2A-04 CDN
boot-budget flake class; the same class hits UNCHANGED phase1-persistence rows (one full-matrix run
in this batch had 10 such Firefox boot timeouts at the 60 s wait, all green on the immediate
re-run). Remedy per the handoff ("test-only wait increase; do not change the assertion"):
`waitForApp` 30 s → 60 s and the prompt poll 30 s → 60 s. With the widening: `--repeat-each=5`
passed 230/230 and a fresh full matrix passed 362/362. No assertion was weakened.

## 7. Negative control (byte-exact pre-P2-B app)

```text
cmd /c "git show 36865c9:scripts/notebook-studio.html > %TEMP%\nb-p2b-prefix.html"
git hash-object %TEMP%\nb-p2b-prefix.html  → 70c1af89a2164a1ae6ea693cbfdf07a02c301481
git rev-parse 36865c9:scripts/notebook-studio.html → 70c1af89a2164a1ae6ea693cbfdf07a02c301481 (EQUAL — byte-exact)
NB_APP_PATH=%TEMP%\nb-p2b-prefix.html  npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
```

Result (re-verified with the current 58-test spec after the pre-QA fixes §1.1): **50 failed /
8 passed (58 run)**. Classification per browser and origin:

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

**Pre-green rows: S3-05 and S3-11 only** (4 + 4 = 8 passes); every other row, including the three
new beyond-minimum rows, fails on the pre-sandbox app. The `NB_APP_PATH` banner was visible in the
run output; the app booted on every row — zero suite-level timeouts (S3-09's 10 s boot timeout and
the S3-13 pre-fix rows stay inside the 120 s global budget: the S3-13 legacy rows consume ~60 s of
their prompt poll and fail with assertions, the whole negative control completed in ~1.6 m), all
failures were assertion failures (the targeted isolation guarantees), and the app was not destroyed
by any row (S3-03's marker-append design). The two new S3-05 cells (§1.1) pass on the legacy app
(verified: legacy renders `Out: undefined` and legacy `console.table` throws), so S3-05 stays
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
the loopback harness — the CSP meta tag IS enforced inside the sandboxed `srcdoc` document on
Chromium and Firefox. **No `blob:` runner fallback was needed**; the required CSP stays as
specified. Note (documented, not a weakness of the fix): Chromium's `sendBeacon` returns `true`
when the beacon is merely queued and then blocks the actual dispatch on the CSP violation, so the
authoritative zero-delivery criterion is the harness hit counter (the row's cell waits 150 ms so a
delivered beacon would have been counted).

## 9. Residuals (not silently claimed)

- No CPU/time/memory limit: a runaway cell can still block the main thread (Phase 3).
- The runner realm is shared with user code; user code can interfere with its own protocol
  messages. It cannot reach the host.
- No guarantee against browser-level CSP gaps (WebRTC, DNS prefetch); the cell has no host secrets
  to exfiltrate.
- No WebKit coverage (outside the committed matrix); real Pyodide/matplotlib remain blocked as in
  P2-A.
- The 10 s boot-timeout failure mode is fail-closed (no host fallback) by design; availability on a
  broken-boot browser is degraded by intent, with a clear per-run error and an error-log entry.
- Handoff §13 stop conditions: none hit (CSP enforced on both browsers on both origins; the
  private MessagePort handshake worked everywhere; `nbVars` persistence preserved without host
  access; no existing test weakened or skipped; no new dependency/build step; no Studio Bus,
  storage-key/schema or output-persistence change).

## 10. Deliverable status

- Implementation committed on `wp/phase1` (no push, no merge, no PR, no reset/clean/stash/branch
  switch).
- Trust model updated to “P2-B implemented, pending QA/audit” AFTER the code landed.
- QA/QC report and independent auditor decision: NOT created by the coder (their job).
- G2 is NOT declared by the coder.
